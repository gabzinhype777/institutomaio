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

  // Apply clinic branding (primary color)
  useEffect(() => {
    if (clinic?.primary_color) applyClinicTheme(clinic.primary_color);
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
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "financeiro", label: "Financeiro & BI", icon: TrendingUp },
    { key: "transacoes", label: "Transações", icon: Receipt },
    { key: "calendario", label: "Calendário", icon: Calendar },
    { key: "clientes", label: "Clientes (CRM)", icon: Users },
    { key: "campanhas", label: "Campanhas", icon: Megaphone },
    { key: "avaliacoes", label: "Avaliações", icon: Star },
    { key: "profissionais", label: "Profissionais", icon: UserCircle },
    { key: "procedimentos", label: "Procedimentos", icon: Stethoscope },
    { key: "salas", label: "Salas & Recursos", icon: DoorOpen },
    { key: "pacotes", label: "Pacotes", icon: Package },
    { key: "espera", label: "Lista de Espera", icon: Hourglass },
    { key: "unidades", label: "Unidades", icon: Building2 },
    { key: "descontos", label: "Descontos", icon: Tag },
    { key: "relatorios", label: "Relatórios", icon: FileBarChart },
    { key: "anamneses", label: "Anamneses", icon: FileEdit },
    { key: "prontuario", label: "Prontuário", icon: Camera },
    { key: "mensagens", label: "Mensagens Auto", icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-background relative">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background border-b border-border">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-[18px] sm:px-7 lg:px-10 min-h-16 md:min-h-[72px] lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-8">
          <div className="flex min-w-0 items-center gap-3 py-3">
            {clinic?.logo_url ? (
              <img src={clinic.logo_url} alt={clinic.name} className="w-9 h-9 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="w-9 h-9 shrink-0 rounded-lg bg-primary flex items-center justify-center" aria-hidden="true">
                <span className="text-primary-foreground font-display font-bold text-sm tracking-wide">
                  {clinic?.name?.slice(0, 2).toUpperCase() ?? "IM"}
                </span>
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-lg font-display font-normal text-foreground leading-snug tracking-normal break-words">
                {clinic?.name ?? "Instituto Maio"}
              </h1>
              <p className="text-[10px] font-body uppercase tracking-[0.12em] text-muted-foreground mt-1">
                Odontologia & Estética
              </p>
            </div>
          </div>

          <nav aria-label="Navegação principal" className="hidden md:flex md:col-span-2 md:row-start-2 items-center gap-6 border-t border-border lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:border-t-0 lg:gap-5">
            {[
              { v: "procedimentos", l: "Procedimentos" },
              { v: "agendamentos", l: "Agendamentos" },
              { v: "perfil", l: "Perfil" },
              ...(isAdmin ? [{ v: "admin", l: "Admin" }] : []),
            ].map((t) => (
              <Button
                key={t.v}
                type="button"
                variant="ghost"
                aria-current={activeTab === t.v ? "page" : undefined}
                onClick={() => handleTabChange(t.v)}
                className={`h-12 shrink-0 rounded-none border-b-2 px-1 text-sm font-body hover:bg-transparent transition-colors duration-150 ${activeTab === t.v ? "border-primary text-primary font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {t.l}
              </Button>
            ))}
          </nav>

          <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-1 lg:col-start-3 lg:border-l lg:border-border lg:pl-5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowTutorial(true)}
              aria-label="Ver tutorial"
              className="h-10 w-10 rounded-full focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HelpCircle className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
              className="h-10 w-10 rounded-full focus-visible:ring-2 focus-visible:ring-ring"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            {user && (
              <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair da conta" className="h-10 w-10 rounded-full focus-visible:ring-2 focus-visible:ring-ring">
                <LogOut className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className={`container ${containerClass} mx-auto px-[18px] sm:px-7 lg:px-10 py-6 md:py-8 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-16 relative z-10`}>
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          {/* Bottom tab bar — hidden on md+ when admin */}
          <TabsList aria-label="Navegação principal" className="fixed bottom-0 left-0 right-0 z-50 h-auto rounded-none w-full bg-background border-t border-border flex justify-center gap-1 px-2 pb-[env(safe-area-inset-bottom)] md:hidden">
            <TabsTrigger
              value="procedimentos"
              className="flex-1 md:flex-none flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 h-16 md:h-12 md:px-0 rounded-none bg-transparent text-muted-foreground border-t-2 md:border-t-0 md:border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none transition-colors duration-150"
            >
              <ClipboardList className="w-5 h-5" />
              <span className="text-[11px] md:text-sm font-body font-medium">Procedimentos</span>
            </TabsTrigger>
            <TabsTrigger
              value="agendamentos"
              className="flex-1 md:flex-none flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 h-16 md:h-12 md:px-0 rounded-none bg-transparent text-muted-foreground border-t-2 md:border-t-0 md:border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none transition-colors duration-150"
            >
              <CalendarDays className="w-5 h-5" />
              <span className="text-[11px] md:text-sm font-body font-medium">Agendamentos</span>
            </TabsTrigger>
            <TabsTrigger
              value="perfil"
              className="flex-1 md:flex-none flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 h-16 md:h-12 md:px-0 rounded-none bg-transparent text-muted-foreground border-t-2 md:border-t-0 md:border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none transition-colors duration-150"
            >
              <UserCircle className="w-5 h-5" />
              <span className="text-[11px] md:text-sm font-body font-medium">Perfil</span>
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger
                value="admin"
                className="flex-1 md:flex-none flex flex-col md:flex-row items-center justify-center gap-1 md:gap-2 h-16 md:h-12 md:px-0 rounded-none bg-transparent text-muted-foreground border-t-2 md:border-t-0 md:border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-primary data-[state=active]:shadow-none transition-colors duration-150"
              >
                <Shield className="w-5 h-5" />
                <span className="text-[11px] md:text-sm font-body font-medium">Admin</span>
              </TabsTrigger>
            )}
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
                className="py-8"
              >
                <p className="text-center text-muted-foreground font-body mb-6">
                  Faça login para acessar seus agendamentos
                </p>
                <AuthForm />
              </motion.div>
            ) : (
              <div className="space-y-8">
                <AgendamentoForm preSelectedProcedimento={selectedProcedimento} />
                <div>
                  <h3 className="text-xl font-display font-semibold text-foreground mb-4 tracking-wide">
                    Meus Agendamentos
                  </h3>
                  <MeusAgendamentos />
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="perfil">
            {!user ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-8">
                <p className="text-center text-muted-foreground font-body mb-6">
                  Faça login para acessar seu perfil
                </p>
                <AuthForm />
              </motion.div>
            ) : (
              <PerfilPage />
            )}
          </TabsContent>

          {isAdmin && (
            <TabsContent value="admin">
              {/* Desktop: sidebar + content layout */}
              {isDesktopAdmin ? (
                <div className="flex gap-6">
                  {/* Sidebar */}
                  <aside className="w-56 shrink-0">
                    <nav className="sticky top-20 space-y-1">
                      {adminSidebarItems.map((item) => (
                        <button
                          key={item.key}
                          onClick={() => setAdminSubTab(item.key)}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-body transition-all ${
                            adminSubTab === item.key
                              ? "bg-primary/10 text-primary font-medium shadow-soft"
                              : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                          }`}
                        >
                          <item.icon className="w-4 h-4" />
                          {item.label}
                        </button>
                      ))}
                      <div className="pt-2">
                        <button
                          onClick={() => setShowAdminTutorial(true)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-body text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all"
                        >
                          <HelpCircle className="w-4 h-4" />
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
                        <TabsList className="w-max justify-start bg-muted/50 p-1 h-auto">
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


