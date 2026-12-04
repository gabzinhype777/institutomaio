import React, { useState } from "react";
import { Drawer, DrawerContent, DrawerOverlay, DrawerPortal } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Search, Star, Clock, ArrowRight, ArrowLeft, ClipboardList, DollarSign, UserCheck, CalendarCheck, CalendarClock, X, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface TutorialModalProps {
  /** Nome da clínica mostrado na primeira tela. */
  clinicName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STORAGE_KEY = "instituto-maio-tutorial-visto";

const staggerItem = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.35, ease: "easeOut" as const },
  }),
};

const faqItems = [
  {
    question: "Como cancelo um agendamento?",
    answer: "Vá em \"Consultas\" na barra inferior, encontre a consulta desejada e toque em \"Cancelar agendamento\". Você poderá informar o motivo do cancelamento.",
  },
  {
    question: "Posso escolher meu profissional?",
    answer: "Sim! Ao agendar, você verá a lista de profissionais disponíveis para a especialidade. Se já atendeu com algum, ele aparecerá destacado como sugestão.",
  },
  {
    question: "Como recebo a confirmação?",
    answer: "Após agendar, sua consulta aparece imediatamente em \"Consultas\" com status \"Pendente\". A clínica confirmará e o status mudará para \"Confirmado\".",
  },
  {
    question: "E se eu precisar remarcar?",
    answer: "Cancele o agendamento atual informando \"Quero remarcar\" como motivo e faça um novo agendamento com a data e horário desejados.",
  },
];

