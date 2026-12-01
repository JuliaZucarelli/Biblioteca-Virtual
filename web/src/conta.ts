import { encerrarSessao, listarMeusEmprestimos, obterSessao } from "./api"
import { formatarMoeda } from "./formato"

async function atualizarConta(): Promise<void> {
    const area = document.querySelector<HTMLElement>(".perfil-grid")
    const status = document.getElementById("contaStatus")
    if(!area || !status) return

    const sessao = obterSessao()
    area.hidden = !sessao
    status.textContent = sessao ? "" : "Entre na conta pelo botão Entrar para ver seus dados."
    if(!sessao) return

    const preencher = (seletor: string, texto: string): void => {
        const elemento = area.querySelector<HTMLElement>(seletor)
        if(elemento) elemento.textContent = texto
    }
    preencher(".perfil-card__name", sessao.usuario.nome)
    preencher(".perfil-card__email", sessao.usuario.email)
    preencher(".perfil-card__function", sessao.usuario.papel === "ADMIN" ? "administrador" : "membro")

    const numeros = area.querySelectorAll<HTMLElement>(".perfil-card--stat h2")
    numeros.forEach(numero => { numero.textContent = "…" })
    try {
        const emprestimos = await listarMeusEmprestimos()
        if(obterSessao()?.token !== sessao.token) return
        const ativos = emprestimos.filter(item => item.ativo)
        const valores = [
            String(ativos.length),
            String(emprestimos.filter(item => !item.ativo && item.dataDevolucao).length),
            formatarMoeda(ativos.reduce((total, item) => total + item.multaCentavos, 0)),
            String(emprestimos.reduce((total, item) => total + item.renovacoes, 0)),
        ]
        numeros.forEach((numero, indice) => { numero.textContent = valores[indice] ?? "—" })
    } catch {
        if(obterSessao()?.token !== sessao.token) return
        numeros.forEach(numero => { numero.textContent = "—" })
        status.textContent = "Não foi possível carregar os dados de empréstimos. Recarregue a página para tentar novamente."
    }
}

document.getElementById("sairDaConta")?.addEventListener("click", encerrarSessao)
window.addEventListener("biblioteca:sessao-alterada", () => { void atualizarConta() })
void atualizarConta()
