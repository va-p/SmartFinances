# Hybrid Onboarding Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/hybrid-onboarding/design.md`
**Status**: In Progress — implementation complete; independent verification pending

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `package.json`, `tsconfig.json`, `.eslintrc.json`, `jest.setup.js`, backend `package.json`, backend `tsconfig.json`, backend `README.md` §Testing; no additional AGENTS/CONTRIBUTING quality gate was present, so every ONB acceptance criterion and listed edge case is covered by the strong default.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Frontend storage, sync and geometry helpers | unit | Every ONB branch, exact storage key/route/path/bounds outcome and all listed edge cases | `src/__tests__/utils/*.spec.ts`, `src/screens/**/geometry.ts` with `src/__tests__/**/*.spec.ts` | `yarn test <paths> --runInBand --watchman=false` |
| React Native screens/components/hooks | unit + component integration | Exact copy/order/CTA behavior, create/edit/bulk guards, empty/filter/loading/error states and unchanged form wiring | `src/__tests__/screens/*.spec.tsx`, `src/__tests__/components/*.spec.tsx` | `yarn test <paths> --runInBand --watchman=false` |
| Backend auth controller/provisioning | integration with mocked Prisma | DTO fields in every modified response path, valid-user provisioning, missing auth edge and no schema migration | `src/__tests__/auth.onboarding.test.ts` | `node --import tsx --test src/__tests__/auth.onboarding.test.ts` |
| Prisma schema/config | none | Existing column/endpoint only; build gate proves no migration or generated-schema change is needed | N/A | Build gate only |
| Native mask, bottom-sheet gestures and device viewport | manual UAT | iOS and Android, small and large viewports, four targets, tooltip controls, rotation/relayout | Real devices | Checklist in final validation; not claimable from Jest |

## Gate Check Commands

> Generated from codebase - confirm before Execute.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | After helper/component tasks | Frontend: `yarn test <task paths> --runInBand --watchman=false`; backend when named: `node --import tsx --test src/__tests__/auth.onboarding.test.ts` |
| Full | After Home/RegisterTransaction integration | `yarn test src/__tests__/screens/welcomeFlow.spec.tsx src/__tests__/screens/welcomeBaseCurrency.spec.tsx src/__tests__/screens/welcomeAutomation.spec.tsx src/__tests__/screens/homeOnboarding.spec.tsx src/__tests__/screens/registerTransactionTour.spec.tsx src/__tests__/screens/registerTransactionScroll.spec.tsx src/__tests__/screens/registerTransactionSubscriptions.spec.tsx src/__tests__/screens/transactionListScroll.spec.tsx src/__tests__/utils/onboardingStorage.spec.ts src/__tests__/utils/onboardingSync.spec.ts src/__tests__/utils/spotlightGeometry.spec.ts --runInBand --watchman=false` |
| Build | After each integration phase and at completion | Frontend: `yarn tsc --noEmit` and `yarn eslint <touched files>`; backend after T2/T8: `yarn build`; full test gate above |

---

## Execution Plan

Phases are ordered and run sequentially - each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Preference Foundation

```
T1 → T2
```

### Phase 2: Welcome Carousel

```
T2 → T3 → T4
```

### Phase 3: Actionable Home

```
T4 → T5 → T6
```

### Phase 4: RegisterTransaction Spotlight

```
T6 → T7 → T8
```

### Phase 5: Independent Verification Fixes

```
T8 → T9 → T10
```

---

## Task Breakdown

### T1: Create local onboarding preference contract

**What**: Add MMKV helpers for the welcome skip, per-user tour completion and unauthenticated destination, and wire the existing root guard to the destination helper.
**Where**: `src/utils/onboardingStorage.ts`
**Depends on**: None
**Reuses**: `src/database/database.ts`, `src/app/_layout.tsx`
**Requirement**: ONB-06, ONB-22, ONB-28, ONB-31

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Welcome skip and per-user tour keys/read/writes match the spec, including empty-user isolation.
- [ ] Root guard resolves exactly `/(auth)/signIn` for true and `/(auth)` otherwise.
- [ ] Tests cover absent/true flags, two user IDs, empty ID and idempotent writes.
- [ ] Gate passes: `yarn test src/__tests__/utils/onboardingStorage.spec.ts --runInBand --watchman=false`.
- [ ] Test count: 8 tests pass, with no silent deletions.

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete — 8 tests passed
**Commit**: `feat(onboarding): add local preference helpers`

---

### T2: Synchronize welcome preference and auth DTOs

