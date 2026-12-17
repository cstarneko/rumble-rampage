import { readFileSync, writeFileSync } from 'node:fs';

const text = file => readFileSync(file, 'utf8');
const data = (type, bytes) => `data:${type};base64,${bytes.toString('base64')}`;
const inlineArt = source => source.replace(/art\/\w+\.(png|webp|svg)/g, (file, ext) =>
  data(ext === 'svg' ? 'image/svg+xml' : `image/${ext}`, readFileSync(file)));
const imports = {};
const study = process.argv.includes('--hud-study') ? 'hud' : process.argv.includes('--break-study') ? 'break' : null;
const library = '../references/character/class';
for (const name of ['combat', 'aetheria', 'routines', 'world', 'castArt', 'cast', 'landscape', 'input', 'effects', 'audio', 'hud', 'crystal', 'gait', 'scene']) {
  const source = inlineArt(text(`${name}.js`).replaceAll("from './", "from '"));
  imports[`${name}.js`] = data('text/javascript', Buffer.from(source));
}
let css = text('crystal.css');
if (study) {
  imports['live-crystal.js'] = imports['crystal.js'];
  imports['crystal.js'] = data('text/javascript', Buffer.from(text(`${library}/${study}-study.js`)));
  css += '\n' + text(`${library}/${study}-study.css`);
  if (study === 'break') {
    imports['live-world.js'] = imports['world.js'];
    const world = text(`${library}/break-world.mjs`).replaceAll('../../../phaser-preview/world.js', 'live-world.js');
    imports['world.js'] = data('text/javascript', Buffer.from(world));
  }
}
const runtime = readFileSync('node_modules/phaser/dist/phaser.min.js');
const html = text('index.html')
  .replace('<link rel="stylesheet" href="hud.css">', () => `<style>${inlineArt(text('hud.css'))}</style>`)
  .replace('<link rel="stylesheet" href="crystal.css">', () => `<style>${css}</style>`)
  .replace('node_modules/phaser/dist/phaser.min.js', data('text/javascript', runtime))
  .replace('<script type="module" src="scene.js"></script>', () =>
    `<script type="importmap">${JSON.stringify({ imports })}</script>
<script type="module">import 'scene.js';</script>
<!-- ${text('node_modules/phaser/LICENSE.md')}
${text('node_modules/eventemitter3/LICENSE')} -->`);
const review = study === 'hud' ? 'Vanguard-HUD-Review' : 'Break-Review';
writeFileSync(study ? `${library}/${review}.html` : 'Bellwood.html', html);
