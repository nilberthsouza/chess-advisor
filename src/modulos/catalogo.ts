export interface Modulo {
  id: string;
  nome: string;
  descricao: string;
}

export const MODULOS: Modulo[] = [
  { id: 'notacao', nome: 'Notação', descricao: 'Ler e escrever lances e coordenadas.' },
  { id: 'calculo', nome: 'Cálculo', descricao: 'Calcular a linha inteira antes de mexer.' },
  { id: 'finais', nome: 'Finais', descricao: 'Mates básicos, oposição, Lucena e Philidor.' },
  {
    id: 'aberturas',
    nome: 'Aberturas',
    descricao: 'Repertório, armadilhas e temas com repetição espaçada.',
  },
  { id: 'memoria', nome: 'Memória', descricao: 'Reconstruir posições e partidas.' },
  { id: 'cego', nome: 'Xadrez cego', descricao: 'Jogar sem ver o tabuleiro.' },
];
