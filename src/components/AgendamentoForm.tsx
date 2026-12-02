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
import { CalendarIcon, Clock, Send, User, MessageCircle, Star, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { matchesSpecialty, refreshAppointmentData } from "@/lib/scheduling";

interface AgendamentoFormProps {
  preSelectedProcedimento?: { id: number; nome: string; tipoAgendamento?: string } | null;
}

// Static fallback removed — slots now come from get_horarios_disponiveis RPC

const fieldAnimation = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.3, ease: "easeInOut" as const },
};

export function AgendamentoForm({ preSelectedProcedimento }: AgendamentoFormProps) {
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
    queryKey: ["procedimentos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("procedimentos").select("*").eq("ativo", true).order("especialidade");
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

  // Merge free slots with booked half-hours so taken times stay visible
  const slotList = useMemo(() => {
    const list = availableSlots.map(h => ({ h, ocupado: false }));
    if (!date || !horariosOcupados?.length || availableSlots.length === 0) return list;
    const free = new Set(availableSlots);
    const min = availableSlots[0], max = availableSlots[availableSlots.length - 1];
    for (const o of horariosOcupados) {
      const ini = new Date(o.inicio), fim = new Date(o.fim);
      const t = new Date(ini);
      t.setMinutes(t.getMinutes() < 30 ? 0 : 30, 0, 0);
      while (t < fim) {
        const h = format(t, "HH:mm");
        if (!free.has(h) && h >= min && h <= max && !list.some(s => s.h === h)) list.push({ h, ocupado: true });
        t.setMinutes(t.getMinutes() + 30);
      }
    }
    return list.sort((a, b) => a.h.localeCompare(b.h));
  }, [availableSlots, horariosOcupados, date]);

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
      toast.success(modoSolicitacao ? "Solicitação enviada!" : "Agendamento confirmado!", {
        description: modoSolicitacao
          ? `${procNome} — aguarde confirmação da equipe`
          : `${procNome}${profNome ? ` com ${profNome}` : ""} — ${dataFormatada}`,
      });
      // Invalidate caches
      await refreshAppointmentData(queryClient);
      setDate(undefined);
      setHorario("");
      setProcedimentoId("");
      setProfissionalId("");
      setObservacoes("");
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

  const selectTriggerClass = "mt-1.5 bg-accent/30 border-border/50 focus:ring-primary/30 focus:border-primary/50 transition-all duration-300";
  const labelClass = "text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card rounded-2xl border border-border/60 p-8 shadow-card max-w-lg mx-auto"
    >
      {/* Header */}
      <div className="text-center mb-8">
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="inline-flex items-center justify-center w-14 h-14 rounded-full gradient-gold mb-4 shadow-gold"
        >
          <CalendarIcon className="w-7 h-7 text-primary-foreground" />
        </motion.div>
        <h3 className="text-2xl font-display font-semibold text-foreground tracking-wide">
          {modoSolicitacao ? "Solicitação de Consulta" : "Agendar Consulta"}
        </h3>
        <div className="gold-line mx-auto mt-3 max-w-[60px]" />
        <p className="text-muted-foreground mt-3 font-body text-sm">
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
                  "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-body font-semibold transition-all duration-300",
                  i < currentStep
                    ? "gradient-gold text-primary-foreground shadow-gold"
                    : i === currentStep
                    ? "border-2 border-primary text-primary"
                    : "border border-border text-muted-foreground"
                )}>
                  {i + 1}
                </div>
                <span className={cn(
                  "text-[9px] font-body uppercase tracking-wider hidden sm:inline",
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
                        <SelectLabel className="text-xs uppercase tracking-wider text-primary font-bold flex items-center gap-1.5">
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
                        <SelectLabel className="text-xs uppercase tracking-wider text-muted-foreground/70 font-semibold">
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
                <p className="text-[10px] text-primary mt-1 flex items-center gap-1">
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
                    className={cn("w-full justify-start text-left mt-1.5 bg-accent/30 border-border/50 hover:bg-accent/50 transition-all duration-300", !date && "text-muted-foreground")}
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
              <Label className={labelClass}>
                Horário
                {selectedProcedimento && (
                  <span className="text-muted-foreground/70 ml-1 normal-case tracking-normal text-[10px]">
                    (duração: {(selectedProcedimento as any).duracao_minutos ?? 30}min)
                  </span>
                )}
              </Label>
              <Select value={horario} onValueChange={setHorario}>
                <SelectTrigger className={selectTriggerClass}>
                  <SelectValue placeholder="Selecione um horário" />
                </SelectTrigger>
                <SelectContent>
                  {loadingSlots ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">Carregando horários...</div>
                  ) : availableSlots.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">Nenhum horário disponível nesta data</div>
                  ) : (
                    slotList.map(({ h, ocupado }) => (
                      <SelectItem key={h} value={h} disabled={ocupado} className={ocupado ? "opacity-60" : undefined}>
                        <span className="flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          <span className={ocupado ? "line-through decoration-destructive decoration-2" : undefined}>{h}</span>
                          {ocupado && <span className="text-[10px] uppercase tracking-wider text-destructive">Ocupado</span>}
                        </span>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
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
            className="mt-1.5 resize-none bg-accent/30 border-border/50 focus:ring-primary/30 focus:border-primary/50 transition-all duration-300"
            rows={3}
          />
        </div>

        {/* Separator + Submit */}
        <div className="pt-2">
          <div className="gold-line mx-auto mb-6 max-w-[120px]" />
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={loading || !horario}>
            <Send className="w-4 h-4 mr-2" />
            {loading ? "Agendando..." : modoSolicitacao ? "Enviar Solicitação" : "Confirmar Agendamento"}
          </Button>
        </div>
      </form>
    </motion.div>
  );
}


