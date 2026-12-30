# Chess Advisor — convenções

- Interface, documentação e nomes do domínio em pt-BR.
- **Nunca adicionar assistente de IA como autor, coautor ou colaborador**: sem trailers de coautoria,
  sem rodapé de "gerado por" em commits ou PRs, sem convite no repositório. O hook `.githooks/commit-msg`
  verifica isso (`scripts/verificar-autoria.sh`).
- O CI está desativado a pedido: não reativar. Publicar com `npm run publicar`.
- Antes de concluir: `npm run lint`, `npm test`, `npm run e2e`, `npm run build`.
- Todo botão novo ganha `data-atalho` (ver `src/ui/atalhos.tsx`); evitar `a`–`h` em telas com grade.
- Sem backend e sem telemetria. Dados do usuário só no IndexedDB (`src/db/`); mudança de esquema exige
  migração e nova `VERSAO_ESQUEMA`, sem quebrar backups antigos.
- Responsivo: conferir 360, 768 e 1280px. Alvos de toque de pelo menos 44px.
- Retomar por `docs/progresso.md`; decisões em `docs/decisoes/`.
