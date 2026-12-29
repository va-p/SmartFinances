# Unified Cash Flow Specification

## Problem Statement

Home and Overview calculate different cash-flow values for the same realized transactions. Home sums signed day totals, while Overview subtracts category totals that also net same-category credits. Connected credit cards add a second inconsistency because imported amounts and account-currency amounts do not always carry the same sign.

## Goals

- [x] Home and Overview return the same cash flow for the same transactions, period, and base currency.
- [x] One shared domain rule determines transaction contributions, revenues, expenses, and net cash flow.
- [x] OpenI connected-card purchases and credits remain correct whether raw amount signs are canonical or inverted.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Change Home account-filter behavior | Account selection is a separate product feature; parity applies to identical input scopes. |
| Redesign category breakdown semantics | Same-category expense netting and gross revenue categories are existing, independently verified behavior. |
| Backend migration or OpenI resync | The frontend can normalize both existing absolute values and signed values without a data migration. |
| Classify credit-card bill payments as transfers | Only explicit `TRANSFER_*` rows are excluded; payment pairing is a separate rule. |

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Revenue and expense definition | Revenues are positive normalized contributions; expenses are the absolute value of negative normalized contributions; cash flow is revenues minus expenses. | This produces a direct transaction-level net without double-counting same-category credits. | y |
| Non-card sign convention | Preserve the stored signed amount for non-connected-card accounts. | Existing application tests and historical manual data use the amount sign as their contract. | y |
| OpenI card sign convention | For a `CREDIT` account with `bankingIntegrationId`, derive direction from `type` and use the absolute converted magnitude: `CREDIT` positive, `DEBIT` negative. | The backend normalizes direction by provider type, while `amountInAccountCurrency` is stored as an absolute magnitude. Canonical and inverted raw signs therefore need the same result. | y |
| OpenI documentation precision | Treat the public card endpoint as silent about amount signs. | The supplied documentation lists `type`, `amount`, and `amountInAccountCurrency`, but gives no card-specific sign definition. | y |
| Period and visibility | Preserve existing realized-date, selected-period, hidden-account, and unsupported-currency exclusions. | The defect is aggregation and sign normalization, not period behavior. | y |

**Open questions:** none - all resolved or logged above.

## User Stories

### P1: One transaction-level cash-flow rule ⭐ MVP

**User Story**: As a user, I want Home and Overview to show the same cash flow so that I can trust my financial result in every period.

**Why P1**: The current values disagree materially and can reverse the interpretation of a period.

**Acceptance Criteria**:

1. The system SHALL calculate net cash flow as positive normalized transaction contributions minus the absolute value of negative normalized transaction contributions. <!-- ubiquitous -->
2. WHEN a transaction type contains `TRANSFER` THEN the system SHALL exclude that transaction from revenues, expenses, and net cash flow. <!-- event-driven -->
3. WHEN `amount_in_account_currency` is present THEN the system SHALL convert its value to the base currency before aggregation instead of converting `amount`. <!-- event-driven -->
4. WHEN a connected credit-card transaction has type `DEBIT` THEN the system SHALL contribute the negated absolute converted magnitude regardless of the raw amount sign. <!-- event-driven -->
5. WHEN a connected credit-card transaction has type `CREDIT` THEN the system SHALL contribute the positive absolute converted magnitude regardless of the raw amount sign. <!-- event-driven -->
6. IF account data is missing or base-currency conversion is unsupported THEN the system SHALL exclude the affected transaction from cash-flow totals without excluding other convertible transactions. <!-- unwanted-behavior -->

**Independent Test**: The shared utility receives the exact scenario below and returns revenues `1150`, expenses `500`, and cash flow `650` for canonical and inverted connected-card raw signs.

### P1: Home and Overview consume the shared rule ⭐ MVP

**User Story**: As a maintainer, I want both screens and day/chart aggregates to consume one domain utility so that cash-flow rules cannot drift again.

**Why P1**: Duplicated sign and aggregation logic caused this defect.

**Acceptance Criteria**:

1. WHEN Home processes realized transactions for a selected period THEN the system SHALL derive the displayed cash-flow value through the shared cash-flow utility. <!-- event-driven -->
2. WHEN Overview renders cash flow for a selected period THEN the system SHALL derive revenues, expenses, and net from the shared utility instead of subtracting category totals. <!-- event-driven -->
3. WHEN Home and Overview receive the realized visible transactions from the acceptance scenario in the same period and base currency THEN the system SHALL produce the identical numeric cash flow `650`. <!-- event-driven -->
4. The system SHALL preserve category breakdown behavior while using the shared transaction-contribution rule for connected-card signs. <!-- ubiquitous -->

**Independent Test**: Utility integration tests prove the Home processing result is `650`; direct wiring inspection proves Overview and category calculations consume the same contribution helper.

## Acceptance Scenario

All rows are realized, visible, BRL-denominated, and inside the selected period:

| Row | Account | Type | `amount` | `amount_in_account_currency` | Contribution |
| --- | --- | --- | --- | --- | --- |
| Salary | Bank | CREDIT | 1000 | absent | +1000 |
| Food purchase | Bank | DEBIT | -200 | absent | -200 |
| Food credit | Bank | CREDIT | 50 | absent | +50 |
| Own-account transfer | Bank | TRANSFER_DEBIT | -999 | absent | 0 |
| Card purchase | Connected credit card | DEBIT | -300 or +300 | 300 | -300 |
| Card credit | Connected credit card | CREDIT | 100 or -100 | 100 | +100 |

Expected totals: revenues `1000 + 50 + 100 = 1150`; expenses `200 + 300 = 500`; cash flow `1150 - 500 = 650`.

## Edge Cases

- IF every transaction is a transfer THEN the system SHALL return revenues `0`, expenses `0`, and cash flow `0`.
- IF a connected-card raw amount has the opposite sign from its canonical representation THEN the system SHALL return the same totals as the canonical representation.
- IF one transaction has an unsupported account currency THEN the system SHALL skip only that transaction's contribution.
- WHEN future, invalid-date, hidden-account, or out-of-period rows are present THEN the existing screen pipelines SHALL keep them out of realized selected-period totals.

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| CF-01 | P1: One transaction-level cash-flow rule | Execute | Verified |
| CF-02 | P1: Home and Overview consume the shared rule | Execute | Verified |

**Coverage:** 2 total, 2 mapped to inline execution steps, 0 unmapped.

## Success Criteria

- [x] The acceptance scenario returns exactly `1150`, `500`, and `650` for both raw-sign variants.
- [x] Existing focused tests remain green without deleted, skipped, or weakened cases.
- [x] Focused Jest, scoped ESLint, and changed-file TypeScript diagnostics pass; the global TypeScript baseline remains failing outside the diff.
- [x] Independent verification passes with behavior-level mutations killed.
