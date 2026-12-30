import { Chess, type Square } from 'chess.js';
import { CASAS, embaralhar, sortear } from './util';

/** Mapa casa → letra FEN da peça. */
export function pecasDoFen(fen: string): Record<string, string> {
  const pecas: Record<string, string> = {};
  let i = 0;
  for (const c of fen.split(' ')[0].replace(/\//g, '')) {
    if (/\d/.test(c)) i += Number(c);
    else pecas[CASAS[i++]] = c;
  }
  return pecas;
}

export function pontuarReconstrucao(
  certa: Record<string, string>,
  montada: Record<string, string>,
) {
  const certas = Object.keys(certa).filter((c) => montada[c] === certa[c]).length;
  const extras = Object.keys(montada).filter((c) => montada[c] !== certa[c]).length;
  return { certas, extras, total: Object.keys(certa).length };
}

/** Peças espalhadas sem lógica de jogo (só para treino de memória). */
export function posicaoAleatoria(quantidade: number): string {
  const tipos = 'QRRBBNNPPPPPPPPqrrbbnnpppppppp';
  const pecas = ['K', 'k', ...embaralhar([...tipos]).slice(0, Math.max(0, quantidade - 2))];
  const casas = embaralhar(CASAS);
  const mapa: Record<string, string> = {};
  for (const peca of pecas) {
    const i = casas.findIndex((c) => !(peca.toLowerCase() === 'p' && /[18]$/.test(c)));
    mapa[casas.splice(i, 1)[0]] = peca;
  }
  const fileiras = [];
  for (let f = 0; f < 8; f++) {
    const linha = CASAS.slice(f * 8, f * 8 + 8)
      .map((c) => mapa[c] ?? '1')
      .join('');
    fileiras.push(linha.replace(/1+/g, (v) => String(v.length)));
  }
  return `${fileiras.join('/')} w - - 0 1`;
}

export interface Pergunta {
  texto: string;
  resposta: string;
}

const NOMES: Record<string, string> = {
  k: 'o rei',
  q: 'a dama',
  r: 'uma torre',
  b: 'um bispo',
  n: 'um cavalo',
  p: 'um peão',
};

/** Perguntas sobre uma posição que o usuário só conhece de cabeça. */
export function perguntaDeEstado(fen: string): Pergunta {
  const partida = new Chess(fen);
  const pecas = pecasDoFen(fen);
  const tipo = sortear(['casa', 'atacantes', 'peoes'] as const);
  if (tipo === 'peoes') {
    const branca = Math.random() < 0.5;
    return {
      texto: `Quantos peões ${branca ? 'brancos' : 'pretos'} restam?`,
      resposta: String(Object.values(pecas).filter((p) => p === (branca ? 'P' : 'p')).length),
    };
  }
  if (tipo === 'atacantes') {
    const casa = sortear(CASAS) as Square;
    const cor = Math.random() < 0.5 ? 'w' : 'b';
    return {
      texto: `Quantas peças ${cor === 'w' ? 'brancas' : 'pretas'} atacam ${casa}?`,
      resposta: String(partida.attackers(casa, cor).length),
    };
  }
  const casa = sortear(Object.keys(pecas));
  const peca = pecas[casa];
  const cor = peca === peca.toUpperCase() ? 'b' : 'p';
  return {
    texto: `O que está em ${casa}? (letra da peça em inglês e b/p para a cor; ex.: Nb)`,
    resposta: `${peca.toUpperCase()}${cor}`,
  };
}

export const descreverPeca = (peca: string) => NOMES[peca.toLowerCase()];
