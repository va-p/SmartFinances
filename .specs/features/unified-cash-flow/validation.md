# Unified Cash Flow Validation

**Verdict**: PASS ✅
**Date**: 2026-12-28
**Spec**: `.specs/features/unified-cash-flow/spec.md`
**Diff range**: `uncommitted working tree`
**Verifier**: independent sub-agent (author ≠ verifier)

Todos os 10 ACs têm evidência ancorada na spec. O gate focado passou com 49/49 testes e os três mutantes foram mortos. Nenhum gap da feature foi encontrado.

---

## Task Completion

Não existe `tasks.md`; a spec usa execução inline e declara dois requisitos mapeados em `spec.md:90-97`.

| Requirement | Status | Notes |
| ----------- | ------ | ----- |
| CF-01 | ✅ Done | Regra compartilhada, cenário e edge cases cobertos. |
| CF-02 | ✅ Done | Home, Overview, agregados por dia e categorias usam a regra compartilhada. |

---

## Spec-Anchored Acceptance Criteria

### Derivação independente dos resultados

A derivação usa o cenário de `spec.md:68-81`, não a implementação:

- Contribuições: `+1000`, `-200`, `+50`, `0`, `-300`, `+100`.
- Receitas: `1000 + 50 + 100 = 1150`.
- Despesas: `|-200| + |-300| = 500`.
- Fluxo líquido: `1150 - 500 = 650`.
- As variantes `canonical` e `inverted` mudam somente os sinais crus do cartão. As magnitudes em account currency continuam `300` e `100`, como exigido por `spec.md:78-79`.

Os demais números também foram re-derivados:

- Conversão: o fixture de `cashFlow.test.ts:143-152` contém `-50` em account currency BRL e cotação BRL→USD `0.2`; portanto a contribuição é `-10 USD`, e os totais são `{ revenues: 0, expenses: 10, cashFlow: -10 }`. Usar `amount: -100` violaria o AC3.
- Exclusão parcial: somente a receita válida de `100` permanece em `cashFlow.test.ts:155-169`; logo o resultado é `{ revenues: 100, expenses: 0, cashFlow: 100 }`.
- Categorias: a regra preservada faz `-200 + 50 = -150`; o total positivo de despesa existente é `150`. No caso canônico com account currency, `150 / 200 × 100 = 75.00%` (`calculateOverviewCategoryTotals.test.ts:196-217`).

### P1: One transaction-level cash-flow rule

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion | Result |
| ------------------------- | -------------------- | ----------------------- | ------ |
| CF-01 / AC1 (`spec.md:44`): líquido = contribuições positivas menos módulo das negativas | No cenário: receitas `1150`, despesas `500`, líquido `650`, nas duas variantes | `src/utils/__tests__/cashFlow.test.ts:103-116` - `expect(result).toEqual({ revenues: 1150, expenses: 500, cashFlow: 650 })` | ✅ PASS |
| CF-01 / AC2 (`spec.md:45`): tipo contém `TRANSFER` | Contribuição zero; cenário somente com transferências retorna três zeros | `src/utils/__tests__/cashFlow.test.ts:131-137` - `expect(result).toEqual({ revenues: 0, expenses: 0, cashFlow: 0 });`; `src/utils/__tests__/processTransactions.test.ts:384-397` - `expect(currentCashFlowValue).toBe(0);` | ✅ PASS |
| CF-01 / AC3 (`spec.md:46`): `amount_in_account_currency` presente | Converter esse valor antes de agregar; no fixture, `-50 BRL → -10 USD`, não usar `amount` | `src/utils/__tests__/cashFlow.test.ts:140-152` - `expect(result).toEqual({ revenues: 0, expenses: 10, cashFlow: -10 });` | ✅ PASS |
| CF-01 / AC4 (`spec.md:47`): cartão conectado `DEBIT` | `-abs(converted) = -300` para raw `-300` ou `+300` | `src/utils/__tests__/cashFlow.test.ts:86-92,103-116` - os dois raw signs alimentam `expect(result).toEqual({ revenues: 1150, expenses: 500, cashFlow: 650 })`; `src/utils/__tests__/calculateOverviewCategoryTotals.test.ts:176-193` - `expect(result[0].total).toBe(150);` | ✅ PASS |
| CF-01 / AC5 (`spec.md:48`): cartão conectado `CREDIT` | `+abs(converted) = +100` para raw `100` ou `-100` | `src/utils/__tests__/cashFlow.test.ts:93-106,112-116` - os dois raw signs alimentam `expect(result).toEqual({ revenues: 1150, expenses: 500, cashFlow: 650 })`; `src/utils/__tests__/calculateOverviewCategoryTotals.test.ts:196-217` - `expect(result[0].total).toBe(150);` | ✅ PASS |
| CF-01 / AC6 (`spec.md:49`): conta ausente ou conversão não suportada | Ignorar somente a linha afetada; a receita válida de `100` permanece | `src/utils/__tests__/cashFlow.test.ts:155-169` - `expect(result).toEqual({ revenues: 100, expenses: 0, cashFlow: 100 });` | ✅ PASS |

