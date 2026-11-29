# Account Selection Grouping Validation

**Verdict**: ✅ PASS — os 10 ACs e os quatro edge cases têm evidência de resultado; os gaps anteriores foram resolvidos.
**Date**: 2026-11-29
**Spec**: `.specs/features/account-selection-grouping/spec.md`
**Diff range**: `d495e74..HEAD` (`cc3b242`, `ea653b0`, `70c7613`, `94f5d16`, `8952cd6`, `c59244d`)
**Verifier**: independent sub-agent (author ≠ verifier)

---

## Task Completion

Não existe `.specs/features/account-selection-grouping/tasks.md`; não há checklist de tarefas a reconciliar. Os seis commits do range foram inspecionados.

| Commit | Status | Notes |
| ------ | ------ | ----- |
| `cc3b242` | ✅ Presente | Estado de seleção em `AccountListItem` |
| `ea653b0` | ✅ Presente | Agrupamento em `AccountSelect` |
| `70c7613` | ✅ Presente | Reuso para contraparte e remoção da tela duplicada |
| `94f5d16` | ✅ Presente | Adaptador de seleção múltipla em metas |
| `8952cd6` | ✅ Presente | Fecha o gap ASEL-07 com payload/estado e isolamento dos modais |
| `c59244d` | ✅ Presente | Fecha o gap ASEL-01 com ícones para cinco tipos de conta |

---

## Spec-Anchored Acceptance Criteria

