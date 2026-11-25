import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProcedimentoCard, ProcedimentoSkeleton } from "./ProcedimentoCard";
import { ProcedimentoDetail } from "./ProcedimentoDetail";
import { Input } from "@/components/ui/input";
import { Search, Scissors, Smile, Eye, Heart, Brain, Stethoscope, ChevronDown, ChevronUp, ClipboardCheck, ArrowRight, Sparkles, ShieldCheck, Wrench, Zap, Radio, AlertTriangle, FlaskConical } from "lucide-react";
import { motion } from "framer-motion";
import { sortByCategory } from "@/lib/categoryOrder";

interface ProcedimentosListProps {
  onAgendar: (procedimentoId: number, nome: string, tipoAgendamento?: string) => void;
}

const especialidadeConfig: Record<string, { icon: React.ReactNode }> = {
  "Harmonização facial": { icon: <Sparkles className="w-4 h-4" /> },
  Prevenção: { icon: <ShieldCheck className="w-4 h-4" /> },
  Cirurgia: { icon: <Scissors className="w-4 h-4" /> },
  Dentística: { icon: <Smile className="w-4 h-4" /> },
  Endodontia: { icon: <Eye className="w-4 h-4" /> },
  Periodontia: { icon: <Heart className="w-4 h-4" /> },
  Ortodontia: { icon: <Brain className="w-4 h-4" /> },
  Prótese: { icon: <Wrench className="w-4 h-4" /> },
  Implantodontia: { icon: <Zap className="w-4 h-4" /> },
  Radiologia: { icon: <Radio className="w-4 h-4" /> },
  Urgência: { icon: <AlertTriangle className="w-4 h-4" /> },
  "Testes e exames laboratoriais": { icon: <FlaskConical className="w-4 h-4" /> },
  Avaliação: { icon: <ClipboardCheck className="w-4 h-4" /> },
};

const defaultConfig = { icon: <Stethoscope className="w-4 h-4" /> };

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

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive font-body">Erro ao carregar procedimentos.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Abertura */}
      <section aria-labelledby="procedimentos-titulo" className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:items-end pt-2 md:pt-6">
        <div>
          <p className="text-sm font-body text-primary">Odontologia & Estética</p>
          <h2 id="procedimentos-titulo" className="mt-2 text-3xl sm:text-4xl lg:text-[2.75rem] font-display font-semibold text-foreground tracking-normal leading-tight">
            Procedimentos
          </h2>
          <p className="mt-3 text-base font-body text-muted-foreground max-w-md leading-relaxed">
            Selecione um procedimento para ver detalhes e agendar sua consulta.
          </p>
        </div>
        {(() => {
          const avaliacaoProc = procedimentos?.find((p) => p.especialidade === "Avaliação");
          if (!avaliacaoProc) return null;
          const nome = (avaliacaoProc as any).nome_popular || avaliacaoProc.procedimento;
          return (
            <div className="border-l-2 border-primary pl-5 py-1">
              <p className="font-display text-lg font-semibold text-foreground leading-snug">
                Primeira vez? Agende uma avaliação
              </p>
              <p className="mt-1 text-sm font-body text-muted-foreground leading-relaxed">
                Consulta inicial gratuita para avaliar sua saúde bucal e indicar o melhor tratamento.
              </p>
              <button
                type="button"
                onClick={() => onAgendar(avaliacaoProc.id, nome, 'livre')}
                className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] text-sm font-body font-medium text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
              >
                Agendar avaliação
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })()}
      </section>

      {/* Search + filters */}
      <div className="space-y-3 border-y border-border py-4 md:flex md:items-center md:gap-4 md:space-y-0" role="search">
      <div className="relative md:w-80 md:shrink-0">
        <label htmlFor="busca-procedimento" className="sr-only">Buscar procedimento</label>
        <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          id="busca-procedimento"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar procedimento..."
          className="pl-11 h-12 rounded-lg bg-card border-border text-base sm:text-sm font-body text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Category filter chips */}
      <div className="flex gap-2 overflow-x-auto py-1 -mx-1 px-1 scrollbar-hide min-w-0" role="group" aria-label="Filtrar por categoria">
        <button
          type="button"
          aria-pressed={activeCategory === null}
          onClick={() => setActiveCategory(null)}
          className={`flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-xs font-medium font-body border transition-all duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            activeCategory === null
              ? "bg-foreground text-background border-foreground"
              : "bg-transparent text-foreground/80 border-border hover:border-foreground/40"
          }`}
        >
          Todos
        </button>
        {categories.map((cat) => {
          const config = especialidadeConfig[cat] || defaultConfig;
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveCategory(isActive ? null : cat)}
              className={`flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-xs font-medium font-body border transition-all duration-300 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isActive
                  ? "bg-foreground text-background border-foreground"
                  : "bg-transparent text-foreground/80 border-border hover:border-foreground/40"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>
      </div>

      {/* Grouped sections */}
      {isLoading ? (
        <div className="space-y-4">
          <div className="h-6 w-40 bg-muted rounded animate-pulse" aria-hidden="true" />
          <span className="sr-only" role="status">Carregando procedimentos…</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
            <section key={category} aria-labelledby={`cat-${category}`} className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                <h3 id={`cat-${category}`} className="text-xl sm:text-2xl font-display font-semibold text-foreground tracking-normal">
                  {category}
                </h3>
                <span className="text-sm text-muted-foreground font-body shrink-0">
                  {items.length} {items.length === 1 ? "procedimento" : "procedimentos"}
                </span>
              </div>

              {/* Cards grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {displayItems.map((p, i) => (
                  <ProcedimentoCard
                    key={p.id}
                    procedimento={p.procedimento}
                    nomePopular={(p as any).nome_popular}
                    especialidade={p.especialidade}
                    preco={p.preco}
                    descricao={(p as any).descricao}
                    index={i}
                    
                    tipoAgendamento={(p as any).tipo_agendamento ?? "livre"}
                    onAgendar={() => onAgendar(p.id, (p as any).nome_popular || p.procedimento, (p as any).tipo_agendamento ?? "livre")}
                    onViewDetail={() => setSelectedProcedimento(p)}
                  />
                ))}
              </div>

              {/* Ver mais / Ver menos */}
              {hasMore && (
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={toggleExpand}
                  className="min-h-[44px] px-1 text-sm font-body font-medium text-primary hover:underline underline-offset-4 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {isExpanded ? (
                    <>
                      Ver menos
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Ver mais {items.length - 6} procedimentos
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}

            </section>
          );
        })
      )}

      {!isLoading && visibleCategories.length === 0 && (
        <div className="text-center py-12" role="status">
          <p className="text-muted-foreground font-body text-sm">
            {search || activeCategory ? "Nenhum procedimento encontrado." : "Nenhum procedimento cadastrado ainda."}
          </p>
          {(search || activeCategory) && (
            <button type="button" onClick={() => { setSearch(""); setActiveCategory(null); }} className="mt-3 min-h-[44px] text-sm font-body font-medium text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
              Limpar busca e filtros
            </button>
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


