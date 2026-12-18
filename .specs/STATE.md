# STATE

## Decisions

### AD-001
- **Decision**: Monthly budget periods are calendar-aligned in device local time: the first period runs from `start_date` to the end of that month; every later period runs from 00:00:00.000 on the 1st to 23:59:59.999 on the last day of the month.
- **Reason**: `getFirstPeriodEnd` already ends the first monthly period at `endOfMonth`; mixing that with an anniversary start (`addMonths(startDate, 1)`) opened a gap at every month boundary and dropped transactions created early on the 1st, so every monthly budget showed 0 spent after a month rollover. Calendar months match the product's period labels and user expectation.
- **Trade-off**: Anniversary-aligned contiguous periods were rejected: they would keep 1st-of-the-month transactions inside the previous period, leaving the reported defect unfixed. Non-monthly recurrences stay anniversary-aligned (already contiguous, no data loss).
- **Scope**: `src/utils/budgetCalculations.ts` period generation, `src/utils/buildBudgetHistory.ts` (consumes it), any future budget period logic.
- **Date**: 2026-10-02
- **Status**: active

### AD-002
- **Decision**: The app-wide base currency is a client-only preference: full `CurrencyProps` persisted as JSON in MMKV `config.baseCurrency`, restored once at root layout startup; no backend `User` field.
- **Reason**: The welcome flow selects the base currency pre-auth (no user exists); the project already has a client-only persisted preference precedent (`sortingOption`). Backend persistence would require a production-DB Prisma migration plus sign-in hydration overrides of the welcome-time choice.
- **Trade-off**: Multi-device users must pick per device until backend sync is layered on; the store stays the single UI source of truth so a backend field can be added without UI changes.
- **Scope**: `src/stores/userConfigsStorage.ts` (`setBaseCurrency` owns the MMKV write), `src/app/_layout.tsx` restore, any future persistence change.
- **Date**: 2026-10-05
- **Status**: active

### AD-003
- **Decision**: The welcome flow is a single-route step shell at `(auth)/index`: an ordered `WELCOME_STEPS` array with tappable bullet indicators, education steps first, the existing `Welcome` (auth CTAs) as the terminal step; steps receive `{ onNext?: () => void }` and own no chrome (`Screen`/`Gradient` belong to the shell).
- **Reason**: The flow must terminate in auth (Login/Criar conta live on `Welcome`); onboarding education preceding auth is the common mobile practice the task cites. A single route keeps bullets and step state in one place; adding a screen is one array entry.
- **Trade-off**: Route-per-step (deeper links per step) was rejected: bullets would need cross-route sync and each new screen adds router boilerplate for no current benefit at 2 steps.
- **Scope**: `src/screens/WelcomeFlow/`, `src/screens/Welcome/` (step refit), `src/screens/WelcomeBaseCurrency/`, future welcome steps.
- **Date**: 2026-10-05
- **Status**: superseded by AD-004 (user reordered the flow: brand intro first, selection + auth last)

### AD-004
- **Decision**: The welcome flow order is `[Welcome (brand/intro step, Continuar), WelcomeBaseCurrency (selection + auth CTAs: Login / Criar conta)]`: brand/value intro first, base-currency selection with the auth actions as the terminal step.
- **Reason**: The user reordered the flow themselves for a more cohesive onboarding; the auth actions moved from the intro screen to the terminal selection step.
- **Trade-off**: Supersedes AD-003's education-first order. The intro step advances via the shell's `onNext`; the terminal step owns the auth CTAs and navigates via the router. Future educational screens are still new array entries between the intro and the terminal step.
- **Scope**: `src/screens/WelcomeFlow/` (`WELCOME_STEPS` order), `src/screens/Welcome/` (intro step), `src/screens/WelcomeBaseCurrency/` (terminal step).
- **Date**: 2026-10-05
- **Status**: superseded by AD-008

### AD-005
- **Decision**: Upgrade Play Billing Library to v9 by bumping `react-native-purchases` to `^10.14.0` (RevenueCat) and setting Android `compileSdk` to 35.
- **Reason**: Google Play requires PBL v8+ by Aug 2026. PBL v9 is the latest major release. Since the app uses RevenueCat to wrap Play Billing, the upgrade is achieved by updating the wrapper and satisfying its underlying native SDK requirements.
- **Trade-off**: Native billing APIs are not accessed directly; we rely on RevenueCat to bridge PBL v9 features and lifecycle.
- **Scope**: `package.json`, `android/app/build.gradle`, `src/providers/RevenueCatProvider.tsx`.
- **Date**: 2026-10-18
- **Status**: active

### AD-006
- **Decision**: Creating the missing counterpart leg during plain→transfer conversion never adjusts a bank-synced account's balance: when the selected counterpart account has a `bankingIntegrationId`, the row is created for history/pairing only with no `balance.increment`; manual counterparts keep the standard increment. Direction travels as the leg `type` (`TRANSFER_CREDIT` = own account is the destination, `TRANSFER_DEBIT` = own account is the origin) with no new API field, and single-leg transfers reuse `TRANSFER_*` with a null link instead of a new enum.
- **Reason**: The provider overwrites synced balances on every sync, so incrementing them double-counts until the next sync; the update controller already falls through to a type-flip when no counterpart fields are sent, and report/link/tab code already keys off the `TRANSFER_*` type.
- **Trade-off**: `destinationAccount` builder/controller params may hold the source-side account in source mode (origin arg is always the own account; leg types carry direction) — documented at the call site. Single-leg rows cannot be linked later (backend `isPlain` guard) until a follow-up widens it.
- **Scope**: `src/utils/transactionPayload.ts` (direction + single-leg helpers), `src/screens/RegisterTransaction/index.tsx` (swap control, save branching), `src/controllers/transaction.controller.ts` (`doCreateCounterpart` guard + same-account 400), any future transfer-conversion code.
- **Date**: 2026-11-16
- **Status**: superseded by AD-009

