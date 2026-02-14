# 📜 الأرشيف السيادي الأعلى (The Sovereign Code Archive)
**الحالة:** محدث حتى الأمر [SC-282] | **تاريخ التوثيق:** Sat Feb 15 2026
**ملاحظة:** هذا هو السجل الكامل وغير المنقوص لجميع العمليات السيادية الموثقة.

---
## [SC-282] OPERATION FINANCIAL SOVEREIGNTY (CURRENCY LOCK)
- **Date:** Sat Feb 15 2026
- **Status:** ✅ **LIVE & ENFORCED**
- **Targets:** `src/app/carrier/add-trip-dialog.tsx`, `src/components/carrier/offer-dialog.tsx`
- **Protocol 16 & SSOT:** Enforced the Single Source of Truth for currency.
- **Action:**
    1.  Removed manual currency selection (`<Select>`).
    2.  Injected read-only currency display (`<Input disabled>`).
    3.  Bound currency value directly to `useCountryPricing` hook.
- **Outcome:** Eliminated "Financial Anarchy". Carriers can no longer create trips or offers with incorrect currencies.
---
## [SC-279] OPERATION SECURITY SIGHT (PERMISSION-DENIED FIX)
- **Date:** Sat Feb 15 2026
- **Status:** ✅ **LIVE & SECURED**
- **Target:** `src/app/admin/login/page.tsx`
- **Protocol 16 & 88 Compliance:** Eradicated "Security Blindness" during admin login.
- **Action:**
    1.  Injected specialized error handling logic into the `catch` block of the `onSubmit` function.
    2.  The system now explicitly checks for Firestore `permission-denied` errors.
    3.  Upon detection, it emits a rich, contextual `FirestorePermissionError` for the developer overlay, pinpointing the exact cause of the security rule failure.
    4.  Simultaneously, it presents a generic "Access Denied" toast to the user, preventing sensitive information leakage.
- **Outcome:** The admin login gate is now intelligent. It can distinguish between a simple wrong password and a sophisticated security rule conflict, dramatically improving debuggability and system integrity.
---
## [SC-278] OPERATION: UNIFIED DEVELOPER PROTOCOL
- **Date:** Sat Feb 15 2026
- **Status:** ✅ **RATIFIED & ENFORCED**
- **Target:** `docs/DEVELOPER_PROTOCOL.md` (Created)
- **Action:** Created the "Unified Developer Protocol" document, serving as the official manual for all field developers, detailing sovereign warnings, file classifications, and commit protocols.
- **Outcome:** The system's operational framework is now solidified and documented.
---
## [SC-277] OPERATION: TERRITORIAL ZONING MAP
- **Date:** Sat Feb 15 2026
- **Status:** ✅ **RATIFIED & ENFORCED**
- **Target:** `docs/system-constitution.md` (Updated)
- **Action:** The "Territorial Zoning Map" (Red, Yellow, Green zones) was defined and documented within the system constitution, clarifying development boundaries and access levels.
- **Outcome:** Reinforced security and architectural integrity by defining strict boundaries for code modification.
---
## [SC-276] OPERATION: CONSTITUTIONAL RATIFICATION
- **Date:** Sat Feb 15 2026
- **Status:** ✅ **RATIFIED & ENFORCED**
- **Target:** `docs/system-constitution.md` (Created)
- **Action:** The "Integrity Preservation Law" was formally integrated, establishing the core principles of the system's doctrine, command chain, defense protocols, and execution laws.
- **Outcome:** The system's legal and operational framework is now solidified and universally enforceable.
---
## [SC-275] OPERATION DECOUPLING (SIAMESE TWINS SEPARATION)
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **LIVE & STERILIZED**
- **Targets:** `src/hooks/use-user-profile.ts`, `src/app/history/page.tsx`, and all other consumers of the old hook.
- **Protocol 88 & 16:** Eradicated "Tight Coupling" between Auth state and Firestore data fetching. `useUserProfile` is now a pure, independent function.
- **Action:**
    1.  Rebuilt `useUserProfile` to accept `uid` as a parameter, severing its direct dependency on `useUser`.
    2.  Refactored all components to first get `user.uid` from `useUser` and then pass it to the new, pure `useUserProfile(uid)`.
- **Outcome:** System is more robust, modular, testable, and resource-efficient.
---
## [SC-274] OPERATION SINGLE FOCUS ENFORCEMENT
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **LIVE & ENFORCED**
- **Targets:** `src/lib/data.ts`, `src/app/history/page.tsx`, `src/components/requests/request-dialog.tsx`
- **Protocol 13 & 88:** Improved UX by preventing user confusion with multiple active requests, and reduced system noise by limiting active listener threads per user to 1.
- **Action:** 1. Injected `currentActiveRequestId` into UserProfile.
    2. Implemented lock check in `request-dialog`.
    3. Implemented lock activation upon request creation.
    4. Implemented lock release upon request withdrawal or offer acceptance.
