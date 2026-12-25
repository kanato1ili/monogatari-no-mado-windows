/* 竹取物語: 光る竹林の水辺を、月へ昇っていく牛車と天人たち。
   +x が進行方向、y=0 が雲の上面。材質番号は works/ginga.js と同じ */
(function () {
  if (!window.THREE) return;
  const { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, Figure, Parts, box, cylX, cylZ } = Kit, T = THREE;
  const Au = [1, .76, .34], Mi = [.30, 1, .62], Yu = [1, .93, .74], Be = [1, .34, .30], Ao = [.40, .66, 1], Mu = [.72, .46, 1];
  const V = a => new T.Vector3(...a), curve3 = a => new T.CatmullRomCurve3(a.map(V)), xyz = p => [p.x, p.y, p.z];

  /* 0 ── もと光る竹 */
  function bamboo(n) {
    const f = new Figure(n), H = 17, ST = [];
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = i ? 1.6 + 1.05 * Math.sqrt(i) * 1.5 : 0; ST.push({ x: Math.cos(a) * r * 1.5, z: Math.sin(a) * r, h: i ? H * (.62 + .45 * R()) : H, r: i ? .16 + .1 * R() : .42, l: (R() - .5) * 1.6, lit: !i }); }
    const at = (s, v, a) => { const y = v * s.h, r = s.r * (1 - v * .55), b = v * v * s.l; return [s.x + b * 2 + Math.cos(a) * r, y, s.z + Math.sin(a) * r]; };
    const leaf = (s, v, a, L, t, w) => { const o = at(s, v, a), dr = -.5 * t * t * L; return [o[0] + Math.cos(a) * L * t - Math.sin(a) * w, o[1] + .35 * L * t + dr, o[2] + Math.sin(a) * L * t + Math.cos(a) * w]; };
    for (let i = 0; i < 70; i++) f.pt([G() * .16, 4.1 + G() * .5, G() * .16 + .3], Yu, i ? .5 : 5.5);   // 筒の中の光
    f.fill([
      [30, () => { const s = ST[Math.floor(R() * ST.length)], v = R(); f.pt(at(s, v, R() * TAU), mul(s.lit ? mix3(Yu, Mi, Math.min(1, Math.abs(v * H - 4.1) / 5)) : Mi, .25 + .45 * R()), .05 + .1 * R() ** 4, [0, v, 0, 0]); }],
      [44, () => { const s = ST[Math.floor(R() * ST.length)], v = .38 + .62 * R(), t = R(); f.pt(leaf(s, v, R() * TAU, 1.1 + 1.7 * R(), t, G() * .05), mul(mix3(Mi, Au, R() * .35), .14 + .4 * R()), .05 + .07 * R(), [0, v, 0, 0]); }],
      [26, () => { const l = R() ** 1.6, a = R() * TAU, r = .4 + 5.5 * l; f.pt([Math.cos(a) * r, 4.1 + G() * 2.6 * l + 1.5 * l, Math.sin(a) * r], mul(mix3(Yu, Au, l), .5 * (1 - l) + .12), .05 + .07 * R(), [1, R(), R(), 0]); }]]);
    ST.forEach((s, k) => {
      const c = s.lit ? v => mul(mix3(Yu, Mi, Math.min(1, Math.abs(v * H - 4.1) / 4)), .7) : mul(Mi, .3), N = s.lit ? 12 : 5, d = v => [0, v, 0, 0];
      for (let j = 0; j < N; j++) f.curve(v => at(s, v, j / N * TAU), 30, c, d, k * .02, .6 + k * .02);
      const M = Math.round(s.h / 1.35);
      for (let j = 1; j < M; j++) for (const e of [-.05, .05]) f.curve(u => { const p = at(s, j / M, u * TAU); return [s.x + (j / M) ** 2 * s.l * 2 + (p[0] - s.x - (j / M) ** 2 * s.l * 2) * 1.18, p[1] + e, s.z + (p[2] - s.z) * 1.18]; }, 12, mul(s.lit ? Yu : Mi, s.lit ? .7 : .45), d(j / M), j / M * .6, j / M * .6 + .1);
      for (let j = 0; j < 34; j++) { const v = .36 + .64 * j / 33, a = j * 2.4 + k, L = 1 + 1.5 * R(); for (const w of [.055, -.055]) f.curve(t => leaf(s, v, a, L, t, w * Math.sin(t * PI)), 6, mul(mix3(Mi, Au, R() * .3), .36), d(v), v * .7, v * .7 + .25); }
    });
    return f.done();
  }

  /* 1 ── 蓬莱の玉の枝: 銀の根、金の茎、白い玉の実 */
  function branch(n) {
    const f = new Figure(n), Ag = [.78, .88, 1], main = curve3([[-5.2, -5.4, 0], [-3.6, -2.4, .3], [-1.5, -.6, 0], [.4, 1.6, -.3], [2.4, 3.2, .2], [4.6, 5.8, 0]]);
    const tw = [], fr = [];
    const add = (c, w) => { tw.push({ c, w }); };
    add(main, .3);
    for (let i = 0; i < 13; i++) {
      const u = .16 + .8 * i / 12, o = main.getPoint(u), s = i % 2 ? 1 : -1, L = 3.9 - 1.9 * u, a = .75 + s * (1.05 + .2 * R());
      const e = [o.x + Math.cos(a) * L, o.y + Math.sin(a) * L - .5, o.z + G() * .7], m = [mix(o.x, e[0], .5) - s * .25, mix(o.y, e[1], .5) + .5, mix(o.z, e[2], .5)], c = curve3([xyz(o), m, e]); add(c, .12); fr.push([e, .40 + .14 * R()]);
      for (let k = 0; k < 3; k++) { const p = c.getPoint(.3 + k * .25), q = [p.x + (R() - .5) * 1.5, p.y - .7 - R() * .7, p.z + G() * .3]; add(curve3([xyz(p), [mix(p.x, q[0], .6), p.y - .2, p.z], q]), .04); fr.push([q, .2 + .13 * R()]); }
    }
    fr.push([[4.7, 6.1, 0], .62]);
    for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * .32, L = 1.3 + .8 * R(); add(curve3([[-5.2, -5.4, 0], [-5.2 + Math.cos(a) * L * .5, -5.4 + Math.sin(a) * L * .4, G() * .3], [-5.2 + Math.cos(a) * L * 1.3, -5.6 + Math.sin(a) * L, G() * .6]]), .1); }
    const tube = (t, v, a) => { const p = t.c.getPoint(v), g = t.c.getTangent(v), r = t.w * (1.1 - v * .65); return [p.x - g.y * Math.cos(a) * r, p.y + g.x * Math.cos(a) * r, p.z + Math.sin(a) * r]; };
    const cl = t => t >= tw.length - 9 ? Ag : Au, ball = (b, r) => { const z = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - z * z) * r; return [b[0] + Math.cos(a) * q, b[1] + z * r, b[2] + Math.sin(a) * q]; };
    fr.forEach(([p, r]) => f.pt(p, mul(Yu, .5), r * 4.6));
    f.fill([
      [34, () => { const k = R() < .4 ? 0 : Math.floor(R() * tw.length); f.pt(tube(tw[k], R(), R() * TAU), mul(cl(k), .3 + .5 * R()), .05 + .11 * R() ** 5); }],
      [44, () => { const [p, r] = fr[Math.floor(R() * fr.length)]; f.pt(ball(p, r), mul(mix3([1, 1, 1], R() < .5 ? Ao : Be, R() * .5), .3 + .5 * R()), .05 + .06 * R()); }],
      [22, () => { const [p, r] = fr[Math.floor(R() * fr.length)], l = R() ** 2; f.pt(ball(p, r * (1 + 3 * l)), mul(Yu, .3 * (1 - l)), .05 + .07 * R()); }]]);
    tw.forEach((t, k) => { const N = k ? 5 : 12; for (let j = 0; j < N; j++) f.curve(v => tube(t, v, j / N * TAU + v * 3), k ? 14 : 70, mul(cl(k), k ? .5 : .55), null, k ? .3 + (k % 13) * .03 : 0, k ? .7 + (k % 13) * .02 : .7); });
    fr.forEach(([p, r], k) => { for (let j = 0; j < 7; j++) { const a = j / 7 * PI; f.curve(u => { const t = u * TAU; return [p[0] + Math.cos(t) * r * Math.cos(a), p[1] + Math.sin(t) * r, p[2] + Math.cos(t) * r * Math.sin(a)]; }, 20, mul([.9, .95, 1], .34), null, .6, .8 + (k % 5) * .04); } });
    return f.done();
  }

  /* 2 ── 龍の頸の玉 */
  function dragon(n) {
    const f = new Figure(n), Gr = [.16, .86, .74], Te = [.24, .56, 1];
    const sp = curve3([[8.6, -4.2, -1.5], [6.2, -5.2, 0], [3.4, -3.8, 1], [3.6, -.6, .4], [6.2, 1.2, -1], [5.4, 4.4, -1.6], [1.6, 4.9, -.6], [-1.2, 2.2, .9], [-.6, -1.4, 1.2], [-3.4, -3.4, .4], [-6.0, -1.2, 0], [-5.6, 2.2, .3], [-7.0, 3.9, .8]]);
    const N = 260, fr = []; for (let i = 0; i <= N; i++) { const t = sp.getTangent(i / N), a = new T.Vector3(-t.y, t.x, 0).normalize(); fr.push({ p: sp.getPoint(i / N), a, b: t.clone().cross(a).normalize(), t }); }
    const wd = u => .04 + .72 * Math.sin(Math.min(1, u * 1.25) * PI * .5) * (1 - .38 * Math.max(0, (u - .8) / .2));
    const at = (u, a, k = 1) => { const q = fr[Math.max(0, Math.min(N, Math.round(u * N)))], r = wd(u) * k, c = Math.cos(a) * r, s = Math.sin(a) * r; return [q.p.x + q.a.x * c + q.b.x * s, q.p.y + q.a.y * c + q.b.y * s, q.p.z + q.a.z * c + q.b.z * s]; };
    const D = u => [1 - u, 0, 0, 0], hc = [1e-3, 0, 0, 0], E = fr[N].p, h = (x, y, z = 0) => [E.x - x, E.y + y, E.z + z];
    const body = (u, a) => mix3(mix3(Te, Gr, u), Au, Math.max(0, -Math.cos(a)) * .55);
    [[Be, 0], [Au, 1], [[1, 1, 1], 2], [Mi, 3], [Ao, 4]].forEach(([c, i]) => { const a = i / 5 * TAU; for (let k = 0; k < 14; k++) f.pt(h(-.6 + Math.cos(a) * .42 + G() * .04, -2.4 + Math.sin(a) * .42 + G() * .04, .8), c, k ? .34 : 1.9, hc); });   // 五色の玉
    f.pt(h(-.6, -2.4, .8), Yu, 4.2, hc);
    f.fill([
      [66, () => { const u = R() ** .85, a = R() * TAU; f.pt(at(u, a), mul(body(u, a), .22 + .5 * R()), .05 + .1 * R() ** 4, D(u)); }],
      [16, () => { const u = R(), l = R(); f.pt(at(u, G() * .25, 1 + l * .9), mul(Au, .4 * (1 - l) + .1), .05 + .06 * R(), D(u)); }],
      [18, () => { const u = R(), a = R() * TAU; f.pt(at(u, a, 1.3 + 2.6 * R()), mul(mix3(Ao, Mu, R()), .2 * R()), .06 + .2 * R() * R(), D(u)); }]]);
    for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; f.curve(u => at(u, a), 220, u => mul(body(u, a), .32), D, 0, .85); }
    for (let i = 0; i < 150; i++) { const u = .02 + .97 * i / 149; for (const o of [0, 1]) f.curve(v => at(u + .010 * Math.abs(Math.sin(v * PI * 8 + o * PI / 2)), v * TAU), 32, mul(mix3(Te, Gr, u), .15), D(u), u * .85, u * .85 + .05); }   // 鱗
    for (let i = 0; i < 90; i++) { const u = .04 + .94 * i / 89; f.curve(v => at(u - .014 * v, 0, 1 + .75 * v), 3, v => mul(Au, .6 - .4 * v), D(u), u * .85, u * .85 + .08); }   // 背びれ
    [.30, .44, .66, .78].forEach((u, k) => { for (const s of [1, -1]) { const o = at(u, PI + s * .9), e = [o[0] + (k % 2 ? 1 : -1) * 1.1, o[1] - 1.2, o[2] + s * .7]; for (const w of [-.09, 0, .09]) f.curve(v => [mix(o[0], e[0], v) + w + .3 * Math.sin(v * PI), mix(o[1], e[1], v), mix(o[2], e[2], v)], 8, mul(Gr, .55), D(u), .5, .8); for (let c = 0; c < 4; c++) f.curve(v => [e[0] - .5 * v * Math.cos(c * .6 - .6), e[1] - .45 * v * v - .1 * c * v, e[2] + (c - 1.5) * .16 * v], 4, mul(Au, .8), D(u), .75, .9); } });
    // 頭: 顎・角・ひげ・たてがみ
    const up = [[0, .62], [.6, .92], [1.05, .8], [1.4, .42], [2.2, .36], [2.75, .5], [2.95, .2], [2.6, -.02]], lo = [[2.35, -.5], [1.7, -.62], [.9, -.66], [.1, -.55]], mouth = [[2.6, -.02], [1.9, .02], [1.2, -.08], [.95, -.22], [1.5, -.36], [2.35, -.5]];
    const spl = (a, z) => new T.CatmullRomCurve3(a.map(p => V(h(p[0], p[1], z * (1 - .22 * p[0])))));
    for (const z of [-.5, -.3, -.1, .1, .3, .5]) for (const [a, c] of [[up, Gr], [lo, Gr], [mouth, Be]]) { const q = spl(a, z); f.curve(v => xyz(q.getPoint(v)), 26, mul(c, .5), hc, .8, 1); }
    for (const s of [1, -1]) {
      const ho = curve3([h(.3, .8, s * .3), h(-.5, 1.6, s * .55), h(-1.7, 1.9, s * .8), h(-2.5, 2.6, s * .9)]), hb = curve3([h(-.9, 1.72, s * .62), h(-1.1, 2.3, s * .7), h(-1.0, 2.8, s * .8)]), wh = curve3([h(2.7, .2, s * .25), h(3.6, .5, s * .7), h(3.9, -.9, s * 1.1), h(3.0, -2.1, s * 1.4), h(3.4, -3.3, s * 1.5)]);
      for (const [c, k, col] of [[ho, .06, Au], [hb, .04, Au], [wh, .015, Yu]]) for (const o of [-k, k]) f.curve(v => { const p = c.getPoint(v); return [p.x + o * (1 - v), p.y + o * (1 - v), p.z]; }, 26, mul(col, .8), hc, .85, 1);
      for (let i = 0; i < 26; i++) { const a = i / 26, o = h(-.05 - .2 * a, .9 - 1.5 * a, s * .45), L = 1.1 + R(); f.curve(v => [o[0] + L * v, o[1] + .3 * v * (1 - a * 2) + .18 * Math.sin(v * 5 + i), o[2] + s * .3 * v], 9, v => mul(mix3(Au, Be, v * .6), .5 * (1 - v)), [v => 0, 0, 0, 0].map(() => 0), .85, 1); }
      for (let i = 0; i < 14; i++) f.pt(h(1.2 + G() * .03, .5 + G() * .03, s * .36), [1, .9, .4], i ? .22 : 1.1, hc);
    }
    return f.done();
  }

  /* 3 ── 燕の子安貝 */
  function swallows(n) {
    const f = new Figure(n), In = [.36, .52, 1], Wh = [.92, .95, 1], B = 72, sh = [1, .74, .66];
    const wing = (s, u, t) => { const x = .22 - .95 * u * u - (.42 - .3 * u) * t; return [x, .03 + .1 * Math.sin(u * PI), s * (.07 + 1.35 * u)]; }, br = x => .15 * Math.sin(Math.max(0, Math.min(1, (x + .55) / 1.15)) * PI) ** .8, dt = (id, p) => [id, Math.sign(p[2]) * Math.min(1, Math.abs(p[2]) / 1.4), 0, 0], z = id => [id, 0, 0, 0];
    const S = [2, 0, 0, 0], shell = (v, a) => { const y = (v * 2 - 1) * 2.5, r = 1.75 * Math.sqrt(Math.max(0, 1 - (y / 2.5) ** 2)) * (1 + .1 * v), s = Math.sin(a), k = s > .9 ? 1 - 1.6 * (s - .9) * 3 : 1; return [Math.cos(a) * r, y, s * r * .72 * k]; };
    f.fill([
      [40, () => { const v = R(), a = R() * TAU, m = Math.sin(a * 5 + v * 9) * Math.sin(v * 17 + a * 3); f.pt(shell(v, a), mul(mix3(Wh, sh, m > .25 ? 1 : .25), .25 + .5 * R()), .05 + .08 * R() ** 3, S); }],
      [12, () => { const v = R(), a = R() * TAU, p = shell(v, a), k = 1 + R() * R() * 1.5; f.pt([p[0] * k, p[1] * k, p[2] * k], mul(Yu, .22 * R()), .06 + .12 * R(), S); }],
      [36, () => { const id = Math.floor(R() * B) / B, s = R() < .5 ? 1 : -1, p = wing(s, R(), R()); f.pt(p, mul(mix3(In, Wh, R() * .5), .3 + .5 * R()), .05 + .05 * R(), dt(id, p)); }],
      [12, () => { const id = Math.floor(R() * B) / B, x = -.55 + 1.15 * R(), a = R() * TAU, r = br(x); f.pt([x, Math.cos(a) * r, Math.sin(a) * r], mul(Math.cos(a) < 0 ? Wh : In, .6), .05, z(id)); }]]);
    for (let j = 0; j < 40; j++) f.curve(v => shell(.01 + .98 * v, j / 40 * TAU), 40, mul(mix3(Wh, sh, .4), .28), S, 0, .8);
    for (let j = 1; j < 24; j++) f.curve(u => shell(j / 24, u * TAU), 48, mul(sh, .22), S, j / 24 * .8, j / 24 * .8 + .1);
    for (let j = 0; j < 22; j++) for (const s of [1, -1]) { const y = -2 + 4 * j / 21; f.curve(t => [s * (.08 + .34 * t), y + .05 * t, 1.75 * .72 * Math.sqrt(Math.max(0, 1 - (y / 2.5) ** 2)) * .98], 2, mul(Au, .7), S, .7, 1); }
    for (let b = 0; b < B; b++) { const id = b / B, r0 = (b % 12) / 16; for (const s of [1, -1]) { for (const t of [0, 1]) f.curve(u => wing(s, u, t), 9, mul(t ? In : Wh, .7), (u, p) => dt(id, p), r0, r0 + .2); for (let k = 0; k < 8; k++) f.curve(t => wing(s, (k + .6) / 8, t), 1, mul(In, .45), (u, p) => dt(id, p), r0, r0 + .2); f.curve(t => [-.5 - .85 * t, .02, s * (.04 + .24 * t * t)], 4, mul(In, .8), z(id), r0, r0 + .2); f.curve(u => { const x = -.55 + 1.15 * u; return [x, s * br(x), 0]; }, 10, mul(s > 0 ? In : Wh, .8), z(id), r0, r0 + .2); } }
    return f.done();
  }

  /* 4 ── 月の都: 雲の上の楼閣 */
  function palace(n) {
    const f = new Figure(n), P = [];
    const hall = (x, y, z, w, d, h) => P.push({ x, y, z, w, d, h });
    hall(0, -2.6, 0, 4.2, 2.2, 1.7); hall(0, .2, 0, 3.0, 1.7, 1.5); hall(0, 2.6, 0, 1.9, 1.2, 1.3); hall(-6.1, -2.7, .4, 1.9, 1.3, 1.3); hall(6.1, -2.7, .4, 1.9, 1.3, 1.3); hall(-6.1, -.6, .4, 1.2, .9, 1.0); hall(6.1, -.6, .4, 1.2, .9, 1.0);
    const roof = (p, u, v, s) => { const e = 1.38, k = 1 - v * .72, x = (u * 2 - 1), lift = .55 * Math.abs(x) ** 3 * (1 - v) + .9 * v ** .7; return [p.x + x * p.w * e * k, p.y + p.h + lift, p.z + s * p.d * e * (1 - v)]; };
    const cloud = () => { const a = R() * TAU, r = 3 + 8.5 * R() ** .7, l = Math.abs(Math.sin(a * 4)) * .5; return [Math.cos(a) * r * 1.1, -3.7 - .6 * R() + l * R() + G() * .2, Math.sin(a) * r * .55]; };
    P.forEach(p => { for (let i = 0; i < 6; i++) f.pt([p.x + (i / 5 * 2 - 1) * p.w * .8, p.y + p.h * .45, p.z + p.d], [1, .66, .28], .95); });
    f.pt([0, 5.9, 0], Yu, 2.4);
    f.fill([
      [34, () => { const p = P[Math.floor(R() * P.length)]; f.pt(roof(p, R(), R(), R() < .5 ? 1 : -1), mul(mix3(Au, Yu, R()), .22 + .5 * R()), .05 + .08 * R() ** 3); }],
      [24, () => { const p = P[Math.floor(R() * P.length)], s = R() < .6; f.pt([p.x + (s ? R() * 2 - 1 : Math.sign(R() - .5)) * p.w, p.y + R() * p.h, p.z + (s ? Math.sign(R() - .3) : R() * 2 - 1) * p.d], mul(mix3(Be, Au, R() * .7), .2 + .4 * R()), .05 + .06 * R()); }],
      [42, () => { const m = R() < .22; f.pt(cloud(), mul(mix3(Yu, Mu, R() * .6), m ? .05 : .12 + .26 * R()), m ? .9 : .05 + .1 * R(), [1, R(), 0, 0]); }]]);
    P.forEach((p, q) => {
      const r0 = q * .06, r1 = r0 + .4;
      for (const s of [1, -1]) { for (let j = 0; j <= 9; j++) f.curve(u => roof(p, u, j / 9, s), 24, mul(Au, j === 0 || j === 9 ? .85 : .28), null, r0 + .2, r1 + .2); for (let j = 0; j <= 26; j++) f.curve(v => roof(p, j / 26, v, s), 6, mul(Yu, .24), null, r0 + .2, r1 + .2); }
      for (let j = 0; j <= 8; j++) for (const s of [1, -1]) { const x = p.x + (j / 4 - 1) * p.w; for (const o of [-.06, .06]) f.curve(v => [x + o, p.y + v * p.h, p.z + s * p.d], 2, mul(Be, .75), null, r0, r1); }
      for (const h of [0, .08, .25, .33, .92, 1]) f.curve(u => { const t = u * 4, k = Math.floor(t) % 4, g = t - Math.floor(t), c = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]; return [p.x + mix(c[k][0], c[k + 1][0], g) * p.w * (h < .1 ? 1.12 : 1), p.y + h * p.h, p.z + mix(c[k][1], c[k + 1][1], g) * p.d * (h < .1 ? 1.12 : 1)]; }, 16, mul(h < .4 ? Au : Be, .6), null, r0, r1);
    });
    for (const s of [1, -1]) for (let j = 0; j < 4; j++) f.curve(u => [s * mix(4.4, 4.9, u) + s * 0, -2.55 + .5 * Math.sin(u * PI) + (j % 2) * .22, .3 + (j < 2 ? .4 : -.4)], 8, mul(Be, .7), null, .3, .7);
    for (let j = 0; j < 34; j++) { const a = j / 34 * TAU, r = 4 + 7 * R(), y = -3.9 + .5 * R(), w = .8 + R(); f.curve(u => { const t = u * 4.6, q = w * (1 - u * .8); return [Math.cos(a) * r * 1.1 + Math.cos(t) * q + u * 1.2, y + Math.sin(t) * q * .5, Math.sin(a) * r * .55]; }, 22, u => mul(mix3(Yu, Mu, .4), .42 * (1 - u * .6)), [1, .5, 0, 0], .1, .9); }
    return f.done();
  }

  /* 5 ── 富士の煙 */
  function fuji(n) {
    const f = new Figure(n), H = 9.6, rad = y => 1.15 + 11.2 * (1 - y) ** 2.1, Sn = [.86, .93, 1], Bl = [.26, .42, .95];
    const at = (y, a) => { const r = rad(y) * (1 + .035 * Math.sin(a * 9 + y * 4) + .02 * Math.sin(a * 23)); return [Math.cos(a) * r, y * H + (y > .97 ? .12 * Math.sin(a * 5) : 0), Math.sin(a) * r * .55]; }, snow = (y, a) => y > .66 + .1 * Math.sin(a * 9) + .05 * Math.sin(a * 21 + 1);
    f.fill([
      [44, () => { const y = R() ** .8, a = R() * TAU, s = snow(y, a); f.pt(at(y, a), mul(s ? Sn : Bl, s ? .3 + .5 * R() : .16 + .3 * R()), .05 + .07 * R() ** 2); }],
      [48, () => { const a = R() * TAU, r = .7 * Math.sqrt(R()); f.pt([Math.cos(a) * r, H, Math.sin(a) * r * .55], mul(mix3(Yu, Mu, R() * .7), .2 + .4 * R()), R() < .1 ? .5 : .06 + .1 * R(), [0, R(), R(), 1]); }],
      [8, () => { const a = R() * TAU; f.pt([Math.cos(a) * 1.0 * Math.sqrt(R()), H * .99, Math.sin(a) * .5], mul([1, .5, .2], .7), .09 + .14 * R()); }]]);
    for (let j = 0; j < 84; j++) { const a = j / 84 * TAU; f.curve(y => at(y, a + .05 * Math.sin(y * 9 + j)), 40, y => mul(snow(y, a) ? Sn : Bl, snow(y, a) ? .5 : .28), null, 0, .8); }
    for (let j = 1; j < 22; j++) f.curve(u => at(j / 21, u * TAU), 90, mul(j > 14 ? Sn : Bl, .2), null, j / 21 * .8, j / 21 * .8 + .1);
    return f.done();
  }

  /* ── 牛車と天人 ── */
  function wheel(r, mats) {
    const k = new Parts(); k.add(new T.TorusGeometry(r - .05, .06, 10, 60), 0, { edge: false }); k.add(cylZ(r * .15, .26, 20), 1).add(new T.TorusGeometry(r * .9, .02, 6, 60), 1, { edge: false });
    for (let i = 0; i < 21; i++) { const a = i / 21 * TAU; k.add(box(r * .8, .05, .05), 4, { at: [Math.cos(a) * r * .52, Math.sin(a) * r * .52, 0], rot: [0, 0, a], edge: false }); k.line([[Math.cos(a) * r * .15, Math.sin(a) * r * .15, .04], [Math.cos(a) * r * .9, Math.sin(a) * r * .9, .04]], 1); }
    for (const q of [r, r - .1]) { const c = []; for (let i = 0; i <= 60; i++) c.push([Math.cos(i / 60 * TAU) * q, Math.sin(i / 60 * TAU) * q, .07]); k.line(c, 1); }
    const g = k.group(mats, 0); g.userData.r = r; return g;
  }
  function ox(mats) {
    const k = new Parts(), ell = (at, s, m = 0, e = 18) => { k.add(new T.SphereGeometry(1, 22, 14), m, { at, scale: s, edge: false }); for (const q of [0, 1, 2]) { const c = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; c.push(q === 0 ? [at[0] + Math.cos(a) * s[0], at[1] + Math.sin(a) * s[1], at[2]] : q === 1 ? [at[0], at[1] + Math.cos(a) * s[1], at[2] + Math.sin(a) * s[2]] : [at[0] + Math.cos(a) * s[0], at[1], at[2] + Math.sin(a) * s[2]]); } k.line(c, m === 1); } };
    ell([0, 1.42, 0], [1.15, .56, .46]); ell([.75, 1.62, 0], [.55, .52, .42]); ell([-.8, 1.5, 0], [.5, .5, .43]); ell([1.4, 1.66, 0], [.45, .32, .26]); ell([1.95, 1.52, 0], [.42, .25, .22]); ell([2.26, 1.38, 0], [.16, .15, .17], 1);
    for (const s of [1, -1]) {
      const c = curve3([[1.78, 1.74, s * .14], [1.8, 1.98, s * .42], [1.98, 2.3, s * .44], [2.12, 2.44, s * .3]]); k.add(new T.TubeGeometry(c, 16, .045, 8), 1, { edge: false }); k.line(c.getPoints(16).map(xyz), 1);
      k.add(new T.SphereGeometry(.12, 10, 8), 0, { at: [1.68, 1.62, s * .3], scale: [.7, .5, 1.5], edge: false });
    }
    k.add(new T.TorusGeometry(.42, .05, 8, 28).rotateY(PI / 2), 4, { at: [1.12, 1.62, 0], scale: [1, 1.1, .85], edge: false }); k.add(box(.12, .12, 1.7), 1, { at: [1.0, 2.1, 0] });
    for (let i = 0; i < 7; i++) k.add(new T.SphereGeometry(.05, 8, 6), 1, { at: [1.16, 1.22 + .05 * Math.abs(i - 3), (i - 3) * .1], edge: false });
    k.add(box(1.25, .04, 1.0), 4, { at: [-.1, 1.96, 0], gold: 1 });
    const g = k.group(mats, 700); g.userData.legs = [];
    for (const [x, z, o] of [[.75, .26, 0], [.75, -.26, PI], [-.85, .27, PI * 1.5], [-.85, -.27, PI * .5]]) { const l = new Parts(); l.add(new T.CylinderGeometry(.17, .085, .72, 24), 0, { at: [0, -.34, 0] }).add(new T.CylinderGeometry(.08, .07, .5, 24), 0, { at: [.02, -.86, 0] }).add(new T.CylinderGeometry(.09, .115, .13, 24), 1, { at: [.03, -1.14, 0] }); const q = l.group(mats, 0); q.position.set(x, 1.22, z); q.userData.o = o; g.add(q); g.userData.legs.push(q); }
    return g;
  }
  function cart(mats) {
    const k = new Parts(), s = new T.Shape(); s.moveTo(-1.12, 0); s.quadraticCurveTo(-1.0, .34, -.5, .46); s.quadraticCurveTo(-.2, .54, 0, .74); s.quadraticCurveTo(.2, .54, .5, .46); s.quadraticCurveTo(1.0, .34, 1.12, 0); s.lineTo(1.02, -.05); s.quadraticCurveTo(0, .42, -1.02, -.05); s.closePath();   // 唐破風の屋根
    k.add(new T.ExtrudeGeometry(s, { depth: 3.7, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -1.85).rotateY(PI / 2), 5, { at: [0, 3.18, 0], gold: 1 });
    k.add(box(3.0, .14, 1.66), 0, { at: [0, 1.36, 0], gold: 1 }).add(box(3.0, .5, 1.6), 4, { at: [0, 1.66, 0], gold: 1 }).add(box(2.94, 1.25, 1.36), 0, { at: [0, 2.5, 0], edge: false });
    for (const z of [.78, -.78]) { for (const x of [-1.47, -.5, .5, 1.47]) k.add(box(.09, 1.4, .09), 4, { at: [x, 2.55, z], gold: 1 }); for (let i = 0; i < 3; i++) { k.add(new T.PlaneGeometry(.86, 1.1).rotateY(z > 0 ? 0 : PI), 2, { at: [-.98 + i * .98, 2.5, z * .94], id: 12 + i * 2 + (z > 0 ? 0 : 1), edge: false }); for (let j = 0; j < 13; j++) k.line([[-1.4 + i * .98, 2.14 + j * .078, z * .97], [-.56 + i * .98, 2.14 + j * .078, z * .97]], j % 4 === 0); } }
    for (const e of [1, -1]) { k.add(new T.PlaneGeometry(1.36, 1.3).rotateY(e * PI / 2), 2, { at: [e * 1.49, 2.52, 0], id: 1, edge: false }); for (let j = 0; j < 9; j++) k.line([[e * 1.52, 1.95 + j * .15, -.66], [e * 1.52, 1.95 + j * .15, .66]], 1); }
    for (const z of [.7, -.7]) { k.add(box(6.0, .1, .1), 0, { at: [2.1, 1.42, z], gold: 1 }); for (let i = 0; i < 9; i++) k.add(cylZ(.045, .04, 10), 1, { at: [-1.3 + i * .32, 3.12, z * 1.42], edge: false }); }
    for (let i = 0; i < 10; i++) for (const z of [1.05, -1.05]) k.line([[-1.7 + i * .38, 3.14, z], [-1.7 + i * .38, 2.86, z * 1.01]], 1);
    const g = k.group(mats, 1300); g.userData.wheels = [];
    for (const z of [1.02, -1.02]) { const w = wheel(1.16, mats); w.position.set(-.1, 1.16, z); if (z < 0) w.rotation.y = PI; w.userData.s = Math.sign(z); g.add(w); g.userData.wheels.push(w); }
    return g;
  }
  function tennin(mats, i) { // 天人。衣は裾へ広がり、頭に金の冠
    const k = new Parts(), a = i % 3 ? 6 : 4;
    k.add(new T.LatheGeometry([[.0, 1.36], [.13, 1.34], [.19, 1.16], [.15, .94], [.22, .62], [.36, .2], [.52, -.24], [.5, -.3], [0, -.2]].map(p => new T.Vector2(...p)), 22), a, { scale: [1, 1, .82], edge: false });
    for (let j = 0; j < 11; j++) { const q = j / 11 * TAU; k.line([[.19, 1.16], [.15, .94], [.22, .62], [.36, .2], [.52, -.24]].map(p => [Math.cos(q) * p[0], p[1], Math.sin(q) * p[0] * .82]), j % 2); }
    k.add(new T.SphereGeometry(.135, 18, 14), 1, { at: [0, 1.52, 0], edge: false }).add(new T.SphereGeometry(.15, 16, 10, 0, TAU, 0, PI * .55), 0, { at: [-.02, 1.54, 0], edge: false }).add(new T.SphereGeometry(.085, 12, 8), 0, { at: [-.03, 1.74, 0], edge: false });
    for (let j = -2; j <= 2; j++) k.line([[.08, 1.62, j * .04], [.12, 1.86 - Math.abs(j) * .05, j * .08]], 1);
    for (const z of [1, -1]) { const c = curve3([[.02, 1.2, z * .16], [.24, 1.02, z * .3], [.5, 1.08, z * .16]]); k.add(new T.TubeGeometry(c, 10, .07, 8), a, { edge: false }); k.line(c.getPoints(10).map(xyz), 1); }
    if (i % 2) { k.add(cylX(.025, .7, 8), 1, { at: [.56, 1.14, 0], edge: false }); } else { k.add(cylZ(.012, .01, 6), 1, { at: [.55, 1.2, 0] }); k.line([[.55, .4, 0], [.55, 2.4, 0]], 1); k.add(new T.CylinderGeometry(.36, .3, .1, 16), 4, { at: [.55, 2.42, 0], gold: 1 }); for (let j = 0; j < 8; j++) { const q = j / 8 * TAU; k.line([[.55 + Math.cos(q) * .33, 2.38, Math.sin(q) * .33], [.55 + Math.cos(q) * .35, 2.0, Math.sin(q) * .35]], 1); } }
    return k.group(mats, 160);
  }

  // 車の内: 御簾と、月を見上げる姫
  const FRAME = `${GLSLHEAD()}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float n1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
void main(){
  vec2 p=vP; float d=box(p-vec2(0.,.03),vec2(uHalf,.40),.012);
  vec2 q=p-vec2(-.02,-.19); float r=.062;
  float w=.056+.034*smoothstep(-.01,-.30,q.y)+.004*sin(q.y*40.)*smoothstep(-.05,-.2,q.y);   // 垂れ髪は下へゆるく広がる
  float head=min(length(q*vec2(1.,.92))-r,length(q-vec2(0.,.066))-.024), hair=max(abs(q.x)-w,q.y);
  float sh=-.115-1.15*q.x*q.x-.10*smoothstep(.10,.22,abs(q.x)), robe=max(q.y-sh,abs(q.x)-.20-.10*smoothstep(-.18,-.36,q.y))*.7; float b=min(min(head,hair),robe);
  float hang=.20+.012*sin(p.x*3.), y=p.y-hang;   // 巻き上げた御簾
  if(d<0.&&b>0.){
    if(y>0.){ float s=.5+.5*sin(p.y*620.),t=smoothstep(.006,.0,abs(fract(p.x*3.2+.5)-.5)/3.2);
      vec3 c=mix(vec3(.05,.035,.012),vec3(.30,.22,.09),s)*(.35+.4*exp(-y*6.))+vec3(.55,.12,.10)*t*.4; c+=vec3(.9,.6,.2)*exp(-abs(y-.008)*300.)*.5; gl_FragColor=vec4(c,.93); return; }
    float tas=1.; for(int i=0;i<3;i++){float x=(float(i)-1.)*uHalf*.62;tas=min(tas,box(p-vec2(x,hang-.05),vec2(.005,.05),.004));tas=min(tas,box(p-vec2(x,hang-.115),vec2(.010,.022),.004));}
    if(tas<0.){gl_FragColor=vec4(vec3(.55,.09,.07)*.6+vec3(.3,.2,.05)*.2,1.);return;}
    gl_FragColor=vec4(vec3(1.,.6,.3)*exp(d*60.)*.03,.02+exp(d*90.)*.3); return; }
  vec3 c;
  if(b<=0.){ float st=.5+.5*sin(q.x*900.); c=vec3(.005,.005,.010)*(1.+st*.6)+mix(uKey,vec3(1.,.95,.8),.4)*exp(b*150.)*.6*smoothstep(-.5,-.1,p.y);
    if(min(head,hair)>0.){ float k=(sh-q.y)*46.,e=smoothstep(.12,.0,abs(fract(k)-.5)-.36); vec3 l=k<1.?vec3(.55,.50,.42):k<2.?vec3(.10,.26,.16):k<3.?vec3(.42,.16,.05):vec3(.24,.022,.05);   // 襲の色目
      vec2 g=fract(q*vec2(16.,16.))-.5; l+=vec3(.30,.18,.05)*smoothstep(.05,.0,abs(length(g)-.26))*step(3.,k)*.6; c+=l*(.30+.7*e*step(k,3.))*.6; }
    c+=vec3(1.,.74,.3)*smoothstep(.006,.0,abs(length(q-vec2(0.,.05))-.030))*step(.045,q.y)*.8; }
  else { float lamp=.25+1.1*exp(-dot(p-vec2(0.,.85),p-vec2(0.,.85))*2.2),gr=n1(vec2(floor(p.x*240.),1.))*.3;
    c=mix(vec3(.035,.006,.005),vec3(.10,.014,.010),gr+.4)*lamp; float bev=exp(-abs(d-.012)*150.)+exp(-abs(d-.075)*260.)*.7; c+=vec3(1.,.66,.24)*bev*.22*lamp;
    vec2 g=fract(p*9.)-.5; float fl=abs(length(g)-.22+.05*cos(atan(g.y,g.x)*5.)); c+=vec3(1.,.66,.24)*smoothstep(.03,.0,fl)*.045*lamp*smoothstep(.09,.13,d);
    c*=.45+.55*smoothstep(0.,.05,d); c+=uKey*exp(-d*70.)*.10; }
  gl_FragColor=vec4(c,1.);
}`;
  function GLSLHEAD() { return 'precision highp float; uniform float uT,uHalf; uniform vec3 uKey; varying vec2 vP;'; }

  window.Work = {
    id: 'taketori', title: '竹取物語', by: '作者不詳', label: '光る竹林の水辺から月へ昇る牛車と天人、夜空に浮かぶ物語の姿の 3D シーン',
    hint: ['ドラッグで見回す', '水を押すと波紋、空を押すと流れ星'], go: '昇る', next: 'へ', viewNames: ['水辺', '先頭', '御簾', '空'],
    rails: false, marks: false, frame: FRAME,
    views: { front: { az: .98, el: -.04, r: 9.8, t: [2.2, 3.4, -.4], fov: 46 } },
    sound: { ch: [[50, 57, 62, 63, 67], [48, 55, 60, 62, 67], [46, 53, 58, 62, 69], [43, 50, 55, 58, 62], [45, 52, 57, 58, 64], [50, 57, 62, 67, 74]], voice: 'pluck', beat: '', air: [900, .5, .12], go: 'rise' },
    stops: [
      { n: 'もと光る竹', s: '竹', q: ['その竹の中に、', 'もと光る竹なむ', '一筋ありける。'], zen: [.003, .016, .030], hor: [.040, .13, .12], a: [.08, .30, .26], b: [.34, .34, .16], key: [.62, 1, .78], y: -.4, k: 1.42, int: .60, moon: 1 },
      { n: '蓬莱の玉の枝', s: '蓬莱', q: ['銀を根とし、', '金を茎とし、', '白き玉を実として立てる木あり。'], zen: [.012, .010, .042], hor: [.13, .10, .15], a: [.20, .16, .42], b: [.52, .34, .16], key: [1, .80, .48], y: 19, k: 1.75, int: .50, moon: 1 },
      { n: '龍の頸の玉', s: '龍', q: ['龍の頸に、', '五色に光る玉あり。'], zen: [.002, .012, .032], hor: [.03, .10, .15], a: [.05, .24, .38], b: [.12, .34, .36], key: [.42, .92, 1], y: 18, k: 1.72, int: .85, moon: .8 },
      { n: '燕の子安貝', s: '燕', q: ['燕の持たる', '子安の貝', '取りて給へ。'], zen: [.012, .012, .050], hor: [.14, .12, .22], a: [.18, .20, .52], b: [.46, .26, .30], key: [.86, .84, 1], y: 18.6, k: 1.6, int: .62, moon: 1 },
      { n: '月の都', s: '月', q: ['大空より、人、', '雲に乗りて', '下り来て'], zen: [.006, .009, .044], hor: [.10, .09, .20], a: [.13, .15, .46], b: [.50, .32, .12], key: [1, .84, .52], y: 19.2, k: 1.6, int: .40, moon: 2.1 },
      { n: '富士の煙', s: '富士', q: ['その煙、', 'いまだ雲の中へ', '立ち昇るとぞ、言ひ伝へたる。'], zen: [.006, .008, .040], hor: [.09, .10, .20], a: [.16, .18, .50], b: [.40, .24, .40], key: [.80, .82, 1], y: -.4, k: 2.35, int: .62, moon: .9 }
    ],
    anim: `
  if(m<.5){ if(d.x>.5){ p.y+=sin(uT*.5+d.y*40.)*.5; p.xz=r2(p.xz,uT*.05*(1.+d.z)); f=.6+.4*sin(uT*(1.+d.z*2.)+d.y*50.); } else { p.x+=(sin(uT*.7+p.z*.4)*.55+sin(uT*1.7+p.x)*.12)*d.y*d.y; p.z+=cos(uT*.6+p.x*.3)*.3*d.y*d.y; } }
  else if(m<1.5){ p.xz=r2(p.xz,.35*sin(uT*.22)); p.xy=r2(p.xy,.04*sin(uT*.5)); p.y+=.2*sin(uT*.6); }
  else if(m<2.5){ float w=d.x*11.-uT*1.35; p.y+=sin(w)*.55*smoothstep(0.,.12,d.x)+.35*sin(uT*.6); p.z+=cos(w*.8)*.9*smoothstep(0.,.15,d.x); p.xz=r2(p.xz,.14*sin(uT*.2)); }
  else if(m<3.5){
    if(d.x>1.5){ p.xz=r2(p.xz,uT*.22); p.xy=r2(p.xy,.22); p.y+=.2*sin(uT*.6); }
    else { float a=h1(d.x*13.+1.),b=h1(d.x*13.+2.),c=h1(d.x*13.+3.),g=b*6.283+uT*(.34+.22*c),sp=mix(4.6,10.5,c),fl=sin(uT*(5.+3.*a)+a*30.)*step(.0,sin(uT*.8+a*20.)+.4);
      p.y+=(fl*.55+.12)*abs(d.y); p*=.95+.8*a; p.yz=r2(p.yz,.55); p.xz=r2(p.xz,-(g+1.5708)+3.1416); p+=vec3(cos(g)*sp,(a-.5)*8.5+sin(g*2.+a*6.)*1.2,sin(g)*sp*.6); }
  }
  else if(m<4.5){ if(d.x>.5) p.x+=sin(uT*.16+d.y*20.)*.6; p.y+=.18*sin(uT*.45); p.xz=r2(p.xz,.16*sin(uT*.15)); }
  else if(d.w>.5){ float l=fract(d.y+uT*(.028+.018*d.z)),q=sqrt(l); p.xz*=1.+5.5*q; p.y+=l*9.5; p.x+=l*l*7.5+sin(l*9.+d.z*30.+uT*.3)*(.2+1.1*l); p.z+=cos(l*7.+d.z*17.)*l; f=(1.-l)*smoothstep(0.,.06,l)*1.4; }
`,
    figures: n => [bamboo, branch, dragon, swallows, palace, fuji].map(g => g(n)),
    vehicle: {
      build(mats) {
        const l = [{ g: ox(mats), s: 2.9, h: 1.1 }, { g: cart(mats), s: -1.6, h: 1.4 }];
        for (let i = 0; i < 7; i++) l.push({ g: tennin(mats, i), s: [6.6, -5.0, -6.7, -8.6, -10.2, -12.2, -14][i], h: .5, z: [-1.1, 1.3, -1.2, .7, -1.5, 1.2, -.4][i], y: [1.0, .5, 1.2, .9, 1.7, 1.1, 2.0][i], t: i });
        return l;
      },
      pose(list, path, dist) {
        for (const v of list) {
          const a = path(v.s + v.h), b = path(v.s - v.h), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], bob = v.t === undefined ? 0 : .16 * Math.sin(dist * .5 + v.t * 2.1);
          v.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .55 + (v.y || 0) + bob + .02 * Math.sin(dist * .9 + v.s), (a[2] + b[2]) / 2 + (v.z || 0));
          v.g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) - (v.t === undefined ? 0 : .22), 'YZX');
          (v.g.userData.wheels || []).forEach(w => { w.rotation.z = -w.userData.s * (dist / w.userData.r % TAU); });
          (v.g.userData.legs || []).forEach(q => { q.rotation.z = .38 * Math.sin(dist * 1.3 + q.userData.o); });
        }
      }
    },
    stage({ T, S, U, u, glow, put, geo, seeds, zeros, rnd, world, train, SMALL }) {
      // 満月。姿のうしろに、ゆるくついてくる
      const uSz = u(1), moon = put(new T.Mesh(new T.PlaneGeometry(2, 2), glow('varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', S.COMMON + `varying vec2 vP; uniform float uSz;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vP*2.6; float r=length(p); mat2 R=mat2(.8,.6,-.6,.8); vec2 a=p*1.5+3.; float n=0.,w=.5; for(int i=0;i<6;i++){n+=w*ns(a);a=R*a*2.03+1.7;w*=.5;} float sea=smoothstep(.40,.62,n);
 vec3 c=vec3(1.,.93,.74)*(.60-.27*sea+.10*(n-.5))*(1.-.35*r*r)*smoothstep(1.006,.99,r)*.50; c+=mix(uKey,vec3(1.,.9,.7),.6)*(exp(-max(r-1.,0.)*3.4)*.12*smoothstep(.985,1.006,r)+exp(-pow((r-1.9)*7.,2.))*.022)*smoothstep(2.6,1.9,r); gl_FragColor=vec4(c,1.); }`, { uSz }, { depthTest: false })), -10, world);
      // 竹林: 流れていく光の線の竹
      { const M = SMALL ? 90 : 150, p = [], b = [], N = 9, L = (a, c, B) => { p.push(...a, ...c); b.push(...B, ...B); };
        for (let i = 0; i < M; i++) { const z = i < 12 ? -5 - rnd() * 5 : -9 - 46 * rnd(), B = [rnd() * 160, z, 5.5 + rnd() * 6, rnd()], q = (rnd() - .5) * .16, w = v => .011 * (1 - v * .6), x = v => q * v * v;
          for (let k = 0; k < N; k++) { const v = k / N, e = (k + .94) / N; for (const s of [1, -1]) L([x(v) + s * w(v), v, 0], [x(e) + s * w(e), e, 0], B); L([x(e) - w(e) * 1.5, e, 0], [x(e) + w(e) * 1.5, e, 0], B);
            if (k > 2) for (let j = 0; j < 7; j++) { const a = rnd() * TAU, l = .06 + .09 * rnd(), o = [x(e), e, 0], m = [o[0] + Math.cos(a) * l * .55, e + .022, Math.sin(a) * l * .55], t = [o[0] + Math.cos(a) * l, e - .035 * rnd(), Math.sin(a) * l]; L(o, m, B); L(m, t, B); } } }
        const sh = S.COMMON + `attribute vec4 aB; varying vec3 vC; varying float vY;
void main(){ float x=mod(aB.x-uDist+80.,160.)-80.; vec3 p=position; float h=p.y; p*=aB.z; p.x+=(sin(uT*.7+aB.w*30.)*.5+sin(uT*1.6+aB.w*70.)*.12)*h*h; p+=vec3(x,0.,aB.y); vY=p.y+.01; vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w;
 float far=smoothstep(-6.,-40.,aB.y),k=floor(aB.w*40.),lit=step(.8,fract(aB.w*7.3))*exp(-abs(h-.28)*13.);
 vC=(mix(vec3(.34,1.,.62),vec3(.22,.60,.80),far)*(.30-.10*h)*(.85+.15*sin(uT+aB.w*50.))+vec3(1.,.86,.5)*lit*1.5)*(1.-smoothstep(56.,78.,abs(x)))*mix(1.,.55,far); }`;
        put(new T.LineSegments(geo({ position: [p, 3], aB: [b, 4] }), glow(sh, S.lineF)), 3, world); }
      // 蛍
      { const n = SMALL ? 260 : 600; put(new T.Points(geo({ position: [zeros(n), 3], aS: [seeds(n), 4] }), glow(S.COMMON + `attribute vec4 aS; varying vec3 vC; varying float vY;
void main(){ float cx=0.,x=mod(aS.x*90.-uDist+45.,90.)-45.; vec3 p=vec3(x+sin(uT*.6+aS.z*40.)*1.2,.5+aS.y*aS.y*7.+sin(uT*.8+aS.w*50.)*.5,mix(7.,-26.,aS.z)+cos(uT*.5+aS.x*40.)); vY=p.y; vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w;
 float t=pow(.5+.5*sin(uT*(.7+aS.w)+aS.y*90.),3.); vC=mix(vec3(.75,1.,.35),vec3(1.,.8,.4),aS.w)*t*(1.-smoothstep(36.,45.,abs(x))); gl_PointSize=clamp(.16*uPx/gl_Position.w,1.5,22.); }`, S.dotF)), 7, world); }
      // 車の下の雲と、たなびく羽衣
      { const n = SMALL ? 900 : 2000; put(new T.Points(geo({ position: [zeros(n), 3], aS: [seeds(n), 4] }), glow(S.COMMON + `attribute vec4 aS; varying vec3 vC; varying float vY;
void main(){ float s=mix(9.,-34.,pow(aS.x,1.3)),l=smoothstep(9.,4.,s)*(1.-smoothstep(-14.,-34.,s)*.85); s-=fract(uT*.02+aS.y)*3.; vec3 p=path(s); float a=aS.z*6.283+uT*(.15+.2*aS.w),r=(.35+1.1*aS.w)*(1.+max(0.,-s-6.)*.05);
 p+=vec3(sin(a*2.)*.5,.18+sin(a)*r*.30,cos(a)*r*1.15); vY=p.y; vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w; float big=step(.55,aS.y);
 vC=mix(uKey,vec3(1.,.88,.7),.45)*l*mix(.55*pow(.5+.5*sin(uT*(1.+aS.w*2.)+aS.x*300.),2.),.035,big); gl_PointSize=min(mix(.05+.05*aS.w,1.5+1.3*aS.w,big)*uPx/gl_Position.w,260.); }`, S.dotF)), 24, world); }
      const ribs = []; { const K = 34; train.filter(v => v.t !== undefined).forEach((v, i) => { const p = [], a = []; for (const s of [1, -1]) for (let j = 0; j < 5; j++) for (let k = 0; k < K; k++) for (const e of [k, k + 1]) { p.push(0, 0, 0); a.push(e / K, s, j / 4 - .5, i); }
        ribs.push(put(new T.LineSegments(geo({ position: [p, 3], aR: [a, 4] }), glow(S.COMMON + `attribute vec4 aR; varying vec3 vC; varying float vY;
void main(){ float t=aR.x,s=aR.y,k=aR.w; vec3 p=vec3(.12-t*3.6,1.28+.75*sin(t*3.1416)*(1.-t*.4)+aR.z*.16*(1.-t*.4)-.3*t,s*(.2+.35*t)); float w=uT*1.7+k*2.-t*6.5; p.y+=sin(w+s)*.34*t; p.z+=cos(w*.8+s*1.5)*.34*t; vec4 q=modelMatrix*vec4(p,1.); vY=q.y*uFlip; gl_Position=projectionMatrix*viewMatrix*q;
 vC=mix(vec3(1.,.82,.62),mix(vec3(.55,.8,1.),vec3(1.,.5,.6),step(.5,fract(k*.5))),t)*.5*(1.-t)*smoothstep(0.,.05,t+.03); }`, S.lineF)), 23, v.g)); }); }
      const sz = i => Work.stops[i].moon;
      return (t, dt, q) => { const g = q.k * q.k * (3 - 2 * q.k), r = 30 * (sz(q.cur) + (sz(q.nxt) - sz(q.cur)) * g) * 2.6; moon.position.set(q.cen.x * 4.6 + 10, 88, q.cen.z * 4.6); moon.scale.set(r, r, 1); moon.lookAt(0, 0, 0); uSz.value = r; };
    }
  };
})();
