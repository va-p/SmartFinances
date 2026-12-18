# Connected Account Balance Updates Context

**Gathered:** 2026-12-18
**Spec:** `.specs/features/connected-account-balance-updates/spec.md`
**Status:** Ready for specification approval

---

## Feature Boundary

Reverse the no-balance-delta rule only for newly created transfer counterparts, and add a user-triggered hybrid provider refresh to the existing Accounts pull-to-refresh controls. Provider traffic stays in the backend; investments and other account data finish through the existing asynchronous resync and webhook pipeline.

---

## Implementation Decisions

### Transfer counterpart balances

- Remove the connected-account exemption for newly created counterparts.
- Preserve the signed transfer convention and use the counterpart's account-currency amount when supplied.
- Keep conversion and both accounts' writes atomic.
- Keep link-existing balance-neutral because both existing rows already carry balance effects.

### Accounts hybrid refresh

- User selected **hybrid refresh** on 2026-12-18.
- List provider accounts and request live balance once per returned bank account during an explicit refresh.
- Persist successful live balances as absolute values.
- On `501` or `502`, use the listed `currentBalance` and do not retry live balance in that refresh.
- Start the existing asynchronous resync after the immediate bank-balance phase; investments and other account data remain webhook-driven.
- Do not add polling or another visual refresh control.

### Discussion pace

- User selected **Guided** on 2026-12-18.
- Safe defaults are stated with rationale; only independent product forks require further questions.

### Agent's Discretion

- Exact Accounts-specific alert body, backend route name, provider/service method names, and test organization.
- Treatment of undocumented per-account live failures: use the listed balance, log without monetary values, and continue.
- Preserve successful immediate balance writes and refetch them if the later resync request fails.

### Declined / Undiscussed Gray Areas → Assumptions

- No new visual affordance: reuse both existing `RefreshControl` instances because the requested pattern is Home's pull-to-refresh.
- No completion polling: later investment/account updates remain asynchronous, matching the requested background-notification pattern.
- No historical backfill: this change applies to future conversions and refreshes only.
- Other live-balance errors use the same listed-balance fallback as `501`/`502`, preventing one account from blocking the refresh.

---

## Specific References

- Existing Home request and background alert: `src/hooks/useSyncTransactions.ts`.
- Existing Accounts refresh controls: `src/screens/Accounts/index.tsx`.
- Superseded product decision: AD-006 in `.specs/STATE.md` and TRC-05 in `.specs/features/transfer-correction/spec.md`.
- Openi list accounts: https://developer.openi.com.br/docs/openfinance/bank-account/list-accounts
- Openi live balance: https://developer.openi.com.br/docs/openfinance/bank-account/get-live-balance

---

## Deferred Ideas

- Reconciliation or backfill for balances already affected by the old transfer rule.
- Investment maturity lifecycle changes and deletion/reconciliation of positions no longer returned by Openi.
