import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuracao, formatPreco } from "@/lib/format";

type TipoAgendamento = "livre" | "avaliacao" | "orcamento";

const tipoConfig: Record<TipoAgendamento, { label: string; tag: string | null; variant: "default" | "outline" }> = {
  livre: { label: "Agendar", tag: null, variant: "default" },
  avaliacao: { label: "Solicitar avaliação", tag: "Avaliação necessária", variant: "outline" },
  orcamento: { label: "Solicitar orçamento", tag: "Sob consulta", variant: "outline" },
};

interface ProcedimentoCardProps {
  procedimento: string;
  nomePopular?: string | null;
  especialidade: string;
  preco: number;
  descricao?: string | null;
  duracaoMinutos?: number | null;
  index: number;
  popular?: boolean;
  tipoAgendamento?: TipoAgendamento;
  onAgendar: () => void;
  onViewDetail: () => void;
}

export function ProcedimentoCard({
  procedimento,
  nomePopular,
  preco,
  descricao,
  duracaoMinutos,
  tipoAgendamento = "livre",
  onAgendar,
  onViewDetail,
}: ProcedimentoCardProps) {
  const displayName = nomePopular || procedimento;
  const tipo = tipoConfig[tipoAgendamento] ?? tipoConfig.livre;
  const showPrice = tipoAgendamento !== "orcamento";
  const duracao = formatDuracao(duracaoMinutos);

  return (
    <article className="group relative flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 hover:border-foreground/20 hover:shadow-hover md:p-6">
      <div className="flex min-h-[24px] items-center justify-between gap-3 text-[13px] text-muted-foreground">
        {duracao ? (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">Duração:</span>
            {duracao}
          </span>
        ) : (
          <span />
        )}
        {tipo.tag && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground/70">{tipo.tag}</span>
        )}
      </div>

      <h4 className="mt-4 font-display text-[22px] leading-[1.2] text-card-foreground">
        <button
          type="button"
          onClick={onViewDetail}
          className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {displayName}
        </button>
      </h4>
      <p className="mb-5 mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{descricao || procedimento}</p>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
        <div className="min-w-0">
          {showPrice ? (
            <>
              <span className="block text-xs text-muted-foreground">a partir de</span>
              <span className="mt-1 block font-body text-[20px] font-semibold leading-none tracking-tight text-foreground tabular-nums">
                {formatPreco(preco)}
              </span>
            </>
          ) : (
            <span className="block text-sm text-muted-foreground">Valor sob consulta</span>
          )}
        </div>
        <Button
          type="button"
          variant={tipo.variant}
          onClick={onAgendar}
          aria-label={`${tipo.label}: ${displayName}`}
          className="relative z-10 h-11 shrink-0 rounded-xl px-4"
        >
          {tipo.label}
        </Button>
      </div>
    </article>
  );
}

export function ProcedimentoSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col rounded-2xl border border-border bg-card p-5 md:p-6" aria-hidden="true">
      <div className="h-3.5 w-16 rounded bg-muted" />
      <div className="mt-5 h-6 w-2/3 rounded bg-muted" />
      <div className="mt-3 h-3.5 w-full rounded bg-muted" />
      <div className="mt-2 h-3.5 w-4/5 rounded bg-muted" />
      <div className="mt-6 flex items-end justify-between border-t border-border pt-4">
        <div>
          <div className="h-3 w-14 rounded bg-muted" />
          <div className="mt-2 h-5 w-20 rounded bg-muted" />
        </div>
        <div className="h-11 w-24 rounded-xl bg-muted" />
      </div>
    </div>
  );
}
