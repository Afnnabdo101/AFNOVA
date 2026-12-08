<div align="center">

<a href="https://afnnabdo101.github.io/AFNOVA/">
  <img src="./assets/afnova-banner.gif" width="1100" alt="AFNOVA — ملفاتك في حركة؛ غلاف متحرك لنموذج الواجهة" />
</a>

# AFNOVA

### من جهازك، إلى وجهتها.

نموذج عربي تفاعلي يوضح رحلة الملف، من الاختيار إلى القبول والتقدم والاكتمال.

[![الحالة: نموذج واجهة](https://img.shields.io/badge/STATUS-UI_PROTOTYPE-D0FF63?style=flat-square&labelColor=080F26)](./docs/ROADMAP.md)
[![واجهة عربية RTL](https://img.shields.io/badge/UI-ARABIC_RTL-5EE4FF?style=flat-square&labelColor=080F26)](./prototype/)
[![حركة وتفاعل](https://img.shields.io/badge/EXPERIENCE-INTERACTIVE-AD8BFF?style=flat-square&labelColor=080F26)](https://afnnabdo101.github.io/AFNOVA/)
[![منصة Android مخططة](https://img.shields.io/badge/ANDROID-PLANNED-FF9B45?style=flat-square&labelColor=080F26)](./app/)

<a href="https://afnnabdo101.github.io/AFNOVA/"><img src="./assets/buttons/demo.svg" width="220" alt="جرّب الواجهة التفاعلية" /></a>
&nbsp;
<a href="./docs/ROADMAP.md"><img src="./assets/buttons/roadmap.svg" width="220" alt="افتح خارطة التطوير" /></a>

[المزايا](#features) · [الواجهة](#preview) · [التشغيل](#run) · [الهوية](#identity) · [البنية التقنية](#architecture)

</div>

> [!IMPORTANT]
> النسخة الحالية **تحاكي النقل فقط**. لا ترفع الملفات ولا ترسلها، ولا تنشئ اتصال WebRTC. الأجهزة والقبول والسرعة تجريبية؛ تطبيق أندرويد والنقل الحقيقي ضمن مراحل التطوير القادمة.

<a id="features"></a>

## <img src="./assets/icons/motion.svg" width="26" alt="" /> حركة توضّح كل خطوة

اختر ملفًا بالنقر أو السحب والإفلات، وحدّد وجهة تجريبية، ثم جرّب القبول أو الرفض. تبدأ الحزم والمدارات بالحركة بعد القبول، وتتوقف عند الإيقاف المؤقت. يمكنك المتابعة من نفس النقطة أو الإلغاء أو إعادة الضبط.

يظهر التقدم والحجم والوقت مع سجل للنشاط وتنبيهات للحالات. تتجاوب الواجهة مع الجوال والكمبيوتر، وتدعم لوحة المفاتيح وتفضيل تقليل الحركة. الملف يبقى على جهازك خلال التجربة.

[![مسار محاكاة الملف المتحرك](./assets/afnova-data-flow.gif)](https://afnnabdo101.github.io/AFNOVA/)

اضغط الرسم أو زر **جرّب الواجهة** للتفاعل الفعلي مع النموذج. الصور المتحركة داخل README للعرض فقط؛ لا تشغّل أزرار التطبيق. [نسخة ثابتة من الرسم](./assets/afnova-data-flow-static.png).

<a id="preview"></a>

## <img src="./assets/icons/devices.svg" width="26" alt="" /> الواجهة على الكمبيوتر والجوال

[![واجهة AFNOVA على الكمبيوتر](./assets/afnova-desktop.png)](https://afnnabdo101.github.io/AFNOVA/)

<details>
<summary>افتح معاينة الجوال</summary>

[![واجهة AFNOVA على الجوال](./assets/afnova-mobile.png)](https://afnnabdo101.github.io/AFNOVA/)

</details>

<a id="identity"></a>

## <img src="./assets/icons/palette.svg" width="26" alt="" /> هوية واحدة للمشروع

![ألوان AFNOVA المطابقة للواجهة](./assets/afnova-palette.svg)

الكحلي `#080F26` للخلفية، والبرتقالي `#FF9B45` للبدء، والبنفسجي `#AD8BFF` للملف والوجهة، والسماوي `#5EE4FF` للاختيار والمسار، والفسفوري `#D0FF63` للقبول والتقدم والاكتمال. تستخدم الرسومات والأيقونات والشارات نفس الألوان.

<p>
  <img src="./assets/icons/logo.svg" width="40" alt="شعار AFNOVA" />
  <img src="./assets/icons/send.svg" width="40" alt="إرسال" />
  <img src="./assets/icons/file.svg" width="40" alt="ملف" />
  <img src="./assets/icons/devices.svg" width="40" alt="أجهزة" />
  <img src="./assets/icons/motion.svg" width="40" alt="حركة" />
  <img src="./assets/icons/activity.svg" width="40" alt="نشاط" />
  <img src="./assets/icons/code.svg" width="40" alt="كود" />
  <img src="./assets/icons/roadmap.svg" width="40" alt="خارطة تطوير" />
  <img src="./assets/icons/palette.svg" width="40" alt="ألوان" />
</p>

[ملفات الأيقونات القابلة للتعديل](./assets/icons/) · [قواعد التصميم والحركة](./docs/UI_DIRECTION.md) · [غلاف ثابت دون حركة](./assets/afnova-banner-static.png)

<a id="run"></a>

## <img src="./assets/icons/code.svg" width="26" alt="" /> تشغيل النموذج محليًا

```bash
git clone https://github.com/Afnnabdo101/AFNOVA.git
cd AFNOVA
python3 -m http.server 3000 --directory prototype
```

افتح `http://localhost:3000`. اضغط **بدء المحاكاة**، ثم اختر القبول أو الرفض في بطاقة الرحلة. **مسح السجل** يمسح النشاط فقط؛ **إعادة الضبط** تنظّف مؤقتات الجلسة وتعيد التقدم إلى الصفر مع الحفاظ على الملف والوجهة.

<details>
<summary>اختبارات الانحدار</summary>

مع استمرار الخادم، ثبّت Playwright وجهّز Chromium ثم شغّل:

```bash
python3 -m pip install playwright
python3 tests/test_prototype.py --url http://127.0.0.1:3000
```

يمكن تحديد المتصفح باستخدام `--chromium /path/to/chromium`. تغطي الاختبارات حالات القبول والرفض والإيقاف والمتابعة والإلغاء وإعادة الضبط، وتنظيف المؤقتات، وأسماء الملفات الطويلة، ولوحة المفاتيح، وشاشات الجوال، وعدم رفع الملفات. [تفاصيل التشغيل](./prototype/README.md).

</details>

<a id="architecture"></a>

## <img src="./assets/icons/roadmap.svg" width="26" alt="" /> من النموذج إلى التطبيق الحقيقي

الهدف التالي تطبيق Android باستخدام Flutter وDart، مع WebRTC لنقل الملفات. ينسّق خادم الإشارة الجلسات، وتساعد STUN/TURN على الاتصال عند الحاجة. الرسم التالي **خطة تقنية، وليس تنفيذًا موجودًا**.

![البنية التقنية المخططة لـ AFNOVA](./assets/afnova-architecture.gif)

[نسخة ثابتة من البنية](./assets/afnova-architecture-static.png) · [المواصفات](./docs/PRODUCT_SPEC.md) · [خارطة التطوير](./docs/ROADMAP.md) · [المهام](./TODO.md)

<details>
<summary>بنية ملفات المستودع</summary>

```text
AFNOVA/
├── prototype/       # واجهة HTML/CSS/JS ومحاكاة فقط
├── assets/          # غلاف ورسومات GIF/SVG ولقطات وأيقونات
│   ├── icons/      # أيقونات مستقلة بنفس الهوية
│   └── buttons/    # صور أزرار روابط README
├── scripts/        # إعادة إنتاج الرسومات المتحركة
├── tests/          # اختبارات الانحدار
├── docs/           # المواصفات والهوية وخارطة التطوير
├── app/            # مكان تطبيق Flutter المخطط
└── server/         # مكان خادم الإشارة المخطط
```

</details>

## <img src="./assets/icons/file.svg" width="26" alt="" /> تعديل الرسومات والمساهمة

الأصول محفوظة داخل المستودع، ولا تعتمد على خدمة رسوم خارجية. عدّل ملفات SVG المصدرية ثم أعد توليد GIF باستخدام [سكربت الرسومات](./scripts/render_readme_assets.py). تتوفر نسخ ثابتة لمن يفضّل العرض دون حركة. [دليل الأصول](./assets/README.md).

عند إضافة ميزة، حدّث التوثيق والمهام وسجل التغييرات، وأرفق دليلًا على عملها. لا تحوّل حالة ميزة مخططة إلى مكتملة قبل تنفيذها واختبارها.

<div align="center">

[![AFNOVA — ملفاتك في حركة](https://img.shields.io/badge/AFNOVA-FILES_IN_MOTION-AD8BFF?style=flat-square&labelColor=080F26)](https://afnnabdo101.github.io/AFNOVA/)

[سجل التغييرات](./CHANGELOG.md) · [المستودع](https://github.com/Afnnabdo101/AFNOVA)

</div>
