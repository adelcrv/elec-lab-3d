<div dir="rtl" align="center">

<p>
  <img src="assets/branding/cfpa_logo.jpg" alt="شعار مركز التكوين المهني والتمهين الشهيد براح محمد الحمامات - تبسة" width="110" />
  &nbsp;&nbsp;&nbsp;
  <img src="assets/branding/sanaa_campaign.jpg" alt="برنامج صنعة 2" width="110" />
</p>

# ⚡ صنعة 2 — المختبر الكهربائي ثلاثي الأبعاد (`Sanaa 2 • ElecLab 3D`)

**محاكي ومختبر تفاعلي للكهرباء المعمارية والصناعية (`230V 1~` و`400V 3~`) وفق معيار `NF C 15-100` و`IEC 60617`**  
طُوّر لصالح **مركز التكوين المهني والتمهين الشهيد براح محمد — بلدية الحمامات، ولاية تبسة**  
تحت إشراف **مديرية التكوين والتعليم المهنيين لولاية تبسة** — ضمن برنامج **«صنعة 2»**

<p>
  <a href="https://elec-lab-3d.vercel.app"><strong>🌐 تشغيل الموقع الحي (Web Live)</strong></a>
  &nbsp;•&nbsp;
  <a href="releases/sanaa2-v2.0.0-release.apk"><strong>📦 تحميل نسخة Android الرسمية الموقّعة (`Release APK`)</strong></a>
  &nbsp;•&nbsp;
  <a href="releases/sanaa2-v2.0.0-debug.apk"><strong>🛠️ تحميل نسخة التطوير (`Debug APK`)</strong></a>
</p>

