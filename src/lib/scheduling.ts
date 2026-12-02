import type { QueryClient } from "@tanstack/react-query";

export function matchesSpecialty(specialties: string, specialty: string): boolean {
  return specialties.split(",").some((value) => value.trim() === specialty.trim());
}

export async function refreshAppointmentData(client: QueryClient) {
  await Promise.all([
    "meus-agendamentos", "agendamentos", "admin-agendamentos", "horarios-disponiveis",
    "admin-dashboard", "dashboard-metricas", "faturamento-diario", "ranking-servicos",
    "ranking-profissionais", "clientes", "clientes-risco", "pacotes-cliente-ativos",
    "pacotes-cliente", "admin-prof-counts", "admin-proximos-agendamentos", "admin-week-summary",
    "historico-paciente", "visit-count", "profissional-preferido", "dre", "fluxo", "comissoes-rel",
  ].map((key) => client.invalidateQueries({ queryKey: [key] })));
}