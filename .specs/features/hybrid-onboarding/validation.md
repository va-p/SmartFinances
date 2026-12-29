# Validation — Hybrid Onboarding

**Result**: PASS — os 36 ACs e os cinco edge cases têm evidência automatizada exata. O novo sensor matou 3/3 mutantes. O UAT nativo permanece pendente e não foi contado como executado.

**Date**: 2026-12-13, revalidação após T9/T10
**Spec**: `.specs/features/hybrid-onboarding/spec.md`
**Diff range — frontend**: `fa17471..78a4861`; fixes avaliados em `75b357d..78a4861` (`3d1f683`, `78a4861`; HEAD `78a4861`)
**Diff range — backend**: `096b92d..0a2d2ee` (HEAD `0a2d2ee`)
**Verifier**: independente, author != verifier; evidência re-derivada da spec e dos testes.

---

## Reavaliação de ONB-30 e do trabalho pré-existente

O verdict anterior atribuiu o default DEBIT à feature usando apenas o range Git. A informação de baseline foi corrigida: o trabalho inicial do usuário já continha `transactionType: 'CREDIT' → 'DEBIT'` e `CustomTab.Credit → CustomTab.Debit`. O próprio `design.md:210-216` e T8 em `tasks.md:287-291` já exigiam preservar esse trabalho.

T9/T10 não alteram o default em produção. T9 torna os dois contratos independentes:

- `src/__tests__/screens/registerTransactionSubscriptions.spec.tsx:615-634`: ITC-09 seleciona CREDIT por `transaction-type-tab-0` e volta a exigir `amount:40`.
- `src/__tests__/screens/registerTransactionTour.spec.tsx:405-424`: ONB-30 inicia com `visible=true`, avança ao índice 1 ainda visível e exige o payload DEBIT pré-existente, incluindo `amount:-12.5`.

Isso fecha ONB-30 sem reverter nem destruir o trabalho anterior do usuário. O sensor abaixo confirma que trocar o default para CREDIT quebra ONB-30, mas não o cenário ITC-09 explicitamente CREDIT.

---

## Task Completion

| Tasks | Estado autoral | Resultado independente |
| --- | --- | --- |
| T1–T8 | Complete | ✅ Confirmado após as correções T9/T10 |
| T9 | Complete | ✅ ONB-03/08/15/20/25/27/30 e os quatro TS7031 novos fechados |
| T10 | Complete | ✅ Storage recovery, retry e remeasure confirmados; gate 116/116 |

Nenhuma task blocked ou parcial no escopo automatizado.

---

## Spec-Anchored Acceptance Criteria

