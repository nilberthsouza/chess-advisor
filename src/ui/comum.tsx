import { useState, type FormEvent, type ReactNode } from 'react';
import { apelido, irPara, useRota } from './rota';

export function Abas({ opcoes }: { opcoes: [string, () => ReactNode][] }) {
  const [modulo, sub] = useRota();
  const ativa = Math.max(
    0,
    opcoes.findIndex(([nome]) => apelido(nome) === sub),
  );
  const Conteudo = opcoes[ativa][1];
  return (
    <>
      <div className="botoes abas" role="tablist">
        {opcoes.map(([nome], i) => (
          <button
            data-atalho={i + 1}
            key={nome}
            role="tab"
            aria-selected={i === ativa}
            onClick={() => irPara(modulo, apelido(opcoes[i][0]))}
          >
            {nome}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        <Conteudo key={ativa} />
      </div>
    </>
  );
}

export function Placar({ acertos, total }: { acertos: number; total: number }) {
  return (
    <p className="placar" data-testid="placar">
      Acertos nesta sessão: {acertos}/{total}
    </p>
  );
}

export function Escolha<T extends string | number>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: [T, string][];
  aoMudar: (v: T) => void;
}) {
  return (
    <label className="escolha">
      {rotulo}
      <select
        value={valor}
        onChange={(e) => aoMudar(opcoes.find(([v]) => String(v) === e.target.value)![0])}
      >
        {opcoes.map(([v, nome]) => (
          <option key={v} value={v}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  );
}

const TECLAS = [
  'K',
  'Q',
  'R',
  'B',
  'N',
  'O-O',
  'O-O-O',
  ...'abcdefgh',
  ...'12345678',
  'x',
  '=',
  '+',
  '#',
];
const TECLAS_PT = ['R', 'D', 'T', 'B', 'C', ...TECLAS.slice(5)];

/** Campo para digitar lances, com teclado próprio para telas de toque. */
export function CampoLance({
  aoEnviar,
  rotulo = 'Seu lance',
  letras = 'en',
  varios,
}: {
  aoEnviar: (texto: string) => void;
  rotulo?: string;
  letras?: 'en' | 'pt';
  varios?: boolean;
}) {
  const [texto, setTexto] = useState('');
  const [teclado, setTeclado] = useState(() => window.matchMedia('(pointer: coarse)').matches);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    aoEnviar(texto.trim());
    setTexto('');
  }

  return (
    <form onSubmit={enviar} className="campo">
      <label>
        {rotulo}
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          inputMode={teclado ? 'none' : 'text'}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <div className="botoes">
        <button type="submit">Responder</button>
        <button
          data-atalho="k"
          type="button"
          aria-pressed={teclado}
          onClick={() => setTeclado((v) => !v)}
        >
          Teclado de lances
        </button>
      </div>
      {teclado && (
        <div className="teclado">
          {(letras === 'pt' ? TECLAS_PT : TECLAS).map((t) => (
            <button type="button" key={t} onClick={() => setTexto((v) => v + t)}>
              {t}
            </button>
          ))}
          {varios && (
            <button type="button" onClick={() => setTexto((v) => `${v} `)}>
              espaço
            </button>
          )}
          <button type="button" aria-label="Apagar" onClick={() => setTexto((v) => v.slice(0, -1))}>
            ⌫
          </button>
        </div>
      )}
    </form>
  );
}
