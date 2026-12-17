# Plano de implementação — Chess Advisor

App web responsivo (celular, tablet, desktop), 100% no navegador, sem backend e sem conta. O progresso fica salvo localmente. O repositório será público no GitHub.

## 1. Regras do projeto

- O repositório é público no GitHub, com licença GPL-3.0 e README em português.
- **Claude nunca entra como colaborador.** Isso vale para:
  - trailers `Co-Authored-By` nos commits;
  - rodapés de PR do tipo "Generated with Claude";
  - convite de colaborador no repositório.
  O autor de todos os commits é o próprio usuário. Um hook `commit-msg` em `.githooks/` rejeita qualquer menção a "Claude" ou "Co-Authored-By". Um check no CI faz a mesma verificação.
- Mobile-first e responsivo. Layouts testados em 360px, 768px e 1280px.
- Funciona offline (PWA) e não envia nenhum dado para fora.
- Acessível: tudo operável por teclado e leitores de tela, com contraste adequado. Isso importa especialmente no treino cego.

## 2. Stack

| Camada | Escolha | Motivo |
|---|---|---|
| Build | Vite + TypeScript | Simples, rápido, fácil de publicar no Pages |
| UI | React (ou Preact) + CSS modules | Estado de treino é bem modelado por componentes |
| Regras do xadrez | `chess.js` | Validação de lances, SAN/PGN/FEN |
| Tabuleiro | `chessground` (lichess) | Leve, responsivo, bom suporte a toque |
| Motor (opcional, fase 6) | Stockfish WASM em Web Worker | Verificar cálculo e dar avaliação |
| Persistência | IndexedDB via `Dexie` | Memória local robusta, com export/import |
| Repetição espaçada | FSRS (ou SM-2 no início) | Agendar revisão de aberturas, finais e táticas |
| Voz (cego) | Web Speech API (opcional) | Ditar e ouvir lances, com degradação graciosa |
| Testes | Vitest + Playwright | Unidade para a lógica, E2E para fluxos e viewports |
| Deploy | GitHub Pages via GitHub Actions | Gratuito, sem servidor |
| Qualidade | ESLint + Prettier + `tsc --noEmit` no CI | |

## 3. Módulos de treino

Todo módulo implementa uma interface comum: `gerarExercicio() → avaliarResposta() → registrarResultado()`. Isso permite reaproveitar o placar, a repetição espaçada e as estatísticas.

### 3.1 Notação
- **Tabuleiro → texto:** o app mostra um lance no tabuleiro e o usuário digita o SAN (`Nbd7`, `exf6`, `O-O`). O feedback diferencia lance legal de lance certo e aponta a ambiguidade (`Nbd7` e não `Nd7`).
- **Texto → tabuleiro:** o app mostra o SAN e o usuário executa o lance no tabuleiro.
- **Coordenadas:** achar a casa (`e4`), dizer a cor da casa e dizer o nome da casa clicada. Há modo com tempo e níveis.
- **Ler e escrever partida:** o app mostra uma partida lance a lance, em notação descritiva ou algébrica, e o usuário transcreve. Valida contra o PGN e mostra o primeiro erro.
- Dificuldade crescente: peça simples → capturas → xeque (`+`) → desambiguação → promoção → roque.

### 3.2 Cálculo
- **Táticas com resposta completa:** o usuário precisa digitar a linha inteira antes de mexer as peças (não vale tentativa e erro). Pontua profundidade e precisão.
- **Visualização:** posição mostrada por poucos segundos, depois escondida. O usuário executa N lances mentalmente e responde onde está uma peça ou se há xeque.
- **Árvore de candidatos:** o usuário lista todos os lances candidatos (xeques, capturas, ameaças) antes de escolher.
- **Calcular sem mover:** sequências de capturas (balanço de material), com contagem de atacantes e defensores.
- Fonte dos problemas: subconjunto do banco de puzzles do Lichess (CC0), filtrado por tema e rating e empacotado em JSON estático.
- Níveis por rating (800 → 2000+). Ajuste adaptativo conforme o desempenho.

