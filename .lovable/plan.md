
# Vizi — Plano "Produto de R$ 100k"

Hoje o app é um agendador vertical (estética/odonto) com admin básico. O dono enxerga _agenda_, mas não enxerga _negócio_. Para justificar um ticket de R$ 100k e atender múltiplos setores (estética, odonto, barbearia, pet, fisio, salão, estúdio, clínicas em geral), o produto precisa virar uma **plataforma operacional**, não só um calendário.

Este plano é dividido em 6 fases entregáveis. Cada fase é independente e gera valor.

---

## Fase 1 — Generalização multi-setor (fundação)

Sai de "Instituto Maio / odonto" e vira plataforma configurável.

- **Tabela `clinics` já existe** mas está sem RLS e subutilizada. Ativar isolamento real por `clinic_id` em todas as tabelas (agendamentos, procedimentos, profissionais, profiles, descontos, horários, exceções).
- **Vertical preset** no onboarding: ao criar a clínica o dono escolhe um setor (Odontologia, Estética, Barbearia, Pet, Fisioterapia, Salão, Studio, Outro). O preset injeta:
  - Catálogo inicial de "serviços" (renomear "procedimento" → **serviço** no nível visual, mantendo coluna no banco).
  - Categorias padrão por setor.
  - Termos da UI (cliente/paciente/tutor/cliente — string-pack por vertical).
  - Duração padrão e ícones.
- **Branding por clínica**: logo, cor primária, nome — já há colunas em `clinics`, falta consumir. Aplicar no header e gerar tema dinâmico via CSS vars.
- **Onboarding self-service** (`/cadastro-clinica`): criação da clínica + primeiro admin + escolha do vertical em < 2 min, com checklist de "primeiros passos" (cadastrar serviço, profissional, horário, link público).

## Fase 2 — Visão do dono: financeiro e BI

O `AdminDashboard` atual mostra "agendamentos hoje". O dono quer saber **quanto entra, quanto sai, quem fatura, o que vende**.

- **Módulo Financeiro**:
  - Tabela `transacoes` (agendamento_id, valor_bruto, desconto, valor_liquido, forma_pagamento, status, data_pagamento).
  - Tabela `comissoes_profissional` (regra %, fixo, ou por serviço).
  - Caixa diário com abertura/fechamento e sangria.
  - Contas a receber (agendamentos futuros) e a pagar (comissões).
- **Dashboard executivo** (substitui o atual):
  - Faturamento (dia/semana/mês/ano) com comparativo período anterior.
  - Ticket médio, taxa de no-show, taxa de ocupação por profissional/sala.
  - Top serviços, top profissionais, top clientes (LTV).
  - Funil: visitou → agendou → compareceu → recorreu.
  - Previsão de faturamento (agendamentos confirmados × ticket médio).
- **Relatórios exportáveis** (CSV/PDF) com filtros por período, profissional, serviço.

## Fase 3 — Retenção e automação (CRM leve)

O grande dinheiro está em fazer cliente voltar. Hoje não há nada disso.

- **Ficha do cliente 360°**: histórico de visitas, gasto total, frequência, último profissional, observações privadas, anamnese configurável por vertical (campos custom).
- **Campanhas automáticas** (regras + cron edge function):
  - Cliente sem voltar há X dias → mensagem WhatsApp de reativação com cupom.
  - Aniversariantes do mês → cupom automático.
  - Pós-atendimento (D+1) → pedir avaliação + NPS.
  - Lembrete de retorno (ex: limpeza a cada 6 meses).
- **Avaliações e NPS**: link único por agendamento, página pública de reviews da clínica.
- **Programa de fidelidade**: pontos por visita, recompensas configuráveis.
- **Lista de espera inteligente**: cliente entra na fila para um horário cheio; quando libera, dispara notificação automática para o primeiro da fila.

## Fase 4 — Operação de negócio real

Coisas que diferenciam software amador de software profissional:

