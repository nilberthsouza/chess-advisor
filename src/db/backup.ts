import { VERSAO_ESQUEMA, type Banco } from './banco';

export interface Backup {
  app: 'chess-advisor';
  versao: number;
  exportadoEm: string;
  tabelas: Record<string, unknown[]>;
}

export async function exportar(banco: Banco): Promise<Backup> {
  const tabelas: Backup['tabelas'] = {};
  await banco.transaction('r', banco.tables, async () => {
    for (const tabela of banco.tables) tabelas[tabela.name] = await tabela.toArray();
  });
  return {
    app: 'chess-advisor',
    versao: VERSAO_ESQUEMA,
    exportadoEm: new Date().toISOString(),
    tabelas,
  };
}

/** Substitui os dados locais pelos do arquivo. Se algo falhar, nada muda. */
export async function importar(banco: Banco, texto: string): Promise<void> {
  let dados: Partial<Backup> | null;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new Error('O arquivo não é um JSON válido.');
  }
  if (dados?.app !== 'chess-advisor' || typeof dados.tabelas !== 'object' || !dados.tabelas) {
    throw new Error('O arquivo não é um backup do Chess Advisor.');
  }
  if (dados.versao !== VERSAO_ESQUEMA) {
    throw new Error(`Versão de backup não suportada: ${dados.versao}.`);
  }
  const tabelas = dados.tabelas;
  if (banco.tables.some((t) => !Array.isArray(tabelas[t.name]))) {
    throw new Error('O backup está incompleto.');
  }
  await banco.transaction('rw', banco.tables, async () => {
    for (const tabela of banco.tables) {
      await tabela.clear();
      await tabela.bulkAdd(tabelas[tabela.name]);
    }
  });
}
