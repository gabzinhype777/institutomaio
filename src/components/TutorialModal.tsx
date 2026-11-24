import React, { useState } from "react";
import { Drawer, DrawerContent, DrawerOverlay, DrawerPortal } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Sparkles, Search, Star, Clock, ArrowRight, ArrowLeft, ClipboardList, DollarSign, UserCheck, CalendarCheck, X, Heart, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

interface TutorialModalProps {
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
    answer: "Vá em \"Agendamentos\" na barra inferior, encontre a consulta desejada e toque em \"Cancelar agendamento\". Você poderá informar o motivo do cancelamento.",
  },
  {
    question: "Posso escolher meu profissional?",
    answer: "Sim! Ao agendar, você verá a lista de profissionais disponíveis para a especialidade. Se já atendeu com algum, ele aparecerá destacado como sugestão.",
  },
  {
    question: "Como recebo a confirmação?",
    answer: "Após agendar, sua consulta aparece imediatamente em \"Agendamentos\" com status \"Pendente\". A clínica confirmará e o status mudará para \"Confirmado\".",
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
      <div className="flex flex-col items-center text-center gap-5">
        <motion.div
          className="w-20 h-20 rounded-3xl gradient-gold flex items-center justify-center shadow-gold"
          initial={{ scale: 0.5, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", damping: 15, stiffness: 200 }}
        >
          <Sparkles className="w-9 h-9 text-primary-foreground" />
        </motion.div>
        <div className="space-y-2.5">
          <p className="text-sm text-foreground font-body leading-relaxed max-w-[280px] font-medium">
            Agende consultas 24h por dia, sem espera no WhatsApp.
          </p>
          <p className="text-xs text-muted-foreground font-body leading-relaxed max-w-[280px]">
            Explore procedimentos, compare preços e escolha o melhor horário — tudo na palma da sua mão.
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
            label: "Explorar Procedimentos",
            desc: "Descubra tratamentos, preços e detalhes antes de decidir.",
            color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
          },
          {
            icon: Star,
            label: "Primeira Avaliação",
            desc: "Novo por aqui? Agende sua avaliação gratuita em segundos.",
            color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
          },
          {
            icon: Clock,
            label: "Retorno Rápido",
            desc: "Botox, limpeza, depilação… escolha o serviço e pronto.",
            color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
          },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            custom={i}
            variants={staggerItem}
            initial="hidden"
            animate="visible"
            className="flex gap-3.5 items-start p-3 rounded-xl bg-muted/40 border border-border/50"
          >
            <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center shrink-0`}>
              <item.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold font-body text-foreground">{item.label}</p>
              <p className="text-xs text-muted-foreground font-body leading-relaxed mt-0.5">{item.desc}</p>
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
          { icon: CalendarCheck, text: "Acompanhe tudo em Agendamentos", highlight: "Agendamentos" },
        ].map((step, i) => (
          <motion.div
            key={i}
            custom={i}
            variants={staggerItem}
            initial="hidden"
            animate="visible"
            className="flex gap-3 items-center p-2.5 rounded-xl hover:bg-muted/30 transition-colors"
          >
            <div className="w-9 h-9 rounded-full gradient-gold flex items-center justify-center shrink-0 shadow-sm">
              <span className="text-primary-foreground font-display text-xs font-bold">{i + 1}</span>
            </div>
            <div className="flex-1 flex items-center gap-2.5">
              <step.icon className="w-4 h-4 text-primary shrink-0" />
              <p className="text-sm text-foreground font-body leading-snug">{step.text}</p>
            </div>
          </motion.div>
        ))}
        <motion.div
          custom={4}
          variants={staggerItem}
          initial="hidden"
          animate="visible"
          className="flex items-center justify-center gap-1.5 pt-3 text-xs text-muted-foreground font-body"
        >
          <Heart className="w-3.5 h-3.5 text-primary" />
          <span>Simples assim!</span>
        </motion.div>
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
        className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto mb-3"
      >
        <HelpCircle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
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
            <AccordionItem value={`faq-${i}`} className="border rounded-xl border-border/50 px-3 overflow-hidden">
              <AccordionTrigger className="text-sm font-body font-medium text-foreground py-3 hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-xs text-muted-foreground font-body leading-relaxed pb-3">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          </motion.div>
        ))}
      </Accordion>
    </div>
  );
}

export function TutorialModal({ open, onOpenChange }: TutorialModalProps) {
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

  const progress = ((step + 1) / slides.length) * 100;

  return (
    <Drawer open={open} onOpenChange={(val) => { if (!val) handleClose(); else onOpenChange(val); }}>
      <DrawerPortal>
        <DrawerOverlay className="bg-black/60 backdrop-blur-sm" />
        <motion.div
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[420px] rounded-t-3xl bg-card border border-border shadow-elevated flex flex-col overflow-hidden"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
        >
          {/* Progress bar */}
          <div className="h-1 bg-muted">
            <motion.div
              className="h-full bg-primary rounded-r-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>

          {/* Skip button */}
          <div className="flex justify-between items-center px-5 pt-3">
            <span className="text-[10px] font-body text-muted-foreground uppercase tracking-widest">
              {step + 1} de {slides.length}
            </span>
            {step < slides.length - 1 && (
              <button
                onClick={handleClose}
                className="text-xs text-muted-foreground hover:text-foreground font-body transition-colors flex items-center gap-1"
              >
                Pular
                <X className="w-3 h-3" />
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
                <div className="text-center mb-5">
                  <h2 className="text-xl font-display font-bold text-foreground tracking-wide leading-snug">
                    {slides[step].title}
                  </h2>
                  {slides[step].subtitle && (
                    <p className="text-sm font-display text-gradient-gold font-semibold mt-1">
                      {slides[step].subtitle}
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
            <div className="flex gap-2.5 mt-5">
              {step > 0 && (
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="h-12 rounded-xl px-4 font-body"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              )}
              <Button
                onClick={handleNext}
                variant="gold"
                className="flex-1 h-12 rounded-xl text-sm font-semibold font-body gap-2"
              >
                {step < slides.length - 1 ? (
                  <>
                    Próximo
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  "Começar a usar ✨"
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </DrawerPortal>
    </Drawer>
  );
}


