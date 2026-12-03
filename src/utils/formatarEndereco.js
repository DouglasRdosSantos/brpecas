import { formatarCEP } from "./validacoes";

// Endereço em uma linha: "Rua X, 100 - Apto 2 · Centro · São Paulo/SP · CEP 01001-000"
export const formatarEndereco = (e) =>
  `${e.logradouro}, ${e.numero}${e.complemento ? ` - ${e.complemento}` : ""} · ${e.bairro} · ` +
  `${e.cidade}/${e.uf} · CEP ${formatarCEP(e.cep)}`;
