import { useEffect, useRef } from "react";
import { Calendar } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { formatDuracao, formatPreco } from "@/lib/format";
import { categoryTheme, unsplash } from "@/lib/categoryTheme";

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

const tagPorTipo: Record<string, string> = {
  avaliacao: "Avaliação necessária",
  orcamento: "Sob consulta",
};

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
  const tipo = procedimento.tipo_agendamento ?? "livre";
  const tag = tagPorTipo[tipo];
  const duracao = formatDuracao(procedimento.duracao_minutos);
  const cta = tipo === "orcamento" ? "Solicitar orçamento" : tipo === "avaliacao" ? "Solicitar avaliação" : "Agendar consulta";
  const cat = categoryTheme(procedimento.especialidade);

  const handleAgendar = () => {
    closedByPopState.current = true;
    history.replaceState(null, "");
    onOpenChange(false);
    onAgendar(procedimento.id, displayName, tipo);
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent className="flex max-h-[90vh] flex-col md:mx-auto md:max-w-[680px]">
        <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3 md:px-6">
          <DrawerHeader className="relative overflow-hidden rounded-[28px] p-0 text-left sm:text-left" style={cat.style}>
            <div className="flex items-stretch gap-4 p-5 pr-0 md:p-7 md:pr-0">
              <div className="min-w-0 flex-1 self-center py-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">{procedimento.especialidade}</span>
                  {tag && (
                    <span className="rounded-full bg-card/70 px-2.5 py-0.5 text-xs font-semibold">{tag}</span>
                  )}
                </div>
                <DrawerTitle className="mt-2 font-display text-[32px] font-normal leading-[1.05] tracking-normal md:text-[40px]">
                  {displayName}
                </DrawerTitle>
                {procedimento.nome_popular && procedimento.nome_popular !== procedimento.procedimento && (
                  <p className="mt-2 text-sm opacity-80">Nome técnico: {procedimento.procedimento}</p>
                )}
              </div>
              <span className="shape-arch -mb-8 mr-5 hidden h-[150px] w-[118px] shrink-0 overflow-hidden sm:block md:mr-7">
                <img src={unsplash(cat.foto, 320)} alt="" className="h-full w-full object-cover" />
              </span>
            </div>
            <DrawerDescription className="sr-only">Detalhes do procedimento</DrawerDescription>
          </DrawerHeader>

          <dl className="mt-4 grid grid-cols-2 gap-3 px-2">
            <div className="rounded-2xl bg-muted/70 p-4">
              <dt className="text-xs text-muted-foreground">{tipo === "orcamento" ? "Valor" : "Valor a partir de"}</dt>
              <dd className="mt-1 font-body text-[22px] font-semibold leading-tight tracking-tight text-foreground tabular-nums">
                {tipo === "orcamento" ? "Sob consulta" : formatPreco(procedimento.preco)}
              </dd>
            </div>
            <div className="rounded-2xl bg-muted/70 p-4">
              <dt className="text-xs text-muted-foreground">Duração</dt>
              <dd className="mt-1 font-body text-[22px] font-semibold leading-tight tracking-tight text-foreground tabular-nums">
                {duracao ?? "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-7 px-2">
            <h3 className="font-body text-sm font-semibold text-foreground">Sobre o procedimento</h3>
            <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-foreground/80 text-pretty">
              {procedimento.descricao || procedimento.procedimento}
            </p>
          </div>
        </div>

        <DrawerFooter className="flex-row gap-3 border-t border-border bg-card px-6 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 md:px-9">
          <DrawerClose asChild>
            <Button variant="outline" size="lg" className="flex-1 sm:flex-none sm:px-6">
              Fechar
            </Button>
          </DrawerClose>
          <Button size="lg" className="flex-[2]" onClick={handleAgendar}>
            <Calendar aria-hidden="true" />
            {cta}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
