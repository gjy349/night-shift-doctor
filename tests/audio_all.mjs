import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const CASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = pathToFileURL(path.join(CASE,'night-shift.html')).href;
const PORT = 9337, sleep = ms => new Promise(r => setTimeout(r, ms)), DIR = path.join(CASE,'tests','.cdp');
fs.rmSync(DIR, { recursive: true, force: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + DIR,
  '--window-size=1200,700', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', URL]);
let ws, id = 0; const waits = new Map();
const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; waits.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
async function ev(e, aw = true) { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: aw }); if (r.exceptionDetails) throw new Error('EVAL: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; }
for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find(t => t.type === 'page' && t.url.includes('night-shift')); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch (e) { } await sleep(200); }
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { const w = waits.get(m.id); waits.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); } };
await new Promise(r => ws.onopen = r);
await send('Runtime.enable');
await sleep(2500);

const ids = await ev(`Object.keys(CLIPS)`);
const bad = [];
for (const q of ids) {
  const r = await ev(`(async ()=>{
    const a = new Audio(CLIPS['${q}']);
    let err = null; a.onerror = ()=> err = 'error';
    try{ await a.play(); }catch(e){ err = 'play:'+e.name; }
    await new Promise(r=>setTimeout(r, 420));
    const adv = a.currentTime;
    a.pause();
    return { id:'${q}', dur: DUR['${q}'], adv:+adv.toFixed(2), err, ready:a.readyState, len:a.duration };
  })()`);
  const flag = (!r.adv || r.err) ? 'BAD ' : 'ok  ';
  if (r.err || !r.adv) bad.push(r);
  console.log(flag, JSON.stringify(r));
}
console.log('\nBAD:', bad.length, JSON.stringify(bad));
ws.close(); chrome.kill();
