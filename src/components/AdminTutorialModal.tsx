import React, { useState } from "react";
import { Drawer, DrawerOverlay, DrawerPortal } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Shield, Copy, CheckCircle, AlertCircle, ArrowRight, ArrowLeft, UserCircle, Stethoscope, Calendar, MousePointerClick, LayoutDashboard, Tag, X, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface AdminTutorialModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STORAGE_KEY = "instituto-maio-admin-tutorial-visto";

const staggerItem = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.35, ease: "easeOut" as const },
  }),
};

const slides = [
  {
    id: "painel",
    title: "Central de Gestão",
    subtitle: "Tudo em um só lugar",
    content: (
      <div className="flex flex-col items-center text-center gap-5">
        <motion.div
          className="w-20 h-20 rounded-3xl gradient-gold flex items-center justify-center shadow-gold"
          initial={{ scale: 0.5, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", damping: 15, stiffness: 200 }}
        >
          <Shield className="w-9 h-9 text-primary-foreground" />
        </motion.div>
        <div className="space-y-2.5">
          <p className="text-sm text-foreground font-body leading-relaxed max-w-[280px] font-medium">
            Gerencie profissionais, procedimentos e agenda da clínica.
          </p>
          <p className="text-xs text-muted-foreground font-body leading-relaxed max-w-[280px]">
            Confirme consultas, controle descontos e acompanhe pendências do sistema de gestão — direto daqui.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "navegacao",
    title: "Navegação do Admin",
    subtitle: null,
    content: (
      <div className="space-y-3">
        {[
          {
            icon: LayoutDashboard,
            label: "Dashboard",
            desc: "Visão geral com métricas do dia e atalhos rápidos.",
            color: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
          },
          {
            icon: UserCircle,
            label: "Profissionais",
            desc: "Cadastre profissionais, defina horários semanais e bloqueie datas.",
            color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
          },
          {
            icon: Stethoscope,
            label: "Procedimentos",
            desc: "Atualize catálogo, preços, durações e descrições.",
            color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
          },
          {
            icon: Calendar,
            label: "Calendário",
            desc: "Agenda completa por dia ou semana com filtros por profissional.",
            color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
          },
          {
            icon: Tag,
            label: "Descontos",
            desc: "Crie e gerencie descontos personalizados por paciente.",
            color: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
          },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            custom={i}
            variants={staggerItem}
            initial="hidden"
            animate="visible"
            className="flex gap-3 items-start p-2.5 rounded-xl bg-muted/40 border border-border/50"
          >
            <div className={`w-9 h-9 rounded-lg ${item.color} flex items-center justify-center shrink-0`}>
              <item.icon className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold font-body text-foreground leading-tight">{item.label}</p>
              <p className="text-[11px] text-muted-foreground font-body leading-relaxed mt-0.5">{item.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    ),
  },
  {
    id: "dicas",
    title: "Dicas Rápidas",
    subtitle: null,
    content: (
      <div className="space-y-2.5">
        {[
          { icon: MousePointerClick, text: "Clique em qualquer agendamento para confirmar, cancelar ou copiar ticket" },
          { icon: Calendar, text: "Alterne entre visão diária e semanal no calendário" },
          { icon: UserCircle, text: "Bloqueie datas específicas na ficha do profissional" },
          { icon: Tag, text: "Descontos podem ter validade e motivo para controle" },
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
          <Zap className="w-3.5 h-3.5 text-primary" />
          <span>Acesse este guia a qualquer momento pelo ícone de ajuda</span>
        </motion.div>
      </div>
    ),
  },
];

export function AdminTutorialModal({ open, onOpenChange }: AdminTutorialModalProps) {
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

          {/* Header */}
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
          <div className="px-6 pt-4 pb-6 flex flex-col min-h-[400px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={slides[step].id}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="flex-1 flex flex-col"
              >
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
                <div className="flex-1">{slides[step].content}</div>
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
                  "Pronto para gerenciar! 🚀"
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </DrawerPortal>
    </Drawer>
  );
}