| AC | Resultado exato exigido pela spec | `file:line` + asserção real | Resultado |
| --- | --- | --- | --- |
| ONB-01 | Ordem Welcome → Automation → BaseCurrency e um dot por etapa | `src/__tests__/screens/welcomeFlow.spec.tsx:226-232` — `toHaveLength(3)`, keys e components; `:152-157` — terceiro bullet/step selecionado | ✅ |
| ONB-02 | Dots depois do conteúdo e antes das ações | `src/__tests__/screens/welcomeFlow.spec.tsx:180-184`, `welcomeAutomation.spec.tsx:103-106`, `welcomeBaseCurrency.spec.tsx:201-204` — arrays exatos `[indicator, action]` | ✅ |
| ONB-03 | `Pular` nos passos 1/2, no canto superior direito | `src/__tests__/screens/welcomeFlow.spec.tsx:242-248` — presença nos dois passos e `toMatchObject({position:'absolute',top:8,right:16})` | ✅ |
| ONB-04 | Sem `Pular` no passo 3 | `src/__tests__/screens/welcomeFlow.spec.tsx:250-251` — `queryByText('Pular')).toBeNull()` | ✅ |
| ONB-05 | `Pular` ativa exatamente o passo 3 | `src/__tests__/screens/welcomeFlow.spec.tsx:262-264` e `:279-282` — `step-three-marker` após skip nos passos 1/2 | ✅ |
| ONB-06 | Skip grava `config.skipWelcomeScreen=true` | `src/__tests__/screens/welcomeFlow.spec.tsx:265-268` e `:283-286` — `storageConfig.set('config.skipWelcomeScreen',true)` | ✅ |
| ONB-07 | Continuar avança exatamente um passo | `src/__tests__/screens/welcomeFlow.spec.tsx:122-125` — marker/bullet do passo 2; `welcomeAutomation.spec.tsx:113-115` — `onNext` uma vez | ✅ |
| ONB-08 | Banco/Cartão/Investimentos conectados a Fluxo de Caixa com Phosphor | `src/__tests__/screens/welcomeAutomation.spec.tsx:69-93` — quatro labels, três icon testIDs, path literal dos três conectores e `strokeDasharray:'6 6'` | ✅ |
| ONB-09 | Badge, título e subtítulo exatos | `src/__tests__/screens/welcomeAutomation.spec.tsx:55-63` — três strings literais completas | ✅ |
| ONB-10 | Passo 3 preserva moeda, Login e Criar conta | `src/__tests__/screens/welcomeBaseCurrency.spec.tsx:139-155` — seleção/store/MMKV/UI; `:160-185` — ações e moeda preservada; `:209-214` — component terminal | ✅ |
| ONB-11 | Persistir skip antes da rota auth escolhida | `src/__tests__/screens/welcomeBaseCurrency.spec.tsx:164-183` — skip `true`, `/signIn`, `/signUp` e `invocationCallOrder` local < navegação | ✅ |
| ONB-12 | Sucesso global `[]`, sem busca: dois cards no lugar da mensagem de período | `src/__tests__/screens/homeOnboarding.spec.tsx:248-254` — ambos os cards e mensagem ausente; `homeOnboardingEmptyState.spec.tsx:100-104` — regra `true` | ✅ |
| ONB-13 | Copy manual, botão `#FFA500` e borda amber sutil | `src/__tests__/components/homeOnboardingEmptyState.spec.tsx:37-43` — copy; `:67-79` — border width/color e `backgroundColor:'#FFA500'` | ✅ |
| ONB-14 | CTA manual apresenta sheet create-mode | `src/__tests__/screens/homeOnboarding.spec.tsx:293-302` — `present`, `clearSelection` uma vez e mode `create-mode` | ✅ |
| ONB-15 | Badge Premium top-right e copy/link automáticos | `src/__tests__/components/homeOnboardingEmptyState.spec.tsx:49-61` — strings exatas e `{position:'absolute',top:18,right:18}` | ✅ |
| ONB-16 | Sem capacidade: `/options/subscription` | `src/__tests__/screens/homeOnboarding.spec.tsx:305-310` — rota literal | ✅ |
| ONB-17 | Com capacidade: `/accounts/bankingIntegrations` | `src/__tests__/screens/homeOnboarding.spec.tsx:313-320` — uso 1/limite 3 e rota literal | ✅ |
| ONB-18 | Atividade global + filtro vazio: mensagem genérica, sem onboarding | `src/__tests__/screens/homeOnboarding.spec.tsx:257-263` — mensagem de período presente e cards ausentes | ✅ |
| ONB-19 | Busca sem match: mensagem da query, sem onboarding | `src/__tests__/screens/homeOnboarding.spec.tsx:265-272` — `Nenhuma transação encontrada para "mercado".` e cards ausentes | ✅ |
| ONB-20 | Loading ou falha sem data: sem cards | `src/__tests__/screens/homeOnboarding.spec.tsx:275-290` — loading com `undefined`; erro com `mockTransactions=undefined` e `mockIsError=true`, sem cards | ✅ |
| ONB-21 | Create sem flag abre em `1 de 4`, target type | `src/__tests__/components/useRegisterTransactionTour.spec.tsx:48-54` — visible `true`, índice `0`, key `type`; `registerTransactionTour.spec.tsx:307-315` — integração e scroll | ✅ |
| ONB-22 | Flag true impede auto-start posterior | `src/__tests__/components/useRegisterTransactionTour.spec.tsx:57-62` e `src/__tests__/screens/registerTransactionTour.spec.tsx:318-323` — visible `false`, sem scroll | ✅ |
| ONB-23 | Edit/bulk não auto-iniciam | `src/__tests__/screens/registerTransactionTour.spec.tsx:326-335` — visible `false` em ambos; `useRegisterTransactionTour.spec.tsx:64-75` — edit + replay manual | ✅ |
| ONB-24 | Ordem type, amount, category, account e quatro textos PT-BR | `src/__tests__/components/spotlightWalkthrough.spec.tsx:55-67` — quatro accessibilityLabels literais; `registerTransactionTour.spec.tsx:312-314` e `:359-373` — keys em sequência | ✅ |
| ONB-25 | 70% black e target sem dimmer | `src/__tests__/components/spotlightWalkthrough.spec.tsx:70-78` — fill `rgba(0, 0, 0, 0.7)` e `fillRule:'evenodd'`; `spotlightGeometry.spec.ts:8-29` — paths exatos | ✅ |
| ONB-26 | Mudança de viewport/layout recomputa e mantém bounds | `src/__tests__/components/spotlightWalkthrough.spec.tsx:118-154` — duas medições e dois paths literais, 360x640 → 400x700; `spotlightGeometry.spec.ts:32-119` — clamps exatos | ✅ |
| ONB-27 | Passos 1–3: `X de 4`, `Pular`, `Próximo`; passo 4: `Entendi` | `src/__tests__/components/spotlightWalkthrough.spec.tsx:81-107` — loop asserta os três controles em 1–3; 4 de 4 tem Pular/Entendi e não tem Próximo | ✅ |
| ONB-28 | Pular/Entendi fecha e grava conclusão na chave do usuário | `src/__tests__/components/useRegisterTransactionTour.spec.tsx:89-108` — finish/skip fecham e gravam `user-42`; `onboardingStorage.spec.ts:70-92` — chaves literais por usuário e `true` | ✅ |
| ONB-29 | Ajuda reabre no passo 1 mesmo com flag true | `src/__tests__/screens/registerTransactionTour.spec.tsx:338-356` — create completed e edit: visible `true`, índice `0` após header help | ✅ |
| ONB-30 | Tour ativo não altera form state nem submissão pré-existente | `src/__tests__/screens/registerTransactionTour.spec.tsx:405-424` — `visible=true` antes/depois de next, índice 1 e payload exato `Mercado`, `-12.5`, `DEBIT`, account/category/user; `registerTransactionSubscriptions.spec.tsx:615-634` — cenário CREDIT explícito permanece `40` | ✅ |
| ONB-31 | Sem usuário e skip true: `/(auth)/signIn`; senão `/(auth)` | `src/__tests__/utils/onboardingStorage.spec.ts:43-49` — retornos literais; `src/app/_layout.tsx:127-129` — guard chama o helper deslogado | ✅ |
| ONB-32 | Auth com flag false faz PATCH `{skip_welcome_screen:true}` | `src/__tests__/utils/onboardingSync.spec.ts:24-36` — path/payload e ordem; `providers/authOnboarding.spec.tsx:106-121` — sign-in e mesmo PATCH | ✅ |
| ONB-33 | Auth sempre grava skip local, independente do remoto | `src/__tests__/utils/onboardingSync.spec.ts:30-46` — escrita local; `providers/authOnboarding.spec.tsx:124-142` — signed-in e `config.skipWelcomeScreen=true` após rejeição | ✅ |
| ONB-34 | Falha não bloqueia e próxima auth com false retenta PATCH | `src/__tests__/utils/onboardingSync.spec.ts:84-99` — duas hydrations, dois writes locais e segundo PATCH literal; `providers/authOnboarding.spec.tsx:145-162` — duas autenticações, segunda chamada exata e signed-in | ✅ |
| ONB-35 | register/me/refresh/Clerk SSO expõem o valor do User | `smart-finances-backend/src/__tests__/auth.onboarding.test.ts:112-113`, `:156-157`, `:186-187`, `:203`, `:219` — status e false/true em todas as respostas | ✅ |
| ONB-36 | Novo usuário recebe Carteira default e categorias, sem migration | `smart-finances-backend/src/__tests__/auth.onboarding.test.ts:115-143` — payload completo `isDefault:true`, 10 categorias/nomes exatos; diff sem migration | ✅ |

