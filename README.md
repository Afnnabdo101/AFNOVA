<div align="center">

# AFNOVA ⚡

### Send. Fast. Simple.

**تطبيق Android لنقل الملفات والمجلدات بين أجهزة بعيدة عبر الإنترنت، بتجربة حية توضّح مسار البيانات لحظة بلحظة.**

[![Status](https://img.shields.io/badge/status-prototype-20E3B2?style=flat-square)](./docs/ROADMAP.md)
[![Platform](https://img.shields.io/badge/platform-Android-19C3FF?style=flat-square)](./docs/PRODUCT_SPEC.md)
[![UI](https://img.shields.io/badge/UI-interactive-7C5CFF?style=flat-square)](./prototype/)

[افتح النموذج التفاعلي](./prototype/) · [خارطة التطوير](./docs/ROADMAP.md) · [قائمة المهام](./TODO.md)

</div>

![AFNOVA animated data flow](./assets/afnova-data-flow.svg)

> **الحالة الحالية:** Prototype / Idea stage. يحتوي المستودع الآن على نموذج واجهة حي وتفاعلي يشرح تجربة النقل، بينما تنفيذ WebRTC والنقل الحقيقي سيضاف على مراحل.

## الفكرة

AFNOVA يحول عملية نقل الملفات إلى مسار واضح: **اختر الملف → اختر الشخص → اقبل → أرسل**. الهدف هو إرسال ملف أو مجلد بين جهازَي Android عبر الإنترنت، حتى عندما لا يستخدم الجهازان شبكة Wi‑Fi نفسها.

المستودع ليس مجرد وثيقة فكرة. يحتوي على نموذج واجهة داخل [`prototype/`](./prototype/) فيه بطاقات أجهزة، خطوط بيانات متحركة، جزيئات ضوئية، حلقة تقدم، وسيناريوهات تفاعلية لحالات النقل.

## Live UI prototype

شغّل النموذج محليًا من داخل مجلد `prototype`:

```bash
cd prototype
python3 -m http.server 3000
```

ثم افتح `http://localhost:3000`.

جرّب اختيار ملف، الضغط على **بدء النقل**، ثم قبول الطلب. ستنتقل الواجهة من الاتصال إلى الانتظار ثم النقل والاكتمال، مع تغيّر الحركة والألوان والإحصاءات.

## شاشة النموذج

<div align="center">

![AFNOVA desktop interactive UI](./assets/screenshots/afnova-desktop-ui.png)

![AFNOVA mobile interactive UI](./assets/screenshots/afnova-mobile-ui.png)

</div>

## ما الذي يتحرك ويتفاعل؟

- خطوط وجزيئات تمثل انتقال البيانات بين هاتف المرسل وجهاز المستقبل.
- بطاقات الأجهزة تتوهج عند الاتصال وتعرض حالة كل طرف.
- حلقة تقدم تتغير من صفر إلى مئة بالمئة مع السرعة والحجم والوقت.
- زر النقل يمر بحالات الاتصال، انتظار القبول، النقل، الإيقاف المؤقت، والاكتمال.
- منطقة اختيار الملف تقبل الاختيار والسحب والإفلات وتحدث اسم الملف وحجمه.
- التصميم يستجيب للجوال والكمبيوتر ويحترم إعداد `prefers-reduced-motion`.

## المسار التقني المخطط

```mermaid
flowchart LR
    A[Android sender] --> B[AFNOVA session]
    B --> C{Receiver approval}
    C -->|Accept| D[P2P WebRTC transfer]
    C -->|Reject| E[Transfer cancelled]
    D --> F[Progress + resume]
    F --> G[Android receiver]
    B -. fallback .-> H[Signaling / STUN / TURN]
```

## الهوية البصرية

الواجهة مبنية على خلفية كحلية `#081A2E` وبطاقات `#102A43`. السماوي `#19C3FF` يوضح الإرسال، والتركوازي `#20E3B2` يوضح النجاح، والبنفسجي `#7C5CFF` يضيف عمقًا وحركة تقنية. الأحمر والبرتقالي مخصصان للأخطاء والانتظار حتى يفهم المستخدم الحالة بسرعة.

![AFNOVA color and motion direction](./assets/afnova-architecture.svg)

## بنية المستودع

```text
AFNOVA/
├── README.md                         # العرض البصري والفكرة وطريقة التشغيل
├── TODO.md                           # المهام القادمة
├── CHANGELOG.md                      # سجل التغييرات
├── docs/                             # مواصفات المنتج وخارطة التطوير
├── assets/                           # رسومات ولقطات الواجهة
├── prototype/                        # نموذج UI تفاعلي قابل للتجربة
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── app/                              # مكان تطبيق Flutter لاحقًا
└── server/                           # مكان Signaling Server لاحقًا
```

## خارطة التطوير

1. **إثبات الواجهة:** النموذج التفاعلي الحالي يوضح تجربة النقل والحالات البصرية.
2. **النقل الحقيقي:** إنشاء Flutter وربط جهازين وإرسال ملف واحد مع قبول ورفض.
3. **الاعتمادية:** ملفات متعددة، مجلدات، سرعة، تقدم، واستكمال بعد الانقطاع.
4. **الإرسال الجماعي:** متابعة حالة أكثر من مستلم.

## التقنية المخططة

Flutter وDart لتطبيق Android، WebRTC وP2P للنقل المباشر، Signaling Server مع STUN/TURN عند الحاجة، وGitHub لإدارة التطوير.

## المساهمة

كل مرحلة تضاف على حدة وتوثق في `CHANGELOG.md`. عند إضافة ميزة جديدة، حدّث README و`TODO.md` وأرفق لقطة أو رسمًا يوضح أثرها على تجربة المستخدم.
