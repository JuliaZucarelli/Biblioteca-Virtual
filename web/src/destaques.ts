import { porId } from "./dom";
import { listarDestaques } from "./api";
import { criarCardLivro } from "./catalogo";    

// consult ao ranking e cria os cards na ordem recebida da API
async function iniciarDestaques() : Promise<void> {
    const grid = porId("destaquesGrid")
    const status = porId("destaquesStatus")

    if(!grid || !status) return 

    status.textContent = "Carregando destaques..."

    try {
        const livros = await listarDestaques()

        grid.replaceChildren()

        if(livros.length === 0) {
            status.textContent = "Ainda não há acessos registrados. Explore o acervo!"
            return 
        }

        for (const livro of livros) {
            const card = criarCardLivro(livro)

            card.classList.remove("catalog-book")
            grid.append(card)
        }

        status.textContent = "Livros mais acessados."
    } catch (erro : unknown) {
        status.textContent = 
            erro instanceof Error
                ? erro.message
                : "Não foi possível carregar os destaques."
    }
}

void iniciarDestaques()