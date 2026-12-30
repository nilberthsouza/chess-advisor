export type Tom = 'bom' | 'quase' | 'ruim' | 'neutro';

const BOM =
  /^(certo|armadilha completa|linha completa|sequência completa|objetivo cumprido|você venceu|empate seguro|bom lance|backup (exportado|restaurado)|\d+ linha)/i;
const RUIM =
  /^(errado|errou|não |lance ilegal|você acertou \d|você chegou|xeque-mate\.|tempo esgotado|faltou|é um lance legal|faltaram|segundo o motor|o arquivo|o backup|o motor não|\S+ não é um salto)/i;

/** Cor do retorno ao usuário, a partir da mensagem. */
export const tomDe = (texto: string): Tom =>
  /^linha completa, com/i.test(texto)
    ? 'quase'
    : BOM.test(texto)
      ? 'bom'
      : RUIM.test(texto)
        ? 'ruim'
        : 'neutro';
