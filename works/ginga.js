/* 銀河鉄道の夜: 汽車と、空に現れる六つの姿。
   +x が進行方向、y=0 がレール上面。材質番号: 0 黒漆 1 真鍮 2 窓 3 灯 4 赤 5 屋根 6 客車の青緑 7 尾灯 */
(function () {
  if (!window.THREE) return;
  const { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, Figure, Parts, box, cylX, cylZ } = Kit, T = THREE;

  /* 0 ── 銀河 */
  function galaxy(n) {
    const f = new Figure(n), warm = [1, .74, .42], blue = [.36, .58, 1], pink = [1, .35, .55];
    const arm = (r, k) => Math.log(r / .45) * 2.35 + k * PI;
    f.fill([
      [56, () => {
        const r = .7 + 9.6 * Math.pow(R(), .8), k = R() < .5 ? 0 : 1, minor = R() < .22 ? PI / 2 : 0;
        const a = arm(r, k) + minor + G() * (.2 + .5 / r), w = Math.min(1, r / 6);
        const knot = R() < .035;
        f.pt([Math.cos(a) * r + G() * .16, G() * .13 * (1.2 - w * .6), Math.sin(a) * r + G() * .16],
          knot ? mul(pink, 1.1) : mul(mix3(warm, blue, Math.min(1, w * 1.25)), .3 + R() * .75), knot ? .2 : .045 + .13 * Math.pow(R(), 5));
      }],
      [20, () => { // 中心の膨らみ
        const r = Math.abs(G()) * .95, a = R() * TAU, z = (R() * 2 - 1);
        const q = Math.sqrt(1 - z * z);
        f.pt([Math.cos(a) * q * r, z * r * .62, Math.sin(a) * q * r], mul(mix3([1, .9, .7], warm, Math.min(1, r)), .55), .07 + R() * .06);
      }],
      [24, () => { // 円盤の薄い霞
        const r = 11 * Math.sqrt(R()), a = R() * TAU;
        f.pt([Math.cos(a) * r, G() * .22, Math.sin(a) * r], mul(blue, .13 + .22 * R() * R()), .05 + .05 * R());
      }]]);
    for (let j = 0; j < 22; j++) {
      const k = j % 2, o = (Math.floor(j / 2) - 5) * .1;
      f.curve(u => { const r = .9 + 9 * u, a = arm(r, k) + o * (1 + u); return [Math.cos(a) * r, Math.sin(j) * .1, Math.sin(a) * r]; }, 110,
        u => mul(mix3(warm, blue, Math.min(1, u * 1.6)), .2 * (1 - u * .8)), null, .05 * (j % 5), .8 + .04 * (j % 5));
    }
    return f.done();
  }

  /* 1 ── 白鳥 (北十字) */
  const WA = [.75, .35], WC = [3.0, 2.9], WB = [-1.1, 6.8];
  const lead = u => [(1 - u) ** 2 * WA[0] + 2 * u * (1 - u) * WC[0] + u * u * WB[0], (1 - u) ** 2 * WA[1] + 2 * u * (1 - u) * WC[1] + u * u * WB[1]];
  function feather(u, layer) {
    const e = lead(u), a = PI - mix(.04, 1.12, Math.pow(u, 1.5)), L = (2.0 + 1.15 * Math.sin(u * PI * .85)) * [1, .56, .3][layer];
    return { e, a, L };
  }
  const featherPt = (fe, sg, t, w, z) => {
    const a = fe.a + .16 * t * t, x = fe.e[0] + Math.cos(a) * fe.L * t - Math.sin(a) * w, y = fe.e[1] + Math.sin(a) * fe.L * t + Math.cos(a) * w;
    return [x, sg * y, z];
  };
  const swanR = x => x < -2.2 ? .3 * Math.max(0, (x + 3.4) / 1.2) : x < 1.5 ? .28 + .55 * Math.sin((x + 2.2) / 3.7 * PI) ** .8 * (1 - .2 * (x + 2.2) / 3.7)
    : x < 5.4 ? mix(.3, .16, (x - 1.5) / 3.9) : x < 6.1 ? .16 + .11 * Math.sin((x - 5.4) / .7 * PI) : Math.max(0, .13 * (6.9 - x) / .8);
  const swanY = x => x > 1.2 ? .3 * Math.sin((x - 1.2) * 1.15) * Math.min(1, (x - 1.2) / 2) : 0;
  function swan(n) {
    const f = new Figure(n), W = [.82, .93, 1], C = [.38, .74, 1], Au = [1, .78, .38];
    const span = p => [Math.sign(p[1]) * Math.min(1, Math.max(0, Math.abs(p[1]) - .3) / 6.8), 0, 0, 0];
    // 十字の星
    [[-2.7, 0, 1], [.8, 0, .95], [6.2, .2, .8], [1.25, 3.9, .8], [1.25, -3.9, .8]].forEach(s => {
      for (let i = 0; i < 26; i++) { const p = [s[0] + G() * .05, s[1] + G() * .05, .3]; f.pt(p, mul(W, .8), i ? .35 : 1.5 * s[2], span([p[0], s[1], 0])); }
    });
    f.fill([
      [62, () => {
        const sg = R() < .5 ? 1 : -1, l = R() < .5 ? 0 : R() < .6 ? 1 : 2, u = .04 + .96 * R(), fe = feather(u, l), t = Math.pow(R(), .8);
        const p = featherPt(fe, sg, t, G() * .03, .06 * l + G() * .04);
        f.pt(p, mul(mix3(W, C, t * .9), .2 + .5 * R() * (1 - t * .5)), .05 + .1 * Math.pow(R(), 5), span(p));
      }],
      [16, () => {
        const x = -3.3 + 10.1 * Math.pow(R(), .9), a = R() * TAU, r = swanR(x);
        f.pt([x, swanY(x) + Math.cos(a) * r, Math.sin(a) * r], mul(W, .25 + .45 * R()), .05 + .06 * R());
      }],
      [10, () => { // 金いろの円光
        const a = R() * TAU, r = 3.05 + G() * .06; f.pt([.8 + Math.cos(a) * r, Math.sin(a) * r, -.5 + G() * .05], mul(Au, .3 + .5 * R()), .06 + .07 * R());
      }],
      [12, () => { // 翼からこぼれる光
        const sg = R() < .5 ? 1 : -1, u = R(), fe = feather(u, 0), t = 1 + R() * R() * 1.3, p = featherPt(fe, sg, t, G() * .25, G() * .3);
        f.pt(p, mul(C, .3 * R()), .05 + .08 * R(), span(p));
      }]]);
    for (const sg of [1, -1]) {
      for (let l = 0; l < 3; l++) {
        const K = [44, 34, 26][l];
        for (let k = 0; k < K; k++) {
          const u = .05 + .95 * k / (K - 1), fe = feather(u, l), z = .07 * l, r0 = .15 + u * .55;
          const c = t => mul(mix3(W, C, t), (.42 - .3 * t) * (l ? .7 : 1));
          f.curve(t => featherPt(fe, sg, t, 0, z), 7, c, (t, p) => span(p), r0, r0 + .25);
          for (const e of [1, -1]) f.curve(t => featherPt(fe, sg, .12 + .88 * t, e * .085 * Math.sin(Math.min(1, t * 1.02) * PI) ** .6, z), 7, t => mul(c(t), .6), (t, p) => span(p), r0, r0 + .25);
        }
      }
      f.curve(u => { const e = lead(u); return [e[0], sg * e[1], .1]; }, 50, mul(W, .85), (t, p) => span(p), .1, .75);
    }
    for (let j = 0; j < 16; j++) { const a = j / 16 * TAU; f.curve(u => { const x = -3.4 + 10.3 * u, r = swanR(x); return [x, swanY(x) + Math.cos(a) * r, Math.sin(a) * r]; }, 80, mul(W, .3), null, 0, .7); }
    for (let j = 0; j < 46; j++) { const x = -2.6 + 9 * j / 45, r = swanR(x); f.curve(u => [x, swanY(x) + Math.cos(u * TAU) * r, Math.sin(u * TAU) * r], 14, mul(C, .22), null, j / 60, j / 60 + .2); }
    for (let j = 0; j < 3; j++) f.curve(u => [.8 + Math.cos(u * TAU) * (3 + j * .07), Math.sin(u * TAU) * (3 + j * .07), -.5], 100, mul(Au, .45 - j * .1), null, .5, 1);
    f.curve(u => [mix(-2.7, 6.2, u), .2 * u, .32], 20, mul(Au, .55), null, .6, 1);
    f.curve(u => [1.25 - Math.abs(u * 2 - 1) * 0, mix(-3.9, 3.9, u), .32], 30, mul(Au, .55), (t, p) => span(p), .6, 1);
    return f.done();
  }

  /* 2 ── 鷺の群れ */
  function herons(n) {
    const f = new Figure(n), W = [.95, .93, 1], V = [.55, .48, 1], B = 96;
    const br = x => x < .35 ? .15 * Math.sin((x + .55) / .9 * PI) : .035;
    const by = x => x > .3 ? .16 * Math.sin((x - .3) * 5.2) : 0;
    const wing = (sg, u, t) => {
      const lx = .28 + .28 * Math.sin(u * PI * .75) - .25 * u * u, a = PI - .95 * u * u, L = .5 + .2 * Math.sin(u * PI);
      return [lx + Math.cos(a) * L * t, .05 + .12 * Math.sin(u * PI), sg * (.08 + 1.25 * u + Math.sin(a) * L * t * .7)];
    };
    const dt = (id, p) => [id, Math.sign(p[2]) * Math.min(1, Math.abs(p[2]) / 1.7), 0, 0];
    f.fill([
      [70, () => { const id = Math.floor(R() * B) / B, sg = R() < .5 ? 1 : -1, t = R(), p = wing(sg, R(), t); f.pt(p, mul(mix3(W, V, t * .8), .3 + .4 * R()), .05 + .05 * R(), dt(id, p)); }],
      [18, () => { const id = Math.floor(R() * B) / B, x = -.55 + 1.45 * R(), a = R() * TAU, r = br(x), p = [x, by(x) + Math.cos(a) * r, Math.sin(a) * r]; f.pt(p, mul(W, .5), .05, [id, 0, 0, 0]); }],
      [12, () => { const id = Math.floor(R() * B) / B, p = [-R() * 3 - .5, G() * .3, G() * .4]; f.pt(p, mul(V, .4 * R()), .05 + .04 * R(), [id, 0, 0, 0]); }]]);
    for (let b = 0; b < B; b++) {
      const id = b / B, r0 = (b % 12) / 16, z = [id, 0, 0, 0];
      for (const sg of [1, -1]) {
        f.curve(u => wing(sg, u, 0), 8, mul(W, .75), (t, p) => dt(id, p), r0, r0 + .2);
        for (let k = 0; k < 11; k++) { const u = (k + .5) / 11; f.curve(t => wing(sg, u, t), 2, t => mul(mix3(W, V, t), .5 - .32 * t), (t, p) => dt(id, p), r0, r0 + .2); }
      }
      for (const s of [1, -1]) f.curve(u => { const x = -.55 + 1.5 * u; return [x, by(x) + s * br(x), 0]; }, 14, mul(W, .7), z, r0, r0 + .2);
      for (const s of [.04, -.04]) f.curve(u => [-.5 - .75 * u, -.03 * u, s], 2, mul(V, .5), z, r0, r0 + .2);
      f.curve(u => [.93 + .3 * u, by(.95) - .02 * u, 0], 1, [1, .7, .3], z, r0, r0 + .2);
    }
    return f.done();
  }

  /* 3 ── 蝎の火 */
  function scorpion(n) {
    const f = new Figure(n), Rb = [1, .1, .07], O = [1, .42, .08], Y = [1, .8, .4], S = 2.05;
    const spine = new THREE.CatmullRomCurve3([[-4.3, 1.5], [-2.9, 1.0], [-1.1, .1], [.7, -1.0], [2.3, -2.2], [4.1, -2.8], [6.0, -2.4], [7.3, -.7], [7.0, 1.5], [5.6, 2.8], [4.0, 2.7]].map(p => new THREE.Vector3(p[0], p[1], 0)));
    const wid = u => { // 節のある輪郭
      const seg = Math.abs(Math.sin(u * 13 * PI)) ** .5 * .16 + .84;
      const w = u < .1 ? mix(.42, .85, u / .1) : u < .42 ? .85 + .3 * Math.sin((u - .1) / .32 * PI) : u < .5 ? mix(.85, .42, (u - .42) / .08) : u < .9 ? mix(.42, .3, (u - .5) / .4) : u < .95 ? .4 : mix(.36, .01, (u - .95) / .05);
      return w * seg;
    };
    const at = (u, s, h) => { const p = spine.getPoint(u), t = spine.getTangent(u), w = wid(u); return [p.x - t.y * w * s, p.y + t.x * w * s, h * w * .6 * Math.sqrt(Math.max(0, 1 - s * s))]; };
    const D = (u, fl) => [u, R(), R(), fl ? 1 : 0], sw = u => [u, 0, 0, 0];
    const limbs = [];
    for (const sg of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const b = at(.12 + k * .075, sg * .9, 0), out = sg * (2.5 + k * .25), lean = -1.0 + k * .75;
        const t = spine.getTangent(.12 + k * .075), nx = -t.y, ny = t.x, P = (o, l, z) => [b[0] + nx * o + t.x * l, b[1] + ny * o + t.y * l, z];
        limbs.push({ pts: [b, P(out * .42, lean * .35, .75), P(out * .8, lean * .8, .35), P(out, lean * 1.45, -.2)], w: .13, u: .12 + k * .075 });
      }
      const h = at(.03, sg * .8, 0), q = (a, c, z) => [h[0] + a, h[1] + c, z];
      limbs.push({ pts: sg > 0 ? [h, q(.1, 1.2, .4), q(-.7, 2.3, .3), q(-2.1, 2.7, .1)] : [h, q(-.6, -1.2, .4), q(-1.9, -1.9, .3), q(-3.3, -1.7, .1)], w: .2, u: 0, claw: sg });
    }
    limbs.forEach(l => { l.c = new THREE.CatmullRomCurve3(l.pts.map(p => new THREE.Vector3(...p))); });
    const lw = (l, v) => l.w * (1.15 - v * .8) * (.75 + .25 * Math.abs(Math.sin(v * 3 * PI)));
    const limbPt = (l, v, a) => { const p = l.c.getPoint(v), r = lw(l, v); return [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z + Math.sin(a * 2) * r * .4]; };
    const clawPt = (l, side, v, k) => { // 三日月形の鋏
      const e = l.c.getPoint(1), t = l.c.getTangent(.97), bend = Math.sin(v * PI * .86) * (side > 0 ? .62 : .5), len = 2.1 * v, w = k * .3 * Math.sin(Math.min(1, v * 1.1 + .12) * PI) ** .8;
      const o = side * (bend + w * 1), q = Math.atan2(t.y, t.x) + l.claw * .12, x = len, y = o;
      return [e.x + Math.cos(q) * x - Math.sin(q) * y, e.y + Math.sin(q) * x + Math.cos(q) * y, e.z + .1 * k];
    };
    for (let i = 0; i < 60; i++) { const p = at(.2, 0, 0); f.pt([p[0] + G() * .09, p[1] + G() * .09, .75 + G() * .08], [1, .4, .2], i ? .3 : 2.6, sw(.2)); } // アンタレス
    [.02, .1, .3, .42, .55, .66, .76, .86, .93].forEach(u => { const p = at(u, 0, 1); f.pt(p, [1, .6, .35], 1.1, sw(u)); });
    const surf = fl => {
      const q = R(); let p, u = 0;
      if (q < .6) { u = Math.pow(R(), .9); p = at(u, R() * 2 - 1, 1); }
      else if (q < .84) { const l = limbs[Math.floor(R() * limbs.length)]; u = l.u; p = limbPt(l, R(), R() * TAU); }
      else { const l = limbs[R() < .5 ? 4 : 9]; p = clawPt(l, R() < .5 ? 1 : -1, R(), R()); }
      const heat = R(), c = mix3(Rb, heat > .8 ? Y : O, heat * heat * (fl ? .9 : .7));
      f.pt(p, mul(c, fl ? .34 : .2 + .4 * R()), fl ? .09 + .16 * R() * R() : .055 + .08 * Math.pow(R(), 3), D(u, fl));
    };
    f.fill([[54, () => surf(false)], [46, () => surf(true)]]);
    for (let j = -5; j <= 5; j++) f.curve(u => at(u, j / 5, 1), 150, u => mul(mix3(O, Rb, Math.min(1, u * 1.4)), Math.abs(j) === 5 ? .85 : .3), sw, 0, 1);
    for (let j = 0; j < 72; j++) { const u = .02 + .94 * j / 71, main = j % 6 === 0; f.curve(s => at(u, s * 2 - 1, 1), 10, mul(main ? Y : Rb, main ? .5 : .26), sw(u), u * .9, u * .9 + .1); }
    limbs.forEach(l => {
      for (let j = 0; j < 5; j++) f.curve(v => limbPt(l, v, j / 5 * TAU), 26, mul(O, .4), sw(l.u), .2, .8);
      for (let j = 0; j < 12; j++) f.curve(a => limbPt(l, j / 12, a * TAU), 7, mul(Rb, .45), sw(l.u), .3, .8);
      if (l.claw) for (const s of [1, -1]) for (let k = 0; k <= 4; k++) f.curve(v => clawPt(l, s, v, k / 4), 22, mul(k === 0 || k === 4 ? Y : O, k === 0 || k === 4 ? .6 : .28), sw(0), .5, 1);
    });
    return f.done();
  }

  /* 4 ── サウザンクロス: 川の中から一本の木のように立つ十字架 */
  function cross(n) {
    const f = new Figure(n), H = 15.6, Y0 = 11.2, A = 4.6;
    const hue = h => [.5 + .5 * Math.cos(TAU * h), .5 + .5 * Math.cos(TAU * (h - .33)), .5 + .5 * Math.cos(TAU * (h - .67))];
    const jewel = () => { const q = R(); return q < .5 ? mix3([.12, .5, 1], [.5, .85, 1], R()) : q < .76 ? [1, .42, .08] : hue(R()); };
    const rt = y => .34 + 1.7 * Math.exp(-y * .75) + .16 * Math.sin(y * 1.1) ** 2 * .5 + (y > Y0 ? .05 * Math.sin((y - Y0) * 2) : 0);
    const trunk = (y, a) => { const r = rt(y) * (1 + .14 * Math.cos(a * 4 + y * .6)); return [Math.cos(a + y * .16) * r, y, Math.sin(a + y * .16) * r]; };
    const ra = x => .3 + .13 * Math.max(0, x - 3.7);
    const arm = (sg, x, a) => { const r = ra(x) * (1 + .14 * Math.cos(a * 4 + x)); return [sg * x, Y0 + Math.cos(a + x * .3) * r, Math.sin(a + x * .3) * r]; };
    [[0, H + .2], [A + .3, Y0], [-A - .3, Y0], [0, Y0], [0, 3.6]].forEach((s, i) => { for (let j = 0; j < 20; j++) f.pt([s[0] + G() * .06, s[1] + G() * .06, .4], [[.7, .9, 1], [.6, .85, 1], [.75, .9, 1], [1, .95, .85], [1, .6, .25]][i], j ? .3 : [1.5, 1.2, 1.2, 1.7, 1.1][i]); });
    f.fill([
      [34, () => f.pt(trunk(H * Math.pow(R(), 1.1), R() * TAU), mul(jewel(), .35 + .5 * R()), .06 + .2 * Math.pow(R(), 7))],
      [17, () => f.pt(arm(R() < .5 ? 1 : -1, R() * A, R() * TAU), mul(jewel(), .35 + .5 * R()), .06 + .2 * Math.pow(R(), 7))],
      [35, () => { // 青じろい雲の環
        const a = R() * TAU, k = .7 + .3 * Math.sin(a * 5) * Math.sin(a * 3 + 1), r = 5.7 + G() * .3 * k, m = R() < .25;
        f.pt([Math.cos(a) * r, Y0 + Math.sin(a) * r, G() * .4 * k], mul([.5, .74, 1], m ? .06 : .10 + .24 * R()), m ? .5 : .05 + .08 * R(), [1, Y0, 0, 0]);
      }],
      [14, () => { const y = R() * H, a = R() * TAU, r = rt(y) + Math.abs(G()) * 1.3; f.pt([Math.cos(a) * r, y, Math.sin(a) * r], mul(jewel(), .3 * R()), .05 + .06 * R()); }]]);
    for (let j = 0; j < 22; j++) {
      const a = j / 22 * TAU, c = u => mul(mix3([.1, .45, 1], [.5, .9, 1], u), .30);
      f.curve(u => trunk(H * u, a), 90, c, null, 0, .7);
      for (const sg of [1, -1]) f.curve(u => arm(sg, A * u, a), 24, mul([.4, .8, 1], .28), null, .55, .85);
    }
    for (let j = 0; j < 80; j++) { const y = H * j / 79; f.curve(u => trunk(y, u * TAU), 18, mul(hue(j * .09), .28), null, y / H * .7, y / H * .7 + .1); }
    for (let j = 0; j < 24; j++) for (const sg of [1, -1]) f.curve(u => arm(sg, A * j / 23, u * TAU), 12, mul(hue(j * .13), .28), null, .55 + j * .012, .65 + j * .012);
    for (let j = 0; j < 9; j++) f.curve(u => { const a = u * TAU, r = 5.35 + j * .09 + .06 * Math.sin(a * 7 + j); return [Math.cos(a) * r, Y0 + Math.sin(a) * r, Math.sin(a * 3 + j) * .15]; }, 130, mul(j === 4 ? [1, .85, .55] : [.5, .78, 1], j === 4 ? .6 : .25), [1, Y0, 0, 0], .4, 1);
    for (let j = 0; j < 48; j++) { const a = j / 48 * TAU, L = j % 4 ? .5 : 1.2; f.curve(u => [Math.cos(a) * (6.3 + L * u), Y0 + Math.sin(a) * (6.3 + L * u), 0], 2, u => mul([.6, .85, 1], .4 * (1 - u)), [1, Y0, 0, 0], .8, 1); }
    return f.done();
  }

  /* 5 ── 石炭袋: 粒子は (角度, 位相, 厚み) だけ持ち、落ち込みはシェーダーで */
  function coalsack(n) {
    const f = new Figure(n), Bl = [.42, .52, 1], Em = [1, .5, .2];
    f.fill([[78, () => f.pt([R() * TAU, R(), G()], mul(mix3(Bl, Em, R() ** 3), .25 + .6 * R()), .05 + .11 * Math.pow(R(), 4), [0, R(), .4 + R() * .8, 1])],
      [22, () => f.pt([R() * TAU, R(), G() * .3], mul([1, .72, .45], .3 + .4 * R()), .05 + .05 * R(), [1, R(), 1, 1])]]);
    for (let j = 0; j < 54; j++) {
      const a0 = j / 54 * TAU + G() * .1, r1 = 5 + 9 * R();
      f.curve(u => { const r = mix(r1, 3.35, u), a = a0 + 9 / Math.pow(r, .9); return [Math.cos(a) * r, Math.sin(a) * r, 0]; }, 34, u => mul(mix3(Bl, Em, u * u), .05 + .24 * u * Math.sin(Math.min(1, u * 1.05) * PI * .9 + .2)), [2, 0, 0, 0], .1, 1);
    }
    return f.done();
  }

  /* ── 汽車 ── */
  function wheel(r, spokes, mats, red) {
    const k = new Parts();
    k.add(new T.TorusGeometry(r - .035, .045, 10, 44), 0, { edge: false });
    k.add(cylZ(r * .2, .12, 16), 1); k.add(new T.TorusGeometry(r * .82, .018, 6, 40), 1, { edge: false });
    for (let i = 0; i < spokes; i++) { const a = i / spokes * 2 * PI; k.add(box(r * .78, .04, .035), red ? 4 : 0, { at: [Math.cos(a) * r * .5, Math.sin(a) * r * .5, 0], rot: [0, 0, a], edge: false }); k.line([[Math.cos(a) * r * .2, Math.sin(a) * r * .2, .03], [Math.cos(a) * r * .85, Math.sin(a) * r * .85, .03]]); }
    if (red) k.add(new T.CylinderGeometry(r * .8, r * .8, .05, 20, 1, false, 0, 1.3).rotateX(PI / 2), 0, { at: [0, 0, 0] });
    for (const q of [r, r - .08]) { const c = []; for (let i = 0; i <= 44; i++) c.push([Math.cos(i / 44 * 2 * PI) * q, Math.sin(i / 44 * 2 * PI) * q, .05]); k.line(c, q !== r); }
    const g = k.group(mats, 0); g.userData.r = r; return g;
  }
  const roofShape = (w, h, eave) => { const s = new T.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(-w * .92, h * .72, -w * .45, h * .94); s.quadraticCurveTo(0, h * 1.06, w * .45, h * .94); s.quadraticCurveTo(w * .92, h * .72, w, 0); s.lineTo(w, -eave); s.lineTo(-w, -eave); s.closePath(); return s; };
  const roof = (w, h, len, eave = .05) => new T.ExtrudeGeometry(roofShape(w, h, eave), { depth: len, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -len / 2).rotateY(PI / 2);

  function loco(mats) {
    const k = new Parts();
    k.add(cylX(.56, 3.5, 44), 0, { at: [.45, 1.5, 0] }).add(cylX(.61, .95, 44), 0, { at: [2.62, 1.5, 0] });
    k.add(cylX(.54, .1, 44, .5), 0, { at: [3.14, 1.5, 0] }).add(new T.SphereGeometry(.46, 28, 12, 0, 2 * PI, 0, PI / 2).rotateZ(-PI / 2), 0, { at: [3.17, 1.5, 0], scale: [.34, 1, 1], edge: false });
    k.add(new T.TorusGeometry(.13, .018, 8, 24).rotateY(PI / 2), 1, { at: [3.38, 1.5, 0], edge: false }).add(cylX(.03, .14, 8), 1, { at: [3.36, 1.5, 0] });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; k.add(new T.SphereGeometry(.026, 6, 5), 1, { at: [3.2, 1.5 + Math.sin(a) * .5, Math.cos(a) * .5], edge: false }); }
    for (const x of [-1.0, -.15, .75, 1.55, 2.14, 3.08]) k.add(new T.TorusGeometry(x > 2 ? .618 : .572, .02, 8, 48).rotateY(PI / 2), 1, { at: [x, 1.5, 0], edge: false });
    // 煙突・蒸気溜め・汽笛
    k.add(new T.LatheGeometry([[.27, 0], [.2, .1], [.17, .3], [.19, .62], [.24, .84], [.34, .96], [.36, 1.02], [.3, 1.06], [.2, 1.0]].map(p => new T.Vector2(...p)), 28), 0, { at: [2.6, 2.04, 0], edge: 40 });
    k.add(new T.TorusGeometry(.345, .024, 8, 32).rotateX(PI / 2), 1, { at: [2.6, 3.04, 0], edge: false });
    k.add(new T.LatheGeometry([[.4, 0], [.32, .08], [.3, .36], [.24, .52], [.12, .61], [0, .63]].map(p => new T.Vector2(...p)), 28), 1, { at: [1.15, 2.0, 0], edge: false });
    k.add(new T.LatheGeometry([[.36, 0], [.28, .07], [.27, .28], [.2, .4], [0, .46]].map(p => new T.Vector2(...p)), 24), 0, { at: [.1, 2.0, 0], edge: 40 });
    k.add(new T.CylinderGeometry(.03, .045, .4, 10), 1, { at: [-.72, 2.2, .14] }).add(new T.SphereGeometry(.06, 10, 8), 1, { at: [-.72, 2.43, .14], edge: false });
    // 前照灯
    k.add(cylX(.17, .3, 24), 1, { at: [3.02, 2.28, 0] }).add(new T.CircleGeometry(.145, 24).rotateY(PI / 2), 3, { at: [3.18, 2.28, 0], edge: false }).add(box(.18, .16, .1), 0, { at: [2.98, 2.1, 0] });
    // 運転室
    k.add(box(1.5, .85, 1.66), 6, { at: [-1.95, 1.32, 0], gold: 1 });
    for (const x of [-2.66, -1.95, -1.24]) for (const z of [.8, -.8]) k.add(box(.09, .85, .06), 6, { at: [x, 2.12, z], gold: 1 });
    k.add(box(.05, .85, 1.55), 6, { at: [-1.24, 2.1, 0] });
    for (const z of [.6, -.6]) k.add(new T.PlaneGeometry(.32, .42).rotateY(PI / 2), 2, { at: [-1.205, 2.2, z * .92], id: 1 });
    for (const s of [1, -1]) k.add(new T.PlaneGeometry(1.36, .74).rotateY(s > 0 ? 0 : PI), 2, { at: [-1.95, 2.14, s * .7], id: s > 0 ? 9 : 10, edge: false });
    k.add(roof(.98, .36, 1.95), 5, { at: [-1.98, 2.56, 0], gold: 1 });
    // 歩み板・台枠・緩衝梁
    k.add(box(4.5, .05, 1.74), 0, { at: [.95, 1.0, 0], gold: 1 }).add(box(5.9, .24, .84), 0, { at: [.3, .72, 0] });
    k.add(box(.12, .32, 1.8), 4, { at: [3.28, .74, 0], gold: 1 });
    for (const z of [.58, -.58]) k.add(cylX(.06, .24, 14), 0, { at: [3.44, .76, z] }).add(cylX(.15, .04, 22), 1, { at: [3.57, .76, z] });
    for (let i = -6; i <= 6; i++) k.add(cylX(.018, .52, 6), 1, { at: [3.42, .33, i * .115], rot: [0, 0, -.7], edge: false });
    k.add(box(.05, .05, 1.5), 1, { at: [3.6, .16, 0] });
    for (const z of [.82, -.82]) {
      k.add(cylX(.25, .82, 28), 0, { at: [2.3, .62, z] }).add(cylX(.255, .05, 28), 1, { at: [2.72, .62, z] }).add(cylX(.255, .05, 28), 1, { at: [1.88, .62, z] });
      k.add(cylX(.03, 1.3, 8), 1, { at: [1.3, .62, z] });
      k.add(cylX(.022, 4.3, 8), 1, { at: [.95, 1.74, z * .74], edge: false });
      k.add(cylX(.045, 2.6, 10), 0, { at: [1.0, 1.24, z * .86], edge: false });
    }
    const g = k.group(mats, 1500); g.userData.wheels = [];
    for (const z of [.62, -.62]) {
      [-1.05, .1, 1.25].forEach(x => { const w = wheel(.52, 14, mats, true); w.position.set(x, .52, z); if (z < 0) w.rotation.y = PI; w.userData.s = z < 0 ? -1 : 1; g.add(w); g.userData.wheels.push(w); });
      const w = wheel(.28, 9, mats); w.position.set(2.75, .28, z); if (z < 0) w.rotation.y = PI; w.userData.s = z < 0 ? -1 : 1; g.add(w); g.userData.wheels.push(w);
      const r = new Parts(); r.add(box(2.5, .085, .045), 1); for (const x of [-1.15, 0, 1.15]) r.add(cylZ(.075, .07, 14), 1, { at: [x, 0, 0] });
      const rod = r.group(mats, 0); rod.userData.z = z * 1.2; rod.userData.o = z < 0 ? PI / 2 : 0; g.add(rod); (g.userData.rods = g.userData.rods || []).push(rod);
      const c = new Parts(); c.add(box(1, .07, .04), 1); const con = c.group(mats, 0); con.userData.z = z * 1.29; con.userData.o = rod.userData.o; g.add(con); (g.userData.cons = g.userData.cons || []).push(con);
    }
    return g;
  }
  function bogies(g, xs, r, mats) { g.userData.wheels = []; for (const x of xs) for (const z of [.6, -.6]) { const w = wheel(r, 9, mats); w.position.set(x, r, z); if (z < 0) w.rotation.y = PI; w.userData.s = z < 0 ? -1 : 1; g.add(w); g.userData.wheels.push(w); } return g; }
  function tender(mats) {
    const k = new Parts();
    k.add(box(2.15, .85, 1.6), 6, { at: [0, 1.28, 0], gold: 1 }).add(box(2.25, .1, 1.7), 0, { at: [0, .82, 0], gold: 1 }).add(box(2.25, .06, 1.7), 1, { at: [0, 1.72, 0] });
    for (let i = 0; i < 46; i++) { const x = (Kit.rnd() - .5) * 1.8, z = (Kit.rnd() - .5) * 1.25; k.add(new T.IcosahedronGeometry(.13 + .1 * Kit.rnd(), 0), 0, { at: [x, 1.76 + .3 * (1 - Math.abs(x)) * (1 - z * z), z], rot: [i, i * 2, i * 3], edge: i % 5 ? false : 1 }); }
    k.add(box(2.1, .12, .9), 0, { at: [0, .68, 0] });
    return bogies(k.group(mats, 420), [-.7, 0, .7], .3, mats);
  }
  function car(mats, no, last) {
    const k = new Parts(), L = 5.1;
    k.add(box(L, .72, 1.7), 6, { at: [0, 1.12, 0], gold: 1 }).add(box(L, .2, 1.7), 6, { at: [0, 2.12, 0], gold: 1 }).add(box(L + .5, .1, 1.76), 0, { at: [0, .74, 0], gold: 1 });
    k.add(box(L, .6, 1.4), 0, { at: [0, 1.75, 0], edge: false });
    const W = 7, dx = L / W;
    for (let i = 0; i <= W; i++) for (const z of [.82, -.82]) k.add(box(.1, .56, .06), 6, { at: [-L / 2 + i * dx + (i === 0 ? .05 : i === W ? -.05 : 0), 1.76, z], gold: 1 });
    for (let i = 0; i < W; i++) for (const s of [1, -1]) k.add(new T.PlaneGeometry(dx - .1, .54).rotateY(s > 0 ? 0 : PI), 2, { at: [-L / 2 + (i + .5) * dx, 1.75, s * .8], id: no === 0 && i === 4 ? 3 : 20 + no * 40 + i * 2 + (s > 0 ? 0 : 1), edge: false });
    for (const z of [.856, -.856]) { k.line([[-L / 2 + .12, .9, z], [L / 2 - .12, .9, z], [L / 2 - .12, 1.36, z], [-L / 2 + .12, 1.36, z], [-L / 2 + .12, .9, z]], 1); }
    // 二重屋根と明かり取り
    k.add(roof(.96, .2, L + .55), 5, { at: [0, 2.24, 0], gold: 1 }).add(box(L - .5, .2, .84), 6, { at: [0, 2.5, 0] }).add(roof(.52, .14, L - .2), 5, { at: [0, 2.61, 0], gold: 1 });
    for (let i = 0; i < 12; i++) for (const s of [1, -1]) k.add(new T.PlaneGeometry(.28, .1).rotateY(s > 0 ? 0 : PI), 2, { at: [-L / 2 + .55 + i * .364, 2.51, s * .425], id: 1, edge: false });
    for (const e of [1, -1]) { // 出入台の手すり
      for (const z of [-.8, -.4, .4, .8]) k.add(cylX(.018, .75, 6).rotateZ(PI / 2), 1, { at: [e * (L / 2 + .26), 1.12, z], edge: false });
      for (const z of [.6, -.6]) k.add(box(.03, .03, .4), 1, { at: [e * (L / 2 + .26), 1.5, z] });
      k.add(new T.PlaneGeometry(.42, .5).rotateY(e * PI / 2), 2, { at: [e * (L / 2 + .012), 1.76, 0], id: 1 });
    }
    if (last) for (const z of [.62, -.62]) k.add(cylX(.08, .08, 16), 7, { at: [-L / 2 - .3, 1.62, z] });
    for (const x of [-1.6, 1.6]) k.add(box(1.25, .16, 1.3), 0, { at: [x, .48, 0] });
    return bogies(k.group(mats, 900), [-2.0, -1.2, 1.2, 2.0], .27, mats);
  }
  window.Work = {
    id: 'ginga', title: '銀河鉄道の夜', by: '宮沢賢治', label: '天の川の水面を走る光の汽車と、空に浮かぶ星座の 3D シーン',
    hint: ['ドラッグで見回す', '川を押すと波紋、空を押すと流れ星'], go: '発車', next: 'ゆき', viewNames: ['川原', '先頭', '車窓', '空'],
    hole: 5, lamp: true, steam: [2.6, 3.06, 0],
    stops: [
      { n: '銀河ステーション', s: '銀河', q: ['するとどこかで、ふしぎな声が、', '銀河ステーション、銀河ステーションと', '云う声がしたと思うと'], zen: [.005, .010, .040], hor: [.045, .10, .20], a: [.16, .24, .60], b: [.60, .36, .30], key: [.50, .68, 1], y: 19, k: 2.0, int: .95 },
      { n: '白鳥の停車場', s: '白鳥', q: ['それはもう凍った北極の雲で鋳たといったらいいか、', 'すきっとした金いろの円光をいただいて、', 'しずかに永久に立っているのでした。'], zen: [.003, .015, .042], hor: [.045, .16, .21], a: [.10, .38, .50], b: [.22, .30, .62], key: [.62, .92, 1], y: 18.5, k: 2.05, int: .8 },
      { n: '鳥を捕る人', s: '鷺', q: ['がらんとした桔梗いろの空から、', 'さっき見たような鷺が、', 'まるで雪の降るように'], zen: [.016, .010, .055], hor: [.15, .10, .24], a: [.20, .14, .50], b: [.38, .20, .36], key: [.82, .76, 1], y: 17, k: 1.12, int: .95 },
      { n: '蝎の火', s: '蝎', q: ['ルビーよりも赤くすきとおり', 'リチウムよりもうつくしく酔ったようになって', 'その火は燃えているのでした。'], zen: [.010, .004, .024], hor: [.125, .020, .028], a: [.13, .03, .11], b: [.34, .07, .03], key: [1, .20, .09], y: 16.5, k: 2.35, int: .85 },
      { n: 'サウザンクロス', s: '南十字', q: ['あらゆる光でちりばめられた十字架が', 'まるで一本の木という風に', '川の中から立ってかがやき'], zen: [.003, .012, .040], hor: [.045, .13, .20], a: [.09, .30, .46], b: [.42, .36, .20], key: [.66, .88, 1], y: -.4, k: 1.72, int: .62 },
      { n: '石炭袋', s: '石炭袋', q: ['「カムパネルラ、また僕たち二人きりになったねえ、', 'どこまでもどこまでも一緒に行こう。」'], zen: [.002, .003, .012], hor: [.028, .036, .075], a: [.10, .12, .30], b: [.24, .13, .12], key: [.55, .60, .95], y: 18.5, k: 1.95, int: 1 }
    ],
    // 姿の動き。粒子の種類は d、姿の番号は m
    anim: `
  if(m<.5){ p.xz=r2(p.xz,uT*.045); p.y+=.1*sin(length(p.xz)*1.3-uT*.6); p.yz=r2(p.yz,.52); p.xy=r2(p.xy,.36); }
  else if(m<1.5){
    float s=abs(d.x),w=sin(uT*1.15-s*1.7);
    p.z+=pow(s,1.4)*2.6*w+.25*sin(uT*1.15+2.6); p.y*=1.-.13*s*(1.+w); p.x-=.35*s*s*w;
    p.yz=r2(p.yz,-.22); p.xz=r2(p.xz,.24); p.xy=r2(p.xy,-.5);
    p.y+=.35*sin(uT*.45);
  } else if(m<2.5){
    float a=h1(d.x*13.+1.),b=h1(d.x*13.+2.),c=h1(d.x*13.+3.),e=h1(d.x*13.+4.);
    float fl=fract(a+uT*.022*(.6+b*.8)),g=b*6.283+uT*(.16+.12*c)+fl*4.;
    float sp=mix(3.,17.,c)*(.55+.55*fl),flap=sin(uT*(3.4+2.*e)+a*30.);
    p.y+=flap*abs(d.y)*.75-abs(d.y)*.05; p.z*=1.-.18*abs(flap)*abs(d.y);
    p.xy=r2(p.xy,-.22); p*=1.1+1.5*e*e+.5*c;
    p.xz=r2(p.xz,-(g+1.5708)+3.1416*step(1.,0.));
    p+=vec3(cos(g)*sp*1.25,mix(15.,-17.5,fl),sin(g)*sp*.7);
    f=smoothstep(0.,.12,fl)*(1.-smoothstep(.9,1.,fl));
  } else if(m<3.5){
    float u=d.x; p.xy+=vec2(sin(uT*.7-u*3.5),cos(uT*.55-u*3.))*u*u*.42; p.z+=u*u*sin(uT*.5)*.7;
    if(d.w>.5){ float l=fract(d.y+uT*(.16+.22*d.z));
      p.y+=l*(1.+3.8*d.z*d.z); p.x+=sin(p.y*1.7+uT*1.6+d.y*9.)*.5*l; p.z+=sin(p.y*1.3+d.z*20.)*.5*l; f=(1.-l)*(1.-l)*smoothstep(0.,.08,l)*1.5; }
    p.yz=r2(p.yz,-.3); p.xz=r2(p.xz,-.22);
  } else if(m<4.5){
    if(d.x>.5){ p.y-=d.y; p.xy=r2(p.xy,uT*.035); p.y+=d.y; }
    p.xz=r2(p.xz,.24*sin(uT*.13)-.2);
  } else {
    if(d.x<1.5){ float l=fract(p.y+uT*.018*(.6+d.z)),r=d.x>.5?3.25+p.z*.35*l:3.2+12.*pow(1.-l,1.4)*(.45+.55*d.y);
      float a=p.x+11./pow(r,.9)+uT*.12*(4./r); f=smoothstep(0.,.15,l)*(1.-smoothstep(.93,1.,l));
      p=vec3(cos(a)*r,sin(a)*r,d.x>.5?0.:p.z*.09*r); }
    else { float a=uT*.05; p.xy=r2(p.xy,a); }
    p.y*=.86; p.xy=r2(p.xy,.3);
  }
`,
    figures: n => [galaxy, swan, herons, scorpion, cross, coalsack].map(g => g(n)),
    vehicle: {
      build(mats) {
        const list = [{ g: loco(mats), s: 1.8, h: 1.6 }, { g: tender(mats), s: -2.2, h: .8 }];
        for (let i = 0; i < 3; i++) list.push({ g: car(mats, i, i === 2), s: -6.35 - i * 5.85, h: 1.7 });
        return list;
      },
      pose(list, path, dist) {
        for (const v of list) {
          const a = path(v.s + v.h), b = path(v.s - v.h), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
          v.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .04 + .008 * Math.sin(dist * 3.9 + v.s), (a[2] + b[2]) / 2);
          v.g.rotation.set(.006 * Math.sin(dist * 1.7 + v.s), Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), 'YZX');
          for (const w of v.g.userData.wheels) w.rotation.z = -w.userData.s * (dist / w.userData.r % (2 * PI)) + (w.userData.s < 0 ? PI / 2 : 0);
        }
        const u = list[0].g.userData, th = -(dist / .52) % (2 * PI);
        u.rods.forEach(r => { const a = th + r.userData.o; r.position.set(.1 + Math.cos(a) * .25, .52 + Math.sin(a) * .25, r.userData.z); });
        u.cons.forEach(c => { // 主連棒: 動輪のピンとクロスヘッドを結ぶ
          const a = th + c.userData.o, px = .1 + Math.cos(a) * .25, py = .52 + Math.sin(a) * .25, qy = .62, L = 1.55, qx = px + Math.sqrt(L * L - (qy - py) ** 2);
          c.position.set((px + qx) / 2, (py + qy) / 2, c.userData.z); c.rotation.z = Math.atan2(qy - py, qx - px); c.scale.x = L;
        });
      }
    }
  };
})();
