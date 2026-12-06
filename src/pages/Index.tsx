import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProcedimentosList } from "@/components/ProcedimentosList";
import { AgendamentoForm } from "@/components/AgendamentoForm";
import { MeusAgendamentos } from "@/components/MeusAgendamentos";
import { AuthForm } from "@/components/AuthForm";
import { AdminProfissionais } from "@/components/AdminProfissionais";
import { AdminProcedimentos } from "@/components/AdminProcedimentos";
import { AdminCalendario } from "@/components/AdminCalendario";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AdminDescontos } from "@/components/AdminDescontos";
import { AdminFinanceiro } from "@/components/AdminFinanceiro";
import { AdminTransacoes } from "@/components/AdminTransacoes";
import { AdminClientes } from "@/components/AdminClientes";
import { AdminAvaliacoes } from "@/components/AdminAvaliacoes";
import { AdminCampanhas } from "@/components/AdminCampanhas";
import { AdminSalas } from "@/components/AdminSalas";
import { AdminPacotes } from "@/components/AdminPacotes";
import { AdminListaEspera } from "@/components/AdminListaEspera";
import { AdminUnidades } from "@/components/AdminUnidades";
import { AdminRelatorios } from "@/components/AdminRelatorios";
import { AdminAnamneses } from "@/components/AdminAnamneses";
import { AdminProntuario } from "@/components/AdminProntuario";
import { AdminMensagensAuto } from "@/components/AdminMensagensAuto";
import { AdminCommandPalette, type AdminNavGroup } from "@/components/AdminCommandPalette";
import { PerfilPage } from "@/components/PerfilPage";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { useProfileComplete } from "@/hooks/useProfileComplete";
import { useClinicaPublica } from "@/hooks/useClinicaPublica";
import { useAssinatura } from "@/hooks/useAssinatura";
import { AdminAssinatura, AvisoAssinatura } from "@/components/AdminAssinatura";
import { ProximaConsulta } from "@/components/ProximaConsulta";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, CalendarCheck, CalendarPlus, LogOut, Sun, Moon, Shield, UserCircle, Stethoscope, Calendar, HelpCircle,
  LayoutDashboard, Tag, TrendingUp, Receipt, Users, Star, Megaphone, DoorOpen, Package, Hourglass, Building2,
  FileBarChart, FileEdit, Camera, MessageSquare, Search, Home, Plus, CreditCard,
} from "lucide-react";
import { TutorialModal } from "@/components/TutorialModal";
import { AdminTutorialModal } from "@/components/AdminTutorialModal";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useIsMobile } from "@/hooks/use-mobile";
import { applyClinicTheme } from "@/lib/clinicTheme";
import { CLINICA_PADRAO, PRODUTO } from "@/lib/brand";
import { FeitoComLotada, LotadaLogo, LotadaMark } from "@/components/LotadaLogo";
import { MOLA_NAV, PageTransition } from "@/components/PageTransition";

/** Troca de tela começa no topo, sem rolar por cima do conteúdo novo. */
const irParaTopo = () => window.scrollTo({ top: 0, behavior: "instant" });

const adminSidebarItems = [
  { key: "dashboard", label: "Resumo do dia", icon: LayoutDashboard },
  { key: "financeiro", label: "Financeiro e BI", icon: TrendingUp },
  { key: "transacoes", label: "Transações", icon: Receipt },
  { key: "calendario", label: "Calendário", icon: Calendar },
  { key: "clientes", label: "Clientes", icon: Users },
  { key: "campanhas", label: "Campanhas", icon: Megaphone },
  { key: "avaliacoes", label: "Avaliações", icon: Star },
  { key: "profissionais", label: "Profissionais", icon: UserCircle },
  { key: "procedimentos", label: "Procedimentos", icon: Stethoscope },
  { key: "salas", label: "Salas e recursos", icon: DoorOpen },
  { key: "pacotes", label: "Pacotes", icon: Package },
  { key: "espera", label: "Lista de espera", icon: Hourglass },
  { key: "unidades", label: "Unidades", icon: Building2 },
  { key: "descontos", label: "Descontos", icon: Tag },
  { key: "relatorios", label: "Relatórios", icon: FileBarChart },
  { key: "anamneses", label: "Anamneses", icon: FileEdit },
  { key: "prontuario", label: "Prontuário", icon: Camera },
  { key: "mensagens", label: "Mensagens automáticas", icon: MessageSquare },
  { key: "assinatura", label: "Assinatura", icon: CreditCard },
];

