import { describe, expect, it } from "vitest";
import { arquivoIcs, dataUtcCompacta, linkGoogleAgenda } from "./calendario";

const evento = {
  titulo: "Botox, Instituto Maio",
  inicio: new Date("2026-12-10T17:30:00Z"),
  fim: new Date("2026-12-10T18:15:00Z"),
  detalhes: "Chegue 10 minutos antes.",
  local: "Rua das Flores, 10; São Paulo",
};

describe("dataUtcCompacta", () => {
  it("usa o formato básico do iCalendar em UTC", () => {
    expect(dataUtcCompacta(new Date("2026-12-10T17:30:00.000Z"))).toBe("20261210T173000Z");
  });
});

describe("linkGoogleAgenda", () => {
  it("monta o link de evento com início e fim", () => {
    const url = new URL(linkGoogleAgenda(evento));
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("text")).toBe("Botox, Instituto Maio");
    expect(url.searchParams.get("dates")).toBe("20261210T173000Z/20261210T181500Z");
    expect(url.searchParams.get("location")).toBe("Rua das Flores, 10; São Paulo");
  });
});

describe("arquivoIcs", () => {
  it("gera um VEVENT com lembrete e texto escapado", () => {
    const ics = arquivoIcs({ ...evento, uid: "abc" }, new Date("2026-12-06T12:00:00Z"));
    expect(ics.split("\r\n")).toEqual(expect.arrayContaining([
      "BEGIN:VEVENT",
      "UID:abc@lotada",
      "DTSTART:20261210T173000Z",
      "DTEND:20261210T181500Z",
      "SUMMARY:Botox\\, Instituto Maio",
      "LOCATION:Rua das Flores\\, 10\\; São Paulo",
      "TRIGGER:-PT2H",
    ]));
    expect(ics.endsWith("END:VCALENDAR")).toBe(true);
  });
});
