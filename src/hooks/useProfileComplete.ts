import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export function useProfileComplete() {
  const { user, loading: authLoading } = useAuth();

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["profile-complete", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("cpf, birth_date, gender, phone")
        .eq("id", user!.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const isComplete =
    !!profile?.cpf &&
    !!profile?.birth_date &&
    !!profile?.gender &&
    !!profile?.phone;

  return {
    isComplete,
    loading: authLoading || profileLoading,
    profile,
  };
}


