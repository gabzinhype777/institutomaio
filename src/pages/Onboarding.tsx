import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Activity, Briefcase, Check, Copy, Loader2, PawPrint, Scissors, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { AuthForm } from "@/components/AuthForm";
import { LotadaLogo, LotadaMark } from "@/components/LotadaLogo";
import { PageTransition } from "@/components/PageTransition";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ICONES: Record<string, typeof Briefcase> = {
  odonto_estetica: Stethoscope,
  barbearia_salao: Scissors,
  pet: PawPrint,
  saude_studio: Activity,
  outro: Briefcase,
};

const NOMES: Record<string, string> = {
  odonto_estetica: "Odontologia e estética",
  barbearia_salao: "Barbearia e salão",
  pet: "Pet shop e veterinária",
  saude_studio: "Saúde e bem-estar",
  outro: "Outro tipo de negócio",
};

/** Especialidade sugerida (aparece para o paciente no topo do catálogo). */
const ESPECIALIDADE: Record<string, string> = {
  odonto_estetica: "Odontologia e estética",
  barbearia_salao: "Beleza e cuidados",
  pet: "Cuidado pet",
  saude_studio: "Saúde e bem-estar",
  outro: "",
};

const slugify = (s: string) =>
  s.toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

const SLUG_VALIDO = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/;

function mensagemDeErro(texto = ""): string {
  if (texto.includes("Slug já existe")) return "Esse endereço já é de outra clínica. Escolha outro.";
  if (texto.includes("já tem uma clínica")) return "Sua conta já tem uma clínica. Abra o painel para usá-la.";
  if (texto.includes("Endereço inválido")) return "Use de 3 a 40 letras minúsculas, números e hífen no endereço.";
  if (texto.includes("Nome da clínica")) return "O nome precisa ter de 2 a 80 caracteres.";
  return texto || "Não foi possível criar a clínica. Tente de novo.";
}

type Criada = { slug: string; testeAte: string | null };

