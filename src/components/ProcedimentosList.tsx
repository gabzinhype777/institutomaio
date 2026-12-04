import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProcedimentoCard, ProcedimentoSkeleton } from "./ProcedimentoCard";
import { ProcedimentoDetail } from "./ProcedimentoDetail";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ChevronDown, ChevronUp } from "lucide-react";
import { AssistenteProcedimentos } from "./AssistenteProcedimentos";
import { sortByCategory } from "@/lib/categoryOrder";

interface ProcedimentosListProps {
  onAgendar: (procedimentoId: number, nome: string, tipoAgendamento?: string) => void;
}

export function ProcedimentosList({ onAgendar }: ProcedimentosListProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [selectedProcedimento, setSelectedProcedimento] = useState<any>(null);

  const { data: procedimentos, isLoading, error } = useQuery({
    queryKey: ["procedimentos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("procedimentos")
        .select("*")
        .eq("ativo", true)
        .order("especialidade");
      if (error) throw error;
      return data;
    },
  });

  const categories = useMemo(() => {
    if (!procedimentos) return [];
    return [...new Set(procedimentos.map((p) => p.especialidade))].filter(c => c !== "Avaliação").sort(sortByCategory);
  }, [procedimentos]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of procedimentos ?? []) {
      if (p.especialidade === "Avaliação") continue;
      counts[p.especialidade] = (counts[p.especialidade] ?? 0) + 1;
    }
    return counts;
  }, [procedimentos]);

  const totalProcedimentos = useMemo(
    () => Object.values(categoryCounts).reduce((sum, n) => sum + n, 0),
    [categoryCounts],
  );

  const grouped = useMemo(() => {
    if (!procedimentos) return {};
    let result = procedimentos.filter(p => p.especialidade !== "Avaliação");
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          (p.nome_popular || p.procedimento).toLowerCase().includes(q) ||
          p.procedimento.toLowerCase().includes(q) ||
          p.especialidade.toLowerCase().includes(q)
      );
    }

    const groups: Record<string, typeof result> = {};
    for (const p of result) {
      if (!groups[p.especialidade]) groups[p.especialidade] = [];
      groups[p.especialidade].push(p);
    }
    return groups;
  }, [procedimentos, search]);

  const visibleCategories = activeCategory
    ? [activeCategory].filter((c) => grouped[c])
    : Object.keys(grouped).sort(sortByCategory);

  const avaliacaoProc = procedimentos?.find((p) => p.especialidade === "Avaliação");

  if (error) {
    return (
      <div className="py-16 text-center">
        <p className="font-body text-destructive">Não foi possível carregar os procedimentos. Atualize a página para tentar de novo.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Abertura */}
      <section
        aria-labelledby="procedimentos-titulo"
        className="grid gap-6 pb-8 pt-3 md:pb-10 md:pt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end lg:gap-12"
      >
        <div className="min-w-0">
          <h2
            id="procedimentos-titulo"
            className="max-w-[12ch] font-display text-[42px] leading-[1.02] text-foreground sm:text-[52px] md:text-[64px]"
          >
            Seu sorriso, no seu tempo.
          </h2>
          <p className="mt-4 max-w-[34rem] text-base leading-relaxed text-muted-foreground text-pretty md:mt-5 md:text-[17px]">
            Escolha o procedimento, veja valor e duração e marque seu horário online, sem esperar resposta no WhatsApp.
          </p>

          <div role="search" className="relative mt-6 max-w-[34rem] md:mt-8">
            <label htmlFor="busca-procedimento" className="sr-only">Buscar procedimento</label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
            <Input
              id="busca-procedimento"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar procedimento"
              className="h-14 rounded-2xl pl-12 pr-4 text-base shadow-card md:text-base"
            />
          </div>
        </div>

        {avaliacaoProc && (() => {
          const nome = (avaliacaoProc as any).nome_popular || avaliacaoProc.procedimento;
          return (
            <aside
              aria-labelledby="avaliacao-titulo"
              className="relative isolate overflow-hidden rounded-[28px] bg-blush p-6 text-foreground md:p-7"
            >
              {/* espelho clínico: o mesmo círculo da odontologia e da estética */}
              <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 -z-10 h-48 w-48 rounded-full border border-blush-foreground/15" />
              <span aria-hidden="true" className="pointer-events-none absolute -right-4 -top-4 -z-10 h-28 w-28 rounded-full border border-blush-foreground/15" />
              <p className="text-sm font-medium text-blush-foreground">Primeira vez aqui?</p>
              <h3 id="avaliacao-titulo" className="mt-2 font-display text-[28px] leading-tight">
                Avaliação gratuita
              </h3>
              <p className="mt-2 max-w-[30ch] text-[15px] leading-relaxed text-foreground/75">
                Consulta inicial para avaliar sua saúde bucal e indicar o melhor tratamento.
              </p>
              <Button
                type="button"
                size="lg"
                onClick={() => onAgendar(avaliacaoProc.id, nome, "livre")}
                className="mt-6 w-full rounded-xl sm:w-auto"
              >
                Agendar avaliação
              </Button>
            </aside>
          );
        })()}
      </section>

      <AssistenteProcedimentos procedimentos={procedimentos} onSelect={setSelectedProcedimento} />

      {/* Filtros por categoria */}
      <div
        role="group"
        aria-label="Filtrar por categoria"
        className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] pb-1 scrollbar-hide sm:-mx-7 sm:px-7 lg:mx-0 lg:flex-wrap lg:px-0"
      >
        {[null, ...categories].map((cat) => {
          const isActive = activeCategory === cat;
          const count = cat === null ? totalProcedimentos : categoryCounts[cat] ?? 0;
          return (
            <button
              key={cat ?? "todos"}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveCategory(cat === null ? null : isActive ? null : cat)}
              className={`inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                isActive
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-card text-foreground/80 hover:border-foreground/30 hover:text-foreground"
              }`}
            >
              {cat ?? "Todos"}
              {!isLoading && <span className={`text-xs tabular-nums ${isActive ? "text-background/70" : "text-muted-foreground"}`}>{count}</span>}
            </button>
          );
        })}
      </div>

      {/* Seções por categoria */}
      {isLoading ? (
        <div className="pt-10">
          <span className="sr-only" role="status">Carregando procedimentos…</span>
          <div className="mb-5 h-8 w-56 animate-pulse rounded bg-muted" aria-hidden="true" />
          <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2 min-[1100px]:grid-cols-3 md:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProcedimentoSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : (
        visibleCategories.map((category) => {
          const items = grouped[category] || [];
          const isExpanded = expandedCategories.has(category);
          const displayItems = isExpanded ? items : items.slice(0, 6);
          const hasMore = items.length > 6;

          const toggleExpand = () => {
            setExpandedCategories((prev) => {
              const next = new Set(prev);
              if (next.has(category)) next.delete(category);
              else next.add(category);
              return next;
            });
          };

          return (
            <section key={category} aria-labelledby={`cat-${category}`} className="pt-10 md:pt-12">
              <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <h3 id={`cat-${category}`} className="font-display text-[26px] leading-tight text-foreground md:text-[30px]">
                  {category}
                </h3>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {items.length} {items.length === 1 ? "procedimento" : "procedimentos"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2 min-[1100px]:grid-cols-3 md:gap-5">
                {displayItems.map((p, i) => (
                  <ProcedimentoCard
                    key={p.id}
                    procedimento={p.procedimento}
                    nomePopular={(p as any).nome_popular}
                    especialidade={p.especialidade}
                    preco={p.preco}
                    descricao={(p as any).descricao}
                    duracaoMinutos={p.duracao_minutos}
                    index={i}
                    tipoAgendamento={(p as any).tipo_agendamento ?? "livre"}
                    onAgendar={() => onAgendar(p.id, (p as any).nome_popular || p.procedimento, (p as any).tipo_agendamento ?? "livre")}
                    onViewDetail={() => setSelectedProcedimento(p)}
                  />
                ))}
              </div>

              {hasMore && (
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={toggleExpand}
                  className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded px-1 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isExpanded ? (
                    <>
                      Ver menos
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Ver mais {items.length - 6} procedimentos
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              )}
            </section>
          );
        })
      )}

      {!isLoading && visibleCategories.length === 0 && (
        <div className="mt-10 rounded-2xl border border-dashed border-border px-6 py-12 text-center" role="status">
          <p className="font-display text-xl text-foreground">
            {search || activeCategory ? "Nenhum procedimento com esse nome" : "Nenhum procedimento cadastrado ainda"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {search || activeCategory
              ? "Tente outra palavra ou veja todas as categorias."
              : "Os procedimentos aparecem aqui assim que a clínica cadastrar."}
          </p>
          {(search || activeCategory) && (
            <Button
              type="button"
              variant="outline"
              onClick={() => { setSearch(""); setActiveCategory(null); }}
              className="mt-5 rounded-xl"
            >
              Limpar busca e filtros
            </Button>
          )}
        </div>
      )}

      <ProcedimentoDetail
        open={!!selectedProcedimento}
        onOpenChange={(open) => { if (!open) setSelectedProcedimento(null); }}
        procedimento={selectedProcedimento}
        onAgendar={onAgendar}
      />
    </div>
  );
}