### 3.3 Finais clássicos
- Conjunto curado, em ordem de aprendizado:
  1. Mate com Dama+Rei e Torre+Rei, oposição, regra do quadrado
  2. Finais de peões: oposição, peão de torre, casas-chave
  3. Lucena e Philidor
  4. Vancura, Torre contra peão, Dama contra peão na 7ª
  5. Bispos de cores opostas, Bispo+Cavalo contra Rei
  6. Posições de Réti, Saavedra, entre outras
- Cada final tem três partes:
  - **Lição:** ideia explicada em texto curto + demonstração;
  - **Prática:** jogar contra uma tablebase ou motor, e o app aponta se a vitória ou o empate foi mantido;
  - **Revisão:** repetição espaçada.
- Tablebase: `chess-api` do Lichess é online, então o padrão é **Syzygy local para até 5 peças** (ou lógica própria para os finais básicos). Isso mantém o app offline. Decisão a validar na fase 0.

### 3.4 Aberturas
- Base: `lichess-org/chess-openings` (ECO, CC0).
- **Repertório do usuário:** escolhe cor e linhas (por exemplo Italiana, Siciliana Najdorf, Ruy Lopez) e monta uma árvore.
- **Modo treino:** o app joga o lado adversário (com variações) e o usuário responde. Erros viram cartões de revisão.
- **Modo aprender:** lance a lance, com a ideia por trás e os planos típicos.
- **Quiz de nomes e transposições.**
- Importar/exportar PGN e estudos do Lichess.
- Repetição espaçada por posição, não por linha inteira.

**Repertório inicial do usuário :**
- **Pretas:** Caro-Kann (`1.e4 c6`) como defesa principal. Cobrir as linhas que aparecem em bullet: Avanço (`3.e5`), Clássica (`3.Nc3 dxe4 4.Nxe4`), Troca, Panov-Botvinnik (`4.cxd5`), Fantasia (`3.f3`) e os gambitos e sistemas laterais (`2.Nc3`, `2.d3`, `2.Ne2`).
- **Brancas:** `1.e4` ("peão do rei") como abertura única das brancas. Outras linhas podem ser adicionadas depois no editor de repertório.
- A fase 4 começa por essas duas árvores já pré-carregadas, em vez de um repertório em branco.
- Também treinar as respostas do adversário a `1.e4` (Siciliana, Francesa, Escandinava, Pirc) para as brancas.

### 3.5 Treino de memória
- **Flash de posição:** posição de uma partida real aparece por N segundos. O usuário reconstrói no tabuleiro vazio. Pontua por peça certa.
- **Posições aleatórias × posições reais:** compara os dois (resultado é parâmetro de força).
- **Memorizar partida:** reproduzir as primeiras N jogadas de uma partida famosa.
- **Sequência de lances:** repetir uma sequência crescente (estilo "Simon").
- Tempo de exibição adaptativo.

### 3.6 Xadrez cego
Em ordem crescente de dificuldade:
1. **Cor da casa:** `h3` é clara ou escura? Rápido, com tempo.
2. **Trajetórias:** movimento do cavalo (`e4 → ?`), diagonais, tour do cavalo.
3. **Tabuleiro oculto, peças visíveis:** só uma peça ou só as peças de um lado.
4. **Tabuleiro oculto totalmente:** o usuário recebe os lances por texto/voz e digita a resposta. O app mantém a posição. Há botão de "espiar" que desconta pontos.
5. **Partida cega contra o motor:** o app anuncia o lance (texto e voz) e o usuário responde. Opção de ver a lista de lances.
6. **Perguntas de estado:** "O que está em `f6`?", "Quais peças atacam `e5`?", "Quantos peões brancos restam?"
- Entrada por teclado e, quando disponível, por voz.

