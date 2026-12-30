import { useLiveQuery } from 'dexie-react-hooks';
import { diaLocal, diasSeguidos } from '../core/treino';
import { banco } from '../db/banco';
import { MODULOS } from '../modulos/catalogo';

function ultimosDias(n: number): string[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return diaLocal(d);
  });
}

export function Inicio() {
  const dados = useLiveQuery(async () => {
    const agora = new Date().toISOString();
    return {
      estatisticas: await banco.estatisticas.toArray(),
      pendentes: await banco.cartoes.where('proximaRevisao').belowOrEqual(agora).toArray(),
      niveis: await banco.progresso.toArray(),
    };
  }, []);
  const estatisticas = dados?.estatisticas ?? [];
  const dias = ultimosDias(14);
  const porDia = dias.map((dia) =>
    estatisticas.filter((e) => e.dia === dia).reduce((s, e) => s + e.total, 0),
  );
  const maximo = Math.max(1, ...porDia);

  return (
    <>
      <h1>Seu treino</h1>
      <div className="destaques">
        <p data-testid="sequencia">
          Dias seguidos: <strong>{diasSeguidos(estatisticas.map((e) => e.dia))}</strong>
        </p>
        <p>
          Exercícios hoje: <strong>{porDia.at(-1)}</strong>
        </p>
        <p>
          Para revisar: <strong>{dados?.pendentes.length ?? 0}</strong>
        </p>
      </div>
      <ul className="cartoes">
        {MODULOS.map((m) => {
          const doModulo = estatisticas.filter((e) => e.modulo === m.id);
          const total = doModulo.reduce((s, e) => s + e.total, 0);
          const acertos = doModulo.reduce((s, e) => s + e.acertos, 0);
          const pendentes = dados?.pendentes.filter((c) => c.modulo === m.id).length ?? 0;
          const nivel = dados?.niveis.find((p) => p.modulo === m.id)?.nivel;
          return (
            <li key={m.id}>
              <a href={`#/${m.id}`}>
                <span className="icone" aria-hidden="true">
                  {m.icone}
                </span>
                <strong>{m.nome}</strong>
                <span>{m.descricao}</span>
                <small>
                  {total
                    ? `${total} ${total === 1 ? 'tentativa' : 'tentativas'}, ${Math.round((100 * acertos) / total)}% de acerto`
                    : 'Ainda sem treino'}
                  {nivel ? ` · nível ${nivel}` : ''}
                  {pendentes ? ` · ${pendentes} para revisar` : ''}
                </small>
              </a>
            </li>
          );
        })}
      </ul>
      <h2>Últimos 14 dias</h2>
      <div className="barras" role="img" aria-label={`Exercícios por dia: ${porDia.join(', ')}`}>
        {porDia.map((n, i) => (
          <div key={dias[i]} title={`${dias[i]}: ${n}`}>
            <span style={{ height: `${(100 * n) / maximo}%` }} />
            <small>{dias[i].slice(8)}</small>
          </div>
        ))}
      </div>
    </>
  );
}
