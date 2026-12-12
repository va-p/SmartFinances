# Goal Details Linked Balance Validation

**Result**: ✅ **PASS**. A correção atende ao requisito inline, o teste discrimina a regressão e a suíte completa não apresentou regressões novas.

**Date**: 2026-11-29
**Spec**: requisito inline aprovado pelo usuário; correção pequena, sem `spec.md` ou `tasks.md` formais.
**Diff range**: `cd0938d^..cd0938d`
**Commit**: `cd0938d2d5759d2d9c19a4f75de5b802941b797f` (`fix(goals): keep linked account balances fully visible`)
**Verifier**: independente; validação somente leitura na árvore real e mutação apenas em cópia descartável.

---

## Task Completion

| Task | Status | Notes |
| ---- | ------ | ----- |
| Manter o saldo completo enquanto o nome longo usa o espaço flexível | ✅ Done | Três linhas de estilo e um teste novo; nenhum chamador alterado. |

---

## Spec-Anchored Acceptance Criteria

| Criterion | Spec-defined outcome | `file:line` + assertion/evidence | Result |
| --------- | -------------------- | -------------------------------- | ------ |
| Quando o nome for longo, ele ocupa o espaço flexível e quebra linhas | Nome com `flex: 1`, equivalente a `flexGrow: 1`, `flexShrink: 1`, `flexBasis: 0`; texto sem truncamento de linha única | `src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx:31-35` - `expect(StyleSheet.flatten(name.props.style)).toMatchObject({ flexGrow: 1, flexShrink: 1, flexBasis: 0 })`; `src/screens/GoalDetails/index.tsx:377` usa `LinkedAccountName` sem `numberOfLines`; `src/screens/GoalDetails/styles.ts:91-95` define `flex: 1` | ✅ PASS |
| O saldo mantém largura intrínseca e exibe o valor formatado completo | `flexShrink: 0` e conteúdo exato `R$ 15.774,85`, não apenas o símbolo da moeda | `src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx:36-39` - `expect(StyleSheet.flatten(balance.props.style)).toMatchObject({ flexShrink: 0, marginLeft: 8 })`; linha 40 - `expect(balance.props.children).toBe('R$ 15.774,85')`; `src/screens/GoalDetails/styles.ts:97-102` define `flex-shrink: 0` | ✅ PASS |
| `hideAmount` permanece inalterado | Máscara `•••••` quando verdadeiro; `formatCurrency(...)` quando falso | `src/screens/GoalDetails/index.tsx:379-384` preserva `hideAmount ? '•••••' : formatCurrency(...)`; `git diff cd0938d^ cd0938d -- src/screens/GoalDetails/index.tsx` retornou vazio | ✅ PASS |

**Status**: ✅ 3/3 critérios atendidos; 0 spec-precision gaps; 0 critérios sem evidência.

---

## Commit Scope and Code Quality

`git show --stat cd0938d` e `git diff cd0938d^ cd0938d --name-only` confirmaram somente:

- `src/screens/GoalDetails/styles.ts`: 3 linhas adicionadas.
- `src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx`: arquivo novo com 42 linhas e 1 teste.

O chamador real em `src/screens/GoalDetails/index.tsx:375-386` não mudou. Não houve alterações fora do escopo, abstrações novas, assertions enfraquecidas, testes removidos ou skips introduzidos.

| Principle | Status |
| --------- | ------ |
| Minimum code; sem abstrações desnecessárias | ✅ |
| Surgical changes; somente os dois arquivos aprovados | ✅ |
| No scope creep | ✅ |
| Matches existing styled-components/React Native patterns | ✅ |
| Spec-anchored outcome check | ✅ 3/3 |
| Teste novo mapeia ao requisito e contém asserções não superficiais | ✅ |
| Test integrity; nenhum teste existente alterado ou removido | ✅ |
| Documented guidelines: `references/coding-principles.md` | ✅ |
| Senior-review readiness | ✅ |

---

## Edge Cases

- [x] Nome institucional longo recebe espaço flexível e permanece em `Text` sem `numberOfLines`.
- [x] Saldo longo formatado mantém `flexShrink: 0` e seu conteúdo completo é verificado por igualdade exata.
- [x] `hideAmount` continua exibindo `•••••` no ramo verdadeiro e não sofreu diff.

---

## Gate Check

### Gate focado

