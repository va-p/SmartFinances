# Validation: PASS - register-transaction-counterpart-bank-name

**Date**: 2026-11-29  
**Spec**: especificação inline AC1–AC6 fornecida nesta solicitação; é a única fonte da verdade desta validação.  
**Diff range**: `working tree (uncommitted)` nos dois repositórios; nenhum commit criado.  
**Verifier**: independente (author != verifier).  
**Overall**: PASS. Os seis ACs estão atendidos e os três mutantes foram mortos.

## Escopo e integridade do diff

- Backend: quatro arquivos rastreados alterados e `src/utils/account.serializer.ts` novo/não rastreado. O `git diff --stat` registrou 161 inserções e 107 remoções nos quatro arquivos rastreados; o serializer foi lido separadamente.
- Frontend: nove arquivos rastreados alterados. O `git diff --stat` registrou 87 inserções e 27 remoções. Este relatório está no diretório `.specs` não rastreado.
- Não há `tasks.md` ou `spec.md` nesta feature. A conclusão foi verificada diretamente contra AC1–AC6.
- Nenhum documento histórico de outra feature foi alterado.

## Spec-Anchored Acceptance Criteria

| AC | Resultado exigido pela especificação | Evidência `file:line` e assertion exata ou inspeção estática | Resultado |
| --- | --- | --- | --- |
| AC1 | Os quatro reads expõem somente `bankingIntegration`; sem integração, o valor é `null`. | `../smart-finances-backend/src/__tests__/account.controller.test.ts:387` - `assert.equal(listPayload[0].bankingIntegration.bankName, "Nubank")`; `:388` - `assert.equal("banking_integration" in listPayload[0], false)`; `:393` - `assert.equal(detailPayload.bankingIntegration, null)`; `:394` - ausência do legado no detail. `../smart-finances-backend/src/__tests__/transaction.controller.test.ts:696` - `assert.equal(account.bankingIntegration.bankName, "Nubank")`; `:697` - ausência do legado na lista. `:1009-1017` - conta canônica e ausência do legado no detail e na contraparte. `../smart-finances-backend/src/utils/account.serializer.ts:41-48` - emite a chave canônica e retorna `null` quando não há integração. | PASS |
| AC2 | A conta de `related_transaction` busca e retorna `id`, `bankName`, `bankImageUrl`, `status`. | `../smart-finances-backend/src/__tests__/transaction.controller.test.ts:1010-1013` - `assert.equal(body.related_transaction.account.bankingIntegration.bankName, "Nubank")`; `:1019-1023` - `findFirstArgs.include.relatedTransaction.include.account.include.bankingIntegration.select.bankName === true`; `:1014-1018` - legado ausente nas duas contas. `../smart-finances-backend/src/controllers/transaction.controller.ts:180-189` - include Prisma aninhado na contraparte; `:237-243` - contraparte serializada pelo mesmo serializer. `../smart-finances-backend/src/utils/account.serializer.ts:1-6` - select contém exatamente os quatro campos; `:41-47` - os quatro campos são emitidos. | PASS |
| AC3 | `createTransaction` e `getTransactionsByCategory` usam o mesmo serializador/contrato. | `../smart-finances-backend/src/controllers/transaction.controller.ts:386-395` e `:439` - create faz o include canônico e chama `serializeAccountSummary(transaction.account)`; `:1127-1138` e `:1151` - category repete o mesmo include e a mesma chamada. Ambos compartilham a implementação em `../smart-finances-backend/src/utils/account.serializer.ts:27-49`. As regressões existentes dos dois controllers foram executadas; somente os quatro HIDE-06 preexistentes falharam. | PASS |
| AC4 | O frontend remove a propriedade e o fallback legados; todos os consumidores usam `bankingIntegration`. | `src/interfaces/accounts.ts:41-58` - `AccountProps` contém somente `bankingIntegration?: BankingIntegration \| null` em `:57`. Grep por `banking_integration` em `SmartFinances/src`: 0 ocorrências. Grep por `resolveAccountBankName` em `SmartFinances/src`: 0 ocorrências. As migrações dos consumidores estão em `src/screens/RegisterTransaction/index.tsx:1533`, `:1564`, `:2171`, `:2180`, `src/screens/Subscriptions/index.tsx:143` e `src/components/TransactionListItem/index.tsx:108-111`. | PASS |
| AC5 | Os dois SelectButtons de contraparte mostram `Banco • Conta`; sem banco mostram só a conta; TLINK sem nome mostra `Transferência vinculada`. | `src/utils/__tests__/transferLink.test.ts:183-185` - `expect(formatAccountLabel('Conta corrente', 'Nubank')).toBe('Nubank • Conta corrente')`; `:188-190` - sem banco retorna somente `Conta corrente`; `:195-197` - TLINK retorna `Nubank • Conta corrente`; `:204-209` - `null`, `undefined` e `''` retornam exatamente `Transferência vinculada`. `src/utils/transferLink.ts:37-55` - implementação e fallback. `src/screens/RegisterTransaction/index.tsx:1670-1701`, `:1857-1858` e `:1874-1875` - os dois botões usam `getCounterpartButtonTitle`; `:2044-2049` - TLINK recebe nome e banco canônico da contraparte. | PASS |
| AC6 | `TransactionListItem` exibe o banco pelo campo canônico. | `src/__tests__/components/transactionListItem.spec.tsx:53-76` - fixture usa somente `bankingIntegration`; `expect(screen.getByText('Nubank')).toBeTruthy()` em `:75` e conta visível em `:76`. `src/components/TransactionListItem/index.tsx:108-119` - condição e leitura usam `data.account.bankingIntegration.bankName`. | PASS |