const slides = [
  {
    id: "proposta",
    title: "Seu sorriso, seu tempo",
    subtitle: "Instituto Maio",
    content: (
      <div className="flex flex-col items-center gap-6 text-center">
        <motion.div
          className="relative flex h-24 w-24 items-center justify-center"
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 18, stiffness: 220 }}
        >
          <span aria-hidden="true" className="absolute inset-0 rounded-full bg-blush" />
          <span aria-hidden="true" className="absolute -inset-3 rounded-full border border-blush-foreground/15" />
          <CalendarClock className="relative h-10 w-10 text-primary" strokeWidth={1.5} />
        </motion.div>
        <div className="space-y-2">
          <p className="mx-auto max-w-[300px] text-base font-medium leading-relaxed text-foreground">
            Agende consultas 24h por dia, sem espera no WhatsApp.
          </p>
          <p className="mx-auto max-w-[300px] text-sm leading-relaxed text-muted-foreground">
            Explore procedimentos, compare preços e escolha o melhor horário, tudo pelo celular.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "casos",
    title: "Para cada momento",
    subtitle: null,
    content: (
      <div className="space-y-3">
        {[
          {
            icon: Search,
            label: "Explorar procedimentos",
            desc: "Veja tratamentos, preços e detalhes antes de decidir.",
          },
          {
            icon: Star,
            label: "Primeira avaliação",
            desc: "É a primeira vez? Agende sua avaliação gratuita em segundos.",
          },
          {
            icon: Clock,
            label: "Retorno rápido",
            desc: "Botox, limpeza, manutenção do aparelho: escolha o serviço e pronto.",
          },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            custom={i}
            variants={staggerItem}
            initial="hidden"
            animate="visible"
            className="flex items-start gap-3.5 rounded-2xl border border-border bg-background p-3.5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <item.icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{item.label}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{item.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    ),
  },
  {
    id: "passo-a-passo",
    title: "Em 4 passos",
    subtitle: null,
    content: (
      <div className="space-y-2.5">
        {[
          { icon: ClipboardList, text: "Toque em Procedimentos na barra inferior", highlight: "Procedimentos" },
          { icon: DollarSign, text: "Veja duração, valor e detalhes do tratamento", highlight: null },
          { icon: UserCheck, text: "Escolha o profissional e o horário ideal", highlight: null },
          { icon: CalendarCheck, text: "Acompanhe tudo em Consultas", highlight: "Consultas" },
        ].map((step, i) => (
          <motion.div
            key={i}
            custom={i}
            variants={staggerItem}
            initial="hidden"
            animate="visible"
            className="flex items-center gap-3.5 rounded-2xl p-2.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/5">
              <span className="font-display text-sm leading-none text-primary">{i + 1}</span>
            </div>
            <div className="flex flex-1 items-center gap-2.5">
              <step.icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm leading-snug text-foreground">{step.text}</p>
            </div>
          </motion.div>
        ))}
      </div>
    ),
  },
  {
    id: "faq",
    title: "Dúvidas frequentes",
    subtitle: null,
    content: null, // rendered dynamically
  },
];

function FAQSlide() {
  return (
    <div className="space-y-2">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10"
      >
        <HelpCircle className="h-6 w-6 text-primary" aria-hidden="true" />
      </motion.div>
      <Accordion type="single" collapsible className="space-y-1.5">
        {faqItems.map((item, i) => (
          <motion.div
            key={i}
            custom={i}
            variants={staggerItem}
            initial="hidden"
            animate="visible"
          >
            <AccordionItem value={`faq-${i}`} className="overflow-hidden rounded-2xl border border-border bg-background px-3.5">
              <AccordionTrigger className="py-3 text-left text-sm font-medium text-foreground hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="pb-3 text-[13px] leading-relaxed text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          </motion.div>
        ))}
      </Accordion>
    </div>
  );
}

export function TutorialModal({ open, onOpenChange, clinicName }: TutorialModalProps) {
  const [step, setStep] = useState(0);

  const handleClose = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    onOpenChange(false);
    setTimeout(() => setStep(0), 300);
  };

  const handleNext = () => {
    if (step < slides.length - 1) {
      setStep(step + 1);
    } else {
      handleClose();
    }
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  return (
    <Drawer open={open} onOpenChange={(val) => { if (!val) handleClose(); else onOpenChange(val); }}>
      <DrawerPortal>
        <DrawerOverlay />
        <motion.div
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-[440px] flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-elevated"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          role="dialog"
          aria-modal="true"
          aria-label="Como usar o app"
        >
          {/* Progresso em etapas */}
          <div className="flex gap-1.5 px-6 pt-5" aria-hidden="true">
            {slides.map((s, i) => (
              <span
                key={s.id}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= step ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>

          {/* Etapa atual e pular */}
          <div className="flex items-center justify-between px-6 pt-3">
            <span className="text-xs text-muted-foreground tabular-nums">
              {step + 1} de {slides.length}
            </span>
            {step < slides.length - 1 && (
              <button
                type="button"
                onClick={handleClose}
                className="-mr-2 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Pular
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Content */}
          <div className="px-6 pt-4 pb-6 flex flex-col min-h-[380px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={slides[step].id}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="flex-1 flex flex-col"
              >
                {/* Title */}
                <div className="mb-6 text-center">
                  <h2 className="font-display text-[28px] leading-tight text-foreground">
                    {slides[step].title}
                  </h2>
                  {(slides[step].id === "proposta" ? clinicName ?? slides[step].subtitle : slides[step].subtitle) && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {slides[step].id === "proposta" ? clinicName ?? slides[step].subtitle : slides[step].subtitle}
                    </p>
                  )}
                </div>

                {/* Slide content */}
                <div className="flex-1">
                  {slides[step].id === "faq" ? <FAQSlide /> : slides[step].content}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Navigation buttons */}
            <div className="mt-6 flex gap-2.5">
              {step > 0 && (
                <Button
                  onClick={handleBack}
                  variant="outline"
                  aria-label="Voltar"
                  className="h-12 px-4"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <Button
                onClick={handleNext}
                className="h-12 flex-1 gap-2 text-[15px]"
              >
                {step < slides.length - 1 ? (
                  <>
                    Próximo
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  "Começar"
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </DrawerPortal>
    </Drawer>
  );
}


