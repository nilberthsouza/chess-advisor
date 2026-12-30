import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useRef, useState } from 'react';
import type { Letras } from '../core/notacao';
import { ajustarNivel, diaLocal, NIVEL_INICIAL, revisar } from '../core/treino';
import { banco } from './banco';

export async function registrar(modulo: string, exercicio: string, acertou: boolean, tempoMs = 0) {
  await banco.transaction('rw', banco.tentativas, banco.estatisticas, async () => {
    const dia = diaLocal();
    await banco.tentativas.add({
      modulo,
      exercicio,
      acertou,
      tempoMs,
      data: new Date().toISOString(),
    });
    const atual = await banco.estatisticas.get([modulo, dia]);
    await banco.estatisticas.put({
      modulo,
      dia,
      acertos: (atual?.acertos ?? 0) + (acertou ? 1 : 0),
      total: (atual?.total ?? 0) + 1,
    });
  });
}

export async function revisarCartao(id: string, modulo: string, acertou: boolean) {
  await banco.cartoes.put(revisar(await banco.cartoes.get(id), id, modulo, acertou));
}

export async function atualizarNivel(modulo: string, acertou: boolean) {
  const atual = (await banco.progresso.get(modulo)) ?? {
    modulo,
    nivel: NIVEL_INICIAL,
    sequencia: 0,
  };
  await banco.progresso.put(ajustarNivel(atual, acertou));
}

export function useNivel(modulo: string): number {
  return (
    useLiveQuery(async () => (await banco.progresso.get(modulo))?.nivel, [modulo]) ?? NIVEL_INICIAL
  );
}

/** Placar da sessão; também grava cada tentativa e o tempo gasto nela. */
export function useSessao(modulo: string, exercicio: string) {
  const [placar, setPlacar] = useState({ acertos: 0, total: 0 });
  const inicio = useRef(0);
  const comecar = useCallback(() => {
    inicio.current = performance.now();
  }, []);
  const anotar = useCallback(
    (acertou: boolean) => {
      setPlacar((p) => ({ acertos: p.acertos + (acertou ? 1 : 0), total: p.total + 1 }));
      const tempo = inicio.current ? Math.round(performance.now() - inicio.current) : 0;
      void registrar(modulo, exercicio, acertou, tempo);
    },
    [modulo, exercicio],
  );
  return { placar, anotar, comecar };
}

export function usePreferencia<T>(chave: string, padrao: T): [T, (valor: T) => void] {
  const linha = useLiveQuery(() => banco.perfil.get(chave), [chave]);
  const gravar = useCallback((valor: T) => void banco.perfil.put({ chave, valor }), [chave]);
  return [(linha?.valor as T | undefined) ?? padrao, gravar];
}

export const useLetras = () => usePreferencia<Letras>('letras', 'en');
