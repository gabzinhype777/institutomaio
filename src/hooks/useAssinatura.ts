import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type SituacaoAssinatura = "teste" | "ativa" | "atrasada" | "bloqueada";

export interface Plano {
  id: "basic" | "pro" | "enterprise";
  nome: string;
  descricao: string;
  preco_mensal_centavos: number;
  preco_anual_centavos: number;
  implantacao_centavos: number;
  limite_profissionais: number | null;
  limite_unidades: number | null;
  respostas_ia_mes: number;
  recursos: string[];
  destaque: boolean;
}

/** Planos à venda, na ordem da página de preços. Leitura pública. */
export function usePlanos() {
  return useQuery({
    queryKey: ["planos"],
    queryFn: async (): Promise<Plano[]> => {
      const { data, error } = await supabase
        .from("planos")
        .select("id, nome, descricao, preco_mensal_centavos, preco_anual_centavos, implantacao_centavos, limite_profissionais, limite_unidades, respostas_ia_mes, recursos, destaque")
        .order("ordem");
      if (error) throw error;
      return (data ?? []) as Plano[];
    },
    staleTime: 10 * 60_000,
  });
}

/** Situação da assinatura da clínica (só a equipe da clínica consegue ler). */
export function useAssinatura(clinicId?: string | null) {
  return useQuery({
    queryKey: ["assinatura", clinicId],
    enabled: !!clinicId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("assinatura_da_clinica", { _clinic_id: clinicId! });
      if (error) throw error;
      const linha = data?.[0];
      if (!linha) return null;
      return { ...linha, situacao: linha.situacao as SituacaoAssinatura };
    },
    staleTime: 60_000,
  });
}

/** Cobranças da clínica, da mais nova para a mais antiga. */
export function usePagamentos(clinicId?: string | null) {
  return useQuery({
    queryKey: ["pagamentos", clinicId],
    enabled: !!clinicId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pagamentos")
        .select("id, descricao, valor_centavos, status, forma, vencimento, pago_em, link_pagamento")
        .eq("clinic_id", clinicId!)
        .order("criado_em", { ascending: false })
        .limit(24);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Dias inteiros que faltam até a data (0 quando já passou). */
export function diasAte(iso: string | null | undefined, agora = new Date()): number {
  if (!iso) return 0;
  const diff = new Date(iso).getTime() - agora.getTime();
  return diff <= 0 ? 0 : Math.ceil(diff / 86_400_000);
}

/** "R$ 297" ou "R$ 1.295,50": centavos só aparecem quando existem. */
export function formatCentavos(centavos: number): string {
  const reais = centavos / 100;
  return reais.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Number.isInteger(reais) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** Desconto do plano anual em relação a 12 mensalidades, em pontos percentuais inteiros. */
export function descontoAnual(plano: Pick<Plano, "preco_mensal_centavos" | "preco_anual_centavos">): number {
  const cheio = plano.preco_mensal_centavos * 12;
  if (!cheio) return 0;
  return Math.round((1 - plano.preco_anual_centavos / cheio) * 100);
}