![Platform Web + Android](https://img.shields.io/badge/Platform-Web%203D%20%7C%20Android%20APK-0369a1)
![Package ID](https://img.shields.io/badge/Package-dz.mfep.sanaa2.eleclab-047857)
![Version](https://img.shields.io/badge/Version-2.0.0-f59e0b)
![Offline Ready](https://img.shields.io/badge/Offline-100%25%20Ready-15803d)
![Tests](https://img.shields.io/badge/Verify-34%2F34%20Passing-22c55e)

</div>

---

<div dir="rtl">

## 📥 الروابط والحزم التنفيذية الرسمية (الإصدار `v2.0.0`)

| المنصة / النسخة | الوصف والخصائص | الحجم | الرابط المباشر |
| :--- | :--- | :--- | :--- |
| 🌐 **الموقع التفاعلي الحي** | يعمل مباشرة على المتصفح (حاسوب، جهاز لوحي، هاتف) | — | https://elec-lab-3d.vercel.app |
| 📦 **Android Release APK (موقّعة)** | نسخة التوزيع الرسمية المضغوطة بـ R8 وموقّعة بشهادة `RSA-2048`، تعمل **100% دون إنترنت** | `7.86 MB` | [releases/sanaa2-v2.0.0-release.apk](releases/sanaa2-v2.0.0-release.apk) |
| 🛠️ **Android Debug APK** | نسخة الفحص والاختبار البرمجي (نفس المعرف `dz.mfep.sanaa2.eleclab`) | `11.48 MB` | [releases/sanaa2-v2.0.0-debug.apk](releases/sanaa2-v2.0.0-debug.apk) |

> **معلومات الحزمة الرسمية للأندرويد:**
> - **معرّف الحزمة (`applicationId`):** `dz.mfep.sanaa2.eleclab`
> - **الإصدار (`versionName` / `versionCode`):** `2.0.0` (`2`)
> - **توقيع الشهادة (`SHA-256`):** `2f21879215747a79696bf9037b87be322b57cd216ad3dd323e6bcd0e9737fe12`

---

## 🖼️ جولة بصرية في الموقع والتطبيق

### أولاً: لقطات شاشة نسخة سطح المكتب والموقع الإلكتروني (`Web`)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/desktop-main-lab.png" alt="المختبر الكهربائي ثلاثي الأبعاد - دارة الإنارة البسيطة" />
      <br />
      <strong>⚡ المختبر التفاعلي 3D (230V 1~)</strong>
      <br />
      لوحة توزيع بفيزياء دقيقة: قواطع، براغٍ تفاعلية، علبة تفرع ومصباح بقياس فوري.
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/desktop-lab-flowchart.png" alt="المخطط الانسيابي الحي لمسار التيار والحماية MNA" />
      <br />
      <strong>🔀 مسار التيار والحماية الحي (`MNA Live`)</strong>
      <br />
      تتبع بصري مباشر لمرور التيار من الشبكة عبر التفاضلي `30mA` والقاطع حتى الحمل.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/desktop-workshop-tp04.png" alt="ورشة التسليك الموجهة TP 04 - دارة الجرس المنزلي" />
      <br />
      <strong>🎯 الورشة الموجهة — `TP 04` (دارة الجرس `230V`)</strong>
      <br />
      تأطير تلقائي ذكي يظهر كامل اللوحة من مصدر التغذية حتى الجرس السفلي دون أي حجب.
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/desktop-workshop-tp06.png" alt="ورشة التسليك الموجهة TP 06 - التيليريبتور ومأخذ أرضي 2P+T" />
      <br />
      <strong>🔔 `TP 06` — تيليريبتور صنعة 2 + مأخذ أرضي `2P+T 16A`</strong>
      <br />
      أزرار ضاغطة، مرحل نبضي بأجزاء داخلية شفافة، وتأريض وفق معيار `NF C 15-100`.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/desktop-industrial-cabinet.png" alt="القسم الصناعي 3D - خزانة IP65 400V ثلاثية الطور وإقلاع DOL" />
      <br />
      <strong>🏭 القسم الصناعي `3D` — خزانة `IP65` (`400V 3~`)</strong>
      <br />
      إقلاع مباشر `DOL`، عكس اتجاه `1-0-2`، `AUTO/MAN`، مرحل حراري `LRD`، محرك ثلاثي الطور وباب تفاعلي.
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/desktop-edu-safety.png" alt="قسم الأمن الكهربائي والكفاءة الطاقوية والتأريض" />
      <br />
      <strong>🛡️ بوابة الأمن الكهربائي والكفاءة الطاقوية</strong>
      <br />
      `21` درساً تطبيقياً معززة بصور حقيقية، ألبسة الحماية `EPI`، وحاسبات ومخططات تعليمية.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/desktop-parallel-25d.png" alt="المخطط المرافق 2.5D التفاعلي للتيليريبتور" width="85%" />
  <br />
  <strong>📐 المخطط التفاعلي `2.5D SVG` (`parallel.html`)</strong> — تجربة حية متزامنة لدارة التيليريبتور وتغذية القطع واختبار زر التفاضلي `T`.
</p>

---

### ثانياً: لقطات شاشة نسخة الهاتف وتطبيق الأندرويد (`Mobile & Android Offline APK`)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/mobile-workshop-wire.png" alt="وضع التسليك الحر على الهاتف والأندرويد" width="300" />
      <br />
      <strong>🔌 الورشة الحرة ووضع التسليك على الهاتف</strong>
      <br />
      شريط أدوات مدمج في صفين مع تكيّف الكاميرا الآلي لإبقاء جميع القطع والمرابط واضحة للتوصيل باللمس.
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/mobile-edu-career.png" alt="بوابة التشغيل والمقاول الذاتي وNESDA وANGEM على الهاتف" width="300" />
      <br />
      <strong>💼 بوابة المشاريع والعمل والمقاول الذاتي</strong>
      <br />
      دليل متكامل لمتربصي التكوين المهني حول بطاقة المقاول الذاتي وأجهزة الدعم الوطنية (`ANGEM` و`NESDA`).
    </td>
  </tr>
</table>

---

## ⚙️ المزايا الهندسية والبيداغوجية

1. **محرك فيزيائي وكهربائي حقيقي (`MNA Solver`):**
   - تحليل عقدي دقيق لشبكات `230V 1~` و`400V 3~` في [src/core/engine](src/core/engine).
   - نمذجة حرارة المرابط المرتخية ($R_{\text{contact}} \cdot I^2 t$)، الفصل المغناطيسي والحراري للقاطع المنحنى `C`، وفصل التفاضلي `30mA` لحظياً في أقل من `40ms`.
   - نظام اكتشاف أخطاء السلامة (`HAZARD_LIVE_AT_OFF_LOAD` عند عكس القاطع على المحايد، قصر الطور بالمحايد، غياب التأريض `PE`) وخوارزمية `PointTracer` لمنع اختراق الأسلاك للأجسام الصلبة.
2. **وضع الشفافية (`X-Ray`) وتفكيك الأجزاء الداخلية:**
   - عرض المكونات الداخلية المتحركة للقاطع الحراري-المغناطيسي، القاطع التفاضلي، والتيليريبتور الميكانيكي، والخزانة الصناعية `IP65`.
3. **ورشة تسليك حرة وموجّهة (`TP 01..06` + `IND 01..03`) + مصدّر مخططات `IEC 60617`:**
   - كتالوج يضم `30` عنصراً كهربائياً، مقياس جهد رقمي (`Voltmeter`) بين أي مربطين، تراجع/إعادة (`Undo/Redo`)، وتصدير المخطط المنجز إلى رسم متعدد الأسلاك `SVG` معتمد.
4. **جاهزية تامة بدون إنترنت (`100% Offline Android + PWA`):**
   - تضمين كامل لمكتبة `Three.js`، الخطوط العربية (`Cairo` / `Oswald` / `JetBrains Mono`)، المجسمات ثلاثية الأبعاد، والصور التعليمية محلياً داخل حزمة التطبيق.

---

## 📂 هيكلة المستودع

```text
├── index.html                  # الواجهة الرئيسية للمختبر والورشة والبوابة التعليمية
├── parallel.html               # المخطط التفاعلي ثنائي الأبعاد والنصف (2.5D SVG)
├── assets/                     # الخطوط المحلية، الشعارات الرسمية، صور الدروس، والنماذج 3D
├── src/
│   ├── core/engine/            # المحرك الكهربائي (TS): MNA، القواطع، التسرب، الحرارة، PointTracer
│   ├── core-js/                # الشيفرة المترجمة لبيئة المتصفح دون أدوات بناء معقدة
│   ├── scene/                  # بناء المشهد 3D، القطع الكهربائية، الأسلاك وتأثيرات الإضاءة
│   ├── workshop/               # محرك الورشة الحرة، التمارين الموجهة TP/IND، ومصدّر SVG IEC 60617
│   ├── edu/                    # البوابات التعليمية الثلاث (الأمن، أدوات العمل، المشاريع والعمل)
│   ├── standards/              # جداول المقاطع والأمبيراج وفق معيار NF C 15-100
│   ├── i18n/                   # قاموس الترجمة الثلاثي (العربية / الفرنسية / الإنجليزية)
│   └── ui/                     # وحدة التحكم بالواجهة والتأطير الآمن للكاميرا وشاشات البداية
├── tests/                      # اختبارات المحاكاة والورشة والامتثال (34 اختباراً آلياً)
├── docs/screenshots/           # لقطات شاشة موثقة للموقع وتطبيق الهاتف
├── releases/                   # حزم Android الكاملة الجاهزة للتثبيت (Release & Debug APKs)
└── capacitor/                  # مشروع Android/Capacitor المحمول بالكامل دون إنترنت
```

---

## 🛠️ التشغيل المحلي والاختبارات

### 1. فحص التوافق والاختبارات الآلية (`34 / 34`)
يتطلب **Node.js 22+** (يعتمد على `--test` ودعم TypeScript المدمج):

```bash
npm run verify
```

### 2. التشغيل المحلي للمعاينة عبر خادم ويب ساكن
```bash
npx serve . -l 4183
# ثم افتح http://127.0.0.1:4183/
```

### 3. مزامنة أندرويد وبناء APK
```bash
cd capacitor
npm install
npm run cap:sync

# بناء نسخة التطوير
cd android
.\gradlew.bat assembleDebug

# بناء نسخة الإصدار الموقّعة (يتطلب وجود keystore.properties وملف .jks محلياً)
.\gradlew.bat assembleRelease
```

> **ملاحظة أمنية:** تم استبعاد ملف التوقيع السري `sanaa2-release.jks` وملف كلمات المرور `keystore.properties` عبر `.gitignore` للحفاظ على أمان الشهادة عند نشر الشيفرة على GitHub.

</div>
