/* Prepara a capa escolhida no cadastro: reduz a imagem e devolve um texto (data URL JPEG)
que a API guarda no próprio livro. Assim não é preciso copiar arquivos para o projeto. */

const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
const TAMANHO_MAXIMO_ARQUIVO = 10 * 1024 * 1024; // 10 MB (antes de reduzir)
const LARGURA_MAXIMA = 320;
const ALTURA_MAXIMA = 480; // proporção de capa de livro (2:3)
const LIMITE_TEXTO = 150_000; // a API aceita até 200 mil caracteres

export async function prepararCapa(arquivo: File): Promise<string> {
  if (!TIPOS_ACEITOS.includes(arquivo.type)) {
    throw new Error("Use uma imagem JPG, PNG ou WebP.");
  }
  if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
    throw new Error("A imagem é muito grande (máximo de 10 MB).");
  }

  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo);
  } catch {
    throw new Error("Não foi possível ler essa imagem. Tente outro arquivo.");
  }

  const escala = Math.min(1, LARGURA_MAXIMA / imagem.width, ALTURA_MAXIMA / imagem.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(imagem.width * escala));
  canvas.height = Math.max(1, Math.round(imagem.height * escala));

  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("Seu navegador não conseguiu preparar a imagem.");

  contexto.fillStyle = "#ffffff"; // PNG com fundo transparente vira fundo branco no JPEG
  contexto.fillRect(0, 0, canvas.width, canvas.height);
  contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  imagem.close();

  // baixa a qualidade até caber no limite
  for (const qualidade of [0.85, 0.7, 0.55, 0.4]) {
    const texto = canvas.toDataURL("image/jpeg", qualidade);
    if (texto.length <= LIMITE_TEXTO) return texto;
  }
  throw new Error("Não foi possível reduzir essa imagem o bastante. Tente outra.");
}
