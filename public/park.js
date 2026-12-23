/* ---------- 停车场 · 飞机场 · 水面 ----------
   每个区：上面一条街景（马路 / 跑道 / 海面），车会从这里开过、飞走、驶过；中间是车位；下面是设施。
   装饰用改装机会换，每件只能装一次，装在固定的位置上。场景坐标宽 600。 */
const ZONES = {
  lot: { name: '停车场', into: '开进停车场', tag: 'A' },
  air: { name: '飞机场', into: '停进飞机场', tag: 'B' },
  sea: { name: '水面', into: '开到水面上', tag: 'C' },
};
const zoneOf = i => VEHICLES[i].sea ? 'sea' : VEHICLES[i].air ? 'air' : 'lot';
const decorOn = k => (S.decor || []).includes(k);
const ownIn = z => VEHICLES.map((v, i) => i).filter(i => zoneOf(i) === z && ownedCycle(i) >= 0);
const S1 = `stroke="${K}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const NOISE = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 -.3"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>`);
document.documentElement.style.setProperty('--grain', `url("${NOISE}")`);
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CC9EA"/><stop offset="1" stop-color="#E6F4FA"/></linearGradient>
  <linearGradient id="pk-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDD9D1"/><stop offset="1" stop-color="#C2BDB3"/></linearGradient>
  <linearGradient id="pk-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#62B3D8"/><stop offset="1" stop-color="#2A72A2"/></linearGradient>
  <linearGradient id="pk-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A6067"/><stop offset="1" stop-color="#474D54"/></linearGradient>
  <linearGradient id="pk-apron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9CBC5"/><stop offset="1" stop-color="#B3B6AF"/></linearGradient>
  <radialGradient id="pk-glow"><stop offset="0" stop-color="#FFF6C4" stop-opacity=".95"/><stop offset="1" stop-color="#FFF6C4" stop-opacity="0"/></radialGradient>
  <pattern id="pk-noise" width="180" height="180" patternUnits="userSpaceOnUse"><image href="${NOISE}" width="180" height="180"/></pattern>
  <pattern id="pk-win" width="10" height="12" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="4" height="6" fill="#DCE6EE"/></pattern>
  <pattern id="pk-haz" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="#F2C230"/><rect x="6" width="6" height="12" fill="#2B2B2B"/></pattern>
