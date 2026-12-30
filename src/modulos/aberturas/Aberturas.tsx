import { Chess } from 'chess.js';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { avaliarSan } from '../../core/notacao';
import { Aviso } from '../../ui/Aviso';
import { apelido, irPara, useRota } from '../../ui/rota';
import { Linha } from './Linha';
import { linhasDoPgn, paraPgn } from '../../core/pgn';
import {
  chaveDoFen,
  dominio,
  grupoDaLinha,
  sufixoDoGrupo,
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
      if (!(await banco.perfil.get('repertorio-semeado'))) {
        await banco.repertorio.bulkAdd(
          REPERTORIO_PADRAO.map(({ cor, nome, pgn }) => ({ cor, nome, lances: pgn.split(' ') })),
        );
        await banco.perfil.put({ chave: 'repertorio-semeado', valor: true });
      }
      // Versões antigas terminavam a linha do London entregando o bispo.
      await banco.repertorio.toCollection().modify((l) => {
        const padrao = REPERTORIO_PADRAO.find((x) => x.nome === l.nome);
        if (padrao && l.nome.startsWith('Contra 1.d4: London') && l.lances.at(-1) === 'Bf5') {
          l.lances = padrao.pgn.split(' ');
        }
      });
    });
  }, []);
  return useLiveQuery(() => banco.repertorio.toArray(), []);
}

const ideiaDe = (nome: string) => REPERTORIO_PADRAO.find((l) => l.nome === nome)?.ideia;

interface Cartaz {
  id: string;
  titulo: string;
  texto: string;
  rodape?: string;
  progresso?: number;
}

