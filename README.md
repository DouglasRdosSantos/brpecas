# BR Peças

E-commerce de auto peças em que a compatibilidade com o veículo é confirmada pelo chassi.
Projeto do curso técnico em Desenvolvimento de Sistemas (SENAI).

**Site no ar:** https://brpecas.vercel.app

**Equipe:** Douglas Ribeiro dos Santos e Gustavo Machado

**Tecnologias:** React 19, Vite, React Router e IndexedDB (banco NoSQL do navegador, usado pela biblioteca [idb](https://github.com/jakearchibald/idb)).

---

## Como rodar

**Pré-requisito:** Node.js 20.19 ou mais novo (confira com `node -v`).

```bash
npm install      # instala as dependências (só na primeira vez)
npm run dev      # abre a loja em http://localhost:5173
```

Outros comandos:

| Comando | Para que serve |
| --- | --- |
| `npm run build` | Gera a versão final na pasta `dist/` |
| `npm run preview` | Abre a versão gerada pelo build |
| `npm run lint` | Confere o código com o ESLint |

Não precisa instalar banco nem servidor. Na primeira vez que a loja abre, o próprio navegador cria o banco (IndexedDB) e grava as peças, os cupons e os administradores de exemplo.

**Para começar do zero:** DevTools (F12) → Application → Storage → *Clear site data*.

### Catálogo do fornecedor (API)

As peças iniciais vêm de uma API externa mockada no mockapi.io (`src/services/apiPecas.js`). A URL fica num arquivo `.env` na raiz do projeto, que não vai para o GitHub:

```bash
VITE_API_PECAS_URL=https://<id-do-projeto>.mockapi.io/api/v1/pecas
```

Sem o `.env`, a loja funciona do mesmo jeito, mas com as peças de exemplo (`src/dados/pecasExemplo.js`).

### Publicação (Vercel)

O site em https://brpecas.vercel.app é publicado pela Vercel, ligada a este repositório: **cada merge no `main` gera uma versão nova sozinho**, e cada pull request ganha um link de prévia.

- A variável `VITE_API_PECAS_URL` fica em *Settings → Environment Variables* do projeto na Vercel. Ela entra no site **na hora do build**: depois de mudar, é preciso fazer *Redeploy*.
- O `vercel.json` manda todos os endereços para o `index.html`. Sem ele, recarregar a página em `/catalogo` ou `/pedidos/1` daria 404.

---

## Como testar

### Contas

| Perfil | Login | Senha |
| --- | --- | --- |
| Administrador | `admin` ou `admin@brpecas.local` | `BRPecas@Admin2026` |
| Administrador (suporte) | `suporte` ou `suporte@brpecas.local` | `BRPecas@Suporte2026` |
| Cliente | crie em **Cadastrar** | a que você escolher |

O login do administrador fica em `/admin/entrar` e tem duas etapas: o código de 6 números chega na **caixa de e-mails simulada**, em `/emails`. Lá também aparecem o link de confirmação do cadastro, o de troca de senha e o de desbloqueio.

**Para testar o bloqueio (RNF03):** erre a senha do `suporte` 5 vezes seguidas. Depois:
- entre como `admin` e vá em **Painel → Administradores → Desbloquear**; ou
- use o link de desbloqueio que chegou em `/emails`.

### Cartões de teste (gateway simulado)

Use qualquer nome, uma validade futura e qualquer CVV.

| Número | Resultado |
| --- | --- |
| `4111 1111 1111 1111` | Aprovado (Visa) |
| `5555 5555 5555 4444` | Aprovado (Mastercard) |
| `4000 0000 0000 0002` | Recusado pelo banco |
| `4000 0000 0000 0119` | Falha de comunicação |

O Pix e o boleto têm os botões **Simular Pix pago (teste)** e **Simular boleto pago (teste)**.

### Cupons de exemplo

| Código | O que é |
| --- | --- |
| `BEMVINDO10` | Cupom de 10% |
| `FREIO50` | Cupom de R$ 50,00 (limite de 5 usos) |
| `VALE-100` | Vale-presente de R$ 100,00 (uso único) |
| `NATAL2025` | Cupom vencido (para ver a mensagem de recusa) |

### Andamento do pedido

O pedido só anda pelo painel do administrador: Pago → Em separação → Enviado → Entregue. A devolução (RF15) só pode ser pedida em pedido **Entregue**.

---

## App instalável e offline (PWA)

A loja é um **PWA** (*Progressive Web App*): pode ser instalada no computador ou no celular como um app e abre mesmo **sem internet**. Quem faz isso é o plugin [vite-plugin-pwa](https://vite-pwa-org.netlify.app/), configurado no `vite.config.js`.

**Como funciona:**
- No build, o plugin gera um **service worker** (`sw.js`). É um programa que o navegador instala junto com a loja e que guarda no cache os arquivos dela: página, JavaScript, CSS, banners e ícones.
- Sem internet, o service worker entrega esses arquivos do cache. Os dados (peças, carrinho, pedidos) já ficam no IndexedDB, então a loja funciona normalmente.
- As **fotos das peças** vêm de outro site (`placehold.co`). Cada foto vista com internet fica guardada. Uma foto nunca vista mostra a imagem "Foto indisponível" (`public/sem-foto.svg`) no lugar da imagem quebrada.

**Como testar** (o service worker só existe no build, não no `npm run dev`):

```bash
npm run build
npm run preview    # abre em http://localhost:4173
```

1. Abra a loja e navegue um pouco, com internet.
2. DevTools (F12) → **Application** → **Service workers**: o `sw.js` aparece como *activated*.
3. Na aba **Network**, troque *No throttling* por **Offline** e recarregue: a loja continua funcionando.
4. Para instalar, use o ícone de instalar na barra de endereço do Chrome ou do Edge.

**O que precisa de internet:** a busca do endereço pelo CEP (ViaCEP), mas sem ela dá para preencher o endereço à mão; e o vídeo do carrossel, que sem internet mostra só a capa.

**Ícones:** o desenho fica em `public/icone.svg`. Os PNGs (`pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`) e o `favicon.ico` foram gerados a partir dele com o [@vite-pwa/assets-generator](https://vite-pwa-org.netlify.app/assets-generator/) (preset `minimal-2023`, com fundo azul-marinho `#0a2540` no ícone maskable e no da Apple). Se o desenho mudar, é preciso gerar os PNGs de novo.

---

## Organização do código

```
src/
├── pages/       Páginas (uma por rota)
├── componentes/ Pedaços de tela reutilizáveis (com "e", no padrão do consumoAPI)
├── hooks/       useFetch e useOnline (copiados do consumoAPI, sem mudança), useCarregar e usePecasAtivas
├── context/     Sessão (login) e carrinho, compartilhados por toda a loja
├── database/    Acesso ao IndexedDB. Faz o papel do "servidor": confere as regras de novo
├── utils/       Regras de negócio em funções puras (sem React), usadas pelas telas e pelo banco
├── services/    Leitura da API externa de peças (catálogo do fornecedor, mockapi.io)
└── dados/       Dados de exemplo gravados na primeira vez (peças, cupons, admins, banners)
```

**Como as páginas leem o banco?** Pelo hook `useCarregar` (`hooks/useCarregar.js`): ele busca os dados quando a página abre e cuida do "carregando", da mensagem de erro e de ignorar uma resposta antiga (quando o id da URL muda no meio da busca). O `useFetch` faz o mesmo para uma URL da internet.

**Por que as regras ficam em `utils/` e são conferidas duas vezes?** A tela confere para mostrar o erro na hora. O `database/` confere de novo porque a tela pode ser enganada: o carrinho e a sessão ficam no navegador. É o mesmo cuidado que um servidor de verdade teria.

---

## Requisitos atendidos

| Requisito | Onde está |
| --- | --- |
| RF01 Cadastro de cliente | `pages/Cadastro.jsx`, `database/usuarios.js`, `utils/validacoes.js` |
| RF02 Login do cliente e recuperação de senha | `pages/Entrar.jsx`, `pages/EsqueciSenha.jsx`, `pages/RedefinirSenha.jsx` |
| RF03 Login do administrador | `pages/AdminEntrar.jsx`, `database/usuarios.js` |
| RF04 Página inicial | `pages/Inicio.jsx`, `componentes/Carrossel.jsx`, `componentes/CampoBusca.jsx`, `componentes/Menu.jsx`, `componentes/MenuConta.jsx` |
| RF05 Catálogo e busca | `pages/Catalogo.jsx`, `componentes/Filtros.jsx`, `utils/filtrarPecas.js`, `pages/PecaDetalhe.jsx` |
| RF06 Carrinho | `context/CarrinhoProvider.jsx`, `pages/Carrinho.jsx`, `utils/regrasCarrinho.js` |
| RF07 Checkout | `pages/Checkout.jsx`, `database/pedidos.js`, `utils/frete.js` |
| RF08 Formas de pagamento | `componentes/PagamentoPedido.jsx`, `database/pagamentos.js`, `utils/gatewaySimulado.js` |
| RF09 Cupons e vales-presente | `pages/Checkout.jsx`, `database/cupons.js`, `utils/cupons.js` |
| RF10 Cartões salvos | `pages/MeusCartoes.jsx`, `database/cartoes.js` |
| RF11 Acompanhamento de pedidos | `pages/MeusPedidos.jsx`, `pages/PedidoPage.jsx` |
| RF12 Gestão de produtos e estoque | `pages/GerenciarPecas.jsx`, `componentes/FormPeca.jsx`, `database/db.js` |
| RF13 Gestão de pedidos | `pages/GerenciarPedidos.jsx`, `pages/AdminPedido.jsx`, `database/gestaoPedidos.js` |
| RF14 Gestão de cupons | `pages/GerenciarCupons.jsx`, `componentes/FormCupom.jsx` |
| RF15 Devolução e garantia | `componentes/DevolucaoPedido.jsx`, `pages/GerenciarDevolucoes.jsx`, `database/devolucoes.js` |

| Regra de negócio | Onde está |
| --- | --- |
| RN-01 Maioridade | `utils/validacoes.js` (`validarCadastro`), conferida na tela e em `database/usuarios.js` |
| RN-02 CPF/CNPJ conferido de novo na primeira compra | `database/pedidos.js` |
| RN-03 Itens de segurança vendidos em pares | `utils/regrasCarrinho.js`, `database/pedidos.js` |
| RN-04 Chassi decide quem paga o frete de devolução | `pages/Checkout.jsx`, `database/gestaoPedidos.js`, `utils/devolucoes.js` |
| RN-05 Aviso da peça do lado oposto | `componentes/AvisoLadoOposto.jsx`, `database/db.js` (par nos dois sentidos) |
| RN-06 Garantia exige nota fiscal e comprovante de instalação | `utils/devolucoes.js`, `database/devolucoes.js` |

| Requisito não funcional | Como foi atendido |
| --- | --- |
| RNF01 Senha forte e com hash | PBKDF2 com 600 mil repetições (`utils/senha.js`); 8 caracteres para cliente e 12 para admin |
| RNF02 Duas etapas no login do admin | Código de 6 números por e-mail, válido por 5 minutos |
| RNF03 Bloqueio e inatividade | Bloqueio após 5 erros, desbloqueio por e-mail ou por outro admin; sessão do admin encerrada após 30 minutos parado |
| RNF04 Cartão e LGPD | Só o token do gateway, a bandeira e os 4 últimos números; aceite dos termos registrado no cadastro |
| RNF08 Falha no pagamento | O pedido continua pendente, os dados ficam preenchidos e o clique duplo é bloqueado |
| RNF09 Responsivo | De 320 px a 2560 px, sem rolagem horizontal |
| PWA (instalável e offline) | `vite.config.js`, `public/icone.svg`, `componentes/FotoPeca.jsx` |
| RNF10 Acessibilidade | Textos alternativos, teclado, foco visível, avisos para leitor de tela e contraste AA |
| RNF11 Carrinho sincronizado | Uma mudança feita numa aba aparece na hora nas outras abas do mesmo navegador (`BroadcastChannel` em `context/CarrinhoProvider.jsx`); o carrinho do cliente fica salvo na conta |

---

## Por que NoSQL

O IndexedDB guarda **documentos** (objetos JavaScript), e não linhas de tabelas. Cada peça é um documento completo:

```js
{
  id: 5, codigo: "FRL-5001-E", nome: "Farol esquerdo", preco: 459.9, estoque: 4,
  categoria: "Iluminação", marca: "Arteb", lado: "esquerdo",
  par_lado_id: 6,                       // referência: o id do farol direito
  item_seguranca: false, garantia_meses: 3,
  compatibilidades: [                   // lista embutida no próprio documento
    { montadora: "Fiat", modelo: "Strada", ano_inicio: 2021, ano_fim: 2024 }
  ]
}
```

- **Embutido:** as compatibilidades, os itens de um pedido e os endereços e cartões do cliente vêm juntos com o documento, porque são sempre lidos junto com ele.
- **Referenciado:** o par de lado (`par_lado_id`) aponta para outro documento, porque cada peça do par tem estoque e preço próprios.
- **Cópia no pedido:** o pedido guarda o nome e o preço da peça do momento da compra. Se a loja mudar o preço depois, o pedido antigo não muda.

---

## Limitações conhecidas

Este projeto não tem servidor: tudo roda no navegador. Por isso:

- **Segurança:** o banco, a sessão e o carrinho ficam no navegador. Quem abrir o DevTools consegue mexer neles, inclusive "virar" administrador. O `database/` confere as regras de novo, mas num sistema real isso seria feito pelo servidor.
- **E-mails simulados:** a página `/emails` mostra todos os e-mails enviados pelo sistema, inclusive o código da segunda etapa do admin. Ela existe só para dar para testar sem um servidor de e-mail.
- **Pagamento simulado:** nenhum pagamento é real. O gateway (`utils/gatewaySimulado.js`) decide o resultado pelos cartões de teste.
- **Cada navegador tem o seu banco:** os dados não passam de um computador para outro. Por isso o RNF11 (carrinho igual em qualquer dispositivo) só é atendido dentro do mesmo navegador (entre as abas abertas dele).
- **Desempenho e disponibilidade:** o RNF05, o RNF06 e o RNF07 (500 usuários simultâneos, 99,9% no ar) dependem de servidor e não podem ser medidos aqui.
