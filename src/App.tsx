import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { usePreferencia } from './db/registro';
import { MODULOS } from './modulos/catalogo';
import { Atalhos, teclaDe } from './ui/atalhos';
import { Dados } from './ui/Dados';
import { Inicio } from './ui/Inicio';
import { Livre } from './ui/Livre';
import { useRota } from './ui/rota';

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

const LINKS = [
  { id: '', nome: 'Início', icone: '♔' },
  ...MODULOS,
  { id: 'tabuleiro', nome: 'Tabuleiro', icone: '▦' },
  { id: 'dados', nome: 'Dados', icone: '⚙' },
];

const TEMAS = ['auto', 'claro', 'escuro'] as const;

export function App() {
  const [rota] = useRota();
  const Tela = TELAS[rota] ?? Inicio;
  const info = MODULOS.find((m) => m.id === rota);
  const [tema, setTema] = usePreferencia<(typeof TEMAS)[number]>('tema', 'auto');

  useEffect(() => {
    void navigator.storage?.persist?.();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
  }, [tema]);
  useEffect(() => {
    const nome = LINKS.find((l) => l.id === rota)?.nome;
    document.title = rota && nome ? `${nome} · Chess Advisor` : 'Chess Advisor';
    window.scrollTo(0, 0);
    // A aba ativa do menu fica à vista na barra rolável do celular.
    document
      .querySelector('nav a[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [rota]);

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
          <span aria-hidden="true">♞</span> Chess Advisor
        </a>
        <nav aria-label="Principal">
          {LINKS.map((l) => (
            <a key={l.id} href={`#/${l.id}`} aria-current={rota === l.id ? 'page' : undefined}>
              <span className="icone" aria-hidden="true">
                {l.icone}
              </span>
              {l.nome}
              <kbd aria-hidden="true">g {teclaDe(l.id)}</kbd>
            </a>
          ))}
        </nav>
        <div className="ferramentas">
          <button
            data-atalho="t"
            onClick={() => setTema(TEMAS[(TEMAS.indexOf(tema) + 1) % TEMAS.length])}
          >
            Tema: {tema}
          </button>
          <button
            aria-label="Atalhos de teclado"
            onClick={() => window.dispatchEvent(new Event('abrir-atalhos'))}
          >
            ⌨ ?
          </button>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1}>
        {info && (
          <div className="titulo">
            <h1>{info.nome}</h1>
            <p>{info.descricao}</p>
          </div>
        )}
        <Suspense fallback={<p>Carregando…</p>}>
          <Tela key={rota} />
        </Suspense>
      </main>
      <Atalhos />
    </div>
  );
}
