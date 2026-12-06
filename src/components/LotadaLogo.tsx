import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { PRODUTO } from "@/lib/brand";

/**
 * Logotipo da Lotada: "lotada" em traço geométrico arredondado, com o "o" cheio,
 * a agenda lotada. Desenhado em SVG puro (não depende de fonte carregada).
 * O traço usa currentColor; o "o" usa verde no fundo claro e menta no fundo escuro.
 */
export function LotadaLogo({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 8 326 84" role="img" aria-label={PRODUTO.nome} className={cn("h-6 w-auto", className)}>
      <g fill="none" stroke="currentColor" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 16.5V83.5" />
        <path d="M109 22V71a12.5 12.5 0 0 0 12.5 12.5" />
        <path d="M95.5 42.5H122.5" />
        <circle cx="167" cy="63" r="20.5" />
        <path d="M187.5 42.5V83.5" />
        <circle cx="233" cy="63" r="20.5" />
        <path d="M253.5 16.5V83.5" />
        <circle cx="299" cy="63" r="20.5" />
        <path d="M319.5 42.5V83.5" />
      </g>
      <circle
        cx="52"
        cy="63"
        r="27"
        className={onDark ? "fill-[#BEE6D3]" : "fill-[#2E9E78] dark:fill-[#BEE6D3]"}
      />
    </svg>
  );
}

/** Ícone quadrado (app, favicon, avatar): "lo" com o "o" cheio. */
export function LotadaMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={PRODUTO.nome} className={cn("h-8 w-8", className)}>
      <rect width="100" height="100" rx="24" fill={PRODUTO.cores.verde} />
      <path d="M29 29V71" stroke={PRODUTO.cores.papel} strokeWidth={12} strokeLinecap="round" />
      <circle cx="60" cy="60" r="17" fill={PRODUTO.cores.menta} />
    </svg>
  );
}

/** Assinatura discreta do produto, para rodapés e telas de login. */
export function FeitoComLotada({ className, onDark = false, texto = "Agendamento online por" }: { className?: string; onDark?: boolean; texto?: string }) {
  return (
    <p className={cn("text-xs", className)}>
      {/* Cada catálogo de clínica leva à página de vendas: é assim que outras clínicas conhecem a Lotada */}
      <Link
        to="/para-clinicas"
        className={cn(
          "inline-flex items-center gap-2 rounded-md underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          onDark ? "text-deep-foreground/60" : "text-muted-foreground",
        )}
      >
        <span>{texto}</span>
        <LotadaLogo className={cn("h-[13px]", onDark ? "text-deep-foreground" : "text-foreground")} onDark={onDark} />
      </Link>
    </p>
  );
}
