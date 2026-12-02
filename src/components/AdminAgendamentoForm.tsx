import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Clock, Search, User, Phone, Send, Loader2, UserPlus, Star, DoorOpen, Package, Building2 } from "lucide-react";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { cn } from "@/lib/utils";
import { matchesSpecialty, refreshAppointmentData, mergeSlotsWithOcupados } from "@/lib/scheduling";

export interface PrefilledPatient {
  id: string;
  full_name: string;
  phone: string;
}

interface AdminAgendamentoFormProps {
  onSuccess?: () => void;
  prefilledPatient?: PrefilledPatient | null;
  prefilledProcedimentoId?: string | null;
}

function formatCpfInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function AdminAgendamentoForm({ onSuccess, prefilledPatient, prefilledProcedimentoId }: AdminAgendamentoFormProps) {
  const queryClient = useQueryClient();

  // CPF lookup state
  const [cpfInput, setCpfInput] = useState("");
  const [searchingCpf, setSearchingCpf] = useState(false);
  const [patient, setPatient] = useState<PrefilledPatient | null>(prefilledPatient ?? null);
  const [patientNotFound, setPatientNotFound] = useState(false);

  // Inline registration state
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newGender, setNewGender] = useState("");
  const [newBirthDate, setNewBirthDate] = useState("");
  const [registering, setRegistering] = useState(false);

  // Scheduling state
  const [procedimentoId, setProcedimentoId] = useState(prefilledProcedimentoId ?? "");
  const [profissionalId, setProfissionalId] = useState("");
  const [date, setDate] = useState<Date>();
  const [horario, setHorario] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [salaId, setSalaId] = useState<string>("");
  const [unidadeId, setUnidadeId] = useState<string>("");
  const [pacoteClienteId, setPacoteClienteId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const { clinic } = useActiveClinic();

  // Sync prefilled props
  useEffect(() => {
    if (prefilledPatient) setPatient(prefilledPatient);
  }, [prefilledPatient]);

  useEffect(() => {
    if (prefilledProcedimentoId) setProcedimentoId(prefilledProcedimentoId);
  }, [prefilledProcedimentoId]);

  // Queries
  const { data: procedimentos } = useQuery({
    queryKey: ["admin-procedimentos-agendamento", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      if (!clinic) return [];
      const { data, error } = await supabase.from("procedimentos").select("*").eq("clinic_id", clinic.id).eq("ativo", true).order("especialidade");
      if (error) throw error;
      return data;
    },
  });

  const selectedProcedimento = useMemo(
    () => procedimentos?.find((p) => String(p.id) === procedimentoId),
    [procedimentos, procedimentoId]
  );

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

  // Unidades ativas da clínica
  const { data: unidades } = useQuery({
    queryKey: ["unidades-ativas", clinic?.id],
    queryFn: async () => {
      if (!clinic) return [];
      const { data, error } = await supabase
        .from("unidades").select("id, nome, principal")
        .eq("clinic_id", clinic.id).eq("ativo", true).order("principal", { ascending: false }).order("nome");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!clinic?.id,
  });

  // Auto-selecionar unidade principal
  useEffect(() => {
    if (!unidadeId && unidades && unidades.length > 0) {
      const principal = unidades.find((u: any) => u.principal) ?? unidades[0];
      setUnidadeId(principal.id);
    }
  }, [unidades, unidadeId]);

  // Salas ativas da clínica (filtradas por unidade quando selecionada)
  const { data: salas } = useQuery({
    queryKey: ["salas-ativas", clinic?.id, unidadeId],
    queryFn: async () => {
      if (!clinic) return [];
      let q = supabase
        .from("salas").select("id, nome, tipo, unidade_id")
        .eq("clinic_id", clinic.id).eq("ativo", true).order("nome");
      if (unidadeId) q = q.or(`unidade_id.eq.${unidadeId},unidade_id.is.null`);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!clinic?.id,
  });

  // Pacotes ativos do cliente (saldo > 0)
  const { data: pacotesCliente } = useQuery({
    queryKey: ["pacotes-cliente-ativos", patient?.id, procedimentoId],
    queryFn: async () => {
      if (!patient || !clinic) return [];
      const { data, error } = await supabase
        .from("pacotes_cliente")
        .select("id, total_sessoes, sessoes_usadas, data_validade, pacotes(nome, procedimento_id)")
        .eq("clinic_id", clinic.id)
        .eq("user_id", patient.id)
        .eq("status", "ativo")
        .gte("data_validade", new Date().toISOString().slice(0, 10));
      if (error) throw error;
      // Filtrar: pacote genérico (procedimento_id null) OU bate com procedimento selecionado
      return (data ?? []).filter((pc: any) =>
        !pc.pacotes?.procedimento_id ||
        String(pc.pacotes.procedimento_id) === procedimentoId
      );
    },
    enabled: !!patient && !!clinic?.id,
  });
  const { data: preferidoData } = useQuery({
    queryKey: ["profissional-preferido", patient?.id, selectedProcedimento?.especialidade],
    queryFn: async () => {
      if (!patient || !selectedProcedimento) return null;
      const { data, error } = await supabase.rpc("get_profissional_preferido", {
        _user_id: patient.id,
        _especialidade: selectedProcedimento.especialidade,
      });
      if (error) throw error;
      return (data as any[])?.[0] ?? null;
    },
    enabled: !!patient && !!selectedProcedimento,
  });

  // Auto-select preferred professional
  useEffect(() => {
    if (preferidoData?.profissional_id && !profissionalId && profissionais?.some(p => p.id === preferidoData.profissional_id)) {
      setProfissionalId(preferidoData.profissional_id);
    }
  }, [preferidoData, profissionais, profissionalId]);

  const { data: diasTrabalho } = useQuery({
    queryKey: ["dias-trabalho", profissionalId],
    queryFn: async () => {
      if (!profissionalId) return [];
      const { data, error } = await supabase.rpc("get_dias_trabalho", { _profissional_id: profissionalId });
      if (error) throw error;
      return (data as number[]) ?? [];
    },
    enabled: !!profissionalId,
  });

  const { data: excecoes = [] } = useQuery({
    queryKey: ["excecoes-profissional-datas", profissionalId],
    queryFn: async () => {
      if (!profissionalId) return [];
      const { data, error } = await supabase
        .from("excecoes_profissional")
        .select("data")
        .eq("profissional_id", profissionalId);
      if (error) throw error;
      return (data ?? []).map((e) => e.data);
    },
    enabled: !!profissionalId,
  });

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
      return ((data as { horario: string }[]) ?? []).map((r) => r.horario.slice(0, 5));
    },
    enabled: !!profissionalId && !!date && !!selectedProcedimento,
  });

  const availableSlots = useMemo(() => {
    const baseSlots = horariosDisponiveis ?? [];
    if (baseSlots.length === 0) return [];
    const now = new Date();
    const isToday = date?.toDateString() === now.toDateString();
    if (!isToday) return baseSlots;
    return baseSlots.filter((h) => {
      const [hh, mm] = h.split(":").map(Number);
      return hh > now.getHours() || (hh === now.getHours() && mm > now.getMinutes());
    });
  }, [horariosDisponiveis, date]);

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
    enabled: !!profissionalId && !!date,
  });

  const slotList = useMemo(
    () => mergeSlotsWithOcupados(availableSlots, horariosOcupados, d => format(d, "HH:mm")),
    [availableSlots, horariosOcupados],
  );

  const handleCpfSearch = async () => {
    const digits = cpfInput.replace(/\D/g, "");
    if (digits.length < 11) {
      toast.error("CPF deve ter 11 dígitos.");
      return;
    }
    setSearchingCpf(true);
    setPatient(null);
    setPatientNotFound(false);
    try {
      const { data, error } = await supabase.rpc("buscar_paciente_por_cpf", { _cpf: digits });
      if (error) throw error;
      if (data && (data as any[]).length > 0) {
        const p = (data as any[])[0];
        setPatient({ id: p.id, full_name: p.full_name || "Sem nome", phone: p.phone || "Sem telefone" });
      } else {
        setPatientNotFound(true);
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao buscar paciente.");
    } finally {
      setSearchingCpf(false);
    }
  };

  const handleRegisterPatient = async () => {
    if (!newName.trim() || !newPhone.trim()) {
      toast.error("Nome e telefone são obrigatórios.");
      return;
    }
    const digits = cpfInput.replace(/\D/g, "");
    setRegistering(true);
    try {
      const { data, error } = await supabase.rpc("admin_cadastrar_paciente", {
        _full_name: newName.trim(),
        _cpf: digits,
        _phone: newPhone.trim(),
        _gender: newGender || null,
        _birth_date: newBirthDate || null,
      });
      if (error) throw error;
      setPatient({ id: data as string, full_name: newName.trim(), phone: newPhone.trim() });
      setPatientNotFound(false);
      setNewName("");
      setNewPhone("");
      setNewGender("");
      setNewBirthDate("");
      toast.success("Paciente cadastrado com sucesso!");
    } catch (err: any) {
      toast.error(err.message || "Erro ao cadastrar paciente.");
    } finally {
      setRegistering(false);
    }
  };

  const resetForm = () => {
    setCpfInput("");
    setPatient(null);
    setPatientNotFound(false);
    setProcedimentoId("");
    setProfissionalId("");
    setDate(undefined);
    setHorario("");
    setObservacoes("");
    setSalaId("");
    setPacoteClienteId("");
    setNewName("");
    setNewPhone("");
    setNewGender("");
    setNewBirthDate("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!patient || !date || !horario || !procedimentoId || !profissionalId) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    setLoading(true);
    try {
      const [h, m] = horario.split(":").map(Number);
      const dataHorario = new Date(date);
      dataHorario.setHours(h, m, 0, 0);
      const duracao = selectedProcedimento?.duracao_minutos ?? 30;
      const dataFim = new Date(dataHorario.getTime() + duracao * 60_000);

      // Verifica conflito de sala antes
      if (salaId) {
        const { data: conflito, error: cErr } = await supabase.rpc("verificar_conflito_sala", {
          _sala_id: salaId,
          _inicio: dataHorario.toISOString(),
          _fim: dataFim.toISOString(),
        });
        if (cErr) throw cErr;
        if (conflito) {
          toast.error("Sala/recurso já ocupado neste horário.");
          setLoading(false);
          return;
        }
      }

      const { data: novoId, error } = await supabase.rpc("agendar_consulta", {
        _user_id: patient.id,
        _procedimento_id: Number(procedimentoId),
        _profissional_id: profissionalId,
        _data_horario: dataHorario.toISOString(),
        _observacoes: observacoes || null,
      });

      if (error) {
        if (error.message?.includes("HORARIO_INDISPONIVEL")) {
          toast.error("Horário já reservado. Escolha outro.");
          await queryClient.invalidateQueries({ queryKey: ["horarios-disponiveis"] });
          setHorario("");
          return;
        }
        throw error;
      }

      // Vincular sala e/ou pacote ao agendamento recém-criado
      const agendamentoId = novoId as unknown as string;
      if (agendamentoId && (salaId || pacoteClienteId || unidadeId)) {
        const patch: Record<string, any> = {};
        if (salaId) patch.sala_id = salaId;
        if (pacoteClienteId) patch.pacote_cliente_id = pacoteClienteId;
        if (unidadeId) patch.unidade_id = unidadeId;
        const { error: upErr } = await supabase
          .from("agendamentos").update(patch).eq("id", agendamentoId);
        if (upErr) toast.warning(`Agendamento criado, mas falhou ao vincular sala/pacote/unidade: ${upErr.message}`);
      }

      const procNome = selectedProcedimento?.nome_popular || selectedProcedimento?.procedimento || "";
      const profNome = profissionais?.find((p) => p.id === profissionalId)?.nome;
      toast.success("Agendamento criado!", {
        description: `${procNome} com ${profNome} para ${patient.full_name} — ${format(dataHorario, "dd/MM 'às' HH:mm", { locale: ptBR })}`,
      });

      await refreshAppointmentData(queryClient);
      resetForm();
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || "Erro ao agendar.");
    } finally {
      setLoading(false);
    }
  };

  const handleProcedimentoChange = (value: string) => {
    setProcedimentoId(value);
    setProfissionalId("");
    setHorario("");
    setDate(undefined);
    setPacoteClienteId("");
  };

  const labelClass = "text-[10px] uppercase tracking-widest font-body font-semibold text-muted-foreground";
  const selectClass = "mt-1.5 bg-accent/30 border-border/50";

  const grouped = useMemo(() => {
    if (!procedimentos) return {};
    return procedimentos.reduce((acc, p) => {
      if (!acc[p.especialidade]) acc[p.especialidade] = [];
      acc[p.especialidade].push(p);
      return acc;
    }, {} as Record<string, typeof procedimentos>);
  }, [procedimentos]);

  const isPrefilled = !!prefilledPatient;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* CPF Search — hidden when prefilled */}
      {!isPrefilled && (
        <div>
          <Label className={labelClass}>CPF do Paciente</Label>
          <div className="flex gap-2 mt-1.5">
            <Input
              placeholder="000.000.000-00"
              value={cpfInput}
              onChange={(e) => {
                const formatted = formatCpfInput(e.target.value);
                setCpfInput(formatted);
                setPatient(null);
                setPatientNotFound(false);
              }}
              className="bg-accent/30 border-border/50"
              maxLength={14}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={handleCpfSearch}
              disabled={searchingCpf || cpfInput.replace(/\D/g, "").length < 11}
            >
              {searchingCpf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      )}

      {/* Patient confirmation */}
      {patient && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <User className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{patient.full_name}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Phone className="w-3 h-3" /> {patient.phone}
              </p>
            </div>
            {isPrefilled && (
              <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">
                Reagendamento
              </Badge>
            )}
          </CardContent>
        </Card>
      )}

      {!isPrefilled && patientNotFound && (
        <Card className="border-accent/50 bg-accent/10">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <UserPlus className="w-4 h-4 text-primary" />
              Paciente não encontrado — cadastrar novo
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className={labelClass}>Nome completo *</Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nome do paciente"
                  className="mt-1 bg-accent/30 border-border/50"
                  maxLength={100}
                />
              </div>
              <div>
                <Label className={labelClass}>Telefone *</Label>
                <Input
                  value={newPhone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
                    let formatted = digits;
                    if (digits.length > 2) formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
                    if (digits.length > 7) formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
                    setNewPhone(formatted);
                  }}
                  placeholder="(00) 00000-0000"
                  className="mt-1 bg-accent/30 border-border/50"
                  maxLength={15}
                />
              </div>
              <div>
                <Label className={labelClass}>Gênero</Label>
                <Select value={newGender} onValueChange={setNewGender}>
                  <SelectTrigger className="mt-1 bg-accent/30 border-border/50">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="feminino">Feminino</SelectItem>
                    <SelectItem value="masculino">Masculino</SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className={labelClass}>Data de nascimento</Label>
                <Input
                  type="date"
                  value={newBirthDate}
                  onChange={(e) => setNewBirthDate(e.target.value)}
                  className="mt-1 bg-accent/30 border-border/50"
                />
              </div>
            </div>
            <Button
              type="button"
              variant="gold-outline"
              className="w-full"
              onClick={handleRegisterPatient}
              disabled={registering || !newName.trim() || !newPhone.trim()}
            >
              {registering ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
              Cadastrar Paciente
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Procedimento */}
      {patient && (
        <div>
          <Label className={labelClass}>Procedimento</Label>
          <Select value={procedimentoId} onValueChange={handleProcedimentoChange}>
            <SelectTrigger className={cn(selectClass, "h-auto min-h-10 py-2")}>
              <SelectValue placeholder="Selecione um procedimento">
                {selectedProcedimento && (
                  <div className="flex flex-col items-start gap-0.5 text-left">
                    <span className="text-sm leading-tight line-clamp-2">
                      {selectedProcedimento.nome_popular || selectedProcedimento.procedimento}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      R$ {selectedProcedimento.preco.toFixed(2).replace(".", ",")} · {selectedProcedimento.duracao_minutos}min
                    </span>
                  </div>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {Object.entries(grouped).map(([esp, procs]) => (
                <SelectGroup key={esp}>
                  <SelectLabel className="text-xs uppercase tracking-wider text-muted-foreground/70 font-semibold">
                    {esp}
                  </SelectLabel>
                  {procs!.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)} className="py-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm leading-tight">{p.nome_popular || p.procedimento}</span>
                        <span className="text-xs text-muted-foreground">
                          R$ {p.preco.toFixed(2).replace(".", ",")} · {p.duracao_minutos}min
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Profissional */}
      {patient && procedimentoId && (
        <div>
          <Label className={labelClass}>Profissional</Label>
          <Select value={profissionalId} onValueChange={(v) => { setProfissionalId(v); setHorario(""); setDate(undefined); }}>
            <SelectTrigger className={selectClass}>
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
                          <Star className="w-2.5 h-2.5" /> Preferido
                        </Badge>
                      )}
                    </span>
                  </SelectItem>
                ))
              ) : (
                <div className="px-3 py-2 text-sm text-muted-foreground">Nenhum profissional disponível</div>
              )}
            </SelectContent>
          </Select>
          {preferidoData?.profissional_id === profissionalId && profissionalId && (
            <p className="text-[10px] text-primary mt-1 flex items-center gap-1">
              <Star className="w-3 h-3" /> Profissional preferido do paciente ({preferidoData.total_atendimentos} atendimento{Number(preferidoData.total_atendimentos) > 1 ? "s" : ""})
            </p>
          )}
        </div>
      )}

      {/* Data */}
      {patient && profissionalId && (
        <div>
          <Label className={labelClass}>Data</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className={cn("w-full justify-start text-left mt-1.5 bg-accent/30 border-border/50", !date && "text-muted-foreground")}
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
                  if (d < new Date(new Date().setHours(0, 0, 0, 0))) return true;
                  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                  if (excecoes.includes(dateStr)) return true;
                  if (!diasTrabalho || diasTrabalho.length === 0) return d.getDay() === 0;
                  return !diasTrabalho.includes(d.getDay());
                }}
                initialFocus
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Horário */}
      {patient && date && profissionalId && (
        <div>
          <Label className={labelClass}>
            Horário
            {selectedProcedimento && (
              <span className="text-muted-foreground/70 ml-1 normal-case tracking-normal text-[10px]">
                (duração: {selectedProcedimento.duracao_minutos ?? 30}min)
              </span>
            )}
          </Label>
          <Select value={horario} onValueChange={setHorario}>
            <SelectTrigger className={selectClass}>
              <SelectValue placeholder="Selecione um horário" />
            </SelectTrigger>
            <SelectContent>
              {loadingSlots ? (
                <div className="px-3 py-2 text-sm text-muted-foreground">Carregando horários...</div>
              ) : availableSlots.length === 0 ? (
                <div className="px-3 py-2 text-sm text-muted-foreground">Nenhum horário disponível</div>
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
        </div>
      )}

      {/* Unidade */}
      {patient && unidades && unidades.length > 1 && (
        <div>
          <Label className={labelClass}>
            <Building2 className="inline w-3 h-3 mr-1" /> Unidade
          </Label>
          <Select value={unidadeId} onValueChange={setUnidadeId}>
            <SelectTrigger className={selectClass}>
              <SelectValue placeholder="Selecione a unidade" />
            </SelectTrigger>
            <SelectContent>
              {unidades.map((u: any) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.nome}{u.principal ? " ★" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Sala / Recurso */}
      {patient && profissionalId && salas && salas.length > 0 && (
        <div>
          <Label className={labelClass}>
            <DoorOpen className="inline w-3 h-3 mr-1" /> Sala / recurso (opcional)
          </Label>
          <Select value={salaId || "none"} onValueChange={(v) => setSalaId(v === "none" ? "" : v)}>
            <SelectTrigger className={selectClass}>
              <SelectValue placeholder="Sem sala específica" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem sala específica</SelectItem>
              {salas.map((s: any) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.nome} <span className="text-muted-foreground text-xs ml-1 capitalize">({s.tipo})</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Pacote do cliente */}
      {patient && profissionalId && pacotesCliente && pacotesCliente.length > 0 && (
        <div>
          <Label className={labelClass}>
            <Package className="inline w-3 h-3 mr-1" /> Usar pacote do cliente (opcional)
          </Label>
          <Select value={pacoteClienteId || "none"} onValueChange={(v) => setPacoteClienteId(v === "none" ? "" : v)}>
            <SelectTrigger className={selectClass}>
              <SelectValue placeholder="Não usar pacote" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Não usar pacote</SelectItem>
              {pacotesCliente.map((pc: any) => {
                const restante = pc.total_sessoes - pc.sessoes_usadas;
                return (
                  <SelectItem key={pc.id} value={pc.id}>
                    {pc.pacotes?.nome ?? "Pacote"} — {restante}/{pc.total_sessoes} restantes
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <p className="text-[10px] text-muted-foreground mt-1">
            A sessão será debitada do pacote ao concluir o atendimento.
          </p>
        </div>
      )}

      {/* Observações */}
      {patient && (
        <div>
          <Label className={labelClass}>Observações (opcional)</Label>
          <Textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            placeholder="Informações adicionais..."
            className="mt-1.5 resize-none bg-accent/30 border-border/50"
            rows={3}
            maxLength={500}
          />
        </div>
      )}

      {/* Submit */}
      {patient && (
        <Button type="submit" variant="gold" size="lg" className="w-full" disabled={loading || !horario || !profissionalId}>
          <Send className="w-4 h-4 mr-2" />
          {loading ? "Agendando..." : isPrefilled ? "Reagendar" : "Criar Agendamento"}
        </Button>
      )}
    </form>
  );
}


