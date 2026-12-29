# Selection Create Shortcuts Specification

## Problem Statement

Durante a criação ou edição de uma transação, o usuário precisa abandonar o formulário quando a conta ou categoria desejada ainda não existe. Os seletores devem permitir criar o registro ausente e retornar à seleção sem desmontar o fluxo da transação.

## Goals

- [x] Exibir ações de criação em rodapés com `16px` de espaçamento nos seletores de contas e categorias.
- [x] Empilhar a criação sobre o seletor e retornar à lista atualizada sem fechar a seleção ou a transação.
- [x] Fazer a ação “Voltar para a tela anterior” do alerta de conta criada executar o retorno.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Selecionar automaticamente a conta ou categoria criada | O usuário escolherá o novo item na lista ao retornar; a seleção automática não foi solicitada. |
| Alterar os formulários de criação | Somente o callback de retorno da criação de conta precisa de correção. |
| Alterar backend, mutations ou modelos de dados | As telas e consultas necessárias já existem. |
| Adicionar ação em outros filtros de conta | O escopo usa `AccountSelect` e `CategorySelect`; filtros com componentes próprios não mudam. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Textos das ações | `Criar Conta Manual` e `Criar Nova Categoria` | São os textos já usados pelas telas principais de contas e categorias. | y |
| Composição das modais | A criação será apresentada pelo próprio seletor em uma `ModalView` empilhada. | Mantém o seletor e o formulário da transação montados sem adicionar estado ao `RegisterTransaction`. | y |
| Espaçamento do rodapé | `padding: 16px` | Garante `16px` entre o botão e o fundo e adota o mesmo espaçamento lateral dos formulários. | y |
| Atualização ao retornar | Fechar a criação chama o `refetch` da consulta do seletor. | Garante que o registro criado apareça mesmo no cadastro de conta, que usa a API diretamente. | y |
| Demais dimensões implícitas | N/A para este escopo | Não há novos contratos externos, autenticação, pagamentos, persistência ou concorrência introduzidos por estes atalhos. | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Criar registros sem abandonar a transação ⭐ MVP

**User Story**: Como usuário que adiciona ou edita uma transação, quero criar uma conta ou categoria no próprio seletor para continuar o fluxo sem preencher a transação novamente.

**Why P1**: Elimina o abandono e a repetição do formulário quando falta o registro desejado.

**Acceptance Criteria**:

1. WHILE `AccountSelect` exibe a lista carregada ou vazia the system SHALL exibir `Criar Conta Manual` em um rodapé com `padding: 16`. <!-- state-driven -->
2. WHILE `CategorySelect` exibe a lista carregada ou vazia the system SHALL exibir `Criar Nova Categoria` em um rodapé com `padding: 16`. <!-- state-driven -->
3. WHEN o usuário pressiona `Criar Conta Manual` THEN the system SHALL apresentar `RegisterAccount` com `id=''` em uma `ModalView` intitulada `Criar Conta Manual`. <!-- event-driven -->
4. WHEN o usuário pressiona `Criar Nova Categoria` THEN the system SHALL apresentar `RegisterCategory` com `id=''` em uma `ModalView` intitulada `Criar Nova Categoria`. <!-- event-driven -->
5. WHEN a criação de conta é fechada THEN the system SHALL dispensar somente sua modal, chamar `refetchAccounts` e não chamar `closeSelectAccount`. <!-- event-driven -->
6. WHEN a criação de categoria é fechada THEN the system SHALL dispensar somente sua modal, chamar o `refetch` de categorias e não chamar `closeSelectCategory`. <!-- event-driven -->
7. WHEN a conta é criada com sucesso e o usuário pressiona `Voltar para a tela anterior` THEN the system SHALL executar `closeAccount` uma vez. <!-- event-driven -->
8. WHEN o usuário seleciona uma categoria existente THEN the system SHALL preservar os callbacks atuais de seleção e fechamento do seletor. <!-- event-driven -->

**Independent Test**: Abrir cada seletor vazio, acionar a criação pelo rodapé, fechar a criação e verificar que o seletor não fechou e sua consulta foi atualizada. Selecionar uma categoria existente e confirmar o contrato original.

---

## Edge Cases

- WHILE a lista carregada está vazia THEN the system SHALL manter a respectiva ação de criação visível no rodapé. <!-- state-driven -->
- IF o usuário fecha a criação sem salvar THEN the system SHALL retornar ao mesmo seletor sem fechá-lo. <!-- unwanted-behavior -->

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| SCR-01 | P1: rodapé de contas | Execute | Verified |
| SCR-02 | P1: rodapé de categorias | Execute | Verified |
| SCR-03 | P1: abertura da criação de contas | Execute | Verified |
| SCR-04 | P1: abertura da criação de categorias | Execute | Verified |
| SCR-05 | P1: retorno e atualização de contas | Execute | Verified |
| SCR-06 | P1: retorno e atualização de categorias | Execute | Verified |
| SCR-07 | P1: retorno pelo alerta de conta criada | Execute | Verified |
| SCR-08 | P1: seleção de categoria preservada | Execute | Verified |

**Coverage:** 8 total, 8 mapped to one inline execution step, 0 unmapped.

---

## Success Criteria

- [x] Testes comprovam os dois rodapés com `padding: 16`, inclusive com listas vazias.
- [x] Testes comprovam abertura, retorno, atualização e preservação dos seletores.
- [x] Teste comprova que o alerta de conta criada executa `closeAccount` uma vez.
- [x] Testes focados e relacionados passam sem remover ou ignorar testes existentes.
- [x] ESLint passa nos arquivos alterados e diagnostics não aponta erros nas linhas desta feature; o TypeScript geral mantém erros preexistentes fora do escopo.
