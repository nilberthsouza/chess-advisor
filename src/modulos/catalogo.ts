export interface Modulo {
  id: string;
  nome: string;
  descricao: string;
  icone: string;
}

export const MODULOS: Modulo[] = [
  { id: 'notacao', icone: '✎', nome: 'Notação', descricao: 'Ler e escrever lances e coordenadas.' },
  {
    id: 'calculo',
    icone: '♞',
    nome: 'Cálculo',
    descricao: 'Calcular a linha inteira antes de mexer.',
  },
  {
    id: 'finais',
    icone: '♚',
    nome: 'Finais',
    descricao: 'Mates básicos, oposição, Lucena e Philidor.',
  },
  {
    id: 'aberturas',
    icone: '♟',
    nome: 'Aberturas',
    descricao: 'Repertório, armadilhas e temas com repetição espaçada.',
  },
  { id: 'memoria', icone: '◈', nome: 'Memória', descricao: 'Reconstruir posições e partidas.' },
  { id: 'cego', icone: '◐', nome: 'Xadrez cego', descricao: 'Jogar sem ver o tabuleiro.' },
];
