import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, MessageCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { descontoAnual, usePlanos } from "@/hooks/useAssinatura";
import { CicloToggle, PlanosGrid, type Ciclo } from "@/components/PlanosGrid";
import { LotadaLogo, LotadaMark } from "@/components/LotadaLogo";
import { EASE_SAIDA } from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CONTATO_LOTADA, linkWhatsAppLotada } from "@/lib/brand";

/* Agenda da semana que vai lotando: a ilustração do que o produto faz. */
const DIAS = ["Seg 7", "Ter 8", "Qua 9", "Qui 10", "Sex 11", "Sáb 12"];
const HORAS = ["08h", "09h", "10h", "11h", "14h", "15h", "16h"];
const PROCEDIMENTOS = [
  { nome: "Limpeza", cat: 2 },
  { nome: "Resina", cat: 3 },
  { nome: "Avaliação", cat: 6 },
  { nome: "Botox", cat: 5 },
  { nome: "Canal", cat: 1 },
  { nome: "Lentes", cat: 8 },
  { nome: "Aparelho", cat: 7 },
  { nome: "Peeling", cat: 4 },
];
// [dia, hora] livres no fim da animação: a semana fica quase lotada, não cheia demais
const LIVRES = new Set(["0-6", "2-0", "3-5", "5-4", "5-5", "5-6"]);
// Ordem em que os horários vão sendo marcados (embaralhada, sempre a mesma)
const CELULAS = DIAS.flatMap((_, d) => HORAS.map((__, h) => ({ d, h })))
  .filter(({ d, h }) => !LIVRES.has(`${d}-${h}`))
  .map((c, i) => ({ ...c, proc: PROCEDIMENTOS[(c.d * 3 + c.h * 5) % PROCEDIMENTOS.length], ordem: (i * 17) % 36 }));

