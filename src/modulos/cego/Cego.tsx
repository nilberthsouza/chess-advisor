import { Aviso } from '../../ui/Aviso';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { analisar, lanceUci } from '../../core/motor';
import { paraPgn } from '../../core/pgn';
import { perguntaDeEstado } from '../../core/posicao';
import { posicoesReais } from '../../core/partidas';
import {
  CASAS,
  corDaCasa,
  distanciaCavalo,
  mesmaDiagonal,
  saltosCavalo,
  sortear,
} from '../../core/util';
import { useSessao } from '../../db/registro';
import { Abas, CampoLance, Escolha, Placar } from '../../ui/comum';
import { GradeCasas } from '../../ui/GradeCasas';
import { ditadoParaSan, falar, lanceFalado, ouvir, temDitado } from '../../ui/voz';
import { Tabuleiro } from '../../ui/Tabuleiro';

/** Nível 1 */
function CorDaCasa() {
  const [casa, setCasa] = useState(() => sortear(CASAS));
  const [aviso, setAviso] = useState('');
  const { placar, anotar, comecar } = useSessao('cego', 'cor');
  useEffect(comecar, [casa, comecar]);
  return (
    <section className="painel">
      <p className="grande">{casa}</p>
      <div className="botoes">
        {(['clara', 'escura'] as const).map((cor) => (
          <button
            data-atalho={cor[0]}
            key={cor}
            onClick={() => {
              const certo = cor === corDaCasa(casa);
              anotar(certo);
              setAviso(certo ? 'Certo!' : `Errado: ${casa} é ${corDaCasa(casa)}.`);
              setCasa(sortear(CASAS.filter((c) => c !== casa)));
            }}
          >
            {cor}
          </button>
        ))}
      </div>
      <Aviso texto={aviso} />
      <Placar {...placar} />
    </section>
  );
}

type Trajeto = 'cavalo' | 'diagonal' | 'distancia' | 'tour';

function novaQuestao(tipo: Trajeto) {
  const casa = sortear(CASAS);
  if (tipo === 'cavalo')
    return {
      texto: `Liste todas as casas que um cavalo em ${casa} alcança (separe por espaço).`,
      resposta: saltosCavalo(casa).sort().join(' '),
      lista: true,
    };
  if (tipo === 'diagonal') {
    const outra = sortear(CASAS.filter((c) => c !== casa));
    return {
      texto: `${casa} e ${outra} estão na mesma diagonal? (s/n)`,
      resposta: mesmaDiagonal(casa, outra) ? 's' : 'n',
      lista: false,
    };
  }
  const destino = sortear(CASAS.filter((c) => c !== casa));
  return {
    texto: `Quantos saltos um cavalo precisa, no mínimo, de ${casa} até ${destino}?`,
    resposta: String(distanciaCavalo(casa, destino)),
    lista: false,
  };
}

/** Nível 2 */
function Trajetorias() {
  const [tipo, setTipo] = useState<Trajeto>('cavalo');
  const [questao, setQuestao] = useState(() => novaQuestao('cavalo'));
  const [aviso, setAviso] = useState('');
  const [tour, setTour] = useState(['a1']);
  const { placar, anotar } = useSessao('cego', 'trajetorias');
  const opcoesTour = saltosCavalo(tour.at(-1)!).filter((c) => !tour.includes(c));

  return (
    <section className={tipo === 'tour' ? 'treino' : 'painel'}>
      {tipo === 'tour' && (
        <GradeCasas
          marcas={Object.fromEntries(
            tour.map((c, i) => [c, i === tour.length - 1 ? 'ativa' : 'certa']),
          )}
          aoClicar={(c) => {
            if (opcoesTour.includes(c)) setTour([...tour, c]);
            else setAviso(`${c} não é um salto válido ou já foi visitada.`);
          }}
        />
      )}
      <div className="painel">
        <Escolha
          rotulo="Exercício"
          valor={tipo}
          opcoes={[
            ['cavalo', 'Casas do cavalo'],
            ['diagonal', 'Mesma diagonal'],
            ['distancia', 'Distância do cavalo'],
            ['tour', 'Passeio do cavalo'],
          ]}
          aoMudar={(t) => {
            setTipo(t);
            setAviso('');
            if (t !== 'tour') setQuestao(novaQuestao(t));
          }}
        />
        {tipo === 'tour' ? (
          <>
            <p>
              Visite o máximo de casas sem repetir. Visitadas: {tour.length}/64.
              {!opcoesTour.length && ' Sem saídas!'}
            </p>
            <div className="botoes">
              <button
                data-atalho="u"
                onClick={() => setTour(tour.slice(0, Math.max(1, tour.length - 1)))}
              >
                Desfazer
              </button>
              <button data-atalho="r" onClick={() => setTour([sortear(CASAS)])}>
                Recomeçar
              </button>
            </div>
          </>
        ) : (
          <>
            <p>{questao.texto}</p>
            <CampoLance
              varios
              rotulo="Resposta"
              aoEnviar={(t) => {
                const dada = questao.lista
                  ? t
                      .toLowerCase()
                      .split(/[\s,]+/)
                      .filter(Boolean)
                      .sort()
                      .join(' ')
                  : t.toLowerCase();
                const certo = dada === questao.resposta;
                anotar(certo);
                setAviso(certo ? 'Certo!' : `Errado. Resposta: ${questao.resposta}.`);
                setQuestao(novaQuestao(tipo));
              }}
            />
            <Placar {...placar} />
          </>
        )}
        <Aviso texto={aviso} />
      </div>
    </section>
  );
}

