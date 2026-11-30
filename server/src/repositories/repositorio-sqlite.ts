import type { Banco } from "../config/banco"
import { Livro } from "../domain/livro"
import { Exemplar, StatusExemplar } from "../domain/exemplares"
import type { RepositorioAcervo } from "./repositorio"

// formato das linhas como vêm do banco (colunas em snake_case)
interface LinhaLivro {
    id: string
    isbn: string
    titulo: string
    autor: string
    ano: number
    genero: string
    sinopse: string
    capa: string
    editora : string
}

interface LinhaExemplar {
    id: string
    livro_id: string
    codigo: string
    status: string
}

/* Mesma interface do RepositorioMemoria, mas lendo do SQLite.
Quem usa o RepositorioAcervo (serviços, controllers) não sabe qual das duas está por trás. */
export class RepositorioSQLite implements RepositorioAcervo {
    constructor(private readonly banco: Banco) {}

    // reconstrói os objetos de domínio a partir das linhas (a validação do construtor continua valendo)
    private static paraLivro(l: LinhaLivro): Livro {
        return new Livro(l.id, l.titulo, l.autor, l.isbn, l.ano, l.genero, l.sinopse, l.capa, l.editora)
    }

    private static paraExemplar(e: LinhaExemplar): Exemplar {
        return new Exemplar(e.id, e.livro_id, e.codigo, e.status as StatusExemplar)
    }

    async registrarAcesso(livroId : string) : Promise<boolean> {
        const resultado = this.banco
            .prepare(
                "UPDATE livros SET acessos = acessos + 1 WHERE id = ?" // acessor = acessor + 1 : incrementa diretamente no banco presenvando o contador existente
            )
            // fornece o valor do parâmetro com segurança
            .run(livroId)
            
        // retorna true quando o livro um livro foi atualizado e false quando o ID não existe
        return resultado.changes > 0
    }

    async listarDestaques(limite : number) : Promise<Livro[]> {
        const linhas = this.banco
            .prepare(
                `SELECT id, isbn, titulo, autor, ano, genero, sinopse, capa, editora
                FROM livros
                WHERE acessos > 0 
                ORDER BY acessos DESC, id ASC
                LIMIT ?`
            )

            .all(limite) as LinhaLivro[]
          
        // transforma as linhas do SQLite em objeto Livro
        return linhas.map(RepositorioSQLite.paraLivro)
    }

    async listarLivros(): Promise<Livro[]> {
        const linhas = this.banco
            .prepare("SELECT id, isbn, titulo, autor, ano, genero, sinopse, capa, editora FROM livros ORDER BY id")
            .all() as LinhaLivro[]
        return linhas.map(RepositorioSQLite.paraLivro)
    }

    async obterLivro(id: string): Promise<Livro | undefined> {
        const linha = this.banco
            .prepare("SELECT id, isbn, titulo, autor, ano, genero, sinopse, capa, editora FROM livros WHERE id = ?")
            .get(id) as LinhaLivro | undefined
        return linha ? RepositorioSQLite.paraLivro(linha) : undefined
    }

    async listarExemplares(livroId: string): Promise<Exemplar[]> {
        const linhas = this.banco
            .prepare("SELECT id, livro_id, codigo, status FROM exemplares WHERE livro_id = ? ORDER BY id")
            .all(livroId) as LinhaExemplar[]
        return linhas.map(RepositorioSQLite.paraExemplar)
    }

    async quantidadeDisponivel(livroId: string): Promise<number> {
        const { total } = this.banco
            .prepare("SELECT COUNT(*) AS total FROM exemplares WHERE livro_id = ? AND status = ?")
            .get(livroId, StatusExemplar.DISPONIVEL) as { total: number }
        return total
    }

    async salvarLivro(livro: Livro): Promise<void> {
        this.banco
            .prepare("INSERT INTO livros (id, isbn, titulo, autor, ano, genero, sinopse, capa, editora) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
            .run(livro.id, livro.isbn, livro.titulo, livro.autor, livro.ano, livro.genero, livro.sinopse, livro.capa, livro.editora)
    }

    async atualizarLivro(livro: Livro): Promise<void> {
        const resultado = this.banco
            .prepare("UPDATE livros SET isbn = ?, titulo = ?, autor = ?, ano = ?, genero = ?, sinopse = ?, capa = ?, editora = ? WHERE id = ?")
            .run(livro.isbn, livro.titulo, livro.autor, livro.ano, livro.genero, livro.sinopse, livro.capa, livro.editora, livro.id)
        
            if (resultado.changes === 0) {
            throw new Error(`Livro ${livro.id} não encontrado.`)
        }
    }

    // os exemplares são removidos junto (ON DELETE CASCADE no esquema)
    async removerLivro(id: string): Promise<void> {
        const resultado = this.banco.prepare("DELETE FROM livros WHERE id = ?").run(id)
        if (resultado.changes === 0) {
            throw new Error(`Livro ${id} não encontrado.`)
        }
    }

    async adicionarExemplar(exemplar: Exemplar): Promise<void> {
        this.banco
            .prepare("INSERT INTO exemplares (id, livro_id, codigo, status) VALUES (?, ?, ?, ?)")
            .run(exemplar.id, exemplar.livroId, exemplar.codigo, exemplar.status)
    }

    async removerExemplar(id: string): Promise<void> {
        const resultado = this.banco.prepare("DELETE FROM exemplares WHERE id = ?").run(id)
        if (resultado.changes === 0) {
            throw new Error(`Exemplar ${id} não encontrado.`)
        }
    }

    async existeTombo(codigo: string): Promise<boolean> {
        const linha = this.banco
            .prepare("SELECT 1 AS existe FROM exemplares WHERE codigo = ? COLLATE NOCASE LIMIT 1")
            .get(codigo.trim())
        return linha !== undefined
    }
}
