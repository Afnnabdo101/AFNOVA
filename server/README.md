# AFNOVA Relay Server

A tiny standalone **pure-Dart** WebSocket relay server (`dart:io` only, zero external packages).
It pairs a Sender and Receiver using a temporary 6-character code and streams binary file chunks directly between them **without storing any files on disk**.

## 1. Run Locally on Windows (Same Wi-Fi)

From the project root (`c:\Users\Zainon\Desktop\AFNOVA`):

```powershell
dart run server/afnova_relay.dart
```

It will print:
- Health check: `http://localhost:8080/health` (returns `AFNOVA Relay OK`)
- One or more **Local Wi-Fi URL**s like `ws://192.168.1.50:8080/ws`

On both Android phones:
1. Open **Send Files** or **Receive Files** → reach **Connect Device**.
2. Tap the **Server Settings** icon (top bar).
3. Enter `ws://<YOUR-PC-IP>:8080/ws` and tap **Save**.

> **Windows Firewall tip:** If your phone cannot reach the PC, allow port `8080` (TCP Inbound) for Private networks in Windows Defender Firewall.

## 2. Deploy Free on Render (Docker — Internet `wss://`)

Push this repository to GitHub (manually, when you are ready), then on [Render](https://render.com) click **New + → Web Service** and connect the repository with these exact settings:

| Setting | Value |
|---|---|
| **Runtime** | `Docker` |
| **Root Directory** | `server` |
| **Instance Type** | `Free` |
| **Health Check Path** | `/health` |

Notes:
- Render automatically sets the `PORT` environment variable — `afnova_relay.dart` listens on `0.0.0.0` using `PORT` (default `8080`).
- `server/Dockerfile` compiles the server ahead-of-time into a tiny `FROM scratch` binary so it boots in milliseconds.
- WebSocket keep-alive pings run every **20 seconds** (`socket.pingInterval = const Duration(seconds: 20)`) so cloud proxies keep active mobile-internet transfers open.
- `server/.dockerignore` keeps `test_sender.dart` and `README.md` out of the Docker image.

Once deployed, Render gives you an HTTPS URL like `https://your-afnova-relay.onrender.com`. Change `https://` to `wss://` and append `/ws`:

```text
wss://your-afnova-relay.onrender.com/ws
```

Enter that `wss://` URL in **Server Settings** on both Android phones to send files between any two devices over the Internet.
