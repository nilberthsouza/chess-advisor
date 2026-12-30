/** Stockfish (WASM, uma thread) num Web Worker, falando UCI. */
export interface Analise {
  melhor: string;
  /** Centipeões do ponto de vista de quem tem a vez. */
  cp: number;
  /** Lances até o mate (negativo se quem tem a vez leva mate). */
  mate: number | null;
}

let trabalhador: Worker | null = null;
let fila: Promise<unknown> = Promise.resolve();

function obter(): Worker {
  if (!trabalhador) {
    trabalhador = new Worker(`${import.meta.env.BASE_URL}motor/stockfish-19-lite-single.js`);
    trabalhador.postMessage('uci');
  }
  return trabalhador;
}

export function analisar(
  fen: string,
  { tempoMs = 800, habilidade = 20 }: { tempoMs?: number; habilidade?: number } = {},
): Promise<Analise> {
  const pedido = fila.then(
    () =>
      new Promise<Analise>((resolver, rejeitar) => {
        const w = obter();
        let cp = 0;
        let mate: number | null = null;
        const falhar = () => {
          clearTimeout(limite);
          w.terminate();
          trabalhador = null;
          rejeitar(new Error('O motor não respondeu.'));
        };
        const limite = setTimeout(falhar, tempoMs + 20_000);
        w.onerror = falhar;
        w.onmessage = ({ data }) => {
          const linha = String(data);
          const nota = linha.match(/ score (cp|mate) (-?\d+)/);
          if (nota) {
            mate = nota[1] === 'mate' ? Number(nota[2]) : null;
            cp = nota[1] === 'cp' ? Number(nota[2]) : 0;
          }
          if (linha.startsWith('bestmove')) {
            clearTimeout(limite);
            resolver({ melhor: linha.split(' ')[1], cp, mate });
          }
        };
        w.postMessage(`setoption name Skill Level value ${habilidade}`);
        w.postMessage(`position fen ${fen}`);
        w.postMessage(`go movetime ${tempoMs}`);
      }),
  );
  fila = pedido.catch(() => {});
  return pedido;
}

export const lanceUci = (l: string) => ({
  from: l.slice(0, 2),
  to: l.slice(2, 4),
  promotion: l[4],
});
