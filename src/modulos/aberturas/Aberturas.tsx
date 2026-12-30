import { Chess } from 'chess.js';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useDados, type LinhaAbertura } from '../../core/dados';
import { avaliarSan } from '../../core/notacao';
import { linhasDoPgn, paraPgn } from '../../core/pgn';
import {
  grupoDaLinha,
  GRUPOS,
  posicoesDoRepertorio,
  proximaPosicao,
  type Grupo,
  type Posicao,
} from '../../core/repertorio';
import { ARMADILHAS, TEMAS_DE_ABERTURA } from './estudo';
import { embaralhar, sortear } from '../../core/util';
import { banco, type LinhaRepertorio } from '../../db/banco';
import { revisarCartao, useSessao } from '../../db/registro';
import { Abas, CampoLance, Escolha, Placar } from '../../ui/comum';
import { Tabuleiro } from '../../ui/Tabuleiro';
import { REPERTORIO_PADRAO } from './repertorio';

type Cor = 'brancas' | 'pretas';
const CORES: [Cor, string][] = [
  ['pretas', 'Pretas'],
  ['brancas', 'Brancas'],
];

/** Carrega o repertório, semeando o padrão na primeira visita. */
function useRepertorio(): LinhaRepertorio[] | undefined {
  useEffect(() => {
    void banco.transaction('rw', banco.repertorio, banco.perfil, async () => {
      if (await banco.perfil.get('repertorio-semeado')) return;
      await banco.repertorio.bulkAdd(
        REPERTORIO_PADRAO.map(({ cor, nome, pgn }) => ({ cor, nome, lances: pgn.split(' ') })),
      );
      await banco.perfil.put({ chave: 'repertorio-semeado', valor: true });
    });
  }, []);
  return useLiveQuery(() => banco.repertorio.toArray(), []);
}

const ideiaDe = (nome: string) => REPERTORIO_PADRAO.find((l) => l.nome === nome)?.ideia;

function Aprender() {
  const linhas = useRepertorio();
  const [id, setId] = useState<number>();
  const [passo, setPasso] = useState(0);
  const linha = linhas?.find((l) => l.id === id) ?? linhas?.[0];
  if (!linha) return <p>Nenhuma linha. Adicione uma na aba “Repertório”.</p>;
  const partida = new Chess();
  let ultimo: [string, string] | undefined;
  for (const san of linha.lances.slice(0, passo)) {
    const l = partida.move(san);
    ultimo = [l.from, l.to];
  }
  return (
    <section className="treino">
      <Tabuleiro
        fen={partida.fen()}
        orientacao={linha.cor === 'brancas' ? 'w' : 'b'}
        ultimo={ultimo}
      />
      <div className="painel">
        <Escolha
          rotulo="Linha"
          valor={linha.id!}
          opcoes={linhas!.map((l) => [l.id!, `${l.cor === 'brancas' ? '♔' : '♚'} ${l.nome}`])}
          aoMudar={(v) => {
            setId(v);
            setPasso(0);
          }}
        />
        <p>{ideiaDe(linha.nome) ?? 'Linha adicionada por você.'}</p>
        <div className="botoes">
          <button data-atalho="Home" onClick={() => setPasso(0)}>
            Início
          </button>
          <button data-atalho="ArrowLeft" onClick={() => setPasso(Math.max(0, passo - 1))}>
            Anterior
          </button>
          <button
            data-atalho="ArrowRight"
            onClick={() => setPasso(Math.min(linha.lances.length, passo + 1))}
          >
            Avançar
          </button>
        </div>
        <p className="lances">{paraPgn(linha.lances.slice(0, passo))}</p>
      </div>
    </section>
  );
}

