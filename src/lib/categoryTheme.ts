import type { CSSProperties } from "react";

/**
 * Cada especialidade tem uma cor fixa (variáveis --cat-N no index.css) e uma foto.
 * A mesma cor aparece no catálogo, no detalhe, na agenda do admin e nos agendamentos,
 * para o paciente e a equipe reconhecerem a especialidade sem ler.
 */
const UNSPLASH = "https://images.unsplash.com/";

const fotos = {
  facial: "photo-1728727217834-b190862837a3",
  sorrisoBatom: "photo-1769559893692-c6d0623bf8e4",
  sorrisoPerfil: "photo-1677026010083-78ec7f1b84ed",
  alinhador: "photo-1609840113929-b130355987e1",
  sorrisoCacheado: "photo-1489278353717-f64c6ee8a4d2",
  modeloDente: "photo-1777793389944-f7165259a05c",
  raioX: "photo-1777444969135-caf869407707",
  consultorio: "photo-1704455306251-b4634215d98f",
  retrato: "photo-1656404256001-2ddddacd050f",
} as const;

export function unsplash(id: string, width = 800): string {
  return `${UNSPLASH}${id}?w=${width}&q=70&auto=format&fit=crop`;
}

/** Foto da abertura do catálogo (retrato sorrindo, vertical). */
export const FOTO_ABERTURA = fotos.retrato;
export const FOTO_CONSULTORIO = fotos.consultorio;

const porNome: Record<string, { slot: number; foto: string }> = {
  "harmonização facial": { slot: 1, foto: fotos.facial },
  "prevenção": { slot: 2, foto: fotos.sorrisoPerfil },
  "dentística": { slot: 3, foto: fotos.sorrisoBatom },
  "ortodontia": { slot: 4, foto: fotos.alinhador },
  "periodontia": { slot: 5, foto: fotos.sorrisoCacheado },
  "prótese": { slot: 6, foto: fotos.modeloDente },
  "implantodontia": { slot: 7, foto: fotos.modeloDente },
  "cirurgia": { slot: 8, foto: fotos.raioX },
  "endodontia": { slot: 9, foto: fotos.raioX },
  "radiologia": { slot: 3, foto: fotos.raioX },
  "urgência": { slot: 5, foto: fotos.consultorio },
  "avaliação": { slot: 2, foto: fotos.consultorio },
};

function slotPorTexto(texto: string): number {
  let h = 0;
  for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % 9) + 1;
}

export interface CategoryTheme {
  /** cor de preenchimento, ex.: "hsl(var(--cat-1))" */
  fill: string;
  /** cor do texto sobre o preenchimento */
  ink: string;
  /** id da foto no Unsplash */
  foto: string;
  /** estilo pronto para fundo + texto */
  style: CSSProperties;
}

export function categoryTheme(especialidade: string | null | undefined): CategoryTheme {
  const chave = (especialidade ?? "").trim().toLowerCase();
  const conhecido = porNome[chave];
  const slot = conhecido?.slot ?? slotPorTexto(chave || "outro");
  const fill = `hsl(var(--cat-${slot}))`;
  const ink = `hsl(var(--cat-${slot}-fg))`;
  return {
    fill,
    ink,
    foto: conhecido?.foto ?? fotos.consultorio,
    style: { backgroundColor: fill, color: ink },
  };
}
