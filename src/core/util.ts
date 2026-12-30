export function sortear<T>(lista: readonly T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

export function embaralhar<T>(lista: readonly T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export const COLUNAS = 'abcdefgh';

export const CASAS: string[] = [8, 7, 6, 5, 4, 3, 2, 1].flatMap((f) =>
  [...COLUNAS].map((c) => `${c}${f}`),
);

const indices = (casa: string) => [COLUNAS.indexOf(casa[0]), Number(casa[1]) - 1];

export function corDaCasa(casa: string): 'clara' | 'escura' {
  const [c, f] = indices(casa);
  return (c + f) % 2 === 0 ? 'escura' : 'clara';
}

export function saltosCavalo(casa: string): string[] {
  const [c, f] = indices(casa);
  return [
    [1, 2],
    [2, 1],
    [2, -1],
    [1, -2],
    [-1, -2],
    [-2, -1],
    [-2, 1],
    [-1, 2],
  ]
    .map(([dc, df]) => [c + dc, f + df])
    .filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8)
    .map(([x, y]) => `${COLUNAS[x]}${y + 1}`);
}

export function mesmaDiagonal(a: string, b: string): boolean {
  const [ac, af] = indices(a);
  const [bc, bf] = indices(b);
  return a !== b && Math.abs(ac - bc) === Math.abs(af - bf);
}

export function distanciaCavalo(origem: string, destino: string): number {
  let fronteira = [origem];
  const vistas = new Set(fronteira);
  for (let passos = 0; ; passos++) {
    if (fronteira.includes(destino)) return passos;
    fronteira = fronteira.flatMap(saltosCavalo).filter((casa) => !vistas.has(casa));
    fronteira = [...new Set(fronteira)];
    fronteira.forEach((casa) => vistas.add(casa));
  }
}
