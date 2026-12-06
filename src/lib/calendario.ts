/** Consulta levada para a agenda do celular (Google Agenda ou arquivo .ics para Apple e Outlook). */
export interface EventoAgenda {
  titulo: string;
  inicio: Date;
  fim: Date;
  detalhes?: string;
  local?: string;
}

/** Data em UTC no formato do Google Agenda e do iCalendar: 20261210T173000Z. */
export function dataUtcCompacta(data: Date): string {
  return data.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function linkGoogleAgenda(evento: EventoAgenda): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: evento.titulo,
    dates: `${dataUtcCompacta(evento.inicio)}/${dataUtcCompacta(evento.fim)}`,
  });
  if (evento.detalhes) params.set("details", evento.detalhes);
  if (evento.local) params.set("location", evento.local);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const escaparIcs = (texto: string) =>
  texto.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Arquivo .ics com lembrete 2 horas antes. */
export function arquivoIcs(evento: EventoAgenda & { uid: string }, agora = new Date()): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lotada//Agenda//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${evento.uid}@lotada`,
    `DTSTAMP:${dataUtcCompacta(agora)}`,
    `DTSTART:${dataUtcCompacta(evento.inicio)}`,
    `DTEND:${dataUtcCompacta(evento.fim)}`,
    `SUMMARY:${escaparIcs(evento.titulo)}`,
    ...(evento.detalhes ? [`DESCRIPTION:${escaparIcs(evento.detalhes)}`] : []),
    ...(evento.local ? [`LOCATION:${escaparIcs(evento.local)}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escaparIcs(evento.titulo)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Baixa o .ics no navegador; no iPhone abre direto na Agenda. */
export function baixarIcs(nomeArquivo: string, conteudo: string) {
  const blob = new Blob([conteudo], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
