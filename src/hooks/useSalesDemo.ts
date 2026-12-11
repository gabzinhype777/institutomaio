import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

export function useSalesDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { amount: 0.2 });
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isInView || paused || reducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setStep((current) => (current + 1) % 4);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isInView, paused, reducedMotion]);

  return { ref, step, paused, setPaused, reducedMotion };
}
