// Webhook do Asaas: mantém cobranças e assinaturas das clínicas em dia.
// No Asaas, cadastre esta URL com o mesmo token do segredo ASAAS_WEBHOOK_TOKEN.
// Pago: assinatura ativa até o fim do ciclo. Vencido: atrasada (7 dias de tolerância, depois bloqueia).
// Assinatura removida no Asaas: cancelada, com acesso até a data já paga.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const resposta = (texto: string, status = 200) => new Response(texto, { status });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_COBRANCA: Record<string, string> = {
  PENDING: "pendente",
  AWAITING_RISK_ANALYSIS: "pendente",
  RECEIVED: "pago",
  CONFIRMED: "pago",
  RECEIVED_IN_CASH: "pago",
  DUNNING_RECEIVED: "pago",
  OVERDUE: "vencido",
  DUNNING_REQUESTED: "vencido",
  REFUNDED: "estornado",
  REFUND_REQUESTED: "estornado",
  REFUND_IN_PROGRESS: "estornado",
  CHARGEBACK_REQUESTED: "estornado",
  CHARGEBACK_DISPUTE: "estornado",
  AWAITING_CHARGEBACK_REVERSAL: "estornado",
};

const FORMA: Record<string, string> = {
  PIX: "pix",
  BOLETO: "boleto",
  CREDIT_CARD: "cartao",
  DEBIT_CARD: "cartao",
};

/** Compara o token sem vazar tempo de comparação. */
function mesmoToken(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diferenca = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diferenca |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diferenca === 0;
}

const diaSP = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);

