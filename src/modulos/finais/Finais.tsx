import { Aviso } from '../../ui/Aviso';
import { Chess } from 'chess.js';
import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { analisar, lanceUci, type Analise } from '../../core/motor';
import { paraPgn } from '../../core/pgn';
import { banco } from '../../db/banco';
import { revisarCartao, useSessao } from '../../db/registro';
import { CampoLance, Escolha, Placar } from '../../ui/comum';
import { irPara, useRota } from '../../ui/rota';
import { Tabuleiro } from '../../ui/Tabuleiro';
import { FINAIS, type Final } from './lista';

/** O resultado esperado continua de pé? `a` é a análise com o adversário na vez. */
export function mantido(
  a: Pick<Analise, 'cp' | 'mate'>,
  objetivo: Final['objetivo'],
  limiar = 250,
): boolean {
  const cp = -a.cp;
  const mate = a.mate === null ? null : -a.mate;
  if (objetivo === 'vencer') return mate !== null ? mate > 0 : cp > limiar;
  return mate !== null ? mate > 0 : cp > -200;
}

const jogoDe = (lances: string[], fen: string) => {
  const partida = new Chess(fen);
  lances.forEach((san) => partida.move(san));
  return partida;
};

function Pratica({ final }: { final: Final }) {
  const [lances, setLances] = useState<string[]>([]);
  const [aviso, setAviso] = useState('');
  const [demonstrando, setDemonstrando] = useState(false);
  const [perdeu, setPerdeu] = useState(false);
  const falhou = useRef(false);
  const encerrado = useRef(false);
  const { placar, anotar } = useSessao('finais', final.id);

  const jogo = jogoDe(lances, final.fen);
  const fen = jogo.fen();
  const minhaVez = !demonstrando && jogo.turn() === final.cor;
  const fim = jogo.isGameOver();
  const venci = jogo.isCheckmate() && jogo.turn() !== final.cor;
  const sucesso = final.objetivo === 'vencer' ? venci : !jogo.isCheckmate() || venci;

  const concluir = useCallback(
    (cumpriu: boolean) => {
      if (encerrado.current) return;
      encerrado.current = true;
      const limpo = cumpriu && !falhou.current;
      anotar(limpo);
      void revisarCartao(`final:${final.id}`, 'finais', limpo);
    },
    [anotar, final.id],
  );

  useEffect(() => {
    if (fim) {
      if (!demonstrando) concluir(sucesso);
      return;
    }
    const atual = jogoDe(lances, final.fen);
    if (!demonstrando && atual.turn() === final.cor) return;
    let cancelado = false;
    analisar(atual.fen(), { tempoMs: 600 }).then(
      (a) => {
        if (cancelado) return;
        if (!demonstrando && lances.length) {
          // A análise é da posição depois do lance do usuário.
          const ok = mantido(a, final.objetivo, final.limiar);
          if (!ok) {
            falhou.current = true;
            setPerdeu(true);
          }
          setAviso(
            ok
              ? 'Bom lance: o resultado está mantido.'
              : `Segundo o motor, esse lance deixou escapar o objetivo (${final.objetivo}). Volte um lance.`,
          );
          if (!ok) return;
          // Defesa do empate: aguentar 20 lances sem ceder conta como sucesso.
          if (final.objetivo === 'empatar' && lances.length >= 40) {
            concluir(true);
            setAviso('Empate seguro por 20 lances. Objetivo cumprido!');
            return;
          }
        }
        atual.move(lanceUci(a.melhor));
        setLances(atual.history());
      },
      (e: Error) => setAviso(e.message),
    );
    return () => {
      cancelado = true;
    };
  }, [lances, demonstrando, final, fim, sucesso, concluir]);

  function jogar(lance: string | { from: string; to: string; promotion?: string }) {
    const depois = jogoDe(lances, final.fen);
    try {
      depois.move(lance);
    } catch {
      setAviso('Lance ilegal nesta posição.');
      return;
    }
    setLances(depois.history());
    setAviso('Conferindo…');
  }

  function reiniciar(demonstrar = false) {
    falhou.current = false;
    encerrado.current = false;
    setPerdeu(false);
    setDemonstrando(demonstrar);
    setLances([]);
    setAviso('');
  }

  function voltar() {
    // Desfaz até voltar à vez do usuário.
    const p = jogoDe(lances, final.fen);
    p.undo();
    if (p.turn() !== final.cor) p.undo();
    setPerdeu(false);
    setLances(p.history());
    setAviso('');
  }

  const textoFim = sucesso ? 'Objetivo cumprido!' : 'Não foi desta vez. Tente de novo.';

  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        orientacao={final.cor}
        selo={fim && !demonstrando ? (sucesso ? 'bom' : 'ruim') : perdeu ? 'ruim' : undefined}
        aoMover={
          minhaVez && !perdeu && !fim
            ? (de, para, p) => jogar({ from: de, to: para, promotion: p })
            : undefined
        }
      />
      <div className="painel">
        <h2>{final.nome}</h2>
        <p>
          Você joga de {final.cor === 'w' ? 'brancas' : 'pretas'}. Objetivo:{' '}
          <strong>{final.objetivo}</strong>.
        </p>
        <p>{final.licao}</p>
        {minhaVez && !perdeu && !fim && <CampoLance aoEnviar={(t) => jogar(t)} />}
        <Aviso texto={fim ? textoFim : aviso} />
        <div className="botoes">
          <button data-atalho="u" onClick={voltar}>
            Voltar lance
          </button>
          <button data-atalho="r" onClick={() => reiniciar()}>
            Reiniciar
          </button>
          <button
            data-atalho="d"
            aria-pressed={demonstrando}
            onClick={() => reiniciar(!demonstrando)}
          >
            {demonstrando ? 'Parar demonstração' : 'Ver demonstração'}
          </button>
        </div>
        <p className="lances">{paraPgn(lances)}</p>
        <Placar {...placar} />
      </div>
    </section>
  );
}

export function Finais() {
  const [, sub] = useRota();
  const id = FINAIS.some((x) => x.id === sub) ? sub : FINAIS[0].id;
  const vencidos = useLiveQuery(async () => {
    const agora = new Date().toISOString();
    const cartoes = await banco.cartoes.where('modulo').equals('finais').toArray();
    return new Set(cartoes.filter((c) => c.proximaRevisao <= agora).map((c) => c.id));
  }, []);
  const final = FINAIS.find((x) => x.id === id)!;
  return (
    <>
      <Escolha
        rotulo="Final"
        valor={id}
        opcoes={FINAIS.map((x) => [
          x.id,
          `${x.grupo}: ${x.nome}${vencidos?.has(`final:${x.id}`) ? ' (revisar)' : ''}`,
        ])}
        aoMudar={(v) => irPara('finais', v)}
      />
      <Pratica key={final.id} final={final} />
    </>
  );
}
