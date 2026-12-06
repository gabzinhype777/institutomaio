import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarPlus, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { categoryTheme } from "@/lib/categoryTheme";
import { arquivoIcs, baixarIcs, linkGoogleAgenda } from "@/lib/calendario";
import { Button } from "@/components/ui/button";

interface ProximaConsultaProps {
  onVerConsultas: () => void;
}

type Agendamento = {
  id: string;
  data_horario: string;
  data_horario_fim: string | null;
  status: string;
  procedimentos: { procedimento: string; nome_popular: string | null; especialidade: string } | null;
};

/** Monta o evento de agenda de uma consulta (usado aqui e na lista de consultas). */
export function eventoDaConsulta(a: Agendamento, nomeClinica?: string) {
  const nome = a.procedimentos?.nome_popular || a.procedimentos?.procedimento || "Consulta";
  const inicio = new Date(a.data_horario);
  const fim = a.data_horario_fim ? new Date(a.data_horario_fim) : new Date(inicio.getTime() + 60 * 60_000);
  return {
    uid: a.id,
    titulo: nomeClinica ? `${nome}, ${nomeClinica}` : nome,
    inicio,
    fim,
    detalhes: "Para remarcar ou cancelar, abra Consultas no app da clínica.",
  };
}

/** Atalho no topo do catálogo: a próxima consulta do paciente e o botão de pôr na agenda. */
export function ProximaConsulta({ onVerConsultas }: ProximaConsultaProps) {
  const { user } = useAuth();
  const { data: proxima } = useQuery({
    queryKey: ["meus-agendamentos", user?.id, "proxima"],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agendamentos")
        .select("id, data_horario, data_horario_fim, status, procedimentos(procedimento, nome_popular, especialidade)")
        .eq("user_id", user!.id)
        .in("status", ["pendente", "confirmado", "presenca_confirmada"])
        .gte("data_horario", new Date().toISOString())
        .order("data_horario", { ascending: true })
        .limit(1);
      if (error) throw error;
      return (data?.[0] as Agendamento | undefined) ?? null;
    },
  });

  if (!proxima) return null;

  const tema = categoryTheme(proxima.procedimentos?.especialidade);
  const quando = new Date(proxima.data_horario);
  const evento = eventoDaConsulta(proxima);

  return (
    <section aria-labelledby="proxima-consulta" className="mb-6 flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="shape-arch w-14 shrink-0 pb-2 pt-3 text-center" style={tema.style} aria-hidden="true">
          <p className="text-[11px] font-semibold capitalize leading-none opacity-80">
            {format(quando, "MMM", { locale: ptBR }).replace(".", "")}
          </p>
          <p className="mt-1 text-[24px] font-semibold leading-none tracking-tight tabular-nums">{format(quando, "dd")}</p>
        </div>
        <div className="min-w-0">
          <h2 id="proxima-consulta" className="truncate font-display text-[21px] leading-snug text-foreground">
            Sua próxima consulta: {evento.titulo}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground first-letter:uppercase">
            {format(quando, "EEEE, d 'de' MMMM 'às' HH:mm", { locale: ptBR })}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="h-10">
          <a href={linkGoogleAgenda(evento)} target="_blank" rel="noopener noreferrer">
            <CalendarPlus aria-hidden="true" />
            Google Agenda
          </a>
        </Button>
        <Button type="button" variant="outline" className="h-10" onClick={() => baixarIcs("consulta.ics", arquivoIcs(evento))}>
          <Download aria-hidden="true" />
          iPhone e Outlook
        </Button>
        <Button type="button" variant="ghost" className="h-10" onClick={onVerConsultas}>
          Ver consultas
        </Button>
      </div>
    </section>
  );
}
