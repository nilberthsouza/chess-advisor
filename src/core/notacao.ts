import { Chess, type Move } from 'chess.js';

export type Letras = 'en' | 'pt';

const PT_PARA_EN: Record<string, string> = { R: 'K', D: 'Q', T: 'R', B: 'B', C: 'N' };
const EN_PARA_PT: Record<string, string> = { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' };

export function paraIngles(texto: string, letras: Letras): string {
  return letras === 'pt' ? texto.replace(/[RDTBC]/g, (l) => PT_PARA_EN[l]) : texto;
}

export function paraLocal(san: string, letras: Letras): string {
  return letras === 'pt' ? san.replace(/[KQRBN]/g, (l) => EN_PARA_PT[l]) : san;
}

/** Forma comparável: sem sinais de xeque, anotações, "=" e com roque em letras O. */
export function normalizar(san: string): string {
  return san
    .trim()
    .replace(/0/g, 'O')
    .replace(/[+#!?=]/g, '');
}

export interface Avaliacao {
  certo: boolean;
  msg: string;
}

export function avaliarSan(
  resposta: string,
  esperado: string,
  fen: string,
  letras: Letras = 'en',
): Avaliacao {
  const dado = normalizar(paraIngles(resposta.trim(), letras));
  const alvo = normalizar(esperado);
  const mostrado = paraLocal(esperado, letras);
  if (dado === alvo) {
    const faltouXeque = /[+#]$/.test(esperado) && !/[+#]$/.test(resposta.trim());
    return {
      certo: true,
      msg: faltouXeque ? `Certo. A forma completa é ${mostrado}.` : 'Certo!',
    };
  }
  if (
    /^[KQRBN]/.test(alvo) &&
    alvo.replace(/^([KQRBN])[a-h]?[1-8]?(?=x?[a-h][1-8]$)/, '$1') === dado
  ) {
    return { certo: false, msg: `Faltou desambiguar: ${mostrado}.` };
  }
  let legal = false;
  try {
    new Chess(fen).move(dado);
    legal = true;
  } catch {
    // lance ilegal nesta posição
  }
  return {
    certo: false,
    msg: legal
      ? `É um lance legal, mas não o certo: ${mostrado}.`
      : `Lance ilegal ou mal escrito. O certo era ${mostrado}.`,
  };
}

export const CATEGORIAS = {
  simples: {
    nome: 'Lances simples',
    filtro: (m: Move) => !/[x+#=O]/.test(m.san),
  },
  capturas: { nome: 'Capturas', filtro: (m: Move) => m.san.includes('x') },
  xeques: { nome: 'Xeques', filtro: (m: Move) => /[+#]/.test(m.san) },
  desambiguacao: {
    nome: 'Desambiguação',
    filtro: (m: Move) => /^[QRBN]([a-h]|[1-8])x?[a-h][1-8]/.test(m.san),
  },
  promocao: { nome: 'Promoção', filtro: (m: Move) => m.san.includes('=') },
  roque: { nome: 'Roque', filtro: (m: Move) => m.san.startsWith('O') },
};

export type Categoria = keyof typeof CATEGORIAS;

/** Escolhe, entre as posições dadas, um lance legal da categoria pedida. */
export function exercicioDeLance(
  fens: string[],
  categoria: Categoria,
  aleatorio: () => number = Math.random,
): { fen: string; lance: Move } | null {
  const inicio = Math.floor(aleatorio() * fens.length);
  for (let i = 0; i < fens.length; i++) {
    const fen = fens[(inicio + i) % fens.length];
    const lances = new Chess(fen).moves({ verbose: true }).filter(CATEGORIAS[categoria].filtro);
    if (lances.length) return { fen, lance: lances[Math.floor(aleatorio() * lances.length)] };
  }
  return null;
}
