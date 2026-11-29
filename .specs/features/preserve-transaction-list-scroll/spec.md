# Preserve Transaction List Scroll Specification

## Problem Statement

Ao abrir `RegisterTransaction`, as listas de `Home`, `Account` e `TransactionsByCategory` são remontadas porque seus componentes animados são recriados durante o render. A remontagem zera o scroll e obriga o usuário a procurar novamente a transação ao fechar o modal. `BudgetDetails` possui o mesmo fluxo de modal e deve permanecer sem regressão.

## Goals

- [x] Preservar o offset vertical da lista durante o ciclo de abertura e fechamento de `RegisterTransaction` nas quatro telas com listas de transações.
- [x] Eliminar a remontagem das listas causada por mudanças de estado do modal, sem restauração manual por timers.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Preservar uma transação âncora após inserção ou remoção de itens | Mudanças no conjunto de dados seguem o comportamento nativo das listas |
| Scroll de outros modais ou listas sem transações | Não fazem parte do defeito relatado |
| Persistir o offset depois de desmontar ou navegar para fora da tela | O requisito cobre apenas o ciclo do modal na mesma tela |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Condição para exigir offset idêntico | Período, filtros, busca e dados permanecem inalterados durante o ciclo | Com os mesmos dados e layout, o offset anterior continua válido e mensurável | y |
| Fechamentos cobertos | Botão de fechar, cancelamento e dismiss do bottom sheet | A lista não deve depender da ação que fecha o modal | y |
| Estratégia de correção | Manter identidade estável dos componentes de lista | Ataca a remontagem observada sem duplicar o estado de scroll | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Continuar da mesma posição após consultar uma transação ⭐ MVP

**User Story**: Como usuário, quero abrir e fechar uma transação sem perder a posição da lista para continuar navegando no mesmo ponto.

**Why P1**: O defeito se repete em toda consulta de transação e afeta diretamente a navegação principal do app.

**Acceptance Criteria**:

1. WHEN o usuário abre `RegisterTransaction` a partir de `Home`, `Account`, `TransactionsByCategory` ou `BudgetDetails` com a lista rolada THEN o sistema SHALL manter a instância e o offset vertical atuais da lista durante a abertura. <!-- event-driven -->
2. WHEN o usuário fecha `RegisterTransaction` sem alterar período, filtros, busca ou dados THEN o sistema SHALL exibir a lista no mesmo offset vertical numérico existente imediatamente antes da abertura, sem retornar a `0`. <!-- event-driven -->
3. WHILE `RegisterTransaction` altera apenas o estado de apresentação do modal o sistema SHALL preservar o estado interno da lista de transações em vez de remontá-la. <!-- state-driven -->

**Independent Test**: Renderizar cada tela com uma lista cujo offset inicial controlado seja `480`, abrir e fechar o modal e verificar que a mesma instância conserva o offset `480` nos dois eventos.

---

## Edge Cases

- IF a lista já estiver no offset `0` THEN o sistema SHALL mantê-la no offset `0`, sem criar deslocamento adicional.
- IF os dados mudarem durante a edição THEN o sistema SHALL delegar o ajuste do viewport ao comportamento nativo da lista, conforme o limite de escopo.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| SCR-01 | P1: Continuar da mesma posição | Execute | Verified |
| SCR-02 | P1: Continuar da mesma posição | Execute | Verified |
| SCR-03 | P1: Continuar da mesma posição | Execute | Verified |

**Coverage:** 3 total, 3 covered by the inline execution task, 0 unmapped

---

## Success Criteria

- [x] Um teste de regressão por tela comprova que abrir e fechar o modal preserva a instância e o offset `480`.
- [x] Os testes existentes relacionados às telas alteradas continuam passando.
- [x] Nenhum timer, persistência global ou chamada manual de scroll é necessário para o fluxo sem mudança de dados.
