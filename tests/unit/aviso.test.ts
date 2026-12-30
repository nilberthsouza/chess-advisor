import { describe, expect, it } from 'vitest';
import { tomDe } from '../../src/core/aviso';

describe('cor do retorno', () => {
  it('separa acerto, erro e informação', () => {
    expect(tomDe('Certo!')).toBe('bom');
    expect(tomDe('Objetivo cumprido!')).toBe('bom');
    expect(tomDe('Errado: era Nf3.')).toBe('ruim');
    expect(tomDe('Não é essa. A solução é: Qxf7#.')).toBe('ruim');
    expect(tomDe('Linha completa, com 1 erro(s). Repita para fixar.')).toBe('quase');
    expect(tomDe('Sua vez.')).toBe('neutro');
    expect(tomDe('Memorize…')).toBe('neutro');
  });
});
