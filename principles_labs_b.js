(() => {
 'use strict';
 // Labs 11-20. Shell, controls and theme tokens come from principles.js through ctx.ui.
 const LABS = window.EV_PRINCIPLES_LABS = window.EV_PRINCIPLES_LABS || {};

 function protectionNote(ctx) {
  const note = document.createElement('div');
  note.className = 'evCaption';
  note.textContent = ctx.ko ? '교육용 근사 곡선입니다. 제조사 시험값과 다를 수 있습니다.' : 'Approximate teaching curves. Actual device test data may differ.';
  ctx.side.append(note);
 }
 // ---------- Numbers ----------
 const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
 const num = (v, d = 0) => Number.isFinite(v) ? v : d;
 const lim = v => Number.isFinite(v) ? v : Infinity;       // "never trips" may arrive as null or Infinity
 const fx = (v, d = 1) => num(v).toFixed(d);
 const int = v => Math.round(num(v)).toLocaleString('en-US');
 const log10 = v => Math.log(v) / Math.LN10;
 const lerp = (a, b, k) => a + (b - a) * k;
 const dur = s => {
  if (!Number.isFinite(s)) return '\u221e';
  if (s < .01) return (s * 1e3).toFixed(1) + ' ms';
  if (s < 1) return Math.round(s * 1e3) + ' ms';
  return (s < 100 ? s.toFixed(1) : int(s)) + ' s';
 };

 // ---------- SVG building blocks (inline style so a class rule never repaints them) ----------
 const col = c => c === 'none' || c.includes('(') ? c : 'var(--' + c + ')';
 const ref = o => (o.r ? ' data-r="' + o.r + '"' : '') + (o.a ? ' ' + o.a : '');
 // Outlines, wires and traces stay at 1 to 1.6 units. Only solid bodies are drawn heavier.
 const thin = w => w > 3.4 ? +(1 + (w - 1) * .7).toFixed(2) : Math.min(1.6, w);
 const ln = (d, c = 'wire', w = 1.6, o = {}) => '<path' + ref(o) + ' d="' + d + '" style="fill:none;stroke:' + col(c) + ';stroke-width:' + (o.raw ? w : thin(w)) + ';stroke-linecap:round;stroke-linejoin:round;' + (o.s || '') + '"/>';
 const fl = (d, c = 'fill', o = {}) => '<path' + ref(o) + ' d="' + d + '" style="fill:' + col(c) + ';stroke:' + col(o.c || 'none') + ';stroke-width:' + thin(o.w || 1.1) + ';stroke-linejoin:round;' + (o.s || '') + '"/>';
 const bx = (x, y, w, h, o = {}) => '<rect' + ref(o) + ' x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (o.q || 0) + '" style="fill:' + col(o.f || 'none') + ';stroke:' + col(o.c || 'none') + ';stroke-width:' + thin(o.w || 1.1) + ';' + (o.s || '') + '"/>';
 const ci = (x, y, r, o = {}) => '<circle' + ref(o) + ' cx="' + x + '" cy="' + y + '" r="' + r + '" style="fill:' + col(o.f || 'none') + ';stroke:' + col(o.c || 'none') + ';stroke-width:' + thin(o.w || 1.1) + ';' + (o.s || '') + '"/>';
 const tx = (x, y, s, o = {}) => '<text' + ref(o) + ' x="' + x + '" y="' + y + '" style="fill:' + col(o.c || 'ink') + ';stroke:none;text-anchor:' + (o.t || 'middle') + ';font-size:' + (o.z || 12) + 'px;font-weight:' + (o.b || 500) + ';font-variant-numeric:tabular-nums;' + (o.s || '') + '">' + s + '</text>';
 const gp = (inner, o = {}) => '<g' + ref(o) + (o.s ? ' style="' + o.s + '"' : '') + '>' + inner + '</g>';
 const dots = (r, d, c = 'ink', w = 5) => ln(d, c, +Math.max(1.4, w * .56).toFixed(2), {r, raw: 1, s: 'stroke-dasharray:6 8;stroke-linecap:butt;'});
 const HIDE = 'display:none;';
 // Flat 9% wash of one accent.
 const tint = c => 'color-mix(in srgb,var(--' + c + ') 9%,transparent)';

 // Stage: draws once and returns the elements that move. Its only shared def is the plot grid, so every fill is flat.
 function draw(ctx, p, aria, body) {
  const grid = '<defs><pattern id="' + p + 'Grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" style="fill:none;stroke:var(--grid);stroke-width:1"/></pattern></defs>';
  ctx.stage.innerHTML = '<svg class="plSvg" viewBox="0 0 360 288" role="img" aria-label="' + ctx.esc(aria) + '">' + window.EV_SVG_KIT.defs(p) + grid + body + '</svg>';
  const R = {};
  for (const n of ctx.stage.querySelectorAll('[data-r]')) R[n.dataset.r] = n;
  return R;
 }
 // Writers skip values that have not changed.
 const memo = new WeakMap();
 const once = (el, k, v) => {
  let m = memo.get(el);
  if (!m) memo.set(el, m = {});
  return m[k] !== v && (m[k] = v, true);
 };
 const A = (el, k, v) => { if (el && once(el, k, v)) el.setAttribute(k, v); };
 const C = (el, k, v) => { if (el && once(el, 's:' + k, v)) el.style.setProperty(k, v); };
 const W = (el, s) => { if (el && once(el, 'txt', s)) el.textContent = s; };
 const show = (el, on) => C(el, 'display', on ? 'inline' : 'none');
 const ink = (el, c) => C(el, 'fill', col(c));
 const pen = (el, c) => C(el, 'stroke', col(c));
 const turn = (el, a, x, y) => A(el, 'transform', 'rotate(' + a.toFixed(1) + ' ' + x + ' ' + y + ')');
 const move = (el, x, y) => A(el, 'transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
 // Current dots: logarithmic speed, eased so a reversal passes through zero.
 function stream(el, calm) {
  let v = 0, off = 0;
  return (amps, dt) => {
   const goal = Math.abs(amps) < .02 ? 0 : Math.sign(amps) * 26 * Math.log1p(1.2 * Math.abs(amps));
   v += (goal - v) * (1 - Math.exp(-dt / .09));
   if (!calm()) { off = (off - Math.min(150, Math.abs(v)) * Math.sign(v) * dt) % 14; A(el, 'stroke-dashoffset', off.toFixed(2)); }
   show(el, goal !== 0);
   return Math.abs(v - goal) > .5;
  };
 }
 const ease = (from, to, dt, tau) => Math.abs(to - from) < 1e-3 ? to : from + (to - from) * (1 - Math.exp(-dt / tau));
 // Enhancement-mode MOSFET on a vertical conductor at x: gate plate, channel and body diode. The channel is dashed until it conducts.
 const fet = (x, y, h, id) => ln('M' + x + ' ' + y + 'v4h-7M' + (x - 7) + ' ' + (y + h - 4) + 'h7v4', 'ink', 1.4) + ln('M' + (x - 11) + ' ' + (y + 3) + 'v' + (h - 6) + 'M' + (x - 11) + ' ' + (y + h / 2) + 'h-6', 'ink', 1.4) +
  ln('M' + (x - 7) + ' ' + (y + 1.5) + 'v' + (h - 3), 'wire', 2.6, {r: id, raw: 1, s: 'stroke-linecap:butt;'}) +
  ln('M' + x + ' ' + (y + 4) + 'h7v' + (h - 8) + 'h-7M' + (x + 3.4) + ' ' + (y + h / 2 - 3) + 'h7.2', 'wire', 1.1) + fl('M' + (x + 3.6) + ' ' + (y + h / 2 + 3.5) + 'h6.8l-3.4 -6z', 'wire');
 const gated = (el, on, c = 'ink') => { pen(el, on ? c : 'wire'); C(el, 'stroke-dasharray', on ? 'none' : '5 3'); };
 const bolt = (x, y, k = 1) => 'M' + [[-9, -3], [-3, 2], [-1, -6], [4, 1], [9, -2]].map(p => (x + p[0] * k).toFixed(1) + ' ' + (y + p[1] * k).toFixed(1)).join('L');
 const hum = (x, y, n, w = 10) => 'M' + x + ' ' + y + Array.from({length: n}, () => 'a' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + w + ' 0').join('');

 // One-line diagnosis under the drawing. Labs may call it every frame, so repeats are skipped.
 function teller(ui) {
  let last = '';
  return (s, tone = '') => { if (last !== s + tone) { last = s + tone; ui.readout?.(s, tone); } };
 }
 // Registers a descriptor; `run` receives the copy for the active language.
 function lab(d, copy, run) {
  d.mount = ctx => run(ctx, copy[ctx.lang === 'ko' ? 'ko' : 'en'], ctx.ui, ctx.live.physics);
  LABS[d.id] = d;
 }
 // Step cues on the board come from the per-lab guide in principles_live.js.
 const cta = (ctx, d, specs) => ctx.ui.cta(ctx.side, () => ({
  id: d.id, view: d.view, titleKo: d.title.ko, titleEn: d.title.en,
  recommendedSpecs: typeof specs === 'function' ? specs() : specs
 }));

 // ==================== 11. Regenerative braking ====================
 const D11 = {
  id: 'regen-diode', group: 2, order: 11, thumb: 'Motor controller', view: 'drive',
  tag: {ko: '엔진 연동', en: 'Live Engine'},
  title: {ko: '모터 전압이 더 낮은데 어떻게 회생 제동으로 충전될까?', en: 'Motor voltage is lower. How can it charge the battery?'},
  sub: {ko: '회생 제동 승압 · 제동 강도와 운동 에너지 회수', en: 'Boost regeneration · Brake strength and energy recovery'}
 };
 lab(D11, {
  ko: {
   aria: '배터리에서 모터까지의 전압 높이, 전류 방향과 회생 구간',
   hook: '모터가 만드는 전압은 배터리보다 낮다. 승압 회로가 이 전압을 배터리보다 높게 끌어올려 전류를 되돌려 보낸다.',
   bat: '배터리', bus: 'DC 링크', emf: '역기전력', motor: '모터', box: '승압 회로',
   leg: {drive: '구동', regen: '승압 중', coast: '대기', stop: '정지'}, flow: {chg: '충전', dis: '방전', aux: '제어 전원'},
   zone: ['없음', '감소', '정상 회생'], kpi: ['속도', '배터리 전류', '충전량'],
   brake: '제동 강도', spin: '다시 가속', mode: '회생 세기', mOpt: ['약', '일반', '강'], load: '모터 부하', lOpt: ['무부하', 'EV 휠', '플라이휠'],
   cap: '5,000 RPM에서 100%로 제동했을 때 충전량', desc: s => s + ' s 만에 정지', run: '바퀴를 단 모터의 주행',
   say: {drive: '배터리 전류로 모터를 돌리고 있다. 제동을 걸어 본다.', lift: '가속을 멈추자 약한 회생 제동이 걸린다.', free: '회생이 약이면 페달만 놓아서는 제동되지 않는다.', brake: b => '제동 ' + b + '%에서 승압된 전류가 배터리를 충전한다.',
    fade: '460 RPM 아래로 내려와 회생이 점점 줄어든다.', cut: '180 RPM 아래에서는 회생이 멈춘다.', stop: q => '멈출 때까지 배터리에 ' + q + ' A·s가 충전됐다.'},
   tip: {boost: ['코일을 끊으면 왜 전압이 튀어 오를까?', '코일은 흐르던 전류를 갑자기 멈추지 못한다. 끊는 순간 전압이 배터리 위로 올라가 전류를 배터리로 밀어 넣는다.'],
    mode: ['세게 멈추면 더 많이 충전될까?', '아니다. 강하게 걸면 빨리 멈추지만 전류가 커진 만큼 코일에서 열로 빠지는 몫도 늘어난다.'],
    load: ['플라이휠을 달면 왜 더 많이 충전될까?', '같은 속도로 돌아도 무거운 부하에는 회전 에너지가 더 많이 쌓인다. 플라이휠은 무부하보다 수십 배 더 돌려준다.']}
  },
  en: {
   aria: 'Voltage levels from battery to motor, current direction and the regen speed range',
   hook: 'The motor makes less voltage than the battery. A boost circuit lifts it above the pack and pushes the current back.',
   bat: 'Battery', bus: 'DC link', emf: 'Back-EMF', motor: 'Motor', box: 'Boost',
   leg: {drive: 'Drive', regen: 'Boosting', coast: 'Idle', stop: 'Stopped'}, flow: {chg: 'Charging', dis: 'Supply', aux: 'Standby'},
   zone: ['None', 'Fade', 'Full regen'], kpi: ['Speed', 'Battery current', 'Charge'],
   brake: 'Brake force', spin: 'Spin up again', mode: 'Regen strength', mOpt: ['Low', 'Normal', 'High'], load: 'Motor load', lOpt: ['No load', 'EV wheel', 'Flywheel'],
   cap: 'Charge from full braking at 5,000 RPM', desc: s => 'Stops in ' + s + ' s', run: 'Driving with the wheel',
   say: {drive: 'Battery current drives the motor. Try the brake.', lift: 'Off the throttle, light regeneration sets in.', free: 'On Low, lifting off the pedal does not brake.', brake: b => 'At ' + b + '% braking, boosted current charges the pack.',
    fade: 'Below 460 RPM regeneration tapers off.', cut: 'Below 180 RPM nothing is returned to the pack.', stop: q => 'Stopped, with ' + q + ' A·s returned to the battery.'},
   tip: {boost: ['Why does the voltage jump when the coil is released?', 'A coil cannot stop its current abruptly. Short the winding briefly and release it, and the voltage rises above the pack, sending a pulse of current into the battery. At very low speed there is too little voltage to boost, so regeneration stops.'],
    mode: ['Does harder braking charge more?', 'No. High stops sooner, but the larger current also loses more as heat in the winding. Regen strength sets the brake current: Low is two thirds of Normal, and High is about 1.3 times Normal.'],
    load: ['Why does the flywheel return more charge?', 'At the same speed, a heavier load stores more rotational energy. The flywheel returns dozens of times as much charge as the bare shaft.']}
  }
 }, (ctx, t, ui) => {
  const say = teller(ui), BASE = 190, PX = 2.75, CEIL = 48, RPM = 5000, yc = BASE - CEIL * PX, p = window.EV_SVG_KIT.uid('pl11_'), MODE = ['coast', 'normal', 'strong'], LOAD = ['none', 'wheel', 'flywheel'];
  let diodeInstalled = false;
  const specs = (m = mode, l = load) => ({diodeInstalled, shaftLoad: LOAD[l], brakeAction: 'regen', brakeType: 'analog', regenMode: MODE[m], batteryV: 48});
  const SX = r => 20 + 320 * Math.sqrt(clamp(r / RPM, 0, 1));     // square-root axis keeps the low-speed limits readable
  let mode = 1, load = 2, topic = 'boost', brake = 0, cruise = true, snap = null, txtAt = 0, chop = 0, ang = 0, pulse = 0;
  const lev = {VB: 0, VS: 0, VE: 0}, trials = {};

  // ---- drawing ----
  const P1 = 'M34 34V26H149', P2 = 'M149 26H192V80H185V96H192V122H290', MX = 318, MY = 122;
  // Levels carry a tick every 12 V.
  const tank = (x, w, id, g) => bx(x, 40, w, BASE - 40, {f: 'well', c: 'wire', q: 3}) + bx(x + 2, BASE, w - 4, 0, {r: id, f: g, q: 1.5}) + ln([12, 24, 36].map(v => 'M' + (x + w) + ' ' + (BASE - v * PX) + 'h-5').join(''), 'sub', 1) + ln('M' + (x + 2) + ' ' + BASE + 'h' + (w - 4), 'ink', 1.6, {r: id + 'top'});
  let stator = '', magnets = '', bolts = '', spokes = '';
  for (let i = 0; i < 6; i++) {
   const g = s => '<g transform="rotate(' + (i * 60 + s) + ' ' + MX + ' ' + MY + ')">';
   stator += g(0) + fl('M313.5 99.5h9v7h-9z', 'card2', {c: 'wire'}) + ln('M312 101.5h12M312 104.5h12', 'sub', 1.2) + '</g>';
   bolts += g(30) + ci(MX, 91, 2.1, {f: 'ink'}) + '</g>';
   spokes += g(0) + ln('M' + MX + ' 95V88', 'wire', 3) + '</g>';
   if (i < 4) magnets += fl('M318 122V109A13 13 0 0 1 331 122Z', i % 2 ? 'ink' : 'fill', {a: 'transform="rotate(' + i * 90 + ' 318 122)"'});
  }
  const R = draw(ctx, p, t.aria,
   ln('M34 ' + BASE + 'V196H318V156M149 ' + BASE + 'v6M272 ' + BASE + 'v6') + ln('M34 34V26H192V76M149 26V40M192 100V144M192 170V196M192 122H207M247 122H290') +
   fl('M27 34h14v6h-14z', 'wire') + tank(14, 40, 'VB', 'fill') + tank(138, 22, 'VS', 'fill') + tank(264, 16, 'VE', 'fill') +
   bx(140, yc, 18, 0, {r: 'VO', f: 'warn'}) +
   ln('M10 ' + yc + 'H294', 'sub', 1, {s: 'stroke-dasharray:3 4;'}) + tx(322, yc + 4, '48 V', {c: 'sub'}) +
   // boost leg: two alternating switches and the winding inductance
   bx(172, 66, 84, 122, {q: 8, c: 'wire', w: 1, s: 'stroke-dasharray:3 4;'}) +
   fet(192, 76, 24, 'hi') + fet(192, 144, 26, 'lo') + ci(192, 122, 2, {f: 'ink'}) +
   ln(hum(207, 122, 4), 'ink', 2) + ln(hum(207, 122, 4), 'good', 3.4, {r: 'kick', s: 'opacity:0;'}) +
   tx(252, 79, t.box, {t: 'end', c: 'sub'}) + tx(251, 180, '', {r: 'leg', t: 'end', b: 600}) + dots('d1', P1) + dots('d2', P2) +
   gp(ln('M118 88H86', 'ink', 1.6) + fl('M75 88L88 81.5V94.5Z', 'ink'), {r: 'arrow'}) + tx(97, 122, '', {r: 'flow', z: 16, b: 600}) +
   // motor with the chosen load on its shaft
   gp(gp(ci(MX, MY, 35, {f: 'card2', c: 'wire', w: 1.4}) + bolts, {r: 'l2'}) + gp(ci(MX, MY, 33, {f: 'none', c: 'wire', w: 6}) + spokes, {r: 'l1'}), {r: 'spin1'}) +
   ci(MX, MY, 27, {f: 'well', c: 'wire', w: 1.6}) + stator + gp(magnets + ci(MX, MY, 4.6, {f: 'card', c: 'ink'}), {r: 'spin2'}) +
   [[34, t.bat, 'tB'], [149, t.bus, 'tS'], [260, t.emf, 'tE'], [324, t.motor, 'tL']].map(([x, s, r]) => tx(x, 211, s, {c: 'sub'}) + tx(x, 226, r === 'tB' ? '48 V' : '', {r, b: 600})).join('') +
   // speed range in which energy can go back
   bx(8, 234, 344, 48, {q: 8, f: 'well', c: 'ln'}) + [[0, 180], [180, 460], [460, RPM]].map(([a, b], i) => bx(SX(a) + .5, 242, SX(b) - SX(a) - 1, 16, {r: 'z' + i, q: 2, f: 'card2'}) + tx((SX(a) + SX(b)) / 2, 254, t.zone[i], {r: 'n' + i, c: 'sub'})).join('') +
   [[0, '0', 'start'], [180, '180', 'middle'], [460, '460', 'middle'], [RPM, '5,000 RPM', 'end']].map(([r, s, a]) => tx(SX(r), 275, s, {c: 'sub', t: a})).join('') + fl('M-5 236H5L0 242Z', 'ink', {r: 'mark'}));

  // ---- controls ----
  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: '0'})));
  const kit = window.EV_SVG_KIT;
  const strip = document.createElement('div');
  strip.className = 'evCharacteristic';
  strip.innerHTML = '<svg class="plSvg" viewBox="0 0 360 52" role="img" aria-label="'+t.aria+'">'+
   [t.bat,'−D1','CTRL',t.motor,ctx.ko?'축 부하':'Load'].map((s,i)=>tx(27+76*i,20,s,{b:600,r:'label'+i})).join('')+
   [53,129,205,281].map(x=>kit.wire('M'+x+' 16h24','power')).join('')+tx(180,43,'',{r:'state'})+'</svg>';
  ctx.side.append(strip);
  const links = [...strip.querySelectorAll('.evWire')], status = strip.querySelector('[data-r="state"]');
  const valve = strip.querySelector('[data-r="label1"]');
  ui.seg(ctx.side,{label:ctx.ko?'역전류 방지 다이오드 −D1':'Blocking diode −D1',value:0,
   options:[{v:0,text:ctx.ko?'직결':'Bypass'},{v:1,text:ctx.ko?'장착':'Installed'}],
   onChange:v=>{diodeInstalled=!!+v;pick()}});
  const slider = ui.slider(ctx.side, {id: 'plBrake', label: t.brake, min: 0, max: 100, step: 1, value: 0, fmt: v => v + '%',
   onInput: v => { brake = +v; if (brake) cruise = false; loop.wake(); }, actionBtn: {text: t.spin, onClick: () => spin()}});
  const segs = ui.row(ctx.side, 'plSegs');
  ui.seg(segs, {label: t.mode, options: t.mOpt.map((text, v) => ({v, text})), value: mode, onChange: v => { mode = +v; topic = 'mode'; pick(); }});
  ui.seg(ctx.side, {label: t.load, options: t.lOpt.map((text, v) => ({v, text})), value: load, onChange: v => { load = +v; topic = 'load'; pick(); }});
  const table = ui.compare(ctx.side, t.cap, rows());
  const tip = ui.insight(ctx.side, ...t.tip[topic]);
  const clips = ui.clips(ctx.side, media());
  cta(ctx, D11, () => specs());

  const sim = ctx.live.createMiniSim(specs());
  const flow1 = stream(R.d1, ctx.still), flow2 = stream(R.d2, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function media() { return [{key: 'load_' + LOAD[load], cap: t.load + ' · ' + t.lOpt[load]}, {key: 'drive_clip', cap: t.run}]; }
  // One full stop on a second private simulator, so every row quotes a computed result.
  function trial(m, l) {
   const key = diodeInstalled + '/' + m + '/' + l;
   if (trials[key]) return trials[key];
   const s = ctx.live.createMiniSim(specs(m, l));
   let r = s.spinUp(RPM), sec = 0;
   while (r.rpm > 1 && sec < 30) { r = s.step(.02, {brakePct: 100, throttlePct: 0}); sec += .02; }
   s.dispose();
   return trials[key] = {q: r.chargeAs, s: sec};
  }
  function rows() {
   const byMode = topic === 'mode';
   return [0, 1, 2].map(i => { const r = byMode ? trial(i, load) : trial(mode, i); return {label: byMode ? t.mode + ' ' + t.mOpt[i] : t.lOpt[i], desc: t.desc(fx(r.s)), val: fx(r.q) + ' A·s', active: i === (byMode ? mode : load), tone: 'good'}; });
  }
  function pick() { sim.setSpecs(specs()); spin(); sync(); }
  function sync() {
   show(R.l1, load === 1);
   show(R.l2, load === 2);
   W(R.tL, t.lOpt[load]);
   table.update(rows());
   W(valve,diodeInstalled?'−D1':ctx.ko?'직결':'Link');
   if(diodeInstalled)tip.set(ctx.ko?'회생 전류는 어디서 막힐까?':'Where does charging stop?',ctx.ko?'−D1이 배터리 쪽으로 흐르는 전류를 막습니다. 부하가 무거워도 충전량은 0입니다.':'−D1 blocks current into the pack. Even a heavy flywheel cannot charge it.');
   else tip.set(...t.tip[topic]);
   clips.set(media());
  }
  function spin() {
   brake = 0;
   cruise = true;
   slider.set(0);
   snap = sim.spinUp(RPM, specs());
   txtAt = 0;
   loop.wake();
  }
  function level(id, volts, dt) {
   const v = lev[id] = Math.abs(volts - lev[id]) < .02 ? volts : ease(lev[id], volts, dt, .07);
   const h = clamp(v, 0, CEIL) * PX;
   A(R[id], 'y', (BASE - h).toFixed(1));
   A(R[id], 'height', h.toFixed(1));
   A(R[id + 'top'], 'transform', 'translate(0 ' + (-h).toFixed(1) + ')');
   if (id === 'VS') {
    const o = clamp(v - CEIL, 0, 4) * PX;
    show(R.VO, o > .5);
    A(R.VO, 'y', (yc - o).toFixed(1));
    A(R.VO, 'height', Math.max(.1, o).toFixed(1));
   }
   return v !== volts;
  }
  function frame(dt, now) {
   dt = clamp(num(dt, .016), 0, .1);
   for (let left = dt; left > 1e-4; left -= .05) snap = sim.step(Math.min(.05, left), {brakePct: brake, throttlePct: cruise ? 100 : 0});
   const s = snap, calm = ctx.still(), stopped = s.rpm < 1, state = stopped ? 'stop' : s.mode, zone = s.rpm < 180 ? 0 : s.rpm < 460 ? 1 : 2, m = t.say;
   let busy = level('VB', s.batteryV, dt);
   busy = level('VS', s.busV, dt) || busy;
   busy = level('VE', s.backEmfV, dt) || busy;
   busy = flow1(stopped ? 0 : s.packA, dt) || busy;
   busy = flow2(stopped ? 0 : s.driveA, dt) || busy;
   if (!calm) ang = (ang + s.rpm * .1 * dt) % 360;
   turn(R.spin1, ang, MX, MY);
   turn(R.spin2, ang, MX, MY);
   // The switch pair alternates while power is converted.
   chop += dt;
   const conv = state === 'drive' || state === 'regen', hi = conv && (calm || chop % .44 < .22);
   gated(R.hi, hi);
   gated(R.lo, conv && !hi);
   pulse = state === 'regen' && hi ? 1 : ease(pulse, 0, dt, .08);
   C(R.kick, 'opacity', (pulse * .9).toFixed(2));
   const blocked=state==='dynbrake', returning=state==='regen'||blocked;
   const blockedText=ctx.ko?'−D1 역전류 차단 · 충전 0 A':'−D1 blocks return · 0 A charge';
   W(status,blocked?blockedText:state==='regen'?t.flow.chg:state==='drive'?t.leg.drive:stopped?t.leg.stop:t.leg.coast);
   ink(status,blocked?'warn':'ink');
   links.forEach((link,i)=>{
    const active=state==='drive'||(returning&&(!blocked||i>0)),color=blocked?'warn':'good';
    A(link,'stroke',active?'var(--'+color+')':'var(--wire)');
    A(link,'marker-start',active&&returning?kit.arrow(p,color):'none');
    A(link,'marker-end',active&&!returning?kit.arrow(p,color):'none');
    A(link,'stroke-dasharray',active?'none':'3 4');
   });
   show(R.arrow,!blocked&&!stopped);
   if(blocked)say(blockedText,'warn');
   else if (stopped) say(m.stop(fx(s.chargeAs)), 'good');
   else if (cruise) say(m.drive);
   else if (zone < 2) say(zone ? m.fade : m.cut, 'warn');
   else if(state!=='regen')say(m.free);
   else say(brake > 10 ? m.brake(brake) : mode ? m.lift : m.free, brake > 10 || mode ? 'good' : '');
   const flow = s.packA < -.05 ? 'chg' : Math.abs(s.packA) < 1 ? 'aux' : 'dis', chg = flow === 'chg';
   W(R.leg, blocked?'−D1 ×':t.leg[state] || t.leg.coast);
   ink(R.leg, state === 'regen' ? 'good' : 'ink');
   W(R.flow, blocked?'0 A':t.flow[flow]);
   ink(R.flow, chg ? 'good' : 'ink');
   A(R.arrow, 'transform', chg ? '' : 'rotate(180 97 88)');
   for (const n of R.arrow.children || []) { pen(n, chg ? 'good' : 'ink'); ink(n, chg ? 'good' : 'ink'); }
   pen(R.d1, chg ? 'good' : 'ink');
   pen(R.d2, chg ? 'good' : 'ink');
   A(R.mark, 'transform', 'translate(' + SX(s.rpm).toFixed(1) + ' 0)');
   for (let i = 0; i < 3; i++) { const on = i === zone && !cruise && !stopped && !blocked, c = i === 2 ? 'good' : 'warn'; ink(R['z' + i], on ? tint(c) : 'card2'); ink(R['n' + i], on ? c : 'sub'); }
   if (slider.btn) slider.btn.classList.toggle('hot', stopped);
   if (stopped || !txtAt || now - txtAt > 80) {
    txtAt = now;
    const amp = Math.abs(s.packA) < .05 ? 0 : s.packA, over = s.busV > CEIL + .1;
    kpi.set(0, int(s.rpm) + ' RPM');
    kpi.set(1, (amp > 0 ? '+' : '') + ctx.minus(fx(amp)) + ' A');
    kpi.set(2, fx(s.chargeAs) + ' A·s', s.chargeAs > .05 ? 'good' : '');
    W(R.tS, fx(s.busV) + ' V');
    ink(R.tS, over ? 'warn' : 'ink');
    W(R.tE, fx(s.backEmfV) + ' V');
   }
   return !stopped || busy;
  }
  spin();
  sync();
  return () => { loop.stop(); sim.dispose(); };
 });

 // ==================== 12. Switch brake, analog brake, contactor cut ====================
 const D12 = {
  id: 'brake-modes', group: 2, order: 12, thumb: 'Brake limit switch', view: 'drive',
  tag: {ko: '엔진 연동', en: 'Live Engine'},
  title: {ko: '브레이크 방식에 따라 왜 제동 감각과 접촉기 동작이 다를까?', en: 'Why do the two brake types feel so different?'},
  sub: {ko: '스위치 제동 vs 아날로그 비례 제동', en: 'Switch braking vs. analog proportional braking'}
 };
 lab(D12, {
  ko: {
   aria: '브레이크 페달, 접촉기, 모터와 감속 곡선',
   hook: {cut: '접촉기가 열리면 모터로 가는 선이 끊긴다. 제동 전류가 흐르지 못해 바퀴는 마찰만으로 천천히 멈춘다.',
    sw: '스위치는 눌림과 떨어짐만 구분한다. 살짝 밟아도 곧바로 30 A 제동이 걸린다.',
    an: '아날로그 센서는 밟은 깊이를 전압으로 알린다. 깊이 밟을수록 제동 전류가 커진다.'},
   type: '브레이크 센서', tOpt: ['스위치', '아날로그'], act: '제동 방식', aOpt: ['접촉기 개방', '컨트롤러 회생'],
   pedal: '브레이크 페달', again: '다시 달리기', sig: '브레이크 신호', mc: '접촉기', closed: '연결', open: '개방',
   cur: '상전류', kpi: ['상전류', '제동 토크', '배터리 전류', '접촉기'],
   cap: '3,000 RPM에서 EV 휠이 멈출 때까지', coast: '관성 감속', full: '30 A 제동',
   rows: [['스위치 + 접촉기 개방', '제동 전류 없음'], ['스위치 + 회생', '밟는 즉시 30 A'], ['아날로그 50%', '절반만 밟았을 때'], ['아날로그 100%', '끝까지 밟았을 때']],
   say: {run: '3,000 RPM으로 달리고 있다. 페달을 밟아 본다.', dead: ['스위치가 아직 눌리지 않았다.', '10%까지는 떨림으로 보고 제동하지 않는다.'], lift: '페달에서 발을 떼 약한 회생만 남았다.', shut: '페달을 놓아 접촉기가 다시 닫혔다.',
    cut: '접촉기가 열려 제동 전류가 0 A다.', sw: b => '페달은 ' + b + '%만 밟았지만 제동 전류는 최대 30 A다.', full: '페달을 끝까지 밟아 제동 전류가 최대 30 A다.', an: (v, a) => '센서 전압 ' + v + ' V에 맞춰 제동 전류를 ' + a + ' A로 조절한다.', stop: s => s + ' 만에 멈췄다.'},
   tip: {cut: ['접촉기가 열리면 왜 회생도 멈출까?', '모터와 컨트롤러가 떨어져 전류가 돌 길이 없다. 바퀴는 관성으로 돌다가 천천히 멈춘다.'],
    sw: ['살짝 밟아도 왜 제동이 최대로 걸릴까?', '스위치는 켜짐과 꺼짐만 알려 준다. 컨트롤러는 페달을 얼마나 밟았는지 몰라 정해진 최대 전류로 제동한다.'],
    an: ['왜 0 V가 아니라 0.8 V에서 시작할까?', '페달을 떼도 센서가 0.8 V를 내보내 선이 빠진 0 V와 구분된다. 4.2 V에 닿으면 제동력이 최대가 된다. 처음 10%는 떨림으로 보고 무시한다. 비례 제동은 컨트롤러 회생 상태에서 접촉기가 붙어 있어야 한다.']}
  },
  en: {
   aria: 'Brake pedal, contactor, motor and deceleration curve',
   hook: {cut: 'When the switch brake opens the contactor, the motor leads are cut and the wheel only coasts down.',
    sw: 'A switch knows only on and off. The lightest touch commands the full 30 A.',
    an: 'An analog sensor reports pedal depth as a voltage, so pressing harder brakes harder.'},
   type: 'Brake sensor', tOpt: ['Switch', 'Analog'], act: 'Brake action', aOpt: ['Open contactor', 'Controller regen'],
   pedal: 'Brake pedal', again: 'Drive again', sig: 'Brake signal', mc: 'Contactor', closed: 'Closed', open: 'Open',
   cur: 'Phase', kpi: ['Phase current', 'Brake torque', 'Battery current', 'Contactor'],
   cap: 'EV wheel from 3,000 RPM to standstill', coast: 'Coasting', full: '30 A braking',
   rows: [['Switch + open contactor', 'No brake current'], ['Switch + regen', '30 A at first touch'], ['Analog 50%', 'Pedal half way'], ['Analog 100%', 'Pedal to the floor']],
   say: {run: 'Rolling at 3,000 RPM. Press the brake pedal.', dead: ['The switch has not been pressed yet.', 'Up to 10% is treated as jitter, so nothing brakes.'], lift: 'Off the pedal, only light regeneration remains.', shut: 'Pedal released, contactor closed again.',
    cut: 'The contactor is open, so brake current is 0 A.', sw: b => 'Only ' + b + '% pedal, yet the brake current is the full 30 A.', full: 'Pedal to the floor, full 30 A brake current.', an: (v, a) => 'A ' + v + ' V sensor signal sets the brake current to ' + a + ' A.', stop: s => 'Stopped in ' + s + '.'},
   tip: {cut: ['Why does regen stop when the contactor opens?', 'An open contactor separates the motor from the controller, leaving no loop for current. The wheel coasts down on friction alone.'],
    sw: ['Why is a light touch already full braking?', 'A switch reports only on or off. The controller cannot tell how far the pedal is down, so it brakes at the set maximum current.'],
    an: ['Why does it start at 0.8 V instead of 0 V?', 'A released pedal sends 0.8 V, which distinguishes it from the 0 V of a broken wire; 4.2 V is full braking. The first 10% is ignored as jitter. Proportional braking requires controller regen mode with the contactor closed.']}
  }
 }, (ctx, t, ui, phys) => {
  const say = teller(ui), p = window.EV_SVG_KIT.uid('pl12_'), RPM = 3000, THR = 61.6, SPAN = 8, GX = 46, GW = 304, GY = 160, GH = 98;
  let analog = 1, regen = 1, brake = 0, cruise = true, snap = null, time = 0, trace = [], txtAt = 0, ang = 0, arm = 0, mcOpen = 0, trip = 0;
  const which = () => regen ? analog ? 'an' : 'sw' : 'cut';
  const specs = (a = analog, r = regen) => ({brakeType: a ? 'analog' : 'switch', brakeAction: r ? 'regen' : 'mc', regenMode: 'normal', shaftLoad: 'wheel', diodeInstalled: false, batteryV: 48});
  const X = s => GX + GW * clamp(s / SPAN, 0, 1), Y = r => GY + GH * (1 - clamp(r / RPM, 0, 1.05));
  const line = pts => pts.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('');

  // Reference runs, all from the same simulator.
  const refs = [[0, 0, 100], [0, 1, 100], [1, 1, 50], [1, 1, 100]].map(([a, r, pct]) => {
   const s = ctx.live.createMiniSim(specs(a, r)), pts = [[0, RPM]];
   let q = s.spinUp(RPM), sec = 0, n = 0;
   while (q.rpm > 1 && sec < 40) {
    q = s.step(.02, {brakePct: pct, throttlePct: 0});
    sec += .02;
    if (++n % 5 === 0 || q.rpm <= 1) pts.push([sec, q.rpm]);
   }
   s.dispose();
   return {s: sec, pts: pts.filter(k => k[0] <= SPAN)};
  });

  const poles = [40, 62, 84];
  let spokes = '';
  for (let i = 0; i < 5; i++) spokes += '<g transform="rotate(' + i * 72 + ' 302 62)">' + fl('M299 57L298 38H306L305 57Z', 'fill', {c: 'wire', w: 1}) + '</g>';
  const grid = [0, 2, 4, 6, 8].map(s => ln('M' + X(s) + ' ' + GY + 'v' + GH, 'ln', 1) + tx(X(s), 275, s + (s === 8 ? ' s' : ''), {c: 'sub', t: s === 8 ? 'end' : 'middle'})).join('');
  const R = draw(ctx, p, t.aria,
   // pedal, hinged at the top
   bx(8, 6, 116, 118, {q: 8, f: 'card2', c: 'ln'}) +
   gp(ln('M30 28L56 84', 'wire', 7) + ln('M46 90L68 78', 'ink', 9) + ln('M48 89L66 79', 'fill', 2.5, {s: 'stroke-dasharray:1 5;'}), {r: 'pedal'}) + ci(30, 28, 6, {f: 'card', c: 'ink', w: 2}) +
   gp(bx(78, 26, 36, 30, {q: 4, f: 'fill', c: 'wire'}) + ln('M86 40H94M98 40H106', 'ink', 2) + ln('M94 40L104 34', 'ink', 2.4, {r: 'swArm'}) + ln('M78 48L66 52', 'wire', 3) + ci(64, 53, 4, {f: 'card', c: 'wire'}), {r: 'gSw'}) +
   gp(ln('M80 58A20 20 0 1 1 112 58', 'wire', 1.4) + ln([-90, -60, -30, 0, 30, 60, 90].map(a => { const x = Math.sin(a * Math.PI / 180), y = -Math.cos(a * Math.PI / 180); return 'M' + (96 + 20 * x).toFixed(1) + ' ' + (46 + 20 * y).toFixed(1) + 'L' + (96 + 16 * x).toFixed(1) + ' ' + (46 + 16 * y).toFixed(1); }).join(''), 'sub', 1.1) + ln('M96 46V33', 'ink', 1.6, {r: 'needle'}) + ci(96, 46, 3.4, {f: 'ink'}), {r: 'gAn'}) +
   tx(66, 100, '', {r: 'sig', z: 16, b: 600, t: 'start'}) + tx(66, 116, t.sig, {c: 'sub'}) +
   // three phase leads through the contactor
   bx(134, 6, 216, 118, {q: 8, f: 'card2', c: 'ln'}) +
   poles.map((y, i) => ln('M142 ' + y + 'H168M200 ' + y + 'H' + [276, 268, 276][i], 'wire', 2.4) + dots('f' + i, 'M142 ' + y + 'H276', 'good', 4.4) + ci(168, y, 3, {f: 'card', c: 'ink'}) + ci(200, y, 3, {f: 'card', c: 'ink'}) + ln('M168 ' + y + 'H200', 'ink', 3.4, {r: 'k' + i})).join('') +
   bx(160, 26, 48, 72, {q: 4, c: 'wire', w: 1, s: 'stroke-dasharray:3 4;'}) + tx(184, 20, t.mc, {c: 'sub'}) +
   ci(302, 62, 36, {f: 'fill', c: 'wire', w: 1.4}) + ci(302, 62, 27, {f: 'card', c: 'wire', w: 1.4}) + gp(spokes, {r: 'spin'}) + ci(302, 62, 7, {f: 'card', c: 'ink', w: 2}) +
   ln('M328 34A38 38 0 0 0 276 34M282 26L276 34L286 36', 'good', 3, {r: 'drag'}) + tx(302, 116, '', {r: 'rpm', b: 600}) +
   // phase current bar
   tx(10, 143, t.cur, {t: 'start', c: 'sub'}) + bx(64, 134, 230, 9, {q: 4.5, f: 'well', c: 'ln'}) + bx(64, 134, 0, 9, {r: 'bar', q: 4.5, f: 'good'}) + tx(350, 143, '30 A', {t: 'end', c: 'sub'}) +
   // deceleration plot
   bx(GX, GY, GW, GH, {q: 3, f: 'well'}) + bx(GX, GY, GW, GH, {q: 3, f: 'url(#' + p + 'Grid)', c: 'ln'}) + grid +
   ln(line(refs[0].pts), 'sub', 1.6, {s: 'stroke-dasharray:2 5;'}) + ln(line(refs[1].pts), 'sub', 1.6, {s: 'stroke-dasharray:2 5;'}) +
   tx(X(4.9), Y(num(at(refs[0].pts, 4.9))) - 8, t.coast, {c: 'sub'}) + tx(X(1.5), GY + GH - 10, t.full, {c: 'sub', t: 'start'}) +
   ln('', 'good', 3, {r: 'live'}) + ci(GX, GY, 5, {r: 'dot', f: 'card', c: 'good', w: 2.6}) +
   tx(GX - 6, GY + 10, '3,000', {t: 'end', c: 'sub'}) + tx(GX - 6, GY + GH, '0', {t: 'end', c: 'sub'}) + tx(GX - 6, GY + GH / 2 + 4, 'RPM', {t: 'end', c: 'sub'}));
  function at(pts, s) { const q = pts.find(k => k[0] >= s); return q ? q[1] : 0; }

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: '0'})));
  const slider = ui.slider(ctx.side, {id: 'plPedal', label: t.pedal, min: 0, max: 100, step: 1, value: 0, fmt: v => v + '%',
   onInput: v => { brake = +v; if (brake > 10 && cruise) { cruise = false; time = 0; trace = [[0, snap.rpm]]; } loop.wake(); }, actionBtn: {text: t.again, onClick: () => run()}});
  const segs = ui.row(ctx.side, 'plSegs');
  const sType = ui.seg(segs, {label: t.type, options: t.tOpt.map((text, v) => ({v, text})), value: analog, onChange: v => { analog = +v; if (analog) regen = 1; change(); }});
  const sAct = ui.seg(segs, {label: t.act, options: t.aOpt.map((text, v) => ({v, text})), value: regen, onChange: v => { regen = +v; if (!regen) analog = 0; change(); }});
  const rows = () => t.rows.map((r, i) => ({label: r[0], desc: r[1], val: dur(refs[i].s), active: i === (regen ? analog ? 3 : 1 : 0), tone: i ? 'good' : 'warn'}));
  const table = ui.compare(ctx.side, t.cap, rows());
  const tip = ui.insight(ctx.side, ...t.tip[which()]);
  const media = () => ['brake_switch', 'brake_analog'].map((key, i) => ({key, cap: t.tOpt[i]})).sort((a, b) => (b.key === 'brake_analog') === !!analog ? 1 : -1);
  const clips = ui.clips(ctx.side, media());
  cta(ctx, D12, () => specs());

  const sim = ctx.live.createMiniSim(specs());
  const flows = [0, 1, 2].map(i => stream(R['f' + i], ctx.still));
  const loop = ui.loop(frame);

  function change() {
   sType.set(analog);
   sAct.set(regen);
   sim.setSpecs(specs());
   ui.hook(t.hook[which()]);
   table.update(rows());
   tip.set(...t.tip[which()]);
   clips.set(media());
   show(R.gSw, !analog);
   show(R.gAn, !!analog);
   run();
  }
  function run() {
   brake = 0;
   cruise = true;
   slider.set(0);
   snap = sim.spinUp(RPM, specs());
   time = 0;
   trace = [[0, RPM]];
   txtAt = 0;
   loop.wake();
  }
  function frame(dt, now) {
   dt = clamp(num(dt, .016), 0, .1);
   for (let left = dt; left > 1e-4; left -= .05) snap = sim.step(Math.min(.05, left), {brakePct: brake, throttlePct: cruise ? THR : 0});
   const s = snap, calm = ctx.still(), stopped = s.rpm < 1;
   if (!cruise && !stopped) { time += dt; if (time <= SPAN) trace.push([time, s.rpm]); }
   const b = phys.brakeCompare({brakePct: brake, brakeType: analog ? 'analog' : 'switch', brakeAction: regen ? 'regen' : 'mc', regenMode: 'normal', rpm: s.rpm, diodeInstalled: false});
   const phase = s.torqueNm < 0 ? -s.torqueNm / .089 : 0, closed = b.mcClosed !== false;
   const m = t.say, w = which();
   if (stopped) say(m.stop(dur(time)), regen ? 'good' : 'warn');
   else if (brake > 10) say(w === 'cut' ? m.cut : w === 'an' ? m.an(fx(b.brakeV, 2), fx(3 + 27 * b.brakeCmd)) : brake > 99 ? m.full : m.sw(brake), w === 'cut' ? 'warn' : 'good');
   else say(!cruise ? regen ? m.lift : m.shut : brake ? m.dead[analog] : m.run);
   // pedal and sensor
   arm = calm ? brake : ease(arm, brake, dt, .05);
   turn(R.pedal, -arm * .16, 30, 28);
   turn(R.needle, -55 + arm * 1.1, 96, 46);
   turn(R.swArm, brake > 10 ? 31 : 0, 94, 40);
   W(R.sig, analog ? fx(b.brakeV, 2) + ' V' : brake > 10 ? '1' : '0');
   ink(R.sig, brake > 10 ? 'good' : 'ink');
   // contactor
   mcOpen = calm ? closed ? 0 : 1 : ease(mcOpen, closed ? 0 : 1, dt, .035);
   poles.forEach((y, i) => { turn(R['k' + i], -26 * mcOpen, 168, y); pen(R['k' + i], closed ? 'ink' : 'warn'); });
   const amps = closed && !stopped ? s.torqueNm / .089 : 0;
   flows.forEach((f, i) => { f(amps * [1, .7, .85][i], dt); pen(R['f' + i], amps < 0 ? 'good' : 'ink'); });
   if (!calm) ang = (ang + s.rpm * .1 * dt) % 360;
   turn(R.spin, ang, 302, 62);
   show(R.drag, phase > .5);
   C(R.drag, 'opacity', clamp(.35 + phase / 30, 0, 1).toFixed(2));
   trip = calm ? phase : ease(trip, phase, dt, .05);
   A(R.bar, 'width', (230 * clamp(trip / 30, 0, 1)).toFixed(1));
   // plot
   A(R.live, 'd', line(trace));
   const last = trace[trace.length - 1];
   A(R.dot, 'cx', X(last[0]).toFixed(1));
   A(R.dot, 'cy', Y(last[1]).toFixed(1));
   pen(R.live, regen ? 'good' : 'warn');
   pen(R.dot, regen ? 'good' : 'warn');
   if (slider.btn) slider.btn.classList.toggle('hot', stopped);
   if (stopped || !txtAt || now - txtAt > 80) {
    txtAt = now;
    W(R.rpm, int(s.rpm) + ' RPM');
    kpi.set(0, fx(phase) + ' A', phase > .5 ? 'good' : '');
    kpi.set(1, fx(Math.max(0, -s.torqueNm), 2) + ' N·m');
    kpi.set(2, (s.packA > .05 ? '+' : '') + ctx.minus(fx(s.packA)) + ' A');
    kpi.set(3, closed ? t.closed : t.open, closed ? '' : 'warn');
   }
   return !stopped || Math.abs(arm - brake) > .5 || trip > .3;
  }
  change();
  return () => { loop.stop(); sim.dispose(); };
 });

 // ==================== 13. Ladder logic and the shift interlock ====================
 const D13 = {
  id: 'plc-interlock', group: 2, order: 13, thumb: 'PLC', view: 'io',
  tag: {ko: '래더 실행', en: 'Live Ladder'},
  title: {ko: '기어 버튼을 그냥 누르면 PLC가 왜 변속을 막을까?', en: 'Why won’t the PLC shift on a gear button alone?'},
  sub: {ko: 'PLC 래더 스캔 · 브레이크 변속 인터록', en: 'PLC ladder scan · Brake shift interlock'}
 };
 lab(D13, {
  ko: {
   aria: '다섯 줄 래더 회로와 입력 신호 시간표',
   hook: 'PLC는 25 ms마다 회로를 위에서 아래로 훑는다. D 버튼은 꺼짐에서 켜짐으로 바뀐 그 한 번의 스캔에서만 인정된다.',
   c: {start: '시동', brake: '브레이크', dr: 'D 또는 R', mc: 'MC'}, btn: {start: '시동', brake: '브레이크', d: 'D', n: 'N', r: 'R'},
   tr: ['브레이크', 'D · R', '↑ 순간'], speed: '스캔 속도', sOpt: ['실제 25 ms', '10배 느리게', '1스캔씩'], step: '다음 스캔',
   scA: 'D를 누른 채 브레이크', scB: '브레이크 밟고 D', kpi: ['기어', '시동', '접촉기', '스캔'], on: '켜짐', off: '꺼짐', closed: '연결', open: '개방',
   cap: '누르는 순서에 따른 결과', rows: [['D 먼저, 브레이크 나중', '순간 신호가 이미 지나감', '변속 안 됨'], ['브레이크 먼저, D 나중', '순간과 브레이크가 겹침', 'D로 변속']],
   say: {off: '시동이 꺼져 있어 기어 회로에 전원이 없다.', idle: '기어는 N이다. 브레이크를 밟은 채 D나 R을 눌러 본다.', blocked: '브레이크가 꺼진 채 눌러 변속되지 않았다.', held: '버튼을 누른 순간이 이미 지나 변속되지 않는다.',
    shift: g => '기어는 ' + g + '이다. 브레이크를 놓으면 접촉기가 연결된다.', drive: g => '기어 ' + g + '에서 접촉기가 연결돼 모터에 전류가 흐를 수 있다.'},
   tip: {idle: ['버튼 신호는 얼마 동안 켜질까?', '딱 한 스캔, 25 ms다. ↑ 접점이 켜진 그 스캔에 브레이크도 켜져 있어야 변속된다.'],
    off: ['시동을 켜지 않으면 왜 변속이 안 될까?', '기어 회로에 전원이 들어가지 않는다. 시동 버튼을 먼저 누른다.'],
    blocked: ['브레이크를 밟지 않으면 왜 기어가 그대로일까?', '버튼이 눌린 스캔에 브레이크가 꺼져 있었다. 차가 갑자기 튀어 나가지 않도록 넣은 조건이다.'],
    held: ['버튼을 오래 누르면 신호도 계속 나올까?', '아니다. ↑ 접점은 누른 첫 스캔에만 켜져서 브레이크를 나중에 밟으면 이미 늦다.'],
    shift: ['이번에는 왜 기어가 바뀌었을까?', '브레이크가 켜진 스캔에 ↑ 접점이 함께 켜졌다. 버튼을 놓아도 기어는 유지된다.'],
    drive: ['브레이크를 놓아야 왜 출발할까?', '접촉기 코일 줄에 브레이크 조건이 걸려 있다. 밟는 동안 끊겨 있던 줄이 놓는 순간 이어진다.']}
  },
  en: {
   aria: 'Five-rung ladder diagram and input timing chart',
   hook: 'A PLC reads the ladder top to bottom every 25 ms. The D button counts only at the moment it changes from off to on.',
   c: {start: 'Start', brake: 'Brake', dr: 'D or R', mc: 'MC'}, btn: {start: 'Start', brake: 'Brake', d: 'D', n: 'N', r: 'R'},
   tr: ['Brake', 'D · R', '↑ edge'], speed: 'Scan speed', sOpt: ['Real 25 ms', '10× slower', 'Single scan'], step: 'Next scan',
   scA: 'Hold D, then brake', scB: 'Brake, then tap D', kpi: ['Gear', 'Start', 'Contactor', 'Scans'], on: 'On', off: 'Off', closed: 'Closed', open: 'Open',
   cap: 'Same buttons, different order', rows: [['D first, brake later', 'The edge has already passed', 'No shift'], ['Brake first, D later', 'Edge and brake overlap', 'Shifts to D']],
   say: {off: 'Start is off, so the gear rungs have no power.', idle: 'Gear is N. Hold the brake and press D or R.', blocked: 'Pressed with the brake off, so the gear did not change.', held: 'The moment of pressing has passed, so nothing shifts.',
    shift: g => 'Gear is ' + g + '. Release the brake to close the contactor.', drive: g => 'In ' + g + ', the closed contactor feeds the motor.'},
   tip: {idle: ['How long does a button signal last?', 'One scan, or 25 ms. The ↑ contact closes only on the first scan after a press, and the brake must be on during that scan.'],
    off: ['Why no shift without Start?', 'The gear rungs have no power while Start is off. Press Start first.'],
    blocked: ['Why does the gear stay put without the brake?', 'The brake was off during the scan that saw the button. The interlock keeps the vehicle from lurching.'],
    held: ['Does holding the button keep the signal on?', 'No. The ↑ contact closes only on the first scan, so braking after that is too late.'],
    shift: ['Why did the gear change this time?', 'The ↑ contact closed during a scan with the brake on. The gear stays latched after the button is released.'],
    drive: ['Why release the brake to move off?', 'The contactor coil rung includes a brake condition. It is open while the pedal is down and closes on release, so no current reaches the motor during a gear change.']}
  }
 }, (ctx, t, ui, phys) => {
  const say = teller(ui), p = window.EV_SVG_KIT.uid('pl13_'), KEYS = ['start', 'brake', 'd', 'n', 'r'], ROWS = [26, 62, 98, 134, 170], N = 40, TX = 94, TW = 250;
  const RUNGS = [
   [['start', t.c.start, 'edge']],
   [['m0', t.c.start], ['brake', t.c.brake], ['d', 'D', 'edge']],
   [['m0', t.c.start], ['brake', t.c.brake], ['r', 'R', 'edge']],
   [['m0', t.c.start], ['n', 'N', 'edge']],
   [['m0', t.c.start], ['dr', t.c.dr], ['brakeNc', t.c.brake, 'nc']]
  ];
  const COILS = ['ON', 'D', 'R', 'N', t.c.mc], CX = [92, 168, 244];
  let mode = 1, acc = 0, quiet = 0, scans = 0, note = 'off', script = [], events = [];
  const held = {}, latch = {}, btns = {}, glow = {};
  let st = {m0: false, m1: false, m2: false, m3: false, haz: false, prev: {start: false, d: false, n: false, r: false, haz: false}, scan: 0}, out = {gear: 'OFF', mcCmd: false};
  let hist = Array.from({length: N}, () => [0, 0, 0]);

  let body = ln('M22 12V188', 'ink', 3.4) + ln('M340 12V188', 'wire', 3.4) + bx(18, 12, 8, 13, {r: 'cursor', q: 2, f: 'ink'});
  RUNGS.forEach((items, k) => {
   const y = ROWS[k];
   let x = 22;
   items.forEach((it, i) => {
    const cx = CX[i];
    body += ln('M' + x + ' ' + y + 'H' + (cx - 8), 'wire', 2.2, {r: 'w' + k + i}) + ln('M' + (cx - 8) + ' ' + (y - 8) + 'v16M' + (cx + 8) + ' ' + (y - 8) + 'v16', 'wire', 2.6, {r: 'k' + k + i}) +
     (it[2] === 'edge' ? ln('M' + cx + ' ' + (y + 5) + 'v-10M' + (cx - 3.5) + ' ' + (y - 1.5) + 'L' + cx + ' ' + (y - 5) + 'L' + (cx + 3.5) + ' ' + (y - 1.5), 'sub', 1.8, {r: 'e' + k + i}) : '') +
     (it[2] === 'nc' ? ln('M' + (cx - 7) + ' ' + (y + 7) + 'L' + (cx + 7) + ' ' + (y - 7), 'sub', 1.8, {r: 'e' + k + i}) : '') +
     bx(cx - 7, y - 3, 14, 6, {r: 'f' + k + i, f: 'good', s: HIDE + 'opacity:.35;'}) + tx(cx, y - 11, it[1], {c: 'sub'});
    x = cx + 8;
   });
   body += ln('M' + x + ' ' + y + 'H296', 'wire', 2.2, {r: 'w' + k + items.length}) + ci(310, y, 14, {r: 'c' + k, f: 'card', c: 'wire', w: 2.2}) + tx(310, y + 4.4, COILS[k], {r: 'ct' + k, b: 600}) + ln('M324 ' + y + 'H340', 'wire', 2.2);
  });
  t.tr.forEach((s, i) => {
   const y = 214 + i * 26;
   body += tx(86, y + 5, s, {t: 'end', c: i === 2 ? 'ink' : 'sub', b: i === 2 ? 600 : 500}) + ln('', ['sub', 'ink', 'good'][i], 2.4, {r: 't' + i});
  });
  const R = draw(ctx, p, t.aria, bx(8, 196, 344, 86, {q: 8, f: 'well', c: 'ln'}) + bx(TX, 200, TW, 78, {f: 'url(#' + p + 'Grid)'}) + body);

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  const pad = ui.row(ctx.side, 'plBtns');
  for (const k of KEYS) {
   const b = btns[k] = ui.btn(pad, {text: t.btn[k], onClick: () => click(k)});
   // Press and hold works on touch; a mouse or keyboard click sends one short press.
   if (k !== 'brake' && b.addEventListener) {
    let down = false;
    b.addEventListener('pointerdown', () => { if (mode < 2) { down = true; press(k, true); b.dataset.ptr = '1'; } });
    for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, () => { if (down) { down = false; press(k, false); } });
    b.addEventListener('contextmenu', e => e.preventDefault());
   }
  }
  ui.seg(ctx.side, {label: t.speed, options: t.sOpt.map((text, v) => ({v, text})), value: mode, onChange: v => { mode = +v; script = []; for (const k of KEYS) if (k !== 'brake') held[k] = false; show(stepBtn, mode === 2); acc = 0; quiet = 0; paintButtons(); loop.wake(); }});
  const acts = ui.row(ctx.side, 'plBtns');
  ui.btn(acts, {text: t.scA, onClick: () => play('A')});
  ui.btn(acts, {text: t.scB, onClick: () => play('B')});
  const stepBtn = ui.btn(acts, {text: t.step, hot: true, onClick: () => { scan(); paint(1); }});
  const rows = () => t.rows.map((r, i) => ({label: r[0], desc: r[1], val: r[2], active: i === (note === 'shift' || note === 'drive' ? 1 : note === 'held' || note === 'blocked' ? 0 : -1), tone: i ? 'good' : 'warn'}));
  const table = ui.compare(ctx.side, t.cap, rows());
  const tip = ui.insight(ctx.side, ...t.tip[note]);
  ui.clips(ctx.side, [{key: 'plc_rung13', cap: ctx.ko ? '7번 렁: 브레이크를 밟은 채 D' : 'Rung 7: D with the brake held'}]);
  cta(ctx, D13, {brakeType: 'switch', brakeAction: 'mc'});
  const loop = ui.loop(frame);
  ui.hook(t.hook);
  show(stepBtn, false);

  function press(k, on) {
   script = [];
   held[k] = on;
   if (on) latch[k] = true;         // a tap shorter than one scan still reaches the next scan
   quiet = 0;
   paintButtons();
   loop.wake();
  }
  function click(k) {
   const b = btns[k];
   if (k === 'brake' || mode === 2) return press(k, !held[k]);
   if (b.dataset.ptr) { delete b.dataset.ptr; return; }
   script = [];
   held[k] = true;
   events = [{at: scans + 3, k, on: false}];
   quiet = 0;
   paintButtons();
   loop.wake();
  }
  // Scripted orders let a mouse user see two buttons held at once.
  function play(name) {
   if (mode === 2) mode = 1;
   show(stepBtn, false);
   for (const k of KEYS) held[k] = false;
   let at = scans + 1;
   script = [];
   const add = (gap, k, on) => { at += gap; script.push({at, k, on}); };
   if (!st.m0) { add(0, 'start', true); add(3, 'start', false); add(3, 'n', false); }
   if (st.m1 || st.m3) { add(0, 'n', true); add(3, 'n', false); add(3, 'n', false); }
   if (name === 'A') { add(1, 'd', true); add(7, 'brake', true); add(9, 'd', false); add(4, 'brake', false); }
   else { add(1, 'brake', true); add(7, 'd', true); add(4, 'd', false); add(7, 'brake', false); }
   quiet = 0;
   paintButtons();
   loop.wake();
  }
  function paintButtons() {
   for (const k of KEYS) { btns[k].setAttribute('aria-pressed', String(!!held[k])); }
  }
  function scan() {
   let changed = false;
   for (const list of [script, events]) for (const e of list) if (!e.done && e.at <= scans) { e.done = true; changed = changed || held[e.k] !== e.on; held[e.k] = e.on; }
   if (script.length && script.every(e => e.done)) script = [];
   events = events.filter(e => !e.done);
   const on = k => !!(held[k] || latch[k]), prev = st.prev || {}, was = {gear: out.gear, mc: out.mcCmd};
   const inp = {breaker: true, start: on('start'), d: on('d'), n: on('n'), r: on('r'), brake: on('brake'), turn: 'off', haz: false};
   for (const k of KEYS) latch[k] = false;
   const up = {start: inp.start && !prev.start, d: inp.d && !prev.d, n: inp.n && !prev.n, r: inp.r && !prev.r};
   const next = phys.plcStep(st, inp);
   st = next.state || next;
   out = next.outputs || next;
   scans++;
   // Power flow for this scan, contact by contact.
   const live = {start: up.start, m0: !!st.m0, brake: inp.brake, brakeNc: !inp.brake, d: up.d, r: up.r, n: up.n, dr: !!(st.m1 || st.m3)};
   RUNGS.forEach((items, k) => {
    let pass = true;
    items.forEach((it, i) => {
     glow['w' + k + i] = pass ? 1 : 0;
     const c = !!live[it[0]];
     glow['k' + k + i] = c ? 1 : 0;
     pass = pass && c;
    });
    glow['w' + k + items.length] = pass ? 1 : 0;
   });
   [st.m0, st.m1, st.m3, st.m2, out.mcCmd].forEach((c, k) => glow['c' + k] = c ? 1 : 0);
   hist.push([+inp.brake, +(inp.d || inp.r), +(up.d || up.r)]);
   hist = hist.slice(-N);
   const moved = out.gear !== was.gear, before = note;
   if (!st.m0) note = 'off';
   else if (moved && (out.gear === 'D' || out.gear === 'R')) note = 'shift';
   else if ((up.d || up.r) && !inp.brake) note = 'blocked';
   else if ((inp.d || inp.r) && inp.brake && !st.m1 && !st.m3) note = 'held';
   else if (out.mcCmd && !was.mc) note = 'drive';
   else if (moved || note === 'off') note = 'idle';
   if (note !== before) { tip.set(...t.tip[note]); table.update(rows()); }
   const geared = out.gear === 'D' || out.gear === 'R';
   if (note === 'off' || note === 'blocked' || note === 'held') say(t.say[note], note === 'off' ? '' : 'warn');
   else if (geared) say(t.say[out.mcCmd ? 'drive' : 'shift'](out.gear), out.mcCmd ? 'good' : '');
   else say(t.say.idle);
   quiet = changed || moved || up.d || up.r || up.start || up.n || script.length || events.length ? 0 : quiet + 1;
   paintButtons();
  }
  function paint(frac) {
   for (const k in glow) {
    const el = R[k], on = glow[k];
    if (k[0] === 'c') { pen(el, on ? 'good' : 'wire'); ink(el, on ? 'good-bg' : 'card'); ink(R['ct' + k[1]], on ? 'good' : 'ink'); }
    else { pen(el, on ? 'good' : 'wire'); if (k[0] === 'w') C(el, 'stroke-width', on ? '2.4' : '1.6'); else { show(R['f' + k.slice(1)], !!on); if (R['e' + k.slice(1)]) pen(R['e' + k.slice(1)], on ? 'good' : 'sub'); } }
   }
   show(R.cursor, mode === 1);
   A(R.cursor, 'y', (12 + 163 * clamp(frac, 0, 1)).toFixed(1));
   const dx = TW / N;
   for (let i = 0; i < 3; i++) {
    const base = 222 + i * 26;
    let d = '', last = null;
    hist.forEach((h, j) => {
     const y = base - h[i] * 16, x = (TX + j * dx).toFixed(1);
     d += last === null ? 'M' + x + ' ' + y : y === last ? '' : 'H' + x + 'V' + y;
     last = y;
    });
    A(R['t' + i], 'd', d + 'H' + (TX + TW));
   }
   kpi.set(0, out.gear === 'OFF' ? t.off : out.gear);
   kpi.set(1, st.m0 ? t.on : t.off);
   kpi.set(2, out.mcCmd ? t.closed : t.open, out.mcCmd ? 'good' : '');
   kpi.set(3, int(scans));
  }
  function frame(dt) {
   if (mode === 2) { paint(1); return false; }
   const T = mode ? .25 : .025;
   acc += clamp(num(dt, .016), 0, .1);
   while (acc >= T) { acc -= T; scan(); }
   paint(acc / T);
   return quiet < 10;
  }
  // Open already started, then play the order that works.
  for (const s of [true, false]) { held.start = s; scan(); }
  scans = 0;
  play('B');
  return () => loop.stop();
 });

 // ==================== 14. Controller-power SSR and the flicker relay ====================
 const D14 = {
  id: 'ssr-flasher', group: 2, order: 14, thumb: 'Solid-state relay', view: 'io',
  tag: {ko: '파형 실험', en: 'Waveform'},
  title: {ko: '컨트롤러 전원에 왜 무접점 릴레이(SSR)를 썼을까?', en: 'Why switch controller power with a solid-state relay?'},
  sub: {ko: '광결합 무접점 스위칭 · 플리커 릴레이 주기 원리', en: 'Opto-isolated switching · Flasher relay timing'}
 };
 lab(D14, {
  ko: {
   aria: '무접점 릴레이 내부와 투입 전류 파형, 플리커 릴레이의 충·방전 회로',
   hook: ['프리차지가 끝나면 이 SSR이 배터리 48 V를 컨트롤러로 잇는다. PLC는 안쪽 LED만 켜고 큰 전류는 빛을 받은 반도체가 맡는다.', '깜빡이는 박자는 플래셔 안의 커패시터가 정한다. 커패시터 전압이 두 기준선에 닿을 때마다 출력이 바뀐다.'],
   view: '보기', vOpt: ['컨트롤러 전원 SSR', '플리커 릴레이 원리'], on: '켜짐', off: '꺼짐',
   ctl: '24 V 제어', main: '48 V 주전원', iso: '절연', sink: '방열판', wave: '전류', rly: '기계식', close: '붙는 순간',
   ssr: 'SSR 제어 입력', amp: '컨트롤러 전류', again: '다시 켜기', kpiA: ['SSR 출력', '제어 입력', 'SSR 발열'],
   capA: a => a + ' A가 흐를 때 비교', rowA: [['SSR', '접점이 없고 방열판이 필요'], ['기계식 릴레이', '열은 적지만 아크로 접점이 닳음']],
   dial: '점멸 주기 다이얼', lamp: '램프 회로', lOpt: ['정상', '단선'], hi: '켜짐 → 꺼짐', lo: '꺼짐 → 켜짐', cap: '커패시터 전압', out: '램프', cut: '단선',
   kpiB: ['켜짐 시간', '다이얼 저항', '점멸 속도'], none: '없음', rate: '회/분', capB: '다이얼을 돌렸을 때', rowB: r => '저항 ' + r + ' kΩ',
   clip: ['SSR과 입출력 단자', '방향지시등과 비상등', '3·4번 렁: START → SSR 출력'],
   say: {on: a => 'LED 0.36 W로 ' + a + ' A를 켰다. 접점이 튀지 않는다.', zero: 'LED가 켜져 컨트롤러에 48 V가 이어졌다.', off: 'LED가 꺼져 컨트롤러 주전류 길이 끊겼다.', heat: (a, w) => a + ' A가 계속 흐르면 SSR에서 ' + w + ' W의 열이 난다.',
    run: (s, n) => s + ' s마다 한 번, 1분에 ' + n + '번 깜빡인다.', open: '램프 전류가 없어 충·방전이 시작되지 않는다.'},
   tip: {ssr: ['기계식 접점으로 켜면 무엇이 문제일까?', '컨트롤러 커패시터로 전류가 몰리는 순간 접점이 몇 번 튀면서 아크를 낸다. SSR은 반도체라서 튀지 않고 한 번에 이어진다.'],
    heat: ['접점도 없는 SSR에 왜 방열판이 붙을까?', '반도체는 켜져 있어도 양단에 1 V쯤 걸린다. 30 A가 흐르면 30 W가 열로 나와 계속 식혀야 한다.'],
    run: ['다이얼을 올리면 왜 천천히 깜빡일까?', '저항이 커져 커패시터가 차고 비는 데 시간이 더 걸린다. 위쪽 기준에 닿으면 램프가 꺼지고 아래쪽 기준에 닿으면 다시 켜진다.'],
    open: ['램프 선이 빠지면 왜 점멸도 멈출까?', '플래셔는 램프로 나가는 전류가 있어야 시간을 잰다. 방향지시등이 깜빡이지 않으면 램프와 그 배선부터 확인한다.']}
  },
  en: {
   aria: 'Inside a solid-state relay with closing waveforms, and the charging circuit of a flicker relay',
   hook: ['After precharge, this SSR connects the 48 V battery to the controller. The PLC only lights an LED inside, and a semiconductor carries the large current.', 'A capacitor inside the flasher sets the rhythm. Each time its voltage reaches one of two limits, the output flips.'],
   view: 'View', vOpt: ['Controller SSR', 'Flasher relay'], on: 'On', off: 'Off',
   ctl: '24 V control', main: '48 V main', iso: 'Gap', sink: 'Heatsink', wave: 'Current', rly: 'Contact', close: 'At closing',
   ssr: 'SSR control input', amp: 'Controller current', again: 'Switch on again', kpiA: ['SSR output', 'Control', 'SSR heat'],
   capA: a => 'Compared at ' + a + ' A', rowA: [['SSR', 'No contacts, needs a heatsink'], ['Mechanical relay', 'Little heat, but arcs wear the contacts']],
   dial: 'Flash period dial', lamp: 'Lamp circuit', lOpt: ['Normal', 'Open'], hi: 'On → off', lo: 'Off → on', cap: 'Capacitor', out: 'Lamp', cut: 'Open',
   kpiB: ['On time', 'Dial resistor', 'Flash rate'], none: 'None', rate: ' /min', capB: 'Turning the dial', rowB: r => 'Resistor ' + r + ' kΩ',
   clip: ['The SSR and its terminals', 'Turn signals and hazard', 'Rungs 3–4: START to the SSR'],
   say: {on: a => '0.36 W of LED switches ' + a + ' A with no bounce.', zero: 'The LED is on and 48 V reaches the controller.', off: 'The LED is off and the main path is open.', heat: (a, w) => 'A steady ' + a + ' A makes ' + w + ' W of heat in the SSR.',
    run: (s, n) => 'One flash every ' + s + ' s, ' + n + ' per minute.', open: 'No lamp current, so charging never starts.'},
   tip: {ssr: ['What goes wrong with mechanical contacts?', 'Current surges into the controller’s input capacitors when power is applied. A mechanical contact bounces several times during that surge and arcs. The SSR is a semiconductor and closes cleanly once.'],
    heat: ['Why does a contactless SSR need a heatsink?', 'A semiconductor drops some voltage even when fully on. At about 1 V and 30 A it dissipates 30 W, which has to be removed continuously.'],
    run: ['Why does it blink slower as you turn the dial up?', 'Turning it up raises the resistance, so the capacitor takes longer to charge and discharge. The lamp goes off at the upper threshold and comes back on at the lower one.'],
    open: ['Why does the blinking stop if a lamp wire is off?', 'The flasher times only while current flows to a lamp. When the turn signals do not blink, check the lamps and their wiring first.']}
  }
 }, (ctx, t, ui, phys) => {
  const p = window.EV_SVG_KIT.uid('pl14_'), say = teller(ui), CAP = 100e-6, DROP = 1, R_CONTACT = .001;   // teaching values: 100 µF timing capacitor, 1 V SSR drop, 1 mΩ contact
  const TX = 80, TW = 262, SPAN = 3, kohm = s => s / 2 / Math.LN2 / CAP / 1000;
  let view = 0, ssr = 1, amp = 30, topic = 'ssr', k = 0, glow = 0, chan = 0, warm = 0, period = .72, lampOk = 1, ph = 0, now = 0, hist = [];
  const CTRL = 'M10 44H92V92H10';
  // Contact bounce: closed, then a few short openings. Time in ms after first touch.
  const BOUNCE = [[0, 1], [.6, 0], [1.1, 1], [1.7, 0], [2.1, 1], [2.5, 0], [2.7, 1]];
  const MX = ms => TX + 40 + (TW - 48) * ms / 6;
  // Twenty divisions over 270 degrees, every fifth one long.
  const dialTicks = Array.from({length: 21}, (_, i) => { const a = (-135 + 13.5 * i) * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a), o = i % 5 ? 36 : 40; return 'M' + (52 + 32 * x).toFixed(1) + ' ' + (58 + 32 * y).toFixed(1) + 'L' + (52 + o * x).toFixed(1) + ' ' + (58 + o * y).toFixed(1); }).join('');
  const fins = 'M200 118H324V123' + Array.from({length: 11}, (_, i) => { const x = 324 - i * 12; return 'H' + x + 'V142H' + (x - 4) + 'V123'; }).join('') + 'Z';
  const DRAIN = 'M350 50H262V56H238V80H262V86H350';
  const CHG = 'M116 30H186V62';
  const R = draw(ctx, p, t.aria,
   // ---- view 1: SSR cutaway, heatsink, closing waveforms ----
   gp(bx(34, 6, 292, 112, {q: 6, f: 'well', c: 'wire', w: 1.2}) +
    ln(CTRL, 'wire', 2.2) + dots('dc', CTRL, 'ink', 4) + ci(34, 44, 4.4, {f: 'card', c: 'ink'}) + ci(34, 92, 4.4, {f: 'card', c: 'ink'}) +
    fl('M80 57H104L92 77Z', 'card', {c: 'ink', w: 1.8, r: 'led'}) + ln('M80 77H104', 'ink', 2.4) + tx(74, 72, 'LED', {c: 'sub', t: 'end'}) +
    bx(125, 6.6, 32, 110.8, {f: 'card2'}) + ln('M125 7V117M157 7V117', 'sub', 1, {s: 'stroke-dasharray:3 4;'}) + tx(141, 104, t.iso, {c: 'sub'}) +
    gp([56, 67, 78].map(y => ln('M112 ' + y + 'H166M160 ' + (y - 4) + 'L167 ' + y + 'L160 ' + (y + 4), 'warn', 2)).join(''), {r: 'rays', s: 'opacity:0;'}) +
    // phototransistor, collector fed from the drain side
    ci(185, 67, 16, {f: 'card', c: 'wire', w: 1.2}) + ln('M180 58V76M180 63L190 57M180 71L190 77', 'ink', 1.4) + ln('M190 57V38H262V50', 'wire', 1.6) + fl('M191 78L184.6 77.2L187.6 72.2Z', 'ink') + ln('M190 77H210V68H230', 'wire', 1.6, {r: 'gw'}) + ln('M231 52V84', 'ink', 1.6, {r: 'gate'}) +
    // power MOSFET with its body diode
    ln('M238 50V86', 'wire', 3, {r: 'chan', raw: 1, s: 'stroke-linecap:butt;'}) + ln('M326 50H262V56H238M238 80H262V86H326M262 80V68H246M284 50V86M279 63H289', 'wire', 1.6) + fl('M240 68L247 64.5V71.5Z', 'wire') + fl('M279.5 73H288.5L284 64Z', 'wire') +
    ln('M326 50H350M326 86H350', 'wire', 1.6) + dots('dm', DRAIN, 'ink', 4) + ci(326, 50, 5, {f: 'card', c: 'ink'}) + ci(326, 86, 5, {f: 'card', c: 'ink'}) +
    tx(260, 104, 'MOSFET', {c: 'sub'}) + tx(46, 29, t.ctl, {t: 'start', b: 600}) + tx(314, 29, t.main, {t: 'end', b: 600}) +
    fl(fins, 'card2', {c: 'wire', w: 1}) + bx(260, 118.6, 0, 3.8, {r: 'warm', f: 'warn'}) + tx(188, 136, t.sink, {t: 'end', c: 'sub'}) +
    bx(8, 148, 344, 134, {q: 8, f: 'well', c: 'ln'}) + bx(TX, 154, TW, 108, {f: 'url(#' + p + 'Grid)'}) +
    tx(16, 168, t.wave, {t: 'start', c: 'sub'}) + tx(16, 194, 'SSR', {t: 'start', b: 600}) + tx(16, 238, t.rly, {t: 'start', b: 600}) +
    ln('M' + MX(0) + ' 156V262', 'sub', 1, {s: 'stroke-dasharray:2 3;'}) + ln('', 'good', 2.4, {r: 'w0'}) + ln('', 'ink', 2.4, {r: 'w1'}) + ln('', 'warn', 2.2, {r: 'sparks'}) +
    tx(MX(0), 276, t.close, {c: 'sub'}) + [2, 4, 6].map(m => tx(MX(m), 276, m + (m === 6 ? ' ms' : ''), {c: 'sub', t: m === 6 ? 'end' : 'middle'})).join(''), {r: 'gA'}) +
   // ---- view 2: dial, timing capacitor, output contact and lamp ----
   gp(ln(dialTicks, 'sub', 1.4) + ci(52, 58, 28, {f: 'card2', c: 'wire', w: 1.6}) + ci(52, 58, 20, {f: 'fill', c: 'ln2', w: 1}) + ln('M52 54V34', 'ink', 3.4, {r: 'knob'}) +
    ln('M116 30H130M166 30H186V56M186 100V116M116 116H340', 'wire', 1.8) + ln('M130 30l3-6 6 12 6-12 6 12 6-12 6 12 3-6', 'ink', 1.8) + ln('M82 46C98 42 104 30 128 38', 'sub', 1, {s: 'stroke-dasharray:3 3;'}) + tx(148, 54, 'R', {b: 600}) +
    // the capacitor is drawn as a vessel so its level can be read
    bx(170, 56, 32, 44, {q: 4, f: 'well', c: 'ink', w: 1.4}) + bx(172, 98, 28, 0, {r: 'fill', f: 'wire'}) + ln('M166 70.7H206M166 85.3H206', 'sub', 1, {s: 'stroke-dasharray:3 3;'}) + tx(160, 84, 'C', {t: 'end', b: 600}) +
    dots('fc', CHG, 'ink', 4) + ln('M202 78H224', 'wire', 1.8) + fl('M224 59L262 78L224 97Z', 'card', {c: 'ink', w: 1.4}) + ln('M228 83H239V73H245M234 83V73H239', 'ink', 1.2) +
    ln('M262 78H274V44H243V34', 'sub', 1.1, {s: 'stroke-dasharray:3 3;'}) + ln('M212 30H230M256 30H318V46M318 74V116', 'wire', 1.8) + ci(230, 30, 3, {f: 'card', c: 'ink'}) + ci(256, 30, 3, {f: 'card', c: 'ink'}) + ln('M230 30H256', 'ink', 2.6, {r: 'arm'}) + tx(214, 22, '24 V', {t: 'middle', c: 'sub'}) + tx(116, 22, '24 V', {t: 'middle', c: 'sub'}) +
    ci(318, 60, 14, {r: 'lamp', f: 'card', c: 'ink', w: 1.4}) + ln('M308 50L328 70M328 50L308 70', 'ink', 1.3) + gp(bx(310, 86, 16, 14, {f: 'well'}) + ln('M313 88l10-5M313 103l10-5', 'warn', 2.2) + tx(304, 98, t.cut, {t: 'end', c: 'warn', b: 600}), {r: 'cut', s: HIDE}) +
    bx(8, 128, 344, 154, {q: 8, f: 'well', c: 'ln'}) + bx(TX, 134, TW, 120, {f: 'url(#' + p + 'Grid)'}) +
    ln('M' + TX + ' ' + kv2(2 / 3) + 'H' + (TX + TW) + 'M' + TX + ' ' + kv2(1 / 3) + 'H' + (TX + TW), 'sub', 1, {s: 'stroke-dasharray:4 4;'}) + tx(16, 179, t.cap, {t: 'start', c: 'sub'}) + tx(16, 243, t.out, {t: 'start', c: 'sub'}) +
    tx(TX + TW - 4, kv2(2 / 3) - 6, t.hi, {t: 'end', c: 'sub'}) + tx(TX + TW - 4, kv2(1 / 3) + 15, t.lo, {t: 'end', c: 'sub'}) + ln('', 'ink', 2.2, {r: 'v'}) + ln('', 'warn', 2.4, {r: 'o'}) +
    [0, 1, 2, 3].map(i => tx(TX + TW * i / 3, 274, i === 3 ? '3 s' : String(i), {c: 'sub', t: i === 3 ? 'end' : i ? 'middle' : 'start'})).join(''), {r: 'gB', s: HIDE}));
  function kv2(u) { return 250 - 150 * u; }

  // ---- controls: each view has its own set ----
  ui.seg(ctx.side, {label: t.view, options: t.vOpt.map((text, v) => ({v, text})), value: view, onChange: v => { view = +v; topic = view ? 'run' : 'ssr'; k = 0; hist = []; sync(); }});
  const kpiA = ui.kpis(ctx.side, t.kpiA.map(label => ({label, value: ''}))), kpiB = ui.kpis(ctx.side, t.kpiB.map(label => ({label, value: ''})));
  const sA = ui.slider(ctx.side, {id: 'plSsrA', label: t.amp, min: 0, max: 55, step: 1, value: amp, fmt: v => v + ' A', onInput: v => { amp = +v; topic = 'heat'; sync(); }, actionBtn: {text: t.again, onClick: () => { ssr = 1; gate.set(1); k = 0; topic = 'ssr'; sync(); }}});
  const gate = ui.seg(ctx.side, {label: t.ssr, options: [{v: 0, text: t.off}, {v: 1, text: t.on}], value: ssr, onChange: v => { ssr = +v; k = 0; topic = 'ssr'; sync(); }});
  const sB = ui.slider(ctx.side, {id: 'plDial', label: t.dial, min: .4, max: 1.4, step: .02, value: period, fmt: v => (+v).toFixed(2) + ' s', onInput: v => { period = +v; sync(); }});
  const lamp = ui.seg(ctx.side, {label: t.lamp, options: t.lOpt.map((text, v) => ({v, text})), value: 0, onChange: v => { lampOk = 1 - v; ph = 0; sync(); }});
  const table = ui.compare(ctx.side, t.capA(amp), rows());
  const tip = ui.insight(ctx.side, ...t.tip.ssr);
  const clips = ui.clips(ctx.side, media());
  cta(ctx, D14, {});
  const fd = stream(R.dc, ctx.still), fm = stream(R.dm, ctx.still), fc = stream(R.fc, ctx.still);
  const loop = ui.loop(frame);

  function media() { return view ? [{key: 'lights_clip', cap: t.clip[1]}] : [{key: 'plc_rung14', cap: t.clip[2]}, {key: 'part_ssr', cap: t.clip[0]}]; }
  function rows() {
   if (view) return [.4, .72, 1.4].map(s => ({label: s.toFixed(2) + ' s', desc: t.rowB(fx(kohm(s))), val: Math.round(60 / s) + t.rate, active: Math.abs(s - period) < .011, tone: 'warn'}));
   return [amp * DROP, amp * amp * R_CONTACT].map((w, i) => ({label: t.rowA[i][0], desc: t.rowA[i][1], val: fx(w) + ' W', active: !i, tone: ''}));
  }
  const vis = (c, on) => { if (c && c.el && c.el.style) c.el.style.display = on ? '' : 'none'; };
  function sync() {
   show(R.gA, !view);
   show(R.gB, !!view);
   for (const c of [kpiA, sA, gate]) vis(c, !view);
   for (const c of [kpiB, sB, lamp]) vis(c, !!view);
   ui.hook(t.hook[view]);
   if (table.caption) table.caption(view ? t.capB : t.capA(amp));
   table.update(rows());
   if (view) topic = lampOk ? 'run' : 'open';
   tip.set(...t.tip[topic]);
   clips.set(media());
   if (view) {
    const rate = Math.round(60 / period);
    turn(R.knob, -135 + 270 * (period - .3) / 1.3, 52, 58);
    show(R.cut, !lampOk);
    kpiB.set(0, lampOk ? (period / 2).toFixed(2) + ' s' : t.none);
    kpiB.set(1, fx(kohm(period)) + ' kΩ');
    kpiB.set(2, lampOk ? rate + t.rate : t.none);
    say(lampOk ? t.say.run(period.toFixed(2), rate) : t.say.open, lampOk ? '' : 'warn');
   } else {
    const f = phys.ssrFlasher({tMs: 0, ssrInput: !!ssr, turn: 'off', lampOk: true, rail24Ok: true}), a = ssr ? amp : 0;
    kpiA.set(0, ssr ? t.on : t.off);
    kpiA.set(1, fx(f.optoMa * .024, 2) + ' W');
    kpiA.set(2, fx(a * DROP, 0) + ' W', a >= 20 ? 'warn' : '');
    say(!ssr ? t.say.off : topic === 'heat' ? t.say.heat(amp, fx(amp * DROP, 0)) : amp ? t.say.on(amp) : t.say.zero, !ssr ? '' : topic === 'heat' && amp >= 20 ? 'warn' : 'good');
    if (sA.btn) sA.btn.classList.toggle('hot', !ssr);
   }
   loop.wake();
  }
  // Current after the contacts first touch, up to `ms`; the sparks mark every opening.
  function trace(steps, y, ms) {
   let d = 'M' + TX + ' ' + y + 'H' + MX(0), sp = '', lv = 0;
   for (const [at, v] of steps) if (at <= ms) { d += 'H' + MX(at).toFixed(1) + 'V' + (y - 30 * v); if (lv && !v) sp += bolt(MX(at) + 5, y - 38, .6); lv = v; }
   return [d + 'H' + MX(ms).toFixed(1), sp];
  }
  function frame(dt) {
   dt = clamp(num(dt, .016), 0, .1);
   const calm = ctx.still();
   if (!view) {
    k = calm ? 1 : Math.min(1, k + dt / 2.4);
    glow = calm ? ssr : ease(glow, ssr, dt, .05);
    chan = calm ? ssr : ease(chan, ssr, dt, .08);
    const heatGoal = ssr ? amp * DROP / 75 : 0;
    warm = calm || Math.abs(warm - heatGoal) < .004 ? heatGoal : ease(warm, heatGoal, dt, .9);
    C(R.rays, 'opacity', glow.toFixed(2));
    ink(R.led, ssr ? 'warn' : 'card');
    pen(R.gw, ssr ? 'good' : 'wire');
    pen(R.gate, ssr ? 'good' : 'ink');
    gated(R.chan, chan > .5, 'good');
    A(R.warm, 'x', (260 - 62 * Math.min(1, warm)).toFixed(1));
    A(R.warm, 'width', (124 * Math.min(1, warm)).toFixed(1));
    const a = trace([[0, 1]], 200, ssr ? k * 6 : 0), b = trace(BOUNCE, 252, ssr ? k * 6 : 0), flat = y => 'M' + TX + ' ' + y + 'H' + (TX + TW - 8);
    A(R.w0, 'd', ssr ? a[0] : flat(200));
    A(R.w1, 'd', ssr ? b[0] : flat(252));
    A(R.sparks, 'd', ssr ? b[1] : '');
    const x = fd(ssr ? 1.2 : 0, dt), y = fm(ssr ? amp / 3 : 0, dt);
    return !!ssr || x || y || glow > .01 || warm > .01;
   }
   // Astable timing: charge from 1/3 to 2/3 of the supply, then back. Each half takes RC·ln 2.
   now += dt;
   if (lampOk) ph = (ph + dt / period) % 1;
   const on = !!lampOk && ph < .5, f = Math.pow(2, -(ph < .5 ? ph : ph - .5) * 2), u = !lampOk ? 1 / 3 : on ? 1 - 2 / 3 * f : 2 / 3 * f;
   hist.push([now, u, +on]);
   while (hist.length > 2 && hist[1][0] < now - SPAN) hist.shift();
   A(R.fill, 'y', (98 - 40 * u).toFixed(1));
   A(R.fill, 'height', (40 * u).toFixed(1));
   turn(R.arm, on ? 0 : -24, 230, 30);
   ink(R.lamp, on ? 'warn' : 'card');
   fc(!lampOk ? 0 : on ? 1 : -1, dt);
   const X = s => (TX + TW * clamp(1 - (now - s) / SPAN, 0, 1)).toFixed(1);
   let v = '', o = '', last = null;
   for (const h of hist) { v += (v ? 'L' : 'M') + X(h[0]) + ' ' + kv2(h[1]).toFixed(1); const y = 250 - 22 * h[2]; o += last === null ? 'M' + X(h[0]) + ' ' + y : y === last ? '' : 'H' + X(h[0]) + 'V' + y; last = y; }
   // Once the last pulse has scrolled away nothing moves: hold both traces flat.
   const rest = !lampOk && !hist.some(h => h[2]), flat = y => 'M' + TX + ' ' + y + 'H' + (TX + TW);
   A(R.v, 'd', rest ? flat(kv2(1 / 3)) : v);
   A(R.o, 'd', rest ? flat(250) : o + 'H' + (TX + TW));
   return !rest;
  }
  sync();
  return () => loop.stop();
 });

 // ==================== 15. Relay terminal: isolation between PLC and load ====================
 const D15 = {
  id: 'relay-isolation', group: 2, order: 15, thumb: 'Relay terminal', view: 'B',
  tag: {ko: '절연 실험', en: 'Isolation'},
  title: {ko: 'PLC 출력 뒤에 왜 릴레이 단자대를 한 번 더 거칠까?', en: 'Why put a relay terminal block after the PLC output?'},
  sub: {ko: '릴레이 절연 보호 · 신호 회선과 부하 회선 분리', en: 'Relay isolation · Signal and load circuits kept apart'}
 };
 // Same numbers as physics.relayIsolation, used only when that calculator lacks the board channels.
 function relayIsolation(q) {
  const rail = q.rail24Ok !== false, coilOn = rail && q.plcOut !== false, dry = q.channel !== 'turn', ok = !q.fault || q.fault === 'none';
  return {plcLed: coilOn, coilOn, coilMa: coilOn ? 226 / 24 : 0, contactClosed: coilOn, signalV: dry ? 5 : 24, loadMa: !coilOn || !ok ? 0 : dry ? 5 : 430 / 24};
 }
 lab(D15, {
  ko: {
   aria: 'PLC 출력, 절연 틈을 사이에 둔 릴레이 코일과 접점, 부하 회로',
   hook: 'PLC 출력은 릴레이 코일까지만 이어진다. 방향지시등과 컨트롤러 신호는 코일과 떨어져 있는 접점이 켜고 끈다.',
   plc: 'PLC 출력', sig: '24 V 신호', relay: '릴레이', iso: '전기적 절연', load: '접점 쪽', open: '단선', over: '이상', flash: '플래셔', pin: ['', 'FWD·REV', 'BRK'],
   name: ['방향지시등', '전진·후진 신호', '제동 신호'], side: ['램프 24 V', '컨트롤러 5 V', '컨트롤러 5 V'],
   led: ['PLC 표시등', '릴레이 표시등', '부하'], out: on => 'PLC 출력 ' + (on ? 'ON' : 'OFF'),
   ch: '릴레이가 맡은 회로', chOpt: ['방향지시등', '전진·후진 신호', '제동 신호'], st: '회로 상태', stOpt: ['정상', '부하선 단선', '부하측 이상'],
   kpi: ['PLC 출력 전류', '접점 쪽 전류', '접점 쪽 전압', 'PLC 상태'], safe: '안전 · 절연',
   cap: '접점 쪽에 문제가 생기면', desc: ['두 표시등과 부하가 모두 켜짐', '릴레이 표시등만 켜지고 부하는 꺼짐', '부하만 멈추고 PLC 출력은 정상'], val: ['정상 동작', '배선 점검', 'PLC 안전'],
   say: {off: 'PLC 출력이 꺼져 접점이 열렸다.',
    none: ['코일에 9.4 mA만 보내 24 V 방향지시등을 켠다.', '전진·후진은 5 V 신호다. 24 V는 들어가지 않는다.', '제동도 5 V 신호다. 24 V는 들어가지 않는다.'],
    loadOpen: ['릴레이는 붙었지만 램프 선이 끊겨 불이 켜지지 않는다.', '릴레이는 붙었지만 컨트롤러로 가는 신호선이 끊겼다.', '릴레이는 붙었지만 신호선이 끊겨 제동 신호가 가지 않는다.'],
    loadShort: '접점 쪽 회로만 멈추고 PLC 출력은 9.4 mA 그대로다.'},
   tip: {off: ['코일 전류가 끊기면 접점은 어떻게 될까?', '자력이 사라져 스프링이 접점을 벌린다. 램프와 컨트롤러 신호도 함께 꺼진다.'],
    turn: ['코일과 접점 사이로 무엇이 건너갈까?', '자석의 힘만 건너간다. 둘을 잇는 전선이 없어 램프 전류는 PLC로 들어오지 못한다.'],
    dry: ['컨트롤러 입력에 24 V가 섞일 수 있을까?', '섞이지 않는다. 릴레이 접점은 컨트롤러의 자체 5 V 신호를 기준선(RTN)에 이어 주기만 하고 24 V는 코일에서 끝난다.'],
    loadOpen: ['릴레이는 켜졌는데 왜 부하는 꺼져 있을까?', '접점 뒤 배선이 끊겼다. 릴레이 표시등까지 꺼졌다면 PLC 출력이나 신호선 쪽을 확인한다.'],
    loadShort: ['부하에서 단락이 나면 PLC도 망가질까?', '아니다. 코일 쪽으로 건너올 전선이 없어 PLC 출력은 평소처럼 코일만 구동한다.']}
  },
  en: {
   aria: 'PLC output, relay coil and contact separated by an insulating gap, and the load circuit',
   hook: 'The PLC output ends at the relay coil. A separate contact, joined to it by no wire, switches the turn signals and controller inputs.',
   plc: 'PLC output', sig: '24 V signal', relay: 'Relay', iso: 'Isolated', load: 'Contact side', open: 'Open', over: 'Fault', flash: 'Flasher', pin: ['', 'FWD·REV', 'BRK'],
   name: ['Turn signal', 'FWD / REV', 'Brake signal'], side: ['Lamp 24 V', 'Controller 5 V', 'Controller 5 V'],
   led: ['PLC LED', 'Relay LED', 'Load'], out: on => 'PLC output ' + (on ? 'ON' : 'OFF'),
   ch: 'Relay channel', chOpt: ['Turn signal', 'FWD / REV', 'Brake signal'], st: 'Circuit state', stOpt: ['Normal', 'Load wire open', 'Load-side fault'],
   kpi: ['PLC current', 'Contact current', 'Contact voltage', 'PLC status'], safe: 'Safe',
   cap: 'When something fails on the contact side', desc: ['Both LEDs and the load are on', 'Relay LED stays on, load is dead', 'Only the load stops, PLC output is normal'], val: ['Working', 'Check wiring', 'PLC safe'],
   say: {off: 'PLC output is off, so the contact is open.',
    none: ['9.4 mA through the coil switches the 24 V turn signal.', 'FWD/REV is a 5 V signal. No 24 V gets in.', 'Brake is a 5 V signal too. No 24 V gets in.'],
    loadOpen: ['Relay closed, but the lamp wire is open.', 'Relay closed, but the FWD/REV wire is open.', 'Relay closed, but the brake wire is open.'],
    loadShort: 'Only the contact side stops. The PLC still gives 9.4 mA.'},
   tip: {off: ['What happens when the coil current stops?', 'The magnetic pull disappears and the spring opens the contact. The lamp or controller signal switches off with it.'],
    turn: ['What crosses between coil and contact?', 'Only magnetic force. No wire joins the two, so flasher and lamp current stays on the contact side and never reaches the PLC.'],
    dry: ['Can 24 V reach the controller inputs?', 'No. Controller inputs use their own 5 V. The relay contact only connects that signal to the controller return (RTN), and the 24 V ends at the coil.'],
    loadOpen: ['The relay is on. Why is the load dead?', 'The wiring after the contact is open. If the relay LED is off as well, check the PLC output and its signal wire instead.'],
    loadShort: ['Can a load short damage the PLC?', 'No. A short or overvoltage on the load side has no wire back to the coil. The PLC output goes on driving only the coil.']}
  }
 }, (ctx, t, ui, phys) => {
  const p = window.EV_SVG_KIT.uid('pl15_'), CH = ['turn', 'dir', 'brk'], ST = ['none', 'loadOpen', 'loadShort'], BX = 96, BW = 250, FULL = 20;
  const say = teller(ui), own = phys.relayIsolation, probe = own && own({plcOut: true, channel: 'dir', fault: 'none', rail24Ok: true});
  const model = probe && probe.signalV === 5 ? own : relayIsolation;
  let on = true, ch = 0, st = 0, r = null, pull = 0, arc = 0, wP = 0, wL = 0, clock = 0;
  const CTRL = 'M24 122V104H130V112M162 142V152H24V134';
  const LOADP = ['M276 142V126M276 110V101M276 77V66H195V88M204 160V176H276V156', 'M276 142V108M276 82V66H195V88M204 160V176H276V156'];
  const cell = (x, y) => ln('M' + (x - 9) + ' ' + y + 'h18', 'ink', 3) + ln('M' + (x - 5) + ' ' + (y + 9) + 'h10', 'ink', 2.4);
  const R = draw(ctx, p, t.aria,
   // the two sides are separate boxes; no conductor joins them
   bx(6, 6, 92, 182, {q: 8, f: 'card2', c: 'wire', w: 1}) + bx(258, 6, 96, 182, {q: 8, f: 'card2', c: 'wire', w: 1, r: 'boxL'}) + bx(106, 44, 144, 144, {q: 8, f: 'well', c: 'wire', w: 1}) +
   tx(52, 26, t.plc, {b: 600}) + tx(52, 42, t.sig, {c: 'sub'}) + tx(306, 26, '', {r: 'name', b: 600}) + tx(306, 42, '', {r: 'side'}) +
   // control side
   ci(52, 68, 12, {f: 'well', c: 'wire', w: 1}) + ci(52, 68, 7, {r: 'ledP', f: 'fill'}) +
   ln(CTRL, 'wire', 1.6, {s: 'opacity:.55;'}) + cell(24, 124) + tx(38, 133, '24 V', {t: 'start', b: 600}) + dots('fp', CTRL, 'ink', 3.4) + ci(98, 104, 3.2, {f: 'card', c: 'ink'}) + ci(98, 152, 3.2, {f: 'card', c: 'ink'}) +
   ci(118, 82, 4.6, {r: 'ledR', f: 'fill'}) + tx(128, 86, t.relay, {t: 'start', c: 'sub'}) +
   // the 24 V side ends at the gap
   gp(tx(140, 178, '24 V', {t: 'end', b: 600}) + ln('M145 174H168M168 167V181', 'ink', 2), {r: 'halt'}) +
   // electromagnet
   bx(122, 120, 48, 14, {q: 1.5, f: 'fill', c: 'wire', w: 1}) + [0, 1, 2, 3, 4, 5].map(i => bx(127 + i * 6.4, 112, 5.4, 30, {q: 2.7, f: 'card2', c: 'sub', w: 1})).join('') + ln('M124 110V144M168 110V144', 'wire', 1.6) +
   // insulating gap
   bx(175, 44.6, 12, 142.8, {f: 'card2'}) + ln('M175 45V187M187 45V187', 'ink', 1.1, {s: 'stroke-dasharray:4 4;stroke-linecap:butt;'}) + ln('M181 32V44', 'wire', 1.1) + bx(140, 10, 82, 22, {q: 4, f: 'card', c: 'wire', w: 1.1}) + tx(181, 25, t.iso, {b: 600}) +
   gp(ln('M172 121Q184 114 197 119M172 127H197M172 133Q184 140 197 135', 'ink', 1.4, {s: 'stroke-dasharray:4 3;stroke-linecap:butt;'}), {r: 'mag', s: 'opacity:0;'}) +
   // contact side: neutral where the board runs 24 V, green for the controller's own 5 V
   ln(LOADP[0], 'wire', 1.6, {r: 'wl', s: 'opacity:.55;'}) + dots('fl', LOADP[0], 'ink', 4.4) +
   // normally open contact: fixed pad, hinged armature with its own pad
   bx(192, 85, 5, 10, {q: 1, f: 'fill', c: 'ink', w: 1}) + gp(bx(202.5, 84, 3, 76, {q: 1, f: 'fill', c: 'ink', w: 1}) + bx(197.5, 85, 5, 10, {q: 1, f: 'fill', c: 'ink', w: 1}) + bx(200, 116, 8, 22, {q: 1.5, f: 'fill', c: 'ink', w: 1}), {r: 'arm'}) + bx(196, 163, 16, 5, {q: 1, f: 'fill', c: 'wire', w: 1}) + ci(204, 160, 4, {f: 'card', c: 'ink'}) + tx(202, 60, 'NO', {c: 'sub'}) + tx(216, 170, 'COM', {t: 'start', c: 'sub'}) +
   ln('M208 148l5-3 3 6 5-7 3 6 5-7 5 3h4M239 141V155', 'sub', 1.2) +
   gp(bx(224, 59, 24, 14, {f: 'well'}) + ln('M222 66l5-6M250 66l-5 6', 'warn', 2.4), {r: 'cut', s: HIDE}) + tx(233, 56, t.open, {r: 'cutT', c: 'warn', b: 600, s: HIDE}) +
   cell(276, 144) +
   gp(ci(276, 89, 12, {f: 'card', c: 'ink', w: 1.4, r: 'lamp'}) + ln('M267.5 80.5L284.5 97.5M284.5 80.5L267.5 97.5', 'ink', 1.3) + bx(265, 110, 22, 16, {q: 2.5, f: 'card', c: 'ink', w: 1.3}) + ln('M269 121V115H274V121H279V115H283', 'ink', 1.2) + tx(294, 122, t.flash, {t: 'start', c: 'sub'}), {r: 'gT'}) +
   gp(ln('M276 82l6 3-12 5 12 5-12 5 12 5-6 3', 'ink', 1.6) + tx(294, 122, '', {r: 'pin', t: 'start', c: 'sub'}), {r: 'gC'}) +
   tx(294, 93, '', {r: 'mA', t: 'start', b: 600}) +
   gp(ci(276, 91, 16.5, {f: tint('danger'), c: 'danger', w: 1}) + ln('', 'danger', 1.6, {r: 'bolt'}), {r: 'arc', s: HIDE}) +
   // both currents on one fixed scale, then the three lamps used for fault finding
   bx(8, 196, 344, 86, {q: 8, f: 'well', c: 'ln'}) +
   [['P', 214, t.plc], ['L', 236, t.load]].map(([n, y, s]) => tx(16, y + 4, s, {t: 'start', c: 'sub'}) + bx(BX, y - 5, BW, 10, {q: 3, f: 'card2'}) + bx(BX, y - 5, 0, 10, {r: 'b' + n, q: 2, f: 'wire'})).join('') +
   ln('M14 250H346', 'ln2', 1) + t.led.map((s, i) => ci(26 + i * 122, 266, 5, {r: 'd' + i, f: 'fill', c: 'wire', w: 1}) + tx(38 + i * 122, 270, s, {t: 'start'})).join(''));

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  const acts = ui.row(ctx.side, 'plBtns');
  const power = ui.btn(acts, {text: t.out(on), onClick: () => { on = !on; sync(); }});
  ui.seg(ctx.side, {label: t.ch, options: t.chOpt.map((text, v) => ({v, text})), value: ch, onChange: v => { ch = +v; sync(); }});
  ui.seg(ctx.side, {label: t.st, options: t.stOpt.map((text, v) => ({v, text})), value: st, onChange: v => { st = +v; sync(); }});
  const rows = () => t.stOpt.map((label, i) => ({label, desc: t.desc[i], val: t.val[i], active: on && i === st, tone: ['good', 'warn', 'danger'][i]}));
  const table = ui.compare(ctx.side, t.cap, rows());
  const tip = ui.insight(ctx.side, ...t.tip.turn);
  ui.clips(ctx.side, [{key: 'plc_rung15', cap: ctx.ko ? '10·13번 렁: 전진·제동 출력' : 'Rungs 10 and 13: FWD and brake'}, {key: 'part_relay', cap: ctx.ko ? '보드의 릴레이 단자대' : 'The relay terminal block'}]);
  cta(ctx, D15, {});
  const fp = stream(R.fp, ctx.still), fl2 = stream(R.fl, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function sync() {
   r = model({plcOut: on, channel: CH[ch], fault: ST[st], rail24Ok: true});
   const flowing = r.loadMa > 0, short = r.coilOn && st === 2, dom = ch ? 'good' : 'ink';
   if (short && !ctx.still()) arc = .7;
   clock = 0;
   power.textContent = t.out(on);
   power.setAttribute('aria-pressed', String(on));
   W(R.name, t.name[ch]);
   W(R.side, t.side[ch]);
   ink(R.side, ch ? 'good' : 'sub');
   W(R.pin, t.pin[ch]);
   show(R.gT, !ch);
   show(R.gC, !!ch);
   show(R.halt, !!ch);
   A(R.wl, 'd', LOADP[ch ? 1 : 0]);
   A(R.fl, 'd', LOADP[ch ? 1 : 0]);
   pen(R.fl, dom);
   ink(R.bL, ch ? 'good' : 'wire');
   pen(R.boxL, short ? 'danger' : st === 1 ? 'warn' : 'wire');
   show(R.cut, st === 1);
   show(R.cutT, st === 1);
   W(R.mA, st === 2 ? t.over : '');
   ink(R.mA, 'danger');
   for (const [n, v] of [['ledP', r.plcLed], ['ledR', r.coilOn], ['d0', r.plcLed], ['d1', r.coilOn], ['d2', flowing]]) ink(R[n], v ? 'ink' : 'fill');
   kpi.set(0, fx(r.coilMa) + ' mA');
   kpi.set(1, fx(r.loadMa) + ' mA', flowing ? '' : r.coilOn ? st === 2 ? 'danger' : 'warn' : '');
   kpi.set(2, (ch ? 5 : 24) + ' V');
   kpi.set(3, t.safe, r.coilOn && !flowing ? '' : 'good');
   table.update(rows());
   tip.set(...t.tip[!on ? 'off' : st ? ST[st] : ch ? 'dry' : 'turn']);
   const line = t.say[on ? ST[st] : 'off'];
   say(Array.isArray(line) ? line[ch] : line, !on ? '' : ['good', 'warn', 'danger'][st]);
   loop.wake();
  }
  function frame(dt) {
   dt = clamp(num(dt, .016), 0, .1);
   clock += dt;
   const calm = ctx.still(), goal = r.contactClosed ? 1 : 0, mix = (a, b) => calm || Math.abs(a - b) < .4 ? b : ease(a, b, dt, .1);
   pull = calm || Math.abs(pull - goal) < .01 ? goal : ease(pull, goal, dt, .04);
   turn(R.arm, 14 * (1 - pull), 204, 160);
   C(R.mag, 'opacity', pull.toFixed(2));
   wP = mix(wP, BW * r.coilMa / FULL);
   wL = mix(wL, BW * r.loadMa / FULL);
   A(R.bP, 'width', wP.toFixed(1));
   A(R.bL, 'width', wL.toFixed(1));
   // The flasher sits in series with the lamp: 0.36 s on, 0.36 s off. The controller input is steady.
   const pass = pull > .9 && r.loadMa > 0 && (ch > 0 || calm || clock % .72 < .36);
   ink(R.lamp, pass && !ch ? 'warn' : 'card');
   const a = fp(r.coilOn ? .7 : 0, dt), b = fl2(pass ? ch ? .5 : 1 : 0, dt);
   arc = Math.max(0, arc - dt);
   show(R.arc, arc > 0 && pull > .9);
   if (arc > 0) A(R.bolt, 'd', bolt(274 + Math.random() * 4, 90 + Math.random() * 4, 1.5));
   return r.coilOn || a || b || arc > 0 || pull !== goal || wP > .1 || wL > .1;
  }
  sync();
  return () => loop.stop();
 });

 // ==================== 16. ANL fuse: time-current curve and stored heat ====================
 const D16 = {
  id: 'anl-fuse', group: 3, order: 16, thumb: 'ANL fuse', view: 'fuse',
  tag: {ko: '용단 실험', en: 'Melt Test'},
  title: {ko: '퓨즈는 왜 정격을 넘자마자 바로 끊어지지 않을까?', en: 'Why doesn’t a fuse blow the instant it passes its rating?'},
  sub: {ko: 'ANL 퓨즈 용단 곡선 · 전류 열 축적과 냉각', en: 'ANL fuse time-current curve · Heating and cooling'}
 };
 lab(D16, {
  ko: {
   aria: '퓨즈 전류와 용단 시간 곡선, 가열되는 퓨즈 단면',
   hook: '퓨즈 가운데 가는 목은 전류가 클수록 빨리 달아오른다. 점이 곡선에 닿으면 목이 녹아 끊어진다.',
   amp: '흐르는 전류', rate: '퓨즈 정격', go: '전류 흘리기', stop: '전류 끊기', swap: '퓨즈 교체',
   kpi: ['정격 대비', '용단 시간', '열 축적', '상태'], hold: '버팀', heat: '가열 중', cool: '식는 중', blown: '용단', idle: '대기', never: '끊어지지 않음', slow: '느린 화면',
   cap: a => a + ' A가 흐를 때 용단 시간', desc: r => '정격의 ' + r + '배',
   say: {hold: x => '정격의 ' + x + '배다. 열이 단자로 빠져나가 퓨즈가 버틴다.', heat: (x, s) => '정격의 ' + x + '배 전류는 식은 퓨즈를 ' + s + ' 만에 녹인다.', blown: '퓨즈가 끊어져 전류가 0 A다. 새 퓨즈로 교체해 본다.', cool: '전류를 끊었지만 목에 열이 남아 천천히 식는다.', idle: '퓨즈가 식어 있다. 전류를 흘려 본다.'},
   tip: {hold: ['정격의 1.1배까지는 왜 버틸까?', '목에서 생긴 열이 양쪽 단자로 빠져나가 온도가 더 오르지 않는다.'],
    heat: ['잠깐 끊었다 켜면 처음부터 다시 버틸까?', '아니다. 목에 남은 열이 더해져 처음보다 빨리 끊어진다.'],
    blown: ['끊어진 퓨즈만 갈면 끝일까?', '아니다. 과전류가 흐른 원인을 먼저 고치고 같은 정격으로 교체한다.'],
    short: ['단락이 나면 왜 몇 ms 만에 끊어질까?', '정격의 몇 배나 되는 전류가 흐른다. 열이 단자로 빠져나갈 시간이 없어 가장 가는 목부터 녹는다.']}
  },
  en: {
   aria: 'Fuse time-current curve and a fuse link heating up',
   hook: 'The narrow neck of the fuse heats faster as current rises. When the marker reaches the curve, the neck melts open.',
   amp: 'Current', rate: 'Fuse rating', go: 'Apply current', stop: 'Cut current', swap: 'Replace fuse',
   kpi: ['Of rating', 'Melt time', 'Stored heat', 'Status'], hold: 'Holding', heat: 'Heating', cool: 'Cooling', blown: 'Melted', idle: 'Ready', never: 'Never melts', slow: 'Slow motion',
   cap: a => 'Melt time at ' + a + ' A', desc: r => r + '× its rating',
   say: {hold: x => x + '× its rating. Heat escapes and the fuse holds.', heat: (x, s) => 'At ' + x + '× its rating a cold fuse melts in ' + s + '.', blown: 'The fuse is open and current is 0 A. Fit a new one.', cool: 'Current is off, but the neck cools slowly.', idle: 'The fuse is cold. Apply current.'},
   tip: {hold: ['Why does it hold up to 1.1× its rating?', 'Slightly above the rating, heat flows out through both blades as fast as the neck produces it. The temperature stops rising and the fuse holds.'],
    heat: ['After a brief pause, does it start fresh?', 'No. Heat left in the neck adds to the new heating, so the fuse melts sooner. Repeated overloads shorten how long it can hold.'],
    blown: ['Is replacing the blown fuse enough?', 'No. A melted fuse cannot be reset. Fix the cause of the overcurrent first, then fit one of the same rating.'],
    short: ['Why does a short blow it within milliseconds?', 'The current is several times the rating. The heat has no time to reach the blades, so the narrow neck melts first.']}
  }
 }, (ctx, t, ui, phys) => {
  const say = teller(ui), p = window.EV_SVG_KIT.uid('pl16_'), GX = 50, GW = 296, GY = 12, GH = 146, RATES = [30, 50, 80], I0 = 30, I1 = 500;
  const X = a => GX + GW * clamp(log10(a / I0) / log10(I1 / I0), 0, 1), Y = s => GY + GH * (1 - clamp((log10(s) + 3) / 5, 0, 1));
  let amp = 75, rating = 50, on = true, blown = false, q = 0, el = 0, arc = 0, warm = 0, txtAt = 0, state = '';
  const melt = (a = amp, r = rating) => lim(phys.fuseTrip({currentA: a, fuseRating: r, breakerRating: 63, preHeat: 0}).fuseTimeS);
  const curve = r => {
   let d = '';
   for (let a = r * 1.101; a <= I1 * 1.001; a *= 1.018) { const s = melt(a, r); if (s <= 100) d += (d ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Y(s).toFixed(1); }
   return d;
  };
  const xt = [30, 50, 100, 200, 500], yt = [[.001, '1 ms'], [.01, '10 ms'], [.1, '0.1 s'], [1, '1 s'], [10, '10 s'], [100, '100 s']];
  const BODY = 232;
  const R = draw(ctx, p, t.aria,
   bx(GX, GY, GW, GH, {f: 'well'}) + bx(GX, GY, GW, GH, {f: 'url(#' + p + 'Grid)', c: 'ln'}) +
   yt.map(([s, l], i) => ln('M' + GX + ' ' + Y(s) + 'h' + GW, 'ln', 1) + tx(GX - 5, Y(s) + (i === 5 ? 9 : 4), l, {t: 'end', c: 'sub'})).join('') +
   xt.map((a, i) => ln('M' + X(a) + ' ' + GY + 'v' + GH, 'ln', 1) + tx(X(a), GY + GH + 15, a + (i === 4 ? ' A' : ''), {c: 'sub', t: i === 4 ? 'end' : i ? 'middle' : 'start'})).join('') +
   fl('', tint('warn'), {r: 'zone'}) + RATES.map(r => ln(curve(r), 'sub', 1.6, {r: 'c' + r})).join('') +
   ln('', 'warn', 2, {r: 'stem', s: 'stroke-dasharray:3 4;'}) + ln('', 'warn', 3.4, {r: 'rise'}) + ci(0, 0, 6, {r: 'pt', f: 'card', c: 'warn', w: 3}) + tx(0, 0, '', {r: 'pl', b: 600, s: 'paint-order:stroke;stroke:var(--well);stroke-width:4px;stroke-linejoin:round;'}) +
   // fuse link: two blades, one narrow neck, clear housing
   fl('M12 214H116V250H12Q8 250 8 246V218Q8 214 12 214Z', 'card2', {c: 'wire'}) + fl('M348 214H244V250H348Q352 250 352 246V218Q352 214 348 214Z', 'card2', {c: 'wire'}) +
   [28, 308].map(x => bx(x, 223, 24, 18, {q: 9, f: 'stage', c: 'wire', w: 1})).join('') +
   bx(92, 184, 176, 96, {q: 6, f: 'card', c: 'wire', w: 1.2}) + [[100, 192], [260, 192], [100, 272], [260, 272]].map(([x, y]) => ci(x, y, 2.6, {f: 'card2', c: 'wire', w: 1})).join('') + bx(104, 200, 152, 64, {q: 4, f: 'well', c: 'ln'}) +
   fl('M104 217H138L166 226V238L138 247H104Z', 'fill', {c: 'sub', w: 1}) + fl('M256 217H222L194 226V238L222 247H256Z', 'fill', {c: 'sub', w: 1}) +
   gp(bx(166, 226, 28, 12, {f: 'fill', c: 'sub', w: 1}) + bx(180, 226.6, 0, 10.8, {r: 'hot', f: 'warn'}), {r: 'neckG'}) +
   gp([[166, BODY, 4.5], [194, BODY, 4.5], [174, 256, 2.6], [184, 259, 2], [190, 254, 1.6]].map(([x, y, q]) => ci(x, y, q, {f: 'fill', c: 'sub', w: 1})).join(''), {r: 'drops', s: HIDE}) +
   gp(ln('', 'warn', 1.6, {r: 'bolt'}), {r: 'arc', s: HIDE}) +
   dots('flow', 'M60 ' + BODY + 'H300', 'ink', 4) +
   tx(180, 196, '', {r: 'stamp', b: 600}) + tx(180, 276, '', {r: 'stat', c: 'sub'}));

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  protectionNote(ctx);
  const slider = ui.slider(ctx.side, {id: 'plAmp', label: t.amp, min: 30, max: 500, step: 5, value: amp, fmt: v => v + ' A', onInput: v => { amp = +v; refresh(); }, actionBtn: {text: t.stop, onClick: act}});
  ui.seg(ctx.side, {label: t.rate, options: RATES.map(v => ({v, text: v + ' A'})), value: rating, onChange: v => { rating = +v; renew(); }});
  const rows = () => RATES.map(r => { const s = melt(amp, r); return {label: r + ' A', desc: t.desc(fx(amp / r)), val: Number.isFinite(s) ? dur(s) : t.never, active: r === rating, tone: Number.isFinite(s) ? s < .1 ? 'danger' : 'warn' : 'good'}; });
  const table = ui.compare(ctx.side, t.cap(amp), rows());
  const tip = ui.insight(ctx.side, ...t.tip.heat);
  ui.clips(ctx.side, [{key: 'fuse_melt', cap: ctx.ko ? '퓨즈 용단 (느린 화면)' : 'Fuse melting, slowed down'}, {key: 'fault_fuse', cap: ctx.ko ? '부하측 단락' : 'Load-side short'}]);
  cta(ctx, D16, () => ({fuseRating: rating}));
  const flow = stream(R.flow, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function act() {
   if (blown) { renew(); return; }
   on = !on;
   el = 0;
   refresh();
  }
  function renew() { blown = false; q = 0; el = 0; arc = 0; on = true; refresh(); }
  function refresh() {
   const c = RATES.map(curve)[RATES.indexOf(rating)];
   for (const r of RATES) { pen(R['c' + r], r === rating ? 'ink' : 'sub'); C(R['c' + r], 'stroke-width', r === rating ? '2.2' : '1.1'); C(R['c' + r], 'opacity', r === rating ? '1' : '.5'); }
   A(R.zone, 'd', c + 'V' + GY + 'H' + X(rating * 1.101).toFixed(1) + 'Z');
   W(R.stamp, rating + ' A');
   if (table.caption) table.caption(t.cap(amp));
   table.update(rows());
   if (slider.btn) { slider.btn.textContent = blown ? t.swap : on ? t.stop : t.go; slider.btn.classList.toggle('hot', blown || !on); }
   txtAt = 0;
   loop.wake();
  }
  function frame(dt, now) {
   dt = clamp(num(dt, .016), 0, .1);
   const calm = ctx.still(), tm = melt(), over = Number.isFinite(tm), flowing = on && !blown;
   // Anything faster than 0.9 s is stretched so the melt stays visible; the times shown are the real ones.
   const slow = over && tm < .9 ? tm / .9 : 1;
   if (flowing) {
    const h = dt * slow;
    el += h;
    q = over ? q + h / tm : q * Math.exp(-h / 7);
    if (q >= 1) { q = 1; blown = true; arc = calm ? 0 : .55; refresh(); }
   } else if (!blown) q *= Math.exp(-dt / 7);
   const base = flowing && !blown ? Math.min(.22, (amp / rating) ** 2 * .14) : 0;
   warm = calm ? (blown ? 0 : Math.max(q, base)) : ease(warm, blown ? 0 : Math.max(q, base), dt, blown ? 1.1 : .12);
   // Heat fills the neck from its centre outwards.
   A(R.hot, 'x', (180 - 14 * warm).toFixed(1));
   A(R.hot, 'width', (28 * warm).toFixed(1));
   A(R.neckG, 'transform', 'translate(0 ' + (q > .8 && !blown ? (q - .8) * 9 : 0).toFixed(1) + ')');
   show(R.neckG, !blown);
   show(R.drops, blown);
   arc = Math.max(0, arc - dt);
   show(R.arc, arc > 0);
   if (arc > 0) A(R.bolt, 'd', 'M166 232L' + [172, 178, 184, 190].map(x => x + ' ' + (232 + (Math.random() - .5) * 20).toFixed(1)).join('L') + 'L194 232');
   flow(flowing ? Math.min(60, amp / 6) : 0, dt);
   // Marker climbs with the heat already stored, so it meets the curve exactly when the neck melts.
   const s = over ? Math.max(.001, q * tm) : Math.max(.001, Math.min(100, el)), x = X(amp), y = Y(s), top = over ? Y(tm) : GY;
   A(R.stem, 'd', 'M' + x.toFixed(1) + ' ' + (GY + GH) + 'V' + top.toFixed(1));
   A(R.rise, 'd', 'M' + x.toFixed(1) + ' ' + (GY + GH) + 'V' + y.toFixed(1));
   A(R.pt, 'cx', x.toFixed(1));
   A(R.pt, 'cy', y.toFixed(1));
   const tone = blown ? 'danger' : over ? 'warn' : 'good';
   for (const k of ['stem', 'rise', 'pt']) pen(R[k], tone);
   const right = x > 290;
   A(R.pl, 'x', (x + (right ? -12 : 12)).toFixed(1));
   A(R.pl, 'y', clamp(y - 8, GY + 14, GY + GH - 8).toFixed(1));
   C(R.pl, 'text-anchor', right ? 'end' : 'start');
   const cur = blown ? 'blown' : flowing ? over ? 'heat' : 'hold' : q > .02 ? 'cool' : 'idle';
   if (cur !== state || !txtAt || now - txtAt > 90) {
    txtAt = now;
    if (cur !== state) { state = cur; tip.set(...t.tip[blown ? tm < .003 ? 'short' : 'blown' : over ? tm < .003 ? 'short' : 'heat' : 'hold']); }
    const line = t.say[cur];
    say(typeof line === 'function' ? line(fx(amp / rating), dur(tm)) : line, {hold: 'good', heat: 'warn', blown: 'danger'}[cur]);
    W(R.pl, over && !blown ? (ctx.ko ? '열 등가 ' + dur(s) : 'tₑq ' + dur(s)) : '');
    W(R.stat, flowing && slow < 1 ? t.slow : '');
    kpi.set(0, fx(amp / rating) + '×');
    kpi.set(1, over ? dur(tm) : t.never);
    kpi.set(2, Math.round(q * 100) + '%');
    kpi.set(3, t[cur], cur === 'blown' ? 'danger' : cur === 'heat' ? 'warn' : cur === 'hold' ? 'good' : '');
   }
   return flowing || arc > 0 || warm > .01 || (!blown && q > .004);
  }
  refresh();
  return () => loop.stop();
 });

 // ==================== 17. Circuit breaker: thermal strip and magnetic plunger ====================
 const D17 = {
  id: 'mcb-trip', group: 3, order: 17, thumb: 'Circuit breaker', view: 'A',
  tag: {ko: '차단 실험', en: 'Trip Test'},
  title: {ko: '퓨즈가 있는데 왜 차단기를 따로 또 두었을까?', en: 'There is a fuse. Why add a breaker too?'},
  sub: {ko: '배선용 차단기(MCB) · 과부하·단락 보호 협조', en: 'MCB · Overload and short-circuit coordination'}
 };
 lab(D17, {
  ko: {
   aria: '차단기 내부 단면, 전원 회로, 퓨즈와 차단기의 차단 시간 비교',
   hook: '차단기 안에는 차단 장치가 두 개 있다. 과부하에는 바이메탈이 천천히 휘고 단락에는 전자석이 9 ms 만에 당긴다.',
   coil: '전자석', bi: '바이메탈', brk: '차단기', fuse: '퓨즈', load: '부하', up: '전원측', down: '부하측',
   sit: '상황', sOpt: ['과부하', '부하측 단락', '전원측 단락'], amp: '과부하 전류', test: '다시 시험', brkR: '차단기 정격', fuseR: '퓨즈 정격',
   kpi: ['회로 전류', '차단기', '퓨즈', '먼저 차단'], never: '동작 안 함', none: '없음', bypass: '전류 없음',
   mode: {safe: '정상 통전', thermal: '열동식', magnetic: '전자식'},
   cap: '전류를 끊는 데 걸리는 시간', desc: {brk: {safe: '정격의 1.1배 이하', thermal: '바이메탈이 휘는 시간', magnetic: '전자석이 당기는 시간'}, fuse: '목이 녹는 시간', byp: '단락 전류가 지나지 않음'},
   say: {fuse: (a, s) => a + '에서는 퓨즈가 ' + s + ' 만에 먼저 끊어진다.', mcb: (a, s) => a + '에서는 차단기가 ' + s + ' 만에 먼저 내려간다.', up: (a, s) => a + '가 퓨즈를 거치지 않아 차단기가 ' + s + ' 만에 끊는다.', none: a => a + '는 두 장치 모두 버티는 전류다.'},
   tip: {fuse: ['퓨즈가 끊겼는데 PLC는 왜 켜져 있을까?', '퓨즈가 먼저 끊겨 문제가 난 쪽만 분리됐다. 차단기는 그대로라서 24 V 제어 전원이 살아 있다.'],
    mcb: ['차단기가 내려가면 어디까지 꺼질까?', '보드 전체가 꺼진다. 원인을 없앤 뒤 손잡이를 올리면 다시 쓸 수 있다.'],
    up: ['퓨즈 앞에서 단락이 나면 무엇이 끊을까?', '차단기만 끊을 수 있다. 단락 전류가 퓨즈에 닿기 전에 새어 나간다.'],
    none: ['전류가 흐르는데 왜 둘 다 가만히 있을까?', '퓨즈와 차단기 모두 정격의 1.1배를 넘어야 동작한다. 전류를 더 올려 본다.']}
  },
  en: {
   aria: 'Breaker cutaway, supply circuit, and a race between fuse and breaker',
   hook: 'A breaker holds two trip devices. A bimetal strip bends slowly on overload, while an electromagnet snaps in 9 ms on a short.',
   coil: 'Solenoid', bi: 'Bimetal', brk: 'Breaker', fuse: 'Fuse', load: 'Load', up: 'Supply side', down: 'Load side',
   sit: 'Situation', sOpt: ['Overload', 'Load-side short', 'Supply-side short'], amp: 'Overload current', test: 'Test again', brkR: 'Breaker rating', fuseR: 'Fuse rating',
   kpi: ['Current', 'Breaker', 'Fuse', 'Clears first'], never: 'No trip', none: 'Neither', bypass: 'No current',
   mode: {safe: 'Normal', thermal: 'Thermal', magnetic: 'Magnetic'},
   cap: 'Time to clear in this situation', desc: {brk: {safe: 'Within 1.1× its rating', thermal: 'Time for the strip to bend', magnetic: 'Time for the magnet to pull'}, fuse: 'Time for the neck to melt', byp: 'Fault current bypasses it'},
   say: {fuse: (a, s) => 'At ' + a + ' the fuse clears first, in ' + s + '.', mcb: (a, s) => 'At ' + a + ' the breaker trips first, in ' + s + '.', up: (a, s) => a + ' skips the fuse. The breaker cuts it in ' + s + '.', none: a => 'Both devices can carry ' + a + '.'},
   tip: {fuse: ['The fuse blew. Why is the PLC still on?', 'The fuse cleared first and isolated only the faulted branch. The breaker stayed on, so the 24 V control supply is still live.'],
    mcb: ['How much goes off when the breaker trips?', 'The whole board: main and control power are both lost. Remove the cause, then reset the breaker.'],
    up: ['What clears a short ahead of the fuse?', 'Only the breaker. The fault current leaves the circuit before it ever passes through the fuse.'],
    none: ['Current is flowing. Why does neither device act?', 'Both the fuse and the breaker operate only above 1.1× their rating. Raise the current further.']}
  }
 }, (ctx, t, ui, phys) => {
  const say = teller(ui), p = window.EV_SVG_KIT.uid('pl17_'), TX = 68, TW = 254, RUN = 1.7;
  let sit = 1, amp = 100, brk = 63, fuse = 50, k = 1, r = null, bend = 0, slam = 0, open = 0, arc = 0, melted = 0;
  const pos = s => TX + TW * clamp((log10(s) + 3) / 5, 0, 1);   // 1 ms to 100 s
  const plates = bx(46, 82, 52, 46, {q: 2, c: 'wire', w: 1}) + [52, 62, 72, 82, 92].map(x => bx(x - 1.2, 86, 2.4, 38, {f: 'fill', c: 'sub', w: .8})).join('');
  const R = draw(ctx, p, t.aria,
   // ---- breaker cutaway ----
   bx(8, 6, 186, 178, {q: 6, f: 'well', c: 'wire', w: 1.2}) +
   ln('M28 6V48H46M104 60H112V73', 'wire', 1.6) +
   // the plunger runs through the solenoid turns
   bx(46, 36, 58, 26, {q: 2, f: 'card', c: 'wire', w: 1}) + gp(bx(60, 45, 70, 8, {q: 1.5, f: 'fill', c: 'ink', w: 1}), {r: 'plunger'}) +
   [0, 1, 2, 3, 4, 5, 6].map(i => bx(50 + i * 7.3, 32, 5.8, 34, {q: 2.9, f: 'card2', c: 'sub', w: 1})).join('') + bx(46, 30, 58, 38, {q: 4, r: 'coilOn', c: 'warn', w: 1.6, s: 'opacity:0;'}) +
   tx(75, 25, t.coil, {c: 'sub'}) +
   gp(bx(139.5, 34, 5, 70, {q: 2, f: 'fill', c: 'ink', w: 1}) + ci(142, 70, 4.5, {f: 'card', c: 'ink', w: 2}), {r: 'latch'}) +
   plates + bx(106, 73, 12, 5, {q: 1, f: 'fill', c: 'ink', w: 1}) + gp(bx(109.5, 83, 5, 55, {q: 2, f: 'fill', c: 'ink', w: 1}) + bx(107, 78.5, 10, 5, {q: 1, f: 'fill', c: 'ink', w: 1}), {r: 'arm'}) + ci(112, 138, 5, {f: 'card', c: 'ink', w: 2}) +
   gp(ln('', 'warn', 1.6, {r: 'bolt'}), {r: 'arc', s: HIDE}) +
   ln('M112 143C112 160 132 166 152 166', 'sub', 1.6, {s: 'stroke-dasharray:3 2;'}) + bx(150, 160, 28, 12, {q: 2, f: 'fill', c: 'wire'}) + ln('M170 172V184', 'wire', 3.4) +
   ln('', 'sub', 4, {r: 'bi1', raw: 1, s: 'stroke-linecap:butt;'}) + ln('', 'fill', 4, {r: 'bi2', raw: 1, s: 'stroke-linecap:butt;'}) + tx(126, 178, t.bi, {c: 'sub', t: 'end'}) +
   gp(bx(186, 60, 20, 13, {q: 2, f: 'fill', c: 'ink', w: 1}), {r: 'handle'}) +
   // ---- where each device sits ----
   ln('M236 18V170', 'wire', 2.4, {raw:1}) + dots('flow', 'M236 14V170', 'ink', 4.6) + ci(236, 14, 4, {f: 'card', c: 'ink', w: 2}) + tx(248, 18, '48 V', {t: 'start', b: 600}) +
   bx(225, 34, 22, 26, {q: 4, f: 'card', c: 'ink', w: 1.6}) + ln('M236 38V56', 'ink', 2.6, {r: 'mB'}) + tx(254, 51, '', {r: 'lB', t: 'start', b: 600}) +
   ln('M236 78H330V86', 'danger', 2.4, {r: 'fU'}) + fl('M322 86H338L330 97Z', 'danger', {r: 'fU2'}) + tx(286, 73, t.up, {r: 'tU', c: 'danger'}) +
   bx(228, 98, 16, 28, {q: 4, f: 'card', c: 'ink', w: 1.6}) + ln('M236 100V124', 'ink', 1.6, {r: 'mF'}) + ln('M232 108L240 116M240 108L232 116', 'danger', 2.2, {r: 'xF', s: HIDE}) + tx(254, 116, '', {r: 'lF', t: 'start', b: 600}) +
   ln('M236 142H330V150', 'danger', 2.4, {r: 'fD'}) + fl('M322 150H338L330 161Z', 'danger', {r: 'fD2'}) + tx(286, 137, t.down, {r: 'tD', c: 'danger'}) +
   bx(222, 158, 28, 18, {q: 4, f: 'fill', c: 'wire'}) + tx(256, 172, t.load, {t: 'start', c: 'sub'}) +
   // ---- race on a logarithmic clock ----
   bx(8, 190, 344, 92, {q: 8, f: 'well', c: 'ln'}) + [.001, .01, .1, 1, 10, 100].map((s, i) => ln('M' + pos(s) + ' 198V262', 'ln2', 1) + tx(pos(s), 276, ['1 ms', '10 ms', '0.1 s', '1 s', '10 s', '100 s'][i], {c: 'sub'})).join('') +
   [['B', 214, t.brk], ['F', 246, t.fuse]].map(([n, y, s]) => tx(16, y + 4, s, {t: 'start', b: 600}) + bx(TX, y - 7, TW, 14, {q: 3, f: 'card2'}) + bx(TX, y - 7, 0, 14, {r: 'b' + n, q: 3, f: 'wire'}) + ln('M0 ' + (y - 11) + 'v22', 'ink', 3, {r: 'g' + n})).join(''));

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  ui.seg(ctx.side, {label: t.sit, options: t.sOpt.map((text, v) => ({v, text})), value: sit, onChange: v => { sit = +v; start(); }});
  const slider = ui.slider(ctx.side, {id: 'plOver', label: t.amp, min: 40, max: 300, step: 5, value: amp, fmt: v => v + ' A', onInput: v => { amp = +v; sit = 0; start(); }, actionBtn: {text: t.test, onClick: () => start()}});
  const segs = ui.row(ctx.side, 'plSegs');
  ui.seg(segs, {label: t.brkR, options: [20, 40, 63].map(v => ({v, text: v + ' A'})), value: brk, onChange: v => { brk = +v; start(); }});
  ui.seg(segs, {label: t.fuseR, options: [30, 50, 80].map(v => ({v, text: v + ' A'})), value: fuse, onChange: v => { fuse = +v; start(); }});
  // Cold-start predictions share the exact trip calculation used by the race above.
  const chart = document.createElement('div');
  chart.className = 'evCharacteristic';
  const gx = a => 46 + 292 * Math.log(a / 20) / Math.log(30);
  const gy = s => 111 - 18 * (3 + log10(clamp(s, .001, 100)));
  const title = ctx.ko ? '전류와 차단 시간' : 'Current vs. clearing time';
  chart.innerHTML = '<svg class="plSvg" viewBox="0 0 360 136" role="img" aria-label="'+title+'">' +
   tx(110, 13, '━ '+t.brk, {c:'info'}) + tx(247, 13, '┄ '+t.fuse, {c:'warn'}) +
   [100,1,.01,.001].map(s=>ln('M46 '+gy(s)+'H338','ln2',1)+tx(41,gy(s)+4,s>=1?s+' s':s*1000+' ms',{t:'end',c:'sub'})).join('') +
   [20,50,100,200,600].map(a=>ln('M'+gx(a)+' 21V111','ln2',1)+tx(gx(a),129,a+' A',{c:'sub'})).join('') +
   ln('','sub',1,{r:'probe',s:'stroke-dasharray:2 3;'}) +
   ['mcb','fuse'].map((key,i)=>ln('',i?'warn':'info',1.5,{r:key,s:i?'stroke-dasharray:5 3;':''})+
    ci(0,0,i?3:5,{r:key+'Point',f:i?'warn':'card',c:i?'warn':'info',w:1.5})).join('')+'</svg>';
  ctx.side.append(chart);
  protectionNote(ctx);
  const plot = Object.fromEntries([...chart.querySelectorAll('[data-r]')].map(n=>[n.dataset.r,n]));
  function plotTrip(q,current) {
   const x=gx(current).toFixed(2);
   A(plot.probe,'d','M'+x+' 21V111');
   const point=phys.fuseTrip({...q,currentA:current});
   for(const key of ['mcb','fuse']){
    const field=key+'TimeS', time=point[field], marker=plot[key+'Point'];
    let path='';
    const samples=Array.from({length:151},(_,i)=>20*30**(i/150));
    if(key==='mcb') samples.push(brk*5-.001,brk*5);
    for(const a of samples.sort((a,b)=>a-b)){
     const seconds=phys.fuseTrip({...q,currentA:a})[field];
     if(seconds!==null)path+=(path?'L':'M')+gx(a).toFixed(2)+' '+gy(seconds).toFixed(2);
    }
    A(plot[key],'d',path);
    show(marker,time!==null);
    if(time!==null){A(marker,'cx',x);A(marker,'cy',gy(time).toFixed(2));}
   }
  }
  const table = ui.compare(ctx.side, t.cap, [{label: t.brk, desc: '', val: '', active: false, tone: ''}, {label: t.fuse, desc: '', val: '', active: false, tone: ''}]);
  const tip = ui.insight(ctx.side, ...t.tip.none);
  ui.clips(ctx.side, [{key: 'fault_fuse', cap: t.sOpt[1]}, {key: 'fault_tb2', cap: t.sOpt[2]}]);
  cta(ctx, D17, () => ({breakerRating: brk, fuseRating: fuse}));
  const flow = stream(R.flow, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function start() {
   const q = {breakerRating: brk, fuseRating: fuse, faultLoc: sit === 2 ? 'upstream' : 'downstream', batteryV: 48};
   if (!sit) q.currentA = amp;
   const m = phys.mcbTrip(q);
   const tB = lim(m.mcbTimeS), tF = sit === 2 ? Infinity : lim(m.fuseTimeS), end = Math.min(tB, tF);
   r = {a: sit ? m.shortA : amp, tB, tF, end, mode: m.tripMode, win: end === Infinity ? 'none' : tF < tB ? 'fuse' : 'mcb'};
   plotTrip(q,r.a);
   k = ctx.still() ? 1 : 0;
   bend = slam = open = arc = melted = 0;
   for (const [n, s] of [['B', tB], ['F', tF]]) { show(R['g' + n], s < Infinity); A(R['g' + n], 'transform', 'translate(' + pos(Math.min(100, s)).toFixed(1) + ' 0)'); }
   const byp = sit === 2;
   W(R.lB, t.brk + ' ' + brk + ' A');
   W(R.lF, t.fuse + ' ' + fuse + ' A');
   for (const n of ['fU', 'fU2', 'tU']) show(R[n], sit === 2);
   for (const n of ['fD', 'fD2', 'tD']) show(R[n], sit === 1);
   A(R.flow, 'd', byp ? 'M236 14V78H330V86' : sit ? 'M236 14V142H330V150' : 'M236 14V158');
   kpi.set(0, int(r.a) + ' A');
   kpi.set(1, tB < Infinity ? dur(tB) : t.never);
   kpi.set(2, byp ? t.bypass : tF < Infinity ? dur(tF) : t.never);
   kpi.set(3, r.win === 'none' ? t.none : r.win === 'fuse' ? t.fuse : t.brk, r.win === 'none' ? 'good' : 'warn');
   table.update([{label: t.brk + ' · ' + t.mode[r.mode], desc: t.desc.brk[r.mode], val: tB < Infinity ? dur(tB) : t.never, active: r.win === 'mcb', tone: 'warn'},
    {label: t.fuse, desc: byp ? t.desc.byp : t.desc.fuse, val: tF < Infinity ? dur(tF) : t.never, active: r.win === 'fuse', tone: 'warn'}]);
   const why = byp && r.win === 'mcb' ? 'up' : r.win;
   tip.set(...t.tip[why]);
   say(t.say[why](int(r.a) + ' A', dur(r.end)), why === 'none' ? 'good' : why === 'fuse' ? '' : 'warn');
   loop.wake();
  }
  function frame(dt) {
   dt = clamp(num(dt, .016), 0, .1);
   const calm = ctx.still(), was = k;
   k = Math.min(1, k + dt / RUN);
   const done = k >= 1, cleared = done && r.win !== 'none', byMcb = cleared && r.win === 'mcb';
   if (done && was < 1 && byMcb && !calm) arc = .35;
   if (byMcb && calm) open = 1;
   // One clock drives both bars: whichever reaches its flag first has cleared the fault.
   const x = lerp(TX, r.end === Infinity ? TX + TW : pos(r.end), k);
   for (const [n, w] of [['B', 'mcb'], ['F', 'fuse']]) {
    const idle = n === 'F' && sit === 2;
    A(R['b' + n], 'width', idle ? '0' : (x - TX).toFixed(1));
    ink(R['b' + n], cleared && r.win === w ? 'warn' : 'wire');
    ink(R['t' + n], cleared && r.win === w ? 'warn' : 'ink');
   }
   // Thermal: heat share reached by the time the fault is cleared. Magnetic: plunger moves at the very end.
   const mag = r.mode === 'magnetic', share = r.tB === Infinity ? .12 : Math.min(1, r.end / r.tB);
   bend = mag ? 0 : k * share;
   const pull = mag && r.win === 'mcb' ? clamp((k - .82) / .18, 0, 1) : mag ? .25 * k : 0;
   slam = calm ? pull : ease(slam, pull, dt, .02);
   open = calm ? +byMcb : ease(open, byMcb ? 1 : 0, dt, .03);
   melted = !done || r.win !== 'fuse' ? 0 : 1;
   A(R.plunger, 'transform', 'translate(' + (slam * 8).toFixed(1) + ' 0)');
   C(R.coilOn, 'opacity', (mag && !cleared ? .35 + .65 * k : 0).toFixed(2));
   turn(R.latch, 13 * Math.max(slam > .9 ? 1 : 0, bend > .96 ? 1 : 0, open), 142, 70);
   turn(R.arm, -34 * open, 112, 138);
   turn(R.handle, 30 * open, 186, 72);
   const tip2 = 166 - bend * 22;
   for (const [n, o] of [['bi1', 0], ['bi2', 4]]) A(R[n], 'd', 'M' + (166 + o) + ' 160Q' + (166 + o) + ' 122 ' + (tip2 + o).toFixed(1) + ' 86');
   pen(R.bi1, bend > .15 ? 'warn' : 'sub');
   arc = Math.max(0, arc - dt);
   show(R.arc, arc > 0);
   if (arc > 0) A(R.bolt, 'd', bolt(98 + Math.random() * 4, 88 + Math.random() * 6, 1.4));
   turn(R.mB, open * 32, 236, 56);
   pen(R.mB, byMcb ? 'warn' : 'ink');
   show(R.mF, !melted);
   show(R.xF, !!melted);
   pen(R.flow, sit ? 'danger' : r.end < Infinity ? 'warn' : 'ink');
   const busy = flow(cleared ? 0 : Math.min(40, r.a / 8), dt);
   if (slider.btn) slider.btn.classList.toggle('hot', cleared);
   return !done || arc > 0 || busy || (!calm && r.win === 'none') || Math.abs(open - (byMcb ? 1 : 0)) > .01;
  }
  start();
  return () => loop.stop();
 });

 // ==================== 18. Short circuits and wire gauge ====================
 const D18 = {
  id: 'short-awg', group: 3, order: 18, thumb: 'Silicone power wire 10 AWG', view: 'A',
  tag: {ko: '단락 실험', en: 'Fault Test'},
  title: {ko: '단락(쇼트)이 나면 왜 불꽃이 튀고 굵은 전선이 필요할까?', en: 'Why does a short arc, and why must the wire be thick?'},
  sub: {ko: '단락 전류 · 옴의 법칙과 전선 굵기(AWG)', en: 'Fault current · Ohm’s law and wire gauge (AWG)'}
 };
 lab(D18, {
  ko: {
   aria: '단락 회로와 실제 비율로 그린 전선 단면',
   hook: '단락되면 부하가 빠지고 전선과 배터리의 작은 저항만 남는다. 48 V를 이 저항으로 나눈 큰 전류가 한꺼번에 흐르면서 닿은 자리가 녹아 불꽃이 튄다.',
   brk: '차단기', fuse: '퓨즈', loc: '단락 위치', lOpt: ['전원측', '부하측'], awg: '전선 굵기', len: '전선 길이', go: '단락시키기',
   kpi: ['단락 전류', '순간 전력', '차단 시간'], cut: ms => ms + ' ms 만에 차단', scale: '같은 비율로 그린 단면',
   cap: '끊어질 때까지 전선 온도 상승', desc: (a, r) => int(a) + ' A, 초당 ' + int(r) + ' °C',
   say: {ok: (a, s, d) => a + ' A가 ' + s + ' 동안 흘러 전선 온도가 ' + d + ' 오른다.', tiny: (a, s) => a + ' A가 ' + s + ' 만에 끊겨 전선은 거의 데워지지 않는다.', over: (a, s) => a + ' A가 ' + s + ' 동안 흘러 전선이 1,000 °C를 넘는다.', never: '차단 장치가 동작하지 않아 전선이 계속 뜨거워진다.'},
   tip: {10: ['굵은 전선은 왜 덜 뜨거워질까?', '단면적이 5.26 mm²라서 전류가 넓게 퍼져 흐른다. 차단될 때까지 온도가 거의 오르지 않는다.'],
    16: ['16 AWG로 바꾸면 왜 더 빨리 뜨거워질까?', '구리가 4분의 1로 줄어 데울 양이 적고 저항은 크다. 릴레이와 램프 같은 제어 전원에 쓴다.'],
    22: ['신호선으로 주전원을 이으면 어떻게 될까?', '피복이 녹는다. 선 저항 때문에 단락 전류가 줄어 차단이 늦어지고 그동안 얇은 구리에 열이 쌓인다.']}
  },
  en: {
   aria: 'Short-circuit loop and wire cross-sections drawn to scale',
   hook: 'A short bypasses the load, leaving only the small resistance of the wires and battery. A current of 48 V divided by that resistance flows at once, and the contact point melts and arcs.',
   brk: 'Breaker', fuse: 'Fuse', loc: 'Fault location', lOpt: ['Supply side', 'Load side'], awg: 'Wire gauge', len: 'Wire length', go: 'Make the short',
   kpi: ['Short current', 'Peak power', 'Clearing time'], cut: ms => 'Cleared in ' + ms + ' ms', scale: 'Cross-sections to scale',
   cap: 'Wire temperature rise until cleared', desc: (a, r) => int(a) + ' A, ' + int(r) + ' °C per second',
   say: {ok: (a, s, d) => a + ' A for ' + s + ' warms the wire by ' + d + '.', tiny: (a, s) => a + ' A is cut in ' + s + ', before the wire can warm.', over: (a, s) => a + ' A for ' + s + ' takes the wire past 1,000 °C.', never: 'Nothing trips, so the wire keeps getting hotter.'},
   tip: {10: ['Why does thick wire stay cooler?', '10 AWG has a 5.26 mm² conductor, so the current density is low. The wire barely warms before the fault is cleared.'],
    16: ['Why does 16 AWG heat up faster?', 'It has about a quarter as much copper to heat, and more resistance. The added resistance trims the fault current slightly, but the wire still heats faster. It suits control power such as relays and lamps.'],
    22: ['What if signal wire carries main power?', 'The insulation melts. The wire’s resistance lowers the fault current and delays clearing, and meanwhile heat builds up in the thin copper.']}
  }
 }, (ctx, t, ui, phys) => {
  const say = teller(ui), p = window.EV_SVG_KIT.uid('pl18_'), GAUGE = [10, 16, 22], MM = {10: 2.588, 16: 1.291, 22: .644}, PX = 25, CX = {10: 72, 16: 190, 22: 296}, CY = 200, RUN = 1.5;
  let loc = 0, awg = 10, len = 1.2, k = 1, live = false, r = null;
  const calc = g => phys.shortAwg({batteryV: 48, faultLoc: loc ? 'downstream' : 'upstream', awg: g, lengthM: len});
  const rise = s => num(s.tempRiseCPerS) * num(s.clearMs) / 1000;
  const deg = v => v > 1000 ? '> 1,000 °C' : '+' + (v < 10 ? fx(v) : int(v)) + ' °C';
  const hot = d => d < 5 ? 'wire' : d < 40 ? 'warn' : 'danger';   // same limits as the table
  // Stranded copper: concentric rings of equal strands.
  const core = g => {
   const rad = MM[g] * PX / 2, rings = g === 10 ? 3 : g === 16 ? 2 : 1, s = rad / (2 * rings + 1);
   let d = ci(CX[g], CY, s, {f: 'none'}).replace('/>', ' />'), all = [[0, 0]];
   for (let i = 1; i <= rings; i++) for (let j = 0; j < 6 * i; j++) { const a = Math.PI * 2 * j / (6 * i); all.push([Math.cos(a) * 2 * s * i, Math.sin(a) * 2 * s * i]); }
   d = all.map(q => '<circle cx="' + (CX[g] + q[0]).toFixed(2) + '" cy="' + (CY + q[1]).toFixed(2) + '" r="' + (s * 1.02).toFixed(2) + '"/>').join('');
   return ci(CX[g], CY, (rad + 7).toFixed(1), {f: 'card', c: 'wire', w: 1.2}) + ci(CX[g], CY, (rad + .6).toFixed(1), {f: 'well'}) + '<g data-r="cu' + g + '" style="fill:var(--wire);stroke:var(--well);stroke-width:.8">' + d + '</g>';
  };
  const FX = [172, 316];
  const path = i => 'M46 52V30H' + FX[i] + 'V104H46V82';
  const R = draw(ctx, p, t.aria,
   // loop: battery, breaker, fuse, fault
   ln('M46 52V30H316V52M46 82V104H316V82', 'wire', 2, {s: 'opacity:.5;'}) + ln('', 'fill', 7, {r: 'jack', raw: 1}) + ln('', 'wire', 5, {r: 'wireC', raw: 1}) + dots('flow', path(0), 'ink', 3.4) +
   bx(24, 52, 44, 30, {q: 4, f: 'card2', c: 'ink', w: 1.8}) + bx(38, 47, 16, 5, {q: 1, f: 'ink'}) + tx(46, 71, '48 V', {b: 600}) +
   bx(88, 18, 50, 24, {q: 4, f: 'card2', c: 'ink', w: 1.6, r: 'pB'}) + tx(113, 34, t.brk, {b: 600}) +
   bx(218, 18, 50, 24, {q: 4, f: 'card2', c: 'ink', w: 1.6, r: 'pF'}) + tx(243, 34, t.fuse, {b: 600}) +
   gp(ln('', 'danger', 1.6, {r: 'b1'}) + ln('', 'danger', 1.2, {r: 'b2'}), {r: 'arc', s: HIDE}) +
   gp(ln('M0 32V52M0 82V102', 'danger', 3) + ln('M-8 59L8 75M8 59L-8 75', 'danger', 3.4), {r: 'mark'}) +
   tx(180, 131, '', {r: 'ohm', z: 16, b: 600}) +
   // cross-sections share one scale
   ln('M12 146H348', 'ln2', 1) + bx(0, 152, 108, 130, {r: 'sel', q: 8, f: 'card2', c: 'ink', w: 1.6}) + GAUGE.map(core).join('') +
   GAUGE.map(g => tx(CX[g], 264, g + ' AWG', {b: 600})).join(''));

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  const segs = ui.row(ctx.side, 'plSegs');
  ui.seg(segs, {label: t.loc, options: t.lOpt.map((text, v) => ({v, text})), value: loc, onChange: v => { loc = +v; fire(); }});
  ui.seg(segs, {label: t.awg, options: GAUGE.map(v => ({v, text: String(v)})), value: awg, onChange: v => { awg = +v; fire(); }});
  const slider = ui.slider(ctx.side, {id: 'plLen', label: t.len, min: .3, max: 3, step: .1, value: len, fmt: v => (+v).toFixed(1) + ' m', onInput: v => { len = +v; k = 1; refresh(); }, actionBtn: {text: t.go, onClick: () => fire()}});
  const rows = () => GAUGE.map(g => { const s = calc(g), d = rise(s); return {label: g + ' AWG', desc: t.desc(s.shortA, s.tempRiseCPerS), val: deg(d), active: g === awg, tone: d < 5 ? 'good' : d < 40 ? 'warn' : 'danger'}; });
  const table = ui.compare(ctx.side, t.cap, rows());
  const tip = ui.insight(ctx.side, ...t.tip[awg]);
  ui.clips(ctx.side, [{key: 'fault_tb2', cap: ctx.ko ? '전원측 단락 아크' : 'Supply-side arc'}, {key: 'wiring_lug_clip', cap: ctx.ko ? '10 AWG 동력선 단자' : '10 AWG power wire terminals'}]);
  cta(ctx, D18, {});
  const flow = stream(R.flow, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function fire() { k = ctx.still() ? 1 : 0; refresh(); }
  function refresh() {
   r = calc(awg);
   const w = MM[awg] * 2.6, x = FX[loc], cut = r.clearMs == null ? '\u221e' : fx(r.clearMs);
   A(R.flow, 'd', path(loc));
   A(R.wireC, 'd', 'M46 52V30H' + x + 'M' + x + ' 104H46V82');
   A(R.jack, 'd', 'M46 52V30H' + x + 'M' + x + ' 104H46V82');
   C(R.wireC, 'stroke-width', w.toFixed(1));
   C(R.jack, 'stroke-width', (w + 3).toFixed(1));
   A(R.mark, 'transform', 'translate(' + x + ' 0)');
   A(R.arc, 'transform', 'translate(' + x + ' 0)');
   A(R.sel, 'x', CX[awg] - 54);
   W(R.ohm, '48 V ÷ ' + fx(r.rLoopOhm, 3) + ' Ω');
   kpi.set(0, int(r.shortA) + ' A', 'danger');
   kpi.set(1, fx(r.powerKw) + ' kW');
   kpi.set(2, cut + ' ms');
   table.update(rows());
   tip.set(...t.tip[awg]);
   const d = rise(r), hold = dur(num(r.clearMs) / 1000);
   say(r.clearMs == null ? t.say.never : d > 1000 || d < .1 ? t.say[d < 1 ? 'tiny' : 'over'](int(r.shortA), hold) : t.say.ok(int(r.shortA), hold, deg(d).slice(1)), r.clearMs == null || d >= 40 ? 'danger' : d < 5 ? 'good' : 'warn');
   loop.wake();
  }
  function frame(dt) {
   dt = clamp(num(dt, .016), 0, .1);
   const calm = ctx.still();
   k = Math.min(1, k + dt / RUN);
   live = k < 1;
   const peak = rise(r), now = peak * k;
   show(R.arc, live && !calm);
   show(R.mark, !live || calm);
   if (live && !calm) for (const [n, s] of [['b1', 13], ['b2', 20]]) {
    let d = 'M0 32';
    for (let y = 42; y < 100; y += 10) d += 'L' + ((Math.random() - .5) * s).toFixed(1) + ' ' + y;
    A(R[n], 'd', d + 'L0 102');
   }
   for (const g of GAUGE) {
    const s = g === awg ? r : calc(g), d = rise(s) * k;
    ink(R['cu' + g], hot(d));
   }
   pen(R.wireC, hot(now));
   const by = loc ? R.pF : R.pB;
   for (const el of [R.pB, R.pF]) pen(el, !live && el === by ? 'danger' : 'ink');
   if (slider.btn) slider.btn.classList.toggle('hot', !live);
   return flow(live ? 60 : 0, dt) || live;
  }
  fire();
  return () => loop.stop();
 });

 // ==================== 19. Contact resistance: crimped lugs against bare wire ====================
 const D19 = {
  id: 'contact-lug', group: 3, order: 19, thumb: 'XT90 connector pair', view: 'fuse',
  tag: {ko: '접점 실험', en: 'Contact Test'},
  title: {ko: '전선 끝에 왜 굳이 단자와 커넥터를 압착해서 꽂을까?', en: 'Why crimp lugs and connectors instead of bare wire?'},
  sub: {ko: '접촉 저항과 발열 · XT90·링·페룰 압착 단자', en: 'Contact resistance & I²R heating · XT90, ring lugs and ferrules'}
 };
 // Same numbers as physics.contactLug, used only when that calculator is missing.
 const CONTACT_MOHM = {xt90: .5, ring: 1, bare: 14, loose: 35};
 function contactLug(q) {
  const rContactMohm = CONTACT_MOHM[q.termType] * (q.oxidized ? 2.5 : 1), dropMv = q.currentA * rContactMohm, heatW = q.currentA * dropMv / 1000, steadyTempC = Math.min(250, 25 + heatW * 12);
  return {rContactMohm, dropMv, heatW, steadyTempC, status: steadyTempC >= 150 ? 'melt' : steadyTempC >= 80 ? 'hot' : steadyTempC >= 45 ? 'warm' : 'cool'};
 }
 lab(D19, {
  ko: {
   aria: '단자 연결부, 확대한 접촉면과 단자 온도',
   hook: '전선과 단자가 닿는 자리에는 작은 저항이 있다. 여기서 전류의 제곱에 비례하는 열이 나므로 넓고 단단하게 물려야 한다.',
   zoom: '접촉면 확대', zone: ['정상', '뜨거움', '과열'],
   type: '연결 방법', opt: ['XT90', '링 단자', '전선 직접 체결', '느슨한 체결'], ox: '접촉면', oxOpt: ['깨끗함', '산화·부식'], amp: '흐르는 전류',
   kpi: ['접촉 저항', '전압 강하', '접점 발열', '단자 온도'], cap: a => a + ' A가 흐를 때 접점 발열', desc: r => '접촉 저항 ' + r + ' mΩ',
   say: {cool: w => '접점의 열이 ' + w + '라서 단자가 거의 데워지지 않는다.', warm: (w, c) => '접점의 열 ' + w + '에 단자가 ' + c + '까지 데워진다.', hot: (w, c) => '접점의 열 ' + w + '에 단자가 ' + c + '까지 뜨거워진다.',
    melt: w => w + '가 좁은 접점에 몰려 단자가 과열된다.', ox: w => '산화막으로 저항이 2.5배가 되어 열이 ' + w + '로 늘었다.'},
   tip: {xt90: ['XT90 핀은 왜 갈라져 있을까?', '갈라진 핀이 스프링처럼 벌어져 소켓 안쪽을 여러 곳에서 누른다. 닿는 점이 많을수록 저항이 작아 덜 뜨겁다.'],
    ring: ['압착하면 무엇이 달라질까?', '가닥 사이 틈이 사라지고 구리와 단자가 한 덩어리로 붙는다. 링 단자는 나사로 조이고 얇은 연선은 페룰을 씌워 단자대에 꽂는다.'],
    bare: ['맨 전선을 나사로 누르면 왜 뜨거워질까?', '가닥이 옆으로 밀려나 제대로 눌린 몇 가닥에 전류가 몰린다. 그 자리부터 뜨거워진다.'],
    loose: ['느슨한 단자 한 곳이 왜 먼저 탈까?', '전류가 좁은 한 점으로 지나간다. 전류가 2배면 발열은 4배라서 모터가 힘을 쓸 때 온도가 빠르게 오른다.'],
    ox: ['구리가 산화하면 왜 더 뜨거워질까?', '산화막은 전기가 잘 통하지 않는다. 막이 덮인 점은 전류를 나르지 못해 남은 점에 열이 몰린다.']}
  },
  en: {
   aria: 'Wire terminal, magnified contact surface and terminal temperature',
   hook: 'Where a wire meets a terminal there is a small resistance. It heats with the square of the current, so the joint has to grip wide and tight.',
   zoom: 'Contact surface', zone: ['Normal', 'Hot', 'Overheated'],
   type: 'Connection', opt: ['XT90', 'Ring lug', 'Bare wire', 'Loose joint'], ox: 'Surface', oxOpt: ['Clean', 'Oxidized'], amp: 'Current',
   kpi: ['Resistance', 'Voltage drop', 'Contact heat', 'Temperature'], cap: a => 'Contact heat at ' + a + ' A', desc: r => 'Contact resistance ' + r + ' mΩ',
   say: {cool: w => 'Only ' + w + ' here. The terminal barely warms.', warm: (w, c) => w + ' at the contact warms the terminal to ' + c + '.', hot: (w, c) => w + ' at the contact heats the terminal to ' + c + '.',
    melt: w => w + ' in a tiny contact overheats the terminal.', ox: w => 'Oxide makes 2.5× the resistance and ' + w + ' of heat.'},
   tip: {xt90: ['Why is the XT90 pin split?', 'Even smooth metal touches only at its high spots. The split pin springs outward and presses the socket wall in many places, so more points carry current and less heat is produced.'],
    ring: ['What does crimping change?', 'It closes the gaps between strands and joins the copper and terminal into one solid piece. A ring lug is then screwed down, and thin stranded wire gets a ferrule before it enters a terminal block.'],
    bare: ['Why does bare wire under a screw run hot?', 'Under a screw, bare strands slide sideways. Current crowds into the few that stay clamped, and heating starts there.'],
    loose: ['Why does a loose terminal burn first?', 'All the current passes through one small spot. Twice the current makes four times the heat, so the temperature climbs fastest when the motor works hard.'],
    ox: ['Why does oxidized copper run hotter?', 'Copper oxide conducts poorly. Covered points carry no current, so the heat concentrates in the ones that remain.']}
  }
 }, (ctx, t, ui, phys) => {
  const p = window.EV_SVG_KIT.uid('pl19_'), SPOT = [0, 1, 2, 3, 4, 5, 6, 7], TYPE = ['xt90', 'ring', 'bare', 'loose'], TOUCH = [8, 6, 2, 1], ORDER = [3, 6, 1, 4, 0, 7, 2, 5];
  const model = phys.contactLug || contactLug, say = teller(ui), SX = i => 201 + i * 19.4, X = c => 20 + 320 * clamp((c - 25) / 225, 0, 1);
  let type = 0, ox = 0, amp = 30, r = null, temp = 25, spots = [];
  const calc = i => model({currentA: amp, termType: TYPE[i], oxidized: !!ox});
  const watt = w => (w < 10 ? fx(w, 2) : w < 100 ? fx(w) : int(w)) + '\u00a0W';
  const deg = c => (c >= 249.5 ? '> 250' : int(c)) + '\u00a0°C';
  const mohm = v => String(+fx(v, 2));
  const pad = bx(104, 56, 60, 64, {q: 3, f: 'card2', c: 'sub', w: 1}) + bx(164, 80, 12, 16, {f: 'card2', c: 'sub', w: 1});
  const screw = (x, y, k) => ci(x, y, 11 * k, {f: 'card', c: 'ink', w: 1}) + ln('M' + (x - 6) + ' ' + y + 'H' + (x + 6) + 'M' + x + ' ' + (y - 6) + 'V' + (y + 6), 'ink', 1.2);
  const lug = fl('M62 77H92L110 80A19 19 0 1 1 110 96L92 99H62Z', 'fill', {c: 'ink', w: 1}) + ln('M70 77.5V98.5M77 77.5V98.5M84 77.5V98.5', 'ink', .9) + ln('M92 83h5M92 88h7M92 93h5', 'ink', 1.2);   // crimp marks and strand ends
  const R = draw(ctx, p, t.aria,
   // the joint itself; wire end and contact position never move between types
   bx(8, 8, 168, 164, {q: 8, f: 'well', c: 'ln'}) +
   gp(gp(bx(82, 60, 86, 56, {q: 5, f: 'card', c: 'wire', w: 1}) + bx(62, 76, 36, 24, {q: 3, f: 'card2', c: 'sub', w: 1}) + ln('M62 82h12M62 88h14M62 94h12', 'sub', 1.2) + bx(106, 73, 70, 30, {q: 2, f: 'card2', c: 'sub', w: 1}) + bx(98, 79, 58, 18, {q: 8, f: 'fill', c: 'ink', w: 1}) + ln('M112 85H150M112 91H150', 'ink', 1), {r: 'k0'}) +
   gp(pad + lug + screw(128, 88, 1), {r: 'k1', s: HIDE}) +
   gp(pad + ln('M60 81C88 78 104 62 134 66M60 84C90 82 110 74 150 78M60 87C96 87 116 86 156 90M60 90C92 92 110 104 148 106M60 93C86 98 100 114 126 113', 'sub', 1.6) + screw(128, 88, 1), {r: 'k2', s: HIDE}) +
   gp(pad + gp(lug + ci(128, 88, 13, {f: 'well', c: 'ink', w: 1}), {a: 'transform="rotate(-9 62 88)"'}) + screw(131, 86, .82) + ln('M150 62A34 34 0 0 1 160 76M156 56A42 42 0 0 1 168 72', 'warn', 1.4), {r: 'k3', s: HIDE}) +
   ln('M50 80H62M50 84H62M50 88H62M50 92H62M50 96H62', 'sub', 1.4) + bx(36, 74, 16, 27, {f: 'fill', c: 'wire', w: 1}) + dots('fw', 'M37 88H174', 'ink', 3.2), {a: 'transform="translate(8 88) scale(1.2) translate(-36 -88)"'}) +
   ci(118, 88, 30, {c: 'ink', w: 1, s: 'stroke-dasharray:3 3;'}) + ln('M134 62.6L186 32M134 113.4L186 164', 'sub', 1, {s: 'stroke-dasharray:3 3;'}) +
   // magnified contact: rough faces meet only at their high spots
   bx(186, 8, 166, 164, {q: 8, f: 'well', c: 'ln'}) + tx(269, 24, t.zoom, {c: 'sub'}) + fl('', 'card2', {r: 'top', c: 'sub', w: 1}) + fl('', 'card2', {r: 'bot', c: 'sub', w: 1}) + ln('', 'sub', 3.2, {r: 'film', raw: 1, s: HIDE}) +
   ln('', 'wire', 1, {r: 'lines'}) + dots('fc', '', 'ink', 2.8) + SPOT.map(i => ci(SX(i), 96, 5, {r: 's' + i, f: 'ink', c: 'well', w: 1})).join('') +
   // heat and temperature on a fixed scale
   bx(8, 180, 344, 100, {q: 8, f: 'well', c: 'ln'}) + tx(20, 203, '', {r: 'eq', t: 'start', z: 16, b: 600}) +
   bx(20, 214, 320, 12, {q: 3, f: 'card2'}) + bx(20, 214, 0, 12, {r: 'bar', q: 3, f: 'good'}) +
   [[25, 80], [80, 150], [150, 250]].map(([a, b], i) => ln('M' + (X(a) + 1) + ' 231H' + (X(b) - 1), 'wire', 2, {r: 'q' + i, s: 'stroke-linecap:butt;'}) + tx((X(a) + X(b)) / 2, 268, t.zone[i], {r: 'z' + i, c: 'sub'})).join('') +
   [25, 80, 150, 250].map((c, i) => tx(X(c), 248, c + (i === 3 ? ' °C' : ''), {c: 'sub', t: i === 3 ? 'end' : i ? 'middle' : 'start'})).join(''));

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  ui.slider(ctx.side, {id: 'plLug', label: t.amp, min: 5, max: 60, step: 1, value: amp, fmt: v => v + ' A', onInput: v => { amp = +v; sync(); }});
  ui.seg(ctx.side, {label: t.type, options: t.opt.map((text, v) => ({v, text})), value: type, onChange: v => { type = +v; sync(); }});
  ui.seg(ctx.side, {label: t.ox, options: t.oxOpt.map((text, v) => ({v, text})), value: ox, onChange: v => { ox = +v; sync(); }});
  const TONE = {cool: 'good', warm: 'warn', hot: 'warn', melt: 'danger'};
  const rows = () => TYPE.map((_, i) => { const s = calc(i); return {label: t.opt[i], desc: t.desc(mohm(s.rContactMohm)), val: watt(s.heatW), active: i === type, tone: TONE[s.status]}; });
  const table = ui.compare(ctx.side, t.cap(amp), rows());
  const tip = ui.insight(ctx.side, ...t.tip.xt90);
  ui.clips(ctx.side, [{key: 'wiring_lug_clip', cap: ctx.ko ? '링 단자 분리와 체결' : 'Removing and refitting a ring lug'}, {key: 'fault_tb2', cap: ctx.ko ? '단자대 아크' : 'Arc at a terminal block'}]);
  cta(ctx, D19, {});
  const fw = stream(R.fw, ctx.still), fc = stream(R.fc, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function sync() {
   r = calc(type);
   for (let i = 0; i < 4; i++) show(R['k' + i], i === type);
   // Fewer touching points as the contact resistance goes up.
   spots = ORDER.slice(0, Math.max(1, Math.round(TOUCH[type] / (ox ? 2.5 : 1))));
   const on = i => spots.includes(i), near = i => spots.reduce((a, b) => Math.abs(b - i) < Math.abs(a - i) ? b : a);
   let up = '', low = '';
   for (let i = 0; i < 8; i++) {
    const x = SX(i).toFixed(1), v = (SX(i) + 9.7).toFixed(1);
    up += 'L' + x + ' ' + (on(i) ? 96 : 88) + (i < 7 ? 'L' + v + ' 83' : '');
    low += 'L' + x + ' ' + (on(i) ? 96 : 104) + (i < 7 ? 'L' + v + ' 109' : '');
   }
   A(R.top, 'd', 'M192 32V84' + up + 'L346 84V32Z');
   A(R.bot, 'd', 'M192 164V108' + low + 'L346 108V164Z');
   A(R.film, 'd', 'M192 84' + up + 'L346 84M192 108' + low + 'L346 108');
   show(R.film, !!ox);
   const d = SPOT.map(i => { const x = SX(i).toFixed(1), s = SX(near(i)).toFixed(1); return 'M' + x + ' 34C' + x + ' 66 ' + s + ' 66 ' + s + ' 96C' + s + ' 126 ' + x + ' 126 ' + x + ' 162'; }).join('');
   A(R.lines, 'd', d);
   A(R.fc, 'd', d);
   for (const i of SPOT) show(R['s' + i], on(i));
   const w = watt(r.heatW);
   W(R.eq, 'I²R = ' + amp + '² × ' + mohm(r.rContactMohm) + ' mΩ');
   kpi.set(0, mohm(r.rContactMohm) + ' mΩ');
   kpi.set(1, (r.dropMv < 100 ? +fx(r.dropMv) : int(r.dropMv)) + ' mV');
   kpi.set(2, w);
   if (table.caption) table.caption(t.cap(amp));
   table.update(rows());
   tip.set(...t.tip[ox ? 'ox' : TYPE[type]]);
   say(ox ? t.say.ox(w) : t.say[r.status](w, deg(r.steadyTempC)), TONE[r.status]);
   loop.wake();
  }
  function frame(dt) {
   dt = clamp(num(dt, .016), 0, .1);
   const goal = r.steadyTempC;
   temp = ctx.still() || Math.abs(temp - goal) < .3 ? goal : ease(temp, goal, dt, .7);
   const h = clamp((temp - 25) / 225, 0, 1), zone = temp >= 150 ? 2 : temp >= 80 ? 1 : 0, tone = ['good', 'warn', 'danger'][zone];
   A(R.bar, 'width', Math.max(3, X(temp) - 20).toFixed(1));
   ink(R.bar, tone);
   for (let i = 0; i < 3; i++) { ink(R['z' + i], i === zone ? tone : 'sub'); pen(R['q' + i], i === zone ? tone : 'wire'); }
   kpi.set(3, deg(temp), tone);
   for (const i of spots) {
    ink(R['s' + i], zone ? tone : 'ink');
    A(R['s' + i], 'r', (3 + 7 * h / Math.sqrt(spots.length) + (ox ? 0 : .6)).toFixed(1));
   }
   fw(amp / 6, dt);
   fc(amp / 12, dt);
   return true;
  }
  sync();
  return () => loop.stop();
 });

 // ==================== 20. Shorting bar and the common return ====================
 const D20 = {
  id: 'common-busbar', group: 3, order: 20, thumb: 'Shorting bar 12P 15 A', view: 'io',
  tag: {ko: '배선 실험', en: 'Wiring'},
  title: {ko: '단자대 여러 칸을 왜 금속 바 하나로 묶어 두었을까?', en: 'Why bridge terminal slots with a single metal busbar?'},
  sub: {ko: '공통 귀환선(GND) · 단자대 쇼팅 바와 공통 단선', en: 'Common return (GND) · Shorting bar and shared-return faults'}
 };
 // Same numbers as physics.commonBusbar, used only when that calculator is missing.
 const BRANCH_W = {head: .86, left: .43, right: .43, aux: .68};
 function commonBusbar(q) {
  const loads = {}, loadMa = {}, want = {head: q.headOn, left: q.leftOn, right: q.rightOn, aux: q.auxOn};
  let litCount = 0, totalW = 0;
  for (const n in want) { const lit = loads[n] = !!want[n] && q.fault !== 'commonOpen' && !(q.fault === 'oneOpen' && n === 'right'); loadMa[n] = lit ? BRANCH_W[n] * 1000 / 24 : 0; if (lit) { litCount++; totalW += BRANCH_W[n]; } }
  return {loads, loadMa, litCount, returnMa: totalW * 1000 / 24, barV: q.fault === 'commonOpen' && Object.values(want).some(Boolean) ? 24 : 0};
 }
 lab(D20, {
  ko: {
   aria: '네 부하가 쇼팅 바 하나를 거쳐 24 V 마이너스로 돌아가는 회로',
   hook: '부하마다 0 V로 돌아가는 선을 따로 깔면 배선이 금세 복잡해진다. 단자대에서는 금속 바로 여러 칸을 묶어 한 선으로 돌려보낸다.',
   name: ['전조등', '좌측등', '우측등', '제어 릴레이'], bar: '공통 쇼팅 바 (12P)', cut: '단선', st: '회로 상태', sOpt: ['정상', '개별 선 단선', '공통 귀환선 단선'], sw: (n, on) => n + ' ' + (on ? '켜짐' : '꺼짐'),
   kpi: ['켜진 부하', '귀환 전류', '바 전압'], n: v => v + '개', cap: '켜 둔 부하 가운데 동작하는 수', desc: ['모두 한 선으로 돌아감', '우측등 한 줄만 끊김', '돌아갈 길이 모두 사라짐'],
   say: {ok: (n, ma) => '부하 ' + n + '개의 전류 ' + ma + ' mA가 한 선으로 돌아간다.', idle: '켠 부하가 없어 돌아가는 전류도 없다.', one: n => n ? '우측등만 꺼지고 나머지 ' + n + '개는 그대로 켜져 있다.' : '우측등만 켜 둔 상태라 켜진 부하가 없다.', hidden: '우측등을 켜기 전에는 끊긴 선이 드러나지 않는다.',
    all: n => '돌아갈 선이 없어 부하 ' + n + '개가 한꺼번에 꺼진다.', wait: '공통선이 끊겨 부하를 켜도 전류가 흐르지 않는다.'},
   tip: [['쇼팅 바에 닿은 단자끼리는 전압이 같을까?', '같다. 이 보드의 TB8도 1~12번이 GND 바로 묶여 있어 램프와 PLC, 릴레이가 같은 0 V를 쓴다.'],
    ['한 줄이 빠지면 왜 그 부하만 꺼질까?', '나머지는 각자 바에 이어져 있다. 이 보드의 오른쪽 방향지시등은 릴레이 13–14번 바도 거치므로 오른쪽만 꺼지면 그 바까지 확인한다.'],
    ['공통선이 빠지면 바는 0 V로 남을까?', '아니다. 켜 둔 부하를 거쳐 24 V까지 올라가므로 GND라고 믿고 만지거나 기준점으로 재면 안 된다.']],
   clip: ['TB8의 GND 12칸 (12P)', '방향지시등과 비상등']
  },
  en: {
   aria: 'Four loads returning to 24 V minus through one shorting bar',
   hook: 'A separate return wire for every load soon clutters the board. A metal bar joins the terminal slots so everything returns on one wire.',
   name: ['Headlights', 'Left', 'Right', 'Relay'], bar: 'Shorting bar (12P)', cut: 'Open', st: 'Circuit state', sOpt: ['Normal', 'One branch open', 'Common return open'], sw: (n, on) => n + ' ' + (on ? 'on' : 'off'),
   kpi: ['Loads on', 'Return current', 'Bar voltage'], n: v => String(v), cap: 'Switched-on loads still working', desc: ['All return on one wire', 'Only the right lamp line is cut', 'No way back for any load'],
   say: {ok: (n, ma) => ma + ' mA from ' + n + ' load' + (n > 1 ? 's' : '') + ' returns on one wire.', idle: 'No load is on, so nothing returns.', one: n => n ? 'Only the right lamp is out. The other ' + n + ' stay' + (n > 1 ? '' : 's') + ' on.' : 'Only the right lamp was on, so nothing is lit.', hidden: 'The break stays hidden until the right lamp is on.',
    all: n => 'No return path: ' + n + ' load' + (n > 1 ? 's' : '') + ' went out together.', wait: 'With the return open, no load can draw current.'},
   tip: [['Are terminals on the shorting bar at the same voltage?', 'Yes. On this board a 12P GND bar joins TB8 slots 1–12, so the lamps, PLC and relays share one 0 V.'],
    ['Why does only that one load go out?', 'Each of the others reaches the bar on its own wire. On this board the right turn signal also runs through a bar joining relay terminals 13–14, so check that one too when only the right side is out.'],
    ['If the common wire opens, does the bar stay at 0 V?', 'No. Every load goes out, and the bar floats up to 24 V through the loads that are switched on. Do not touch it or use it as a GND reference.']],
   clip: ['The 12 GND slots of TB8', 'Turn signals and hazard']
  }
 }, (ctx, t, ui, phys) => {
  const p = window.EV_SVG_KIT.uid('pl20_'), say = teller(ui), KEYS = ['head', 'left', 'right', 'aux'], CX = [54, 138, 222, 306], ST = ['none', 'oneOpen', 'commonOpen'], on = [1, 1, 1, 1], model = phys.commonBusbar || commonBusbar;
  let st = 0, r = null;
  const calc = s => model({fault: ST[s], headOn: !!on[0], leftOn: !!on[1], rightOn: !!on[2], auxOn: !!on[3]});
  const RET = 'M166 212V264', slot = i => 26 + 28 * i;   // branch and return wires land on slot centres
  const R = draw(ctx, p, t.aria,
   ln('M30 22H330', 'wire', 3) + tx(8, 14, '24 V +', {t: 'start', b: 600}) +
   CX.map((x, i) => ln('M' + x + ' 22V38M' + x + ' 60V74M' + x + ' 102V180', 'wire', 1.8) + dots('f' + i, 'M' + x + ' 22V180', 'ink', 4) + ci(x, 38, 2.8, {f: 'card', c: 'ink'}) + ci(x, 60, 2.8, {f: 'card', c: 'ink'}) + ln('M' + x + ' 60V38', 'ink', 2.6, {r: 'k' + i}) +
    (i < 3 ? ci(x, 88, 14, {r: 'l' + i, f: 'card', c: 'ink', w: 1.4}) + ln('M' + (x - 10) + ' 78L' + (x + 10) + ' 98M' + (x + 10) + ' 78L' + (x - 10) + ' 98', 'ink', 1.3)
     : bx(x - 15, 75, 30, 26, {r: 'l3', q: 4, f: 'card', c: 'ink', w: 1.4}) + ln('M' + (x - 9) + ' 96L' + (x + 9) + ' 80', 'ink', 1.3)) +
    bx(x - 34, 110, 68, 34, {q: 4, f: 'stage'}) + tx(x, 123, t.name[i], {b: 600}) + tx(x, 139, '', {r: 'm' + i, c: 'sub'})).join('') +
   // terminal block with twelve slots, joined by one flat bar under the screws
   bx(12, 180, 336, 32, {q: 3, f: 'card', c: 'wire', w: 1.2}) + ln(Array.from({length: 11}, (_, i) => 'M' + (slot(i) + 14) + ' 180v5M' + (slot(i) + 14) + ' 207v5').join(''), 'wire', 1) + bx(17, 188, 326, 16, {r: 'bar', q: 2, f: 'fill', c: 'sub', w: 1.2}) +
    Array.from({length: 12}, (_, i) => ci(slot(i), 196, 5.6, {f: 'card', c: 'ink', w: 1}) + ln('M' + (slot(i) - 3) + ' 199l6-6', 'ink', 1.2)).join('') +
   tx(14, 228, t.bar, {t: 'start', c: 'sub'}) +
   ln(RET, 'wire', 3) + dots('fr', RET, 'ink', 5) + ln('M148 264H184M154 270H178M160 276H172', 'ink', 1.6) + tx(138, 274, '24 V −', {t: 'end', b: 600}) +
   // the two places a wire can come loose
   gp(bx(216, 154, 12, 16, {f: 'stage'}) + ln('M222 154l6-6M222 170l-6 6', 'danger', 2.6) + tx(232, 167, t.cut, {t: 'start', c: 'danger', b: 600}), {r: 'c1', s: HIDE}) +
   gp(bx(159, 230, 14, 16, {f: 'stage'}) + ln('M166 230l7-6M166 246l-7 6', 'danger', 1.6) + tx(180, 243, t.cut, {t: 'start', c: 'danger', b: 600}), {r: 'c2', s: HIDE}));

  const kpi = ui.kpis(ctx.side, t.kpi.map(label => ({label, value: ''})));
  ui.seg(ctx.side, {label: t.st, options: t.sOpt.map((text, v) => ({v, text})), value: st, onChange: v => { st = +v; sync(); }});
  const acts = [0, 1].map(() => ui.row(ctx.side, 'plBtns'));   // two by two, never three and one
  const btns = KEYS.map((_, i) => ui.btn(acts[i >> 1], {text: t.sw(t.name[i], 1), onClick: () => { on[i] = on[i] ? 0 : 1; sync(); }}));
  const rows = () => t.sOpt.map((label, i) => { const c = calc(i).litCount, n = on.reduce((a, b) => a + b); return {label, desc: t.desc[i], val: c + ' / ' + n, active: i === st, tone: i ? 'danger' : 'good'}; });
  const table = ui.compare(ctx.side, t.cap, rows());
  const tip = ui.insight(ctx.side, ...t.tip[0]);
  ui.clips(ctx.side, [{key: 'part_shortbar', cap: t.clip[0]}, {key: 'lights_clip', cap: t.clip[1]}]);
  cta(ctx, D20, {});
  const flows = KEYS.map((_, i) => stream(R['f' + i], ctx.still)), back = stream(R.fr, ctx.still);
  const loop = ui.loop(frame);
  ui.hook(t.hook);

  function sync() {
   r = calc(st);
   const n = on.reduce((a, b) => a + b), live = r.barV > 1, m = t.say;
   KEYS.forEach((key, i) => {
    const lit = !!r.loads[key];
    turn(R['k' + i], on[i] ? 0 : 28, CX[i], 60);
    ink(R['l' + i], lit ? 'warn' : 'card');
    W(R['m' + i], lit ? fx(r.loadMa[key]) + ' mA' : '0 mA');
    btns[i].textContent = t.sw(t.name[i], on[i]);
    btns[i].setAttribute('aria-pressed', String(!!on[i]));
   });
   show(R.c1, st === 1);
   show(R.c2, st === 2);
   pen(R.bar, live ? 'danger' : 'sub');
   kpi.set(0, t.n(r.litCount));
   kpi.set(1, fx(r.returnMa) + ' mA');
   kpi.set(2, r.barV + ' V', live ? 'danger' : '');
   table.update(rows());
   tip.set(...t.tip[st]);
   say(st === 2 ? n ? m.all(n) : m.wait : !n ? m.idle : st ? on[2] ? m.one(r.litCount) : m.hidden : m.ok(r.litCount, fx(r.returnMa, 0)), st === 2 || st && on[2] ? 'danger' : st ? 'warn' : '');
   loop.wake();
  }
  function frame(dt) {
   dt = clamp(num(dt, .016), 0, .1);
   let busy = false;
   KEYS.forEach((key, i) => { busy = flows[i](r.loadMa[key] / 30, dt) || busy; });
   busy = back(r.returnMa / 30, dt) || busy;
   return busy || r.returnMa > 0;
  }
  sync();
  return () => loop.stop();
 });
})();
