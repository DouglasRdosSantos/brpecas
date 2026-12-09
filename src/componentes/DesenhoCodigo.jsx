// Desenhos do QR Code do Pix e do código de barras do boleto (protótipo, Tela 7).
// São SÓ ILUSTRAÇÕES: o pagamento é simulado e o desenho não é lido por um banco de verdade.
// Para o desenho não mudar a cada tela, ele é calculado a partir do próprio código
// (o mesmo código sempre gera o mesmo desenho).

// Transforma o texto num número "embaralhado" (hash simples, só para desenhar)
const numeroDoTexto = (texto) => {
  let numero = 7;
  for (const letra of texto) numero = (numero * 31 + letra.charCodeAt(0)) % 2147483647;
  return numero;
};

const TAMANHO_QR = 25; // 25 x 25 quadradinhos

// Os 3 quadrados grandes dos cantos do QR Code
const ehCanto = (linha, coluna) => {
  const noCanto = (l, c) => l >= 0 && l < 7 && c >= 0 && c < 7;
  return (
    noCanto(linha, coluna) ||
    noCanto(linha, coluna - (TAMANHO_QR - 7)) ||
    noCanto(linha - (TAMANHO_QR - 7), coluna)
  );
};

const pintarCanto = (linha, coluna) => {
  const l = linha % (TAMANHO_QR - 7) === linha ? linha : linha - (TAMANHO_QR - 7);
  const c = coluna % (TAMANHO_QR - 7) === coluna ? coluna : coluna - (TAMANHO_QR - 7);
  const borda = l === 0 || l === 6 || c === 0 || c === 6;
  const miolo = l >= 2 && l <= 4 && c >= 2 && c <= 4;
  return borda || miolo;
};

export const QrCodeIlustrativo = ({ codigo }) => {
  let semente = numeroDoTexto(codigo);
  const quadrados = [];
  for (let linha = 0; linha < TAMANHO_QR; linha++) {
    for (let coluna = 0; coluna < TAMANHO_QR; coluna++) {
      semente = (semente * 1103515245 + 12345) % 2147483648;
      const pintar = ehCanto(linha, coluna) ? pintarCanto(linha, coluna) : (semente >> 16) % 2 === 0; // bit "do meio": o último só alterna 0, 1, 0, 1
      if (pintar) quadrados.push(<rect key={`${linha}-${coluna}`} x={coluna} y={linha} width="1" height="1" />);
    }
  }

  return (
    <svg
      className="qr-code"
      viewBox={`-1 -1 ${TAMANHO_QR + 2} ${TAMANHO_QR + 2}`}
      role="img"
      aria-label="QR Code do Pix (ilustração da simulação)"
    >
      {quadrados}
    </svg>
  );
};

export const CodigoBarrasIlustrativo = ({ linha }) => {
  const digitos = linha.replace(/\D/g, "");
  let x = 0;
  const barras = [];
  [...digitos].forEach((digito, indice) => {
    const largura = (Number(digito) % 3) + 1; // barras finas e grossas
    if (indice % 2 === 0) barras.push(<rect key={indice} x={x} y="0" width={largura} height="40" />);
    x += largura + 1;
  });

  return (
    <svg
      className="codigo-barras"
      viewBox={`0 0 ${x} 40`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Código de barras do boleto (ilustração da simulação)"
    >
      {barras}
    </svg>
  );
};
