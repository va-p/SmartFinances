# manual-accounts-list Validation

**Verdict**: PASS ✅ — os seis ACs e os dois edge cases têm asserções spec-anchored. O gap da prop `id` foi corrigido em `38e4b43` e o mutante que remove `String(...)` foi morto.
**Date**: 2026-11-29
**Spec**: `.specs/features/manual-accounts-list/spec.md`
**Diff range**: `f297b4d^..38e4b43` (`fix/accounts-list`)
**Verifier**: independente (author ≠ verifier)

---

## Task Completion

Não há `tasks.md` formal. As duas etapas inline e a correção de validação estão commitadas separadamente.

| Etapa | Commit | Status | Notas |
| --- | --- | --- | --- |
| Lista somente manual e renomeação da tela | `f297b4d` | ✅ Done | Filtro, rename e testes da lista/rota. |
| Modal de conta conectada e refresh | `d4578e9` | ✅ Done | Interação, edição/exclusão e testes do modal. |
| Asserção exata do tipo da prop `id` | `38e4b43` | ✅ Verified | Mock captura `id` sem coerção; asserção usa `toBe('10')`. |

---

## Spec-Anchored Acceptance Criteria

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + asserção exata | Result |
| --- | --- | --- | --- |
| P1 Manual, AC1: resposta mista | Renderizar a conta manual com `bankingIntegration: null` e não renderizar a integrada. | `src/__tests__/screens/manualAccountsList.spec.tsx:87` — `expect(await screen.findByText('Conta manual com instituição')).toBeTruthy();`<br>`src/__tests__/screens/manualAccountsList.spec.tsx:90` — `expect(screen.queryByText('Conta importada')).toBeNull();` | ✅ PASS |
| P1 Manual, AC2: instituição sem integração | A conta `Conta manual com instituição`, com `institution` preenchida e `bankingIntegration: null`, permanece visível. | Fixture: `src/__tests__/screens/manualAccountsList.spec.tsx:54`–`63`.<br>`src/__tests__/screens/manualAccountsList.spec.tsx:87` — `expect(await screen.findByText('Conta manual com instituição')).toBeTruthy();` | ✅ PASS |
| P1 Manual, AC3: rename sem migrar rota | O default export da rota existente `/options/accountsList` é exatamente `ManualAccountsList`. | `src/__tests__/screens/manualAccountsList.spec.tsx:109` — `expect(AccountsListRoute).toBe(ManualAccountsList);`<br>O import parte de `src/app/(app)/options/accountsList.tsx`, preservando o caminho da rota. | ✅ PASS |
| P1 Connected, AC1: pressionar linha conectada | Abrir uma vez o `ModalView` secondary intitulado `Editar Conta` para a conta pressionada. | `src/__tests__/screens/bankingIntegrationDetails.spec.tsx:242` — `expect(mockAccountModal.present).toHaveBeenCalledTimes(1);`<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:243` — `expect(screen.getByText('Editar Conta')).toBeTruthy();`<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:244` — `expect(screen.getByText('secondary')).toBeTruthy();` | ✅ PASS |
| P1 Connected, AC2: prop do formulário | `RegisterAccount` recebe a prop `id` com valor e tipo exatos `'10'` após pressionar a conta numérica `10`. | `src/__tests__/screens/bankingIntegrationDetails.spec.tsx:80` — `mockReceivedAccountId = id;` captura a prop sem coerção.<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:245` — `expect(mockReceivedAccountId).toBe('10');` | ✅ PASS |
| P1 Connected, AC3: fechar após edição | Invalidar exatamente `['bankingIntegration', '28']`, dispensar o modal uma vez e limpar o ID. | `src/__tests__/screens/bankingIntegrationDetails.spec.tsx:261` — `expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['bankingIntegration', '28'] });`<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:264` — `expect(mockAccountModal.dismiss).toHaveBeenCalledTimes(1);`<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:266` — `expect(useCurrentAccountSelected.getState().accountId).toBe('');` | ✅ PASS |
| P1 Connected, AC3: fechar após exclusão | Invalidar exatamente `['bankingIntegration', '28']`, dispensar o modal uma vez e limpar o ID. | `src/__tests__/screens/bankingIntegrationDetails.spec.tsx:296` — `expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['bankingIntegration', '28'] });`<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:299` — `expect(mockAccountModal.dismiss).toHaveBeenCalledTimes(1);`<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:301` — `expect(useCurrentAccountSelected.getState().accountId).toBe('');` | ✅ PASS |

**Status**: ✅ 6/6 ACs cobertos com asserções equivalentes ao outcome da spec. O AC de invalidação/dismiss tem evidência separada para edição e exclusão.

### Verificação de profundidade e rastreabilidade dos testes novos

- O teste da lista mista tem asserção positiva e negativa; não se limita a renderizar sem erro.
- O teste de rota compara identidade de componente com `toBe`, não apenas a existência do módulo.
- O teste de abertura verifica press, `present`, título, tipo e a prop `id` sem serialização.
- Os testes de edição e exclusão verificam query key exata, dismiss e limpeza de seleção. A exclusão também verifica o payload exato da API.
- Os seis testes novos mapeiam para MAC-01, MAC-02 ou edge case listado. Não há teste novo sem requisito nem asserção rasa remanescente.

---

## Edge Cases

| Edge case | Spec-defined outcome | Evidência | Result |
| --- | --- | --- | --- |
| Todas as contas são integradas | Exibir o empty state existente e não exibir `Conta importada`. | `src/__tests__/screens/manualAccountsList.spec.tsx:99` — `expect(await screen.findByText('Nenhuma conta criada. Crie contas para visualizá-la aqui.')).toBeTruthy();`<br>`src/__tests__/screens/manualAccountsList.spec.tsx:104` — `expect(screen.queryByText('Conta importada')).toBeNull();` | ✅ PASS |
| Conta conectada tem ID numérico | Converter o ID para string antes de selecioná-lo e entregá-lo ao modal. | A fixture usa `id: 10` em `src/__tests__/screens/bankingIntegrationDetails.spec.tsx:117`. A captura sem coerção em `:80` e `src/__tests__/screens/bankingIntegrationDetails.spec.tsx:245` — `expect(mockReceivedAccountId).toBe('10');` distinguem `'10'` de `10`.<br>`src/__tests__/screens/bankingIntegrationDetails.spec.tsx:292` — `expect(mockDeleteAccount).toHaveBeenCalledWith('account/delete', { params: { account_id: '10' } });` confirma o mesmo tipo no fluxo de exclusão. | ✅ PASS |

**Status**: ✅ 2/2 edge cases cobertos.

---

## Discrimination Sensor

Cópias isoladas temporárias, com `node_modules` vinculado por symlink. Nenhum `git stash` ou mutação na árvore real.

| Mutation | File:line original | Fault injetado | Resultado dos testes | Killed? |
| --- | --- | --- | --- | --- |
| 1 — validação inicial | `src/screens/ManualAccountsList/index.tsx:84` | Removeu `&& !account.bankingIntegration`. | `manualAccountsList.spec.tsx`: 2 failed, 1 passed; exit 1. Falhou a ausência da conta importada e o empty state. | ✅ Killed |
| 2 — validação inicial | `src/screens/BankingIntegrationDetails/index.tsx:105` | Removeu `editAccountBottomSheetRef.current?.present();`. | `bankingIntegrationDetails.spec.tsx`: 1 failed, 6 passed; exit 1. `present` recebeu 0 chamadas, esperado 1. | ✅ Killed |
| 3 — validação inicial | `src/screens/BankingIntegrationDetails/index.tsx:114` | Removeu `await refreshDetails();` somente de `handleCloseEditAccount`. | `bankingIntegrationDetails.spec.tsx`: 2 failed, 5 passed; exit 1. Edição e exclusão observaram 0 invalidações. | ✅ Killed |
| 4 — revalidação `38e4b43` | `src/screens/BankingIntegrationDetails/index.tsx:104` | `setAccountId(String(id));` → `setAccountId(id);`. | `bankingIntegrationDetails.spec.tsx`: 2 failed, 5 passed; exit 1. A nova asserção em `:245` falhou com `Expected: "10" / Received: 10`. A exclusão também recebeu `account_id: 10`. | ✅ Killed |

**Sensor depth**: lightweight, três mutações iniciais preservadas e uma mutação focada na correção.
**Result**: 4/4 killed — PASS ✅
**Isolation inicial**: `git status --porcelain` foi vazio antes e depois dos três primeiros mutantes; scratch e backups foram removidos.
**Isolation da revalidação**: o baseline antes e depois do quarto mutante foi idêntico:

```text
 M .specs/LESSONS.md
 M .specs/lessons.json
