# Connected Account Balance Updates Specification

## Problem Statement

Creating a missing transfer counterpart in an Openi-connected account currently writes the transaction without applying its balance delta. This leaves balances stale when a bank stops syncing an investment or removes a matured position. Separately, the Accounts screen only rereads local data, so pull-to-refresh cannot request fresh provider balances.

## Goals

- [ ] Apply every newly created transfer counterpart's signed balance delta, regardless of whether its account is connected.
- [ ] Refresh bank balances immediately through Openi live balance, with the last synchronized account balance as fallback.
- [ ] Trigger the existing asynchronous item resync for investments and other account data from the Accounts screen.
- [ ] Keep local queries, loading indicators, and user feedback consistent with the refresh outcome.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Backfilling balances affected by earlier transfer conversions | Historical correction requires a separate reconciliation strategy and database operation. |
| Changing investment maturity, deletion, or ACTIVE-status import rules | This feature refreshes existing provider data; it does not redefine the investment lifecycle. |
| Adding balance polling or a new refresh button | The existing Accounts pull-to-refresh gesture is the requested entry point; Openi prohibits live-balance polling. |
| Applying another balance delta when linking two existing transactions | Both existing plain transactions already affected their balances. |
| Calling Openi directly from the mobile app | Provider credentials and all provider traffic remain in the backend. |
| Credit-card statement balance synchronization | Openi exposes card limits rather than statement balances; existing transaction-owned card balances remain unchanged. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Counterpart balance ownership | Every newly created counterpart updates its account balance, even when `bankingIntegrationId` is present; a later provider sync may overwrite it with an absolute balance. | This supersedes AD-006 and TRC-05 because provider updates are not reliable for every investment account. | y |
| Link-existing behavior | Linking two existing plain transactions remains balance-neutral. | Their existing CREDIT/DEBIT effects are already included in the account balances. | y |
| Accounts refresh strategy | Use hybrid refresh: immediate list-accounts plus live-balance calls, followed by the existing asynchronous item resync. | User selected hybrid refresh on 2026-12-18. | y |
| Refresh entry point | Reuse both existing Accounts `RefreshControl` instances and do not poll for completion. | Matches Home's user-triggered pattern and Openi's live-balance usage constraint. | y |
| Documented live-balance failures | On `501` or `502`, use `currentBalance` from the same list-accounts response and do not retry live balance during that refresh. | The provider documents fallback for unsupported sources and delayed retry for temporary unavailability; the async resync covers the later update. | y |
| Other per-account live failures | Use the listed balance, log the failure without logging monetary values, and continue other accounts. | A single live-balance failure must not block all remaining accounts or the asynchronous resync. | n |
| No connected integrations | Refetch local accounts and transactions without live calls or a background-update alert. | Manual accounts still need the existing local refresh behavior. | y |
| Background alert copy | Reuse the title `Atualização em andamento` with Accounts-specific copy that says accounts and balances are synchronizing in the background. | Preserves the established feedback pattern without promising only new transactions. | n |
| Partial background failure | Preserve and refetch successful live-balance writes even if the asynchronous resync request fails; show the synchronization failure alert. | Discarding successful immediate updates would hide fresher data already persisted. | n |
| Balance overwrite races | Accept last-writer-wins between manual transfer deltas and provider absolute balances. | The user explicitly accepts temporary double counting until the next provider update. | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Update newly created transfer counterpart balances ⭐ MVP

**User Story**: As a user repairing an imported transaction, I want the missing counterpart to update its connected account balance so that stopped or incomplete provider updates do not leave my net worth stale.

**Why P1**: This reverses the business rule responsible for the reported incorrect balances.

**Acceptance Criteria**:

1. The system SHALL apply the same newly created counterpart balance rule whether the counterpart account has `bankingIntegrationId` set or null. <!-- ubiquitous -->
2. WHEN conversion creates a `TRANSFER_CREDIT` counterpart whose account-currency amount is `500` THEN the system SHALL increment that counterpart account balance by `+500`, including for a connected account. <!-- event-driven -->
3. WHEN conversion creates a `TRANSFER_DEBIT` counterpart whose account-currency amount is `500` THEN the system SHALL increment that counterpart account balance by `-500`, including for a connected account. <!-- event-driven -->
4. WHEN `amount_in_account_currency_related_transaction` is present THEN the system SHALL derive the counterpart balance delta from that signed converted value instead of the denominated transaction amount. <!-- event-driven -->
5. The system SHALL persist the primary transaction update, counterpart creation, cross-linking, and both accounts' balance changes in one database transaction. <!-- ubiquitous -->
6. WHEN two existing unlinked plain transactions are linked as a transfer THEN the system SHALL apply no additional counterpart balance delta. <!-- event-driven -->

**Independent Test**: Convert an imported CREDIT of `99.90` with a connected counterpart and converted amount `500`; assert a linked `TRANSFER_DEBIT` counterpart and a `-500` destination increment. Repeat for the opposite direction and verify the existing manual-account case.

---

### P1: Refresh provider-backed accounts from Accounts ⭐ MVP

**User Story**: As a user on the Accounts screen, I want pull-to-refresh to request current provider balances and start a background account sync so that the screen is not limited to stale backend data.

**Why P1**: The current refresh only rereads local backend state and cannot initiate fresher provider data.

**Acceptance Criteria**:

