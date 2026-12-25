/* 壁紙アプリとの約束だけを受け持つ部品。絵・構図・動き・音色は、作品ごとに一から作る（ここには絵に関わるものを置かない）
   使い方は docs/SHELL.md */
const Shell = (() => {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const APP = /[?&]app\b/.test(location.search), WALL = location.hash === '#wallpaper';
  const LEVEL = clamp(parseInt((location.search.match(/q=(\d+)/) || [])[1] || (WALL ? 5 : 7), 10), 1, 10);
  const PIXELS = [.32, .50, .42, .58, .78, 1.0, 1.3, 1.7, 2.2, 3.0][LEVEL - 1] * 1e6, PX = +((location.search.match(/[?&]px=([\d.]+)/) || [])[1] || 0) * 1e6 || PIXELS;   // 描く画素数の上限
  const CALM = !WALL && matchMedia('(prefers-reduced-motion:reduce)').matches;
  const O = { tilt: 0, clock: false, eco: false, still: false, shade: 0, shadeAt: 0, now: 0, dbl: true, turn: true, text: false, stop: -1, every: 75, bright: 1, speed: 1, meteor: 1, sound: 0, view: 'shore', fps: WALL && LEVEL < 3 ? 30 : 60 };
  const root = document.documentElement; if (WALL) root.classList.add('wall');
  const lean = { x: 0, y: 0, tx: 0, ty: 0 }, sky = { alt: -1, day: 0, dusk: 0, night: 1, am: false, moon: .5, hour: 22, date: new Date() };
  let P, cv, W = 1, H = 1, cur = 0, want = -1, autoAt = 0, eventAt = 25, clockAt = -1e9, running = false, shown = false, fresh = false, raf = 0, last = 0, began = 0, view = 'shore';

  /* ── 時刻と月 ── 端末の時計だけで決める（北緯35度・正午に南中。通信も位置情報も使わない）
     clock がオフなら夜。sky.day 0〜1 昼の明るさ、dusk 0〜1 朝夕の色、am 朝か、moon 0〜1 月齢（0新月 .5満月） */
  function readClock() {
    clockAt = performance.now(); const d = O.now ? new Date(O.now) : new Date(), r = Math.PI / 180; sky.date = d;
    sky.moon = O.clock ? ((d - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588 % 1 + 1) % 1 : .5;
    if (!O.clock) { sky.alt = -1; sky.day = sky.dusk = 0; sky.night = 1; sky.am = false; sky.hour = 22; return; }
    const h = sky.hour = d.getHours() + d.getMinutes() / 60, dec = -23.44 * r * Math.cos(2 * Math.PI * ((d - new Date(d.getFullYear(), 0, 1)) / 864e5 + 10) / 365);
    const a = sky.alt = Math.sin(35 * r) * Math.sin(dec) + Math.cos(35 * r) * Math.cos(dec) * Math.cos((h - 12) * 15 * r);
    sky.day = ss(-.02, .30, a); sky.dusk = ss(-.24, -.02, a) * (1 - ss(.10, .34, a)); sky.night = 1 - ss(-.24, .02, a); sky.am = h < 12;
  }

  /* ── 音 ── 波の途中で切ると大きな音がするので、必ず出口で絞りきってから止める。作品の音は Sound.bus へつなぐ */
  const Sound = { ac: null, bus: null, wet: null, get ok() { return !!Sound.ac && on && !held; } };
  let on = false, held = false, vol = .5, out, stopT;
  function build() {
    const ac = Sound.ac = new (window.AudioContext || window.webkitAudioContext)(), lim = ac.createDynamicsCompressor(); Sound.bus = ac.createGain(); Sound.bus.gain.value = 0; out = ac.createGain(); out.gain.value = 0;
    lim.threshold.value = -16; lim.ratio.value = 8; Sound.bus.connect(lim).connect(out).connect(ac.destination);
    const n = ac.sampleRate * 3 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * (.6 - .48 * t); d[i] = l * Math.pow(1 - t, 3.2); } }
    const rv = ac.createConvolver(); rv.buffer = ir; Sound.wet = ac.createGain(); Sound.wet.gain.value = .8; Sound.wet.connect(rv).connect(Sound.bus);   // 残響へ送る口
    if (P.audio) P.audio(Sound);
  }
  const ramp = (to, sec) => { const g = out.gain, t = Sound.ac.currentTime, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(to, t + sec); };
  const rest = sec => { if (!Sound.ac) return; clearTimeout(stopT); ramp(0, sec); stopT = setTimeout(() => Sound.ac.suspend(), sec * 1000 + 100); };
  const wake = () => { if (!Sound.ok) return; clearTimeout(stopT); Sound.ac.resume(); Sound.bus.gain.setTargetAtTime(vol, Sound.ac.currentTime, .3); ramp(1, .9); };
  const hush = h => { if (held === h) return; held = h; h ? rest(.28) : wake(); };
  function volume(v) {
    if (v > 0) vol = v; if ((v > 0) !== on) { on = v > 0; if (on && !Sound.ac) { try { build(); } catch (e) { console.warn('sound ' + e); Sound.ac = null; on = false; return; } } on ? wake() : rest(.7); }
    else if (on && Sound.ac) Sound.bus.gain.setTargetAtTime(vol, Sound.ac.currentTime, .3);
  }

  /* ── 大きさと画質 ── コマを落とし始めたら画素を減らし、余裕が続いたら戻す */
  const SC = [1, .88, .77, .67, .58, .5]; let si = 0, least = 0, due = false, frames = 0, acc = 0, late = 0, calmT = 0, wait = 15, raised = false, slow = 0;
  function resize() {
    W = Math.max(1, cv.clientWidth || innerWidth); H = Math.max(1, cv.clientHeight || innerHeight);
    P.resize(W, H, Math.min(devicePixelRatio || 1, Math.sqrt(PX / (W * H))) * SC[si]);
  }
  function tune(raw) {
    if (due) { if (!P.busy()) { due = false; resize(); } return; }   // 移り変わりの途中で大きさを変えると、演出が切れたり引っかかったりする
    if (document.hidden) { frames = acc = late = slow = 0; return; }
    slow = raw > .3 ? Math.min(slow + 1, 8) : Math.max(0, slow - .25); if (raw > .3 && slow < 4) return;
    frames++; acc += raw; if (raw > 1.45 / O.fps) late++; if (acc < .75) return;
    const bad = late / frames > .12, t = acc; frames = acc = late = 0; let n = si;
    if (bad) { if (raised) wait = Math.min(wait * 2, 480); n = Math.min(si + 1, SC.length - 1); calmT = 0; raised = false; }
    else if ((calmT += t) > wait && si > least) { n = si - 1; calmT = 0; raised = true; } else if (raised && calmT > 5) raised = false;
    if (n !== si) { si = n; due = true; }
  }

  /* ── 進める・描く ── */
  const mark = () => { if (P.mark) P.mark(cur); if (APP) console.info('ginga:stop=' + cur); };
  function step(real) {
    if (performance.now() - clockAt > 20000) readClock();
    const k = 1 - Math.exp(-real * 7); lean.x += (lean.tx * O.tilt - lean.x) * k; lean.y += (lean.ty * O.tilt - lean.y) * k;
    if (!P.busy()) {
      if (WALL && !O.still && want < 0) {
        if ((autoAt += real) > O.every) { autoAt = 0; want = O.stop < 0 ? (cur + 1) % P.stops : O.stop % P.stops; }
        else if (O.meteor > 0 && P.event && (eventAt -= real * O.meteor) < 0) { eventAt = 35 + Math.random() * 45; P.event(); }
      }
      if (want >= 0) { const to = want; want = -1; if (to !== cur) { autoAt = 0; try { P.go(cur, to); cur = to; mark(); } catch (e) { console.error('ginga:go ' + to + ' ' + (e && e.stack || e)); } } }   // 用意に失敗したら、いまの場面のまま
    }
    P.step(real * Math.pow(O.speed, .7), real);
  }
  function loop(ms) {
    if (!running) return; raf = requestAnimationFrame(loop); if (WALL && ms - last < 1000 / O.fps - 3) return; if (document.hidden && !WALL) { last = ms; return; }
    const raw = (ms - last) / 1000; last = ms; if (ms - began > 2500) tune(raw);
    step(clamp(raw, .001, WALL ? Math.max(.05, 1.5 / O.fps) : .05)); P.draw(); if (fresh) { fresh = false; console.info('ginga:drawn ' + W + 'x' + H); } root.classList.add('on');
  }
  // 電池が少ないとき: 動かさず1枚だけ描く。場面の途中なら、着いたところまで進めてから
  function photo() {
    cancelAnimationFrame(raf); running = false; hush(true); readClock(); lean.tx = lean.ty = 0;
    for (let i = 0; i < 180 || ((P.busy() || want >= 0) && i < 1200); i++) step(1 / 30); P.draw(); shown = true; console.info('ginga:drawn ' + W + 'x' + H + ' still');
  }
  const start = () => { if (running) return; running = true; fresh = APP; frames = acc = late = 0; began = last = performance.now(); raf = requestAnimationFrame(loop); };
  function setView(v, quick) { if (!P.views.includes(v)) return; view = v; P.view(v, !!quick); }
  const go = i => { want = i < 0 ? ((want >= 0 ? want : cur) + 1) % P.stops : i % P.stops; if (O.still && shown) photo(); };

  /* ── 指 ── 壁紙ではドラッグは turn のときだけ、つまむ・長押しは使わない。2回続けて押すと次の場面 */
  function input() {
    const pts = new Map(); let moved = 0, multi = false, tapAt = -1e9; const nd = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (_) { } if (!pts.size) { moved = 0; multi = false; } else multi = true; pts.set(e.pointerId, [e.clientX, e.clientY]); });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && P.hover) P.hover(...nd(e)); return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1], one = pts.size === 1; let z = 0; if (!one) { const o = [...pts.entries()].find(q => q[0] !== e.pointerId)[1]; z = Math.hypot(e.clientX - o[0], e.clientY - o[1]) / Math.max(20, Math.hypot(p[0] - o[0], p[1] - o[1])); }
      p[0] = e.clientX; p[1] = e.clientY; moved += Math.hypot(dx, dy); if (moved < 9) return;
      if (one) { if (P.hover) P.hover(...nd(e)); if (P.drag && (!WALL || O.turn)) P.drag(dx / H, dy / H); } else if (!WALL && P.zoom && z) P.zoom(z);
    });
    const end = e => {
      const ok = pts.delete(e.pointerId) && !pts.size && !multi && moved < 9 && e.type === 'pointerup'; if (!ok) return; const n = performance.now();
      if (O.dbl && WALL && n - tapAt < 350) { tapAt = -1e9; go(-1); } else { tapAt = n; if (P.tap) P.tap(...nd(e)); }
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!WALL && P.zoom) P.zoom(Math.exp(-e.deltaY * .001)); }, { passive: false });
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); Ginga.pause(); if (WALL) console.warn('ginga:context-lost'); else if (P.fail) P.fail('描画が中断されました。ページを開き直してください。'); });
  }

  function begin(work) {
    P = Object.assign({ views: ['shore', 'front', 'window', 'air'], first: 0, busy: () => false, view() { }, go() { } }, work); cv = P.canvas; cur = P.first;
    window.Ginga = {
      wall(o) { const s = O.stop; Object.assign(O, o); if (O.view !== view) setView(O.view, true); root.classList.toggle('text', !!O.text); volume(O.sound || 0); readClock(); const l = O.eco ? 3 : 0; if (l !== least) { least = l; const n = l ? Math.max(si, l) : 0; if (n !== si) { si = n; resize(); if (running) P.draw(); } } if (O.stop !== s && O.stop >= 0) want = O.stop % P.stops; },
      tilt(x, y) { lean.tx = clamp(x, -1, 1); lean.ty = clamp(y, -1, 1); }, view: setView, go, depart: go, next: () => go(-1),
      pause() { hush(true); running = shown = false; cancelAnimationFrame(raf); }, resume() { if (O.still) return photo(); hush(false); start(); },
      seek(s) { for (let i = 0; i < s * 30; i++) step(1 / 30); P.draw(); }, tap: (x, y) => P.tap && P.tap(x, y), event: () => P.event && P.event(), info: () => Object.assign({ cur, W, H, LEVEL, si, sky }, P.info ? P.info() : {})
    };
    readClock(); setView('shore', true); resize(); input(); mark();
    new ResizeObserver(() => { if (cv.clientWidth === W && cv.clientHeight === H) return; resize(); if (APP) console.info('ginga:size ' + W + 'x' + H); if (O.still && shown) photo(); else if (running) P.draw(); }).observe(cv);
    if (!APP) start();
  }

  return {
    O, WALL, APP, LEVEL, CALM, lean, sky, Sound, begin, clamp, ss, get cur() { return cur; }, get size() { return [W, H]; }, toggleSound() { volume(on ? 0 : .5); return on; },
    /* 仕上げの最後に必ず通す: アイコンの後ろの影（shadeAt 1=下の段 2=下半分 3=上と下）と明るさ。uv は左下が 0,0 */
    FIN: `uniform vec3 uFin; vec3 shellFin(vec3 c,vec2 uv){ if(uFin.x>0.){ float y=uv.y,m=uFin.y>1.5&&uFin.y<2.5?1.-smoothstep(.40,.70,y):1.-smoothstep(.12,.32,y); if(uFin.y>2.5)m=max(m,smoothstep(.66,.88,y)); c*=1.-uFin.x*m; } return c*uFin.z; }`,
    fin(v) { return v.set(O.shade, O.shadeAt, O.bright); }
  };
})();
