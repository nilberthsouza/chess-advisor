import type { Cartao, Progresso } from '../db/banco';

const DIA = 86_400_000;

/** Repetição espaçada (SM-2 simplificado). `estabilidade` é o intervalo em dias. */
export function revisar(
  anterior: Cartao | undefined,
  id: string,
  modulo: string,
  acertou: boolean,
  agora = new Date(),
): Cartao {
  const facilidade = anterior?.dificuldade ?? 2.5;
  const intervalo = anterior?.estabilidade ?? 0;
  let dias: number;
  if (!acertou) dias = 0;
  else if (intervalo === 0) dias = 1;
  else if (intervalo === 1) dias = 3;
  else dias = Math.round(intervalo * facilidade);
  const espera = dias === 0 ? 10 * 60_000 : dias * DIA;
  return {
    id,
    modulo,
    estabilidade: dias,
    dificuldade: Math.max(1.3, facilidade + (acertou ? 0.05 : -0.2)),
    proximaRevisao: new Date(agora.getTime() + espera).toISOString(),
  };
}

export const NIVEL_INICIAL = 1100;

/** +100 a cada 5 acertos seguidos, −100 após 3 erros seguidos. */
export function ajustarNivel(atual: Progresso, acertou: boolean): Progresso {
  let sequencia = acertou ? Math.max(atual.sequencia, 0) + 1 : Math.min(atual.sequencia, 0) - 1;
  let nivel = atual.nivel;
  if (sequencia >= 5) {
    nivel += 100;
    sequencia = 0;
  } else if (sequencia <= -3) {
    nivel -= 100;
    sequencia = 0;
  }
  return { modulo: atual.modulo, nivel: Math.min(2100, Math.max(600, nivel)), sequencia };
}

export const diaLocal = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Dias seguidos com treino, terminando hoje ou ontem. */
export function diasSeguidos(dias: Iterable<string>, hoje = new Date()): number {
  const com = new Set(dias);
  const d = new Date(hoje);
  if (!com.has(diaLocal(d))) d.setDate(d.getDate() - 1);
  let total = 0;
  while (com.has(diaLocal(d))) {
    total++;
    d.setDate(d.getDate() - 1);
  }
  return total;
}