- **Command**: `yarn test src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx src/__tests__/utils/goalCalculations.spec.ts --runInBand --watchman=false --forceExit`
- **Exit**: 0.
- **Result**: 2/2 suites passed; **10 passed, 0 failed, 0 skipped**.
- O novo teste `GoalDetails linked account balance layout › keeps the full balance visible while the long account name uses the flexible space` passou.

### ESLint focado

- **Command**: `yarn eslint src/screens/GoalDetails/styles.ts src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx`
- **Exit**: 0; nenhum erro ou warning nos arquivos.
- O tooling emitiu somente os avisos conhecidos sobre TypeScript 6 fora da faixa do parser e `Invalid 'main' field` de `expo-router/entry`.

### Suíte completa e comparação com baseline

- **Command**: `yarn test --runInBand --watchman=false --forceExit`
- **Exit**: 1, exclusivamente pelas falhas preexistentes.
- **Result**: 80 suites, 74 passed, 6 failed; **649 tests, 636 passed, 13 failed, 0 skipped**.
- **Baseline imediatamente anterior**: 648 tests, 635 passed, 13 failed, 6 failed suites.
- **Delta**: **+1 suite, +1 test, +1 passed, +0 failed, +0 skipped**.
- Uma repetição com `--json --outputFile` em diretório temporário confirmou os mesmos seis arquivos e títulos de falha documentados no baseline em `.specs/features/account-selection-grouping/validation.md:101-108`:

| Suite preexistente com falha | Falhas |
| ---------------------------- | ------ |
| `src/__tests__/screens/bankingIntegrationDetails.spec.tsx` | 4 |
| `src/utils/__tests__/filterSectionsByQuery.test.ts` | 1 |
| `src/__tests__/screens/institutionDetails.spec.tsx` | 2 |
| `src/__tests__/components/investmentGroupListItem.spec.tsx` | 3 |
| `src/__tests__/screens/subscriptions.spec.tsx` | 3 |
| `src/__tests__/screens/profile.spec.tsx` | Suite não executa por `NativeEventEmitter`; já falhava no baseline |

**Regression assessment**: nenhuma regressão. A suíte nova passa; os totais e as falhas antigas permanecem exatamente no baseline.

---

## Discrimination Sensor

**Depth**: lightweight, uma mutação direcionada ao comportamento de maior risco.

| Mutation | File:line | Description | Result |
| -------- | --------- | ----------- | ------ |
| 1 | `src/screens/GoalDetails/styles.ts:98` | Removido `flex-shrink: 0` de `LinkedAccountBalance` somente na cópia criada por `git archive cd0938d` | ✅ Killed |

- **Scratch command**: `yarn --cwd <scratch> test src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx --runInBand --watchman=false --forceExit`.
- **Observed**: exit 1; **1 failed, 0 passed**. A asserção `src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx:36-39` falhou porque `flexShrink: 0` estava ausente e `marginLeft: 8` permaneceu.
- **Result**: **1/1 killed; 0 survived**.
- A cópia foi removida após o teste. `git stash` não foi usado.

### Isolation: `git status --porcelain`

Antes do sensor:

```text
 M .specs/LESSONS.md
 M .specs/lessons.json
 M ios/SmartFinances.xcodeproj/project.pbxproj
```

Depois do sensor e da limpeza:

```text
 M .specs/LESSONS.md
 M .specs/lessons.json
 M ios/SmartFinances.xcodeproj/project.pbxproj
```

Os estados são idênticos. `git diff -- src/screens/GoalDetails/styles.ts src/__tests__/screens/goalDetailsLinkedAccounts.spec.tsx src/screens/GoalDetails/index.tsx` também retornou vazio. As mudanças existentes do usuário permaneceram intactas.

---

## Interactive UAT Results

Não realizada. A validação solicitada é automatizada e proporcional a uma correção pequena de estilo; nenhum resultado visual foi presumido.

---

## Lessons

Nenhuma lição registrada. PASS limpo, sem surviving mutant, spec-precision gap, AC falho ou `SPEC_DEVIATION`.

---

## Summary

**Spec-anchored check**: 3/3 critérios atendidos.
**Gate focado**: 10/10 passed; ESLint exit 0.
**Gate completo**: 636 passed, 13 falhas antigas idênticas ao baseline; delta de +1 test/+1 pass.
**Sensor**: 1/1 mutation killed; isolamento confirmado.
**Issues found**: nenhuma.
**Next steps**: nenhum fix task necessário.
