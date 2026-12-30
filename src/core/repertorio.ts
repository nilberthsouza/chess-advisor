import { Chess } from 'chess.js';
import type { Cartao, LinhaRepertorio } from '../db/banco';

export interface Posicao {
  /** Identificador do cartão: cor + posição, então transposições compartilham a revisão. */
  id: string;
  fen: string;
  /** Lances aceitos (todas as linhas que passam por aqui). */
  respostas: string[];
  caminho: string[];
  nome: string;
}

export const chaveDoFen = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/** Todas as posições do repertório em que é a vez do usuário. */
export function posicoesDoRepertorio(
  linhas: LinhaRepertorio[],
  cor: 'brancas' | 'pretas',
): Posicao[] {
  const mapa = new Map<string, Posicao>();
  for (const linha of linhas.filter((l) => l.cor === cor)) {
    const partida = new Chess();
    linha.lances.forEach((san, i) => {
      if (partida.turn() === (cor === 'brancas' ? 'w' : 'b')) {
        const fen = partida.fen();
        const id = `abertura:${cor}:${chaveDoFen(fen)}`;
        const posicao = mapa.get(id) ?? {
          id,
          fen,
          respostas: [],
          caminho: linha.lances.slice(0, i),
          nome: linha.nome,
        };
        if (!posicao.respostas.includes(san)) posicao.respostas.push(san);
        mapa.set(id, posicao);
      }
      partida.move(san);
    });
  }
  return [...mapa.values()];
}

/** Próxima posição a treinar: vencidas primeiro, depois as nunca vistas. */
export function proximaPosicao(
  posicoes: Posicao[],
  cartoes: Map<string, Cartao>,
  agora = new Date().toISOString(),
): Posicao | null {
  const vencidas = posicoes
    .filter((p) => {
      const c = cartoes.get(p.id);
      return c && c.proximaRevisao <= agora;
    })
    .sort((a, b) =>
      cartoes.get(a.id)!.proximaRevisao.localeCompare(cartoes.get(b.id)!.proximaRevisao),
    );
  if (vencidas.length) return vencidas[0];
  const novas = posicoes.filter((p) => !cartoes.has(p.id));
  return novas.sort((a, b) => a.caminho.length - b.caminho.length)[0] ?? null;
}

export type Grupo = 'caro' | 'dama' | 'siciliana' | 'brancas';

export const GRUPOS: [Grupo, string][] = [
  ['caro', 'Pretas contra 1.e4: Caro-Kann'],
  ['dama', 'Pretas contra 1.d4 e outros'],
  ['brancas', 'Brancas: 1.e4'],
  ['siciliana', 'Próximo estudo: Siciliana'],
];

export function grupoDaLinha({ cor, lances }: LinhaRepertorio): Grupo {
  if (cor === 'brancas') return 'brancas';
  if (lances[0] !== 'e4') return 'dama';
  return lances[1] === 'c5' ? 'siciliana' : 'caro';
}

/** Sufixo dos cartões: a Siciliana responde ao mesmo 1.e4 da Caro-Kann e revisa à parte. */
export const sufixoDoGrupo = (grupo: Grupo) => (grupo === 'siciliana' ? ':sic' : '');

/** Percentual das posições de uma linha já respondidas certo na última revisão. */
export function dominio(linha: LinhaRepertorio, cartoes: Map<string, Cartao>): number {
  const sufixo = sufixoDoGrupo(grupoDaLinha(linha));
  const posicoes = posicoesDoRepertorio([linha], linha.cor);
  const firmes = posicoes.filter((p) => (cartoes.get(p.id + sufixo)?.estabilidade ?? 0) > 0);
  return posicoes.length ? Math.round((100 * firmes.length) / posicoes.length) : 0;
}
