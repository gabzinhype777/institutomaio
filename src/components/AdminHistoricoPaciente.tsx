import { useQuery } from "@tanstack/react-query";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CalendarCheck, Clock, User } from "lucide-react";

interface AdminHistoricoPacienteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  fullName: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pendente: { label: "Pendente", color: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/30" },
  confirmado: { label: "Confirmado", color: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" },
  cancelado: { label: "Cancelado", color: "bg-destructive/20 text-destructive border-destructive/30" },
  presenca_confirmada: { label: "Presença Confirmada", color: "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30" },
  realizado: { label: "Realizado", color: "bg-primary/20 text-primary border-primary/30" },
  concluido: { label: "Realizado", color: "bg-primary/20 text-primary border-primary/30" },
  no_show: { label: "Faltou", color: "bg-muted text-muted-foreground border-border" },
};

export function AdminHistoricoPaciente({ open, onOpenChange, userId, fullName }: AdminHistoricoPacienteProps) {
  const { clinic } = useActiveClinic();
  const { data: historico = [], isLoading } = useQuery({
    queryKey: ["historico-paciente", clinic?.id, userId],
    queryFn: async () => {
      if (!clinic) return [];
      const { data, error } = await supabase
        .from("agendamentos")
        .select("*, procedimentos(procedimento, nome_popular), profissionais(nome)")
        .eq("user_id", userId)
        .eq("clinic_id", clinic.id)
        .order("data_horario", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: open && !!userId && !!clinic,
  });

  const realizados = historico.filter(a => ["concluido", "realizado"].includes(a.status));
  const ultimaVisita = realizados[0]?.data_horario;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Histórico do Paciente
          </SheetTitle>
          <SheetDescription className="font-body">{fullName}</SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
              <p className="text-2xl font-display font-bold text-foreground">{realizados.length}</p>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-body mt-1">Consultas realizadas</p>
            </div>
            <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-center">
              <p className="text-sm font-display font-bold text-foreground">
                {ultimaVisita ? format(new Date(ultimaVisita), "dd/MM/yyyy") : "—"}
              </p>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-body mt-1">Última visita</p>
            </div>
          </div>

          {/* List */}
          <ScrollArea className="h-[calc(100vh-280px)]">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : historico.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground font-body">
                Nenhum agendamento encontrado.
              </div>
            ) : (
              <div className="space-y-2 pr-2">
                {historico.map((a: any) => {
                  const sc = statusConfig[a.status] || statusConfig.pendente;
                  return (
                    <div key={a.id} className="rounded-xl border border-border/50 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground font-body truncate">
                          {a.procedimentos?.nome_popular || a.procedimentos?.procedimento || "—"}
                        </span>
                        <Badge variant="outline" className={`${sc.color} text-[10px] shrink-0`}>{sc.label}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground font-body">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(a.data_horario), "dd/MM/yyyy HH:mm")}
                        </span>
                        {a.profissionais?.nome && (
                          <span className="flex items-center gap-1">
                            <CalendarCheck className="w-3 h-3" />
                            {a.profissionais.nome}
                          </span>
                        )}
                      </div>
                      {a.status === "cancelado" && a.motivo_cancelamento && (
                        <p className="text-[11px] text-destructive/80 font-body">
                          Motivo: {a.motivo_cancelamento}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  );
}


