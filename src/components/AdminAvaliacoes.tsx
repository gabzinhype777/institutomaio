import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export function AdminAvaliacoes() {
  const { clinic } = useActiveClinic();

  const { data: avaliacoes = [] } = useQuery({
    queryKey: ["avaliacoes", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("avaliacoes" as any)
        .select("*, clientes_clinica(nome)")
        .eq("clinic_id", clinic!.id)
        .order("respondido_em", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  const stats = {
    total: avaliacoes.length,
    media: avaliacoes.length ? (avaliacoes.reduce((s, a) => s + a.nota, 0) / avaliacoes.length).toFixed(1) : "0",
    nps: avaliacoes.filter((a) => a.nps != null).length
      ? Math.round(
          ((avaliacoes.filter((a) => a.nps >= 9).length - avaliacoes.filter((a) => a.nps <= 6).length) /
            avaliacoes.filter((a) => a.nps != null).length) *
            100
        )
      : 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[30px] leading-tight font-display">Avaliações & NPS</h2>
        <p className="text-sm text-muted-foreground">Feedback dos clientes pós-atendimento</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Total</p><p className="text-2xl font-semibold">{stats.total}</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">Nota média</p><p className="text-2xl font-semibold text-primary flex items-center justify-center gap-1">{stats.media} <Star className="w-4 h-4 fill-current" /></p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-xs text-muted-foreground">NPS</p><p className="text-2xl font-semibold">{stats.nps}</p></CardContent></Card>
      </div>

      <div className="space-y-2">
        {avaliacoes.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhuma avaliação ainda</CardContent></Card>
        ) : avaliacoes.map((a) => (
          <Card key={a.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-sm">{a.clientes_clinica?.nome ?? "Anônimo"}</p>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3.5 h-3.5 ${i < a.nota ? "text-primary fill-current" : "text-muted-foreground/30"}`} />
                  ))}
                </div>
              </div>
              {a.comentario && <p className="text-sm text-muted-foreground">{a.comentario}</p>}
              <p className="text-xs text-muted-foreground mt-2">{format(new Date(a.respondido_em), "dd 'de' MMM 'às' HH:mm", { locale: ptBR })}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
