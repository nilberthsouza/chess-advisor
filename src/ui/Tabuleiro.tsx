import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Key } from '@lichess-org/chessground/types';
import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'react';
import { destinosLegais } from '../core/xadrez';

interface Props {
  fen: string;
  orientacao?: 'w' | 'b';
  /** Se presente, o usuário pode mover as peças de quem tem a vez. */
  aoMover?: (de: string, para: string, promocao?: string) => void;
  ultimo?: [string, string];
  ocultar?: 'todas' | 'brancas' | 'pretas';
  destaques?: string[];
  seta?: [string, string];
  /** Selo grande sobre o tabuleiro quando o exercício termina. */
  selo?: 'bom' | 'quase' | 'ruim';
}

const PROMOCOES = [
  ['q', 'Dama'],
  ['r', 'Torre'],
  ['b', 'Bispo'],
  ['n', 'Cavalo'],
];

export function Tabuleiro({
  fen,
  orientacao = 'w',
  aoMover,
  ultimo,
  ocultar,
  destaques,
  seta,
  selo,
}: Props) {
  const elemento = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const mover = useRef(aoMover);
  const posicao = useRef(fen);
  const [promocao, setPromocao] = useState<[string, string] | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    mover.current = aoMover;
    posicao.current = fen;
  });

  useEffect(() => {
    api.current = Chessground(elemento.current!, {
      movable: {
        free: false,
        events: {
          after: (de, para) => {
            const peca = new Chess(posicao.current).get(de as never);
            if (peca?.type === 'p' && /[18]$/.test(para)) setPromocao([de, para]);
            else mover.current?.(de, para);
            setVersao((v) => v + 1); // volta à posição oficial se o lance não for aceito
          },
        },
      },
    });
    return () => api.current?.destroy();
  }, []);

  const interativo = Boolean(aoMover);
  useEffect(() => {
    const jogo = new Chess(fen);
    const cor = jogo.turn() === 'w' ? 'white' : 'black';
    api.current?.set({
      fen,
      orientation: orientacao === 'w' ? 'white' : 'black',
      turnColor: cor,
      check: jogo.isCheck(),
      lastMove: (ultimo ?? []) as Key[],
      movable: {
        color: interativo ? cor : undefined,
        dests: (interativo ? destinosLegais(jogo) : new Map()) as Map<Key, Key[]>,
      },
      drawable: {
        autoShapes: [
          ...(destaques ?? []).map((casa) => ({ orig: casa as Key, brush: 'green' })),
          ...(seta ? [{ orig: seta[0] as Key, dest: seta[1] as Key, brush: 'blue' }] : []),
        ],
      },
    });
  }, [fen, orientacao, ultimo, interativo, destaques, seta, versao]);

  return (
    <div className={`quadro ${selo ?? ''}`}>
      <div
        ref={elemento}
        className={`tabuleiro ${ocultar ? `ocultar-${ocultar}` : ''}`}
        data-testid="tabuleiro"
      />
      {selo && (
        <div className="selo" aria-hidden="true">
          {{ bom: '✓ Acertou!', quase: 'Quase!', ruim: '✗ Errou' }[selo]}
        </div>
      )}
      {promocao && (
        <div className="botoes" role="group" aria-label="Promover para" data-promocao>
          {PROMOCOES.map(([p, nome]) => (
            <button
              key={p}
              data-atalho={p}
              onClick={() => {
                setPromocao(null);
                mover.current?.(promocao[0], promocao[1], p);
              }}
            >
              {nome}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
