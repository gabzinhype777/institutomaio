# Precificação da Lotada

Preços calculados pela **fórmula de markup** (markup divisor):

```
Preço = Custo variável ÷ (1 − (DV% + DF% + L%))
```

- **Custo variável (CV):** quanto custa atender uma clínica por mês.
- **DV, despesas variáveis:** o que sai em % de cada venda (imposto, taxa do Asaas, aquisição).
- **DF, despesas fixas:** ferramentas e custos do negócio, em % do faturamento previsto.
- **L, lucro:** a margem que você quer.

Câmbio usado: **US$ 1 = R$ 5,50**. Todos os valores são estimativas de dezembro de 2026: confira o preço atual de cada serviço antes de lançar e refaça a conta se mudar.

## Percentuais

| Item | Mensal | Anual | Implantação (uma vez) |
|---|---|---|---|
| Imposto (Simples Nacional, faixa inicial) | 6,0% | 6,0% | 6,0% |
| Taxa do Asaas e inadimplência | 3,5% | 0,5% | 3,5% |
| Aquisição (anúncio, indicação) | 3,0% | — | — |
| **DV total** | **12,5%** | **6,5%** | **9,5%** |
| **DF** (ferramentas ÷ faturamento previsto) | 10% | 10% | 10% |
| **L** (lucro) | 20% | ver abaixo | 20% |
| **Divisor** | 0,575 | — | 0,605 |
| **Multiplicador** (1 ÷ divisor) | ×1,739 | — | ×1,653 |

DF de 10%: as ferramentas fixas somam cerca de R$ 430 por mês (Supabase Pro US$ 25, Lovable US$ 25, servidor do n8n, domínio), o que dá ~10% de um faturamento de R$ 4.300 (umas 15 clínicas).

## Custo variável por clínica (por mês)

| Custo | Essencial | Profissional | Clínica+ |
|---|---|---|---|
| Infra rateada (banco, hospedagem, e-mail) | R$ 17 | R$ 17 | R$ 25 |
| Suporte (R$ 50 a hora) | R$ 50 (1 h) | R$ 100 (2 h) | R$ 175 (3,5 h) |
| Reserva para manutenção e correções | R$ 6 | R$ 6 | R$ 10 |
| API do WhatsApp (instância por número) | — | R$ 12 | R$ 25 |
| n8n rateado | — | R$ 8 | R$ 12 |
| IA (R$ 0,03 por resposta) | — | R$ 30 (1.000) | R$ 90 (3.000) |
| **CV total** | **R$ 73** | **R$ 173** | **R$ 337** |

O WhatsApp considera API própria (Evolution) no servidor do n8n. Se usar API paga por número (Z-API e parecidas, ~R$ 100 por mês), some isso ao CV do Profissional e do Clínica+ e refaça a conta: o Profissional iria para uns R$ 455.

## Preço mensal

| Plano | CV | × 1,739 | Preço | Lucro real |
|---|---|---|---|---|
| Essencial | R$ 73 | R$ 127 | **R$ 127** | 20% |
| Profissional | R$ 173 | R$ 301 | **R$ 297** | 19% |
| Clínica+ | R$ 337 | R$ 586 | **R$ 597** | 21% |

Lucro real = 1 − DV − DF − CV ÷ preço.

## Preço anual

O anual é o mensal × 12 com **15% de desconto**: Essencial R$ 1.295, Profissional R$ 3.029, Clínica+ R$ 6.089.

Com DV menor (6,5%: uma taxa só e sem custo de aquisição), o lucro do anual fica **entre 15% e 17%**. A diferença se paga porque o dinheiro entra adiantado e a clínica fica 12 meses.

## Implantação (uma vez)

Configurar o WhatsApp no n8n, importar procedimentos e treinar a equipe.

| Plano | Custo | × 1,653 | Preço |
|---|---|---|---|
| Essencial | a clínica configura sozinha | — | **grátis** |
| Profissional | 6 h × R$ 50 + chip e testes R$ 60 = R$ 360 | R$ 595 | **R$ 597** |
| Clínica+ | 10 h × R$ 50 + R$ 100 de extras = R$ 600 | R$ 992 | **R$ 997** |

No checkout, a implantação entra somada à 1ª cobrança (uma fatura só).

## Ponto de equilíbrio

Margem de contribuição do Profissional, sem os custos rateados: R$ 297 − 12,5% − (R$ 173 − R$ 37 rateados) ≈ **R$ 124 por clínica**.

Ferramentas fixas: ~R$ 430 por mês ÷ R$ 124 ≈ **4 clínicas no Profissional pagam a estrutura**. Com 20 clínicas no Profissional, o faturamento é de ~R$ 5.940 por mês.

## E a venda única de R$ 6 mil?

Vender o sistema uma vez por R$ 6.000 rende o mesmo que **uma clínica no Profissional por 20 meses**, sem a receita recorrente nem a chance de vender para várias clínicas. A assinatura também cobre suporte e manutenção, que na venda única ficam sem cobrança.

## Quando refazer a conta

- Mudou o preço de alguma ferramenta (Supabase, Lovable, API do WhatsApp, IA).
- O número de clínicas passou de ~15 para 40 ou mais: o DF cai e dá para baixar preço ou aumentar o lucro.
- O suporte está tomando mais horas do que o previsto por clínica.

Os preços ficam na tabela `planos` do banco. Para mudar: `update public.planos set preco_mensal_centavos = 29700 where id = 'pro';` (valores em centavos). A página de vendas e a tela de assinatura leem de lá. Clínicas que já pagam continuam no valor antigo até você mudar a assinatura delas no Asaas.
