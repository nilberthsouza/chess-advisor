import { Aviso } from '../../ui/Aviso';
import { Chess } from 'chess.js';
import { useCallback, useEffect, useState } from 'react';
import { candidatos, conferirLinha, sequenciaDeTrocas } from '../../core/calculo';
import { escolherPuzzle, useDados, type LinhaPuzzle, type Puzzle } from '../../core/dados';
import { analisar } from '../../core/motor';
import { normalizar, paraIngles, paraLocal } from '../../core/notacao';
import { paraPgn } from '../../core/pgn';
import { pecasDoFen } from '../../core/posicao';
import { sortear } from '../../core/util';
import { atualizarNivel, useLetras, useNivel, useSessao } from '../../db/registro';
import { Abas, CampoLance, Escolha, Placar } from '../../ui/comum';
import { NOMES_PECAS } from '../../ui/GradeCasas';
import { Tabuleiro } from '../../ui/Tabuleiro';

const TEMAS: [string, string][] = [
  ['', 'Todos'],
  ['fork', 'Garfo'],
  ['pin', 'Cravada'],
  ['skewer', 'Raio X / espeto'],
  ['discoveredAttack', 'Ataque descoberto'],
  ['mateIn2', 'Mate em 2'],
  ['backRankMate', 'Mate na última fileira'],
  ['sacrifice', 'Sacrifício'],
  ['endgame', 'Final'],
  ['opening', 'Abertura'],
];

function usePuzzle(modulo: string, tema = '') {
  const { dados, erro } = useDados<LinhaPuzzle>('puzzles');
  const nivel = useNivel(modulo);
  const [escolha, setEscolha] = useState<{ tema: string; puzzle: Puzzle | null }>();
  const proximo = () => {
    if (dados) setEscolha({ tema, puzzle: escolherPuzzle(dados, nivel, tema) });
  };
  // Só o primeiro puzzle e a troca de tema sorteiam sozinhos; o nível novo vale no próximo.
  if (dados && escolha?.tema !== tema) proximo();
  return { puzzle: escolha?.puzzle ?? null, proximo, nivel, erro };
}

const vez = (fen: string) => (fen.split(' ')[1] === 'w' ? 'brancas' : 'pretas');

function Taticas() {
  const [tema, setTema] = useState('');
  const [relogio, setRelogio] = useState(0);
  const { puzzle, proximo, nivel, erro } = usePuzzle('calculo', tema);
  const { placar, anotar, comecar } = useSessao('calculo', 'taticas');

  const registrarResultado = useCallback(
    (certo: boolean) => {
      anotar(certo);
      void atualizarNivel('calculo', certo);
    },
    [anotar],
  );

  return (
    <>
      <div className="botoes">
        <Escolha rotulo="Tema" valor={tema} opcoes={TEMAS} aoMudar={setTema} />
        <Escolha
          rotulo="Relógio"
          valor={relogio}
          opcoes={[
            [0, 'Sem tempo'],
            [60, '60s'],
            [30, '30s'],
          ]}
          aoMudar={setRelogio}
        />
      </div>
      {puzzle ? (
        <Tatica
          key={`${puzzle.id}-${relogio}`}
          puzzle={puzzle}
          nivel={nivel}
          relogio={relogio}
          comecar={comecar}
          registrarResultado={registrarResultado}
          proximo={proximo}
        />
      ) : (
        <p>{erro || 'Carregando puzzles…'}</p>
      )}
      <Placar {...placar} />
    </>
  );
}

