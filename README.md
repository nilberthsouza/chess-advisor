# Chess Advisor

Treinador de xadrez no navegador: notação, cálculo, finais clássicos, aberturas, memória e xadrez cego.
Responsivo, sem conta e sem servidor — o progresso fica no seu aparelho.

**Abrir:** https://nilberthsouza.github.io/chess-advisor/

## O que tem

- **Notação:** escrever e executar lances, coordenadas, transcrever partidas.
- **Cálculo:** táticas com a linha inteira, visualização, lances candidatos, trocas.
- **Finais:** 15 posições clássicas para jogar contra o motor.
- **Aberturas:** Caro-Kann, 1.e4, respostas a 1.d4 e Siciliana; linhas para estudar e treinar, armadilhas, temas e quiz.
- **Memória:** reconstruir posições, decorar partidas, sequência de casas.
- **Xadrez cego:** seis níveis, até a partida às cegas contra o motor.

Funciona offline depois da primeira visita e pode ser instalado como app.

## Atalhos

Aperte `?` em qualquer tela para ver a lista. `g` + letra abre uma tela (`g c` = cálculo), os números
trocam de aba, `/` vai ao campo do lance e cada botão mostra a sua tecla. Cada aba e cada final têm
endereço próprio (por exemplo `#/finais/lucena`), que pode ir para os favoritos.

## Desenvolver

```sh
npm install
npm run dev      # servidor local
npm test         # testes de unidade
npm run e2e      # testes no navegador (antes: npx playwright install chromium)
npm run lint
npm run publicar # compila e envia para a branch gh-pages
```

## Licença

[GPL-3.0-or-later](LICENSE).

Puzzles: [banco aberto do Lichess](https://database.lichess.org/) (CC0).
Motor: [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0).
