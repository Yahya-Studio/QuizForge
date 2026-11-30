<div dir="rtl">

<p align="center">
  <strong>العربية (الرئيسية)</strong> | <strong><a href="README.en.md">English</a></strong>
</p>

<h1 align="center">QuizForge — منصة إنشاء وإدارة الاختبارات الإلكترونية</h1>

<p align="center">
  منصة ويب حديثة ومتكاملة (Full-Stack SaaS) تتيح إنشاء الاختبارات الإلكترونية وإدارتها ونشرها ومشاركتها، مع تجربة مشاركة خالية من المشتتات، وتصحيح تلقائي آمن على الخادم، ومؤقت تنازلي، ولوحة تحليلات تفصيلية، ودعم كامل للغتين العربية والإنجليزية والوضعين الفاتح والداكن.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Auth.js-v5-7C3AED?style=for-the-badge&logo=auth0&logoColor=white" alt="Auth.js" />
  <img src="https://img.shields.io/badge/Zod-Validation-3E67B1?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/Vitest-3-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
</p>

---

## جدول المحتويات

- [المميزات الأساسية](#المميزات-الأساسية)
- [التقنيات المستخدمة](#التقنيات-المستخدمة)
- [المتطلبات المسبقة](#المتطلبات-المسبقة)
- [التشغيل والإعداد من الصفر](#التشغيل-والإعداد-من-الصفر)
- [متغيرات البيئة](#متغيرات-البيئة)
- [إعداد قاعدة البيانات](#إعداد-قاعدة-البيانات)
- [هيكلة المشروع](#هيكلة-المشروع)
- [الأمان والموثوقية](#الأمان-والموثوقية)
- [الاختبارات والتحقق](#الاختبارات-والتحقق)
- [المساهمة](#المساهمة)
- [الرخصة](#الرخصة)

---

## المميزات الأساسية

- **المصادقة وإدارة الحسابات:** تسجيل حساب جديد، تسجيل دخول آمن عبر `Auth.js` وتشفير `bcryptjs`، حماية المسارات عبر Next.js 16 `proxy.ts`، وتعديل الملف الشخصي.
- **منشئ الاختبارات الاحترافي:**
  - إضافة عنوان الاختبار ووصفه وصورة غلاف اختيارية.
  - دعم أربعة أنواع من الأسئلة: **اختيار من متعدد (Multiple Choice)**، **صح أو خطأ (True / False)**، **متعدد الإجابات الصحيحة (Multiple Select)**، و**الأسئلة المباشرة / الإجابة الكتابية (Direct / Short Answer)** حيث يكتب المشارك إجابته نصياً (مثل أسئلة: لماذا / كيف / ماذا).
  - إمكانية تحديد إجابات نموذجية للتصحيح التلقائي للأسئلة المباشرة أو تركها مفتوحة، وتحديد النقاط وإضافة شرح اختياري لكل سؤال، وإعادة ترتيب الأسئلة.
- **إعدادات متقدمة لكل اختبار:**
  - تحديد مدة زمنية للاختبار مع مؤقت تنازلي حي.
  - خلط ترتيب الأسئلة وخلط خيارات الإجابة عشوائياً لكل محاولة.
  - تحديد درجة النجاح (%) والحد الأقصى لعدد المحاولات.
  - التحكم بالظهور: عام (`PUBLIC`) أو خاص (`PRIVATE` للمستخدمين المسجلين).
  - جدولة تاريخ ووقت بدء الاختبار وانتهائه.
  - التحكم بإمكانية الرجوع للأسئلة السابقة وعرض الشروحات بعد التسليم.
- **تجربة المشاركة والمؤقت:**
  - روابط مشاركة عامة وفريدة (`/q/[slug]`).
  - واجهة إجابة مركزة وخالية من المشتتات مع شريط تقدم، وحفظ تلقائي فوري للإجابات، وإرسال تلقائي عند انتهاء الوقت.
- **النتائج والتحليلات:**
  - حساب الدرجات والنسبة المئوية على الخادم مع حلقة تقدم مرئية وعرض التفسيرات.
  - لوحة تحليلات لصاحب الاختبار تعرض: إجمالي المشاركين، نسبة الإكمال، متوسط الدرجات، معدل النجاح، رسم بياني لتوزيع الدرجات، ودقة كل سؤال.
- **ثنائي اللغة والسمات:** دعم العربية (RTL) والإنجليزية (LTR)، بالإضافة إلى الوضع الداكن والفاتح (`Light / Dark Mode`) دون وميض عند التحميل.

---

## التقنيات المستخدمة

| الطبقة | التقنية |
| --- | --- |
| **الواجهة الأمامية** | Next.js 16 (App Router), React 19, TypeScript |
| **التنسيق والأيقونات** | Tailwind CSS v4, Lucide React |
| **الخلفية (Backend)** | Next.js Server Actions & Route Handlers |
| **قاعدة البيانات و ORM** | PostgreSQL + Prisma ORM (مع Migrations) |
| **المصادقة والتحقق** | Auth.js v5 (`next-auth`), `bcryptjs`, Zod |
| **الاختبارات** | Vitest |

---

## المتطلبات المسبقة

تأكد من توفر الأدوات التالية على نظامك (Linux / macOS / Windows):

- **Node.js** الإصدار `20` أو أحدث
- **npm** (يأتي مع Node.js)
- **PostgreSQL** الإصدار `15` أو أحدث (مثبت محلياً أو عبر **Docker**)

---

## التشغيل والإعداد من الصفر

### 1. استنساخ المستودع وتثبيت الحزم

```bash
git clone https://github.com/Yahya-Studio/QuizForge.git
cd QuizForge
npm install
```

### 2. إعداد ملف متغيرات البيئة

انسخ ملف القالب `.env.example` إلى `.env`:

**على Linux / macOS:**
```bash
cp .env.example .env
```

**على Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

### 3. تجهيز قاعدة البيانات وتشغيل التطبيق

راجع قسم [إعداد قاعدة البيانات](#إعداد-قاعدة-البيانات) أدناه، ثم شغّل خادم التطوير:

```bash
npm run dev
```

افتح المتصفح على الرابط: `http://localhost:3000`

---

## متغيرات البيئة

| المتغير | الوصف | القيمة الافتراضية / مثال |
| --- | --- | --- |
| `DATABASE_URL` | رابط الاتصال بقاعدة بيانات PostgreSQL | `postgresql://postgres:postgres@localhost:5432/quizforge?schema=public` |
| `AUTH_SECRET` | مفتاح سري لتوقيع جلسات Auth.js (يُولّد عبر `npx auth secret`) | سلسلة عشوائية بطول 32+ حرفاً |
| `AUTH_TRUST_HOST` | السماح بتمرير الترويسة محلياً وخلف الوكيل العكسي | `true` |
| `NEXT_PUBLIC_APP_URL` | الرابط الأساسي للتطبيق | `http://localhost:3000` |

---

## إعداد قاعدة البيانات

### الخيار أ: التشغيل السريع عبر Docker (مستحسن)

```bash
docker compose up -d
```

### الخيار ب: استخدام PostgreSQL مثبت محلياً

1. تأكد من تشغيل خدمة PostgreSQL على نظامك.
2. أنشئ قاعدة بيانات فارغة باسم `quizforge`:
   ```bash
   createdb -U postgres quizforge
   ```
   أو عبر `psql`:
   ```sql
   CREATE DATABASE quizforge;
   ```
3. حدّث `DATABASE_URL` في ملف `.env` باسم المستخدم وكلمة المرور والمنفذ الخاص بك.

### تطبيق الترحيلات (Migrations) والبيانات الأولية

```bash
npx prisma generate
npx prisma migrate dev
```

*(اختياري)* إضافة مستخدم تجريبي (`demo@quizforge.dev` / `DemoPass123`) واختبار نموذجي:

```bash
npx tsx prisma/seed.ts
```

---

## هيكلة المشروع

```text
QuizForge/
├── prisma/
│   ├── migrations/              # ترحيلات قاعدة بيانات PostgreSQL
│   ├── schema.prisma            # نماذج البيانات (User, Quiz, Question, AnswerOption, QuizAttempt, SubmittedAnswer)
│   └── seed.ts                  # سكريبت البيانات التجريبية الاختياري
├── src/
│   ├── actions/                 # Server Actions (المصادقة، إدارة الاختبارات، الإضافة المباشرة للأسئلة)
│   ├── app/
│   │   ├── api/                 # مسارات API (Auth.js، بدء المحاولة، حفظ الإجابة، التسليم)
│   │   ├── dashboard/           # لوحة التحكم، محرر الاختبارات، لوحة التحليلات
│   │   ├── explore/             # دليل الاختبارات العامة
│   │   ├── login/               # تسجيل الدخول
│   │   ├── register/            # إنشاء حساب جديد
│   │   ├── q/[slug]/            # صفحة الاختبار، واجهة المشاركة، صفحة النتائج
│   │   ├── settings/            # إعدادات الملف الشخصي
│   │   ├── globals.css          # متغيرات الألوان ودعم الوضعين الداكن والفاتح
│   │   └── layout.tsx           # التخطيط الرئيسي ودعم RTL/LTR
│   ├── components/              # مكونات قابلة لإعادة الاستخدام (Navbar, QuizEditor, QuizRunner, QuickAddQuestionDialog...)
│   ├── lib/
│   │   ├── __tests__/           # اختبارات الوحدة
│   │   ├── attempt-service.ts   # خدمة إنهاء المحاولة والتصحيح الذري
│   │   ├── auth.ts              # إعدادات Auth.js
│   │   ├── i18n.ts              # قاموس اللغتين العربية والإنجليزية
│   │   ├── i18n-server.ts       # قراءة اللغة على الخادم
│   │   ├── prisma.ts            # عميل Prisma Singleton
│   │   ├── quiz-engine.ts       # محرك التصحيح، الخلط، والتحقق من الصلاحيات
│   │   └── validations.ts       # مخططات التحقق باستخدام Zod
│   └── proxy.ts                 # حماية المسارات (Next.js 16 Proxy)
├── .env.example                 # قالب متغيرات البيئة
├── docker-compose.yml           # حاوية PostgreSQL للتشغيل السريع
├── LICENSE                      # رخصة MIT
├── README.md                    # التوثيق الرئيسي (العربية)
└── README.en.md                 # التوثيق بالإنجليزية
```

---

## الأمان والموثوقية

- **عدم تسريب الإجابات:** لا يتم إرسال حقل `isCorrect` أو `explanation` إلى المتصفح قبل تسليم الاختبار.
- **التصحيح على الخادم:** تُحسب جميع الدرجات والنسب المئوية وحالة النجاح على الخادم فقط.
- **منع الإرسال المتزامن المكرر:** تستخدم `finalizeAttempt` معاملة ذرية (`prisma.$transaction` مع `updateMany` مشروط بحالة `IN_PROGRESS`) لضمان عدم تكرار التصحيح.
- **التحقق من الملكية والمدخلات:** تتحقق جميع إجراءات الخادم ومسارات API من صحة المدخلات عبر `Zod` ومن ملكية الموارد وصلاحيات الوصول.

---

## الاختبارات والتحقق

```bash
# تشغيل اختبارات الوحدة (Vitest)
npm test

# فحص أنواع TypeScript
npx tsc --noEmit

# فحص جودة الكود (ESLint)
npm run lint

# بناء نسخة الإنتاج
npm run build
```

---

## المساهمة

نرحب بمساهماتكم!

1. قم بعمل Fork للمستودع.
2. أنشئ فرعاً جديداً لميزتك (`git checkout -b feature/amazing-feature`).
3. اعتمد تغييراتك (`git commit -m "Add amazing feature"`).
4. ادفع الفرع (`git push origin feature/amazing-feature`) وافتح Pull Request.

---

## الرخصة

هذا المشروع مرخص بموجب رخصة **MIT** — حقوق النشر © 2026 **[Yahya-Studio](https://github.com/Yahya-Studio)**. راجع ملف [LICENSE](LICENSE) للتفاصيل.

</div>
