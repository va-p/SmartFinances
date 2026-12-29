# Validation: overview-summary-consistency - PASS

**Verdict**: PASS
**Date**: 2026-12-29
**Spec**: inline no pedido de verificação, escopo Small
**Diff range**: uncommitted working tree
**Verifier**: independente (author != verifier)

## Spec inline

1. Quando a Overview apresentar Fluxo de Caixa, Despesas e Receitas para o mesmo período e moeda, os três valores devem vir de `processedData.cashFlowTotals`, de modo que `receitas - despesas = fluxo`.
2. No cenário de aceite, os totais compartilhados são `revenues=1150`, `expenses=500` e `cashFlow=650`. A análise por categoria produz despesa líquida `350`, intencionalmente diferente. Os botões devem exibir `R$ 500,00`, `R$ 1.150,00` e `R$ 650,00`, respectivamente.
3. Gráficos e listas por categoria permanecem inalterados.

## Derivação independente do aceite

Os fixtures estão em `src/__tests__/screens/overviewSummaryConsistency.spec.tsx:192`.

- Receitas: `1000 + 50 + 100 = 1150`. A transferência de `-999` não entra no fluxo, conforme `src/utils/cashFlow.ts:26`.
- Despesas: `200 + 300 = 500`. O cartão conectado usa a magnitude em moeda da conta e o tipo para definir o sinal, conforme `src/utils/cashFlow.ts:52`.
- Fluxo: `1150 - 500 = 650`, a mesma identidade implementada em `src/utils/cashFlow.ts:87`.
- Despesa analítica da categoria Alimentação: `(200 - 50) + (300 - 100) = 350`. Créditos da mesma categoria líquidam débitos em `src/utils/calculateOverviewCategoryTotals.ts:51` e `src/utils/calculateOverviewCategoryTotals.ts:72`.

Os três cabeçalhos consomem a desestruturação única de `processedData.cashFlowTotals` em `src/screens/Overview/index.tsx:331`. Fluxo usa `currentCashFlow` em `src/screens/Overview/index.tsx:355`; Despesas e Receitas usam `curExpenses` e `curRevenues` em `src/screens/Overview/index.tsx:365`.

## Spec-Anchored Acceptance Criteria

| AC | Resultado definido pela spec | Evidência e asserção | Resultado |
| --- | --- | --- | --- |
| AC1: Despesas usa o total compartilhado | `R$ 500,00`, não o líquido analítico `R$ 350,00` | Fonte em `src/screens/Overview/index.tsx:367`; `expect(categoryButtons).toEqual(...)` com `R$\u00a0500,00` em `src/__tests__/screens/overviewSummaryConsistency.spec.tsx:237` | PASS |
| AC2: Receitas usa o total compartilhado | `R$ 1.150,00` | Fonte em `src/screens/Overview/index.tsx:371`; mesma asserção exata com `R$\u00a01.150,00` em `src/__tests__/screens/overviewSummaryConsistency.spec.tsx:237` | PASS |
| AC3: Fluxo usa o total compartilhado | `R$ 650,00`, com `1150 - 500 = 650` | Fonte em `src/screens/Overview/index.tsx:355`; `expect(cashFlowButtons[1]).toEqual(...)` com `R$\u00a0650,00` em `src/__tests__/screens/overviewSummaryConsistency.spec.tsx:233` | PASS |
| AC4: Comportamento analítico preservado | Gráficos e listas continuam por categoria | `expensesByCategory` em `src/screens/Overview/index.tsx:556` e `revenuesByCategory` em `src/screens/Overview/index.tsx:592`; nenhum hunk do diff alcança essas seções | PASS |

**Status**: 4/4 ACs verificados. Nenhum gap de precisão da spec.

## Integridade e escopo do diff

- `src/screens/Overview/index.tsx` tem somente dois hunks: remoção de `categoryRevenues/categoryExpenses` e substituição das duas fontes dos botões.
- `src/__tests__/screens/overviewSummaryConsistency.spec.tsx` é arquivo novo (`??`). Nenhum teste preexistente aparece no diff analisado; nenhuma asserção anterior foi alterada, enfraquecida ou removida.
- O teste verifica props completas dos botões, incluindo descrição, valor formatado e espaço não separável. Não é uma asserção superficial de existência.

