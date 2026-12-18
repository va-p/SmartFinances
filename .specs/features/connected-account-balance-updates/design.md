# Connected Account Balance Updates Design

**Spec**: `.specs/features/connected-account-balance-updates/spec.md`
**Status**: Approved

---

## Architecture Overview

Extend the existing provider and banking-sync seams. The new Accounts endpoint performs immediate bank-balance upserts before delegating to the same resync helper used by transaction sync. No network call is wrapped in a database transaction. The mobile mutation invalidates local queries on every settled outcome and reports background or failure states through the established alert pattern.

```mermaid
graph TD
    A[Accounts pull-to-refresh] --> B[useSyncAccounts]
    B --> C[GET banking-integration/sync/accounts]
    C --> D[Auth and restricted-integration guards]
    D --> E[BankingSyncService.refreshBankBalances]
    E --> F[Openi listAccounts]
    F --> G[Openi getLiveBalance]
    G -->|success| H[Absolute live balance]
    G -->|any failure| I[Listed currentBalance fallback]
    H --> J[Existing bank-account upsert]
    I --> J
    J --> K[Shared resyncIntegrations helper]
    K --> L[Openi asynchronous resync]
    L --> M[Existing webhook import pipeline]
    B --> N[Invalidate accounts and transactions]
    B --> O[Background or failure alert]
    P[Transfer conversion] --> Q[Single DB transaction]
    Q --> R[Create and link counterpart]
    Q --> S[Increment counterpart balance for every account]
```

### Approach selection

| Approach | Trade-off | Verdict |
| --- | --- | --- |
| Extend `BankingSyncService` and reuse its private bank-account upsert | Small change; service owns provider orchestration; existing webhook behavior stays intact | **Selected by user** |
| Extract a separate account-balance service and shared upsert module | Cleaner boundary but refactors and requires retesting unrelated import paths | Rejected |
| Orchestrate provider calls in the controller | Fewer files but leaks persistence helpers and enlarges an already complex controller | Rejected |

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Provider-neutral registry | `smart-finances-backend/src/services/bankingProvider.ts` | Add an optional live-balance capability and DTO; future providers without live support retain listed-balance fallback. |
| Openi axios client | `smart-finances-backend/src/services/openi.service.ts` | Add the documented GET live-balance call using existing auth, unwrap, and error mapping. |
| Bank-account upsert | `smart-finances-backend/src/services/bankingSync.service.ts:161` | Reuse for both immediate live values and listed fallbacks, including discovery of newly returned accounts. |
| Resync loop | `smart-finances-backend/src/controllers/bankingIntegration.controller.ts:449` | Extract one private helper used by existing transaction sync and the new Accounts sync endpoint. |
| Restriction guard | `smart-finances-backend/src/services/benefitSync.service.ts` | Run for every user integration before list, live, or resync calls. |
| React Query mutation pattern | `SmartFinances/src/hooks/useSyncTransactions.ts` | Mirror mutation and alert structure; invalidate both accounts and transactions on settlement. |
| Accounts refresh controls | `SmartFinances/src/screens/Accounts/index.tsx:864,900` | Share one mutation pending flag and one guarded refresh handler. |
| Transfer balance helper | `smart-finances-backend/src/controllers/transaction.controller.ts` | Reuse `computeBalanceDelta` with the counterpart's signed account-currency value. |

### Integration Points

| System | Integration Method |
| --- | --- |
| Openi | Backend-only `GET /items/:itemId/accounts/:accountId/balance/live`, preceded by existing list-accounts. |
| Backend API | Authenticated `GET /api/v1/banking-integration/sync/accounts`, registered before `/:id`. |
| PostgreSQL | Existing `account.balance` absolute writes and existing atomic transaction conversion; no migration. |
| React Query | Prefix invalidation for `['accounts']` and `['transactions']`, covering both account query variants. |

---

## Components

### Provider live-balance capability

- **Purpose**: Expose Openi's on-demand bank balance without leaking provider response shapes.
- **Location**: `smart-finances-backend/src/services/bankingProvider.ts`, `openi.service.ts`.
- **Interfaces**:
  - `getLiveBalance?(itemId: string, accountId: string): Promise<ProviderLiveBalance>`
  - `ProviderLiveBalance { balance: string; currency: string; reportedAt: string | null }`
- **Dependencies**: Existing axios client and `OpeniError` mapping.
- **Reuses**: `headers`, `unwrap`, and `toOpeniError`.
- **Capability rule**: The interface method is optional so provider-neutral test doubles and future providers can fall back when live balance is unavailable. Openi implements it for every call.

### `BankingSyncService.refreshBankBalances`

- **Purpose**: Refresh all returned bank accounts for the supplied user-owned integrations.
- **Location**: `smart-finances-backend/src/services/bankingSync.service.ts`.
- **Interfaces**:
  - `refreshBankBalances(integrations: BankBalanceRefreshIntegration[]): Promise<void>`
  - `BankBalanceRefreshIntegration` carries `id`, `userId`, `provider`, `providerIntegrationId`, and `institutionId`.
- **Dependencies**: Provider registry, Prisma, logger.
- **Reuses**: `upsertBankAccount`.
- **Behavior**:
  1. Process integrations and accounts sequentially to avoid an unbounded provider burst.
  2. Call `listAccounts` once per integration.
  3. Call live balance once per returned account when the capability exists.
  4. Replace the listed balance with the live value on success.
  5. On any live failure, retain the listed value and log status/provider context without monetary values.
  6. On a list failure, log and continue other integrations; the later resync still starts.
  7. Upsert every successfully listed account, including fallback results.

### Accounts sync endpoint and shared resync helper

