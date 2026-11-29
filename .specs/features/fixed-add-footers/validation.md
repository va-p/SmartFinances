# Validation: fixed-add-footers - PASS

**Date**: 2026-11-29
**Spec**: `.specs/features/fixed-add-footers/spec.md`
**Diff range**: `1df2954^..1df2954` (`1df2954c88eb610a46a84817dba391a753fa2af3`, branch `fix/accounts-list`)
**Verifier**: agente independente (author != verifier)

## Task Completion

| Task | Status | Notes |
| --- | --- | --- |
| Etapa inline FTR-01 | Done | Commit `1df2954`; não há `tasks.md`, conforme o escopo informado. |

## Spec-Anchored Acceptance Criteria

| Criterion | Spec-defined outcome | `file:line` + asserção exata | Result |
| --- | --- | --- | --- |
| AC1: Institutions com tab height 80 | Footer absoluto com `bottom: 48` | `src/__tests__/screens/institutions.spec.tsx:66-70` - `expect(StyleSheet.flatten(screen.getByTestId('add-institution-footer').props.style)).toMatchObject({ position: 'absolute', bottom: 48 })` | PASS |
| AC2: BankingIntegrations com tab height 80 | Footer absoluto com `bottom: 48` | `src/__tests__/screens/bankingIntegrations.spec.tsx:175-179` - `expect(StyleSheet.flatten(screen.getByTestId('connect-new-account-footer').props.style)).toMatchObject({ position: 'absolute', bottom: 48 })` | PASS |
| AC3: spacing das duas listas com tab height 80 | `paddingBottom: 96` em ambas | `src/__tests__/screens/institutions.spec.tsx:71-73` - `expect(screen.getByTestId('institutions-list').props.contentContainerStyle).toMatchObject({ paddingBottom: 96 })`; `src/__tests__/screens/bankingIntegrations.spec.tsx:180-182` - `expect(screen.getByTestId('connected-accounts-list').props.contentContainerStyle).toMatchObject({ paddingBottom: 96 })` | PASS |
| AC4: pressionar cada ação fixa | Institutions abre o modal; BankingIntegrations preserva o fluxo de conexão | `src/__tests__/screens/institutions.spec.tsx:75-76` - `fireEvent.press(screen.getByText('Criar Nova Instituição')); expect(mockInstitutionModal.present).toHaveBeenCalledTimes(1)`. BankingIntegrations: `src/__tests__/screens/bankingIntegrations.spec.tsx:122-128` pressiona `connect-new-account-button` e verifica `expect(alertSpy).toHaveBeenCalledWith('Contas conectadas com sucesso!', expect.stringContaining('importadas'))`; `:141-147` pressiona o mesmo botão e verifica `expect(alertSpy).toHaveBeenCalledWith('Conexão bancária', expect.stringContaining('Nenhuma nova conexão'))`; `:160-166` pressiona o mesmo botão e verifica `expect(mockNavigate).toHaveBeenCalledWith({ pathname: '/banking-callback', params: { itemId: 'item-1', status: 'success' } })` | PASS |

**Spec-anchored status**: 4/4 ACs cobertos com os resultados exatos da spec; 0 spec-precision gaps.

Os três testes de ação de BankingIntegrations são preexistentes: `shows success and lists the new integration when the session closes silently` (`src/__tests__/screens/bankingIntegrations.spec.tsx:114`), `shows the neutral alert when no new integration appears` (`:133`) e `navigates to the callback screen when params arrive` (`:152`).

## Edge Cases

| Edge case | Evidência e asserção exata | Result |
| --- | --- | --- |
| Safe-area muda a altura: posição e padding derivam do hook | Os mocks retornam 80 em `src/__tests__/screens/institutions.spec.tsx:23` e `src/__tests__/screens/bankingIntegrations.spec.tsx:37`. As asserções exatas são `toMatchObject({ position: 'absolute', bottom: 48 })` em `src/__tests__/screens/institutions.spec.tsx:70` e `src/__tests__/screens/bankingIntegrations.spec.tsx:179`, e `toMatchObject({ paddingBottom: 96 })` em `src/__tests__/screens/institutions.spec.tsx:73` e `src/__tests__/screens/bankingIntegrations.spec.tsx:182`. O sensor também matou a remoção dos offsets em ambas as telas. | PASS |
| Lista vazia mantém a ação visível | Institutions recebe `data: []` em `src/__tests__/screens/institutions.spec.tsx:53`; após `fireEvent.press` na ação, `expect(mockInstitutionModal.present).toHaveBeenCalledTimes(1)` em `:76`. BankingIntegrations recebe `mockGet.mockResolvedValue({ data: [] })` em `src/__tests__/screens/bankingIntegrations.spec.tsx:73` e verifica `expect(screen.getByTestId('connect-new-account-button')).toBeTruthy()` em `:183`. | PASS |

## Gate Check

