<div align="center">

<img src="assets/afnova_banner.svg" alt="AFNOVA — Lightweight Android File Transfer via Relay" width="100%" />

<br />

<p>
  <img src="https://img.shields.io/badge/Flutter-Android-02569B?style=for-the-badge&logo=flutter&logoColor=38BDF8" alt="Flutter Android" />
  <img src="https://img.shields.io/badge/Dart-Pure%20Relay-0175C2?style=for-the-badge&logo=dart&logoColor=2DD4BF" alt="Dart Relay" />
  <img src="https://img.shields.io/badge/Android-MediaStore-3DDC84?style=for-the-badge&logo=android&logoColor=0B1026" alt="Android" />
  <img src="https://img.shields.io/badge/WebSocket-ws%20%7C%20wss-A78BFA?style=for-the-badge" alt="WebSocket Relay" />
  <img src="https://img.shields.io/badge/Docker-Scratch%20Image-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/AR%20%7C%20EN-RTL%20%26%20LTR-2DD4BF?style=for-the-badge" alt="Bilingual AR/EN" />
  <img src="https://img.shields.io/badge/Themes-Dark%20%26%20Light-F4A261?style=for-the-badge" alt="Dark and Light Themes" />
</p>

<h3><code>Share • Connect • Together</code></h3>

</div>

<p align="center"><img src="assets/afnova_divider.svg" width="100%" alt="" /></p>

## Overview · نظرة عامة

**AFNOVA** is a lightweight **Android-to-Android file transfer** application built with **Flutter & Dart**. It transfers real files between two Android phones over local Wi-Fi (`ws://`) or the Internet (`wss://`) through a standalone **pure-Dart WebSocket relay server** — with **mandatory receiver approval** before any bytes are streamed and **zero files stored on the server**.

**أفنوفا (AFNOVA)** هو تطبيق خفيف لنقل الملفات بين أجهزة أندرويد مبني بـ **Flutter و Dart**، يتيح إرسال واستقبال الملفات الحقيقية عبر الشبكة المحلية (`ws://`) أو الإنترنت (`wss://`) من خلال **خادم ربط (Relay Server) مستقل بلغة Dart**، مع **موافقة إلزامية من المستلم** قبل بدء النقل و**عدم تخزين أي ملفات على الخادم**.

---

## Key Features · المميزات الأساسية

