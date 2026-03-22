import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export function useUserRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRole(null);
      setLoading(false);
      return;
    }

    supabase.rpc("get_user_role", { _user_id: user.id }).then(({ data }) => {
      setRole(data ?? null);
      setLoading(false);
    });
  }, [user]);

  const isAdmin = role === "admin";
  return { role, isAdmin, loading };
}


