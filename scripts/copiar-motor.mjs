// Copia o Stockfish (GPL-3.0) do pacote npm para public/motor.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/motor', { recursive: true });
for (const arquivo of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  copyFileSync(`node_modules/stockfish/bin/${arquivo}`, `public/motor/${arquivo}`);
}
copyFileSync('node_modules/stockfish/Copying.txt', 'public/motor/LICENCA-stockfish.txt');
