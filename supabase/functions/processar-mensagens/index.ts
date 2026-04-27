// Edge function: processa fila de mensagens pendentes.
// Marca como enviado (placeholder de integração com WhatsApp/e-mail/SMS).
// Pode ser chamada manualmente pelo admin ou via cron.
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json().catch(() => ({}));
    const clinicId: string | undefined = body?.clinic_id;
    const limit = Math.min(Number(body?.limit ?? 50), 200);

    let q = supabase
      .from("mensagens_fila")
      .select("*")
      .eq("status", "pendente")
      .lte("agendado_para", new Date().toISOString())
      .order("agendado_para", { ascending: true })
      .limit(limit);

    if (clinicId) q = q.eq("clinic_id", clinicId);

    const { data: pendentes, error } = await q;
    if (error) throw error;

    let enviadas = 0;
    let erros = 0;

    for (const msg of pendentes ?? []) {
      try {
        // TODO: integrar com provider real (WhatsApp Business, Resend, Twilio).
        // Por ora, marcamos como enviada para validar fluxo.
        const { error: upErr } = await supabase
          .from("mensagens_fila")
          .update({
            status: "enviado",
            tentativas: (msg.tentativas ?? 0) + 1,
            enviado_em: new Date().toISOString(),
          })
          .eq("id", msg.id);

        if (upErr) throw upErr;

        // Registrar em mensagens_enviadas para histórico
        await supabase.from("mensagens_enviadas").insert({
          clinic_id: msg.clinic_id,
          cliente_id: msg.cliente_id,
          canal: msg.canal,
          destino: msg.destino,
          conteudo: msg.conteudo,
          status: "enviado",
        });

        enviadas++;
      } catch (e: any) {
        erros++;
        await supabase
          .from("mensagens_fila")
          .update({
            status: (msg.tentativas ?? 0) >= 2 ? "erro" : "pendente",
            tentativas: (msg.tentativas ?? 0) + 1,
            erro: String(e?.message ?? e),
          })
          .eq("id", msg.id);
      }
    }

    return new Response(
      JSON.stringify({ ok: true, processadas: pendentes?.length ?? 0, enviadas, erros }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, error: String(e?.message ?? e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
