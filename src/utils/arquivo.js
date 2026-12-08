// Lê um arquivo escolhido no <input type="file"> e devolve os dados em texto
// ("data:application/pdf;base64,..."), que dá para guardar no IndexedDB.
// Usado nos anexos da garantia (RF15, RN-06): nota fiscal e comprovante de instalação.
export const lerAnexo = (arquivo) =>
  new Promise((resolve, reject) => {
    // FileReader: a forma do navegador de ler o conteúdo de um arquivo do computador
    const leitor = new FileReader();
    leitor.onload = () =>
      resolve({
        nome: arquivo.name,
        tipo: arquivo.type,
        tamanho: arquivo.size,
        dados: leitor.result,
      });
    leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });

// 2400000 vira "2,3 MB"
export const formatarTamanho = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`
    : `${Math.ceil(bytes / 1024)} KB`;