function Treinar() {
  const linhas = useRepertorio();
  const [grupo, setGrupo] = useState<Grupo>('caro');
  const cor: Cor = grupo === 'brancas' ? 'brancas' : 'pretas';
  const [atual, setAtual] = useState<Posicao | null>(null);
  const [vazio, setVazio] = useState(false);
  const [aviso, setAviso] = useState('');
  const [errou, setErrou] = useState(false);
  const [rodada, setRodada] = useState(0);
  const { placar, anotar } = useSessao('aberturas', `treino-${grupo}`);
  const posicoes = useMemo(() => {
    const doGrupo = (linhas ?? []).filter((l) => grupoDaLinha(l) === grupo);
    const lista = posicoesDoRepertorio(doGrupo, cor);
    // A Siciliana responde ao mesmo 1.e4 da Caro-Kann: revisões separadas.
    return grupo === 'siciliana' ? lista.map((p) => ({ ...p, id: `${p.id}:sic` })) : lista;
  }, [linhas, grupo, cor]);

  // Quanto da Caro-Kann já foi visto, para saber a hora de passar à Siciliana.
  const caro = useLiveQuery(async () => {
    const todas = await banco.repertorio.toArray();
    const lista = posicoesDoRepertorio(
      todas.filter((l) => grupoDaLinha(l) === 'caro'),
      'pretas',
    );
    const vistas = await banco.cartoes.bulkGet(lista.map((p) => p.id));
    const firmes = vistas.filter((c) => c && c.estabilidade > 0).length;
    return lista.length ? Math.round((100 * firmes) / lista.length) : 0;
  }, []);

  useEffect(() => {
    if (!posicoes.length) return;
    let cancelado = false;
    void banco.cartoes
      .where('modulo')
      .equals('aberturas')
      .toArray()
      .then((cartoes) => {
        if (cancelado) return;
        const proxima = proximaPosicao(posicoes, new Map(cartoes.map((c) => [c.id, c])));
        setAtual(proxima);
        setVazio(!proxima);
        setErrou(false);
      });
    return () => {
      cancelado = true;
    };
  }, [posicoes, rodada]);

  function responder(san: string) {
    if (!atual) return;
    const certo = atual.respostas.includes(san);
    if (!errou) {
      anotar(certo);
      void revisarCartao(atual.id, 'aberturas', certo);
    }
    if (certo) {
      setAviso(`Certo: ${san}.`);
      setRodada((r) => r + 1);
    } else {
      setErrou(true);
      setAviso(`Não é do seu repertório. Jogue ${atual.respostas.join(' ou ')}.`);
    }
  }

  const fen = atual?.fen ?? new Chess().fen();
  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        orientacao={cor === 'brancas' ? 'w' : 'b'}
        aoMover={
          atual && !vazio
            ? (de, para, p) => {
                const lance = new Chess(atual.fen)
                  .moves({ verbose: true })
                  .find((l) => l.from === de && l.to === para && l.promotion === p);
                if (lance) responder(lance.san);
              }
            : undefined
        }
      />
      <div className="painel">
        <Escolha
          rotulo="Repertório"
          valor={grupo}
          opcoes={GRUPOS}
          aoMudar={(g) => {
            setGrupo(g);
            setAtual(null);
            setVazio(false);
            setAviso('');
          }}
        />
        <p>
          Caro-Kann aprendida: {caro ?? 0}%.
          {(caro ?? 0) >= 80 ? ' Hora de começar a Siciliana!' : ' A Siciliana vem depois.'}
        </p>
        {vazio ? (
          <p>
            Tudo em dia! Nenhuma posição para revisar agora.{' '}
            <button
              data-atalho="n"
              onClick={() => {
                setAtual(sortear(posicoes));
                setVazio(false);
              }}
            >
              Treinar mesmo assim
            </button>
          </p>
        ) : (
          atual && (
            <>
              <p>
                <strong>{atual.nome}</strong>
              </p>
              <p className="lances">{paraPgn(atual.caminho) || 'Posição inicial.'}</p>
              <CampoLance
                aoEnviar={(t) => {
                  const r = atual.respostas
                    .map((s) => avaliarSan(t, s, atual.fen))
                    .findIndex((a) => a.certo);
                  responder(r >= 0 ? atual.respostas[r] : t);
                }}
              />
            </>
          )
        )}
        <p role="status">{aviso}</p>
        <Placar {...placar} />
      </div>
    </section>
  );
}

