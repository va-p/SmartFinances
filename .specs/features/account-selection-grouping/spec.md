# Account Selection Grouping Specification

## Problem Statement

Seletores de conta exibem apenas o nome, o que torna posições de investimento com nomes repetidos indistinguíveis. A seleção de origem e destino duplica a mesma tela, e a seleção de contas vinculadas a metas repete a mesma apresentação simples.

## Goals

- [ ] Exibir saldo, moeda e agrupamento de investimentos nos seletores de origem, destino e contas vinculadas a metas.
- [ ] Permitir expandir um grupo e selecionar qualquer conta membro sem alterar os dados enviados ao formulário.
- [ ] Reutilizar `AccountSelect` nos três fluxos e eliminar `AccountDestinationSelect`.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Alterar `groupInvestments` ou o layout dos cards existentes | Os critérios e componentes de `InstitutionDetails` são a referência obrigatória |
| Alterar `AccountFilterSelect`, movimentações de metas ou exclusão de metas | Não fazem parte dos fluxos relatados |
| Criar uma tela de detalhes do grupo durante a seleção | Todos os membros precisam permanecer no seletor atual |
| Alterar backend, sincronização ou modelo de contas | `investmentData` já está disponível no payload |
| Agrupar contas entre instituições | `InstitutionDetails` agrupa apenas dentro de uma instituição |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Chave de agrupamento | Reutilizar `investmentType + investmentSubtype + rateType + rate` por instituição | É o critério implementado e testado em `InstitutionDetails`; o nome não integra a chave existente | y |
| Toque no cabeçalho | Expandir/recolher o grupo sem selecionar conta nem fechar o modal | Um grupo não é uma conta válida para transação ou vínculo | y |
| Membros expandidos | Renderizar todos os membros como `AccountListItem` | O botão “Ver todas” não se aplica ao fluxo de seleção e ocultaria contas após a terceira | n |
| Seleção múltipla em metas | Alternar somente a conta tocada e manter o modal aberto | Preserva o contrato atual de `GoalAccountSelect` | y |
| Indicador de seleção | `AccountListItem` mostra check no lugar do chevron quando ativo | Preserva o feedback visual do antigo `ListItem` sem mudar os demais usos do card | n |
| Dados retornados | Selecionar o objeto original da conta, sem saldo formatado | Evita que strings monetárias contaminem cálculos e stores | n |
| Consolidação DRY | Manter `AccountSelect`, adaptar `GoalAccountSelect` como adaptador da store e apagar `AccountDestinationSelect` | As telas de origem e destino têm o mesmo comportamento atual | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Identificar e selecionar contas de investimento ⭐ MVP

**User Story**: Como usuário, quero ver grupos de investimento e saldos formatados para escolher a conta correta.

**Why P1**: Nomes repetidos impedem identificar a posição desejada.

**Acceptance Criteria**:

1. WHEN o seletor renderiza uma conta simples ou um investimento sem outro membro no mesmo grupo THEN the system SHALL render `AccountListItem` com ícone do tipo, saldo formatado na moeda da conta e conversão para a moeda-base quando as moedas diferirem. <!-- event-driven -->
2. WHEN duas ou mais contas `INVESTMENTS` da mesma instituição compartilham a chave de `groupInvestments` THEN the system SHALL render um único `InvestmentGroupListItem` recolhido com rótulo, quantidade e saldo total convertido para a moeda-base. <!-- event-driven -->
3. WHEN o usuário toca um cabeçalho de grupo THEN the system SHALL alternar a exibição de todos os seus membros sem chamar o callback de seleção e sem fechar o seletor. <!-- event-driven -->
4. WHEN o usuário toca uma conta em modo de seleção única THEN the system SHALL chamar o callback com o objeto original dessa conta e fechar o seletor uma vez. <!-- event-driven -->
5. WHILE `hideAmount` está ativo the system SHALL mascarar os valores monetários dos contas e grupos sem ocultar seus nomes. <!-- state-driven -->

**Independent Test**: Duas contas CDB iguais aparecem como `CDB · 100.00% CDI (2)` e `R$ 950,08`; expandir mostra os dois membros; tocar um membro retorna a conta com saldo numérico original.

---

### P1: Vincular membros individualmente a uma meta ⭐ MVP

