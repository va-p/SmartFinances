# Hybrid Onboarding Context

**Gathered:** 2026-12-12
**Spec:** `.specs/features/hybrid-onboarding/spec.md`
**Status:** Ready for design

---

## Feature Boundary

Entregar o onboarding híbrido em três frentes: carrossel pré-login de três etapas, empty state acionável na Home somente para usuários sem nenhuma transação e spotlight de quatro passos em `RegisterTransaction`, com persistência local e sincronização do skip de boas-vindas no backend existente.

---

## Implementation Decisions

### Navegação e hierarquia visual

- A ordem é `Welcome` → `WelcomeAutomation` → `WelcomeBaseCurrency`.
- Os dots saem do topo e ficam imediatamente antes das ações de cada etapa.
- `Pular` aparece apenas nas etapas 1 e 2, no canto superior direito, e leva à etapa de moeda/autenticação.
- A etapa de moeda e as ações Login/Criar conta permanecem no componente terminal, preservando AD-004.
- A segunda etapa usa cards Phosphor e gráfico/conectores locais em SVG, sem imagem estática ou nova biblioteca.

### Home e elegibilidade

- A query `useTransactionsQuery` já busca a coleção global; `transactions.length === 0` é o sinal de primeiro uso.
- Cards de onboarding substituem o empty state genérico apenas após sucesso com lista global vazia e sem busca.
- Período vazio, filtro de conta vazio, busca sem resultado, loading e erro não exibem os cards.
- `Adicionar Transação` usa o mesmo bottom sheet já apresentado pelo FAB.
- `Conectar instituição >` reutiliza `canCreateConnection(usage, limits)`: sem capacidade, `/options/subscription`; com capacidade, `/accounts/bankingIntegrations`.
- O badge usa `Premium`, conforme o texto do escopo.

### Spotlight e persistência local

- O tour automático é exclusivo de nova transação; edição e bulk edit não disparam automaticamente.
- A flag fica em `config.registerTransactionTourCompleted.<userId>`, permitindo contas independentes no mesmo aparelho.
- Pular e Entendi gravam a conclusão de forma síncrona no MMKV.
- A ajuda no header sempre abre no passo 1, mesmo depois da conclusão.
- O overlay usa a opacidade existente de 70%, recortes medidos em runtime e tooltip limitado ao viewport.
- A sequência visual é tipo de movimentação → valor/moeda → categoria → conta.

### Backend e falhas

- O skip local é gravado ao pular e ao escolher Login/Criar conta.
- A hidratação de autenticação grava o skip local e faz PATCH idempotente no endpoint de configs quando o DTO ainda não indica `true`.
- Falha remota não bloqueia nem desfaz o login; a próxima autenticação tenta novamente.
- Os DTOs de autenticação passam a expor `skip_welcome_screen`.
- A conta Carteira provisionada pelo backend fica explicitamente `isDefault=true`; não há migration.

### Agent's Discretion

- Geometria do spotlight, animação discreta dos dots, medidas responsivas dos cards e implementação da ilustração SVG.
- Extração de helpers puros para tornar storage, elegibilidade e layout testáveis.
- Uso de `Entendi` como CTA final.

### Declined / Undiscussed Gray Areas → Assumptions

Nenhuma decisão ficou sem registro. Os defaults de destino do Pular, badge `Premium`, escopo por dispositivo e retry remoto estão na tabela de Assumptions do spec.

---

## Specific References

- `SmartFinances_Onboarding_Screen02.jpeg`: cards Banco/Cartão/Investimentos, card Fluxo de Caixa, pill de assinantes, dots abaixo do texto e CTA Continuar.
- `SmartFinances_Onboarding_Home_Empty_List.jpeg`: cards manuais e automáticos empilhados na Home vazia.
- `SmartFinances_Onboarding_RegisterTransaction.jpeg`: overlay escuro, recorte no alvo, tooltip com indicador, Pular e Próximo.
- `src/screens/PremiumBenefits/index.tsx`: destino de assinatura já existente.
- `.specs/STATE.md` AD-004: Welcome primeiro e moeda/autenticação por último.

---

## Deferred Ideas

None - discussion stayed within feature scope.
