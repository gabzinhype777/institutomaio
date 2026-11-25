import { useEffect, useRef } from "react";
import { Calendar, Clock, Scissors, Smile, Eye, Heart, Brain, Stethoscope } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const especialidadeConfig: Record<string, { icon: React.ElementType; accent: string }> = {
  Cirurgia: { icon: Scissors, accent: "from-red-500/20 to-orange-500/20" },
  Dentística: { icon: Smile, accent: "from-amber-500/20 to-yellow-500/20" },
  Endodontia: { icon: Eye, accent: "from-blue-500/20 to-cyan-500/20" },
  Periodontia: { icon: Heart, accent: "from-pink-500/20 to-rose-500/20" },
  Ortodontia: { icon: Brain, accent: "from-violet-500/20 to-purple-500/20" },
};

const especialidadeImages: Record<string, string> = {
  Cirurgia: "https://images.unsplash.com/photo-1606811971618-4486d14f3f99?w=800&q=80",
  Dentística: "https://images.unsplash.com/photo-1606265752439-1f18756aa5fc?w=800&q=80",
  Endodontia: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=800&q=80",
  Periodontia: "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?w=800&q=80",
  Ortodontia: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=800&q=80",
};

const defaultConfig = { icon: Stethoscope, accent: "from-primary/20 to-primary/10" };
const defaultImage = "https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=800&q=80";


interface ProcedimentoDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  procedimento: {
    id: number;
    procedimento: string;
    nome_popular?: string | null;
    especialidade: string;
    preco: number;
    descricao?: string | null;
    duracao_minutos: number;
    tipo_agendamento?: string | null;
  } | null;
  onAgendar: (procedimentoId: number, nome: string, tipoAgendamento?: string) => void;
}

export function ProcedimentoDetail({ open, onOpenChange, procedimento, onAgendar }: ProcedimentoDetailProps) {
  const closedByPopState = useRef(false);

  useEffect(() => {
    if (open) {
      history.pushState({ drawer: true }, "");

      const handlePopState = () => {
        closedByPopState.current = true;
        onOpenChange(false);
      };

      window.addEventListener("popstate", handlePopState);
      return () => window.removeEventListener("popstate", handlePopState);
    }
  }, [open, onOpenChange]);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !closedByPopState.current) {
      history.back();
    }
    closedByPopState.current = false;
    onOpenChange(newOpen);
  };

  if (!procedimento) return null;

  const displayName = procedimento.nome_popular || procedimento.procedimento;
  const config = especialidadeConfig[procedimento.especialidade] || defaultConfig;
  const IconComponent = config.icon;
  const image = especialidadeImages[procedimento.especialidade] || defaultImage;


  const handleAgendar = () => {
    closedByPopState.current = true;
    history.replaceState(null, "");
    onOpenChange(false);
    onAgendar(procedimento.id, displayName, procedimento.tipo_agendamento ?? "livre");
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent className="max-h-[85vh] flex flex-col">
        <div className="overflow-y-auto flex-1">

          {/* Hero image */}
          <div className="relative w-full h-48 overflow-hidden">
            <img
              src={image}
              alt={procedimento.especialidade}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />

            {/* Icon overlay */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="absolute bottom-4 left-5 w-14 h-14 rounded-2xl gradient-gold flex items-center justify-center shadow-gold"
            >
              <IconComponent className="w-7 h-7 text-primary-foreground" strokeWidth={1.5} />
            </motion.div>
          </div>

          <div className="px-5 pt-3 pb-4">
            <DrawerHeader className="p-0 mb-4">
              {/* Specialty badge */}
              <div className="inline-flex items-center gap-2 bg-accent/60 rounded-full px-3 py-1.5 mb-3 self-start">
                <span className="text-primary"><IconComponent className="w-4 h-4" /></span>
                <span className="text-[10px] font-body font-semibold text-accent-foreground uppercase tracking-widest">
                  {procedimento.especialidade}
                </span>
              </div>

              <DrawerTitle className="text-xl font-display font-bold text-foreground tracking-wide text-left">
                {displayName}
              </DrawerTitle>

              {procedimento.nome_popular && procedimento.nome_popular !== procedimento.procedimento && (
                <p className="text-[11px] font-body text-muted-foreground mt-1 text-left">
                  {procedimento.procedimento}
                </p>
              )}

              <DrawerDescription className="sr-only">Detalhes do procedimento</DrawerDescription>
            </DrawerHeader>

            {/* Meta chips */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center gap-1.5 bg-accent/40 rounded-full px-3 py-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span className="text-[11px] font-body font-medium text-foreground">{procedimento.duracao_minutos} min</span>
              </div>
            </div>

            {/* Full description */}
            <div className="mb-5">
              <h4 className="text-[10px] font-body font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                Sobre o procedimento
              </h4>
              <p className="text-sm font-body text-foreground/85 leading-relaxed whitespace-pre-line">
                {procedimento.descricao || procedimento.procedimento}
              </p>
            </div>

            {/* Price */}
            <div className="bg-accent/40 rounded-2xl p-4 mb-2">
              {procedimento.tipo_agendamento === "orcamento" ? (
                <span className="text-base font-body text-foreground">Valor sob consulta</span>
              ) : (<>
              <span className="text-xs text-muted-foreground font-body block mb-1">A partir de</span>
              <span className="text-2xl font-body font-semibold text-foreground tabular-nums">
                {procedimento.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span></>)}
            </div>
          </div>
        </div>

        {/* Sticky footer CTA */}
        <DrawerFooter className="pt-0 px-5 pb-5 border-t border-border/40 bg-card sticky bottom-0">
          <Button variant="gold" size="lg" className="w-full rounded-2xl text-sm" onClick={handleAgendar}>
            <Calendar className="w-4 h-4 mr-2" />
            {procedimento.tipo_agendamento === "orcamento" ? "Solicitar orçamento" : procedimento.tipo_agendamento === "avaliacao" ? "Solicitar avaliação" : "Agendar consulta"}
          </Button>
          <div className="flex items-center gap-3">
            <DrawerClose asChild>
              <Button variant="outline" size="lg" className="flex-1 rounded-2xl text-sm">
                Fechar
              </Button>
            </DrawerClose>
          </div>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}


