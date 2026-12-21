const app = document.getElementById('app');
const $ = (s, r = app) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const pick = a => a[Math.floor(Math.random() * a.length)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
let S = store.get('state2', null), ver0 = null, period = null, leave = null; if (S) FIT = S.fit || {}; // leave: 离开当前画面时要做的清理

/* ---------- 和服务端同步；断网时先记在本机，连上再补交 ---------- */
async function api(path, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch('/api/' + path, { signal: ctl.signal, ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    if (!r.ok) throw Object.assign(Error(r.status), { refused: r.status === 400 });
    S = await r.json(); FIT = S.fit || {}; store.set('state2', S);
    ver0 ??= S.ver;
    return S;
  } finally { clearTimeout(t) }
}
let syncing = null;
const sync = () => syncing ||= doSync().finally(() => syncing = null);
async function doSync() {
  let q; const got = {};
  while ((q = store.get('queue', [])).length) {
    try { const r = await api('done', q[0]); got[q[0].id] = r.got && { got: r.got, car: r.car, cycle: r.cycle, have: r.have } } catch (e) { if (!e.refused) throw e }
    store.set('queue', store.get('queue', []).filter(x => x.id !== q[0].id));
  }
  await api('state');
  return got;
}
async function finish(task, per) {
  const item = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), task, period: per, at: Date.now() };
  if (syncing) await syncing.catch(() => { });
  store.set('queue', [...store.get('queue', []), item]);
  const slot = S.slots[per].find(s => s.includes(task)), gift = taskOf(task)?.gift;
  const guess = gift ? !S.done.am.includes(task) && !S.done.pm.includes(task) : !!slot && !slotDone(slot, per);
  try { return (await sync())[item.id] || null }
  catch { // 断网：先按本机知道的情况估一个结果，连上后以电脑上的为准
    S.done[per].push(task); toast('没连上电脑，先记在这台设备上，连上后会自动补交');
    if (!guess) return null; if (gift) { S.tickets = (S.tickets || 0) + 1; return { got: 'gift' } }
    if (S.carToday) { S.free = (S.free || 0) + 1; return { got: 'mod' } }
    const n = S.next, have = n.have + 1; S.parts++; n.have = have % 3;
    if (have === 3) { S.carToday = true; S.owned[n.i] = n.cycle; S.lastBuild = { i: n.i, cycle: n.cycle } }
    return { got: 'part', car: n.i, cycle: n.cycle, have } }
}
const slotDone = (slot, per) => slot.some(id => S.done[per].includes(id));
// 熄灯以后不再改装，留到第二天
const asleep = () => S.tasks.some(t => t.scene === 'sleep' && S.done.pm.includes(t.id));
const canMod = () => S.free > 0 && S.cars > 0 && !asleep();
const taskOf = id => S.tasks.find(t => t.id === id);
const periodNow = () => new Date(Date.now() + (S.utc ?? 9) * 36e5).getUTCHours() < S.settings.split ? 'am' : 'pm';
function toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500) }

