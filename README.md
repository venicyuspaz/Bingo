# Bingo

## Grupo e formato da jogada

Em **Criar grupo**, informe o nome do administrador e, se quiser, o nome do grupo. O convite e as aprovações continuam valendo nas próximas jogadas.

Em **Configurar jogada**, escolha 60 bolas (4 × 5 como sugestão amadora), 75 bolas (5 × 5, com ou sem centro livre), 80 bolas (4 × 4), 90 bolas (3 × 9, cinco números por linha) ou **Personalizar**. O protótipo permite de 1 a 999 bolas, 1 a 100 números por cartela e 1 a 10 colunas. Ajuste as faixas de numeração. Mudar a gaiola ou o formato substitui as cartelas por cartelas sorteadas compatíveis ao iniciar a jogada. Com o mesmo formato, as cartelas são mantidas e as marcações são zeradas. Cada grupo pode ter várias jogadas e o administrador escolhe as regras de cada uma no painel.

## Jogadas e brindes

Depois de criar o grupo, toque em **Abrir painel**. Escolha uma modalidade e confira a ordem dos objetivos antes de começar.

- **Simples** tem um objetivo, como quatro cantos ou cartela cheia.
- **Sequencial** libera um prêmio por vez, com os extras antes ou depois da cartela cheia.
- **Simultânea** libera todos os objetivos desde a primeira bola.
- **Mista** agrupa objetivos por etapa. Por exemplo, horizontal e vertical valem juntas na primeira etapa. Quando o administrador confirma os dois ganhadores, começa a disputa pela cartela cheia. As bolas sorteadas e as marcas continuam valendo.

Em **Brindes da jogada**, cadastre um brinde por objetivo, inclusive no modo simples. O nome é opcional. Antes da primeira bola, **Editar jogada** permite corrigir os nomes. A próxima jogada mantém as regras como sugestão e começa com os nomes em branco. Os brindes anteriores ficam no histórico. Em **Gritar bingo!**, escolha um dos prêmios disponíveis. Cada prêmio tem um ganhador. O relatório lista também os itens sem ganhador. Em **Nova rodada**, ajuste os objetivos antes de começar.


Ao adicionar um prêmio de linha, **Permitir ganhar em outra linha** vem ligado. Cada horizontal, vertical ou diagonal só vale uma vez por jogador, mesmo entre modalidades sobrepostas. Desligue para limitar cada pessoa a um único prêmio desse tipo por rodada. Cartela cheia, quatro cantos e a combinação de duas linhas seguem independentes. A regra vale para a rodada e a contagem zera na próxima.

[Exemplo de relatório com brindes](https://venicyuspaz.github.io/Bingo/brindes.png)

O convite preenche o código do grupo. O jogador informa o nome e solicita entrada. O administrador aprova ou recusa no painel. O pedido pode ser cancelado pelo jogador. O protótipo exige que o grupo tenha sido criado no mesmo navegador e perfil. Um código desconhecido não abre uma partida.

## Relatórios

No painel do organizador, resolva os pedidos e toque em **Finalizar rodada**. Revise a prévia e confirme para salvar o resumo no navegador. Abra **Histórico de relatórios** para recuperar os registros do grupo. O relatório inclui nomes, quantidade de acertos, vencedores confirmados e números que faltaram no sorteio. Em caso de empate entre combinações, aparece uma das mais próximas. O compartilhamento usa a imagem PNG quando disponível, com alternativas de texto e download.

[Ver um exemplo com jogadores fictícios](https://venicyuspaz.github.io/Bingo/exemplo.png)

## Conferência da rodada

O início mostra apenas **Entrar como jogador** e **Criar grupo**. Quem entra com nome e código recebe uma cartela após aprovação. Quem cria o grupo recebe o convite e abre o painel administrativo. Para retomar um grupo salvo neste navegador, abra **Criar grupo** e expanda **Retomar grupo criado neste navegador**.

Para testar os perfis, abra o convite em outra aba do mesmo navegador. Cada jogador recebe uma cartela sorteada. Em **Neste celular**, use **Adicionar jogador** e informe um nome diferente. O administrador vê com quem a pessoa compartilha o celular e decide cada pedido. Depois da aprovação, toque nos nomes para trocar de cartela. Cada pessoa mantém marcações, pedidos de vitória e resultados próprios. O identificador é aleatório por grupo e perfil de navegador. Não identifica o aparelho físico. O pedido de bingo registra a cartela, as marcações e a posição no sorteio. Confira o pedido na aba do administrador. Os dados ficam locais, sem autenticação de servidor ou sincronização entre aparelhos.

[Experimentar no celular](https://venicyuspaz.github.io/Bingo/) · [Briefing](PROMPT.md)

## Desenvolvimento

Use Node 24, npm ci e npm run dev. Para publicar, atualize docs com o conteúdo de dist e envie a main ao GitHub Pages.

### Testes

Rode `npm run check` para executar testes de regras, validação TypeScript, compilação e E2E com Playwright. É necessário ter o Chrome instalado. Para usar o Edge instalado, defina a variável de ambiente `BINGO_BROWSER` como `msedge`.

- `npm test` verifica geração, cartelas válidas, padrões, ordem de brindes, repetição, conferência e resultados.
- `npm run e2e` usa a compilação de dist. Para testar uma versão publicada, defina `BINGO_URL` com a URL da página. Os contextos de teste são temporários e independentes do perfil pessoal.
- `tests/flows.mjs` exercita pedidos concorrentes, prévia de encerramento, correção de marcações, entradas inválidas, vitórias nos quatro modelos, largura de tela e navegação pelo teclado.
- `tests/mobile.mjs` exercita entrada e aprovação, compartilhamento do celular, uso offline, prêmios, histórico e download.

Os testes usam abas no mesmo contexto para simular participantes e outro contexto para verificar o isolamento dos dados. A emulação de tela e toque não cobre aparelhos físicos nem a sincronização entre aparelhos.

- src/format.ts define os modelos, faixas, objetivos e compatibilidade das cartelas.
- src/game.ts valida cartelas e calcula o progresso.
- src/main.tsx gerencia grupos, jogo e persistência.
- src/cards.ts distribui cartelas diferentes na mesma jogada.
- src/ui/button.tsx adapta o [Button do shadcn/ui](https://ui.shadcn.com/docs/components/button).
- public reúne ícones, manifesto e service worker.