function Tatica({
  puzzle,
  nivel,
  relogio,
  comecar,
  registrarResultado,
  proximo,
}: {
  puzzle: Puzzle;
  nivel: number;
  relogio: number;
  comecar: () => void;
  registrarResultado: (certo: boolean) => void;
  proximo: () => void;
}) {
  const [letras] = useLetras();
  const [resultado, setResultado] = useState<string | null>(null);
  const [passo, setPasso] = useState(0);
  const [avaliacao, setAvaliacao] = useState('');
  const [restante, setRestante] = useState(relogio);
  const solucao = paraLocal(puzzle.solucao.join(' '), letras);

  function concluir(certo: boolean, msg: string) {
    setResultado(msg);
    registrarResultado(certo);
  }

  useEffect(comecar, [comecar]);

  useEffect(() => {
    if (!relogio || resultado !== null) return;
    const id = setTimeout(() => {
      setRestante(restante - 1);
      if (restante <= 1) {
        setResultado(`Tempo esgotado. Solução: ${solucao}`);
        registrarResultado(false);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [relogio, restante, resultado, solucao, registrarResultado]);

  const partida = new Chess(puzzle.fen);
  let ultimo: [string, string] = puzzle.ultimo;
  for (const san of puzzle.solucao.slice(0, passo)) {
    const l = partida.move(san);
    ultimo = [l.from, l.to];
  }

  return (
    <section className="treino">
      <Tabuleiro
        fen={partida.fen()}
        orientacao={puzzle.fen.split(' ')[1] as 'w' | 'b'}
        ultimo={ultimo}
        selo={
          resultado === null || passo > 0
            ? undefined
            : resultado.startsWith('Certo')
              ? 'bom'
              : 'ruim'
        }
      />
      <div className="painel">
        <p>
          Jogam as {vez(puzzle.fen)}. Nível {nivel} (puzzle {puzzle.rating}).{' '}
          {relogio > 0 && resultado === null && `Restam ${restante}s.`}
        </p>
        {resultado === null ? (
          <>
            <p>
              Calcule tudo antes: digite a linha inteira ({puzzle.solucao.length} meios-lances,
              contando as respostas do adversário).
            </p>
            <CampoLance
              varios
              letras={letras}
              rotulo="Linha completa"
              aoEnviar={(t) => {
                const r = conferirLinha(puzzle.fen, puzzle.solucao, t, letras);
                concluir(
                  r.completo,
                  r.completo
                    ? `Certo! ${solucao}`
                    : `Você acertou ${r.corretos} de ${puzzle.solucao.length}. Solução: ${solucao}`,
                );
              }}
            />
            <button data-atalho="s" onClick={() => concluir(false, `Solução: ${solucao}`)}>
              Mostrar solução
            </button>
          </>
        ) : (
          <>
            <Aviso texto={resultado} />
            <div className="botoes">
              <button data-atalho="ArrowLeft" onClick={() => setPasso(Math.max(0, passo - 1))}>
                Anterior
              </button>
              <button
                data-atalho="ArrowRight"
                onClick={() => setPasso(Math.min(puzzle.solucao.length, passo + 1))}
              >
                Avançar
              </button>
              <button
                data-atalho="m"
                onClick={() => {
                  setAvaliacao('Analisando…');
                  analisar(partida.fen()).then(
                    ({ cp, mate }) => {
                      const s = partida.turn() === 'w' ? 1 : -1;
                      setAvaliacao(
                        mate !== null
                          ? `Mate em ${Math.abs(mate)} para as ${mate * s > 0 ? 'brancas' : 'pretas'}.`
                          : `Avaliação: ${((cp * s) / 100).toFixed(1)} (positivo = brancas).`,
                      );
                    },
                    (e: Error) => setAvaliacao(e.message),
                  );
                }}
              >
                Avaliar com o motor
              </button>
              <button data-atalho="n" onClick={proximo}>
                Próximo
              </button>
            </div>
            <p>{avaliacao}</p>
          </>
        )}
      </div>
    </section>
  );
}

/** Pergunta onde terminou uma das peças que se moveu. */
function perguntaVisual(puzzle: Puzzle) {
  const partida = new Chess(puzzle.fen);
  const feitos = puzzle.solucao.map((s) => partida.move(s));
  const movido = sortear(feitos);
  const peca = movido.color === 'w' ? movido.piece.toUpperCase() : movido.piece;
  const casas = Object.entries(pecasDoFen(partida.fen()))
    .filter(([, p]) => p === peca)
    .map(([c]) => c)
    .sort();
  return {
    texto: `Depois da linha, em que casa(s) está: ${NOMES_PECAS[peca]}? (todas, separadas por espaço; "nenhuma" se saiu)`,
    resposta: casas.join(' ') || 'nenhuma',
  };
}

/** Ver a posição por alguns segundos, escondê-la e seguir os lances de cabeça. */
function Visualizacao() {
  const { puzzle, proximo, erro } = usePuzzle('calculo-visual');
  const [segundos, setSegundos] = useState(8);
  const { placar, anotar } = useSessao('calculo', 'visualizacao');

  return (
    <>
      <Escolha
        rotulo="Tempo de exibição"
        valor={segundos}
        opcoes={[3, 8, 15, 30].map((n) => [n, `${n}s`])}
        aoMudar={setSegundos}
      />
      {puzzle ? (
        <Visao
          key={puzzle.id}
          puzzle={puzzle}
          segundos={segundos}
          anotar={anotar}
          proximo={proximo}
        />
      ) : (
        <p>{erro || 'Carregando puzzles…'}</p>
      )}
      <Placar {...placar} />
    </>
  );
}

function Visao({
  puzzle,
  segundos,
  anotar,
  proximo,
}: {
  puzzle: Puzzle;
  segundos: number;
  anotar: (certo: boolean) => void;
  proximo: () => void;
}) {
  const [questao] = useState(() => perguntaVisual(puzzle));
  const [escondido, setEscondido] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setEscondido(true), segundos * 1000);
    return () => clearTimeout(id);
  }, [segundos]);

  return (
    <section className="treino">
      <Tabuleiro
        fen={puzzle.fen}
        orientacao={puzzle.fen.split(' ')[1] as 'w' | 'b'}
        ocultar={escondido && resultado === null ? 'todas' : undefined}
      />
      <div className="painel">
        <p>Jogam as {vez(puzzle.fen)}. Imagine a linha:</p>
        <p className="lances">{puzzle.solucao.join(' ')}</p>
        {resultado === null ? (
          <>
            <p>
              <strong>{questao.texto}</strong>
            </p>
            <CampoLance
              varios
              rotulo="Casa(s)"
              aoEnviar={(t) => {
                const dada = t
                  .toLowerCase()
                  .split(/[\s,]+/)
                  .filter(Boolean)
                  .sort()
                  .join(' ');
                const certo = dada === questao.resposta;
                anotar(certo);
                void atualizarNivel('calculo-visual', certo);
                setResultado(certo ? 'Certo!' : `Errado. Resposta: ${questao.resposta}.`);
              }}
            />
          </>
        ) : (
          <>
            <Aviso texto={resultado} />
            <button data-atalho="n" onClick={proximo}>
              Próximo
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function Candidatos() {
  const { puzzle, proximo, erro } = usePuzzle('calculo-candidatos');
  const [respondido, setRespondido] = useState({ id: '', texto: '' });
  const [letras] = useLetras();
  const { placar, anotar } = useSessao('calculo', 'candidatos');

  if (!puzzle) return <p>{erro || 'Carregando puzzles…'}</p>;
  const certos = candidatos(puzzle.fen);
  const resultado = respondido.id === puzzle.id ? respondido.texto : null;
  const setResultado = (texto: string) => setRespondido({ id: puzzle.id, texto });
  return (
    <section className="treino">
      <Tabuleiro fen={puzzle.fen} orientacao={puzzle.fen.split(' ')[1] as 'w' | 'b'} />
      <div className="painel">
        <p>
          Jogam as {vez(puzzle.fen)}. Liste <strong>todos os xeques e capturas</strong> antes de
          escolher um lance.
        </p>
        {resultado === null ? (
          <CampoLance
            varios
            letras={letras}
            rotulo="Candidatos"
            aoEnviar={(t) => {
              const dados = new Set(
                t
                  .split(/[\s,]+/)
                  .filter(Boolean)
                  .map((l) => normalizar(paraIngles(l, letras))),
              );
              const faltaram = certos.filter((c) => !dados.has(normalizar(c)));
              const sobraram = [...dados].filter((d) => !certos.some((c) => normalizar(c) === d));
              const certo = !faltaram.length && !sobraram.length;
              anotar(certo);
              setResultado(
                certo
                  ? `Certo! ${certos.length} candidatos.`
                  : `Faltaram: ${paraLocal(faltaram.join(' '), letras) || 'nenhum'}. A mais: ${sobraram.join(' ') || 'nenhum'}. A solução começa com ${paraLocal(puzzle.solucao[0], letras)}.`,
              );
            }}
          />
        ) : (
          <>
            <Aviso texto={resultado} />
            <button data-atalho="n" onClick={proximo}>
              Próximo
            </button>
          </>
        )}
        <Placar {...placar} />
      </div>
    </section>
  );
}

function sortearTrocas(dados: LinhaPuzzle[]) {
  for (let i = 0; i < 200; i++) {
    const puzzle = escolherPuzzle(dados, sortear(dados)[3]);
    const trocas = puzzle && sequenciaDeTrocas(puzzle.fen);
    if (trocas) return { fen: puzzle.fen, ...trocas };
  }
}

function Trocas() {
  const { dados, erro } = useDados<LinhaPuzzle>('puzzles');
  const [exercicio, setExercicio] = useState<{ fen: string; lances: string[]; saldo: number }>();
  const [resultado, setResultado] = useState<string | null>(null);
  const { placar, anotar } = useSessao('calculo', 'trocas');

  function proximo() {
    if (!dados) return;
    setExercicio(sortearTrocas(dados));
    setResultado(null);
  }
  if (dados && !exercicio) proximo();

  if (!exercicio) return <p>{erro || 'Carregando posições…'}</p>;
  return (
    <section className="treino">
      <Tabuleiro fen={exercicio.fen} orientacao={exercicio.fen.split(' ')[1] as 'w' | 'b'} />
      <div className="painel">
        <p>Sem mover as peças, calcule o saldo de material depois de:</p>
        <p className="lances">{paraPgn(exercicio.lances)}</p>
        <p>
          Do ponto de vista das {vez(exercicio.fen)} (peão 1, cavalo e bispo 3, torre 5, dama 9).
        </p>
        {resultado === null ? (
          <CampoLance
            rotulo="Saldo (ex.: -2, 0, 3)"
            aoEnviar={(t) => {
              const certo = Number(t.replace('+', '')) === exercicio.saldo;
              anotar(certo);
              setResultado(certo ? 'Certo!' : `Errado. Saldo: ${exercicio.saldo}.`);
            }}
          />
        ) : (
          <>
            <Aviso texto={resultado} />
            <button data-atalho="n" onClick={proximo}>
              Próximo
            </button>
          </>
        )}
        <Placar {...placar} />
      </div>
    </section>
  );
}

export function Calculo() {
  return (
    <Abas
      opcoes={[
        ['Táticas', Taticas],
        ['Visualização', Visualizacao],
        ['Lances candidatos', Candidatos],
        ['Trocas', Trocas],
      ]}
    />
  );
}
