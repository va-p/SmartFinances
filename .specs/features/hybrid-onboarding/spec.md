# Hybrid Onboarding Specification

## Problem Statement

O fluxo atual apresenta apenas a marca e a seleção de moeda antes da autenticação, não orienta o usuário após o primeiro login e não explica os campos essenciais de uma nova transação. A experiência precisa conectar a promessa de automação ao primeiro uso, sem confundir um usuário ativo que apenas consulta um período sem lançamentos.

## Goals

- [ ] Entregar um fluxo pré-login com três etapas, navegação por dots e saída antecipada persistida.
- [ ] Transformar a Home de um usuário sem nenhuma transação em um ponto de partida acionável manual ou via Open Finance.
- [ ] Ensinar os quatro controles principais de `RegisterTransaction` na primeira abertura e permitir revisão manual.
- [ ] Persistir o skip de boas-vindas localmente e no backend sem bloquear a autenticação quando a sincronização falhar.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Implementar ou alterar a integração Open Finance | O onboarding apenas reutiliza as rotas e regras de benefícios existentes. |
| Alterar validação, payloads ou submissão de transações | O tutorial é uma camada visual desacoplada da regra de negócio. |
| Sincronizar a conclusão do spotlight entre dispositivos | O requisito define persistência local por usuário; apenas o skip de boas-vindas vai ao backend. |
| Adicionar gesto de swipe ao fluxo de boas-vindas | O fluxo atual usa dots e botões; nenhum gesto novo foi solicitado. |
| Nova migration do banco | `User.skipWelcomeScreen` e o endpoint de configurações já existem. |
| Alterar os planos ou a tela `PremiumBenefits` | Somente a navegação existente será acionada. |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| Destino de “Pular” | Avançar para a etapa de moeda/autenticação e gravar o skip local imediatamente. | Mantém a escolha de moeda e as opções Login/Criar conta acessíveis sem repetir as telas educativas no próximo cold start. | n |
| Empty state acionável | Exibir somente quando a query global de transações retornou com sucesso uma lista vazia e não há busca ativa. | Uma lista global vazia identifica o usuário sem atividade; um período ou filtro vazio não deve apagar o empty state contextual existente. | y |
| Disparo automático do tour | Somente no modo de nova transação, uma vez por usuário e por dispositivo. | Edição e bulk edit têm outra intenção; a chave por usuário evita que uma conta impeça o onboarding de outra no mesmo aparelho. | y |
| Reabertura do tour | O botão de ajuda fica disponível em todos os modos e sempre inicia no passo 1. | A reabertura manual não depende da flag de primeira execução. | y |
| “Pular” ou “Entendi” no tour | Ambos gravam a conclusão local por usuário. | Qualquer saída explícita impede repetição automática indesejada; a ajuda continua disponível. | y |
| Sincronização do skip | Após autenticação, usar `PATCH /user/:id/configs` com `skip_welcome_screen: true` quando o DTO indicar `false`; repetir na próxima autenticação se falhar. | O endpoint e a coluna já existem, não exigindo migration nem nova rota. | y |
| Falha na sincronização do skip | Manter o skip local e concluir o login sem alerta bloqueante. | A preferência remota é secundária à autenticação; a próxima hidratação oferece retry natural. | y |
| Badge do card automático | Usar o texto `Premium`, conforme o escopo textual, em vez do `PRO` da referência visual. | A instrução escrita é mais específica que a mockup nesse ponto. | y |
| CTA final do tour | Usar `Entendi`. | Uma das duas opções aceitas no requisito, curta e consistente com a revisão manual. | y |
| Recursos visuais | Construir a ilustração com Phosphor Icons, componentes locais e `react-native-svg`, sem nova dependência. | As duas bibliotecas já estão instaladas e permitem reproduzir cards, conectores e gráfico. | y |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Carrossel de boas-vindas em três etapas ⭐ MVP

**User Story**: Como visitante, quero entender a proposta de automação antes de entrar ou criar conta, para perceber o valor do produto sem perder o controle da navegação.

**Why P1**: É a primeira apresentação do produto e o ponto de entrada da autenticação.

**Acceptance Criteria** (each line is one EARS pattern):

