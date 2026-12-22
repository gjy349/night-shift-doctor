import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const CASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = pathToFileURL(path.join(CASE,'night-shift.html')).href;
const PORT = 9336, sleep = ms => new Promise(r => setTimeout(r, ms)), DIR = path.join(CASE,'tests','.cdp');
fs.rmSync(DIR, { recursive: true, force: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + DIR,
  '--window-size='+(process.env.WS||'1710,1120'), '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', BASE]);
let ws, id = 0; const waits = new Map();
const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; waits.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value;
for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find(t => t.type === 'page' && t.url.includes('night-shift')); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch (e) { } await sleep(200); }
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { const w = waits.get(m.id); waits.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); } };
await new Promise(r => ws.onopen = r);
await send('Runtime.enable');
await sleep(2600);
await ev(`$('soloBtn').click(); sStart(0,false);`);
await sleep(500);
await ev(`S.qs=[...S.qs].filter(x=>x.type==='TYPE'); S.i=0; sAsk();`);
await sleep(900);
const r = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(CASE,'shots','solo_type_'+((process.env.WS||'1710,1120').replace(',','x'))+'.png'), Buffer.from(r.data, 'base64'));
console.log(await ev(`({id:S.cur.id, audio:!!S.cur.audio, listen:getComputedStyle($('sp-listen')).display})`));
ws.close(); chrome.kill();
