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

// endereço usável em <img src>: imagem enviada (data:) e links http ficam como estão;
// caminhos como "/img/livro.jpg" são resolvidos a partir da base do site
export function urlDaCapa(capa: string): string {
  const valor = capa.trim();
  if (!valor) return "";
  if (/^(data:|https?:)/i.test(valor)) return valor;
  return import.meta.env.BASE_URL + valor.replace(/^\/+/, "");
}
