import { motion } from "framer-motion";
import { Calendar, ClipboardList, MessageCircle, Stethoscope, Scissors, Smile, Eye, Brain, Heart, ArrowRight, Sparkles, ShieldCheck, Wrench, Zap, Radio, AlertTriangle, FlaskConical, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const especialidadeIcons: Record<string, React.ReactNode> = {
  "Harmonização facial": <Sparkles className="w-4 h-4" />,
  Prevenção: <ShieldCheck className="w-4 h-4" />,
  Cirurgia: <Scissors className="w-4 h-4" />,
  Dentística: <Smile className="w-4 h-4" />,
  Endodontia: <Eye className="w-4 h-4" />,
  Periodontia: <Heart className="w-4 h-4" />,
  Ortodontia: <Brain className="w-4 h-4" />,
  Prótese: <Wrench className="w-4 h-4" />,
  Implantodontia: <Zap className="w-4 h-4" />,
  Radiologia: <Radio className="w-4 h-4" />,
  Urgência: <AlertTriangle className="w-4 h-4" />,
  "Testes e exames laboratoriais": <FlaskConical className="w-4 h-4" />,
};

const especialidadeImages: Record<string, string> = {
  "Harmonização facial": "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=400&q=80",
  Prevenção: "https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?w=400&q=80",
  Cirurgia: "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?w=400&q=80",
  Dentística: "https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?w=400&q=80",
  Endodontia: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=400&q=80",
  Periodontia: "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?w=400&q=80",
  Ortodontia: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&q=80",
  Prótese: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=400&q=80",
  Implantodontia: "https://images.unsplash.com/photo-1629909615184-74f495363b67?w=400&q=80",
  Radiologia: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=400&q=80",
  Urgência: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=400&q=80",
  "Testes e exames laboratoriais": "https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400&q=80",
};

const defaultImage = "https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=400&q=80";

type TipoAgendamento = "livre" | "avaliacao" | "orcamento";

const tipoConfig: Record<TipoAgendamento, {
  icon: React.ReactNode;
  label: string;
  btnClass: string;
  badgeLabel: string;
  badgeClass: string;
}> = {
  livre: {
    icon: <Calendar className="w-3.5 h-3.5" />,
    label: "Agendar",
    btnClass: "gradient-gold text-primary-foreground",
    badgeLabel: "",
    badgeClass: "",
  },
  avaliacao: {
    icon: <ClipboardList className="w-3.5 h-3.5" />,
    label: "Solicitar",
    btnClass: "bg-secondary text-secondary-foreground border border-border",
    badgeLabel: "Avaliação necessária",
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
  },
  orcamento: {
    icon: <MessageCircle className="w-3.5 h-3.5" />,
    label: "Orçamento",
    btnClass: "bg-secondary text-secondary-foreground border border-border",
    badgeLabel: "Sob consulta",
    badgeClass: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
  },
};

interface ProcedimentoCardProps {
  procedimento: string;
  nomePopular?: string | null;
  especialidade: string;
  preco: number;
  descricao?: string | null;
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
  index,
  popular,
  tipoAgendamento = "livre",
  onAgendar,
  onViewDetail,
}: ProcedimentoCardProps) {
  const displayName = nomePopular || procedimento;
  const icon = especialidadeIcons[especialidade] || <Stethoscope className="w-4 h-4" />;
  const image = especialidadeImages[especialidade] || defaultImage;
  const tipo = tipoConfig[tipoAgendamento];
  const showPrice = tipoAgendamento !== "orcamento";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.5, ease: "easeOut" }}
      onClick={onViewDetail}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onViewDetail(); } }}
      role="button"
      tabIndex={0}
      aria-label={`Ver detalhes de ${displayName}`}
      className="group relative bg-card rounded-[1.25rem] overflow-hidden cursor-pointer transition-all duration-500 ease-out flex flex-col h-full min-w-0 border border-border/70 shadow-card hover:shadow-elevated hover:border-primary/30 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {/* Image area */}
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card/70 via-transparent to-transparent" />

        {/* Specialty badge */}
        <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 bg-card/80 backdrop-blur-sm rounded-full px-2.5 py-1">
          <span className="text-primary">{icon}</span>
          <span className="text-[10px] font-body font-semibold text-card-foreground uppercase tracking-widest">
            {especialidade}
          </span>
        </div>

        {/* Popular badge */}
        {popular && tipoAgendamento === "livre" && (
          <div className="absolute bottom-2.5 left-2.5 z-10">
            <Badge className="bg-primary/90 text-primary-foreground border-none text-[9px] font-body font-semibold gap-1 px-2 py-0.5 shadow-gold backdrop-blur-sm">
              <TrendingUp className="w-3 h-3" />
              Mais procurado
            </Badge>
          </div>
        )}

        {/* Tipo badge for non-livre */}
        {tipoAgendamento !== "livre" && tipo.badgeLabel && (
          <div className="absolute bottom-2.5 left-2.5 z-10">
            <Badge className={`border text-[9px] font-body font-semibold gap-1 px-2 py-0.5 backdrop-blur-sm ${tipo.badgeClass}`}>
              {tipoAgendamento === "avaliacao" ? <ClipboardList className="w-3 h-3" /> : <MessageCircle className="w-3 h-3" />}
              {tipo.badgeLabel}
            </Badge>
          </div>
        )}

        {/* Action button */}
        <button
          onClick={(e) => { e.stopPropagation(); onAgendar(); }}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label={`${tipo.label}: ${displayName}`}
          className={`absolute top-3 right-3 w-10 h-10 rounded-full ${tipo.btnClass} flex items-center justify-center shadow-soft group-hover:scale-105 transition-all duration-300 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`}
        >
          {tipo.icon}
        </button>
      </div>

      {/* Content */}
      <div className="px-5 pt-4 pb-5 flex flex-col flex-1">
        <h3 className="text-base font-display font-bold text-card-foreground leading-snug line-clamp-2 mb-1.5 tracking-tight">
          {displayName}
        </h3>

        <p className="text-sm font-body text-muted-foreground leading-relaxed line-clamp-2 mb-4 flex-1">
          {descricao || "Procedimento realizado com equipe qualificada."}
        </p>

        <div className="mt-auto pt-3">
          <div className="gold-line mb-3" />
          <div className="flex items-end justify-between">
            <div>
              {showPrice ? (
                <>
                  <span className="text-[10px] text-muted-foreground font-body uppercase tracking-wider block mb-0.5">A partir de</span>
                  <span className="text-xl font-display font-bold text-gradient-gold leading-none">
                    R$ {preco.toFixed(2).replace(".", ",")}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[10px] text-muted-foreground font-body uppercase tracking-wider block mb-0.5">Valor</span>
                  <span className="text-sm font-display font-semibold text-muted-foreground leading-none">
                    Sob consulta
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1 text-primary text-xs font-body font-medium opacity-70 group-hover:opacity-100 transition-opacity duration-300">
              {tipo.label}
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function ProcedimentoSkeleton() {
  return (
    <div className="bg-card rounded-2xl overflow-hidden flex flex-col h-full animate-pulse border border-border">
      <div className="w-full aspect-[4/3] bg-muted" />
      <div className="px-4 pt-3 pb-4 flex flex-col flex-1">
        <div className="h-4 w-3/4 bg-muted rounded mb-2" />
        <div className="h-3 w-full bg-muted rounded mb-1" />
        <div className="h-3 w-2/3 bg-muted rounded mb-4" />
        <div className="mt-auto pt-3">
          <div className="h-px w-full bg-muted mb-3" />
          <div className="h-3 w-14 bg-muted rounded mb-1" />
          <div className="h-5 w-24 bg-muted rounded" />
        </div>
      </div>
    </div>
  );
}
