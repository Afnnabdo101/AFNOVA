import 'dart:async';
import 'dart:convert';
import 'dart:io';

/// Lightweight standalone pure-Dart WebSocket relay server for AFNOVA.
///
/// - Zero external dependencies (`dart:io` only)
/// - Never writes transferred files to disk (pure memory pass-through)
/// - Supports both local Wi-Fi (`ws://`) and cloud Internet (`wss://` behind TLS)
class AfnovaRelayServer {
  AfnovaRelayServer({
    this.roomTtl = const Duration(minutes: 5),
    this.onLog,
  });

  final Duration roomTtl;
  final void Function(String message)? onLog;

  static final RegExp _codePattern = RegExp(r'^[A-Z0-9]{6}$');
  static const Set<String> _relayControlTypes = <String>{
    'accept',
    'reject',
    'file_start',
    'file_end',
    'pause',
    'resume',
    'cancel',
    'transfer_complete',
  };

  HttpServer? _server;
  final Map<String, _RelayRoom> _rooms = <String, _RelayRoom>{};
  final Map<WebSocket, _ClientSession> _clients =
      <WebSocket, _ClientSession>{};

  int get port => _server?.port ?? 0;

  int get activeRoomCount => _rooms.length;

  Future<void> start({String host = '0.0.0.0', int port = 8080}) async {
    if (_server != null) {
      throw StateError('AfnovaRelayServer is already running.');
    }
    final server = await HttpServer.bind(host, port);
    _server = server;
    _log('Listening on http://$host:${server.port} (WebSocket: /ws)');
    unawaited(server.forEach(_handleHttpRequest));
  }

  Future<void> close() async {
    final rooms = _rooms.values.toList();
    _rooms.clear();
    for (final room in rooms) {
      room.cancelExpiry();
    }

    final sockets = _clients.keys.toList();
    _clients.clear();
    for (final socket in sockets) {
      await _safeCloseSocket(socket);
    }

    final server = _server;
    _server = null;
    if (server != null) {
      await server.close(force: true);
    }
    _log('Server closed.');
  }

  Future<void> _handleHttpRequest(HttpRequest request) async {
    final path = request.uri.path;

    if (request.method == 'GET' && path == '/health') {
      request.response
        ..statusCode = HttpStatus.ok
        ..headers.contentType = ContentType.text
        ..write('AFNOVA Relay OK');
      await request.response.close();
      return;
    }

    if ((path == '/ws' || path == '/') &&
        WebSocketTransformer.isUpgradeRequest(request)) {
      try {
        final socket = await WebSocketTransformer.upgrade(request);
        socket.pingInterval = const Duration(seconds: 20);
        _attachSocket(socket);
      } catch (e) {
        _log('WebSocket upgrade failed: $e');
      }
      return;
    }

    request.response
      ..statusCode = HttpStatus.notFound
      ..headers.contentType = ContentType.text
      ..write('Not Found');
    await request.response.close();
  }

  void _attachSocket(WebSocket socket) {
    final session = _ClientSession(socket: socket);
    _clients[socket] = session;

    socket.listen(
      (dynamic data) => _handleMessage(session, data),
      onDone: () => _handleDisconnect(session),
      onError: (_) => _handleDisconnect(session),
      cancelOnError: true,
    );
  }

  void _handleMessage(_ClientSession session, dynamic data) {
    if (data is List<int>) {
      final peer = session.room?.peerOf(session);
      if (peer != null) {
        _safeSendBinary(peer.socket, data);
      }
      return;
    }

    if (data is! String) return;

    Map<String, dynamic> message;
    try {
      final decoded = jsonDecode(data);
      if (decoded is! Map<String, dynamic>) {
        _sendError(session.socket, 'invalid_message', 'Expected JSON object.');
        return;
      }
      message = decoded;
    } catch (_) {
      _sendError(session.socket, 'invalid_message', 'Malformed JSON payload.');
      return;
    }

    final type = message['type'];
    if (type is! String) {
      _sendError(session.socket, 'invalid_message', 'Missing message type.');
      return;
    }

    switch (type) {
      case 'register':
        _handleRegister(session, message);
      case 'join':
        _handleJoin(session, message);
      default:
        if (_relayControlTypes.contains(type)) {
          _handleRelayControl(session, type, data);
        } else {
          _sendError(session.socket, 'invalid_message', 'Unknown type: $type');
        }
    }
  }