**Status**: 6/6 ACs atendidos. Não há spec-precision gap. AC3 usa inspeção estática precisa e regressões existentes, conforme permitido pela solicitação; não foi criado teste novo.

### Aplicação do serializer em todos os endpoints citados

| Endpoint/resposta | Include | Serialização |
| --- | --- | --- |
| GET `/account` | `../smart-finances-backend/src/controllers/account.controller.ts:57-66` | `../smart-finances-backend/src/controllers/account.controller.ts:72-74` |
| GET `/account/:id` | `../smart-finances-backend/src/controllers/account.controller.ts:139-148` | `../smart-finances-backend/src/controllers/account.controller.ts:155-157` |
| GET `/transaction` | `../smart-finances-backend/src/controllers/transaction.controller.ts:77-90` | `../smart-finances-backend/src/controllers/transaction.controller.ts:116` |
| GET `/transaction/:id`, conta principal | `../smart-finances-backend/src/controllers/transaction.controller.ts:170-176` | `../smart-finances-backend/src/controllers/transaction.controller.ts:216` |
| GET `/transaction/:id`, contraparte | `../smart-finances-backend/src/controllers/transaction.controller.ts:180-189` | `../smart-finances-backend/src/controllers/transaction.controller.ts:237-243` |
| `createTransaction` | `../smart-finances-backend/src/controllers/transaction.controller.ts:386-395` | `../smart-finances-backend/src/controllers/transaction.controller.ts:439` |
| `getTransactionsByCategory` | `../smart-finances-backend/src/controllers/transaction.controller.ts:1127-1138` | `../smart-finances-backend/src/controllers/transaction.controller.ts:1151` |

## Gate Check

### Gates focados obrigatórios, repetidos pelo Verifier

1. Backend `yarn build`: exit 0; `tsc` concluído em 2,77 s.
2. Backend `node --import tsx --test --test-name-pattern="ACCOUNT-DTO|D-08" src/__tests__/transaction.controller.test.ts src/__tests__/account.controller.test.ts`: **3 testes, 3 pass, 0 fail, 0 skipped**.
3. Frontend `yarn test src/utils/__tests__/transferLink.test.ts src/__tests__/screens/registerTransactionSubscriptions.spec.tsx src/__tests__/components/transactionListItem.spec.tsx src/__tests__/screens/accountSelect.spec.tsx src/__tests__/screens/transactionSelect.spec.tsx --runInBand --watchman=false`: **5 suites pass; 51 testes, 51 pass, 0 fail, 0 skipped**. Houve warnings não bloqueantes de ícone `dots` e `act(...)`, sem falha associada.

