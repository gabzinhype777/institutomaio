import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
import { PerfilPage } from "@/components/PerfilPage";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { useActiveClinic } from "@/hooks/useActiveClinic";
import { useProfileComplete } from "@/hooks/useProfileComplete";
import { Button } from "@/components/ui/button";
import { ClipboardList, CalendarDays, LogOut, Sun, Moon, Shield, UserCircle, Stethoscope, Calendar, HelpCircle, LayoutDashboard, Tag, TrendingUp, Receipt, Users, Star, Megaphone, DoorOpen, Package, Hourglass, Building2, FileBarChart, FileEdit, Camera, MessageSquare } from "lucide-react";
import { TutorialModal } from "@/components/TutorialModal";
import { AdminTutorialModal } from "@/components/AdminTutorialModal";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import { useIsMobile } from "@/hooks/use-mobile";
import { applyClinicTheme } from "@/lib/clinicTheme";

const Index = () => {
  const { user, loading, signOut } = useAuth();
  const { isAdmin: legacyAdmin } = useUserRole();
  const { clinic, isAdmin: clinicAdmin } = useActiveClinic();
  const isAdmin = clinicAdmin || legacyAdmin;
  const { isComplete, loading: profileLoading } = useProfileComplete();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isDesktopAdmin = !isMobile && isAdmin;
  const [activeTab, setActiveTab] = useState("procedimentos");
  const [showTutorial, setShowTutorial] = useState(() => !localStorage.getItem("instituto-maio-tutorial-visto"));
  const [showAdminTutorial, setShowAdminTutorial] = useState(false);
  const adminTutorialTriggered = React.useRef(false);
  const [adminSubTab, setAdminSubTab] = useState("dashboard");

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    history.pushState({ tab: value }, "");
  };

  // Listen for browser back button to restore previous tab
  useEffect(() => {
    history.replaceState({ tab: activeTab }, "");

    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.tab) {
        setActiveTab(event.state.tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [selectedProcedimento, setSelectedProcedimento] = useState<{ id: number; nome: string; tipoAgendamento?: string } | null>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (!loading && !profileLoading && user && !isComplete) {
      navigate("/completar-cadastro", { replace: true });
    }
  }, [user, loading, profileLoading, isComplete, navigate]);

  // Apply clinic branding (primary color), adjusted for contrast in light and dark mode
  useEffect(() => {
    applyClinicTheme(clinic?.primary_color ?? null);
  }, [clinic?.primary_color]);

  // Auto-open admin tutorial on first admin tab visit
  useEffect(() => {
    if (activeTab === "admin" && isAdmin && !adminTutorialTriggered.current && !localStorage.getItem("instituto-maio-admin-tutorial-visto")) {
      adminTutorialTriggered.current = true;
      setShowAdminTutorial(true);
    }
  }, [activeTab, isAdmin]);

  const handleAgendar = (id: number, nome: string, tipoAgendamento?: string) => {
    setSelectedProcedimento({ id, nome, tipoAgendamento });
    handleTabChange("agendamentos");
  };

  const isAdminTab = activeTab === "admin";
  const containerClass = (isAdminTab && isDesktopAdmin) || activeTab === "procedimentos" ? "max-w-[1240px]" : "max-w-2xl";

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
  ];

  // Menu do admin agrupado pelo tipo de tarefa, na ordem em que a recepção usa no dia.
  const adminNavGroups = [
    { title: "Dia a dia", keys: ["dashboard", "calendario", "clientes", "espera"] },
    { title: "Financeiro", keys: ["financeiro", "transacoes", "relatorios", "pacotes", "descontos"] },
    { title: "Relacionamento", keys: ["campanhas", "mensagens", "avaliacoes"] },
    { title: "Clínica", keys: ["profissionais", "procedimentos", "salas", "unidades", "anamneses", "prontuario"] },
  ].map((group) => ({
    title: group.title,
    items: group.keys
      .map((key) => adminSidebarItems.find((item) => item.key === key))
      .filter((item): item is (typeof adminSidebarItems)[number] => !!item),
  }));

  const mainNav = [
    { v: "procedimentos", l: "Procedimentos", icon: ClipboardList },
    { v: "agendamentos", l: "Agendamentos", icon: CalendarDays },
    { v: "perfil", l: "Perfil", icon: UserCircle },
    ...(isAdmin ? [{ v: "admin", l: "Admin", icon: Shield }] : []),
  ];

  const clinicName = clinic?.name ?? "Instituto Maio";
  const monogram = clinicName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "IM";

  return (
    <div className="min-h-screen bg-background relative">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-[18px] sm:px-7 lg:px-10 min-h-16 md:min-h-[72px] lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-6">
          <div className="flex min-w-0 items-center gap-3 py-3">
            {clinic?.logo_url ? (
              <img src={clinic.logo_url} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground" aria-hidden="true">
                <span className="font-display text-[15px] leading-none tracking-[0.06em]">{monogram}</span>
              </span>
            )}
            <div className="min-w-0">
              <h1 className="truncate font-display text-[19px] leading-tight text-foreground">
                {clinicName}
              </h1>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                Odontologia & Estética
              </p>
            </div>
          </div>

          <nav aria-label="Navegação principal" className="hidden md:col-span-2 md:row-start-2 md:flex md:pb-3 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:pb-0">
            <div className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/70 p-1">
              {mainNav.map((t) => (
                <button
                  key={t.v}
                  type="button"
                  aria-current={activeTab === t.v ? "page" : undefined}
                  onClick={() => handleTabChange(t.v)}
                  className={`h-9 shrink-0 rounded-full px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeTab === t.v
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t.l}
                </button>
              ))}
            </div>
          </nav>

          <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-0.5 lg:col-start-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowTutorial(true)}
              aria-label="Ver tutorial"
              className="h-10 w-10 rounded-full text-muted-foreground"
            >
              <HelpCircle className="h-[18px] w-[18px]" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
              className="h-10 w-10 rounded-full text-muted-foreground"
            >
              {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </Button>
            {user && (
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair da conta" className="h-10 w-10 rounded-full text-muted-foreground">
                <LogOut className="h-[18px] w-[18px]" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className={`container ${containerClass} mx-auto px-[18px] sm:px-7 lg:px-10 py-6 md:py-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-16 relative z-10`}>
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          {/* Barra inferior (celular) */}
          <TabsList
            aria-label="Navegação principal"
            className="fixed inset-x-0 bottom-0 z-50 flex h-auto w-full justify-around gap-1 rounded-none border-t border-border/70 bg-card/90 px-2 pb-[calc(0.375rem+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md md:hidden"
          >
            {mainNav.map((t) => (
              <TabsTrigger
                key={t.v}
                value={t.v}
                className="group flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-none bg-transparent px-1 text-muted-foreground shadow-none transition-colors duration-150 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
              >
                <span className="flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-150 group-data-[state=active]:bg-primary/10 group-data-[state=active]:text-primary">
                  <t.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate text-[11px] font-medium leading-none">{t.l}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="procedimentos">
            <ProcedimentosList onAgendar={handleAgendar} />
          </TabsContent>

          <TabsContent value="agendamentos">
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : !user ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-6 md:py-10"
              >
                <AuthForm description="Entre para marcar e acompanhar suas consultas." />
              </motion.div>
            ) : (
              <div className="space-y-10">
                <AgendamentoForm preSelectedProcedimento={selectedProcedimento} />
                <div>
                  <h3 className="mb-4 font-display text-[26px] leading-tight text-foreground">
                    Meus agendamentos
                  </h3>
                  <MeusAgendamentos />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="perfil">
            {!user ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-6 md:py-10">
                <AuthForm description="Entre para ver e atualizar seus dados." />
              </motion.div>
            ) : (
              <PerfilPage />
            )}
          </TabsContent>

          {isAdmin && (
            <TabsContent value="admin">
              {/* Desktop: sidebar + content layout */}
              {isDesktopAdmin ? (
                <div className="flex gap-8">
                  {/* Sidebar */}
                  <aside className="w-60 shrink-0">
                    <nav
                      aria-label="Administração"
                      className="sticky top-[92px] max-h-[calc(100vh-112px)] overflow-y-auto rounded-2xl border border-border bg-card p-2 shadow-card scrollbar-hide"
                    >
                      {adminNavGroups.map((group) => (
                        <div key={group.title} className="pb-1.5">
                          <p className="px-3 pb-1 pt-2.5 text-xs font-medium text-muted-foreground">{group.title}</p>
                          {group.items.map((item) => {
                            const active = adminSubTab === item.key;
                            return (
                              <button
                                key={item.key}
                                type="button"
                                aria-current={active ? "page" : undefined}
                                onClick={() => setAdminSubTab(item.key)}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                  active
                                    ? "bg-primary/10 font-semibold text-primary"
                                    : "text-foreground/75 hover:bg-muted hover:text-foreground"
                                }`}
                              >
                                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                      <div className="mt-1 border-t border-border pt-1.5">
                        <button
                          type="button"
                          onClick={() => setShowAdminTutorial(true)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-foreground/75 transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Ajuda
                        </button>
                      </div>
                    </nav>
                  </aside>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {adminSubTab === "dashboard" && <AdminDashboard onNavigate={setAdminSubTab} />}
                    {adminSubTab === "financeiro" && <AdminFinanceiro />}
                    {adminSubTab === "transacoes" && <AdminTransacoes />}
                    {adminSubTab === "clientes" && <AdminClientes />}
                    {adminSubTab === "campanhas" && <AdminCampanhas />}
                    {adminSubTab === "avaliacoes" && <AdminAvaliacoes />}
                    {adminSubTab === "profissionais" && <AdminProfissionais />}
                    {adminSubTab === "procedimentos" && <AdminProcedimentos />}
                    {adminSubTab === "calendario" && <AdminCalendario />}
                    {adminSubTab === "salas" && <AdminSalas />}
                    {adminSubTab === "pacotes" && <AdminPacotes />}
                    {adminSubTab === "espera" && <AdminListaEspera />}
                    {adminSubTab === "unidades" && <AdminUnidades />}
                    {adminSubTab === "descontos" && <AdminDescontos />}
                    {adminSubTab === "relatorios" && <AdminRelatorios />}
                    {adminSubTab === "anamneses" && <AdminAnamneses />}
                    {adminSubTab === "prontuario" && <AdminProntuario />}
                    {adminSubTab === "mensagens" && <AdminMensagensAuto />}
                  </div>
                </div>
              ) : (
                /* Mobile: all 5 tabs including Dashboard + Descontos */
                <>
                  <Tabs defaultValue="dashboard" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="overflow-x-auto flex-1">
                        <TabsList className="h-auto w-max justify-start rounded-xl bg-muted p-1">
                          <TabsTrigger value="dashboard" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
                          </TabsTrigger>
                          <TabsTrigger value="financeiro" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <TrendingUp className="w-3.5 h-3.5" /> Financeiro
                          </TabsTrigger>
                          <TabsTrigger value="transacoes" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Receipt className="w-3.5 h-3.5" /> Transações
                          </TabsTrigger>
                          <TabsTrigger value="calendario" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Calendar className="w-3.5 h-3.5" /> Calendário
                          </TabsTrigger>
                          <TabsTrigger value="profissionais" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <UserCircle className="w-3.5 h-3.5" /> Profissionais
                          </TabsTrigger>
                          <TabsTrigger value="procedimentos" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Stethoscope className="w-3.5 h-3.5" /> Procedimentos
                          </TabsTrigger>
                          <TabsTrigger value="clientes" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Users className="w-3.5 h-3.5" /> Clientes
                          </TabsTrigger>
                          <TabsTrigger value="campanhas" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Megaphone className="w-3.5 h-3.5" /> Campanhas
                          </TabsTrigger>
                          <TabsTrigger value="avaliacoes" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Star className="w-3.5 h-3.5" /> Avaliações
                          </TabsTrigger>
                          <TabsTrigger value="salas" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <DoorOpen className="w-3.5 h-3.5" /> Salas
                          </TabsTrigger>
                          <TabsTrigger value="pacotes" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Package className="w-3.5 h-3.5" /> Pacotes
                          </TabsTrigger>
                          <TabsTrigger value="espera" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Hourglass className="w-3.5 h-3.5" /> Espera
                          </TabsTrigger>
                          <TabsTrigger value="unidades" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Building2 className="w-3.5 h-3.5" /> Unidades
                          </TabsTrigger>
                          <TabsTrigger value="descontos" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Tag className="w-3.5 h-3.5" /> Descontos
                          </TabsTrigger>
                          <TabsTrigger value="relatorios" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <FileBarChart className="w-3.5 h-3.5" /> Relatórios
                          </TabsTrigger>
                          <TabsTrigger value="anamneses" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <FileEdit className="w-3.5 h-3.5" /> Anamneses
                          </TabsTrigger>
                          <TabsTrigger value="prontuario" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <Camera className="w-3.5 h-3.5" /> Prontuário
                          </TabsTrigger>
                          <TabsTrigger value="mensagens" className="text-xs gap-1.5 data-[state=active]:bg-card">
                            <MessageSquare className="w-3.5 h-3.5" /> Mensagens
                          </TabsTrigger>
                        </TabsList>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setShowAdminTutorial(true)}
                        className="h-8 w-8 rounded-full shrink-0 ml-2"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </Button>
                    </div>
                    <TabsContent value="dashboard"><AdminDashboard onNavigate={() => {}} /></TabsContent>
                    <TabsContent value="financeiro"><AdminFinanceiro /></TabsContent>
                    <TabsContent value="transacoes"><AdminTransacoes /></TabsContent>
                    <TabsContent value="profissionais"><AdminProfissionais /></TabsContent>
                    <TabsContent value="procedimentos"><AdminProcedimentos /></TabsContent>
                    <TabsContent value="calendario"><AdminCalendario /></TabsContent>
                    <TabsContent value="clientes"><AdminClientes /></TabsContent>
                    <TabsContent value="campanhas"><AdminCampanhas /></TabsContent>
                    <TabsContent value="avaliacoes"><AdminAvaliacoes /></TabsContent>
                    <TabsContent value="salas"><AdminSalas /></TabsContent>
                    <TabsContent value="pacotes"><AdminPacotes /></TabsContent>
                    <TabsContent value="espera"><AdminListaEspera /></TabsContent>
                    <TabsContent value="unidades"><AdminUnidades /></TabsContent>
                    <TabsContent value="descontos"><AdminDescontos /></TabsContent>
                    <TabsContent value="relatorios"><AdminRelatorios /></TabsContent>
                    <TabsContent value="anamneses"><AdminAnamneses /></TabsContent>
                    <TabsContent value="prontuario"><AdminProntuario /></TabsContent>
                    <TabsContent value="mensagens"><AdminMensagensAuto /></TabsContent>
                  </Tabs>
                </>
              )}
            </TabsContent>
          )}
        </Tabs>
      </main>
      <TutorialModal open={showTutorial} onOpenChange={setShowTutorial} />
      <AdminTutorialModal open={showAdminTutorial} onOpenChange={setShowAdminTutorial} />
    </div>
  );
};

export default Index;


