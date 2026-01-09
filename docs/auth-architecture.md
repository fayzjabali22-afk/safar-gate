# وثيقة الهندسة الفنية: شجرة المصادقة والتسجيل (ARTA-001)

هذا المستند هو المرجع السيادي الرسمي للبنية الفنية والهيكلية لعمليات تسجيل الدخول وإنشاء الحسابات لجميع الأدوار في نظام "سفريات".

---

### شجرة الرسم التقني (Technical Architecture Tree)

هذا الرسم يوضح المسارات والملفات المسؤولة عن كل عملية مصادقة وتسجيل.

```
/ (نقطة الدخول)
│
├── 🚪 **بوابة المسافر (Traveler Portal)**
│   │
│   ├── 📝 **التسجيل (Signup)**
│   │   ├── الواجهة: /signup -> [src/app/signup/page.tsx]
│   │   └── المنطق: calls initiateEmailSignUp(..., { role: 'traveler' })
│   │
│   └── 🔐 **تسجيل الدخول (Login)**
│       ├── الواجهة: /login -> [src/app/login/page.tsx]
│       └── المنطق: calls initiateEmailSignIn()
│
├── 🚚 **بوابة الناقل (Carrier Portal)**
│   │
│   ├── 📝 **التسجيل (Signup)**
│   │   ├── الواجهة: /carrier-signup -> [src/app/carrier-signup/page.tsx]
│   │   └── المنطق: calls initiateEmailSignUp(..., { role: 'carrier' })
│   │
│   └── 🔐 **تسجيل الدخول (Login)**
│       ├── الواجهة: /carrier-login -> [src/app/carrier-login/page.tsx]
│       └── المنطق: calls initiateEmailSignIn()
│
└── 🛡️ **قلعة المشرف (Admin Citadel)**
    │
    ├── 🔐 **تسجيل الدخول (Login)**
    │   ├── الواجهة: /admin/login -> [src/app/admin/login/page.tsx]
    │   └── المنطق:
    │       ├── 1. calls initiateEmailSignIn()
    │       └── 2. [تحقق مزدوج]: Fetches user doc and validates role is 'admin' or 'owner'.
    │
    └── ✨ **الترقية (Promotion) - [خارج النظام]**
        └── الأداة: [scripts/promote-user.js]
            └── الإجراء: يتصل مباشرة بـ Firestore لترقية دور المستخدم إلى 'owner'.

---

### الملفات السيادية المتحكمة بالعملية

*   **`src/firebase/non-blocking-login.ts`**:
    *   **الوظيفة:** يحتوي على الدماغ المنطقي لعمليات التسجيل والدخول (`initiateEmailSignUp`, `initiateEmailSignIn`). هو المسؤول عن التواصل المباشر مع Firebase Authentication وإنشاء ملفات المستخدمين الأولية.

*   **`src/firestore.rules`**:
    *   **الوظيفة:** يعمل كحارس أمني لقاعدة البيانات. يفرض القواعد التي تسمح بإنشاء الحسابات، ويمنع أي مستخدم من منح نفسه صلاحيات "مدير" عند التسجيل.

*   **`src/hooks/use-user-profile.ts`**:
    *   **الوظيفة:** بعد تسجيل الدخول، يقوم هذا الهوك بجلب ملف تعريف المستخدم من Firestore لتحديد دوره وتوجيهه إلى الواجهة الصحيحة (لوحة تحكم المسافر، الناقل، أو المشرف).

*   **`src/hooks/use-admin.ts`**:
    *   **الوظيفة:** حارس مخصص لواجهة المشرف. يتأكد بشكل مستمر من أن المستخدم الحالي يمتلك صلاحيات 'admin' أو 'owner'، ويقوم بطرد أي شخص غير مصرح له فوراً.
```