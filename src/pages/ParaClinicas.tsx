import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowRight, CalendarDays, Check, Clock3, MessageCircle, Sparkles } from "lucide-react";
import { SalesDashboard } from "@/components/SalesDashboard";
import { SalesInteractivePanel } from "@/components/SalesInteractivePanel";
import { SalesExperience, SalesReveal } from "@/components/SalesExperience";
import { useAuth } from "@/hooks/useAuth";
import { descontoAnual, usePlanos } from "@/hooks/useAssinatura";
import { CicloToggle, PlanosGrid, type Ciclo } from "@/components/PlanosGrid";
import { LotadaLogo, LotadaMark } from "@/components/LotadaLogo";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CONTATO_LOTADA, linkWhatsAppLotada } from "@/lib/brand";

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
  const { data: planos = [], isLoading: planosCarregando, isError: planosErro, refetch: recarregarPlanos } = usePlanos();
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
    <div className="sales-page min-h-screen bg-background text-foreground">
      <SalesExperience />
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-[18px] py-4 sm:px-7">
          <Link to="/para-clinicas" className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Lotada, início">
            <LotadaMark className="h-8 w-8" />
            <LotadaLogo className="h-[18px] text-foreground" />
          </Link>
          <nav aria-label="Navegação principal" className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
            <a href="#demonstracao" className="transition-colors hover:text-foreground">Ver o painel</a>
            <a href="#recursos" className="transition-colors hover:text-foreground">Recursos</a>
            <a href="#como-funciona" className="transition-colors hover:text-foreground">Como funciona</a>
            <a href="#planos" className="transition-colors hover:text-foreground">Planos</a>
            <a href="#perguntas" className="transition-colors hover:text-foreground">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="h-10"><Link to={user ? "/" : "/onboarding?entrar=1"}>{user ? "Abrir painel" : "Entrar"}</Link></Button>
            <Button type="button" className="h-10 px-3 sm:px-4" onClick={testar}>Começar grátis <ArrowRight className="hidden sm:block" aria-hidden="true" /></Button>
          </div>
        </div>
        <nav aria-label="Navegação móvel" className="flex justify-between gap-4 overflow-x-auto border-t border-border px-5 py-3 text-sm font-medium text-muted-foreground md:hidden">
          <a href="#demonstracao" className="whitespace-nowrap hover:text-foreground">Ver painel</a><a href="#recursos" className="whitespace-nowrap hover:text-foreground">Recursos</a><a href="#como-funciona" className="whitespace-nowrap hover:text-foreground">Como funciona</a><a href="#planos" className="whitespace-nowrap hover:text-foreground">Planos</a><a href="#perguntas" className="whitespace-nowrap hover:text-foreground">Dúvidas</a>
        </nav>
      </header>

      <main>
        {/* Abertura */}
        <section className="mx-auto grid max-w-[1280px] items-center gap-12 px-[18px] pb-20 pt-14 sm:px-7 md:grid-cols-2 md:gap-12 md:pb-28 md:pt-24 lg:gap-20">
          <SalesReveal className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-mint/50 px-4 py-2 text-sm font-semibold text-primary"><span className="size-2 rounded-full bg-primary" aria-hidden="true" /> Gestão e agendamento para clínicas</p>
            <h1 className="mt-5 max-w-[12ch] text-balance font-display text-[48px] leading-[1.05] text-foreground sm:text-[64px] lg:text-[76px]">
              Mais tempo para <span className="sales-hero-emphasis">cuidar.</span> <span className="text-primary/70">Menos tempo para organizar.</span>
            </h1>
            <p className="mt-6 max-w-[31rem] text-[17px] leading-relaxed text-muted-foreground md:text-lg">
