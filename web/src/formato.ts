// "2026-11-26T23:25:13.910Z" -> "26 de nov. de 2026"
export function formatarData(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// 250 -> "R$ 2,50" (a API trabalha em centavos)
export function formatarMoeda(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
