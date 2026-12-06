import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { addDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ExternalLink, Loader2, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import {
  descontoAnual, diasAte, formatCentavos, useAssinatura, usePagamentos, usePlanos,
  type Plano, type SituacaoAssinatura,
} from "@/hooks/useAssinatura";
import { CicloToggle, PlanosGrid, type Ciclo } from "@/components/PlanosGrid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { linkWhatsAppLotada } from "@/lib/brand";

const dataLonga = (iso?: string | null) => (iso ? format(parseISO(iso), "d 'de' MMMM", { locale: ptBR }) : "");

const statusPagamento: Record<string, { label: string; className: string }> = {
  pendente: { label: "Aguardando", className: "bg-[hsl(var(--cat-4))] text-[hsl(var(--cat-4-fg))]" },
  pago: { label: "Pago", className: "bg-mint text-mint-foreground" },
  vencido: { label: "Vencido", className: "bg-peach text-peach-foreground" },
  estornado: { label: "Estornado", className: "bg-muted text-muted-foreground" },
  cancelado: { label: "Cancelado", className: "bg-muted text-muted-foreground" },
};

/** Lê a mensagem de erro que a edge function devolve no corpo JSON. */
async function mensagemDeErro(error: unknown, padrao = "Não foi possível abrir o pagamento. Tente de novo em instantes."): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const corpo = await error.context.json().catch(() => null);
    if (corpo?.error) return corpo.error;
  }
  return padrao;
}

interface ResumoProps {
  situacao: SituacaoAssinatura;
  planoNome: string | null;
  status: string | null;
  proximoVencimento: string | null;
  atrasadaDesde: string | null;
  testeAte: string | null;
}

function Resumo({ situacao, planoNome, status, proximoVencimento, atrasadaDesde, testeAte }: ResumoProps) {
  let titulo = "";
  let texto = "";
  let tom = "bg-card border border-border";
  if (situacao === "teste") {
    const dias = diasAte(testeAte);
    titulo = dias === 1 ? "Teste grátis: falta 1 dia" : `Teste grátis: faltam ${dias} dias`;
    texto = `Até ${dataLonga(testeAte)}, com tudo do plano Profissional. Escolha um plano para a agenda online não pausar.`;
    tom = "bg-mint text-mint-foreground";
  } else if (situacao === "ativa") {
    titulo = `Plano ${planoNome ?? ""}`.trim();
    texto = status === "cancelada"
      ? `Assinatura cancelada. Tudo funciona até ${dataLonga(proximoVencimento)}.`
      : proximoVencimento
        ? `Ativo. Próxima cobrança em ${dataLonga(proximoVencimento)}.`
        : "Ativo, liberado pela equipe Lotada.";
  } else if (situacao === "atrasada") {
    const limite = atrasadaDesde ? addDays(parseISO(atrasadaDesde), 7).toISOString() : null;
    titulo = "Pagamento em atraso";
    texto = `A cobrança venceu em ${dataLonga(atrasadaDesde)}. Pague até ${dataLonga(limite)} para a agenda online não pausar.`;
    tom = "bg-peach text-peach-foreground";
  } else {
    titulo = "Agenda online pausada";
    texto = "O teste grátis acabou ou a assinatura não foi paga. Escolha um plano para voltar a receber agendamentos.";
    tom = "bg-deep text-deep-foreground";
  }
  return (
    <div className={`rounded-3xl p-5 md:p-6 ${tom}`} role="status">
      <p className="font-display text-[26px] leading-tight">{titulo}</p>
      <p className="mt-1.5 max-w-[60ch] text-[15px] leading-relaxed opacity-85">{texto}</p>
    </div>
  );
}

interface AdminAssinaturaProps {
  /** Teste acabou ou pagamento não veio: a tela vira o único caminho do painel. */
  bloqueada?: boolean;
}