/** Soma um mês ou um ano a AAAA-MM-DD, sem pular mês (31/01 + 1 mês = 28 ou 29/02). */
function somarCiclo(data: string, ciclo: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  const alvoAno = ciclo === "anual" ? ano + 1 : mes === 12 ? ano + 1 : ano;
  const alvoMes = ciclo === "anual" ? mes : mes === 12 ? 1 : mes + 1;
  const ultimoDia = new Date(Date.UTC(alvoAno, alvoMes, 0)).getUTCDate();
  const d = Math.min(dia, ultimoDia);
  return `${alvoAno}-${String(alvoMes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

async function tratarCobranca(admin: SupabaseClient, evento: string, pg: any) {
  if (!pg?.id) return;

  const { data: assinatura } = pg.subscription
    ? await admin.from("assinaturas").select("*").eq("gateway_assinatura_id", pg.subscription).maybeSingle()
    : { data: null };
  const { data: existente } = await admin
    .from("pagamentos")
    .select("id, clinic_id, assinatura_id, status")
    .eq("gateway_id", pg.id)
    .maybeSingle();

  let clinicId: string | null = assinatura?.clinic_id ?? existente?.clinic_id ?? null;
  if (!clinicId && UUID.test(String(pg.externalReference ?? ""))) {
    const { data: clinica } = await admin.from("clinics").select("id").eq("id", pg.externalReference).maybeSingle();
    clinicId = clinica?.id ?? null;
  }
  if (!clinicId) return; // cobrança que não é de assinatura da Lotada

  let status = evento === "PAYMENT_DELETED" ? "cancelado" : STATUS_COBRANCA[pg.status] ?? "pendente";
  // Evento atrasado não desfaz um pagamento já registrado
  if (existente?.status === "pago" && (status === "pendente" || status === "vencido")) status = "pago";

  const pagoEm = status === "pago" ? pg.clientPaymentDate ?? pg.paymentDate ?? pg.confirmedDate ?? diaSP() : null;

  const { error } = await admin.from("pagamentos").upsert(
    {
      clinic_id: clinicId,
      assinatura_id: assinatura?.id ?? existente?.assinatura_id ?? null,
      descricao: pg.description || "Assinatura Lotada",
      valor_centavos: Math.round(Number(pg.value ?? 0) * 100),
      status,
      forma: FORMA[pg.billingType] ?? "indefinida",
      vencimento: pg.dueDate,
      pago_em: pagoEm,
      link_pagamento: pg.invoiceUrl ?? null,
      gateway_id: pg.id,
    },
    { onConflict: "gateway_id" },
  );
  if (error) throw error;

  // Só cobranças da assinatura mexem no acesso (implantação avulsa não)
  if (!assinatura) return;

  if (status === "pago") {
    const pagoAte = somarCiclo(pg.dueDate, assinatura.ciclo);
    const proximo = assinatura.proximo_vencimento && assinatura.proximo_vencimento > pagoAte ? assinatura.proximo_vencimento : pagoAte;
    const cancelada = assinatura.status === "cancelada";
    const { error: e1 } = await admin
      .from("assinaturas")
      .update({ status: cancelada ? "cancelada" : "ativa", atrasada_desde: null, proximo_vencimento: proximo })
      .eq("id", assinatura.id);
    if (e1) throw e1;
    if (!cancelada) {
      const { error: e2 } = await admin.from("clinics").update({ plan: assinatura.plano }).eq("id", assinatura.clinic_id);
      if (e2) throw e2;
    }
  } else if (status === "vencido" && assinatura.status === "ativa") {
    const { error: e3 } = await admin
      .from("assinaturas")
      .update({ status: "atrasada", atrasada_desde: pg.dueDate ?? diaSP() })
      .eq("id", assinatura.id);
    if (e3) throw e3;
  } else if (status === "estornado" && ["ativa", "atrasada"].includes(assinatura.status)) {
    const { error: e4 } = await admin
      .from("assinaturas")
      .update({ status: "atrasada", atrasada_desde: assinatura.atrasada_desde ?? diaSP() })
      .eq("id", assinatura.id);
    if (e4) throw e4;
  }
}

async function tratarAssinatura(admin: SupabaseClient, evento: string, sub: any) {
  if (!sub?.id) return;
  if (evento === "SUBSCRIPTION_DELETED" || evento === "SUBSCRIPTION_INACTIVATED" || sub.deleted || sub.status === "INACTIVE") {
    const { error } = await admin
      .from("assinaturas")
      .update({ status: "cancelada", cancelada_em: new Date().toISOString() })
      .eq("gateway_assinatura_id", sub.id)
      .neq("status", "cancelada");
    if (error) throw error;
    return;
  }
  if (evento === "SUBSCRIPTION_UPDATED" && sub.value) {
    const ciclo = sub.cycle === "YEARLY" ? "anual" : sub.cycle === "MONTHLY" ? "mensal" : undefined;
    const { error } = await admin
      .from("assinaturas")
      .update({ valor_centavos: Math.round(Number(sub.value) * 100), ...(ciclo ? { ciclo } : {}) })
      .eq("gateway_assinatura_id", sub.id);
    if (error) throw error;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return resposta("ok");

  const esperado = Deno.env.get("ASAAS_WEBHOOK_TOKEN");
  if (!esperado) return resposta("Webhook sem token configurado.", 503);
  if (!mesmoToken(req.headers.get("asaas-access-token") ?? "", esperado)) return resposta("Token inválido.", 401);

  const evento = await req.json().catch(() => null);
  if (!evento?.event) return resposta("Corpo inválido.", 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const eventoId = String(evento.id ?? `${evento.event}:${evento.payment?.id ?? evento.subscription?.id}:${evento.dateCreated}`);
  const { data: jaVisto } = await admin.from("eventos_pagamento").select("id").eq("id", eventoId).maybeSingle();
  if (jaVisto) return resposta("ok");

  try {
    if (evento.payment) await tratarCobranca(admin, evento.event, evento.payment);
    else if (evento.subscription) await tratarAssinatura(admin, evento.event, evento.subscription);
  } catch (e) {
    console.error(e);
    return resposta("Erro ao processar; o Asaas vai tentar de novo.", 500);
  }

  await admin.from("eventos_pagamento").insert({ id: eventoId, tipo: String(evento.event), payload: evento });
  return resposta("ok");
});
