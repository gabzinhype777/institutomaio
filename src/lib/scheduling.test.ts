import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { matchesSpecialty, refreshAppointmentData } from "./scheduling";

describe("especialidades do profissional", () => {
  it("encontra cada especialidade cadastrada em uma lista separada por vírgulas", () => {
    expect(matchesSpecialty("Ortodontia, Dentística", "Dentística")).toBe(true);
    expect(matchesSpecialty("Ortodontia, Dentística", "Ortodontia")).toBe(true);
    expect(matchesSpecialty("Ortodontia, Dentística", "Cirurgia")).toBe(false);
  });
  it("não confunde nomes parciais e aceita espaços entre categorias", () => {
    expect(matchesSpecialty(" Ortodontia,Dentística ", "Dentística")).toBe(true);
    expect(matchesSpecialty("Dentística", "Dent")).toBe(false);
  });
});

it("atualiza a lista do paciente, calendário e disponibilidade após uma mudança", async () => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries").mockResolvedValue();
  await refreshAppointmentData(client);
  for (const key of ["meus-agendamentos", "admin-agendamentos", "horarios-disponiveis", "dashboard-metricas", "clientes"]) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [key] });
  }
});
import { mergeSlotsWithOcupados as merge } from "./scheduling";
describe("mergeSlotsWithOcupados", () => {
  const f = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  it("marks booked half-hours as taken between free slots", () => {
    const r = merge(["08:00", "10:00"], [{ inicio: new Date(2026, 0, 1, 8, 30).toISOString(), fim: new Date(2026, 0, 1, 9, 30).toISOString() }], f);
    expect(r).toEqual([
      { h: "08:00", ocupado: false }, { h: "08:30", ocupado: true }, { h: "09:00", ocupado: true }, { h: "10:00", ocupado: false },
    ]);
  });
});
