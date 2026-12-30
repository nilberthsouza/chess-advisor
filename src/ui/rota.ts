import { useSyncExternalStore } from 'react';

const assinar = (avisar: () => void) => {
  window.addEventListener('hashchange', avisar);
  return () => window.removeEventListener('hashchange', avisar);
};
const ler = () => window.location.hash.replace(/^#\/?/, '');

/** `#/modulo/sub` → cada tela e aba tem endereço próprio, que pode ir para os favoritos. */
export function useRota(): [modulo: string, sub: string, item: string] {
  const [modulo = '', sub = '', item = ''] = useSyncExternalStore(assinar, ler).split('/');
  return [modulo, sub, item];
}

export const irPara = (...partes: string[]) => {
  window.location.hash = `/${partes.filter(Boolean).join('/')}`;
};

export const apelido = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/^\d+\.\s*/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
