import { execSync } from 'node:child_process';

try {
  execSync('git config core.hooksPath .githooks', { stdio: 'ignore' });
} catch {
  // Fora de um repositório git (ex.: download em zip): nada a instalar.
}
