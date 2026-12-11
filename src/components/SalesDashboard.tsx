import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDays, Check, ChevronRight, LayoutDashboard, Pause, Play, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSalesDemo } from "@/hooks/useSalesDemo";

const consultas = [
  [
    { hora: "09:00", nome: "Mariana Oliveira", procedimento: "Avaliação", status: "Confirmado" },
    { hora: "10:30", nome: "Camila Santos", procedimento: "Limpeza de pele", status: "Confirmado" },
    { hora: "14:00", nome: "Fernanda Lima", procedimento: "Retorno", status: "Agendado" },
  ],
  [
    { hora: "09:00", nome: "Mariana Oliveira", procedimento: "Avaliação", status: "Confirmado" },
    { hora: "10:30", nome: "Camila Santos", procedimento: "Limpeza de pele", status: "Confirmado" },
    { hora: "11:30", nome: "Juliana Martins", procedimento: "Avaliação", status: "Novo" },
  ],
  [
    { hora: "10:30", nome: "Camila Santos", procedimento: "Limpeza de pele", status: "Confirmado" },
    { hora: "11:30", nome: "Juliana Martins", procedimento: "Avaliação", status: "Confirmado" },
    { hora: "14:00", nome: "Fernanda Lima", procedimento: "Retorno", status: "Agendado" },
  ],
  [
    { hora: "11:30", nome: "Juliana Martins", procedimento: "Avaliação", status: "Confirmado" },
    { hora: "14:00", nome: "Fernanda Lima", procedimento: "Retorno", status: "Confirmado" },
    { hora: "15:30", nome: "Ana Beatriz", procedimento: "Primeira consulta", status: "Novo" },
  ],
];

const views = [
  { id: "visao", label: "Visão geral", icon: LayoutDashboard },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "pacientes", label: "Pacientes", icon: UsersRound },
] as const;
type View = (typeof views)[number]["id"];

export function SalesDashboard() {
  const [active, setActive] = useState<View>("visao");
  const reducedMotion = useReducedMotion();
  const { ref, step, paused, setPaused } = useSalesDemo();
  const selected = views.find((view) => view.id === active)!;
  const currentAppointments = consultas[step];

  return (
    <div ref={ref} className="sales-dashboard relative rounded-[32px] bg-deep p-3 text-deep-foreground sm:p-5" aria-label="Demonstração interativa do painel Lotada">
      <div className="overflow-hidden rounded-[22px] bg-card text-card-foreground shadow-elevated">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div className="flex items-center gap-2 text-sm font-semibold"><span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">L</span> Minha clínica</div>
          <span className="rounded-full bg-mint px-3 py-1 text-xs font-medium text-mint-foreground">Demonstração</span>
        </div>
        <div className="flex min-h-[350px] flex-col sm:flex-row">
          <nav aria-label="Explorar demonstração" className="flex gap-1 border-b border-border p-2 sm:w-16 sm:shrink-0 sm:flex-col sm:items-center sm:border-b-0 sm:border-r sm:py-5">
            {views.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-label={label} aria-pressed={active === id} onClick={() => setActive(id)} className={cn("relative isolate flex h-10 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-10 sm:flex-none sm:p-0", active === id ? "text-primary-foreground" : "text-muted-foreground hover:bg-mint hover:text-mint-foreground")}>
                {active === id && <motion.span layoutId="sales-hero-active" className="absolute inset-0 -z-10 rounded-xl bg-primary" transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
                <Icon className="size-4 shrink-0" aria-hidden="true" /><span className="sm:sr-only">{label}</span>
              </button>
            ))}
          </nav>
          <div className="min-w-0 flex-1 p-5 sm:p-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={active} initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-xs text-muted-foreground">{selected.label} da clínica</p><p className="mt-1 font-display text-2xl">{active === "visao" ? "Sua agenda, em ordem." : active === "agenda" ? "Cada horário no lugar." : "Cuidado que continua."}</p></div>
                  <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-mint-foreground">Hoje</span>
                </div>
                {active === "visao" && <><div className="mt-6 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Agenda do dia</p><p className="mt-2 text-2xl font-semibold tabular-nums">{String(8 + (step > 0 ? 1 : 0) + (step > 2 ? 1 : 0)).padStart(2, "0")} <span className="text-xs font-normal text-muted-foreground">consultas</span></p></div><div className="rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Próximo horário</p><p className="mt-2 text-2xl font-semibold tabular-nums">{currentAppointments[0].hora}</p></div></div><p className="mt-6 text-sm font-semibold">Próximos atendimentos</p></>}
                {active === "agenda" && <div className="mt-6 rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Agenda de hoje</p><p className="mt-1 text-sm font-semibold">Seus próximos horários, em uma só visão</p></div>}
                {active === "pacientes" && <div className="mt-6 rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Relacionamento com pacientes</p><p className="mt-1 text-sm font-semibold">Histórico e próximos atendimentos</p></div>}
                <div className="mt-2 divide-y divide-border" aria-label="Exemplos de atendimentos">
                  <AnimatePresence initial={false} mode="popLayout">
                    {currentAppointments.map((consulta) => <motion.div layout={!reducedMotion} key={consulta.nome} initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.35 }} className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors duration-200 hover:bg-secondary"><span className="w-12 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">{active === "pacientes" ? consulta.nome.split(" ").map((n) => n[0]).join("") : consulta.hora}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{consulta.nome}</span><span className="block text-xs text-muted-foreground">{consulta.procedimento}</span></span><span className="flex items-center gap-1 rounded-full bg-mint px-2 py-1 text-[11px] font-medium text-mint-foreground"><Check className="size-3" aria-hidden="true" />{consulta.status}</span></motion.div>)}
                  </AnimatePresence>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-1 pt-4 text-xs text-deep-foreground/80"><span className="flex items-center gap-1">Explore o painel <ChevronRight className="size-3" aria-hidden="true" /> · Dados ilustrativos</span>{!reducedMotion && <button type="button" onClick={() => setPaused(!paused)} className="inline-flex items-center gap-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-foreground" aria-label={paused ? "Retomar animação da demonstração" : "Pausar animação da demonstração"}>{paused ? <Play className="size-3" aria-hidden="true" /> : <Pause className="size-3" aria-hidden="true" />}{paused ? "Retomar" : "Pausar"}</button>}</div>
    </div>
  );
}
