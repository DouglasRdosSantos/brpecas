// Busca as peças no "fornecedor": uma API externa mockada no mockapi.io.
// Não existe API de peças pública e gratuita, então ela faz o papel de catálogo do fornecedor.
// O banco da loja continua sendo o IndexedDB (database/db.js): esta função só busca e
// arruma os dados. Quem grava no banco é o db.js.
//
// A URL fica no arquivo .env da raiz do projeto (não vai no código):
//   VITE_API_PECAS_URL=https://<id-do-projeto>.mockapi.io/api/v1/pecas

export const URL_API = import.meta.env.VITE_API_PECAS_URL;

// Converte para número. Vazio, null ou texto que não é número viram null.
const paraNumero = (valor) => {
  if (valor === null || valor === undefined || valor === "") return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
};

// O mockapi.io devolve o id como texto ("1") e pode trazer campos a mais (ex.: createdAt).
// Aqui a peça fica EXATAMENTE no formato que o banco usa (o mesmo do dados/pecasExemplo.js).
export const arrumarPeca = (peca) => ({
  id: paraNumero(peca.id),
  codigo: String(peca.codigo ?? "").trim(),
  nome: String(peca.nome ?? "").trim(),
  descricao: String(peca.descricao ?? "").trim(),
  preco: paraNumero(peca.preco),
  estoque: paraNumero(peca.estoque),
  categoria: peca.categoria ?? "",
  marca: peca.marca ?? "",
  foto: peca.foto ?? "",
  lado: peca.lado || null, // "" vira null (peça sem lado)
  par_lado_id: paraNumero(peca.par_lado_id),
  item_seguranca: peca.item_seguranca === true || peca.item_seguranca === "true",
  garantia_meses: paraNumero(peca.garantia_meses),
  compatibilidades: Array.isArray(peca.compatibilidades)
    ? peca.compatibilidades.map((c) => ({
        montadora: c.montadora ?? "",
        modelo: c.modelo ?? "",
        ano_inicio: paraNumero(c.ano_inicio),
        ano_fim: paraNumero(c.ano_fim),
      }))
    : [],
});

// Devolve a lista de peças do fornecedor, já no formato do banco.
// Devolve null se não der para usar a API: URL não configurada, sem internet, API fora do ar
// ou resposta estranha. Nesse caso, quem chamou usa as peças de exemplo (dados/pecasExemplo.js).
export const buscarPecasFornecedor = async () => {
  if (!URL_API) {
    console.warn("API de peças: VITE_API_PECAS_URL não configurada no .env. Usando as peças de exemplo.");
    return null;
  }

  try {
    // Desiste depois de 8 segundos, para a loja não ficar esperando para sempre
    const resposta = await fetch(URL_API, { signal: AbortSignal.timeout(8000) });
    if (!resposta.ok) throw new Error(`a API respondeu ${resposta.status}`);

    const dados = await resposta.json();
    if (!Array.isArray(dados)) throw new Error("a resposta não é uma lista de peças");

    return dados.map(arrumarPeca);
  } catch (erro) {
    console.warn(`API de peças indisponível (${erro.message}). Usando as peças de exemplo.`);
    return null;
  }
};
