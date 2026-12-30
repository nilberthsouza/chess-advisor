// Compila e publica dist/ na branch gh-pages (GitHub Pages). Uso: npm run publicar
import { execFileSync, execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

execSync('npm run build', { stdio: 'inherit' });
writeFileSync('dist/.nojekyll', '');

const autor = git('.', 'config', 'user.name');
const email = git('.', 'config', 'user.email');
const remoto = git('.', 'remote', 'get-url', 'origin');
const origem = git('.', 'rev-parse', '--short', 'HEAD');

git('dist', 'init', '-q', '-b', 'gh-pages');
git('dist', 'config', 'user.name', autor);
git('dist', 'config', 'user.email', email);
git('dist', 'config', 'core.autocrlf', 'false');
git('dist', 'add', '-A');
git('dist', 'commit', '-qm', `Publicação de ${origem}`);
git('dist', 'push', '-qf', remoto, 'gh-pages');
console.log('Publicado na branch gh-pages.');