**What**: Add best-effort remote skip synchronization to shared auth hydration, expose the existing User flag in auth DTOs and retain the default Carteira provisioning.
**Where**: `src/utils/onboardingSync.ts`
**Depends on**: T1
**Reuses**: `src/providers/AuthProvider.tsx`, `smart-finances-backend/src/controllers/auth.controller.ts`, existing configs endpoint
**Requirement**: ONB-32, ONB-33, ONB-34, ONB-35, ONB-36

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Local true is written before remote synchronization on every shared auth hydration.
- [ ] False/missing remote flags PATCH `{ skip_welcome_screen: true }`; true avoids the request; rejection resolves without blocking login.
- [ ] Register/me/refresh/existing and new Clerk SSO DTOs expose the flag; Carteira is created with `isDefault=true` and initial categories.
- [ ] Existing uncommitted `isDefault=true` is preserved; no migration is added.
- [ ] Gates pass: frontend onboarding/auth suites, backend auth onboarding suite and backend `yarn build`.
- [ ] Test count: 5 sync unit tests + 2 auth component tests + 5 backend integration tests pass.

**Tests**: integration (including unit helpers)
**Gate**: build
**Status**: ✅ Complete — 12 tests passed; backend build passed
**Commit**: `feat(onboarding): sync welcome preference across auth`

---

### T3: Build the automation welcome step

**What**: Create the second educational screen with responsive Phosphor source cards, SVG cash-flow illustration/connectors, subscriber badge, exact copy, dots slot and Continue action.
**Where**: `src/screens/WelcomeAutomation/index.tsx`
**Depends on**: T2
**Reuses**: `WelcomeStepProps`, `Button`, `StepIndicator` slot contract, theme, `react-native-svg`
**Requirement**: ONB-08, ONB-09

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] All three source labels, Fluxo de Caixa, R$ 0,00, badge, title and full subtitle match the spec exactly.
- [ ] The supplied indicator renders before Continue and Continue invokes `onNext` once.
- [ ] Illustration scales within the available width without fixed screen coordinates.
- [ ] Gate passes: `yarn test src/__tests__/screens/welcomeAutomation.spec.tsx --runInBand --watchman=false`.
- [ ] Test count: 5 tests pass.

**Tests**: unit + component integration
**Gate**: quick
**Status**: ✅ Complete — 5 tests passed
**Commit**: `feat(onboarding): add automation welcome screen`

---

### T4: Integrate the three-step welcome carousel

**What**: Add the automation step to the shell, move the injected dots below each step's content, implement top-right skip on steps 1/2 and persist skip before terminal auth navigation.
**Where**: `src/screens/WelcomeFlow/index.tsx`
**Depends on**: T3
**Reuses**: `src/screens/Welcome`, `src/screens/WelcomeBaseCurrency`, `onboardingStorage`, AD-004 single-route shell
**Requirement**: ONB-01, ONB-02, ONB-03, ONB-04, ONB-05, ONB-06, ONB-07, ONB-10, ONB-11

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Default order is Welcome → WelcomeAutomation → WelcomeBaseCurrency with three dots.
- [ ] Continue and tappable dots select the correct step; dots precede actions and do not overlap content.
- [ ] Pular is visible only on steps 1/2, stores true and activates step 3.
- [ ] Login/Criar conta persist true before routing; base-currency behavior remains intact.
- [ ] Existing uncommitted import reorder is preserved.
- [ ] Gates pass: welcome suites, frontend `yarn tsc --noEmit` and scoped ESLint.
- [ ] Test count: 26 tests pass across welcomeFlow, welcomeAutomation and welcomeBaseCurrency suites.

**Tests**: unit + component integration
**Gate**: build
**Status**: ✅ Complete — 26 tests passed; scoped ESLint/diagnostics passed; global tsc remains baseline-red outside the feature
**Commit**: `feat(onboarding): integrate three-step welcome carousel`

---

### T5: Create the Home onboarding empty-state component

**What**: Implement the stacked manual and automatic cards and the pure global-empty eligibility rule.
**Where**: `src/screens/Home/components/OnboardingEmptyState/index.tsx`
**Depends on**: T4
**Reuses**: `Button`, theme fonts/colors, Phosphor caret
**Requirement**: ONB-12, ONB-13, ONB-15, ONB-18, ONB-19, ONB-20

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Exact copy, Premium badge, amber border and literal #FFA500 manual CTA match the spec.
- [ ] Both callbacks fire independently.
- [ ] Eligibility accepts only successful global empty data without search and rejects populated/loading/error/search states.
- [ ] Gate passes: `yarn test src/__tests__/components/homeOnboardingEmptyState.spec.tsx --runInBand --watchman=false`.
- [ ] Test count: 10 tests pass.