- **Multi-unidade**: clínica matriz com várias filiais, cada uma com profissionais/agenda/financeiro próprios e dashboard consolidado para o dono.
- **Salas/recursos**: agendar não só profissional mas também sala/equipamento (cadeira, maca, tosa, lavatório), com regra de conflito.
- **Pacotes e assinaturas**: vender 10 sessões com desconto, mensalidades recorrentes (Stripe).
- **Pagamento online no agendamento**: sinal/pré-pagamento via Stripe Checkout reduz no-show drasticamente.
- **Integração Google Calendar / Outlook**: sincronia bidirecional para o profissional.
- **WhatsApp oficial**: além do n8n já existente, suporte a templates aprovados via API oficial.
- **Anamnese e prontuário** (por vertical): formulários custom, anexos (foto antes/depois, raio-x), assinatura digital de termo.

## Fase 5 — Página pública e captação

Hoje o app exige login para tudo. O dono precisa de um **funil de captação**.

- **Página pública por clínica**: `vizi.app/{slug}` com hero, serviços, profissionais, fotos, avaliações, mapa, botão "agendar agora".
- **Agendamento sem cadastro** (só com nome + WhatsApp + CPF): reduz fricção, captura lead mesmo se não finalizar.
- **SEO** por página de clínica e por serviço.
- **Pixel/Analytics**: GA4, Meta Pixel configuráveis pelo dono para rodar tráfego pago.
- **Link de indicação**: cliente indica amigo, ambos ganham desconto.

## Fase 6 — Plataforma SaaS (monetização)

- **Planos** (Stripe): Free (1 profissional, 50 agend./mês), Pro (ilimitado, financeiro, automações), Business (multi-unidade, white-label, API).
- **Trial 14 dias** já está na coluna `trial_ends_at` — falta enforcement.
- **White-label**: domínio próprio, remover marca Vizi (plano Business).
- **Painel super-admin** (você): clínicas ativas, MRR, churn, suporte.
- **API pública + webhooks** para integrações.

---

## Mudanças técnicas principais

```text
DB
├─ Adicionar RLS por clinic_id em todas as tabelas operacionais
├─ Tabelas novas: transacoes, comissoes_profissional, salas,
│   pacotes, assinaturas, campanhas, mensagens_enviadas,
│   avaliacoes, fidelidade_pontos, lista_espera, anamneses,
│   anexos, leads, plano_assinatura
├─ Função has_clinic_role(user_id, clinic_id, role) em vez de
│   get_user_role global (suporta admin de múltiplas clínicas)
└─ Vertical preset: tabela vertical_templates com seed de catálogos

Frontend
├─ Refator string-pack i18n por vertical (paciente/cliente/tutor)
├─ Tema dinâmico por clinic.primary_color via CSS vars
├─ Novo /app shell: sidebar com módulos (Agenda, Clientes,
│   Financeiro, Marketing, Relatórios, Configurações)
├─ Páginas públicas: /c/{slug}, /c/{slug}/agendar, /onboarding
└─ Dashboard executivo com Recharts (já no projeto)

Edge functions
├─ cron-campanhas (diária): aniversário, reativação, pós-atend.
├─ stripe-webhook: assinaturas + pagamentos de agendamento
├─ whatsapp-send: wrapper unificado (n8n + API oficial)
└─ relatorio-export: PDF/CSV
```

---

## Ordem sugerida de execução

1. **Sprint 1**: Fase 1 completa (multi-tenant real + onboarding + branding).
2. **Sprint 2**: Fase 2 (financeiro + dashboard executivo) — _o que mais convence o dono na demo_.
3. **Sprint 3**: Fase 3 (CRM + automações de retenção).
4. **Sprint 4**: Fase 4 (multi-unidade, pacotes, pagamento online).
5. **Sprint 5**: Fase 5 (página pública + captação).
6. **Sprint 6**: Fase 6 (planos Stripe + white-label).

---

## Decisões que precisam de você antes de começar

1. **Escopo do primeiro ciclo**: quer que eu comece pela **Fase 1 + Fase 2** (fundação multi-setor + financeiro) — que é o que demonstra valor de R$ 100k em uma demo — ou prefere outra ordem?
2. **Verticais prioritárias** para os presets iniciais: confirma Odonto + Estética + Barbearia + Pet, ou troca alguma?
3. **Pagamento online**: Stripe (built-in da Lovable) tudo bem? Isso destrava pré-pagamento e assinaturas dos planos do SaaS.
4. **Dados existentes do Instituto Maio**: viram a "clínica seed" (clinic_id fixo) ou começamos limpos? Recomendo migrar para um clinic_id e manter, sem perder nada.

Confirma essas 4 e eu já executo a Fase 1 + 2 no próximo passo.