?? .specs/features/manual-accounts-list/validation.md
```

O scratch da revalidação foi removido. A reescrita deste relatório ocorreu somente depois dessa confirmação.

---

## Gate Check

### Jest de escopo

- **Gate command**: `yarn test src/__tests__/screens/bankingIntegrationDetails.spec.tsx src/__tests__/screens/manualAccountsList.spec.tsx --runInBand --watchman=false`
- **Result**: 10 passed, 0 failed, 0 skipped; 2/2 suites; exit 0.
- **Test count before feature**: 4 testes no arquivo de `BankingIntegrationDetails`; nenhum teste de `ManualAccountsList`.
- **Test count after feature e fix**: 10.
- **Delta**: +6 testes.
- **Skipped tests**: nenhum.
- **Failures**: nenhum.
- **Warnings**: React emitiu avisos `act(...)`; não houve falha de gate.

### ESLint do teste corrigido

- **Gate command**: `yarn eslint src/__tests__/screens/bankingIntegrationDetails.spec.tsx`
- **Result**: exit 0, nenhum erro ou warning do ESLint. A toolchain emitiu apenas o aviso de TypeScript 6.0.3 fora da faixa suportada pelo parser e um deprecation warning de `package.json`.

### Test Integrity Check

- O diff preserva integralmente os quatro testes preexistentes de `BankingIntegrationDetails` e adiciona três.
- `manualAccountsList.spec.tsx` é novo e adiciona três testes.
- `38e4b43` fortalece a asserção da prop sem remover testes ou reduzir a contagem.
- Nenhum teste foi removido, skipped ou teve asserção enfraquecida no range `f297b4d^..38e4b43`.
- As falhas amplas preexistentes informadas pelo autor ficaram fora do escopo e não foram atribuídas à feature.

---

## Code Quality

| Principle | Status | Evidência |
| --- | --- | --- |
| Minimum code / sem abstrações desnecessárias | ✅ | Reutiliza `ModalView`, `RegisterAccount`, store e React Query existentes. |
| Surgical changes | ✅ | O fix altera somente o mock e a asserção do ID no teste de `BankingIntegrationDetails`. |
| No scope creep | ✅ | Sem mudanças de backend, sincronização ou rota. |
| Matches existing patterns/style | ✅ | Fluxo de conta segue o padrão da lista manual; mock registra a prop recebida diretamente. |
| Test Integrity | ✅ | Quatro testes anteriores preservados; +6 testes, nenhum skip/remoção; correção fortalece a asserção. |
| Spec-anchored outcome check | ✅ | Todos os valores, tipos, query keys e estados exigidos pela spec têm asserção direta. |
| Per-layer Coverage Expectation | ✅ | Seis dos seis ACs têm cobertura precisa, incluindo edição e exclusão. |
| Every new test maps to a spec requirement | ✅ | Seis de seis testes novos mapeados. |
| Documented guidelines followed | ✅ | `validate.md` e `coding-principles.md` do skill; nenhuma guideline adicional foi fornecida pela spec. |
| Senior-engineer review | ✅ | A asserção sem coerção e o mutante morto fecham o gap anterior. |

---

## Interactive UAT Results

Não executado. A solicitação exigiu verificação automatizada, diff e sensor; não houve interação UAT com o usuário.

---

## Fix Verification

### Fix 1: tipo e valor da prop de `RegisterAccount`

- **Commit**: `38e4b43` (`test(accounts): assert connected account id type`).
- **Correção**: `mockReceivedAccountId = id;` captura a prop sem coerção e `expect(mockReceivedAccountId).toBe('10');` verifica valor e tipo.
- **Gate**: 10/10 testes e ESLint do arquivo passaram.
- **Discrimination**: remover `String(...)` produziu `Expected: "10" / Received: 10` e matou o mutante.
- **Status**: ✅ Resolved. Não restam fix tasks.

---

## Requirement Traceability Update

| Requirement | Previous Status | New Status |
| --- | --- | --- |
| MAC-01 | Verified | ✅ Verified |
| MAC-02 | Needs Fix na validação anterior | ✅ Verified |

A spec não foi alterada pelo Verifier.

---

## Lessons

Nenhuma nova lesson registrada nesta revalidação limpa. `L-021` já registra o gap anterior.

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 6/6 ACs; 2/2 edge cases.
**Sensor**: 4/4 mutations killed, incluindo os três resultados anteriores e o mutante do fix.
**Gate**: 10 passed, 0 failed; ESLint do teste corrigido com exit 0.

**What works**: filtro de contas integradas, retenção de conta manual com instituição, empty state, rename com rota preservada, abertura do modal secondary com `id: '10'`, invalidação/dismiss após edição e exclusão, e conversão do ID no fluxo de API.

**Issues found**: nenhum gap remanescente.

**Next steps**: nenhum para esta feature.
