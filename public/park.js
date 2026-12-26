/* ---------- 停车场 · 飞机场 · 水面 ----------
   每个区是一整幅场景，一屏放下；点哪台车，哪台就出发。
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
/* ---------- 三个区都是一整幅场景（坐标宽 600），一屏放下 ----------
   停车场：露天停车场，后面是城市和树，前面是马路；右下角出入口有抬杆，右边是加油站、洗车房。
   飞机场：后面是航站楼，机位排成一排；前面是滑行道、跑道，再往下是设施区。
   水面：远处是海和天，近处是码头泊位。 */
const LOT = (() => {
  const n = VEHICLES.filter(v => !v.air && !v.sea).length, PER = 7, ROWS = Math.max(3, Math.ceil(n / PER)), gap = Math.min(62, 124 / (ROWS - 1));
  return { n, PER, ROWS, gap, H: 390, row0: 128, aisle: 418, gateY: 296, roadY: 362, pumpX: 500, pumpY: 299, w: 52 };
})();
const lotSpot = n => { const y = LOT.row0 + (LOT.ROWS - 1 - Math.floor(n / LOT.PER)) * LOT.gap; return { x: 40 + 54 * (n % LOT.PER), y, lane: y + LOT.gap * .36 } };
const AIR = { H: 530, standY: 236, taxiY: 262, rwY: 338, w: 80 };
const airSpot = (n, m) => ({ x: (n + .5) * 600 / Math.max(m, 6), y: AIR.standY });
const SEA = { H: 400, berthY: 356, w: 58 };
const seaSpot = (n, m) => ({ x: 250 + n * Math.min(66, 330 / Math.max(1, m - 1)), y: SEA.berthY });
function lotBg() {
  const { ROWS, PER, H } = LOT, rows = Array.from({ length: ROWS }, (_, k) => LOT.row0 + k * LOT.gap);
  const tree = (x, y, r, c) => `<rect x="${x - 2}" y="${y}" width="4" height="${r + 6}" fill="#6B4A2E"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * .35}" cy="${y - r * .3}" r="${r * .55}" fill="#7DB05C" opacity=".8"/>`;
  return `<rect width="600" height="110" fill="url(#pk-sky)"/><g transform="translate(0 -24)">${city()}</g>
    ${rng(26, k => tree(8 + k * 23.5, 80 + (k % 3) * 2, 11 + (k * 7) % 5, k % 2 ? '#5C9447' : '#4E8540'))}
    <rect y="92" width="600" height="8" fill="#5E8F48"/><path d="${rng(61, k => `M${k * 10} 92V100`)}" stroke="#4A7639" stroke-width="1"/>
    <rect y="100" width="600" height="200" fill="#686E75"/>${grainRect(100, 200)}
    <rect x="436" y="100" width="164" height="198" fill="#C9C4BA"/>${grainRect(100, 198).replace('width="600"', 'x="436" width="164"')}<path d="M436 100V298" stroke="#F2C230" stroke-width="3"/>
    ${rows.map((y, k) => rng(PER + 1, j => `<path d="M${13 + 54 * j} ${y - 20}L${8 + 54 * j} ${y + 4}" stroke="#EDEDE6" stroke-width="2.2"/>`) + `<path d="M13 ${y + 4}H391" stroke="#EDEDE6" stroke-width="1.2" opacity=".5"/>` +
      rng(PER, j => `<text x="${40 + 54 * j}" y="${y + 13}" font-size="7" font-weight="700" fill="#EDEDE6" opacity=".55" text-anchor="middle">A${String((ROWS - 1 - k) * PER + j + 1).padStart(2, '0')}</text>`)).join('')}
    ${rows.map(y => `<path d="M60 ${y + LOT.gap * .36 - 6}h18l-5 -4M200 ${y + LOT.gap * .36 - 6}h18l-5 -4" fill="none" stroke="#EDEDE6" stroke-width="2" opacity=".7"/>`).join('')}
    <path d="M418 140v20l-4 -5M418 160l4 -5" fill="none" stroke="#EDEDE6" stroke-width="2" opacity=".7"/>
    <rect y="298" width="400" height="6" fill="#B9B3A8"/><rect x="436" y="298" width="164" height="6" fill="#B9B3A8"/>
    <rect x="440" y="262" width="22" height="30" rx="2" fill="#ECE7DB" ${S1}/><rect x="444" y="267" width="14" height="10" fill="${GL}" ${S1}/><path d="M437 262H465L462 257H440Z" fill="${BL}" ${S1}/>
    <path d="M400 246V262M436 246V262" stroke="#6B7580" stroke-width="2"/><rect x="398" y="240" width="40" height="13" rx="2" fill="#2E8B57" ${S1}/><text x="418" y="250" font-size="8" font-weight="800" fill="#fff" text-anchor="middle">出入口</text>
    <g class="gate2"><rect x="434" y="276" width="6" height="18" rx="1.5" fill="#F2C230" ${S1}/><g class="arm" style="transform-origin:437px 280px"><path d="M437 280H398" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M437 280H398" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M437 280H398" stroke="#E53935" stroke-width="3" stroke-dasharray="6 6"/></g><circle cx="437" cy="280" r="2.5" fill="${K}"/></g>
    <rect y="304" width="600" height="8" fill="#CFCAC1"/><rect y="312" width="600" height="58" fill="url(#pk-road)"/>${grainRect(312, 58)}<path d="M0 316H600M0 366H600" stroke="#E6E6E0" stroke-width="1.6"/><path d="M0 341H600" stroke="#EDEDE6" stroke-width="2.4" stroke-dasharray="21 18"/>
    <rect y="370" width="600" height="4" fill="#9E998F"/><rect y="374" width="600" height="${H - 374}" fill="#CFCAC1"/>`;
}
function seaBg() {
  const m = VEHICLES.filter(v => v.sea).length, xs = Array.from({ length: m }, (_, n) => seaSpot(n, m).x);
  return `<rect width="600" height="100" fill="url(#pk-sky)"/><path d="M0 98Q60 88 130 94T260 92T420 95T600 90V100H0Z" fill="#8FAE9A"/>
    <rect y="98" width="600" height="264" fill="url(#pk-sea)"/>${wavelets(108, 350, 40)}${wavelets(112, 346, 30, 'wv b')}
    ${xs.map((x, n) => `<rect x="${x - 36}" y="322" width="6" height="42" fill="#8A6238" ${S1}/><path d="M${x - 33} 336Q${x - 10} 350 ${x + 6} 344" fill="none" stroke="#D9C49A" stroke-width="1.8"/><rect x="${x - 12}" y="384" width="24" height="10" rx="2" fill="#fff" ${S1}/><text x="${x}" y="392" font-size="8" font-weight="800" fill="${BL}" text-anchor="middle">C${n + 1}</text>`).join('')}
    <rect y="360" width="600" height="40" fill="#BDB8AE"/>${grainRect(360, 40)}<rect y="360" width="600" height="5" fill="#8F8A80"/>${xs.map(x => `<rect x="${x + 22}" y="366" width="9" height="7" rx="2" fill="#3B4148"/>`).join('')}`;
}
// 装饰原来画在各自的条带里：放进整幅场景时平移、缩放到固定的位置 [区, x, y, 缩放]
const PLACE = {
  lamp: ['lot', 20, 211.2, .8], tlight: ['lot', 72, 211.2, .8], zebra: ['lot', 0, 211.2, .8], bump: ['lot', 0, 211.2, .8], cone: ['lot', -40, 211.2, .8],
  gas: ['lot', 439.6, 199.2, .55], wash: ['lot', 349.3, 101.4, .55], charger: ['lot', 354.4, 101.4, .55], tree: ['lot', 217.8, 34.3, .55], track: ['lot', 0, 0, 1],
  runway: ['air', 0, 150, 1], tower: ['air', 0, 16, 1], sock: ['air', 40, 340, 1], hangar: ['air', 0, 340, 1], fuel: ['air', 0, 340, 1], pad: ['air', 0, 340, 1], launch: ['air', 0, 340, 1],
  bridge: ['sea', 0, 0, 1], island: ['sea', 0, 0, 1], lighthouse: ['sea', 0, 0, 1], buoy: ['sea', 0, 0, 1], gull: ['sea', 0, 0, 1], whale: ['sea', 0, 130, 1], dolphin: ['sea', 0, 130, 1], portcrane: ['sea', 0, 210, 1],
};
function airBg() {
  const m = VEHICLES.filter(v => v.air).length, xs = Array.from({ length: Math.max(m, 6) }, (_, n) => airSpot(n, m).x);
  return `<rect width="600" height="160" fill="url(#pk-sky)"/>${[[90, 30, 1], [330, 18, .8], [500, 40, 1.1]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".9"><ellipse rx="26" ry="9" fill="#fff"/><ellipse cx="-10" cy="-6" rx="13" ry="9" fill="#fff"/><ellipse cx="9" cy="-8" rx="15" ry="11" fill="#fff"/></g>`).join('')}
    <path d="M-4 76Q300 46 604 76V150H-4Z" fill="#DDE3E8" ${S1}/><rect x="6" y="88" width="588" height="50" fill="#5F8FB2" ${S1}/><path d="${rng(24, k => `M${6 + (k + 1) * 24.5} 88V138`)}M6 112H594" stroke="#C8D6E0" stroke-width="2"/>
    ${rng(5, k => `<path class="shine" style="animation-delay:-${k}s" d="M${30 + k * 120} 88L${48 + k * 120} 138H${60 + k * 120}L${42 + k * 120} 88Z" fill="#fff" opacity=".22"/>`)}<rect x="-4" y="138" width="608" height="12" fill="#B8BEC4" ${S1}/>
    <text x="300" y="80" font-size="15" font-weight="800" fill="${K}" text-anchor="middle">航站楼</text>
    <rect y="150" width="600" height="120" fill="url(#pk-apron)"/>${grainRect(150, 120)}<path d="${rng(13, k => `M${k * 50} 150V270`)}M0 200H600" stroke="#A9ACA5" stroke-width="1.5"/>
    ${xs.map((x, n) => `<path d="M${x} 150V244M${x - 30} 244H${x + 30}" stroke="#F2C230" stroke-width="3"/><rect x="${x - 15}" y="140" width="30" height="11" rx="2" fill="#222"/><text x="${x}" y="149" font-size="10" font-weight="800" fill="#F2C230" text-anchor="middle">B${n + 1}</text>`).join('')}
    <path d="M0 262H600" stroke="#F2C230" stroke-width="3.5"/><path d="M0 269H600" stroke="#E9E9E2" stroke-width="2"/>
    <rect y="270" width="600" height="90" fill="#8DBE66"/>${grainRect(270, 90)}<path d="${rng(12, k => `M${k * 50} 270h25v90h-25z`)}" fill="#fff" opacity=".07"/>${rng(15, k => `<circle cx="${20 + k * 40}" cy="275" r="2.4" fill="#5AA0E8"/>`)}
    <rect y="360" width="600" height="${AIR.H - 360}" fill="url(#pk-apron)"/>${grainRect(360, AIR.H - 360)}<path d="M0 360H600" stroke="#9EA19A" stroke-width="2"/><path d="${rng(13, k => `M${k * 50} 360V${AIR.H}`)}" stroke="#A9ACA5" stroke-width="1.5"/>`;
}
const BANDS = {
  lotTrack: { h: 170, need: 'track', bg: () => `<rect width="600" height="170" fill="#86B85A"/>${grainRect(0, 170)}<path d="${rng(12, k => `M${k * 50} 0h25v170h-25z`)}" fill="#fff" opacity=".06"/>` },
  seaTop: { h: 220, bg: () => `<rect width="600" height="100" fill="url(#pk-sky)"/><path d="M0 98Q60 88 130 94T260 92T420 95T600 90V100H0Z" fill="#8FAE9A"/>
    <rect y="98" width="600" height="122" fill="url(#pk-sea)"/>${wavelets(108, 214, 26)}${wavelets(112, 210, 20, 'wv b')}` },
  seaBot: { h: 190, bg: () => `<rect width="600" height="152" fill="url(#pk-sea)"/>${wavelets(8, 146, 22)}${wavelets(14, 140, 16, 'wv b')}
    <rect y="150" width="600" height="40" fill="#BDB8AE"/>${grainRect(150, 40)}<rect y="150" width="600" height="5" fill="#8F8A80"/>${[250, 420, 560].map(x => `<rect x="${x - 6}" y="156" width="12" height="10" rx="3" fill="#3B4148"/>`).join('')}` },
};
const LAYOUT = { lot: [[], []], air: [[], []], sea: [[], []] };

/* ---------- 装饰 ---------- */
const cone = (x, y) => `<path d="M${x - 8} ${y}L${x - 3} ${y - 20}H${x + 3}L${x + 8} ${y}Z" fill="#F07B22" ${S1}/><path d="M${x - 5} ${y - 9}H${x + 5}" stroke="#fff" stroke-width="3.5"/><rect x="${x - 11}" y="${y - 2}" width="22" height="4" rx="1.5" fill="#F07B22" ${S1}/>`;
const duck = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cy="-7" rx="8" ry="6" fill="#FFD54A" ${S1}/><circle cx="5" cy="-15" r="5" fill="#FFD54A" ${S1}/><path d="M9 -16L15 -14L9 -12Z" fill="#F08A24"/><circle cx="6" cy="-16" r="1.2" fill="${K}"/></g>`;
const bridgeY = x => { const seg = x < 150 ? [0, 78, 75, 72, 150, 40] : x < 450 ? [150, 40, 300, 100, 450, 40] : [450, 40, 525, 72, 600, 78]; const t = (x - seg[0]) / (seg[4] - seg[0]); return (1 - t) ** 2 * seg[1] + 2 * (1 - t) * t * seg[3] + t * t * seg[5] };
const DECOR = {
  // 停车场 · 马路
  lamp: { band: 'lotRoad', name: '路灯', box: [50, 18, 110, 110], art: () => [80, 330, 560].map(x => `<rect x="${x - 4}" y="110" width="8" height="12" fill="#56606B"/><path d="M${x} 112V40Q${x} 30 ${x + 10} 30H${x + 24}" fill="none" stroke="#56606B" stroke-width="5"/><path d="M${x + 16} 26H${x + 38}L${x + 34} 34H${x + 20}Z" fill="#3E4852"/><ellipse class="glow" cx="${x + 27}" cy="42" rx="24" ry="13" fill="url(#pk-glow)"/>`).join('') },
  tlight: { band: 'lotRoad', name: '红绿灯', box: [350, 12, 110, 196], art: () => `<path d="M393 130V195" stroke="#F4F4EE" stroke-width="5"/><rect x="397" y="50" width="7" height="72" fill="#56606B"/><rect x="384" y="16" width="33" height="70" rx="8" fill="#2F3740" ${S1}/>` +
    [['r', '#E53935', 30], ['y', '#FBC02D', 51], ['g', '#43C463', 72]].map(([c, f, y]) => `<circle cx="400.5" cy="${y}" r="8.5" fill="#1B2026"/><g class="l${c}"><circle cx="400.5" cy="${y}" r="15" fill="${f}" fill-opacity=".28"/><circle cx="400.5" cy="${y}" r="8.5" fill="${f}"/></g>`).join('') },
  zebra: { band: 'lotRoad', name: '斑马线', box: [396, 116, 84, 100], art: () => rng(7, k => `<rect x="412" y="${131 + k * 9.4}" width="50" height="5.6" fill="#F2F2EC" opacity=".92"/>`) + `<g class="walker">${duck(437, 210)}</g>` },
  bump: { band: 'lotRoad', name: '减速带', box: [172, 116, 62, 92], art: () => rng(7, k => `<rect x="195" y="${128 + k * 10}" width="15" height="10" fill="${k % 2 ? '#2B2B2B' : '#F2C230'}"/>`) + `<rect x="195" y="128" width="15" height="70" rx="3" fill="none" stroke="#1E1E1E" stroke-width="1.5"/>` },
  cone: { band: 'lotRoad', name: '雪糕筒', box: [230, 86, 64, 42], art: () => cone(250, 121) + cone(274, 121) + cone(516, 121) },
  // 停车场 · 设施
  gas: { band: 'lotFac', name: '加油站', box: [8, 24, 196, 160], art: () => `<rect x="34" y="56" width="8" height="114" fill="#9AA3AD" ${S1}/><rect x="168" y="56" width="8" height="114" fill="#9AA3AD" ${S1}/><path d="M18 38H192V60H18Z" fill="#fff" ${S1}/><path d="M18 52H192" stroke="${RD}" stroke-width="8"/><text x="105" y="48" font-size="10" font-weight="700" fill="${K}" text-anchor="middle">加油站</text>` +
    [70, 124].map(x => `<rect x="${x}" y="112" width="26" height="58" rx="4" fill="${W}" ${S1}/><rect x="${x + 5}" y="118" width="16" height="12" rx="2" fill="#203040"/><rect class="digits" x="${x + 7}" y="121" width="12" height="6" fill="#7CF29A"/><path d="M${x + 26} 134Q${x + 37} 140 ${x + 32} 158" fill="none" stroke="${K}" stroke-width="3"/><rect x="${x + 3}" y="140" width="20" height="5" fill="${RD}"/>`).join('') + `<rect x="18" y="170" width="174" height="6" fill="#B2ADA3"/>` },
  wash: { band: 'lotFac', name: '洗车房', box: [194, 44, 144, 140], art: () => `<rect x="204" y="70" width="124" height="102" fill="#E7EEF3" ${S1}/><path d="M198 70H334L326 54H206Z" fill="${BL}" ${S1}/><text x="266" y="67" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">洗车</text><rect x="222" y="92" width="88" height="80" fill="#36414C"/>` +
    [244, 288].map(x => `<g class="brush"><circle cx="${x}" cy="132" r="17" fill="#4FA3D9"/><path d="M${x - 17} 132H${x + 17}M${x} 115V149M${x - 12} 120L${x + 12} 144M${x + 12} 120L${x - 12} 144" stroke="#BFE3F7" stroke-width="3"/></g>`).join('') +
    [[232, 104, 6], [298, 100, 5], [266, 110, 7], [254, 160, 5]].map(([x, y, r], k) => `<circle class="suds" style="animation-delay:-${k * .7}s" cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`).join('') },
  charger: { band: 'lotFac', name: '充电桩', box: [340, 100, 64, 84], art: () => [352, 378].map(x => `<rect x="${x}" y="116" width="20" height="56" rx="4" fill="#3DAA6B" ${S1}/><rect x="${x + 4}" y="122" width="12" height="10" rx="2" fill="#203040"/><path class="bolt" d="M${x + 11} 138L${x + 5} 148H${x + 10}L${x + 8} 157L${x + 15} 146H${x + 10}Z" fill="#F7E05A"/>`).join('') },
  tree: { band: 'lotFac', name: '大树花坛', box: [400, 36, 196, 146], art: () => `<rect x="404" y="152" width="188" height="22" rx="3" fill="#A8774F" ${S1}/>` + [[432, 96, 30], [490, 82, 38], [554, 98, 30]].map(([x, y, r]) =>
    `<rect x="${x - 4}" y="${y}" width="8" height="${152 - y}" fill="#7A5434"/><g class="crown" style="transform-origin:${x}px ${y + r}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#5E9E48"/><circle cx="${x - r * .4}" cy="${y - r * .3}" r="${r * .6}" fill="#76B658"/><circle cx="${x + r * .35}" cy="${y + r * .25}" r="${r * .5}" fill="#4E8A3C"/></g>`).join('') +
    rng(13, k => `<circle cx="${414 + k * 14}" cy="${150 - (k % 2) * 3}" r="3.5" fill="${['#F06292', '#FFD54F', '#FFFFFF', '#BA68C8'][k % 4]}"/>`) },
  track: { band: 'lotScene', name: '赛车起跑线', box: [236, 262, 110, 112], art: () => rng(16, k => `<rect x="${272 + (k % 2) * 6}" y="${312 + Math.floor(k / 2) * 7.25}" width="6" height="7.25" fill="${(k + Math.floor(k / 2)) % 2 ? '#fff' : '#222'}"/>`) +
    `<rect x="262" y="284" width="4" height="22" fill="#6B7580"/><rect x="292" y="284" width="4" height="22" fill="#6B7580"/><rect x="256" y="276" width="46" height="13" rx="3" fill="#2F3740" ${S1}/><g class="lights">${rng(5, k => `<circle class="sl" cx="${264 + k * 7.5}" cy="282.5" r="2.8"/>`)}</g>` },
  // 飞机场
  runway: { band: 'airRun', name: '跑道', box: [0, 120, 250, 96], art: () => `<rect y="140" width="600" height="60" fill="url(#pk-road)"/>${grainRect(140, 60)}<path d="M0 143.5H600M0 196.5H600" stroke="#EDEDE6" stroke-width="2.5"/>` +
    rng(6, k => `<rect x="18" y="${148 + k * 8}" width="48" height="4.5" fill="#EDEDE6"/>`) + `<text x="96" y="178" font-size="22" font-weight="800" fill="#EDEDE6" text-anchor="middle" transform="rotate(90 96 170)">09</text><path d="M130 170H600" stroke="#EDEDE6" stroke-width="3" stroke-dasharray="26 20"/>` +
    rng(15, k => `<circle class="elite" style="animation-delay:${(k * .1).toFixed(1)}s" cx="${20 + k * 40}" cy="141" r="2.6" fill="#FFE27A"/><circle class="elite" style="animation-delay:${(k * .1).toFixed(1)}s" cx="${20 + k * 40}" cy="199" r="2.6" fill="#FFE27A"/>`) },
  tower: { band: 'airSky', name: '塔台', box: [500, 0, 100, 140], art: () => `<path d="M536 134L540 54H562L566 134Z" fill="#E9E5DB" ${S1}/><path d="M540 74H562M539 94H563M538 114H564" stroke="#CFC9BC" stroke-width="2"/><path d="M524 52L530 32H572L578 52Z" fill="#2F4A5E" ${S1}/>
    <path d="M534 36L537 50M546 34V50M558 34V50M568 36L566 50" stroke="#7FA9C4" stroke-width="2"/><rect x="526" y="26" width="50" height="7" rx="2" fill="#E9E5DB" ${S1}/><path d="M540 26V8" stroke="${K}" stroke-width="2"/><circle class="blink" cx="540" cy="7" r="3" fill="#E53935"/>
    <g class="radar" style="transform-origin:564px 18px"><path d="M555 22Q564 8 573 22Z" fill="#fff" ${S1}/></g><path d="M564 22V26" stroke="${K}" stroke-width="2"/>` },
  sock: { band: 'airFac', shift: [40, 0], name: '风向袋', box: [12, 58, 80, 86], art: () => `<path d="M30 140V68" stroke="#56606B" stroke-width="3"/><g class="sock" style="transform-origin:30px 74px"><path d="M30 67L74 71V77L30 81Z" fill="#F07B22" ${S1}/><path d="M44 68.3V79.7M58 69.6V78.4" stroke="#fff" stroke-width="7"/></g>` },
  hangar: { band: 'airFac', name: '机库', box: [206, 30, 150, 128], art: () => `<path d="M214 150V96Q282 34 350 96V150Z" fill="#C7CDD3" ${S1}/><path d="M232 150V106Q282 62 332 106V150Z" fill="#46525E"/><g class="doors"><path d="M234 150V108H258V150ZM306 150V108H330V150Z" fill="#9AA6B1" ${S1}/></g><path d="M214 96Q282 34 350 96" fill="none" stroke="#E07A2E" stroke-width="5"/>` },
  fuel: { band: 'airFac', name: '加油车', box: [350, 104, 84, 70], art: () => `<g class="truck"><rect x="356" y="128" width="48" height="26" rx="10" fill="#fff" ${S1}/><path d="M357 141H403" stroke="${RD}" stroke-width="5"/><path d="M404 154V134Q404 128 410 128H418L428 142V154Z" fill="${Y}" ${S1}/><path d="M410 132H417L423 142H410Z" fill="${GL}"/>` +
    [370, 416].map(x => `<circle cx="${x}" cy="158" r="7" fill="${K}"/><circle cx="${x}" cy="158" r="3" fill="#ccc"/>`).join('') + '</g>' },
  pad: { band: 'airFac', name: '直升机停机坪', box: [426, 120, 104, 70], art: () => `<ellipse cx="478" cy="164" rx="46" ry="17" fill="#5D646B" ${S1}/><ellipse cx="478" cy="164" rx="36" ry="12.5" fill="none" stroke="#F2C230" stroke-width="3"/><path d="M468 158V170M488 158V170M468 164H488" stroke="#fff" stroke-width="4"/>` +
    rng(8, k => { const a = k * Math.PI / 4; return `<circle class="elite" style="animation-delay:${k * .15}s" cx="${(478 + Math.cos(a) * 44).toFixed(1)}" cy="${(164 + Math.sin(a) * 16).toFixed(1)}" r="2.2" fill="#7CF29A"/>` }) },
  launch: { band: 'airFac', name: '火箭发射台', box: [522, 8, 78, 176], art: () => `<rect x="526" y="160" width="70" height="14" fill="#8E949A" ${S1}/><rect x="562" y="28" width="26" height="132" fill="none" stroke="#C0392B" stroke-width="3"/><path d="${rng(8, k => `M562 ${28 + k * 16.5}L588 ${44.5 + k * 16.5}M588 ${28 + k * 16.5}L562 ${44.5 + k * 16.5}`)}" stroke="#C0392B" stroke-width="2"/>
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
const decorLeft = z => Object.keys(DECOR).filter(k => PLACE[k]?.[0] === z && !decorOn(k));
const decorG = (k, cls = '') => `<g class="deco d-${k} ${k === 'tlight' ? 's-g' : ''} ${cls}" data-k="${k}">${DECOR[k].art()}</g>`;
const decorAt = (k, cls) => { const [, x, y, z] = PLACE[k]; return `<g transform="translate(${x} ${y}) scale(${z})">${decorG(k, cls)}</g>` };
const decorPreview = k => {
  const d = DECOR[k], [zone, x, y, z] = PLACE[k], b = d.box;
  return `<svg class="dprev" viewBox="${[b[0] * z + x, b[1] * z + y, b[2] * z, b[3] * z].join(' ')}" preserveAspectRatio="xMidYMid slice">${SCENE[zone].bg()}${decorAt(k)}</svg>`;
};
const bandShown = b => !BANDS[b] ? false : BANDS[b].need ? decorOn(BANDS[b].need) : b.endsWith('Top') || Object.keys(DECOR).some(k => DECOR[k].band === b && decorOn(k));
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
  seaTop(band) {
    const pool = ownIn('sea'); if (!pool.length) return null;
    const i = pick(pool), w = 26, m = mover(band, i, w, topFor(202, w, 220, 118)); let x = -28, t = 0;
    return { el: m.el, step(dt) { t += dt; x += 7 * dt; place(m.el, x, Math.sin(t * 2.2) * 2, Math.sin(t * 1.7) * 1.5); return x < 108 } };
  },
};

/* ---------- 场景里的车：点哪台，哪台就出发 ---------- */
const SCENE = { lot: { H: LOT.H, bg: lotBg, w: LOT.w, spot: lotSpot }, air: { H: AIR.H, bg: airBg, w: AIR.w, spot: airSpot }, sea: { H: SEA.H, bg: seaBg, w: SEA.w, spot: seaSpot } };
function sceneHtml(zone, fresh) {
  const sc = SCENE[zone];
  const decos = Object.keys(DECOR).filter(k => PLACE[k]?.[0] === zone && decorOn(k)).map(k => decorAt(k, k === fresh ? 'new' : '')).join('');
  return `<div class="pscene z-${zone}" style="aspect-ratio:600/${sc.H}"><svg class="art" viewBox="0 0 600 ${sc.H}">${sc.bg()}${decos}</svg></div>`;
}
function sceneRun(zone, scene) {
  const sc = SCENE[zone], H = sc.H, lot = zone === 'lot', list = VEHICLES.map((v, i) => i).filter(i => zoneOf(i) === zone), m = list.length;
  let dead = false, trip = null, queued = null;
  const STOP = {}, road = { busy: false }, actors = [], gate = scene.querySelector('.gate2');
  const rafP = () => new Promise((res, rej) => dead ? rej(STOP) : requestAnimationFrame(t => dead ? rej(STOP) : res(t)));
  const frames = async fn => { let last = performance.now(); for (; ;) { const t = await rafP(), dt = Math.min(.05, (t - last) / 1000); last = t; if (fn(dt) === false) return } };
  const sleep = ms => { let e = 0; return frames(dt => (e += dt * 1000) < ms) };
  const until = f => frames(() => !f());
  const draw = A => {
    A.el.style.left = (A.x - A.w / 2) / 6 + '%'; A.el.style.top = (A.y + A.dy - .65 * A.w) / H * 100 + '%'; A.el.style.width = A.w / 6 + '%';
    A.vb.style.transform = `scaleX(${A.face}) rotate(${A.r}deg)`; A.svg.classList.toggle('run', !!A.moving);
    if (gate) gate.classList.toggle('up', actors.some(B => B.el.isConnected && Math.abs(B.x - LOT.aisle) < 30 && B.y > LOT.gateY - 46 && B.y < LOT.gateY + 40));
  };
  const make = (i, spot) => {
    const el = document.createElement(spot ? 'button' : 'div'), own = ownedCycle(i) >= 0;
    el.className = `pv ${own ? '' : 'locked'}`; el.dataset.i = i; el.setAttribute('aria-label', VEHICLES[i].name);
    el.innerHTML = `<span class="vb">${drawVehicle(i, { have: own || !spot ? 3 : 0, cycle: Math.max(0, ownedCycle(i)) })}</span><i class="fuel"><s></s></i>`;
    scene.append(el);
    const A = { i, el, vb: el.firstElementChild, svg: el.querySelector('svg'), x: spot ? spot.x : 660, y: spot ? spot.y : 0, w: sc.w, face: 1, r: 0, dy: 0, v: 0, spot };
    actors.push(A); draw(A); return A;
  };
  const drop = A => { A.el.remove(); actors.splice(actors.indexOf(A), 1) };
  // 直线开到 (tx, ty)：自动起步、刹车；keep 表示不掉头（倒车、前后挪动），through 表示不减速直接接下一段
  const moveTo = (A, tx, ty, { v: vmax = 70, keep = false, through = false } = {}) => {
    if (!keep && Math.abs(tx - A.x) > 2) A.face = tx > A.x ? 1 : -1;
    return frames(dt => {
      const dx = tx - A.x, dy = ty - A.y, d = Math.hypot(dx, dy);
      if (d < .6) { A.x = tx; A.y = ty; if (!through) { A.v = 0; A.moving = false } draw(A); return false }
      A.v = Math.min(vmax, A.v + 90 * dt, through ? 1e9 : Math.sqrt(180 * d) + 4); const s = Math.min(d, A.v * dt);
      A.x += dx / d * s; A.y += dy / d * s; A.moving = true; draw(A);
    });
  };
  /* 马路（车从右往左开）：减速带、红绿灯、斑马线 */
  const roadRun = (A, x1) => {
    const tl = scene.querySelector('.d-tlight'), zebra = scene.querySelector('.d-zebra'), bump = scene.querySelector('.d-bump'), stopX = 388 + .47 * A.w, bumpX = 162;
    let state = tl && A.x > stopX + 20 ? 'go' : 'free', hold = 0; A.face = -1;
    return frames(dt => {
      let vmax = 80; const front = A.x - .47 * A.w, back = A.x + .47 * A.w;
      if (bump && front < bumpX + 28 && back > bumpX - 4) vmax = 28;
      if (state === 'go' && A.x < stopX + 80) { state = 'brake'; setLight(tl, 'y'); setTimeout(() => !dead && setLight(tl, 'r'), 900) }
      if (state === 'brake') { const d = A.x - stopX; vmax = Math.min(vmax, Math.max(6, d * 2.2)); if (d < 1.2) { state = 'wait'; hold = 3; zebra?.classList.add('walk') } }
      if (state === 'wait') { vmax = 0; hold -= dt; if (hold < 0) { setLight(tl, 'g'); zebra?.classList.remove('walk'); state = 'free' } }
      A.v = vmax < A.v ? Math.max(vmax, A.v - 110 * dt) : Math.min(vmax, A.v + 40 * dt); A.x -= A.v * dt;
      A.dy = 0; if (bump) for (const o of [-.26, .25]) { const d = Math.abs(A.x + o * A.w - bumpX); if (d < 6) A.dy -= Math.cos(Math.PI / 2 * d / 6) * 3 }
      A.moving = A.v > 2; draw(A); return A.x > x1;
    });
  };
  /* 加油站：从马路拐进去，停在油枪前，加满再回马路 */
  const refuel = async (A, tapped) => {
    const gas = scene.querySelector('.d-gas');
    await moveTo(A, 560, LOT.roadY, { through: true }); await moveTo(A, LOT.pumpX, LOT.pumpY, { v: 40 });
    A.el.classList.add('fueling'); gas?.classList.add('fueling'); if (tapped) say(`${VEHICLES[A.i].name}在加油`);
    await sleep(2800); A.el.classList.remove('fueling'); gas?.classList.remove('fueling'); if (tapped) say('加满啦');
    await moveTo(A, 450, LOT.roadY, { v: 50, through: true });
  };
  const lotTrip = async A => {
    const s = A.spot, ax = LOT.aisle;
    await moveTo(A, s.x, s.lane, { v: 18, keep: true });
    await moveTo(A, ax, s.lane, { v: 55 });
    await moveTo(A, ax, LOT.gateY - 20, { v: 40, keep: true });
    await until(() => !road.busy); road.busy = true;
    await moveTo(A, ax, LOT.roadY, { v: 35, keep: true });
    await roadRun(A, -60); road.busy = false;
    await sleep(1500); await until(() => !road.busy); road.busy = true;
    A.x = 660; A.y = LOT.roadY; A.face = -1; A.v = 60; draw(A);
    if (decorOn('gas')) await refuel(A, true);
    await moveTo(A, ax, LOT.roadY); road.busy = false;
    await moveTo(A, ax, s.lane, { v: 40, keep: true });
    await moveTo(A, s.x, s.lane, { v: 55 }); A.face = 1; draw(A); await sleep(200);
    await moveTo(A, s.x, s.y, { v: 18, keep: true });
  };
  const seaTrip = async A => {
    const s = A.spot;
    await moveTo(A, s.x, s.y - 50, { v: 20, keep: true });
    await moveTo(A, 680, s.y - 60, { v: 60 });
    await sleep(1500); A.x = -70; A.y = 230; A.face = 1; A.v = 50; draw(A);
    await moveTo(A, s.x, 240, { v: 60 }); await moveTo(A, s.x, s.y, { v: 20, keep: true });
  };
  const airTrip = async A => {
    const s = A.spot, id = VEHICLES[A.i].id, rw = decorOn('runway') ? AIR.rwY : AIR.taxiY;
    if (id === 'heli' || id === 'drone') {
      let t = 0; await sleep(500);
      await frames(dt => { t += dt; A.v = Math.min(90, A.v + 45 * dt); A.y -= A.v * dt; A.r = Math.sin(t * 3) * 3; draw(A); return A.y > -70 });
      A.v = 0; await sleep(1800);
      await frames(dt => { t += dt; A.y += Math.max(14, Math.min(90, (s.y - A.y) * 1.2)) * dt; A.r = Math.sin(t * 3) * 3; if (A.y >= s.y) { A.y = s.y; A.r = 0 } draw(A); return A.y < s.y });
    } else if (id === 'rocket') {
      await frames(dt => { A.r = Math.max(-90, A.r - 90 * dt); draw(A); return A.r > -90 });
      let t = 0; await frames(dt => { t += dt; A.dy = t < 1.2 ? Math.sin(t * 70) : 0; if (t > 1.2) { A.v += 170 * dt; A.y -= A.v * dt } draw(A); return A.y > -130 });
      A.v = 0; A.dy = 0; await sleep(2200);
      await frames(dt => { A.y += Math.max(16, Math.min(170, (s.y - A.y) * 1.4)) * dt; if (A.y >= s.y) A.y = s.y; draw(A); return A.y < s.y });
      await frames(dt => { A.r = Math.min(0, A.r + 90 * dt); draw(A); return A.r < 0 });
    } else {
      await moveTo(A, s.x, AIR.taxiY, { v: 20, keep: true });
      await moveTo(A, 50, AIR.taxiY, { v: 60 });
      if (rw !== AIR.taxiY) await moveTo(A, 50, rw, { v: 30, keep: true });
      A.face = 1; draw(A); await sleep(700);
      await frames(dt => { A.v = Math.min(320, A.v + 115 * dt); A.x += A.v * dt; const up = Math.max(0, A.x - 250); A.y = rw - up * up * .004 - up * .12; A.r = -Math.min(12, up * .08); A.moving = up < 1; draw(A); return A.x < 720 && A.y > -90 });
      A.moving = false; await sleep(1600);
      A.x = -100; A.face = 1; A.r = -3; A.v = 190; const tx = 230;
      await frames(dt => { A.x += A.v * dt; const k = Math.min(1, (A.x + 100) / (tx + 100)); A.y = rw - 230 * (1 - k) ** 1.4; draw(A); return k < 1 });
      A.r = 0; await frames(dt => { A.v = Math.max(45, A.v - 125 * dt); A.x += A.v * dt; A.moving = true; draw(A); return A.x < 470 });
      if (rw !== AIR.taxiY) await moveTo(A, 500, AIR.taxiY, { v: 30, keep: true });
      await moveTo(A, s.x, AIR.taxiY, { v: 60 }); A.face = 1; draw(A); await sleep(200);
      await moveTo(A, s.x, s.y, { v: 20, keep: true });
    }
  };
  const run = { lot: lotTrip, air: airTrip, sea: seaTrip }[zone];
  const start = (A, tapped) => {
    if (trip) { if (tapped && trip !== A && queued !== A) { queued = A; say(`${VEHICLES[A.i].name}排队，马上就出发`) } return }
    trip = A; A.el.classList.add('moving'); if (tapped) say(`${VEHICLES[A.i].name}出发啦`);
    run(A).then(() => { A.el.classList.remove('moving'); A.moving = false; A.v = 0; A.r = 0; draw(A) }, () => { })
      .finally(() => { trip = null; if (!dead && queued) { const q = queued; queued = null; start(q, false) } });
  };
  const parked = list.map((i, n) => make(i, sc.spot(n, m)));
  parked.forEach(A => A.el.onclick = () => {
    wakeAudio(); if (ownedCycle(A.i) < 0) return say(`${VEHICLES[A.i].name}还没有，继续收集零件吧`);
    if (trip === A) return; honk(A.i); start(A, true);
  });
  if (gate) gate.onclick = () => { wakeAudio(); pop(); gate.classList.add('up'); setTimeout(() => gate.classList.remove('up'), 1500) };
  /* 平时：马路上隔一会儿开过一台自己的车（装了加油站多半会进去加油，装了赛车跑道偶尔来一场起跑）；
     飞机场隔一会儿有一架飞一圈；海面上隔一会儿驶过一条船 */
  const race = async A => {
    const lights = scene.querySelector('.d-track'); A.x = 316; A.y = LOT.roadY; A.face = -1; draw(A);
    for (let n = 1; n <= 5; n++) { lights.dataset.n = n; await sleep(600) }
    await sleep(400); lights.dataset.n = 0;
    await frames(dt => { A.v = Math.min(260, A.v + 200 * dt); A.x -= A.v * dt; A.dy = Math.sin(A.x) * .4; A.moving = true; draw(A); return A.x > -80 });
  };
  (async () => {
    for (; ;) {
      await sleep(lot ? 2500 + Math.random() * 4000 : zone === 'air' ? 10000 + Math.random() * 8000 : 6000 + Math.random() * 6000);
      if (zone === 'air') { const pool = parked.filter(A => ownedCycle(A.i) >= 0); if (!trip && pool.length) start(pick(pool), false); continue }
      const pool = ownIn(zone); if (trip || road.busy || !pool.length) continue;
      road.busy = true;
      if (zone === 'sea') { const A = make(pick(pool)); A.x = -70; A.y = 200; A.face = 1; draw(A); try { await moveTo(A, 680, 205, { v: 40, through: true }) } finally { drop(A); road.busy = false } continue }
      const fast = pool.filter(i => ['race', 'f1', 'lambo', 'police', 'pickup', 'fire', 'ambulance', 'jeep'].includes(VEHICLES[i].id));
      const racing = decorOn('track') && fast.length && Math.random() < .35, A = make(pick(racing ? fast : pool));
      try {
        if (racing) await race(A);
        else { A.x = 660; A.y = LOT.roadY; A.face = -1; A.v = 60; draw(A); if (decorOn('gas') && Math.random() < .7) await refuel(A, false); await roadRun(A, -60) }
      } finally { drop(A); road.busy = false }
    }
  })().catch(() => { });
  return () => { dead = true };
}

/* ---------- 画面 ---------- */
function park(zone = 'lot', fresh) {
  const list = VEHICLES.map((v, i) => i).filter(i => zoneOf(i) === zone), all = z => VEHICLES.filter((v, i) => zoneOf(i) === z).length;
  const [top, bot] = LAYOUT[zone], bands = l => l.filter(bandShown).map(b => bandHtml(b, fresh)).join('');
  app.innerHTML = `<div class="screen park z-${zone}"><div class="bar"><button class="btn" id="back">回工地</button><div class="tabs">${Object.entries(ZONES).map(([k, z]) => `<button class="tab ${k === zone ? 'on' : ''}" data-z="${k}">${z.name}<small>${ownIn(k).length}/${all(k)}</small></button>`).join('')}</div></div>
    <div class="field fit">${sceneHtml(zone, fresh)}</div>
    ${canMod() && decorLeft(zone).length ? `<button class="btn go fab" id="deco">装饰${ZONES[zone].name}</button>` : ''}</div>`;
  $('#back').onclick = () => go(home);
  app.querySelectorAll('.tab').forEach(b => b.onclick = () => { wakeAudio(); pop(); say(ZONES[b.dataset.z].name); go(park, b.dataset.z) });
  if ($('#deco')) $('#deco').onclick = () => { wakeAudio(); pop(); go(decorPick, zone) };
  app.querySelectorAll('.stall').forEach(b => b.onclick = () => { const i = +b.dataset.i; wakeAudio(); if (ownedCycle(i) < 0) return say(`${VEHICLES[i].name}还没有，继续收集零件吧`); poke($('.vehicle', b), i); say(VEHICLES[i].name) });
  app.querySelectorAll('.deco').forEach(g => g.addEventListener('click', () => {
    const k = g.dataset.k; wakeAudio(); pop(); say(DECOR[k].name);
    if (k === 'tlight') return setLight(g, g.classList.contains('s-g') ? 'y' : g.classList.contains('s-y') ? 'r' : 'g');
    g.classList.remove('act'); void g.getBoundingClientRect(); g.classList.add('act'); later(() => g.classList.remove('act'), 1600);
  }));
  if (fresh) say(`装上了${DECOR[fresh].name}`);
  const stopScene = sceneRun(zone, $('.pscene'));
  const fit = () => { const f = $('.field'), sc = $('.pscene'); if (f && sc) sc.style.width = Math.min(f.clientWidth, f.clientHeight * 600 / SCENE[zone].H) + 'px' };
  fit(); addEventListener('resize', fit);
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
  leave = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); stopScene(); removeEventListener('resize', fit) };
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
