import { CASAS, corDaCasa } from '../core/util';

export const SIMBOLOS: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

export const NOMES_PECAS: Record<string, string> = {
  K: 'rei branco',
  Q: 'dama branca',
  R: 'torre branca',
  B: 'bispo branco',
  N: 'cavalo branco',
  P: 'peão branco',
  k: 'rei preto',
  q: 'dama preta',
  r: 'torre preta',
  b: 'bispo preto',
  n: 'cavalo preto',
  p: 'peão preto',
};

interface Props {
  aoClicar: (casa: string) => void;
  pecas?: Record<string, string>;
  marcas?: Record<string, 'certa' | 'errada' | 'ativa'>;
  /** Esconde os nomes das casas dos leitores de tela quando eles entregariam a resposta. */
  anonima?: boolean;
}

/** Tabuleiro de botões: operável por toque, mouse, teclado e leitor de tela. */
export function GradeCasas({ aoClicar, pecas = {}, marcas = {}, anonima }: Props) {
  return (
    <div className="grade" role="group" aria-label="Tabuleiro">
      {CASAS.map((casa, i) => (
        <button
          key={casa}
          className={`casa ${corDaCasa(casa)} ${marcas[casa] ?? ''}`}
          data-casa={casa}
          aria-label={
            anonima ? `casa ${i + 1}` : `${casa} ${pecas[casa] ? NOMES_PECAS[pecas[casa]] : ''}`
          }
          onClick={() => aoClicar(casa)}
        >
          {pecas[casa] ? SIMBOLOS[pecas[casa]] : ''}
        </button>
      ))}
    </div>
  );
}
