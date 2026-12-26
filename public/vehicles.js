// 24 台车，每台由 3 个零件组成：base(底盘) body(车身) tool(装备)。画布 200x140，车头朝右。gift: 收集到才能选，其余一开始就能选。
const K = '#2B3A4E', GL = '#C4E6F3', W = '#FFF9EC', GY = '#9AA7B4';
const S0 = `stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const R = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${S0}/>`;
const P = (d, f) => `<path d="${d}" fill="${f}" ${S0}/>`;
const wheel = (x, y, r) => `<g class="wheel"><circle cx="${x}" cy="${y}" r="${r}" fill="${K}"/><circle cx="${x}" cy="${y}" r="${r * .55}" fill="${W}"/><path d="M${x - r * .5} ${y}H${x + r * .5}M${x} ${y - r * .5}V${y + r * .5}" stroke="${GY}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * .18}" fill="${K}"/></g>`;
const beam = (pts, w, f) => `<polyline points="${pts}" fill="none" stroke="${K}" stroke-width="${w + 6}" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const track = (x, w) => `<rect x="${x}" y="98" width="${w}" height="32" rx="16" fill="${K}"/><rect x="${x + 6}" y="104" width="${w - 12}" height="20" rx="10" fill="${GY}"/>` +
  [0, 1, 2, 3].map(i => wheel(x + 17 + i * (w - 34) / 3, 114, 9)).join('');
const Y = '#F6B82C', RD = '#E2553F', BL = '#3F8FCB', GN = '#4FA67A', OR = '#EF7F3A', LM = '#8CC63F', LM2 = '#6A9E2A', PK = '#2E9C8F', PK2 = '#227A70';

const HS = '#EEF3F7', GT = '#5BAE4E', GT2 = '#3F8A36', OL = '#7A8B3A', OL2 = '#5D6C2A', FB = '#2E6F9E', BR = '#8A6238';
const VEHICLES = [
  { id: 'excavator', name: '挖掘机', parts: ['履带', '驾驶室', '大铲斗'], honk: [196, 247], anim: ['dig', 105, 82],
    base: track(28, 116),
    body: P('M34 70Q34 62 42 62H70V98H40Q34 98 34 90Z', '#E09A1C') + P('M66 98V48Q66 42 72 42H100Q106 42 109 50L116 78V98Z', Y) + P('M76 52H97L104 76H76Z', GL) + R(40, 50, 8, 14, 2, K),
    tool: beam('108,86 138,30 170,62', 10, Y) + P('M158 60L182 64Q186 92 160 96L154 88Q166 82 158 60Z', '#E09A1C') + `<circle cx="138" cy="30" r="5" fill="${K}"/>` },
  { id: 'dumper', name: '翻斗车', parts: ['大轮子', '车头', '翻斗'], honk: [165, 208], anim: ['tip', 24, 94],
    base: R(16, 94, 166, 11, 4, K) + wheel(46, 112, 18) + wheel(86, 112, 18) + wheel(154, 112, 18),
    body: P('M132 94V52Q132 46 138 46H160Q165 46 168 52L176 70Q184 72 184 80V94Z', OR) + P('M142 55H158L166 72H142Z', GL) + `<circle cx="179" cy="84" r="4" fill="${W}"/>`,
    tool: P('M30 48Q44 28 60 40Q74 22 92 38Q108 32 116 48Z', '#B9864F') + P('M10 48H128L120 92H26Z', Y) + `<path d="M44 56L50 86M72 56V86M100 56L96 86" ${S0}/>` },
  { id: 'prop', name: '小飞机', air: 1, parts: ['起落架', '机身', '翅膀和螺旋桨'], honk: [330, 392], anim: ['wob', 100, 80],
    base: `<path d="M84 92L78 116M122 92L130 116" ${S0}/>` + wheel(78, 119, 10) + wheel(130, 119, 10),
    body: P('M20 34H36L54 62Q100 46 146 56Q170 60 172 76Q170 94 140 98H84Q44 92 22 66Z', RD) + P('M96 55Q104 36 120 38Q134 42 138 56Z', GL) + `<path d="M40 76Q100 88 168 82" stroke="${W}" stroke-width="6" fill="none"/>`,
    tool: P('M66 78H136Q144 78 142 86L140 90H62Q54 86 66 78Z', W) + R(170, 69, 10, 14, 5, K) + `<g class="prop"><ellipse cx="183" cy="76" rx="5" ry="32" fill="${GY}" ${S0}/></g>` },
  { id: 'dozer', name: '推土机', parts: ['履带', '驾驶室', '推土铲'], honk: [147, 185], anim: ['lift', 70, 100],
    base: track(26, 118),
    body: P('M92 98V66H132Q140 66 140 74V98Z', Y) + P('M40 98V44Q40 38 46 38H88Q94 38 94 44V98Z', '#E09A1C') + P('M50 48H84V72H50Z', GL) + R(112, 44, 8, 22, 2, K),
    tool: beam('92,108 156,108', 7, GY) + P('M158 66Q148 98 162 128L182 130Q166 96 174 64Z', GY) },
  { id: 'mixer', name: '搅拌车', parts: ['大轮子', '车头', '搅拌罐'], honk: [175, 220], anim: ['wob', 78, 66],
    base: R(14, 94, 170, 11, 4, K) + wheel(42, 112, 18) + wheel(82, 112, 18) + wheel(156, 112, 18),
    body: P('M134 94V50Q134 44 140 44H162Q168 44 170 50L178 72Q184 74 184 80V94Z', GN) + P('M144 53H160L167 72H144Z', GL) + R(24, 82, 18, 12, 2, GN),
    tool: P('M18 34L34 28Q84 18 112 44Q130 60 122 78Q112 92 86 90Q46 84 26 56Z', W) + `<clipPath id="@@"><path d="M18 34L34 28Q84 18 112 44Q130 60 122 78Q112 92 86 90Q46 84 26 56Z"/></clipPath><g clip-path="url(#@@)"><g class="churn">${[-50, -16, 18, 52, 86].map(x => `<path d="M${x} 20Q${x + 20} 50 ${x + 8} 92" stroke="${OR}" stroke-width="9" fill="none"/>`).join('')}</g></g>` + P('M18 34L34 28Q84 18 112 44Q130 60 122 78Q112 92 86 90Q46 84 26 56Z', 'none') },
  { id: 'heli', name: '直升机', air: 1, parts: ['起落架', '机身', '大旋翼'], honk: [294, 349], anim: ['wob', 122, 40],
    base: `<path d="M98 98L92 118M140 98L146 118" ${S0}/>` + `<path d="M70 121H162Q172 121 174 112" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/>`,
    body: P('M12 46L26 44L34 62L86 64Q98 46 126 46Q168 48 174 80Q174 102 144 102H104Q84 102 76 80L26 72Z', BL) + P('M130 54Q160 56 166 80H130Z', GL) + `<circle cx="104" cy="78" r="9" fill="${W}" ${S0}/>`,
    tool: R(119, 30, 8, 17, 2, K) + `<g class="rotor"><rect x="50" y="22" width="146" height="9" rx="4.5" fill="${GY}" ${S0}/></g><g class="wheel"><path d="M18 34V60M5 47H31" stroke="${K}" stroke-width="5" stroke-linecap="round"/></g>` },
  { id: 'roller', name: '压路机', parts: ['后轮', '驾驶室', '大滚筒'], honk: [139, 175], anim: ['shake', 150, 100],
    base: R(40, 88, 76, 12, 4, K) + wheel(52, 104, 26),
    body: P('M30 78V62Q30 56 36 56H70V90H62Q52 70 30 78Z', Y) + P('M68 92V60H112Q120 60 120 68V92Z', '#E09A1C') + `<path d="M72 58V30M112 58V30" ${S0}/>` + R(62, 22, 62, 10, 4, Y),
    tool: beam('112,84 148,84 148,100', 7, Y) + `<g class="wheel drum"><circle cx="150" cy="102" r="28" fill="${GY}" ${S0}/><path d="M150 76V128M124 102H176M132 84L168 120M168 84L132 120" stroke="#7D8A97" stroke-width="3"/><circle cx="150" cy="102" r="15" fill="${Y}" ${S0}/><path d="M150 90V114M138 102H162" stroke="${K}" stroke-width="4" stroke-linecap="round"/></g>` },
  { id: 'crane', name: '吊车', parts: ['大轮子', '驾驶室', '长吊臂'], honk: [156, 196], anim: ['lift', 70, 66],
    base: R(12, 90, 174, 14, 4, OR) + wheel(38, 112, 18) + wheel(78, 112, 18) + wheel(156, 112, 18),
    body: P('M138 90V58Q138 52 144 52H166Q172 52 174 58L184 76V90Z', OR) + P('M147 60H164L172 76H147Z', GL) + R(48, 62, 46, 28, 5, Y),
    tool: beam('68,70 166,18', 10, Y) + `<path d="M88 52L96 62M106 42L114 52M124 33L132 43M142 23L150 33" stroke="${K}" stroke-width="3"/><g class="sway" style="transform-origin:168px 18px"><path d="M168 18V40" ${S0}/><path d="M168 40Q178 46 170 52Q162 54 161 47" fill="none" stroke="${RD}" stroke-width="5" stroke-linecap="round"/></g>` },
  { id: 'fire', name: '消防车', parts: ['大轮子', '红车身', '云梯'], honk: [392, 523], anim: ['lift', 34, 42],
    base: R(14, 94, 170, 10, 4, K) + wheel(48, 112, 18) + wheel(150, 112, 18),
    body: P('M12 94V58Q12 52 18 52H124V94Z', RD) + P('M120 94V50Q120 44 126 44H164Q171 44 174 52L184 74V94Z', RD) + P('M132 53H162L171 73H132Z', GL) + R(28, 62, 24, 20, 3, W) + R(60, 62, 24, 20, 3, W) + R(92, 62, 20, 20, 3, W) + `<g class="blink">${R(136, 35, 18, 9, 4, BL)}</g>`,
    tool: beam('24,44 120,24', 3, GY) + beam('24,32 120,12', 3, GY) + `<path d="M40 30L42 40M60 26L62 36M80 22L82 32M100 18L102 28" stroke="${K}" stroke-width="4"/>` },
  { id: 'race', name: '赛车', parts: ['赛车轮', '车身', '尾翼'], honk: [440, 587], anim: ['shake', 30, 80],
    base: R(30, 102, 140, 10, 5, K) + wheel(50, 110, 20) + wheel(150, 110, 20),
    body: P('M18 102V84Q22 74 44 74H78Q90 54 112 56Q126 58 132 76Q176 78 188 102H174Q170 84 150 84Q130 84 126 102H74Q70 84 50 84Q30 84 26 102Z', BL) + P('M92 74Q98 62 112 64Q120 66 122 75Z', GL) + `<circle cx="100" cy="90" r="10" fill="${W}"/><path d="M100 84V96" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`,
    tool: `<path d="M26 76V56M44 74V56" ${S0}/>` + P('M10 46H54L48 58H10Z', OR) },
  { id: 'forklift', name: '叉车', parts: ['小轮子', '驾驶室', '货叉和箱子'], honk: [262, 330], anim: ['hoist', 150, 90],
    base: R(28, 94, 96, 14, 5, K) + wheel(48, 114, 16) + wheel(106, 114, 16),
    body: P('M24 94V68Q24 60 32 60H62L70 78H118V94Z', OR) + `<path d="M42 60L50 24H98L116 78" fill="none" ${S0} style="stroke-width:6"/><path d="M98 78L90 58" ${S0}/>` + R(64, 66, 26, 12, 4, K),
    tool: beam('130,18 130,118', 5, GY) + `<path d="M132 112H188" stroke="${K}" stroke-width="7" stroke-linecap="round"/>` + R(142, 68, 40, 40, 3, '#C9955C') + `<path d="M162 68V84M150 98H160" ${S0}/>` },
  { id: 'jet', name: '大客机', air: 1, parts: ['起落架', '机身', '翅膀和发动机'], honk: [220, 277], anim: ['wob', 100, 80],
    base: `<path d="M86 92V116M152 90V116" ${S0}/>` + wheel(80, 119, 9) + wheel(96, 119, 9) + wheel(152, 119, 9),
    body: P('M8 26H28L52 56H156Q188 58 194 78Q188 94 156 94H62Q28 88 18 62Z', W) + `<path d="M20 66Q30 84 64 88H182" stroke="${BL}" stroke-width="7" fill="none"/>` + [64, 80, 96, 112, 128, 144].map(x => `<circle cx="${x}" cy="69" r="4.5" fill="${BL}"/>`).join('') + P('M164 62Q180 64 186 73H164Z', GL),
    tool: P('M8 26H28L46 50L26 54Z', BL) + P('M114 80L70 112H54L82 80Z', BL) + R(82, 92, 30, 15, 7, GY) },
  { id: 'fighter', name: '战斗机', air: 1, parts: ['起落架', '机身', '翅膀和喷火口'], honk: [349, 440], anim: ['wob', 100, 80],
    base: `<path d="M80 92V116M144 90V116" ${S0}/>` + wheel(80, 119, 10) + wheel(144, 119, 9),
    body: P('M26 66Q60 54 104 54Q160 58 196 80Q160 96 104 96H40Q28 92 26 66Z', '#7C9DAE') + P('M108 55Q124 36 144 48Q156 56 160 63Z', GL) + `<path d="M62 62L72 94" stroke="${Y}" stroke-width="8"/>`,
    tool: P('M34 62L20 24H40L74 58Z', OR) + P('M122 80L58 108H38L66 78Z', OR) + P('M16 70H30V90H16Z', K) + `<g class="rotor"><path d="M14 72L-4 80L14 88Z" fill="${Y}" ${S0}/></g>` },
  { id: 'police', name: '警车', parts: ['车轮', '车身', '警灯'], honk: [440, 349], anim: ['shake', 104, 40],
    base: R(20, 98, 164, 10, 5, K) + wheel(54, 112, 18) + wheel(148, 112, 18),
    body: P('M12 100V74Q12 66 24 66H46L66 42Q70 38 78 38H118Q126 38 132 44L152 66H174Q188 68 190 84V100Z', W) + P('M13 76H190L190 90H12Z', BL) + P('M58 65L74 47H96V65Z', GL) + P('M104 65V47H120L140 65Z', GL) + `<path d="M100 66V99" ${S0}/><circle cx="184" cy="73" r="4" fill="${Y}"/>`,
    tool: `<g class="blink">${R(82, 30, 18, 9, 4, RD)}</g><g class="blink b">${R(100, 30, 18, 9, 4, BL)}</g>` + `<path d="M76 73L80 81L89 82L82 88L84 96L76 92L68 96L70 88L63 82L72 81Z" fill="${Y}" ${S0}/>` },
  { id: 'train', name: '小火车', gift: 1, parts: ['车轮', '车身', '烟囱'], honk: [294, 370], anim: ['shake', 140, 40],
    base: R(14, 92, 164, 12, 4, K) + P('M174 94H180L196 124H172Z', RD) + wheel(40, 108, 22) + wheel(90, 108, 22) + wheel(130, 115, 15) + wheel(162, 115, 15) + `<path d="M40 108H90" stroke="${GY}" stroke-width="6" stroke-linecap="round"/>`,
    body: P('M78 52H164Q178 52 178 72T164 92H78Z', GN) + `<path d="M108 52V92M140 52V92" stroke="${Y}" stroke-width="6"/>` + P('M18 92V34H78V92Z', RD) + P('M30 44H66V66H30Z', GL) + P('M10 24H86L80 36H16Z', K),
    tool: P('M144 52L140 22H168L164 52Z', K) + R(136, 16, 36, 9, 4, Y) + P('M100 52Q100 38 112 38T124 52Z', Y) + `<circle class="puff" cx="150" cy="4" r="8" fill="#fff" ${S0}/><circle class="puff b" cx="146" cy="2" r="7" fill="#fff" ${S0}/>` },
  { id: 'rocket', name: '火箭', gift: 1, air: 1, parts: ['尾翼', '箭身', '火箭头'], honk: [262, 523], anim: ['wob', 100, 80],
    base: P('M60 54L28 22H14L26 62Z', RD) + P('M60 94L28 126H14L26 86Z', RD) + R(14, 60, 20, 28, 4, K) + `<g class="rotor"><path d="M12 62L-14 74L12 86Z" fill="${Y}" ${S0}/></g>`,
    body: P('M30 50H140V98H30Q24 74 30 50Z', W) + `<circle cx="104" cy="74" r="14" fill="${GL}" ${S0}/><circle cx="66" cy="74" r="10" fill="${GL}" ${S0}/><path d="M42 51V97" stroke="${BL}" stroke-width="8"/>`,
    tool: P('M138 50Q176 54 196 74Q176 94 138 98Z', RD) + `<path d="M150 62Q164 64 174 71" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>` },
  // 以下是第二批：无人机和各种船。船自带海浪，放在哪个画面里都像浮在水上
  { id: 'drone', name: '无人机', air: 1, parts: ['支架和相机', '机身', '螺旋桨'], honk: [523, 659], anim: ['wob', 100, 70],
    base: `<path d="M80 94L68 120M120 94L132 120M56 120H80M120 120H144" ${S0} style="stroke-width:5"/><path d="M100 96V102" ${S0}/><circle cx="100" cy="109" r="10" fill="${K}"/><circle cx="103" cy="107" r="4" fill="${GL}"/>`,
    body: beam('26,48 76,74', 6, GY) + beam('174,48 124,74', 6, GY) + R(66, 62, 68, 34, 14, OR) + R(80, 70, 40, 12, 6, GL),
    tool: R(16, 40, 20, 10, 3, K) + R(164, 40, 20, 10, 3, K) + `<g class="rotor"><rect x="-6" y="31" width="64" height="7" rx="3.5" fill="${GY}" ${S0}/></g><g class="rotor"><rect x="142" y="31" width="64" height="7" rx="3.5" fill="${GY}" ${S0}/></g>` },
  { id: 'sailboat', name: '帆船', sea: 1, parts: ['海浪', '船身', '船帆'], honk: [262, 330], anim: ['wob', 100, 90],
    base: P('M-4 112Q22 102 48 112T100 112T152 112T204 112V134H-4Z', '#8ECBE6'),
    body: P('M22 92H184L162 120H44Z', RD) + `<path d="M32 102H176" stroke="${W}" stroke-width="5"/>`,
    tool: beam('104,92 104,14', 4, '#8A6238') + P('M110 18Q152 48 158 86H110Z', W) + P('M98 24L54 86H98Z', Y) + P('M104 14L124 18L104 24Z', RD) },
  { id: 'speedboat', name: '快艇', sea: 1, parts: ['浪花', '船身', '发动机'], honk: [440, 523], anim: ['shake', 30, 90],
    base: P('M-4 114Q22 104 48 114T100 114T152 114T204 114V134H-4Z', '#8ECBE6') + `<path d="M48 110Q34 92 16 96M70 112Q62 98 48 92" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    body: P('M104 84L122 62H134L128 84Z', GL) + P('M30 84H150Q186 86 196 96L176 118H46Q32 106 30 84Z', Y) + `<path d="M38 100H184" stroke="${RD}" stroke-width="6"/>` + R(68, 72, 28, 12, 4, BL),
    tool: R(10, 62, 30, 10, 4, GY) + R(14, 70, 22, 30, 5, K) + `<path d="M25 100V120" stroke="${K}" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'ship', name: '大轮船', sea: 1, parts: ['海浪', '船身', '烟囱'], honk: [131, 165], anim: ['shake', 110, 30],
    base: P('M-4 116Q22 106 48 116T100 116T152 116T204 116V136H-4Z', '#8ECBE6'),
    body: R(40, 52, 120, 30, 4, W) + [54, 70, 86, 102, 118, 134, 148].map(x => `<circle cx="${x}" cy="67" r="4.5" fill="${BL}"/>`).join('') + R(62, 36, 78, 18, 3, W) +
      P('M8 80H192L176 118H24Z', BL) + `<path d="M14 94H186" stroke="${W}" stroke-width="5"/>`,
    tool: P('M88 38L84 10H106L102 38Z', RD) + P('M118 38L114 10H136L132 38Z', RD) + `<path d="M85 18H105M115 18H135" stroke="${K}" stroke-width="5"/><circle class="puff" cx="96" cy="0" r="7" fill="#fff" ${S0}/><circle class="puff b" cx="126" cy="0" r="7" fill="#fff" ${S0}/>` },
  { id: 'submarine', name: '潜水艇', sea: 1, parts: ['海水', '艇身', '潜望镜'], honk: [196, 165], anim: ['hoist', 120, 30],
    base: P('M-4 56Q22 46 48 56T100 56T152 56T204 56V134H-4Z', '#8ECBE6') + `<circle class="rise" cx="20" cy="96" r="5" fill="#fff" opacity=".8"/><circle class="rise b" cx="12" cy="104" r="3.5" fill="#fff" opacity=".8"/><path d="M160 134Q150 120 160 108Q170 96 160 86" stroke="${GN}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    body: R(84, 40, 46, 24, 6, Y) + P('M32 76Q32 60 62 60H150Q188 60 190 86Q188 112 150 112H62Q32 112 32 96Z', Y) + P('M32 78L14 66V106L32 94Z', OR) + [96, 126, 156].map(x => `<circle cx="${x}" cy="86" r="8" fill="${GL}" ${S0}/>`).join(''),
    tool: beam('120,42 120,14 138,14', 5, GY) },
  { id: 'ambulance', name: '救护车', parts: ['车轮', '车身', '顶灯'], honk: [587, 440], anim: ['shake', 70, 30],
    base: R(16, 98, 168, 10, 5, K) + wheel(50, 112, 18) + wheel(150, 112, 18),
    body: P('M12 100V40Q12 34 18 34H124V100Z', W) + P('M120 100V56Q120 50 126 50H156Q162 50 166 56L186 80V100Z', W) + P('M132 58H156L172 78H132Z', GL) +
      `<path d="M13 86H185" stroke="${RD}" stroke-width="8"/><path d="M68 46V76M53 61H83" stroke="${RD}" stroke-width="10"/><circle cx="181" cy="86" r="4" fill="${Y}"/>`,
    tool: `<g class="blink">${R(52, 24, 32, 10, 5, BL)}</g><path class="blink b" d="M48 18L42 12M68 14V6M88 18L94 12" stroke="${BL}" stroke-width="4" stroke-linecap="round"/>` },
  // 第三批
  { id: 'lambo', name: '兰博基尼', parts: ['跑车轮', '车身', '剪刀门'], honk: [523, 659], anim: ['door', 122, 64],
    base: R(34, 102, 132, 6, 3, K) + wheel(52, 112, 18) + wheel(152, 112, 18),
    body: P('M6 80H28L26 85H8Z', LM2) + P('M6 102V92Q6 86 14 84L56 76Q78 64 102 60Q122 58 138 64L184 80Q196 84 196 94V102H172Q170 86 152 86Q134 86 132 102H72Q70 86 52 86Q34 86 32 102Z', LM) +
      P('M70 75Q94 62 116 62Q130 62 140 68L152 73Z', GL) + P('M84 74L122 64L128 96H88Z', K) + R(94, 78, 13, 16, 4, '#5B6673') + P('M132 78L150 74L148 90H134Z', K) +
      `<path d="M72 99H132" stroke="${LM2}" stroke-width="4"/>` + P('M178 84L194 91H180Z', W) + R(6, 88, 10, 5, 2, RD),
    tool: P('M82 74L122 63L128 96H86Z', LM) + P('M90 73L119 65L121 74H92Z', GL) + `<path d="M100 82H110" ${S0}/>` },
  { id: 'pickup', name: '皮卡车', parts: ['大轮子', '车头和货斗', '货物'], honk: [220, 262], anim: ['hop', 50, 90],
    base: R(16, 96, 172, 10, 5, K) + wheel(46, 112, 19) + wheel(154, 112, 19),
    body: P('M8 62H94V98H14Q8 98 8 92Z', PK) + `<path d="M10 72H92" stroke="${PK2}" stroke-width="5"/>` + R(5, 68, 7, 12, 2, RD) + P('M92 98V52Q92 46 98 46H132Q140 46 145 52L158 70H180Q192 72 192 84V98Z', PK) + P('M100 54H130L142 70H100Z', GL) + `<path d="M120 54V70M100 78H110" ${S0}/>` + R(184, 84, 8, 10, 2, K) + `<circle cx="184" cy="77" r="4" fill="${W}" ${S0}/>`,
    tool: R(20, 36, 30, 26, 3, '#C9955C') + R(54, 44, 26, 18, 3, '#C9955C') + `<path d="M35 37V61M21 48H49M67 45V61" stroke="#8E6538" stroke-width="3"/>` },
  // 第四批
  { id: 'f1', name: 'F1赛车', parts: ['大赛车轮', '车身和车手', '前后尾翼'], honk: [494, 659], anim: ['shake', 100, 90],
    base: R(58, 102, 92, 6, 3, K) + wheel(40, 108, 22) + wheel(158, 110, 19),
    body: P('M60 104V88Q60 80 70 80H96L104 68H126L136 84H152V104Z', RD) + P('M86 80V66Q86 60 94 60H100L104 68Z', RD) + `<circle cx="115" cy="68" r="9" fill="${Y}" ${S0}/>` + P('M110 64H124V70H110Z', K) +
      `<path d="M62 96H150" stroke="${W}" stroke-width="5"/><circle cx="80" cy="91" r="8" fill="${W}" ${S0}/><path d="M80 86V96" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`,
    tool: `<path d="M28 86V58M40 86V58" ${S0}/>` + P('M4 48H56L52 60H8Z', RD) + `<path d="M10 54H50" stroke="${W}" stroke-width="3"/>` + P('M170 104H198L196 112H170Z', RD) + `<path d="M170 100V108" ${S0}/>` },
  { id: 'truck', name: '货车', parts: ['大轮子', '车头', '大货箱'], honk: [131, 175], anim: ['hop', 70, 88],
    base: R(12, 96, 176, 10, 4, K) + wheel(40, 112, 18) + wheel(78, 112, 18) + wheel(158, 112, 18),
    body: R(14, 88, 124, 8, 2, GY) + P('M136 96V50Q136 44 142 44H164Q170 44 173 50L186 74V96Z', BL) + P('M146 53H163L174 72H146Z', GL) + `<path d="M156 80H168" ${S0}/>` + R(180, 80, 7, 9, 2, Y),
    tool: R(10, 28, 124, 60, 4, W) + `<path d="M12 74H132" stroke="${BL}" stroke-width="8"/><path d="M38 30V72M66 30V72M94 30V72M122 30V72" stroke="#D3DCE4" stroke-width="3"/>` + R(48, 40, 30, 24, 3, '#C9955C') + `<path d="M63 40V52M52 56H60" ${S0}/>` },
  { id: 'bullet', name: '高铁', parts: ['轨道和车轮', '车身', '受电弓'], honk: [587, 784], anim: ['lift', 74, 42],
    base: `<path d="M-4 127H204" stroke="${GY}" stroke-width="6"/><path d="M6 133H194" stroke="#C9955C" stroke-width="5" stroke-dasharray="10 14"/>` + R(28, 102, 44, 10, 4, K) + R(120, 102, 44, 10, 4, K) + wheel(38, 116, 10) + wheel(62, 116, 10) + wheel(130, 116, 10) + wheel(154, 116, 10),
    body: P('M8 104V50Q8 42 16 42H120Q160 44 186 76Q198 92 194 104Z', HS) + [22, 44, 66, 88].map(x => R(x, 54, 16, 14, 4, GL)).join('') + P('M146 50Q168 56 180 72H150Z', GL) +
      `<path d="M9 86H192" stroke="${BL}" stroke-width="8"/><path d="M9 94H194" stroke="${RD}" stroke-width="3"/>` + R(112, 52, 14, 32, 3, 'none') + `<circle cx="186" cy="96" r="4" fill="${Y}"/>`,
    tool: `<path d="M60 42L74 24L88 42" fill="none" ${S0} style="stroke-width:4"/><path d="M58 22H90" stroke="${K}" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'garbage', name: '垃圾车', parts: ['大轮子', '车身', '机械臂和垃圾桶'], honk: [147, 196], anim: ['bin', 24, 92],
    base: R(12, 96, 176, 10, 4, K) + wheel(44, 112, 18) + wheel(82, 112, 18) + wheel(156, 112, 18),
    body: P('M22 96V42Q22 32 32 32H132V96Z', GT) + `<path d="M24 82H130" stroke="${GT2}" stroke-width="6"/>` + P('M136 96V50Q136 44 142 44H164Q170 44 173 50L186 74V96Z', GT) + P('M146 53H163L174 72H146Z', GL) +
      `<path d="M66 46L80 70H52Z M66 54L73 66H59Z" fill="none" stroke="${W}" stroke-width="4" stroke-linejoin="round"/>` + R(180, 80, 7, 9, 2, Y),
    tool: beam('24,92 12,78', 5, GY) + P('M2 58H22L20 88H4Z', BL) + R(0, 52, 24, 7, 3, '#2C6C9F') + `<path d="M8 64V82M16 64V82" stroke="#2C6C9F" stroke-width="3"/>` },
  { id: 'jeep', name: '越野车', parts: ['大越野轮', '车身', '车顶架和备胎'], honk: [175, 233], anim: ['hop', 96, 20],
    base: R(30, 88, 140, 10, 4, K) + wheel(52, 106, 25) + wheel(150, 106, 25),
    body: P('M14 90V58Q14 50 22 50H44L56 28Q58 24 64 24H128Q134 24 138 30L150 52H176Q188 54 190 66V90Z', OL) + P('M62 50L70 32H96V50Z', GL) + P('M104 50V32H128L140 50Z', GL) + `<path d="M100 51V88M106 60H114" ${S0}/>` +
      P('M24 90Q24 70 52 70Q80 70 80 90Z', OL2) + P('M122 90Q122 70 150 70Q178 70 178 90Z', OL2) + R(182, 72, 12, 16, 3, K) + `<circle cx="183" cy="62" r="5" fill="${Y}" ${S0}/>`,
    tool: `<path d="M64 24V14M128 24V14" ${S0}/>` + R(56, 8, 82, 7, 3, K) + [72, 88, 104, 120].map(x => `<circle cx="${x}" cy="4" r="4" fill="${Y}" ${S0}/>`).join('') + `<circle cx="12" cy="70" r="15" fill="${K}"/><circle cx="12" cy="70" r="7" fill="${GY}" ${S0}/>` },
  { id: 'fishing', name: '渔船', sea: 1, parts: ['海浪', '船身和船舱', '桅杆和渔网'], honk: [196, 247], anim: ['wob', 100, 90],
    base: P('M-4 114Q22 104 48 114T100 114T152 114T204 114V134H-4Z', '#8ECBE6'),
    body: R(118, 56, 50, 34, 4, W) + R(128, 64, 14, 12, 3, GL) + R(148, 64, 12, 12, 3, GL) + R(116, 50, 56, 8, 3, RD) + `<path d="M160 50V36" ${S0}/><circle cx="160" cy="34" r="3" fill="${RD}"/>` +
      P('M10 86H192L172 120H32Z', FB) + `<path d="M18 98H184" stroke="${W}" stroke-width="5"/><circle cx="92" cy="108" r="6" fill="none" stroke="${OR}" stroke-width="4"/>`,
    tool: beam('58,88 58,18', 4, BR) + `<path d="M58 26L18 50" stroke="${K}" stroke-width="3" stroke-linecap="round"/>` + P('M64 86L70 48H100L106 86Z', 'none') + `<path d="M70 58H102M68 70H104M78 48L74 86M88 48V86M98 48L102 86" stroke="${GY}" stroke-width="2"/>` +
      `<g class="sway" style="transform-origin:18px 50px"><path d="M18 50V68" ${S0}/><path d="M8 76Q18 66 28 76Q18 86 8 76Z M28 76L34 70V82Z" fill="${OR}" ${S0}/><circle cx="12" cy="75" r="1.6" fill="${K}"/></g>` },
];
const HUES = [0, 150, 270, 60, 210, 320];
/* ---------- 改装件 ---------- */
// 每台车的安装位置：st 贴纸，li 车顶灯(没有就不提供)，fl 旗杆底部，c 主色(和它的深色)
const DK = '#E09A1C';
const FITS = {
  excavator: { st: [52, 82], li: [86, 42], fl: [56, 62], c: [Y, DK] }, dumper: { st: [72, 70], li: [148, 46], fl: [166, 48], c: [Y] },
  prop: { st: [76, 67], li: [78, 55], fl: [29, 34], c: [RD] }, dozer: { st: [117, 83], li: [66, 38], fl: [133, 66], c: [Y, DK] },
  mixer: { st: [75, 57], li: [148, 44], fl: [164, 45], c: [GN] }, heli: { st: [104, 78], li: [92, 58], fl: [56, 63], c: [BL] },
  roller: { st: [94, 76], li: [94, 22], fl: [37, 56], c: [Y, DK] }, crane: { st: [82, 78], li: [151, 52], fl: [20, 90], c: [OR] },
  fire: { st: [146, 84], fl: [17, 52], c: [RD] }, race: { st: [100, 90], li: [108, 57], fl: [160, 80], c: [BL] },
  forklift: { st: [42, 78], li: [74, 24], fl: [32, 60], c: [OR] }, jet: { st: [146, 84], li: [100, 56], fl: [18, 26], c: [BL] },
  fighter: { st: [94, 68], li: [86, 55], fl: [30, 24], c: ['#7C9DAE'] }, police: { st: [126, 87], fl: [24, 66], c: [BL] },
  train: { st: [124, 72], li: [48, 24], fl: [18, 24], c: [GN] }, rocket: { st: [66, 74], li: [120, 50], fl: [50, 50], c: [RD] },
  drone: { st: [120, 86], li: [100, 62], fl: [128, 62], c: [OR] }, sailboat: { st: [64, 106], fl: [32, 92], c: [RD] },
  speedboat: { st: [160, 104], li: [82, 72], fl: [44, 84], c: [Y] }, ship: { st: [160, 104], li: [150, 52], fl: [184, 80], c: [BL] },
  submarine: { st: [60, 88], li: [100, 40], fl: [176, 70], c: [Y] }, ambulance: { st: [104, 56], fl: [20, 34], c: [RD] },
  lambo: { st: [22, 94], li: [104, 62], fl: [10, 84], c: [LM, LM2] }, pickup: { st: [58, 84], li: [114, 46], fl: [14, 62], c: [PK, PK2] },
  f1: { st: [80, 91], fl: [30, 48], c: [RD] }, truck: { st: [100, 52], li: [154, 44], fl: [16, 28], c: [BL] },
  bullet: { st: [40, 78], li: [128, 42], fl: [18, 42], c: [HS] }, garbage: { st: [106, 60], li: [152, 44], fl: [124, 32], c: [GT, GT2] },
  jeep: { st: [80, 74], fl: [22, 50], c: [OL, OL2] }, fishing: { st: [60, 104], li: [144, 50], fl: [132, 50], c: [FB] },
};
const PAINTS = { red: ['红色新漆', RD, '#B93E2B'], blue: ['蓝色新漆', BL, '#2C6C9F'], green: ['绿色新漆', GN, '#37805B'], yellow: ['黄色新漆', Y, DK], purple: ['紫色新漆', '#9A7FD1', '#785DB0'], pink: ['粉色新漆', '#F08FB0', '#D06C90'], teal: ['青色新漆', '#3DB8B0', '#2A918A'] };
const HUBS = { gold: ['金色轮毂', Y], red: ['红色轮毂', RD], blue: ['蓝色轮毂', '#7CC0EA'] };
const st5 = (r, f) => `<path d="M${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .5 : r; return (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1) }).join('L')}Z" fill="${f}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>`;
const S2 = `stroke="${K}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"`;
const STICKERS = {
  star: ['星星贴纸', st5(9, Y)], heart: ['爱心贴纸', `<path d="M0 7Q-10 0 -7 -5Q-3 -9 0 -3Q3 -9 7 -5Q10 0 0 7Z" fill="${RD}" ${S2}/>`],
  bolt: ['闪电贴纸', `<path d="M2 -9L-6 2H-1L-3 9L6 -2H1Z" fill="${Y}" ${S2}/>`],
  smile: ['笑脸贴纸', `<circle r="8" fill="${Y}" ${S2}/><circle cx="-3" cy="-2" r="1.3" fill="${K}"/><circle cx="3" cy="-2" r="1.3" fill="${K}"/><path d="M-4 2Q0 6 4 2" fill="none" ${S2}/>`],
  paw: ['爪印贴纸', `<g fill="${K}"><ellipse cy="3" rx="4.5" ry="3.6"/><circle cx="-6" cy="-1" r="2"/><circle cx="-2.4" cy="-5" r="2.1"/><circle cx="2.4" cy="-5" r="2.1"/><circle cx="6" cy="-1" r="2"/></g>`],
  flame: ['火焰贴纸', `<path d="M-1 -9Q8 -3 6 4Q4 9 0 9Q-6 9 -6 3Q-6 -1 -3 -3Q-2 0 0 -1Q1 -5 -1 -9Z" fill="${OR}" ${S2}/><path d="M0 8Q-3 5 0 1Q3 5 0 8Z" fill="${Y}"/>`],
};
const FLAGS = { red: ['小红旗', `fill="${RD}"`, ''], star: ['星星旗', `fill="${BL}"`, `<g transform="translate(-11 -25) scale(.55)">${st5(9, Y)}</g>`], check: ['赛车旗', 'fill="#fff"', `<path d="M-22 -32H-15V-25H-22ZM-8 -32H-1V-25H-8ZM-15 -25H-8V-18H-15Z" fill="${K}"/>`], rainbow: ['彩虹旗', `fill="${Y}"`, `<path d="M-21 -30H-1" stroke="${RD}" stroke-width="4.5"/><path d="M-21 -20H-1" stroke="${BL}" stroke-width="4.5"/>`] };
const LIGHTS = { siren: ['红蓝警灯', [RD, BL]], amber: ['黄色警示灯', [Y, OR]] };
const MODS = { paint: PAINTS, wheel: { big: ['大大的轮胎'], ...HUBS }, light: LIGHTS, flag: FLAGS, sticker: STICKERS };
let FIT = {}, VN = 0; // 车的序号 -> 已装的改装件，由服务端给
const raw = i => VEHICLES[i].base + VEHICLES[i].body + VEHICLES[i].tool;
// 这台车能装、而且和现在不一样的改装件：随机 n 个不同的位置，每个位置 1 件
function offers(i, n = 3) {
  const v = FITS[VEHICLES[i].id], now = FIT[i] || {}, mix = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return mix(Object.keys(MODS).filter(s => (s !== 'light' || v.li) && (s !== 'wheel' || raw(i).includes('class="wheel"><circle')))).slice(0, n)
    .map(slot => ({ slot, item: mix(Object.keys(MODS[slot]).filter(k => k !== now[slot] && (slot !== 'paint' || PAINTS[k][1] !== v.c[0])))[0] }));
}
function extras(f, v) {
  const at = (p, b) => `<g transform="translate(${p})">${b}</g>`; let h = '';
  if (STICKERS[f.sticker]) h += at(v.st, `<circle r="11.5" fill="#fff" stroke="${K}" stroke-width="2"/>` + STICKERS[f.sticker][1]);
  if (FLAGS[f.flag]) h += at(v.fl, `<path d="M0 0V-34" ${S0}/><rect x="-22" y="-32" width="21" height="14" ${FLAGS[f.flag][1]}/>${FLAGS[f.flag][2]}<rect x="-22" y="-32" width="21" height="14" fill="none" ${S2}/>`);
  if (LIGHTS[f.light] && v.li) { const [a, b] = LIGHTS[f.light][1]; h += at(v.li, `<path class="blink" d="M-10 -3V-7Q-10 -12 -5 -12H0V-3Z" fill="${a}"/><path class="blink b" d="M0 -3V-12H5Q10 -12 10 -7V-3Z" fill="${b}"/><path d="M-10 -3V-7Q-10 -12 -5 -12H5Q10 -12 10 -7V-3Z" fill="none" ${S2}/><rect x="-13" y="-4" width="26" height="5" rx="2" fill="${K}"/>`) }
  return h;
}
// have: 已装好的零件数 0-3；没装好的画成淡淡的图纸。fit: 改装件，默认用这台车已装的
function drawVehicle(i, { have = 3, cycle = 0, cls = '', fit = have === 3 && FIT[i] || {} } = {}) {
  const v = VEHICLES[i], f = FITS[v.id], paint = PAINTS[fit.paint], hub = HUBS[fit.wheel];
  const dress = s => {
    if (paint) f.c.forEach((c, n) => s = s.replaceAll(c, `paint${n}`)), f.c.forEach((c, n) => s = s.replaceAll(`paint${n}`, paint[n + 1]));
    return hub ? s.replace(/<g class="wheel">.*?<\/g>/g, w => w.replace(`fill="${W}"`, `fill="${hub[1]}"`)) : s;
  };
  const g = (n, part, extra = '') => `<g class="part ${part} ${have > n ? '' : 'ghost'}" ${extra}>${dress(v[part])}</g>`;
  const [a, x, y] = v.anim;
  const hue = paint ? 0 : HUES[cycle % HUES.length];
  const id = 'vc' + ++VN;
  return `<svg class="vehicle ${v.air ? 'air' : 'ground'} ${v.sea ? 'sea' : ''} v-${v.id} a-${a} ${fit.wheel === 'big' ? 'bigw' : ''} ${cls}" viewBox="0 0 200 140" aria-label="${v.name}" ${hue ? `style="filter:hue-rotate(${hue}deg)"` : ''}>` +
    (g(0, 'base') + g(1, 'body') + g(2, 'tool', `style="transform-origin:${x}px ${y}px"`)).replaceAll('@@', id) + extras(fit, f) + '</svg>';
}
