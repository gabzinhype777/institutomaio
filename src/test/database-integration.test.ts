// @vitest-environment node
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const clinic = "00000000-0000-0000-0000-000000000001";
const professional = "00000000-0000-0000-0000-000000000002";
const patient = "00000000-0000-0000-0000-000000000003";
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${patient}'::uuid $$;
    CREATE FUNCTION public.is_clinic_member(uuid, uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
    CREATE TABLE profissionais(id uuid PRIMARY KEY, clinic_id uuid, nome text, especialidade text);
    CREATE TABLE procedimentos(id bigint PRIMARY KEY, clinic_id uuid, procedimento text);
    CREATE TABLE agendamentos(id uuid PRIMARY KEY, clinic_id uuid, user_id uuid, profissional_id uuid, procedimento_id bigint, data_horario timestamptz, status text);
    CREATE TABLE transacoes(clinic_id uuid, agendamento_id uuid, valor_liquido numeric, data_transacao timestamptz, tipo text, status text);
    CREATE FUNCTION recalcular_metricas_cliente() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
  `);
  // Execute the actual shipped database definitions in an isolated PostgreSQL engine.
  await db.exec(readFileSync("supabase/migrations/20261202181157_36ad90a0-2d04-4b49-97c9-1a29487c4171.sql", "utf8"));
  await db.exec(`
    INSERT INTO profissionais VALUES ('${professional}', '${clinic}', 'Profissional de teste', 'Ortodontia, Dentística');
    INSERT INTO procedimentos VALUES (1,'${clinic}','Procedimento de teste');
    INSERT INTO agendamentos VALUES
      ('00000000-0000-0000-0000-000000000010','${clinic}','${patient}','${professional}',1,'2026-12-02 10:00:00+00','concluido'),
      ('00000000-0000-0000-0000-000000000011','${clinic}','${patient}','${professional}',1,'2026-12-02 11:00:00+00','confirmado');
    INSERT INTO transacoes VALUES
      ('${clinic}','00000000-0000-0000-0000-000000000010',100,'2026-12-02','entrada','pago'),
      ('${clinic}','00000000-0000-0000-0000-000000000010',50,'2026-12-02','entrada','pago'),
      ('${clinic}','00000000-0000-0000-0000-000000000010',20,'2026-12-02','saida','pago'),
      ('${clinic}','00000000-0000-0000-0000-000000000011',80,'2026-12-02','entrada','pendente');
  `);
}, 30000);

afterAll(async () => { await db?.close(); });

describe("integração dos relatórios com o banco", () => {
  it("dois agendamentos não duplicam R$ 150 recebidos no dia", async () => {
    const { rows } = await db.query<{ faturamento: string; atendimentos: number }>(`SELECT * FROM faturamento_diario('${clinic}','2026-12-02','2026-12-02')`);
    expect(Number(rows[0]?.faturamento)).toBe(150);
    expect(Number(rows[0]?.atendimentos)).toBe(2);
  });
  it.each(["ranking_servicos", "ranking_profissionais"])("%s conta atendimentos únicos e exclui saídas e valores pendentes", async (fn) => {
    const { rows } = await db.query<{ receita: string; total_atendimentos: number }>(`SELECT * FROM ${fn}('${clinic}','2026-12-02','2026-12-02')`);
    expect(Number(rows[0]?.total_atendimentos)).toBe(2);
    expect(Number(rows[0]?.receita)).toBe(150);
  });
  it("preferência encontra profissional com várias especialidades", async () => {
    const { rows } = await db.query<{ profissional_id: string }>(`SELECT * FROM get_profissional_preferido('${patient}','Dentística')`);
    expect(rows[0]?.profissional_id).toBe(professional);
  });
});