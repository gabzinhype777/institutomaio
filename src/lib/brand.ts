/**
 * Marca do produto (quem vende o sistema) e dados padrão da clínica desta instalação.
 * Trocar o nome do produto ou a clínica padrão é só mexer aqui.
 */
export const PRODUTO = {
  nome: "Lotada",
  slogan: "Agenda cheia no automático.",
  descricao: "Agendamento online, WhatsApp e gestão para clínicas.",
  cores: {
    verde: "#0F4A3A",
    menta: "#BEE6D3",
    pessego: "#F7CDBD",
    papel: "#F5F3EE",
    tinta: "#1C1B18",
    pontoClaro: "#2E9E78",
  },
} as const;

/** Clínica mostrada quando ninguém da equipe está logado (site público desta instalação). */
export const CLINICA_PADRAO = {
  nome: "Instituto Maio",
  especialidade: "Odontologia e estética",
} as const;
