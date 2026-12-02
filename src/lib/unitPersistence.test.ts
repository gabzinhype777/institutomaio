import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const query: any = {};
  for (const key of ["update", "eq", "insert", "select"]) query[key] = vi.fn(() => query);
  query.single = vi.fn();
  query.neq = vi.fn();
  return { query, from: vi.fn(() => query) };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { saveUnit } from "./unitPersistence";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.query.single.mockResolvedValue({ data: { id: "saved-unit" }, error: null });
  mocks.query.neq.mockResolvedValue({ error: null });
});

it("preserva como principal o ID retornado ao cadastrar uma nova unidade", async () => {
  await saveUnit({ clinic_id: "clinic", nome: "Unidade de teste", principal: true });
  expect(mocks.query.neq).toHaveBeenCalledWith("id", "saved-unit");
  expect(mocks.query.eq).toHaveBeenCalledWith("clinic_id", "clinic");
});

it("não informa sucesso quando falha a atualização das demais unidades", async () => {
  mocks.query.neq.mockResolvedValue({ error: { message: "Falha na atualização" } });
  await expect(saveUnit({ clinic_id: "clinic", nome: "Unidade de teste", principal: true })).rejects.toThrow("Falha na atualização");
});