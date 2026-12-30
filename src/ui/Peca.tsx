import { createElement } from 'react';

const TIPOS: Record<string, string> = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
  p: 'pawn',
};

export const LETRAS_PECAS = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];

/** O mesmo desenho de peça do tabuleiro, para usar fora dele. */
export function Peca({ letra }: { letra: string }) {
  const cor = letra === letra.toUpperCase() ? 'white' : 'black';
  return (
    <span className="cg-wrap mini" aria-hidden="true" data-peca={letra}>
      {createElement('piece', { className: `${TIPOS[letra.toLowerCase()]} ${cor}` })}
    </span>
  );
}
