import '@lichess-org/chessground/assets/chessground.base.css';
import '@lichess-org/chessground/assets/chessground.brown.css';
import '@lichess-org/chessground/assets/chessground.cburnett.css';
import '@fontsource-variable/fraunces';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './estilos.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const base = import.meta.env.BASE_URL;
  void navigator.serviceWorker.register(`${base}sw.js`);
  void navigator.serviceWorker.ready.then(async ({ active }) => {
    const gerados: string[] = await fetch(`${base}arquivos.json`)
      .then((r) => r.json())
      .catch(() => []);
    const usados = performance.getEntriesByType('resource').map((r) => r.name);
    active?.postMessage([
      base,
      ...gerados.map((n) => base + n),
      ...usados.filter((u) => u.startsWith(location.origin)),
      `${base}data/puzzles.json`,
      `${base}data/aberturas.json`,
      `${base}motor/stockfish-19-lite-single.js`,
      `${base}motor/stockfish-19-lite-single.wasm`,
    ]);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
