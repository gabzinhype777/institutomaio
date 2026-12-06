// Desativada por segurança (dez/2026).
// Esta função era pública e criava/promovia a dona da clínica uma conta de teste com senha
// conhecida, devolvendo a senha na resposta. Para criar contas de equipe, use o painel do
// Supabase (Authentication > Users) e o vínculo em clinic_members.
Deno.serve(() =>
  new Response(JSON.stringify({ error: "Função desativada." }), {
    status: 410,
    headers: { "Content-Type": "application/json" },
  })
);