A normalização segue exclusivamente `spec.md:28-29`: direção por `type` e magnitude absoluta convertida. Nenhuma convenção de sinal diferente foi inferida da documentação pública do OpenI.

### P1: Home and Overview consume the shared rule

| Criterion (WHEN X THEN Y) | Spec-defined outcome | `file:line` + assertion ou inspeção permitida | Result |
| ------------------------- | -------------------- | --------------------------------------------- | ------ |
| CF-02 / AC1 (`spec.md:61`): Home no período selecionado | Valor exibido deriva da utility compartilhada; cenário produz `650` | `src/screens/Home/index.tsx:318-324` - `return processTransactions(...)`; `src/utils/processTransactions.ts:227-231` - `const { cashFlow: currentCashFlowByPeriod } = calculateCashFlowTotals(...)`; `src/screens/Home/index.tsx:484-486` renderiza `processedData.currentCashFlow`; `src/utils/__tests__/cashFlow.test.ts:118-124` - `expect(homeResult.currentCashFlowValue).toBe(650);` | ✅ PASS |
| CF-02 / AC2 (`spec.md:62`): Overview no período selecionado | Receitas, despesas e líquido vêm diretamente da utility, não de categorias | Inspeção permitida por `spec.md:66`: `src/screens/Overview/index.tsx:216-233` - `const cashFlowTotals = calculateCashFlowTotals({ transactions: transactionsBySelectedPeriod, ... })`; `src/screens/Overview/index.tsx:339-343,363-368` - `cashFlow: currentCashFlow` e `formatCurrency(..., currentCashFlow, ...)` | ✅ PASS |
| CF-02 / AC3 (`spec.md:63`): mesmo escopo, período e moeda | Home e Overview produzem o mesmo número `650` | `src/utils/__tests__/cashFlow.test.ts:112-127` - `expect(result).toEqual(...)` e `expect(homeResult.currentCashFlowValue).toBe(650);`; Overview recebe o mesmo input realizado/visível e chama a mesma utility em `src/screens/Overview/index.tsx:150-151,181-190,216-233` | ✅ PASS |
| CF-02 / AC4 (`spec.md:64`): preservar categorias com contribuição compartilhada | Netting de despesas e receitas brutas preservados; sinais OpenI normalizados | `src/utils/calculateOverviewCategoryTotals.ts:61-69` - `categorySum = categorySum.plus(contribution);`; `src/utils/__tests__/calculateOverviewCategoryTotals.test.ts:95-104` - `expect(result[0].total).toBe(75);`; `:138-153` prova receitas brutas; `:196-217` - `expect(result[0].total).toBe(150);`, `expect(result[0].percent).toBe('75.00%');` | ✅ PASS |

**Status**: ✅ 10/10 ACs cobertos; nenhum spec-precision gap.

---

## Edge Cases