1. WHEN the user pulls to refresh Accounts with connected integrations THEN the backend SHALL list provider accounts once per integration and request live balance once for each returned bank account before completing the immediate refresh phase. <!-- event-driven -->
2. WHEN live balance returns `balance = "1520.35"` for a connected bank account THEN the backend SHALL persist `1520.35` as that account's absolute balance. <!-- event-driven -->
3. IF live balance returns `501` or `502` THEN the backend SHALL persist the `currentBalance` from the same list-accounts response and SHALL NOT retry live balance during that refresh. <!-- unwanted-behavior -->
4. IF live balance fails for any other per-account reason THEN the backend SHALL use the listed balance, log the failure without monetary values, and continue processing the remaining accounts. <!-- unwanted-behavior -->
5. WHEN the immediate bank-balance phase finishes with at least one active integration THEN the backend SHALL trigger one asynchronous resync per integration, mark it `UPDATING`, and return `status = "UPDATING"`. <!-- event-driven -->
6. WHEN the Accounts refresh returns `status = "UPDATING"` THEN the app SHALL invalidate both `accounts` and `transactions` queries and display one alert titled `Atualização em andamento` stating that accounts and balances are synchronizing in the background. <!-- event-driven -->
7. WHILE the Accounts synchronization mutation is pending THEN both Accounts refresh controls SHALL display their refreshing state and additional refresh gestures SHALL NOT start another synchronization request. <!-- state-driven -->
8. WHEN the user has no connected integrations THEN the app SHALL refetch local accounts and transactions without calling live balance or displaying the background-update alert. <!-- event-driven -->
9. IF the asynchronous resync request fails after immediate balance writes THEN the backend SHALL return a synchronization error and the app SHALL display the failure alert while still refetching accounts and transactions. <!-- unwanted-behavior -->
10. The system SHALL require the authenticated user and apply the existing restricted-integration guard before any provider refresh call. <!-- ubiquitous -->

**Independent Test**: Pull to refresh with one bank account returning live `1520.35`, one returning `501` with listed `900.00`, and one ACTIVE investment; assert the two bank balances are persisted, one resync starts, queries invalidate, and the background alert appears. Repeat with no integrations and with a resync failure.

---

## Edge Cases

- IF one live-balance request fails THEN the remaining bank accounts SHALL still be processed.
- WHEN a refresh is repeated after a prior refresh completes THEN each returned bank account SHALL receive exactly one new live-balance request.
- IF the provider's eventual absolute balance differs from a balance changed by transfer conversion THEN the provider synchronization SHALL retain its existing overwrite behavior.
- IF an integration is RESTRICTED THEN the refresh SHALL be rejected before live-balance, list-accounts, or resync provider calls.
- WHEN the asynchronous resync is accepted THEN the app SHALL leave later investment and account updates to the existing webhook/import pipeline rather than polling Openi.

---

## Requirement Dimensions

| Dimension | Resolution |
| --- | --- |
| Input validation & bounds | Existing transaction schemas, account ownership checks, and provider identifiers remain authoritative; no new free-form client input is introduced. |
| Failure / partial-failure states | Live failures fall back per account; successful immediate writes survive a later resync-trigger failure and become visible through query refetch. |
| Idempotency / retry / duplicate handling | A pending Accounts mutation blocks duplicate gestures; each completed user refresh permits one new live call per returned bank account, and absolute provider balances make live-write retries non-compounding. |
| Auth boundaries & rate limits | Existing authentication and restricted-integration checks precede provider traffic; live calls occur only on explicit user refreshes and never on a polling timer. |
| Concurrency / ordering | Transfer conversion remains atomic; hybrid refresh performs immediate absolute balance writes before starting asynchronous resync, with provider last-writer-wins explicitly accepted. |
| Data lifecycle / expiry | N/A because no new persisted model, TTL, archival, or deletion lifecycle is introduced. |
| Observability | Per-account live failures and resync-trigger failures are logged without monetary values or provider credentials. |
| External-dependency failure | `501`, `502`, and other live failures use listed balances; list/resync failures surface through the existing API error pattern without blocking unrelated account processing where possible. |
| State-transition integrity | Only newly created counterparts receive a new delta, link-existing remains neutral, and active integrations transition to `UPDATING` only after their resync request succeeds. |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| CAB-01 | P1: Same counterpart rule for connected and manual accounts (T1, T2) | Execute | Implementing |
| CAB-02 | P1: Signed credit/debit deltas use account-currency value (T1, T2) | Execute | Implementing |
| CAB-03 | P1: Atomic conversion and neutral link-existing (T1, T2) | Execute | Implementing |
| CAB-04 | P1: List accounts, request live balances, persist absolute values (T1, T3, T4, T8) | Execute | Implementing |
| CAB-05 | P1: Listed-balance fallback and per-account failure isolation (T1, T3, T4, T8) | Execute | Implementing |
| CAB-06 | P1: Start asynchronous resync and return UPDATING (T1, T5, T8) | Execute | Implementing |
| CAB-07 | P1: Query invalidation, alert copy, and pending refresh state (T1, T6, T7, T8, T9) | Execute | Implementing |
| CAB-08 | P1: No-integration and partial-failure behavior (T1, T5, T6, T8) | Execute | Implementing |
| CAB-09 | P1: Authentication and restricted-integration boundary (T1, T5, T8) | Execute | Implementing |

**Coverage:** 9 total, 9 mapped to tasks, 0 unmapped. T1-T9 complete; independent re-verification pending.

---

## Success Criteria

- [ ] Connected and manual counterpart accounts receive identical signed balance updates for both transfer directions and converted amounts.
- [ ] A user-initiated Accounts refresh persists live bank balances, falls back without aborting other accounts, and starts the existing asynchronous resync.
- [ ] The Accounts screen exposes immediate persisted balances through query refetch and accurately reports background updating or failure.
- [ ] Backend and frontend tests derive from these criteria and pass, followed by independent verification and a discrimination sensor.
