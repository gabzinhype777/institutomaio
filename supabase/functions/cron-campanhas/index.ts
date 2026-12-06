// Cron diário: avalia campanhas ativas e dispara mensagens para clientes elegíveis.
// Integra com n8n via webhook (mesmo padrão já usado no projeto).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const N8N_WEBHOOK = Deno.env.get("N8N_CAMPANHAS_WEBHOOK") ?? "";

interface Campanha {
  id: string;
  clinic_id: string;
  nome: string;
  tipo: string;
  canal: string;
  template: string;
  gatilho_dias: number | null;
  cupom_codigo: string | null;
  cupom_desconto: number | null;
}

function render(template: string, vars: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}

// Só o servidor pode disparar campanhas: a chave service_role no Authorization
// (ex.: agendamento do n8n) ou o cabeçalho x-cron-secret igual ao segredo CRON_SECRET.
function autorizado(req: Request): boolean {
  const segredo = Deno.env.get("CRON_SECRET") ?? "";
  if (segredo && req.headers.get("x-cron-secret") === segredo) return true;
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const servico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  return servico.length > 0 && token === servico;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  if (!autorizado(req)) {
    return new Response(JSON.stringify({ error: "Não autorizado." }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!N8N_WEBHOOK) {
    return new Response(JSON.stringify({
      error: "Envio de campanhas não configurado. Nenhuma mensagem foi enviada ou marcada como enviada.",
      enviadas: 0,
    }), { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: campanhas, error } = await supabase
    .from("campanhas")
    .select("*")
    .eq("ativa", true);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const hoje = new Date();
  const totais = { processadas: 0, enviadas: 0, erros: 0 };

  for (const c of (campanhas ?? []) as Campanha[]) {
    totais.processadas++;
    let alvos: any[] = [];

    try {
      if (c.tipo === "aniversario") {
        const { data } = await supabase.rpc("aniversariantes_mes", {
          _clinic_id: c.clinic_id,
          _mes: hoje.getMonth() + 1,
        });
        alvos = (data ?? []).filter((c: any) => c.dia === hoje.getDate());
      } else if (c.tipo === "reativacao") {
        const { data } = await supabase.rpc("clientes_em_risco", {
          _clinic_id: c.clinic_id,
          _dias_sem_voltar: c.gatilho_dias ?? 60,
        });
        alvos = data ?? [];
      } else if (c.tipo === "pos_atendimento") {
        // Clientes atendidos ontem
        const ontem = new Date(hoje);
        ontem.setDate(ontem.getDate() - 1);
        const di = ontem.toISOString().slice(0, 10);
        const { data } = await supabase
          .from("agendamentos")
          .select("user_id, clinic_id")
          .eq("clinic_id", c.clinic_id)
          .gte("data_horario", di + "T00:00:00")
          .lte("data_horario", di + "T23:59:59")
          .in("status", ["concluido", "realizado"]);
        const userIds = [...new Set((data ?? []).map((a: any) => a.user_id))];
        if (userIds.length) {
          const { data: cls } = await supabase
            .from("clientes_clinica")
            .select("id, nome, telefone")
            .eq("clinic_id", c.clinic_id)
            .in("user_id", userIds);
          alvos = cls ?? [];
        }
      }

      // Evita reenvio: pula quem já recebeu esta campanha nas últimas 24h
      for (const alvo of alvos) {
        const { data: ja } = await supabase
          .from("mensagens_enviadas")
          .select("id")
          .eq("campanha_id", c.id)
          .eq("cliente_id", alvo.id)
          .eq("status", "enviado")
          .gte("enviado_em", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
          .limit(1);
        if (ja && ja.length) continue;
        const { data: cliente, error: clienteError } = await supabase.from("clientes_clinica")
          .select("email, telefone, user_id").eq("id", alvo.id).eq("clinic_id", c.clinic_id).maybeSingle();
        if (clienteError) throw clienteError;
        const destino = c.canal === "email" ? cliente?.email : cliente?.telefone;
        if (!destino) continue;
        if (cliente?.user_id) {
          const { data: perfil, error: perfilError } = await supabase.from("profiles")
            .select("accepts_whatsapp, accepts_email").eq("id", cliente.user_id).maybeSingle();
          if (perfilError) throw perfilError;
          if (c.canal === "whatsapp" && perfil?.accepts_whatsapp === false) continue;
          if (c.canal === "email" && perfil?.accepts_email === false) continue;
        }

        const conteudo = render(c.template, {
          nome: alvo.nome?.split(" ")[0] ?? "",
          cupom: c.cupom_codigo ?? "",
          desconto: c.cupom_desconto?.toString() ?? "",
        });

        let status = "enviado";
        let erro: string | null = null;

        if (N8N_WEBHOOK) {
          try {
            const r = await fetch(N8N_WEBHOOK, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                clinic_id: c.clinic_id,
                campanha: c.nome,
                canal: c.canal,
                destino,
                mensagem: conteudo,
              }),
            });
            await r.text();
            if (!r.ok) { status = "falhou"; erro = `HTTP ${r.status}`; }
          } catch (e: any) {
            status = "falhou";
            erro = e.message;
          }
        }

        const { error: historicoError } = await supabase.from("mensagens_enviadas").insert({
          clinic_id: c.clinic_id,
          campanha_id: c.id,
          cliente_id: alvo.id,
          canal: c.canal,
          destino,
          conteudo,
          status,
          erro,
        });
        if (historicoError) throw historicoError;

        if (status === "enviado") totais.enviadas++;
        else totais.erros++;
      }
    } catch (e: any) {
      console.error("Erro campanha", c.id, e);
      totais.erros++;
    }
  }

  return new Response(JSON.stringify(totais), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
