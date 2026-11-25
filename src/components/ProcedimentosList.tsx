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
    <div className="space-y-8">
      {/* Apresentação */}
      {(() => {
        const avaliacaoProc = procedimentos?.find((p) => p.especialidade === "Avaliação");
        return (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-card px-6 py-8 sm:px-10 sm:py-12"
          >
            <div className="absolute inset-0 gradient-gold-subtle opacity-60 pointer-events-none" />
            <div className="relative max-w-xl">
              <p className="text-xs font-body font-medium text-primary mb-3">Odontologia & Estética</p>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground leading-tight">
                Cuidado completo para o seu sorriso
              </h2>
              <p className="text-sm sm:text-base font-body text-muted-foreground mt-4 leading-relaxed">
                Conheça nossos procedimentos e agende seu horário em poucos passos.
              </p>
              {avaliacaoProc && (
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    onClick={() => onAgendar(avaliacaoProc.id, (avaliacaoProc as any).nome_popular || avaliacaoProc.procedimento, 'livre')}
                    className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl gradient-gold text-primary-foreground font-body font-semibold text-sm shadow-gold hover:opacity-95 hover:-translate-y-0.5 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    Agendar avaliação
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-body text-muted-foreground">Primeira vez? Comece por aqui.</span>
                </div>
              )}
            </div>
          </motion.section>
        );
      })()}

      {/* Busca e filtros */}
      <div className="sticky top-[68px] z-30 -mx-4 px-4 py-3 bg-background/90 backdrop-blur-xl space-y-3">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por procedimento ou especialidade"
          aria-label="Buscar procedimento"
          className="pl-11 h-12 rounded-xl bg-card border-border text-sm font-body shadow-soft focus:border-primary/40 transition-all duration-300 text-foreground"
        />
      </div>

      {/* Category filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <button
          onClick={() => setActiveCategory(null)}
          className={`flex items-center gap-1.5 px-4 h-9 rounded-full text-xs font-medium font-body border transition-all duration-300 whitespace-nowrap shrink-0 ${
            activeCategory === null
              ? "gradient-gold text-primary-foreground border-transparent shadow-gold"
              : "bg-card text-muted-foreground border-border hover:border-primary/30 hover:shadow-soft"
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
              onClick={() => setActiveCategory(isActive ? null : cat)}
              className={`flex items-center gap-1.5 px-4 h-9 rounded-full text-xs font-medium font-body border transition-all duration-300 whitespace-nowrap shrink-0 ${
                isActive
                  ? "gradient-gold text-primary-foreground border-transparent shadow-gold"
                  : "bg-card text-muted-foreground border-border hover:border-primary/30 hover:shadow-soft"
              }`}
            >
              {config.icon}
              {cat}
            </button>
          );
        })}
      </div>
      </div>

      {/* Grouped sections */}
      {isLoading ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 bg-muted rounded-xl animate-pulse" />
            <div>
              <div className="h-4 w-32 bg-muted rounded animate-pulse mb-1" />
              <div className="h-3 w-16 bg-muted rounded animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProcedimentoSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : (
        visibleCategories.map((category) => {
          const items = grouped[category] || [];
          const config = especialidadeConfig[category] || defaultConfig;
          const isExpanded = expandedCategories.has(category);
          const displayItems = isExpanded ? items : items.slice(0, 4);
          const hasMore = items.length > 4;

          const toggleExpand = () => {
            setExpandedCategories((prev) => {
              const next = new Set(prev);
              if (next.has(category)) next.delete(category);
              else next.add(category);
              return next;
            });
          };

          return (
            <section key={category} className="space-y-4 pt-2">
              {/* Category header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-primary">
                  {config.icon}
                </div>
                <div>
                  <h3 className="text-xl font-display font-bold text-foreground leading-tight">
                    {category}
                  </h3>
                  <span className="text-xs text-muted-foreground font-body">
                    {items.length} {items.length === 1 ? "procedimento" : "procedimentos"}
                  </span>
                </div>
              </div>

              {/* Cards grid */}
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayItems.map((p, i) => (
                  <ProcedimentoCard
                    key={p.id}
                    procedimento={p.procedimento}
                    nomePopular={(p as any).nome_popular}
                    especialidade={p.especialidade}
                    preco={p.preco}
                    descricao={(p as any).descricao}
                    index={i}
                    popular={false}
                    tipoAgendamento={(p as any).tipo_agendamento ?? "livre"}
                    onAgendar={() => onAgendar(p.id, (p as any).nome_popular || p.procedimento, (p as any).tipo_agendamento ?? "livre")}
                    onViewDetail={() => setSelectedProcedimento(p)}
                  />
                ))}
              </div>

              {/* Ver mais / Ver menos */}
              {hasMore && (
                <button
                  onClick={toggleExpand}
                  className="w-full py-3 rounded-xl border border-border bg-card text-sm font-body font-medium text-primary hover:bg-accent hover:border-primary/30 transition-all duration-300 flex items-center justify-center gap-1.5"
                >
                  {isExpanded ? (
                    <>
                      Ver menos
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Ver mais {items.length - 4} procedimentos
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
        <p className="text-center text-muted-foreground font-body py-8 text-sm">
          {search || activeCategory ? "Nenhum procedimento encontrado." : "Nenhum procedimento cadastrado ainda."}
        </p>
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


