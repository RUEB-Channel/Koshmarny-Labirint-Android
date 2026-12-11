const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const androidAssets = path.resolve(root, '../Koshmarny_Labirint_Android/app/src/main/assets');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'three.bundle.js'), 'utf8');
const renderer = fs.readFileSync(path.join(root, 'three-renderer.js'), 'utf8');
const externalScripts = '<script src="./three.bundle.js"></script>\n<script src="./three-renderer.js"></script>';

if (!source.includes(externalScripts)) {
  throw new Error('Could not find the Three.js script tags in windows/index.html');
}
if (bundle.includes('</script') || renderer.includes('</script')) {
  throw new Error('A Three.js source file contains an inline script terminator');
}

const standalone = source.replace(
  externalScripts,
  `<script>\n${bundle}\n</script>\n<script>\n${renderer}\n</script>`
);

fs.mkdirSync(androidAssets, { recursive: true });
fs.writeFileSync(path.join(androidAssets, 'index.html'), standalone);
