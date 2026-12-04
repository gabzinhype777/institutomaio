import { useQuery } from "@tanstack/react-query";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CalendarDays, Clock, AlertCircle, ClipboardCheck,
  Calendar, UserCircle, Stethoscope, CalendarPlus,
  CheckCircle2, ArrowRight,
} from "lucide-react";
import { format, subDays, startOfDay, endOfDay, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { categoryTheme } from "@/lib/categoryTheme";

interface AdminDashboardProps {
  onNavigate?: (tab: string) => void;
}

interface DashboardData {
  totalHoje: number;
  pendentes: number;
  confirmados: number;
  proximoLivre: string | null;
}

interface Agendamento {
  id: string;
  data_horario: string;
  status: string;
  profiles: { full_name: string | null } | null;
  procedimentos: { procedimento: string; especialidade?: string | null } | null;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { clinic } = useActiveClinic();
  const today = startOfDay(new Date()).toISOString();
  const tomorrow = startOfDay(addDays(new Date(), 1)).toISOString();

  // KPI data
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard", clinic?.id, today],
    enabled: !!clinic,
    queryFn: async (): Promise<DashboardData> => {
      if (!clinic) return { totalHoje: 0, pendentes: 0, confirmados: 0, proximoLivre: null };
      const { data: agendamentos, error } = await supabase
        .from("agendamentos")
        .select("status, data_horario")
        .eq("clinic_id", clinic.id)
        .gte("data_horario", today)
        .lt("data_horario", tomorrow)
        .neq("status", "cancelado");

      if (error) throw error;

      const totalHoje = agendamentos?.length ?? 0;
      const pendentes = agendamentos?.filter(a => a.status === "pendente").length ?? 0;
      const confirmados = agendamentos?.filter(a => ["confirmado", "presenca_confirmada"].includes(a.status)).length ?? 0;

      const now = new Date();
      let proximoLivre: string | null = null;
      if (totalHoje === 0 && now.getHours() < 18) {
        proximoLivre = "Agora";
      }

      return { totalHoje, pendentes, confirmados, proximoLivre };
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
  });

  // Next appointments today
  const { data: proximosAgendamentos, isLoading: loadingProximos } = useQuery({
    queryKey: ["admin-proximos-agendamentos", clinic?.id, today],
    enabled: !!clinic,
    queryFn: async () => {
      if (!clinic) return [];
      const { data, error } = await supabase
        .from("agendamentos")
        .select("id, data_horario, status, profiles(full_name), procedimentos(procedimento, especialidade)")
        .eq("clinic_id", clinic.id)
        .gte("data_horario", new Date().toISOString())
        .not("status", "in", "(cancelado,realizado,concluido,no_show)")
        .order("data_horario", { ascending: true })
        .limit(5);

      if (error) throw error;
      return (data ?? []) as unknown as Agendamento[];
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
  });

  // Weekly summary
  const { data: weekData } = useQuery({
    queryKey: ["admin-week-summary", clinic?.id, today],
    enabled: !!clinic,
    queryFn: async () => {
      if (!clinic) return [];
      const sevenDaysAgo = startOfDay(subDays(new Date(), 6)).toISOString();
      const tomorrowStr = tomorrow;

      const { data, error } = await supabase
        .from("agendamentos")
        .select("data_horario")
        .eq("clinic_id", clinic.id)
        .gte("data_horario", sevenDaysAgo)
        .lt("data_horario", tomorrowStr)
        .neq("status", "cancelado");

      if (error) throw error;

      // Group by day
      const counts: Record<string, number> = {};
      for (let i = 6; i >= 0; i--) {
        const d = format(subDays(new Date(), i), "yyyy-MM-dd");
        counts[d] = 0;
      }
      (data ?? []).forEach(a => {
        const day = format(new Date(a.data_horario), "yyyy-MM-dd");
        if (counts[day] !== undefined) counts[day]++;
      });

      return Object.entries(counts).map(([date, total]) => ({
        dia: format(new Date(date + "T12:00:00"), "EEE", { locale: ptBR }),
        total,
      }));
    },
    staleTime: 120_000,
  });

  const statusBadge = (status: string) => {
    switch (status) {
      case "pendente":
        return <Badge className="border-transparent bg-peach text-[11px] text-peach-foreground hover:bg-peach">Pendente</Badge>;
      case "confirmado":
        return <Badge className="border-transparent bg-mint text-[11px] text-mint-foreground hover:bg-mint">Confirmado</Badge>;
      case "presenca_confirmada":
        return <Badge className="border-transparent bg-[hsl(var(--cat-3))] text-[11px] text-[hsl(var(--cat-3-fg))] hover:bg-[hsl(var(--cat-3))]">Presença confirmada</Badge>;
      default:
        return <Badge variant="outline" className="text-[11px]">{status}</Badge>;
    }
  };

  const kpis = [
    {
      label: "Consultas hoje",
      value: data?.totalHoje ?? 0,
      icon: CalendarDays,
      hint: "sem contar canceladas",
      tone: "bg-deep text-deep-foreground",
    },
    {
      label: "Aguardando confirmação",
      value: data?.pendentes ?? 0,
      icon: Clock,
      alert: (data?.pendentes ?? 0) > 0,
      hint: (data?.pendentes ?? 0) > 0 ? "confirme com o paciente" : "nada pendente",
      tone: "bg-peach text-peach-foreground",
    },
    {
      label: "Confirmadas",
      value: data?.confirmados ?? 0,
      icon: ClipboardCheck,
      hint: "inclui presença confirmada",
      tone: "bg-mint text-mint-foreground",
    },
  ];

  const sectionTitle = "flex items-center gap-2 font-body text-[15px] font-semibold text-foreground";

  if (isLoading) {
    return (
      <div className="mb-4 space-y-6" aria-busy="true">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-muted" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-[132px] p-5" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const pendentesCount = data?.pendentes ?? 0;
  const hasAlerts = pendentesCount > 0;

  return (
    <div className="mb-4 space-y-6">
      {/* Cabeçalho */}
      <div>
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}
        </p>
        <h2 className="mt-1 font-display text-[32px] leading-tight text-foreground md:text-[36px]">
          Resumo do dia
        </h2>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {kpis.map((kpi, i) => (
          <div key={kpi.label} className={`relative overflow-hidden rounded-[24px] p-4 sm:p-5 ${i === 0 ? "col-span-2 sm:col-span-1" : ""} ${kpi.tone}`}>
            <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full border border-current opacity-15" />
            <div className="relative flex items-center justify-between gap-3">
              <p className="text-sm font-medium opacity-85">{kpi.label}</p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card/20" aria-hidden="true">
                <kpi.icon className="h-4 w-4" />
              </span>
            </div>
            <p className="relative mt-4 font-body text-[40px] font-semibold leading-none tracking-tight tabular-nums sm:text-[48px]">{kpi.value}</p>
            <p className="relative mt-2 flex items-center gap-1.5 text-xs font-medium opacity-80">
              {kpi.alert && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
              {kpi.hint}
            </p>
          </div>
        ))}
      </div>

      {/* Two-column layout for desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Próximos agendamentos */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className={sectionTitle}>
              <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Próximos agendamentos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {loadingProximos ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-12 bg-muted/50 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : !proximosAgendamentos?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="mb-3 rounded-full bg-muted p-4">
                  <CalendarDays className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">Nenhum agendamento futuro</p>
                <p className="mt-1 text-xs text-muted-foreground">Novas marcações aparecem aqui automaticamente.</p>
              </div>
            ) : (
              <>
              <ul className="divide-y divide-border">
                {proximosAgendamentos.map((ag) => (
                  <li
                    key={ag.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="shape-arch w-14 shrink-0 px-2 pb-1.5 pt-2.5 text-center" style={categoryTheme(ag.procedimentos?.especialidade).style}>
                        <p className="text-[15px] font-semibold leading-none tabular-nums">
                          {format(new Date(ag.data_horario), "HH:mm")}
                        </p>
                        <p className="mt-1 text-[11px] font-medium leading-none opacity-80 tabular-nums">
                          {format(new Date(ag.data_horario), "dd/MM")}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {ag.profiles?.full_name ?? "Paciente"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {ag.procedimentos?.procedimento ?? "Procedimento"}
                        </p>
                      </div>
                    </div>
                    {statusBadge(ag.status)}
                  </li>
                ))}
              </ul>
              {(data?.totalHoje ?? 0) > 5 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 w-full text-xs text-muted-foreground"
                  onClick={() => onNavigate?.("calendario")}
                >
                  Ver todos ({data?.totalHoje}) <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Resumo da semana */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className={sectionTitle}>
              <Calendar className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Últimos 7 dias
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {!weekData?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="mb-3 rounded-full bg-muted p-4">
                  <Calendar className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                </div>
                <p className="text-sm text-muted-foreground">Ainda sem agendamentos nos últimos 7 dias.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={188}>
                <BarChart data={weekData} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
                  <XAxis
                    dataKey="dia"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted))" }}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "12px",
                      fontSize: "12px",
                      boxShadow: "var(--shadow-elevated)",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                    formatter={(value: number) => [`${value} agendamentos`, ""]}
                  />
                  <Bar
                    dataKey="total"
                    fill="hsl(var(--primary))"
                    radius={[8, 8, 2, 2]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row: Atenção + Atalhos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Atenção necessária */}
        <Card className={hasAlerts ? "border-amber-500/40" : ""}>
          <CardHeader className="pb-3">
            <CardTitle className={sectionTitle}>
              <AlertCircle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Precisa de atenção
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {!hasAlerts ? (
              <div className="flex items-center gap-3 py-3">
                <div className="rounded-full bg-primary/10 p-2">
                  <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Tudo em dia</p>
                  <p className="text-xs text-muted-foreground">Nenhuma ação pendente.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {pendentesCount > 0 && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-500/10 p-3">
                    <div className="flex items-center gap-2.5">
                      <Clock className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                      <span className="text-sm text-foreground">
                        {pendentesCount} agendamento{pendentesCount > 1 ? "s" : ""} sem confirmação
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 shrink-0 text-xs"
                      onClick={() => onNavigate?.("calendario")}
                    >
                      Abrir calendário
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Atalhos rápidos */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className={sectionTitle}>
              <Stethoscope className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Atalhos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <Button
                variant="outline"
                className="h-auto flex-col items-center gap-2 rounded-xl py-4 text-xs font-medium"
                onClick={() => onNavigate?.("calendario")}
              >
                <CalendarPlus className="!h-5 !w-5 text-primary" aria-hidden="true" />
                Calendário
              </Button>
              <Button
                variant="outline"
                className="h-auto flex-col items-center gap-2 rounded-xl py-4 text-xs font-medium"
                onClick={() => onNavigate?.("profissionais")}
              >
                <UserCircle className="!h-5 !w-5 text-primary" aria-hidden="true" />
                Profissionais
              </Button>
              <Button
                variant="outline"
                className="h-auto flex-col items-center gap-2 rounded-xl py-4 text-xs font-medium"
                onClick={() => onNavigate?.("procedimentos")}
              >
                <Stethoscope className="!h-5 !w-5 text-primary" aria-hidden="true" />
                Procedimentos
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


