import React, { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, CalendarDays, LayoutGrid, Clock, Copy, Check, ClipboardCheck, AlertCircle, MoreHorizontal, Search, Plus, MessageCircle, Phone, List, CheckCheck, RefreshCw, Star, Tag, ShieldCheck, History } from "lucide-react";
import { AdminAgendamentoForm, PrefilledPatient } from "./AdminAgendamentoForm";
import { AdminHistoricoPaciente } from "./AdminHistoricoPaciente";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { CLINICA_PADRAO } from "@/lib/brand";
import { refreshAppointmentData } from "@/lib/scheduling";

const HOURS = Array.from({ length: 11 }, (_, i) => i + 7);

interface Agendamento {
  id: string;
  data_horario: string;
  data_horario_fim: string | null;
  status: string;
  observacoes: string | null;
  user_id: string;
  profissional_id: string | null;
  procedimento_id: number;
  procedimentos: { procedimento: string; nome_popular: string | null; duracao_minutos: number } | null;
  profissionais: { nome: string } | null;
  profiles: { full_name: string | null; phone: string | null } | null;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pendente: { label: "Pendente", color: "bg-peach text-peach-foreground border-peach-foreground/25" },
  confirmado: { label: "Confirmado", color: "bg-mint text-mint-foreground border-mint-foreground/25" },
  cancelado: { label: "Cancelado", color: "bg-destructive/10 text-destructive border-destructive/30" },
  presenca_confirmada: { label: "Presença confirmada", color: "bg-[hsl(var(--cat-3))] text-[hsl(var(--cat-3-fg))] border-[hsl(var(--cat-3-fg)/0.25)]" },
  realizado: { label: "Realizado", color: "bg-deep text-deep-foreground border-deep" },
  concluido: { label: "Realizado", color: "bg-deep text-deep-foreground border-deep" },
  no_show: { label: "Faltou", color: "bg-muted text-muted-foreground border-border" },
};

// Helpers for WhatsApp & phone links
function phoneDigits(phone: string | null | undefined): string {
  return (phone ?? "").replace(/\D/g, "");
}

function waLink(phone: string | null | undefined, patientName: string, dateStr: string, clinicName: string = CLINICA_PADRAO.nome): string {
  const digits = phoneDigits(phone);
  const msg = encodeURIComponent(`Olá ${patientName}, confirmamos sua consulta no ${clinicName} em ${dateStr}. Qualquer dúvida, estamos à disposição!`);
  return `https://wa.me/55${digits}?text=${msg}`;
}

function telLink(phone: string | null | undefined): string {
  const digits = phoneDigits(phone);
  return `tel:+55${digits}`;
}

