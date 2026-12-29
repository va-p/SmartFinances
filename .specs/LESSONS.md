# LESSONS - auto-maintained by scripts/lessons.py

> Machine-owned. Do NOT hand-edit. Changes are overwritten on the next `lessons.py` write.
> Canonical state lives in `.specs/lessons.json`. Edit lessons only via the script.
> promote_threshold=2 distinct features · window_days=45 · quarantine_threshold=2

## Confirmed (load these at Specify/Design)

Corroborated across multiple features. Safe to apply as guidance.

_none_

## Candidates (under observation - do NOT load as guidance yet)

Seen once or not yet corroborated. Tracked, not trusted.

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