// Menu do admin agrupado pelo tipo de tarefa, na ordem em que a recepção usa no dia.
// Cada grupo tem uma cor própria, repetida na barra lateral, na grade do celular e na busca.
const adminNavGroups: AdminNavGroup[] = [
  { title: "Dia a dia", color: { fill: "hsl(var(--mint))", ink: "hsl(var(--mint-foreground))" }, keys: ["dashboard", "calendario", "clientes", "espera"] },
  { title: "Financeiro", color: { fill: "hsl(var(--cat-4))", ink: "hsl(var(--cat-4-fg))" }, keys: ["financeiro", "transacoes", "relatorios", "pacotes", "descontos"] },
  { title: "Relacionamento", color: { fill: "hsl(var(--peach))", ink: "hsl(var(--peach-foreground))" }, keys: ["campanhas", "mensagens", "avaliacoes"] },
  { title: "Clínica", color: { fill: "hsl(var(--cat-3))", ink: "hsl(var(--cat-3-fg))" }, keys: ["profissionais", "procedimentos", "salas", "unidades", "anamneses", "prontuario", "assinatura"] },
].map((group) => ({
  title: group.title,
  color: group.color,
  items: group.keys
    .map((key) => adminSidebarItems.find((item) => item.key === key))
    .filter((item): item is (typeof adminSidebarItems)[number] => !!item),
}));

function renderAdminModule(key: string, onNavigate: (tab: string) => void) {
  switch (key) {
    case "dashboard": return <AdminDashboard onNavigate={onNavigate} />;
    case "financeiro": return <AdminFinanceiro />;
    case "transacoes": return <AdminTransacoes />;
    case "clientes": return <AdminClientes />;
    case "campanhas": return <AdminCampanhas />;
    case "avaliacoes": return <AdminAvaliacoes />;
    case "profissionais": return <AdminProfissionais />;
    case "procedimentos": return <AdminProcedimentos />;
    case "calendario": return <AdminCalendario />;
    case "salas": return <AdminSalas />;
    case "pacotes": return <AdminPacotes />;
    case "espera": return <AdminListaEspera />;
    case "unidades": return <AdminUnidades />;
    case "descontos": return <AdminDescontos />;
    case "relatorios": return <AdminRelatorios />;
    case "anamneses": return <AdminAnamneses />;
    case "prontuario": return <AdminProntuario />;
    case "mensagens": return <AdminMensagensAuto />;
    case "assinatura": return <AdminAssinatura />;
    default: return null;
  }
}

