import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const chartConfig = {
  valor: { label: "Recebido", color: "var(--chart-1)" },
} satisfies ChartConfig;

const data = {
  mes: [
    { periodo: "Sem 1", valor: 4200 }, { periodo: "Sem 2", valor: 8900 },
    { periodo: "Sem 3", valor: 12600 }, { periodo: "Sem 4", valor: 18610 },
    { periodo: "Atual", valor: 24850 },
  ],
  semana: [
    { periodo: "Seg", valor: 820 }, { periodo: "Ter", valor: 1850 },
    { periodo: "Qua", valor: 2900 }, { periodo: "Qui", valor: 4250 },
    { periodo: "Sex", valor: 6240 },
  ],
};

export function SalesRevenueChart({ period }: { period: "mes" | "semana" }) {
  const reducedMotion = useReducedMotion();
  const chartData = data[period];
  return (
    <section aria-label={`Evolução ilustrativa dos recebimentos ${period === "mes" ? "do mês" : "da semana"}`} className="mt-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm font-semibold">Evolução dos recebimentos</p><p className="mt-1 text-xs text-muted-foreground">Acumulado {period === "mes" ? "no mês" : "na semana"} · exemplo</p></div>
        <motion.span initial={reducedMotion ? false : { opacity: 0, x: -5, y: 5 }} animate={{ opacity: 1, x: 0, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="flex size-9 items-center justify-center rounded-full bg-mint text-mint-foreground"><ArrowUpRight className="size-5" aria-hidden="true" /></motion.span>
      </div>
      <p className="sr-only">Valores acumulados de {chartData.map((item) => `${item.periodo}: ${item.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`).join("; ")}.</p>
      <ChartContainer config={chartConfig} className="mt-3 h-36 w-full aspect-auto" aria-hidden="true">
        <AreaChart data={chartData} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
          <XAxis dataKey="periodo" axisLine={false} tickLine={false} tickMargin={10} fontSize={11} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={(value) => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} />} />
          <Area type="monotone" dataKey="valor" stroke="var(--color-valor)" strokeWidth={3} fill="var(--color-valor)" fillOpacity={0.09} dot={false} activeDot={{ r: 5 }} isAnimationActive={!reducedMotion} animationDuration={1000} />
        </AreaChart>
      </ChartContainer>
    </section>
  );
}
