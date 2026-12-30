import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';

export type LinhaPuzzle = [id: string, fen: string, lances: string, rating: number, temas: string];
export type LinhaAbertura = [eco: string, nome: string, pgn: string];

const cache = new Map<string, Promise<unknown>>();

export function carregar<T>(nome: 'puzzles' | 'aberturas'): Promise<T[]> {
  let pedido = cache.get(nome);
  if (!pedido) {
    pedido = fetch(`${import.meta.env.BASE_URL}data/${nome}.json`).then((r) => {
      if (!r.ok) throw new Error(`Não foi possível carregar ${nome}.`);
      return r.json();
    });
    pedido.catch(() => cache.delete(nome));
    cache.set(nome, pedido);
  }
  return pedido as Promise<T[]>;
}

export function useDados<T>(nome: 'puzzles' | 'aberturas') {
  const [dados, setDados] = useState<T[] | null>(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    carregar<T>(nome).then(setDados, (e: Error) => setErro(e.message));
  }, [nome]);
  return { dados, erro };
}

export interface Puzzle {
  id: string;
  rating: number;
  temas: string[];
  /** Posição que o usuário resolve (depois do lance do adversário). */
  fen: string;
  ultimo: [string, string];
  solucao: string[];
}

const uci = (l: string) => ({ from: l.slice(0, 2), to: l.slice(2, 4), promotion: l[4] });

export function montarPuzzle([id, fen, lances, rating, temas]: LinhaPuzzle): Puzzle {
  const [primeiro, ...resto] = lances.split(' ');
  const partida = new Chess(fen);
  partida.move(uci(primeiro));
  const inicial = partida.fen();
  return {
    id,
    rating,
    temas: temas.split(' '),
    fen: inicial,
    ultimo: [primeiro.slice(0, 2), primeiro.slice(2, 4)],
    solucao: resto.map((l) => partida.move(uci(l)).san),
  };
}

/** Sorteia um puzzle próximo do nível, ampliando a margem se preciso. */
export function escolherPuzzle(lista: LinhaPuzzle[], nivel: number, tema = ''): Puzzle | null {
  const doTema = tema ? lista.filter((p) => p[4].split(' ').includes(tema)) : lista;
  for (let margem = 50; margem <= 1600; margem *= 2) {
    const perto = doTema.filter((p) => Math.abs(p[3] - nivel) <= margem);
    if (perto.length) return montarPuzzle(perto[Math.floor(Math.random() * perto.length)]);
  }
  return null;
}
