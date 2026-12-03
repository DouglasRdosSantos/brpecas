// Validações do cadastro (RF01, RN-01, RN-02, RNF01).
// Funções "puras": recebem um valor e respondem true/false (ou uma lista de regras).

// Tira tudo que não é número: "123.456.789-09" vira "12345678909"
export const somenteDigitos = (texto) => String(texto ?? "").replace(/\D/g, "");

// CNPJ pode ter letras (CNPJ alfanumérico, em uso desde julho de 2026).
// Tira pontos, barra e traço e deixa as letras em maiúsculas.
export const limparDocumento = (texto) =>
  String(texto ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");

// ---------- CPF ----------
// Os 2 últimos números (dígitos verificadores) são calculados a partir dos 9 primeiros.
// Se a conta não bate, o CPF foi digitado errado ou é inventado.
export const validarCPF = (cpf) => {
  const numeros = somenteDigitos(cpf);
  // 11 números, e não todos iguais (111.111.111-11 passa na conta, mas não existe)
  if (numeros.length !== 11 || /^(\d)\1{10}$/.test(numeros)) return false;

  const calcularDigito = (base) => {
    let soma = 0;
    // Pesos de 10 até 2 (primeiro dígito) ou de 11 até 2 (segundo dígito)
    for (let i = 0; i < base.length; i++) {
      soma += Number(base[i]) * (base.length + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  return (
    calcularDigito(numeros.slice(0, 9)) === Number(numeros[9]) &&
    calcularDigito(numeros.slice(0, 10)) === Number(numeros[10])
  );
};

// ---------- CNPJ (numérico ou alfanumérico) ----------
// 12 primeiros caracteres: números ou letras. 2 últimos: dígitos verificadores.
// Cada caractere vale (código ASCII − 48): "0" a "9" valem 0 a 9, "A" vale 17, "B" 18...
// Para um CNPJ só de números, a conta é exatamente a antiga.
export const validarCNPJ = (cnpj) => {
  const valor = limparDocumento(cnpj);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(valor) || /^(\d)\1{13}$/.test(valor)) return false;

  const calcularDigito = (base) => {
    let soma = 0;
    let peso = 2;
    // Da direita para a esquerda, com pesos 2, 3, 4... 9 e volta para 2
    for (let i = base.length - 1; i >= 0; i--) {
      soma += (base.charCodeAt(i) - 48) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const digito1 = calcularDigito(valor.slice(0, 12));
  const digito2 = calcularDigito(valor.slice(0, 12) + digito1);
  return digito1 === Number(valor[12]) && digito2 === Number(valor[13]);
};

// ---------- E-mail ----------
// Confere só o formato: algo@algo.algo (sem espaços)
export const validarEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email).trim());

// ---------- Celular com DDD ----------
// 11 números: DDD (2, sem zero) + 9 + 8 números. Ex.: (11) 98765-4321
export const validarCelular = (celular) => /^[1-9]{2}9\d{8}$/.test(somenteDigitos(celular));

// ---------- Idade (RN-01) ----------
// dataISO no formato do <input type="date">: "2000-05-31"
export const calcularIdade = (dataISO, hoje = new Date()) => {
  const [ano, mes, dia] = String(dataISO).split("-").map(Number);
  if (!ano || !mes || !dia) return NaN;

  let idade = hoje.getFullYear() - ano;
  // Ainda não fez aniversário este ano? Tira 1.
  const mesAtual = hoje.getMonth() + 1; // getMonth() começa em 0 (janeiro)
  if (mesAtual < mes || (mesAtual === mes && hoje.getDate() < dia)) idade--;
  return idade;
};

// ---------- Senha forte (RNF01) ----------
// Devolve a lista de regras, cada uma dizendo se a senha já cumpre.
// minimo: 8 para cliente, 12 para administrador.
export const regrasSenha = (senha, minimo = 8) => [
  { texto: `Pelo menos ${minimo} caracteres`, ok: senha.length >= minimo },
  { texto: "Uma letra maiúscula", ok: /[A-Z]/.test(senha) },
  { texto: "Uma letra minúscula", ok: /[a-z]/.test(senha) },
  { texto: "Um número", ok: /\d/.test(senha) },
  { texto: "Um caractere especial (ex.: ! @ # $ %)", ok: /[^A-Za-z0-9]/.test(senha) },
];

export const senhaForte = (senha, minimo = 8) => regrasSenha(senha, minimo).every((r) => r.ok);

export const TAMANHO_MINIMO_SENHA = { cliente: 8, admin: 12 };

// ---------- Endereço (RF07) ----------
export const validarCEP = (cep) => somenteDigitos(cep).length === 8;

export const formatarCEP = (cep) => somenteDigitos(cep).replace(/^(\d{5})(\d{3})$/, "$1-$2");

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

// ---------- Chassi / VIN (RN-04) ----------
// 17 caracteres: letras e números, SEM as letras I, O e Q
// (elas não são usadas para não confundir com 1 e 0).
export const limparChassi = (chassi) =>
  String(chassi ?? "")
    .toUpperCase()
    .replace(/\s/g, "");

export const validarChassi = (chassi) => /^[A-HJ-NPR-Z0-9]{17}$/.test(limparChassi(chassi));