| Criterion | Spec-defined outcome | `file:line` + assertion | Result |
| --------- | -------------------- | ----------------------- | ------ |
| **ASEL-01** — conta simples ou investimento singleton | `AccountListItem` com ícone do tipo, saldo na moeda própria e conversão à moeda-base quando diferente | `src/__tests__/screens/accountSelect.spec.tsx:149-151` — cards 10, 90 e 91 presentes; `:154` — `expect(screen.getByText('R$ 1.000,00')).toBeTruthy()`; `:181-205` — `within(...).UNSAFE_getByType(...)` com `BankIcon` para BANK e INVESTMENTS, `WalletIcon`, `CurrencyBtcIcon` e `CreditCardIcon`, todos com `toBeTruthy()`; `:246-247` — `US$ 100,00` e `(R$ 500,00)` | ✅ PASS |
| **ASEL-02** — duas ou mais posições com a mesma chave na instituição | Um único grupo recolhido, rótulo `CDB · 100.00% CDI (2)` e total `R$ 950,08` | `src/__tests__/screens/accountSelect.spec.tsx:152` — `expect(screen.getByTestId(groupTestID)).toBeTruthy()`; `:153` — rótulo e quantidade exatos; `:155` — total exato; `:156-157` — `expect(screen.queryByTestId(...)).toBeNull()` para os dois membros recolhidos | ✅ PASS |
| **ASEL-03** — expansão e seleção em modo único | Cabeçalho alterna todos os membros sem selecionar/fechar; membro retorna o objeto original e fecha uma vez | `src/__tests__/screens/accountSelect.spec.tsx:212-216` — após pressionar o grupo, `expect(setAccount).not.toHaveBeenCalled()`, `expect(closeSelectAccount).not.toHaveBeenCalled()` e membros 88/89 presentes; `:218-221` — recolhe e reexpande; `:223-226` — `toHaveBeenCalledTimes(1)`, `toHaveBeenCalledWith(accounts[1])`, saldo `toBe(700.06)` e fechamento `toHaveBeenCalledTimes(1)` | ✅ PASS |
| **ASEL-04** — `hideAmount` ativo | Valores de contas e grupos mascarados, nomes preservados | `src/__tests__/screens/accountSelect.spec.tsx:254-255` — nomes `Conta corrente` e `CDB · 100.00% CDI (2)` presentes; `:256-257` — valores `R$ 1.000,00` e `R$ 950,08` ausentes; `:258` — `expect(screen.getAllByText('•••••').length).toBeGreaterThanOrEqual(2)` | ✅ PASS |
| **ASEL-05** — membro em `GoalAccountSelect` e item selecionado | Alterna somente o id tocado, mantém a lista aberta, preserva o objeto original e mostra check somente no item ativo | `src/__tests__/screens/goalAccountSelect.spec.tsx:98-104` — estado inicial `toEqual([89])`, check no item 89 e ausência no 88; `:106-114` — após tocar 88, `toEqual([89, 88])`, saldo `toBe(700.06)` e ambos os itens ainda presentes; `:116-119` — segundo toque resulta `toEqual([89])`; `src/__tests__/components/accountListItem.spec.tsx:46-47` — `CheckCircleIcon` presente e `CaretRightIcon` nulo quando ativo | ✅ PASS |
| **ASEL-06** — contas virtuais ou ocultas | Excluir essas contas do seletor compartilhado | `src/__tests__/screens/accountSelect.spec.tsx:269-270` — `expect(screen.queryByTestId('account-select-account-11')).toBeNull()` e o mesmo para id 12; `src/screens/GoalAccountSelect/index.tsx:40-44` e `src/screens/RegisterTransaction/index.tsx:2156,2197` confirmam que os três fluxos usam esse seletor | ✅ PASS |
| **ASEL-07** — origem e contraparte em `RegisterTransaction` | Ambos usam `AccountSelect`; cada callback é preservado e somente o modal correspondente fecha | `src/__tests__/screens/registerTransactionSubscriptions.spec.tsx:461-469` — após selecionar a contraparte, `expect(mockAccountSelectProps.some(({ account }) => account === mockSyncedAccount)).toBe(true)`, `expect(mockAccountDestinationModal.dismiss).toHaveBeenCalledTimes(1)` e `expect(mockAccountModal.dismiss).not.toHaveBeenCalled()`; `:475-484` — após selecionar a origem, `accountId` `toBe('1')`, nome `toBe('Conta sincronizada')`, integração `toEqual(integration)`, `mockAccountModal.dismiss` uma vez e `mockAccountDestinationModal.dismiss` nunca | ✅ PASS |
| **ASEL-08** — migração e remoção da tela duplicada | Nenhum uso/mock ativo de `AccountDestinationSelect`; implementação e estilos removidos | `src/__tests__/screens/registerTransactionSubscriptions.spec.tsx:461` — `fireEvent.press(screen.getByTestId('select-destination-account'))` exercita o mock de `AccountSelect`; `:468` — `expect(mockAccountDestinationModal.dismiss).toHaveBeenCalledTimes(1)`. `git diff --name-status d495e74..HEAD` registra `D src/screens/AccountDestinationSelect/index.tsx` e `D src/screens/AccountDestinationSelect/styles.ts`; busca por `@screens/AccountDestinationSelect` em `src/**/*.{ts,tsx}` não encontrou ocorrências | ✅ PASS |
| **ASEL-09** — erro, loading, vazio e refresh | Alerta `Contas` com orientação exata; indicador de loading; mensagens vazias preservadas; refresh chama `refetchAccounts` | `src/__tests__/screens/accountSelect.spec.tsx:292` — `expect(screen.UNSAFE_getByType(ActivityIndicator)).toBeTruthy()`; `:310-313` — `expect(alertSpy).toHaveBeenCalledWith('Contas', 'Não foi possível buscar as suas contas. Verifique sua conexão com a internet e tente novamente.')`; `:271-275` — mensagem vazia padrão; `src/__tests__/screens/goalAccountSelect.spec.tsx:125-129` — mensagem vazia específica de metas; `accountSelect.spec.tsx:320-322` — evento `refresh` e `expect(refetchAccounts).toHaveBeenCalledTimes(1)` | ✅ PASS |
| **ASEL-10** — manual, instituição, moedas e mais de três | Sem `investmentData` permanece individual; chaves em instituições diferentes não se unem; cada saldo é convertido antes da soma; todos os membros aparecem | `src/__tests__/screens/accountSelect.spec.tsx:150-152` — cards 90 (manual) e 91 (outra instituição), com grupo somente para 88/89; `:244-247` — total `R$ 700,00`, membro `US$ 100,00` e conversão `(R$ 500,00)`; `:233-237` — após expandir, `expect(screen.getByTestId(...)).toBeTruthy()` para ids 1, 2, 3 e 4 | ✅ PASS |

