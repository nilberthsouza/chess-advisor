export interface Modulo {
  id: string;
  nome: string;
  descricao: string;
  fase: number;
}

export const MODULOS: Modulo[] = [
  { id: 'notacao', nome: 'Notação', descricao: 'Ler e escrever lances e coordenadas.', fase: 1 },
  {
    id: 'calculo',
    nome: 'Cálculo',
    descricao: 'Calcular a linha inteira antes de mexer.',
    fase: 3,
  },
  {
    id: 'finais',
    nome: 'Finais',
    descricao: 'Mates básicos, oposição, Lucena e Philidor.',
    fase: 5,
  },
  {
    id: 'aberturas',
    nome: 'Aberturas',
    descricao: 'Caro-Kann e 1.e4 com repetição espaçada.',
    fase: 4,
  },
  { id: 'memoria', nome: 'Memória', descricao: 'Reconstruir posições e partidas.', fase: 2 },
  { id: 'cego', nome: 'Xadrez cego', descricao: 'Jogar sem ver o tabuleiro.', fase: 2 },
];
