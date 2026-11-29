import { porId } from "./dom";
import { listarLivros, listarMeusEmprestimos, obterSessao } from "./api";
import type { EmprestimoResumo, LivroResumo } from "./api";
import { formatarData, formatarMoeda } from "./formato";

/* Página "Histórico": todos os empréstimos do usuário logado (devolvidos, em andamento e atrasados). */

function criar<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe: string,
  texto?: string,
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function iniciarHistorico(): void {
  const lista = porId("listaHistorico");
  const statusEl = porId("statusHistorico");
  if (!lista || !statusEl) return; // outra página

  function mostrarStatus(texto: string, erro = false): void {
    statusEl!.textContent = texto;
    statusEl!.classList.toggle("lista-status--erro", erro);
  }

  function pedirLogin(): void {
    const link = document.createElement("a");
    link.href = "index.html";
    link.textContent = "Entre na sua conta pela página inicial";
    statusEl!.replaceChildren(link, " (ícone no canto superior direito) e volte aqui.");
    statusEl!.classList.add("lista-status--erro");
    lista!.replaceChildren();
  }

  function criarCard(e: EmprestimoResumo, livro: LivroResumo | undefined): HTMLElement {
    const card = criar("article", "emprestimos-card");
    const corpo = criar("div", "emprestimos-card__body");

    const situacao = e.dataDevolucao
      ? `devolvido em ${formatarData(e.dataDevolucao)}`
      : e.atrasado
        ? `atrasado (${e.diasDeAtraso}d) — devolução prevista em ${formatarData(e.dataVencimento)}`
        : `em andamento — devolução prevista em ${formatarData(e.dataVencimento)}`;

    corpo.append(
      criar("h3", "emprestimos-card__title", e.livroTitulo),
      criar("p", "emprestimos-card__author", livro?.autor ?? ""),
      criar("p", "emprestimos-card__date--historico", `retirada: ${formatarData(e.dataEmprestimo)}`),
      criar("p", "emprestimos-card__devolution--historico", situacao),
    );
    if (e.renovacoes > 0) {
      corpo.append(criar("p", "emprestimos-card__date--historico", `renovações: ${e.renovacoes}`));
    }
    if (e.multaCentavos > 0) {
      corpo.append(criar("p", "emprestimos-card__penalty", `multa: ${formatarMoeda(e.multaCentavos)}`));
    }

    const capa = criar("div", "emprestimos-card__cover");
    if (livro?.capa) {
      const img = document.createElement("img");
      img.src = import.meta.env.BASE_URL + livro.capa.replace(/^\/+/, "");
      img.alt = `Capa do livro ${e.livroTitulo}`;
      img.loading = "lazy";
      capa.append(img);
    }

    card.append(capa, corpo);
    return card;
  }

  async function carregar(): Promise<void> {
    if (!obterSessao()) return pedirLogin();
    mostrarStatus("Carregando...");

    try {
      // a API de empréstimos não envia autor nem capa: cruza com o catálogo pelo id do livro
      const [emprestimos, livros] = await Promise.all([listarMeusEmprestimos(), listarLivros()]);
      const livroPorId = new Map(livros.map((l) => [l.id, l]));

      // mais recente primeiro
      const ordenados = [...emprestimos].sort((a, b) => b.dataEmprestimo.localeCompare(a.dataEmprestimo));

      if (ordenados.length === 0) {
        lista!.replaceChildren(criar("p", "lista-vazia", "Você ainda não fez nenhum empréstimo."));
      } else {
        lista!.replaceChildren(...ordenados.map((e) => criarCard(e, livroPorId.get(e.livroId))));
      }
      mostrarStatus("");
    } catch (erro) {
      if (!obterSessao()) return pedirLogin(); // sessão expirada (a api.ts apaga a sessão no 401)
      mostrarStatus(erro instanceof Error ? erro.message : "Não foi possível carregar o histórico.", true);
    }
  }

  void carregar();
}

iniciarHistorico();