Uma experiência mais simples para seus pacientes. Uma rotina mais leve para você. Sua agenda, equipe e gestão conectadas em um só lugar.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button type="button" size="lg" className="group h-[54px] px-7 text-base shadow-hover transition-transform duration-300 hover:-translate-y-1" onClick={testar}>
                Experimentar grátis por 14 dias <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Button>
              <Button asChild size="lg" variant="ghost" className="h-[54px] px-5 text-base">
                <a href="#demonstracao">Explorar o painel <ArrowDown aria-hidden="true" /></a>
              </Button>
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground"><span className="flex items-center gap-1.5"><Check className="size-4 text-primary" aria-hidden="true" /> 14 dias grátis</span><span className="flex items-center gap-1.5"><Check className="size-4 text-primary" aria-hidden="true" /> Sem cartão para começar</span></p>
          </SalesReveal>
          <SalesReveal delay={0.15}><SalesDashboard /></SalesReveal>
        </section>

        <section id="demonstracao" aria-labelledby="demonstracao-titulo" className="scroll-mt-36 bg-deep px-[18px] py-16 text-deep-foreground sm:px-7 md:scroll-mt-24 md:py-24">
          <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
            <SalesReveal>
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-deep-foreground/80"><span className="size-2 rounded-full bg-mint" aria-hidden="true" /> Conheça a Lotada por dentro</p>
              <h2 id="demonstracao-titulo" className="mt-4 max-w-[15ch] text-balance font-display text-[36px] leading-tight md:text-[48px]">Sua clínica inteira, em uma tela.</h2>
              <p className="mt-5 max-w-[40ch] text-base leading-relaxed text-deep-foreground/80">Veja sua rotina ganhar forma. Novos agendamentos chegam, os horários se organizam e você acompanha tudo de um só lugar.</p>
              <ul className="mt-7 flex flex-col gap-4 text-sm sm:text-base">
                <li className="flex items-start gap-3"><Check className="mt-1 size-4 shrink-0 text-deep-foreground" aria-hidden="true" /> Veja os atendimentos de cada dia</li>
                <li className="flex items-start gap-3"><Check className="mt-1 size-4 shrink-0 text-deep-foreground" aria-hidden="true" /> Acompanhe recebimentos e valores previstos</li>
                <li className="flex items-start gap-3"><Check className="mt-1 size-4 shrink-0 text-deep-foreground" aria-hidden="true" /> Consulte pacientes e próximos atendimentos</li>
              </ul>
              <Button type="button" size="lg" className="group mt-8 h-[54px] bg-mint px-7 text-base text-mint-foreground transition-transform duration-300 hover:-translate-y-1 hover:bg-mint/90" onClick={testar}>Quero minha clínica na Lotada <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></Button>
              <p className="mt-3 text-sm text-deep-foreground/75">14 dias grátis, sem cartão para começar.</p>
            </SalesReveal>
            <SalesReveal delay={0.12}><SalesInteractivePanel /></SalesReveal>
          </div>
        </section>

        <section id="recursos" aria-labelledby="recursos-titulo" className="scroll-mt-36 md:scroll-mt-24 border-y border-border bg-card">
          <div className="mx-auto max-w-[1280px] px-[18px] py-16 sm:px-7 md:py-24">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <h2 id="recursos-titulo" className="max-w-[15ch] text-balance font-display text-[36px] leading-tight md:text-[48px]">Tudo o que sua rotina precisa, junto.</h2>
              <p className="max-w-[38ch] text-base leading-relaxed text-muted-foreground">Do primeiro contato à organização da agenda, a Lotada conecta os detalhes para sua clínica funcionar melhor.</p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              <SalesReveal className="h-full"><article className="sales-feature group flex h-full flex-col rounded-3xl bg-background p-6 md:p-8"><div className="flex items-center justify-between"><CalendarDays className="size-7 text-primary" aria-hidden="true" /><span className="text-sm text-muted-foreground">Agenda online</span></div><div className="mt-8 rounded-2xl bg-card p-4 transition-transform duration-500 group-hover:-translate-y-1"><div className="flex items-center justify-between text-sm font-semibold"><span>Próximos horários</span><span className="text-primary">Hoje</span></div><div className="mt-4 flex gap-2 text-sm"><span className="rounded-lg bg-mint px-3 py-2 text-mint-foreground">09:00</span><span className="rounded-lg bg-secondary px-3 py-2 text-secondary-foreground">10:30</span><span className="rounded-lg bg-secondary px-3 py-2 text-secondary-foreground">14:00</span></div></div><h3 className="mt-8 font-display text-2xl">Agenda sempre aberta</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Compartilhe seu link e deixe o paciente escolher procedimento, profissional e horário disponível.</p></article></SalesReveal>
              <SalesReveal delay={0.1} className="h-full"><article className="sales-feature group flex h-full flex-col rounded-3xl bg-background p-6 md:p-8"><div className="flex items-center justify-between"><MessageCircle className="size-7 text-primary" aria-hidden="true" /><span className="text-sm text-muted-foreground">WhatsApp</span></div><div className="mt-8 rounded-2xl bg-card p-4 transition-transform duration-500 group-hover:-translate-y-1"><p className="rounded-xl bg-mint p-3 text-sm leading-relaxed text-mint-foreground">Olá! Sua consulta está confirmada.</p><p className="mt-3 flex items-center gap-2 text-sm font-medium text-primary"><Check className="size-4" aria-hidden="true" /> Confirmação enviada</p></div><h3 className="mt-8 font-display text-2xl">Conversas que avançam</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Nos planos Profissional e Clínica+, confirmações e lembretes pelo WhatsApp ajudam a organizar o atendimento.</p></article></SalesReveal>
              <SalesReveal delay={0.2} className="h-full"><article className="sales-feature group flex h-full flex-col rounded-3xl bg-background p-6 md:p-8"><div className="flex items-center justify-between"><Sparkles className="size-7 text-primary" aria-hidden="true" /><span className="text-sm text-muted-foreground">Gestão</span></div><div className="mt-8 rounded-2xl bg-card p-4 transition-transform duration-500 group-hover:-translate-y-1"><p className="text-sm text-muted-foreground">Uma visão da sua clínica</p><div className="mt-3 flex items-end justify-between gap-3"><span className="text-xl font-semibold text-card-foreground">Tudo conectado</span><ArrowRight className="size-5 text-primary transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" /></div></div><h3 className="mt-8 font-display text-2xl">Sua clínica em perspectiva</h3><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Acompanhe clientes, profissionais, atendimentos e financeiro sem espalhar sua rotina em várias ferramentas.</p></article></SalesReveal>
            </div>
          </div>
        </section>

        <section className="bg-deep px-[18px] py-16 text-deep-foreground sm:px-7 md:py-20">
          <SalesReveal className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-8 md:flex-row md:items-end">
            <div><p className="text-sm font-semibold text-deep-foreground/75">Sua rotina, com mais espaço para o que importa</p><h2 className="mt-4 max-w-[22ch] text-balance font-display text-[36px] leading-tight md:text-[48px]">A agenda trabalha. Você cuida.</h2><p className="mt-4 max-w-[55ch] text-base leading-relaxed text-deep-foreground/80">Deixe seus pacientes encontrarem horários e mantenha as informações da clínica em um só lugar.</p></div>
            <Button type="button" size="lg" className="group h-[54px] shrink-0 bg-mint px-7 text-base text-mint-foreground transition-transform duration-300 hover:-translate-y-1 hover:bg-mint/90" onClick={testar}>Começar agora <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></Button>
          </SalesReveal>
        </section>

        {/* Como funciona */}
        <section aria-labelledby="como-funciona" className="bg-background">
          <div className="mx-auto max-w-[1180px] px-[18px] py-16 sm:px-7 md:py-24">
            <p className="text-sm font-semibold text-primary">Simples desde o primeiro passo</p>
            <h2 id="como-funciona" className="mt-3 scroll-mt-36 md:scroll-mt-24 text-balance font-display text-[36px] leading-tight md:text-[48px]">Sua clínica online em três passos.</h2>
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
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 id="dois-lados" className="max-w-[18ch] font-display text-[36px] leading-tight md:text-[44px]">Uma experiência melhor <span className="text-primary/70">dos dois lados.</span></h2>
            <p className="max-w-[34ch] text-base leading-relaxed text-muted-foreground">Mais praticidade para quem agenda. Mais tranquilidade para quem cuida.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {[{ titulo: "Para o paciente", descricao: "Uma forma mais simples de cuidar de si.", itens: PACIENTE, icon: CalendarDays }, { titulo: "Para a clínica", descricao: "Tudo em ordem para cuidar melhor.", itens: CLINICA, icon: Sparkles }].map(({ titulo, descricao, itens, icon: Icon }) => (
              <SalesReveal key={titulo} className="h-full">
                <article className="group h-full rounded-3xl border border-border bg-card p-6 text-card-foreground transition-colors duration-300 hover:border-primary/40 md:p-8">
                  <div className="flex items-start justify-between gap-4"><div><h3 className="font-display text-[28px] leading-tight">{titulo}</h3><p className="mt-2 text-sm text-muted-foreground">{descricao}</p></div><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-mint text-mint-foreground transition-transform duration-300 group-hover:-translate-y-1"><Icon className="size-5" aria-hidden="true" /></span></div>
                  <ul className="mt-7 flex flex-col gap-1 text-[15px]">{itens.map((item) => <li key={item} className="flex items-start gap-3 rounded-xl px-3 py-3 transition-colors duration-200 hover:bg-secondary"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" /><span>{item}</span></li>)}</ul>
                </article>
              </SalesReveal>
            ))}
          </div>
          <p className="mt-6 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">Nos planos Profissional e Clínica+, o WhatsApp da clínica também confirma, lembra e agenda sozinho, e um assistente com IA ajuda o paciente a achar o procedimento certo no catálogo.</p>
        </section>

        {/* Planos */}
        <section id="planos" aria-labelledby="planos-titulo" className="scroll-mt-36 md:scroll-mt-24 border-t border-border">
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
              {planosCarregando ? (
                <div className="grid gap-3 md:grid-cols-3 md:gap-4" aria-label="Carregando planos" aria-busy="true">
                  {[0, 1, 2].map((i) => <div key={i} className="h-[460px] animate-pulse rounded-3xl bg-muted" />)}
                </div>
              ) : planosErro || planos.length === 0 ? (
                <div className="rounded-3xl border border-border bg-card p-6 text-card-foreground" role="status">
                  <p>Não foi possível mostrar os planos agora. Tente novamente para consultar os valores atualizados.</p>
                  <Button type="button" variant="outline" className="mt-4" onClick={() => void recarregarPlanos()}>Tentar novamente</Button>
                </div>
              ) : (
                <PlanosGrid planos={planos} ciclo={ciclo} rotuloBotao={() => "Começar teste grátis"} onEscolher={testar} />
              )}
            </div>
          </div>
        </section>

        {/* Dúvidas */}
        <section id="perguntas" aria-labelledby="perguntas-titulo" className="mx-auto max-w-[860px] scroll-mt-36 md:scroll-mt-24 px-[18px] py-16 sm:px-7 md:py-24">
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
          <SalesReveal className="flex flex-col items-start justify-between gap-6 rounded-[32px] bg-deep p-8 text-deep-foreground md:flex-row md:items-center md:p-12">
            <div><p className="flex items-center gap-2 text-sm text-deep-foreground/80"><Clock3 className="size-4" aria-hidden="true" /> Uma rotina mais leve começa aqui</p><h2 className="mt-4 max-w-[17ch] text-balance font-display text-[34px] leading-tight md:text-[44px]">Sua clínica merece mais tempo para cuidar.</h2><p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-deep-foreground/80">Experimente a Lotada por 14 dias. Sem cartão para começar e com liberdade para decidir depois.</p></div>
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
          </SalesReveal>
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
