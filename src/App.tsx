import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryCache, MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import Index from "./pages/Index";
import Inicio from "./pages/Inicio";
import CompletarCadastro from "./pages/CompletarCadastro";
import Onboarding from "./pages/Onboarding";
import ParaClinicas from "./pages/ParaClinicas";
import NotFound from "./pages/NotFound";
import ProfissionalPortal from "./pages/ProfissionalPortal";

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: () => toast.error("Não foi possível carregar os dados. Tente novamente.", { id: "data-load-error" }),
  }),
  mutationCache: new MutationCache({
    onError: (_error, _variables, _context, mutation) => {
      if (!mutation.options.onError) toast.error("Não foi possível salvar a alteração. Tente novamente.");
    },
  }),
});

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
    {/* Com "reduzir movimento" ligado no sistema, as animações viram só fade */}
    <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Visitante novo vê a página de vendas; logado vê o app; paciente volta à clínica dele */}
            <Route path="/" element={<Inicio />} />
            {/* Endereço público de cada clínica: catálogo e agendamento só dela */}
            <Route path="/c/:slug" element={<Index />} />
            <Route path="/completar-cadastro" element={<CompletarCadastro />} />
            <Route path="/onboarding" element={<Onboarding />} />
            {/* Página de vendas: clínicas conhecem os planos e criam a conta */}
            <Route path="/para-clinicas" element={<ParaClinicas />} />
            <Route path="/profissional" element={<ProfissionalPortal />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
    </MotionConfig>
  </ThemeProvider>
);

export default App;


