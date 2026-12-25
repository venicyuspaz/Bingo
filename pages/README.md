# Apresentação pública

O GitHub Pages serve a pasta `docs` da branch `main`. A raiz mostra a apresentação, `landing/` leva à raiz e `demo.html` mantém o protótipo anterior no navegador. Convites antigos com o código no fragmento continuam na demonstração.

Para mudar o destino dos botões, edite a origem HTTPS em `docs/destino.js` e publique esse arquivo. Use uma origem sem caminho e sem parâmetros. Quando o túnel expirar, defina `window.bingoServer = "";` para deixar apenas a demonstração disponível até configurar o próximo endereço.

Para atualizar a apresentação, execute `node pages/build.mjs` e `node pages/test.mjs` na raiz do repositório com as dependências instaladas. O build preserva os arquivos da demonstração. Não substitua a pasta inteira por `dist`. Configure `PAGES_URL=https://venicyuspaz.github.io/Bingo/` para conferir os formulários ao vivo sem enviar dados.
