# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Specify/Design)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

### L-011 - When asserting fraction-digit rounding, use fixtures with more decimals than either candidate precision so 2dp and 8dp assertions cannot both pass.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `src/utils/buildNetWorthEvolution.ts` · harmful: 0
- features: net-worth-consistency
- evidence: src/utils/buildNetWorthEvolution.test.ts:305 (src/utils/buildNetWorthEvolution.ts)
- last seen: 2026-10-30T14:28:40Z

### L-012 - When a generated child inherits several parent flags, assert every inherited field in the generator test, not just the primary flag
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `backend-tests` · harmful: 0
- features: recurring-subscription-selectors
- evidence: validation (backend-tests)
- last seen: 2026-11-01T20:32:40Z

### L-013 - Keep period-filtering logic in testable utils instead of inline screen code so the jest gate can kill guard-removal mutants
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `screens` · harmful: 0
- features: exclude-future-transactions
- evidence: M3 src/screens/Overview/index.tsx:183 (screens)
- last seen: 2026-11-02T20:51:41Z

### L-014 - Give every optional component prop an explicit default so react/require-default-props stays green
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `lint` · harmful: 0
- features: transfer-link
- evidence: src/screens/RegisterTransaction/index.tsx:174 (lint)
- last seen: 2026-11-02T21:52:39Z

### L-015 - Screen-wiring acceptance criteria with no render harness get explicit manual-QA items in the validation report instead of unit-test claims
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `screens` · harmful: 0
- features: transfer-link
- evidence: TLINK-03 (screens)
- last seen: 2026-11-02T21:52:39Z

### L-016 - Never assert masked/redacted output against the module's own exported constant; assert the literal so mask mutants die in the closest suite.
- signal: `surviving_mutant` · recurrence: 1 feature(s) · scope: `src/widgets` · harmful: 0
- features: home-widgets
- evidence: src/widgets/__tests__/buildWidgetSnapshot.test.ts:184-187 (src/widgets)
- last seen: 2026-11-10T01:35:01Z

### L-017 - Pin widget chart contract in spec (donut time-window, bar bucketing/caps per size) or native caps drift silently.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spec` · harmful: 0
- features: home-widgets
- evidence: WDG-25/donut + WDG-12/bars (spec)
- last seen: 2026-11-10T01:35:01Z

### L-018 - Native edits that cannot compile locally must be verified through the user's working build invocation before committing, never by inspection alone.
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `native-kotlin` · harmful: 0
- features: home-widgets
- evidence: targets/widgets-android/java/com/vap/smartfinances/widgets/WidgetSnapshot.kt (native-kotlin)
- last seen: 2026-11-11T19:13:20Z

### L-019 - Negative requirements (bulk SHALL NOT offer X) need absence-asserting unit tests, not inspection-only evidence.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `frontend/utils` · harmful: 0
- features: transfer-correction
- evidence: TRC-13 (frontend/utils)
- last seen: 2026-11-16T21:50:39Z

### L-020 - Verbatim code moves carry their typos: diff moved blocks token-by-token against the source, since babel-jest and eslint no-undef are blind to undeclared identifiers.
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `frontend/screens` · harmful: 0
- features: transfer-correction
- evidence: SmartFinances/src/screens/RegisterTransaction/index.tsx:916 (frontend/screens)
- last seen: 2026-11-16T21:50:39Z

### L-021 - Assert the exact type and value of component props required by the spec instead of stringifying them in mocks
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `react-native-tests` · harmful: 0
- features: manual-accounts-list
- evidence: src/__tests__/screens/bankingIntegrationDetails.spec.tsx:80 (react-native-tests)
- last seen: 2026-11-29T19:19:52Z

### L-022 - Preserve existing form defaults and submission payloads when adding UI-only guidance, and test submission while the guidance is active.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `register-transaction` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-30 (register-transaction)
- last seen: 2026-12-13T03:16:44Z

### L-023 - Assert required layout coordinates such as top and right, not only element presence.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `react-native-screen-tests` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-03, ONB-15 (react-native-screen-tests)
- last seen: 2026-12-13T03:16:44Z

### L-024 - Keep icon and connector assertions observable when mocking native visual libraries.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `welcome-ui-tests` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-08 (welcome-ui-tests)
- last seen: 2026-12-13T03:16:44Z

### L-025 - Test compound query states with exact fixtures, including query errors with undefined data.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `home-query-tests` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-20 (home-query-tests)
- last seen: 2026-12-13T03:16:44Z

### L-026 - Assert the SVG fill rule that creates the cutout, not only its path and overlay color.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spotlight` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-25 (spotlight)
- last seen: 2026-12-13T03:16:44Z

### L-027 - Assert that layout and dimension events trigger fresh target measurements and updated overlay bounds.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spotlight` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-26 (spotlight)
- last seen: 2026-12-13T03:16:49Z

### L-028 - Assert every required control at every tour step, including statically rendered controls.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `spotlight` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-27 (spotlight)
- last seen: 2026-12-13T03:16:49Z

### L-029 - Prove retry behavior with a failure followed by a subsequent authentication and an exact repeated payload assertion.
- signal: `spec_precision_gap` · recurrence: 1 feature(s) · scope: `auth-sync` · harmful: 0
- features: hybrid-onboarding
- evidence: ONB-34 (auth-sync)
- last seen: 2026-12-13T03:16:49Z

### L-030 - Make tour storage reads and writes non-blocking and test thrown storage operations alongside empty-user isolation.
- signal: `ac_gap` · recurrence: 1 feature(s) · scope: `onboarding-storage` · harmful: 0
- features: hybrid-onboarding
- evidence: Edge case: unavailable storage (onboarding-storage)
- last seen: 2026-12-13T03:16:49Z

### L-031 - Type new test mock callbacks so a pre-existing typecheck baseline cannot hide newly introduced diagnostics.
- signal: `gate_fail` · recurrence: 1 feature(s) · scope: `frontend-tests` · harmful: 0
- features: hybrid-onboarding
- evidence: src/__tests__/screens/registerTransactionTour.spec.tsx:180,200 (frontend-tests)
- last seen: 2026-12-13T03:16:49Z

## Quarantined (failed when applied - ignore)

A confirmed lesson that recurred alongside failure. Kept for the maintainer to review.

_none_