1. The system SHALL render the default welcome flow in the exact order `Welcome`, `WelcomeAutomation`, `WelcomeBaseCurrency`, with one dot per step. <!-- ONB-01 -->
2. WHILE a welcome step is visible the system SHALL render the dots below the step content and above its navigation actions. <!-- ONB-02 -->
3. WHILE step 1 or step 2 is active the system SHALL render a `Pular` action at the top-right corner. <!-- ONB-03 -->
4. WHILE step 3 is active the system SHALL hide the `Pular` action. <!-- ONB-04 -->
5. WHEN the user presses `Pular` THEN the system SHALL activate step 3. <!-- ONB-05 -->
6. WHEN the user presses `Pular` THEN the system SHALL persist `config.skipWelcomeScreen=true` in MMKV. <!-- ONB-06 -->
7. WHEN the user presses `Continuar` on step 1 or step 2 THEN the system SHALL activate exactly the next step. <!-- ONB-07 -->
8. The second welcome step SHALL render `Banco`, `Cartão` and `Investimentos` cards connected to a `Fluxo de Caixa` chart card using Phosphor icons. <!-- ONB-08 -->
9. The second welcome step SHALL render the badge `EXCLUSIVO ASSINANTES`, the title `Conecte seus bancos e automatize tudo.` and the subtitle `Sincronize contas bancárias, cartões e investimentos para importar e categorizar transações automaticamente.`. <!-- ONB-09 -->
10. The third welcome step SHALL preserve base-currency selection and the `Login` and `Criar uma conta` actions. <!-- ONB-10 -->
11. WHEN the user chooses `Login` or `Criar uma conta` on step 3 THEN the system SHALL persist `config.skipWelcomeScreen=true` before navigating to the selected auth route. <!-- ONB-11 -->

**Independent Test**: Render the flow with mocked storage/router, advance through all three steps, verify exact content and order, skip from each educational step and confirm the terminal auth actions and MMKV writes.

---

### P1: Home vazia acionável para o primeiro lançamento ⭐ MVP

**User Story**: Como novo usuário autenticado, quero escolher entre registrar manualmente ou conectar uma instituição, para sair de uma Home vazia sem precisar descobrir os menus.

**Why P1**: A conta Carteira e as categorias já são provisionadas; falta orientar a primeira ação.

**Acceptance Criteria**:

1. WHEN the global transactions query has succeeded with an empty array and no search is active THEN the Home SHALL render the two onboarding cards instead of `Não há transações neste período`. <!-- ONB-12 -->
2. The manual onboarding card SHALL render `Registre sua primeira transação`, `Sua conta Carteira já está pronta. Adicione um gasto ou receita em segundos.` and a solid `#FFA500` `Adicionar Transação` button with a subtle amber border around the card. <!-- ONB-13 -->
3. WHEN the user presses `Adicionar Transação` in the manual onboarding card THEN the Home SHALL present the create-mode `RegisterTransaction` sheet. <!-- ONB-14 -->
4. The automatic onboarding card SHALL render a top-right `Premium` badge, `Importar automaticamente`, `Conecte seu banco, cartão ou corretora e importe pelo Open Finance.` and `Conectar instituição >`. <!-- ONB-15 -->
5. WHEN the user presses `Conectar instituição >` and `canCreateConnection` is false THEN the system SHALL navigate to `/options/subscription`. <!-- ONB-16 -->
6. WHEN the user presses `Conectar instituição >` and `canCreateConnection` is true THEN the system SHALL navigate to `/accounts/bankingIntegrations`. <!-- ONB-17 -->
7. IF the global transactions array contains any transaction and the selected period or account filter is empty THEN the Home SHALL render the generic period empty message instead of the onboarding cards. <!-- ONB-18 -->
8. IF a search returns no matches THEN the Home SHALL render the query-specific empty message instead of the onboarding cards. <!-- ONB-19 -->
9. WHILE the global transactions query is loading or has failed without data the Home SHALL NOT render the onboarding cards. <!-- ONB-20 -->

**Independent Test**: Drive Home with empty, populated, filtered, searched, loading and failed query fixtures; assert the selected empty UI and both CTA destinations without depending on the real backend.

---

### P1: Spotlight contextual de nova transação ⭐ MVP

**User Story**: Como usuário criando minha primeira transação, quero um tour dos quatro controles principais, para registrar valor, tipo, categoria e conta corretamente.

**Why P1**: O tutorial reduz a incerteza no primeiro lançamento sem alterar o formulário.

**Acceptance Criteria**:

