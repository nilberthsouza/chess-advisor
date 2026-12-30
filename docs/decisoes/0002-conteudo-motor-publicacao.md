# 0002 — Conteúdo, motor e publicação

- **Puzzles e nomes de abertura** do Lichess (CC0), gerados por `scripts/gerar-dados.mjs`.
- **Stockfish 19 lite, uma thread**, porque o GitHub Pages não permite isolamento entre origens.
- **Sem tablebase local:** o motor julga os finais. Alguns têm limiar próprio (`finais/lista.ts`).
- **CI desativado a pedido.** A publicação é local (`npm run publicar`), na branch `gh-pages`.
  Rodar antes `npm run lint`, `npm test` e `npm run e2e`.