- [x] **Somente transferências**: `spec.md:85` exige três zeros. `src/utils/__tests__/cashFlow.test.ts:131-137` usa `TRANSFER_DEBIT` e `TRANSFER_CREDIT` e executa `expect(result).toEqual({ revenues: 0, expenses: 0, cashFlow: 0 });`.
- [x] **Sinais crus invertidos no cartão**: `spec.md:86` exige totais idênticos. `src/utils/__tests__/cashFlow.test.ts:103-129` executa as variantes `canonical` e `inverted` com a mesma asserção `1150/500/650` e `expect(homeResult.currentCashFlowValue).toBe(650);`.
- [x] **Moeda não suportada em uma linha**: `spec.md:87` exige skip parcial. `src/utils/__tests__/cashFlow.test.ts:155-169` preserva somente `100`; `src/utils/__tests__/processTransactions.test.ts:425-430` executa `expect(currentCashFlowValue).toBe(-10);` e mantém as duas linhas na lista.
- [x] **Futuras, datas inválidas, contas ocultas e fora do período**: `spec.md:88` preserva os pipelines. Home: `src/utils/__tests__/processTransactions.test.ts:326-329` (`expect(currentCashFlowValue).toBe(-50);`), `:121` (data inválida gera lista vazia), `:97` (fora do mês gera lista vazia) e `:513-515` (`expect(currentCashFlowValue).toBe(-50);` com conta oculta excluída). Overview: `src/screens/Overview/index.tsx:150-151,181-190` filtra ocultas, datas inválidas, futuras e fora do período antes de chamar a utility.

---

## Discrimination Sensor

**Sensor depth**: lightweight, três mutações comportamentais dirigidas à nova regra.

**Scratch**: `/private/var/folders/jf/587cvzmn3zb289ds9k6v8xf00000gn/T/zed-agent-terminal-gmEmaN/unified-cash-flow-verifier` sob `$TMPDIR`. Foram copiados `src`, `package.json`, `babel.config.js`, `jest.setup.js` e `tsconfig.json`. `node_modules` foi reutilizado por symlink. Nenhum arquivo da árvore real foi mutado.

O runner final executou `os.chdir(SCRATCH)` antes de chamar `SCRATCH/node_modules/.bin/jest`, garantindo que os aliases `@utils` resolvessem no scratch. O baseline isolado passou com 49/49 antes das mutações. Cada mutante executou os mesmos quatro arquivos do gate focado com `--watchman=false --runInBand`; exit `1` era o resultado esperado para matar o mutante.

Comando de teste usado para cada mutante, com `S` abreviando o caminho do scratch:

```sh
CI=true python3 -c 'import os; os.chdir("S"); os.execv("S/node_modules/.bin/jest", ["jest", "--watchman=false", "--runInBand", "src/utils/__tests__/cashFlow.test.ts", "src/utils/__tests__/processTransactions.test.ts", "src/utils/__tests__/groupTransactionsByDate.test.ts", "src/utils/__tests__/calculateOverviewCategoryTotals.test.ts"])'
```

| Mutation | File:line | Injected fault | Command result | Killed? |
| -------- | --------- | -------------- | -------------- | ------- |
| 1 | `src/utils/cashFlow.ts:54-59` | `return transaction.type === 'CREDIT' ? magnitude : magnitude.negated();` → `return new Decimal(converted);`, removendo direção OpenI por `type` | 4 failed, 45 passed; falharam as duas variantes do cenário e dois testes de categorias OpenI | ✅ Killed |
| 2 | `src/utils/cashFlow.ts:26-36` | Removida a exclusão `includes('TRANSFER')` e permitidos tipos que contêm `CREDIT`/`DEBIT`, fazendo transferências contribuírem | 6 failed, 43 passed; incluiu cenário, somente transferências e três testes de transferências da Home | ✅ Killed |
| 3 | `src/utils/cashFlow.ts:87-90` | `cashFlow: revenues.minus(expenses).toNumber()` → `cashFlow: revenues.plus(expenses).toNumber()` | 15 failed, 34 passed; o cenário produziu `1650` em vez de `650` | ✅ Killed |

**Result**: 3/3 killed, 0 survived - PASS ✅.

**Isolation check**:

