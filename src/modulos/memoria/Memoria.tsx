import { Aviso } from '../../ui/Aviso';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import { lancesDaPartida, PARTIDAS, posicoesReais } from '../../core/partidas';
import { posicaoAleatoria, pontuarReconstrucao, pecasDoFen } from '../../core/posicao';
import { CASAS, sortear } from '../../core/util';
import { atualizarNivel, useNivel, useSessao } from '../../db/registro';
import { Abas, CampoLance, Escolha, Placar } from '../../ui/comum';
import { GradeCasas, NOMES_PECAS } from '../../ui/GradeCasas';
import { LETRAS_PECAS, Peca } from '../../ui/Peca';
import { Tabuleiro } from '../../ui/Tabuleiro';

function Flash() {
  const nivel = useNivel('memoria');
  const [origem, setOrigem] = useState<'reais' | 'aleatorias'>('reais');
  const [fase, setFase] = useState<'parado' | 'vendo' | 'montando' | 'fim'>('parado');
  const [fen, setFen] = useState('');
  const [montada, setMontada] = useState<Record<string, string>>({});
  const [peca, setPeca] = useState('P');
  const [aviso, setAviso] = useState('');
  const [passou, setPassou] = useState(false);
  const { placar, anotar, comecar } = useSessao('memoria', `flash-${origem}`);
  const segundos = Math.max(3, Math.round(12 - (nivel - 600) / 150));

  useEffect(() => {
    if (fase !== 'vendo') return;
    const id = setTimeout(() => {
      setFase('montando');
      comecar();
    }, segundos * 1000);
    return () => clearTimeout(id);
  }, [fase, segundos, comecar]);

  function iniciar() {
    const reais = posicoesReais();
    const real = sortear(reais);
    setFen(origem === 'reais' ? real : posicaoAleatoria(Object.keys(pecasDoFen(real)).length));
    setMontada({});
    setAviso('');
    setFase('vendo');
  }

  function conferir() {
    const { certas, total, extras } = pontuarReconstrucao(pecasDoFen(fen), montada);
    const passou = (certas - extras) / total >= 0.8;
    anotar(passou);
    setPassou(passou);
    void atualizarNivel('memoria', passou);
    setAviso(`${certas} de ${total} peças certas, ${extras} a mais ou erradas.`);
    setFase('fim');
  }

  const marcas = useMemo(() => {
    if (fase !== 'fim') return {};
    const certa = pecasDoFen(fen);
    return Object.fromEntries(
      CASAS.filter((c) => certa[c] || montada[c]).map((c) => [
        c,
        certa[c] === montada[c] ? ('certa' as const) : ('errada' as const),
      ]),
    );
  }, [fase, fen, montada]);

  return (
    <section className="treino">
      {fase === 'vendo' ? (
        <Tabuleiro fen={fen} />
      ) : (
        <GradeCasas
          pecas={fase === 'fim' ? pecasDoFen(fen) : montada}
          marcas={marcas}
          aoClicar={(c) => {
            if (fase !== 'montando') return;
            setMontada((m) => {
              const nova = { ...m };
              if (peca === '' || nova[c] === peca) delete nova[c];
              else nova[c] = peca;
              return nova;
            });
          }}
        />
      )}
      <div className="painel">
        <Escolha
          rotulo="Posições"
          valor={origem}
          opcoes={[
            ['reais', 'De partidas reais'],
            ['aleatorias', 'Aleatórias'],
          ]}
          aoMudar={setOrigem}
        />
        <p>
          Você terá {segundos}s para memorizar. Nível {nivel}.
        </p>
        {fase === 'montando' && (
          <>
            <div className="teclado" role="group" aria-label="Peça a colocar" data-paleta>
              {LETRAS_PECAS.map((p) => (
                <button
                  key={p}
                  className="peca"
                  aria-label={NOMES_PECAS[p]}
                  aria-pressed={peca === p}
                  onClick={() => setPeca(p)}
                >
                  <Peca letra={p} />
                </button>
              ))}
              <button data-atalho="0" aria-pressed={peca === ''} onClick={() => setPeca('')}>
                Apagar
              </button>
            </div>
            <button data-atalho="n" onClick={conferir}>
              Conferir
            </button>
          </>
        )}
        {(fase === 'parado' || fase === 'fim') && (
          <button data-atalho="n" onClick={iniciar}>
            Nova posição
          </button>
        )}
        <Aviso
          texto={fase === 'vendo' ? 'Memorize…' : aviso}
          tom={fase === 'fim' ? (passou ? 'bom' : 'ruim') : undefined}
        />
        <Placar {...placar} />
      </div>
    </section>
  );
}

