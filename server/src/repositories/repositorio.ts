import {Livro} from "../domain/livro";
import {Exemplar, Acervo} from '../domain/exemplares';

// Contrato que a interface usa para acessar os dados

export interface RepositorioAcervo {
    registrarAcesso(livroId : string) : Promise<boolean>
    listarDestaques(limite : number) : Promise<Livro[]>
    listarLivros() : Promise < Livro[] >
    obterLivro(id : string) : Promise < Livro | undefined >
    listarExemplares(livroId : string) : Promise < Exemplar[] >
    quantidadeDisponivel(livroId : string) : Promise < number > 

    // escrita (usada por POST, PUT, PATCH e DELETE da API)
    salvarLivro(livro : Livro) : Promise < void >
    atualizarLivro(livro : Livro) : Promise < void >
    removerLivro(id : string) : Promise < void > // remove também os exemplares do livro
    adicionarExemplar(exemplar : Exemplar) : Promise < void >
    removerExemplar(id : string) : Promise < void >
    existeTombo(codigo : string) : Promise < boolean >
}

export interface OpcoesRepositorioMemoria {
    latenciaMs?: number // simula o tempo de resposta para testar o carregando 
    falhar?: boolean // simula uma falha para testar o estado de erro
}

/* simular o comportamente de uma API ou banco de dados remoto,
permite testar como o sistema reage a latência e falhas inesperadas */
export class RepositorioMemoria implements RepositorioAcervo {
    // vai guardar a quantidade de acessos de cada livro: a chave é o ID e o valor do contador
    private readonly acessos = new Map<string, number>()

    constructor (
        private readonly acervo : Acervo,
        private readonly opcoes : OpcoesRepositorioMemoria = {}
    ) {}

    private async responder <T> (obter: () => T) : Promise <T> {
        if (this.opcoes.latenciaMs) { // verifica se existe um tempo de latência já configurado
            await new Promise(resolve => setTimeout(resolve, this.opcoes.latenciaMs))
        }

        if (this.opcoes.falhar) {
            throw new Error("Não foi possível carregar dados do acervo.")
        }
        return obter()
    }

    listarLivros(): Promise<Livro[]> {
        return this.responder(() => this.acervo.listarLivros())
    }
    
    obterLivro(id: string): Promise<Livro | undefined> {
        return this.responder(() => this.acervo.obterLivro(id))
    }

    listarExemplares(livroId: string): Promise<Exemplar[]> {
        return this.responder(() => this.acervo.obterExemplares(livroId))
    }

    quantidadeDisponivel(livroId: string): Promise<number> {
        return this.responder(() => this.acervo.quantidadeDisponivel(livroId))
    }

    salvarLivro(livro: Livro): Promise<void> {
        return this.responder(() => this.acervo.adicionarLivro(livro))
    }

    atualizarLivro(livro: Livro): Promise<void> {
        return this.responder(() => this.acervo.atualizarLivro(livro))
    }

    removerLivro(id: string): Promise<void> {
        return this.responder(() => this.acervo.removerLivro(id))
    }

    adicionarExemplar(exemplar: Exemplar): Promise<void> {
        return this.responder(() => this.acervo.adicionarExemplares(exemplar))
    }

    removerExemplar(id: string): Promise<void> {
        return this.responder(() => this.acervo.removerExemplar(id))
    }

    existeTombo(codigo: string): Promise<boolean> {
        return this.responder(() => this.acervo.existeTombo(codigo))
    }

    registrarAcesso(livroId : string) : Promise<boolean> {
        return this.responder(() => {
            const livro = this.acervo.obterLivro(livroId)

            if(!livro) return false

            const quantidadeAtual = this.acessos.get(livroId) ?? 0

            this.acessos.set(livroId, quantidadeAtual + 1)

            return true
        })
    }

    listarDestaques(limite: number): Promise<Livro[]> {
        return this.responder(() => {
            return this.acervo.listarLivros()
                // mantém apenas os livros com acessos
                .filter(livro => 
                    (this.acessos.get(livro.id) ?? 0) > 0
                )
                // ordena do maior contador para o menor
                .sort((a, b) => {
                    const acessoA = this.acessos.get(a.id) ?? 0
                    const acessoB = this.acessos.get(b.id) ?? 0

                    // resolve contagens diferentes
                    if(acessoA !== acessoB) {
                        return acessoB - acessoA
                    }

                    // quando há empate, compara os IDs em ordem crescente
                    return a.id < b.id ? - 1 : a.id > b.id ? 1 : 0
                })
                // retorna somente a quantidade solicitada
                .slice(0, limite)
        })
    }
}