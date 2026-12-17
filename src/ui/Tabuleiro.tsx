import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'react';
import { destinosLegais, jogar } from '../core/xadrez';

export function Tabuleiro() {
  const elemento = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const partida = useRef(new Chess());
  const [lances, setLances] = useState<string[]>([]);
  const [invertido, setInvertido] = useState(false);

  function sincronizar(ultimo?: [string, string]) {
    const jogo = partida.current;
    const cor = jogo.turn() === 'w' ? 'white' : 'black';
    api.current?.set({
      fen: jogo.fen(),
      turnColor: cor,
      check: jogo.isCheck(),
      lastMove: ultimo as never,
      movable: { color: cor, dests: destinosLegais(jogo) },
    });
    setLances(jogo.history());
  }

  useEffect(() => {
    api.current = Chessground(elemento.current!, {
      movable: {
        free: false,
        events: {
          after: (de, para) => {
            jogar(partida.current, de, para);
            sincronizar([de, para]);
          },
        },
      },
    });
    sincronizar();
    return () => api.current?.destroy();
  }, []);

  useEffect(() => {
    api.current?.set({ orientation: invertido ? 'black' : 'white' });
    api.current?.redrawAll();
  }, [invertido]);

  function reiniciar() {
    partida.current.reset();
    sincronizar();
  }

  return (
    <section className="treino">
      <div ref={elemento} className="tabuleiro" data-testid="tabuleiro" />
      <div className="painel">
        <div className="botoes">
          <button onClick={() => setInvertido((v) => !v)}>Girar</button>
          <button onClick={reiniciar}>Reiniciar</button>
        </div>
        <h2>Lances</h2>
        <p data-testid="lances" aria-live="polite">
          {lances.length
            ? lances.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san)).join(' ')
            : 'Nenhum lance ainda. Mova uma peça.'}
        </p>
      </div>
    </section>
  );
}