**User Story**: Como usuário, quero expandir investimentos agrupados e marcar cada posição desejada sem fechar o modal da meta.

**Why P1**: A tela dos prints pertence ao fluxo de metas e exige seleção múltipla.

**Acceptance Criteria**:

1. WHEN o usuário toca um membro em `GoalAccountSelect` THEN the system SHALL alternar apenas o id dessa conta na store e manter o seletor aberto. <!-- event-driven -->
2. WHILE uma conta está selecionada the system SHALL exibir o indicador de seleção no `AccountListItem` correspondente. <!-- state-driven -->
3. The system SHALL excluir contas virtuais e ocultas de todos os seletores reutilizados. <!-- ubiquitous -->

**Independent Test**: Marcar um CDB membro mantém os demais desmarcados, mostra o check e não fecha; tocar novamente remove somente esse id.

---

### P1: Reutilizar um único seletor ⭐ MVP

**User Story**: Como mantenedor, quero uma única implementação dos seletores de origem e destino para evitar divergências futuras.

**Why P1**: As duas telas atuais diferem apenas nos nomes das props e no tratamento de erro.

**Acceptance Criteria**:

1. The system SHALL usar `AccountSelect` tanto para a conta de origem quanto para a conta de contraparte em `RegisterTransaction`, preservando seus callbacks e fechamento dos modais. <!-- ubiquitous -->
2. The system SHALL remover a implementação e os estilos de `AccountDestinationSelect` após migrar seus usos e mocks de teste. <!-- ubiquitous -->
3. IF a consulta de contas falha THEN the system SHALL exibir o alerta existente com título `Contas` e a orientação de conexão e nova tentativa. <!-- unwanted-behavior -->
4. WHEN o usuário atualiza a lista por pull-to-refresh THEN the system SHALL chamar `refetchAccounts` e preservar os estados de loading e lista vazia existentes. <!-- event-driven -->

**Independent Test**: Origem e destino renderizam o mesmo card agrupado; cada seleção chama seu próprio callback e fecha somente o modal correspondente.

---

## Edge Cases

- IF uma conta de investimento não possui `investmentData` THEN the system SHALL mantê-la como `AccountListItem` individual, sem agrupá-la com outras contas manuais. <!-- unwanted-behavior -->
- IF contas com a mesma chave pertencem a instituições diferentes THEN the system SHALL mantê-las em grupos independentes ou como itens individuais quando não houver repetição dentro da instituição. <!-- unwanted-behavior -->
- WHEN um grupo possui membros em moedas diferentes THEN the system SHALL converter cada saldo com `convertCurrency` antes de somar o cabeçalho. <!-- event-driven -->
- WHEN um grupo possui mais de três membros THEN the system SHALL exibir todos os membros ao expandi-lo. <!-- event-driven -->

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| ASEL-01 | P1: cards simples e investimentos individuais | Execute | Verified |
| ASEL-02 | P1: cabeçalho agrupado com total e quantidade | Execute | Verified |
| ASEL-03 | P1: expansão e seleção do objeto original | Execute | Verified |
| ASEL-04 | P1: privacidade de valores | Execute | Verified |
| ASEL-05 | P1: seleção múltipla em metas | Execute | Implementing |
| ASEL-06 | P1: filtros de contas virtuais e ocultas | Execute | Verified |
| ASEL-07 | P1: consolidação de origem e destino | Execute | Verified |
| ASEL-08 | P1: remoção da tela duplicada | Execute | Verified |
| ASEL-09 | P1: erro, loading, vazio e refresh | Execute | Verified |
| ASEL-10 | P1: instituição, manual, moedas e mais de três membros | Execute | Verified |

**Coverage:** 10 total, 4 mapeados para etapas atômicas de Execute, 0 não mapeados.

---

## Success Criteria

- [ ] Nenhum dos três fluxos usa `ListItem` para contas simples ou posições de investimento.
- [ ] Grupos usam `InvestmentGroupListItem` e o mesmo `groupInvestments` de `InstitutionDetails`.
- [ ] Não existe importação ativa de `@screens/AccountDestinationSelect`.
- [ ] Testes novos e relacionados passam sem alterar os 13 testes que já falhavam na baseline de 633 testes.