</defs></svg>`);

/* ---------- 场景底图 ---------- */
const rng = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
const grainRect = (y, h) => `<rect y="${y}" width="600" height="${h}" fill="url(#pk-noise)"/>`;
const wavelets = (y0, y1, n, cls = 'wv') => `<g class="${cls}">${rng(n, k => { const x = (k * 97 + 13) % 590, y = y0 + (k * 37) % (y1 - y0); return `<path d="M${x} ${y}q7 -4 14 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>` })}</g>`;
const city = () => [[0, 48, 52], [56, 30, 40], [100, 58, 60], [164, 22, 44], [212, 44, 70], [286, 36, 38], [328, 54, 56], [390, 26, 48], [442, 50, 62], [508, 34, 40], [552, 46, 48]]
  .map(([x, y, w], k) => `<rect x="${x}" y="${y}" width="${w}" height="${104 - y}" fill="${k % 2 ? '#B7C4D0' : '#A7B6C4'}"/><rect x="${x + 3}" y="${y + 4}" width="${w - 6}" height="${96 - y}" fill="url(#pk-win)" opacity=".7"/>`).join('');
const BANDS = {
  lotTop: { h: 220, bg: () => `<rect width="600" height="104" fill="url(#pk-sky)"/>${city()}
    <rect y="100" width="600" height="22" fill="#CFCAC1"/><path d="${rng(21, k => `M${k * 30} 100V120`)}" stroke="#BBB6AC" stroke-width="1.5"/><rect y="120" width="600" height="6" fill="#9E998F"/>
    <rect y="126" width="600" height="72" fill="url(#pk-road)"/>${grainRect(126, 72)}<path d="M0 131H600M0 193H600" stroke="#E6E6E0" stroke-width="2"/><path d="M0 162H600" stroke="#EDEDE6" stroke-width="3" stroke-dasharray="26 22"/>
    <rect y="198" width="600" height="6" fill="#9E998F"/><rect y="204" width="600" height="16" fill="#CFCAC1"/>` },
  lotBot: { h: 190, bg: () => `<rect width="600" height="76" fill="url(#pk-sky)"/><path d="M0 76Q80 56 160 70T330 64T480 70T600 62V80H0Z" fill="#9DBF86"/>
    <rect y="76" width="600" height="114" fill="#D3CEC4"/>${grainRect(76, 114)}<path d="${rng(13, k => `M${k * 50} 76V190`)}M0 120H600M0 160H600" stroke="#BEB9AF" stroke-width="1.5"/>` },
  lotTrack: { h: 170, need: 'track', bg: () => `<rect width="600" height="170" fill="#86B85A"/>${grainRect(0, 170)}<path d="${rng(12, k => `M${k * 50} 0h25v170h-25z`)}" fill="#fff" opacity=".06"/>` },
  airTop: { h: 220, bg: () => `<rect width="600" height="130" fill="url(#pk-sky)"/><path d="M0 112Q90 84 190 104T390 98T600 100V130H0Z" fill="#A9C98F"/>
    <rect y="122" width="600" height="98" fill="#8DBE66"/>${grainRect(122, 98)}<path d="${rng(12, k => `M${k * 50} 122h25v98h-25z`)}" fill="#fff" opacity=".07"/>` },
  airBot: { h: 190, bg: () => `<rect width="600" height="60" fill="url(#pk-sky)"/><rect y="56" width="600" height="134" fill="url(#pk-apron)"/>${grainRect(56, 134)}
    <path d="${rng(13, k => `M${k * 50} 56V190`)}M0 104H600M0 150H600" stroke="#A9ACA5" stroke-width="1.5"/>` },
  seaTop: { h: 220, bg: () => `<rect width="600" height="100" fill="url(#pk-sky)"/><path d="M0 98Q60 88 130 94T260 92T420 95T600 90V100H0Z" fill="#8FAE9A"/>
    <rect y="98" width="600" height="122" fill="url(#pk-sea)"/>${wavelets(108, 214, 26)}${wavelets(112, 210, 20, 'wv b')}` },
  seaBot: { h: 190, bg: () => `<rect width="600" height="152" fill="url(#pk-sea)"/>${wavelets(8, 146, 22)}${wavelets(14, 140, 16, 'wv b')}
    <rect y="150" width="600" height="40" fill="#BDB8AE"/>${grainRect(150, 40)}<rect y="150" width="600" height="5" fill="#8F8A80"/>${[250, 420, 560].map(x => `<rect x="${x - 6}" y="156" width="12" height="10" rx="3" fill="#3B4148"/>`).join('')}` },
};
const LAYOUT = { lot: [['lotTop'], ['lotBot', 'lotTrack']], air: [['airTop'], ['airBot']], sea: [['seaTop'], ['seaBot']] };

/* ---------- 装饰 ---------- */
const cone = (x, y) => `<path d="M${x - 8} ${y}L${x - 3} ${y - 20}H${x + 3}L${x + 8} ${y}Z" fill="#F07B22" ${S1}/><path d="M${x - 5} ${y - 9}H${x + 5}" stroke="#fff" stroke-width="3.5"/><rect x="${x - 11}" y="${y - 2}" width="22" height="4" rx="1.5" fill="#F07B22" ${S1}/>`;
const duck = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cy="-7" rx="8" ry="6" fill="#FFD54A" ${S1}/><circle cx="5" cy="-15" r="5" fill="#FFD54A" ${S1}/><path d="M9 -16L15 -14L9 -12Z" fill="#F08A24"/><circle cx="6" cy="-16" r="1.2" fill="${K}"/></g>`;
const bridgeY = x => { const seg = x < 150 ? [0, 78, 75, 72, 150, 40] : x < 450 ? [150, 40, 300, 100, 450, 40] : [450, 40, 525, 72, 600, 78]; const t = (x - seg[0]) / (seg[4] - seg[0]); return (1 - t) ** 2 * seg[1] + 2 * (1 - t) * t * seg[3] + t * t * seg[5] };
const DECOR = {
  // 停车场 · 马路
  lamp: { band: 'lotTop', name: '路灯', box: [50, 18, 110, 110], art: () => [80, 330, 560].map(x => `<rect x="${x - 4}" y="110" width="8" height="12" fill="#56606B"/><path d="M${x} 112V40Q${x} 30 ${x + 10} 30H${x + 24}" fill="none" stroke="#56606B" stroke-width="5"/><path d="M${x + 16} 26H${x + 38}L${x + 34} 34H${x + 20}Z" fill="#3E4852"/><ellipse class="glow" cx="${x + 27}" cy="42" rx="24" ry="13" fill="url(#pk-glow)"/>`).join('') },
  tlight: { band: 'lotTop', name: '红绿灯', box: [350, 12, 110, 196], art: () => `<path d="M393 130V195" stroke="#F4F4EE" stroke-width="5"/><rect x="397" y="50" width="7" height="72" fill="#56606B"/><rect x="384" y="16" width="33" height="70" rx="8" fill="#2F3740" ${S1}/>` +
    [['r', '#E53935', 30], ['y', '#FBC02D', 51], ['g', '#43C463', 72]].map(([c, f, y]) => `<circle cx="400.5" cy="${y}" r="8.5" fill="#1B2026"/><g class="l${c}"><circle cx="400.5" cy="${y}" r="15" fill="${f}" fill-opacity=".28"/><circle cx="400.5" cy="${y}" r="8.5" fill="${f}"/></g>`).join('') },
  zebra: { band: 'lotTop', name: '斑马线', box: [396, 116, 84, 100], art: () => rng(7, k => `<rect x="412" y="${131 + k * 9.4}" width="50" height="5.6" fill="#F2F2EC" opacity=".92"/>`) + `<g class="walker">${duck(437, 210)}</g>` },
  bump: { band: 'lotTop', name: '减速带', box: [172, 116, 62, 92], art: () => rng(7, k => `<rect x="195" y="${128 + k * 10}" width="15" height="10" fill="${k % 2 ? '#2B2B2B' : '#F2C230'}"/>`) + `<rect x="195" y="128" width="15" height="70" rx="3" fill="none" stroke="#1E1E1E" stroke-width="1.5"/>` },
  gate: { band: 'lotTop', name: '停车场道闸', box: [100, 56, 90, 150], art: () => `<rect x="108" y="70" width="38" height="52" fill="#ECE7DB" ${S1}/><rect x="114" y="78" width="26" height="18" fill="${GL}" ${S1}/><path d="M104 70H150L146 62H108Z" fill="${BL}" ${S1}/><rect x="146" y="92" width="12" height="30" rx="2" fill="#F2C230" ${S1}/>
    <g class="arm" style="transform-origin:152px 98px"><path d="M152 98L170 194" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M152 98L170 194" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M152 98L170 194" stroke="#E53935" stroke-width="5" stroke-dasharray="10 10"/></g><circle cx="152" cy="98" r="4" fill="${K}"/>` },
  cone: { band: 'lotTop', name: '雪糕筒', box: [230, 86, 64, 42], art: () => cone(250, 121) + cone(274, 121) + cone(516, 121) },
  // 停车场 · 设施
  gas: { band: 'lotBot', name: '加油站', box: [8, 24, 196, 160], art: () => `<rect x="34" y="56" width="8" height="114" fill="#9AA3AD" ${S1}/><rect x="168" y="56" width="8" height="114" fill="#9AA3AD" ${S1}/><path d="M18 38H192V60H18Z" fill="#fff" ${S1}/><path d="M18 52H192" stroke="${RD}" stroke-width="8"/><text x="105" y="48" font-size="10" font-weight="700" fill="${K}" text-anchor="middle">加油站</text>` +
    [70, 124].map(x => `<rect x="${x}" y="112" width="26" height="58" rx="4" fill="${W}" ${S1}/><rect x="${x + 5}" y="118" width="16" height="12" rx="2" fill="#203040"/><rect class="digits" x="${x + 7}" y="121" width="12" height="6" fill="#7CF29A"/><path d="M${x + 26} 134Q${x + 37} 140 ${x + 32} 158" fill="none" stroke="${K}" stroke-width="3"/><rect x="${x + 3}" y="140" width="20" height="5" fill="${RD}"/>`).join('') + `<rect x="18" y="170" width="174" height="6" fill="#B2ADA3"/>` },
  wash: { band: 'lotBot', name: '洗车房', box: [194, 44, 144, 140], art: () => `<rect x="204" y="70" width="124" height="102" fill="#E7EEF3" ${S1}/><path d="M198 70H334L326 54H206Z" fill="${BL}" ${S1}/><text x="266" y="67" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">洗车</text><rect x="222" y="92" width="88" height="80" fill="#36414C"/>` +
    [244, 288].map(x => `<g class="brush"><circle cx="${x}" cy="132" r="17" fill="#4FA3D9"/><path d="M${x - 17} 132H${x + 17}M${x} 115V149M${x - 12} 120L${x + 12} 144M${x + 12} 120L${x - 12} 144" stroke="#BFE3F7" stroke-width="3"/></g>`).join('') +
    [[232, 104, 6], [298, 100, 5], [266, 110, 7], [254, 160, 5]].map(([x, y, r], k) => `<circle class="suds" style="animation-delay:-${k * .7}s" cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('') },
  charger: { band: 'lotBot', name: '充电桩', box: [340, 100, 64, 84], art: () => [352, 378].map(x => `<rect x="${x}" y="116" width="20" height="56" rx="4" fill="#3DAA6B" ${S1}/><rect x="${x + 4}" y="122" width="12" height="10" rx="2" fill="#203040"/><path class="bolt" d="M${x + 11} 138L${x + 5} 148H${x + 10}L${x + 8} 157L${x + 15} 146H${x + 10}Z" fill="#F7E05A"/>`).join('') },
  tree: { band: 'lotBot', name: '大树花坛', box: [400, 36, 196, 146], art: () => `<rect x="404" y="152" width="188" height="22" rx="3" fill="#A8774F" ${S1}/>` + [[432, 96, 30], [490, 82, 38], [554, 98, 30]].map(([x, y, r]) =>
    `<rect x="${x - 4}" y="${y}" width="8" height="${152 - y}" fill="#7A5434"/><g class="crown" style="transform-origin:${x}px ${y + r}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#5E9E48"/><circle cx="${x - r * .4}" cy="${y - r * .3}" r="${r * .6}" fill="#76B658"/><circle cx="${x + r * .35}" cy="${y + r * .25}" r="${r * .5}" fill="#4E8A3C"/></g>`).join('') +
    rng(13, k => `<circle cx="${414 + k * 14}" cy="${150 - (k % 2) * 3}" r="3.5" fill="${['#F06292', '#FFD54F', '#FFFFFF', '#BA68C8'][k % 4]}"/>`) },
  track: { band: 'lotTrack', name: '赛车跑道', box: [60, 6, 220, 158], art: () => `<rect y="70" width="600" height="80" fill="url(#pk-road)"/>${grainRect(70, 80)}<path d="M0 69H600M0 151H600" stroke="#fff" stroke-width="7"/><path d="M0 69H600M0 151H600" stroke="${RD}" stroke-width="7" stroke-dasharray="14 14"/>` +
    rng(16, k => `<rect x="${110 + (k % 2) * 10}" y="${72 + Math.floor(k / 2) * 9.75}" width="10" height="9.75" fill="${(k + Math.floor(k / 2)) % 2 ? '#fff' : '#222'}"/>`) +
    `<rect x="97" y="16" width="6" height="54" fill="#6B7580"/><rect x="137" y="16" width="6" height="54" fill="#6B7580"/><rect x="92" y="10" width="56" height="16" rx="3" fill="#2F3740" ${S1}/><g class="lights">${rng(5, k => `<circle class="sl" cx="${101 + k * 9.5}" cy="18" r="3.6"/>`)}</g>` },
  // 飞机场
  runway: { band: 'airTop', name: '跑道', box: [0, 120, 250, 96], art: () => `<rect y="140" width="600" height="60" fill="url(#pk-road)"/>${grainRect(140, 60)}<path d="M0 143.5H600M0 196.5H600" stroke="#EDEDE6" stroke-width="2.5"/>` +
    rng(6, k => `<rect x="18" y="${148 + k * 8}" width="48" height="4.5" fill="#EDEDE6"/>`) + `<text x="96" y="178" font-size="22" font-weight="800" fill="#EDEDE6" text-anchor="middle" transform="rotate(90 96 170)">09</text><path d="M130 170H600" stroke="#EDEDE6" stroke-width="3" stroke-dasharray="26 20"/>` +
    rng(15, k => `<circle class="elite" style="animation-delay:${(k * .1).toFixed(1)}s" cx="${20 + k * 40}" cy="141" r="2.6" fill="#FFE27A"/><circle class="elite" style="animation-delay:${(k * .1).toFixed(1)}s" cx="${20 + k * 40}" cy="199" r="2.6" fill="#FFE27A"/>`) },
  tower: { band: 'airTop', name: '塔台', box: [500, 0, 100, 140], art: () => `<path d="M536 134L540 54H562L566 134Z" fill="#E9E5DB" ${S1}/><path d="M540 74H562M539 94H563M538 114H564" stroke="#CFC9BC" stroke-width="2"/><path d="M524 52L530 32H572L578 52Z" fill="#2F4A5E" ${S1}/>
    <path d="M534 36L537 50M546 34V50M558 34V50M568 36L566 50" stroke="#7FA9C4" stroke-width="2"/><rect x="526" y="26" width="50" height="7" rx="2" fill="#E9E5DB" ${S1}/><path d="M540 26V8" stroke="${K}" stroke-width="2"/><circle class="blink" cx="540" cy="7" r="3" fill="#E53935"/>
    <g class="radar" style="transform-origin:564px 18px"><path d="M555 22Q564 8 573 22Z" fill="#fff" ${S1}/></g><path d="M564 22V26" stroke="${K}" stroke-width="2"/>` },
  sock: { band: 'airTop', name: '风向袋', box: [12, 58, 80, 86], art: () => `<path d="M30 140V68" stroke="#56606B" stroke-width="3"/><g class="sock" style="transform-origin:30px 74px"><path d="M30 67L74 71V77L30 81Z" fill="#F07B22" ${S1}/><path d="M44 68.3V79.7M58 69.6V78.4" stroke="#fff" stroke-width="7"/></g>` },
  terminal: { band: 'airBot', name: '航站楼', box: [6, 28, 204, 130], art: () => `<path d="M14 150V60Q107 30 200 60V150Z" fill="#DDE3E8" ${S1}/><rect x="24" y="72" width="166" height="56" fill="#5F8FB2" ${S1}/><path d="${rng(7, k => `M${24 + (k + 1) * 20.75} 72V128`)}M24 100H190" stroke="#C8D6E0" stroke-width="2"/>
    <path class="shine" d="M40 72L60 128H74L54 72Z" fill="#fff" opacity=".25"/><rect x="14" y="140" width="186" height="10" fill="#B8BEC4"/><text x="107" y="63" font-size="11" font-weight="700" fill="${K}" text-anchor="middle">航站楼</text>` },
  hangar: { band: 'airBot', name: '机库', box: [206, 30, 150, 128], art: () => `<path d="M214 150V96Q282 34 350 96V150Z" fill="#C7CDD3" ${S1}/><path d="M232 150V106Q282 62 332 106V150Z" fill="#46525E"/><g class="doors"><path d="M234 150V108H258V150ZM306 150V108H330V150Z" fill="#9AA6B1" ${S1}/></g><path d="M214 96Q282 34 350 96" fill="none" stroke="#E07A2E" stroke-width="5"/>` },
  fuel: { band: 'airBot', name: '加油车', box: [350, 104, 84, 70], art: () => `<g class="truck"><rect x="356" y="128" width="48" height="26" rx="10" fill="#fff" ${S1}/><path d="M357 141H403" stroke="${RD}" stroke-width="5"/><path d="M404 154V134Q404 128 410 128H418L428 142V154Z" fill="${Y}" ${S1}/><path d="M410 132H417L423 142H410Z" fill="${GL}"/>` +
    [370, 416].map(x => `<circle cx="${x}" cy="158" r="7" fill="${K}"/><circle cx="${x}" cy="158" r="3" fill="#ccc"/>`).join('') + '</g>' },
  pad: { band: 'airBot', name: '直升机停机坪', box: [426, 120, 104, 70], art: () => `<ellipse cx="478" cy="164" rx="46" ry="17" fill="#5D646B" ${S1}/><ellipse cx="478" cy="164" rx="36" ry="12.5" fill="none" stroke="#F2C230" stroke-width="3"/><path d="M468 158V170M488 158V170M468 164H488" stroke="#fff" stroke-width="4"/>` +
    rng(8, k => { const a = k * Math.PI / 4; return `<circle class="elite" style="animation-delay:${k * .15}s" cx="${(478 + Math.cos(a) * 44).toFixed(1)}" cy="${(164 + Math.sin(a) * 16).toFixed(1)}" r="2.2" fill="#7CF29A"/>` }) },
  launch: { band: 'airBot', name: '火箭发射台', box: [522, 8, 78, 176], art: () => `<rect x="526" y="160" width="70" height="14" fill="#8E949A" ${S1}/><rect x="562" y="28" width="26" height="132" fill="none" stroke="#C0392B" stroke-width="3"/><path d="${rng(8, k => `M562 ${28 + k * 16.5}L588 ${44.5 + k * 16.5}M588 ${28 + k * 16.5}L562 ${44.5 + k * 16.5}`)}" stroke="#C0392B" stroke-width="2"/>
    <path d="M562 60H538M562 104H538" stroke="#C0392B" stroke-width="3"/><circle class="blink" cx="575" cy="24" r="3" fill="#E53935"/>` + [[540, 156, 7], [552, 152, 9], [530, 150, 6]].map(([x, y, r], k) => `<circle class="steam" style="animation-delay:-${k * .9}s" cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('') },
  // 水面
  bridge: { band: 'seaTop', name: '跨海大桥', box: [80, 26, 260, 84], art: () => `<path d="${rng(23, k => { const x = 12 + k * 25.5; return `M${x} ${bridgeY(x).toFixed(1)}V84` })}" stroke="#C9675C" stroke-width="1.2"/><path d="M0 78Q75 72 150 40Q300 100 450 40Q525 72 600 78" fill="none" stroke="#C64A3E" stroke-width="2.5"/>
    <rect y="84" width="600" height="5" fill="#9BA6AF" ${S1}/>` + [150, 450].map(x => `<rect x="${x - 5}" y="34" width="10" height="70" fill="#D8574A" ${S1}/><rect x="${x - 8}" y="52" width="16" height="4" fill="#B5443A"/>`).join('') },
  island: { band: 'seaTop', name: '椰子岛', box: [362, 46, 108, 66], art: () => `<ellipse cx="415" cy="102" rx="46" ry="9" fill="#E8D095" ${S1}/><path d="M412 100Q408 82 420 64" fill="none" stroke="#8A6238" stroke-width="4"/><g class="palm" style="transform-origin:420px 64px">` +
    [-160, -120, -70, -25, 15].map(a => { const r = a * Math.PI / 180, x = 420 + Math.cos(r) * 24, y = 64 + Math.sin(r) * 24 + 8; return `<path d="M420 64Q${(420 + Math.cos(r) * 14).toFixed(1)} ${(64 + Math.sin(r) * 14 - 6).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#4E9A3A" stroke-width="5" stroke-linecap="round"/>` }).join('') + `</g><circle cx="417" cy="68" r="3" fill="#8A6238"/><circle cx="423" cy="69" r="3" fill="#8A6238"/>` },
  lighthouse: { band: 'seaTop', name: '灯塔', box: [500, 4, 100, 128], art: () => `<g class="beam" style="transform-origin:552px 33px"><path d="M552 33L650 16V50Z" fill="#FFF3A6" opacity=".55"/></g><path d="M506 120Q520 102 552 106Q584 102 598 120V126H506Z" fill="#7D858C" ${S1}/>
    <path d="M540 112L544 42H560L564 112Z" fill="#fff" ${S1}/><path d="M542.6 64H561.4L562.3 82H541.7ZM540.9 96H563.1L563.8 110H540.2Z" fill="${RD}"/><rect x="541" y="26" width="22" height="16" rx="2" fill="#FFE27A" ${S1}/><path d="M538 26L552 14L566 26Z" fill="${RD}" ${S1}/><rect x="538" y="40" width="28" height="4" fill="${K}"/>` },
  buoy: { band: 'seaTop', name: '浮标', box: [90, 112, 60, 74], art: () => [[112, '#E53935', 150], [262, '#3BAA5C', 162], [476, '#E53935', 176]].map(([x, c, y], k) => `<g class="bob" style="animation-delay:-${k * .8}s"><path d="M${x - 9} ${y}L${x - 5} ${y - 18}H${x + 5}L${x + 9} ${y}Z" fill="${c}" ${S1}/><path d="M${x} ${y - 18}V${y - 26}" stroke="${K}" stroke-width="2"/><circle class="blink" cx="${x}" cy="${y - 28}" r="3" fill="#FFE27A"/><ellipse cx="${x}" cy="${y + 1}" rx="13" ry="3.5" fill="#fff" opacity=".5"/></g>`).join('') },
  gull: { band: 'seaTop', name: '海鸥', box: [150, 8, 130, 70], art: () => `<g class="gulls">${[[180, 40], [214, 26], [242, 50]].map(([x, y], k) => `<path class="flap" style="animation-delay:-${k * .3}s" d="M${x - 11} ${y}Q${x - 5} ${y - 7} ${x} ${y}Q${x + 5} ${y - 7} ${x + 11} ${y}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`).join('')}</g>` },
  whale: { band: 'seaBot', name: '大鲸鱼', box: [214, 50, 180, 104], art: () => `<ellipse cx="302" cy="140" rx="80" ry="6" fill="#fff" opacity=".35"/><g class="whale"><path d="M230 140Q248 100 300 100Q352 100 362 126Q372 118 382 104Q386 124 376 140Z" fill="#3E6E9A" ${S1}/><path d="M242 136Q300 126 352 134" fill="none" stroke="#9CC3E0" stroke-width="3"/><circle cx="256" cy="120" r="3" fill="${K}"/><path d="M248 128Q256 133 264 128" fill="none" ${S1}/></g>` +
    `<g class="spout">${[[-16, -26], [0, -36], [16, -26]].map(([dx, dy]) => `<path d="M290 98Q${290 + dx * .3} ${98 + dy * .7} ${290 + dx} ${98 + dy}" fill="none" stroke="#E3F5FF" stroke-width="4" stroke-linecap="round"/>`).join('')}</g>` },
  dolphin: { band: 'seaBot', name: '海豚', box: [392, 40, 144, 112], art: () => `<g class="jump"><path d="M-24 2Q-6 -12 14 -6Q22 -4 26 2Q18 3 14 1Q0 6 -14 4L-24 11L-21 2Z" fill="#7DA7C9" ${S1}/><circle cx="16" cy="-3" r="1.6" fill="${K}"/><path d="M-2 -9L2 -18L7 -8Z" fill="#7DA7C9" ${S1}/></g><ellipse class="splash" cx="410" cy="140" rx="14" ry="4" fill="#fff" opacity=".6"/><ellipse class="splash b" cx="520" cy="140" rx="14" ry="4" fill="#fff" opacity=".6"/>` },
  portcrane: { band: 'seaBot', name: '码头吊机', box: [8, 18, 196, 166], art: () => `<path d="M60 156V40M120 156V40" stroke="#E07A2E" stroke-width="7"/><path d="M60 156L120 100M120 156L60 100M60 100L120 40" stroke="#E07A2E" stroke-width="3"/><rect x="14" y="30" width="180" height="12" fill="#E07A2E" ${S1}/><rect x="120" y="42" width="22" height="18" fill="${Y}" ${S1}/>
    <g class="trolley"><rect x="30" y="42" width="16" height="7" fill="${K}"/><path d="M38 49V86" stroke="${K}" stroke-width="2"/><rect x="22" y="86" width="34" height="18" fill="${BL}" ${S1}/><path d="M30 86V104M38 86V104M46 86V104" stroke="#2C6C9F" stroke-width="2"/></g>` },
};
const zoneOfBand = b => b.slice(0, 3);
const decorLeft = z => Object.keys(DECOR).filter(k => zoneOfBand(DECOR[k].band) === z && !decorOn(k));
const decorG = (k, cls = '') => `<g class="deco d-${k} ${k === 'tlight' ? 's-g' : ''} ${cls}" data-k="${k}">${DECOR[k].art()}</g>`;
const decorPreview = k => { const d = DECOR[k]; return `<svg class="dprev" viewBox="${d.box.join(' ')}" preserveAspectRatio="xMidYMid slice">${BANDS[d.band].bg()}${decorG(k)}</svg>` };
const bandShown = b => BANDS[b].need ? decorOn(BANDS[b].need) : b.endsWith('Top') || Object.keys(DECOR).some(k => DECOR[k].band === b && decorOn(k));
const bandHtml = (b, fresh) => `<div class="band b-${b}" data-b="${b}" style="aspect-ratio:600/${BANDS[b].h}"><svg class="art" viewBox="0 0 600 ${BANDS[b].h}">${BANDS[b].bg()}${Object.keys(DECOR).filter(k => DECOR[k].band === b && decorOn(k)).map(k => decorG(k, k === fresh ? 'new' : '')).join('')}</svg></div>`;

/* ---------- 车位 ---------- */
const STALL = {
  lot: n => `<rect width="200" height="150" fill="url(#pk-road)"/><rect width="200" height="88" fill="url(#pk-wall)"/><rect width="200" height="10" fill="#A9A49A"/><ellipse cx="100" cy="24" rx="58" ry="14" fill="url(#pk-glow)" opacity=".7"/><rect x="72" y="12" width="56" height="5" rx="2.5" fill="#FFFDF2"/>
    <text x="190" y="54" font-size="24" font-weight="800" fill="#A29D93" text-anchor="end">A${String(n).padStart(2, '0')}</text><rect y="82" width="200" height="6" fill="#B1ACA2"/><path d="M16 88L4 150M196 88L200 112" stroke="#ECECE4" stroke-width="4"/>
    <ellipse cx="${60 + n * 37 % 80}" cy="128" rx="18" ry="4" fill="#000" opacity=".12"/><rect width="12" height="150" fill="#CBC6BC"/><rect y="112" width="12" height="38" fill="url(#pk-haz)"/><ellipse cx="104" cy="142" rx="78" ry="7" fill="#000" opacity=".3"/>`,
  air: n => `<rect width="200" height="96" fill="url(#pk-sky)"/><rect y="60" width="200" height="34" fill="#AEBBC6"/><rect x="4" y="66" width="192" height="12" fill="#86A3B8"/><path d="M0 66H200" stroke="#97A9B7" stroke-width="2"/>
    <rect y="92" width="200" height="58" fill="url(#pk-apron)"/><path d="M60 92L50 150M150 92L156 150" stroke="#A9ACA5" stroke-width="1.5"/><path d="M0 136H200" stroke="#F2C230" stroke-width="4"/>
    <rect x="184" y="40" width="4" height="54" fill="#56606B"/><rect x="172" y="26" width="28" height="18" rx="2" fill="#222"/><text x="186" y="40" font-size="13" font-weight="800" fill="#F2C230" text-anchor="middle">${n}</text><ellipse cx="104" cy="142" rx="72" ry="6" fill="#000" opacity=".25"/>`,
  sea: n => `<rect width="200" height="70" fill="url(#pk-sky)"/><rect y="66" width="200" height="84" fill="url(#pk-sea)"/>${rng(7, k => `<path class="wv${k % 2 ? ' b' : ''}" d="M${(k * 61 + 20) % 180} ${80 + (k * 23) % 60}q7 -4 14 0" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>`)}
    <rect x="2" y="36" width="12" height="114" fill="#8A6238" ${S1}/><path d="M2 60H14M2 100H14" stroke="#6B4A28" stroke-width="2"/><rect x="0" y="30" width="16" height="8" rx="2" fill="#6B4A28"/><path d="M14 46Q60 70 100 64" fill="none" stroke="#D9C49A" stroke-width="2.5"/>
    <rect x="22" y="40" width="26" height="16" rx="2" fill="#fff" ${S1}/><text x="35" y="52" font-size="11" font-weight="800" fill="${BL}" text-anchor="middle">${n}</text>`,
};
const stallHtml = (z, i, n) => { const c = ownedCycle(i), on = c >= 0; return `<button class="stall ${on ? '' : 'locked'}" data-i="${i}"><svg class="art" viewBox="0 0 200 150" preserveAspectRatio="none">${STALL[z](n + 1)}</svg><i class="grain"></i><span class="spot">${drawVehicle(i, { have: on ? 3 : 0, cycle: Math.max(0, c) })}</span><b>${VEHICLES[i].name}</b></button>` };

/* ---------- 路过的车：开过马路、从跑道起飞、从海面驶过 ---------- */
const topFor = (groundY, w, H, bot = 129) => (groundY - bot / 140 * w * 6 * .7) / H * 100;
function mover(band, i, w, top) {
  const el = document.createElement('div'); el.className = 'mover'; el.style.width = w + '%'; el.style.top = top + '%';
  el.innerHTML = drawVehicle(i, { cycle: Math.max(0, ownedCycle(i)), cls: 'run' }); band.append(el);
  return { el, svg: el.firstElementChild };
}
const place = (el, x, dy = 0, r = 0) => { el.style.left = x + '%'; el.style.transform = `translateY(${dy}%) rotate(${r}deg)` };
const setLight = (tl, s) => { if (tl) { tl.classList.remove('s-r', 's-y', 's-g'); tl.classList.add('s-' + s) } };
const ACTORS = {
  lotTop(band, later) {
    const pool = ownIn('lot'); if (!pool.length) return null;
    const i = pick(pool), w = 22, m = mover(band, i, w, topFor(190, w, 220)), tl = band.querySelector('.d-tlight'), gate = band.querySelector('.d-gate'), zebra = band.querySelector('.d-zebra'), bump = band.querySelector('.d-bump');
    const stopX = 393 / 6 - .95 * w, bumpX = 202.5 / 6, gateX = 152 / 6;
    let x = -26, v = 12, state = tl ? 'go' : 'free', hold = 0;
    return {
      el: m.el, step(dt) {
        let vmax = 12;
        const front = x + .95 * w;
        if (bump && front > bumpX - 10 && x + .2 * w < bumpX + 2) vmax = 5;
        if (gate && front > gateX - 12 && x < gateX) vmax = Math.min(vmax, 7);
        if (state === 'go' && x > stopX - 20) { state = 'brake'; setLight(tl, 'y'); later(() => setLight(tl, 'r'), 900) }
        if (state === 'brake') { const d = stopX - x; vmax = Math.min(vmax, Math.max(1.2, d * 2.2)); if (d < .3) { x = stopX; state = 'wait'; hold = 3; zebra?.classList.add('walk') } }
        if (state === 'wait') { vmax = 0; hold -= dt; if (hold < 0) { setLight(tl, 'g'); zebra?.classList.remove('walk'); state = 'free' } }
        v = vmax < v ? Math.max(vmax, v - 24 * dt) : Math.min(vmax, v + 8 * dt);
        x += v * dt;
        if (gate) gate.classList.toggle('up', front > gateX - 7 && x < gateX + 3);
        let dy = 0;
        if (bump) for (const wx of [.25, .76]) { const d = Math.abs(x + wx * w - bumpX); if (d < 1.4) dy -= Math.cos(Math.PI / 2 * d / 1.4) * 6 }
        m.svg.classList.toggle('run', v > .4); place(m.el, x, dy);
        return x < 108;
      },
    };
  },
  lotTrack(band) {
    const pool = ownIn('lot'); if (!pool.length) return null;
    const fast = pool.filter(i => ['race', 'lambo', 'police', 'pickup', 'fire', 'ambulance'].includes(VEHICLES[i].id)), i = pick(fast.length ? fast : pool);
    const w = 20, m = mover(band, i, w, topFor(146, w, 170)), lights = band.querySelector('.d-track');
    let t = 0, x = 120 / 6 - .95 * w, v = 0; place(m.el, x); m.svg.classList.remove('run');
    return {
      el: m.el, step(dt) {
        t += dt;
        if (t < 3.4) { lights.dataset.n = Math.min(5, Math.floor(t / .6)); return true }
        lights.dataset.n = 0; m.svg.classList.add('run'); v = Math.min(60, v + 70 * dt); x += v * dt; place(m.el, x, Math.sin(t * 30) * .6);
        return x < 108;
      },
    };
  },
  airTop(band) {
    const pool = ownIn('air'); if (!pool.length) return null;
    const i = pick(pool), id = VEHICLES[i].id;
    if (!decorOn('runway')) { // 没有跑道：从天上飞过
      const m = mover(band, i, 20, 2 + Math.random() * 10); let x = -24, t = 0;
      return { el: m.el, step(dt) { t += dt; x += 11 * dt; place(m.el, x, Math.sin(t * 2) * 6, Math.sin(t * 2) * -3); return x < 110 } };
    }
    const w = 24, m = mover(band, i, w, topFor(188, w, 220));
    if (['heli', 'drone', 'rocket'].includes(id)) { // 原地升空
      let t = 0, dy = 0, x = 38, r = 0; place(m.el, x); m.el.style.transformOrigin = '50% 88%';
      return {
        el: m.el, step(dt) {
          t += dt; if (t < 1.4) { place(m.el, x, Math.sin(t * 40) * .6); return true }
          if (id === 'rocket') { r = Math.max(-90, r - 120 * dt); if (r <= -90) dy -= (t - 2) * 260 * dt }
          else { dy -= 50 * dt; if (dy < -60) x += 14 * dt }
          place(m.el, x, dy, id === 'rocket' ? r : Math.sin(t * 3) * 3); return dy > -400 && x < 110;
        },
      };
    }
    let x = -26, v = 5;
    return {
      el: m.el, step(dt) {
        v = Math.min(36, v + 9 * dt); x += v * dt; const up = Math.max(0, x - 36);
        place(m.el, x, -(up ** 1.5) * 3.2, -Math.min(11, up * .8)); return x < 110 && up < 60;
      },
    };
  },
  seaTop(band) {
    const pool = ownIn('sea'); if (!pool.length) return null;
    const i = pick(pool), w = 26, m = mover(band, i, w, topFor(202, w, 220, 118)); let x = -28, t = 0;
    return { el: m.el, step(dt) { t += dt; x += 7 * dt; place(m.el, x, Math.sin(t * 2.2) * 2, Math.sin(t * 1.7) * 1.5); return x < 108 } };
  },
};

/* ---------- 画面 ---------- */
function park(zone = 'lot', fresh) {
  const list = VEHICLES.map((v, i) => i).filter(i => zoneOf(i) === zone), all = z => VEHICLES.filter((v, i) => zoneOf(i) === z).length;
  const [top, bot] = LAYOUT[zone], bands = l => l.filter(bandShown).map(b => bandHtml(b, fresh)).join('');
  app.innerHTML = `<div class="screen park z-${zone}"><div class="bar"><button class="btn" id="back">回工地</button><div class="tabs">${Object.entries(ZONES).map(([k, z]) => `<button class="tab ${k === zone ? 'on' : ''}" data-z="${k}">${z.name}<small>${ownIn(k).length}/${all(k)}</small></button>`).join('')}</div></div>
    <div class="field">${bands(top)}<div class="stalls">${list.map((i, n) => stallHtml(zone, i, n)).join('')}</div>${bands(bot)}</div>
    ${canMod() && decorLeft(zone).length ? `<button class="btn go fab" id="deco">装饰${ZONES[zone].name}</button>` : ''}</div>`;
  $('#back').onclick = () => go(home);
  app.querySelectorAll('.tab').forEach(b => b.onclick = () => { wakeAudio(); pop(); say(ZONES[b.dataset.z].name); go(park, b.dataset.z) });
  if ($('#deco')) $('#deco').onclick = () => { wakeAudio(); pop(); go(decorPick, zone) };
  app.querySelectorAll('.stall').forEach(b => b.onclick = () => { const i = +b.dataset.i; wakeAudio(); if (ownedCycle(i) < 0) return say(`${VEHICLES[i].name}还没有，继续收集零件吧`); poke($('.vehicle', b), i); say(VEHICLES[i].name) });
  app.querySelectorAll('.deco').forEach(g => g.addEventListener('click', () => {
    const k = g.dataset.k; wakeAudio(); pop(); say(DECOR[k].name);
    if (k === 'tlight') return setLight(g, g.classList.contains('s-g') ? 'y' : g.classList.contains('s-y') ? 'r' : 'g');
    if (k === 'gate') { g.classList.add('up'); return later(() => g.classList.remove('up'), 1800) }
    g.classList.remove('act'); void g.getBoundingClientRect(); g.classList.add('act'); later(() => g.classList.remove('act'), 1600);
  }));
  if (fresh) { const g = $(`.d-${fresh}`); g?.closest('.band').scrollIntoView({ block: 'center' }); say(`装上了${DECOR[fresh].name}`) }
  // 每条街景隔几秒来一台自己的车
  const timers = [], later = (f, ms) => timers.push(setTimeout(f, ms)), live = [], wait = {};
  let raf, last = performance.now();
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (const band of app.querySelectorAll('.band')) {
      const b = band.dataset.b, a = live.find(a => a.b === b);
      if (a) { if (a.step(dt) === false) { a.el.remove(); live.splice(live.indexOf(a), 1); wait[b] = now + 2500 + Math.random() * 4000 } }
      else if (ACTORS[b] && now > (wait[b] ??= now + 900) && !document.hidden) { const n = ACTORS[b](band, later); if (n) live.push({ ...n, b }); else wait[b] = now + 8000 }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  leave = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout) };
}

function decorPick(zone) {
  const left = decorLeft(zone);
  if (!canMod() || !left.length) return go(park, zone);
  const opts = shuffle(left).slice(0, 3), tip = `给${ZONES[zone].name}挑一件装饰`;
  app.innerHTML = `<div class="screen yard"><div class="bar"><button class="btn" id="back">回工地</button></div><p class="tip">${tip}</p>
    <div class="grid pickcars few decos">${opts.map(k => `<button class="car" data-k="${k}">${decorPreview(k)}${DECOR[k].name}</button>`).join('')}</div></div>`;
  say(tip); let busy = false;
  $('#back').onclick = () => go(home);
  app.querySelectorAll('.car').forEach(b => b.onclick = async () => {
    wakeAudio(); pop(); if (busy) return; busy = true;
    const k = b.dataset.k, here = $('.screen');
    try { await api('decor', { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), item: k }) }
    catch (e) { busy = false; if (here.isConnected) { if (e.refused) { await sync().catch(() => { }); go(home) } toast(e.refused ? '改装机会已经用掉了' : '没连上电脑，改装机会先留着') } return }
    if (here.isConnected) { chime(); go(park, zone, k) }
  });
}
