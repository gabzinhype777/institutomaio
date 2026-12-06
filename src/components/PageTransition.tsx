import type { ReactNode } from "react";
import { motion } from "framer-motion";

/** Curva de saída rápida e pouso suave, usada em toda troca de tela. */
export const EASE_SAIDA = [0.16, 1, 0.3, 1] as const;

/** Mola da pílula do item ativo quando ela desliza de um item do menu para outro. */
export const MOLA_NAV = { type: "spring", bounce: 0.18, duration: 0.45 } as const;

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/**
 * Entrada de uma tela ao trocar de aba ou de módulo: sobe 8px e aparece em 240ms.
 * A saída é imediata, para a navegação nunca parecer lenta. Quem pede menos movimento
 * no sistema recebe só o fade (ver MotionConfig em App.tsx).
 */
export function PageTransition({ children, className }: PageTransitionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_SAIDA }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
