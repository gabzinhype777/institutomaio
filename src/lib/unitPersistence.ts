import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type UnitPayload = Database["public"]["Tables"]["unidades"]["Insert"];

export async function saveUnit(payload: UnitPayload, editId?: string) {
  const result = editId
    ? await supabase.from("unidades").update(payload).eq("id", editId).select("id").single()
    : await supabase.from("unidades").insert(payload).select("id").single();
  if (result.error) throw result.error;
  if (!result.data) throw new Error("Não foi possível confirmar a unidade salva");
  if (payload.principal) {
    const { error } = await supabase.from("unidades").update({ principal: false })
      .eq("clinic_id", payload.clinic_id).neq("id", result.data.id);
    if (error) throw new Error(`Unidade salva, mas não foi possível ajustar a unidade principal: ${error.message}`);
  }
  return result.data.id;
}