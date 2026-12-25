/* 音はすべてその場で合成する (音声ファイル無し)。最初は無音、ボタンで鳴らす。 */
(function () {
  let ctx, out, stopT, asleep = true, held = false, master, wet, pad = [], on = false, timer, nextClack = 0, nextBell = 0, vol = .8, speed = 2.2, chord = 0;
  const W = (window.Work || {}).sound || {}, beat = W.beat === undefined ? 'rail' : W.beat, air = W.air || [480, .4, .22];
  const CH = W.ch || [[50, 57, 62, 66, 69], [48, 55, 60, 64, 71], [45, 52, 59, 64, 67], [41, 48, 56, 60, 63], [43, 50, 59, 62, 69], [38, 45, 53, 57, 64]];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; const lim = ctx.createDynamicsCompressor(); master.connect(lim); out = ctx.createGain(); out.gain.value = 0; lim.connect(out); out.connect(ctx.destination);
    const n = ctx.sampleRate * 4, ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const cv = ctx.createConvolver(); cv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .55; wet.connect(cv); cv.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.connect(master); lp.connect(wet);
    for (let i = 0; i < 5; i++) for (const det of [-6, 5]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.type = i < 2 ? 'triangle' : 'sawtooth'; o.detune.value = det; o.frequency.value = hz(CH[chord][i]); g.gain.value = i < 2 ? .05 : .014;
      l.frequency.value = .05 + i * .023; lg.gain.value = g.gain.value * .5; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(lp); o.start(); l.start(); pad.push([o, i]);
    }
    const nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (Math.random() * 2 - 1) * .05; d[i] = b; }
    const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = air[0]; bp.Q.value = air[1]; const rg = ctx.createGain(); rg.gain.value = air[2]; s.connect(bp); bp.connect(rg); rg.connect(master); s.start();
    Sound.noise = nb;
  }
  // 波の途中で止めると「ブツッ」と鳴る。止める前は必ず絞りきり、始めるときも無音から上げる
  function ramp(to, sec) { const g = out.gain, t = ctx.currentTime, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(to, t + sec); }
  function rest(sec) { if (asleep) return; clearTimeout(stopT); ramp(0, sec); stopT = setTimeout(() => { asleep = true; clearInterval(timer); ctx.suspend(); }, sec * 1000 + 100); }
  function wake() { if (held || !on) return; clearTimeout(stopT); asleep = false; clearInterval(timer); timer = setInterval(tick, 120); ctx.resume(); ramp(1, .9); }
  function tone(f, t, len, vol, type) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + len + .05); }
  function clack(t, v) { const s = ctx.createBufferSource(); s.buffer = Sound.noise; const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 210; f.Q.value = 2.2; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .13); s.connect(f); f.connect(g); g.connect(master); g.connect(wet); s.start(t, Math.random() * 2, .16); }
  // 弦をはじく音・音階を駆ける音・作品ごとの拍
  function pluck(f, t, len, v) { const o = ctx.createOscillator(), q = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); q.type = 'lowpass'; q.Q.value = 1.5; q.frequency.setValueAtTime(Math.min(9000, f * 7), t); q.frequency.exponentialRampToValueAtTime(f * 1.2, t + len * .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(q); q.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + len + .05); }
  const note = (f, t, len, v) => W.voice === 'pluck' ? pluck(f, t, len, v * .8) : tone(f, t, len, v);
  function run(up, t, n, step, v) { const c = CH[chord]; for (let i = 0; i < n; i++) { const k = up ? i : n - 1 - i; note(hz(c[k % 5] + 12 * Math.floor(k / 5) + 12), t + i * step, 1.8, v * (.6 + .4 * i / n)); } }
  function hiss(t, f, q, v, a, len) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = Sound.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(master); g.connect(wet); s.start(t, Math.random() * 2); s.stop(t + len + .05); }
  function glide(f0, f1, t, len, v, type) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + len + .05); }
  let step = 0; const pace = b => b / Math.max(.7, Math.min(1.7, speed / 2.2));
  const BEAT = { // どれも t に鳴らして、次までの秒数を返す
    rail: t => { clack(t, 1.3); clack(t + .15, .9); return Math.max(.42, 2.5 / Math.max(1, speed * .75)); },
    wave: t => { hiss(t, 420, .5, .55, 2.2, 5.6); return 5 + Math.random() * 2.5; },
    bubble: t => { const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const f = 320 + Math.random() * 500; glide(f, f * 1.9, t + i * .09, .10, .035); } return 1.6 + Math.random() * 2.6; },
    sonar: t => { tone(932, t, 3.6, .035); tone(932, t + .55, 2.6, .010); return 7.5; },
    sleigh: t => { for (const f of [2093, 2637, 3322]) tone(f * (1 + Math.random() * .01), t, .20, step % 4 ? .008 : .015, 'triangle'); step++; return pace(.30); },
    drum: t => { const k = step++ % 8; if (k === 0 || k === 4 || k === 5) glide(118, 58, t, .32, k === 5 ? .09 : .16); else if (k === 2 || k === 3 || k === 6) hiss(t, 1700, 2, .10, .003, .09); return pace(.30); },
    tick: t => { hiss(t, step++ % 2 ? 2300 : 3000, 9, .55, .002, .045); return .5; }
  };
  function tick() {
    if (document.hidden || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    while (BEAT[beat] && nextClack < t + .3) { nextClack = Math.max(nextClack, t); nextClack += BEAT[beat](nextClack); }
    if (nextBell < t) { const c = CH[chord]; note(hz(c[Math.floor(Math.random() * 5)] + 24), t + .05, 3.4, .035); if (Sound.ring) Sound.ring(.5); if (Math.random() < .5) note(hz(c[Math.floor(Math.random() * 5)] + 36), t + .35, 2.6, .016); nextBell = t + 1.4 + Math.random() * 3.2; }
  }
  const GO = { // 出発の合図
    rise: t => run(true, t, 14, .075, .07),
    fall: t => { run(false, t, 15, .085, .06); glide(900, 120, t, 1.5, .03); },
    dive: t => { run(false, t, 9, .09, .06); for (let i = 0; i < 12; i++) { const f = 260 + Math.random() * 600; glide(f, f * 1.9, t + .5 + i * .07, .11, .04); } },
    bells: t => { run(true, t, 10, .06, .04); for (let i = 0; i < 10; i++) for (const f of [2093, 2637, 3322]) tone(f, t + i * .13, .22, .016, 'triangle'); },
    horn: t => { for (const [a, l] of [[0, .7], [.95, 1.7]]) for (const f of [92.5, 138.6, 185]) { const o = ctx.createOscillator(), q = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; q.type = 'lowpass'; q.frequency.value = 520; g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(.07, t + a + .12); g.gain.setValueAtTime(.07, t + a + l - .25); g.gain.linearRampToValueAtTime(0, t + a + l); o.connect(q); q.connect(g); g.connect(master); g.connect(wet); o.start(t + a); o.stop(t + a + l + .05); } },
    shell: t => { for (const [f, v] of [[196, .09], [294, .05], [392, .03]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * .92, t); o.frequency.linearRampToValueAtTime(f, t + .4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .5); g.gain.setValueAtTime(v, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 2.6); o.connect(g); g.connect(master); g.connect(wet); o.start(t); o.stop(t + 2.7); } run(true, t + .9, 9, .09, .04); },
    chime: t => { [65, 69, 67, 60].forEach((n, i) => { for (const [k, v] of [[1, .07], [2.0, .03], [2.76, .018], [5.4, .008]]) tone(hz(n) * k, t + i * .55, 3.2 / k ** .4, v); }); run(true, t + 2.1, 12, .06, .035); }
  };
  window.Sound = {
    toggle() {
      try { if (!ctx) init(); } catch (e) { return false; }
      on = !on; if (on) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(vol, ctx.currentTime); wake(); } else rest(.7);
      return on;
    },
    // 壁紙アプリから: 音量 0〜1(0 で消す)、画面が見えない間の一時停止
    set(v) { if (v > 0) vol = v * .9; if (on !== v > 0) Sound.toggle(); else if (on) master.gain.setTargetAtTime(vol, ctx.currentTime, .3); },
    hold(h) { if (held === h) return; held = h; if (ctx) h ? rest(.28) : wake(); },
    speed(v) { speed = v; },
    scene(i) { chord = i; if (ctx) pad.forEach(p => p[0].frequency.setTargetAtTime(hz(CH[i][p[1]]), ctx.currentTime, 1.1)); },
    whistle() {
      if (!on) return; const t = ctx.currentTime;
      if (W.go) { GO[W.go](t); return; }
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(.05, t + .12); g.gain.setValueAtTime(.05, t + .5); g.gain.linearRampToValueAtTime(.0, t + .62); g.gain.linearRampToValueAtTime(.06, t + .85); g.gain.setValueAtTime(.06, t + 1.9); g.gain.linearRampToValueAtTime(0, t + 2.7);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; g.connect(f); f.connect(master); f.connect(wet);
      [440, 523.3, 659.3, 831].forEach(q => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(q * .96, t); o.frequency.linearRampToValueAtTime(q, t + .2); o.frequency.linearRampToValueAtTime(q * .97, t + 2.7); o.connect(g); o.start(t); o.stop(t + 2.8); });
    },
    drop(x) { if (on) { const c = CH[chord], n = c[Math.max(0, Math.min(4, Math.floor(x * 5) || 0))] + 24; tone(hz(n), ctx.currentTime, 2.4, .09); tone(hz(n + 12), ctx.currentTime + .06, 1.6, .03); } }
  };
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? rest(.28) : wake(); });
})();
