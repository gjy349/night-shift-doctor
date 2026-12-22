import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const CASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = pathToFileURL(path.join(CASE,'night-shift.html')).href;
const PORT = 9333;
const sleep = ms => new Promise(r => setTimeout(r, ms));

fs.rmSync(path.join(CASE,'tests','.cdp-solo'), { recursive: true, force: true });
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + path.join(CASE,'tests','.cdp'), '--window-size=1476,784', '--mute-audio',
  '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', URL]);

let ws, id = 0; const waits = new Map(); const errors = [];
function send(method, params = {}) {
  return new Promise((res, rej) => {
    const i = ++id; waits.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
}
async function ev(expression, awaitPromise = false) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (r.exceptionDetails) throw new Error('EVAL: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}
const fails = [];
function ok(cond, label, extra = '') {
  console.log((cond ? 'PASS ' : 'FAIL ') + label + (extra ? '  ' + extra : ''));
  if (!cond) fails.push(label);
}
async function connect() {
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find(t => t.type === 'page' && t.url.includes('night-shift'));
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { }
    await sleep(200);
  }
  throw new Error('no target');
}

const wsUrl = await connect();
ws = new WebSocket(wsUrl);
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && waits.has(m.id)) { const w = waits.get(m.id); waits.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); }
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
};
await new Promise(r => ws.onopen = r);
await send('Runtime.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await sleep(2600);

/* 清掉上一轮存档，保证从零开始 */
await ev(`try{ localStorage.removeItem(SKEY); }catch(e){}`);
await send('Page.reload', { ignoreCache: true });
await sleep(2600);

/* ---------- 0. 结构 ---------- */
const ids = ['soloBtn', 's-home', 's-play', 's-result', 's-grid', 's-back', 's-mute', 'sp-listen',
  'sp-clock', 'sp-hearts', 'sp-body', 'sp-stem', 'sr-next', 'sr-retry', 'sr-grid', 'sr-stars', 'sr-meta', 'p-hearts', 'toast'];
ok(await ev(`['${ids.join("','")}'].every(i=>!!document.getElementById(i))`), '所有新增元素存在');
ok(await ev(`document.querySelectorAll('.screen').length===6`), '六个 screen 就位');

/* ---------- 1. 首页 → 单人 ---------- */
await ev(`$('soloBtn').click()`);
await sleep(350);
ok(await ev(`$('s-home').classList.contains('on')`), '进入单人首页');
ok(await ev(`document.querySelectorAll('#s-grid .wcard').length===5`), '五张关卡卡');
ok(await ev(`document.querySelectorAll('#s-grid .wcard.lock').length===4`), '后四关默认锁定');

/* ---------- 2. 钩子 ---------- */
await ev(`window.__plays=0; const op=HTMLMediaElement.prototype.play;
HTMLMediaElement.prototype.play=function(){ window.__plays++; return op.call(this); };`);
await ev(`window.__ans=function(correct=true){
  const q=S.cur; if(!q) return 'noq';
  if(q.type==='CHOOSE'){
    const want = correct ? q.answer : S.opts.find(o=>o!==q.answer);
    const b=[...document.querySelectorAll('#spOpts .opt')].find(x=>x.querySelector('.txt').textContent===want);
    if(!b) return 'noopt'; b.click(); return 'ok';
  }
  if(q.type==='TYPE'){ S.typed = correct ? String(q.answer) : String(Number(q.answer)+7); sSubmitType(); return 'ok'; }
  if(q.type==='DRAG'){
    const seq = correct ? String(q.answer).split('') : String(q.answer).split('').reverse();
    for(const ch of seq){
      const b=[...document.querySelectorAll('#spTray .tile')].find(x=>!x.classList.contains('used') && x.textContent===ch);
      if(!b) return 'notile:'+q.answer; b.click();
    }
    return 'ok';
  }
  return 'unknown:'+q.type;
};`);

/* ---------- 3. 第一关全对 ---------- */
await ev(`document.querySelector('.wcard[data-w="0"]').click()`);
await sleep(600);
ok(await ev(`$('s-play').classList.contains('on')`), '进入答题屏');
ok(await ev(`$('sp-hearts').textContent==='❤❤❤'`), '三条命初始');
ok(await ev(`$('sp-idx').textContent==='1 / 8'`), '首关 8 题', await ev(`$('sp-idx').textContent`));
const lim = await ev(`[S.total, $('sp-clock').textContent]`);
ok(lim[0] >= 12 && Number(lim[1]) > 0, '每题独立倒计时', JSON.stringify(lim));

const seqInfo = [];
for (let i = 0; i < 8; i++) {
  const t = await ev(`S.cur.type`);
  seqInfo.push(t);
  const r = await ev(`__ans(true)`);
  if (r !== 'ok') { ok(false, '答题模拟 ' + i + ' ' + t, r); break; }
  await sleep(1900);
}
ok(seqInfo.length === 8, '八题全部作答', seqInfo.join(','));
ok(await ev(`$('s-result').classList.contains('on')`), '结算屏出现');
const stars = await ev(`$('sr-stars').textContent`);
ok(stars === '★★★', '零错且够快＝三星', stars);
ok(await ev(`(sStars['W1']||0)===3`), 'W1 记录 3 星');
ok(await ev(`!!sBest['W1']`), '记录最好用时', await ev(`$('sr-meta').textContent.replace(/\\s+/g,' ')`));
ok(await ev(`$('sr-wrong').textContent.indexOf('Flawless')>=0`), '零错不给错题回顾');
ok(await ev(`window.__plays>0`), '音频真的被调用', String(await ev(`window.__plays`)));
ok(await ev(`sAud.paused===true`), '判题后音频已停（不串台）');

/* ---------- 4. 重玩：同批题、换顺序 ---------- */
const set1 = await ev(`JSON.stringify(sSets['W1'])`);
const order1 = await ev(`JSON.stringify(S.qs.map(q=>q.id))`);
await ev(`$('sr-retry').click()`);
await sleep(400);
const order2 = await ev(`JSON.stringify(S.qs.map(q=>q.id))`);
ok(set1 === await ev(`JSON.stringify(sSets['W1'])`), '重玩沿用同一批题');
const a = JSON.parse(order1), b = JSON.parse(order2);
ok(a.slice().sort().join() === b.slice().sort().join() && order1 !== order2, '题目顺序被重新打乱',
  `${order1} → ${order2}`);
ok(await ev(`S.i===0 && S.hearts===3 && S.ans.length===0`), '重玩状态已重置');

/* ---------- 5. 失败：扣光三条命 → 急诊 → 0 星 ---------- */
await ev(`S.hearts=1; sHearts();`);
await ev(`__ans(false)`);
await sleep(1400);
ok(await ev(`$('timeup').classList.contains('on')`), '心扣光进急诊动画');
await sleep(8800);
ok(await ev(`$('s-result').classList.contains('on')`), '急诊结束后回结算');
ok(await ev(`$('sr-stars').textContent==='☆☆☆'`), '失败 0 星', await ev(`$('sr-title').textContent`));
ok(await ev(`(sStars['W1']||0)===3`), '失败不清掉已得星级');
ok(await ev(`$('sr-wrong').textContent.length>20`), '失败也列错题回顾');

/* ---------- 6. 关卡盘解锁 ---------- */
await ev(`$('sr-grid').click()`);
await sleep(350);
ok(await ev(`document.querySelectorAll('#s-grid .wcard.lock').length===3`), '第二关已解锁');
ok(await ev(`$('s-stars').textContent==='3'`), '星级合计 3');
ok(await ev(`document.querySelector('.wcard[data-w="0"]').textContent.includes('best')`), '卡片显示最好用时');

/* ---------- 7. 回团队版，音频不残留 ---------- */
await ev(`$('s-back').click()`);
await sleep(300);
ok(await ev(`$('home').classList.contains('on')`), '回到团队首页');
ok(await ev(`sAud.paused===true && aud.paused===true`), '切回团队后没有音频在播');

/* ---------- 8. 团队版三条命 ---------- */
await ev(`state.seat=1; state.cards[0]='W1'; state.seats[0].ward='W1'; startRun();`);
await sleep(2800);
ok(await ev(`$('p-hearts').textContent==='❤❤❤'`), '团队版开局三心');
await ev(`judge(false)`);
await sleep(200);
ok(await ev(`$('p-hearts').textContent==='❤❤♡'`), '答错扣一心');
await sleep(1600);
await ev(`judge(false)`);
await sleep(1700);
await ev(`judge(false)`);
await sleep(2200);
ok(await ev(`$('timeup').classList.contains('on')`), '三错直接进急诊');
ok(await ev(`state.seats[0].left===0 && state.seats[0].done===true`), '该座位成绩清零并结束');
await sleep(9200);
ok(await ev(`$('home').classList.contains('on')`), '急诊结束回首页');
ok(await ev(`$('boardBtn').style.display==='none'`), '未全部完成不出总榜');

/* ---------- 9. 控制台 ---------- */
ok(errors.length === 0, '无 JS 报错', errors.slice(0, 3).join(' | '));
console.log('\n=== FAILS: ' + fails.length + ' ===');
if (fails.length) console.log(fails.join('\n'));
ws.close(); chrome.kill();
process.exit(fails.length ? 1 : 0);