- **Gate executado literalmente**: `yarn test srcinstitutions.spec.tsx src/__tests__/screens/bankingIntegrations.spec.tsx --runInBand --watchman=false` selecionou apenas BankingIntegrations: 1 suíte, 6 testes passaram. O primeiro padrão não contém o caminho real de Institutions.
- **Gate com o caminho real corrigido**: `yarn test src/__tests__/screens/institutions.spec.tsx src/__tests__/screens/bankingIntegrations.spec.tsx --runInBand --watchman=false`.
- **Result**: 2 suítes passaram; 7 testes passaram, 0 falharam, 0 foram ignorados; 0 snapshots.
- **Test count before feature**: 5 testes preexistentes em BankingIntegrations; Institutions não tinha suíte.
- **Test count after feature**: 7.
- **Delta**: +2 testes, um por tela.
- **Integridade**: o diff não remove nem altera qualquer `it` ou asserção preexistente. Em BankingIntegrations, apenas adiciona `StyleSheet`, muda o mock compartilhado de `bottomTabBarHeight` de 0 para 80 e acrescenta o teste FTR-01. Institutions é uma suíte nova. Nenhum teste foi removido, enfraquecido ou ignorado.
- **Console não bloqueante**: o warning preexistente de `act(...)` apareceu em `refetches integrations on focus`; o teste e o gate passaram.

### ESLint

- **Comando**: `yarn eslint src/screens/Institutions/index.tsx src/screens/Institutions/styles.ts src/screens/BankingIntegrations/index.tsx src/screens/BankingIntegrations/styles.ts src/__tests__/screens/institutions.spec.tsx src/__tests__/screens/bankingIntegrations.spec.tsx`.
- **Result**: exit 0; 0 erros e 1 warning: `src/screens/BankingIntegrations/index.tsx:7` - `useLocalSearchParams` não usado. É o warning preexistente fora do diff.
- O aviso de compatibilidade do parser com TypeScript 6.0.3 é ambiental e não produziu erro de lint.

## Discrimination Sensor

**Sensor depth**: lightweight, em snapshot descartável de `git archive 1df2954`, fora da árvore real. `node_modules` foi vinculado ao projeto e o arquivo local ignorado `src/api/api.ts` foi copiado apenas para o scratch. Uma execução preliminar de BankingIntegrations sem esse arquivo foi descartada como falha de setup; somente as execuções válidas abaixo contam no sensor.

| Mutation | File:line | Descrição | Evidência | Killed? |
| --- | --- | --- | --- | --- |
| 1 | `src/screens/Institutions/index.tsx:142` | `bottomTabBarHeight - 32` -> `bottomTabBarHeight` | `institutions.spec.tsx`: esperado `bottom: 48`, recebido `bottom: 80`; 1 teste falhou | Yes |
| 2 | `src/screens/BankingIntegrations/index.tsx:253` | `bottomTabBarHeight - 32` -> `bottomTabBarHeight` | `bankingIntegrations.spec.tsx`: esperado `bottom: 48`, recebido `bottom: 80`; 1 teste falhou e os 5 preexistentes passaram | Yes |
| 3 | `src/screens/BankingIntegrations/index.tsx:246` | `paddingBottom: bottomTabBarHeight + 16` -> `paddingBottom: bottomTabBarHeight` | `bankingIntegrations.spec.tsx`: esperado `paddingBottom: 96`, recebido `paddingBottom: 80`; 1 teste falhou e os 5 preexistentes passaram | Yes |

**Result**: 3/3 mutantes mortos - PASS.

**Isolamento**: `git status --porcelain` na árvore real estava vazio antes e depois do sensor. Após remover o scratch, `git diff --exit-code 1df2954 -- <seis arquivos>` retornou 0 e sem saída. Nenhum `git stash` foi usado.

## Code Quality

| Principle | Status | Evidence |
| --- | --- | --- |
| Minimum code e surgical changes | PASS | Footers locais, sem abstração compartilhada; alterações limitadas ao posicionamento, spacing, testIDs e testes. |
| No scope creep | PASS | O diff contém a spec e os seis arquivos solicitados; ações existentes preservadas. |
| Matches patterns | PASS | `bottomTabBarHeight - 32`, footer absoluto com `left/right: 0`, `marginHorizontal: 20` e `paddingBottom: bottomTabBarHeight + 16` seguem a spec e o padrão de referência. |
| Spec-anchored outcome check | PASS | 4/4 ACs e 2/2 edge cases têm `file:line` e asserções exatas. |
| Test integrity | PASS | +2 testes; nenhum teste removido, enfraquecido ou ignorado. |
| Documented guidelines | PASS | `.specs/features/fixed-add-footers/spec.md` e `references/coding-principles.md` seguidos. |

## Interactive UAT

Não realizado. A mudança visual é pequena e os resultados definidos pela spec foram verificados por testes automatizados e pelo sensor.

## Fix Plans

Nenhum gap ou fix task.

## Requirement Traceability

| Requirement | Previous Status | Verified Status |
| --- | --- | --- |
| FTR-01 | Verified | Verified |

## Summary

**Overall**: PASS - pronto.

**Spec-anchored check**: 4/4 ACs e 2/2 edge cases; 0 gaps.
**Gate**: 7 testes passaram; ESLint com 0 erros.
**Sensor**: 3/3 mutantes mortos; isolamento comprovado.
**Issues found**: nenhuma.
**Lessons**: nenhuma registrada, pois o PASS não produziu sinal real.
**Next steps**: nenhum.