### AD-007
- **Decision**: The frontend treats manual recurring subscriptions and synced subscription series as two sources of one read model. Synced selection, editing, dismissal, and forecasts never enable transaction recurrence or open RecurrenceSelect; manual behavior remains unchanged.
- **Reason**: Openi owns future synced charges, while manual accounts still rely on app-generated recurring children.
- **Trade-off**: Subscription DTO IDs become strings and mutations branch by source; this preserves the backend's non-migrating dual-source model.
- **Scope**: `src/screens/Subscriptions`, `RegisterTransaction`, `SubscriptionDetails`, `SubscriptionPayments`, subscription hooks/interfaces/utils.
- **Date**: 2026-11-23
- **Status**: active

### AD-008
- **Decision**: The welcome shell owns a fixed footer outside the horizontal pager. Welcome steps render only their central content; the shell owns dots, Continue, Create account and Login actions, preserving their routes and `skipWelcomeScreen` persistence. The active index changes only on `onMomentumScrollEnd`, while `scrollX` drives the dots continuously.
- **Reason**: Rendering `WelcomeFooter` inside each slide duplicated test IDs and dragged dots/buttons off-screen during horizontal transitions. A single fixed footer prevents flicker and keeps geometry, safe-area spacing and auth hierarchy stable.
- **Trade-off**: Supersedes AD-004's terminal-step ownership of auth CTAs while preserving its step order `[Welcome, Automation, BaseCurrency]`. Dynamic primary/secondary actions fade only inside the reserved action area; dots never remount during action changes.
- **Scope**: `src/screens/WelcomeFlow/`, `src/screens/WelcomeFlow/components/WelcomeFooter/`, `src/screens/Welcome/`, `src/screens/WelcomeAutomation/`, `src/screens/WelcomeBaseCurrency/` and `src/components/StepIndicator/`.
- **Date**: 2026-12-13
- **Status**: active

### AD-009
- **Decision**: Creating a missing transfer counterpart always applies its signed balance delta, including when the counterpart account has a `bankingIntegrationId`; linking two existing transactions remains balance-neutral.
- **Reason**: Openi does not reliably refresh every investment account, and matured positions can disappear before their balances update. A local delta protects the user from indefinitely stale connected-account balances.
- **Trade-off**: Supersedes AD-006. A provider balance that already includes the transfer can temporarily double-count the counterpart effect until the next absolute provider sync; this is preferable to balances that never correct themselves.
- **Scope**: `../smart-finances-backend/src/controllers/transaction.controller.ts` counterpart creation and any future transfer-conversion flow. Existing-provider absolute balance overwrites remain authoritative when a later sync completes.
- **Date**: 2026-12-18
- **Status**: active

## Handoff

- **Feature**: hybrid-onboarding (`.specs/features/hybrid-onboarding/`) — original feature Verifier PASS; follow-up UI refinements implemented, including AD-008 fixed-footer structure.
- **Phase / Task**: original T1–T10 and closing commits through `4e09aa4`; follow-up UI refinements committed in `296e72a`, with AD-008 and the expanding-dots convention included in the closing documentation commit.
- **Completed**: original onboarding plus opaque cards, standardized titles/buttons/safe-area footers, scroll-driven expanding dots, and a single `WelcomeFooter` outside the horizontal pager. The shell now owns auth actions and changes the active step only on `onMomentumScrollEnd`; action transitions do not remount dots.
- **Validation**: latest UI gate 132/132 tests across 17 suites and scoped ESLint clean. Original independent validation remains 36/36 ACs, 5/5 edge cases and `validate_state.py` PASS; follow-up UI changes have not had a separate independent Verifier pass.
- **In-progress**: native device QA — fixed footer during real swipes, expanding dots, bottom sheets, rotation/relayout and app background/reopen on iOS and Android.
- **Next step**: run native UAT for the fixed-footer pager and, if desired, an independent review of the follow-up UI commits. Push/deploy still requires explicit user approval.
- **Blockers**: native UAT is unavailable in this environment. Global `yarn tsc --noEmit` remains baseline-red outside the feature; `WelcomeBaseCurrency` retains the pre-existing `BottomSheetModal` ref diagnostic, `RegisterTransaction/index.tsx` retains 11 pre-existing lint errors and Home retains the pre-existing `selectedCount` warning.
- **Uncommitted files**: none after the follow-up implementation and conventions commits.
- **Branch**: `feat/user-onboarding` (local only; do not push without explicit go-ahead).
- **Lessons**: L-022–L-031 were recorded as candidates during the initial FAIL; no new or duplicated lessons were needed on PASS.
- **Test-infra notes**: use Jest `--watchman=false`; scoped lint is clean for feature fixes. Backend `yarn build` passes.
