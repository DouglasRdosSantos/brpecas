import CabecalhoPagina from "../componentes/CabecalhoPagina";

// Texto resumido para o projeto. Uma loja de verdade precisa de um texto
// escrito com orientação jurídica.
const Termos = () => {
  return (
    <article className="texto-longo">
      <CabecalhoPagina titulo="Termos de Uso e Política de Privacidade" />

      <h2>Termos de Uso</h2>
      <ul>
        <li>Para criar conta e comprar, é preciso ter 18 anos ou mais (ou ser o responsável pela empresa).</li>
        <li>O cliente pode desistir da compra em até 7 dias após o recebimento (Código de Defesa do Consumidor).</li>
        <li>
          Se você informar o chassi (VIN) correto e nossa equipe confirmar a compatibilidade, a loja paga
          o frete de devolução caso a peça não sirva. Sem chassi, ou com chassi inválido, esse frete fica
          com o comprador.
        </li>
        <li>
          A garantia do fabricante (de 3 a 12 meses) exige a nota fiscal da compra e o comprovante de
          instalação por um profissional qualificado.
        </li>
        <li>Itens de segurança, como amortecedores e discos de freio, são vendidos somente em pares.</li>
      </ul>

      <h2>Política de Privacidade</h2>
      <ul>
        <li>
          Coletamos nome, CPF ou CNPJ, e-mail, celular e data de nascimento para criar a conta, emitir a
          nota fiscal, entregar os pedidos e cumprir a lei.
        </li>
        <li>A senha é guardada de forma cifrada (hash): ninguém da loja consegue lê-la.</li>
        <li>Não guardamos o número completo do cartão nem o código de segurança (CVV).</li>
        <li>Não vendemos seus dados. Eles só são compartilhados com quem participa da compra (pagamento e entrega).</li>
        <li>
          Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados, como garante a Lei
          Geral de Proteção de Dados (LGPD).
        </li>
        <li>A data em que você aceitou estes termos fica registrada na sua conta.</li>
      </ul>
    </article>
  );
};

export default Termos;
