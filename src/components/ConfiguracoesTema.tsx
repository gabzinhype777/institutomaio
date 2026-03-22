import { useTheme } from "next-themes";
import { useState } from "react";
import { Sun, Moon, Palette, Check, Image, X } from "lucide-react";
import { motion } from "framer-motion";

const backgrounds = [
  { id: "none", name: "Sem fundo", url: null },
  { id: "marble-light", name: "Mármore Claro", url: "/images/marble-light.png" },
  { id: "marble-dark", name: "Mármore Escuro", url: "/images/marble-dark.png" },
];

const presets = [
  {
    name: "Bege & Dourado",
    id: "beige-gold",
    description: "Clássico e acolhedor",
    light: true,
    preview: ["hsl(40,20%,97%)", "hsl(38,60%,48%)", "hsl(30,15%,20%)"],
    vars: {
      "--background": "40 20% 97%",
      "--card": "0 0% 100%",
      "--primary": "38 60% 48%",
      "--primary-foreground": "0 0% 100%",
      "--foreground": "30 15% 20%",
      "--muted": "40 12% 94%",
      "--muted-foreground": "30 8% 52%",
      "--accent": "38 18% 92%",
      "--accent-foreground": "38 40% 35%",
      "--border": "38 12% 89%",
      "--ring": "38 60% 48%",
    },
  },
  {
    name: "Preto & Dourado",
    id: "black-gold",
    description: "Clássico luxuoso e atemporal",
    light: false,
    preview: ["hsl(0,0%,5%)", "hsl(40,72%,50%)", "hsl(38,25%,90%)"],
    vars: {
      "--background": "0 0% 5%",
      "--card": "0 0% 9%",
      "--primary": "40 72% 50%",
      "--primary-foreground": "0 0% 5%",
      "--foreground": "38 25% 90%",
      "--muted": "0 0% 12%",
      "--muted-foreground": "38 10% 50%",
      "--accent": "40 20% 14%",
      "--accent-foreground": "40 60% 60%",
      "--border": "0 0% 15%",
      "--ring": "40 72% 50%",
    },
  },
];
export function ConfiguracoesTema() {
  const { theme, setTheme } = useTheme();
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [activeBg, setActiveBg] = useState<string>("none");

  const applyPreset = (preset: (typeof presets)[0]) => {
    const root = document.documentElement;

    if (preset.light) {
      setTheme("light");
    } else {
      setTheme("dark");
    }

    // Apply CSS vars directly for preview
    Object.entries(preset.vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    setActivePreset(preset.id);
  };

  const resetTheme = () => {
    const root = document.documentElement;
    const varsToReset = [
      "--background", "--card", "--primary", "--primary-foreground", "--foreground",
      "--muted", "--muted-foreground", "--accent", "--accent-foreground", "--border", "--ring",
      "--font-display", "--font-body",
    ];
    varsToReset.forEach((v) => root.style.removeProperty(v));
    setActivePreset(null);
  };

  const lightPresets = presets.filter((p) => p.light);
  const darkPresets = presets.filter((p) => !p.light);

  return (
    <div className="space-y-8 py-4">
      {/* Header */}
      <div className="text-center">
        <div className="w-12 h-12 rounded-2xl gradient-gold flex items-center justify-center mx-auto mb-3 shadow-gold">
          <Palette className="w-5 h-5 text-primary-foreground" />
        </div>
        <h2 className="text-2xl font-display font-bold text-foreground tracking-wide">
          Laboratório de Temas
        </h2>
        <div className="gold-line w-12 mx-auto mt-2" />
        <p className="text-xs text-muted-foreground font-body mt-2 max-w-xs mx-auto">
          Teste combinações de cores em tempo real. As alterações são temporárias.
        </p>
      </div>

      {/* Current theme toggle */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => { setTheme("light"); resetTheme(); }}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-body font-medium border transition-all duration-300 ${
            theme === "light"
              ? "gradient-gold text-primary-foreground border-transparent shadow-gold"
              : "bg-card text-muted-foreground border-border hover:border-primary/30"
          }`}
        >
          <Sun className="w-3.5 h-3.5" />
          Claro
        </button>
        <button
          onClick={() => { setTheme("dark"); resetTheme(); }}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-body font-medium border transition-all duration-300 ${
            theme === "dark"
              ? "gradient-gold text-primary-foreground border-transparent shadow-gold"
              : "bg-card text-muted-foreground border-border hover:border-primary/30"
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          Escuro
        </button>
      </div>

      {/* Light presets */}
      <div className="space-y-3">
        <h3 className="text-sm font-display font-semibold text-foreground tracking-wide flex items-center gap-2">
          <Sun className="w-4 h-4 text-primary" />
          Temas Claros
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {lightPresets.map((preset, i) => (
            <motion.button
              key={preset.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => applyPreset(preset)}
              className={`relative p-4 rounded-2xl border text-left transition-all duration-300 ${
                activePreset === preset.id
                  ? "border-primary shadow-gold bg-card"
                  : "border-border bg-card/80 hover:border-primary/30 hover:shadow-soft"
              }`}
            >
              {activePreset === preset.id && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full gradient-gold flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
              <div className="flex gap-1.5 mb-3">
                {preset.preview.map((color, ci) => (
                  <div
                    key={ci}
                    className="w-7 h-7 rounded-lg border border-border/40"
                    style={{ background: color }}
                  />
                ))}
              </div>
              <span className="text-xs font-body font-medium text-card-foreground block">
                {preset.name}
              </span>
              <span className="text-[10px] font-body text-muted-foreground leading-tight mt-0.5 block">
                {preset.description}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Dark presets */}
      <div className="space-y-3">
        <h3 className="text-sm font-display font-semibold text-foreground tracking-wide flex items-center gap-2">
          <Moon className="w-4 h-4 text-primary" />
          Temas Escuros
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {darkPresets.map((preset, i) => (
            <motion.button
              key={preset.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => applyPreset(preset)}
              className={`relative p-4 rounded-2xl border text-left transition-all duration-300 ${
                activePreset === preset.id
                  ? "border-primary shadow-gold bg-card"
                  : "border-border bg-card/80 hover:border-primary/30 hover:shadow-soft"
              }`}
            >
              {activePreset === preset.id && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full gradient-gold flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
              <div className="flex gap-1.5 mb-3">
                {preset.preview.map((color, ci) => (
                  <div
                    key={ci}
                    className="w-7 h-7 rounded-lg border border-border/40"
                    style={{ background: color }}
                  />
                ))}
              </div>
              <span className="text-xs font-body font-medium text-card-foreground block">
                {preset.name}
              </span>
              <span className="text-[10px] font-body text-muted-foreground leading-tight mt-0.5 block">
                {preset.description}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Background options */}
      <div className="space-y-3">
        <h3 className="text-sm font-display font-semibold text-foreground tracking-wide flex items-center gap-2">
          <Image className="w-4 h-4 text-primary" />
          Fundo
        </h3>
        <div className="grid grid-cols-3 gap-3">
          {backgrounds.map((bg) => (
            <motion.button
              key={bg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => {
                setActiveBg(bg.id);
                window.dispatchEvent(new CustomEvent("bg-change", { detail: bg.url }));
              }}
              className={`relative p-3 rounded-2xl border text-center transition-all duration-300 ${
                activeBg === bg.id
                  ? "border-primary shadow-gold bg-card"
                  : "border-border bg-card/80 hover:border-primary/30"
              }`}
            >
              {activeBg === bg.id && (
                <div className="absolute top-2 right-2 w-4 h-4 rounded-full gradient-gold flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-primary-foreground" />
                </div>
              )}
              {bg.url ? (
                <div className="w-full h-10 rounded-lg mb-2 bg-cover bg-center border border-border/40" style={{ backgroundImage: `url('${bg.url}')` }} />
              ) : (
                <div className="w-full h-10 rounded-lg mb-2 bg-muted border border-border/40 flex items-center justify-center">
                  <X className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
              <span className="text-[10px] font-body font-medium text-card-foreground">{bg.name}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Reset */}
      {activePreset && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <button
            onClick={() => {
              resetTheme();
              setActiveBg("none");
              window.dispatchEvent(new CustomEvent("bg-change", { detail: null }));
            }}
            className="text-xs font-body text-muted-foreground hover:text-primary underline underline-offset-4 transition-colors"
          >
            Restaurar tema padrão
          </button>
        </motion.div>
      )}
    </div>
  );
}