- **Purpose**: Run immediate bank refresh, then start the established asynchronous item synchronization.
- **Location**: `smart-finances-backend/src/controllers/bankingIntegration.controller.ts`, `routes/bankingIntegration.routes.ts`.
- **Interfaces**:
  - `syncAccounts(req, res): Promise<void>`
  - `resyncIntegrations(integrations): Promise<void>` private helper shared with `sync`.
- **Response contract**:
  - No integrations: HTTP 200 `{ success: true, status: "SYNCED" }`.
  - Resync accepted: HTTP 200 `{ success: true, status: "UPDATING" }` with an Accounts-oriented message.
  - Resync failure: existing HTTP 503 provider-sync error; immediate writes remain persisted.
- **Dependencies**: Authentication middleware, restriction guard, `refreshBankBalances`, provider registry.
- **Reuses**: Existing integration query, status update, and provider resync behavior.

### Transfer conversion balance rule

- **Purpose**: Apply the counterpart balance effect uniformly.
- **Location**: `smart-finances-backend/src/controllers/transaction.controller.ts`.
- **Interfaces**: Existing `PATCH /transaction/edit`; no contract change.
- **Behavior**: Delete the `isSyncedCounterpart` conditional and always execute the existing destination `balance.increment`. Keep destination existence validation, cross-linking, primary reverse/reapply, and link-existing no-op behavior unchanged.

### `useSyncAccounts`

- **Purpose**: Request hybrid account synchronization and coordinate local feedback.
- **Location**: `SmartFinances/src/hooks/useSyncAccounts.ts`.
- **Interfaces**: TanStack `useMutation` returning `mutate`, `mutateAsync`, and `isPending` like `useSyncTransactions`.
- **Behavior**:
  - `onSuccess`: show the background alert only for `data.status === "UPDATING"`.
  - `onError`: show the established synchronization-failure alert.
  - `onSettled`: await invalidation of both query prefixes so successful immediate writes and partial failures refetch local data.
- **Alert copy**: Title `Atualização em andamento`; body `Suas contas e saldos estão sendo sincronizados em segundo plano.`

### Accounts screen wiring

- **Purpose**: Start provider sync from both existing refresh controls without duplicate requests.
- **Location**: `SmartFinances/src/screens/Accounts/index.tsx`.
- **Behavior**: `handleRefresh` returns early while pending; both controls include `isSyncingAccounts` in `refreshing`. Account modal closure retains its direct local `refetchAccounts` behavior.

---

## Data Models

### `ProviderLiveBalance`

```typescript
interface ProviderLiveBalance {
  balance: string;
  currency: string;
  reportedAt: string | null;
}
```

**Relationships**: No Prisma model or migration. Only `balance` is selected for the existing absolute account-balance upsert; currency remains mapped by list-accounts and `reportedAt` is diagnostic metadata not persisted by this feature.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| --- | --- | --- |
| Live balance returns `501` | Use listed balance; no live retry in this refresh | Background alert still appears when resync starts |
| Live balance returns `502` | Use listed balance; asynchronous resync supplies later retry | Background alert still appears when resync starts |
| Other live-balance failure | Log without monetary value; use listed balance and continue | Other accounts are not blocked |
| List-accounts failure for one integration | Log and continue other integrations; still attempt resync | Successful balances remain available; asynchronous path can recover |
| Resync request fails | Return HTTP 503; do not roll back immediate absolute writes | Failure alert plus query refetch reveals successful immediate updates |
| No connected integrations | Return `SYNCED`; no provider calls | Local queries refetch with no background alert |
| RESTRICTED integration | Existing 403 before any provider call | Failure alert; no provider traffic |
| Repeated gesture while pending | Ignore in `handleRefresh` | One provider refresh at a time for that screen |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| --- | --- | --- | --- |
| Large controller already mixes provider orchestration and response mapping | `smart-finances-backend/src/controllers/bankingIntegration.controller.ts:361` | Duplicating the resync loop would drift between Home and Accounts | Extract one private `resyncIntegrations` helper and cover both controller paths. |
| Live balance introduces one external call per bank account | `smart-finances-backend/src/services/bankingSync.service.ts` new method | Many accounts can increase latency or provider throttling | Sequential calls, explicit user-trigger only, no polling, and duplicate-gesture guard. |
| Immediate query refetch does not mean webhook completion | `SmartFinances/src/hooks/useSyncAccounts.ts` | Users could assume investment balances are already final | Accounts-specific alert states that synchronization continues in the background; no completion claim or fake polling. |
| Provider absolute writes and transfer deltas can race | `transaction.controller.ts`, `bankingSync.service.ts` | Temporary double counting remains possible | AD-009 explicitly accepts last-writer-wins and eventual provider correction; do not add locks around external calls. |
| Accounts has no existing refresh screen suite | `SmartFinances/src/__tests__/screens/` | Wiring and duplicate prevention could regress silently | Add a focused screen integration suite with query/store mocks and assert both `RefreshControl` instances. |
| Working trees contain unrelated user edits | Both repositories | Accidental inclusion in task commits | Stage only task-owned paths and never revert existing changes. |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Counterpart balance ownership | AD-009 supersedes AD-006: every newly created counterpart increments its account | Provider balances can remain stale indefinitely for investments; temporary double counting is preferable to permanent manual correction. |
| Provider capability shape | Optional `getLiveBalance` on the provider seam | Preserves future providers without live support while Openi always implements the current path. |
| Immediate write ordering | Finish per-account upserts before starting resync | Guarantees fresher immediate values are available even when the background request later fails. |
| Refetch timing | Await query invalidation on mutation settlement | Covers success, no-integration, and partial-failure outcomes with one consistent path. |