## Gate Check

Comando executado:

```sh
CI=true npx jest --watchman=false --runInBand src/__tests__/screens/overviewSummaryConsistency.spec.tsx src/utils/__tests__/cashFlow.test.ts src/utils/__tests__/processTransactions.test.ts src/utils/__tests__/groupTransactionsByDate.test.ts src/utils/__tests__/calculateOverviewCategoryTotals.test.ts
```

- **Suítes**: 5 passed, 0 failed, 5 total.
- **Testes**: 50 passed, 0 failed, 0 skipped, 50 total.
- **Snapshots**: 0.
- **Tempo**: 3.938 s.
- **Contagem antes da feature**: 49, derivada dos 50 atuais menos o único teste do arquivo novo.
- **Delta**: +1 teste.

ESLint executado:

```sh
npx eslint src/screens/Overview/index.tsx src/__tests__/screens/overviewSummaryConsistency.spec.tsx
```

Resultado: exit 0, sem erros ou warnings de lint nos arquivos. A ferramenta emitiu somente o aviso de suporte do TypeScript 6.0.3 por `@typescript-eslint/typescript-estree` e o aviso de depreciação `DEP0128` sobre `expo-router/entry`.

## Discrimination Sensor

**Profundidade**: lightweight.
**Baseline isolado**: 1/1 teste passou antes das mutações.
**Resultado**: 2/2 mutantes mortos, 0 sobreviventes. PASS.

| Mutação | Local | Falha observada | Resultado |
| --- | --- | --- | --- |
| A: restaurar Despesas/Receitas dos totais líquidos de categoria | `src/screens/Overview/index.tsx:367` e `src/screens/Overview/index.tsx:371` | `src/__tests__/screens/overviewSummaryConsistency.spec.tsx:237`: Despesas esperado `R$ 500,00`, recebido `R$ 350,00`; Receitas permaneceu `R$ 1.150,00` | Killed |
| B: trocar Fluxo por `curRevenues + curExpenses` | `src/screens/Overview/index.tsx:357` | `src/__tests__/screens/overviewSummaryConsistency.spec.tsx:233`: esperado `R$ 650,00`, recebido `R$ 1.650,00` | Killed |

O sensor usou uma cópia sob `$TMPDIR`, com `node_modules` por symlink. As execuções válidas definiram o `cwd` do processo como o scratch. Uma tentativa inicial lançada a partir do diretório real foi invalidada porque o resolver usou a implementação real; ela não entra na contagem. O baseline e ambos os mutantes foram repetidos com o harness corrigido.

`git status --porcelain` foi capturado antes e depois. As saídas são idênticas. O scratch foi removido. Não houve stash nem mutação da árvore real.

## Code Quality

| Princípio | Resultado |
| --- | --- |
| Código mínimo e mudança cirúrgica | PASS |
| Sem abstrações, configurabilidade ou escopo extra | PASS |
| Padrões existentes de `formatCurrency` e `processedData` preservados | PASS |
| Gráficos e listas não alterados | PASS |
| Testes mapeiam os ACs e verificam valores exatos | PASS |
| Integridade dos testes preservada | PASS |
| Cobertura da camada afetada adequada ao escopo Small | PASS |
| `coding-principles.md` seguido | PASS |

## Diagnósticos e UAT

- O novo teste não tem diagnósticos.
- `src/screens/Overview/index.tsx:570` e `src/screens/Overview/index.tsx:606` reportam incompatibilidade preexistente nas props `externalLabelComponent={renderExternalLabel}`. Ambas as linhas estão fora dos hunks do diff. Classificação: preexistente/fora do escopo, sem correção nesta validação.
- UAT visual não é necessário para este veredito. As props e os valores formatados têm asserções determinísticas. O usuário pode confirmar o número real no dispositivo como verificação complementar.

## Resumo

**Overall**: PASS, pronto dentro do escopo Small.

- Spec-anchored check: 4/4 ACs.
- Gate: 50 passed, 0 failed, 0 skipped; 5/5 suítes.
- Sensor: 2/2 mutantes mortos.
- Gaps dentro do escopo: nenhum.
- Commit, stash ou push: não executados.