```sh
git --no-pager --no-optional-locks status --porcelain > S/status-before.txt
git --no-pager --no-optional-locks status --porcelain > S/status-after.txt
diff -u S/status-before.txt S/status-after.txt
```

`diff` terminou com exit `0`: o porcelain real ficou idêntico. As modificações nativas preexistentes em `android/app/build.gradle`, `app.json` e `ios/SmartFinances.xcodeproj/project.pbxproj` permaneceram intactas. O scratch foi removido com `rm -rf S`. Não houve `stash`, worktree de HEAD ou mutação na árvore real.

---

## Interactive UAT Results

Não necessário. É um bug de cálculo determinístico. A spec fornece resultados numéricos exatos e aceita inspeção direta para o wiring; não há julgamento visual ou fluxo interativo complexo a validar.

---

## Code Quality

| Principle | Status | Evidence |
| --------- | ------ | -------- |
| Minimum code | ✅ | `src/utils/cashFlow.ts:21-92` concentra contribuição e agregação sem configurabilidade desnecessária. |
| Surgical changes | ✅ | O diff da feature limita-se à regra, consumidores, testes e spec. Arquivos nativos do usuário não foram tocados. |
| No scope creep | ✅ | Não houve migração backend, resync OpenI, mudança de filtros ou redesign de categorias. |
| No single-use abstraction | ✅ | A contribuição é consumida por Home/chart e categorias; os totais são consumidos por Home, Overview e dias. |
| Matches patterns | ✅ | Mantém `Decimal`, `convertToBaseCurrency`, filtros de contas ocultas e convenções existentes de formatação. |
| Senior-engineer review | ✅ | A agregação é direta; a dupla filtragem de visibilidade preserva tanto o uso direto da utility quanto os pipelines existentes. |
| Test integrity | ✅ | Nenhum teste existente foi removido, pulado ou enfraquecido. O diff de testes existentes contém somente `24` adições e `0` remoções em `calculateOverviewCategoryTotals.test.ts`. |
| Spec-anchored outcome check | ✅ | 10/10 ACs têm resultados re-derivados e asserções específicas ou inspeção de wiring expressamente permitida. |
| Per-layer Coverage Expectation | ✅ | Domínio tem cobertura 1:1 dos ACs e edges; UI tem integração da Home e inspeção direta de Overview/categorias conforme `spec.md:66`. |
| Every test maps to spec | ✅ | Os cinco testes novos de `cashFlow.test.ts` cobrem CF-01/CF-02 e três edges; o novo teste de categorias cobre CF-02/AC4. |
| Documented guidelines followed | ✅ | `.specs/features/unified-cash-flow/spec.md`, skill `references/validate.md`, `references/coding-principles.md` e configuração Jest/ESLint de `package.json`. |

Nenhum problema de qualidade da feature foi identificado.

---

## Gate Check

### Focused Jest

```sh
CI=true npx jest --watchman=false --runInBand src/utils/__tests__/cashFlow.test.ts src/utils/__tests__/processTransactions.test.ts src/utils/__tests__/groupTransactionsByDate.test.ts src/utils/__tests__/calculateOverviewCategoryTotals.test.ts
```

- **Result**: 49 passed, 0 failed, 0 skipped; 4/4 suites passed.
- **Test count before feature**: 43.
- **Test count after feature**: 49.
- **Delta**: +6: cinco testes em `cashFlow.test.ts`, contando as duas variantes de `it.each`, e um em `calculateOverviewCategoryTotals.test.ts`.
- **Skipped tests**: nenhum; busca por `skip`, `only`, `xtest`/`xit` e `todo` nos quatro arquivos não encontrou ocorrências.
- **Failures**: nenhuma.
- **Integrity evidence**: `processTransactions.test.ts` e `groupTransactionsByDate.test.ts` não aparecem no diff; `calculateOverviewCategoryTotals.test.ts` tem apenas o bloco novo de 24 linhas em `:196-218`.

### Scoped ESLint