### Execuções ampliadas e falhas preexistentes

- Backend, dois controllers completos: **52 testes, 48 pass, 4 fail, 0 skipped**. As quatro falhas são HIDE-06 em `../smart-finances-backend/src/__tests__/transaction.controller.test.ts:1519`, `:1537`, `:1555` e `:1598`. O baseline informado pelo autor era 50 testes/46 pass com exatamente as mesmas quatro falhas. O diff não altera esses testes. A mutação real de conta ausente agora chega a `serializeAccountSummary` e falha em `../smart-finances-backend/src/utils/account.serializer.ts:28`, mantendo o mesmo HIDE-06 AC4 preexistente. Essas falhas não são gap desta entrega.
- Frontend, gate focado mais `subscriptions.spec.tsx`: **6 suites, 5 pass/1 fail; 57 testes, 54 pass, 3 fail, 0 skipped**. As falhas são os três dismiss preexistentes: `src/__tests__/screens/subscriptions.spec.tsx:241`, `:277` e `:304`. O diff dessa suite apenas migra a fixture para `bankingIntegration` e não muda as assertions de dismiss. O autor registrou 56/53; a repetição independente registrou 57/54, com os mesmos três testes falhando. Essas falhas não são gap desta entrega.

### Test integrity

- Backend: baseline de 50 para 52 testes, delta +2. D-08 foi fortalecido com banco, include e ausência do legado; nenhum teste foi removido.
- Frontend: o diff adiciona quatro testes (três em `transferLink.test.ts` e um em `transactionListItem.spec.tsx`). Nenhum teste foi removido ou desabilitado. As demais alterações de teste migram fixtures para o contrato canônico, sem enfraquecer assertions.

## Discrimination Sensor

**Depth**: lightweight, três falhas comportamentais dirigidas.  
**Isolamento**: cópias descartáveis fora dos worktrees, com `node_modules` por symlink. Nenhum `git stash`; nenhum arquivo real de código/teste foi modificado.  
**Resultado**: **3/3 mutantes mortos; 0 sobreviventes**.

| Mutação | Arquivo:linha original | Falha injetada somente no scratch | Evidência de morte |
| --- | --- | --- | --- |
| A | `../smart-finances-backend/src/controllers/transaction.controller.ts:185` | Removido `bankingIntegration` do include de `relatedTransaction`. | D-08: 1 teste, 0 pass/1 fail. `../smart-finances-backend/src/__tests__/transaction.controller.test.ts:1021` falhou ao ler o `select` removido. |
| B | `../smart-finances-backend/src/utils/account.serializer.ts:41` | A chave emitida `bankingIntegration` foi substituída somente por `banking_integration`. | ACCOUNT-DTO: 2 testes, 0 pass/2 fail. Assertions em `../smart-finances-backend/src/__tests__/account.controller.test.ts:387` e `../smart-finances-backend/src/__tests__/transaction.controller.test.ts:696` não encontraram o campo canônico. |
| C | `src/utils/transferLink.ts:42` | `formatAccountLabel` passou a ignorar `bankName` e retornar só a conta. | `transferLink.test.ts`: 19 testes, 17 pass/2 fail. `src/utils/__tests__/transferLink.test.ts:183` e `:195` esperavam `Nubank • Conta corrente`, mas receberam `Conta corrente`. |

O scratch foi removido e `test ! -e <scratch>` passou. `git status --porcelain` antes e depois do sensor foi idêntico nos dois repositórios:

