import { Chess } from 'chess.js';
import { useEffect, useState } from 'react';
import { avaliarSan } from '../../core/notacao';
import { chaveDoFen } from '../../core/repertorio';
import { revisarCartao, useSessao } from '../../db/registro';
import { Aviso } from '../../ui/Aviso';
import { CampoLance, Placar } from '../../ui/comum';
import { Tabuleiro } from '../../ui/Tabuleiro';

export interface DadosLinha {
  nome: string;
  lances: string[];
  /** Lado que o usuário joga. */
  lado: 'brancas' | 'pretas';
  ideia: string;
  /** Sufixo dos cartões de revisão; sem ele o treino não agenda revisão. */
  cartao?: string;
}

function posicao(lances: string[]) {
  const partida = new Chess();
  let ultimo: [string, string] | undefined;
  for (const san of lances) {
    const l = partida.move(san);
    ultimo = [l.from, l.to];
  }
  return { partida, fen: partida.fen(), ultimo };
}

/** Estudar uma linha lance a lance e treiná-la do começo ao fim contra o app. */
export function Linha({ linha, voltar }: { linha: DadosLinha; voltar: () => void }) {
  const { lances, lado } = linha;
  const [passo, setPasso] = useState(0);
  const [treinando, setTreinando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [erros, setErros] = useState(0);
  const [dica, setDica] = useState<[string, string]>();
  const { placar, anotar } = useSessao('aberturas', linha.nome);

  const { fen, ultimo } = posicao(lances.slice(0, passo));
  const vezDoUsuario = (passo % 2 === 0) === (lado === 'brancas');
  const completa = treinando && passo >= lances.length;

  // O app joga os lances do adversário.
  useEffect(() => {
    if (!treinando || vezDoUsuario || passo >= lances.length) return;
    const id = setTimeout(() => setPasso(passo + 1), 500);
    return () => clearTimeout(id);
  }, [treinando, vezDoUsuario, passo, lances.length]);

  function comecar(treino: boolean) {
    setTreinando(treino);
    setPasso(0);
    setErros(0);
    setDica(undefined);
    setAviso('');
  }

  function tentar(san: string) {
    const certo = san === lances[passo];
    if (linha.cartao !== undefined && !dica) {
      const id = `abertura:${lado}:${chaveDoFen(fen)}${linha.cartao}`;
      void revisarCartao(id, 'aberturas', certo);
    }
    if (!certo) {
      const { partida } = posicao(lances.slice(0, passo));
      const esperado = partida.move(lances[passo]);
      setDica([esperado.from, esperado.to]);
      setErros(erros + 1);
      setAviso(`Errado. Jogue ${lances[passo]}, mostrado pela seta.`);
      return;
    }
    setDica(undefined);
    setPasso(passo + 1);
    const fim = lances
      .slice(passo + 1)
      .every((_, i) => ((passo + 1 + i) % 2 === 0) !== (lado === 'brancas'));
    if (fim) {
      anotar(erros === 0);
      setAviso(
        erros === 0
          ? 'Linha completa, sem erros!'
          : `Linha completa, com ${erros} erro(s). Repita para fixar.`,
      );
    } else setAviso(`Certo: ${san}.`);
  }

  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        ultimo={ultimo}
        orientacao={lado === 'brancas' ? 'w' : 'b'}
        seta={dica}
        selo={completa ? (erros ? 'quase' : 'bom') : undefined}
        aoMover={
          treinando && vezDoUsuario && !completa
            ? (de, para, p) => {
                const lance = new Chess(fen)
                  .moves({ verbose: true })
                  .find((l) => l.from === de && l.to === para && l.promotion === p);
                if (lance) tentar(lance.san);
              }
            : undefined
        }
      />
      <div className="painel">
        <button data-atalho="v" onClick={voltar}>
          Voltar à lista
        </button>
        <h2>{linha.nome}</h2>
        <p className="ideia">{linha.ideia}</p>
        <p>
          Você joga de <strong>{lado}</strong>.
        </p>

        <ol className="lista-lances" aria-label="Lances da linha">
          {lances.map((san, i) => (
            <li key={i}>
              {i % 2 === 0 && <span>{i / 2 + 1}.</span>}
              <button
                aria-current={i === passo - 1 ? 'step' : undefined}
                disabled={treinando && i >= passo}
                onClick={() => {
                  if (!treinando) setPasso(i + 1);
                }}
              >
                {treinando && i >= passo ? '…' : san}
              </button>
            </li>
          ))}
        </ol>

        {treinando ? (
          <>
            <Aviso texto={aviso || (vezDoUsuario ? 'Sua vez.' : '')} />
            {!completa && vezDoUsuario && (
              <CampoLance
                aoEnviar={(t) =>
                  tentar(avaliarSan(t, lances[passo], fen).certo ? lances[passo] : t)
                }
              />
            )}
            <div className="botoes">
              <button data-atalho="r" onClick={() => comecar(true)}>
                Recomeçar
              </button>
              <button data-atalho="e" onClick={() => comecar(false)}>
                Voltar a estudar
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="botoes">
              <button data-atalho="Home" onClick={() => setPasso(0)}>
                Início
              </button>
              <button data-atalho="ArrowLeft" onClick={() => setPasso(Math.max(0, passo - 1))}>
                Anterior
              </button>
              <button
                data-atalho="ArrowRight"
                onClick={() => setPasso(Math.min(lances.length, passo + 1))}
              >
                Avançar
              </button>
            </div>
            <button className="principal" data-atalho="j" onClick={() => comecar(true)}>
              Treinar esta linha
            </button>
          </>
        )}
        <Placar {...placar} />
      </div>
    </section>
  );
}
