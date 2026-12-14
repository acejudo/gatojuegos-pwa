// Carga una página en un Chrome headless ya arrancado (--remote-debugging-port=9333),
// recoge consola, infracciones de CSP y peticiones, y guarda una captura de página completa.
//
// Uso: node cdp-check.mjs <url> <salida.png> [ancho=1000] [extra.js] [espera_ms=7000]
//   extra.js: expresión JS (puede ser una IIFE async) que se evalúa en la página antes de
//             la captura; su valor de retorno aparece en "extra". Úsalo para pulsar botones,
//             simular fetch o fijar textos que dependen de la hora.
// Requiere Node 22+ (fetch y WebSocket globales). Puerto distinto: variable CDP_PORT.
import fs from 'node:fs';

const [,, url, out, widthArg, extraFile, waitArg] = process.argv;
if (!url || !out) { console.error('Uso: node cdp-check.mjs <url> <salida.png> [ancho] [extra.js] [espera_ms]'); process.exit(2); }
const width = Number(widthArg || 1000);
const wait = Number(waitArg || 7000);
const port = process.env.CDP_PORT || 9333;

const tgt = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json();
const ws = new WebSocket(tgt.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let id = 0; const pending = new Map(); const events = [];
ws.onmessage = m => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  else if (msg.method) events.push(msg);
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({id: i, method, params})); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true});
  return r.result?.exceptionDetails ? {error: r.result.exceptionDetails.exception?.description} : r.result?.result?.value;
};

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: 1, mobile: false});
// El listener lo inyecta DevTools, así que la propia CSP de la página no lo bloquea
await send('Page.addScriptToEvaluateOnNewDocument', {source:
  `window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+(e.blockedURI||'inline')+' '+(e.sourceFile||'')+':'+(e.lineNumber||'')));`});
await send('Page.navigate', {url});
await sleep(wait);

const report = {url, width};
if (extraFile) { report.extra = await evaluate(fs.readFileSync(extraFile, 'utf8')); await sleep(1500); }

// Congelar animaciones CSS para que las capturas sean deterministas
await evaluate(`document.getAnimations().forEach(a=>a.cancel()); true`);
report.cspViolations = await evaluate('window.__csp');

const m = await send('Page.getLayoutMetrics');
report.height = Math.ceil(m.result.cssContentSize.height);
await send('Emulation.setDeviceMetricsOverride', {width, height: report.height, deviceScaleFactor: 1, mobile: false});
await sleep(500);
const shot = await send('Page.captureScreenshot', {format: 'png'});
fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));

report.console = [
  ...events.filter(e => e.method === 'Log.entryAdded').map(e => `[${e.params.entry.level}/${e.params.entry.source}] ${e.params.entry.text}`),
  ...events.filter(e => e.method === 'Runtime.consoleAPICalled').map(e => `[console.${e.params.type}] ` + e.params.args.map(a => a.value ?? a.description).join(' ')),
  ...events.filter(e => e.method === 'Runtime.exceptionThrown').map(e => '[excepción] ' + (e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text)),
];
report.requests = events.filter(e => e.method === 'Network.responseReceived').map(e => `${e.params.response.status} ${e.params.response.url.slice(0, 120)}`);
report.failed = events.filter(e => e.method === 'Network.loadingFailed').map(e => `${e.params.errorText} ${e.params.blockedReason || ''} ${e.params.corsErrorStatus?.corsError || ''}`.trim());

process.stdout.write(JSON.stringify(report, null, 1) + '\n');
await fetch(`http://127.0.0.1:${port}/json/close/${tgt.id}`);
ws.close();
await new Promise(r => { ws.onclose = r; setTimeout(r, 1000); });