```text
backend:
 M src/__tests__/account.controller.test.ts
 M src/__tests__/transaction.controller.test.ts
 M src/controllers/account.controller.ts
 M src/controllers/transaction.controller.ts
?? src/utils/account.serializer.ts

frontend:
 M src/__tests__/components/transactionListItem.spec.tsx
 M src/__tests__/screens/registerTransactionSubscriptions.spec.tsx
 M src/__tests__/screens/subscriptions.spec.tsx
 M src/components/TransactionListItem/index.tsx
 M src/interfaces/accounts.ts
 M src/screens/RegisterTransaction/index.tsx
 M src/screens/Subscriptions/index.tsx
 M src/utils/__tests__/transferLink.test.ts
 M src/utils/transferLink.ts
?? .specs/features/register-transaction-counterpart-bank-name/
```

## Edge Cases

- [x] Conta sem integração retorna `bankingIntegration: null`, evidenciado por `../smart-finances-backend/src/__tests__/account.controller.test.ts:393` e pelo ramo em `../smart-finances-backend/src/utils/account.serializer.ts:48`.
- [x] Contraparte sem integração usa o mesmo ramo `null`, porque é serializada pela mesma função em `../smart-finances-backend/src/controllers/transaction.controller.ts:240-242`.
- [x] Rótulo sem banco mostra somente a conta, `src/utils/__tests__/transferLink.test.ts:188-190` e `:200-202`.
- [x] TLINK com nome `null`, `undefined` ou vazio mostra exatamente `Transferência vinculada`, `src/utils/__tests__/transferLink.test.ts:204-209`.
- [x] Conta de origem e contraparte não emitem `banking_integration`, `../smart-finances-backend/src/__tests__/transaction.controller.test.ts:1014-1018`.

## Code Quality

| Princípio | Status | Evidência |
| --- | --- | --- |
| Mudança mínima e cirúrgica | PASS | O diff se limita ao contrato de conta, exibição e testes diretamente associados. |
| Contrato único | PASS | Todos os sete pontos de serialização usam `serializeAccountSummary`; select compartilhado em `../smart-finances-backend/src/utils/account.serializer.ts:1-6`. |
| Sem fallback oculto | PASS | Zero ocorrências de `banking_integration` e `resolveAccountBankName` em `SmartFinances/src`. |
| Sem abstração desnecessária | PASS | O serializer elimina duplicação entre sete pontos; `formatAccountLabel` é compartilhado pelos fluxos de contraparte. |
| Sem alteração de HIDE-06 | PASS | Nenhuma linha dos testes HIDE-06 aparece no diff; as quatro falhas permanecem no baseline informado. |
| Testes aderentes à spec | PASS | Assertions citadas verificam valores exatos, includes e ausência do legado; sensor matou 3/3 mutantes. |
| Integridade dos testes | PASS | Nenhum teste removido, desabilitado ou enfraquecido. |
| Diretrizes seguidas | PASS | `/Users/vap/.agents/skills/tlc-spec-driven-v3/references/coding-principles.md:20-49`; estilo existente preservado. |
| Revisão sênior | PASS | Contrato explícito, serialização centralizada e mudanças de UI limitadas aos consumidores afetados. |

## Interactive UAT

Não realizada. A mudança de UI é limitada a texto derivado de dados e foi verificada por assertions automatizadas específicas; não há fluxo visual complexo novo.

## Fix Plans

Nenhum. Não há gap desta entrega. As falhas HIDE-06 e de dismiss permanecem trabalho preexistente fora deste escopo.

## Requirement Traceability Update

Não se aplica: a fonte da verdade é a especificação inline AC1–AC6 e não existe `spec.md` nesta feature. Nenhum documento histórico foi modificado.

## Summary

**Overall**: PASS.  
**Spec-anchored check**: 6/6 ACs atendidos.  
**Gate**: build backend PASS; backend focado 3/3; frontend focado 51/51.  
**Sensor**: 3/3 mutantes mortos.  
**Gaps desta entrega**: nenhum.  
**Lições**: nenhuma registrada, pois o PASS não contém sinal de gap, mutante sobrevivente ou desvio da especificação.