1. WHEN a user opens create-mode `RegisterTransaction` and that user's local tour flag is absent THEN the system SHALL start the tour at step `1 de 4`. <!-- ONB-21 -->
2. IF the user's local tour flag is true THEN the system SHALL NOT auto-start the tour on later openings. <!-- ONB-22 -->
3. WHILE edit or bulk-edit mode is active the system SHALL NOT auto-start the tour. <!-- ONB-23 -->
4. The tour SHALL present steps in the order transaction-type selector, amount/currency, category selector and default account, with the four Portuguese texts defined in the request. <!-- ONB-24 -->
5. WHILE a tour step is visible the system SHALL dim uncovered content with 70% black and keep the measured target inside an undimmed spotlight. <!-- ONB-25 -->
6. WHEN the viewport or target layout changes THEN the system SHALL recompute the spotlight and tooltip bounds so they remain inside the available screen. <!-- ONB-26 -->
7. WHILE steps 1 through 3 are visible the system SHALL render `X de 4`, `Pular` and `Próximo`; WHILE step 4 is visible the system SHALL replace `Próximo` with `Entendi`. <!-- ONB-27 -->
8. WHEN the user presses `Pular` or `Entendi` THEN the system SHALL close the tour and persist completion under the current user's MMKV key. <!-- ONB-28 -->
9. WHEN the user presses the header help icon THEN the system SHALL open the tour at step 1 regardless of the stored completion flag. <!-- ONB-29 -->
10. WHILE the tour is active the system SHALL leave form state and transaction submission behavior unchanged. <!-- ONB-30 -->

**Independent Test**: Mount the tour with measured target fixtures and RegisterTransaction in create/edit/bulk modes; exercise next, skip, finish, replay and remeasure, and verify persistence and unchanged submit wiring.

---

### P1: Preferência de boas-vindas consistente entre sessões ⭐ MVP

**User Story**: Como usuário recorrente, quero não rever a apresentação depois de já ter avançado para autenticação, inclusive depois de autenticar em outro aparelho.

**Why P1**: O valor local já é lido pelo guard, mas a coluna remota nunca era atualizada.

**Acceptance Criteria**:

1. WHEN the root auth guard runs without a signed-in user and `config.skipWelcomeScreen=true` THEN it SHALL route to `/(auth)/signIn` instead of the welcome flow. <!-- ONB-31 -->
2. WHEN authentication succeeds and the user DTO contains `skip_welcome_screen=false` THEN the app SHALL call `PATCH /user/:id/configs` with `{ skip_welcome_screen: true }`. <!-- ONB-32 -->
3. WHEN authentication succeeds the app SHALL persist `config.skipWelcomeScreen=true` locally regardless of the remote sync result. <!-- ONB-33 -->
4. IF the remote skip synchronization fails THEN the app SHALL complete authentication without a blocking error and retry the patch on the next authentication whose DTO still contains `skip_welcome_screen=false`. <!-- ONB-34 -->
5. The auth `register`, `me`, `refresh` and Clerk SSO responses SHALL expose `skip_welcome_screen` from the User record. <!-- ONB-35 -->
6. WHEN the backend provisions a new user THEN it SHALL create the `Carteira` account with `isDefault=true` and the initial categories without a schema migration. <!-- ONB-36 -->

**Independent Test**: Exercise auth DTOs and the shared frontend hydration with true/false patch outcomes; inspect the guard destination and backend provisioning call with Prisma mocks.

---

## Edge Cases

- IF storage is unavailable or the current user ID is empty THEN the tour SHALL remain usable without auto-persisting a cross-user completion flag.
- IF a target reports a zero or off-screen measurement THEN the tour SHALL clamp its spotlight and tooltip to the viewport and keep navigation controls reachable.
- IF the transactions query returns an empty array after previously containing data THEN the Home SHALL use the latest successful empty result and render the onboarding cards only when no search is active.
- IF benefits data has not loaded THEN the fail-closed connection limit SHALL send the automatic CTA to `/options/subscription`.
- IF the user backgrounds and reopens the app during a tour THEN the current explicit completion flag SHALL determine whether a later create-mode opening auto-starts; no remote tour state SHALL be inferred.

---

## Implicit-Requirement Dimensions Sweep

