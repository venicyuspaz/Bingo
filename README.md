# Bingo

[Experimentar no celular](https://venicyuspaz.github.io/Bingo/) · [Briefing](PROMPT.md)

Na demonstração, toque em **62** para completar a diagonal. Em **Grupos**, crie uma rodada e copie o convite. Cada participante abre o link, escolhe uma foto e transcreve os números. A imagem permanece na memória do navegador até fechar o editor. As marcações ficam no armazenamento local do navegador por código.

O protótipo aceita qualquer código alfanumérico de seis caracteres. Não há servidor de salas, OCR, verificação de sorteios nem sincronização. O código não é uma senha. Reabra uma vez online antes de testar sem internet.

## Desenvolvimento

Use Node 24, npm ci e npm run dev. Rode npm test para as regras, npm run build para validar TypeScript e gerar dist e npm run mobile para testar a compilação com Chrome e Playwright. Para publicar, atualize docs com o conteúdo de dist e envie a main ao GitHub Pages.

- src/game.ts contém as regras de 75 bolas.
- src/main.tsx gerencia grupos, jogo e persistência.
- src/CardEditor.tsx permite conferir a foto e cadastrar os números.
- src/ui/button.tsx adapta o [Button do shadcn/ui](https://ui.shadcn.com/docs/components/button).
- public reúne ícones, manifesto e service worker.

