// Prepara a foto do usuário (RF04) antes de salvar.
// Uma foto de celular tem vários MB; para o círculo do menu bastam 160 × 160 pixels.
// O <canvas> "desenha" a foto menor e devolve o resultado como texto (data URL),
// que dá para guardar no IndexedDB e na sessão.

export const TAMANHO_MAXIMO_ARQUIVO = 5 * 1024 * 1024; // 5 MB

export const reduzirFoto = (arquivo, tamanho = 160) =>
  new Promise((resolve, reject) => {
    // createObjectURL: um endereço temporário para o navegador abrir o arquivo escolhido
    const endereco = URL.createObjectURL(arquivo);
    const imagem = new Image();

    imagem.onload = () => {
      // Corta um quadrado do meio da foto (foto deitada ou em pé fica centralizada)
      const lado = Math.min(imagem.width, imagem.height);
      const canvas = document.createElement("canvas");
      canvas.width = tamanho;
      canvas.height = tamanho;

      const contexto = canvas.getContext("2d");
      contexto.fillStyle = "#ffffff"; // fundo branco: PNG transparente não fica preto no JPEG
      contexto.fillRect(0, 0, tamanho, tamanho);
      contexto.drawImage(
        imagem,
        (imagem.width - lado) / 2, // de onde começa o corte (x)
        (imagem.height - lado) / 2, // de onde começa o corte (y)
        lado,
        lado,
        0,
        0,
        tamanho,
        tamanho
      );

      URL.revokeObjectURL(endereco); // libera a memória do endereço temporário
      resolve(canvas.toDataURL("image/jpeg", 0.85)); // 0.85 = qualidade do JPEG
    };

    imagem.onerror = () => {
      URL.revokeObjectURL(endereco);
      reject(new Error("Não foi possível abrir a imagem."));
    };

    imagem.src = endereco;
  });
