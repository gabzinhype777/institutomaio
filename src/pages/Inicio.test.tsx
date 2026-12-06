// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

// O Node recente tem um localStorage próprio e vazio; usa um em memória
const guardado = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => guardado.get(k) ?? null,
  setItem: (k: string, v: string) => void guardado.set(k, v),
  removeItem: (k: string) => void guardado.delete(k),
  clear: () => guardado.clear(),
});

const auth = vi.hoisted(() => ({ user: null as { id: string } | null, loading: false }));

vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("./Index", () => ({ default: () => <p>app da clínica</p> }));
vi.mock("./ParaClinicas", () => ({ default: () => <p>página de vendas</p> }));

import Inicio from "./Inicio";
import { CHAVE_ULTIMA_CLINICA } from "@/hooks/useClinicaPublica";

function abrirInicio() {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/c/:slug" element={<p>catálogo da clínica</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Inicio", () => {
  beforeEach(() => {
    auth.user = null;
    auth.loading = false;
    localStorage.clear();
  });
  afterEach(cleanup);

  it("mostra a página de vendas para visitante novo", () => {
    abrirInicio();
    expect(screen.getByText("página de vendas")).toBeTruthy();
  });

  it("leva o paciente de volta ao catálogo da última clínica", () => {
    localStorage.setItem(CHAVE_ULTIMA_CLINICA, "instituto-maio");
    abrirInicio();
    expect(screen.getByText("catálogo da clínica")).toBeTruthy();
  });

  it("abre o app para quem está logado", () => {
    auth.user = { id: "u1" };
    localStorage.setItem(CHAVE_ULTIMA_CLINICA, "instituto-maio");
    abrirInicio();
    expect(screen.getByText("app da clínica")).toBeTruthy();
  });

  it("não mostra nada enquanto confere o login", () => {
    auth.loading = true;
    abrirInicio();
    expect(screen.queryByText("página de vendas")).toBeNull();
    expect(screen.queryByText("app da clínica")).toBeNull();
  });
});
