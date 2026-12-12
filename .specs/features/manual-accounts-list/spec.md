# Manual Accounts List and Connected Account Modal Specification

## Problem Statement

The manual-account management screen currently mixes manually created accounts with accounts imported through banking integrations. The integration-details screen lists imported accounts but does not expose the existing account modal. This change separates the two management contexts and makes connected accounts actionable.

## Goals

- [ ] Render only accounts without a banking-integration relation in `ManualAccountsList`.
- [ ] Open the existing edit-account modal when a connected account is pressed.
- [ ] Rename the screen component without changing its existing Expo Router path.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Backend API changes | The account list already exposes `bankingIntegration`; the integration detail already exposes account IDs. |
| Banking synchronization rules | This feature changes presentation and local refresh behavior only. |
| Expo Router path migration | Keeping `/options/accountsList` preserves existing navigation and deep links. |
| New account creation from integration details | Connected accounts already exist; only the edit modal is required. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Manual-account classification | An account is manual when `bankingIntegration` is null or absent. | `GET /account` includes this relation only for imported accounts. Institution metadata alone does not indicate an integration. | y |
| Connected-account modal actions | Reuse the full existing modal, including edit and delete actions. | The request asks for the same account modal used by the manual list. Existing API behavior remains unchanged. | y |
| Post-edit/delete state | Invalidate the current integration-detail query, dismiss the modal, and clear the selected account ID. | React Query owns this screen's data, so its detail list must be refreshed after a mutation. | y |
| Rename scope | Rename the component and screen directory; keep the route filename and path. | This delivers the semantic rename without breaking navigation. | y |
| Fetch/mutation failures | Preserve the existing alerts from the account modal flows. | No new failure behavior was requested. Remaining implicit dimensions are N/A for this scope. | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Manual-only account management ⭐ MVP

**User Story**: As a user managing manual accounts, I want to see only accounts I created manually so that imported accounts do not appear in two management contexts.

**Why P1**: This is the primary list correction.

**Acceptance Criteria**:

1. WHEN the account response contains manual and banking-integrated accounts THEN the system SHALL render only accounts whose `bankingIntegration` relation is null or absent in `ManualAccountsList`. <!-- event-driven -->
2. WHEN a manual account has institution metadata but no banking-integration relation THEN the system SHALL keep that account in `ManualAccountsList`. <!-- event-driven -->
3. The system SHALL export the screen component as `ManualAccountsList` while preserving the `/options/accountsList` navigation path. <!-- ubiquitous -->

**Independent Test**: Load one manual account with institution metadata and one account with `bankingIntegration`; assert that only the manual account name is rendered and that the route still imports the renamed component.

---

### P1: Connected account details ⭐ MVP

**User Story**: As a user inspecting a banking integration, I want to press a connected account so that I can open its existing account modal.

**Why P1**: This completes the requested interaction between the two screens.

**Acceptance Criteria**:

1. WHEN the user presses a connected account row THEN the system SHALL present a secondary `ModalView` titled `Editar Conta` for that account ID. <!-- event-driven -->
2. WHEN the connected-account modal is presented THEN the system SHALL render `RegisterAccount` with the pressed account's string ID. <!-- event-driven -->
3. WHEN editing or deletion closes the connected-account modal THEN the system SHALL invalidate the current `bankingIntegration` detail query and dismiss the modal. <!-- event-driven -->

**Independent Test**: Press the connected account with numeric ID `10`; assert that the edit modal receives ID `'10'`, then invoke the modal close-after-mutation callback and assert invalidation for `['bankingIntegration', '28']` and dismissal.

---

## Edge Cases

- IF every returned account has a banking-integration relation THEN the system SHALL render the existing empty-list component in `ManualAccountsList`.
- IF a connected account has a numeric ID THEN the system SHALL convert it to a string before selecting it for the account modal.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| MAC-01 | P1: Manual-only account management | Execute | Verified |
| MAC-02 | P1: Connected account details | Execute | Verified |

**Coverage:** 2 total, 2 mapped to inline execution steps, 0 unmapped.

---

## Success Criteria

- [x] Jest proves integrated accounts are excluded and manual accounts with institutions remain visible.
- [x] Jest proves pressing a connected account opens the edit modal with the correct string ID.
- [x] Jest proves the integration-detail query is invalidated after the modal's mutation-close flow.
- [x] Targeted tests, TypeScript diagnostics, and lint pass for the changed files.