**Status**: ✅ 10/10 ACs cobertos com resultados ancorados na spec. Nenhum spec-precision gap.

---

## Edge Cases

- [x] **Investimento sem `investmentData`**: `accountSelect.spec.tsx:150` — `expect(screen.getByTestId('account-select-account-90')).toBeTruthy()`; o item manual não entra no grupo.
- [x] **Mesma chave em instituições diferentes**: `accountSelect.spec.tsx:151-152` — conta 91 individual e um único grupo `inst-1` para 88/89.
- [x] **Grupo com moedas diferentes**: `accountSelect.spec.tsx:244-247` — `R$ 700,00` = USD 100 × 5 + BRL 200; membro mantém `US$ 100,00` e mostra `(R$ 500,00)`.
- [x] **Grupo com mais de três membros**: `accountSelect.spec.tsx:233-237` — os quatro ids têm `getByTestId(...)` após expansão.

---

## Discrimination Sensor

O sensor foi executado na validação anterior sobre `94f5d16` e **não foi repetido**. `git diff --name-status 94f5d16..HEAD` mostra somente `src/__tests__/screens/accountSelect.spec.tsx` e `src/__tests__/screens/registerTransactionSubscriptions.spec.tsx`; nenhum arquivo de implementação mudou. As três mutações continuam representativas do mesmo código.

**Sensor depth**: lightweight, três mutações comportamentais em cópia descartável criada por `git archive HEAD`; o worktree real nunca foi mutado e `git stash` não foi usado.
**Scratch**: diretório temporário fora do projeto, removido após os testes.

| Mutation | File:line | Description | Resultado histórico do gate focado | Killed? |
| -------- | --------- | ----------- | ---------------------------------- | ------- |
| 1 | `src/screens/AccountSelect/index.tsx:71` | `if (group.count <= 1)` → `if (group.count > 1)` | 6 failed, 17 passed. A asserção do rótulo `CDB · 100.00% CDI (2)` falhou | ✅ Killed |
| 2 | `src/screens/AccountSelect/index.tsx:208` | Seleção passa `displayAccount(item)` em vez de `item` | 2 failed, 21 passed. `toHaveBeenCalledWith(accounts[1])` recebeu saldo formatado; a store de metas recebeu string em vez de `700.06` | ✅ Killed |
| 3 | `src/components/AccountListItem/index.tsx:56` | `isActive ?` → `!isActive ?` | 3 failed, 20 passed. As asserções de `CaretRightIcon` e `CheckCircleIcon` falharam | ✅ Killed |

**Result**: 3/3 killed — PASS ✅

**Porcelain antes do sensor histórico**:

```text
 M .specs/LESSONS.md
 M .specs/lessons.json
 M ios/SmartFinances.xcodeproj/project.pbxproj
 M src/screens/InstitutionDetails/index.tsx
```

**Porcelain depois da remoção do scratch**: idêntico, linha por linha. Essas alterações do usuário continuam preservadas e fora do escopo.

---

## Gate Check

### Gate focado

- **Command**: `yarn test src/__tests__/components/accountListItem.spec.tsx src/__tests__/screens/accountSelect.spec.tsx src/__tests__/screens/goalAccountSelect.spec.tsx src/__tests__/screens/registerTransactionSubscriptions.spec.tsx --runInBand --watchman=false --forceExit`
- **Exit**: 0
- **Result**: 4/4 suites, **24 passed, 0 failed, 0 skipped**.

### Gate completo atual

- **Command**: `yarn test --runInBand --watchman=false --forceExit`
- **Exit**: 1, somente pelas falhas preexistentes confirmadas.
- **Result**: 79 suites, 73 passed e 6 failed; **648 tests, 635 passed, 13 failed, 0 skipped**.
- **Test count before feature**: 633 tests, 620 passed, 13 failed, 6 failed suites.
- **Test count after feature**: 648 tests, 635 passed, 13 failed, 6 failed suites.
- **Delta**: **+15 tests, +15 passed, +0 failed**.

