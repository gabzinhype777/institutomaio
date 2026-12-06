import { CalendarDays, Check, ChevronDown, LayoutDashboard, UsersRound } from "lucide-react";

const consultas = [
  { hora: "09:00", nome: "Mariana Oliveira", procedimento: "Avaliação", status: "Confirmado" },
  { hora: "10:30", nome: "Camila Santos", procedimento: "Limpeza de pele", status: "Confirmado" },
  { hora: "14:00", nome: "Fernanda Lima", procedimento: "Retorno", status: "Agendado" },
];

export function SalesDashboard() {
  return (
    <div className="relative rounded-[32px] bg-deep p-3 text-deep-foreground sm:p-5" role="img" aria-label="Ilustração de um painel de agenda da Lotada com dados de exemplo">
      <div className="overflow-hidden rounded-[22px] bg-card text-card-foreground">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">L</span> Minha clínica</div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">Visão geral <ChevronDown className="size-3" /></div>
        </div>
        <div className="flex min-h-[330px]">
          <div className="hidden w-14 shrink-0 flex-col items-center gap-5 border-r border-border py-6 text-muted-foreground sm:flex" aria-hidden="true">
            <LayoutDashboard className="size-4 text-primary" /><CalendarDays className="size-4" /><UsersRound className="size-4" />
          </div>
          <div className="min-w-0 flex-1 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs text-muted-foreground">Visão geral da clínica</p><p className="mt-1 font-display text-2xl">Sua agenda, em ordem.</p></div>
              <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-mint-foreground">Hoje</span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Agenda do dia</p><p className="mt-2 text-2xl font-semibold tabular-nums">08 <span className="text-xs font-normal text-muted-foreground">consultas</span></p></div>
              <div className="rounded-2xl bg-background p-4"><p className="text-xs text-muted-foreground">Próximo horário</p><p className="mt-2 text-2xl font-semibold tabular-nums">09:00</p></div>
            </div>
            <div className="mt-6 flex items-center justify-between"><p className="text-sm font-semibold">Próximos atendimentos</p><span className="text-xs text-muted-foreground">Hoje</span></div>
            <div className="mt-2 divide-y divide-border">
              {consultas.map((consulta) => <div key={consulta.hora} className="flex items-center gap-3 py-3"><span className="text-xs font-semibold tabular-nums text-muted-foreground">{consulta.hora}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{consulta.nome}</span><span className="block text-xs text-muted-foreground">{consulta.procedimento}</span></span><span className="hidden items-center gap-1 rounded-full bg-mint px-2 py-1 text-[11px] font-medium text-mint-foreground sm:flex"><Check className="size-3" />{consulta.status}</span></div>)}
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-4 text-xs text-deep-foreground/80"><span>Uma visão mais clara da sua clínica</span><span>Dados ilustrativos</span></div>
    </div>
  );
}
