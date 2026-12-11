import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDownLeft, ArrowRight, CalendarDays, Check, ChevronRight, CircleDollarSign, Clock3, Pause, Play, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { SalesRevenueChart } from "@/components/SalesRevenueChart";
import { useSalesDemo } from "@/hooks/useSalesDemo";

const days = [
  { day: "Seg", date: "12" }, { day: "Ter", date: "13" }, { day: "Qua", date: "14" },
  { day: "Qui", date: "15" }, { day: "Sex", date: "16" },
];
const appointments = [
  [{ name: "Mariana Oliveira", service: "Avaliação", time: "09:00" }, { name: "Ana Carolina", service: "Limpeza de pele", time: "10:00" }, { name: "Juliana Martins", service: "Retorno", time: "11:00" }, { name: "Beatriz Souza", service: "Avaliação", time: "14:00" }, { name: "Paula Mendes", service: "Procedimento", time: "15:00" }],
  [{ name: "Camila Santos", service: "Avaliação", time: "09:00" }, { name: "Fernanda Lima", service: "Retorno", time: "10:00" }, { name: "Larissa Alves", service: "Limpeza de pele", time: "11:00" }, { name: "Isabela Rocha", service: "Avaliação", time: "14:00" }, { name: "Renata Silva", service: "Procedimento", time: "15:00" }],
  [{ name: "Carla Duarte", service: "Limpeza de pele", time: "09:00" }, { name: "Luiza Martins", service: "Avaliação", time: "10:00" }, { name: "Marina Costa", service: "Retorno", time: "11:00" }, { name: "Patrícia Dias", service: "Procedimento", time: "14:00" }, { name: "Amanda Reis", service: "Avaliação", time: "15:00" }],
  [{ name: "Natália Melo", service: "Retorno", time: "09:00" }, { name: "Aline Freitas", service: "Avaliação", time: "10:00" }, { name: "Letícia Barros", service: "Procedimento", time: "11:00" }, { name: "Gabriela Lima", service: "Limpeza de pele", time: "14:00" }, { name: "Priscila Luz", service: "Retorno", time: "15:00" }],
  [{ name: "Bruna Oliveira", service: "Avaliação", time: "09:00" }, { name: "Daniela Rocha", service: "Procedimento", time: "10:00" }, { name: "Carolina Silva", service: "Retorno", time: "11:00" }, { name: "Vanessa Moraes", service: "Avaliação", time: "14:00" }, { name: "Flávia Santos", service: "Limpeza de pele", time: "15:00" }],
];
const tabs = [
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "financeiro", label: "Financeiro", icon: CircleDollarSign },
  { id: "pacientes", label: "Pacientes", icon: UsersRound },
] as const;
type Tab = (typeof tabs)[number]["id"];

