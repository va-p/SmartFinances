# Hybrid Onboarding Design

**Spec**: `.specs/features/hybrid-onboarding/spec.md`
**Context**: `.specs/features/hybrid-onboarding/context.md`
**Status**: Approved

---

## Architecture Overview

A implementação reutiliza o shell de boas-vindas de rota única (AD-004), o bottom sheet de transações e o endpoint autenticado de configurações. Nenhuma dependência ou migration nova é necessária.

```mermaid
graph TD
    A[WelcomeFlow] --> B[Welcome]
    A --> C[WelcomeAutomation]
    A --> D[WelcomeBaseCurrency]
    A --> E[onboardingStorage / MMKV]
    F[AuthProvider] --> G[onboardingSync]
    G --> E
    G --> H[PATCH user/:id/configs]
    I[Home transactions query] --> J{Global list empty?}
    J -->|yes, no search| K[OnboardingEmptyState]
    J -->|no / loading / error| L[Existing empty states]
    K --> M[RegisterTransaction sheet]
    K --> N[Benefits limit route decision]
    M --> O[useRegisterTransactionTour]
    O --> E
    O --> P[SpotlightWalkthrough]
    P --> Q[Measured targets + SVG geometry]
```

### Approaches considered

1. **Chosen — shell + measured native/SVG overlay.** Extend the current single-route shell, derive Home eligibility from the existing global query and isolate the tour in a component/hook with pure geometry helpers. It preserves navigation and form behavior, adds no dependency and makes business rules Jest-testable.
2. **Segmented four-view dimmer instead of SVG.** Four absolute views around the target are simple, but a circular category cutout and dashed ring become approximate. Rejected because the reference explicitly uses a circular spotlight.
3. **Third-party copilot/tour library.** It could provide masks and tooltips, but would add a dependency and require adaptation to a Gorhom bottom sheet and per-user MMKV semantics. Rejected as unnecessary integration risk.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| `WelcomeFlow` / `StepIndicator` | `src/screens/WelcomeFlow`, `src/components/StepIndicator` | Add the third step and inject the existing indicator immediately before each step's actions. |
| `Button`, `Screen`, `Gradient` | `src/components` | Preserve current theme, safe-area and CTA behavior. |
| Phosphor Icons | `phosphor-react-native` | `BankIcon`, `CreditCardIcon`, `TrendUpIcon`, `QuestionIcon` and existing form icons. |
| `react-native-svg` | Existing dependency | Draw the welcome chart/connectors and the spotlight cutout/dashed target ring. |
| `useTransactionsQuery` | `src/hooks/useTransactionsQuery.ts` | Its unfiltered collection determines whether the user has any activity. |
| `canCreateConnection` / `useBenefits` | `src/utils/benefitsLimits.ts`, `src/stores/benefitsStorage.ts` | Select subscription versus banking-integration destination without duplicating plan rules. |
| `ModalViewWithoutHeader` | `src/components/Modals/ModalViewWithoutHeader` | Open the same create-mode form from the manual card. |
| MMKV helpers | `src/database/database.ts` | Persist welcome and per-user tour flags under `config.*`. |
| Config endpoint | `PATCH /user/:id/configs` | Persist `skip_welcome_screen=true` with existing auth and validation. |
| Backend provisioning | `src/controllers/auth.controller.ts` | Keep `Carteira` as the explicit default and serialize the existing User flag. |

### Integration Points

| System | Integration Method |
| --- | --- |
| Expo Router | Preserve `/(auth)`, `/signIn`, `/signUp`, `/options/subscription` and `/accounts/bankingIntegrations`. |
| TanStack Query | Read the latest global transaction result; no extra query or prefetch is introduced. |
| Gorhom Bottom Sheet | Measure the form targets after presentation/layout and keep the overlay inside the sheet container; its existing backdrop dims the Home behind it. |
| PostgreSQL / Prisma | Use the existing `User.skipWelcomeScreen` column and `Account.isDefault`; no schema change. |

---

## Components

### `onboardingStorage`

- **Purpose**: Own local keys and synchronous read/write helpers for welcome and tour preferences.
- **Location**: `src/utils/onboardingStorage.ts`
- **Interfaces**:
  - `markWelcomeScreenSeenLocally(): void`
  - `getUnauthenticatedDestination(skipWelcomeScreen: boolean | undefined): '/(auth)/signIn' | '/(auth)'`
  - `hasCompletedRegisterTransactionTour(userId: string): boolean`
  - `markRegisterTransactionTourCompleted(userId: string): void`
