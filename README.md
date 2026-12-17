# Chess Advisor

Treinador de xadrez no navegador: notação, cálculo, finais clássicos, aberturas, memória e xadrez cego.
Responsivo, sem conta e sem servidor — o progresso fica no seu aparelho.

**Abrir:** https://nilberthsouza.github.io/chess-advisor/

## Estado atual

Fase 0 (fundação): tabuleiro livre, navegação e backup dos dados. Os módulos de treino chegam nas
próximas fases, descritas em [PLANO.md](PLANO.md).

## Desenvolver

```sh
npm install
npm run dev      # servidor local
npm test         # testes de unidade
npm run e2e      # testes no navegador (antes: npx playwright install chromium)
npm run lint
```

## Licença

[GPL-3.0-or-later](LICENSE).
