import { Chess } from 'chess.js';
import { useState } from 'react';
import { paraPgn } from '../core/pgn';
import { Tabuleiro } from './Tabuleiro';

export function Livre() {
  const [lances, setLances] = useState<string[]>([]);
  const [orientacao, setOrientacao] = useState<'w' | 'b'>('w');
  const partida = new Chess();
  lances.forEach((s) => partida.move(s));

  return (
    <>
      <h1>Tabuleiro livre</h1>
      <section className="treino">
        <Tabuleiro
          fen={partida.fen()}
          orientacao={orientacao}
          aoMover={(from, to, promotion) => {
            const lance = partida.move({ from, to, promotion });
            setLances([...lances, lance.san]);
          }}
        />
        <div className="painel">
          <div className="botoes">
            <button data-atalho="v" onClick={() => setOrientacao(orientacao === 'w' ? 'b' : 'w')}>
              Girar
            </button>
            <button data-atalho="u" onClick={() => setLances(lances.slice(0, -1))}>
              Desfazer
            </button>
            <button data-atalho="r" onClick={() => setLances([])}>
              Reiniciar
            </button>
          </div>
          <h2>Lances</h2>
          <p data-testid="lances" aria-live="polite">
            {paraPgn(lances) || 'Nenhum lance ainda. Mova uma peça.'}
          </p>
        </div>
      </section>
    </>
  );
}
