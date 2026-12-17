import { useEffect, useSyncExternalStore } from 'react';
import { MODULOS } from './modulos/catalogo';
import { Dados } from './ui/Dados';
import { Tabuleiro } from './ui/Tabuleiro';

const assinar = (avisar: () => void) => {
  window.addEventListener('hashchange', avisar);
  return () => window.removeEventListener('hashchange', avisar);
};
const lerRota = () => window.location.hash.replace(/^#\/?/, '');

const LINKS = [
  { id: '', nome: 'Início' },
  ...MODULOS.map(({ id, nome }) => ({ id, nome })),
  { id: 'dados', nome: 'Dados' },
];

export function App() {
  const rota = useSyncExternalStore(assinar, lerRota);
  const modulo = MODULOS.find((m) => m.id === rota);

  useEffect(() => {
    void navigator.storage?.persist?.();
  }, []);

  return (
    <div className="app">
      <header>
        <a className="marca" href="#/">
          ♞ Chess Advisor
        </a>
        <nav aria-label="Principal">
          {LINKS.map((l) => (
            <a key={l.id} href={`#/${l.id}`} aria-current={rota === l.id ? 'page' : undefined}>
              {l.nome}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {rota === 'dados' ? (
          <Dados />
        ) : modulo ? (
          <section>
            <h1>{modulo.nome}</h1>
            <p>{modulo.descricao}</p>
            <p>Em construção: chega na fase {modulo.fase}.</p>
          </section>
        ) : (
          <>
            <h1>Tabuleiro livre</h1>
            <Tabuleiro />
          </>
        )}
      </main>
    </div>
  );
}
