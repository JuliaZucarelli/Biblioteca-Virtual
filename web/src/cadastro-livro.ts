import { porId } from "./dom";
import { cadastrarLivro } from "./api";

function iniciarCadastroLivro(): void {
    const form = porId<HTMLFormElement>("cadastroForm")
    const mensagem = porId("cadastroErro")
    const botao = form?.querySelector<HTMLButtonElement>(`button[type="submit"]`)

    if(!form || !mensagem || !botao) return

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
                capa : ""
            })

            mensagem.textContent = 
                `Livro "${livro.titulo}" cadastrado com sucesso!` +
                "Ainda é necessário adicionar exemplares."

            form.reset()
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