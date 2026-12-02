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