function RecurrenceDiscountInfo({ userId, profissionalId }: { userId: string; profissionalId: string | null }) {
  const { data: visitCount } = useQuery({
    queryKey: ["visit-count", userId, profissionalId],
    queryFn: async () => {
      if (!profissionalId) return 0;
      const { data, error } = await supabase.rpc("contar_atendimentos_com_profissional", {
        _user_id: userId,
        _profissional_id: profissionalId,
      });
      if (error) throw error;
      return Number(data) || 0;
    },
    enabled: !!profissionalId,
  });

  const { data: desconto } = useQuery({
    queryKey: ["desconto-paciente-admin", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("descontos_paciente" as any)
        .select("*")
        .eq("user_id", userId)
        .eq("ativo", true)
        .order("created_at", { ascending: false })
        .limit(1);
      if (error) throw error;
      const d = (data as any[])?.[0];
      if (!d) return null;
      if (d.validade && new Date(d.validade) < new Date()) return null;
      return d;
    },
  });

  if (!visitCount && !desconto) return null;

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
      {visitCount && visitCount > 0 && (
        <div className="flex items-center gap-2 text-xs">
          <Star className="w-3.5 h-3.5 text-primary" />
          <span className="text-foreground font-medium">
            {visitCount}º atendimento com este profissional
          </span>
          {visitCount >= 3 && (
            <Badge variant="outline" className="text-[9px] border-primary/40 text-primary">
              Recorrente
            </Badge>
          )}
        </div>
      )}
      {desconto && (
        <div className="flex items-center gap-2 text-xs">
          <Tag className="w-3.5 h-3.5 text-primary" />
          <span className="text-foreground font-medium">
            Desconto ativo: {desconto.tipo === "percentual" ? `${desconto.valor}%` : `R$ ${Number(desconto.valor).toFixed(2).replace(".", ",")}`}
          </span>
          {desconto.motivo && (
            <span className="text-muted-foreground">({desconto.motivo})</span>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminCalendario() {
  const queryClient = useQueryClient();
  const { clinic } = useActiveClinic();
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"day" | "week">("day");
  const [showDayList, setShowDayList] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [filterProfId, setFilterProfId] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchPatient, setSearchPatient] = useState("");
  const [selectedAgendamento, setSelectedAgendamento] = useState<Agendamento | null>(null);
  const [expandedSlots, setExpandedSlots] = useState<Set<string>>(new Set());
  const [showNovoAgendamento, setShowNovoAgendamento] = useState(false);
  const [showReagendar, setShowReagendar] = useState(false);
  const [reagendarPatient, setReagendarPatient] = useState<PrefilledPatient | null>(null);
  const [reagendarProcId, setReagendarProcId] = useState<string | null>(null);
  const [showHistorico, setShowHistorico] = useState(false);
  const [historicoUserId, setHistoricoUserId] = useState("");
  const [historicoFullName, setHistoricoFullName] = useState("");
  const [copiedTicket, setCopiedTicket] = useState(false);
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const dateRange = viewMode === "day"
    ? { start: format(currentDate, "yyyy-MM-dd"), end: format(addDays(currentDate, 1), "yyyy-MM-dd") }
    : { start: format(weekStart, "yyyy-MM-dd"), end: format(addDays(weekStart, 7), "yyyy-MM-dd") };

  const { data: profissionais = [] } = useQuery({
    queryKey: ["admin-profissionais-cal", clinic?.id],
    enabled: !!clinic,
    queryFn: async () => {
      if (!clinic) return [];
      const { data, error } = await supabase.from("profissionais").select("id, nome").eq("clinic_id", clinic.id).order("nome");
      if (error) throw error;
      return data;
    },
  });

  const { data: agendamentos = [], isLoading } = useQuery({
    queryKey: ["admin-agendamentos", clinic?.id, dateRange.start, dateRange.end, filterProfId],
    enabled: !!clinic,
    queryFn: async () => {
      if (!clinic) return [];
      let q = supabase
        .from("agendamentos")
        .select("*, procedimentos(procedimento, nome_popular, duracao_minutos), profissionais(nome), profiles!agendamentos_user_id_profiles_fkey(full_name, phone)")
        .eq("clinic_id", clinic.id)
        .gte("data_horario", dateRange.start)
        .lt("data_horario", dateRange.end)
        .neq("status", "cancelado")
        .order("data_horario");
      if (filterProfId !== "all") q = q.eq("profissional_id", filterProfId);
      const { data, error } = await q;
      if (error) throw error;
      return data as unknown as Agendamento[];
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

  // Client-side filters: status + patient search
  const filteredAgendamentos = useMemo(() => {
    let filtered = agendamentos;
    if (filterStatus !== "all") {
      filtered = filtered.filter(a => a.status === filterStatus);
    }
    if (searchPatient.trim()) {
      const term = searchPatient.toLowerCase().trim();
      filtered = filtered.filter(a =>
        a.profiles?.full_name?.toLowerCase().includes(term)
      );
    }
    return filtered;
  }, [agendamentos, filterStatus, searchPatient]);

  // Day list: only for day view, sorted chronologically
  const dayListAgendamentos = useMemo(() => {
    if (viewMode !== "day") return [];
    return [...filteredAgendamentos].sort((a, b) =>
      new Date(a.data_horario).getTime() - new Date(b.data_horario).getTime()
    );
  }, [filteredAgendamentos, viewMode]);

  // Count pending for "confirm all" button
  const pendingCount = useMemo(() =>
    dayListAgendamentos.filter(a => a.status === "pendente").length,
    [dayListAgendamentos]
  );

  // Pre-group agendamentos by "YYYY-MM-DD_HH" key for O(1) lookups
  const agendamentosBySlot = useMemo(() => {
    const map = new Map<string, Agendamento[]>();
    for (const a of filteredAgendamentos) {
      const d = new Date(a.data_horario);
      const key = `${format(d, "yyyy-MM-dd")}_${d.getHours()}`;
      const arr = map.get(key);
      if (arr) arr.push(a);
      else map.set(key, [a]);
    }
    return map;
  }, [filteredAgendamentos]);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("agendamentos").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void refreshAppointmentData(queryClient);
      setSelectedAgendamento(null);
      toast({ title: "Status atualizado" });
    },
  });

  // Conclui o atendimento: marca como realizado e lança a receita no financeiro
  const concluirMutation = useMutation({
    mutationFn: async (a: any) => {
      const { data: proc, error: pErr } = await supabase
        .from("procedimentos").select("preco, procedimento").eq("id", a.procedimento_id).single();
      if (pErr) throw pErr;
      const { error } = await supabase.from("agendamentos").update({ status: "realizado" }).eq("id", a.id);
      if (error) throw error;
      const { count } = await supabase.from("transacoes").select("id", { count: "exact", head: true })
        .eq("agendamento_id", a.id).eq("tipo", "entrada");
      if (!count && !a.pacote_cliente_id && Number(proc.preco) > 0) {
        const { error: tErr } = await supabase.from("transacoes").insert({
          clinic_id: a.clinic_id, agendamento_id: a.id, profissional_id: a.profissional_id, user_id: a.user_id,
          tipo: "entrada", categoria: "atendimento", descricao: proc.procedimento,
          valor_bruto: Number(proc.preco), desconto: 0, valor_liquido: Number(proc.preco),
          forma_pagamento: "dinheiro", status: "pago",
        });
        if (tErr) throw tErr;
      }
    },
    onSuccess: () => {
      void refreshAppointmentData(queryClient);
      setSelectedAgendamento(null);
      toast({ title: "Atendimento concluído", description: "Receita lançada no financeiro." });
    },
  });

  // Batch confirm all pending
  const confirmAllMutation = useMutation({
    mutationFn: async () => {
      if (!clinic) throw new Error("Selecione uma clínica");
      const todayStart = format(currentDate, "yyyy-MM-dd");
      const todayEnd = format(addDays(currentDate, 1), "yyyy-MM-dd");
      const { error } = await supabase
        .from("agendamentos")
        .update({ status: "confirmado" })
        .eq("status", "pendente")
        .eq("clinic_id", clinic.id)
        .gte("data_horario", todayStart)
        .lt("data_horario", todayEnd);
      if (error) throw error;
    },
    onSuccess: () => {
      void refreshAppointmentData(queryClient);
      toast({ title: `${pendingCount} agendamento(s) confirmado(s)` });
    },
  });


  const navigate = (dir: number) => {
    setCurrentDate(prev => addDays(prev, viewMode === "day" ? dir : dir * 7));
  };

  const getAgendamentosForSlot = useCallback((date: Date, hour: number) => {
    const key = `${format(date, "yyyy-MM-dd")}_${hour}`;
    return agendamentosBySlot.get(key) || [];
  }, [agendamentosBySlot]);

  const buildTicketText = (a: Agendamento) => {
    const procName = a.procedimentos?.nome_popular || a.procedimentos?.procedimento || "—";
    const procTecnico = a.procedimentos?.nome_popular ? a.procedimentos.procedimento : null;
    const lines = [
      `AGENDAMENTO — ${clinic?.name ?? CLINICA_PADRAO.nome}`,
      `Paciente: ${a.profiles?.full_name || "—"}`,
      `Telefone: ${a.profiles?.phone || "—"}`,
      `Procedimento: ${procName}${procTecnico ? ` (${procTecnico})` : ""}`,
      `Profissional: ${a.profissionais?.nome || "—"}`,
      `Data: ${format(new Date(a.data_horario), "dd/MM/yyyy 'às' HH:mm")}`,
    ];
    if (a.observacoes) lines.push(`Observações: ${a.observacoes}`);
    return lines.join("\n");
  };

  const handleCopyTicket = async (a: Agendamento) => {
    try {
      await navigator.clipboard.writeText(buildTicketText(a));
      setCopiedTicket(true);
      toast({ title: "Ticket copiado!" });
      setTimeout(() => setCopiedTicket(false), 2000);
    } catch {
      toast({ title: "Erro ao copiar", variant: "destructive" });
    }
  };

  const handleQuickConfirm = (e: React.MouseEvent, a: Agendamento) => {
    e.stopPropagation();
    updateStatusMutation.mutate({ id: a.id, status: "confirmado" });
  };

  const handleQuickCancel = (e: React.MouseEvent, a: Agendamento) => {
    e.stopPropagation();
    updateStatusMutation.mutate({ id: a.id, status: "cancelado" });
  };

  const handleQuickCopy = (e: React.MouseEvent, a: Agendamento) => {
    e.stopPropagation();
    handleCopyTicket(a);
  };

  const handleReagendar = (a: Agendamento) => {
    setSelectedAgendamento(null);
    setReagendarPatient({
      id: a.user_id,
      full_name: a.profiles?.full_name || "—",
      phone: a.profiles?.phone || "",
    });
    setReagendarProcId(String(a.procedimento_id));
    // Cancel the original
    updateStatusMutation.mutate({ id: a.id, status: "cancelado" });
    setShowReagendar(true);
  };

  const renderCard = (a: Agendamento) => {
    const start = new Date(a.data_horario);
    const procName = a.procedimentos?.nome_popular || a.procedimentos?.procedimento || "—";
    const sc = statusConfig[a.status] || statusConfig.pendente;
    return (
      <div key={a.id} className={`w-full text-left p-2 rounded-lg border text-xs transition-colors hover:brightness-110 ${sc.color} relative group min-w-0 overflow-hidden`}>
        <button
          onClick={() => setSelectedAgendamento(a)}
          className="w-full text-left"
        >
          <div className="font-semibold truncate pr-5">{procName}</div>
          <div className="truncate text-[10px] opacity-70 mt-0.5">{a.profiles?.full_name || "—"}</div>
          <div className="flex items-center gap-1 mt-0.5 opacity-80 min-w-0">
            <Clock className="w-3 h-3 shrink-0" />
            <span className="shrink-0">{format(start, "HH:mm")}</span>
            {a.profissionais && <span className="truncate">· {a.profissionais.nome}</span>}
          </div>
        </button>
        {a.status === "presenca_confirmada" && (
          <div className="absolute top-1 right-12" title="Presença Confirmada">
            <ShieldCheck className="w-3 h-3 text-blue-500" />
          </div>
        )}

        <div className="absolute top-1 right-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-background/50" onClick={e => e.stopPropagation()}>
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="text-xs">
              {a.status !== "confirmado" && (
                <DropdownMenuItem onClick={(e) => handleQuickConfirm(e as any, a)}>
                  <Check className="w-3 h-3 mr-1.5" /> Confirmar
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={(e) => handleQuickCopy(e as any, a)}>
                <Copy className="w-3 h-3 mr-1.5" /> Copiar Ticket
              </DropdownMenuItem>
              {a.profiles?.phone && (
                <>
                  <DropdownMenuItem asChild>
                    <a
                      href={waLink(a.profiles.phone, a.profiles.full_name || "", format(new Date(a.data_horario), "dd/MM 'às' HH:mm", { locale: ptBR }), clinic?.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                    >
                      <MessageCircle className="w-3 h-3 mr-1.5" /> WhatsApp
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={telLink(a.profiles.phone)} onClick={e => e.stopPropagation()}>
                      <Phone className="w-3 h-3 mr-1.5" /> Ligar
                    </a>
                  </DropdownMenuItem>
                </>
              )}
              {a.status !== "cancelado" && (
                <>
                  <DropdownMenuItem onClick={() => handleReagendar(a)}>
                    <RefreshCw className="w-3 h-3 mr-1.5" /> Reagendar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => handleQuickCancel(e as any, a)} className="text-destructive">
                    <AlertCircle className="w-3 h-3 mr-1.5" /> Cancelar
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[32px] leading-tight text-foreground">
            Agenda
          </h2>
          <Button className="h-10 gap-1.5 px-5" onClick={() => setShowNovoAgendamento(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Novo agendamento
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              placeholder="Buscar paciente"
              aria-label="Buscar paciente"
              value={searchPatient}
              onChange={e => setSearchPatient(e.target.value)}
              className="h-9 w-48 rounded-lg pl-8 text-sm"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-9 w-36 rounded-lg text-sm" aria-label="Filtrar por status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="confirmado">Confirmado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterProfId} onValueChange={setFilterProfId}>
            <SelectTrigger className="h-9 w-48 rounded-lg text-sm" aria-label="Filtrar por profissional">
              <SelectValue placeholder="Profissional" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os profissionais</SelectItem>
              {profissionais.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-muted p-1" role="group" aria-label="Visualização">
            <button
              type="button"
              aria-pressed={viewMode === "day"}
              onClick={() => setViewMode("day")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${viewMode === "day" ? "bg-card text-foreground shadow-[0_1px_2px_hsl(var(--shadow-color)/0.10)]" : "text-muted-foreground hover:text-foreground"}`}
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Dia
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "week"}
              onClick={() => setViewMode("week")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${viewMode === "week" ? "bg-card text-foreground shadow-[0_1px_2px_hsl(var(--shadow-color)/0.10)]" : "text-muted-foreground hover:text-foreground"}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" /> Semana
            </button>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-2 py-1.5">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-9 w-9" aria-label={viewMode === "day" ? "Dia anterior" : "Semana anterior"}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <button onClick={() => setCurrentDate(new Date())} title="Voltar para hoje" className="rounded-lg px-3 py-1 text-[15px] font-semibold text-foreground tabular-nums transition-colors first-letter:uppercase hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {viewMode === "day"
            ? format(currentDate, "EEEE, d 'de' MMMM", { locale: ptBR })
            : `${format(weekStart, "d MMM", { locale: ptBR })} — ${format(addDays(weekStart, 6), "d MMM", { locale: ptBR })}`}
        </button>
        <Button variant="ghost" size="icon" onClick={() => navigate(1)} className="h-9 w-9" aria-label={viewMode === "day" ? "Próximo dia" : "Próxima semana"}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Day List toggle + Confirm All — only in day view */}
      {viewMode === "day" && (
        <div className="flex items-center gap-2">
          <Button
            variant={showDayList ? "default" : "outline"}
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setShowDayList(!showDayList)}
          >
            <List className="w-3.5 h-3.5" />
            Lista do Dia ({dayListAgendamentos.length})
          </Button>
          {pendingCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
              onClick={() => confirmAllMutation.mutate()}
              disabled={confirmAllMutation.isPending}
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Confirmar Todos ({pendingCount})
            </Button>
          )}
        </div>
      )}

      {/* Day List View */}
      {viewMode === "day" && showDayList && (
        <Card>
          <CardContent className="p-0">
            {dayListAgendamentos.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Nenhum agendamento para este dia.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {dayListAgendamentos.map((a) => {
                  const start = new Date(a.data_horario);
                  const procName = a.procedimentos?.nome_popular || a.procedimentos?.procedimento || "—";
                  const sc = statusConfig[a.status] || statusConfig.pendente;
                  const hasPhone = !!a.profiles?.phone && phoneDigits(a.profiles.phone).length >= 10;

                  return (
                    <div
                      key={a.id}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer group"
                      onClick={() => setSelectedAgendamento(a)}
                    >
                      {/* Time */}
                      <div className="text-sm font-semibold text-foreground w-12 shrink-0 text-center">
                        {format(start, "HH:mm")}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground truncate">{a.profiles?.full_name || "—"}</span>
                          <Badge variant="outline" className={`${sc.color} text-[10px] shrink-0`}>{sc.label}</Badge>

                        </div>
                        <div className="text-xs text-muted-foreground truncate mt-0.5">
                          {procName} · {a.profissionais?.nome || "—"}
                        </div>
                      </div>

                      {/* Quick actions */}
                      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        {a.status === "pendente" && (
                          <button
                            onClick={(e) => handleQuickConfirm(e, a)}
                            className="p-1.5 rounded-md hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            title="Confirmar"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {hasPhone && (
                          <>
                            <a
                              href={waLink(a.profiles!.phone, a.profiles?.full_name || "", format(start, "dd/MM 'às' HH:mm", { locale: ptBR }), clinic?.name)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={e => e.stopPropagation()}
                              className="p-1.5 rounded-md hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              title="WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                            <a
                              href={telLink(a.profiles!.phone)}
                              onClick={e => e.stopPropagation()}
                              className="p-1.5 rounded-md hover:bg-primary/10 text-primary"
                              title="Ligar"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          </>
                        )}
                        <button
                          onClick={(e) => handleQuickCopy(e, a)}
                          className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
                          title="Copiar Ticket"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Grid */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <div className="min-w-[400px]">
              {/* Sticky Header */}
              <div className="grid border-b bg-muted/30 sticky top-0 z-10" style={{ gridTemplateColumns: `60px repeat(${viewMode === "day" ? 1 : 7}, minmax(0, 1fr))` }}>
                <div className="p-2 text-xs text-muted-foreground font-medium border-r" />
                {viewMode === "day" ? (
                  <div className="p-2 text-center text-xs font-semibold text-foreground">
                    {format(currentDate, "EEEE", { locale: ptBR })}
                  </div>
                ) : (
                  weekDays.map(d => (
                    <div
                      key={d.toISOString()}
                      className={`p-2 text-center text-xs font-semibold border-l ${isSameDay(d, new Date()) ? "text-primary bg-primary/5" : "text-foreground"}`}
                    >
                      <div>{format(d, "EEE", { locale: ptBR })}</div>
                      <div className="text-lg">{format(d, "d")}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Scrollable Time rows */}
              <ScrollArea className="max-h-[600px]">
                {HOURS.map(hour => {
                  const cols = viewMode === "day" ? [currentDate] : weekDays;
                  return (
                    <div
                      key={hour}
                      className="grid border-b last:border-b-0"
                      style={{ gridTemplateColumns: `60px repeat(${cols.length}, minmax(0, 1fr))` }}
                    >
                      <div className="p-2 text-xs text-muted-foreground font-medium border-r flex items-start justify-end pr-3 pt-1">
                        {String(hour).padStart(2, "0")}:00
                      </div>
                      {cols.map(d => {
                        const items = getAgendamentosForSlot(d, hour);
                        const slotKey = `${format(d, "yyyy-MM-dd")}_${hour}`;
                        const isExpanded = expandedSlots.has(slotKey);
                        const maxVisible = 3;
                        const visibleItems = isExpanded ? items : items.slice(0, maxVisible);
                        const hiddenCount = items.length - maxVisible;
                        return (
                          <div key={d.toISOString()} className="min-h-[3.5rem] min-w-0 p-1 border-l space-y-1">
                            {visibleItems.map(renderCard)}
                            {hiddenCount > 0 && !isExpanded && (
                              <button
                                onClick={() => setExpandedSlots(prev => {
                                  const next = new Set(prev);
                                  next.add(slotKey);
                                  return next;
                                })}
                                className="w-full text-[10px] text-muted-foreground hover:text-foreground transition-colors py-0.5 rounded hover:bg-muted/50"
                              >
                                +{hiddenCount} mais
                              </button>
                            )}
                            {isExpanded && items.length > maxVisible && (
                              <button
                                onClick={() => setExpandedSlots(prev => {
                                  const next = new Set(prev);
                                  next.delete(slotKey);
                                  return next;
                                })}
                                className="w-full text-[10px] text-muted-foreground hover:text-foreground transition-colors py-0.5 rounded hover:bg-muted/50"
                              >
                                recolher
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </ScrollArea>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detail dialog */}
      <Dialog open={!!selectedAgendamento} onOpenChange={(open) => { if (!open) { setSelectedAgendamento(null); setCopiedTicket(false); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Detalhes do Agendamento</DialogTitle>
          </DialogHeader>
          {selectedAgendamento && (() => {
            const a = selectedAgendamento;
            const sc = statusConfig[a.status] || statusConfig.pendente;
            const hasPhone = !!a.profiles?.phone && phoneDigits(a.profiles.phone).length >= 10;
            const dateFormatted = format(new Date(a.data_horario), "dd/MM 'às' HH:mm", { locale: ptBR });
            return (
              <div className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Paciente</span>
                    <span className="font-medium">{a.profiles?.full_name || "—"}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Telefone</span>
                    {hasPhone ? (
                      <div className="flex items-center gap-2">
                        <a href={telLink(a.profiles!.phone)} className="font-medium text-primary hover:underline">
                          {a.profiles!.phone}
                        </a>
                        <a
                          href={waLink(a.profiles!.phone, a.profiles?.full_name || "", dateFormatted, clinic?.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={telLink(a.profiles!.phone)}
                          className="p-1 rounded hover:bg-primary/10 text-primary"
                          title="Ligar"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ) : (
                      <span className="font-medium">{a.profiles?.phone || "—"}</span>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Procedimento</span>
                    <span className="font-medium">{a.procedimentos?.nome_popular || a.procedimentos?.procedimento || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Profissional</span>
                    <span className="font-medium">{a.profissionais?.nome || "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Data/Hora</span>
                    <span className="font-medium">{format(new Date(a.data_horario), "dd/MM/yyyy HH:mm")}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Status</span>
                    <Badge variant="outline" className={sc.color}>{sc.label}</Badge>
                  </div>
                  {a.observacoes && (
                    <div>
                      <span className="text-muted-foreground">Observações</span>
                      <p className="mt-1 text-foreground">{a.observacoes}</p>
                    </div>
                  )}
                  {a.status === "cancelado" && (a as any).motivo_cancelamento && (
                    <div>
                      <span className="text-muted-foreground">Motivo do cancelamento</span>
                      <p className="mt-1 text-destructive text-sm">{(a as any).motivo_cancelamento}</p>
                    </div>
                  )}
                  {a.status === "presenca_confirmada" && (a as any).presenca_confirmada_em && (
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Presença confirmada em</span>
                      <span className="font-medium text-blue-600 dark:text-blue-400 text-sm flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {format(new Date((a as any).presenca_confirmada_em), "dd/MM HH:mm")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Recurrence & Discount Info */}
                <RecurrenceDiscountInfo userId={a.user_id} profissionalId={a.profissional_id} />

                  <Button
                  size="sm"
                  variant="outline"
                  className="w-full gap-1.5 text-xs"
                  onClick={() => {
                    setHistoricoUserId(a.user_id);
                    setHistoricoFullName(a.profiles?.full_name || "Paciente");
                    setShowHistorico(true);
                  }}
                >
                  <History className="w-3.5 h-3.5" /> Ver Histórico do Paciente
                </Button>

                {!["cancelado", "realizado", "concluido", "no_show"].includes(a.status) && (
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={() => concluirMutation.mutate(a)} disabled={concluirMutation.isPending}>
                      Concluir atendimento
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => updateStatusMutation.mutate({ id: a.id, status: "no_show" })} disabled={updateStatusMutation.isPending}>
                      Faltou
                    </Button>
                  </div>
                )}
                <div className="flex gap-2">
                  {!["confirmado", "presenca_confirmada", "realizado", "concluido", "cancelado"].includes(a.status) && (
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => updateStatusMutation.mutate({ id: a.id, status: "confirmado" })}
                      disabled={updateStatusMutation.isPending}
                    >
                      Confirmar
                    </Button>
                  )}
                  {a.status !== "cancelado" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 gap-1.5"
                        onClick={() => handleReagendar(a)}
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Reagendar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="flex-1"
                        onClick={() => updateStatusMutation.mutate({ id: a.id, status: "cancelado" })}
                        disabled={updateStatusMutation.isPending}
                      >
                        Cancelar
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Novo Agendamento Dialog */}
      <Dialog open={showNovoAgendamento} onOpenChange={setShowNovoAgendamento}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Novo Agendamento</DialogTitle>
            <DialogDescription>Busque o paciente pelo CPF e preencha os dados do agendamento.</DialogDescription>
          </DialogHeader>
          <AdminAgendamentoForm onSuccess={() => {
            setShowNovoAgendamento(false);
            queryClient.invalidateQueries({ queryKey: ["admin-agendamentos"] });
          }} />
        </DialogContent>
      </Dialog>

      {/* Reagendar Dialog */}
      <Dialog open={showReagendar} onOpenChange={(open) => {
        if (!open) {
          setShowReagendar(false);
          setReagendarPatient(null);
          setReagendarProcId(null);
        }
      }}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reagendar Consulta</DialogTitle>
            <DialogDescription>Selecione nova data e horário para o paciente.</DialogDescription>
          </DialogHeader>
          <AdminAgendamentoForm
            prefilledPatient={reagendarPatient}
            prefilledProcedimentoId={reagendarProcId}
            onSuccess={() => {
              setShowReagendar(false);
              setReagendarPatient(null);
              setReagendarProcId(null);
              queryClient.invalidateQueries({ queryKey: ["admin-agendamentos"] });
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Histórico do Paciente */}
      <AdminHistoricoPaciente
        open={showHistorico}
        onOpenChange={setShowHistorico}
        userId={historicoUserId}
        fullName={historicoFullName}
      />
    </div>
  );
}