- **Dependencies**: `storageConfig`, `DATABASE_CONFIGS`.
- **Reuses**: Existing MMKV pattern; the tour key is `config.registerTransactionTourCompleted.<userId>`.

### `onboardingSync`

- **Purpose**: Synchronize the remote welcome preference without blocking authentication.
- **Location**: `src/utils/onboardingSync.ts`
- **Interfaces**:
  - `syncWelcomeScreenPreference(user: { id: string; skip_welcome_screen?: boolean }): Promise<void>`
- **Dependencies**: `api`, `markWelcomeScreenSeenLocally`.
- **Behavior**: Write local `true` first; skip the request when the DTO is already `true`; otherwise PATCH `true` and absorb failures for retry on the next hydration.

### `WelcomeAutomation`

- **Purpose**: Deliver the subscriber-value education step from the supplied reference.
- **Location**: `src/screens/WelcomeAutomation/`
- **Interfaces**: `WelcomeStepProps`, including `onNext` and the shell-provided `indicator`.
- **Dependencies**: Phosphor, SVG, styled-components, `Button`.
- **Reuses**: Theme colors/fonts and shared buttons/indicator.
- **Layout**: Responsive illustration with three source cards, dashed connectors, cash-flow card, badge, exact title/subtitle, dots and Continue.

### `WelcomeFlow` step contract

- **Purpose**: Own ordered steps, active index, skip and indicator while preserving terminal-step auth ownership.
- **Location**: `src/screens/WelcomeFlow/index.tsx`
- **Interfaces**:
  - `WelcomeStepProps { onNext?: () => void; indicator?: ReactNode }`
  - `WELCOME_STEPS = [welcome, automation, base-currency]`
- **Behavior**: `Pular` persists locally and selects the last index; dots remain tappable. `Welcome` and `WelcomeBaseCurrency` render the supplied indicator before their existing actions.

### `OnboardingEmptyState`

- **Purpose**: Render the two stacked first-use cards without owning query, routing or modal rules.
- **Location**: `src/screens/Home/components/OnboardingEmptyState/`
- **Interfaces**:
  - `{ onAddTransaction: () => void; onConnectInstitution: () => void }`
  - `shouldShowHomeOnboarding({ transactions, isLoading, isError, searchQuery }): boolean`
- **Dependencies**: styled-components, Phosphor caret.
- **Reuses**: Theme and `Button`; manual card uses literal `#FFA500` and subtle amber border.

### Home integration

- **Purpose**: Select the correct empty state and wire both CTAs.
- **Location**: `src/screens/Home/index.tsx`
- **Behavior**: Search keeps priority; onboarding renders only for a successful globally empty result. The connect callback uses current benefits usage/limits. Manual CTA calls `handleOpenRegisterTransactionModal` with `id=''` and cleared selection.

### `useRegisterTransactionTour`

- **Purpose**: Isolate auto-start, step transitions, completion and manual replay from form submission.
- **Location**: `src/screens/RegisterTransaction/components/SpotlightWalkthrough/useRegisterTransactionTour.ts`
- **Interfaces**:
  - Input `{ userId, isCreateMode }`.
  - Output `{ visible, stepIndex, currentStep, targetRefs, next, skip, finish, openManually }`.
- **Dependencies**: `onboardingStorage`, static step configuration.
- **Guards**: One automatic evaluation per mount; no auto-start without a user ID, outside create mode or after completion.

### `SpotlightWalkthrough`

- **Purpose**: Render a responsive dark overlay, target cutout, tooltip and controls.
- **Location**: `src/screens/RegisterTransaction/components/SpotlightWalkthrough/`
- **Interfaces**:
  - `SpotlightTargetKey = 'type' | 'amount' | 'category' | 'account'`
  - `SpotlightRect { x, y, width, height }`
  - `SpotlightStep { key, bodyParts, shape }`
  - `getSpotlightPath(viewport, target, shape): string`
  - `getTooltipLayout(viewport, target, tooltipSize): { x, y, placement, arrowX }`
- **Measurement**: `measureInWindow` on each target and the overlay root; subtract origins. Run after interactions and after the target scroll settles. Re-run on step, layout and dimension changes.
- **Rendering**: An even-odd SVG path dims everything except the target. The category uses a circular cutout and dashed ring; other targets use rounded rectangles. The tooltip selects below/above based on remaining space and clamps X/Y to 16px viewport margins.
- **Form isolation**: It receives refs and callbacks only; it never imports mutations, schema, form state or API code.

