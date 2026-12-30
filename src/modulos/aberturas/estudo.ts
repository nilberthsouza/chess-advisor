export interface Armadilha {
  nome: string;
  abertura: string;
  pgn: string;
  /** Quem arma a armadilha. */
  quem: 'brancas' | 'pretas';
  explicacao: string;
}

export const ARMADILHAS: Armadilha[] = [
  {
    nome: 'Mate afogado do cavalo em d6',
    abertura: 'Caro-Kann',
    pgn: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2 Ngf6 Nd6#',
    quem: 'brancas',
    explicacao:
      'Não caia: com a dama branca em e2, o peão e7 está cravado. Em vez de 5...Ngf6, jogue 5...Ndf6.',
  },
  {
    nome: 'Armadilha do Elefante',
    abertura: 'Contra 1.d4',
    pgn: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8',
    quem: 'pretas',
    explicacao:
      'O cavalo de f6 parece cravado, mas 6...Nxd5! devolve a dama com o xeque em b4 e sobra uma peça para as pretas.',
  },
  {
    nome: 'Armadilha de Lasker (Contragambito Albin)',
    abertura: 'Contra 1.d4',
    pgn: 'd4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3 Bxb4 exf2+ Ke2 fxg1=N+',
    quem: 'pretas',
    explicacao:
      'Depois de 4.e3?, a subpromoção a cavalo com xeque é o golpe: promover a dama não daria nada.',
  },
  {
    nome: 'Gambito Englund',
    abertura: 'Contra 1.d4',
    pgn: 'd4 e5 dxe5 Nc6 Nf3 Qe7 Bf4 Qb4+ Bd2 Qxb2 Bc3 Bb4 Qd2 Bxc3 Qxc3 Qc1#',
    quem: 'pretas',
    explicacao:
      'Funciona só se as brancas jogarem 6.Bc3?. Contra 6.Nc3 as pretas ficam pior: é arma de bullet.',
  },
  {
    nome: 'Armadilha Siberiana',
    abertura: 'Siciliana (Gambito Smith-Morra)',
    pgn: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 e6 Bc4 Qc7 O-O Nf6 Qe2 Ng4 h3 Nd4 Nxd4 Qh2#',
    quem: 'pretas',
    explicacao: '9...Nd4! tira o defensor de h2. Se o cavalo for capturado, a dama dá mate.',
  },
  {
    nome: 'Mate de Legal',
    abertura: '1.e4 e5',
    pgn: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',
    quem: 'brancas',
    explicacao:
      'A cravada era falsa: entregando a dama, três peças menores dão mate. Se 5...dxe5, recupere com 6.Qxg4.',
  },
  {
    nome: 'Fegatello (Fígado Frito)',
    abertura: 'Italiana',
    pgn: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3',
    quem: 'brancas',
    explicacao: 'O rei preto é arrastado ao centro. Pressione d5 com Nc3, depois O-O e Re1.',
  },
  {
    nome: 'Gambito Blackburne',
    abertura: 'Italiana',
    pgn: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#',
    quem: 'pretas',
    explicacao:
      'Não caia: contra 3...Nd4 não capture em e5. Jogue 4.Nxd4 exd4 5.O-O e fique melhor.',
  },
  {
    nome: 'Defesa contra o mate do pastor',
    abertura: '1.e4 e5',
    pgn: 'e4 e5 Qh5 Nc6 Bc4 g6 Qf3 Nf6',
    quem: 'brancas',
    explicacao: '3...g6 afasta a dama e 4...Nf6 fecha a coluna f. Depois as pretas ganham tempos.',
  },
];

export interface Tema {
  nome: string;
  pgn: string;
  cor: 'brancas' | 'pretas';
  ideias: string[];
}

export const TEMAS_DE_ABERTURA: Tema[] = [
  {
    nome: 'Caro-Kann: romper com ...c5',
    pgn: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2',
    cor: 'pretas',
    ideias: [
      'O bispo de c8 sai antes de ...e6.',
      'Ataque a base da cadeia (d4) com ...c5.',
      'O cavalo vai por e7 ou d7 para f5 e c6.',
    ],
  },
  {
    nome: 'Contra 1.d4: Eslava',
    pgn: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5',
    cor: 'pretas',
    ideias: [
      'Mesma estrutura da Caro-Kann: ...c6 sustenta d5 e o bispo sai livre.',
      'Depois de ...dxc4, o bispo em f5 controla e4.',
      'Rupturas: ...c5 ou ...e5 quando estiver desenvolvido.',
    ],
  },
  {
    nome: 'Contra o London',
    pgn: 'd4 d5 Bf4 c5 e3 Nc6 c3 Qb6',
    cor: 'pretas',
    ideias: [
      'O bispo saiu de c1, então b2 fica fraco: ...Qb6.',
      '...c5 pressiona d4 cedo.',
      '...Nh5 caça o bispo de f4.',
    ],
  },
  {
    nome: 'Siciliana: Dragão Acelerado',
    pgn: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6',
    cor: 'pretas',
    ideias: [
      'O bispo em g7 domina a diagonal longa.',
      'Quando possível, ...d5 de uma vez iguala o jogo.',
      'A coluna c semiaberta é da sua torre; o contrajogo é na ala da dama.',
    ],
  },
  {
    nome: 'Italiana: plano c3, d3 e d4',
    pgn: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3',
    cor: 'brancas',
    ideias: [
      'Cavalo b1-d2-f1-g3, rumo a f5.',
      'Prepare d4 só com o rei seguro e as peças prontas.',
      'O bispo recua para b3 e evita trocas.',
    ],
  },
  {
    nome: 'Peão isolado em d4',
    pgn: 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5',
    cor: 'pretas',
    ideias: [
      'Bloqueie a casa d5 com um cavalo.',
      'Troque peças menores: nos finais o peão isolado é fraco.',
      'Cuidado com o avanço d5 das brancas e com ataques na ala do rei.',
    ],
  },
];
