# Bingo

## Formato do grupo

Em **Criar grupo**, escolha 60 bolas (4 × 5 como sugestão amadora), 75 bolas (5 × 5, com ou sem centro livre), 80 bolas (4 × 4), 90 bolas (3 × 9, cinco números por linha) ou **Personalizar**. O protótipo permite de 1 a 999 bolas, 1 a 100 números por cartela e 1 a 10 colunas. Ajuste as faixas de numeração e escolha a condição de vitória. No modelo de 90 bolas, use uma linha, duas linhas ou cartela cheia. Cada grupo pode ter várias rodadas.

## Brindes

Ao adicionar um prêmio de linha, **Permitir ganhar em outra linha** vem ligado. Cada horizontal, vertical ou diagonal só vale uma vez por jogador, mesmo entre modalidades sobrepostas. Desligue para limitar cada pessoa a um único prêmio desse tipo por rodada. Cartela cheia, quatro cantos e a combinação de duas linhas seguem independentes. A regra vale para a rodada e a contagem zera na próxima.

Escolha **Cadastrar brindes** ao criar o grupo ou **Configurar jogada e brindes** antes do primeiro sorteio. Nomeie o principal de cartela cheia. Para cada extra, cadastre o nome e escolha o padrão. Os objetivos podem abrir juntos, em ordem de cadastro antes do principal ou depois dele. A confirmação libera a próxima etapa e preserva as marcas. A mesma pessoa pode ganhar novamente. Cada item tem um ganhador, definido pelo primeiro pedido válido confirmado pelo organizador.

O link de convite inclui os nomes dos brindes e as regras. Compartilhe apenas informações destinadas aos participantes. Em **Gritar bingo!**, escolha o prêmio. Ao finalizar, o relatório lista também os itens sem ganhador. Em **Nova rodada**, ajuste a lista antes de iniciar.

[Exemplo de relatório com brindes](https://venicyuspaz.github.io/Bingo/brindes.png)

O convite preenche o código do grupo. O jogador informa o nome e solicita entrada. O administrador aprova ou recusa no painel. O pedido pode ser cancelado pelo jogador. O protótipo exige que o grupo tenha sido criado no mesmo navegador e perfil. Um código desconhecido não abre uma partida.

## Relatórios

No painel do organizador, resolva os pedidos e toque em **Finalizar rodada**. Revise a prévia e confirme para salvar o resumo no navegador. Abra **Histórico de relatórios** para recuperar os registros do grupo. O relatório inclui nomes, quantidade de acertos, vencedores confirmados e números que faltaram no sorteio. Em caso de empate entre combinações, aparece uma das mais próximas. O compartilhamento usa a imagem PNG quando disponível, com alternativas de texto e download.

[Ver um exemplo com jogadores fictícios](https://venicyuspaz.github.io/Bingo/exemplo.png)

## Conferência da rodada

O início mostra apenas **Entrar como jogador** e **Criar grupo**. Quem entra com nome e código recebe uma cartela após aprovação. Quem cria o grupo recebe o convite e abre o painel administrativo. Para retomar um grupo salvo neste navegador, abra **Criar grupo** e expanda **Retomar grupo criado neste navegador**.

Para testar os perfis, abra o convite em outra aba do mesmo navegador. Cadastre a cartela antes do primeiro sorteio. O jogador pode usar a foto como referência para digitar os números. O pedido de bingo registra a cartela, as marcações e a posição no sorteio. Confira o pedido na aba do administrador. Os dados ficam locais, sem autenticação de servidor ou sincronização entre aparelhos.

[Experimentar no celular](https://venicyuspaz.github.io/Bingo/) · [Briefing](PROMPT.md)

## Desenvolvimento

Use Node 24, npm ci e npm run dev. Rode npm test para as regras, npm run build para validar TypeScript e gerar dist e npm run mobile para testar a compilação com Chrome e Playwright. Para publicar, atualize docs com o conteúdo de dist e envie a main ao GitHub Pages.

- src/format.ts define os modelos, faixas, objetivos e parâmetros do convite.
- src/game.ts valida cartelas e calcula o progresso.
- src/main.tsx gerencia grupos, jogo e persistência.
- src/CardEditor.tsx permite conferir a foto e cadastrar os números.
- src/ui/button.tsx adapta o [Button do shadcn/ui](https://ui.shadcn.com/docs/components/button).
- public reúne ícones, manifesto e service worker.