A baseline `d495e74` foi executada em cópia descartável na primeira validação: **633 tests, 620 passed, 13 failed, 6 failed suites**. O JSON do gate atual confirma os mesmos arquivos e títulos de falha:

| Suite com falha, idêntica na baseline e no HEAD | Testes falhos |
| ------------------------------------------------ | ------------- |
| `src/__tests__/screens/bankingIntegrationDetails.spec.tsx` | 4 |
| `src/utils/__tests__/filterSectionsByQuery.test.ts` | 1 |
| `src/__tests__/screens/institutionDetails.spec.tsx` | 2 |
| `src/__tests__/components/investmentGroupListItem.spec.tsx` | 3 |
| `src/__tests__/screens/subscriptions.spec.tsx` | 3 |
| `src/__tests__/screens/profile.spec.tsx` | Suite não executa por `NativeEventEmitter`; já falhava na baseline |

**Regression assessment**: nenhuma regressão no gate completo. Nenhum teste foi removido ou pulado. Os commits `8952cd6` e `c59244d` alteram somente testes, adicionam as asserções exigidas pelos gaps e acrescentam um teste de ícones.

### Lint focado

- **Command**: `yarn eslint` nos quatro testes e em `AccountListItem`, `AccountSelect`, `GoalAccountSelect`.
- **Exit**: 0. Somente warnings do tooling sobre TypeScript 6 fora da faixa oficial do parser e `Invalid 'main' field`.
- `RegisterTransaction/index.tsx` foi excluído conforme solicitado; o lint global não foi usado como gate desta feature.

---

## Interactive UAT Results

Não realizada. A solicitação foi de validação automatizada independente; nenhum resultado de UAT foi presumido.

---

## Code Quality

| Principle | Status |
| --------- | ------ |
| Minimum code; sem abstrações desnecessárias | ✅ |
| Surgical changes; diff restrito à feature | ✅ |
| No scope creep | ✅ |
| Matches patterns, incluindo `groupInvestments` e cards existentes | ✅ |
| Spec-anchored outcome check | ✅ 10/10 ACs |
| Per-layer Coverage Expectation met | ✅ |
| Every new test maps to a spec requirement — no unclaimed tests | ✅ |
| Payload/conjunction rule | ✅ Contraparte e origem verificam valor/estado e fechamento |
| Documented guidelines followed: `references/coding-principles.md` | ✅ |
| Senior-review readiness | ✅ |

---

## Fix Plans

Nenhum gap pendente. Os dois fix tasks da validação anterior foram concluídos em `8952cd6` e `c59244d`.

---

## Requirement Traceability Update

O relatório não altera `spec.md`, cujos requisitos já estavam marcados como `Verified`.

| Requirement | Previous Status | New Status |
| ----------- | --------------- | ---------- |
| ASEL-01 | Needs Fix na validação anterior | ✅ Verified |
| ASEL-02 | Verified | ✅ Verified |
| ASEL-03 | Verified | ✅ Verified |
| ASEL-04 | Verified | ✅ Verified |
| ASEL-05 | Verified | ✅ Verified |
| ASEL-06 | Verified | ✅ Verified |
| ASEL-07 | Needs Fix na validação anterior | ✅ Verified |
| ASEL-08 | Verified | ✅ Verified |
| ASEL-09 | Verified | ✅ Verified |
| ASEL-10 | Verified | ✅ Verified |

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 10/10 ACs cobertos; 4/4 edge cases cobertos; 0 spec-precision gaps.
**Sensor**: 3/3 mutations killed; não repetido porque a implementação não mudou.
**Gate**: focado 24/24; completo 635 passed e as mesmas 13 falhas da baseline, sem regressão.

**What works**: ícones por tipo, saldos e conversões, agrupamento por instituição e chave, expansão completa, seleção do objeto original, privacidade, seleção múltipla, filtros, callbacks e modais isolados de origem/contraparte, remoção da tela duplicada e contratos de query/refresh.

**Issues found**: nenhum gap pendente nesta revalidação.

**Next steps**: nenhum fix task. PASS limpo, portanto nenhuma lição foi registrada.
