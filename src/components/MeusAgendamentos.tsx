import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { format, isBefore, differenceInHours } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarCheck, CalendarPlus, Clock, Download, RotateCcw, XCircle, Tag, CheckCheck, ShieldCheck } from "lucide-react";
import { arquivoIcs, baixarIcs, linkGoogleAgenda } from "@/lib/calendario";
import { eventoDaConsulta } from "@/components/ProximaConsulta";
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
import { formatPreco } from "@/lib/format";
import { categoryTheme } from "@/lib/categoryTheme";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { refreshAppointmentData } from "@/lib/scheduling";

const CANCEL_REASONS = [
  "Não posso comparecer",
  "Quero remarcar",
  "Procedimento não é mais necessário",
  "Outro motivo",
];

interface MeusAgendamentosProps {
  /** Repetir um procedimento já feito: abre a tela de agendar com ele escolhido. */
  onAgendarDeNovo?: (procedimentoId: number, nome: string, tipoAgendamento?: string) => void;
  /** Nome da clínica no título do evento de agenda. */
  clinicName?: string;
}

export function MeusAgendamentos({ onAgendarDeNovo, clinicName }: MeusAgendamentosProps = {}) {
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
        .select("*, procedimentos(procedimento, especialidade, preco, nome_popular, tipo_agendamento)")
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
          <div key={i} className="bg-card rounded-2xl border border-border/60 p-6 animate-pulse">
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
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <CalendarCheck className="h-6 w-6 text-primary" aria-hidden="true" />
        </div>
        <h4 className="mb-1 font-display text-xl text-foreground">Nenhum agendamento ainda</h4>
        <p className="mx-auto max-w-xs text-sm text-muted-foreground">
          Escolha um procedimento no catálogo e marque o primeiro horário.
        </p>
      </motion.div>
    );
  }

  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    pendente: { bg: "bg-peach", text: "text-peach-foreground", label: "Pendente" },
    confirmado: { bg: "bg-mint", text: "text-mint-foreground", label: "Confirmado" },
    cancelado: { bg: "bg-destructive/10", text: "text-destructive", label: "Cancelado" },
    presenca_confirmada: { bg: "bg-[hsl(var(--cat-3))]", text: "text-[hsl(var(--cat-3-fg))]", label: "Presença confirmada" },
    realizado: { bg: "bg-deep", text: "text-deep-foreground", label: "Realizado" },
    concluido: { bg: "bg-deep", text: "text-deep-foreground", label: "Realizado" },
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
                transition={{ delay: Math.min(i, 4) * 0.03, duration: 0.24 }}
                className={`rounded-2xl border border-border bg-card p-4 sm:p-5 ${a.status === "cancelado" ? "opacity-70" : ""}`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className="shape-arch w-14 shrink-0 pb-2 pt-3 text-center"
                    style={categoryTheme((a as any).procedimentos?.especialidade).style}
                    aria-hidden="true"
                  >
                    <p className="text-[11px] font-semibold capitalize leading-none opacity-80">
                      {format(new Date(a.data_horario), "MMM", { locale: ptBR }).replace(".", "")}
                    </p>
                    <p className="mt-1 font-body text-[24px] font-semibold leading-none tracking-tight tabular-nums">
                      {format(new Date(a.data_horario), "dd")}
                    </p>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="min-w-0 truncate font-display text-[19px] leading-snug text-foreground">
                        {(a as any).procedimentos?.nome_popular || (a as any).procedimentos?.procedimento}
                      </h4>
                      <span className={`${status.bg} ${status.text} inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium`}>
                        {a.status === "presenca_confirmada" && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
                        {status.label}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <p className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="first-letter:uppercase">
                          {format(new Date(a.data_horario), "EEEE, d 'de' MMMM 'às' HH:mm", { locale: ptBR })}
                        </span>
                      </p>
                      {Number((a as any).procedimentos?.preco) > 0 && (() => {
                        const price = Number((a as any).procedimentos.preco);
                        const discounted = getDiscountedPrice(price);
                        return discounted !== null ? (
                          <p className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground line-through">
                              {formatPreco(price)}
                            </span>
                            <span className="font-semibold text-primary">
                              {formatPreco(discounted)}
                            </span>
                            <Badge variant="outline" className="border-primary/40 px-1.5 py-0 text-[10px] text-primary">
                              <Tag className="h-2.5 w-2.5" aria-hidden="true" />
                              {descontoAtivo?.tipo === "percentual" ? `${descontoAtivo.valor}%` : "Desc."}
                            </Badge>
                          </p>
                        ) : (
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatPreco(price)}
                          </p>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Próxima: levar para a agenda do celular. Passada: marcar de novo. */}
                {(() => {
                  const futura = a.status !== "cancelado" && !isBefore(new Date(a.data_horario), new Date());
                  const proc = (a as any).procedimentos;
                  if (futura) {
                    const evento = eventoDaConsulta(a as any, clinicName);
                    return (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                        <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                          <a href={linkGoogleAgenda(evento)} target="_blank" rel="noopener noreferrer">
                            <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            Google Agenda
                          </a>
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => baixarIcs("consulta.ics", arquivoIcs(evento))}>
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          iPhone e Outlook
                        </Button>
                      </div>
                    );
                  }
                  if (onAgendarDeNovo && proc && a.procedimento_id) {
                    return (
                      <div className="mt-4 border-t border-border pt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-xs"
                          onClick={() => onAgendarDeNovo(a.procedimento_id, proc.nome_popular || proc.procedimento, proc.tipo_agendamento ?? undefined)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Agendar de novo
                        </Button>
                      </div>
                    );
                  }
                  return null;
                })()}

                {/* Confirm Presence Button */}
                {canConfirmPresence(a) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-4 border-t border-border pt-3"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 border-primary/40 text-xs text-primary hover:bg-primary/5 hover:text-primary"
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
                    className={`${canConfirmPresence(a) ? "mt-2" : "mt-4 border-t border-border pt-3"}`}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      className="-ml-2 gap-1.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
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
                className="resize-none rounded-xl text-sm"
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


