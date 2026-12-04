/**
 * Formata valores em reais sem centavos quando o valor é inteiro
 * (R$ 1.200 em vez de R$ 1.200,00), para leitura rápida no catálogo.
 */
export function formatPreco(valor: number): string {
  const inteiro = Number.isInteger(valor);
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: inteiro ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** "45 min", "1 h", "1 h 30 min" */
export function formatDuracao(minutos: number | null | undefined): string | null {
  if (!minutos || minutos <= 0) return null;
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}