  void _handleRegister(_ClientSession session, Map<String, dynamic> message) {
    final rawCode = (message['code'] as String?)?.trim().toUpperCase() ?? '';
    if (!_codePattern.hasMatch(rawCode)) {
      _sendError(session.socket, 'invalid_code', 'Code must be 6 characters.');
      return;
    }

    if (_rooms.containsKey(rawCode)) {
      _sendError(session.socket, 'room_busy', 'Pairing code is already in use.');
      return;
    }

    // Leave any previous room owned by this socket.
    _detachFromRoom(session, notifyPeer: false);

    final deviceName = (message['deviceName'] as String?)?.trim();
    final safeDeviceName =
        (deviceName != null && deviceName.isNotEmpty) ? deviceName : 'Sender';
    final rawFiles = message['files'];
    final files = rawFiles is List ? rawFiles : const <dynamic>[];

    final room = _RelayRoom(
      code: rawCode,
      sender: session,
      senderDeviceName: safeDeviceName,
      files: files,
    );
    room.expiryTimer = Timer(roomTtl, () => _expireRoom(rawCode));

    session
      ..room = room
      ..isSender = true;
    _rooms[rawCode] = room;

    _safeSendJson(session.socket, <String, dynamic>{
      'type': 'registered',
      'code': rawCode,
    });
    _log('Room $rawCode registered by $safeDeviceName (${files.length} files).');
  }

  void _handleJoin(_ClientSession session, Map<String, dynamic> message) {
    final rawCode = (message['code'] as String?)?.trim().toUpperCase() ?? '';
    if (!_codePattern.hasMatch(rawCode)) {
      _sendError(session.socket, 'invalid_code', 'Code must be 6 characters.');
      return;
    }

    final room = _rooms[rawCode];
    if (room == null) {
      _sendError(
        session.socket,
        'invalid_code',
        'No active sender for code $rawCode.',
      );
      return;
    }

    if (room.receiver != null) {
      _sendError(
        session.socket,
        'room_busy',
        'Pairing room $rawCode is already paired.',
      );
      return;
    }

    final deviceName = (message['deviceName'] as String?)?.trim();
    final safeDeviceName =
        (deviceName != null && deviceName.isNotEmpty) ? deviceName : 'Receiver';

    room.receiver = session;
    session
      ..room = room
      ..isSender = false;

    _safeSendJson(session.socket, <String, dynamic>{
      'type': 'incoming_request',
      'code': room.code,
      'deviceName': room.senderDeviceName,
      'files': room.files,
    });
    _safeSendJson(room.sender.socket, <String, dynamic>{
      'type': 'receiver_joined',
      'code': room.code,
      'deviceName': safeDeviceName,
    });
    _log('Room $rawCode paired with $safeDeviceName.');
  }

  void _handleRelayControl(
    _ClientSession session,
    String type,
    String rawJson,
  ) {
    final room = session.room;
    if (room == null) return;

    final peer = room.peerOf(session);
    if (peer != null) {
      _safeSendText(peer.socket, rawJson);
    }

    if (type == 'reject' || type == 'cancel' || type == 'transfer_complete') {
      _closeRoom(room.code, notifyOther: null);
    }
  }

  void _handleDisconnect(_ClientSession session) {
    _clients.remove(session.socket);
    _detachFromRoom(session, notifyPeer: true);
  }

