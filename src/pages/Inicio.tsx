import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { CHAVE_ULTIMA_CLINICA } from "@/hooks/useClinicaPublica";
import Index from "./Index";
import ParaClinicas from "./ParaClinicas";

/**
 * Endereço principal do site.
 * - Logado (equipe ou paciente): abre o app.
 * - Paciente que já abriu o link de uma clínica neste aparelho: volta para ela.
 * - Visitante novo: página de vendas da Lotada.
 */
function clinicaLembrada(): string | null {
  try {
    return localStorage.getItem(CHAVE_ULTIMA_CLINICA);
  } catch {
    // Armazenamento bloqueado (aba anônima restrita): segue para a página de vendas
    return null;
  }
}

export default function Inicio() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-background" aria-busy="true" />;
  if (user) return <Index />;
  const lembrada = clinicaLembrada();
  if (lembrada) return <Navigate to={`/c/${encodeURIComponent(lembrada)}`} replace />;
  return <ParaClinicas />;
}
