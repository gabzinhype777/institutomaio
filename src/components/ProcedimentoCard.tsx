import { motion } from "framer-motion";
import { Calendar, ClipboardList, MessageCircle, Stethoscope, Scissors, Smile, Eye, Brain, Heart, Sparkles, ShieldCheck, Wrench, Zap, Radio, AlertTriangle, FlaskConical } from "lucide-react";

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
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 6) * 0.03, duration: 0.3, ease: "easeOut" }}
      className="group flex flex-col h-full min-w-0 bg-card rounded-xl border border-border overflow-hidden transition-colors duration-200 hover:border-primary/40 focus-within:border-primary/40"
    >
      <button
        type="button"
        onClick={onViewDetail}
        aria-label={`Ver detalhes de ${displayName}`}
        className="text-left flex flex-col flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="relative w-full aspect-[3/2] lg:aspect-[16/9] overflow-hidden bg-muted">
          <img
            src={image}
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
        </div>
        <div className="px-4 pt-4 pb-3 flex flex-col flex-1">
          <p className="flex items-center gap-1.5 text-xs font-body text-muted-foreground mb-1.5">
            <span className="text-primary" aria-hidden="true">{icon}</span>
            {especialidade}
            {tipoAgendamento !== "livre" && tipo.badgeLabel && (
              <span className="ml-auto text-[11px] text-foreground/70">{tipo.badgeLabel}</span>
            )}
          </p>
          <h3 className="font-display text-[15px] font-semibold text-card-foreground leading-snug tracking-normal line-clamp-2">
            {displayName}
          </h3>
          <p className="mt-1.5 text-sm font-body text-muted-foreground leading-relaxed line-clamp-2">
            {descricao || procedimento}
          </p>
        </div>
      </button>

      <div className="mx-4 border-t border-border" />
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {showPrice ? (
            <>
              <span className="block text-[11px] font-body text-muted-foreground">A partir de</span>
              <span className="block font-body text-base font-semibold text-foreground tabular-nums">
                {preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </>
          ) : (
            <span className="block font-body text-sm text-muted-foreground">Valor sob consulta</span>
          )}
        </div>
        <button
          type="button"
          onClick={onAgendar}
          aria-label={`${tipo.label}: ${displayName}`}
          className={`shrink-0 inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg text-sm font-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
            tipoAgendamento === "livre"
              ? "bg-primary text-primary-foreground hover:bg-primary/90"
              : "border border-border text-foreground hover:border-primary/50 hover:text-primary"
          }`}
        >
          {tipo.icon}
          {tipo.label}
        </button>
      </div>
    </motion.article>
  );
}

export function ProcedimentoSkeleton() {
  return (
    <div className="bg-card rounded-xl overflow-hidden flex flex-col h-full animate-pulse border border-border">
      <div className="w-full aspect-[3/2] bg-muted" />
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