/* ---------- 声音：全部轻柔合成音，不突然、不刺耳 ---------- */
let ac, master, muted = store.get('muted', false);
function wakeAudio() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.connect(ac.destination) }
  if (ac.state !== 'running') ac.resume();
  setVol();
}
function setVol() { if (master) master.gain.value = muted ? 0 : [0, .3, .65][S.settings.volume] }
function note(f, { d = .5, v = .25, type = 'sine', at = 0 } = {}) {
  if (!ac || muted) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(master); o.start(t); o.stop(t + d + .05);
}
const honk = i => VEHICLES[i].honk.forEach((f, n) => { note(f, { d: .45, type: 'triangle', v: .3, at: n * .04 }); note(f, { d: .55, type: 'triangle', v: .3, at: .38 + n * .04 }) });
const pop = () => note(500 + Math.random() * 300, { d: .14, v: .16 });
const chime = () => [659, 784, 988].forEach((f, n) => note(f, { d: .5, v: .16, at: n * .08 }));
const fanfare = () => [392, 494, 587, 784, 587, 784].forEach((f, n) => note(f, { d: .6, type: 'triangle', v: .24, at: n * .17 }));
function music(root, beat) {
  const sc = [0, 2, 4, 7, 9, 12, 14, 16]; let p = 3, n = 0;
  const t = setInterval(() => {
    if (document.hidden || music.hush) return;
    if (n % 4 === 0) note(root / 2 * 2 ** (pick([0, 7, 9]) / 12), { d: beat / 400, v: .1, type: 'triangle' });
    if (Math.random() < .72) { p = Math.max(0, Math.min(7, p + pick([-2, -1, 1, 2]))); note(root * 2 ** (sc[p] / 12), { d: beat / 600, v: .08 }) }
    n++;
  }, beat);
  return () => clearInterval(t);
}
function say(text) {
  if (muted || !S.settings.voice || !S.settings.volume || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN'; u.rate = .9; u.volume = S.settings.volume === 1 ? .7 : 1;
  const v = speechSynthesis.getVoices().find(v => /zh[-_]CN/i.test(v.lang)); if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ---------- 三个任务 ---------- */
const ic = (b) => `<svg viewBox="0 0 100 80" aria-hidden="true">${b}</svg>`;
const SCENES = {
  mist: { c: '#A9D5EE', bg: '#A9D5EE', air: 1, ready: '戴好飞行员面罩，选一架飞机', praise: '安全降落！', after: '漱漱口，再擦擦脸',
    icon: ic(`<path d="M14 58Q4 56 8 46Q12 38 22 42Q26 28 40 34Q50 32 52 44Q62 44 60 54Q58 60 50 59Z" fill="#fff" ${S0}/><path d="M52 22Q70 8 90 20Q94 40 82 54Q70 62 60 50Q50 36 52 22Z" fill="${GN}" ${S0}/><path d="M64 34H80M66 43H78" ${S0}/>`) },
  brush: { c: '#A8DABF', bg: '#CDEBDB', ready: '挤好牙膏，选一台来洗牙', praise: '牙齿亮晶晶！', after: '牙刷冲干净，放回车位',
    icon: ic(`<path d="M22 22Q22 10 36 12Q44 16 52 12Q66 10 66 24Q66 36 60 44Q58 62 52 62Q48 62 47 48Q44 42 41 48Q40 62 36 62Q30 62 28 44Q22 36 22 22Z" fill="#fff" ${S0}/><path d="M60 66L92 22" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M60 66L92 22" stroke="${BL}" stroke-width="6" stroke-linecap="round"/><path d="M80 18L92 8L98 16L90 26Z" fill="#fff" ${S0}/>`) },
  feet: { c: '#F8C9A0', bg: '#F6E0C4', ready: '小脚就是大轮胎，选一台来冲水', praise: '轮胎洗干净啦！', after: '穿上干袜子',
    icon: ic(`<path d="M26 6H46V34Q60 36 68 44Q74 56 62 58H34Q24 58 25 46Z" fill="#FFDCC0" ${S0}/><path d="M8 50H88L80 74H16Z" fill="${BL}" ${S0}/><path d="M20 58Q28 52 36 58T52 58T68 58T80 56" stroke="#fff" stroke-width="3" fill="none"/><circle cx="76" cy="36" r="7" fill="#fff" ${S0}/><circle cx="88" cy="24" r="4" fill="#fff" ${S0}/>`) },
  bath: { c: '#9FD6DA', bg: '#CBEAEA', ready: '大洗车开始，今天洗哪一台', praise: '洗得香喷喷！', after: '擦干身体，别着凉', icon: ic(`<path d="M10 42H90Q88 68 70 68H30Q12 68 10 42Z" fill="#fff" ${S0}/><path d="M20 42Q20 30 32 32Q38 22 48 30Q60 24 64 34Q76 32 78 42Z" fill="${GL}" ${S0}/><path d="M84 42V14Q84 6 74 8L68 14" fill="none" ${S0}/><path d="M28 68V75M72 68V75" ${S0}/>`) },
  dress: { c: '#F3B7B0', bg: '#F7DEDA', ready: '选一台，和你一起换新衣', praise: '穿戴整齐！', after: '', icon: ic(`<path d="M36 10Q50 22 64 10L90 24L82 42L72 38V72H28V38L18 42L10 24Z" fill="${Y}" ${S0}/><path d="M28 50H72M28 60H72" stroke="#fff" stroke-width="6"/><path d="M50 20V72" ${S0}/>`) },
  sleep: { c: '#A9B4DC', bg: '#4C5C8C', ready: '收工啦，今晚哪一台陪你睡觉', praise: '晚安', after: '', icon: ic(`<path d="M62 6A22 22 0 1 0 84 36A18 18 0 0 1 62 6Z" fill="${Y}" ${S0}/><path d="M8 30V74M8 64H92V74M92 64V54Q92 46 82 46H8" fill="none" ${S0}/><path d="M34 64V46H82Q92 46 92 56V64Z" fill="${BL}" ${S0}/><rect x="11" y="38" width="22" height="14" rx="6" fill="#fff" ${S0}/>`) },
  build: { c: '#E6D39A', bg: '#CFE6EE', ready: '选一台来盖房子', praise: '房子盖好啦！', after: '', icon: ic(`<path d="M18 38V72H82V38" fill="#F3DDBB" ${S0}/><path d="M8 40L50 8L92 40Z" fill="${RD}" ${S0}/><path d="M42 72V50H58V72" fill="${BL}" ${S0}/>`) },
};
const iconOf = t => t.icon ? `<span class="emo">${esc(t.icon)}</span>` : SCENES[t.scene].icon;
const ownedCycle = i => S.owned?.[i] ?? -1; // <0 表示还没有；车库内容由电脑统一记
const fmt = s => s >= 60 ? `${Math.floor(s / 60)}分${s % 60 ? s % 60 + '秒' : '钟'}` : s + '秒';

function go(fn, ...a) { if (leave) leave(); leave = null; fn(...a) }
function poke(svg, i) { wakeAudio(); honk(i); svg.classList.remove('act'); void svg.getBoundingClientRect(); svg.classList.add('act') }
// 长按才触发，小朋友不容易误点
function hold(el, fn) {
  let t; const up = () => { clearTimeout(t); el.classList.remove('down') };
  el.onpointerdown = () => { up(); el.classList.add('down'); t = setTimeout(() => { up(); fn() }, 1300) };
  el.onpointerup = el.onpointerleave = el.onpointercancel = up;
  el.onclick = e => { if (e.detail === 0) fn(); else toast('家长请按住不放') };
}
addEventListener('contextmenu', e => e.preventDefault());

/* ---------- 首页：早上 / 晚上两班；每 4 秒对一次进度，全家设备保持一致 ---------- */
function home() {
  const now = periodNow(); if (home.now !== now) period = home.now = now; // 到点自动换班
  const fresh = S.carToday && S.lastBuild && !S.next.have, c = fresh ? { ...S.lastBuild, have: 3 } : S.next, v = VEHICLES[c.i], list = S.slots[period], all = list.length && list.every(s => slotDone(s, period));
  const snap = () => JSON.stringify([S.parts, S.done, S.slots, S.tasks, S.settings, S.free, S.fit, S.carToday, S.tickets, S.owned, periodNow()]), seen = snap();
  const card = (id, ok) => { const t = taskOf(id); return `<button class="job ${ok ? 'done' : ''}" data-t="${id}" aria-label="${esc(t.name)}${ok ? '，已完成' : ''}" style="--c:${SCENES[t.scene].c}">${iconOf(t)}<b>${esc(t.title)}</b>${t.gift && !ok ? '<i class="tag">送车</i>' : ''}<span class="slots"><i class="${ok ? 'on' : ''}"></i></span></button>` };
  app.innerHTML = `<div class="screen home ${period === 'pm' ? 'night' : ''}">
    <div class="bar"><h1>${esc(S.settings.name)}的工程队</h1><button class="hold" id="gate">家长</button></div>
    <div class="shift"><button data-p="am" class="${period === 'am' ? 'on' : ''}"><svg viewBox="-16 -16 32 32"><circle r="7" fill="${Y}" ${S0}/><path d="M0 -15V-12M0 15V12M-15 0H-12M15 0H12M-10 -10L-9 -9M10 10L9 9M-10 10L-9 9M10 -10L9 -9" ${S0}/></svg>早上</button><button data-p="pm" class="${period === 'pm' ? 'on' : ''}"><svg viewBox="-16 -16 32 32"><path d="M4 -12A12 12 0 1 0 12 5A10 10 0 0 1 4 -12Z" fill="${GL}" ${S0}/></svg>晚上</button></div>
    <div class="bay"><button class="lift" aria-label="${v.name}">${drawVehicle(c.i, { ...c, cls: 'still' })}</button>
      <p>${all ? (period === 'am' ? '早班完成，出发去玩！' : '今天收工啦，晚安！') : fresh ? `今天造好了${v.name}！再完成就能改装` : c.have ? `${v.name}还差 ${3 - c.have} 个零件` : `下一台：${v.name}`}</p>
      <div class="slots">${[0, 1, 2].map(n => `<i class="${n < c.have ? 'on' : ''}"></i>`).join('')}</div></div>
    <div class="jobs">${list.map(s => { const ok = slotDone(s, period), h = s.map(id => card(id, ok)); return s.length > 1 ? `<div class="duo" style="--n:${s.length}">${h.join('<em>或</em>')}</div>` : h[0] }).join('') || '<p>这一班没有任务</p>'}</div>
    <div class="foot"><button class="btn" id="garage">我的车库 ${S.cars} 台</button>${S.tickets > 0 ? `<button class="btn go" id="gift">领一台车${S.tickets > 1 ? ' ' + S.tickets : ''}</button>` : ''}${canMod() ? `<button class="btn go" id="mod">去改装 ${S.free} 次</button>` : ''}</div></div>`;
  if ($('#mod')) $('#mod').onclick = () => { wakeAudio(); pop(); go(shop) };
  if ($('#gift')) $('#gift').onclick = () => { wakeAudio(); pop(); go(giftPick) };
  $('.lift').onclick = () => poke($('.lift .vehicle'), c.i);
  app.querySelectorAll('.shift button').forEach(b => b.onclick = () => { wakeAudio(); pop(); period = b.dataset.p; go(home) });
  app.querySelectorAll('.job').forEach(b => b.onclick = () => { wakeAudio(); pop(); go(choose, b.dataset.t, period) });
  $('#garage').onclick = () => { wakeAudio(); pop(); go(garage) };
  hold($('#gate'), () => location.href = '/admin');
  let live = true;
  const refresh = () => { if (!document.hidden) sync().catch(() => { }).then(() => { if (!live) return; if (S.ver !== ver0 && ver0) return location.reload(); if (snap() !== seen) go(home) }) };
  const t = setInterval(refresh, 4000); document.addEventListener('visibilitychange', refresh);
  leave = () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', refresh) };
}

/* ---------- 选车 ---------- */
function choose(id, per) {
  const task = taskOf(id), J = SCENES[task.scene], ready = (task.scene === 'build' ? `${task.name}，${J.ready}` : J.ready) + (task.gift ? '。做完送你一台新车' : '');
  const list = VEHICLES.map((v, i) => i).filter(i => (!J.air || VEHICLES[i].air) && (!VEHICLES[i].gift || ownedCycle(i) >= 0));
  app.innerHTML = `<div class="screen yard"><div class="bar"><button class="btn" id="back">回工地</button></div>
    <p class="tip">${esc(ready)}</p><div class="grid pickcars ${list.length < 6 ? 'few' : ''}">${list.map(i => `<button class="car" data-i="${i}">${drawVehicle(i, { cycle: Math.max(0, ownedCycle(i)), cls: 'still' })}${VEHICLES[i].name}</button>`).join('')}</div></div>`;
  say(ready);
  $('#back').onclick = () => go(home);
  app.querySelectorAll('.car').forEach(b => b.onclick = () => { wakeAudio(); task.scene === 'sleep' ? pop() : honk(+b.dataset.i); go(play, task, per, +b.dataset.i) });
}

/* ---------- 车库 ---------- */
function garage() {
  app.innerHTML = `<div class="screen yard"><div class="bar"><button class="btn" id="back">回工地</button><h1>我的车库</h1></div>
    <p class="tip">${!S.cars ? '攒够 3 个零件，就能造好第一台车' : '点一点，它会动哦'}</p>
    <div class="grid">${VEHICLES.map((v, i) => { const c = ownedCycle(i); return `<button class="car ${c < 0 ? 'locked' : ''}" data-i="${i}">${drawVehicle(i, { have: c < 0 ? 0 : 3, cycle: Math.max(0, c) })}${v.name}</button>` }).join('')}</div></div>`;
  $('#back').onclick = () => go(home);
  app.querySelectorAll('.car').forEach(b => b.onclick = () => { const i = +b.dataset.i; wakeAudio(); if (ownedCycle(i) < 0) return say(`${VEHICLES[i].name}还没有，继续收集零件吧`); poke($('.vehicle', b), i); say(VEHICLES[i].name) });
}

/* ---------- 改装车间：先选一台造好的车，再从 3 个改装件里挑 1 个 ---------- */
function shop(car) {
  const own = VEHICLES.map((v, i) => i).filter(i => ownedCycle(i) >= 0), cyc = i => Math.max(0, ownedCycle(i));
  if (!canMod() || !own.length) return home();
  if (car === undefined && own.length === 1) car = own[0];
  const picking = car === undefined, list = picking ? [] : offers(car), tip = picking ? '选一台来改装' : `给${VEHICLES[car].name}挑一个改装件`;
  app.innerHTML = `<div class="screen yard"><div class="bar"><button class="btn" id="back">回工地</button>${!picking && own.length > 1 ? '<button class="btn" id="other">换一台车</button>' : ''}</div><p class="tip">${tip}</p>
    <div class="grid pickcars ${(picking ? own : list).length < 6 ? 'few' : ''} ${picking ? '' : 'mods'}">${picking ? own.map(i => `<button class="car" data-i="${i}">${drawVehicle(i, { cycle: cyc(i), cls: 'still' })}${VEHICLES[i].name}</button>`).join('')
      : list.map((o, n) => `<button class="car" data-n="${n}">${drawVehicle(car, { cycle: cyc(car), cls: 'still', fit: { ...FIT[car], [o.slot]: o.item } })}${MODS[o.slot][o.item][0]}</button>`).join('')}</div></div>`;
  say(tip); let busy = false;
  $('#back').onclick = () => go(home); if ($('#other')) $('#other').onclick = () => { pop(); go(shop) };
  app.querySelectorAll('.car').forEach(b => b.onclick = async () => {
    wakeAudio(); pop(); if (picking) return go(shop, +b.dataset.i); if (busy) return; busy = true;
    const o = list[b.dataset.n], here = $('.screen');
    try { await api('mod', { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), car, ...o }) }
    catch (e) { busy = false; if (here.isConnected) { if (e.refused) { await sync().catch(() => { }); go(home) } toast(e.refused ? '改装机会已经用掉了' : '没连上电脑，改装机会先留着') } return }
    if (here.isConnected) go(fitted, car, o);
  });
}
function fitted(car, o) {
  const text = `${VEHICLES[car].name}换上了${MODS[o.slot][o.item][0]}`;
  app.innerHTML = `<div class="screen prize"><h1>改装好啦！</h1><div class="show">${drawVehicle(car, { cycle: Math.max(0, ownedCycle(car)) })}</div><p>${text}</p><div class="foot">${canMod() ? `<button class="btn" id="more">再改一次</button>` : ''}<button class="btn go" id="ok">回工地</button></div></div>`;
  const svg = $('.show .vehicle'); poke(svg, car); svg.onclick = () => poke(svg, car); say(text);
  $('#ok').onclick = () => { pop(); go(home) }; if ($('#more')) $('#more').onclick = () => { pop(); go(shop) };
}

/* ---------- 干活画面的公共部分：计时、暂停、音乐 ---------- */
function play(task, per, car) {
  const kind = task.scene, J = SCENES[kind], total = task.sec, cyc = Math.max(0, ownedCycle(car)), fly = kind === 'mist';
  app.innerHTML = `<div class="screen play ${fly ? 'fly' : ''}" style="--bg:${J.bg}">
    <div class="bar"><div class="road"><div class="fill"></div><div class="me">${drawVehicle(car, { cycle: cyc, cls: 'still' })}</div></div></div>
    ${fly ? '<div class="scene"></div><div class="cue"></div><div class="gap"></div>' : '<div class="stage"><div class="scene"></div></div><div class="cue"></div>'}
    <div class="ctl"><button class="btn" id="pause">歇一歇</button><button class="btn" id="mute">${muted ? '开声音' : '关声音'}</button><button class="hold" id="early">家长：做完了</button></div></div>`;
  const root = $('.play'), scene = $('.scene'), cue = $('.cue');
  let spent = 0, last = Date.now(), frame = performance.now(), paused = false, over = false, left = false, raf, cueText = '';
  const setCue = (t, voice = t) => { if (t === cueText) return; cueText = t; cue.textContent = t; if (voice) say(voice) };
  const rig = `<div class="rig">${drawVehicle(car, { cycle: cyc, cls: 'run' })}</div>`;
  const step = { mist: flyScene, brush: brushScene, feet: feetScene, bath: bathScene, dress: dressScene, sleep: sleepScene, build: buildScene }[kind](scene, rig, setCue, total, task, per);
  const stopMusic = music({ mist: 262, brush: 330, sleep: 196 }[kind] || 294, { mist: 900, brush: 480, sleep: 1200 }[kind] || 560);
  music.hush = false;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - frame) / 1000), wall = Date.now(); frame = now;
    // 按真实时间走：屏幕熄灭的时间也算，但最多算 15 分钟
    if (!paused) { spent += Math.min(900, Math.max(0, (wall - last) / 1000)); step(dt, Math.min(1, spent / total), spent) }
    last = wall;
    const p = Math.min(1, spent / total) * 100;
    $('.fill').style.width = p + '%'; $('.me').style.left = 5 + p * .95 + '%';
    if (spent >= total) done();
  }
  async function done() { if (over) return; over = true; stop(); const r = await finish(task.id, per); if (!left) { leave = null; reward(task, r) } }
  let lock; const wake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then(l => { lock = l; if (over) l.release() }, () => { }) };
  wake(); document.addEventListener('visibilitychange', wake);
  function stop() { cancelAnimationFrame(raf); stopMusic(); document.removeEventListener('visibilitychange', wake); lock?.release() }
  leave = () => { over = left = true; stop(); window.speechSynthesis?.cancel() };
  $('#pause').onclick = () => {
    paused = !paused; music.hush = paused; root.classList.toggle('paused', paused);
    $('#pause').textContent = paused ? '继续干活' : '歇一歇'; $('#pause').classList.toggle('go', paused);
    $('#early').textContent = paused ? '家长：不做了' : '家长：做完了';
    say(paused ? '好的，歇一会儿，不着急' : '我们继续');
  };
  $('#mute').onclick = () => { muted = !muted; store.set('muted', muted); if (muted) window.speechSynthesis?.cancel(); wakeAudio(); $('#mute').textContent = muted ? '开声音' : '关声音' };
  hold($('#early'), () => paused ? go(home) : done());
  raf = requestAnimationFrame(tick);
}
const bubble = (svg, x, y, r = 6 + Math.random() * 9) => {
  svg.insertAdjacentHTML('beforeend', `<circle class="bub" cx="${x}" cy="${y}" r="${r}"/>`);
  const b = svg.lastElementChild; setTimeout(() => b.remove(), 1500);
};
function tapBubbles(scene, svg, w, h) {
  scene.onpointerdown = e => { const b = svg.getBoundingClientRect(); for (let i = 0; i < 4; i++) bubble(svg, (e.clientX - b.left) / b.width * w + Math.random() * 40 - 20, (e.clientY - b.top) / b.height * h + Math.random() * 30 - 15); pop() };
}