**Status**: **36/36 ACs com evidência exata; 0 spec-precision gaps; 0 ACs falhos.**

---

## Edge Cases

| Edge case | Evidência | Resultado |
| --- | --- | --- |
| Storage indisponível ou user ID vazio | `src/__tests__/utils/onboardingStorage.spec.ts:95-123` — ID vazio sem read/write, read que lança retorna `false`, write que lança não propaga nem usa fallback; `useRegisterTransactionTour.spec.tsx:78-87` — replay sem ID abre/fecha | ✅ |
| Medida zero/off-screen, clamp e controles alcançáveis | `src/__tests__/utils/spotlightGeometry.spec.ts:32-47` — rects clampados; `:82-119` — tooltip/arrow e viewport zero com valores exatos; comportamento nativo listado separadamente | ✅ Jest |
| Lista passa de populada para vazia, sem busca | `src/__tests__/screens/homeOnboarding.spec.tsx:323-335` — rerender sem cards → cards | ✅ |
| Benefits não carregados, fail-closed | `src/__tests__/screens/homeOnboarding.spec.tsx:237-245` e `:305-310` — uso/limite zero levam a `/options/subscription` | ✅ |
| Background/reopen usa apenas flag local explícita | `src/__tests__/components/useRegisterTransactionTour.spec.tsx:48-62` — montagens com flag ausente/true; `onboardingStorage.spec.ts:61-92` — flags locais por usuário; pasta do tour sem API/form/mutations | ✅ Jest; UAT nativo pendente |

