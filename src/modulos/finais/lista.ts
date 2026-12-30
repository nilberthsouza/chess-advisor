export interface Final {
  id: string;
  nome: string;
  grupo: string;
  fen: string;
  /** Cor que o usuário joga. */
  cor: 'w' | 'b';
  objetivo: 'vencer' | 'empatar';
  licao: string;
  /** Vantagem mínima (centipeões) para considerar a vitória mantida. */
  limiar?: number;
}

const f = (
  id: string,
  grupo: string,
  nome: string,
  fen: string,
  cor: 'w' | 'b',
  objetivo: 'vencer' | 'empatar',
  licao: string,
): Final => ({ id, grupo, nome, fen, cor, objetivo, licao });

const BASICO = '1. Mates e regras básicas';
const PEOES = '2. Finais de peões';
const TORRES = '3. Torres';
const AVANCADO = '4. Avançado';

const FINAIS_BASE: Final[] = [
  f(
    'dama',
    BASICO,
    'Mate de Dama',
    '8/8/8/4k3/8/8/8/3QK3 w - - 0 1',
    'w',
    'vencer',
    'Restrinja o rei com a dama a um salto de cavalo de distância, leve-o à borda e só então aproxime o seu rei. Cuidado com o afogamento.',
  ),
  f(
    'torre',
    BASICO,
    'Mate de Torre',
    '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
    'w',
    'vencer',
    'A torre corta o rei inimigo; o seu rei busca a oposição. Quando os reis estão frente a frente, o xeque da torre empurra o rei uma fileira.',
  ),
  f(
    'quadrado',
    BASICO,
    'Regra do quadrado',
    '8/8/8/7k/P7/8/8/7K w - - 0 1',
    'w',
    'vencer',
    'Desenhe um quadrado do peão até a casa de promoção. Se o rei defensor não consegue entrar nele, o peão corre sozinho.',
  ),
  f(
    'oposicao',
    PEOES,
    'Casas-chave',
    '4k3/8/8/8/8/4K3/4P3/8 w - - 0 1',
    'w',
    'vencer',
    'O rei vai na frente do peão. Conquiste uma das casas-chave usando a oposição e só então avance o peão.',
  ),
  f(
    'oposicao-defesa',
    PEOES,
    'Defender com a oposição',
    '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1',
    'b',
    'empatar',
    'Fique na frente do peão. Quando recuar, recue em linha reta, para poder tomar a oposição de novo.',
  ),
  f(
    'peao-torre',
    PEOES,
    'Peão de torre',
    '7k/8/6K1/7P/8/8/8/8 b - - 0 1',
    'b',
    'empatar',
    'Com peão de torre, o rei defensor no canto não pode ser expulso: é empate.',
  ),
  f(
    'lucena',
    TORRES,
    'Posição de Lucena',
    '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
    'w',
    'vencer',
    'Construa a “ponte”: afaste o rei inimigo, leve a torre à quarta fileira, saia com o seu rei e use a torre para bloquear os xeques.',
  ),
  f(
    'philidor',
    TORRES,
    'Posição de Philidor',
    '4k3/7R/r7/3KP3/8/8/8/8 b - - 0 1',
    'b',
    'empatar',
    'Mantenha a torre na sexta fileira (a terceira do seu lado). Quando o peão avançar para ela, vá para o fundo e dê xeques por trás.',
  ),
  f(
    'vancura',
    TORRES,
    'Posição de Vancura',
    'R7/6k1/P4r2/8/8/8/6K1/8 b - - 0 1',
    'b',
    'empatar',
    'Ataque o peão pelo lado, mantendo a torre adversária presa à defesa dele. O rei fica em g7 ou h7.',
  ),
  f(
    'torre-peao',
    TORRES,
    'Torre contra peão',
    '7R/8/8/8/1kp5/8/8/4K3 w - - 0 1',
    'w',
    'vencer',
    'Traga o rei para a frente do peão. A torre corta o rei defensor ou ataca o peão por trás.',
  ),
  f(
    'dama-peao',
    AVANCADO,
    'Dama contra peão na sétima',
    '1Q6/8/8/6K1/8/8/3pk3/8 w - - 0 1',
    'w',
    'vencer',
    'Com peão central ou de cavalo: dê xeques até o rei ficar na frente do peão e aproxime o seu rei um passo de cada vez.',
  ),
  f(
    'bispos-opostos',
    AVANCADO,
    'Bispos de cores opostas',
    '8/4k3/8/3P4/4PK2/2b5/8/5B2 b - - 0 1',
    'b',
    'empatar',
    'Bloqueie os peões nas casas que o bispo adversário não controla. Mesmo com peões a menos, costuma ser empate.',
  ),
  f(
    'bispo-cavalo',
    AVANCADO,
    'Bispo e Cavalo',
    '8/8/8/4k3/8/8/8/2B1KN2 w - - 0 1',
    'w',
    'vencer',
    'O mate só sai no canto da cor do bispo. Leve o rei à borda e conduza-o em “W” com o cavalo até o canto certo.',
  ),
  f(
    'reti',
    AVANCADO,
    'Estudo de Réti',
    '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
    'w',
    'empatar',
    'O rei persegue dois objetivos ao mesmo tempo andando na diagonal: alcançar o peão h e apoiar o próprio peão.',
  ),
  f(
    'saavedra',
    AVANCADO,
    'Posição de Saavedra',
    '8/8/1KP5/3r4/8/8/8/k7 w - - 0 1',
    'w',
    'vencer',
    'O peão vence uma torre: fuja dos xeques na coluna certa e, no momento final, promova a torre em vez de dama.',
  ),
];

/** Nestes o motor vê a vitória só tarde: avalia bem abaixo do normal mesmo jogando certo. */
const LIMIARES: Record<string, number> = { 'bispo-cavalo': 100, saavedra: 150 };

export const FINAIS = FINAIS_BASE.map((x) => ({ ...x, limiar: LIMIARES[x.id] }));
