import { describe, expect, it } from "vitest";
import { descontoAnual, diasAte, formatCentavos } from "./useAssinatura";

describe("formatCentavos", () => {
  it("omite centavos em valor redondo", () => {
    expect(formatCentavos(29700).replace(/\s/g, " ")).toBe("R$ 297");
  });
  it("mostra centavos quando existem", () => {
    expect(formatCentavos(129550).replace(/\s/g, " ")).toBe("R$ 1.295,50");
  });
});

describe("diasAte", () => {
  const agora = new Date("2026-12-06T12:00:00Z");
  it("arredonda para cima o dia em curso", () => {
    expect(diasAte("2026-12-08T09:00:00Z", agora)).toBe(2);
  });
  it("devolve zero para data passada ou vazia", () => {
    expect(diasAte("2026-12-01T00:00:00Z", agora)).toBe(0);
    expect(diasAte(null, agora)).toBe(0);
  });
});

describe("descontoAnual", () => {
  it("calcula o desconto do plano anual sobre 12 mensalidades", () => {
    expect(descontoAnual({ preco_mensal_centavos: 29700, preco_anual_centavos: 302900 })).toBe(15);
  });
  it("não divide por zero", () => {
    expect(descontoAnual({ preco_mensal_centavos: 0, preco_anual_centavos: 0 })).toBe(0);
  });
});
