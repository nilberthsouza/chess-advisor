import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportar, importar } from '../../src/db/backup';
import { Banco } from '../../src/db/banco';

let banco: Banco;
let n = 0;
beforeEach(() => {
  banco = new Banco(`teste-${n++}`);
});

describe('backup', () => {
  it('restaura o que foi exportado', async () => {
    await banco.progresso.add({ modulo: 'calculo', nivel: 1100, sequencia: 2 });
    const copia = JSON.stringify(await exportar(banco));
    await banco.progresso.clear();
    await importar(banco, copia);
    expect(await banco.progresso.get('calculo')).toMatchObject({ nivel: 1100 });
  });

  it('recusa arquivo estranho sem apagar nada', async () => {
    await banco.progresso.add({ modulo: 'finais', nivel: 1, sequencia: 0 });
    await expect(importar(banco, '{"app":"outro"}')).rejects.toThrow('não é um backup');
    await expect(importar(banco, 'xx')).rejects.toThrow('JSON');
    expect(await banco.progresso.count()).toBe(1);
  });

  it('desfaz tudo se uma linha for inválida', async () => {
    await banco.progresso.add({ modulo: 'finais', nivel: 1, sequencia: 0 });
    const copia = await exportar(banco);
    copia.tabelas.progresso = [{ modulo: 'a' }, { modulo: 'a' }];
    await expect(importar(banco, JSON.stringify(copia))).rejects.toThrow();
    expect(await banco.progresso.get('finais')).toBeDefined();
  });
});
