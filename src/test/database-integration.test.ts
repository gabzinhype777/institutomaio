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
    CREATE ROLE authenticated;
    CREATE TYPE clinic_role AS ENUM ('owner','admin','professional','reception');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${patient}'::uuid $$;
    CREATE FUNCTION public.is_clinic_member(uuid, uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
    CREATE FUNCTION public.has_clinic_role(uuid, uuid, clinic_role[]) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
    CREATE TABLE profissionais(id uuid PRIMARY KEY, clinic_id uuid, nome text, especialidade text, user_id uuid);
    CREATE TABLE comissoes_profissional(id uuid PRIMARY KEY,clinic_id uuid,profissional_id uuid,procedimento_id bigint,valor_fixo numeric,percentual numeric,ativo boolean,created_at timestamptz);
    CREATE TABLE horarios_profissional(clinic_id uuid,profissional_id uuid,dia_semana integer,hora_inicio time,hora_fim time,tipo text);
    CREATE TABLE procedimentos(id bigint PRIMARY KEY, clinic_id uuid, procedimento text);
    CREATE TABLE agendamentos(id uuid PRIMARY KEY, clinic_id uuid, user_id uuid, profissional_id uuid, procedimento_id bigint, data_horario timestamptz, status text);
    CREATE TABLE transacoes(clinic_id uuid, agendamento_id uuid, valor_liquido numeric, data_transacao timestamptz, tipo text, status text);
    CREATE FUNCTION recalcular_metricas_cliente() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
  `);
  // Execute the actual shipped database definitions in an isolated PostgreSQL engine.
  await db.exec(readFileSync("supabase/migrations/20261202181157_36ad90a0-2d04-4b49-97c9-1a29487c4171.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261202182325_b3995888-1872-4b61-a24a-7f3aeb880bf1.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261202183717_361f0986-0c5b-4118-af62-19bae965d194.sql", "utf8"));
  await db.exec(`
    INSERT INTO profissionais VALUES ('${professional}', '${clinic}', 'Profissional de teste', 'Ortodontia, Dentística','${patient}');
    INSERT INTO comissoes_profissional VALUES
      ('00000000-0000-0000-0000-000000000020','${clinic}','${professional}',NULL,NULL,10,true,'2026-12-01'),
      ('00000000-0000-0000-0000-000000000021','${clinic}','${professional}',1,NULL,20,true,'2026-12-01');
    INSERT INTO horarios_profissional VALUES ('${clinic}','${professional}',1,'08:00','18:00','expediente');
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
  it.each(["comissoes_profissional_periodo", "relatorio_comissoes_clinica"])("%s usa só a regra específica e conta um atendimento com dois pagamentos", async (fn) => {
    const id = fn === "comissoes_profissional_periodo" ? professional : clinic;
    const { rows } = await db.query<Record<string, unknown>>(`SELECT * FROM ${fn}('${id}','2026-12-02','2026-12-02')`);
    expect(Number(rows[0]?.total_atendimentos)).toBe(1);
    expect(Number(rows[0]?.faturamento)).toBe(150);
    expect(Number(rows[0]?.[fn === "comissoes_profissional_periodo" ? "comissao_total" : "comissao"])).toBe(30);
  });
  it("não apaga o expediente anterior quando novos horários são inválidos", async () => {
    await expect(db.query(`SELECT salvar_horarios_profissional($1,$2)`, [professional,JSON.stringify([{dia_semana:1,hora_inicio:"18:00",hora_fim:"08:00",tipo:"expediente"}])])).rejects.toThrow("Horários inválidos");
    const { rows } = await db.query<{ hora_inicio: string; hora_fim: string }>("SELECT hora_inicio,hora_fim FROM horarios_profissional");
    expect(rows).toEqual([{hora_inicio:"08:00:00",hora_fim:"18:00:00"}]);
  });
  it("substitui o expediente com sucesso quando os horários são válidos", async () => {
    await db.query(`SELECT salvar_horarios_profissional($1,$2)`, [professional,JSON.stringify([{dia_semana:2,hora_inicio:"09:00",hora_fim:"17:00",tipo:"expediente"}])]);
    const { rows } = await db.query<{ dia_semana: number; hora_inicio: string }>("SELECT dia_semana,hora_inicio FROM horarios_profissional");
    expect(rows).toEqual([{dia_semana:2,hora_inicio:"09:00:00"}]);
  });
});