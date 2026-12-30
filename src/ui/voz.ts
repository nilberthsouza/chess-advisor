/** Voz é sempre opcional: onde o navegador não suporta, nada acontece. */
const PECAS: Record<string, string> = {
  K: 'rei',
  Q: 'dama',
  R: 'torre',
  B: 'bispo',
  N: 'cavalo',
};

export function lanceFalado(san: string): string {
  if (san.startsWith('O-O-O')) return 'roque grande';
  if (san.startsWith('O-O')) return 'roque pequeno';
  return san
    .replace(/=([QRBN])/, ' promove a $1')
    .replace('#', ' mate')
    .replace('+', ' xeque')
    .replace('x', ' toma ')
    .replace(/[KQRBN]/g, (l) => `${PECAS[l]} `)
    .replace(/([a-h])([1-8])/g, '$1 $2');
}

export function falar(texto: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = 'pt-BR';
  window.speechSynthesis.speak(fala);
}

type Reconhecedor = {
  lang: string;
  onresult: (e: { results: { 0: { transcript: string } }[] }) => void;
  onerror: () => void;
  start: () => void;
};

const janela = globalThis as unknown as {
  SpeechRecognition?: new () => Reconhecedor;
  webkitSpeechRecognition?: new () => Reconhecedor;
};

export const temDitado = () => Boolean(janela.SpeechRecognition ?? janela.webkitSpeechRecognition);

const FALADO: [RegExp, string][] = [
  [/roque grande/g, 'O-O-O'],
  [/roque( pequeno)?/g, 'O-O'],
  [/cavalo/g, 'N'],
  [/bispo/g, 'B'],
  [/torre/g, 'R'],
  [/dama|rainha/g, 'Q'],
  [/rei/g, 'K'],
  [/toma|captura|por|xis/g, 'x'],
  [/xeque|mate/g, ''],
  [/bê/g, 'b'],
  [/cê|sê/g, 'c'],
  [/dê/g, 'd'],
  [/efe/g, 'f'],
  [/gê/g, 'g'],
  [/agá/g, 'h'],
];

export function ditadoParaSan(texto: string): string {
  return FALADO.reduce((t, [de, para]) => t.replace(de, para), texto.toLowerCase())
    .replace(/o-o/g, 'O-O')
    .replace(/[\s.,]/g, '')
    .replace(/^([nbrqk])(?=[a-h1-8x][a-h1-8x])/, (l) => l.toUpperCase());
}

export function ouvir(aoOuvir: (texto: string) => void) {
  const Classe = janela.SpeechRecognition ?? janela.webkitSpeechRecognition;
  if (!Classe) return;
  const rec = new Classe();
  rec.lang = 'pt-BR';
  rec.onresult = (e) => aoOuvir(e.results[0][0].transcript);
  rec.onerror = () => {};
  rec.start();
}
