import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ClinicaPublica {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  primary_color: string | null;
  specialty: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  /** false quando o teste acabou ou a assinatura está bloqueada: a agenda online fica pausada. */
  aceita_agendamento: boolean;
  assistente_ia: boolean;
}

export const CHAVE_ULTIMA_CLINICA = "lotada-ultima-clinica";

async function buscar(slug: string | null): Promise<ClinicaPublica | null> {
  const { data, error } = await supabase.rpc("clinica_publica", slug ? { _slug: slug } : {});
  if (error) throw error;
  return (data?.[0] as ClinicaPublica | undefined) ?? null;
}

/**
 * Clínica cujo catálogo o paciente está vendo.
 * Ordem: endereço da página (/c/:slug), última clínica visitada neste aparelho, primeira clínica ativa.
 */
export function useClinicaPublica(slug?: string) {
  const doEndereco = slug?.trim().toLowerCase() || null;
  const lembrada = typeof window !== "undefined" ? localStorage.getItem(CHAVE_ULTIMA_CLINICA) : null;
  const alvo = doEndereco ?? lembrada;

  const query = useQuery({
    queryKey: ["clinica-publica", alvo],
    queryFn: async () => {
      const clinica = await buscar(alvo);
      // Clínica lembrada que saiu do ar: volta para a padrão em vez de mostrar erro.
      if (!clinica && !doEndereco && lembrada) {
        localStorage.removeItem(CHAVE_ULTIMA_CLINICA);
        return buscar(null);
      }
      return clinica;
    },
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (doEndereco && query.data?.slug) localStorage.setItem(CHAVE_ULTIMA_CLINICA, query.data.slug);
  }, [doEndereco, query.data?.slug]);

  return {
    clinica: query.data ?? null,
    carregando: query.isLoading,
    naoEncontrada: !!doEndereco && query.isSuccess && !query.data,
  };
}
