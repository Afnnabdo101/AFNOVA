<p align="center"><img src="./icons/palette.svg" width="48" alt="أصول AFNOVA" /></p>

# أصول AFNOVA

[العودة إلى المستودع](../README.md) · [دليل الهوية](../docs/UI_DIRECTION.md)

![ألوان المشروع](./afnova-palette.svg)

## الغلاف والرسومات المتحركة

`afnova-banner.gif` هو الغلاف المتحرك، و`afnova-data-flow.gif` يوضح مسار المحاكاة، و`afnova-architecture.gif` يعرض الخطة التقنية. مصادرها SVG بنفس الأسماء، وتوجد نسخ PNG ثابتة بلاحقة `-static` لمن يفضّل عرضًا دون حركة.

نستخدم GIF داخل README لأن [توثيق GitHub](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files) يذكر دعم GIF وعدم دعم البرمجة والحركة المضمّنة في عرض SVG. تبقى ملفات SVG قابلة للتعديل. التفاعل الكامل يوجد في [نموذج الواجهة](https://afnnabdo101.github.io/AFNOVA/)؛ الرسومات نفسها لا تنقل ملفات.

## الأيقونات وأزرار الروابط

يضم `icons/` شعارًا وأيقونات الإرسال والملف والأجهزة والحركة والنشاط والكود والخارطة والألوان، كلها SVG مستقلة بعناوين وصفية وبنفس لوحة الواجهة. يمكن استخدامها في التوثيق أو داخل التطبيق. يضم `buttons/` صور أزرار الواجهة والخارطة؛ تجعلها روابط Markdown/HTML قابلة للنقر داخل README.

## اللقطات

`afnova-desktop.png` و`afnova-mobile.png` لقطتان من الواجهة الحالية، ولا تمثلان تطبيق أندرويد مكتملًا.

## إعادة إنتاج GIF

يلزم Python وChromium وPillow وPlaywright:

```bash
python3 -m pip install pillow playwright
python3 scripts/render_readme_assets.py
```

يتوقع السكربت Chromium في `/usr/bin/chromium`. يمكن تغييره باستخدام `--chromium /path/to/chromium`، أو إنتاج الغلاف فقط باستخدام `--only banner`. تُرسم الأصول كاملة من SVG ويُؤخذ زمن الحركة بإطارات ثابتة؛ لا تُضاف نصوص فوق صور مولّدة ولا يُستخدم أي اتصال خارجي أثناء الإنتاج.

عدّل الألوان والأشكال والنص في مصدر SVG، ثم أعد التوليد وحدّث GIF والنسخة الثابتة معًا. الرسومات التقنية تحمل وصف **مخطط** أو **محاكاة** حتى لا تُفهم بوصفها نقلًا فعليًا.
