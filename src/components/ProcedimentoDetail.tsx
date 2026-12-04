import { useEffect, useRef } from "react";
import { Calendar } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter, DrawerClose } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { formatDuracao, formatPreco } from "@/lib/format";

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

  const handleAgendar = () => {
    closedByPopState.current = true;
    history.replaceState(null, "");
    onOpenChange(false);
    onAgendar(procedimento.id, displayName, tipo);
  };

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      <DrawerContent className="flex max-h-[88vh] flex-col md:mx-auto md:max-w-[640px]">
        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-5 md:px-9 md:pt-7">
          <DrawerHeader className="p-0 text-left sm:text-left">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">{procedimento.especialidade}</span>
              {tag && (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground/70">{tag}</span>
              )}
            </div>
            <DrawerTitle className="mt-2 font-display text-[32px] font-normal leading-[1.08] tracking-normal text-foreground md:text-[38px]">
              {displayName}
            </DrawerTitle>
            {procedimento.nome_popular && procedimento.nome_popular !== procedimento.procedimento && (
              <p className="mt-2 text-sm text-muted-foreground">Nome técnico: {procedimento.procedimento}</p>
            )}
            <DrawerDescription className="sr-only">Detalhes do procedimento</DrawerDescription>
          </DrawerHeader>

          <dl className="mt-6 grid grid-cols-2 gap-3">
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

          <div className="mt-7">
            <h3 className="font-body text-sm font-semibold text-foreground">Sobre o procedimento</h3>
            <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-foreground/80 text-pretty">
              {procedimento.descricao || procedimento.procedimento}
            </p>
          </div>
        </div>

        <DrawerFooter className="flex-row gap-3 border-t border-border bg-card px-6 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 md:px-9">
          <DrawerClose asChild>
            <Button variant="outline" size="lg" className="flex-1 rounded-xl sm:flex-none sm:px-6">
              Fechar
            </Button>
          </DrawerClose>
          <Button size="lg" className="flex-[2] rounded-xl" onClick={handleAgendar}>
            <Calendar aria-hidden="true" />
            {cta}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