### Backend auth serialization/provisioning

- **Purpose**: Expose the existing welcome flag consistently and preserve default-wallet provisioning.
- **Location**: `smart-finances-backend/src/controllers/auth.controller.ts`
- **Behavior**: A local serializer includes `skip_welcome_screen` in register/me/refresh/Clerk SSO DTOs. `provisionNewUser` creates `Carteira` with `isDefault=true` before initial categories.

---

## Data Models

```typescript
type SpotlightTargetKey = 'type' | 'amount' | 'category' | 'account';

interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SpotlightTextPart {
  text: string;
  bold?: boolean;
}

interface SpotlightStep {
  key: SpotlightTargetKey;
  shape: 'circle' | 'roundedRect';
  bodyParts: SpotlightTextPart[];
}

interface HomeOnboardingEligibility {
  transactions?: unknown[];
  isLoading: boolean;
  isError: boolean;
  searchQuery: string;
}
```

**Relationships**: target refs belong to `RegisterTransaction`; the tour reads only their geometry. Storage keys relate completion to a user ID but never to transaction data.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Remote skip PATCH fails | Catch in `onboardingSync`; retain local `true`; retry on later auth DTO hydration. | Login completes normally with no blocking alert. |
| Transactions query loading/fails | Keep existing skeleton/error behavior and suppress onboarding cards. | No false “first use” state. |
| Benefits not loaded | Existing STARTER defaults make `canCreateConnection` false. | CTA opens subscription instead of an unauthorized connect flow. |
| Missing/empty user ID | Do not read/write a shared tour flag and do not auto-start. | Manual tour remains usable without cross-user leakage. |
| Zero/off-screen measurement | Clamp cutout and tooltip; keep controls in viewport and retry on layout. | Tour remains dismissible on small screens. |
| Step target outside scroll viewport | Scroll to the type/footer for step 1 and to the top for header/account steps before measuring. | The active target is brought into view without changing form values. |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| Fragile/large component | `src/screens/RegisterTransaction/index.tsx` | Tour wiring can accidentally affect submission or hook order. | Add only refs, one hook and one overlay; keep all hooks before the loading return and run existing RegisterTransaction suites. |
| Native measurement uncertainty | Bottom sheet and scroll container | Jest cannot prove window offsets, masks or touch behavior on iOS/Android. | Pure geometry tests plus explicit device UAT for both platforms and small/large screens. |
| Existing uncommitted work | `RegisterTransaction/index.tsx`, `WelcomeFlow/index.tsx`, backend `auth.controller.ts` | A reset or broad rewrite could lose user's DEBIT/default-account changes. | Preserve the DEBIT defaults, import ordering and `isDefault=true`; edit narrowly and review diffs. |
| Incorrect first-use inference | `Home/index.tsx` | Showing onboarding to an active user in an empty month would be misleading. | Gate on the unfiltered global array, not `processedData` or filtered rows; add populated/other-period tests. |
| Duplicate remote writes | Auth hydration paths | Email, biometric and SSO can all call the sync helper. | Patch only when DTO is not `true`; operation is idempotent and best-effort. |
| Fail-open paywall | Home automatic CTA | Legacy `premium` may not represent effective connection limits. | Reuse `canCreateConnection` and benefits store, whose defaults fail closed. |
| Tour auto-start lifecycle | Bottom sheet presentation | An early mount could otherwise start during edit mode. | Evaluate create mode at hook execution and suppress/close automatic sessions whenever mode is not create; validate edit/bulk cases. |
| Test coverage gap | Root auth guard | Existing behavior had no direct test. | Extract and test destination resolution while leaving the guard's routing structure unchanged. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Indicator placement | Shell supplies `indicator`; each step renders it before its actions. | Matches all references while preserving AD-004 terminal auth ownership. |
| Spotlight rendering | Even-odd SVG path plus native tooltip. | Supports true circular cutout without a new library. |
| Home activity source | Global `transactions` query result. | Distinguishes first use from an empty filtered period with no extra request. |
| Remote sync timing | Fire-and-forget after local write during shared auth hydration. | All auth paths converge there; failures never block login. |
| Tour persistence | Per-user local key, no backend field. | Matches requested MMKV scope and prevents same-device account leakage. |

No project-level decision is superseded; AD-002 and AD-004 remain in force.
