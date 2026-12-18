# Connected Account Balance Updates Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow, per-task gates, independent Verifier, and discrimination sensor.

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Design**: `.specs/features/connected-account-balance-updates/design.md`
**Status**: Done

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: none - strong defaults applied. Test commands and locations come from each repository's `package.json`; backend TypeScript build comes from `tsconfig.json` and frontend lint rules from `.eslintrc.json`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| --- | --- | --- | --- | --- |
| Backend provider and sync service | unit | All new branches; 1:1 to spec ACs; live success, `501`, `502`, other failure, list failure, repeated refresh, and existing upsert behavior | `smart-finances-backend/src/__tests__/*.test.ts` | `node --import tsx --test src/__tests__/openi.service.test.ts src/__tests__/bankingSync.service.test.ts` |
| Backend transfer controller | unit | Both transfer directions, converted values, atomic writes, connected/manual parity, and neutral link-existing | `smart-finances-backend/src/__tests__/transaction.controller.test.ts` | `node --import tsx --test src/__tests__/transaction.controller.test.ts` |
| Backend banking controller and route | integration | New endpoint happy path, no integrations, restricted integration, resync failure, ordering, and existing transaction-sync regression | `smart-finances-backend/src/__tests__/bankingIntegration.limit.test.ts` | `node --import tsx --test src/__tests__/bankingIntegration.limit.test.ts` |
| Frontend mutation hook | unit | Endpoint, `UPDATING` and non-updating responses, failure, both invalidations on success and error | `SmartFinances/src/__tests__/hooks/*.spec.tsx` | `yarn test --watchman=false --runInBand src/__tests__/hooks/useSyncAccounts.spec.tsx` |
| Frontend Accounts screen | integration | Both refresh controls call one mutation, pending state reaches both controls, and pending gestures do not duplicate requests | `SmartFinances/src/__tests__/screens/*.spec.tsx` | `yarn test --watchman=false --runInBand src/__tests__/screens/accountsRefresh.spec.tsx` |
| Documentation and configuration | none | Spec/task validators and relevant build/lint gates only | `.specs/**`, `README.md` | Gate check only |

## Gate Check Commands

> Generated from codebase - confirm before Execute. Run backend commands from `smart-finances-backend` and frontend commands from `SmartFinances`.

| Gate Level | When to Use | Command |
| --- | --- | --- |
| Quick | After provider, service, transfer-controller, or frontend-hook unit tasks | Backend: `node --import tsx --test src/__tests__/openi.service.test.ts src/__tests__/bankingSync.service.test.ts src/__tests__/transaction.controller.test.ts`. Frontend: `yarn test --watchman=false --runInBand src/__tests__/hooks/useSyncAccounts.spec.tsx src/__tests__/hooks/useSyncTransactions.spec.tsx` |
| Full | After endpoint and screen integration tasks | Backend: `yarn test:unit`. Frontend: `yarn test --watchman=false --runInBand src/__tests__/hooks/useSyncAccounts.spec.tsx src/__tests__/hooks/useSyncTransactions.spec.tsx src/__tests__/screens/accountsRefresh.spec.tsx` |
| Build | After documentation tasks and at phase completion | Backend: `yarn build`. Frontend: `yarn eslint src/hooks/useSyncAccounts.ts src/screens/Accounts/index.tsx src/__tests__/hooks/useSyncAccounts.spec.tsx src/__tests__/screens/accountsRefresh.spec.tsx`. Documentation: `python3 /Users/vap/.agents/skills/tlc-spec-driven-v3/scripts/validate_spec.py .specs/features/connected-account-balance-updates/spec.md` and `python3 /Users/vap/.agents/skills/tlc-spec-driven-v3/scripts/validate_tasks.py .specs/features/connected-account-balance-updates/tasks.md` |

---

## Execution Plan

Phases are ordered and run sequentially. Each phase completes before the next begins, and tasks within a phase execute in order.

### Phase 1: Decisions and transfer semantics

```
T1 → T2 → T3
```

### Phase 2: Backend hybrid refresh

```
T3 → T4 → T5
```

### Phase 3: Frontend integration

```
T5 → T6 → T7
```

### Phase 4: API documentation

```
T7 → T8
```

### Phase 5: Verification scope cleanup

```
T8 → T9
```

---

## Task Breakdown

### T1: Record approved requirements and AD-009

**What**: Commit the approved specification, context, design, task plan, and AD-009 superseding the connected-counterpart exemption.
**Where**: `.specs/features/connected-account-balance-updates/`
**Depends on**: None
**Reuses**: AD-006 history in `.specs/STATE.md`
**Requirement**: CAB-01, CAB-02, CAB-03, CAB-04, CAB-05, CAB-06, CAB-07, CAB-08, CAB-09

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] AD-006 is marked superseded by AD-009 and AD-009 records the new ownership rule.
- [x] Traceability maps all nine requirements to tasks.
- [x] Spec and task validators both pass with zero errors.