/** Níveis 3 e 5: partida contra o motor com o tabuleiro total ou parcialmente oculto. */
const jogoDe = (lances: string[], fen?: string) => {
  const partida = new Chess(fen);
  lances.forEach((san) => partida.move(san));
  return partida;
};

function Partida({ parcial }: { parcial?: boolean }) {
  const [lances, setLances] = useState<string[]>([]);
  const [ocultar, setOcultar] = useState<'todas' | 'brancas' | 'pretas'>(
    parcial ? 'pretas' : 'todas',
  );
  const [minhaCor, setMinhaCor] = useState<'w' | 'b'>('w');
  const [habilidade, setHabilidade] = useState(1);
  const [espiando, setEspiando] = useState(false);
  const [espiadas, setEspiadas] = useState(0);
  const [verLances, setVerLances] = useState(false);
  const [voz, setVoz] = useState(false);
  const [aviso, setAviso] = useState('');
  const { anotar } = useSessao('cego', parcial ? 'parcial' : 'partida');
  const terminou = useRef(false);

  const partida = jogoDe(lances);
  const fen = partida.fen();
  const minhaVez = partida.turn() === minhaCor;
  const fim = partida.isGameOver();
  const venci = partida.isCheckmate() && !minhaVez;
  const textoFim = venci ? 'Você venceu!' : partida.isDraw() ? 'Empate.' : 'Xeque-mate.';

  useEffect(() => {
    if (fim) {
      if (terminou.current) return;
      terminou.current = true;
      anotar(venci);
      return;
    }
    if (minhaVez) return;
    let cancelado = false;
    analisar(fen, { tempoMs: 300, habilidade }).then(
      ({ melhor }) => {
        if (cancelado) return;
        const depois = jogoDe(lances);
        const lance = depois.move(lanceUci(melhor));
        setLances(depois.history());
        setAviso(`O computador jogou ${lance.san}.`);
        if (voz) falar(lanceFalado(lance.san));
      },
      (e: Error) => setAviso(e.message),
    );
    return () => {
      cancelado = true;
    };
  }, [lances, fen, minhaVez, fim, venci, habilidade, voz, anotar]);

  function jogar(lance: string | { from: string; to: string; promotion?: string }) {
    const depois = jogoDe(lances);
    try {
      depois.move(lance);
    } catch {
      setAviso('Lance ilegal nesta posição.');
      return;
    }
    setLances(depois.history());
    setEspiando(false);
    setAviso('Computador pensando…');
  }

  function nova(cor = minhaCor) {
    terminou.current = false;
    setMinhaCor(cor);
    setLances([]);
    setEspiadas(0);
    setAviso('');
  }

  const historico = lances;
  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        orientacao={minhaCor}
        ocultar={espiando || fim ? undefined : ocultar}
        selo={fim ? (venci ? 'bom' : 'ruim') : undefined}
        aoMover={
          minhaVez && !fim
            ? (de, para, p) => jogar({ from: de, to: para, promotion: p })
            : undefined
        }
      />
      <div className="painel">
        {parcial && (
          <Escolha
            rotulo="Peças ocultas"
            valor={ocultar}
            opcoes={[
              ['pretas', 'As pretas'],
              ['brancas', 'As brancas'],
            ]}
            aoMudar={setOcultar}
          />
        )}
        <Escolha
          rotulo="Jogar de"
          valor={minhaCor}
          opcoes={[
            ['w', 'Brancas'],
            ['b', 'Pretas'],
          ]}
          aoMudar={nova}
        />
        <Escolha
          rotulo="Força do computador"
          valor={habilidade}
          opcoes={[0, 1, 3, 5, 8, 12, 20].map((n) => [n, String(n)])}
          aoMudar={setHabilidade}
        />
        <p data-testid="ultimo">
          Último lance: <strong>{historico.at(-1) ?? '—'}</strong>
        </p>
        {minhaVez && !fim && <CampoLance aoEnviar={(t) => jogar(t.replace(/0/g, 'O'))} />}
        <div className="botoes">
          {temDitado() && minhaVez && !fim && (
            <button data-atalho="i" onClick={() => ouvir((t) => jogar(ditadoParaSan(t)))}>
              Ditar lance
            </button>
          )}
          <button data-atalho="v" aria-pressed={voz} onClick={() => setVoz(!voz)}>
            Voz
          </button>
          <button
            data-atalho="p"
            aria-pressed={espiando}
            onClick={() => {
              if (!espiando) setEspiadas(espiadas + 1);
              setEspiando(!espiando);
            }}
          >
            Espiar ({espiadas})
          </button>
          <button data-atalho="l" aria-pressed={verLances} onClick={() => setVerLances(!verLances)}>
            Lista de lances
          </button>
          <button data-atalho="n" onClick={() => nova()}>
            Nova partida
          </button>
        </div>
        {verLances && <p>{paraPgn(historico) || 'Nenhum lance.'}</p>}
        <Aviso texto={fim ? textoFim : aviso} />
      </div>
    </section>
  );
}

