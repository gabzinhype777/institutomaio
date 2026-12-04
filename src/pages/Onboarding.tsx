import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Stethoscope, Scissors, PawPrint, Activity, Briefcase, Check, ArrowRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { LotadaLogo, LotadaMark } from "@/components/LotadaLogo";
import { PRODUTO } from "@/lib/brand";

const ICONS: Record<string, any> = {
  odonto_estetica: Stethoscope,
  barbearia_salao: Scissors,
  pet: PawPrint,
  saude_studio: Activity,
  outro: Briefcase,
};

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { clinic, refetch } = useActiveClinic();
  const { toast } = useToast();
  const [step, setStep] = useState<1 | 2>(1);
  const [vertical, setVertical] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/", { replace: true });
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (clinic) navigate("/", { replace: true });
  }, [clinic, navigate]);

  const { data: templates = [] } = useQuery({
    queryKey: ["vertical-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vertical_templates")
        .select("*")
        .order("vertical");
      if (error) throw error;
      return data;
    },
  });

  const slugify = (s: string) =>
    s.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const handleSubmit = async () => {
    if (!vertical || !name.trim() || !slug.trim()) return;
    setSubmitting(true);
    const { data, error } = await supabase.rpc("criar_clinica", {
      _name: name.trim(),
      _slug: slug.trim(),
      _vertical: vertical,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Erro ao criar negócio", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Negócio criado!", description: `Bem-vindo à ${PRODUTO.nome}. Seu painel já está pronto.` });
    await refetch();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-10 text-center">
            <div className="mb-6 inline-flex items-center gap-3">
              <LotadaMark className="h-10 w-10" />
              <LotadaLogo className="h-7 text-primary" />
            </div>
            <h1 className="font-display text-[38px] leading-tight text-foreground md:text-[44px]">Vamos configurar seu negócio</h1>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {step === 1 ? "Escolha o setor que melhor descreve seu negócio." : "Como ele vai se chamar?"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{PRODUTO.slogan}</p>
          </div>

          {step === 1 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {templates.map((t: any) => {
                const Icon = ICONS[t.vertical] ?? Briefcase;
                const selected = vertical === t.vertical;
                return (
                  <Card
                    key={t.vertical}
                    onClick={() => setVertical(t.vertical)}
                    className={`p-5 cursor-pointer transition-all duration-300 hover:shadow-elevated relative ${
                      selected ? "ring-2 ring-primary shadow-gold" : "hover:border-primary/30"
                    }`}
                  >
                    {selected && (
                      <div className="absolute top-3 right-3 w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-primary-foreground" />
                      </div>
                    )}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                      style={{ background: `${t.cor_primaria}15`, color: t.cor_primaria }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-semibold text-foreground capitalize">
                      {t.vertical.replace(/_/g, " + ")}
                    </h3>
                    <p className="text-xs text-muted-foreground font-body mt-1 leading-relaxed">
                      {t.descricao}
                    </p>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="p-6 space-y-4 max-w-md mx-auto">
              <div className="space-y-2">
                <Label htmlFor="name">Nome do negócio</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug || slug === slugify(name)) setSlug(slugify(e.target.value));
                  }}
                  placeholder="Pet Shop do João"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Endereço público</Label>
                <div className="flex items-center">
                  <span className="text-xs text-muted-foreground font-body whitespace-nowrap pr-1">{typeof window !== "undefined" ? window.location.host : ""}/c/</span>
                  <Input
                    id="slug"
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="pet-shop-do-joao"
                  />
                </div>
              </div>
            </Card>
          )}

          <div className="flex justify-between mt-8 max-w-md mx-auto">
            {step === 2 ? (
              <Button variant="ghost" onClick={() => setStep(1)} disabled={submitting}>
                Voltar
              </Button>
            ) : <div />}
            {step === 1 ? (
              <Button onClick={() => setStep(2)} disabled={!vertical} className="ml-auto gap-2">
                Continuar <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={!name.trim() || !slug.trim() || submitting} className="gap-2">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Criar negócio
              </Button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
