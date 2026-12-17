import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { destinosLegais, jogar } from '../../src/core/xadrez';

describe('xadrez', () => {
  it('lista os destinos legais da posição inicial', () => {
    const destinos = destinosLegais(new Chess());
    expect(destinos.get('e2')).toEqual(['e3', 'e4']);
    expect(destinos.size).toBe(10);
  });

  it('devolve o SAN de um lance legal e null para um ilegal', () => {
    const partida = new Chess();
    expect(jogar(partida, 'e2', 'e4')).toBe('e4');
    expect(jogar(partida, 'e4', 'e5')).toBeNull();
  });
});