<table width="100%">
  <tr>
    <td width="50%" valign="top">
      <h3>🛡️ Approval-First Pairing<br /><sub>موافقة المستلم أولًا</sub></h3>
      <p>Every transfer uses a temporary <strong>6-character pairing code</strong> (5-minute auto-expiry). The receiver sees the sender's device name, pairing code, file count, and total size before tapping <strong>Accept</strong> or <strong>Reject</strong>.</p>
      <p dir="rtl">يعتمد كل نقل على <strong>رمز إقران مؤقت من 6 خانات</strong> (ينتهي تلقائيًا خلال 5 دقائق). يراجع المستلم اسم جهاز المرسل وعدد الملفات والحجم الإجمالي قبل <strong>الموافقة</strong> أو <strong>الرفض</strong>.</p>
    </td>
    <td width="50%" valign="top">
      <h3>⚡ 64 KB Chunked Streaming<br /><sub>بث مجزّأ وخفيف على الذاكرة</sub></h3>
      <p>Files stream through native Android <code>MethodChannel</code> handles in <strong>64 KB chunks</strong> directly into <strong><code>Downloads / AFNOVA</code></strong> via <code>MediaStore</code> (no broad storage permissions) with live speed, ETA, <strong>Pause/Resume</strong>, and clean partial-file discard on cancel.</p>
      <p dir="rtl">تُبث الملفات عبر قنوات أندرويد الأصلية على دفعات بحجم <strong>64 كيلوبايت</strong> مباشرة إلى <strong><code>Downloads / AFNOVA</code></strong> عبر <code>MediaStore</code>، مع سرعة النقل المباشرة و<strong>الإيقاف المؤقت/الاستئناف</strong> وحذف الملفات الجزئية عند الإلغاء.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🌐 Zero-Storage Dart Relay<br /><sub>خادم ربط بدون تخزين ملفات</sub></h3>
      <p>Standalone <code>dart:io</code> WebSocket relay (<code>server/afnova_relay.dart</code>) with <strong>20-second keep-alive pings</strong>, <code>/health</code> endpoint, and a tiny multi-stage <code>FROM scratch</code> Docker image ready for cloud hosts like Render.</p>
      <p dir="rtl">خادم ربط مستقل بلغة Dart بدون مكتبات خارجية، يمرّر البيانات في الذاكرة فقط مع نبضات بقاء كل <strong>20 ثانية</strong> ونقطة فحص <code>/health</code> وصورة Docker خفيفة جاهزة للنشر على Render.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Bilingual Aurora UI<br /><sub>واجهة عربية/إنجليزية ووضعان</sub></h3>
      <p>Zero-blur <strong>Lightweight Glassmorphism Aurora</strong> design with instant switching between <strong>Arabic (RTL)</strong> &amp; <strong>English (LTR)</strong> and <strong>Dark (<code>#0B1026</code>)</strong> &amp; <strong>Light (<code>#F8FAFC</code>)</strong> themes, plus persistent local transfer history (All / Sent / Received).</p>
      <p dir="rtl">تصميم زجاجي خفيف وسريع مع تبديل فوري بين <strong>العربية (RTL)</strong> و<strong>الإنجليزية (LTR)</strong> والوضعين <strong>الداكن</strong> و<strong>الفاتح</strong>، مع سجل نقل محلي محفوظ (الكل / المُرسل / المُستلم).</p>
    </td>
  </tr>
</table>

<p align="center"><img src="assets/afnova_divider.svg" width="100%" alt="" /></p>

## How It Works · كيف يعمل التطبيق؟

<div align="center">
  <img src="assets/afnova_flow.svg" alt="AFNOVA Transfer Flow Diagram" width="100%" />
</div>

1. **Select Files (`اختيار الملفات`)** — Pick one or multiple real files using Android's built-in Storage Access Framework (`ACTION_OPEN_DOCUMENT`) with category filter chips.
2. **Connect Device (`الاتصال بالجهاز الآخر`)** — Sender receives a 6-character pairing code; Receiver enters it. Both devices can configure either a local Wi-Fi `ws://` or cloud `wss://` relay URL in **Server Settings**.
3. **Receiver Approval (`موافقة المستلم`)** — Receiver inspects the incoming request details and explicitly taps **Accept** or **Reject**.
4. **Live Stream &amp; Save (`النقل والحفظ`)** — Real bytes stream in 64 KB chunks with live progress ring, 5-bar speed equalizer, and Pause/Resume sync, saving straight to **`Downloads / AFNOVA`**.

<p align="center"><img src="assets/afnova_divider.svg" width="100%" alt="" /></p>

## Project Structure · هيكل المشروع

> This repository hosts the cloud-deployable **Relay Server** (`server/`) alongside the documentation assets. The Flutter Android client architecture currently implemented locally uses **zero third-party runtime packages**:

```text
AFNOVA/
├── server/                       # Standalone pure-Dart WebSocket relay (deployed to Render)
│   ├── afnova_relay.dart         # dart:io relay server (/ws, /health, 5-min rooms, 20s ping)
│   ├── Dockerfile                # Multi-stage AOT build (dart:stable -> FROM scratch)
│   ├── .dockerignore             # Excludes README.md and test_sender.dart from image
│   └── README.md                 # Local Wi-Fi & Render Docker deployment guide
├── assets/
│   ├── afnova_banner.svg         # Animated cyber-neon hero banner
│   └── afnova_flow.svg           # Animated transfer flow diagram
├── .gitignore
└── README.md
```

**Flutter Android Client Architecture (8 Screens, Zero External Packages):**
- `lib/core/theme/` — Dark (`#0B1026`) & Light (`#F8FAFC`) Aurora palette tokens (no heavy `BackdropFilter` blurs).
- `lib/core/localization/` — Complete Arabic (RTL) & English (LTR) string catalog.
- `lib/core/storage/` — Native Android `com.afnova/storage` bridge (local JSON history, server URL, `Downloads / AFNOVA` folder opener).
- `lib/core/transfer/` — WebSocket client (`dart:io`), JSON protocol, and handle-based chunked `com.afnova/file_io` bridge.
- `lib/features/` — `home`, `select_files`, `connect_device`, `receiver_approval`, `file_transfer`, `transfer_complete`, `transfer_history`.

---

## Quick Start · التشغيل السريع

### 1. Run the Relay Server Locally (Wi-Fi)

```powershell
dart run server/afnova_relay.dart
```

- Health check: `http://localhost:8080/health` → `AFNOVA Relay OK`
- WebSocket endpoint printed at startup: `ws://<YOUR-PC-IP>:8080/ws`

### 2. Deploy Free on Render (Internet `wss://`)

Create a **New Web Service** on [Render](https://render.com) connected to this repository:

| Setting | Value |
| :--- | :--- |
| **Runtime** | `Docker` |
| **Root Directory** | `server` |
| **Instance Type** | `Free` |
| **Health Check Path** | `/health` |

Use the generated service URL in **Server Settings** on both Android phones as:

```text
wss://<your-service-name>.onrender.com/ws
```

---

<details>
<summary><strong>Technical &amp; Protocol Details · التفاصيل التقنية والبروتوكول</strong></summary>

<br />

#### Relay Endpoints (`server/afnova_relay.dart`)
| Endpoint | Purpose |
| :--- | :--- |
| `GET /health` | Returns `200 OK` with `AFNOVA Relay OK` |
| `WS /ws` (and `/` fallback) | Bidirectional JSON control messages + raw binary chunk pass-through |

#### Control Messages
- **Pairing:** `register` → `registered` · `join` → `incoming_request` + `receiver_joined`
- **Approval &amp; Lifecycle:** `accept` · `reject` · `pause` · `resume` · `cancel` · `transfer_complete`
- **File Boundaries:** `file_start` (`index`, `name`, `sizeBytes`, `mimeType`) → raw binary `List<int>` chunks → `file_end`
- **Errors:** `invalid_code` · `room_busy` · `peer_disconnected` · `invalid_message`

#### Android Native Channels
- `com.afnova/file_picker` — Storage Access Framework multi-file picker (`ACTION_OPEN_DOCUMENT`)
- `com.afnova/storage` — `Downloads / AFNOVA` folder launch, `afnova_history.json`, `afnova_server_url.txt`, device model name
- `com.afnova/file_io` — Handle-based chunked read/write via `MediaStore.Downloads` (`IS_PENDING = 1 → 0`) on Android 10+

#### Runtime Defaults
- **Chunk Size:** `65,536` bytes (`64 KB`)
- **Room TTL:** `5 minutes` (auto-expired and cleaned up)
- **WebSocket Keep-Alive:** `20 seconds` (`socket.pingInterval`)
- **Server Port:** `PORT` environment variable (default `8080`, bound to `0.0.0.0`)

</details>

<p align="center"><img src="assets/afnova_divider.svg" width="100%" alt="" /></p>

<div align="center">
  <sub>Built with Flutter, Dart &amp; Docker by <strong>Afnnabdo101</strong> · <code>Share • Connect • Together</code></sub>
</div>
