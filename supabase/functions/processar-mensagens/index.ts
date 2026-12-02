// No delivery provider is configured for this queue yet. Never simulate delivery.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  return new Response(JSON.stringify({
    ok: false,
    code: "PROVEDOR_NAO_CONFIGURADO",
    error: "Envio automático ainda não conectado a um provedor de WhatsApp, e-mail ou SMS. As mensagens permanecem na fila; nenhuma foi enviada.",
    enviadas: 0,
  }), {
    status: 503,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});