## 4. Memória local e dados

### 4.1 Dados guardados (IndexedDB, banco `chess-advisor`)
| Tabela | Conteúdo |
|---|---|
| `perfil` | Preferências: tema, tamanho do tabuleiro, notação, voz, idioma |
| `tentativas` | Módulo, exercício, resultado, tempo, data |
| `cartoes` | Estado de repetição espaçada (estabilidade, dificuldade, próxima revisão) |
| `repertorio` | Linhas de abertura do usuário |
| `estatisticas` | Agregados por módulo e por dia (para os gráficos) |
| `progresso` | Nível atual em cada trilha, sequência (streak) de dias |

### 4.2 Regras
- Tudo local. Sem login, sem rastreamento, sem telemetria.
- Pedir `navigator.storage.persist()` para o navegador não limpar os dados.
- **Exportar/importar** tudo em um arquivo JSON, para backup e troca de aparelho. Versionar o schema com migrações.
- Conteúdo estático (puzzles, aberturas, finais) fica em `public/data/`, **separado** do progresso do usuário. Atualizar o conteúdo nunca apaga progresso.
- Opcional, fase futura: sincronização via Gist privado do próprio usuário (com token dele, sem servidor nosso).

### 4.3 Memória do assistente (desenvolvimento)
- `CLAUDE.md` na raiz, com convenções do projeto e a regra de não-coautoria acima.
- `docs/decisoes/` com ADRs curtos (uma decisão por arquivo).
- `docs/progresso.md` com o status por fase, para qualquer sessão futura retomar de onde parou.

## 5. Estrutura do repositório

```
chess-advisor/
├─ .github/workflows/        ci.yml, deploy.yml
├─ .githooks/                commit-msg (bloqueia coautoria do Claude)
├─ docs/                     decisoes/, progresso.md, conteudo.md
├─ public/
│  ├─ data/                  puzzles/, aberturas/, finais/
│  └─ manifest.webmanifest, icons/
├─ scripts/                  build-puzzles.ts, build-aberturas.ts
├─ src/
│  ├─ core/                  xadrez.ts (chess.js), srs.ts, notacao.ts
│  ├─ db/                    schema.ts, migracoes.ts, export.ts
│  ├─ modulos/               notacao/ calculo/ finais/ aberturas/ memoria/ cego/
│  ├─ ui/                    Tabuleiro, Layout, Cronometro, Placar, Teclado
│  └─ app.tsx, rotas.tsx
├─ tests/                    unit/, e2e/
├─ CLAUDE.md  README.md  LICENSE  PLANO.md
└─ package.json, vite.config.ts, tsconfig.json
```

## 6. Design responsivo

- **Mobile (< 640px):** uma coluna. Tabuleiro ocupa a largura toda. Controles embaixo, ao alcance do polegar. Teclado de lances próprio (peças + casas) para não depender do teclado do sistema.
- **Tablet (640–1024px):** tabuleiro grande, painel de lances recolhível.
- **Desktop (> 1024px):** tabuleiro à esquerda, painel (lances, estatísticas, dicas) à direita. Atalhos de teclado.
- Tabuleiro dimensionado com `min(100vw, 100dvh − chrome)` e `aspect-ratio: 1`.
- Alvos de toque ≥ 44px. Arrastar e tocar-para-mover, ambos suportados.
- Tema claro/escuro, respeitando `prefers-color-scheme` e `prefers-reduced-motion`.
- Testes E2E rodam em 3 viewports.

## 7. Fases e entregas

Cada fase termina com app funcionando, testes verdes e deploy.

**Fase 0 — Fundação (1 semana)**
- Criar o repositório público, licença, README, CLAUDE.md, hook de commit.
- Vite + TS + lint + CI + deploy no Pages.
- Layout responsivo base, tabuleiro, rotas.
- Camada `db` (Dexie), export/import, schema v1.
- Decidir tablebase (Syzygy local ou lógica própria) e a fonte de puzzles.
- *Pronto quando:* a página vazia está no ar com tabuleiro interativo e o CI passa.

