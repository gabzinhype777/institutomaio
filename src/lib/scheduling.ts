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
/** Merge free slots with booked half-hours (within the free range) so taken times stay visible. */
export function mergeSlotsWithOcupados(
  livres: string[],
  ocupados: { inicio: string; fim: string }[] | undefined,
  fmt: (d: Date) => string,
): { h: string; ocupado: boolean }[] {
  const list = livres.map(h => ({ h, ocupado: false }));
  if (!ocupados?.length || livres.length === 0) return list;
  const free = new Set(livres);
  const min = livres[0], max = livres[livres.length - 1];
  for (const o of ocupados) {
    const fim = new Date(o.fim);
    const t = new Date(o.inicio);
    t.setMinutes(t.getMinutes() < 30 ? 0 : 30, 0, 0);
    while (t < fim) {
      const h = fmt(t);
      if (!free.has(h) && h >= min && h <= max && !list.some(s => s.h === h)) list.push({ h, ocupado: true });
      t.setMinutes(t.getMinutes() + 30);
    }
  }
  return list.sort((a, b) => a.h.localeCompare(b.h));
}
