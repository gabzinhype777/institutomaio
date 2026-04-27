import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const email = "teste@institutomaio.com";
    const password = "Maio@2026";

    // Try to create
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Admin Teste" },
    });

    let userId = created?.user?.id;

    if (createErr && !createErr.message.toLowerCase().includes("already")) {
      throw createErr;
    }

    if (!userId) {
      // Already exists — find it
      const { data: list } = await admin.auth.admin.listUsers();
      const found = list?.users.find((u) => u.email === email);
      if (!found) throw new Error("Usuário não encontrado após criação");
      userId = found.id;
      // Reset password
      await admin.auth.admin.updateUserById(userId, { password });
    }

    // Promote to admin in profiles
    await admin.from("profiles").update({ role: "admin", full_name: "Admin Teste" }).eq("id", userId);

    // Link to first clinic as owner if exists
    const { data: clinic } = await admin.from("clinics").select("id").limit(1).maybeSingle();
    if (clinic) {
      await admin.from("clinic_members").upsert(
        { clinic_id: clinic.id, user_id: userId, role: "owner" },
        { onConflict: "clinic_id,user_id" }
      );
      await admin.from("profiles").update({ clinic_id: clinic.id }).eq("id", userId);
    }

    return new Response(
      JSON.stringify({ success: true, email, password, user_id: userId, clinic_id: clinic?.id ?? null }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
