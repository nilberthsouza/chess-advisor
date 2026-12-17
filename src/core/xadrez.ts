import { Chess, type Square } from 'chess.js';

/** Destinos legais por casa de origem, no formato que o tabuleiro espera. */
export function destinosLegais(partida: Chess): Map<Square, Square[]> {
  const destinos = new Map<Square, Square[]>();
  for (const { from, to } of partida.moves({ verbose: true })) {
    const lista = destinos.get(from) ?? [];
    if (!lista.includes(to)) lista.push(to);
    destinos.set(from, lista);
  }
  return destinos;
}

/** Aplica o lance (promovendo a dama) e devolve o SAN, ou null se for ilegal. */
export function jogar(partida: Chess, from: string, to: string): string | null {
  try {
    return partida.move({ from, to, promotion: 'q' }).san;
  } catch {
    return null;
  }
}