```sh
npx eslint src/utils/cashFlow.ts src/utils/processTransactions.ts src/utils/groupTransactionsByDate.ts src/utils/calculateOverviewCategoryTotals.ts src/screens/Overview/index.tsx src/utils/__tests__/cashFlow.test.ts src/utils/__tests__/calculateOverviewCategoryTotals.test.ts
```

**Result**: exit `0`, sem erros ou warnings de lint nos arquivos. A ferramenta emitiu somente o aviso de suporte do TypeScript 6.0.3 pelo `@typescript-eslint` e um `DeprecationWarning` sobre o campo `main` do package.

### TypeScript

Os diagnósticos foram atualizados individualmente para os sete arquivos da feature: `cashFlow.ts`, `processTransactions.ts`, `groupTransactionsByDate.ts`, `calculateOverviewCategoryTotals.ts`, `Overview/index.tsx`, `cashFlow.test.ts` e `calculateOverviewCategoryTotals.test.ts`. **Todos estão sem errors ou warnings.**

`npx tsc --noEmit --pretty false` terminou com exit `2` por erros preexistentes fora do diff, incluindo `app.config.ts`, componentes, testes não alterados e tipos de bibliotecas. Esse resultado global não foi tratado como falha da feature; nenhum diagnóstico foi encontrado nos arquivos alterados.

---

## Pre-existing / Out-of-diff Failures

### Expanded utility suite

```sh
CI=true npx jest --watchman=false --runInBand src/utils/__tests__
```

**Result**: 311 passed, 1 failed, 312 total; 28 suites passed e 1 failed.

A única falha é `src/utils/__tests__/filterSectionsByQuery.test.ts:159`:

```ts
expect(text).toContain('CDB · 100% CDI');
```

Recebido: `CDB · 100.00% CDI...`. O teste isolado reproduziu a mesma falha, com 11 passed e 1 failed em 12. `git diff --exit-code -- src/utils/__tests__/filterSectionsByQuery.test.ts src/utils/filterSectionsByQuery.ts` retornou `0`, confirmando arquivos inalterados. O caminho usa `filterSectionsByQuery`/`groupInvestments`, sem referência a `cashFlow`, `processTransactions` ou `calculateOverviewCategoryTotals`. A falha é preexistente e fora da feature; não foi corrigida nem contada contra o gate.

### Additional non-gate repository-wide attempt

Uma execução extra de `CI=true npx jest --watchman=false --runInBand`, sem limitar paths, apresentou 782 passed e 14 failed em 796 testes, em testes de telas/componentes fora do diff. O Jest também informou handles abertos; o processo não encerrou e a ferramenta atingiu timeout. Essa execução mais ampla não é o gate nem a suíte ampliada de 312 testes e não foi usada no verdict.

---

## Fix Plans

Nenhum fix task da feature. Não há AC descoberto, mutante sobrevivente ou gap de qualidade. As falhas fora do diff permanecem separadas e não foram alteradas.

---

## Requirement Traceability Update

| Requirement | Previous Status | New Status |
| ----------- | --------------- | ---------- |
| CF-01 | Implementing | ✅ Verified |
| CF-02 | Implementing | ✅ Verified |

Atualizada pelo orquestrador após o verdict PASS. Nenhum `lessons.py` foi executado e nenhuma lesson foi registrada, pois não houve sinal de falha da feature.

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 10/10 ACs matched spec outcome; 0 spec-precision gaps.
**Sensor**: 3/3 mutations killed; 0 survived.
**Gate**: 49 passed, 0 failed, 0 skipped.
**Expanded utilities**: 311 passed, 1 pre-existing out-of-diff failure em 312.

**What works**: regra única de contribuição e totais; normalização OpenI nas duas variantes; exclusão de transferências e linhas inválidas; conversão por account currency; paridade de wiring entre Home e Overview; preservação de categorias e agregados por dia.

**Issues found**: nenhum gap da feature. A falha histórica de `filterSectionsByQuery.test.ts:159` e os erros globais preexistentes de TypeScript ficaram fora do verdict.

**Next steps**: o orquestrador atualiza a traceability e decide o fechamento. Nenhuma correção de código é necessária para esta feature.
