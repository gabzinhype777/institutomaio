import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceDot, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const chartConfig = {
  valor: { label: "Recebido", color: "var(--chart-1)" },
} satisfies ChartConfig;

const data = {
  mes: [
    { periodo: "01", valor: 1200 }, { periodo: "04", valor: 2900 },
    { periodo: "07", valor: 4200 }, { periodo: "10", valor: 6250 },
    { periodo: "13", valor: 8900 }, { periodo: "16", valor: 10300 },
    { periodo: "19", valor: 12600 }, { periodo: "22", valor: 14800 },
    { periodo: "25", valor: 18610 }, { periodo: "28", valor: 21400 },
    { periodo: "31", valor: 24850 },
  ],
  semana: [
    { periodo: "Seg", valor: 820 }, { periodo: "Ter", valor: 1850 },
    { periodo: "Qua", valor: 2900 }, { periodo: "Qui", valor: 4250 },
    { periodo: "Sex", valor: 6240 },
  ],
};

const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function SalesRevenueChart({ period }: { period: "mes" | "semana" }) {
  const reducedMotion = useReducedMotion();
  const gradientId = useId().replace(/:/g, "");
  const chartData = data[period];
  const last = chartData[chartData.length - 1];

  return (
    <section aria-label={`Evolução ilustrativa dos recebimentos ${period === "mes" ? "do mês" : "da semana"}`} className="mt-4 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">Evolução dos recebimentos</p>
          <p className="mt-1 text-xs text-muted-foreground">Acumulado {period === "mes" ? "no mês" : "na semana"} · dados ilustrativos</p>
        </div>
        <motion.div key={period} initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -8, y: 8 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }} className="flex items-center gap-2 rounded-full bg-mint px-3 py-2 text-xs font-semibold text-mint-foreground">
          <ArrowUpRight className="size-4" aria-hidden="true" /> {money(last.valor)} acumulados
        </motion.div>
      </div>
      <p className="sr-only">Valores acumulados de {chartData.map((item) => `${item.periodo}: ${money(item.valor)}`).join("; ")}.</p>
      <ChartContainer config={chartConfig} className="mt-5 h-56 w-full aspect-auto sm:h-64" aria-hidden="true">
        <AreaChart key={period} data={chartData} margin={{ top: 20, right: 18, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-valor)" stopOpacity={0.25} />
              <stop offset="95%" stopColor="var(--color-valor)" stopOpacity={0.015} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
          <XAxis dataKey="periodo" axisLine={false} tickLine={false} tickMargin={12} minTickGap={20} fontSize={11} />
          <YAxis axisLine={false} tickLine={false} tickMargin={8} width={48} fontSize={11} tickFormatter={(value: number) => value === 0 ? "0" : `${Math.round(value / 1000)} mil`} />
          <ChartTooltip cursor={{ stroke: "hsl(var(--primary) / 0.25)", strokeWidth: 1, strokeDasharray: "4 4" }} content={<ChartTooltipContent formatter={(value) => money(Number(value))} />} />
          <Area type="monotone" dataKey="valor" stroke="var(--color-valor)" strokeWidth={3} strokeLinecap="round" fill={`url(#${gradientId})`} dot={false} activeDot={{ r: 6, strokeWidth: 3, stroke: "hsl(var(--card))" }} isAnimationActive={!reducedMotion} animationDuration={1400} animationEasing="ease-out" />
          <ReferenceDot x={last.periodo} y={last.valor} r={5} fill="var(--color-valor)" stroke="hsl(var(--card))" strokeWidth={3} />
        </AreaChart>
      </ChartContainer>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" /> Recebimentos acumulados</span>
        <span>{period === "mes" ? "Maio · visão mensal" : "Seg a sex · visão semanal"}</span>
      </div>
    </section>
  );
}
