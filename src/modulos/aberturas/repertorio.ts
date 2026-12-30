export interface LinhaPadrao {
  cor: 'brancas' | 'pretas';
  nome: string;
  pgn: string;
  ideia: string;
}

const preta = (nome: string, pgn: string, ideia: string): LinhaPadrao => ({
  cor: 'pretas',
  nome,
  pgn,
  ideia,
});
const branca = (nome: string, pgn: string, ideia: string): LinhaPadrao => ({
  cor: 'brancas',
  nome,
  pgn,
  ideia,
});

export const REPERTORIO_PADRAO: LinhaPadrao[] = [
  preta(
    'Caro-Kann: Avanço',
    'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Nd7 O-O Ne7',
    'Tire o bispo de c8 antes de jogar ...e6. Depois ataque a cadeia de peões pela base com ...c5.',
  ),
  preta(
    'Caro-Kann: Clássica',
    'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6',
    'Desenvolva o bispo para f5, preserve-o em h7 e monte ...e6, ...Nd7, ...Ngf6. Posição sólida.',
  ),
  preta(
    'Caro-Kann: Troca',
    'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7 Nd2 e6',
    'Estrutura simétrica: desenvolva com naturalidade, ative o bispo de c8 por g4 e use a coluna c.',
  ),
  preta(
    'Caro-Kann: Panov-Botvinnik',
    'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6 O-O O-O',
    'Jogue contra o peão isolado de d4: controle d5 e troque peças menores.',
  ),
  preta(
    'Caro-Kann: Fantasia',
    'e4 c6 d4 d5 f3 e6 Nc3 Bb4 Bf4 Ne7',
    'Não abra o centro cedo. ...e6 mantém a solidez e ...Bb4 pressiona o cavalo que defende e4.',
  ),
  preta(
    'Caro-Kann: Dois Cavalos',
    'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d4 Nf6',
    'Troque o bispo por f3 e construa a muralha ...c6, ...d5, ...e6.',
  ),
  preta(
    'Caro-Kann: 2.d3',
    'e4 c6 d3 d5 Nd2 e5 Ngf3 Bd6 g3 Nf6 Bg2 O-O',
    'Sem pressão no centro, ocupe-o com ...d5 e ...e5.',
  ),
  preta(
    'Caro-Kann: 2.Ne2',
    'e4 c6 Ne2 d5 e5 Bf5 Ng3 Bg6 h4 h6',
    'Desenvolva o bispo para fora da cadeia e tenha a casa h7 pronta para ele.',
  ),
  preta(
    'Contra 1.d4: Eslava principal',
    'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O',
    '...c6 sustenta d5 como na Caro-Kann. Capture em c4 e ponha o bispo em f5.',
  ),
  preta(
    'Contra 1.d4: Eslava das trocas',
    'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5 e3 e6',
    'Estrutura simétrica: desenvolva o bispo para f5 antes de ...e6.',
  ),
  preta(
    'Contra 1.d4: London',
    'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qxb6 axb6',
    'Pressione b2 cedo. Na troca de damas, recapture com o peão a: a coluna a fica aberta para a torre.',
  ),
  preta(
    'Contra 1.d4: London com 2.Nf3',
    'd4 d5 Nf3 Nf6 Bf4 c5 e3 Nc6 c3 Qb6 Qb3 c4 Qxb6 axb6',
    'O mesmo plano vale quando as brancas começam por Nf3.',
  ),
  preta(
    'Contra 1.d4: Colle e e3',
    'd4 d5 Nf3 Nf6 e3 Bf5 Bd3 e6 O-O Bd6',
    'Saia com o bispo para f5 antes de fechar com ...e6 e aceite a troca.',
  ),
  preta(
    'Contra 1.d4: Trompowsky',
    'd4 d5 Bg5 h6 Bh4 c6 e3 Qb6',
    'Pergunte ao bispo com ...h6 e ataque b2.',
  ),
  preta(
    'Siciliana: Dragão Acelerado',
    'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6 Bc4 O-O',
    'Bispo em g7 e ...d5 quando der. Depois de 7.Bc4, ...O-O e ...Qa5.',
  ),
  preta(
    'Siciliana: Alapin',
    'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2 Nc6 O-O cxd4 cxd4 Be7',
    'Com c3 no tabuleiro, o cavalo branco não vai a c3: a dama fica segura em d5.',
  ),
  preta(
    'Siciliana: Fechada',
    'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
    'Copie o fianqueto e jogue na ala da dama com ...Rb8 e ...b5.',
  ),
  preta(
    'Siciliana: Smith-Morra recusado',
    'e4 c5 d4 cxd4 c3 Nf6 e5 Nd5 Nf3 Nc6 cxd4 d6',
    'Recusar o gambito com ...Nf6 transpõe para uma Alapin tranquila.',
  ),
  branca(
    'Italiana (contra 1...e5)',
    'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6 Bb3 Ba7 Nbd2',
    'Italiana lenta: c3 e d3, rei seguro, cavalo por d2-f1-g3 e só depois o avanço d4.',
  ),
  branca(
    'Italiana: Dois Cavalos',
    'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3',
    'd3 mantém tudo defendido. O plano é o mesmo da Italiana lenta.',
  ),
  branca(
    'Petroff',
    'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Be7 O-O Nc6 c4',
    'Primeiro recue o cavalo, depois ataque o cavalo de e4 com d4, Bd3 e c4.',
  ),
  branca(
    'Siciliana Alapin: 2...d5',
    'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6 Be2 Nc6 O-O cxd4 cxd4',
    'c3 prepara d4 e um centro forte, com pouca teoria.',
  ),
  branca(
    'Siciliana Alapin: 2...Nf6',
    'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 Nb6 Bb5',
    'O peão e5 ganha espaço; o bispo vai a b5 quando o cavalo sai de d5.',
  ),
  branca(
    'Francesa: Avanço',
    'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2',
    'Defenda d4 e use o espaço na ala do rei.',
  ),
  branca(
    'Caro-Kann: Troca (de brancas)',
    'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4',
    'Estrutura fácil de jogar: Bd3, c3, Bf4 e ataque na ala do rei.',
  ),
  branca(
    'Escandinava',
    'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6',
    'Ganhe tempo na dama com Nc3 e desenvolva rápido; Bd2 prepara descobertas.',
  ),
  branca(
    'Pirc',
    'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5',
    'Be3, Qd2 e f3, depois O-O-O e ataque com h4-h5.',
  ),
];
