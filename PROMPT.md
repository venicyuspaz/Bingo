# Bingo presencial • briefing de produto

Crie uma PWA em português do Brasil para quem joga bingo presencial com gaiola e bolinhas físicas. O organizador cria um grupo e compartilha um código ou link. O jogador abre o convite pelo celular, fotografa a cartela recebida, confere os números e acompanha o sorteio marcando cada número com um toque.

## Primeira validação

Use React, TypeScript e shadcn/ui. Priorize uma mão, alto contraste, números grandes, confirmação visual imediata e animações curtas que respeitem a preferência por movimento reduzido. Mantenha à esquerda um gráfico vertical com o percentual da cartela. Acima, mostre quantos números faltam para a linha mais próxima. Celebre linhas, colunas, diagonais e a cartela cheia. O organizador confirma o resultado presencialmente.

Como hipótese, use 75 bolas com grade 5 × 5 e centro livre. Permita corrigir toques, desfazer a última marca, limpar com confirmação e retomar o jogo após recarregar. Na primeira versão estática, use a foto local como referência para digitação e identifique rodadas por código compartilhado. Explique os limites antes de entrar. Inclua demonstração sem cadastro.

## Após validar com jogadores

Confirme o formato das cartelas reais e as regras de vitória. Avalie reconhecimento automático no dispositivo com revisão de campos incertos, correção manual e descarte da foto. Para salas reais, valide códigos no servidor, defina permissões e sincronize somente o necessário. Preserve a marcação local quando a internet falhar.

## Critérios para o teste presencial

O jogador consegue entrar sem ajuda, reproduzir a cartela sem erros, acompanhar o ritmo da chamada, perceber a aproximação da vitória, corrigir uma marca e retomar a partida após bloquear o celular? Observe onde ele hesita e registre o tempo de cadastro.
