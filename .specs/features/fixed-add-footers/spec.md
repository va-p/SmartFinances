# Fixed Add Footers Specification

## Problem Statement

The add buttons on Institutions and BankingIntegrations currently render inside each list instead of remaining fixed above the bottom navigation bar. They must follow the layout already used by ManualAccountsList and Categories.

## Goals

- [ ] Keep both add buttons visible in an absolute footer above the bottom navigation bar.
- [ ] Preserve list spacing and each button's existing action.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Shared footer abstraction | The requested change replicates an existing local pattern; extraction is unnecessary for this scope. |
| Button behavior changes | Only placement and list spacing change. |
| Bottom-tab height calculation | The existing hook and the reference screens' offset remain unchanged. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Footer offset | Use `bottomTabHeight={bottomTabBarHeight - 32}`. | This is the exact calculation used by ManualAccountsList and Categories to position the footer 16px above the navbar. | y |
| Footer layout | Use an absolute footer with `left: 0` and `right: 0`, outside `ListFooterComponent`. | This keeps the button fixed while list content scrolls. | y |
| List spacing | Use `paddingBottom: bottomTabBarHeight + 16` on both lists. | This preserves the Institutions spacing and aligns BankingIntegrations with the reference pattern so content is not obscured. | y |
| Horizontal button spacing | Apply `marginHorizontal: 20` to both buttons. | This matches the reference footer layout. | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Fixed addition actions ⭐ MVP

**User Story**: As a user viewing Institutions or BankingIntegrations, I want the add action fixed above the navbar so that it remains accessible while I scroll.

**Why P1**: Both screens must match the established navigation-safe layout.

**Acceptance Criteria**:

1. WHILE the Institutions screen is displayed with a bottom-tab height of 80px THEN the system SHALL render its add button in an absolute footer with `bottom: 48`. <!-- state-driven -->
2. WHILE the BankingIntegrations screen is displayed with a bottom-tab height of 80px THEN the system SHALL render its add button in an absolute footer with `bottom: 48`. <!-- state-driven -->
3. The system SHALL set `paddingBottom: 96` on both lists when the bottom-tab height is 80px. <!-- ubiquitous -->
4. WHEN the user presses either fixed add button THEN the system SHALL execute the same action that the button executed before the layout change. <!-- event-driven -->

**Independent Test**: Render each screen with the bottom-tab hook mocked to 80; assert footer position and list padding, then press the button and verify the existing modal or connection action.

---

## Edge Cases

- IF the bottom-tab height changes with device safe-area insets THEN the system SHALL derive footer position and list padding from the hook value instead of fixed pixel constants.
- WHILE either list is empty THEN the system SHALL keep the add button visible in the fixed footer.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| FTR-01 | P1: Fixed addition actions | Execute | Verified |

**Coverage:** 1 total, 1 mapped to an inline execution step, 0 unmapped.

---

## Success Criteria

- [x] Jest proves both footers use `bottom: 48` when the hook returns 80.
- [x] Jest proves both lists use `paddingBottom: 96` for the same hook value.
- [x] Existing BankingIntegrations action tests remain green and the Institutions button opens its registration modal.
- [x] Targeted tests, TypeScript diagnostics, and lint pass for changed files.
