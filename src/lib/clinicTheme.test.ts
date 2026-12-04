import { describe, expect, it } from "vitest";
import { clinicPrimaryVariants, hslContrast } from "./clinicTheme";

const PORCELANA = "140 14% 96%";
const BRANCO = "0 0% 100%";
const FUNDO_ESCURO = "155 20% 7%";
const TINTA_ESCURA = "155 25% 8%";

describe("clinicPrimaryVariants", () => {
  it.each(["#C6922A", "#F4D35E", "#31594B", "#E91E63", "#1E88E5", "#FFFFFF", "#000000"])(
    "mantém contraste AA para %s nos dois modos",
    (hex) => {
      const v = clinicPrimaryVariants(hex);
      expect(v).not.toBeNull();
      // modo claro: cor sobre o fundo e texto branco sobre o botão
      expect(hslContrast(v!.light, PORCELANA)).toBeGreaterThanOrEqual(4.5);
      expect(hslContrast(v!.light, BRANCO)).toBeGreaterThanOrEqual(4.5);
      // modo escuro: cor sobre o fundo e texto escuro sobre o botão
      expect(hslContrast(v!.dark, FUNDO_ESCURO)).toBeGreaterThanOrEqual(4.5);
      expect(hslContrast(v!.dark, TINTA_ESCURA)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("mantém o tom escolhido pela clínica", () => {
    const v = clinicPrimaryVariants("#C6922A")!;
    expect(v.light.split(" ")[0]).toBe("40");
    expect(v.dark.split(" ")[0]).toBe("40");
  });

  it("ignora cor inválida", () => {
    expect(clinicPrimaryVariants("dourado")).toBeNull();
  });
});
