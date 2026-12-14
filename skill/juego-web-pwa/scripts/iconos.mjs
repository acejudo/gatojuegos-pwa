// Genera icon-192.png e icon-512.png a partir de un SVG, con un Chrome headless ya arrancado
// (--remote-debugging-port=9333; otro puerto: variable CDP_PORT). Node 22+, sin dependencias.
// Uso: node iconos.mjs <ruta/icon.svg> [tamaños=192,512]
// Los PNG se escriben junto al SVG como icon-<tamaño>.png.
import fs from 'node:fs';
import path from 'node:path';

const [,, svgPath, sizesArg] = process.argv;
if (!svgPath) { console.error('Uso: node iconos.mjs <icon.svg> [192,512]'); process.exit(2); }
const sizes = (sizesArg || '192,512').split(',').map(Number);
const svg = fs.readFileSync(svgPath, 'utf8');
const port = process.env.CDP_PORT || 9333;

const tgt = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json();
const ws = new WebSocket(tgt.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = m => { const x = JSON.parse(m.data); if (x.id && pending.has(x.id)) { pending.get(x.id)(x); pending.delete(x.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({id: i, method, params})); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

await send('Page.enable');
for (const s of sizes) {
  await send('Emulation.setDeviceMetricsOverride', {width: s, height: s, deviceScaleFactor: 1, mobile: false});
  const html = `<!doctype html><style>html,body{margin:0;background:transparent}img{display:block;width:${s}px;height:${s}px}</style>` +
    `<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`;
  await send('Page.navigate', {url: 'data:text/html;base64,' + Buffer.from(html).toString('base64')});
  await sleep(600);
  const shot = await send('Page.captureScreenshot', {format: 'png', clip: {x: 0, y: 0, width: s, height: s, scale: 1}});
  const out = path.join(path.dirname(svgPath), `icon-${s}.png`);
  fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  console.log('escrito', out);
}
await send('Target.closeTarget', {targetId: tgt.id});
process.exit(0);
