import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { candidatos, conferirLinha } from '../../src/core/calculo';
import { escolherPuzzle, montarPuzzle, type LinhaPuzzle } from '../../src/core/dados';
import { avaliarSan, CATEGORIAS, exercicioDeLance, paraLocal } from '../../src/core/notacao';
import { posicoesReais } from '../../src/core/partidas';
import { linhasDoPgn, paraPgn } from '../../src/core/pgn';
import { pecasDoFen, posicaoAleatoria, pontuarReconstrucao } from '../../src/core/posicao';
import { posicoesDoRepertorio, proximaPosicao } from '../../src/core/repertorio';
import { ajustarNivel, diasSeguidos, revisar } from '../../src/core/treino';
import { corDaCasa, distanciaCavalo, saltosCavalo } from '../../src/core/util';
import { ditadoParaSan, lanceFalado } from '../../src/ui/voz';

const INICIAL = new Chess().fen();

describe('notação', () => {
  it('aceita a resposta certa em inglês e português', () => {
    expect(avaliarSan('Nf3', 'Nf3', INICIAL).certo).toBe(true);
    expect(avaliarSan('Cf3', 'Nf3', INICIAL, 'pt').certo).toBe(true);
    expect(paraLocal('Qxe4+', 'pt')).toBe('Dxe4+');
  });
  it('diferencia lance legal de lance certo e aponta a ambiguidade', () => {
    expect(avaliarSan('e4', 'Nf3', INICIAL).msg).toContain('legal');
    const fen = '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1';
    expect(avaliarSan('Nd2', 'Nbd2', fen).msg).toContain('desambiguar');
  });
  it('gera exercícios de cada categoria a partir das posições reais', () => {
    const fens = posicoesReais();
    for (const c of ['simples', 'capturas', 'xeques', 'desambiguacao', 'roque'] as const) {
      const ex = exercicioDeLance(fens, c)!;
      expect(CATEGORIAS[c].filtro(ex.lance)).toBe(true);
    }
  });
});

describe('casas', () => {
  it('cores e saltos do cavalo', () => {
    expect(corDaCasa('a1')).toBe('escura');
    expect(corDaCasa('h1')).toBe('clara');
    expect(saltosCavalo('a1').sort()).toEqual(['b3', 'c2']);
    expect(distanciaCavalo('a1', 'b2')).toBe(4);
  });
});

describe('treino', () => {
  it('espaça revisões e volta ao começo no erro', () => {
    const agora = new Date('2027-01-01T12:00:00Z');
    let cartao = revisar(undefined, 'x', 'm', true, agora);
    expect(cartao.estabilidade).toBe(1);
    cartao = revisar(cartao, 'x', 'm', true, agora);
    cartao = revisar(cartao, 'x', 'm', true, agora);
    expect(cartao.estabilidade).toBeGreaterThan(3);
    expect(revisar(cartao, 'x', 'm', false, agora).estabilidade).toBe(0);
  });
  it('adapta o nível', () => {
    let p = { modulo: 'm', nivel: 1100, sequencia: 0 };
    for (let i = 0; i < 5; i++) p = ajustarNivel(p, true);
    expect(p.nivel).toBe(1200);
    for (let i = 0; i < 3; i++) p = ajustarNivel(p, false);
    expect(p.nivel).toBe(1100);
  });
  it('conta dias seguidos', () => {
    const hoje = new Date(2027, 0, 10);
    expect(diasSeguidos(['2027-01-09', '2027-01-08'], hoje)).toBe(2);
    expect(diasSeguidos(['2027-01-07'], hoje)).toBe(0);
  });
});

describe('PGN e repertório', () => {
  it('expande variantes', () => {
    const linhas = linhasDoPgn('[Event "x"]\n\n1. e4 e5 (1... c5 2. Nf3) 2. Nc3 {ideia} *');
    expect(linhas).toEqual([
      ['e4', 'c5', 'Nf3'],
      ['e4', 'e5', 'Nc3'],
    ]);
    expect(paraPgn(linhas[0])).toBe('1. e4 c5 2. Nf3');
    expect(() => linhasDoPgn('1. e4 e4')).toThrow('inválido');
  });
  it('junta posições repetidas e prioriza revisões vencidas', () => {
    const posicoes = posicoesDoRepertorio(
      [
        { cor: 'pretas', nome: 'a', lances: ['e4', 'c6'] },
        { cor: 'pretas', nome: 'b', lances: ['e4', 'c5'] },
      ],
      'pretas',
    );
    expect(posicoes).toHaveLength(1);
    expect(posicoes[0].respostas).toEqual(['c6', 'c5']);
    expect(proximaPosicao(posicoes, new Map())).toBe(posicoes[0]);
  });
});

describe('memória, cálculo e voz', () => {
  it('pontua a reconstrução', () => {
    const certa = pecasDoFen(INICIAL);
    expect(Object.keys(certa)).toHaveLength(32);
    expect(pontuarReconstrucao(certa, { e1: 'K', d4: 'q' })).toMatchObject({
      certas: 1,
      extras: 1,
    });
    expect(Object.keys(pecasDoFen(posicaoAleatoria(12)))).toHaveLength(12);
  });
  it('confere a linha calculada', () => {
    const [linha] = [['e4', 'e5', 'Nf3']];
    expect(conferirLinha(INICIAL, linha, '1. e4 e5 2. Cf3', 'pt').completo).toBe(true);
    expect(conferirLinha(INICIAL, linha, 'e4 c5').corretos).toBe(1);
    expect(candidatos(INICIAL)).toEqual([]);
  });
  it('monta puzzles depois do lance do adversário', () => {
    const linha: LinhaPuzzle = ['1', INICIAL, 'e2e4 e7e5', 900, 'opening'];
    expect(montarPuzzle(linha).solucao).toEqual(['e5']);
    expect(escolherPuzzle([linha], 2000)?.id).toBe('1');
    expect(escolherPuzzle([linha], 900, 'fork')).toBeNull();
  });
  it('converte fala e lances', () => {
    expect(ditadoParaSan('cavalo f 3')).toBe('Nf3');
    expect(ditadoParaSan('roque grande')).toBe('O-O-O');
    expect(lanceFalado('Nxe5+')).toBe('cavalo  toma e 5 xeque');
  });
});