| Dimension | Resolution |
| --- | --- |
| Input validation & bounds | N/A because no form inputs or payload formats are added; tooltip/spotlight numeric bounds are covered by ONB-26 and Edge Cases. |
| Failure / partial-failure states | ONB-20 and ONB-34 cover query failure and local/remote divergence. |
| Idempotency / retry / duplicate handling | MMKV boolean writes and the remote `true` patch are idempotent; ONB-34 defines retry at the next authentication. |
| Auth boundaries & rate limits | Reuses the authenticated configs endpoint; no new public or privileged endpoint is introduced, so existing auth/rate limits remain unchanged. |
| Concurrency / ordering | ONB-11 requires local persistence before auth navigation; tour completion is a synchronous MMKV write before later auto-start evaluation. |
| Data lifecycle / expiry | Flags have no TTL; sign-out keeps local device preference semantics, while tour keys remain isolated by user ID. |
| Observability | N/A because this UI-only flow adds no operational service or security-sensitive background job; existing API logging remains sufficient. |
| External-dependency failure | ONB-34 makes remote preference sync best-effort; no Open Finance request is initiated by the cards themselves. |
| State-transition integrity | ONB-01/07/21/27/28/29 define step transitions, completion and manual replay guards. |

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| ONB-01 | P1: Carrossel | Execute | Implementing |
| ONB-02 | P1: Carrossel | Execute | Implementing |
| ONB-03 | P1: Carrossel | Execute | Implementing |
| ONB-04 | P1: Carrossel | Execute | Implementing |
| ONB-05 | P1: Carrossel | Execute | Implementing |
| ONB-06 | P1: Carrossel | Execute | Implementing |
| ONB-07 | P1: Carrossel | Execute | Implementing |
| ONB-08 | P1: Carrossel | Execute | Implementing |
| ONB-09 | P1: Carrossel | Execute | Implementing |
| ONB-10 | P1: Carrossel | Execute | Implementing |
| ONB-11 | P1: Carrossel | Execute | Implementing |
| ONB-12 | P1: Home vazia | Execute | Implementing |
| ONB-13 | P1: Home vazia | Execute | Implementing |
| ONB-14 | P1: Home vazia | Execute | Implementing |
| ONB-15 | P1: Home vazia | Execute | Implementing |
| ONB-16 | P1: Home vazia | Execute | Implementing |
| ONB-17 | P1: Home vazia | Execute | Implementing |
| ONB-18 | P1: Home vazia | Execute | Implementing |
| ONB-19 | P1: Home vazia | Execute | Implementing |
| ONB-20 | P1: Home vazia | Execute | Implementing |
| ONB-21 | P1: Spotlight | Execute | Implementing |
| ONB-22 | P1: Spotlight | Execute | Implementing |
| ONB-23 | P1: Spotlight | Execute | Implementing |
| ONB-24 | P1: Spotlight | Execute | Implementing |
| ONB-25 | P1: Spotlight | Execute | Implementing |
| ONB-26 | P1: Spotlight | Execute | Implementing |
| ONB-27 | P1: Spotlight | Execute | Implementing |
| ONB-28 | P1: Spotlight | Execute | Implementing |
| ONB-29 | P1: Spotlight | Execute | Implementing |
| ONB-30 | P1: Spotlight | Execute | Implementing |
| ONB-31 | P1: Persistência | Execute | Implementing |
| ONB-32 | P1: Persistência | Execute | Implementing |
| ONB-33 | P1: Persistência | Execute | Implementing |
| ONB-34 | P1: Persistência | Execute | Implementing |
| ONB-35 | P1: Persistência | Execute | Implementing |
| ONB-36 | P1: Persistência | Execute | Implementing |

**Status values:** Pending → In Design → In Tasks → Implementing → Verified

**Coverage:** 36 total, 36 mapped to tasks, 0 unmapped

---

## Success Criteria

- [ ] Um visitante consegue percorrer ou pular as três telas e chegar às ações de autenticação sem sobreposição dos dots.
- [ ] Um usuário com zero transações consegue abrir uma nova transação ou o fluxo adequado de Open Finance/assinatura em um toque.
- [ ] Um usuário ativo que consulta outro período ou filtra suas transações não vê os cards de primeiro uso.
- [ ] O tour executa quatro passos navegáveis com spotlight medido dinamicamente e não repete automaticamente após Pular/Entendi.
- [ ] O skip permanece após restart e é gravado no PostgreSQL por meio do endpoint existente, sem impedir login offline ou com falha parcial.