**Tests**: unit + component integration
**Gate**: quick
**Status**: ✅ Complete — 10 tests passed
**Commit**: `feat(onboarding): add actionable home empty state`

---

### T6: Wire Home CTAs and preserve active-user empty states

**What**: Render the new component only for eligible Home results, open create-mode RegisterTransaction manually and route the automatic CTA using effective connection limits.
**Where**: `src/screens/Home/index.tsx`
**Depends on**: T5
**Reuses**: `useBenefits`, `canCreateConnection`, `handleOpenRegisterTransactionModal`, existing search and generic empty states
**Requirement**: ONB-14, ONB-16, ONB-17, ONB-18, ONB-19, ONB-20

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Manual CTA presents a blank create form with cleared selection.
- [ ] Limited users navigate to `/options/subscription`; eligible users navigate to `/accounts/bankingIntegrations`.
- [ ] Search, other-period/account-filter emptiness, loading and error retain their existing non-onboarding behavior.
- [ ] Gates pass: new Home onboarding suite, transactionListScroll regression, frontend typecheck and scoped ESLint.
- [ ] Test count: 9 Home onboarding tests + 5 existing scroll tests pass.

**Tests**: unit + component integration
**Gate**: build
**Status**: ✅ Complete — 9 integration tests + 5 scroll regressions passed; scoped ESLint passed with one pre-existing warning
**Commit**: `feat(onboarding): wire first-use home actions`

---

### T7: Build the isolated spotlight walkthrough

**What**: Add the four-step configuration, tour state hook, measured SVG spotlight, responsive tooltip and pure geometry helpers.
**Where**: `src/screens/RegisterTransaction/components/SpotlightWalkthrough/index.tsx`
**Depends on**: T6
**Reuses**: `onboardingStorage`, `react-native-svg`, existing theme overlay and buttons
**Requirement**: ONB-21, ONB-22, ONB-24, ONB-25, ONB-26, ONB-27, ONB-28

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Four steps have the exact ordered targets/texts and controls, ending in Entendi.
- [ ] Overlay is 70% black with circular category and rounded-rectangle cutouts.
- [ ] Tooltip and arrow remain within 16px viewport margins after target/layout changes, including zero/off-screen measurements.
- [ ] Next/skip/finish transitions and per-user persistence match the spec; no form/API import exists in the component folder.
- [ ] Gate passes: spotlight component, hook and geometry suites.
- [ ] Test count: 18 tests pass.

**Tests**: unit + component integration
**Gate**: quick
**Status**: ✅ Complete — 18 tests passed; scoped ESLint and diagnostics passed
**Commit**: `feat(onboarding): add transaction spotlight walkthrough`

---

### T8: Integrate tour targets, auto-start and manual help

**What**: Wire target refs and scroll positioning in RegisterTransaction, auto-start only for eligible create sessions and add the header Question action for manual replay without changing submission.
**Where**: `src/screens/RegisterTransaction/index.tsx`
**Depends on**: T7
**Reuses**: Existing header, category/amount/account/type controls, `ContentScroll`, `useRegisterTransactionTour`
**Requirement**: ONB-21, ONB-22, ONB-23, ONB-24, ONB-29, ONB-30

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] First eligible create opens at 1 de 4; later/create-completed and edit/bulk sessions do not auto-open.
- [ ] The Question icon restarts at step 1 in every mode and all four real targets are measured.
- [ ] Step 1 scrolls its selector into view; steps 2-4 restore the top without changing values or submit handlers.
- [ ] Existing uncommitted DEBIT defaults remain unchanged.
- [ ] Full frontend gate, backend build, scoped lint/typecheck and all named regression suites pass.
- [ ] Test count: 10 new integration tests plus all pre-existing tests in the full gate pass; failures are reported separately if pre-existing.

**Tests**: unit + component integration
**Gate**: build
**Status**: ✅ Complete — 10 integration tests passed; full gate 110/110; backend build and 5 auth tests passed
**Commit**: `feat(onboarding): integrate transaction tour`

---

### T9: Close verification precision and transaction-integrity gaps

