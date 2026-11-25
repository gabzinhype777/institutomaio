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
    <div className="space-y-6">
      {/* Hero header */}
      <div className="text-center py-4">
        <h2 className="text-3xl font-display font-bold text-foreground tracking-tight">
          Procedimentos
        </h2>
        <div className="gold-line w-16 mx-auto mt-3" />
        <p className="text-muted-foreground font-body mt-3 text-xs max-w-xs mx-auto leading-relaxed">
          Selecione um procedimento para ver detalhes e agendar sua consulta.
        </p>
      </div>

      {/* Avaliação CTA Banner */}
      {(() => {
        const avaliacaoProc = procedimentos?.find((p) => p.especialidade === "Avaliação");
        if (!avaliacaoProc) return null;
        return (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            onClick={() => onAgendar(avaliacaoProc.id, (avaliacaoProc as any).nome_popular || avaliacaoProc.procedimento, 'livre')}
            className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-primary/5 p-5 cursor-pointer group hover:border-primary/40 hover:shadow-gold transition-all duration-500"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl gradient-gold flex items-center justify-center text-primary-foreground shadow-gold shrink-0">
                <ClipboardCheck className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[9px] font-body uppercase tracking-[0.25em] text-primary font-semibold mb-1">
                  Comece por aqui
                </p>
                <h3 className="text-base font-display font-bold text-foreground tracking-wide leading-snug">
                  Primeira vez? Agende uma avaliação
                </h3>
                <p className="text-[11px] font-body text-muted-foreground mt-1.5 leading-relaxed">
                  Consulta inicial gratuita para avaliar sua saúde bucal e indicar o melhor tratamento.
                </p>
              </div>
              <div className="flex items-center gap-1 text-primary opacity-60 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300 shrink-0 self-center">
                <ArrowRight className="w-5 h-5" />
              </div>
            </div>
          </motion.div>
        );
      })()}

      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar procedimento..."
          className="pl-11 h-12 rounded-2xl bg-card border-border text-sm font-body shadow-soft focus:shadow-gold focus:border-primary/40 transition-all duration-300 text-foreground"
        />
      </div>

      {/* Category filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <button
          onClick={() => setActiveCategory(null)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-medium font-body border transition-all duration-300 whitespace-nowrap shrink-0 ${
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
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-medium font-body border transition-all duration-300 whitespace-nowrap shrink-0 ${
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
          <div className="grid grid-cols-2 gap-3">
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
            <div key={category} className="space-y-4">
              {/* Category header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl gradient-gold flex items-center justify-center text-primary-foreground shadow-gold">
                  {config.icon}
                </div>
                <div>
                  <h3 className="text-lg font-display font-bold text-foreground leading-tight tracking-wide">
                    {category}
                  </h3>
                  <span className="text-[10px] text-muted-foreground font-body uppercase tracking-wider">
                    {items.length} {items.length === 1 ? "procedimento" : "procedimentos"}
                  </span>
                </div>
              </div>

              {/* Cards grid */}
              <div className="grid grid-cols-2 gap-3">
                {displayItems.map((p, i) => (
                  <ProcedimentoCard
                    key={p.id}
                    procedimento={p.procedimento}
                    nomePopular={(p as any).nome_popular}
                    especialidade={p.especialidade}
                    preco={p.preco}
                    descricao={(p as any).descricao}
                    index={i}
                    popular={i < 3 && !activeCategory && !search}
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
                  className="w-full py-3 rounded-2xl border border-border bg-card text-[11px] font-body font-medium text-primary hover:bg-accent hover:border-primary/30 hover:shadow-soft transition-all duration-300 flex items-center justify-center gap-1.5 uppercase tracking-wider"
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

              {/* Separator */}
              <div className="gold-line" />
            </div>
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


