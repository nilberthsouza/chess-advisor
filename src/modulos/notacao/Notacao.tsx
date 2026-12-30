import { Aviso } from '../../ui/Aviso';
import { Chess, type Move } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import { useDados, montarPuzzle, type LinhaPuzzle } from '../../core/dados';
import {
  avaliarSan,
  CATEGORIAS,
  exercicioDeLance,
  paraLocal,
  type Categoria,
} from '../../core/notacao';
import { lancesDaPartida, PARTIDAS, posicoesReais } from '../../core/partidas';
import { CASAS, corDaCasa, embaralhar, sortear } from '../../core/util';
import { useLetras, useSessao } from '../../db/registro';
import { Abas, CampoLance, Escolha, Placar } from '../../ui/comum';
import { GradeCasas } from '../../ui/GradeCasas';
import { Tabuleiro } from '../../ui/Tabuleiro';

function usePosicoes(): string[] {
  const { dados } = useDados<LinhaPuzzle>('puzzles');
  return useMemo(
    () => [
      ...posicoesReais(),
      ...embaralhar(dados ?? [])
        .slice(0, 300)
        .map((p) => montarPuzzle(p).fen),
    ],
    [dados],
  );
}

const OPCOES_CATEGORIA = Object.entries(CATEGORIAS).map(
  ([id, c]) => [id as Categoria, c.nome] as [Categoria, string],
);

function ExercicioLance({ modo }: { modo: 'escrever' | 'executar' }) {
  const posicoes = usePosicoes();
  const [letras, setLetras] = useLetras();
  const [categoria, setCategoria] = useState<Categoria>('simples');
  const [exercicio, setExercicio] = useState(() => exercicioDeLance(posicoesReais(), 'simples'));
  const [aviso, setAviso] = useState('');
  const [respondido, setRespondido] = useState(false);
  const [acertou, setAcertou] = useState(false);
  const { placar, anotar, comecar } = useSessao('notacao', modo);
  useEffect(comecar, [exercicio, comecar]);

  function proximo(nova = categoria) {
    setExercicio(exercicioDeLance(posicoes, nova));
    setAviso('');
    setRespondido(false);
  }

  function concluir(certo: boolean, msg: string) {
    setAviso(msg);
    setRespondido(true);
    setAcertou(certo);
    anotar(certo);
  }

  function mover(de: string, para: string, promocao?: string) {
    if (!exercicio || respondido) return;
    const { lance } = exercicio;
    const certo = de === lance.from && para === lance.to && promocao === lance.promotion;
    concluir(
      certo,
      certo ? 'Certo!' : `Errado: ${paraLocal(lance.san, letras)} é ${lance.from}–${lance.to}.`,
    );
  }

  const lance: Move | undefined = exercicio?.lance;
  return (
    <section className="treino">
      {exercicio && lance ? (
        <Tabuleiro
          fen={respondido ? lance.after : exercicio.fen}
          orientacao={lance.color}
          selo={respondido ? (acertou ? 'bom' : 'ruim') : undefined}
          destaques={modo === 'escrever' && !respondido ? [lance.from, lance.to] : undefined}
          aoMover={modo === 'executar' && !respondido ? mover : undefined}
        />
      ) : (
        <p>Nenhuma posição desta categoria. Escolha outra.</p>
      )}
      <div className="painel">
        <Escolha
          rotulo="Categoria"
          valor={categoria}
          opcoes={OPCOES_CATEGORIA}
          aoMudar={(c) => {
            setCategoria(c);
            proximo(c);
          }}
        />
        <Escolha
          rotulo="Letras das peças"
          valor={letras}
          opcoes={[
            ['en', 'Inglês (K Q R B N)'],
            ['pt', 'Português (R D T B C)'],
          ]}
          aoMudar={setLetras}
        />
        {exercicio && lance && (
          <>
            <p>
              Vez das {lance.color === 'w' ? 'brancas' : 'pretas'}.{' '}
              {modo === 'escrever' ? (
                <>
                  Escreva o lance de <strong>{lance.from}</strong> para <strong>{lance.to}</strong>
                  {lance.promotion &&
                    ` promovendo (${paraLocal(lance.promotion.toUpperCase(), letras)})`}
                  .
                </>
              ) : (
                <>
                  Execute no tabuleiro: <strong>{paraLocal(lance.san, letras)}</strong>
                </>
              )}
            </p>
            {!respondido && (
              <CampoLance
                letras={letras}
                rotulo={
                  modo === 'escrever' ? 'Seu lance' : 'Ou digite origem e destino (ex.: e2e4)'
                }
                aoEnviar={(t) => {
                  if (modo === 'escrever') {
                    const r = avaliarSan(t, lance.san, exercicio.fen, letras);
                    concluir(r.certo, r.msg);
                  } else {
                    mover(t.slice(0, 2), t.slice(2, 4), t[4] ?? lance.promotion);
                  }
                }}
              />
            )}
          </>
        )}
        <Aviso texto={aviso} />
        <button data-atalho="n" onClick={() => proximo()}>
          Próximo
        </button>
        <Placar {...placar} />
      </div>
    </section>
  );
}

type TipoCoord = 'achar' | 'cor' | 'nomear';

