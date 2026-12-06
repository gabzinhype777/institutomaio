import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Send, User, MessageCircle, Star, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { matchesSpecialty, refreshAppointmentData, mergeSlotsWithOcupados } from "@/lib/scheduling";

interface AgendamentoFormProps {
  preSelectedProcedimento?: { id: number; nome: string; tipoAgendamento?: string } | null;
  /** Chamado depois que o agendamento ou a solicitação é salvo. */
  onAgendado?: () => void;
  /** Clínica do catálogo aberto: só os procedimentos dela aparecem. */
  clinicId?: string | null;
  /** false quando o teste da clínica acabou ou a assinatura está bloqueada. */
  aceitaAgendamento?: boolean;
  clinicName?: string;
}

const MENSAGEM_AGENDA_PAUSADA = "A agenda online desta clínica está pausada. Fale com a clínica para marcar.";

// Static fallback removed — slots now come from get_horarios_disponiveis RPC

const fieldAnimation = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.3, ease: "easeInOut" as const },
};

export function AgendamentoForm({ preSelectedProcedimento, onAgendado, clinicId, aceitaAgendamento = true, clinicName }: AgendamentoFormProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [date, setDate] = useState<Date>();
  const [horario, setHorario] = useState("");
  const [procedimentoId, setProcedimentoId] = useState<string>(
    preSelectedProcedimento ? String(preSelectedProcedimento.id) : ""
  );
  const [profissionalId, setProfissionalId] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [loading, setLoading] = useState(false);

  const { data: procedimentos } = useQuery({
    queryKey: ["procedimentos", clinicId ?? "todas"],
    queryFn: async () => {
      let consulta = supabase.from("procedimentos").select("*").eq("ativo", true);
      if (clinicId) consulta = consulta.eq("clinic_id", clinicId);
      const { data, error } = await consulta.order("especialidade");
      if (error) throw error;
      return data;
    },
  });

  const selectedProcedimento = useMemo(
    () => procedimentos?.find((p) => String(p.id) === procedimentoId),
    [procedimentos, procedimentoId]
  );

  const isAvaliacao = selectedProcedimento?.especialidade === "Avaliação";
  const modoSolicitacao = selectedProcedimento?.tipo_agendamento === "avaliacao" || selectedProcedimento?.tipo_agendamento === "orcamento";

  // Preferred professional query
  const { data: preferidoData } = useQuery({
    queryKey: ["profissional-preferido", user?.id, selectedProcedimento?.especialidade],
    queryFn: async () => {
      if (!user || !selectedProcedimento) return null;
      const { data, error } = await supabase.rpc("get_profissional_preferido", {
        _user_id: user.id,
        _especialidade: selectedProcedimento.especialidade,
      });
      if (error) throw error;
      return (data as any[])?.[0] ?? null;
    },
    enabled: !!user && !!selectedProcedimento && !isAvaliacao,
  });

  // Active discount query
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

  const discountedPrice = useMemo(() => {
    if (!selectedProcedimento || !descontoAtivo) return null;
    const price = selectedProcedimento.preco;
    if (descontoAtivo.tipo === "percentual") {
      return price * (1 - descontoAtivo.valor / 100);
    }
    return Math.max(0, price - descontoAtivo.valor);
  }, [selectedProcedimento, descontoAtivo]);

  const { data: profissionais } = useQuery({
    queryKey: ["profissionais", selectedProcedimento?.clinic_id, selectedProcedimento?.especialidade],
    queryFn: async () => {
      if (!selectedProcedimento) return [];
      const { data, error } = await supabase
        .from("profissionais")
        .select("*")
        .eq("clinic_id", selectedProcedimento.clinic_id)
        .eq("ativo", true);
      if (error) throw error;
      return data?.filter((prof) => matchesSpecialty(prof.especialidade, selectedProcedimento.especialidade)) ?? [];
    },
    enabled: !!selectedProcedimento,
  });

  // Auto-select preferred professional (after profissionais is declared)
  useEffect(() => {
    if (preferidoData?.profissional_id && !profissionalId && profissionais?.some(p => p.id === preferidoData.profissional_id)) {
      setProfissionalId(preferidoData.profissional_id);
    }
  }, [preferidoData, profissionais, profissionalId]);

  // Fetch working days for the selected professional
  const { data: diasTrabalho } = useQuery({
    queryKey: ["dias-trabalho", profissionalId],
    queryFn: async () => {
      if (!profissionalId) return [];
      const { data, error } = await supabase.rpc("get_dias_trabalho", {
        _profissional_id: profissionalId,
      });
      if (error) throw error;
      return (data as number[]) ?? [];
    },
    enabled: !!profissionalId,
  });

  // Fetch exception dates for the selected professional
  const { data: excecoes = [] } = useQuery({
    queryKey: ["excecoes-profissional-datas", profissionalId],
    queryFn: async () => {
      if (!profissionalId) return [];
      const { data, error } = await supabase.rpc("get_datas_bloqueadas" as any, { _profissional_id: profissionalId });
      if (error) throw error;
      return ((data as unknown as string[]) ?? []);
    },
    enabled: !!profissionalId,
  });

  // Default time slots for avaliação (no professional needed)
  const defaultAvaliacaoSlots = useMemo(() => {
    const slots: string[] = [];
    for (let h = 8; h < 18; h++) {
      slots.push(`${String(h).padStart(2, "0")}:00`);
      slots.push(`${String(h).padStart(2, "0")}:30`);
    }
    return slots;
  }, []);

  // Fetch available time slots from the RPC (already excludes occupied + breaks)
  const { data: horariosDisponiveis, isLoading: loadingSlots } = useQuery({
    queryKey: ["horarios-disponiveis", profissionalId, date?.toISOString(), selectedProcedimento?.duracao_minutos],
    queryFn: async () => {
      if (!profissionalId || !date || !selectedProcedimento) return [];
      const dateStr = format(date, "yyyy-MM-dd");
      const { data, error } = await supabase.rpc("get_horarios_disponiveis", {
        _profissional_id: profissionalId,
        _data: dateStr,
        _duracao_minutos: selectedProcedimento.duracao_minutos ?? 30,
      });
      if (error) throw error;
      return ((data as { horario: string }[]) ?? []).map(r => r.horario.slice(0, 5));
    },
    enabled: !!profissionalId && !!date && !!selectedProcedimento && !isAvaliacao,
  });

  // Booked intervals, shown struck-through in the time list
  const { data: horariosOcupados } = useQuery({
    queryKey: ["horarios-disponiveis", profissionalId, "ocupados", date?.toISOString()],
    queryFn: async () => {
      if (!profissionalId || !date) return [];
      const { data, error } = await supabase.rpc("get_horarios_ocupados", {
        _profissional_id: profissionalId,
        _data: format(date, "yyyy-MM-dd"),
      });
      if (error) throw error;
      return (data as { inicio: string; fim: string }[]) ?? [];
    },
    enabled: !!profissionalId && !!date && !isAvaliacao,
  });

  // Filter out past slots if date is today
  const availableSlots = useMemo(() => {
    const baseSlots = isAvaliacao ? defaultAvaliacaoSlots : (horariosDisponiveis ?? []);
    if (baseSlots.length === 0) return [];
    const now = new Date();
    const isToday = date?.toDateString() === now.toDateString();
    if (!isToday) return baseSlots;
    return baseSlots.filter(h => {
      const [hh, mm] = h.split(":").map(Number);
      return hh > now.getHours() || (hh === now.getHours() && mm > now.getMinutes());
    });
  }, [horariosDisponiveis, defaultAvaliacaoSlots, isAvaliacao, date]);

  const slotList = useMemo(
    () => mergeSlotsWithOcupados(availableSlots, horariosOcupados, d => format(d, "HH:mm")),
    [availableSlots, horariosOcupados],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return; // Prevent double-click
    if (!date || !horario || !procedimentoId || !user) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }
    if (!isAvaliacao && !profissionalId) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setLoading(true);
    try {
      const [h, m] = horario.split(":").map(Number);
      const dataHorario = new Date(date);
      dataHorario.setHours(h, m, 0, 0);

      let submitError: any = null;

      if (isAvaliacao) {
        // Direct insert for avaliação (no professional)
        const duracao = selectedProcedimento?.duracao_minutos ?? 30;
        const dataFim = new Date(dataHorario.getTime() + duracao * 60000);
        // Look up clinic_id from procedimento
        const { data: proc } = await supabase
          .from("procedimentos").select("clinic_id").eq("id", Number(procedimentoId)).single();
        if (!proc?.clinic_id) {
          submitError = new Error("Procedimento sem clínica");
        } else {
          const { error } = await supabase.from("agendamentos").insert({
            clinic_id: proc.clinic_id,
            user_id: user.id,
            procedimento_id: Number(procedimentoId),
            profissional_id: null,
            data_horario: dataHorario.toISOString(),
            data_horario_fim: dataFim.toISOString(),
            observacoes: observacoes || null,
          });
          submitError = error;
        }
      } else {
        // Use atomic RPC function for professional-based appointments
        const { error } = await supabase.rpc("agendar_consulta", {
          _user_id: user.id,
          _procedimento_id: Number(procedimentoId),
          _profissional_id: profissionalId,
          _data_horario: dataHorario.toISOString(),
          _observacoes: observacoes || null,
        });
        submitError = error;
      }

      const error = submitError;

      if (error) {
        // Teste vencido ou assinatura bloqueada (RPC ou regra do banco no insert direto)
        if (error.message?.includes("CLINICA_INDISPONIVEL") || error.message?.includes("row-level security")) {
          toast.error(MENSAGEM_AGENDA_PAUSADA);
          return;
        }
        // Handle conflict error from the RPC or exclusion constraint
        if (error.message?.includes("HORARIO_INDISPONIVEL") || error.message?.includes("no_overlap_profissional") || error.message?.includes("conflicting")) {
          toast.error("Este horário já foi reservado por outro paciente. Por favor, escolha outro horário.");
          // Refetch occupied slots to update UI
          await queryClient.invalidateQueries({ queryKey: ["horarios-disponiveis"] });
          setHorario("");
          return;
        }
        throw error;
      }

      const procNome = selectedProcedimento?.nome_popular || selectedProcedimento?.procedimento || "";
      const profNome = profissionais?.find(p => p.id === profissionalId)?.nome;
      const dataFormatada = format(dataHorario, "dd/MM 'às' HH:mm", { locale: ptBR });
      toast.success(modoSolicitacao ? "Solicitação enviada" : "Consulta marcada", {
        description: modoSolicitacao
          ? `${procNome}. A equipe confirma o horário com você.`
          : `${procNome}${profNome ? ` com ${profNome}` : ""}, ${dataFormatada}.`,
      });
      // Invalidate caches
      await refreshAppointmentData(queryClient);
      setDate(undefined);
      setHorario("");
      setProcedimentoId("");
      setProfissionalId("");
      setObservacoes("");
      onAgendado?.();
    } catch (error: any) {
      toast.error(error.message || "Erro ao agendar.");
    } finally {
      setLoading(false);
    }
  };

  const handleProcedimentoChange = (value: string) => {
    setProcedimentoId(value);
    setProfissionalId("");
    setHorario("");
    setDate(undefined);
  };

  const selectTriggerClass = "mt-1.5 h-12 rounded-xl text-[15px]";
  const labelClass = "text-sm font-medium text-foreground";

  if (!aceitaAgendamento) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-6 text-center sm:p-8">
        <h2 className="font-display text-[28px] leading-tight text-foreground">Agenda online pausada</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          {clinicName ? `${clinicName} não está recebendo agendamentos pelo app agora.` : MENSAGEM_AGENDA_PAUSADA}{" "}
          Fale com a clínica pelo telefone ou WhatsApp para marcar.
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={false}
      className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8"
    >
      {/* Header */}
      <div className="mb-7 text-center">
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <CalendarIcon className="h-6 w-6 text-primary" aria-hidden="true" />
        </div>
        <h3 className="font-display text-[30px] leading-tight text-foreground">
          {modoSolicitacao ? "Solicitação de consulta" : "Agendar consulta"}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {modoSolicitacao
            ? "Sua solicitação será analisada pela equipe."
            : "Escolha o procedimento, profissional e horário ideal"}
        </p>
      </div>

      {/* Stepper */}
      {(() => {
        const steps = isAvaliacao
          ? ["Procedimento", "Data", "Horário"]
          : ["Procedimento", "Profissional", "Data", "Horário"];
        let currentStep = 0;
        if (procedimentoId) currentStep = 1;
        if (!isAvaliacao && profissionalId) currentStep = 2;
        else if (isAvaliacao && date) currentStep = 2;
        if (!isAvaliacao && date) currentStep = 3;
        if (horario) currentStep = steps.length;
        return (
          <div className="flex items-center justify-center gap-1.5 mb-6">
            {steps.map((step, i) => (
              <div key={step} className="flex items-center gap-1.5">
                <div className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums transition-colors duration-300",
                  i < currentStep
                    ? "bg-primary text-primary-foreground"
                    : i === currentStep
                    ? "border-2 border-primary text-primary"
                    : "border border-border text-muted-foreground"
                )}>
                  {i + 1}
                </div>
                <span className={cn(
                  "text-[11px] font-medium hidden sm:inline",
                  i < currentStep ? "text-primary font-semibold" : "text-muted-foreground"
                )}>
                  {step}
                </span>
                {i < steps.length - 1 && (
                  <div className={cn(
                    "w-4 h-px transition-colors duration-300",
                    i < currentStep ? "bg-primary" : "bg-border"
                  )} />
                )}
              </div>
            ))}
          </div>
        );
      })()}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Procedimento */}
        <div>
          <Label className={labelClass}>Procedimento</Label>
          <Select value={procedimentoId} onValueChange={handleProcedimentoChange}>
            <SelectTrigger className={cn(selectTriggerClass, "h-auto min-h-10 py-2")}>
              <SelectValue placeholder="Selecione um procedimento">
                {selectedProcedimento && (
                  <div className="flex flex-col items-start gap-0.5 text-left">
                    <span className="text-sm leading-tight line-clamp-2">{(selectedProcedimento as any).nome_popular || selectedProcedimento.procedimento}</span>
                    <span className="text-xs text-muted-foreground">
                      R$ {selectedProcedimento.preco.toFixed(2).replace(".", ",")} · {selectedProcedimento.duracao_minutos}min
                    </span>
                  </div>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="max-h-72 w-[var(--radix-select-trigger-width)]">
              {(() => {
                const avaliacaoProcs = procedimentos?.filter(p => p.especialidade === 'Avaliação') ?? [];
                const otherProcs = procedimentos?.filter(p => p.especialidade !== 'Avaliação') ?? [];
                
                const grouped = otherProcs.reduce((acc, p) => {
                  if (!acc[p.especialidade]) acc[p.especialidade] = [];
                  acc[p.especialidade].push(p);
                  return acc;
                }, {} as Record<string, typeof procedimentos>);

                return (
                  <>
                    {avaliacaoProcs.length > 0 && (
                      <SelectGroup>
                        <SelectLabel className="text-xs font-semibold text-primary flex items-center gap-1.5">
                          ⭐ Comece por aqui
                        </SelectLabel>
                        {avaliacaoProcs.map((p) => (
                          <SelectItem key={p.id} value={String(p.id)} className="py-2.5 border-b border-border/30">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-sm leading-tight font-medium">{(p as any).nome_popular || p.procedimento}</span>
                              <span className="text-xs text-muted-foreground">
                                {p.preco > 0 ? `R$ ${p.preco.toFixed(2).replace(".", ",")}` : "Gratuita"} · {p.duracao_minutos}min
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {Object.entries(grouped).sort(([a], [b]) => {
                      const order = ["Harmonização facial","Prevenção","Dentística","Ortodontia","Periodontia","Prótese","Implantodontia","Cirurgia","Endodontia","Radiologia","Urgência","Testes e exames laboratoriais"];
                      const iA = order.indexOf(a), iB = order.indexOf(b);
                      return (iA === -1 ? 99 : iA) - (iB === -1 ? 99 : iB);
                    }).map(([esp, procs]) => (
                      <SelectGroup key={esp}>
                        <SelectLabel className="text-xs font-semibold text-muted-foreground">
                          {esp}
                        </SelectLabel>
                        {procs!.map((p) => (
                          <SelectItem key={p.id} value={String(p.id)} className="py-2.5">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-sm leading-tight">{(p as any).nome_popular || p.procedimento}</span>
                              <span className="text-xs text-muted-foreground">
                                R$ {p.preco.toFixed(2).replace(".", ",")} · {p.duracao_minutos}min
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </>
                );
              })()}
            </SelectContent>
          </Select>
          {descontoAtivo && selectedProcedimento && discountedPrice !== null && (
            <div className="mt-2 flex items-center gap-2 text-xs">
              <Badge variant="outline" className="border-primary/40 text-primary gap-1 text-[10px]">
                <Tag className="w-3 h-3" />
                {descontoAtivo.tipo === "percentual" ? `${descontoAtivo.valor}% OFF` : `- R$ ${Number(descontoAtivo.valor).toFixed(2).replace(".", ",")}`}
              </Badge>
              <span className="text-muted-foreground line-through">R$ {selectedProcedimento.preco.toFixed(2).replace(".", ",")}</span>
              <span className="font-semibold text-primary">R$ {discountedPrice.toFixed(2).replace(".", ",")}</span>
            </div>
          )}
        </div>

        {/* Profissional (skip for Avaliação) */}
        <AnimatePresence mode="wait">
          {procedimentoId && !isAvaliacao && (
            <motion.div key="profissional" {...fieldAnimation}>
              <Label className={labelClass}>Profissional</Label>
              <Select value={profissionalId} onValueChange={(v) => { setProfissionalId(v); setHorario(""); }}>
                <SelectTrigger className={selectTriggerClass}>
                  <SelectValue placeholder="Selecione um profissional" />
                </SelectTrigger>
                <SelectContent>
                  {profissionais && profissionais.length > 0 ? (
                    profissionais.map((prof) => (
                      <SelectItem key={prof.id} value={prof.id}>
                        <span className="flex items-center gap-2">
                          <User className="w-3 h-3" /> {prof.nome}
                          {preferidoData?.profissional_id === prof.id && (
                            <Badge variant="outline" className="text-[9px] border-primary/40 text-primary gap-0.5 px-1.5 py-0">
                              <Star className="w-2.5 h-2.5" /> Você já agendou com este profissional
                            </Badge>
                          )}
                        </span>
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      Nenhum profissional disponível
                    </div>
                  )}
                </SelectContent>
              </Select>
              {preferidoData?.profissional_id === profissionalId && profissionalId && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-primary">
                  <Star className="w-3 h-3" /> Profissional do seu último atendimento ({preferidoData.total_atendimentos}x)
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Data */}
        <AnimatePresence mode="wait">
          {(profissionalId || isAvaliacao) && procedimentoId && (
            <motion.div key="data" {...fieldAnimation}>
              <Label className={labelClass}>Data</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn("mt-1.5 h-12 w-full justify-start rounded-xl text-left text-[15px] font-normal", !date && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP", { locale: ptBR }) : "Selecione uma data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => { setDate(d); setHorario(""); }}
                    disabled={(d) => {
                      if (d < new Date(new Date().setHours(0,0,0,0))) return true;
                      // Check exception dates
                      const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
                      if (excecoes.includes(dateStr)) return true;
                      if (!diasTrabalho || diasTrabalho.length === 0) return d.getDay() === 0;
                      return !diasTrabalho.includes(d.getDay());
                    }}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Horário */}
        <AnimatePresence mode="wait">
          {date && (profissionalId || isAvaliacao) && (
            <motion.div key="horario" {...fieldAnimation}>
              <div className="flex items-baseline justify-between gap-3">
                <Label id="horario-label" className={labelClass}>Horário</Label>
                {selectedProcedimento && (
                  <span className="text-xs text-muted-foreground">
                    Duração: {(selectedProcedimento as any).duracao_minutos ?? 30} min
                  </span>
                )}
              </div>
              {loadingSlots ? (
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-busy="true">
                  <span className="sr-only" role="status">Carregando horários…</span>
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="h-11 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
                  ))}
                </div>
              ) : availableSlots.length === 0 ? (
                <p className="mt-2 rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
                  Nenhum horário disponível nesta data. Escolha outro dia.
                </p>
              ) : (
                <div role="radiogroup" aria-labelledby="horario-label" className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slotList.map(({ h, ocupado }) => {
                    const selecionado = horario === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        role="radio"
                        aria-checked={selecionado}
                        aria-label={ocupado ? `${h}, ocupado` : h}
                        disabled={ocupado}
                        onClick={() => setHorario(h)}
                        className={cn(
                          "relative flex h-11 flex-col items-center justify-center rounded-xl border text-[15px] font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          selecionado
                            ? "border-primary bg-primary text-primary-foreground"
                            : ocupado
                            ? "cursor-not-allowed border-dashed border-border bg-muted/50 text-muted-foreground"
                            : "border-border bg-card text-foreground hover:border-primary/50",
                        )}
                      >
                        <span className={ocupado ? "line-through decoration-destructive/70 decoration-2" : undefined}>{h}</span>
                        {ocupado && <span className="text-[10px] font-medium leading-none text-destructive">Ocupado</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Observações */}
        <div>
          <Label className={labelClass}>Observações (opcional)</Label>
          <Textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            placeholder="Alguma informação adicional..."
            className="mt-1.5 resize-none rounded-xl text-[15px]"
            rows={3}
          />
        </div>

        {/* Submit */}
        <div className="border-t border-border pt-5">
          <Button type="submit" size="lg" className="w-full" disabled={loading || !horario}>
            <Send className="h-4 w-4" aria-hidden="true" />
            {loading ? "Agendando…" : modoSolicitacao ? "Enviar solicitação" : "Confirmar agendamento"}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}