**Tests**: none
**Gate**: build
**Commit**: `docs(accounts): specify connected balance updates`

---

### T2: Apply every new counterpart balance delta

**What**: Remove the connected-account balance exemption in transfer conversion and update spec-anchored controller tests for both directions, converted values, atomic behavior, and neutral link-existing.
**Where**: `smart-finances-backend/src/controllers/transaction.controller.ts`
**Depends on**: T1
**Reuses**: Existing `computeBalanceDelta` and `makeFakeTx` controller tests
**Requirement**: CAB-01, CAB-02, CAB-03

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Connected `TRANSFER_DEBIT` and `TRANSFER_CREDIT` counterparts produce `-500` and `+500` destination deltas respectively.
- [x] Converted account-currency values drive the delta; manual and connected accounts use the same path.
- [x] Existing link-existing tests still prove no extra counterpart write.
- [x] Quick backend gate passes with no deleted or skipped tests.

**Tests**: unit
**Gate**: quick
**Commit**: `fix(transfers): update connected counterpart balances`

---

### T3: Add Openi live-balance provider capability

**What**: Add the provider-neutral live-balance DTO/capability and implement Openi's documented live-balance GET with existing response and error mapping.
**Where**: `smart-finances-backend/src/services/openi.service.ts`
**Depends on**: T2
**Reuses**: `bankingProvider.ts` seam and existing Openi `headers`, `unwrap`, and `toOpeniError`
**Requirement**: CAB-04, CAB-05

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Openi calls `/items/:itemId/accounts/:accountId/balance/live` once with Bearer authorization.
- [x] Success maps `balance`, `currency`, and nullable `reportedAt`; provider errors retain existing status mapping.
- [x] Openi unit tests pass and backend build has no interface implementation errors.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(openi): fetch live bank balances`

---

### T4: Implement immediate bank-balance refresh

**What**: Add `BankingSyncService.refreshBankBalances` with sequential list/live calls, absolute upserts, listed fallback, and per-account/integration failure isolation.
**Where**: `smart-finances-backend/src/services/bankingSync.service.ts`
**Depends on**: T3
**Reuses**: Existing `upsertBankAccount` and provider registry
**Requirement**: CAB-04, CAB-05

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Live `1520.35` persists as `1520.35`; `501`, `502`, missing capability, and other failures persist the listed balance without a second live call.
- [x] One account failure does not block later accounts; list failure does not block later integrations.
- [x] Repeated completed calls perform exactly one new live request per returned account and never compound balances.
- [x] Quick backend gate passes with no deleted or skipped tests.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(sync): refresh bank balances with fallback`

---

### T5: Add the Accounts sync endpoint

**What**: Add `GET /banking-integration/sync/accounts`, share one resync helper with transaction sync, and cover guard, ordering, empty, success, and resync-failure responses.
**Where**: `smart-finances-backend/src/controllers/bankingIntegration.controller.ts`
**Depends on**: T4
**Reuses**: Existing auth/restriction guard, integration query, status updates, and routes
**Requirement**: CAB-06, CAB-08, CAB-09

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Immediate refresh completes before resync; accepted integrations become `UPDATING` and return `status = "UPDATING"`.
- [x] No integrations returns `SYNCED` without provider calls; restricted integrations fail before any provider refresh.
- [x] Resync failure returns 503 without rolling back immediate writes, and existing transaction-sync tests remain green.
- [x] Full backend gate and backend build pass.

**Tests**: integration
**Gate**: full
**Commit**: `feat(banking): add account sync endpoint`

---

### T6: Create the Accounts synchronization mutation

**What**: Add `useSyncAccounts` with the new endpoint, Accounts-specific background alert, failure alert, and awaited accounts/transactions invalidation on settlement.
**Where**: `SmartFinances/src/hooks/useSyncAccounts.ts`
**Depends on**: T5
**Reuses**: `useSyncTransactions.ts` mutation and test pattern
**Requirement**: CAB-07, CAB-08

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] `UPDATING` shows exactly one background alert; `SYNCED` shows none.
- [x] Success and error both invalidate `accounts` and `transactions`; error shows the failure alert.
- [x] Quick frontend gate and scoped lint pass.

**Tests**: unit
**Gate**: quick
**Commit**: `feat(accounts): add account sync mutation`

---

### T7: Wire hybrid sync into both Accounts refresh controls

