// Gera public/data a partir das bases abertas (CC0) do Lichess.
// Uso: node scripts/gerar-dados.mjs --puzzles <trecho.csv.zst>
import { closeSync, openSync, readSync, writeFileSync } from 'node:fs';
import { zstdDecompressSync } from 'node:zlib';

const POR_FAIXA = 200; // puzzles por faixa de 100 pontos
// Começo do arquivo, baixado antes com:
// curl -r 0-29999999 -o trecho.zst https://database.lichess.org/lichess_db_puzzle.csv.zst
const TRECHO = process.argv[process.argv.indexOf('--puzzles') + 1 || Infinity];

// O arquivo é pzstd: cada quadro zstd é precedido de um quadro "pulável" com o seu tamanho.
// Basta baixar o começo e descompactar os quadros completos.
async function puzzles() {
  if (!TRECHO) throw new Error('uso: node scripts/gerar-dados.mjs --puzzles <trecho.csv.zst>');
  const arquivo = openSync(TRECHO, 'r');
  const ler = (pos, n) => {
    const b = Buffer.alloc(n);
    return b.subarray(0, readSync(arquivo, b, 0, n, pos));
  };
  const faixas = new Map();
  for (let r = 600; r < 2200; r += 100) faixas.set(r, []);
  let resto = '';
  let pos = 0;
  for (;;) {
    const cabecalho = ler(pos, 12);
    if (cabecalho.length < 12 || cabecalho.readUInt32LE(0) !== 0x184d2a50) break;
    const tamanho = cabecalho.readUInt32LE(8);
    const comprimido = ler(pos + 12, tamanho);
    if (comprimido.length < tamanho) break;
    const quadro = zstdDecompressSync(comprimido);
    pos += 12 + tamanho;
    const linhas = (resto + quadro.toString()).split('\n');
    resto = linhas.pop();
    for (const linha of linhas) {
      const [id, fen, lances, rating, , popularidade, jogadas, temas] = linha.split(',');
      const faixa = faixas.get(Math.floor(Number(rating) / 100) * 100);
      if (!faixa || faixa.length >= POR_FAIXA) continue;
      if (Number(popularidade) < 90 || Number(jogadas) < 1000) continue;
      faixa.push([id, fen, lances, Number(rating), temas]);
    }
  }
  closeSync(arquivo);
  const todos = [...faixas.values()].flat();
  if (!todos.length) throw new Error('nenhum puzzle lido');
  writeFileSync('public/data/puzzles.json', JSON.stringify(todos));
  console.log(`puzzles: ${todos.length}, lidos ${(pos / 1e6).toFixed(1)} MB`);
}

await puzzles();