function AgendaLotando() {
  return (
    <div className="rounded-[28px] border border-border bg-card p-4 sm:p-5" aria-hidden="true">
      <div className="mb-4 flex items-baseline justify-between gap-3 px-1">
        <p className="font-display text-[20px] leading-tight text-foreground sm:text-[22px]">Agenda</p>
        <p className="whitespace-nowrap text-[13px] text-muted-foreground">7 a 12 de dezembro</p>
      </div>
      {/* Enche uma vez, quando a agenda aparece na tela (no celular ela fica abaixo da dobra) */}
      <motion.div
        initial="vazia"
        whileInView="cheia"
        viewport={{ once: true, amount: 0.35 }}
        className="grid grid-cols-[34px_repeat(4,minmax(0,1fr))] gap-1.5 sm:grid-cols-[38px_repeat(6,minmax(0,1fr))]"
      >
        <span />
        {DIAS.map((dia, d) => (
          <span key={dia} className={`pb-1 text-center text-[12px] font-semibold text-muted-foreground ${d >= 4 ? "hidden sm:block" : ""}`}>
            {dia}
          </span>
        ))}
        {HORAS.map((hora, h) => (
          <div key={hora} className="contents">
            <span className="flex items-center text-[11px] font-medium text-muted-foreground tabular-nums">{hora}</span>
            {DIAS.map((dia, d) => {
              const cel = CELULAS.find((c) => c.d === d && c.h === h);
              return (
                <div key={`${dia}-${hora}`} className={`relative h-9 rounded-[10px] border border-dashed border-border sm:h-10 ${d >= 4 ? "hidden sm:block" : ""}`}>
                  {cel && (
                    <motion.span
                      custom={cel.ordem}
                      variants={{
                        vazia: { opacity: 0, scale: 0.85 },
                        cheia: (ordem: number) => ({
                          opacity: 1,
                          scale: 1,
                          transition: { delay: 0.2 + ordem * 0.05, duration: 0.32, ease: EASE_SAIDA },
                        }),
                      }}
                      className="absolute -inset-px flex items-center truncate rounded-[10px] px-2 text-[11px] font-semibold"
                      style={{ backgroundColor: `hsl(var(--cat-${cel.proc.cat}))`, color: `hsl(var(--cat-${cel.proc.cat}-fg))` }}
                    >
                      {cel.proc.nome}
                    </motion.span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

const PASSOS = (host: string) => [
  {
    titulo: "Crie a conta da clínica",
    texto: "Escolha o tipo de negócio. O catálogo vem preenchido com procedimentos do setor; você ajusta preços, duração e horários de cada profissional.",
  },
  {
    titulo: "Divulgue o seu link",
    texto: `A clínica ganha um endereço próprio, como ${host}/c/sua-clinica. Ele vai na bio do Instagram, no WhatsApp e no Google.`,
  },
  {
    titulo: "Receba as marcações",
    texto: "O paciente escolhe o procedimento, o profissional e o horário livre. Você vê tudo no painel e confirma, remarca ou cancela.",
  },
];

const PACIENTE = [
  "Vê procedimentos, valores e duração antes de marcar",
  "Marca a qualquer hora, sem esperar alguém responder",
  "Põe a consulta na agenda do celular com um toque",
  "Confirma presença ou cancela pelo próprio link",
];

const CLINICA = [
  "Agenda por profissional, sala e unidade",
  "Clientes com histórico de consultas",
  "Financeiro, comissões e pacotes de sessões",
  "Aniversariantes do mês e quem não volta há tempos",
];

const PERGUNTAS = [
  {
    p: "Preciso de cartão para testar?",
    r: "Não. São 14 dias grátis com tudo do plano Profissional. Só no fim você escolhe um plano, se quiser continuar.",
  },
  {
    p: "O que acontece quando o teste acaba?",
    r: "Se nenhum plano for escolhido, a agenda online pausa e o painel mostra só a tela de planos. Seus dados ficam guardados e voltam assim que você assinar.",
  },
  {
    p: "Como eu pago?",
    r: "Por Pix, boleto ou cartão, numa página de pagamento segura do Asaas. A cobrança chega por e-mail e fica listada no painel, em Assinatura.",
  },
  {
    p: "Posso cancelar?",
    r: "Sim, no próprio painel, sem multa. Tudo continua funcionando até o fim do período que você já pagou.",
  },
  {
    p: "Meus pacientes precisam baixar um aplicativo?",
    r: "Não. O link abre no navegador do celular ou do computador. O paciente cria uma conta com e-mail para marcar e acompanhar as consultas.",
  },
  {
    p: "Como funciona o WhatsApp automático?",
    r: "Nos planos Profissional e Clínica+, o WhatsApp da clínica confirma e lembra consultas e responde quem quer marcar. A equipe Lotada configura na implantação, junto com você.",
  },
  {
    p: "Quem vê os dados dos meus pacientes?",
    r: "Só a equipe da sua clínica. Cada clínica enxerga apenas os próprios clientes e agendamentos; essa separação é feita no banco de dados, não só na tela.",
  },
];

export default function ParaClinicas() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: planos = [] } = usePlanos();
  const [ciclo, setCiclo] = useState<Ciclo>("mensal");
  const desconto = planos[0] ? descontoAnual(planos[0]) : 0;
  const whatsapp = linkWhatsAppLotada("Olá! Quero saber mais sobre a Lotada para a minha clínica.");

  useEffect(() => {
    const anterior = document.title;
    document.title = "Lotada: agendamento online para clínicas";
    return () => { document.title = anterior; };
  }, []);

  const testar = () => navigate("/onboarding");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-[1180px] items-center justify-between gap-4 px-[18px] py-5 sm:px-7">
        <Link to="/para-clinicas" className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Lotada">
          <LotadaMark className="h-8 w-8" />
          <LotadaLogo className="h-[18px] text-foreground" />
        </Link>
        <nav aria-label="Página" className="flex items-center gap-1 sm:gap-2">
          <a href="#planos" className="hidden rounded-full px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground sm:inline-block">Planos</a>
          <a href="#perguntas" className="hidden rounded-full px-3 py-2 text-sm font-medium text-foreground/80 hover:text-foreground sm:inline-block">Dúvidas</a>
          {user ? (
            <Button asChild variant="outline" className="h-10">
              <Link to="/">Abrir painel</Link>
            </Button>
          ) : (
            <Button asChild variant="ghost" className="h-10">
              <Link to="/onboarding?entrar=1">Entrar</Link>
            </Button>
          )}
        </nav>
      </header>

      <main>
        {/* Abertura */}
        <section className="mx-auto grid max-w-[1180px] items-center gap-10 px-[18px] pb-16 pt-6 sm:px-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-12 md:pb-24 md:pt-12">
          <div className="min-w-0">
            <h1 className="max-w-[10ch] font-display text-[52px] leading-[0.98] text-foreground sm:text-[68px] lg:text-[84px]">
              Agenda cheia no automático.
            </h1>
            <p className="mt-6 max-w-[33rem] text-[17px] leading-relaxed text-muted-foreground md:text-lg">
              A Lotada dá à sua clínica um link de agendamento com catálogo e preços. O paciente marca sozinho, a qualquer
              hora, e você acompanha tudo num painel.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" className="h-[52px] px-7 text-base" onClick={testar}>
                Testar grátis por 14 dias
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-[52px] px-5 text-base">
                <a href="#planos">Ver planos e preços</a>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Sem cartão para testar. Cancele quando quiser.</p>
          </div>
          <AgendaLotando />
        </section>

        {/* Como funciona */}
        <section aria-labelledby="como-funciona" className="border-y border-border bg-card">
          <div className="mx-auto max-w-[1180px] px-[18px] py-16 sm:px-7 md:py-20">
            <h2 id="como-funciona" className="font-display text-[36px] leading-tight md:text-[44px]">Como funciona</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
              {PASSOS(window.location.host).map((passo, i) => (
                <li key={passo.titulo} className="min-w-0">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-deep text-base font-semibold text-deep-foreground tabular-nums">
                    {i + 1}
                  </span>
                  <h3 className="mt-4 font-body text-[19px] font-semibold leading-snug">{passo.titulo}</h3>
                  <p className="mt-2 max-w-[34ch] text-[15px] leading-relaxed text-muted-foreground">{passo.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Paciente e clínica */}
        <section aria-labelledby="dois-lados" className="mx-auto max-w-[1180px] px-[18px] py-16 sm:px-7 md:py-24">
          <h2 id="dois-lados" className="max-w-[18ch] font-display text-[36px] leading-tight md:text-[44px]">
            Feito para quem marca e para quem atende
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl bg-peach p-6 text-peach-foreground md:p-8">
              <h3 className="font-display text-[28px] leading-tight">O paciente</h3>
              <ul className="mt-5 space-y-3 text-[16px]">
                {PACIENTE.map((t) => (
                  <li key={t} className="flex gap-2.5"><Check className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-mint p-6 text-mint-foreground md:p-8">
              <h3 className="font-display text-[28px] leading-tight">A clínica</h3>
              <ul className="mt-5 space-y-3 text-[16px]">
                {CLINICA.map((t) => (
                  <li key={t} className="flex gap-2.5"><Check className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-6 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
            Nos planos Profissional e Clínica+, o WhatsApp da clínica também confirma, lembra e agenda sozinho, e um assistente
            com IA ajuda o paciente a achar o procedimento certo no catálogo.
          </p>
        </section>

        {/* Planos */}
        <section id="planos" aria-labelledby="planos-titulo" className="scroll-mt-6 border-t border-border">
          <div className="mx-auto max-w-[1180px] px-[18px] py-16 sm:px-7 md:py-24">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <h2 id="planos-titulo" className="font-display text-[36px] leading-tight md:text-[44px]">Planos</h2>
                <p className="mt-2 max-w-[50ch] text-[15px] text-muted-foreground">
                  Todos começam com 14 dias grátis do Profissional. Pague por Pix, boleto ou cartão.
                </p>
              </div>
              <CicloToggle ciclo={ciclo} onChange={setCiclo} desconto={desconto} />
            </div>
            <div className="mt-10">
              {planos.length === 0 ? (
                <div className="grid gap-3 md:grid-cols-3 md:gap-4" aria-hidden="true">
                  {[0, 1, 2].map((i) => <div key={i} className="h-[460px] animate-pulse rounded-3xl bg-muted" />)}
                </div>
              ) : (
                <PlanosGrid planos={planos} ciclo={ciclo} rotuloBotao={() => "Testar grátis"} onEscolher={testar} />
              )}
            </div>
          </div>
        </section>

        {/* Dúvidas */}
        <section id="perguntas" aria-labelledby="perguntas-titulo" className="mx-auto max-w-[860px] scroll-mt-6 px-[18px] py-16 sm:px-7 md:py-24">
          <h2 id="perguntas-titulo" className="font-display text-[36px] leading-tight md:text-[44px]">Dúvidas</h2>
          <Accordion type="single" collapsible className="mt-8">
            {PERGUNTAS.map(({ p, r }) => (
              <AccordionItem key={p} value={p}>
                <AccordionTrigger className="text-left font-body text-[17px] font-semibold hover:no-underline">{p}</AccordionTrigger>
                <AccordionContent className="max-w-[64ch] text-[15px] leading-relaxed text-muted-foreground">{r}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* Fechamento */}
        <section className="mx-auto max-w-[1180px] px-[18px] pb-20 sm:px-7">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[32px] bg-deep p-8 text-deep-foreground md:flex-row md:items-center md:p-12">
            <h2 className="max-w-[16ch] font-display text-[34px] leading-tight md:text-[44px]">Sua agenda online pode estar no ar hoje.</h2>
            <div className="flex flex-wrap gap-3">
              <Button type="button" size="lg" className="h-[52px] bg-mint px-7 text-base text-mint-foreground hover:bg-mint/90" onClick={testar}>
                Testar grátis por 14 dias
              </Button>
              {whatsapp && (
                <Button asChild size="lg" variant="outline" className="h-[52px] border-deep-foreground/30 bg-transparent px-5 text-base text-deep-foreground hover:bg-deep-foreground/10 hover:text-deep-foreground">
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                    <MessageCircle aria-hidden="true" />
                    Falar no WhatsApp
                  </a>
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-4 px-[18px] py-8 text-sm text-muted-foreground sm:px-7">
          <span className="inline-flex items-center gap-2">
            <LotadaLogo className="h-[14px] text-foreground" /> Agendamento online para clínicas.
          </span>
          <span className="flex flex-wrap gap-4">
            {CONTATO_LOTADA.email && <a href={`mailto:${CONTATO_LOTADA.email}`} className="hover:text-foreground">{CONTATO_LOTADA.email}</a>}
            <Link to="/onboarding?entrar=1" className="hover:text-foreground">Entrar</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