function Coordenadas() {
  const [tipo, setTipo] = useState<TipoCoord>('achar');
  const [alvo, setAlvo] = useState(() => sortear(CASAS));
  const [aviso, setAviso] = useState('');
  const [restante, setRestante] = useState<number | null>(null);
  const [pontos, setPontos] = useState(0);
  const { placar, anotar, comecar } = useSessao('notacao', 'coordenadas');
  useEffect(comecar, [alvo, comecar]);

  const correndo = restante !== null && restante > 0;
  useEffect(() => {
    if (!correndo) return;
    const id = setInterval(() => setRestante((r) => (r ?? 1) - 1), 1000);
    return () => clearInterval(id);
  }, [correndo]);

  function responder(certo: boolean, correta: string) {
    if (restante === 0) return;
    anotar(certo);
    if (certo && correndo) setPontos((p) => p + 1);
    setAviso(certo ? 'Certo!' : `Errado: ${correta}.`);
    setAlvo(sortear(CASAS.filter((c) => c !== alvo)));
  }

  return (
    <section className="treino">
      {tipo === 'cor' ? (
        <p className="grande">{alvo}</p>
      ) : (
        <GradeCasas
          anonima
          marcas={tipo === 'nomear' ? { [alvo]: 'ativa' } : {}}
          aoClicar={(c) =>
            tipo === 'achar' && responder(c === alvo, `era ${alvo}, você tocou ${c}`)
          }
        />
      )}
      <div className="painel">
        <Escolha
          rotulo="Exercício"
          valor={tipo}
          opcoes={[
            ['achar', 'Achar a casa'],
            ['cor', 'Cor da casa'],
            ['nomear', 'Dizer o nome da casa marcada'],
          ]}
          aoMudar={(t) => {
            setTipo(t);
            setAviso('');
          }}
        />
        {tipo === 'achar' && (
          <p>
            Toque em <strong data-testid="alvo">{alvo}</strong>
          </p>
        )}
        {tipo === 'cor' && (
          <div className="botoes">
            {(['clara', 'escura'] as const).map((cor) => (
              <button
                data-atalho={cor[0]}
                key={cor}
                onClick={() => responder(cor === corDaCasa(alvo), `${alvo} é ${corDaCasa(alvo)}`)}
              >
                {cor}
              </button>
            ))}
          </div>
        )}
        {tipo === 'nomear' && (
          <CampoLance
            rotulo="Nome da casa"
            aoEnviar={(t) => responder(t.toLowerCase() === alvo, `era ${alvo}`)}
          />
        )}
        <button
          data-atalho="j"
          onClick={() => {
            setRestante(30);
            setPontos(0);
            setAviso('');
          }}
        >
          Desafio de 30 segundos
        </button>
        {restante !== null && (
          <p>
            {restante > 0 ? `Tempo: ${restante}s` : 'Fim do desafio.'} Pontos: {pontos}
            {restante === 0 && (
              <button data-atalho="n" onClick={() => setRestante(null)}>
                Voltar ao treino livre
              </button>
            )}
          </p>
        )}
        <Aviso texto={aviso} />
        <Placar {...placar} />
      </div>
    </section>
  );
}

function Transcrever() {
  const [letras] = useLetras();
  const [indice, setIndice] = useState(0);
  const lances = useMemo(() => lancesDaPartida(PARTIDAS[indice].pgn), [indice]);
  const [atual, setAtual] = useState(0);
  const [aviso, setAviso] = useState('');
  const { placar, anotar } = useSessao('notacao', 'transcrever');

  const { antes, depois, lance } = useMemo(() => {
    const partida = new Chess();
    lances.slice(0, atual).forEach((s) => partida.move(s));
    const antes = partida.fen();
    const lance = atual < lances.length ? partida.move(lances[atual]) : null;
    return { antes, depois: partida.fen(), lance };
  }, [lances, atual]);

  return (
    <section className="treino">
      <Tabuleiro fen={lance ? depois : antes} ultimo={lance ? [lance.from, lance.to] : undefined} />
      <div className="painel">
        <Escolha
          rotulo="Partida"
          valor={indice}
          opcoes={PARTIDAS.map((p, i) => [i, p.nome])}
          aoMudar={(i) => {
            setIndice(i);
            setAtual(0);
            setAviso('');
          }}
        />
        {lance ? (
          <>
            <p>
              Escreva o lance mostrado ({Math.floor(atual / 2) + 1}
              {atual % 2 ? '…' : '.'})
            </p>
            <CampoLance
              letras={letras}
              aoEnviar={(t) => {
                const r = avaliarSan(t, lance.san, antes, letras);
                anotar(r.certo);
                setAviso(r.msg);
                if (r.certo) setAtual(atual + 1);
              }}
            />
          </>
        ) : (
          <p>Partida transcrita por completo.</p>
        )}
        <Aviso texto={aviso} />
        <p>
          {lances
            .slice(0, atual)
            .map((s) => paraLocal(s, letras))
            .join(' ')}
        </p>
        <Placar {...placar} />
      </div>
    </section>
  );
}

export function Notacao() {
  return (
    <Abas
      opcoes={[
        ['Lance → texto', () => <ExercicioLance modo="escrever" />],
        ['Texto → lance', () => <ExercicioLance modo="executar" />],
        ['Coordenadas', Coordenadas],
        ['Transcrever partida', Transcrever],
      ]}
    />
  );
}
