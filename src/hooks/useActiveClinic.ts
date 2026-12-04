import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface ActiveClinic {
  id: string;
  name: string;
  slug: string;
  vertical: string;
  primary_color: string | null;
  logo_url: string | null;
  specialty: string | null;
  termo_cliente: string;
  termo_servico: string;
  termo_profissional: string;
  plan: string;
  trial_ends_at: string | null;
  onboarding_completo: boolean;
  role: "owner" | "admin" | "professional" | "reception";
}

/**
 * Returns the active clinic for the current user (first membership).
 * In Phase 4 we'll add a clinic switcher; for now we pick the first one.
 */
export function useActiveClinic() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["active-clinic", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<ActiveClinic | null> => {
      if (!user) return null;

      const { data: members, error: mErr } = await supabase
        .from("clinic_members")
        .select("role, clinic_id, clinics(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1);

      if (mErr) throw mErr;
      const m = members?.[0];
      if (!m || !m.clinics) return null;
      const c: any = m.clinics;
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        vertical: c.vertical,
        primary_color: c.primary_color,
        logo_url: c.logo_url,
        specialty: c.specialty ?? null,
        termo_cliente: c.termo_cliente,
        termo_servico: c.termo_servico,
        termo_profissional: c.termo_profissional,
        plan: c.plan,
        trial_ends_at: c.trial_ends_at,
        onboarding_completo: c.onboarding_completo,
        role: m.role as ActiveClinic["role"],
      };
    },
    staleTime: 60_000,
  });

  return {
    clinic: query.data ?? null,
    loading: query.isLoading,
    isAdmin: query.data?.role === "owner" || query.data?.role === "admin",
    isOwner: query.data?.role === "owner",
    refetch: query.refetch,
  };
}