function Galeria({ aba, grupos }: { aba: string; grupos: [string, Cartaz[]][] }) {
  return (
    <>
      {grupos.map(([nome, cartazes]) => (
        <section key={nome}>
          <h2>{nome}</h2>
          <ul className="galeria">
            {cartazes.map((c) => (
              <li key={c.id}>
                <a href={`#/aberturas/${aba}/${c.id}`}>
                  <strong>{c.titulo}</strong>
                  <span>{c.texto}</span>
                  {c.rodape && <small>{c.rodape}</small>}
                  {c.progresso !== undefined && (
                    <span className="progresso">
                      <progress max={100} value={c.progresso} />
                      <small>{c.progresso}% aprendida</small>
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

const semPrefixo = (nome: string) => nome.replace(/^(Caro-Kann|Siciliana|Contra 1\.d4): /, '');

function Linhas() {
  const linhas = useRepertorio();
  const [, , item] = useRota();
  const cartoes = useLiveQuery(async () => {
    const lista = await banco.cartoes.where('modulo').equals('aberturas').toArray();
    return new Map(lista.map((c) => [c.id, c]));
  }, []);
  if (!linhas) return <p>Carregando…</p>;

  const escolhida = linhas.find((l) => String(l.id) === item);
  if (escolhida) {
    return (
      <Linha
        key={escolhida.id}
        voltar={() => irPara('aberturas', 'linhas')}
        linha={{
          nome: escolhida.nome,
          lances: escolhida.lances,
          lado: escolhida.cor,
          ideia: ideiaDe(escolhida.nome) ?? 'Linha adicionada por você.',
          cartao: sufixoDoGrupo(grupoDaLinha(escolhida)),
        }}
      />
    );
  }

  const grupos = GRUPOS.map(([grupo, nome]): [string, Cartaz[]] => [
    nome,
    linhas
      .filter((l) => grupoDaLinha(l) === grupo)
      .map((l) => ({
        id: String(l.id),
        titulo: semPrefixo(l.nome),
        texto: ideiaDe(l.nome) ?? 'Linha adicionada por você.',
        rodape: paraPgn(l.lances.slice(0, 6)),
        progresso: dominio(l, cartoes ?? new Map()),
      })),
  ]).filter(([, lista]) => lista.length);
  return <Galeria aba="linhas" grupos={grupos} />;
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
    return lista.map((p) => ({ ...p, id: p.id + sufixoDoGrupo(grupo) }));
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
        <Aviso texto={aviso} />
        <Placar {...placar} />
      </div>
    </section>
  );
}

const finalDe = (pgn: string) => chaveDoFen(posicaoApos(pgn.split(' ')).fen);

function sortearQuestao() {
  const certa = sortear(REPERTORIO_PADRAO);
  const final = finalDe(certa.pgn);
  const outras = embaralhar(
    REPERTORIO_PADRAO.filter((l) => l.cor === certa.cor && finalDe(l.pgn) !== final),
  ).slice(0, 3);
  return { certa, opcoes: embaralhar([certa, ...outras]).map((l) => l.nome) };
}

function Quiz() {
  const [questao, setQuestao] = useState(sortearQuestao);
  const [resultado, setResultado] = useState<string | null>(null);
  const { placar, anotar } = useSessao('aberturas', 'quiz');
  const { fen, ultimo } = posicaoApos(questao.certa.pgn.split(' '));
  const certo = resultado?.startsWith('Certo');

  return (
    <section className="treino">
      <Tabuleiro
        fen={fen}
        ultimo={ultimo}
        orientacao={questao.certa.cor === 'brancas' ? 'w' : 'b'}
        selo={resultado === null ? undefined : certo ? 'bom' : 'ruim'}
      />
      <div className="painel">
        <h2>Que linha do seu repertório é esta?</h2>
        <p className="lances">{paraPgn(questao.certa.pgn.split(' '))}</p>
        <div className="opcoes">
          {questao.opcoes.map((nome, i) => (
            <button
              key={nome}
              data-atalho={'asdf'[i]}
              className={
                resultado !== null && nome === questao.certa.nome ? 'opcao-certa' : undefined
              }
              disabled={resultado !== null && nome !== questao.certa.nome}
              onClick={() => {
                if (resultado !== null) return;
                const acertou = nome === questao.certa.nome;
                anotar(acertou);
                setResultado(`${acertou ? 'Certo' : 'Errado'}: ${questao.certa.nome}.`);
              }}
            >
              {nome}
            </button>
          ))}
        </div>
        <Aviso texto={resultado} />
        {resultado !== null && <p className="ideia">{questao.certa.ideia}</p>}
        <button
          data-atalho="n"
          onClick={() => {
            setQuestao(sortearQuestao());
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
      <Aviso texto={aviso} />
      <ul className="lista">
        {linhas
          ?.filter((l) => l.cor === cor)
          .map((l) => (
            <li key={l.id}>
              <details>
                <summary>
                  <strong>{l.nome}</strong> <small>({l.lances.length} meios-lances)</small>
                </summary>
                <p className="lances">{paraPgn(l.lances)}</p>
              </details>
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
  const [, , item] = useRota();
  const escolhida = ARMADILHAS.find((a) => apelido(a.nome) === item);
  if (escolhida) {
    return (
      <Linha
        key={item}
        voltar={() => irPara('aberturas', 'armadilhas')}
        linha={{
          nome: escolhida.nome,
          lances: escolhida.pgn.split(' '),
          lado: escolhida.quem,
          ideia: escolhida.explicacao,
        }}
      />
    );
  }
  const grupos = [...new Set(ARMADILHAS.map((a) => a.abertura))].map((abertura) => {
    const cartazes = ARMADILHAS.filter((a) => a.abertura === abertura).map((a) => ({
      id: apelido(a.nome),
      titulo: a.nome,
      texto: a.explicacao,
      rodape: `Armam as ${a.quem}`,
    }));
    return [abertura, cartazes] as [string, Cartaz[]];
  });
  return <Galeria aba="armadilhas" grupos={grupos} />;
}

function Temas() {
  const [, , item] = useRota();
  const tema = TEMAS_DE_ABERTURA.find((t) => apelido(t.nome) === item);
  if (!tema) {
    const cartazes = TEMAS_DE_ABERTURA.map((t) => ({
      id: apelido(t.nome),
      titulo: t.nome,
      texto: t.ideias[0],
    }));
    return <Galeria aba="temas" grupos={[['Planos típicos', cartazes]]} />;
  }
  const { fen, ultimo } = posicaoApos(tema.pgn.split(' '));
  return (
    <section className="treino">
      <Tabuleiro fen={fen} ultimo={ultimo} orientacao={tema.cor === 'brancas' ? 'w' : 'b'} />
      <div className="painel">
        <button data-atalho="v" onClick={() => irPara('aberturas', 'temas')}>
          Voltar à lista
        </button>
        <h2>{tema.nome}</h2>
        <p className="lances">{paraPgn(tema.pgn.split(' '))}</p>
        <ul className="ideias">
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
        ['Linhas', Linhas],
        ['Revisar', Treinar],
        ['Armadilhas', Armadilhas],
        ['Temas', Temas],
        ['Quiz', Quiz],
        ['Editar', Editor],
      ]}
    />
  );
}