export default function Onboarding() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { clinic, loading: clinicLoading, refetch } = useActiveClinic();
  const [passo, setPasso] = useState<1 | 2>(1);
  const [vertical, setVertical] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState("");
  const [especialidade, setEspecialidade] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [criada, setCriada] = useState<Criada | null>(null);
  const [slugOcupado, setSlugOcupado] = useState(false);
  const slugEditado = useRef(false);

  useEffect(() => {
    document.title = "Criar a conta da clínica · Lotada";
  }, []);

  // Quem já tem clínica vai direto para o painel (menos quem acabou de criar e está vendo o link)
  useEffect(() => {
    if (clinic && !criada) navigate("/", { replace: true });
  }, [clinic, criada, navigate]);

  const { data: templates = [] } = useQuery({
    queryKey: ["vertical-templates"],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("vertical_templates").select("vertical, descricao").order("vertical");
      if (error) throw error;
      // Clínicas primeiro, "outro" por último
      const ordem = ["odonto_estetica", "saude_studio", "barbearia_salao", "pet", "outro"];
      return [...data].sort((a, b) => ordem.indexOf(a.vertical) - ordem.indexOf(b.vertical));
    },
  });

  // Endereço livre? (clinica_publica só enxerga clínicas ativas; o banco confirma no fim)
  useEffect(() => {
    setSlugOcupado(false);
    if (!SLUG_VALIDO.test(slug)) return;
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc("clinica_publica", { _slug: slug });
      setSlugOcupado(!!data?.length);
    }, 350);
    return () => clearTimeout(t);
  }, [slug]);

  const escolherVertical = (v: string) => {
    setVertical(v);
    setEspecialidade((atual) => (atual && !Object.values(ESPECIALIDADE).includes(atual) ? atual : ESPECIALIDADE[v] ?? ""));
  };

  const criar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vertical || !nome.trim() || !SLUG_VALIDO.test(slug) || slugOcupado) return;
    setEnviando(true);
    setErro("");
    const { data: clinicId, error } = await supabase.rpc("criar_clinica", {
      _name: nome.trim(),
      _slug: slug,
      _vertical: vertical,
    });
    if (error || !clinicId) {
      setEnviando(false);
      setErro(mensagemDeErro(error?.message));
      return;
    }
    if (especialidade.trim()) {
      await supabase.from("clinics").update({ specialty: especialidade.trim().slice(0, 60) }).eq("id", clinicId);
    }
    const { data: nova } = await supabase.from("clinics").select("trial_ends_at").eq("id", clinicId).maybeSingle();
    setCriada({ slug, testeAte: nova?.trial_ends_at ?? null });
    setEnviando(false);
    await refetch();
  };

  const link = criada ? `${window.location.origin}/c/${criada.slug}` : "";
  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não deu para copiar. Selecione o link e copie.");
    }
  };

  const carregando = authLoading || (!!user && clinicLoading);

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-[1100px] items-center justify-between px-[18px] py-5 sm:px-7">
        <Link to="/para-clinicas" className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Lotada, página inicial">
          <LotadaMark className="h-8 w-8" />
          <LotadaLogo className="h-[18px] text-foreground" />
        </Link>
        {user && !criada && (
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="rounded-full px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Sair
          </button>
        )}
      </header>

      <main className="mx-auto max-w-[1100px] px-[18px] pb-16 pt-4 sm:px-7 md:pt-10">
        {carregando ? (
          <div className="mx-auto h-[420px] max-w-[440px] animate-pulse rounded-3xl bg-muted" aria-hidden="true" />
        ) : !user ? (
          <PageTransition className="grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_440px] md:gap-14">
            <div className="max-w-[34rem] md:pt-6">
              <h1 className="font-display text-[40px] leading-[1.05] text-foreground md:text-[56px]">
                Sua clínica com agenda online em 10 minutos.
              </h1>
              <p className="mt-5 text-[17px] leading-relaxed text-muted-foreground">
                Crie a conta, escolha o tipo de negócio e receba o link de agendamento da clínica. São 14 dias grátis com
                tudo do plano Profissional, sem cartão.
              </p>
              <ul className="mt-7 space-y-3 text-[15px] text-foreground">
                {[
                  "Catálogo com procedimentos e preços já preenchido para você ajustar",
                  "Painel com agenda, clientes e financeiro",
                  "Cancele quando quiser, direto no painel",
                ].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <AuthForm
              comecarNoCadastro={params.get("entrar") !== "1"}
              redirectTo={`${window.location.origin}/onboarding`}
              description="Entre para abrir o painel da sua clínica."
              descricaoCadastro="Primeiro, a conta de quem vai administrar a clínica."
            />
          </PageTransition>
        ) : criada ? (
          <PageTransition className="mx-auto max-w-[560px]">
            <div className="rounded-3xl border border-border bg-card p-7 sm:p-9">
              <h1 className="font-display text-[36px] leading-tight text-foreground">Sua clínica está no ar</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                Este é o link de agendamento. Coloque na bio do Instagram, no WhatsApp e no Google.
              </p>
              <div className="mt-6 flex items-center gap-2 rounded-2xl bg-muted p-2 pl-4">
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground">{link}</span>
                <Button type="button" variant="outline" className="h-10 shrink-0 bg-card" onClick={copiarLink}>
                  <Copy aria-hidden="true" />
                  Copiar
                </Button>
              </div>
              {criada.testeAte && (
                <p className="mt-5 rounded-2xl bg-mint px-4 py-3 text-sm text-mint-foreground">
                  Teste grátis até {format(new Date(criada.testeAte), "d 'de' MMMM", { locale: ptBR })}, com tudo do plano
                  Profissional. Você escolhe um plano quando quiser, em Assinatura.
                </p>
              )}
              <p className="mt-6 text-[15px] font-medium text-foreground">Antes de divulgar, confira no painel:</p>
              <ul className="mt-2 space-y-2 text-[15px] text-muted-foreground">
                <li className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />Procedimentos, preços e duração</li>
                <li className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />Profissionais e horários de atendimento</li>
                <li className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />Logo, cor e endereço da clínica</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button type="button" size="lg" className="h-12 px-6" onClick={() => navigate("/", { replace: true })}>
                  Abrir o painel
                </Button>
                <Button asChild type="button" size="lg" variant="outline" className="h-12 px-6">
                  <a href={link} target="_blank" rel="noopener noreferrer">Ver como o paciente vê</a>
                </Button>
              </div>
            </div>
          </PageTransition>
        ) : (
          <PageTransition className="mx-auto max-w-[760px]">
            <p className="text-sm font-medium text-muted-foreground tabular-nums">Passo {passo} de 2</p>
            <h1 className="mt-1 font-display text-[36px] leading-tight text-foreground md:text-[44px]">
              {passo === 1 ? "Que tipo de negócio é o seu?" : "Como a clínica se chama?"}
            </h1>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {passo === 1
                ? "Preenchemos o catálogo com procedimentos comuns do setor. Depois você ajusta tudo."
                : "O nome e o endereço aparecem para os pacientes."}
            </p>

            {passo === 1 ? (
              <>
                <div role="radiogroup" aria-label="Tipo de negócio" className="mt-8 grid gap-3 sm:grid-cols-2">
                  {templates.map((t) => {
                    const Icone = ICONES[t.vertical] ?? Briefcase;
                    const ativo = vertical === t.vertical;
                    return (
                      <button
                        key={t.vertical}
                        type="button"
                        role="radio"
                        aria-checked={ativo}
                        onClick={() => escolherVertical(t.vertical)}
                        className={`flex items-start gap-4 rounded-2xl border p-4 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                          ativo ? "border-foreground bg-card" : "border-border bg-card/60 hover:border-foreground/40"
                        }`}
                      >
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ativo ? "bg-deep text-deep-foreground" : "bg-muted text-foreground"}`}>
                          <Icone className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[16px] font-semibold text-foreground">{NOMES[t.vertical] ?? t.vertical}</span>
                          <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{t.descricao}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-8 flex justify-end">
                  <Button type="button" size="lg" className="h-12 px-6" disabled={!vertical} onClick={() => setPasso(2)}>
                    Continuar
                  </Button>
                </div>
              </>
            ) : (
              <form onSubmit={criar} className="mt-8 max-w-[520px] space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="nome-clinica">Nome da clínica</Label>
                  <Input
                    id="nome-clinica"
                    value={nome}
                    maxLength={80}
                    autoFocus
                    placeholder="Ex.: Clínica Sorriso Vivo"
                    className="h-12"
                    onChange={(e) => {
                      setNome(e.target.value);
                      if (!slugEditado.current) setSlug(slugify(e.target.value));
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="endereco-clinica">Endereço do link</Label>
                  <div className="flex h-12 items-center rounded-xl border border-input bg-card transition-[border-color,box-shadow] duration-150 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/15">
                    <span className="hidden whitespace-nowrap pl-3 text-sm text-muted-foreground sm:inline">{window.location.host}/c/</span>
                    <span className="whitespace-nowrap pl-3 text-sm text-muted-foreground sm:hidden">/c/</span>
                    <input
                      id="endereco-clinica"
                      value={slug}
                      onChange={(e) => {
                        slugEditado.current = true;
                        setSlug(slugify(e.target.value));
                      }}
                      placeholder="sorriso-vivo"
                      aria-invalid={slugOcupado || (slug.length > 0 && !SLUG_VALIDO.test(slug))}
                      aria-describedby="ajuda-endereco"
                      className="h-full min-w-0 flex-1 bg-transparent pr-3 text-base outline-none md:text-sm"
                    />
                  </div>
                  <p id="ajuda-endereco" className={`text-xs ${slugOcupado ? "text-destructive" : "text-muted-foreground"}`}>
                    {slugOcupado ? "Esse endereço já é de outra clínica. Escolha outro." : "Letras minúsculas, números e hífen."}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="especialidade-clinica">Especialidade (opcional)</Label>
                  <Input
                    id="especialidade-clinica"
                    value={especialidade}
                    maxLength={60}
                    placeholder="Ex.: Odontologia e estética"
                    className="h-12"
                    onChange={(e) => setEspecialidade(e.target.value)}
                  />
                </div>
                {erro && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{erro}</p>}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setPasso(1)} disabled={enviando}>
                    Voltar
                  </Button>
                  <Button type="submit" size="lg" className="h-12 px-6" disabled={!nome.trim() || !SLUG_VALIDO.test(slug) || slugOcupado || enviando}>
                    {enviando && <Loader2 className="animate-spin" aria-hidden="true" />}
                    {enviando ? "Criando…" : "Criar clínica"}
                  </Button>
                </div>
              </form>
            )}
          </PageTransition>
        )}
      </main>
    </div>
  );
}
