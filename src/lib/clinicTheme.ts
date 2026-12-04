/**
 * Convert a hex color (#RRGGBB) to an HSL string "H S% L%" for CSS vars.
 */
export function hexToHslString(hex: string): string | null {
  const m = hex.replace("#", "").match(/^([0-9a-f]{6})$/i);
  if (!m) return null;
  const int = parseInt(m[1], 16);
  const r = ((int >> 16) & 255) / 255;
  const g = ((int >> 8) & 255) / 255;
  const b = (int & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

type Hsl = { h: number; s: number; l: number }; // h 0-360, s/l 0-1

function parseHsl(hsl: string): Hsl {
  const [h, s, l] = hsl.replace(/%/g, "").split(/\s+/).map(Number);
  return { h, s: s / 100, l: l / 100 };
}

function hslToRgb({ h, s, l }: Hsl): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const [r1, g1, b1] =
    hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x] : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  return [r1 + m, g1 + m, b1 + m];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: number, b: number): number {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/** Moves lightness until the color reaches the target contrast against a surface. */
function fitLightness(color: Hsl, surfaceLum: number, target: number, direction: "darken" | "lighten"): number {
  const step = direction === "darken" ? -0.01 : 0.01;
  let l = Math.min(1, Math.max(0, color.l));
  for (let i = 0; i < 100; i++) {
    if (contrast(luminance(hslToRgb({ ...color, l })), surfaceLum) >= target) break;
    const next = l + step;
    if (next < 0 || next > 1) break;
    l = next;
  }
  return l;
}

const fmt = ({ h, s }: Hsl, l: number) => `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;

// Superfícies do tema (ver index.css): porcelana no claro, verde-escuro no escuro.
const LIGHT_BACKGROUND = luminance(hslToRgb(parseHsl("140 14% 96%")));
const DARK_BACKGROUND = luminance(hslToRgb(parseHsl("155 20% 7%")));
const STYLE_ID = "clinic-theme";

/**
 * Variações legíveis da cor da clínica: mais escura no modo claro (texto branco
 * no botão e texto colorido no fundo claro) e mais clara no modo escuro.
 */
export function clinicPrimaryVariants(primaryHex: string): { light: string; dark: string } | null {
  const hsl = hexToHslString(primaryHex);
  if (!hsl) return null;
  const base = parseHsl(hsl);
  return {
    light: fmt(base, fitLightness(base, LIGHT_BACKGROUND, 4.5, "darken")),
    dark: fmt(base, fitLightness({ ...base, l: Math.max(base.l, 0.55) }, DARK_BACKGROUND, 5, "lighten")),
  };
}

/** Contraste WCAG entre duas cores no formato "H S% L%". */
export function hslContrast(a: string, b: string): number {
  return contrast(luminance(hslToRgb(parseHsl(a))), luminance(hslToRgb(parseHsl(b))));
}

/**
 * Aplica a cor da clínica como cor primária nos dois modos.
 * A cor escolhida é ajustada (mais escura no claro, mais clara no escuro) até ter
 * contraste AA com o fundo e com o texto dos botões, para qualquer cor cadastrada.
 */
export function applyClinicTheme(primaryHex: string | null | undefined) {
  const root = document.documentElement;
  // Remove overrides antigos aplicados direto no <html>.
  ["--primary", "--ring", "--gold"].forEach((prop) => root.style.removeProperty(prop));

  const existing = document.getElementById(STYLE_ID);
  const variants = primaryHex ? clinicPrimaryVariants(primaryHex) : null;
  if (!variants) {
    existing?.remove();
    return;
  }

  const { light, dark } = variants;

  const vars = (primary: string, foreground: string) =>
    `--primary:${primary};--ring:${primary};--gold:${primary};--accent-foreground:${primary};--sidebar-primary:${primary};--sidebar-ring:${primary};--primary-foreground:${foreground};`;

  const style = (existing as HTMLStyleElement | null) ?? document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `html:root{${vars(light, "0 0% 100%")}}html.dark{${vars(dark, "155 25% 8%")}}`;
  if (!existing) document.head.appendChild(style);
}
