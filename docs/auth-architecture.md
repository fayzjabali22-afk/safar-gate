# وثيقة الهندسة الفنية: شجرة المصادقة والتسجيل الموحدة (ARTA-002)

هذا المستند هو المرجع السيادي الرسمي للبنية الفنية والهيكلية لعملية الدخول والتسجيل الموحدة لجميع الأدوار (مسافر وناقل) في نظام "سفريات"، بالإضافة إلى بوابة الدخول المحصنة للمشرف.

---

### شجرة الرسم التقني (Technical Architecture Tree)

هذا الرسم يوضح المسار الموحد الذي يسلكه المستخدم منذ لحظة وصوله للنظام.

```
/ (نقطة الدخول الأولى) -> [src/app/page.tsx]
│
├── 🔘 **اختيار الدور (مسافر / ناقل)**
│   │   // توجيه بصري فقط، لا يؤثر على المنطق
│   └── ➡️ REDIRECT TO -> /login
│
└── 🚪 **بوابة الدخول الموحدة** -> [src/app/login/page.tsx]
    │
    ├── 📱 **إدخال رقم الهاتف**
    │   └── 🔎 LOGIC: calls getUserByPhone(phoneNumber) -> [src/firebase/non-blocking-login.ts]
    │
    ├── 🤔 **هل الرقم موجود؟**
    │   │
    │   ├── ✅ **نعم (مستخدم عائد):**
    │   │   ├── 1. Fetches user document.
    │   │   ├── 2. Reads 'role' field.
    │   │   └── 3. [توجيه ذكي]:
    │   │       ├── role='carrier'  -> REDIRECT TO /carrier
    │   │       └── role='traveler' -> REDIRECT TO /dashboard
    │   │
    │   └── ❌ **لا (مستخدم جديد):**
    │       ├── 1. Show registration form (الاسم، تحديد الدور).
    │       ├── 2. LOGIC: calls registerDirectUser(...) -> [src/firebase/non-blocking-login.ts]
    │       ├── 3. Creates new user document in Firestore.
    │       └── 4. [توجيه ذكي]:
    │           ├── role='carrier'  -> REDIRECT TO /carrier (with Toast alert)
    │           └── role='traveler' -> REDIRECT TO /dashboard
    │
    └── 🛡️ **قلعة المشرف (Admin Citadel) - [مسار منفصل]**
        │
        └── 🔐 **تسجيل الدخول (Login)** -> [src/app/admin/login/page.tsx]
            └── المنطق:
                ├── 1. calls initiateEmailSignIn()
                └── 2. [تحقق مزدوج]: Fetches user doc and validates role is 'admin' or 'owner'.

---

### الملفات السيادية المتحكمة بالعملية

*   **`src/firebase/non-blocking-login.ts`**:
    *   **الوظيفة:** هو العقل المدبر لعملية الدخول. يحتوي على الدوال الأساسية:
        *   `getUserByPhone`: للبحث عن المستخدم في قاعدة البيانات.
        *   `registerDirectUser`: لإنشاء ملف مستخدم جديد للمستخدمين الجدد.
        *   `ensureAnonymousAuth`: لتوفير جلسة مؤقتة آمنة قبل التسجيل.

*   **`src/app/login/page.tsx`**:
    *   **الوظيفة:** هي نقطة التفاعل الوحيدة للمستخدم العادي. تحتوي على واجهة إدخال رقم الهاتف ونموذج التسجيل للمستخدمين الجدد.

*   **`firestore.rules`**:
    *   **الوظيفة:** يعمل كحارس أمني لقاعدة البيانات، ويضمن أن المستخدمين الجدد لا يمكنهم منح أنفسهم صلاحيات غير مسموح بها عند التسجيل.

*   **`src/hooks/use-user-profile.ts`**:
    *   **الوظيفة:** بعد تسجيل الدخول (في الشاشات الداخلية)، يقوم هذا الهوك بجلب ملف تعريف المستخدم من Firestore لتوفير بياناته (مثل الاسم والدور) لباقي مكونات التطبيق.
```