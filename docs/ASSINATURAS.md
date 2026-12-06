# Assinaturas e lançamento

Como as clínicas assinam a Lotada, o que já está pronto e o que falta você fazer para começar a vender.

## Como funciona

1. A clínica conhece a Lotada na página inicial do site (também em `/para-clinicas`; o selo "Agendamento online por Lotada" no catálogo de cada clínica leva para lá).
2. Em `/onboarding`, cria a conta, escolhe o tipo de negócio e recebe o link `/c/endereco-da-clinica`.
3. Ganha **14 dias grátis** com tudo do plano Profissional, sem cartão.
4. No painel, em **Assinatura**, escolhe o plano e vai para a página de pagamento do Asaas (Pix, boleto ou cartão).
5. O Asaas avisa o pagamento pelo webhook e a assinatura fica ativa sozinha.

### Situações da clínica

| Situação | Quando | O que acontece |
|---|---|---|
| teste | dentro dos 14 dias | tudo liberado (limites do Profissional) |
| ativa | pagamento em dia, ou cancelada com período já pago | tudo liberado no plano dela |
| atrasada | cobrança vencida há até 7 dias | tudo funciona, com aviso no painel |
| bloqueada | teste acabou sem plano, ou 7 dias de atraso | agenda online pausada; o painel mostra só a tela de planos; dados guardados |

A situação é calculada no banco (`_situacao_assinatura`), então não precisa de rotina agendada para bloquear ninguém.

### O que cada plano trava no banco

- Profissionais e unidades acima do limite: o cadastro é recusado.
- Respostas do assistente com IA: contadas por mês em `uso_ia`. O Essencial não tem assistente; nos outros, ao chegar no limite, o assistente avisa o paciente até o mês virar.
- Clínica bloqueada não recebe agendamento, nem pelo app, nem por inserção direta.

## O que já está pronto

- Tabelas `planos`, `assinaturas`, `pagamentos`, `eventos_pagamento`, `uso_ia`, com RLS (só dono e admin da clínica veem a assinatura).
- Edge function `assinatura-checkout`: cria cliente e assinatura no Asaas, soma a implantação na 1ª cobrança, troca de plano e cancela. Só o dono da clínica, logado, consegue chamar.
- Edge function `asaas-webhook`: confere o token, ignora evento repetido, registra cada cobrança e ativa, atrasa ou cancela a assinatura.
- Página de vendas `/para-clinicas`, cadastro `/onboarding` e tela **Assinatura** no painel, com cobranças e botão de pagar.

Enquanto o Asaas não estiver configurado, o botão de assinar responde: "O pagamento online ainda não está ativo. Fale com a Lotada para assinar." Nada quebra.

## O que você precisa fazer

### 1. Criar a conta no Asaas e testar no sandbox

1. Crie uma conta em sandbox.asaas.com (ambiente de teste, dinheiro de mentira).
2. Em **Integrações > Chaves de API**, gere uma chave. Guarde-a só no Supabase; não mande por chat nem coloque no código.
3. No Supabase (projeto `aaeerclxtpcccttoowvv`), em **Edge Functions > Secrets**, crie:
   - `ASAAS_API_KEY`: a chave do sandbox.
   - `ASAAS_ENV`: `sandbox`.
   - `ASAAS_WEBHOOK_TOKEN`: um texto aleatório longo que você inventa (ex.: gerado num gerenciador de senhas).
4. No Asaas, em **Integrações > Webhooks**, crie um webhook:
   - URL: `https://aaeerclxtpcccttoowvv.supabase.co/functions/v1/asaas-webhook`
   - Token de autenticação: o mesmo `ASAAS_WEBHOOK_TOKEN`.
   - Versão da API: v3. Fila: sequencial.
   - Eventos: todos de **cobranças** e de **assinaturas**.
5. Teste: crie uma clínica de teste em `/para-clinicas`, vá em **Assinatura**, assine o Profissional e abra a fatura. No painel do sandbox, use **Confirmar pagamento** na cobrança. Em segundos o painel da clínica mostra "Plano Profissional, ativo".

### 2. Ir para produção

1. Crie a conta real no Asaas (com CNPJ ou CPF) e gere a chave de produção.
2. Troque os segredos: `ASAAS_API_KEY` pela chave de produção e `ASAAS_ENV` por `producao`.
3. Cadastre o mesmo webhook na conta de produção.

### 3. Antes de publicar

- Preencha `CONTATO_LOTADA` em `src/lib/brand.ts` (WhatsApp e e-mail comerciais). Vazio, os botões de contato somem.
- No Supabase, em **Authentication > URL Configuration**, use o endereço publicado como Site URL e inclua `https://SEU-DOMINIO/**` em Redirect URLs. Sem isso, o link de confirmação de e-mail do cadastro de clínica volta para a página errada.
- Ainda em Authentication, ligue **Leaked password protection** (bloqueia senhas que já vazaram).
- Publique no Lovable e, se quiser, ligue um domínio próprio.

## Tarefas do dia a dia

### Liberar um plano sem cobrar (cortesia ou cliente antigo)

No SQL Editor do Supabase, troque o id da clínica:

```sql
insert into public.assinaturas (clinic_id, plano, ciclo, status, valor_centavos, gateway)
values ('ID-DA-CLINICA', 'pro', 'mensal', 'ativa', 0, 'manual')
on conflict (clinic_id) do update
  set plano = excluded.plano, status = 'ativa', gateway = 'manual', atrasada_desde = null;

update public.clinics set plan = 'pro' where id = 'ID-DA-CLINICA';
```

Para tirar a cortesia: `update public.assinaturas set status = 'cancelada', proximo_vencimento = current_date where clinic_id = 'ID-DA-CLINICA';`

### Estender o teste de uma clínica

```sql
update public.clinics set trial_ends_at = now() + interval '7 days' where id = 'ID-DA-CLINICA';
```

### Ver quem está em cada situação

```sql
select c.name, c.slug, public._situacao_assinatura(c.id) as situacao, a.plano, a.proximo_vencimento
from public.clinics c
left join public.assinaturas a on a.clinic_id = c.id
order by situacao, c.name;
```

## Automação do WhatsApp (n8n)

As automações continuam no n8n, fora do app. Ao configurar uma clínica nova na implantação:

- Use a chave `service_role` no n8n (nunca a anon) e guarde-a só nas credenciais do n8n.
- Ligue a automação só para clínicas no Profissional ou no Clínica+. Para conferir: `select * from public.assinatura_da_clinica('ID-DA-CLINICA');` com a `service_role`.
- Se a clínica for bloqueada, pause o fluxo dela: o banco já recusa agendamentos de clínica bloqueada.
