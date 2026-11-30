import Database from "better-sqlite3"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { SCHEMA_SQL } from "../database/schema"

export type Banco = Database.Database

/* Abre (ou cria) o banco SQLite e garante que as tabelas existam.
Use ":memory:" nos testes para um banco temporário, que some ao fechar. */
export function abrirBanco(caminho: string = ":memory:"): Banco {
    if (caminho !== ":memory:") {
        mkdirSync(dirname(caminho), { recursive: true })
    }

    const banco = new Database(caminho)
    banco.pragma("foreign_keys = ON") // o SQLite só respeita chaves estrangeiras se isso estiver ligado
    banco.exec(SCHEMA_SQL)

    const colunasLivros = banco
        // consulta as colunas da tabela
        .prepare("PRAGMA table_info(livros)")
        .all() as Array<{ name : string}>

    //some: verifica se editora já existe 
    const possuiEditora = colunasLivros.some(coluna => coluna.name === "editora")

    // acrescenta a coluna somente quando necessário, evitando tentar criá-lo novamente a cada inicialiação
    // ALTER TABLE: modifica a tabela existente sem apagar seus registros
    if(!possuiEditora) {
        banco.exec("ALTER TABLE livros ADD COLUMN editora TEXT NOT NULL DEFAULT ''")
    }

    // acrescenta a coluna somente quando ele ainda não existe
    const possuiAcesso = colunasLivros.some(coluna => coluna.name === "acessos")
    if(!possuiAcesso) {
        banco.exec(
          "ALTER TABLE livros ADD COLUMN acessos INTEGER NOT NULL DEFAULT 0 CHECK (acessos >= 0)"   
        )
    }

    return banco
}
