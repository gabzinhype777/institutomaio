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
  procedimentos: { procedimento: string } | null;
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
        .select("id, data_horario, status, profiles(full_name), procedimentos(procedimento)")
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
        return <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20 text-[10px]">Pendente</Badge>;
      case "confirmado":
        return <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-[10px]">Confirmado</Badge>;
      case "presenca_confirmada":
        return <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20 text-[10px]">Presença confirmada</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px]">{status}</Badge>;
    }
  };

  const kpis = [
    {
      label: "Hoje",
      value: data?.totalHoje ?? 0,
      icon: CalendarDays,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      label: "Pendentes",
      value: data?.pendentes ?? 0,
      icon: Clock,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-500/10",
      alert: (data?.pendentes ?? 0) > 0,
    },

    {
      label: "Confirmados",
      value: data?.confirmados ?? 0,
      icon: ClipboardCheck,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-500/10",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4 h-20" />
          </Card>
        ))}
      </div>
    );
  }

  const pendentesCount = data?.pendentes ?? 0;
  const hasAlerts = pendentesCount > 0;

  return (
    <div className="space-y-6 mb-4">
      {/* KPIs */}
      <div className="space-y-2">
        <h3 className="text-sm font-display font-semibold text-muted-foreground uppercase tracking-wider">
          Resumo — {format(new Date(), "d 'de' MMMM", { locale: ptBR })}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {kpis.map((kpi) => (
            <Card key={kpi.label} className={`relative overflow-hidden ${kpi.alert ? "ring-1 ring-amber-500/30" : ""}`}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`rounded-xl p-2.5 ${kpi.bgColor}`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-display font-bold text-foreground leading-none">
                    {kpi.value}
                  </p>
                  <p className="text-[10px] font-body uppercase tracking-wider text-muted-foreground mt-0.5">
                    {kpi.label}
                  </p>
                </div>
                {kpi.alert && (
                  <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Two-column layout for desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Próximos agendamentos */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-display font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              Próximos Agendamentos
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
                <div className="rounded-full bg-muted/50 p-4 mb-3">
                  <CalendarDays className="w-8 h-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-body text-muted-foreground">Nenhum agendamento futuro</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Os agendamentos aparecerão aqui</p>
              </div>
            ) : (
              <div className="space-y-2">
                {proximosAgendamentos.map((ag) => (
                  <div
                    key={ag.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="text-center shrink-0">
                        <p className="text-sm font-display font-bold text-foreground leading-none">
                          {format(new Date(ag.data_horario), "dd/MM HH:mm")}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-body text-foreground truncate">
                          {ag.profiles?.full_name ?? "Paciente"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {ag.procedimentos?.procedimento ?? "Procedimento"}
                        </p>
                      </div>
                    </div>
                    {statusBadge(ag.status)}
                  </div>
                ))}
                {(data?.totalHoje ?? 0) > 5 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground"
                    onClick={() => onNavigate?.("calendario")}
                  >
                    Ver todos ({data?.totalHoje}) <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resumo da semana */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-display font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Última Semana
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {!weekData?.length ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="rounded-full bg-muted/50 p-4 mb-3">
                  <Calendar className="w-8 h-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-body text-muted-foreground">Sem dados da semana</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={weekData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <XAxis
                    dataKey="dia"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                    formatter={(value: number) => [`${value} agendamentos`, ""]}
                  />
                  <Bar
                    dataKey="total"
                    fill="hsl(var(--primary))"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={32}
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
        <Card className={hasAlerts ? "ring-1 ring-amber-500/20" : ""}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-display font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Atenção Necessária
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {!hasAlerts ? (
              <div className="flex items-center gap-3 py-4">
                <div className="rounded-full bg-emerald-500/10 p-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-body font-medium text-foreground">Tudo em dia!</p>
                  <p className="text-xs text-muted-foreground">Nenhuma ação pendente</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {pendentesCount > 0 && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-amber-500/5">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span className="text-sm font-body text-foreground">
                        {pendentesCount} agendamento{pendentesCount > 1 ? "s" : ""} sem confirmação
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs h-7"
                      onClick={() => onNavigate?.("calendario")}
                    >
                      Ver <ArrowRight className="w-3 h-3 ml-1" />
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
            <CardTitle className="text-sm font-display font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              Atalhos Rápidos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                variant="outline"
                className="h-auto py-3 flex flex-col items-center gap-1.5 text-xs font-body"
                onClick={() => onNavigate?.("calendario")}
              >
                <CalendarPlus className="w-5 h-5 text-primary" />
                Ver Calendário
              </Button>
              <Button
                variant="outline"
                className="h-auto py-3 flex flex-col items-center gap-1.5 text-xs font-body"
                onClick={() => onNavigate?.("profissionais")}
              >
                <UserCircle className="w-5 h-5 text-primary" />
                Profissionais
              </Button>
              <Button
                variant="outline"
                className="h-auto py-3 flex flex-col items-center gap-1.5 text-xs font-body"
                onClick={() => onNavigate?.("procedimentos")}
              >
                <Stethoscope className="w-5 h-5 text-primary" />
                Procedimentos
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