const Index = () => {
  const { user, loading, signOut } = useAuth();
  const { isAdmin: legacyAdmin } = useUserRole();
  const { clinic, isAdmin: clinicAdmin } = useActiveClinic();
  const isAdmin = clinicAdmin || legacyAdmin;
  // Catálogo: a clínica do endereço (/c/:slug); sem endereço, a da equipe logada ou a padrão.
  const { slug } = useParams<{ slug?: string }>();
  const { clinica: clinicaPublica, naoEncontrada, carregando: carregandoClinica } = useClinicaPublica(slug);
  const clinicaCatalogo = slug ? clinicaPublica : (clinic ?? clinicaPublica);
  const aceitaAgendamento = clinicaCatalogo && "aceita_agendamento" in clinicaCatalogo ? clinicaCatalogo.aceita_agendamento : true;
  const assistenteIa = clinicaCatalogo && "assistente_ia" in clinicaCatalogo ? clinicaCatalogo.assistente_ia : true;
  // undefined enquanto a clínica carrega (catálogo espera); null se não houver clínica (mostra tudo)
  const clinicIdCatalogo = clinicaCatalogo?.id ?? (carregandoClinica ? undefined : null);
  const { data: assinatura } = useAssinatura(clinicAdmin ? clinic?.id : null);
  const painelBloqueado = assinatura?.situacao === "bloqueada";
  const { isComplete, loading: profileLoading } = useProfileComplete();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isDesktopAdmin = !isMobile && isAdmin;
  const [activeTab, setActiveTab] = useState("procedimentos");
  const [showTutorial, setShowTutorial] = useState(() => !localStorage.getItem("instituto-maio-tutorial-visto"));
  const [showAdminTutorial, setShowAdminTutorial] = useState(false);
  const adminTutorialTriggered = React.useRef(false);
  const [adminSubTab, setAdminSubTab] = useState("dashboard");
  const [adminMobileModule, setAdminMobileModule] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    irParaTopo();
    history.pushState({ tab: value }, "");
  };

  // Listen for browser back button to restore previous tab
  useEffect(() => {
    history.replaceState({ tab: activeTab }, "");

    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.tab) {
        setActiveTab(event.state.tab);
        irParaTopo();
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [selectedProcedimento, setSelectedProcedimento] = useState<{ id: number; nome: string; tipoAgendamento?: string } | null>(null);
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const toggleTheme = () => setTheme(isDark ? "light" : "dark");

  useEffect(() => {
    if (!loading && !profileLoading && user && !isComplete) {
      navigate("/completar-cadastro", { replace: true });
    }
  }, [user, loading, profileLoading, isComplete, navigate]);

  // Cor cadastrada da clínica vira destaque (logo, item ativo), igual para equipe e paciente
  useEffect(() => {
    applyClinicTheme(clinicaCatalogo?.primary_color ?? null);
  }, [clinicaCatalogo?.primary_color]);

  // Auto-open admin tutorial on first admin tab visit
  useEffect(() => {
    if (activeTab === "admin" && isAdmin && !adminTutorialTriggered.current && !localStorage.getItem("instituto-maio-admin-tutorial-visto")) {
      adminTutorialTriggered.current = true;
      setShowAdminTutorial(true);
    }
  }, [activeTab, isAdmin]);

  // Busca rápida do admin: Ctrl+K / ⌘K
  useEffect(() => {
    if (!isAdmin) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAdmin]);

  const handleAgendar = (id: number, nome: string, tipoAgendamento?: string) => {
    setSelectedProcedimento({ id, nome, tipoAgendamento });
    handleTabChange("agendamentos");
  };

  const abrirModuloAdmin = (key: string) => {
    setAdminSubTab(key);
    setAdminMobileModule(key);
    if (activeTab !== "admin") handleTabChange("admin");
    else irParaTopo();
  };

  const abrirModuloDesktop = (key: string) => {
    setAdminSubTab(key);
    irParaTopo();
  };

  const isAdminTab = activeTab === "admin";
  const containerClass = (isAdminTab && isDesktopAdmin) || activeTab === "procedimentos" ? "max-w-[1240px]" : "max-w-2xl";

  const mainNav = [
    { v: "procedimentos", l: "Início", icon: Home },
    { v: "agendamentos", l: "Agendar", icon: CalendarPlus, destaque: true },
    { v: "consultas", l: "Consultas", icon: CalendarCheck },
    { v: "perfil", l: "Perfil", icon: UserCircle },
    ...(isAdmin ? [{ v: "admin", l: "Admin", icon: Shield }] : []),
  ];
  const headerNav = mainNav.filter((t) => t.v !== "agendamentos").map((t) => (t.v === "procedimentos" ? { ...t, l: "Procedimentos" } : t));

  const clinicName = clinicaCatalogo?.name ?? (naoEncontrada ? PRODUTO.nome : CLINICA_PADRAO.nome);
  const clinicSpecialty = clinicaCatalogo?.specialty || (naoEncontrada ? "" : CLINICA_PADRAO.especialidade);
  const clinicLogo = clinicaCatalogo?.logo_url ?? null;

  // Nome da clínica na aba do navegador (a página de vendas troca o título enquanto está aberta)
  useEffect(() => {
    document.title = naoEncontrada ? `Clínica não encontrada · ${PRODUTO.nome}` : `${clinicName}: agendamento online`;
  }, [clinicName, naoEncontrada]);
  // No painel, sempre a clínica da equipe logada (mesmo visitando o endereço de outra)
  const nomeClinicaAdmin = clinic?.name ?? clinicName;
  const monogram = nomeClinicaAdmin
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "IM";
  const atalho = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";
  const moduloAtualMobile = adminMobileModule ? adminSidebarItems.find((i) => i.key === adminMobileModule) : null;

  const precisaLogin = (descricao: string) => (
    loading ? (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    ) : (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-6 md:py-10">
        <AuthForm description={descricao} />
      </motion.div>
    )
  );

  return (
    <div className="min-h-screen bg-background relative">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-[18px] sm:px-7 lg:px-10 min-h-16 md:min-h-[72px] lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-6">
          {/* Marca do produto no topo; a clínica aparece logo abaixo */}
          <button
            type="button"
            onClick={() => handleTabChange("procedimentos")}
            aria-label={`${PRODUTO.nome}, ${clinicName}. Ir para o início`}
            className="flex min-w-0 items-center gap-3 rounded-2xl py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LotadaMark className="h-10 w-10 shrink-0" />
            <span className="min-w-0">
              <LotadaLogo className="block h-[21px] text-foreground" />
              <span className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                {clinicLogo && (
                  <img src={clinicLogo} alt="" className="h-4 w-4 shrink-0 rounded-full object-cover" />
                )}
                <span className="truncate">{clinicName}</span>
              </span>
            </span>
          </button>
          <h1 className="sr-only">{`${clinicName}, agendamento online ${PRODUTO.nome}`}</h1>

          <nav aria-label="Navegação principal" className="hidden md:col-span-2 md:row-start-2 md:flex md:items-center md:justify-between md:gap-4 md:pb-3 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:pb-0">
            <div className="inline-flex items-center gap-1">
              {headerNav.map((t) => {
                const ativo = activeTab === t.v;
                return (
                  <button
                    key={t.v}
                    type="button"
                    aria-current={ativo ? "page" : undefined}
                    onClick={() => handleTabChange(t.v)}
                    className={`relative h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      ativo ? "text-background" : "text-foreground/70 hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {/* A pílula escura desliza até o item clicado */}
                    {ativo && (
                      <motion.span layoutId="nav-topo-ativo" transition={MOLA_NAV} className="absolute inset-0 rounded-full bg-foreground" aria-hidden="true" />
                    )}
                    <span className="relative">{t.l}</span>
                  </button>
                );
              })}
            </div>
            <Button type="button" onClick={() => handleTabChange("agendamentos")} className="h-10 px-5 lg:hidden">
              <CalendarPlus aria-hidden="true" />
              Agendar
            </Button>
          </nav>

          <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-1 lg:col-start-3">
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPaletteOpen(true)}
                aria-label={`Buscar no admin (${atalho})`}
                className="h-10 w-10 text-foreground/70"
              >
                <Search className="h-[18px] w-[18px]" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowTutorial(true)}
              aria-label="Ver tutorial"
              className="h-10 w-10 text-foreground/70"
            >
              <HelpCircle className="h-[18px] w-[18px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
              className="hidden h-10 w-10 text-foreground/70 md:inline-flex"
            >
              {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </Button>
            {user && (
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair da conta" className="hidden h-10 w-10 text-foreground/70 md:inline-flex">
                <LogOut className="h-[18px] w-[18px]" />
              </Button>
            )}
            <Button type="button" onClick={() => handleTabChange("agendamentos")} className="ml-2 hidden h-10 px-5 lg:inline-flex">
              <CalendarPlus aria-hidden="true" />
              Agendar
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className={`container ${containerClass} mx-auto px-[18px] sm:px-7 lg:px-10 py-6 md:py-8 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-16 relative z-10`}>
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          {/* Barra inferior (celular): "Agendar" sempre em destaque */}
          <TabsList
            aria-label="Navegação principal"
            className="fixed inset-x-0 bottom-0 z-50 flex h-auto w-full justify-around gap-1 rounded-none border-t border-border bg-card px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-2 md:hidden"
          >
            {mainNav.map((t) => (
              <TabsTrigger
                key={t.v}
                value={t.v}
                className="group flex h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-none bg-transparent px-0.5 text-foreground/60 shadow-none transition-colors duration-150 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                <span
                  className={`relative flex h-9 w-[52px] items-center justify-center rounded-full transition-colors duration-200 ${
                    t.destaque
                      ? "bg-primary text-primary-foreground"
                      : "group-data-[state=active]:text-background"
                  }`}
                >
                  {!t.destaque && activeTab === t.v && (
                    <motion.span layoutId="nav-baixo-ativo" transition={MOLA_NAV} className="absolute inset-0 rounded-full bg-foreground" aria-hidden="true" />
                  )}
                  <t.icon className="relative h-[19px] w-[19px]" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate text-[11px] font-semibold leading-none">{t.l}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="procedimentos">
            <PageTransition>
              {naoEncontrada ? (
                <div className="mx-auto max-w-lg py-16 text-center">
                  <h2 className="font-display text-[32px] leading-tight text-foreground">Clínica não encontrada</h2>
                  <p className="mt-2 text-[15px] text-muted-foreground">
                    O endereço <span className="font-semibold text-foreground">/c/{slug}</span> não existe ou saiu do ar. Confira o link com a clínica.
                  </p>
                  <Button type="button" onClick={() => navigate("/")} className="mt-6 h-11 px-6">
                    Ir para a página inicial
                  </Button>
                </div>
              ) : (
                <>
                  {user && <ProximaConsulta onVerConsultas={() => handleTabChange("consultas")} />}
                  <ProcedimentosList onAgendar={handleAgendar} especialidadeClinica={clinicSpecialty} clinicId={clinicIdCatalogo} assistenteIa={assistenteIa} />
                </>
              )}
              <footer className="mt-16 flex flex-col items-center gap-1.5 border-t border-border pb-2 pt-8 text-center">
                <p className="font-display text-lg text-foreground">{clinicName}</p>
                <p className="text-xs text-muted-foreground">{clinicSpecialty}</p>
                <FeitoComLotada className="mt-3" />
              </footer>
            </PageTransition>
          </TabsContent>

          <TabsContent value="agendamentos">
            <PageTransition>
            {loading || !user ? (
              precisaLogin("Entre para marcar sua consulta.")
            ) : (
              <AgendamentoForm
                preSelectedProcedimento={selectedProcedimento}
                onAgendado={() => handleTabChange("consultas")}
                clinicId={clinicaCatalogo?.id}
                aceitaAgendamento={aceitaAgendamento}
                clinicName={clinicName}
              />
            )}
            </PageTransition>
          </TabsContent>

          <TabsContent value="consultas">
            <PageTransition>
            {loading || !user ? (
              precisaLogin("Entre para ver e acompanhar suas consultas.")
            ) : (
              <div>
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-[36px] leading-tight text-foreground">Suas consultas</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Acompanhe, confirme presença ou cancele.</p>
                  </div>
                  <Button type="button" onClick={() => handleTabChange("agendamentos")} className="h-11 px-5">
                    <Plus aria-hidden="true" />
                    Nova consulta
                  </Button>
                </div>
                <MeusAgendamentos onAgendarDeNovo={handleAgendar} clinicName={clinicName} />
              </div>
            )}
            </PageTransition>
          </TabsContent>

          <TabsContent value="perfil">
            <PageTransition>
            {loading || !user ? precisaLogin("Entre para ver e atualizar seus dados.") : (
              <div>
                <PerfilPage />
                {/* No celular, tema e sair ficam aqui (no computador estão no topo) */}
                <div className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-2 md:hidden">
                  <Button variant="outline" onClick={toggleTheme} className="h-12">
                    {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
                    {isDark ? "Modo claro" : "Modo escuro"}
                  </Button>
                  <Button variant="outline" onClick={signOut} className="h-12 text-destructive hover:text-destructive">
                    <LogOut aria-hidden="true" />
                    Sair da conta
                  </Button>
                </div>
              </div>
            )}
            </PageTransition>
          </TabsContent>

          {isAdmin && (
            <TabsContent value="admin">
              {painelBloqueado ? (
                /* Teste acabou ou pagamento não veio: só a tela de assinatura */
                <PageTransition className="mx-auto max-w-[1100px]">
                  <AdminAssinatura bloqueada />
                </PageTransition>
              ) : isDesktopAdmin ? (
                <div className="flex gap-8">
                  {/* Barra lateral escura */}
                  <aside className="w-64 shrink-0">
                    <motion.nav
                      layoutScroll
                      aria-label="Administração"
                      className="sticky top-[92px] max-h-[calc(100vh-112px)] overflow-y-auto rounded-3xl bg-deep p-3 text-deep-foreground scrollbar-hide"
                    >
                      <div className="flex items-center gap-3 px-2 pb-3 pt-1.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground" aria-hidden="true">
                          <span className="font-display text-[15px] leading-none">{monogram}</span>
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-lg leading-tight">{nomeClinicaAdmin}</p>
                          <p className="text-xs text-deep-foreground/60">Painel da clínica</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPaletteOpen(true)}
                        className="mb-1 flex w-full items-center gap-2 rounded-full bg-deep-foreground/10 px-3.5 py-2.5 text-left text-sm text-deep-foreground/75 transition-colors hover:bg-deep-foreground/15 hover:text-deep-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint"
                      >
                        <Search className="h-4 w-4" aria-hidden="true" />
                        Buscar
                        <kbd className="ml-auto rounded-md bg-deep-foreground/10 px-1.5 py-0.5 font-body text-[11px] text-deep-foreground/70">{atalho}</kbd>
                      </button>
                      {adminNavGroups.map((group) => (
                        <div key={group.title} className="pb-1">
                          <p className="flex items-center gap-2 px-3.5 pb-1.5 pt-3.5 text-xs font-medium text-deep-foreground/55">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: group.color.fill }} aria-hidden="true" />
                            {group.title}
                          </p>
                          {group.items.map((item) => {
                            const active = adminSubTab === item.key;
                            return (
                              <button
                                key={item.key}
                                type="button"
                                aria-current={active ? "page" : undefined}
                                onClick={() => abrirModuloDesktop(item.key)}
                                className={`relative flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-left text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint ${
                                  active
                                    ? "font-semibold text-mint-foreground"
                                    : "text-deep-foreground/80 hover:bg-deep-foreground/10 hover:text-deep-foreground"
                                }`}
                              >
                                {active && (
                                  <motion.span layoutId="admin-ativo" transition={MOLA_NAV} className="absolute inset-0 rounded-full bg-mint" aria-hidden="true" />
                                )}
                                <item.icon className="relative h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className="relative">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ))}
                      <div className="mt-1 border-t border-deep-foreground/10 pt-1.5">
                        <button
                          type="button"
                          onClick={() => setShowAdminTutorial(true)}
                          className="flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-left text-sm text-deep-foreground/80 transition-colors duration-150 hover:bg-deep-foreground/10 hover:text-deep-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint"
                        >
                          <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Ajuda
                        </button>
                      </div>
                      <div className="mt-2 border-t border-deep-foreground/10 px-3.5 pb-1.5 pt-3">
                        <FeitoComLotada onDark texto="Feito com" />
                      </div>
                    </motion.nav>
                  </aside>

                  <PageTransition key={adminSubTab} className="min-w-0 flex-1">
                    {adminSubTab !== "assinatura" && (
                      <AvisoAssinatura clinicId={clinic?.id} onVerPlanos={() => abrirModuloDesktop("assinatura")} />
                    )}
                    {renderAdminModule(adminSubTab, abrirModuloDesktop)}
                  </PageTransition>
                </div>
              ) : moduloAtualMobile ? (
                /* Celular: módulo aberto, com volta para a grade */
                <PageTransition key={moduloAtualMobile.key}>
                  <div className="sticky top-16 z-30 -mx-[18px] mb-4 flex items-center gap-2 border-b border-border/70 bg-background px-[10px] py-2 sm:-mx-7 sm:px-5">
                    <Button variant="ghost" size="icon" onClick={() => { setAdminMobileModule(null); irParaTopo(); }} aria-label="Voltar para o menu do admin" className="h-10 w-10">
                      <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <span className="min-w-0 flex-1 truncate font-semibold text-foreground">{moduloAtualMobile.label}</span>
                    <Button variant="ghost" size="icon" onClick={() => setPaletteOpen(true)} aria-label="Buscar no admin" className="h-10 w-10">
                      <Search className="h-[18px] w-[18px]" />
                    </Button>
                  </div>
                  {renderAdminModule(moduloAtualMobile.key, (key) => { setAdminMobileModule(key); irParaTopo(); })}
                </PageTransition>
              ) : (
                /* Celular: grade de módulos, como a tela inicial de um app */
                <PageTransition key="grade">
                  <AvisoAssinatura clinicId={clinic?.id} onVerPlanos={() => { setAdminMobileModule("assinatura"); irParaTopo(); }} />
                  <div className="overflow-hidden rounded-3xl bg-deep p-5 text-deep-foreground">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground" aria-hidden="true">
                        <span className="font-display text-base leading-none">{monogram}</span>
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-xl leading-tight">{nomeClinicaAdmin}</p>
                        <p className="text-xs text-deep-foreground/60">Painel da clínica</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaletteOpen(true)}
                      className="mt-4 flex w-full items-center gap-2 rounded-full bg-deep-foreground/10 px-4 py-3 text-left text-sm text-deep-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint"
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Buscar módulo
                    </button>
                  </div>

                  {adminNavGroups.map((group) => (
                    <section key={group.title} className="mt-6">
                      <h2 className="flex items-center gap-2 font-body text-sm font-semibold text-foreground">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: group.color.ink }} aria-hidden="true" />
                        {group.title}
                      </h2>
                      <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {group.items.map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => { setAdminMobileModule(item.key); irParaTopo(); }}
                            className="flex min-h-[100px] flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-card p-3 text-left transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span
                              className="flex h-10 w-10 items-center justify-center rounded-2xl"
                              style={{ backgroundColor: group.color.fill, color: group.color.ink }}
                              aria-hidden="true"
                            >
                              <item.icon className="h-5 w-5" />
                            </span>
                            <span className="text-[13px] font-semibold leading-tight text-foreground">{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}

                  <Button variant="outline" onClick={() => setShowAdminTutorial(true)} className="mt-6 w-full">
                    <HelpCircle aria-hidden="true" />
                    Ajuda do admin
                  </Button>
                  <div className="mt-6 flex justify-center">
                    <FeitoComLotada texto="Feito com" />
                  </div>
                </PageTransition>
              )}
            </TabsContent>
          )}
        </Tabs>
      </main>
      <TutorialModal open={showTutorial} onOpenChange={setShowTutorial} clinicName={clinicName} />
      <AdminTutorialModal open={showAdminTutorial} onOpenChange={setShowAdminTutorial} />
      {isAdmin && (
        <AdminCommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          groups={adminNavGroups}
          onSelect={abrirModuloAdmin}
          onOpenCatalog={() => handleTabChange("procedimentos")}
          onToggleTheme={toggleTheme}
          onOpenHelp={() => setShowAdminTutorial(true)}
          isDark={isDark}
        />
      )}
    </div>
  );
};

export default Index;
