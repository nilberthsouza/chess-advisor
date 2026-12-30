import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Lista os arquivos gerados, para o app guardá-los e funcionar offline. */
function listarArquivos(): Plugin {
  return {
    name: 'listar-arquivos',
    generateBundle(_, pacote) {
      this.emitFile({
        type: 'asset',
        fileName: 'arquivos.json',
        source: JSON.stringify(Object.keys(pacote).filter((n) => n.startsWith('assets/'))),
      });
    },
  };
}

export default defineConfig({
  base: '/chess-advisor/',
  plugins: [react(), listarArquivos()],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