**Fase 1 — Notação (1 semana)**
- Os quatro exercícios da seção 3.1, placar e histórico.
- *Pronto quando:* dá para treinar uma sessão completa e ver o histórico depois de recarregar a página.

**Fase 2 — Memória + Xadrez cego básico (1–2 semanas)**
- Flash de posição, memorizar partida.
- Cego níveis 1–3 (cor da casa, trajetórias, tabuleiro parcialmente oculto).
- *Pronto quando:* os dois módulos pontuam e guardam recordes.

**Fase 3 — Cálculo (1–2 semanas)**
- Pipeline de puzzles (`scripts/build-puzzles.ts`), táticas com linha completa, visualização, candidatos.
- Dificuldade adaptativa.

**Fase 4 — Aberturas (2 semanas)**
- Importar ECO, editor de repertório, modo treino contra variações, SRS por posição, import/export PGN.

**Fase 5 — Finais clássicos (2 semanas)**
- Lições curadas + prática contra tablebase + revisão espaçada.

**Fase 6 — Cego avançado + motor (1–2 semanas)**
- Níveis 4–6, voz, Stockfish WASM em worker, avaliação de cálculo.

**Fase 7 — Polimento (contínuo)**
- PWA offline completo, painel de estatísticas, streaks, acessibilidade (auditoria), i18n (pt-BR primeiro, en depois).

## 8. Testes

- **Unitários (Vitest):** parsing e geração de SAN, regras de avaliação de cada módulo, algoritmo SRS, migrações de schema, import/export.
- **E2E (Playwright):** um fluxo por módulo, nos 3 viewports. Inclui recarregar a página e conferir que o progresso persiste.
- **Conteúdo:** script que valida todos os FENs/PGNs dos dados (posição legal, linha jogável do início ao fim).
- **Check de coautoria** no CI.

## 9. Conteúdo e licenças

- Puzzles e aberturas do Lichess: CC0, sem restrições.
- Stockfish: GPLv3. Se for empacotado, o repositório precisa ser compatível. A licença do projeto deve ser decidida na fase 0 (MIT impede o uso empacotado do Stockfish. Alternativa: GPLv3 para o projeto inteiro, ou carregar o Stockfish de CDN sem empacotar).
- `chessground` é GPLv3 (mesma consideração). **Decisão em aberto: licença do projeto.** Recomendo GPLv3 para ficar compatível com chessground e Stockfish.
- Textos de lições e finais: escritos do zero, sem copiar de livros.

## 10. Riscos

| Risco | Mitigação |
|---|---|
| Licença GPL de chessground/Stockfish | Projeto sob GPLv3 (ver seção 9) |
| Tamanho dos dados (puzzles) | Subconjunto de ~20–50 mil puzzles, dividido por tema/nível e carregado sob demanda |
| Tablebase pesada | Limitar a 5 peças, ou lógica própria para finais básicos |
| Voz instável entre navegadores | Voz sempre opcional, com entrada por teclado como padrão |
| Perda de dados locais | `storage.persist()` + lembrete de backup + export fácil |
| Escopo grande | Entregar por fases, cada uma utilizável sozinha |

## 11. Decisões tomadas

- Nome: **Chess Advisor** (repositório `chess-advisor`).
- Licença: **GPL-3.0-or-later**.
- Interface só em pt-BR no início.
- Fases na ordem da seção 7.
- Calibração inicial: ~1100 no bullet. Puzzles começam em 1000–1200 e se adaptam (+100 a cada 5 acertos seguidos, −100 após 3 erros). Cálculo começa sem relógio; aberturas com 8–10 lances; finais começam por mate básico, oposição, Lucena e Philidor; notação cronometrada em nível médio; cego pelos níveis 1–2.

O status por fase fica em `docs/progresso.md`.
