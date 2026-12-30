import { Aviso } from './Aviso';
import { useState, type ChangeEvent } from 'react';
import { exportar, importar } from '../db/backup';
import { banco } from '../db/banco';

export function Dados() {
  const [aviso, setAviso] = useState('');

  async function baixar() {
    const texto = JSON.stringify(await exportar(banco), null, 2);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    link.download = `chess-advisor-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setAviso('Backup exportado.');
  }

  async function restaurar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!arquivo || !window.confirm('Substituir todos os dados deste aparelho pelos do arquivo?'))
      return;
    try {
      await importar(banco, await arquivo.text());
      setAviso('Backup restaurado.');
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : 'Não foi possível importar.');
    }
  }

  return (
    <section>
      <h1>Seus dados</h1>
      <p>
        O progresso fica somente neste navegador. Nada é enviado para fora. Exporte um backup para
        não perder o histórico ou para trocar de aparelho.
      </p>
      <div className="botoes">
        <button data-atalho="x" onClick={baixar}>
          Exportar backup
        </button>
        <label data-atalho="i" className="botao">
          Importar backup
          <input type="file" accept="application/json,.json" onChange={restaurar} />
        </label>
      </div>
      <Aviso texto={aviso} />
    </section>
  );
}