/* ---------- 刷牙：小车在嘴巴里一区一区洗 ---------- */
function brushScene(scene, rig, cue, total) {
  const tx = i => 82 + i * 54.5, tooth = (i, up) => {
    const x = tx(i), h = [78, 84, 90, 96, 96, 90, 84, 78][i], y = up ? 104 : 416 - h;
    const r1 = up ? 8 : 18, r2 = up ? 18 : 8;
    const d = `M${x + r1} ${y}H${x + 50 - r1}Q${x + 50} ${y} ${x + 50} ${y + r1}V${y + h - r2}Q${x + 50} ${y + h} ${x + 50 - r2} ${y + h}H${x + r2}Q${x} ${y + h} ${x} ${y + h - r2}V${y + r1}Q${x} ${y} ${x + r1} ${y}Z`;
    const my = y + h / 2;
    return `<g data-k="${up ? i : 8 + i}"><path d="${d}" fill="#FFFDF6" ${S0}/><g class="dirt"><path d="${d}" fill="#F0D48A" opacity=".55"/><circle cx="${x + 17}" cy="${my - 12}" r="8" fill="#B98B45"/><circle cx="${x + 34}" cy="${my + 10}" r="6" fill="#B98B45"/><circle cx="${x + 15}" cy="${my + 18}" r="4.5" fill="#B98B45"/></g></g>`;
  };
  const germ = (x, y, c) => `<g class="germ"><path d="M${x - 20} ${y}Q${x - 22} ${y - 20} ${x} ${y - 20}T${x + 20} ${y}Q${x + 22} ${y + 18} ${x + 10} ${y + 12}Q${x} ${y + 22} ${x - 9} ${y + 12}Q${x - 22} ${y + 18} ${x - 20} ${y}Z" fill="${c}" ${S0}/><circle cx="${x - 7}" cy="${y - 5}" r="4" fill="${K}"/><circle cx="${x + 7}" cy="${y - 5}" r="4" fill="${K}"/><path d="M${x - 6} ${y + 5}Q${x} ${y + 9} ${x + 6} ${y + 5}" fill="none" ${S0}/></g>`;
  const zones = [[0, 1, 2], [3, 4], [5, 6, 7], [13, 14, 15], [11, 12], [8, 9, 10]];
  const zx = z => [165, 300, 435, 435, 300, 165][z];
  scene.innerHTML = `<svg class="bgd" viewBox="0 0 600 520"><rect x="22" y="30" width="556" height="460" rx="190" fill="#EF8A7E" ${S0}/><rect x="52" y="62" width="496" height="396" rx="160" fill="#7E2F3A" ${S0}/>
    <path d="M62 150Q80 66 212 64H388Q520 66 538 150Q300 110 62 150Z" fill="#F4A79C"/><path d="M62 370Q80 454 212 456H388Q520 454 538 370Q300 410 62 370Z" fill="#F4A79C"/>
    <rect x="84" y="204" width="432" height="112" rx="50" fill="#D9656B"/><path d="M110 262H490" stroke="#F4A79C" stroke-width="5" stroke-dasharray="22 18" stroke-linecap="round"/>
    ${[...Array(16).keys()].map(k => tooth(k % 8, k < 8)).join('')}
    <rect class="ring" rx="22" fill="none" stroke="${Y}" stroke-width="8"/>
    ${zones.map((_, z) => germ(zx(z) + 34, z < 3 ? 160 : 362, ['#A48AD4', '#8CC76B', '#E9A04A'][z % 3])).join('')}
    <g class="arm"><path class="a1" fill="none" stroke="${K}" stroke-width="15" stroke-linecap="round"/><path class="a2" fill="none" stroke="${BL}" stroke-width="8" stroke-linecap="round"/><g class="head"><rect x="-30" y="-6" width="60" height="14" rx="6" fill="${BL}" ${S0}/><path d="M-24 -8V-22M-14 -8V-22M-4 -8V-22M6 -8V-22M16 -8V-22M25 -8V-22" stroke="#fff" stroke-width="6"/></g></g></svg>${rig}`;
  const svg = $('.bgd', scene), car = $('.rig', scene), dirt = zones.map(z => z.map(k => $(`[data-k="${k}"] .dirt`, svg))), germs = [...svg.querySelectorAll('.germ')], ring = $('.ring', svg);
  const names = ['上面这边', '上面的门牙', '上面另一边', '下面这边', '下面的门牙', '下面另一边'];
  let x = 165, zPrev = -1, bt = 0;
  tapBubbles(scene, svg, 600, 520);
  return (dt, p, t) => {
    const z = Math.min(5, Math.floor(p * 6)), q = Math.min(1, p * 6 - z), up = z < 3, mid = z % 3 === 1;
    if (z !== zPrev) {
      for (let k = 0; k < z; k++) { dirt[k].forEach(d => d.style.opacity = 0); germs[k].classList.add('gone') }
      if (zPrev >= 0) chime();
      const w = zones[z].length * 54.5; ring.setAttribute('x', zx(z) - w / 2 - 4); ring.setAttribute('width', w + 4); ring.setAttribute('y', up ? 98 : 314); ring.setAttribute('height', 108); zPrev = z;
    }
    const sides = total / 6 < 12 ? [''] : mid ? ['，刷外面', '，刷里面'] : ['，刷外面', '，刷里面', '，刷咬东西的面'];
    cue(names[z] + sides[Math.min(sides.length - 1, Math.floor(q * sides.length))]);
    dirt[z].forEach((d, n) => d.style.opacity = 1 - Math.max(0, Math.min(1, q * 1.25 - n * .1)));
    if (q > .85) germs[z].classList.add('gone');
    const goal = zx(z) + Math.sin(t * .9) * (mid ? 26 : 52), v = goal - x; x += v * Math.min(1, dt * 2.5);
    car.style.left = x / 6 + '%'; car.style.top = 260 / 5.2 + '%';
    if (Math.abs(v) > 12) car.classList.toggle('flip', v < 0);
    const hx = x + Math.sin(t * 7) * 13, hy = up ? 206 : 314, d = `M${x} ${up ? 236 : 284}L${hx} ${hy}`;
    $('.a1', svg).setAttribute('d', d); $('.a2', svg).setAttribute('d', d);
    $('.head', svg).setAttribute('transform', `translate(${hx} ${hy}) scale(1 ${up ? 1 : -1})`);
    if ((bt += dt) > .35) { bt = 0; bubble(svg, hx + Math.random() * 50 - 25, up ? 175 : 345) }
  };
}