function Nomes() {
  const { dados, erro } = useDados<LinhaAbertura>('aberturas');
  const [rodada, setRodada] = useState(0);
  const [resultado, setResultado] = useState<string | null>(null);
  const { placar, anotar } = useSessao('aberturas', 'nomes');
  const questao = useMemo(() => {
    void rodada;
    if (!dados) return null;
    // Linhas curtas e sem subvariantes são as que vale a pena saber de nome.
    const conhecidas = dados.filter(
      ([, nome, pgn]) => !nome.includes(',') && pgn.split(' ').length <= 12,
    );
    const certa = sortear(conhecidas);
    const outras = embaralhar(conhecidas.filter((a) => a[1] !== certa[1]));
    const opcoes = [...new Set([certa[1], ...outras.map((a) => a[1])])].slice(0, 4);
    return { pgn: certa[2], eco: certa[0], certa: certa[1], opcoes: embaralhar(opcoes) };
  }, [dados, rodada]);

  if (!questao) return <p>{erro || 'Carregando aberturas…'}</p>;
  const partida = new Chess();
  partida.loadPgn(questao.pgn);
  return (
    <section className="treino">
      <Tabuleiro fen={partida.fen()} />
      <div className="painel">
        <p className="lances">{questao.pgn}</p>
        <p>Que abertura é esta? (nomes em inglês, como no Lichess)</p>
        <div className="botoes">
          {questao.opcoes.map((nome, i) => (
            <button
              data-atalho={'asdf'[i]}
              key={nome}
              disabled={resultado !== null}
              onClick={() => {
                const certo = nome === questao.certa;
                anotar(certo);
                setResultado(`${certo ? 'Certo' : 'Errado'}: ${questao.certa} (${questao.eco}).`);
              }}
            >
              {nome}
            </button>
          ))}
        </div>
        <p role="status">{resultado}</p>
        <button
          data-atalho="n"
          onClick={() => {
            setRodada((r) => r + 1);
            setResultado(null);
          }}
        >
          Próxima
        </button>
        <Placar {...placar} />
      </div>
    </section>
  );
}

