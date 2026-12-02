import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { format, isBefore, differenceInHours } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarCheck, Clock, XCircle, Tag, CheckCheck, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { refreshAppointmentData } from "@/lib/scheduling";

const CANCEL_REASONS = [
  "Não posso comparecer",
  "Quero remarcar",
  "Procedimento não é mais necessário",
  "Outro motivo",
];

export function MeusAgendamentos() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState("");
  const [confirmingPresence, setConfirmingPresence] = useState<string | null>(null);

  const { data: agendamentos, isLoading } = useQuery({
    queryKey: ["meus-agendamentos", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("agendamentos")
        .select("*, procedimentos(procedimento, especialidade, preco, nome_popular)")
        .eq("user_id", user.id)
        .order("data_horario", { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: descontoAtivo } = useQuery({
    queryKey: ["desconto-ativo", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("descontos_paciente" as any)
        .select("*")
        .eq("user_id", user.id)
        .eq("ativo", true)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      const d = (data as any[])?.[0];
      if (!d) return null;
      if (d.validade && new Date(d.validade) < new Date()) return null;
      return d;
    },
    enabled: !!user,
  });

  const getDiscountedPrice = (price: number) => {
    if (!descontoAtivo) return null;
    if (descontoAtivo.tipo === "percentual") {
      return price * (1 - descontoAtivo.valor / 100);
    }
    return Math.max(0, price - descontoAtivo.valor);
  };

  const openCancelDialog = (a: any) => {
    setCancelTarget(a);
    setCancelReason(CANCEL_REASONS[0]);
    setCancelCustomReason("");
    setCancelDialogOpen(true);
  };

  const handleCancelar = async () => {
    if (!cancelTarget || !user) return;
    const id = cancelTarget.id;
    const motivo = cancelReason === "Outro motivo" && cancelCustomReason.trim()
      ? cancelCustomReason.trim()
      : cancelReason;
    setCancellingId(id);
    setCancelDialogOpen(false);
    try {
      const { error } = await supabase
        .from("agendamentos")
        .update({ status: "cancelado", motivo_cancelamento: motivo } as any)
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
      toast.success("Agendamento cancelado com sucesso.");
      await refreshAppointmentData(queryClient);
    } catch (err: any) {
      toast.error(err.message || "Erro ao cancelar agendamento.");
    } finally {
      setCancellingId(null);
      setCancelTarget(null);
    }
  };

  const handleConfirmarPresenca = async (id: string) => {
    if (!user) return;
    setConfirmingPresence(id);
    try {
      const { error } = await supabase
        .from("agendamentos")
        .update({ status: "presenca_confirmada", presenca_confirmada_em: new Date().toISOString() } as any)
        .eq("id", id)
        .eq("user_id", user.id);
      if (error) throw error;
      toast.success("Presença confirmada!");
      await refreshAppointmentData(queryClient);
    } catch (err: any) {
      toast.error(err.message || "Erro ao confirmar presença.");
    } finally {
      setConfirmingPresence(null);
    }
  };

  const canCancel = (a: { status: string; data_horario: string }) =>
    a.status !== "cancelado" && a.status !== "presenca_confirmada" && !isBefore(new Date(a.data_horario), new Date());

  const canConfirmPresence = (a: { status: string; data_horario: string }) => {
    if (a.status !== "confirmado") return false;
    const appointmentDate = new Date(a.data_horario);
    if (isBefore(appointmentDate, new Date())) return false;
    return differenceInHours(appointmentDate, new Date()) <= 48;
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-card rounded-2xl border border-border/60 p-6 animate-pulse shadow-card">
            <div className="h-4 w-32 bg-muted rounded" />
            <div className="h-3 w-48 bg-muted rounded mt-3" />
          </div>
        ))}
      </div>
    );
  }

  if (!agendamentos?.length) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-14"
      >
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="w-14 h-14 rounded-2xl gradient-gold-subtle flex items-center justify-center mx-auto mb-4"
        >
          <CalendarCheck className="w-7 h-7 text-primary" />
        </motion.div>
        <h4 className="text-foreground font-display font-semibold text-base mb-1">Nenhum agendamento</h4>
        <p className="text-muted-foreground font-body text-sm max-w-xs mx-auto">
          Você ainda não tem consultas agendadas. Que tal agendar seu primeiro procedimento?
        </p>
        <div className="gold-line w-16 mx-auto mt-4" />
      </motion.div>
    );
  }

  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    pendente: { bg: "bg-accent", text: "text-accent-foreground", label: "Pendente" },
    confirmado: { bg: "bg-primary/10", text: "text-primary", label: "Confirmado" },
    cancelado: { bg: "bg-destructive/10", text: "text-destructive", label: "Cancelado" },
    presenca_confirmada: { bg: "bg-blue-500/10", text: "text-blue-600 dark:text-blue-400", label: "Presença Confirmada" },
    realizado: { bg: "bg-primary/10", text: "text-primary", label: "Realizado" },
    concluido: { bg: "bg-primary/10", text: "text-primary", label: "Realizado" },
    no_show: { bg: "bg-muted", text: "text-muted-foreground", label: "Faltou" },
  };

  return (
    <>
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {agendamentos.map((a, i) => {
            const status = statusConfig[a.status] || { bg: "", text: "", label: a.status };
            return (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ delay: i * 0.07, duration: 0.35 }}
                className="group bg-card rounded-2xl border border-border/60 p-5 shadow-card hover:shadow-elevated transition-shadow duration-500"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground font-body">
                      Procedimento
                    </span>
                    <h4 className="font-display font-semibold text-foreground mt-0.5 truncate">
                      {(a as any).procedimentos?.nome_popular || (a as any).procedimentos?.procedimento}
                    </h4>
                  </div>
                  <Badge className={`${status.bg} ${status.text} border-0 font-body text-[10px] uppercase tracking-wider px-3 py-1`}>
                    {a.status === "presenca_confirmada" && <ShieldCheck className="w-3 h-3 mr-1" />}
                    {status.label}
                  </Badge>
                </div>

                <div className="gold-line my-3 opacity-50" />

                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground font-body">
                      Data & Horário
                    </span>
                    <p className="text-sm text-foreground font-body flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-primary/60" />
                      {format(new Date(a.data_horario), "PPP 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  {(a as any).procedimentos?.preco && (() => {
                    const price = Number((a as any).procedimentos.preco);
                    const discounted = getDiscountedPrice(price);
                    return (
                      <div>
                        <span className="text-[10px] uppercase tracking-widest font-semibold text-muted-foreground font-body">
                          Valor
                        </span>
                        {discounted !== null ? (
                          <div className="mt-0.5">
                            <p className="text-[10px] text-muted-foreground line-through font-body">
                              R$ {price.toFixed(2).replace(".", ",")}
                            </p>
                            <p className="text-sm font-semibold text-primary font-body flex items-center gap-1">
                              R$ {discounted.toFixed(2).replace(".", ",")}
                              <Badge variant="outline" className="text-[8px] border-primary/40 text-primary px-1 py-0">
                                <Tag className="w-2 h-2 mr-0.5" />
                                {descontoAtivo?.tipo === "percentual" ? `${descontoAtivo.valor}%` : "Desc."}
                              </Badge>
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm font-semibold text-foreground font-body mt-0.5">
                            R$ {price.toFixed(2).replace(".", ",")}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Confirm Presence Button */}
                {canConfirmPresence(a) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-3 pt-3 border-t border-border/40"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs font-body border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                      disabled={confirmingPresence === a.id}
                      onClick={() => handleConfirmarPresenca(a.id)}
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      {confirmingPresence === a.id ? "Confirmando..." : "Confirmar presença"}
                    </Button>
                  </motion.div>
                )}

                {/* Cancel Button */}
                {canCancel(a) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className={`${canConfirmPresence(a) ? "mt-2" : "mt-3 pt-3 border-t border-border/40"}`}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5 text-xs font-body"
                      disabled={cancellingId === a.id}
                      onClick={() => openCancelDialog(a)}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {cancellingId === a.id ? "Cancelando..." : "Cancelar agendamento"}
                    </Button>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Cancel Reason Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="border-border/60 shadow-elevated max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Cancelar agendamento?</DialogTitle>
            <DialogDescription className="font-body">
              Por favor, nos diga o motivo do cancelamento de{" "}
              <strong>{cancelTarget?.procedimentos?.nome_popular || cancelTarget?.procedimentos?.procedimento}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <RadioGroup value={cancelReason} onValueChange={setCancelReason} className="space-y-2">
              {CANCEL_REASONS.map((reason) => (
                <div key={reason} className="flex items-center space-x-3 rounded-lg border border-border/50 p-3 hover:bg-muted/30 transition-colors">
                  <RadioGroupItem value={reason} id={reason} />
                  <Label htmlFor={reason} className="font-body text-sm cursor-pointer flex-1">{reason}</Label>
                </div>
              ))}
            </RadioGroup>
            {cancelReason === "Outro motivo" && (
              <Textarea
                placeholder="Descreva o motivo..."
                value={cancelCustomReason}
                onChange={(e) => setCancelCustomReason(e.target.value)}
                className="resize-none bg-accent/30 border-border/50 font-body text-sm"
                rows={2}
              />
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)} className="font-body">
              Voltar
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelar}
              className="font-body"
              disabled={cancelReason === "Outro motivo" && !cancelCustomReason.trim()}
            >
              Sim, cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}


