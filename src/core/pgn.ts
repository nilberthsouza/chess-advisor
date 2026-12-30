import { Chess } from 'chess.js';

/** Lê um ou mais jogos PGN, com variantes, e devolve cada linha completa em SAN. */
export function linhasDoPgn(pgn: string): string[][] {
  const limpo = pgn
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/;[^\n]*/g, ' ')
    .replace(/\$\d+/g, ' ');
  const jogos = limpo.split(/(?:^|\n)\s*(?=\[Event )/).filter((j) => j.trim());
  return jogos.flatMap(linhasDoJogo);
}

function linhasDoJogo(jogo: string): string[][] {
  const texto = jogo.replace(/\[[^\]]*\]/g, ' ').replace(/[()]/g, ' $& ');
  const linhas: string[][] = [];
  const pilha: { atual: string[]; estendida: boolean }[] = [];
  let atual: string[] = [];
  let estendida = false; // a linha atual ganhou lances desde que foi retomada
  for (let token of texto.split(/\s+/)) {
    token = token.replace(/^\d+\.+/, '');
    if (!token || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(token)) continue;
    if (token === '(') {
      pilha.push({ atual, estendida });
      atual = atual.slice(0, -1); // a variante substitui o último lance
      estendida = false;
    } else if (token === ')') {
      if (estendida) linhas.push(atual);
      const anterior = pilha.pop();
      if (!anterior) throw new Error('PGN com parênteses desbalanceados.');
      ({ atual, estendida } = anterior);
    } else {
      const partida = new Chess();
      atual.forEach((san) => partida.move(san));
      try {
        atual = [...atual, partida.move(token.replace(/[!?]+$/, '')).san];
      } catch {
        throw new Error(`Lance inválido no PGN: ${token}`);
      }
      estendida = true;
    }
  }
  if (pilha.length) throw new Error('PGN com parênteses desbalanceados.');
  if (estendida) linhas.push(atual);
  return linhas;
}

export function paraPgn(lances: string[]): string {
  return lances.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san)).join(' ');
}