function Agenda() {
  const [selectedDay, setSelectedDay] = useState(1);
  const { ref, step, paused, setPaused, reducedMotion } = useSalesDemo();
  const newAppointments = [
    { name: "Sofia Almeida", service: "Primeira consulta", time: "13:00" },
    { name: "Laura Ribeiro", service: "Avaliação", time: "16:30" },
  ];
  const added = step === 0 ? [] : step === 1 ? newAppointments.slice(0, 1) : newAppointments;
  const dayAppointments = [...appointments[selectedDay], ...added].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div ref={ref}>
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-muted-foreground">Sua semana de atendimentos</p><h3 className="mt-1 font-display text-2xl sm:text-3xl">Agenda da clínica</h3></div><span className="rounded-full bg-mint px-3 py-1.5 text-sm font-medium text-mint-foreground">12 a 16 de maio</span></div>
      <div className="mt-6 grid grid-cols-5 gap-1.5 sm:gap-3" aria-label="Selecione um dia da agenda">
        {days.map((day, index) => <button type="button" key={day.day} onClick={() => setSelectedDay(index)} aria-pressed={selectedDay === index} aria-label={`${day.day}, ${day.date} de maio`} className={cn("rounded-xl border p-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-3", selectedDay === index ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-card-foreground hover:bg-secondary")}><span className="block text-xs sm:text-sm">{day.day}</span><span className="block text-lg font-semibold tabular-nums sm:text-xl">{day.date}</span><span className="block text-[10px] sm:text-xs">{index === selectedDay ? dayAppointments.length : 5} horários</span></button>)}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{days[selectedDay].day}, {days[selectedDay].date} de maio</p><p className="mt-1 text-xs text-muted-foreground">{dayAppointments.length} atendimentos · simulação</p></div>{!reducedMotion && <button type="button" onClick={() => setPaused(!paused)} className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={paused ? "Retomar animação da agenda" : "Pausar animação da agenda"}>{paused ? <Play className="size-3" aria-hidden="true" /> : <Pause className="size-3" aria-hidden="true" />}{paused ? "Retomar" : "Pausar"}</button>}</div>
      <div className="mt-2 divide-y divide-border" aria-label="Atendimentos ilustrativos">
        <AnimatePresence initial={false} mode="popLayout">
          {dayAppointments.map((item, index) => <motion.div layout={!reducedMotion} key={`${selectedDay}-${item.name}`} initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors duration-200 hover:bg-secondary"><span className="w-12 shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">{item.time}</span><span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold", index % 2 ? "bg-secondary text-secondary-foreground" : "bg-mint text-mint-foreground")}>{item.name.split(" ").slice(0, 2).map(part => part[0]).join("")}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.name}</span><span className="block truncate text-xs text-muted-foreground">{item.service}</span></span><span className="rounded-full bg-mint px-2.5 py-1 text-xs font-medium text-mint-foreground">{added.some((addedItem) => addedItem.name === item.name) ? "Novo" : "Confirmado"}</span><ChevronRight className="hidden size-4 shrink-0 text-muted-foreground sm:block" aria-hidden="true" /></motion.div>)}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Financeiro() {
  const [period, setPeriod] = useState<"mes" | "semana">("mes");
  const reducedMotion = useReducedMotion();
  const month = period === "mes";
  const rows = month ? [
    { name: "Mariana Oliveira", service: "Avaliação", value: "R$ 250,00" }, { name: "Camila Santos", service: "Limpeza de pele", value: "R$ 320,00" }, { name: "Fernanda Lima", service: "Retorno", value: "R$ 180,00" },
  ] : [
    { name: "Ana Carolina", service: "Limpeza de pele", value: "R$ 320,00" }, { name: "Juliana Martins", service: "Avaliação", value: "R$ 250,00" }, { name: "Paula Mendes", service: "Procedimento", value: "R$ 480,00" },
  ];
  return <div>
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm text-muted-foreground">Acompanhe as movimentações</p><h3 className="mt-1 font-display text-2xl sm:text-3xl">Financeiro em dia</h3></div><div className="flex rounded-full bg-secondary p-1" aria-label="Período financeiro">{([{ id: "semana", label: "Semana" }, { id: "mes", label: "Mês" }] as const).map(item => <button key={item.id} type="button" aria-pressed={period === item.id} onClick={() => setPeriod(item.id)} className={cn("relative isolate rounded-full px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", period === item.id ? "text-card-foreground" : "text-muted-foreground hover:text-foreground")}>{period === item.id && <motion.span layoutId="sales-period-active" className="absolute inset-0 -z-10 rounded-full bg-card shadow-soft" transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 450, damping: 35 }} />}{item.label}</button>)}</div></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-deep p-5 text-deep-foreground"><p className="text-sm text-deep-foreground/75">Recebimentos {month ? "do mês" : "da semana"}</p><p className="mt-3 text-3xl font-semibold tabular-nums">{month ? "R$ 24.850" : "R$ 6.240"}<span className="text-base">,00</span></p><p className="mt-3 flex items-center gap-1.5 text-sm text-deep-foreground/80"><ArrowDownLeft className="size-4" aria-hidden="true" /> Entradas registradas</p></div><div className="rounded-2xl bg-mint p-5 text-mint-foreground"><p className="text-sm">A receber</p><p className="mt-3 text-3xl font-semibold tabular-nums">{month ? "R$ 4.320" : "R$ 1.180"}<span className="text-base">,00</span></p><p className="mt-3 flex items-center gap-1.5 text-sm"><Clock3 className="size-4" aria-hidden="true" /> Valores previstos</p></div></div>
    <SalesRevenueChart period={period} />
    <div className="mt-6 flex items-center justify-between"><p className="text-sm font-semibold">Últimas movimentações</p><span className="text-xs text-muted-foreground">Exemplo</span></div><div className="mt-2 divide-y divide-border">{rows.map(row => <div key={row.name} className="flex items-center gap-3 rounded-xl px-2 py-4 transition-colors duration-200 hover:bg-secondary"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-mint text-mint-foreground"><Check className="size-4" aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{row.name}</span><span className="block text-xs text-muted-foreground">{row.service} · Recebido</span></span><span className="text-sm font-semibold tabular-nums">{row.value}</span></div>)}</div>
  </div>;
}

function Pacientes() {
  const patients = [
    { name: "Mariana Oliveira", detail: "Próximo atendimento · hoje, 09:00", initials: "MO" },
    { name: "Camila Santos", detail: "Último atendimento · 8 de maio", initials: "CS" },
    { name: "Fernanda Lima", detail: "Próximo atendimento · amanhã, 14:00", initials: "FL" },
    { name: "Juliana Martins", detail: "Último atendimento · 2 de maio", initials: "JM" },
    { name: "Ana Carolina", detail: "Próximo atendimento · sexta, 10:00", initials: "AC" },
  ];
  return <div><p className="text-sm text-muted-foreground">Relacionamento que continua</p><h3 className="mt-1 font-display text-2xl sm:text-3xl">Seus pacientes, por perto</h3><div className="mt-6 rounded-2xl bg-mint p-5 text-mint-foreground"><p className="text-sm">Tudo em um só lugar</p><p className="mt-1 text-lg font-semibold">Histórico e próximos atendimentos</p></div><div className="mt-4 divide-y divide-border">{patients.map((patient, index) => <div key={patient.name} className="flex items-center gap-3 rounded-xl px-2 py-4 transition-colors duration-200 hover:bg-secondary"><span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold", index % 2 ? "bg-peach text-peach-foreground" : "bg-mint text-mint-foreground")}>{patient.initials}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{patient.name}</span><span className="block truncate text-xs text-muted-foreground">{patient.detail}</span></span><ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" /></div>)}</div></div>;
}

export function SalesInteractivePanel() {
  const [active, setActive] = useState<Tab>("agenda");
  const reducedMotion = useReducedMotion();
  return <div className="overflow-hidden rounded-3xl bg-card text-card-foreground shadow-elevated">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground">L</span><div><p className="text-sm font-semibold">Minha clínica</p><p className="text-xs text-muted-foreground">Painel demonstrativo</p></div></div><span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">Dados ilustrativos</span></div>
    <div className="flex flex-col md:flex-row"><nav aria-label="Explorar o painel demonstrativo" className="flex gap-1 overflow-x-auto border-b border-border p-3 md:w-48 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:p-4">{tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => setActive(id)} aria-pressed={active === id} className={cn("relative isolate flex shrink-0 items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active === id ? "text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>{active === id && <motion.span layoutId="sales-panel-active" className="absolute inset-0 -z-10 rounded-xl bg-primary" transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}<Icon className="size-4" aria-hidden="true" />{label}</button>)}</nav><div className="min-h-[540px] min-w-0 flex-1 p-5 sm:p-7"><AnimatePresence mode="wait" initial={false}><motion.div key={active} initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
      {active === "agenda" ? <Agenda /> : active === "financeiro" ? <Financeiro /> : <Pacientes />}
    </motion.div></AnimatePresence></div></div>
    <div className="flex items-center justify-between gap-3 border-t border-border bg-background px-5 py-4 text-sm text-muted-foreground sm:px-7"><span>Explore as abas e descubra a Lotada.</span><a href="#planos" className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline">Ver planos <ArrowRight className="size-4" aria-hidden="true" /></a></div>
  </div>;
}