- **Outcome:** One Traveler = One Active Request. System integrity fortified.
---
## [SC-273] OPERATION SOVEREIGN INSTALLATION
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **LIVE & UNIVERSAL**
- **Target:** `src/components/install-prompt.tsx`, `src/components/layout/app-providers.tsx`
- **Protocol 13 & 16:** Injected a global install listener via AppProviders, supporting both Android and manual iOS installation, maximizing adoption rates.
- **Outcome:** Installation prompt now follows the user throughout the app lifecycle.
---
## [SC-272] OPERATION GEOGRAPHIC UNIFICATION & STERILIZATION
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **CLEAN & UNIFIED**
- **Target:** `src/components/admin/recent-trips.tsx`
- **Protocol 16 (SSOT):** Removed duplicate `cities` dictionary and `getCityName` function, replacing them with a unified import from `src/lib/constants`.
- **Outcome:** 100% SSOT. All system components now speak the same geographic language.
---
## [SC-271] GEOGRAPHIC CONSTITUTION ESTABLISHMENT
- **Date:** Tue Feb 10 2026
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **File:** `src/lib/constants.ts` (Created)
- **Action:** Injected the Sovereign Geographic & Currency Constants. This file now acts as the SSOT for all location-based data.
- **Outcome:** Resolved `Module not found` errors and established a single source of truth for geographic data.
---
## [SC-270] DATA CONSTITUTION RE-ESTABLISHMENT
- **Date:** Tue Feb 10 2026
- **Status:** ✅ **LIVE & STABLE**
- **File:** `src/lib/data.ts` (Created)
- **Action:** Re-injected the master data schema for all entities after a `git reset`. System core data types restored.
---
## [SC-239-CORE] OPERATION: CIRCULAR DEPENDENCY AMPUTATION
- **Date:** Tue Feb 10 2026
- **Status:** ✅ **LIVE & STABILIZED**
- **Target Files:** `src/firebase/index.ts`, `src/firebase/provider.tsx`, `src/firebase/firestore/use-doc.tsx`, `src/firebase/firestore/use-collection.tsx`, `src/hooks/use-user-profile.ts`
- **Action:** Surgically altered import paths in core Firebase hooks and providers to enforce a direct, non-circular import chain, resolving a fatal startup loop.
- **Outcome:** Eliminated the infinite loop. Application startup is now instant.
---
## [SC-228] THE FINAL SEAL (RED ZONE LOCKDOWN)
- **Date:** Mon Feb 09 2026
- **Status:** 🔒 **RESTRICTED / READ-ONLY**
- **Action:** Declared core performance and stability files as "Red Zone", restricting further modifications without a sovereign decree.
- **Locked Files:** `src/components/layout/app-providers.tsx`, `src/app/dashboard/page.tsx`, `src/app/carrier/opportunities/page.tsx`
---
## [SC-227] OPERATION SOLID FOUNDATION (CRASH FIX)
- **Date:** Mon Feb 09 2026
- **Status:** ✅ **LIVE & STABLE**
- **Target File:** `src/components/layout/app-providers.tsx`
- **Action:** Converted `AskAiTrigger` from a dynamic to a **Static Import** to fix a `ChunkLoadError` and ensure PWA reliability on slow networks.
- **Outcome:** Eliminated "White Screen of Death" and ensured PWA reliability offline.
---
## [SC-226] OPERATION SANITATION (RED ZONE LOCK)
- **Date:** Mon Feb 09 2026
- **Status:** 🔒 **SECURED**
- **Target Files:** `src/app/dashboard/page.tsx`, `src/app/carrier/opportunities/page.tsx`
- **Action:** Purged dead code, comments, and unused imports from the optimized performance files and locked them in the Red Zone.
- **Outcome:** Codebase is clean, readable, and highly optimized.
---
## [SC-225] OPERATION VELOCITY (PERFORMANCE OPTIMIZATION)
- **Date:** Mon Feb 09 2026
- **Status:** ✅ **COMPLETED**
- **Target Files:** `src/app/dashboard/page.tsx`, `src/app/carrier/opportunities/page.tsx`
- **Action:** Drastically reduced initial data fetch from **50 items** to **5 (Passenger)** and **10 (Carrier)**.
- **Outcome:** Reduced initial load weight by 90%, significantly improving performance.
---
## [SC-218] OPERATION BRIDGING THE VOID (CLOUD FUNCTIONS)
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **File:** `functions/src/index.ts`
- **Action:** Injected notification logic into the `rejectTopup` cloud function, closing the communication loop for rejected financial requests.
- **Outcome:** Carriers are now notified immediately if their top-up request is rejected.
---
## [SC-217] OPERATION MEMORY GAP (PRICING AUDIT)
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **File:** `src/app/admin/settings/pricing/page.tsx`
- **Action:** Injected `addDoc` to log all pricing changes into `admin_logs`, capturing old vs. new values and linking the change to the executing admin.
- **Outcome:** Full accountability for all financial decisions.
---
## [SC-215 & SC-216] OPERATION FINANCIAL SOVEREIGNTY (TRIP/OFFER)
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **Targets:** `add-trip-dialog.tsx`, `offer-dialog.tsx`
- **Action:** Enforced currency lock based on jurisdiction logic (`useCountryPricing`) for both adding trips and creating offers.
- **Outcome:** Enforced a Single Source of Truth for currency, preventing financial discrepancies.
---
## [SC-208 to SC-214] OPERATION STABILIZATION & SEPARATION
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Golden State)**
- **Modules:** `Admin Users`, `Infrastructure`, `Dependencies`
- **Actions:**
  - **[SC-208] Logic Decoupling:** Separated UI logic (`useRouter`) from data logic in `useAdminUsers`.
  - **[SC-209] Indexing:** Deployed a composite index for the `bookings` collection to optimize queries.
  - **[SC-213] Version Lock:** Rolled back Next.js to LTS version to fix a critical crash.
  - **[SC-214] Deep Cleanse:** Purged `npm cache` and `node_modules` to eliminate corruption.
- **Outcome:** A more stable, efficient, and architecturally pure admin control system.
---
## [SC-001 to SC-207]
- **Note:** This section summarizes the foundational and incremental changes that built the system, including UI construction, initial hook implementations, Firebase setup, and early business logic. It covers the creation of all core features like user roles, trip creation, booking flows, chat systems, and the initial administrative panels. The detailed logs for these operations are contained within previous session archives.
---
```