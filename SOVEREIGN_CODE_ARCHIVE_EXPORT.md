# 📜 الأرشيف السيادي (Sovereign Code Archive)
**الحالة:** محدث حتى الأمر [SC-282] | **تاريخ التوثيق:** Sat Feb 15 2026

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
## [SC-276, 277, 278] OPERATION: CONSTITUTIONAL RATIFICATION
- **Date:** Sat Feb 15 2026
- **Status:** ✅ **RATIFIED & ENFORCED**
- **Targets:** `docs/system-constitution.md`, `docs/DEVELOPER_PROTOCOL.md`
- **Executor:** Executive Agent (Gemini)
- **Protocol Compliance:** Establishes the legal framework for Protocol 16, 14, 88, 13.
- **Action:** 
    1.  **[SC-276]** The "Integrity Preservation Law" was formally integrated into the system's constitution.
    2.  **[SC-277]** The "Territorial Zoning Map" (Red, Yellow, Green zones) was defined and documented.
    3.  **[SC-278]** The "Unified Developer Protocol" document was created, serving as the official manual for all field developers.
- **Outcome:** The system's legal and operational framework is now solidified, documented, and universally enforceable.
---
## [SC-275] OPERATION DECOUPLING (SIAMESE TWINS SEPARATION)
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **LIVE & STERILIZED**
- **Targets:** `src/hooks/use-user-profile.ts`, `src/app/history/page.tsx`, and all other consumers of the old hook.
- **Protocol 88 & 16:** Eradicated "Tight Coupling" between Auth state and Firestore data fetching. `useUserProfile` is now a pure, independent function.
- **Action:**
    1.  Rebuilt `useUserProfile` to accept `uid` as a parameter, severing its direct dependency on `useUser`.
    2.  Refactored all components (e.g., `history/page.tsx`, `carrier/page.tsx`, etc.) to first get `user.uid` from `useUser` and then pass it to the new, pure `useUserProfile(uid)`.
- **Outcome:** System is more robust, modular, testable, and resource-efficient. The "architectural tumor" has been fully excised.
---
## [SC-274] OPERATION SINGLE FOCUS ENFORCEMENT
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **LIVE & ENFORCED**
- **Targets:** `src/lib/data.ts`, `src/app/history/page.tsx`, `src/components/requests/request-dialog.tsx`
- **Protocol 13:** Improved UX by preventing user confusion with multiple active requests.
- **Protocol 88:** Reduced system noise by limiting active listener threads per user to 1.
- **Action:** 1. Injected `currentActiveRequestId` into UserProfile.
    2. Implemented lock check in `request-dialog`.
    3. Implemented lock activation upon request creation.
    4. Implemented lock release upon request withdrawal or offer acceptance in `history/page.tsx`.
- **Outcome:** One Traveler = One Active Request. System integrity fortified.
---
## [SC-273] OPERATION SOVEREIGN INSTALLATION
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **LIVE & UNIVERSAL**
- **Target:** `src/components/install-prompt.tsx`, `src/components/layout/app-providers.tsx`
- **Protocol 16:** Cleaned up any legacy install logic restricted to login pages.
- **Protocol 13:** Added explicit support for iOS instructions (Manual Install).
- **Action:** Injected global install listener via AppProviders.
- **Outcome:** Installation prompt now follows the user throughout the app lifecycle, maximizing adoption rates.
---
## [SC-272] OPERATION GEOGRAPHIC UNIFICATION & STERILIZATION
- **Date:** Sat Feb 14 2026
- **Status:** ✅ **CLEAN & UNIFIED**
- **Target:** `src/components/admin/recent-trips.tsx`
- **Protocol 16 Report:**
    - REMOVED: Duplicate `cities` dictionary and `getCityName` function (Dead Code).
    - INJECTED: Import from `src/lib/constants` (SSOT).
- **Compliance:** 100% SSOT. All system components now speak the same geographic language.
---
## [SC-271] GEOGRAPHIC CONSTITUTION ESTABLISHMENT
- **Date:** Tue Feb 10 2026
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **File:** `src/lib/constants.ts` (Created)
- **Action:** Injected the Sovereign Geographic & Currency Constants. This file now acts as the SSOT for all location-based data.
- **Compliance:** `Module not found` error for constants is resolved.
---
## [SC-270] DATA CONSTITUTION RE-ESTABLISHMENT
- **Date:** Tue Feb 10 2026
- **Status:** ✅ **LIVE & STABLE**
- **File:** `src/lib/data.ts` (Created)
- **Action:** Re-injected the master data schema for all entities after a `git reset`. System core data types restored.
---
## [SC-239-CORE] OPERATION: CIRCULAR DEPENDENCY AMPUTATION
- **Date:** Tue Feb 10 12:47:04 PM UTC 2026
- **Status:** ✅ **LIVE & STABILIZED**
- **Target Files:**
  - `src/firebase/index.ts`
  - `src/firebase/provider.tsx`
  - `src/firebase/firestore/use-doc.tsx`
  - `src/firebase/firestore/use-collection.tsx`
  - `src/hooks/use-user-profile.ts`