function Editor() {
  const linhas = useRepertorio();
  const [cor, setCor] = useState<Cor>('pretas');
  const [nome, setNome] = useState('');
  const [pgn, setPgn] = useState('');
  const [aviso, setAviso] = useState('');

  async function adicionar(texto: string, nomeBase: string) {
    try {
      const novas = linhasDoPgn(texto);
      if (!novas.length) throw new Error('Nenhum lance encontrado.');
      await banco.repertorio.bulkAdd(
        novas.map((lances, i) => ({
          cor,
          nome: novas.length > 1 ? `${nomeBase} (${i + 1})` : nomeBase,
          lances,
        })),
      );
      setAviso(`${novas.length} linha(s) adicionada(s).`);
      setPgn('');
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'PGN inválido.');
    }
  }

  async function arquivo(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) await adicionar(await f.text(), nome || f.name.replace(/\.pgn$/i, ''));
  }

  function exportar() {
    const texto = (linhas ?? [])
      .map(
        (l) =>
          `[Event "${l.nome.replace(/"/g, "'")}"]\n[Site "${l.cor}"]\n\n${paraPgn(l.lances)} *`,
      )
      .join('\n\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([texto], { type: 'application/x-chess-pgn' }));
    link.download = 'repertorio.pgn';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  return (
    <section className="painel">
      <Escolha rotulo="Cor" valor={cor} opcoes={CORES} aoMudar={setCor} />
      <label className="escolha">
        Nome da linha
        <input value={nome} onChange={(e) => setNome(e.target.value)} />
      </label>
      <label className="escolha">
        PGN (aceita variantes entre parênteses)
        <textarea rows={4} value={pgn} onChange={(e) => setPgn(e.target.value)} />
      </label>
      <div className="botoes">
        <button data-atalho="j" onClick={() => adicionar(pgn, nome || 'Minha linha')}>
          Adicionar
        </button>
        <label data-atalho="i" className="botao">
          Importar arquivo PGN
          <input type="file" accept=".pgn,text/plain" onChange={arquivo} />
        </label>
        <button data-atalho="x" onClick={exportar}>
          Exportar PGN
        </button>
      </div>
      <p role="status">{aviso}</p>
      <ul className="lista">
        {linhas
          ?.filter((l) => l.cor === cor)
          .map((l) => (
            <li key={l.id}>
              <span>
                <strong>{l.nome}</strong> {paraPgn(l.lances)}
              </span>
              <button
                aria-label={`Apagar ${l.nome}`}
                onClick={() =>
                  window.confirm(`Apagar a linha "${l.nome}"?`) && banco.repertorio.delete(l.id!)
                }
              >
                Apagar
              </button>
            </li>
          ))}
      </ul>
    </section>
  );
}

function posicaoApos(lances: string[]) {
  const partida = new Chess();
  let ultimo: [string, string] | undefined;
  for (const san of lances) {
    const l = partida.move(san);
    ultimo = [l.from, l.to];
  }
  return { fen: partida.fen(), ultimo };
}

function Armadilhas() {
  const [indice, setIndice] = useState(0);
  const armadilha = ARMADILHAS[indice];
  const lances = armadilha.pgn.split(' ');
  const [passo, setPasso] = useState(0);
  const [treinando, setTreinando] = useState(false);
  const [aviso, setAviso] = useState('');
  const { placar, anotar } = useSessao('aberturas', 'armadilhas');
  const { fen, ultimo } = posicaoApos(lances.slice(0, passo));
  const vezDe = passo % 2 === 0 ? 'brancas' : 'pretas';

  function reiniciar(treino: boolean) {
    setPasso(0);
    setTreinando(treino);
    setAviso('');
  }

  /** No treino, o usuário joga o lado de quem arma e o app responde pelo outro. */
  function tentar(san: string) {
    if (san !== lances[passo]) {
      anotar(false);
      setAviso(`Não é este. O lance é ${lances[passo]}.`);
      return;
    }
    let proximo = passo + 1;
    if (proximo < lances.length) proximo++;
    setPasso(proximo);
    setAviso('Certo.');
    if (proximo >= lances.length) {
      anotar(true);
      setAviso('Armadilha completa!');
    }
  }

  function comecarTreino() {
    reiniciar(true);
    if (armadilha.quem === 'pretas') setPasso(1);
  }

  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        ultimo={ultimo}
        orientacao={armadilha.quem === 'brancas' ? 'w' : 'b'}
        aoMover={
          treinando && passo < lances.length && vezDe === armadilha.quem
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
        <Escolha
          rotulo="Armadilha"
          valor={indice}
          opcoes={ARMADILHAS.map((a, i) => [i, `${a.abertura}: ${a.nome}`])}
          aoMudar={(i) => {
            setIndice(i);
            reiniciar(false);
          }}
        />
        <p>
          Armam as {armadilha.quem}. {armadilha.explicacao}
        </p>
        {treinando ? (
          <>
            {passo < lances.length && <CampoLance aoEnviar={(t) => tentar(t)} />}
            <button data-atalho="r" onClick={() => reiniciar(false)}>
              Voltar ao estudo
            </button>
          </>
        ) : (
          <div className="botoes">
            <button data-atalho="ArrowLeft" onClick={() => setPasso(Math.max(0, passo - 1))}>
              Anterior
            </button>
            <button
              data-atalho="ArrowRight"
              onClick={() => setPasso(Math.min(lances.length, passo + 1))}
            >
              Avançar
            </button>
            <button data-atalho="j" onClick={comecarTreino}>
              Treinar
            </button>
          </div>
        )}
        <p className="lances">{paraPgn(lances.slice(0, passo))}</p>
        <p role="status">{aviso}</p>
        <Placar {...placar} />
      </div>
    </section>
  );
}

function Temas() {
  const [indice, setIndice] = useState(0);
  const tema = TEMAS_DE_ABERTURA[indice];
  const { fen, ultimo } = posicaoApos(tema.pgn.split(' '));
  return (
    <section className="treino">
      <Tabuleiro fen={fen} ultimo={ultimo} orientacao={tema.cor === 'brancas' ? 'w' : 'b'} />
      <div className="painel">
        <Escolha
          rotulo="Tema"
          valor={indice}
          opcoes={TEMAS_DE_ABERTURA.map((t, i) => [i, t.nome])}
          aoMudar={setIndice}
        />
        <p className="lances">{paraPgn(tema.pgn.split(' '))}</p>
        <ul>
          {tema.ideias.map((ideia) => (
            <li key={ideia}>{ideia}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Aberturas() {
  return (
    <Abas
      opcoes={[
        ['Treinar', Treinar],
        ['Aprender', Aprender],
        ['Armadilhas', Armadilhas],
        ['Temas', Temas],
        ['Quiz de nomes', Nomes],
        ['Repertório', Editor],
      ]}
    />
  );
}
