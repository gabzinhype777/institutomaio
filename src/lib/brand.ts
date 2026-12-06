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
    papel: "#F1F4F3",
    tinta: "#1C1B18",
    pontoClaro: "#2E9E78",
  },
} as const;

/**
 * Contato comercial da Lotada (quem vende o sistema). Preencha antes de publicar:
 * aparece na página de vendas e na tela de assinatura do painel. Vazio = o botão some.
 */
export const CONTATO_LOTADA: { whatsapp: string; email: string } = {
  // Só números, com DDI e DDD. Ex.: 5511999998888
  whatsapp: "",
  email: "",
};

/** Link do WhatsApp comercial com uma mensagem pronta, ou null se ainda não houver número. */
export function linkWhatsAppLotada(mensagem: string): string | null {
  const numero = CONTATO_LOTADA.whatsapp.replace(/\D/g, "");
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : null;
}

/** Clínica mostrada quando ninguém da equipe está logado (site público desta instalação). */
export const CLINICA_PADRAO = {
  nome: "Instituto Maio",
  especialidade: "Odontologia e estética",
} as const;
