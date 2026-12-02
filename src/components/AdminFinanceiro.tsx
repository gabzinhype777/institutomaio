import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, parseISO, startOfMonth, endOfMonth, subDays, startOfDay, endOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  TrendingUp, TrendingDown, DollarSign, Users, AlertTriangle,
  Target, Calendar, Award,
} from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, ResponsiveContainer,
  Tooltip, CartesianGrid, Legend,
} from "recharts";
import { motion } from "framer-motion";

type Periodo = "hoje" | "7d" | "mes" | "30d";

const formatBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function AdminFinanceiro() {
  const { clinic } = useActiveClinic();
  const [periodo, setPeriodo] = useState<Periodo>("mes");

  const { dataInicio, dataFim, label } = (() => {
    const hoje = new Date();
    switch (periodo) {
      case "hoje":
        return { dataInicio: startOfDay(hoje), dataFim: endOfDay(hoje), label: "Hoje" };
      case "7d":
        return { dataInicio: subDays(hoje, 6), dataFim: hoje, label: "Últimos 7 dias" };
      case "30d":
        return { dataInicio: subDays(hoje, 29), dataFim: hoje, label: "Últimos 30 dias" };
      default:
        return { dataInicio: startOfMonth(hoje), dataFim: endOfMonth(hoje), label: "Este mês" };
    }
  })();

  const di = format(dataInicio, "yyyy-MM-dd");
  const df = format(dataFim, "yyyy-MM-dd");

  const { data: metricas, isLoading: loadingMetricas } = useQuery({
    queryKey: ["dashboard-metricas", clinic?.id, di, df],
    enabled: !!clinic?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("dashboard_metricas", {
        _clinic_id: clinic!.id,
        _data_inicio: di,
        _data_fim: df,
      });
      if (error) throw error;
      return data as {
        faturamento: number; despesas: number; lucro: number;
        total_atendimentos: number; total_no_show: number; taxa_no_show: number;
        ticket_medio: number; novos_clientes: number;
      };
    },
  });

  const { data: faturamentoDiario } = useQuery({
    queryKey: ["faturamento-diario", clinic?.id, di, df],
    enabled: !!clinic?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("faturamento_diario", {
        _clinic_id: clinic!.id,
        _data_inicio: di,
        _data_fim: df,
      });
      if (error) throw error;
      return (data ?? []).map((r: any) => ({
        dia: format(parseISO(r.dia), "dd/MM"),
        faturamento: Number(r.faturamento),
        atendimentos: Number(r.atendimentos),
      }));
    },
  });

  const { data: rankingServicos } = useQuery({
    queryKey: ["ranking-servicos", clinic?.id, di, df],
    enabled: !!clinic?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ranking_servicos", {
        _clinic_id: clinic!.id,
        _data_inicio: di,
        _data_fim: df,
      });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: rankingProfissionais } = useQuery({
    queryKey: ["ranking-profissionais", clinic?.id, di, df],
    enabled: !!clinic?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ranking_profissionais", {
        _clinic_id: clinic!.id,
        _data_inicio: di,
        _data_fim: df,
      });
      if (error) throw error;
      return data ?? [];
    },
  });

  const kpis = [
    {
      label: "Faturamento",
      value: formatBRL(metricas?.faturamento ?? 0),
      icon: DollarSign,
      tone: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "Lucro",
      value: formatBRL(metricas?.lucro ?? 0),
      icon: TrendingUp,
      tone: (metricas?.lucro ?? 0) >= 0
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600 dark:text-rose-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/30",
    },
    {
      label: "Despesas",
      value: formatBRL(metricas?.despesas ?? 0),
      icon: TrendingDown,
      tone: "text-rose-600 dark:text-rose-400",
      bg: "bg-rose-50 dark:bg-rose-950/30",
    },
    {
      label: "Ticket Médio",
      value: formatBRL(metricas?.ticket_medio ?? 0),
      icon: Target,
      tone: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950/30",
    },
    {
      label: "Atendimentos",
      value: String(metricas?.total_atendimentos ?? 0),
      icon: Calendar,
      tone: "text-sky-600 dark:text-sky-400",
      bg: "bg-sky-50 dark:bg-sky-950/30",
    },
    {
      label: "Novos clientes",
      value: String(metricas?.novos_clientes ?? 0),
      icon: Users,
      tone: "text-violet-600 dark:text-violet-400",
      bg: "bg-violet-50 dark:bg-violet-950/30",
    },
    {
      label: "No-show",
      value: `${metricas?.taxa_no_show ?? 0}%`,
      icon: AlertTriangle,
      tone: (metricas?.taxa_no_show ?? 0) > 15
        ? "text-rose-600 dark:text-rose-400"
        : "text-muted-foreground",
      bg: "bg-muted/40",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-display font-semibold tracking-wide">Financeiro & BI</h2>
          <p className="text-sm text-muted-foreground font-body">{label} · {format(dataInicio, "dd MMM", { locale: ptBR })} – {format(dataFim, "dd MMM yyyy", { locale: ptBR })}</p>
        </div>
        <Tabs value={periodo} onValueChange={(v) => setPeriodo(v as Periodo)}>
          <TabsList>
            <TabsTrigger value="hoje">Hoje</TabsTrigger>
            <TabsTrigger value="7d">7d</TabsTrigger>
            <TabsTrigger value="mes">Mês</TabsTrigger>
            <TabsTrigger value="30d">30d</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map((k, i) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-body">{k.label}</p>
                    <p className={`text-lg font-display font-semibold tracking-tight truncate ${k.tone}`}>
                      {loadingMetricas ? "..." : k.value}
                    </p>
                  </div>
                  <div className={`p-2 rounded-xl ${k.bg}`}>
                    <k.icon className={`w-4 h-4 ${k.tone}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Faturamento diário */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-display tracking-wide">Evolução do faturamento</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 -ml-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={faturamentoDiario ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="dia" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickFormatter={(v) => `R$${v}`} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 12,
                  }}
                  formatter={(v: number, name) => name === "faturamento" ? formatBRL(v) : v}
                />
                <Legend />
                <Line type="monotone" dataKey="faturamento" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Rankings */}
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display tracking-wide flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" /> Top serviços
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(rankingServicos ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Sem dados no período</p>
            ) : (
              <ul className="space-y-2">
                {(rankingServicos ?? []).slice(0, 5).map((s: any, i: number) => (
                  <li key={s.procedimento_id} className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-muted/40">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-display flex items-center justify-center shrink-0">{i + 1}</span>
                      <span className="text-sm font-body truncate">{s.nome}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-display font-semibold">{formatBRL(Number(s.receita))}</p>
                      <p className="text-[10px] text-muted-foreground">{s.total_atendimentos} atend.</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display tracking-wide flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" /> Top profissionais
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(rankingProfissionais ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Sem dados no período</p>
            ) : (
              <ul className="space-y-2">
                {(rankingProfissionais ?? []).slice(0, 5).map((p: any, i: number) => (
                  <li key={p.profissional_id} className="flex items-center justify-between gap-3 p-2 rounded-lg hover:bg-muted/40">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-display flex items-center justify-center shrink-0">{i + 1}</span>
                      <span className="text-sm font-body truncate">{p.nome}</span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-display font-semibold">{formatBRL(Number(p.receita))}</p>
                      <p className="text-[10px] text-muted-foreground">{p.total_atendimentos} atend.</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