export function AdminAssinatura({ bloqueada = false }: AdminAssinaturaProps) {
  const queryClient = useQueryClient();
  const { clinic, isOwner } = useActiveClinic();
  const { data: assinatura, isLoading } = useAssinatura(clinic?.id);
  const { data: planos = [] } = usePlanos();
  const { data: pagamentos = [] } = usePagamentos(clinic?.id);
  const [ciclo, setCiclo] = useState<Ciclo>("mensal");
  const [escolhido, setEscolhido] = useState<Plano | null>(null);
  const [documento, setDocumento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [cancelando, setCancelando] = useState(false);

  const temAssinaturaPaga = assinatura?.situacao === "ativa" || assinatura?.situacao === "atrasada";
  const planoAtual = temAssinaturaPaga && assinatura?.ciclo === ciclo ? assinatura?.plano : null;
  const desconto = planos[0] ? descontoAnual(planos[0]) : 0;
  const documentoValido = [11, 14].includes(documento.replace(/\D/g, "").length);
  const contato = linkWhatsAppLotada(`Olá! Tenho a clínica ${clinic?.name ?? ""} na Lotada e quero falar sobre a assinatura.`);

  async function irParaPagamento(e: React.FormEvent) {
    e.preventDefault();
    if (!escolhido || !documentoValido) return;
    setEnviando(true);
    setErro("");
    const { data, error } = await supabase.functions.invoke("assinatura-checkout", {
      body: { plano: escolhido.id, ciclo, cpfCnpj: documento.replace(/\D/g, ""), telefone: telefone.replace(/\D/g, "") || undefined },
    });
    if (error) {
      setErro(await mensagemDeErro(error));
      setEnviando(false);
      return;
    }
    await atualizarDados();
    if (data?.alterado) {
      toast.success(`Plano alterado para ${escolhido.nome}`, { description: "O novo valor vale a partir da próxima cobrança." });
      setEnviando(false);
      setEscolhido(null);
      return;
    }
    if (!data?.url) {
      toast.success("Assinatura criada", { description: "A cobrança aparece em Cobranças em instantes." });
      setEnviando(false);
      setEscolhido(null);
      return;
    }
    window.location.assign(data.url);
  }

  async function atualizarDados() {
    await queryClient.invalidateQueries({ queryKey: ["assinatura", clinic?.id] });
    await queryClient.invalidateQueries({ queryKey: ["pagamentos", clinic?.id] });
  }

  async function cancelarAssinatura() {
    setCancelando(true);
    const { data, error } = await supabase.functions.invoke("assinatura-checkout", { body: { acao: "cancelar" } });
    setCancelando(false);
    if (error) {
      toast.error(await mensagemDeErro(error, "Não foi possível cancelar agora. Tente de novo em instantes."));
      return;
    }
    await atualizarDados();
    toast.success("Assinatura cancelada", {
      description: data?.acessoAte ? `Tudo continua funcionando até ${dataLonga(data.acessoAte)}.` : "Nenhuma cobrança nova será gerada.",
    });
  }

  const podeCancelar = isOwner && !!assinatura?.status && assinatura.status !== "cancelada";

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-[32px] leading-tight text-foreground md:text-[36px]">
          {bloqueada ? "Escolha um plano para continuar" : "Assinatura"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pagamento por Pix, boleto ou cartão. A cobrança chega por e-mail e fica listada aqui.
        </p>
      </div>

      {isLoading ? (
        <div className="h-[104px] animate-pulse rounded-3xl bg-muted" aria-hidden="true" />
      ) : assinatura ? (
        <Resumo
          situacao={assinatura.situacao}
          planoNome={assinatura.plano_nome}
          status={assinatura.status}
          proximoVencimento={assinatura.proximo_vencimento}
          atrasadaDesde={assinatura.atrasada_desde}
          testeAte={assinatura.teste_ate}
        />
      ) : null}

      <section aria-labelledby="planos-titulo" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="planos-titulo" className="font-display text-[26px] leading-tight text-foreground">Planos</h3>
          <CicloToggle ciclo={ciclo} onChange={setCiclo} desconto={desconto} />
        </div>
        {!isOwner && (
          <p className="rounded-2xl bg-muted px-4 py-3 text-sm text-muted-foreground">
            Só o dono da clínica pode assinar ou mudar de plano.
          </p>
        )}
        <PlanosGrid
          planos={planos}
          ciclo={ciclo}
          planoAtual={planoAtual}
          desabilitado={!isOwner}
          rotuloBotao={(p) => (temAssinaturaPaga ? `Mudar para ${p.nome}` : `Assinar ${p.nome}`)}
          onEscolher={(p) => { setEscolhido(p); setErro(""); }}
        />
      </section>

      <section aria-labelledby="cobrancas-titulo" className="rounded-3xl border border-border bg-card p-5 md:p-6">
        <h3 id="cobrancas-titulo" className="font-display text-[24px] leading-tight text-foreground">Cobranças</h3>
        {pagamentos.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma cobrança ainda. Quando você assinar, elas aparecem aqui.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {pagamentos.map((p) => {
              const st = statusPagamento[p.status] ?? statusPagamento.pendente;
              const aberto = (p.status === "pendente" || p.status === "vencido") && p.link_pagamento;
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-foreground">{p.descricao}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {p.pago_em ? `Pago em ${dataLonga(p.pago_em)}` : p.vencimento ? `Vence em ${dataLonga(p.vencimento)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[15px] font-semibold tabular-nums text-foreground">{formatCentavos(p.valor_centavos)}</span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.className}`}>{st.label}</span>
                    {aberto && (
                      <a
                        href={p.link_pagamento!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Pagar
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {contato ? (
          <p className="text-sm text-muted-foreground">
            Dúvida sobre cobrança ou nota?{" "}
            <a href={contato} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Fale com a Lotada no WhatsApp
            </a>
          </p>
        ) : <span />}
        {podeCancelar && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="ghost" className="text-muted-foreground" disabled={cancelando}>
                {cancelando && <Loader2 className="animate-spin" aria-hidden="true" />}
                Cancelar assinatura
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="font-display text-2xl font-normal">Cancelar a assinatura?</AlertDialogTitle>
                <AlertDialogDescription>
                  {assinatura?.status === "pendente"
                    ? "A cobrança em aberto é cancelada e a clínica volta ao teste grátis até o fim do prazo."
                    : `Nenhuma cobrança nova será gerada. A agenda online e o painel funcionam até ${dataLonga(assinatura?.proximo_vencimento)}; depois, pausam. Seus dados ficam guardados.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Manter assinatura</AlertDialogCancel>
                <AlertDialogAction onClick={cancelarAssinatura} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Cancelar assinatura
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <Dialog open={!!escolhido} onOpenChange={(open) => !open && !enviando && setEscolhido(null)}>
        <DialogContent className="max-w-md">
          <form onSubmit={irParaPagamento}>
            <DialogHeader>
              <DialogTitle className="font-display text-2xl font-normal">
                {escolhido ? `Plano ${escolhido.nome}, ${ciclo}` : "Assinatura"}
              </DialogTitle>
              <DialogDescription>
                {escolhido &&
                  `${formatCentavos(ciclo === "anual" ? escolhido.preco_anual_centavos : escolhido.preco_mensal_centavos)} ${ciclo === "anual" ? "por ano" : "por mês"}${
                    escolhido.implantacao_centavos > 0 && !temAssinaturaPaga ? ` + implantação de ${formatCentavos(escolhido.implantacao_centavos)}, uma vez` : ""
                  }. ${temAssinaturaPaga ? "Se a clínica já paga pelo app, a mudança vale a partir da próxima cobrança." : "Você vai para a página de pagamento e escolhe Pix, boleto ou cartão."}`}
              </DialogDescription>
            </DialogHeader>
            <div className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="documento">CPF ou CNPJ de quem paga</Label>
                <Input
                  id="documento"
                  inputMode="numeric"
                  autoComplete="off"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value.replace(/[^\d./-]/g, "").slice(0, 18))}
                  placeholder="Só números"
                  required
                  aria-invalid={documento.length > 0 && !documentoValido}
                />
                <p className="text-xs text-muted-foreground">Vai na nota e na cobrança. 11 dígitos (CPF) ou 14 (CNPJ).</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="telefone-cobranca">WhatsApp para avisos de cobrança (opcional)</Label>
                <Input
                  id="telefone-cobranca"
                  inputMode="tel"
                  autoComplete="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value.replace(/[^\d() +-]/g, "").slice(0, 20))}
                  placeholder="(11) 99999-8888"
                />
              </div>
              {erro && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{erro}</p>}
            </div>
            <DialogFooter className="mt-6 gap-2 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => setEscolhido(null)} disabled={enviando}>
                Voltar
              </Button>
              <Button type="submit" disabled={!documentoValido || enviando}>
                {enviando && <Loader2 className="animate-spin" aria-hidden="true" />}
                {enviando ? "Abrindo pagamento…" : "Ir para o pagamento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface AvisoAssinaturaProps {
  clinicId?: string | null;
  onVerPlanos: () => void;
}

/** Faixa no topo do painel durante o teste grátis ou com pagamento atrasado. */
export function AvisoAssinatura({ clinicId, onVerPlanos }: AvisoAssinaturaProps) {
  const { data } = useAssinatura(clinicId);
  if (!data || (data.situacao !== "teste" && data.situacao !== "atrasada")) return null;
  const atrasada = data.situacao === "atrasada";
  const dias = diasAte(data.teste_ate);
  return (
    <div
      role="status"
      className={`mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl px-4 py-3 ${atrasada ? "bg-peach text-peach-foreground" : "bg-mint text-mint-foreground"}`}
    >
      <p className="text-sm font-medium">
        {atrasada
          ? "Pagamento em atraso. Regularize para a agenda online não pausar."
          : dias === 1 ? "Teste grátis: falta 1 dia." : `Teste grátis: faltam ${dias} dias.`}
      </p>
      <button
        type="button"
        onClick={onVerPlanos}
        className="rounded-full px-3 py-1.5 text-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {atrasada ? "Ver cobrança" : "Ver planos"}
      </button>
    </div>
  );
}
