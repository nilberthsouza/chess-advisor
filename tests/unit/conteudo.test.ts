import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { montarPuzzle, type LinhaAbertura, type LinhaPuzzle } from '../../src/core/dados';
import { lancesDaPartida, PARTIDAS } from '../../src/core/partidas';
import { REPERTORIO_PADRAO } from '../../src/modulos/aberturas/repertorio';
import { ARMADILHAS, TEMAS_DE_ABERTURA } from '../../src/modulos/aberturas/estudo';
import { FINAIS } from '../../src/modulos/finais/lista';

const ler = <T>(nome: string): T[] => JSON.parse(readFileSync(`public/data/${nome}.json`, 'utf8'));
const jogavel = (lances: string[]) => {
  const partida = new Chess();
  lances.forEach((san) => expect(partida.move(san).san).toBe(san));
};

describe('conteúdo', () => {
  it('todas as linhas do repertório são legais', () => {
    for (const linha of REPERTORIO_PADRAO) jogavel(linha.pgn.split(' '));
  });
  it('armadilhas e temas são legais, e os mates anunciados são mates', () => {
    for (const { pgn } of TEMAS_DE_ABERTURA) jogavel(pgn.split(' '));
    for (const { pgn } of ARMADILHAS) {
      jogavel(pgn.split(' '));
      if (pgn.endsWith('#')) {
        const partida = new Chess();
        pgn.split(' ').forEach((san) => partida.move(san));
        expect(partida.isCheckmate()).toBe(true);
      }
    }
  });
  it('todas as partidas clássicas terminam em mate', () => {
    for (const { pgn } of PARTIDAS) {
      const partida = new Chess();
      lancesDaPartida(pgn).forEach((san) => partida.move(san));
      expect(partida.isCheckmate()).toBe(true);
    }
  });
  it('os finais têm posições legais e não terminadas', () => {
    for (const final of FINAIS) expect(new Chess(final.fen).isGameOver()).toBe(false);
  });
  it('todos os puzzles são resolvíveis', () => {
    const puzzles = ler<LinhaPuzzle>('puzzles');
    expect(puzzles.length).toBeGreaterThan(3000);
    for (const p of puzzles) expect(montarPuzzle(p).solucao.length).toBeGreaterThan(0);
  });
  it('as aberturas carregam', () => {
    const aberturas = ler<LinhaAbertura>('aberturas');
    expect(aberturas.length).toBeGreaterThan(3000);
    for (const [, , pgn] of aberturas.slice(0, 200)) new Chess().loadPgn(pgn);
  });
});
