import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const CASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = pathToFileURL(path.join(CASE,'night-shift.html')).href;
const PORT = 9338, sleep = ms => new Promise(r => setTimeout(r, ms)), DIR = path.join(CASE,'tests','.cdp');
fs.rmSync(DIR, { recursive: true, force: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, '--user-data-dir=' + DIR,
  '--window-size=1476,784', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', URL]);
let ws, id = 0; const waits = new Map(), errors = [];
const send = (m, p = {}) => new Promise((res, rej) => { const i = ++id; waits.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
async function ev(e) { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); if (r.exceptionDetails) throw new Error('EVAL: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; }
const fails = [];
const ok = (c, l, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + l + (x ? '  ' + x : '')); if (!c) fails.push(l); };
for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const p = l.find(t => t.type === 'page' && t.url.includes('night-shift')); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch (e) { } await sleep(200); }
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { const w = waits.get(m.id); waits.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || ''); };
await new Promise(r => ws.onopen = r);
await send('Runtime.enable');
await sleep(2500);
await ev(`try{localStorage.clear()}catch(e){}`);
await send('Page.reload', { ignoreCache: true }); await sleep(2500);

/* 单人：无音频题不显示按钮 */
await ev(`$('soloBtn').click(); sStart(0,false);`);
await sleep(500);
await ev(`S.qs=[...S.qs].sort((a,b)=>(a.audio?1:0)-(b.audio?1:0)); S.i=0; sAsk();`);
await sleep(400);
ok(await ev(`S.cur.audio===undefined || S.cur.audio==='' || S.cur.audio===null`), '当前是无音频题', await ev(`S.cur.id`));
ok(await ev(`getComputedStyle($('sp-listen')).display==='none'`), '无音频题隐藏 Listen again');
/* 有音频题显示 */
await ev(`S.qs=[...S.qs].sort((a,b)=>(b.audio?1:0)-(a.audio?1:0)); S.i=0; sAsk();`);
await sleep(500);
ok(await ev(`getComputedStyle($('sp-listen')).display!=='none'`), '有音频题显示 Listen again', await ev(`$('sp-listen').textContent`));

/* 旁注题干不展示给学生 */
await ev(`const q=DATA.wards[0].q.find(x=>/^（/.test(x.stem)); window.__qq=q; S.qs=[q]; S.i=0; sAsk();`);
await sleep(300);
const stemTxt = await ev(`$('sp-stem').textContent`);
ok(!stemTxt.includes('（'), '括号旁注不显示在题干', JSON.stringify(stemTxt));

/* 自动播放被拦 → 按钮变 Tap to play */
await ev(`window.__play0=HTMLMediaElement.prototype.play; window.__block=true;
HTMLMediaElement.prototype.play=function(){ return window.__block ? Promise.reject(new DOMException('blocked','NotAllowedError')) : window.__play0.call(this); };`);
await ev(`S.qs=[...DATA.wards[0].q.filter(x=>x.audio)]; S.i=0; sAsk();`);
await sleep(700);
ok(await ev(`$('sp-listen').textContent.includes('Tap to play')`), '播放被拦时提示 Tap to play', await ev(`$('sp-listen').textContent`));
await ev(`window.__block=false;`);
await ev(`$('sp-listen').click()`);
await sleep(600);
ok(await ev(`!/Tap to play/.test($('sp-listen').textContent)`), '点一下能真的播出来', await ev(`$('sp-listen').textContent`));

/* W5 一次播放提示 */
await ev(`clearInterval(S.timer); S.timer=null; S.judged=true; sStars={W1:3,W2:3,W3:3,W4:3}; renderSoloGrid(); sStart(4,false);`);
await sleep(600);
await ev(`S.qs=[...S.qs].sort((a,b)=>(b.audio?1:0)-(a.audio?1:0)); S.i=0; sAsk();`);
await sleep(500);
ok(await ev(`$('sp-note').textContent.includes('One play only')`), '第五关提示只听一次');
console.log(await ev(`({wi:S.wi, replay:S.replay, cfg:SOLO.wards[S.wi].replay, txt:$('sp-listen').textContent, dis:$('sp-listen').disabled})`));
ok(await ev(`$('sp-listen').disabled===true`), '第五关重听按钮禁用', await ev(`$('sp-listen').textContent`));

/* 放弃本关 */
await ev(`$('sp-x').click()`);
await sleep(400);
ok(await ev(`$('s-home').classList.contains('on')`), '✕ 能退回关卡盘');
ok(await ev(`sStars['W5']===undefined`), '放弃不计成绩');

/* 团队版无音频题也不显示按钮 */
await ev(`state.seat=1; state.cards[0]='W1'; state.seats[0].ward='W1'; startRun();`);
await sleep(2600);
await ev(`run.qs=[...run.qs].sort((a,b)=>(a.audio?1:0)-(b.audio?1:0)); run.idx=0; renderQ();`);
await sleep(300);
ok(await ev(`getComputedStyle($('listenBtn')).display==='none'`), '团队版无音频题隐藏按钮');
ok(errors.length === 0, '无 JS 报错', errors.slice(0, 2).join('|'));
console.log('\n=== FAILS: ' + fails.length + ' ===');
ws.close(); chrome.kill(); process.exit(fails.length ? 1 : 0);