**Status**: **5/5 edge cases com evidência no nível automatizado aplicável.**

---

## Discrimination Sensor

**Depth**: lightweight, três novas falhas comportamentais em worktree descartável de `78a4861`. Nenhuma mutação na árvore real; `git stash` não utilizado.

| # | Mutation | Suites contra o mutante | Resultado |
| --- | --- | --- | --- |
| 1 | `src/screens/RegisterTransaction/index.tsx:314` — default `DEBIT` → `CREDIT` | `registerTransactionTour` + `registerTransactionSubscriptions` | ✅ Killed — ONB-30 recebeu `12.5` em vez de `-12.5`; **1 failed, 25 passed**. ITC permaneceu verde |
| 2 | `src/utils/onboardingStorage.ts:27-29` — fallback de leitura `false` → `true` | `onboardingStorage` + `useRegisterTransactionTour` | ✅ Killed — **1 failed, 14 passed** |
| 3 | `.../SpotlightWalkthrough/index.tsx:120` — viewport congelado em `360x640` no layout | `spotlightWalkthrough` | ✅ Killed — segundo path manteve `H360 V640` em vez de `H400 V700`; **1 failed, 6 passed** |

**Sensor**: **3/3 killed; 0 survived — PASS.**

**Isolation**: antes do sensor, o frontend tinha somente as modificações preexistentes desta validação em `.specs/LESSONS.md`, `.specs/lessons.json` e `validation.md`; o backend estava limpo. Após restore/remoção do scratch, o porcelain ficou idêntico e `git worktree list` contém somente o worktree real.

---

## Gate Check

| Gate | Comando/escopo | Resultado |
| --- | --- | --- |
| Frontend test gate | `yarn test <15 suítes> --runInBand --watchman=false` | **PASS — 15/15 suites; 116/116 tests; 0 failed; 0 skipped; 0 snapshots** |
| Backend build + test | `yarn build && node --import tsx --test src/__tests__/auth.onboarding.test.ts` | **PASS — build verde; 5/5; 0 skipped** |
| Frontend typecheck global | `yarn tsc --noEmit --pretty false` | Exit 2 do baseline preexistente. Os quatro TS7031 do novo `registerTransactionTour` desapareceram. Grep direcionado não retornou erros nos arquivos novos/corrigidos; diagnostics de `registerTransactionTour`, `SpotlightWalkthrough` e `onboardingStorage` estão limpos |
| ESLint T9/T10 | 13 arquivos alterados pelos fixes | **PASS — 0 errors; 0 warnings de código** |
| Diff integrity | `git diff --check fa17471..78a4861` e `75b357d..78a4861` | **PASS — sem whitespace errors**; nenhuma dependency, lockfile ou migration adicionada |

Os diagnósticos globais restantes incluem os já conhecidos mocks antigos de `registerTransactionSubscriptions` e `welcomeBaseCurrency`; nenhum diagnóstico novo é atribuído a T9/T10.

### Test Integrity

- Baseline pré-feature previamente executado em `fa17471`: **39/39** nas cinco suítes então existentes.
- HEAD anterior `75b357d`: **110/110**.
- HEAD atual `78a4861`: **116/116** (**+6**), com 15 suítes e zero deleções/skips.
- Delta total frente ao baseline do escopo: **39 → 116 (+77)**; backend **0 → 5**.
- ITC-09 não foi enfraquecido: o cenário CREDIT agora é explícito e a expectativa original positiva `40` foi restaurada. ONB-30 ganhou pré-condições reais de tour ativo, não apenas uma mudança de título.