/** Níveis 4 e 6: acompanhar lances de cabeça e responder sobre a posição. */
function Perguntas() {
  const [quantos, setQuantos] = useState(6);
  const [semente, setSemente] = useState(0);
  const [aviso, setAviso] = useState('');
  const [espiar, setEspiar] = useState(false);
  const { placar, anotar } = useSessao('cego', 'perguntas');
  const { lances, fen, pergunta } = useMemo(() => {
    void semente;
    // Sequência jogada a partir do início, com preferência por lances naturais.
    const base = new Chess();
    while (base.history().length < quantos && !base.isGameOver()) {
      const legais = base.moves({ verbose: true });
      const bons = legais.filter(
        (l) => l.captured || /[nb]/.test(l.piece) || /[de][45]/.test(l.to),
      );
      base.move(sortear(bons.length ? bons : legais));
    }
    return { lances: base.history(), fen: base.fen(), pergunta: perguntaDeEstado(base.fen()) };
  }, [quantos, semente]);

  function outra() {
    setSemente((s) => s + 1);
    setEspiar(false);
  }

  return (
    <section className="painel">
      <Escolha
        rotulo="Meios-lances"
        valor={quantos}
        opcoes={[4, 6, 10, 16, 24].map((n) => [n, String(n)])}
        aoMudar={(n) => {
          setQuantos(n);
          setEspiar(false);
        }}
      />
      <p>Acompanhe sem tabuleiro:</p>
      <p className="lances">{paraPgn(lances)}</p>
      <button data-atalho="v" onClick={() => falar(lances.map(lanceFalado).join('. '))}>
        Ouvir
      </button>
      <p>
        <strong>{pergunta.texto}</strong>
      </p>
      <CampoLance
        rotulo="Resposta"
        aoEnviar={(t) => {
          const certo = t.toLowerCase() === pergunta.resposta.toLowerCase();
          anotar(certo);
          setAviso(certo ? 'Certo!' : `Errado. Resposta: ${pergunta.resposta}.`);
          outra();
        }}
      />
      <div className="botoes">
        <button data-atalho="p" onClick={() => setEspiar(!espiar)}>
          Espiar
        </button>
        <button data-atalho="n" onClick={outra}>
          Pular
        </button>
      </div>
      {espiar && <Tabuleiro fen={fen} />}
      <Aviso texto={aviso} />
      <Placar {...placar} />
    </section>
  );
}

/** Perguntas sobre posições de partidas reais, mostradas como lista de peças. */
function ListaDePecas() {
  const posicoes = useMemo(() => posicoesReais(), []);
  const [fen, setFen] = useState(() => sortear(posicoes));
  const [pergunta, setPergunta] = useState(() => perguntaDeEstado(fen));
  const [aviso, setAviso] = useState('');
  const { placar, anotar } = useSessao('cego', 'lista');
  const partida = new Chess(fen);
  const lista = (cor: 'w' | 'b') =>
    partida
      .board()
      .flat()
      .filter((p) => p?.color === cor)
      .map((p) => `${p!.type === 'p' ? '' : p!.type.toUpperCase()}${p!.square}`)
      .join(' ');

  return (
    <section className="painel">
      <p>Brancas: {lista('w')}</p>
      <p>Pretas: {lista('b')}</p>
      <p>
        <strong>{pergunta.texto}</strong>
      </p>
      <CampoLance
        rotulo="Resposta"
        aoEnviar={(t) => {
          const certo = t.toLowerCase() === pergunta.resposta.toLowerCase();
          anotar(certo);
          setAviso(certo ? 'Certo!' : `Errado. Resposta: ${pergunta.resposta}.`);
          const nova = sortear(posicoes);
          setFen(nova);
          setPergunta(perguntaDeEstado(nova));
        }}
      />
      <Aviso texto={aviso} />
      <Placar {...placar} />
    </section>
  );
}

export function Cego() {
  return (
    <Abas
      opcoes={[
        ['1. Cor da casa', CorDaCasa],
        ['2. Trajetórias', Trajetorias],
        ['3. Peças ocultas', () => <Partida parcial />],
        ['4. Lances de cabeça', Perguntas],
        ['5. Partida cega', () => <Partida />],
        ['6. Posição de cabeça', ListaDePecas],
      ]}
    />
  );
}