**What**: Prove submission with the tour active, keep the pre-existing ITC CREDIT scenario explicit, type the new input mocks and assert exact layout/icon/dimmer controls required by the verifier.
**Where**: `src/__tests__/screens/registerTransactionTour.spec.tsx`
**Depends on**: T8
**Reuses**: Existing ITC fixture, WelcomeAutomation/Home/WelcomeFlow and Spotlight suites
**Requirement**: ONB-03, ONB-08, ONB-15, ONB-20, ONB-25, ONB-27, ONB-30

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] ITC-09 selects CREDIT explicitly and keeps its original positive `40` outcome; the tour test submits while visible with the expected unchanged payload.
- [ ] No new implicit-any remains in the new test mocks.
- [ ] Pular top-right, Phosphor icons/connectors, Premium top-right, `isError+undefined`, `fillRule='evenodd'` and Pular on every step have literal assertions.
- [ ] Gate passes: all 15 frontend suites and targeted diagnostics for the new test.
- [ ] Test count and deltas are recorded without deleting cases.

**Tests**: unit + component integration
**Gate**: full
**Status**: ✅ Complete — 110/110 tests passed; new suite diagnostics clean
**Commit**: `test(onboarding): close verification precision gaps`

---

### T10: Harden storage recovery, retry and spotlight remeasurement

**What**: Keep the tour usable when MMKV throws, prove the next-auth remote retry and prove target remeasurement after viewport/layout changes.
**Where**: `src/utils/onboardingStorage.ts`
**Depends on**: T9
**Reuses**: `onboardingSync`, AuthProvider harness, SpotlightWalkthrough measurement path
**Requirement**: ONB-26, ONB-34, storage-unavailable Edge Case

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [ ] Tour read/write MMKV exceptions resolve to safe defaults without blocking manual replay or writing a shared key.
- [ ] Failure followed by a later authentication with false performs the second exact PATCH.
- [ ] Two different target/window measurements produce updated even-odd paths after layout changes.
- [ ] Gate passes: full frontend gate, backend build/auth tests and no new diagnostics.
- [ ] Test count and sensor-relevant assertions are recorded without deleting cases.

**Tests**: unit + component integration
**Gate**: build
**Status**: ✅ Complete — 116/116 tests passed; backend build + 5 tests; scoped lint clean
**Commit**: `fix(onboarding): harden preference recovery`

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5

Phase 1: T1 → T2
Phase 2: T2 → T3 → T4
Phase 3: T4 → T5 → T6
Phase 4: T6 → T7 → T8
Phase 5: T8 → T9 → T10
```

Execution is strictly sequential in the main context. Eight tasks fit one task-budgeted batch, so no batch worker sub-agents are needed. After T8, a fresh independent Verifier runs automatically, including the spec-anchored check and discrimination sensor.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1 | One storage contract + guard wiring | ✅ Granular |
| T2 | One auth preference vertical + existing provisioning contract | ✅ Cohesive auth integration |
| T3 | One educational screen | ✅ Granular |
| T4 | One carousel integration | ✅ Cohesive shell/steps |
| T5 | One empty-state component | ✅ Granular |
| T6 | One Home integration | ✅ Granular |
| T7 | One spotlight component family | ✅ Cohesive UI/geometry |
| T8 | One RegisterTransaction integration | ✅ Granular |
| T9 | One verification-integrity fix set | ✅ Cohesive test-only fixes |
| T10 | One storage/retry recovery contract + measurement proof | ✅ Cohesive recovery fixes |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| --- | --- | --- | --- |
| T1 | None | No incoming arrow | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | Phase 1 → Phase 2 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T4 | Phase 2 → Phase 3 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | T6 | Phase 3 → Phase 4 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |
| T10 | T9 | T9 → T10 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| --- | --- | --- | --- | --- |
| T1 | Frontend storage helpers | unit | unit | ✅ OK |
| T2 | Sync helper + auth UI + backend controller | integration | integration (including unit helpers) | ✅ OK |
| T3 | React Native screen | unit + component integration | unit + component integration | ✅ OK |
| T4 | React Native shell/steps | unit + component integration | unit + component integration | ✅ OK |
| T5 | React Native component + eligibility helper | unit + component integration | unit + component integration | ✅ OK |
| T6 | Home integration | unit + component integration | unit + component integration | ✅ OK |
| T7 | Tour hook/component/geometry | unit + component integration | unit + component integration | ✅ OK |
| T8 | RegisterTransaction integration | unit + component integration | unit + component integration | ✅ OK |
| T9 | Verification fixtures and assertions | unit + component integration | unit + component integration | ✅ OK |
| T10 | Storage helpers + sync/measurement integration | unit + component integration | unit + component integration | ✅ OK |