---

## Payload e Conjunction Checks

- **Remote sync**: `onboardingSync.spec.ts:84-99` exige duas chamadas e o segundo payload literal após falha; AuthProvider repete a prova em `:145-162`.
- **Backend provisioning**: `auth.onboarding.test.ts:115-143` usa `deepEqual` no payload da Carteira e nas categorias.
- **ONB-30**: o payload DEBIT atual é assertado com tour ativo; o mutante CREDIT foi morto sem quebrar ITC-09.
- **Storage**: read retorna exatamente `false` em exceção; write não lança e tenta somente a chave user-specific.
- **Remeasure**: os dois paths completos são assertados, incluindo viewport, origem e raio, não apenas call counts.

---

## Code Quality

Guidelines: `package.json`, `tsconfig.json`, `.eslintrc.json`, `jest.setup.js`, backend `package.json`/`tsconfig.json`/`README.md` §Testing e `coding-principles.md`.

| Princípio | Status | Nota |
| --- | --- | --- |
| Minimum code / sem abstrações desnecessárias | ✅ | T9 altera só fixtures/assertions; T10 limita produção a storage e measurement. |
| Surgical changes | ✅ | Nenhuma reversão do DEBIT ou de trabalho adjacente do usuário. |
| No scope creep | ✅ | Alterações ligadas diretamente aos gaps ONB. |
| Matches existing patterns/style | ✅ | MMKV seguro, mocks e geometry seguem os padrões existentes. |
| Test integrity | ✅ | Nenhum caso deletado/skipped; pré-condições e valores ficaram mais específicos. |
| Spec-anchored outcome check | ✅ | 36/36 com valores/estados exigidos. |
| Per-layer coverage | ✅ | Helpers, componentes, integração auth e backend têm happy/edge/error paths do escopo. |
| Every test maps to AC/edge/Done-when | ✅ | Seis novos testes T10 cobrem storage, retry e remeasure; demais deltas são assertions T9. |
| Documented quality gates | ✅ para o diff | Baseline global red permanece explicitado; zero novos diagnostics/lint. |
| Senior-review readiness — código e Jest | ✅ | UAT nativo continua como follow-up manual separado. |

---

## Native UAT — separado e não executado

O ambiente não disponibiliza devices. Nenhum item abaixo foi executado ou usado para inflar o resultado Jest.

| # | Verificação manual ainda necessária | Resultado |
| --- | --- | --- |
| 1 | iOS real, viewports pequeno/grande: máscara/cutout, quatro targets, toques e tooltip | ⏭️ Indisponível |
| 2 | Android real, viewports pequeno/grande: bottom sheet, scroll, máscara e controles | ⏭️ Indisponível |
| 3 | Rotação/relayout, nova medição, dots/top-right sem sobreposição visual | ⏭️ Indisponível |
| 4 | Background/reopen durante o tour e persistência MMKV real | ⏭️ Indisponível |

---

## Lessons

A validação anterior registrou L-022–L-031. Esta revalidação é um **PASS limpo**: nenhum surviving mutant, AC gap, spec-precision gap, gate failure novo ou `SPEC_DEVIATION`. **Nenhuma lesson nova adicionada e nenhuma lesson antiga duplicada.**

---

## Requirement Traceability Update

Não aplicada porque esta revisão só pode alterar `validation.md`. Os 36 requisitos estão aptos à promoção para `Verified` no fluxo automatizado; o UAT nativo deve permanecer registrado separadamente.

---

## Deterministic Completion Gate

Comando: `python3 /Users/vap/.agents/skills/tlc-spec-driven-v3/scripts/validate_state.py hybrid-onboarding`, cwd no frontend.

Resultado: **PASS — exit 0; `validate_state: 0 error(s) across [hybrid-onboarding]`**.

---

## Summary

**Overall**: ✅ **Ready no escopo de código, testes e gates do diff; UAT nativo pendente.**

**Spec-anchored check**: 36/36 ACs e 5/5 edge cases.
**Sensor**: 3/3 novos mutants killed.
**Gate**: frontend 116/116; backend build + 5/5; lint dos fixes limpo; zero novos diagnostics.
**Gaps restantes**: nenhum gap automatizado. Restam somente os itens manuais de Native UAT listados acima.
