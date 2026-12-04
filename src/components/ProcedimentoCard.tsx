import { Clock, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuracao, formatPreco } from "@/lib/format";
import { categoryTheme } from "@/lib/categoryTheme";

type TipoAgendamento = "livre" | "avaliacao" | "orcamento";

const tipoConfig: Record<TipoAgendamento, { label: string; tag: string | null; variant: "default" | "outline" }> = {
  livre: { label: "Agendar", tag: null, variant: "default" },
  avaliacao: { label: "Solicitar avaliação", tag: "Avaliação necessária", variant: "outline" },
  orcamento: { label: "Solicitar orçamento", tag: "Valor sob consulta", variant: "outline" },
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
  especialidade,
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
  const cat = categoryTheme(especialidade);

  return (
    <article className="group relative flex h-full min-w-0 flex-col rounded-[22px] border border-border bg-card p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-hover md:p-6">
      <div className="flex min-h-[24px] items-center gap-3 text-[13px] text-muted-foreground">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cat.ink }} aria-hidden="true" />
        <span className="sr-only">{especialidade}</span>
        {duracao && (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">Duração:</span>
            {duracao}
          </span>
        )}
      </div>

      <h4 className="mt-4 font-display text-[23px] leading-[1.15] text-card-foreground">
        <button
          type="button"
          onClick={onViewDetail}
          className="text-left after:absolute after:inset-0 after:rounded-[22px] after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {displayName}
        </button>
      </h4>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{descricao || procedimento}</p>
      {tipo.tag && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-foreground/70">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          {tipo.tag}
        </p>
      )}

      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <div className="min-w-0">
          {showPrice ? (
            <>
              <span className="block text-xs text-muted-foreground">a partir de</span>
              <span className="mt-1 block text-[21px] font-semibold leading-none tracking-tight text-foreground tabular-nums">
                {formatPreco(preco)}
              </span>
            </>
          ) : (
            <span className="block text-sm text-muted-foreground">Sob consulta</span>
          )}
        </div>
        <Button
          type="button"
          variant={tipo.variant}
          onClick={onAgendar}
          aria-label={`${tipo.label}: ${displayName}`}
          className="relative z-10 h-11 shrink-0 px-5"
        >
          {tipo.label}
        </Button>
      </div>
    </article>
  );
}

export function ProcedimentoSkeleton() {
  return (
    <div className="flex h-full animate-pulse flex-col rounded-[22px] border border-border bg-card p-5 md:p-6" aria-hidden="true">
      <div className="h-3.5 w-24 rounded-full bg-muted" />
      <div className="mt-5 h-6 w-2/3 rounded bg-muted" />
      <div className="mt-3 h-3.5 w-full rounded bg-muted" />
      <div className="mt-2 h-3.5 w-4/5 rounded bg-muted" />
      <div className="mt-6 flex items-end justify-between">
        <div>
          <div className="h-3 w-14 rounded bg-muted" />
          <div className="mt-2 h-5 w-20 rounded bg-muted" />
        </div>
        <div className="h-11 w-24 rounded-full bg-muted" />
      </div>
    </div>
  );
}
