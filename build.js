// Builds the game from src/ into two shapes:
//   docs/       the installable web app that GitHub Pages serves (three.js bundled, service worker, manifest, icons)
//   index.html  one self-contained page that loads three.js from a CDN (for embedding; not committed)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const r = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const PARTS = ['gfx.js', 'room.js', 'play.js', '_model.js', 'people.js', '_judge.js', 'shop.js', 'stations.js', 'rites.js', 'pos.js', 'lab.js', 'main.js'];
const TITLE = 'Dial In Coffee Bar', ABOUT = 'A first-person coffee bar simulator. Weigh the beans, grind, stir, tamp and pull the shot.';
const page = pwa => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no${pwa ? ', viewport-fit=cover' : ''}">
<title>${TITLE}</title>
${pwa ? `<meta name="description" content="${ABOUT}">
<meta name="theme-color" content="#163b39">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Dial In">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="icons/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
` : ''}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&family=DM+Mono:wght@400;500&family=Familjen+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
${r('style.css')}
</style>
</head>
<body>
<canvas id="gl" aria-label="Coffee bar, first-person view. Drag to look, tap to pick things up, press and hold to pour."></canvas>
<div id="vig"></div>
<div id="joy" class="off" role="application" aria-label="Move"><i></i></div>
<script src="${pwa ? 'three.min.js' : 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'}"></script>
<script>
'use strict';
${PARTS.map(r).join('\n')}
</script>
${pwa ? `<script>if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });</script>
` : ''}</body>
</html>
`;
// the embeddable single page
fs.writeFileSync(path.join(__dirname, 'index.html'), page(false));
// the installable app
const out = path.join(__dirname, 'docs'), html = page(true), three = fs.readFileSync(path.join(__dirname, 'vendor', 'three.min.js'));
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html); fs.writeFileSync(path.join(out, 'three.min.js'), three); fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.copyFileSync(path.join(__dirname, 'pwa', 'manifest.webmanifest'), path.join(out, 'manifest.webmanifest'));
for (const f of fs.readdirSync(path.join(__dirname, 'pwa', 'icons'))) fs.copyFileSync(path.join(__dirname, 'pwa', 'icons', f), path.join(out, 'icons', f));
// the service worker's version is a fingerprint of what it serves, so a new build replaces the saved copy
const ver = crypto.createHash('sha1').update(html).update(three).update(fs.readFileSync(path.join(__dirname, 'pwa', 'sw.js'))).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(out, 'sw.js'), fs.readFileSync(path.join(__dirname, 'pwa', 'sw.js'), 'utf8').replace('__VERSION__', ver));
console.log('built', html.length, 'version', ver);
