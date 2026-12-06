import fs from 'node:fs';
import path from 'node:path';

const required = [
  'index.html',
  'README.md',
  'LICENSE',
  'package.json',
  'css/common.css',
  'css/style.css',
  'js/common.js',
  'js/game.js',
  'assets/icons/gamehub.svg',
  '.github/workflows/deploy.yml'
];

for (const file of required) {
  if (!fs.existsSync(path.resolve(file))) {
    console.error(`Missing required file: ${file}`);
    process.exit(1);
  }
}

const html = fs.readFileSync('index.html', 'utf8');
if (html.includes('../')) {
  console.error('Found disallowed ../ cross-repository path in index.html');
  process.exit(1);
}

for (const file of ['css/common.css', 'css/style.css', 'js/common.js', 'js/game.js']) {
  const size = fs.statSync(file).size;
  if (size < 50) {
    console.error(`File unexpectedly small: ${file} (${size} bytes)`);
    process.exit(1);
  }
}

const gameJs = fs.readFileSync('js/game.js', 'utf8');
if (!gameJs.includes('requestAnimationFrame')) {
  console.error('Missing requestAnimationFrame game loop in js/game.js');
  process.exit(1);
}

console.log('Smoke check passed: all required standalone files and relative paths verified.');
