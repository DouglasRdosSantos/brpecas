// Busca, filtros e ordenação do catálogo (RF05).
// Funções "puras": recebem a lista de peças e devolvem uma lista nova.

// Deixa o texto em minúsculas e sem acentos: "Lâmpada" vira "lampada".
// normalize("NFD") separa a letra do acento ("â" vira "a" + "^")
// e o replace apaga os acentos que ficaram soltos.
export const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

// Nota de relevância da peça para o texto buscado (0 = não combina).
// Quanto mais importante o campo onde o texto aparece, maior a nota.
export const pontuarBusca = (peca, busca) => {
  const termo = normalizar(busca);
  if (termo === "") return 1; // sem busca, todas as peças combinam

  const nome = normalizar(peca.nome);
  let nota = 0;

  if (normalizar(peca.codigo) === termo) nota += 100; // código exato (ex.: AMT-1020)
  else if (normalizar(peca.codigo).includes(termo)) nota += 40;

  if (nome.startsWith(termo)) nota += 50;
  else if (nome.includes(termo)) nota += 30;

  if (normalizar(peca.marca).includes(termo)) nota += 10;
  if (normalizar(peca.descricao).includes(termo)) nota += 5;

  return nota;
};

// A peça serve no veículo escolhido? Precisa de UMA linha de compatibilidade
// que bata montadora, modelo e ano ao mesmo tempo. Filtro vazio = não filtra.
export const combinaVeiculo = (peca, { montadora, modelo, ano }) => {
  if (!montadora && !modelo && !ano) return true;

  return (peca.compatibilidades ?? []).some((compat) => {
    const montadoraOk = !montadora || compat.montadora === montadora;
    const modeloOk = !modelo || compat.modelo === modelo;
    const anoOk = !ano || (Number(ano) >= compat.ano_inicio && Number(ano) <= compat.ano_fim);
    return montadoraOk && modeloOk && anoOk;
  });
};

// Categoria e marca são caixas de marcar (pode escolher várias, como no protótipo).
// No endereço elas ficam separadas por vírgula: ?marca=Bosch,Cobreq
export const separarLista = (texto) => (texto ? String(texto).split(",").filter(Boolean) : []);

// A peça está entre as opções marcadas? Nenhuma marcada = não filtra.
const estaNaLista = (valor, texto) => {
  const lista = separarLista(texto);
  return lista.length === 0 || lista.includes(valor);
};

// Aplica a busca e todos os filtros. Devolve as peças com a nota da busca,
// para a ordenação por relevância usar depois.
export const filtrarPecas = (pecas, busca, filtros) => {
  return pecas
    .map((peca) => ({ peca, nota: pontuarBusca(peca, busca) }))
    .filter(({ peca, nota }) => {
      const buscaOk = nota > 0;
      const categoriaOk = estaNaLista(peca.categoria, filtros.categoria);
      const marcaOk = estaNaLista(peca.marca, filtros.marca);
      const minimoOk = !filtros.precoMin || peca.preco >= Number(filtros.precoMin);
      const maximoOk = !filtros.precoMax || peca.preco <= Number(filtros.precoMax);

      return (
        buscaOk && categoriaOk && marcaOk && minimoOk && maximoOk && combinaVeiculo(peca, filtros)
      );
    });
};

export const ORDENACOES = {
  relevancia: "Relevância",
  "menor-preco": "Menor preço",
  "maior-preco": "Maior preço",
  nome: "Nome (A a Z)",
};

// Ordena o resultado do filtrarPecas e devolve só as peças.
// Relevância: maior nota da busca primeiro; no empate, peças com estoque
// antes das esgotadas; depois, ordem alfabética.
export const ordenarPecas = (resultado, ordem) => {
  const porNome = (a, b) => a.peca.nome.localeCompare(b.peca.nome, "pt-BR");
  const comparadores = {
    "menor-preco": (a, b) => a.peca.preco - b.peca.preco || porNome(a, b),
    "maior-preco": (a, b) => b.peca.preco - a.peca.preco || porNome(a, b),
    nome: porNome,
    relevancia: (a, b) =>
      b.nota - a.nota ||
      Number(b.peca.estoque > 0) - Number(a.peca.estoque > 0) ||
      porNome(a, b),
  };
  const comparar = comparadores[ordem] ?? comparadores.relevancia;

  // [...resultado] faz uma cópia: o sort mudaria a lista original
  return [...resultado].sort(comparar).map(({ peca }) => peca);
};

// Listas sem repetição para os selects de filtro, em ordem alfabética.
// O filter(Boolean) tira valores vazios (ex.: um veículo cadastrado sem modelo).
const unicos = (valores) =>
  [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));

// Quantas peças cada opção teria (o número entre parênteses do protótipo).
// Conta com a busca e os OUTROS filtros aplicados, ignorando o próprio campo:
// assim, marcar "Bosch" não zera a contagem das outras marcas.
export const contarPor = (pecas, busca, filtros, campo) => {
  const semEsteCampo = { ...filtros, [campo]: "" };
  const contagem = {};
  filtrarPecas(pecas, busca, semEsteCampo).forEach(({ peca }) => {
    contagem[peca[campo]] = (contagem[peca[campo]] ?? 0) + 1;
  });
  return contagem;
};

export const listarMarcas = (pecas) => unicos(pecas.map((peca) => peca.marca));

export const listarMontadoras = (pecas) =>
  unicos(pecas.flatMap((peca) => (peca.compatibilidades ?? []).map((c) => c.montadora)));

// Só os modelos da montadora escolhida (sem montadora, todos os modelos)
export const listarModelos = (pecas, montadora) =>
  unicos(
    pecas.flatMap((peca) =>
      (peca.compatibilidades ?? [])
        .filter((c) => !montadora || c.montadora === montadora)
        .map((c) => c.modelo)
    )
  );

// RF04: autocompletar. Usa a mesma nota de relevância da busca (pontuarBusca)
// e devolve as peças que mais combinam com o texto digitado (no máximo "maximo").
// Fica aqui porque o Inicio e o Catalogo usam o mesmo campo de busca.
export const sugerirPecas = (pecas, texto, maximo = 6) =>
  pecas
    .map((peca) => ({ peca, nota: pontuarBusca(peca, texto) }))
    .filter((item) => item.nota > 0)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, maximo)
    .map((item) => item.peca);