  void _detachFromRoom(_ClientSession session, {required bool notifyPeer}) {
    final room = session.room;
    if (room == null) return;
    session.room = null;

    if (_rooms[room.code] != room) return;

    final peer = room.peerOf(session);
    if (notifyPeer && peer != null) {
      _sendError(
        peer.socket,
        'peer_disconnected',
        'The other device disconnected.',
      );
    }
    _closeRoom(room.code, notifyOther: null);
  }

  void _expireRoom(String code) {
    final room = _rooms[code];
    if (room == null) return;
    _log('Room $code expired.');
    _sendError(room.sender.socket, 'invalid_code', 'Pairing code expired.');
    final receiver = room.receiver;
    if (receiver != null) {
      _sendError(receiver.socket, 'invalid_code', 'Pairing code expired.');
    }
    _closeRoom(code, notifyOther: null);
  }

  void _closeRoom(String code, {required _ClientSession? notifyOther}) {
    final room = _rooms.remove(code);
    if (room == null) return;
    room.cancelExpiry();
    room.sender.room = null;
    if (room.receiver != null) {
      room.receiver!.room = null;
    }
    if (notifyOther != null) {
      _sendError(
        notifyOther.socket,
        'peer_disconnected',
        'The other device disconnected.',
      );
    }
  }

  void _sendError(WebSocket socket, String code, String message) {
    _safeSendJson(socket, <String, dynamic>{
      'type': 'error',
      'code': code,
      'message': message,
    });
  }

  void _safeSendJson(WebSocket socket, Map<String, dynamic> payload) {
    _safeSendText(socket, jsonEncode(payload));
  }

  void _safeSendText(WebSocket socket, String text) {
    if (socket.readyState != WebSocket.open) return;
    try {
      socket.add(text);
    } catch (_) {
      // Peer closed concurrently.
    }
  }

  void _safeSendBinary(WebSocket socket, List<int> bytes) {
    if (socket.readyState != WebSocket.open) return;
    try {
      socket.add(bytes);
    } catch (_) {
      // Peer closed concurrently.
    }
  }

  Future<void> _safeCloseSocket(WebSocket socket) async {
    try {
      await socket.close();
    } catch (_) {
      // Best-effort shutdown.
    }
  }

  void _log(String message) {
    onLog?.call(message);
  }
}

class _ClientSession {
  _ClientSession({required this.socket});

  final WebSocket socket;
  _RelayRoom? room;
  bool isSender = false;
}

class _RelayRoom {
  _RelayRoom({
    required this.code,
    required this.sender,
    required this.senderDeviceName,
    required this.files,
  });

  final String code;
  final _ClientSession sender;
  final String senderDeviceName;
  final List<dynamic> files;
  _ClientSession? receiver;
  Timer? expiryTimer;

  _ClientSession? peerOf(_ClientSession session) {
    if (identical(session, sender)) return receiver;
    if (identical(session, receiver)) return sender;
    return null;
  }

  void cancelExpiry() {
    expiryTimer?.cancel();
    expiryTimer = null;
  }
}

Future<void> main() async {
  final portEnv = Platform.environment['PORT'];
  final port = int.tryParse(portEnv ?? '') ?? 8080;

  final relay = AfnovaRelayServer(
    onLog: (msg) => stdout.writeln('[AFNOVA] $msg'),
  );
  await relay.start(host: '0.0.0.0', port: port);

  stdout.writeln('Health check: http://localhost:$port/health');
  try {
    final interfaces = await NetworkInterface.list(
      type: InternetAddressType.IPv4,
      includeLoopback: false,
    );
    for (final iface in interfaces) {
      for (final addr in iface.addresses) {
        stdout.writeln('Local Wi-Fi URL: ws://${addr.address}:$port/ws');
      }
    }
  } catch (_) {
    // Skip IP listing if restricted by host environment.
  }

  ProcessSignal.sigint.watch().listen((_) async {
    await relay.close();
    exit(0);
  });
}
