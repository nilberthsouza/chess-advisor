import { lazy, Suspense, useEffect, useSyncExternalStore, type ComponentType } from 'react';
import { usePreferencia } from './db/registro';
import { MODULOS } from './modulos/catalogo';
import { Dados } from './ui/Dados';
import { Inicio } from './ui/Inicio';
import { Livre } from './ui/Livre';

const modulo = (carregar: () => Promise<object>, nome: string) =>
  lazy(async () => ({ default: ((await carregar()) as Record<string, ComponentType>)[nome] }));

const TELAS: Record<string, ComponentType> = {
  '': Inicio,
  notacao: modulo(() => import('./modulos/notacao/Notacao'), 'Notacao'),
  calculo: modulo(() => import('./modulos/calculo/Calculo'), 'Calculo'),
  finais: modulo(() => import('./modulos/finais/Finais'), 'Finais'),
  aberturas: modulo(() => import('./modulos/aberturas/Aberturas'), 'Aberturas'),
  memoria: modulo(() => import('./modulos/memoria/Memoria'), 'Memoria'),
  cego: modulo(() => import('./modulos/cego/Cego'), 'Cego'),
  tabuleiro: Livre,
  dados: Dados,
};

const assinar = (avisar: () => void) => {
  window.addEventListener('hashchange', avisar);
  return () => window.removeEventListener('hashchange', avisar);
};
const lerRota = () => window.location.hash.replace(/^#\/?/, '');

const LINKS = [
  { id: '', nome: 'Início' },
  ...MODULOS.map(({ id, nome }) => ({ id, nome })),
  { id: 'tabuleiro', nome: 'Tabuleiro' },
  { id: 'dados', nome: 'Dados' },
];

export function App() {
  const rota = useSyncExternalStore(assinar, lerRota);
  const Tela = TELAS[rota] ?? Inicio;
  const info = MODULOS.find((m) => m.id === rota);
  const [tema, setTema] = usePreferencia<'auto' | 'claro' | 'escuro'>('tema', 'auto');

  useEffect(() => {
    void navigator.storage?.persist?.();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);

  return (
    <div className="app">
      <a
        className="pular"
        href="#conteudo"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('conteudo')?.focus();
        }}
      >
        Pular para o conteúdo
      </a>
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
          <button
            onClick={() =>
              setTema(tema === 'auto' ? 'claro' : tema === 'claro' ? 'escuro' : 'auto')
            }
          >
            Tema: {tema}
          </button>
        </nav>
      </header>
      <main id="conteudo" tabIndex={-1}>
        {info && <h1>{info.nome}</h1>}
        <Suspense fallback={<p>Carregando…</p>}>
          <Tela key={rota} />
        </Suspense>
      </main>
    </div>
  );
}