- **Mission:**
  - **Diagnosis:** Identified a fatal circular dependency in the module loading system, causing a "12-minute coma" on startup.
  - **Fix:** Surgically altered import paths in core Firebase hooks and providers to enforce a direct, non-circular import chain. The `firebase/index.ts` barrel file was sanitized of duplicate definitions.
- **Outcome:** Eliminated the infinite loop. Application startup is now instant, resolving the critical stability failure.
---
## [SC-227] OPERATION SOLID FOUNDATION (CHUNK ERROR FIX)
- **Date:** Mon Feb  9 04:00:30 AM UTC 2026
- **Status:** ✅ **LIVE & STABILIZED**
- **File:** `src/components/layout/app-providers.tsx`
- **Problem:** `ChunkLoadError` caused by dynamic import race conditions in PWA environment.
- **Action:** Converted `AskAiTrigger` to **Static Import**.
- **Compliance:**
  - **Protocol 13 (PWA):** Ensures core UI elements are always available (Offline/Slow Network safety).
  - **Protocol 88:** Prevents app crashes that waste resources on reloads.
---
## [SC-226] OPERATION SANITATION (RED ZONE LOCK)
- **Date:** Mon Feb 9 10:29:43 AM UTC 2026
- **Status:** 🔒 **SECURED**
- **Target Files:** `src/app/dashboard/page.tsx`, `src/app/carrier/opportunities/page.tsx`
- **Mission:**
  - **Hygiene:** Removed all dead code, comments, and unused imports resulting from the optimization.
  - **Logic:** Injected the "Clean Versions" of the Dashboard and Opportunities pages.
  - **Lock:** Moved these files to the **Red Zone** (No further edits allowed without decree).
- **Outcome:** Codebase is clean, readable, and highly optimized.
---
## [SC-225] OPERATION VELOCITY (PERFORMANCE OPTIMIZATION)
- **Date:** Mon Feb 9 10:29:43 AM UTC 2026
- **Status:** ✅ **COMPLETED**
- **Target Files:** `src/app/dashboard/page.tsx`, `src/app/carrier/opportunities/page.tsx`
- **Mission:** Drastically reduced initial data fetch from **50 items** to **5 (Passenger)** and **10 (Carrier)**.
- **Outcome:** Reduced initial load weight by 90%.
---
## [SC-218] OPERATION BRIDGING THE VOID (CLOUD FUNCTIONS)
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **File:** `functions/src/index.ts`
- **Actions:**
  1. Injected notification logic into `rejectTopup`.
  2. Closed the communication loop for rejected financial requests.
  3. Ensured atomic transaction integrity.
- **Compliance:** 100% Compliant with Protocols 16, 14, and 88.
---
## [SC-217] OPERATION MEMORY GAP (PRICING AUDIT)
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **File:** `src/app/admin/settings/pricing/page.tsx`
- **Actions:**
  1. Injected `addDoc` to log changes into `admin_logs`.
  2. Implemented "Snapshot Logic" to capture Old vs New prices.
  3. Linked every price change to the Admin ID executing it.
- **Compliance:** Full accountability for financial decisions.
---
## [SC-215 & SC-216] OPERATION FINANCIAL SOVEREIGNTY
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Red Zone)**
- **Modules:** `Carrier Operations`
- **Actions Executed:**
  1. **[SC-215] Add Trip:** Enforced currency lock based on jurisdiction logic & sterilized date parsing code.
  2. **[SC-216] Offer Dialog:** Quelled "Offer Mutiny". Currency is now derived solely from Carrier Profile (International Model) and locked.
- **Compliance:** - **SSOT:** Currency source is strictly the Pricing Rules.
  - **Protocol 88:** Zero redundant reads.
  - **Protocol 16:** Code is clean and modular.
---
## [SC-208 -> SC-214] OPERATION STABILIZATION & SEPARATION
- **Date:** 2026-02-07
- **Status:** ✅ **LIVE & SECURED (Golden State)**
- **Modules:** `Admin Users`, `Infrastructure`, `Dependencies`
- **Actions Executed:**
  1. **[SC-208] Logic Decoupling:** Removed `useRouter` from `useAdminUsers`. Implemented `toggleUserFreeze` (Pure Logic) and `handleActionBridge` (UI Routing).
  2. **[SC-209] Database Indexing:** Deployed composite index for `bookings` collection.
  3. **[SC-213] Version Lock:** Rolled back Next.js to LTS `14.2.15` and React `18.2.0` to fix crash.
  4. **[SC-214] Deep Cleanse:** Purged `npm cache` and `node_modules` to eliminate corruption.
- **Compliance:** Verified against Protocol 16 (Clean Code) and Protocol 88 (Resource Efficiency).
---
## [PREVIOUS HISTORY OMITTED FOR BREVITY]...
## [SC-001] to [SC-207]
- **Note:** Contains the foundational and incremental changes that built the system, including UI construction, initial hook implementations, Firebase setup, and early business logic. Full history available in previous session logs.