/* ---------- 洗脚：轮胎清洗站 ---------- */
function feetScene(scene, rig, cue) {
  const steps = [['先泡一泡', 0, 0], ['刷刷脚背', -25, 46], ['搓搓脚底', 45, 44], ['洗洗脚趾缝', -98, 34], ['洗洗脚后跟', 112, 32], ['擦干，脚趾缝也要擦', 0, 0]];
  const foot = `<path d="M-44 -62C-60 -10 -42 50 -36 104C-28 148 28 148 36 104C44 52 58 -4 54 -62C46 -98 -34 -96 -44 -62Z" fill="#FFDCC0" ${S0}/>` +
    [[36, -100, 23], [5, -112, 16], [-19, -106, 14], [-39, -92, 12], [-54, -74, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFDCC0" ${S0}/><path d="M${x - r * .45} ${y - r * .35}Q${x} ${y - r * 1.05} ${x + r * .45} ${y - r * .35}Z" fill="#fff"/>`).join('') +
    [[1, -20, -30, 13], [1, 18, -12, 16], [1, 2, -52, 9], [2, -14, 34, 15], [2, 18, 54, 12], [3, 30, -92, 10], [3, -8, -100, 9], [3, -40, -84, 8], [4, -10, 104, 14], [4, 14, 120, 9]].map(([s, x, y, r]) => `<g class="mud" data-s="${s}"><path d="M${x - r} ${y}Q${x - r} ${y - r * 1.2} ${x} ${y - r}T${x + r * 1.2} ${y}Q${x + r} ${y + r} ${x} ${y + r * .9}T${x - r} ${y}Z" fill="#8A6238"/></g>`).join('') +
    `<ellipse class="ring" rx="64" fill="none" stroke="${Y}" stroke-width="8"/>`;
  const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14Q2 -2 14 0Q2 2 0 14Q-2 2 -14 0Q-2 -2 0 -14Z" fill="#fff" ${S0}/>`;
  scene.innerHTML = `<svg class="bgd" viewBox="0 0 600 520"><rect x="-2000" y="452" width="4600" height="900" fill="#8D99A5"/><path d="M-1000 492H1600" stroke="#fff" stroke-width="6" stroke-dasharray="34 26"/>
    <rect x="46" y="22" width="508" height="376" rx="70" fill="${BL}" ${S0}/><rect x="70" y="46" width="460" height="328" rx="52" fill="#DDF1F8" ${S0}/><rect class="water" x="72" y="48" width="456" height="324" rx="50" fill="#8ECBE6" opacity="0"/>
    <g transform="translate(205 206)">${foot}</g><g transform="translate(395 206) scale(-1 1)">${foot}</g>
    <g class="spark" opacity="0">${star(110, 90, 1.5) + star(300, 130, 2) + star(490, 100, 1.4) + star(300, 310, 1.3)}</g>
    <path class="h0" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".55"/><path class="h1 jet" fill="none" stroke="#4FB0DB" stroke-width="8" stroke-linecap="round" stroke-dasharray="16 14"/></svg>${rig}`;
  const svg = $('.bgd', scene), car = $('.rig', scene), mud = [...svg.querySelectorAll('.mud')], rings = [...svg.querySelectorAll('.ring')];
  let x = 205, prev = -1, bt = 0;
  tapBubbles(scene, svg, 600, 520);
  return (dt, p, t) => {
    const n = Math.min(5, Math.floor(p * 6)), q = Math.min(1, p * 6 - n), [text, y, ry] = steps[n];
    if (n !== prev) {
      if (prev >= 0) chime(); prev = n; cue(text);
      rings.forEach(r => { r.setAttribute('cy', y); r.setAttribute('ry', ry); r.style.display = ry ? '' : 'none' });
      svg.querySelectorAll('.h0,.h1').forEach(h => h.style.display = n === 5 ? 'none' : '');
      $('.spark', svg).setAttribute('opacity', n === 5 ? 1 : 0);
    }
    $('.water', svg).setAttribute('opacity', n === 0 ? q * .85 : n === 5 ? .85 * (1 - q) : .85);
    mud.forEach(m => { const s = +m.dataset.s; m.style.opacity = s < n ? 0 : s === n ? 1 - q : 1 });
    const side = Math.sin(t * .55) > 0 ? 205 : 395, v = side - x; x += v * Math.min(1, dt * 1.6);
    car.style.left = x / 6 + '%'; car.style.top = 440 / 5.2 + '%';
    if (Math.abs(v) > 12) car.classList.toggle('flip', v < 0);
    const hx = x + Math.sin(t * 3) * 22, hy = 206 + y, d = `M${x} 396Q${x + 60} ${(396 + hy) / 2} ${hx} ${hy}`;
    $('.h0', svg).setAttribute('d', d); $('.h1', svg).setAttribute('d', d);
    if ((bt += dt) > .3) { bt = 0; bubble(svg, n && n < 5 ? hx + Math.random() * 60 - 30 : 100 + Math.random() * 400, n && n < 5 ? hy : 90 + Math.random() * 250) }
  };
}

/* ---------- 雾化：开飞机穿云收星星 ---------- */
function flyScene(scene, rig, cue, total) {
  scene.innerHTML = `<svg class="bgd" preserveAspectRatio="none"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset="1"/></linearGradient></defs><rect class="sky" width="100%" height="500" fill="url(#sky)"/><g class="far"></g><g class="land"></g><rect y="432" width="100%" height="68" class="ground"/><g class="run"></g><g class="mid"></g></svg>${rig}`;
  const svg = $('.bgd', scene), car = $('.rig', scene), stops = svg.querySelectorAll('stop');
  const bar = $('.bar'); bar.insertAdjacentHTML('beforeend', `<div class="stars"><svg width="26" height="26" viewBox="-15 -15 30 30"><path d="${starD(13)}" fill="${Y}" ${S0}/></svg><span>0</span></div>`);
  let W = 800, scale = 1; const fit = () => { const b = scene.getBoundingClientRect(); if (!b.height) return; W = Math.max(200, b.width / b.height * 500); svg.setAttribute('viewBox', `0 0 ${W} 500`); scale = Math.min(150, W * .36); car.style.width = scale / W * 100 + '%' };
  fit(); new ResizeObserver(fit).observe(scene);
  const things = []; let y = 230, goal = 230, touch = -9, stars = 0, next = { cloud: 0, land: 0, star: 1, talk: Math.max(9, total / 5) }, talk = 0;
  const cloud = `<path d="M-60 20Q-84 18 -78 -2Q-70 -18 -48 -12Q-40 -42 -8 -34Q14 -52 34 -28Q66 -34 70 -6Q84 18 58 20Z" fill="#fff"/>`;
  const win = (x, y, n, m) => Array.from({ length: n * m }, (_, k) => `<rect x="${x + k % n * 16}" y="${y + Math.floor(k / n) * 20}" width="8" height="10" fill="#FFE9A8"/>`).join('');
  const lands = [
    [`<rect x="-50" y="-110" width="46" height="112" rx="3" fill="#7FA3BF"/>${win(-42, -100, 2, 4)}<rect x="0" y="-74" width="54" height="76" rx="3" fill="#E6A17A"/>${win(8, -64, 3, 3)}`, `<rect x="-28" y="-140" width="58" height="142" rx="3" fill="#9BB7A8"/>${win(-20, -130, 3, 6)}`],
    [`<path d="M-150 2L-40 -150L20 -70L50 -104L140 2Z" fill="#7C9DAE"/><path d="M-40 -150L-66 -114L-46 -120L-30 -108L-12 -113Z" fill="#fff"/>`, `<rect x="-5" y="-34" width="10" height="36" fill="#8A6238"/><path d="M0 -104L34 -30H-34Z" fill="#5E9C76"/>`],
    [`<path d="M-6 2V-150H6V2M-50 -138H84M60 -138V-70" fill="none" stroke="${OR}" stroke-width="7"/><rect x="44" y="-70" width="32" height="20" fill="#C9955C"/><rect x="-50" y="-132" width="20" height="16" fill="${GY}"/>`, `<path d="M-50 2V-60H44V2M-50 -30H44M-18 2V-60M14 2V-60" fill="none" stroke="#B98B6A" stroke-width="8"/>`, `<g transform="translate(-60 -82) scale(.62)">${VEHICLES[0].base + VEHICLES[0].body + VEHICLES[0].tool}</g>`],
    [`<rect x="-5" y="-34" width="10" height="36" fill="#8A6238"/><circle cx="0" cy="-58" r="34" fill="#6FAE7D"/>`, `<path d="M-40 2V-40H40V2Z" fill="#F3DDBB"/><path d="M-52 -38L0 -82L52 -38Z" fill="${RD}"/><rect x="-10" y="-26" width="20" height="28" fill="#8A6238"/>`],
  ];
  const skies = [[0, [126, 190, 226], [226, 243, 247]], [.6, [134, 186, 224], [250, 236, 206]], [1, [112, 130, 190], [248, 190, 150]]];
  const mix = p => { const b = skies.findIndex(s => s[0] >= p), B = skies[Math.max(1, b)], A = skies[Math.max(1, b) - 1], k = (p - A[0]) / (B[0] - A[0]); return [1, 2].map(n => `rgb(${A[n].map((c, j) => Math.round(c + (B[n][j] - c) * k))})`) };
  const add = (layer, html, x, yy, v, s = 1, kind) => { const g = $('.' + layer, svg); g.insertAdjacentHTML('beforeend', `<g>${html}</g>`); things.push({ el: g.lastElementChild, x, y: yy, v, s, kind }) };
  for (let i = 0; i < 4; i++) add('far', cloud, W * i / 3, 60 + Math.random() * 160, 14, .5 + Math.random() * .4);
  const steer = e => { const b = scene.getBoundingClientRect(); goal = (e.clientY - b.top) / b.height * 500; touch = 3 };
  scene.onpointerdown = e => { steer(e); pop() }; scene.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') steer(e) };
  const lines = ['慢慢吸气，慢慢呼气，像平常一样', '前面是大山，我们飞过去', '看，下面有工地', '面罩戴得真稳，小机长', '快到机场了，慢慢飞'];
  cue('起飞！手指上下滑，接星星');
  return (dt, p, t) => {
    const [a, b] = mix(p); stops[0].setAttribute('stop-color', a); stops[1].setAttribute('stop-color', b);
    const landing = total - t < Math.min(9, total * .25); touch -= dt;
    $('.ground', svg).setAttribute('fill', p > .5 && p < .72 ? '#D9BC8A' : '#A9CF9B');
    const zone = Math.min(3, Math.floor(p * 4));
    if (total >= 30 && t > next.talk && !landing) { next.talk = t + Math.max(11, total / 8); cue(lines[talk === 0 ? 0 : [0, 1, 2, 3][zone] || pick([0, 3])]); talk++ }
    if (landing) cue('到机场啦，准备降落');
    if (t > next.cloud) { next.cloud = t + 4 + Math.random() * 3; Math.random() < .6 ? add('far', cloud, W + 90, 50 + Math.random() * 220, 14 + Math.random() * 12, .5 + Math.random() * .5) : add('mid', `<g opacity=".72">${cloud}</g>`, W + 150, 60 + Math.random() * 280, 60, 1.3) }
    if (t > next.land && !landing) { next.land = t + 2 + Math.random() * 1.5; add('land', pick(lands[zone]), W + 160, 434, total < 120 ? 55 : 34, .9 + Math.random() * .3) }
    if (t > next.star && !landing) { next.star = t + 2.4 + Math.random() * 1.6; add('mid', `<path d="${starD(19)}" fill="${Y}" ${S0}/>`, W + 30, 90 + Math.random() * 270, 62, 1, 'star') }
    if (landing && !next.run) { next.run = 1; add('run', `<rect x="0" y="0" width="${W + 800}" height="40" fill="#6E7A86"/><path d="M20 20H${W + 800}" stroke="#fff" stroke-width="6" stroke-dasharray="40 30"/>`, W, 444, 110) }
    const px = W * .3; let near;
    for (let i = things.length; i--;) {
      const o = things[i]; o.x -= o.v * dt;
      if (o.kind && o.x > px - 20 && (!near || o.x < near.x)) near = o;
      const hit = o.kind && Math.abs(o.x - px) < scale * .45 && Math.abs(o.y - y) < 46;
      if (hit) { stars++; $('.stars span', bar).textContent = stars; chime(); for (let k = 0; k < 3; k++) bubble($('.mid', svg), o.x + k * 14 - 14, o.y) }
      if (hit || (o.kind || o.v < 110) && o.x < -200) { o.el.remove(); things.splice(i, 1); continue }
      o.el.setAttribute('transform', `translate(${o.x} ${o.y}) scale(${o.s})`);
    }
    if (landing) goal = 444 - scale * .22; else if (touch < 0) goal = near ? near.y : 220 + Math.sin(t * .5) * 50; // 没人操作就自动驾驶
    goal = Math.max(70, Math.min(landing ? 440 : 380, goal));
    const v = goal - y; y += v * Math.min(1, dt * (landing ? .8 : 1.8));
    car.style.left = '30%'; car.style.top = y / 5 + Math.sin(t * 1.3) * .5 + '%'; car.style.rotate = Math.max(-12, Math.min(12, v * .08)) + 'deg';
  };
}
function starD(r) { return 'M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .52 : r; return (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1) }).join('L') + 'Z' }

/* ---------- 洗澡：先躺在斜坡上洗车顶（洗头），再开进浴盆洗车身 ---------- */
function bathScene(scene, rig, cue) {
  // [提示, 所占时间的权重]；前 4 步洗头，后 6 步在盆里洗澡
  const steps = [['躺下来，准备洗头', .6], ['冲湿头发', 1], ['抹洗发水，搓一搓', 1.6], ['把头发冲干净', 1.4], ['坐进浴盆里', .6], ['抹上泡泡', 1], ['洗洗脖子和胳膊', 1.2], ['洗洗肚子和后背', 1.2], ['洗洗小屁股和腿脚', 1.2], ['冲干净，擦干', 1.4]];
  const sum = steps.reduce((a, s) => a + s[1], 0), ends = []; steps.reduce((a, s) => (ends.push((a + s[1]) / sum), a + s[1]), 0);
  const blob = (x, y, r, f, extra = '') => `<path ${extra} d="M${x - r} ${y}Q${x - r} ${y - r * 1.2} ${x} ${y - r}T${x + r * 1.2} ${y}Q${x + r} ${y + r} ${x} ${y + r * .9}T${x - r} ${y}Z" fill="${f}"/>`;
  const mud = [[200, 290, 22, 6], [400, 276, 24, 6], [250, 244, 22, 7], [340, 300, 26, 7], [300, 262, 22, 8], [430, 316, 20, 8]];
  const dots = (n, x0, w, y0, h, r0) => Array.from({ length: n }, (_, i) => `<circle cx="${x0 + (i * .7549 % 1) * w}" cy="${y0 + (i * .5698 % 1) * h}" r="${r0 + (i * 7) % 12}" fill="#fff" stroke="#BFE3EC" stroke-width="3" opacity="0"/>`).join('');
  scene.innerHTML = `<svg class="bgd" viewBox="0 0 600 520"><rect x="-2000" y="424" width="4600" height="900" fill="#8D99A5"/><rect x="20" y="40" width="560" height="60" rx="20" fill="${Y}" ${S0}/><rect x="28" y="100" width="20" height="326" fill="${GY}" ${S0}/><rect x="552" y="100" width="20" height="326" fill="${GY}" ${S0}/>
    <g class="ramp"><path d="M56 452L544 372V452Z" fill="${GY}" ${S0}/><path d="M120 446L180 436M240 426L300 416M360 406L420 396M480 386L530 378" stroke="${Y}" stroke-width="7" stroke-linecap="round"/></g>
    <g class="tubin" opacity="0"><path d="M76 384Q300 348 524 384Z" fill="#8ECBE6" ${S0}/></g></svg>${rig}
    <svg class="bgd top" viewBox="0 0 600 520"><g class="ride"><g class="head">${dots(14, 196, 210, 172, 50, 11)}</g>${mud.map(([x, y, r, s]) => blob(x, y, r, '#8A6238', `data-s="${s}"`)).join('')}<g class="body">${dots(24, 140, 320, 214, 140, 12)}</g></g>
    <g class="tub" opacity="0"><path d="M76 376H524V392H76Z" fill="#8ECBE6" opacity=".7"/><path d="M66 384H534Q530 466 452 470H148Q70 466 66 384Z" fill="#fff" ${S0}/><path d="M62 384H538" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M120 470L110 488M480 470L490 488" stroke="${K}" stroke-width="9" stroke-linecap="round"/><circle cx="190" cy="426" r="12" fill="#BFE3EC"/><circle cx="214" cy="412" r="7" fill="#BFE3EC"/></g>
    <g class="shower"><path class="jet" d="M-34 70L-48 250M-12 72L-16 270M12 72L16 270M34 70L48 250" stroke="#4FB0DB" stroke-width="7" stroke-linecap="round" stroke-dasharray="16 14" opacity=".8"/><path d="M-9 0H9V34H-9Z" fill="${GY}" ${S0}/><path d="M-46 62Q-40 32 0 32T46 62Z" fill="${BL}" ${S0}/></g></svg>`;
  const svg = $('.top', scene), car = $('.rig', scene), shower = $('.shower', svg), jet = $('.jet', shower), ride = $('.ride', svg);
  const head = [...svg.querySelectorAll('.head circle')], body = [...svg.querySelectorAll('.body circle')], spots = [...svg.querySelectorAll('[data-s]')];
  const ramp = $('.ramp', scene), tubs = [$('.tubin', scene), $('.tub', svg)];
  car.style.width = '62%'; car.style.left = '50%';
  const foam = (list, amount) => list.forEach((d, i) => d.setAttribute('opacity', Math.max(0, Math.min(.9, amount * list.length - i))));
  let prev = -1, bt = 0; tapBubbles(scene, svg, 600, 520);
  return (dt, p, t) => {
    let n = ends.findIndex(e => p < e); if (n < 0) n = steps.length - 1;
    const q = Math.min(1, (p - (ends[n - 1] || 0)) / (ends[n] - (ends[n - 1] || 0)));
    if (n !== prev) { if (prev >= 0) chime(); prev = n; cue(steps[n][0]); jet.style.display = [1, 3, 9].includes(n) ? '' : 'none' }
    // 进盆：从斜坡上坐直，往下沉进水里
    const k = n < 4 ? 0 : n > 4 ? 1 : Math.min(1, q * 1.6), ease = k * k * (3 - 2 * k);
    const ang = -9 * (1 - ease), cy = 280 + 20 * ease;
    car.style.top = cy / 5.2 + '%'; car.style.rotate = ang + 'deg';
    ride.setAttribute('transform', `rotate(${ang} 300 ${cy}) translate(0 ${cy - 296})`);
    ramp.setAttribute('opacity', 1 - ease); tubs.forEach(g => g.setAttribute('opacity', ease));
    foam(head, n === 2 ? q : n === 3 ? 1 - q * 1.2 : 0);
    foam(body, n === 5 ? q : n > 5 && n < 9 ? 1 : n === 9 ? 1 - q * 1.2 : 0);
    spots.forEach(m => { const s = +m.dataset.s; m.style.opacity = n < 4 ? 0 : n === 4 ? ease : s < n ? 0 : s === n ? 1 - q : 1 });
    shower.setAttribute('transform', `translate(${300 + Math.sin(t * .7) * (n < 4 ? 80 : 150)} 84)`);
    if ((bt += dt) > .28) { bt = 0; if (n === 2 || n > 4) bubble(svg, n === 2 ? 200 + Math.random() * 200 : 140 + Math.random() * 320, n === 2 ? 170 + Math.random() * 50 : 220 + Math.random() * 130) }
  };
}

/* ---------- 穿衣服：一边穿，一边给车喷新漆 ---------- */
function dressScene(scene, rig, cue, total, task, per) {
  const steps = per === 'pm' ? ['脱下白天的衣服', '穿上睡衣', '穿上睡裤'] : ['穿上衣服', '穿上裤子', '穿上袜子'];
  const col = per === 'pm' ? ['#8FA3D6', '#B7A5DC'] : [Y, BL];
  const shirt = c => `<path d="M-18 -40Q0 -26 18 -40L58 -20L46 8L32 2V48H-32V2L-46 8L-58 -20Z" fill="${c}" ${S0}/><path d="M-32 20H32" stroke="#fff" stroke-width="7"/>`;
  const pants = `<path d="M-32 -42H32L38 48H8L0 -8L-8 48H-38Z" fill="${col[1]}" ${S0}/><path d="M-33 -28H33" ${S0}/>`;
  const socks = [-24, 24].map(x => `<path d="M${x - 14} -38H${x + 10}V8Q${x + 26} 14 ${x + 22} 32H${x - 6}Q${x - 16} 28 ${x - 14} 10Z" fill="${GN}" ${S0}/><path d="M${x - 14} -24H${x + 10}" stroke="#fff" stroke-width="6"/>`).join('');
  const wear = per === 'pm' ? [shirt(OR), shirt(col[0]), pants] : [shirt(col[0]), pants, socks];
  scene.innerHTML = `<svg class="bgd" viewBox="0 0 600 520"><rect x="-2000" y="446" width="4600" height="900" fill="#8D99A5"/><path d="M40 44Q300 66 560 44" fill="none" ${S0}/>
    ${wear.map((w, i) => `<g class="wear" transform="translate(${120 + i * 180} 118)"><circle r="70" fill="#fff" opacity=".55"/><circle class="ring" r="70" fill="none" stroke="${Y}" stroke-width="8"/>${w}<g class="ok"><circle cx="48" cy="48" r="18" fill="${GN}" ${S0}/><path d="M40 48L46 55L57 41" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g></g>`).join('')}
    <path d="M70 446V226H530V446" fill="#fff" fill-opacity=".45" ${S0}/></svg>${rig}${rig}
    <svg class="bgd top" viewBox="0 0 600 520"><g class="gun"><path class="jet" d="M0 -60V150" stroke="${OR}" stroke-width="12" stroke-linecap="round" stroke-dasharray="4 26" opacity=".7"/><path d="M-16 -110H16V-74L8 -62H-8L-16 -74Z" fill="${RD}" ${S0}/></g></svg>`;
  const svg = $('.top', scene), [gray, car] = scene.querySelectorAll('.rig'), items = [...scene.querySelectorAll('.wear')];
  for (const r of [gray, car]) Object.assign(r.style, { width: '54%', left: '50%', top: '64%' });
  gray.style.filter = 'grayscale(1) brightness(1.15)'; gray.style.opacity = .5;
  let prev = -1; tapBubbles(scene, svg, 600, 520);
  return (dt, p, t) => {
    const n = Math.min(2, Math.floor(p * 3));
    if (n !== prev) { if (prev >= 0) chime(); prev = n; cue(steps[n]); items.forEach((g, i) => { $('.ring', g).style.display = i === n ? '' : 'none'; $('.ok', g).style.display = i < n ? '' : 'none' }) }
    car.style.clipPath = `inset(-10% ${100 - p * 100}% -10% 0)`;
    $('.gun', svg).setAttribute('transform', `translate(${138 + p * 324} ${300 + Math.sin(t * 2) * 8})`);
  };
}

/* ---------- 熄灯：一盏一盏关灯，画面慢慢变暗，最后安静下来 ---------- */
function sleepScene(scene, rig, cue) {
  const lamps = [[92, 178], [196, 100], [300, 206], [404, 100], [508, 178]], root = scene.closest('.play');
  const star = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFF3C9"/>`;
  const post = x => `<path d="M${x} 440V200" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M${x - 24} 440H${x + 24}" stroke="${K}" stroke-width="12" stroke-linecap="round"/>`;
  const bulb = `<path d="M-26 8Q-24 -22 0 -22T26 8Z" fill="${GY}" ${S0}/><path class="glass" d="M-15 8H15Q13 25 0 25T-15 8Z" ${S0}/>`;
  scene.innerHTML = `<svg class="bgd" viewBox="0 0 600 520"><rect x="-2000" y="436" width="4600" height="900" fill="#5A6478"/>
    ${star(40, 60, 4) + star(130, 24, 3) + star(250, 44, 4) + star(350, 14, 3) + star(580, 90, 4) + star(16, 130, 3)}<path d="M512 8A40 40 0 1 0 548 66A34 34 0 0 1 512 8Z" fill="#FFE9A8" ${S0}/>
    ${post(92) + post(508)}<path d="M124 440V150L300 62L476 150V440Z" fill="#8C6E63" ${S0}/><path d="M104 160L300 56L496 160" fill="none" stroke="${K}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M160 440V184H440V440Z" fill="#4A5878" ${S0}/><path d="M300 184V190" ${S0}/><rect x="176" y="408" width="248" height="32" rx="14" fill="#B7A5DC" ${S0}/></svg>${rig}
    <svg class="bgd top" viewBox="0 0 600 520"><defs><radialGradient id="glow"><stop offset="0" stop-color="#FFE38A" stop-opacity=".85"/><stop offset="1" stop-color="#FFE38A" stop-opacity="0"/></radialGradient></defs>
    <rect class="dark" x="-2000" y="-2000" width="4600" height="4600" fill="#070B16" opacity="0"/>
    ${lamps.map(([x, y]) => `<g class="lamp" transform="translate(${x} ${y})"><circle class="glow" cy="14" r="92" fill="url(#glow)"/>${bulb}</g>`).join('')}
    <g class="zzz" fill="#DDE4FF" font-weight="800" opacity="0"><text x="388" y="290" font-size="26">z</text><text x="408" y="262" font-size="34">z</text></g></svg>`;
  const car = $('.rig', scene), gs = [...scene.querySelectorAll('.lamp')], lit = lamps.map(() => true);
  Object.assign(car.style, { width: '40%', left: '50%', top: '67%' }); $('.vehicle', car).classList.replace('run', 'still');
  root.classList.add('sleepy');
  let dim = 0, from = null;
  const off = i => { lit[i] = false; gs[i].classList.add('off'); note([523, 440, 392, 330, 262][4 - lit.filter(Boolean).length], { d: 1.1, v: .14 }) };
  scene.onpointerdown = e => {
    const b = scene.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 600, y = (e.clientY - b.top) / b.height * 520;
    const near = lamps.map(([a, c], i) => [Math.hypot(a - x, c + 10 - y), i]).filter(([d, i]) => lit[i] && d < 80).sort((a, b) => a[0] - b[0])[0];
    if (near) off(near[1]);
  };
  cue('点一点，把灯一盏一盏关掉');
  return (dt, p, t) => {
    const want = Math.min(5, Math.floor(p / .11)); // 没人点也会自己慢慢关
    if (5 - lit.filter(Boolean).length < want) off(lit.indexOf(true));
    const n = lit.filter(Boolean).length; if (!n && from === null) from = p;
    const q = from === null ? 0 : (p - from) / (1 - from || 1);
    if (from !== null) { cue(q < .45 ? '请大人把房间的灯也关掉' : '闭上眼睛，慢慢呼吸'); if (q > .45) music.hush = true }
    dim += ((5 - n) * .1 + q * .34 - dim) * Math.min(1, dt * 1.2);
    $('.dark', scene).setAttribute('opacity', dim.toFixed(3)); root.style.setProperty('--dim', dim.toFixed(3));
    $('.zzz', scene).setAttribute('opacity', from === null ? 0 : .45 + Math.sin(t * 1.4) * .3);
    $('.vehicle', car).style.transform = `scaleY(${1 + Math.sin(t * 1.4) * .018})`; // 车也在慢慢呼吸
  };
}

/* ---------- 盖房子：自己添加的项目默认用这个画面 ---------- */
function buildScene(scene, rig, cue, total, task) {
  const bits = [`<rect x="140" y="376" width="320" height="26" rx="4" fill="${GY}" ${S0}/>`, `<rect x="160" y="290" width="280" height="86" fill="#F3DDBB" ${S0}/>`, `<path d="M270 376V312H330V376Z" fill="${BL}" ${S0}/><circle cx="318" cy="346" r="4" fill="${Y}"/>`, `<rect x="160" y="204" width="280" height="86" fill="#F8C9A0" ${S0}/>`,
    [190, 362].map(x => `<rect x="${x}" y="306" width="48" height="42" rx="4" fill="${GL}" ${S0}/>`).join(''), [190, 276, 362].map(x => `<rect x="${x}" y="226" width="48" height="42" rx="4" fill="${GL}" ${S0}/>`).join(''), `<rect x="372" y="104" width="34" height="70" fill="#B98B6A" ${S0}/><path d="M130 206L300 92L470 206Z" fill="${RD}" ${S0}/>`, `<path d="M300 92V34" ${S0}/><path d="M302 36L348 50L302 66Z" fill="${Y}" ${S0}/>`];
  scene.innerHTML = `<svg class="bgd" viewBox="0 0 600 520"><rect x="-2000" y="400" width="4600" height="900" fill="#A9CF9B"/><rect x="-2000" y="430" width="4600" height="900" fill="#8D99A5"/><path d="M-1000 492H1600" stroke="#fff" stroke-width="6" stroke-dasharray="34 26"/><g opacity=".14">${bits.join('')}</g>${bits.map(b => `<g class="bit8">${b}</g>`).join('')}</svg>${rig}`;
  const svg = $('.bgd', scene), car = $('.rig', scene), gs = [...svg.querySelectorAll('.bit8')]; let x = 100, done = 0;
  tapBubbles(scene, svg, 600, 520); cue(task.name + '，加油');
  return (dt, p, t) => {
    gs.forEach((g, i) => { const q = Math.max(0, Math.min(1, p * 8.4 - i)); g.setAttribute('opacity', Math.min(1, q * 3)); g.setAttribute('transform', `translate(0 ${-90 * (1 - q) * (1 - q)})`) });
    const n = Math.floor(p * 8.4); if (n > done) { done = n; chime() }
    const v = 300 + Math.sin(t * .5) * 190 - x; x += v * Math.min(1, dt * 2);
    car.style.left = x / 6 + '%'; car.style.top = 440 / 5.2 + '%'; car.classList.toggle('flip', Math.cos(t * .5) < 0);
  };
}

/* ---------- 领零件 ---------- */
function reward(task, r) {
  if (r?.got === 'gift') return giftPick(task);
  if (r?.got === 'mod' && task.scene !== 'sleep') return rewardMod(task);
  const mod = r?.got === 'mod', got = r?.got === 'part';
  const J = SCENES[task.scene], c = got ? { i: r.car, cycle: r.cycle, have: r.have - 1 } : mod && S.lastBuild ? { ...S.lastBuild, have: 3 } : S.next, v = VEHICLES[c.i], have = got ? r.have : c.have, full = have === 3;
  const text = !got ? '加班也很棒，工程队谢谢你' : full ? `${v.name}造好啦，开进车库！` : `装上了${v.name}的${v.parts[c.have]}`;
  if (task.scene === 'sleep') { // 睡觉前不放烟花：暗画面，十几秒后全黑，点一下回首页
    app.innerHTML = `<div class="screen prize dusk"><h1>${J.praise}</h1><div class="show">${drawVehicle(c.i, { have, cycle: c.cycle, cls: 'still' })}</div><p>${mod ? '明天早上可以改装一次' : got ? text : '车子都睡着了'}</p></div>`;
    [392, 330, 262].forEach((f, n) => note(f, { d: 1.4, v: .12, at: n * .5 })); say(J.praise + '，做个好梦');
    const t = setTimeout(() => $('.dusk')?.classList.add('out'), 12000);
    leave = () => clearTimeout(t); $('.dusk').onclick = () => go(home);
    return;
  }
  app.innerHTML = `<div class="screen prize"><h1>${J.praise}</h1><div class="show">${drawVehicle(c.i, { have, cycle: c.cycle, cls: full && got ? 'off run' : 'still' })}</div><p>${text}</p>${J.after ? `<p>${J.after}</p>` : ''}${full && got ? '<p>今天再完成，就能改装车子</p>' : ''}<button class="btn go" id="ok">回工地</button></div>`;
  if (got) {
    app.querySelectorAll('.part')[c.have].classList.add('fresh');
    for (let i = 0; i < 22; i++) $('.prize').insertAdjacentHTML('beforeend', `<i class="bit" style="left:${Math.random() * 100}%;background:${pick([RD, BL, GN, W, OR])};animation-duration:${3.5 + Math.random() * 3}s;animation-delay:${Math.random() * 1.2}s"></i>`);
  }
  fanfare(); say([J.praise + text, J.after].filter(Boolean).join('。'));
  $('#ok').onclick = () => { pop(); go(home) };
}

/* ---------- 送车：自己挑一台还没有的 ---------- */
function confetti() { for (let i = 0; i < 22; i++) $('.prize').insertAdjacentHTML('beforeend', `<i class="bit" style="left:${Math.random() * 100}%;background:${pick([RD, BL, GN, W, OR])};animation-duration:${3.5 + Math.random() * 3}s;animation-delay:${Math.random() * 1.2}s"></i>`) }
function giftPick(task) {
  if (!(S.tickets > 0)) return go(home);
  const J = task && SCENES[task.scene], list = S.giftable || [], tip = '送你一台新车，挑一台最喜欢的';
  app.innerHTML = `<div class="screen yard gift"><div class="bar"><button class="btn" id="back">先留着</button>${J ? `<h1>${J.praise}</h1>` : ''}</div>
    <p class="tip">${tip}</p><div class="grid pickcars ${list.length < 6 ? 'few' : ''}">${list.map(i => `<button class="car" data-i="${i}">${drawVehicle(i, { cycle: S.next.cycle, cls: 'still' })}${VEHICLES[i].name}</button>`).join('')}</div></div>`;
  if (J) fanfare(); say(J ? J.praise + tip : tip);
  let busy = false;
  $('#back').onclick = () => { pop(); go(home) };
  app.querySelectorAll('.car').forEach(b => b.onclick = async () => {
    if (busy) return; busy = true; wakeAudio(); const i = +b.dataset.i, here = $('.screen'); honk(i);
    try { await api('gift', { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), car: i }) }
    catch (e) { busy = false; if (here.isConnected) { if (e.refused) { await sync().catch(() => { }); go(home) } toast(e.refused ? '这次领车机会已经用掉了' : '没连上电脑，领车机会先留着') } return }
    if (here.isConnected) go(giftDone, i, task);
  });
}
function giftDone(i, task) {
  const v = VEHICLES[i], after = task && SCENES[task.scene].after, text = `${v.name}开进车库啦！`;
  app.innerHTML = `<div class="screen prize"><h1>${text}</h1><div class="show">${drawVehicle(i, { cycle: Math.max(0, ownedCycle(i)), cls: 'off run' })}</div>${after ? `<p>${after}</p>` : ''}<div class="foot">${S.tickets > 0 ? '<button class="btn" id="more">再领一台</button>' : ''}<button class="btn go" id="ok">回工地</button></div></div>`;
  confetti(); fanfare(); say([text, after].filter(Boolean).join('。'));
  $('#ok').onclick = () => { pop(); go(home) }; if ($('#more')) $('#more').onclick = () => { pop(); go(giftPick) };
}

function rewardMod(task) {
  const J = SCENES[task.scene], text = '得到一次改装机会', can = canMod();
  app.innerHTML = `<div class="screen prize"><h1>${J.praise}</h1><svg class="kit" viewBox="-60 -50 120 100"><rect x="-46" y="-14" width="92" height="52" rx="8" fill="${RD}" ${S0}/><path d="M-18 -14V-28H18V-14M-46 8H46" fill="none" ${S0}/><rect x="-9" y="0" width="18" height="16" rx="3" fill="${Y}" ${S0}/></svg><p>${text}${can ? '' : '，明天再改装'}</p>${J.after ? `<p>${J.after}</p>` : ''}<div class="foot"><button class="btn" id="ok">${can ? '先留着' : '回工地'}</button>${can ? '<button class="btn go" id="mod">去改装</button>' : ''}</div></div>`;
  fanfare(); say([J.praise + text, J.after].filter(Boolean).join('。'));
  $('#ok').onclick = () => { pop(); go(home) }; if (can) $('#mod').onclick = () => { pop(); go(shop) };
}

(async function boot() {
  try { await sync() } catch { }
  if (S) home(); else { app.innerHTML = '<div class="screen yard"><p class="tip">没连上电脑，请确认游戏服务开着</p></div>'; setTimeout(boot, 3000) }
})();
