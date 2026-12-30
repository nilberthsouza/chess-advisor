import { useEffect, useRef, useState } from 'react';
import { irPara } from './rota';

/** `g` seguido da letra abre a tela. */
export const DESTINOS: Record<string, string> = {
  i: '',
  n: 'notacao',
  c: 'calculo',
  f: 'finais',
  a: 'aberturas',
  m: 'memoria',
  x: 'cego',
  t: 'tabuleiro',
  d: 'dados',
};

export const teclaDe = (modulo: string) =>
  Object.keys(DESTINOS).find((k) => DESTINOS[k] === modulo)!;

const NOMES_TECLAS: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', Home: 'Home' };

const um = <T extends Element>(seletor: string) => document.querySelector<T & HTMLElement>(seletor);

const visivel = (el: HTMLElement) => el.getClientRects().length > 0;

/** Botão da tela ligado à tecla. A escolha de promoção tem prioridade. */
function botaoDe(tecla: string): HTMLElement | undefined {
  const k = CSS.escape(tecla);
  for (const raiz of ['[data-promocao]', 'main', 'header']) {
    const achado = [...document.querySelectorAll<HTMLElement>(`${raiz} [data-atalho="${k}"]`)].find(
      (el) => visivel(el) && !(el as HTMLButtonElement).disabled,
    );
    if (achado) return achado;
  }
}

function moverNaGrade(casa: HTMLElement, tecla: string): boolean {
  const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[tecla];
  if (!passo) return false;
  const casas = [...casa.parentElement!.querySelectorAll<HTMLElement>('.casa')];
  casas[casas.indexOf(casa) + passo]?.focus();
  return true;
}

/** Atalhos globais e janela de ajuda (`?`). */
export function Atalhos() {
  const janela = useRef<HTMLDialogElement>(null);
  const [daTela, setDaTela] = useState<[string, string][]>([]);

  useEffect(() => {
    let prefixo = 0; // instante em que `g` foi apertado
    let coluna = ''; // letra da casa digitada na grade

    function abrirAjuda() {
      const lista = [...document.querySelectorAll<HTMLElement>('main [data-atalho]')]
        .filter(visivel)
        .map((el): [string, string] => [
          NOMES_TECLAS[el.dataset.atalho!] ?? el.dataset.atalho!,
          el.textContent?.trim() || el.getAttribute('aria-label') || '',
        ]);
      setDaTela(lista);
      janela.current?.showModal();
    }
    window.addEventListener('abrir-atalhos', abrirAjuda);

    function aoTeclar(e: KeyboardEvent) {
      // Nunca disputar com os atalhos do próprio navegador.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target as HTMLElement;
      if (janela.current?.open) return;
      if (alvo.matches('input:not([type=file]), textarea, select')) {
        if (e.key === 'Escape') alvo.blur();
        return;
      }
      if (alvo.matches('.casa') && moverNaGrade(alvo, e.key)) {
        e.preventDefault();
        return;
      }
      const tecla = e.key.length === 1 ? e.key.toLowerCase() : e.key;

      if (prefixo && Date.now() - prefixo < 1500 && tecla in DESTINOS) {
        prefixo = 0;
        irPara(DESTINOS[tecla]);
        e.preventDefault();
        return;
      }
      prefixo = 0;

      // Com a grade de casas na tela, digitar "e4" toca na casa e4.
      if (um('main .grade')) {
        if (/^[a-h]$/.test(tecla)) {
          coluna = tecla;
          return;
        }
        if (coluna && /^[1-8]$/.test(tecla)) {
          um(`main .grade [data-casa="${coluna}${tecla}"]`)?.click();
          coluna = '';
          e.preventDefault();
          return;
        }
        coluna = '';
      }

      if (tecla === 'g') prefixo = Date.now();
      else if (tecla === '?') abrirAjuda();
      else if (tecla === '/') {
        um('main .campo input')?.focus();
        e.preventDefault();
      } else if (tecla === 'o') {
        const listas = [...document.querySelectorAll<HTMLSelectElement>('main select')];
        const atual = listas.indexOf(document.activeElement as HTMLSelectElement);
        listas[(atual + 1) % listas.length]?.focus();
        e.preventDefault();
      } else if (tecla === '[' || tecla === ']') {
        const pecas = [...document.querySelectorAll<HTMLElement>('main [data-paleta] button')];
        const atual = pecas.findIndex((p) => p.getAttribute('aria-pressed') === 'true');
        const passo = tecla === ']' ? 1 : -1;
        pecas[(atual + passo + pecas.length) % pecas.length]?.click();
      } else {
        const botao = botaoDe(tecla);
        if (botao) {
          e.preventDefault();
          botao.click();
        }
      }
    }
    window.addEventListener('keydown', aoTeclar);
    return () => {
      window.removeEventListener('keydown', aoTeclar);
      window.removeEventListener('abrir-atalhos', abrirAjuda);
    };
  }, []);

  const gerais: [string, string][] = [
    ['?', 'Esta ajuda'],
    ['g i', 'Início'],
    ['g n', 'Notação'],
    ['g c', 'Cálculo'],
    ['g f', 'Finais'],
    ['g a', 'Aberturas'],
    ['g m', 'Memória'],
    ['g x', 'Xadrez cego'],
    ['g t', 'Tabuleiro'],
    ['g d', 'Dados'],
    ['t', 'Trocar tema'],
    ['1 – 6', 'Abas da tela'],
    ['/', 'Digitar o lance'],
    ['Esc', 'Sair do campo'],
    ['o', 'Próxima lista de opções'],
    ['a1 – h8', 'Tocar a casa (grades)'],
    ['setas', 'Andar pela grade focada'],
    ['[ ]', 'Trocar a peça (memória)'],
  ];

  const tabela = (linhas: [string, string][]) => (
    <dl>
      {linhas.map(([tecla, nome], i) => (
        <div key={i}>
          <dt>
            <kbd>{tecla}</kbd>
          </dt>
          <dd>{nome}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <dialog ref={janela} className="ajuda" aria-labelledby="titulo-ajuda">
      <h2 id="titulo-ajuda">Atalhos de teclado</h2>
      {daTela.length > 0 && (
        <>
          <h3>Nesta tela</h3>
          {tabela(daTela)}
        </>
      )}
      <h3>Em todo o app</h3>
      {tabela(gerais)}
      <form method="dialog">
        <button className="principal">Fechar</button>
      </form>
    </dialog>
  );
}
