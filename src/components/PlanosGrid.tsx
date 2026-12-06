import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { descontoAnual, formatCentavos, type Plano } from "@/hooks/useAssinatura";

export type Ciclo = "mensal" | "anual";

interface CicloToggleProps {
  ciclo: Ciclo;
  onChange: (ciclo: Ciclo) => void;
  desconto: number;
  /** Fundo escuro (faixa verde): inverte as cores. */
  onDark?: boolean;
}

/** Escolha entre pagar por mês ou por ano. */
export function CicloToggle({ ciclo, onChange, desconto, onDark = false }: CicloToggleProps) {
  const base = "h-10 rounded-full px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const ativo = onDark ? "bg-mint text-mint-foreground" : "bg-foreground text-background";
  const inativo = onDark ? "text-deep-foreground/80 hover:text-deep-foreground" : "text-foreground/70 hover:text-foreground";
  return (
    <div role="group" aria-label="Forma de cobrança" className={`inline-flex items-center gap-1 rounded-full p-1 ${onDark ? "bg-deep-foreground/10" : "border border-border bg-card"}`}>
      <button type="button" aria-pressed={ciclo === "mensal"} onClick={() => onChange("mensal")} className={`${base} ${ciclo === "mensal" ? ativo : inativo}`}>
        Mensal
      </button>
      <button type="button" aria-pressed={ciclo === "anual"} onClick={() => onChange("anual")} className={`${base} ${ciclo === "anual" ? ativo : inativo}`}>
        Anual{desconto > 0 && <span className="ml-1.5 font-medium opacity-80">{desconto}% off</span>}
      </button>
    </div>
  );
}

interface PlanosGridProps {
  planos: Plano[];
  ciclo: Ciclo;
  /** Texto do botão de cada plano. */
  rotuloBotao: (plano: Plano) => string;
  onEscolher: (plano: Plano) => void;
  /** Plano que a clínica já usa: botão vira "Seu plano" e fica desligado. */
  planoAtual?: string | null;
  desabilitado?: boolean;
  /** Plano cujo botão mostra "Aguarde…". */
  carregandoId?: string | null;
}

/** Cartões dos planos, com o plano em destaque em verde profundo. */
export function PlanosGrid({ planos, ciclo, rotuloBotao, onEscolher, planoAtual, desabilitado, carregandoId }: PlanosGridProps) {
  return (
    <div className="grid gap-3 md:grid-cols-3 md:gap-4">
      {planos.map((plano) => {
        const anual = ciclo === "anual";
        const preco = anual ? plano.preco_anual_centavos : plano.preco_mensal_centavos;
        const porMes = Math.round(plano.preco_anual_centavos / 1200) * 100;
        const atual = planoAtual === plano.id;
        const escuro = plano.destaque;
        const desconto = descontoAnual(plano);
        return (
          <article
            key={plano.id}
            aria-labelledby={`plano-${plano.id}`}
            className={`flex flex-col rounded-3xl p-6 md:p-7 ${escuro ? "bg-deep text-deep-foreground" : "border border-border bg-card text-card-foreground"}`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 id={`plano-${plano.id}`} className="font-display text-[28px] leading-tight">{plano.nome}</h3>
              {escuro && <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-mint-foreground">Mais escolhido</span>}
            </div>
            <p className={`mt-2 text-sm leading-relaxed ${escuro ? "text-deep-foreground/75" : "text-muted-foreground"}`}>{plano.descricao}</p>

            <p className="mt-6 flex items-baseline gap-1.5">
              <span className="text-[40px] font-semibold leading-none tracking-tight tabular-nums">{formatCentavos(preco)}</span>
              <span className={`text-sm ${escuro ? "text-deep-foreground/70" : "text-muted-foreground"}`}>{anual ? "por ano" : "por mês"}</span>
            </p>
            <p className={`mt-2 min-h-[20px] text-[13px] ${escuro ? "text-deep-foreground/70" : "text-muted-foreground"}`}>
              {anual
                ? `Equivale a ${formatCentavos(porMes)} por mês${desconto > 0 ? `, ${desconto}% a menos` : ""}.`
                : plano.implantacao_centavos > 0
                  ? `Implantação de ${formatCentavos(plano.implantacao_centavos)}, cobrada uma vez.`
                  : "Sem taxa de implantação."}
            </p>

            <ul className="mt-6 space-y-2.5 text-[15px]">
              {plano.recursos.map((recurso) => (
                <li key={recurso} className="flex gap-2.5">
                  <Check className={`mt-0.5 h-4 w-4 shrink-0 ${escuro ? "text-mint" : "text-primary"}`} aria-hidden="true" />
                  <span>{recurso}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-7">
              <Button
                type="button"
                onClick={() => onEscolher(plano)}
                disabled={desabilitado || atual || carregandoId === plano.id}
                variant={escuro ? "secondary" : "default"}
                className={`h-12 w-full ${escuro ? "bg-mint text-mint-foreground hover:bg-mint/90" : ""}`}
              >
                {carregandoId === plano.id ? "Aguarde…" : atual ? "Seu plano" : rotuloBotao(plano)}
              </Button>
              {anual && plano.implantacao_centavos > 0 && (
                <p className={`mt-2 text-center text-xs ${escuro ? "text-deep-foreground/65" : "text-muted-foreground"}`}>
                  + implantação de {formatCentavos(plano.implantacao_centavos)}, uma vez.
                </p>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
