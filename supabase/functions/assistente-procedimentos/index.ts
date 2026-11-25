// Assistente: o paciente descreve o que quer e a IA indica procedimentos do catálogo ativo.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { generateResponse, GatewayError } from "npm:@lovable.dev/ai-gateway";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const body = await req.json().catch(() => null);
  const texto = typeof body?.texto === "string" ? body.texto.trim() : "";
  if (texto.length < 3 || texto.length > 500) return json({ error: "Descreva o que você procura (3 a 500 caracteres)." }, 400);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: procs, error } = await supabase
    .from("procedimentos").select("id, procedimento, nome_popular, especialidade, descricao").eq("ativo", true);
  if (error) return json({ error: "Não foi possível ler o catálogo." }, 500);

  const catalogo = (procs ?? []).filter((p: any) => p.especialidade !== "Outros")
    .map((p: any) => `${p.id} | ${p.nome_popular || p.procedimento} | ${p.especialidade} | ${p.descricao ?? ""}`).join("\n");

  try {
    const r: any = await generateResponse({
      model: "openai/gpt-6.1-sol",
      reasoning: { effort: "low" },
      instructions:
        "Você ajuda pacientes de uma clínica de odontologia e estética a encontrar procedimentos. Indique de 1 a 3 procedimentos SOMENTE do catálogo fornecido, usando os IDs exatos. Não faça diagnóstico nem invente procedimentos, preços ou promessas. Se nada servir, retorne lista vazia e sugira uma avaliação. Responda em português, com frases curtas.",
      input: `Catálogo (id | nome | categoria | descrição):\n${catalogo}\n\nPaciente: ${texto}`,
      text: { format: { type: "json_schema", name: "sugestoes", strict: true, schema: {
        type: "object", additionalProperties: false, required: ["mensagem", "sugestoes"],
        properties: {
          mensagem: { type: "string" },
          sugestoes: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "motivo"],
            properties: { id: { type: "integer" }, motivo: { type: "string" } } } },
        } } } },
    });
    const out = (r.output ?? []).flatMap((o: any) => o.content ?? []).find((c: any) => c.type === "output_text")?.text ?? "{}";
    const parsed = JSON.parse(out);
    const ids = new Set((procs ?? []).map((p: any) => p.id));
    parsed.sugestoes = (parsed.sugestoes ?? []).filter((s: any) => ids.has(s.id)).slice(0, 3);
    return json(parsed);
  } catch (e) {
    console.error(e);
    if (e instanceof GatewayError && e.httpStatus === 429) return json({ error: "Muitas perguntas agora. Tente em instantes." }, 429);
    if (e instanceof GatewayError && e.httpStatus === 402) return json({ error: "Assistente indisponível no momento." }, 402);
    return json({ error: "Não foi possível consultar o assistente." }, 500);
  }
});
