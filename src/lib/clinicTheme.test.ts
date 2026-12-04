import { describe, expect, it } from "vitest";
import { clinicBrandColor, hslContrast, TINTA, VERDE_PROFUNDO, FUNDO_ESCURO } from "./clinicTheme";

describe("clinicBrandColor", () => {
  it.each(["#C6922A", "#F4D35E", "#31594B", "#E91E63", "#1E88E5", "#FFFFFF", "#000000"])(
    "fica legível para %s",
    (hex) => {
      const brand = clinicBrandColor(hex);
      expect(brand).not.toBeNull();
      // texto escuro por cima da cor da marca (logo, selo)
      expect(hslContrast(brand!, TINTA)).toBeGreaterThanOrEqual(4.5);
      // destaque visível sobre a barra verde do admin e sobre o fundo escuro
      expect(hslContrast(brand!, VERDE_PROFUNDO)).toBeGreaterThanOrEqual(3);
      expect(hslContrast(brand!, FUNDO_ESCURO)).toBeGreaterThanOrEqual(3);
    },
  );

  it("mantém o tom escolhido pela clínica", () => {
    expect(clinicBrandColor("#C6922A")!.split(" ")[0]).toBe("40");
  });

  it("ignora cor inválida", () => {
    expect(clinicBrandColor("dourado")).toBeNull();
  });
});
