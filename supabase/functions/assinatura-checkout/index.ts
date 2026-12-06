// Checkout da assinatura da clínica pelo Asaas. Só o dono da clínica, logado, chama.
// Ações: "assinar" (padrão: cria a assinatura ou troca de plano) e "cancelar".
// Segredos: ASAAS_API_KEY (obrigatório) e ASAAS_ENV ("producao" ou "sandbox", padrão sandbox).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

class AsaasErro extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const base = () =>
  Deno.env.get("ASAAS_ENV") === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";

async function asaas(caminho: string, metodo = "GET", corpo?: unknown) {
  const r = await fetch(base() + caminho, {
    method: metodo,
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "Lotada",
      access_token: Deno.env.get("ASAAS_API_KEY")!,
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await r.text();
  let dados: any = {};
  try {
    dados = texto ? JSON.parse(texto) : {};
  } catch {
    dados = {};
  }
  if (!r.ok) throw new AsaasErro(dados?.errors?.[0]?.description ?? `O Asaas respondeu ${r.status}.`, r.status);
  return dados;
}

/** Data de hoje (ou de um instante) no fuso de São Paulo, no formato AAAA-MM-DD. */
const diaSP = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);

async function cobrancaPendente(admin: SupabaseClient, assinaturaId: string) {
  const { data } = await admin
    .from("pagamentos")
    .select("link_pagamento")
    .eq("assinatura_id", assinaturaId)
    .in("status", ["pendente", "vencido"])
    .order("vencimento", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data?.link_pagamento ?? null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const comoUsuario = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data: { user } } = await comoUsuario.auth.getUser();
  if (!user) return json({ error: "Entre na sua conta para cuidar da assinatura." }, 401);

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: clinica } = await admin
    .from("clinics")
    .select("id, name, trial_ends_at")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!clinica) return json({ error: "Só o dono da clínica pode cuidar da assinatura." }, 403);

  if (!Deno.env.get("ASAAS_API_KEY")) {
    return json({ error: "O pagamento online ainda não está ativo. Fale com a Lotada para assinar." }, 503);
  }

  const body = await req.json().catch(() => ({}));
  const { data: atual } = await admin.from("assinaturas").select("*").eq("clinic_id", clinica.id).maybeSingle();

  try {
    // Cancelar
    if (body?.acao === "cancelar") {
      if (!atual || atual.gateway !== "asaas" || !atual.gateway_assinatura_id || atual.status === "cancelada") {
        return json({ error: "Não há assinatura ativa para cancelar." }, 400);
      }
      await asaas(`/subscriptions/${atual.gateway_assinatura_id}`, "DELETE");
      await admin.from("pagamentos").update({ status: "cancelado" }).eq("assinatura_id", atual.id).eq("status", "pendente");
      if (atual.status === "pendente") {
        // Nunca foi paga: volta ao teste grátis (ou ao bloqueio, se o teste acabou)
        await admin.from("assinaturas").delete().eq("id", atual.id);
        return json({ cancelada: true, acessoAte: null });
      }
      await admin
        .from("assinaturas")
        .update({ status: "cancelada", cancelada_em: new Date().toISOString() })
        .eq("id", atual.id);
      return json({ cancelada: true, acessoAte: atual.proximo_vencimento });
    }

    // Assinar ou trocar de plano
    const ciclo = body?.ciclo === "anual" ? "anual" : body?.ciclo === "mensal" ? "mensal" : null;
    if (!ciclo) return json({ error: "Escolha mensal ou anual." }, 400);
    const { data: plano } = await admin.from("planos").select("*").eq("id", String(body?.plano ?? "")).eq("ativo", true).maybeSingle();
    if (!plano) return json({ error: "Plano não encontrado." }, 400);

    const valorCentavos: number = ciclo === "anual" ? plano.preco_anual_centavos : plano.preco_mensal_centavos;
    const cycle = ciclo === "anual" ? "YEARLY" : "MONTHLY";
    const descricao = `Lotada ${plano.nome}, plano ${ciclo}`;

    // Já paga: troca de plano na mesma assinatura (vale a partir da próxima cobrança em aberto)
    if (atual?.gateway === "asaas" && atual.gateway_assinatura_id && ["ativa", "atrasada"].includes(atual.status)) {
      if (atual.plano === plano.id && atual.ciclo === ciclo) return json({ error: "Sua clínica já está neste plano." }, 409);
      await asaas(`/subscriptions/${atual.gateway_assinatura_id}`, "PUT", {
        value: valorCentavos / 100,
        cycle,
        description: descricao,
        updatePendingPayments: true,
      });
      await admin.from("assinaturas").update({ plano: plano.id, ciclo, valor_centavos: valorCentavos }).eq("id", atual.id);
      await admin.from("clinics").update({ plan: plano.id }).eq("id", clinica.id);
      return json({ alterado: true, url: await cobrancaPendente(admin, atual.id) });
    }

    // Assinatura criada e ainda não paga: reaproveita a cobrança se nada mudou; senão, refaz
    if (atual?.gateway === "asaas" && atual.gateway_assinatura_id && atual.status === "pendente") {
      if (atual.plano === plano.id && atual.ciclo === ciclo) {
        const link = await cobrancaPendente(admin, atual.id);
        if (link) return json({ url: link });
      }
      await asaas(`/subscriptions/${atual.gateway_assinatura_id}`, "DELETE").catch(() => null);
      await admin.from("pagamentos").update({ status: "cancelado" }).eq("assinatura_id", atual.id).eq("status", "pendente");
    }

    const cpfCnpj = String(body?.cpfCnpj ?? "").replace(/\D/g, "");
    if (![11, 14].includes(cpfCnpj.length)) return json({ error: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos)." }, 400);
    const telefone = String(body?.telefone ?? "").replace(/\D/g, "");

    const dadosCliente = {
      name: clinica.name,
      cpfCnpj,
      email: user.email,
      mobilePhone: telefone.length >= 10 ? telefone : undefined,
      externalReference: clinica.id,
      notificationDisabled: false,
    };
    let clienteId: string | null = atual?.gateway === "asaas" ? atual.gateway_cliente_id : null;
    if (clienteId) await asaas(`/customers/${clienteId}`, "PUT", dadosCliente);
    else clienteId = (await asaas("/customers", "POST", dadosCliente)).id;

    // Quem já está em dia (plano antigo ou manual) continua liberado até a cobrança vencer.
    const { data: situacao } = await admin.rpc("assinatura_da_clinica", { _clinic_id: clinica.id });
    const jaEmDia = ["ativa", "atrasada"].includes(situacao?.[0]?.situacao ?? "");

    // No teste grátis, a 1ª cobrança vence no fim do teste: ninguém perde dias.
    const hoje = diaSP();
    const fimTeste = clinica.trial_ends_at ? diaSP(new Date(clinica.trial_ends_at)) : hoje;
    const vencimento = fimTeste > hoje ? fimTeste : hoje;

    const assinaturaAsaas = await asaas("/subscriptions", "POST", {
      customer: clienteId,
      billingType: "UNDEFINED",
      value: valorCentavos / 100,
      nextDueDate: vencimento,
      cycle,
      description: descricao,
      externalReference: clinica.id,
    });

    const { data: registro, error: erroRegistro } = await admin
      .from("assinaturas")
      .upsert(
        {
          clinic_id: clinica.id,
          plano: plano.id,
          ciclo,
          status: jaEmDia ? "ativa" : "pendente",
          valor_centavos: valorCentavos,
          gateway: "asaas",
          gateway_cliente_id: clienteId,
          gateway_assinatura_id: assinaturaAsaas.id,
          proximo_vencimento: vencimento,
          atrasada_desde: null,
          cancelada_em: null,
        },
        { onConflict: "clinic_id" },
      )
      .select("id")
      .single();
    if (erroRegistro) throw erroRegistro;

    const { data: cobrancas } = await asaas(`/subscriptions/${assinaturaAsaas.id}/payments`);
    const primeira = cobrancas?.[0];
    if (!primeira) return json({ url: null, criada: true });

    // Implantação: só para clínica nova, somada à 1ª cobrança (uma fatura só).
    let valorPrimeira = Math.round(Number(primeira.value) * 100);
    let descricaoPrimeira = `${descricao}, 1ª cobrança`;
    if (plano.implantacao_centavos > 0 && !jaEmDia) {
      try {
        await asaas(`/payments/${primeira.id}`, "PUT", {
          billingType: "UNDEFINED",
          value: (valorCentavos + plano.implantacao_centavos) / 100,
          dueDate: primeira.dueDate,
          description: `${descricao}, 1ª cobrança + implantação`,
        });
        valorPrimeira = valorCentavos + plano.implantacao_centavos;
        descricaoPrimeira = `${descricao}, 1ª cobrança + implantação`;
      } catch (e) {
        // Se o Asaas não deixar mudar a cobrança da assinatura, a implantação vira uma cobrança avulsa.
        console.error("implantação na 1ª cobrança falhou", e);
        const avulsa = await asaas("/payments", "POST", {
          customer: clienteId,
          billingType: "UNDEFINED",
          value: plano.implantacao_centavos / 100,
          dueDate: vencimento,
          description: `Implantação Lotada ${plano.nome}`,
          externalReference: clinica.id,
        });
        await admin.from("pagamentos").upsert(
          {
            clinic_id: clinica.id,
            assinatura_id: null,
            descricao: `Implantação Lotada ${plano.nome}`,
            valor_centavos: plano.implantacao_centavos,
            status: "pendente",
            forma: "indefinida",
            vencimento,
            link_pagamento: avulsa.invoiceUrl ?? null,
            gateway_id: avulsa.id,
          },
          { onConflict: "gateway_id" },
        );
      }
    }

    await admin.from("pagamentos").upsert(
      {
        clinic_id: clinica.id,
        assinatura_id: registro.id,
        descricao: descricaoPrimeira,
        valor_centavos: valorPrimeira,
        status: "pendente",
        forma: "indefinida",
        vencimento: primeira.dueDate,
        link_pagamento: primeira.invoiceUrl ?? null,
        gateway_id: primeira.id,
      },
      { onConflict: "gateway_id" },
    );

    return json({ url: primeira.invoiceUrl ?? null, criada: true });
  } catch (e) {
    if (e instanceof AsaasErro) return json({ error: e.message }, e.status >= 500 ? 502 : 400);
    console.error(e);
    return json({ error: "Não foi possível falar com o sistema de pagamento. Tente de novo em instantes." }, 502);
  }
});