**What**: Replace local-only refresh with the mutation, expose pending state in both controls, and block duplicate pending gestures.
**Where**: `SmartFinances/src/screens/Accounts/index.tsx`
**Depends on**: T6
**Reuses**: Both existing `RefreshControl` instances and direct account-modal refetch
**Requirement**: CAB-07

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] Both controls invoke the same mutation and include its pending state in `refreshing`.
- [x] A gesture while pending starts no additional request.
- [x] Account modal close still refetches accounts directly.
- [x] Full frontend gate and scoped lint pass.

**Tests**: integration
**Gate**: full
**Commit**: `feat(accounts): refresh provider balances on pull`

---

### T8: Document the account sync API

**What**: Add the Accounts sync endpoint and hybrid behavior to the backend README and close feature traceability for independent verification.
**Where**: `smart-finances-backend/README.md`
**Depends on**: T7
**Reuses**: Existing Banking Integrations and Openi Operations sections
**Requirement**: CAB-04, CAB-05, CAB-06, CAB-07, CAB-08, CAB-09

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] README documents route, immediate live/fallback behavior, asynchronous completion, and no polling.
- [x] All tasks are marked complete and requirement coverage has zero unmapped entries.
- [x] Build gate passes and the tree is ready for the independent Verifier.

**Tests**: none
**Gate**: build
**Commit**: `docs(banking): document account balance sync`

---

### T9: Remove unrelated Accounts layout changes

**What**: Restore the pre-feature Android footer and currency formatting in the committed feature diff while preserving CAB wiring and the user's separate footer work outside the commit.
**Where**: `SmartFinances/src/screens/Accounts/index.tsx`
**Depends on**: T8
**Reuses**: Existing CAB refresh tests and the pre-feature Accounts layout
**Requirement**: CAB-07

**Tools**:

- MCP: NONE
- Skill: `tlc-spec-driven`

**Done when**:

- [x] The committed Accounts diff contains only refresh-related changes, with no `Platform`, footer, or unrelated formatting delta.
- [x] All eight focused frontend tests pass and scoped lint has no diagnostics beyond the four pre-feature indentation errors.
- [x] The user's Android footer work is restored as uncommitted working-tree content and is not included in the feature commit.

**Tests**: integration
**Gate**: full
**Commit**: `fix(accounts): keep refresh changes scoped`

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5

Phase 1: T1 → T2 → T3
Phase 2: T4 → T5
Phase 3: T6 → T7
Phase 4: T8
Phase 5: T9
```

Execution is strictly sequential. The original eight tasks fit one inline batch. T9 is the independent Verifier's required scope-fix task, and re-verification follows it automatically.

---

## Task Granularity Check

| Task | Scope | Status |
| --- | --- | --- |
| T1: Record requirements and AD-009 | 1 documentation unit | ✅ Granular |
| T2: Apply counterpart deltas | 1 conversion branch + co-located tests | ✅ Granular |
| T3: Add live-balance capability | 1 provider operation + co-located tests | ✅ Granular |
| T4: Implement bank-balance refresh | 1 service method + co-located tests | ✅ Granular |
| T5: Add Accounts sync endpoint | 1 endpoint + shared helper + co-located tests | ✅ Granular |
| T6: Create Accounts mutation | 1 hook + co-located tests | ✅ Granular |
| T7: Wire Accounts refresh | 1 screen handler + two existing controls + co-located tests | ✅ Granular |
| T8: Document account sync | 1 documentation section | ✅ Granular |
| T9: Remove unrelated Accounts layout changes | 1 scope-restoration unit | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| --- | --- | --- | --- |
| T1 | None | Phase 1 entry | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | T2 | T2 → T3 | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T4 | T4 → T5 | ✅ Match |
| T6 | T5 | T5 → T6 | ✅ Match |
| T7 | T6 | T6 → T7 | ✅ Match |
| T8 | T7 | T7 → T8 | ✅ Match |
| T9 | T8 | T8 → T9 | ✅ Match |

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| --- | --- | --- | --- | --- |
| T1 | Documentation/configuration | none | none | ✅ OK |
| T2 | Backend transfer controller | unit | unit | ✅ OK |
| T3 | Backend provider | unit | unit | ✅ OK |
| T4 | Backend sync service | unit | unit | ✅ OK |
| T5 | Backend banking controller and route | integration | integration | ✅ OK |
| T6 | Frontend mutation hook | unit | unit | ✅ OK |
| T7 | Frontend Accounts screen | integration | integration | ✅ OK |
| T8 | Documentation/configuration | none | none | ✅ OK |
| T9 | Frontend Accounts screen | integration | integration | ✅ OK |
