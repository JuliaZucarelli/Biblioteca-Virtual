import { porId } from "./dom";
import { cadastrarLivro, listarLivros, adicionarExemplar } from "./api";
import { prepararCapa } from "./imagem";
import { urlDaCapa } from "./formato";

function iniciarCadastroLivro(): void {
    const form = porId<HTMLFormElement>("cadastroForm")
    const mensagem = porId("cadastroErro")
    const botao = form?.querySelector<HTMLButtonElement>(`button[type="submit"]`)

    if(!form || !mensagem || !botao) return

    const capaInput = porId<HTMLInputElement>("capaCaminho")
    const arquivoInput = porId<HTMLInputElement>("capaArquivo")
    const capaMensagem = porId("capaMensagem")
    const previa = form.querySelector<HTMLImageElement>(".cadastro-card__cover-preview")

    // capa escolhida no computador, já reduzida (data URL); tem prioridade sobre o caminho digitado
    let capaEnviada = ""
    let preparandoCapa = false
    let enviandoCadastro = false
    let versaoCapa = 0

    const atualizarBotao = (): void => {
        botao.disabled = preparandoCapa || enviandoCadastro
    }

    // Invalida preparações anteriores, que podem terminar depois da troca ou limpeza.
    const cancelarPreparacao = (): void => {
        versaoCapa += 1
        preparandoCapa = false
        capaEnviada = ""
        atualizarBotao()
    }

    if(capaInput && previa) {
        const atualizarPrevia = (): void => {
            const endereco = capaEnviada || urlDaCapa(capaInput.value)
            previa.hidden = true

            if(!endereco) {
                previa.removeAttribute("src")
                return
            }

            previa.alt = "Prévia da capa do livro"
            previa.src = endereco
        }

        capaInput.addEventListener("input", () => {
            // digitar um caminho substitui a imagem escolhida
            cancelarPreparacao()
            if(arquivoInput) arquivoInput.value = ""
            if(capaMensagem) capaMensagem.textContent = ""
            atualizarPrevia()
        })

        arquivoInput?.addEventListener("change", async () => {
            cancelarPreparacao()
            const arquivo = arquivoInput.files?.[0]
            if(!arquivo) {
                if(capaMensagem) capaMensagem.textContent = ""
                atualizarPrevia()
                return
            }

            const versaoAtual = versaoCapa
            preparandoCapa = true
            atualizarBotao()
            atualizarPrevia()
            if(capaMensagem) capaMensagem.textContent = "Preparando imagem..."

            try {
                const capa = await prepararCapa(arquivo)
                if(versaoAtual !== versaoCapa) return
                capaEnviada = capa
                capaInput.value = ""
                if(capaMensagem) capaMensagem.textContent = `Capa pronta: ${arquivo.name}`
            } catch(erro : unknown) {
                if(versaoAtual !== versaoCapa) return
                capaEnviada = ""
                arquivoInput.value = ""
                if(capaMensagem) {
                    capaMensagem.textContent =
                        erro instanceof Error ? erro.message : "Não foi possível usar essa imagem."
                }
            } finally {
                if(versaoAtual === versaoCapa) {
                    preparandoCapa = false
                    atualizarBotao()
                    atualizarPrevia()
                }
            }
        })

        previa.addEventListener("load", () => {
            previa.hidden = false
        })
        previa.addEventListener("error", () => {
            previa.hidden = true
        })
        form.addEventListener("reset", () => {
            cancelarPreparacao()
            previa.hidden = true
            previa.removeAttribute("src")
            if(capaMensagem) capaMensagem.textContent = ""
        })

        atualizarPrevia()
    }

    // usado no envio: a imagem escolhida ou, se não houver, o caminho digitado
    const capaFinal = (): string => capaEnviada || String(new FormData(form).get("capa") ?? "").trim()

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault()

        if(preparandoCapa || enviandoCadastro) return

        const campos = new FormData(form)

        enviandoCadastro = true
        atualizarBotao()
        mensagem.textContent = "Cadastrando livro..."

        try {
            const livro = await cadastrarLivro({
                titulo : String(campos.get("titulo") ?? ""),
                autor : String(campos.get("autor") ?? ""),
                genero : String(campos.get("genero") ?? ""),
                ano : Number(campos.get("ano")),
                isbn : String(campos.get("isbn") ?? ""),
                sinopse : String(campos.get("descricao") ?? ""),
                capa : capaFinal(),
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
            enviandoCadastro = false
            atualizarBotao()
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
