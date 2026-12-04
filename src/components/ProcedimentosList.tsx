import { useState, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProcedimentoCard, ProcedimentoSkeleton } from "./ProcedimentoCard";
import { ProcedimentoDetail } from "./ProcedimentoDetail";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, ChevronDown, ChevronUp, CalendarCheck, LayoutGrid, X } from "lucide-react";
import { AssistenteProcedimentos } from "./AssistenteProcedimentos";
import { sortByCategory } from "@/lib/categoryOrder";
import { categoryTheme, unsplash, FOTO_ABERTURA } from "@/lib/categoryTheme";
import { CLINICA_PADRAO } from "@/lib/brand";

interface ProcedimentosListProps {
  onAgendar: (procedimentoId: number, nome: string, tipoAgendamento?: string) => void;
  /** Especialidade da clínica (vem do cadastro), mostrada no selo da foto. */
  especialidadeClinica?: string;
}

export function ProcedimentosList({ onAgendar, especialidadeClinica = CLINICA_PADRAO.especialidade }: ProcedimentosListProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [selectedProcedimento, setSelectedProcedimento] = useState<any>(null);
  const catalogoRef = useRef<HTMLDivElement>(null);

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
  const agendarAvaliacao = () => {
    if (!avaliacaoProc) return;
    onAgendar(avaliacaoProc.id, (avaliacaoProc as any).nome_popular || avaliacaoProc.procedimento, "livre");
  };

  const escolherCategoria = (cat: string | null) => {
    setActiveCategory(cat === null ? null : activeCategory === cat ? null : cat);
    requestAnimationFrame(() => catalogoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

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
        className="grid items-center gap-8 pb-10 pt-2 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-10 md:pb-14 md:pt-6"
      >
        <div className="min-w-0">
          <h2
            id="procedimentos-titulo"
            className="max-w-[11ch] font-display text-[44px] leading-[1] text-foreground sm:text-[56px] lg:text-[72px]"
          >
            Seu sorriso, no seu tempo.
          </h2>
          <p className="mt-5 max-w-[32rem] text-base leading-relaxed text-muted-foreground text-pretty md:text-lg">
            Escolha o procedimento, veja valor e duração e marque o horário online, sem esperar resposta no WhatsApp.
          </p>

          <div role="search" className="relative mt-7 max-w-[32rem]">
            <label htmlFor="busca-procedimento" className="sr-only">Buscar procedimento</label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
            <Input
              id="busca-procedimento"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar procedimento"
              className="h-14 rounded-full border-transparent bg-card pl-12 pr-5 text-base shadow-card md:text-base"
            />
          </div>

          {avaliacaoProc && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" onClick={agendarAvaliacao} className="h-12 px-6">
                <CalendarCheck aria-hidden="true" />
                Agendar avaliação gratuita
              </Button>
              <span className="text-sm text-muted-foreground">Primeira consulta, sem custo.</span>
            </div>
          )}
        </div>

        {/* Foto em arco: o formato da arcada dentária */}
        <div className="relative mx-auto hidden w-full max-w-[460px] md:block">
          <div className="shape-arch aspect-[4/5] w-full overflow-hidden bg-peach">
            <img
              src={unsplash(FOTO_ABERTURA, 900)}
              alt="Paciente sorrindo"
              className="h-full w-full object-cover"
              loading="eager"
            />
          </div>
          <div className="absolute -left-6 bottom-8 flex w-[250px] items-center gap-3 rounded-2xl bg-card p-4 shadow-elevated">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden="true">
              <CalendarCheck className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg leading-tight text-foreground">Agenda aberta 24h</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">Escolha dia e horário pelo app.</span>
            </span>
          </div>
          <div className="absolute -right-3 top-10 rounded-full bg-mint px-4 py-2 text-sm font-semibold text-mint-foreground shadow-card">
            {especialidadeClinica}
          </div>
        </div>
      </section>

      {/* Especialidades */}
      <section aria-labelledby="especialidades-titulo" className="pb-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h3 id="especialidades-titulo" className="font-display text-[26px] leading-tight text-foreground md:text-[30px]">
            Especialidades
          </h3>
          {!isLoading && <span className="text-sm text-muted-foreground tabular-nums">{totalProcedimentos} procedimentos</span>}
        </div>
        <div
          role="group"
          aria-label="Filtrar por especialidade"
          className="snap-row -mx-[18px] flex scroll-px-[18px] gap-3 overflow-x-auto px-[18px] pb-2 pt-1 scrollbar-hide sm:-mx-7 sm:scroll-px-7 sm:px-7 lg:mx-0 lg:scroll-px-0 lg:px-0"
        >
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="w-[108px] shrink-0" aria-hidden="true">
                  <div className="shape-arch h-[132px] animate-pulse bg-muted" />
                  <div className="mt-2 h-3.5 w-20 animate-pulse rounded bg-muted" />
                </div>
              ))
            : [null, ...categories].map((cat) => {
                const isActive = activeCategory === cat;
                const theme = cat ? categoryTheme(cat) : null;
                const count = cat === null ? totalProcedimentos : categoryCounts[cat] ?? 0;
                return (
                  <button
                    key={cat ?? "todos"}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => escolherCategoria(cat)}
                    className="group w-[108px] shrink-0 rounded-[20px] text-left focus-visible:outline-none md:w-[120px]"
                  >
                    <span
                      className={`shape-arch relative flex h-[132px] items-end overflow-hidden transition-[box-shadow,transform] duration-200 group-hover:-translate-y-0.5 md:h-[148px] ${
                        isActive ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""
                      } group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2`}
                      style={theme ? { backgroundColor: theme.fill } : undefined}
                    >
                      {theme ? (
                        <img src={unsplash(theme.foto, 320)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center bg-deep text-deep-foreground">
                          <LayoutGrid className="h-7 w-7" aria-hidden="true" />
                        </span>
                      )}
                    </span>
                    <span className={`mt-2 block truncate text-sm ${isActive ? "font-semibold text-foreground" : "font-medium text-foreground/80"}`}>
                      {cat ?? "Todas"}
                    </span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {count} {count === 1 ? "opção" : "opções"}
                    </span>
                  </button>
                );
              })}
        </div>
      </section>

      <AssistenteProcedimentos procedimentos={procedimentos} onSelect={setSelectedProcedimento} />

      {/* Catálogo por especialidade */}
      <div ref={catalogoRef} className="scroll-mt-28">
        {(search || activeCategory) && !isLoading && (
          <div className="flex flex-wrap items-center gap-2 pt-2" aria-live="polite">
            <span className="text-sm text-muted-foreground">Mostrando</span>
            {activeCategory && (
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold"
                style={categoryTheme(activeCategory).style}
              >
                {activeCategory}
                <X className="h-3.5 w-3.5" aria-label="Remover filtro" />
              </button>
            )}
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-semibold text-foreground"
              >
                “{search}”
                <X className="h-3.5 w-3.5" aria-label="Limpar busca" />
              </button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="pt-10">
            <span className="sr-only" role="status">Carregando procedimentos…</span>
            <div className="mb-5 h-20 animate-pulse rounded-[28px] bg-muted" aria-hidden="true" />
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
            const theme = categoryTheme(category);

            const toggleExpand = () => {
              setExpandedCategories((prev) => {
                const next = new Set(prev);
                if (next.has(category)) next.delete(category);
                else next.add(category);
                return next;
              });
            };

            return (
              <section key={category} aria-labelledby={`cat-${category}`} className="pt-8 md:pt-10">
                <div className="mb-4 flex items-center gap-4 overflow-hidden rounded-[28px] p-3 pr-6 md:mb-5" style={theme.style}>
                  <span className="shape-arch h-[72px] w-[58px] shrink-0 overflow-hidden md:h-[84px] md:w-[68px]">
                    <img src={unsplash(theme.foto, 200)} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </span>
                  <div className="min-w-0">
                    <h3 id={`cat-${category}`} className="truncate font-display text-[26px] leading-tight md:text-[32px]">
                      {category}
                    </h3>
                    <p className="text-sm font-medium opacity-80 tabular-nums">
                      {items.length} {items.length === 1 ? "procedimento" : "procedimentos"}
                    </p>
                  </div>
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
                    className="mt-4 flex min-h-[44px] items-center gap-1.5 rounded-full px-1 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          <div className="mt-8 rounded-[28px] border border-dashed border-border px-6 py-12 text-center" role="status">
            <p className="font-display text-2xl text-foreground">
              {search || activeCategory ? "Nenhum procedimento com esse nome" : "Nenhum procedimento cadastrado ainda"}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {search || activeCategory
                ? "Tente outra palavra ou veja todas as especialidades."
                : "Os procedimentos aparecem aqui assim que a clínica cadastrar."}
            </p>
            {(search || activeCategory) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => { setSearch(""); setActiveCategory(null); }}
                className="mt-5"
              >
                Limpar busca e filtros
              </Button>
            )}
          </div>
        )}
      </div>

      <ProcedimentoDetail
        open={!!selectedProcedimento}
        onOpenChange={(open) => { if (!open) setSelectedProcedimento(null); }}
        procedimento={selectedProcedimento}
        onAgendar={onAgendar}
      />
    </div>
  );
}
