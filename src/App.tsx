import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryCache, MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import CompletarCadastro from "./pages/CompletarCadastro";
import Onboarding from "./pages/Onboarding";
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
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/completar-cadastro" element={<CompletarCadastro />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/profissional" element={<ProfissionalPortal />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;


