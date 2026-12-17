import Dexie, { type Table } from 'dexie';

export interface Preferencia {
  chave: string;
  valor: unknown;
}
export interface Tentativa {
  id?: number;
  modulo: string;
  exercicio: string;
  acertou: boolean;
  tempoMs: number;
  data: string;
}
export interface Cartao {
  id: string;
  modulo: string;
  proximaRevisao: string;
  estabilidade: number;
  dificuldade: number;
}
export interface LinhaRepertorio {
  id?: number;
  cor: 'brancas' | 'pretas';
  nome: string;
  lances: string[];
}
export interface Estatistica {
  modulo: string;
  dia: string;
  acertos: number;
  total: number;
}
export interface Progresso {
  modulo: string;
  nivel: number;
  sequencia: number;
}

export const VERSAO_ESQUEMA = 1;

export class Banco extends Dexie {
  perfil!: Table<Preferencia, string>;
  tentativas!: Table<Tentativa, number>;
  cartoes!: Table<Cartao, string>;
  repertorio!: Table<LinhaRepertorio, number>;
  estatisticas!: Table<Estatistica, [string, string]>;
  progresso!: Table<Progresso, string>;

  constructor(nome = 'chess-advisor') {
    super(nome);
    this.version(VERSAO_ESQUEMA).stores({
      perfil: 'chave',
      tentativas: '++id, modulo, data',
      cartoes: 'id, modulo, proximaRevisao',
      repertorio: '++id, cor',
      estatisticas: '[modulo+dia], modulo',
      progresso: 'modulo',
    });
  }
}

export const banco = new Banco();
