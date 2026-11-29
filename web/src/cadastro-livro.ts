import { porId } from "./dom";
import { cadastrarLivro, listarLivros, adicionarExemplar } from "./api";

function iniciarCadastroLivro(): void {
    const form = porId<HTMLFormElement>("cadastroForm")
    const mensagem = porId("cadastroErro")
    const botao = form?.querySelector<HTMLButtonElement>(`button[type="submit"]`)

    if(!form || !mensagem || !botao) return

    const capaInput = porId<HTMLInputElement>("capaCaminho")
    const previa = form.querySelector<HTMLImageElement>(".cadastro-card__cover-preview")

    if(capaInput && previa) {
        const atualizarPrevia = (): void => {
            const caminho = capaInput.value.trim()
            previa.hidden = true

            if(!caminho) {
                previa.removeAttribute("src")
                return
            }

            previa.alt = "Prévia da capa do livro"
            previa.src = import.meta.env.BASE_URL + caminho.replace(/^\/+/, "")
        }

        capaInput.addEventListener("input", atualizarPrevia)
        previa.addEventListener("load", () => {
            previa.hidden = false
        })
        previa.addEventListener("error", () => {
            previa.hidden = true
        })
        form.addEventListener("reset", () => {
            previa.hidden = true
            previa.removeAttribute("src")
        })

        atualizarPrevia()
    }

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault()

        if(botao.disabled) return

        const campos = new FormData(form)

        botao.disabled = true
        mensagem.textContent = "Cadastrando livro..."

        try {
            const livro = await cadastrarLivro({
                titulo : String(campos.get("titulo") ?? ""),
                autor : String(campos.get("autor") ?? ""),
                genero : String(campos.get("genero") ?? ""),
                ano : Number(campos.get("ano")),
                isbn : String(campos.get("isbn") ?? ""),
                sinopse : String(campos.get("descricao") ?? ""),
                capa : String(campos.get("capa") ?? "").trim(),
                editora : String(campos.get("editora") ?? "").trim()
            })

            mensagem.textContent = 
                `Livro "${livro.titulo}" cadastrado com sucesso!` +
                "Ainda é necessário adicionar exemplares."

            form.reset()

            await carregarLivrosParaExemplar()

            const selecao = porId<HTMLSelectElement>("exemplarLivro")

            if(selecao) {
                selecao.value = livro.id
            }
        } catch(erro : unknown) {
            mensagem.textContent = 
                erro instanceof Error
                    ? erro.message
                    : "Não foi possível cadastrar o livro."
        } finally {
            botao.disabled = false
        }
    })
}

iniciarCadastroLivro()

async function carregarLivrosParaExemplar() : Promise<void> {
    const selecao = porId<HTMLSelectElement>("exemplarLivro")
    const mensagem = porId("exemplarMensagem")
    const botao = porId<HTMLButtonElement>("adicionarExemplarBotao")

    if(!selecao || !mensagem || !botao) return

    selecao.disabled = true 
    botao.disabled = true

    try {
        const livros = await listarLivros()

        const opcaoInicial = document.createElement("option")
        opcaoInicial.value = ""
        opcaoInicial.textContent = "Selecione um livro"

        selecao.replaceChildren(opcaoInicial)

        for(const livro of livros) {
            const opcao = document.createElement("option")
            opcao.value = livro.id
            opcao.textContent = livro.titulo

            selecao.append(opcao)
        }

        if(livros.length === 0) {
            mensagem.textContent = "Cadastre um livro antes de adicionar exemplares."
            return
        }

        mensagem.textContent = ""
        selecao.disabled = false
        botao.disabled = false
    } catch(erro : unknown) {
        mensagem.textContent = 
            erro instanceof Error
                ? erro.message
                : "Não foi possível carregar os livros."
    }
}

void carregarLivrosParaExemplar()

function iniciarCadastroExemplar() : void {
    const form = porId<HTMLFormElement>("exemplarForm")
    const selecao = porId<HTMLSelectElement>("exemplarLivro")
    const mensagem = porId("exemplarMensagem")
    const botao = porId<HTMLButtonElement>("adicionarExemplarBotao")

    if(!form || !selecao || !mensagem || !botao) return
    
    form.addEventListener("submit", async(evento) => {
        evento.preventDefault()
        
        if(botao.disabled) return

        const livroId = selecao.value

        if(!livroId) {
            mensagem.textContent = "Selecione um livro."
            return
        }

        botao.disabled = true
        selecao.disabled = true
        mensagem.textContent = "Adicionando exemplar..."

        try {
            const exemplar = await adicionarExemplar(livroId)

            mensagem.textContent = 
                `Exemplar ${exemplar.codigo} adicionado com sucesso!`
        } catch(erro : unknown) {
            mensagem.textContent = 
                erro instanceof Error
                    ? erro.message
                    : "Não foi possível adicionar o exemplar."
        } finally {
            botao.disabled = false
            selecao.disabled = false
        }
    })
}

iniciarCadastroExemplar()