function MemorizarPartida() {
  const [indice, setIndice] = useState(0);
  const [quantos, setQuantos] = useState(6);
  const lances = useMemo(
    () => lancesDaPartida(PARTIDAS[indice].pgn).slice(0, quantos),
    [indice, quantos],
  );
  const [fase, setFase] = useState<'estudo' | 'repetir'>('estudo');
  const [atual, setAtual] = useState(0);
  const [aviso, setAviso] = useState('');
  const { placar, anotar } = useSessao('memoria', 'partida');

  const { fen, legais } = useMemo(() => {
    const partida = new Chess();
    lances.slice(0, atual).forEach((s) => partida.move(s));
    return { fen: partida.fen(), legais: partida.moves({ verbose: true }) };
  }, [lances, atual]);

  function tentar(san: string) {
    if (san === lances[atual]) {
      if (atual + 1 === lances.length) {
        anotar(true);
        setAviso('Sequência completa!');
      } else setAviso('Certo.');
      setAtual(atual + 1);
    } else {
      anotar(false);
      setAviso(`Errado. Era ${lances[atual]}.`);
    }
  }

  function reiniciar(nova: 'estudo' | 'repetir') {
    setFase(nova);
    setAtual(0);
    setAviso('');
  }

  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        aoMover={
          fase === 'repetir' && atual < lances.length
            ? (de, para, p) => {
                const lance = legais.find(
                  (l) => l.from === de && l.to === para && l.promotion === p,
                );
                if (lance) tentar(lance.san);
              }
            : undefined
        }
      />
      <div className="painel">
        <Escolha
          rotulo="Partida"
          valor={indice}
          opcoes={PARTIDAS.map((p, i) => [i, p.nome])}
          aoMudar={(i) => {
            setIndice(i);
            reiniciar('estudo');
          }}
        />
        <Escolha
          rotulo="Meios-lances"
          valor={quantos}
          opcoes={[6, 10, 16, 24, 33].map((n) => [n, String(n)])}
          aoMudar={(n) => {
            setQuantos(n);
            reiniciar('estudo');
          }}
        />
        {fase === 'estudo' ? (
          <>
            <p>Estude: {lances.join(' ')}</p>
            <div className="botoes">
              <button data-atalho="ArrowLeft" onClick={() => setAtual(Math.max(0, atual - 1))}>
                Anterior
              </button>
              <button
                data-atalho="ArrowRight"
                onClick={() => setAtual(Math.min(lances.length, atual + 1))}
              >
                Avançar
              </button>
              <button data-atalho="j" onClick={() => reiniciar('repetir')}>
                Já decorei
              </button>
            </div>
          </>
        ) : (
          <>
            {atual < lances.length && <CampoLance aoEnviar={(t) => tentar(t.replace(/0/g, 'O'))} />}
            <button data-atalho="r" onClick={() => reiniciar('estudo')}>
              Rever
            </button>
          </>
        )}
        <Aviso texto={aviso} />
        <Placar {...placar} />
      </div>
    </section>
  );
}

function Sequencia() {
  const [sequencia, setSequencia] = useState<string[]>([]);
  const [passo, setPasso] = useState(-1); // casa sendo mostrada; -1 = vez do usuário
  const [digitadas, setDigitadas] = useState(0);
  const [aviso, setAviso] = useState('Toque em Começar.');
  const { anotar } = useSessao('memoria', 'sequencia');

  useEffect(() => {
    if (passo < 0) return;
    const id = setTimeout(() => setPasso(passo + 1 < sequencia.length ? passo + 1 : -1), 800);
    return () => clearTimeout(id);
  }, [passo, sequencia]);

  function mostrar(nova: string[]) {
    setSequencia(nova);
    setDigitadas(0);
    setPasso(0);
  }

  function tocar(casa: string) {
    if (passo >= 0 || !sequencia.length) return;
    if (casa !== sequencia[digitadas]) {
      anotar(false);
      setAviso(`Errou: era ${sequencia[digitadas]}. Você chegou a ${sequencia.length - 1}.`);
      setSequencia([]);
    } else if (digitadas + 1 === sequencia.length) {
      anotar(true);
      setAviso(`Certo! Agora são ${sequencia.length + 1}.`);
      mostrar([...sequencia, sortear(CASAS)]);
    } else setDigitadas(digitadas + 1);
  }

  return (
    <section className="treino">
      <GradeCasas marcas={passo >= 0 ? { [sequencia[passo]]: 'ativa' } : {}} aoClicar={tocar} />
      <div className="painel">
        <p>Repita a sequência de casas, que cresce a cada rodada.</p>
        <button
          data-atalho="n"
          onClick={() => {
            setAviso('Observe…');
            mostrar([sortear(CASAS)]);
          }}
        >
          Começar
        </button>
        <Aviso texto={passo >= 0 ? `Observe: ${sequencia[passo]}` : aviso} />
      </div>
    </section>
  );
}

export function Memoria() {
  return (
    <Abas
      opcoes={[
        ['Flash de posição', Flash],
        ['Memorizar partida', MemorizarPartida],
        ['Sequência de casas', Sequencia],
      ]}
    />
  );
}
