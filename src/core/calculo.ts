import { Chess } from 'chess.js';
import { normalizar, paraIngles, type Letras } from './notacao';

/** Quantos lances iniciais da linha digitada batem com a solução. */
export function conferirLinha(
  fen: string,
  solucao: string[],
  digitado: string,
  letras: Letras = 'en',
): { corretos: number; completo: boolean } {
  const lances = digitado
    .replace(/\d+\.+/g, ' ')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((l) => normalizar(paraIngles(l, letras)));
  const partida = new Chess(fen);
  let corretos = 0;
  for (const [i, san] of solucao.entries()) {
    const dado = lances[i];
    if (!dado) break;
    if (dado !== normalizar(san)) {
      // No último lance, qualquer mate vale.
      let mate = false;
      if (i === solucao.length - 1) {
        try {
          partida.move(dado);
          mate = partida.isCheckmate();
        } catch {
          mate = false;
        }
      }
      if (!mate) break;
    } else partida.move(san);
    corretos++;
  }
  return { corretos, completo: corretos === solucao.length };
}

/** Lances candidatos forçantes: todos os xeques e capturas. */
export function candidatos(fen: string): string[] {
  return new Chess(fen)
    .moves()
    .filter((s) => /[x+#]/.test(s))
    .sort();
}

const VALOR: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Sequência de capturas numa mesma casa e o saldo de material para quem começa. */
export function sequenciaDeTrocas(fen: string): { lances: string[]; saldo: number } | null {
  const partida = new Chess(fen);
  const capturas = partida.moves({ verbose: true }).filter((l) => l.captured);
  if (!capturas.length) return null;
  const primeira = capturas[Math.floor(Math.random() * capturas.length)];
  const lances: string[] = [];
  let saldo = 0;
  let sinal = 1;
  let lance: typeof primeira | undefined = primeira;
  while (lance) {
    saldo += sinal * VALOR[lance.captured!];
    lances.push(lance.san);
    partida.move(lance.san);
    sinal = -sinal;
    lance = partida
      .moves({ verbose: true })
      .filter((l) => l.to === primeira.to && l.captured)
      .sort((a, b) => VALOR[a.piece] - VALOR[b.piece])[0];
  }
  return lances.length > 1 ? { lances, saldo } : null;
}
