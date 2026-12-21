const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const SCENES = { build: '盖房子（通用）', brush: '洗牙齿', mist: '开飞机', feet: '洗脚', bath: '大洗车（洗澡）', dress: '喷新漆（穿衣服）', sleep: '熄灯（睡觉）' };
const ICONS = ['💊', '🧼', '🧴', '🧸', '📚', '🥛', '🥦', '🍚', '👕', '🛏️', '🚽', '✂️', '🎒', '🪥', '💤'];
const P = { am: '早上', pm: '晚上' };
const len = s => [Math.floor(s / 60) && Math.floor(s / 60) + ' 分', s % 60 && s % 60 + ' 秒'].filter(Boolean).join(' ');
let S, editing = null, day = null, back = 0; // editing: 正在改的项目 id，'new' 表示新增；back: 1 表示正在看昨天

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800) }
async function api(path, body) {
  let r;
  try { r = await fetch('/api/' + path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }
  catch { toast('没连上电脑，请确认游戏服务开着'); throw Error('offline') }
  const d = await r.json();
  if (!r.ok) { toast(d.error || '没保存成功'); throw Error(d.error) }
  S = d;
}
const act = (path, body, msg) => api(path, body).then(() => { render(); if (msg) toast(msg) }, () => { });
const get = id => S.tasks.find(t => t.id === id);

function renderToday() {
  const list = S.days[27 - back].items, done = back ? S.doneYesterday : S.done;
  $('#today').innerHTML = `<div class="pickday"><button data-back="0" class="${back ? '' : 'main'}">今天</button><button data-back="1" class="${back ? 'main' : ''}">昨天</button></div>` + ['am', 'pm'].map(p => `<h3>${P[p]}</h3>` + (S.slots[p].map(ids => {
    const ok = ids.some(id => done[p].includes(id));
    return `<div class="row"><span>${ids.map(id => esc(get(id).name)).join(' 或 ')}</span><span>${ok ? '<span class="ok">已完成</span>' : ids.map(id => `<button data-add="${id}" data-p="${p}">补记${ids.length > 1 ? esc(get(id).name) : ''}</button>`).join(' ')}</span></div>`;
  }).join('') || '<p class="note">没有安排项目</p>')).join('') +
    (list.length ? `<h3>${back ? '昨天' : '今天'}的记录</h3>` + list.map(e => `<div class="row"><span>${esc(e.name)}<small>${P[e.period]} ${e.time}${e.got === 'gift' ? '，得到领车机会' : e.got === 'mod' ? '，得到改装机会' : e.reward ? '，得到零件' : ''}</small></span><button data-undo="${esc(e.id)}">撤销</button></div>`).join('') : '');
  $$('[data-add]').forEach(b => b.onclick = () => { b.disabled = true; act('done', { id: 'adm' + Date.now() + Math.random().toString(36).slice(2, 7), task: b.dataset.add, period: b.dataset.p, yesterday: !!back }, '已补记') });
  $$('[data-back]').forEach(b => b.onclick = () => { back = +b.dataset.back; renderToday() });
  $$('[data-undo]').forEach(b => b.onclick = () => act('undo', { id: b.dataset.undo }, '已撤销'));
}
function renderCal() {
  $('#cal').innerHTML = S.days.map((d, i) => `<button class="day ${d.items.length ? 'has' : ''} ${day === d.date ? 'sel' : ''}" data-i="${i}">${+d.date.slice(5, 7)}/${+d.date.slice(8)}<b>${d.items.length || '–'}</b></button>`).join('');
  const d = S.days.find(d => d.date === day);
  $('#detail').textContent = d ? (d.items.map(e => `${P[e.period]} ${e.time} ${e.name}`).join('；') || '这天没有记录') : '数字是当天完成的次数。点某一天，看当天做了什么';
  $$('.day').forEach(b => b.onclick = () => { day = S.days[b.dataset.i].date; renderCal() });
}
function form(t) {
  const alts = S.tasks.filter(o => o.id !== t.id), mate = t.alt || S.tasks.find(o => t.id && o.alt === t.id)?.id || '';
  return `<form class="edit"><label>名字<input name="name" maxlength="10" required value="${esc(t.name)}" placeholder="比如：吃药" autocomplete="off"></label>
    <label>游戏里的叫法<input name="title" maxlength="6" value="${esc(t.title)}" placeholder="不填就用名字" autocomplete="off"></label>
    <label>什么时候做<span class="two"><label><input type="checkbox" name="am" ${t.am ? 'checked' : ''}>早上</label><label><input type="checkbox" name="pm" ${t.pm ? 'checked' : ''}>晚上</label></span></label>
    <label>每次多久<span><input class="n" name="m" type="number" min="0" max="30" inputmode="numeric" value="${Math.floor(t.sec / 60)}"> 分 <input class="n" name="s" type="number" min="0" max="59" inputmode="numeric" value="${t.sec % 60}"> 秒</span></label>
    <label>游戏画面<select name="scene">${Object.entries(SCENES).map(([k, v]) => `<option value="${k}" ${k === t.scene ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>图标<select name="icon"><option value="">用画面自带的</option>${[...new Set([...ICONS, t.icon].filter(Boolean))].map(i => `<option ${i === t.icon ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></label>
    <label>奖励<span class="two"><label><input type="checkbox" name="gift" ${t.gift ? 'checked' : ''}>做完直接送一台车，自己挑</label></span></label>
    <label>和谁二选一<select name="alt"><option value="">不用，单独完成</option>${alts.map(o => `<option value="${esc(o.id)}" ${o.id === mate ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
    <div class="acts"><button class="main">保存</button><button type="button" data-cancel>取消</button>${t.id ? '<button type="button" class="danger" data-del>删除项目</button>' : ''}</div></form>`;
}
function bind(box, t) {
  const f = $('form', box); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    const v = n => f.elements[n].value, sec = (+v('m') || 0) * 60 + (+v('s') || 0);
    if (sec < 10) return toast('时长至少 10 秒');
    const off = !f.elements.am.checked && !f.elements.pm.checked;
    try { await api('task', { id: t.id, name: v('name'), title: v('title'), icon: v('icon'), scene: v('scene'), alt: v('alt') || null, sec, am: f.elements.am.checked, pm: f.elements.pm.checked, gift: f.elements.gift.checked }) } catch { return }
    editing = null; render(); toast(off ? '已保存。早晚都没勾，这一项先停用' : '已保存，游戏里马上生效');
  };
  $('[data-cancel]', f).onclick = () => { editing = null; renderTasks() };
  const del = $('[data-del]', f);
  if (del) del.onclick = () => { if (confirm(`删除“${t.name}”？以前的记录和零件都会保留。`)) { editing = null; act('task-delete', { id: t.id }, '已删除') } };
}
function renderTasks() {
  const blank = { name: '', title: '', icon: '', scene: 'build', sec: 60, am: false, pm: true, alt: null, gift: false };
  $('#new').innerHTML = editing === 'new' ? form(blank) : ''; bind($('#new'), blank);
  $('#tasks').innerHTML = S.tasks.map((t, i) => {
    const mates = S.tasks.filter(o => o !== t && (o.alt || o.id) === (t.alt || t.id)).map(o => esc(o.name));
    return `<div class="task ${t.am || t.pm ? '' : 'off'}" data-id="${esc(t.id)}"><div class="line"><div class="who"><b>${esc(t.name)}</b><small>${[t.am && '早上', t.pm && '晚上'].filter(Boolean).join('、') || '已停用'}，${len(t.sec)}${t.gift ? '，送一台车' : ''}${mates.length ? `，和${mates.join('、')}二选一` : ''}</small></div>
      <button class="mv" data-up aria-label="上移" ${i ? '' : 'disabled'}>↑</button><button class="mv" data-down aria-label="下移" ${i < S.tasks.length - 1 ? '' : 'disabled'}>↓</button><button data-edit>修改</button></div>${editing === t.id ? form(t) : ''}</div>`;
  }).join('');
  $$('.task').forEach(el => {
    const t = get(el.dataset.id); bind(el, t);
    $('[data-edit]', el).onclick = () => { editing = editing === t.id ? null : t.id; renderTasks() };
    $('[data-up]', el).onclick = () => act('task-move', { id: t.id, up: true });
    $('[data-down]', el).onclick = () => act('task-move', { id: t.id, up: false });
  });
}
function renderSettings() {
  const f = $('#settings'); if (f.contains(document.activeElement)) return;
  for (const k of ['name', 'split', 'volume', 'voice']) f.elements[k].value = S.settings[k];
}
// 正在填表时不重画项目列表，免得把没保存的内容冲掉
function render(poll) { renderToday(); renderCal(); if (!poll || editing === null) renderTasks(); renderSettings(); $('#urls').innerHTML = S.urls.map(u => `<code>${esc(u)}</code>`).join('') + '<p class="note">连同一个 Wi-Fi，用浏览器打开就能玩，进度是同一份。管理页在地址后面加 /admin。</p>' }

$('[name=split]').innerHTML = Array.from({ length: 23 }, (_, i) => `<option value="${i + 1}">${i + 1}:00</option>`).join('');
$('#settings').onsubmit = e => e.preventDefault();
$('#settings').onchange = e => { const { name, value } = e.target; act('settings', { [name]: name === 'name' ? value : +value }, '已保存') };
$('#add').onclick = () => { editing = editing === 'new' ? null : 'new'; if (S) renderTasks(); $('#new input')?.focus() };
let last = '';
const poll = async () => { if (document.hidden) return; try { await api('state') } catch { return } const now = JSON.stringify(S); if (now !== last) { last = now; render(true) } };
poll(); setInterval(poll, 4000); document.addEventListener('visibilitychange', poll);
