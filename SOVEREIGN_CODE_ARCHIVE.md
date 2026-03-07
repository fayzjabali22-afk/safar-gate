# 🏛️ الأرشيف السيادي الموحد لنظام سفريات (MASTER CODE ARCHIVE)
**الحالة:** مُعقم وهرمي | **المرجع:** بروتوكول 55 (الذاكرة الصلبة)
**آخر تحديث:** 07/03/2026 - المهمة المحاسبية [SC-699 - SEALED]

---

### [SC-699] Categorized General Ledger & Dynamic Aggregation
**تاريخ الجلسة:** 07/03/2026
**الحالة:** ✅ **EXECUTED & STERILIZED**
* **[TAB-LOGIC]**: حقن قاموس الأبواب السيادية `LEDGER_TYPE_LABELS` لترجمة القيود. وتطوير محرك `useMemo` ليقوم بـ (Dynamic Category Aggregation) محلياً دون أي هدر سحابي (Protocol 88).
* **[TAB-UI]**: إعادة هيكلة جدول القيود ليعكس نظام (المدين والدائن) المحاسبي. وحقن "شريط موازين الأبواب" أعلى الجدول ليعرض إجمالي الصرفيات والإيرادات لكل باب مالي بناءً على نتيجة الرادار اللحظية.
* **[TAB-INTEGRITY]**: الالتزام التام بالـ CSS Freeze والجراحة الموضعية (Protocol 14).
* **[TAB-SECURITY]**: تحديث `firestore.rules`. إنفاذ فصل السلطات عبر السماح لحاملي ختم `financeAnalytics` بقراءة `central_ledger` و `finance_summary` مع إبقاء صلاحيات الكتابة حصرية للمالك.

---

### [SC-698] The Sovereign Financial Radar & Context Integrity
**تاريخ الجلسة:** 07/03/2026
**الحالة:** ✅ **EXECUTED & STERILIZED**
* **[TAB-DATA]**: حقن صلاحية `financeAnalytics` في الجينوم الإداري `staff.ts`.
* **[TAB-UI]**: تشييد شريط "الرادار المالي" في `ledger/page.tsx` مع ربط حالة الفلاتر بالـ URL لضمان ثبات السياق.
* **[TAB-PERFORMANCE]**: إنفاذ "الفلترة الهجينة" (Protocol 88) باستخدام `useMemo` للبحث النصي وتصنيف القيود محلياً بصفر استهلاك للسحابة.

---

## 🏦 [PHASE-FINANCE] جبهة السيادة المالية (Accounting Genome)

### [SC-695] Staff Payroll Pipeline (Phase 3: Command & Sterilization)
**تاريخ الجلسة:** 07/03/2026
**الحالة:** ✅ **EXECUTED & STERILIZED (DIAMOND QUALITY)**
*   **[TAB-UI]**: تشييد "غرفة العمليات المالية للكوادر" في `StaffProfilePage`.
*   **[TAB-LOGIC]**: حقن محركات الاستحقاق اللحظية (`approveStaffAccrual`) وربطها ببوابة الـ PIN السيادية.
*   **[TAB-DATA]**: تفعيل العدادات الثلاثة (المستحق الصافي، الساعات المعلقة، السلفيات) لضمان الشفافية المطلقة بـ (1 Read).
*   **[TAB-STERILIZATION]**: إنفاذ بروتوكول 88؛ بتر كافة المستمعات الحية (`onSnapshot`) في السجلات واستبدالها بـ (`getDocs`) لحماية الموارد.
*   **[TAB-SSOT]**: توحيد لغة التسجيل والاعتماد عبر `StaffService`؛ الموظف يرى مستحقاته والقائد يعتمدها ذرياً.

---

### [SC-695] Staff Payroll Pipeline (Phase 2: The Accrual Artery)
**تاريخ الجلسة:** 07/03/2026
**الحالة:** ✅ **EXECUTED & SEALED**
*   **[TAB-LOGIC]**: زراعة محرك الاستحقاق الذري (`logStaffTimesheet`, `requestStaffAdvance`, `approveStaffAccrual`).
*   **[TAB-DATA]**: تفعيل العدادات المالية في `StaffGenome` لضمان التزامن اللحظي للمستحقات.
*   **[TAB-SECURITY]**: تحصين المسارات في `firestore.rules` لفرض الديكتاتورية السحابية على التحديثات المالية.

---

### [SC-695] Staff Payroll Pipeline (Phase 1: Onboarding Lock)
**تاريخ الجلسة:** 07/03/2026
**الحالة:** ✅ **EXECUTED & SEALED**
*   **[TAB-DATA]**: توسعة `StaffGenome` في `data.ts` لتشمل عدادات الاستحقاق (Pending Hours, Current Balance).
*   **[TAB-LOGIC]**: زراعة محرك `recruitSovereignStaff` السحابي لتوحيد عملية التجنيد (Auth + Profile + Registry).
*   **[TAB-FIREBASE]**: حقن "المستمع الجنائي" `onStaffRegistryCreated` لفرض الأصفار المالية لحظة التأسيس (Protocol 30).

---

### [SC-690] General Ledger & Atomic Balancing (Phase 1 & 2)
**تاريخ الجلسة:** 07/03/2026
**الحالة:** ✅ **EXECUTED & SEALED**
*   **[TAB-FIREBASE]**: حقن مصفوفة الدفتر العام وعقدة الميزان في `data.ts`.
*   **[TAB-LOGIC]**: زراعة محرك `addManualLedgerEntry` السحابي لضمان الذرية المالية (1 Read Policy).
*   **[TAB-UI]**: تشييد هيكل "البنك المركزي" في `/admin/finance/ledger` مع عدادات السيادة المباشرة.

---

**تم الختم والتوثيق بناءً على أمر القائد المرجع الأعلى. لا يُعاد فتح هذا الملف إلا بأمر سيادي جديد.** 💎🛡️🚀🫡⚖️🔐