/* 雪の女王: オーロラの下、凍った湖を北へ駆けるトナカイのそり */
(function () {
  if (!window.THREE) return;
  const { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, cylX, cl, tube, lathe, ball, move, poly, ring, compose, solid, person, deer, DEER_LEG, hull, ride, field, motes, trail, frame } = Kit, T = THREE;
  const Shi = [.94, .98, 1], Ko = [.56, .84, 1], Mu = [.68, .56, 1], Mi = [.40, 1, .72], Beni = [1, .30, .42], Au = [1, .80, .46];

  /* 0 ── 砕けた鏡 */
  const mirror = n => { const L = [], fr = k => u => { const a = u * TAU; return [Math.cos(a) * 4.4 * k, Math.sin(a) * 6.0 * k + .6, 0]; };
    L.push({ at: (u, v) => { const a = u * TAU, r = .32 + .10 * Math.sin(a * 16), b = v * TAU, k = 1 + Math.cos(b) * r / 5; return [Math.cos(a) * 4.7 * k, Math.sin(a) * 6.3 * k + .6, Math.sin(b) * r]; }, ribs: 10, rings: 80, su: 160, sv: 8, c: Au, li: .34, n: 12 }, { curve: fr(1), seg: 90, c: Shi, li: .9, n: 3 });
    for (let j = 0; j < 14; j++) { const a = j / 14 * TAU, p = [Math.cos(a) * 5.2, Math.sin(a) * 6.9 + .6, 0]; for (const s of [1, -1]) L.push({ curve: u => { const t = u * 4.6, r = .62 * (1 - u * .8); return [p[0] + Math.cos(a + s * 1.2 + s * t) * r + Math.cos(a) * .3, p[1] + Math.sin(a + s * 1.2 + s * t) * r + Math.sin(a) * .3, 0]; }, seg: 18, c: Au, li: .8, n: .4 }); }
    // ひび割れと、飛び散るかけら
    const c0 = [.6, 1.4]; for (let j = 0; j < 17; j++) { const a = j / 17 * TAU + G() * .1, e = fr(1)(((Math.atan2(Math.sin(a) / 6, Math.cos(a) / 4.4) / TAU) + 1) % 1); let q = 0; L.push({ curve: u => [mix(c0[0], e[0], u) + .22 * Math.sin(u * 9 + j) * Math.sin(u * PI), mix(c0[1], e[1], u) + .22 * Math.cos(u * 8 + j) * Math.sin(u * PI), 0], seg: 9, c: Ko, li: .8, n: .6 }); }
    for (let k = 1; k < 5; k++) L.push({ curve: poly(Array.from({ length: 17 }, (_, j) => { const a = j / 17 * TAU, r = k * .95 + G() * .22; return [c0[0] + Math.cos(a) * r * .8, c0[1] + Math.sin(a) * r, 0]; })), seg: 34, c: Ko, li: .5, n: .6 });
    for (let j = 0; j < 90; j++) { const s = .22 + .5 * R() ** 2, id = R(), a = R() * TAU, t = [0, 1, 2].map(i => { const b = i * 2.09 + G() * .4; return [Math.cos(b) * s, Math.sin(b) * s, G() * .1 * s]; }), d = [id, a / TAU, 1, 0]; L.push({ curve: poly(t), seg: 3, c: mix3(Shi, Ko, R()), li: .85, n: .2, d }); }
    L.push({ dust: () => [0, 0, 0], n: 12, c: Shi, pi: .6, d: () => [R(), R(), 1, 0] }); return compose(n, L); };

  /* 1 ── 薔薇の窓 */
  const rose = (p, rot, s, c, id) => { const L = []; for (let k = 0; k < 17; k++) { const a = k * 2.4, q = k / 16, r = .16 + 1.05 * q ** .8, h = 1.0 - .55 * q, w = .55 + .55 * q; L.push({ at: move((u, v) => { const t = (v * 2 - 1), b = a + t * w * (1.25 - .3 * q), y = u, o = r * (.45 + .55 * y ** .7) + .28 * q * y * y * y + .06 * t * t; return [Math.cos(b) * o, y * h * (1 - .20 * t * t) - .1 * q, Math.sin(b) * o]; }, p, rot, s), ribs: 7, rings: 6, su: 7, sv: 8, c: (u, v) => mix3(mul(c, .8), Shi, u ** 3 * .55), li: .34, n: 1.6, d: [id, 0, 1, 0], r: [.2 + q * .3, .7 + q * .3] }); } return L; };
  const stem = (pts, id) => { const t = tube(pts, u => .10 * (1 - u * .4)), L = [{ at: t, ribs: 6, rings: 24, su: 40, sv: 6, c: Mi, li: .4, n: 2, d: u => [id, u, 0, 0] }]; for (let k = 0; k < 9; k++) { const u = .12 + .8 * k / 8, o = t(u, 0), a = k * 2.2 + id, l = 1.0; L.push({ at: (q, v) => [o[0] + Math.cos(a) * l * q - Math.sin(a) * (v - .5) * .8 * Math.sin(q * PI) ** .7, o[1] + Math.sin(a) * l * .8 * q + Math.cos(a) * (v - .5) * .8 * Math.sin(q * PI) ** .7, o[2] + .2 * Math.sin(q * PI)], ribs: 5, rings: 6, su: 8, sv: 4, c: Mi, li: .42, n: .5, d: [id, u, 0, 0] }); } return L; };
  const roses = n => compose(n, [rose([-2.1, 2.4, .4], [.9, 0, .3], 2.6, Beni, .1), rose([2.7, 4.2, 0], [.8, 0, -.45], 2.1, [1, .62, .70], .4), rose([1.8, -1.0, .8], [1.0, 0, -.2], 1.7, Shi, .7), rose([-4.8, -1.2, .2], [.9, 0, .6], 1.4, Beni, .9), stem([[-1.6, -7, 0], [-2.4, -4, .2], [-1.4, -1, .3], [-2.0, 2.0, .3]], .1), stem([[1.4, -7, 0], [3.8, -3.6, 0], [3.0, .6, 0], [2.7, 4.0, 0]], .4), stem([[.4, -7, 0], [.4, -4, .4], [1.7, -1.2, .7]], .7), stem([[-3, -7, 0], [-4.8, -4.4, 0], [-4.8, -1.4, .2]], .9),
    Array.from({ length: 26 }, () => { const p = [G() * 5, G() * 5, G() * 1.5], id = R(); return { at: move((u, v) => [(u - .5) * .8, .15 * Math.sin(u * PI) * Math.sin(v * PI), (v - .5) * .6 * Math.sin(u * PI)], p, [R() * 6, R() * 6, 0]), ribs: 3, rings: 3, su: 5, sv: 3, c: Beni, li: .6, n: .2, d: [id, R(), 2, 0] }; }), { dust: () => [G() * 4, G() * 4.5, G()], n: 5, c: Shi, pi: .3 }]);

  /* 2 ── 雪の女王 */
  const queen = n => { const L = [person({ p: [0, -6.6, 0], rot: [0, -.45, 0], s: 1.62, c: Ko, c2: Shi, skin: Shi, hair: 'long', w: 1.25, belt: Shi, n: 34, arms: [[[0, 5.2, .55], [.9, 5.0, 1.2], [1.9, 6.0, 1.4]], [[0, 5.2, -.55], [.6, 4.4, -1.1], [1.3, 4.1, -1.2]]] }), person({ p: [0, -6.6, 0], rot: [0, -.45, 0], s: 1.62, c: Shi, robe: [[.3, 5.3], [.4, 5.4], [.3, 5.5]], hair: 'crown', arms: [], n: .4 })];
    // 吹雪のマント
    for (const s of [1, -1]) for (let k = 0; k < 24; k++) { const q = k / 23; L.push({ curve: u => { const a = -.25 + (1.0 + 1.5 * q) * u; return [s * (.75 + (1.3 + 5.2 * q) * Math.sin(a * .9) * u ** .6), 1.9 - 8.4 * u * (1 - .72 * q) + 1.6 * q * Math.sin(u * PI), -1 - 1.4 * u]; }, seg: 34, c: u => mix3(Shi, k % 3 ? Ko : Mu, u), li: .48, fade: .55, n: 1.1, d: u => [u, q * 3 + (s > 0 ? 0 : 1.6), 1, 0], r: [.1, 1] }); }
    for (let j = 0; j < 16; j++) { const p = [G() * 5.5, 1 + G() * 4.5, -1 + G()], s = .35 + .4 * R(); for (let i = 0; i < 6; i++) { const a = i * PI / 3, E = t => [p[0] + Math.cos(a) * s * t, p[1] + Math.sin(a) * s * t, p[2]]; L.push({ curve: E, seg: 2, c: Shi, li: .8, d: [0, j, 2, 0] }); for (const w of [.6, -.6]) L.push({ curve: u => { const b = E(.55); return [b[0] + Math.cos(a + w) * s * .3 * u, b[1] + Math.sin(a + w) * s * .3 * u, b[2]]; }, seg: 1, c: Shi, li: .7, d: [0, j, 2, 0] }); } }
    L.push({ dust: () => { const a = R() * TAU, r = 1.5 + 6 * R(); return [Math.cos(a) * r, (R() * 2 - 1) * 7, Math.sin(a) * r * .5]; }, n: 22, c: Shi, pi: .5, d: () => [R(), R(), 3, 0] }); return compose(n, L); };

  /* 3 ── トナカイと北の光 */
  const stag = n => { const L = [deer({ p: [-3.6, -5.2, 0], rot: [0, 0, .20], s: 3.0, c: Ko, c2: Au, n: 7, li: .34, legs: [[.85, .28, 1.0, -.4], [.8, -.28, .65, -.9], [-.85, .28, -.75, -1.35], [-.95, -.28, -.45, -1.1]] })];
    for (let b = 0; b < 3; b++) for (let k = 0; k < 74; k++) { const t = k / 73, x = (t * 2 - 1) * 11.5, w = .9 * Math.sin(t * 9 + b * 2) + .35 * Math.sin(t * 23 + b), h = 3.2 + 2.2 * Math.abs(Math.sin(t * 7 + b * 1.3)) + R(); L.push({ curve: u => [x, 3.0 + b * 1.1 + w + h * u, -2.5 - b * 1.6], seg: 5, c: u => mix3([Mi, [.4, .95, 1], Mu][b], b === 2 ? Beni : Mu, u), li: .42, fade: .95, n: .5, d: u => [u, t * 9 + b * 2, 1, 0] }); }
    return compose(n, L); };

  /* 4 ── 氷の城 */
  const castle = n => { const L = [], tw = (x, z, r, h, s = 6) => { const Q = at => move(at, [x, 0, z], [0, x, 0]), y = v => (Math.abs(Math.sin(v * PI * s)) * .0 + 1), hex = (u, v) => { const b = Math.floor(v * s) / s, f = v * s - Math.floor(v * s), P = t => [Math.cos(t * TAU), Math.sin(t * TAU)], A = P(b), B = P(b + 1 / s), k = u < .62 ? r * (1 - .18 * u) : u < .66 ? r * 1.12 : r * 1.12 * (1 - (u - .66) / .34) + .01; return [mix(A[0], B[0], f) * k, h * (u < .62 ? u : u < .66 ? .62 : .62 + (u - .66) * 1.12), mix(A[1], B[1], f) * k]; };
      L.push({ at: Q(hex), ribs: s * 3, rings: Math.round(h * 1.6), su: 40, sv: s * 2, c: (u) => mix3(Ko, Shi, u), li: .36, n: h * r, halo: .25, r: [0, .5 + .04 * h] }, { star: [x, h * 1.0 + .1, z], size: .9 + r, c: Shi }); for (let k = 0; k < 3; k++) L.push({ star: [x, h * (.2 + .15 * k), z + r], size: .55, c: k % 2 ? Mu : Mi }); };
    tw(0, 0, 1.6, 14); tw(-2.6, .6, 1.1, 10.4); tw(2.7, .5, 1.1, 11.2); tw(-4.8, 0, 1.0, 7.6); tw(5.0, .2, .95, 8.2); tw(-6.9, .8, .75, 5.2); tw(7.1, .7, .8, 5.0); tw(-1.2, 1.7, .55, 6.2, 5); tw(1.4, 1.8, .55, 5.4, 5); tw(-8.6, .4, .5, 3.1, 5); tw(8.8, .3, .5, 3.3, 5);
    for (let j = 0; j < 40; j++) { const a = R() * TAU, r = 7 + 4 * R(), h = .5 + 1.6 * R() ** 2, x = Math.cos(a) * r * 1.05, z = Math.sin(a) * r * .5; L.push({ at: move(lathe([[.22, 0], [.16, h * .6], [0, h]], { hard: 1 }), [x, 0, z], [G() * .25, 0, G() * .25]), ribs: 5, rings: 2, su: 3, sv: 5, c: Ko, li: .7, n: .3 }); }
    for (const w of [1.1, 1.3]) L.push({ curve: u => { const a = u * PI; return [Math.cos(a) * w, .1 + Math.sin(a) * w * 1.9, 2.4]; }, seg: 26, c: Shi, li: 1, n: 1 }); L.push({ dust: () => [G() * 6, R() * 9, G() * 2], n: 14, c: Shi, pi: .35, d: () => [R(), R(), 3, 0] }); return compose(n, L); };

  /* 5 ── 永遠: ことばを綴る氷の結晶 */
  const eternal = n => { const L = [], arm = (a, z, c, li) => { const P = (r, q) => [Math.cos(a) * r - Math.sin(a) * q, Math.sin(a) * r + Math.cos(a) * q, z]; for (const o of [-.10, .10]) L.push({ curve: u => P(.9 + 6.6 * u, o * (1 - u)), seg: 16, c, li, n: 3, r: [0, .7] }); for (const [r, l] of [[1.7, .9], [2.7, 1.7], [3.7, 2.2], [4.8, 1.7], [5.8, 1.1], [6.7, .55]]) for (const s of [1, -1]) { L.push({ curve: u => P(r + l * .5 * u, s * l * .87 * u), seg: 8, c, li, n: 1.2, r: [r * .1, .3 + r * .1] }); if (l > 1) for (const t of [.45, .72]) for (const w of [0, 1]) L.push({ curve: u => P(r + l * .5 * t + (w ? .55 : -.05) * u * l * .4, s * (l * .87 * t + (w ? .02 : .5) * u * l * .45)), seg: 3, c: Mu, li, n: .3, r: [r * .1 + .1, .4 + r * .1] }); } };
    for (let i = 0; i < 6; i++) { arm(i * PI / 3 + PI / 6, .12, Shi, .8); arm(i * PI / 3 + PI / 6, -.12, Ko, .35); } for (const r of [.9, 1.0, 2.35, 3.5]) L.push({ curve: poly(Array.from({ length: 6 }, (_, i) => [Math.cos(i * PI / 3 + (r > 2 ? PI / 6 : 0)) * r, Math.sin(i * PI / 3 + (r > 2 ? PI / 6 : 0)) * r, 0])), seg: 36, c: r > 2 ? Ko : Shi, li: .8, n: 1.5 });
    L.push({ star: [0, 0, .2], size: 3.8, c: Shi }); for (let j = 0; j < 40; j++) { const a = R() * TAU, r = 7.6 + 2.2 * R(), s = .25 + .35 * R(); L.push({ curve: move(poly(Array.from({ length: 4 + j % 3 }, (_, i) => { const b = i / (4 + j % 3) * TAU; return [Math.cos(b) * s, Math.sin(b) * s * .7, 0]; })), [Math.cos(a) * r, Math.sin(a) * r, 0], [R(), R(), R() * 3]), seg: 12, c: Ko, li: .7, n: .2, d: [r, a, 4, 0] }); }
    L.push({ dust: () => { const a = R() * TAU, r = 8 * Math.sqrt(R()); return [Math.cos(a) * r, Math.sin(a) * r, G() * .4]; }, n: 9, c: Shi, pi: .4 }); return compose(n, L); };

  /* そりとトナカイ */
  function reindeer(mats) { const g = solid(mats, 200, deer({ m: 9 }), [.55, .9].map(x => ({ geo: new T.TorusGeometry(.42, .045, 8, 26).rotateY(PI / 2), m: 4, at0: [x, 1.7, 0], scale: [1, 1, .85], edge: false })), Array.from({ length: 7 }, (_, i) => ({ geo: new T.SphereGeometry(.055, 8, 6), m: 1, at0: [.95, 1.42 + .05 * Math.abs(i - 3), (i - 3) * .11], edge: false })), { at: (u, v) => [.35 - .9 * u, 2.10 - .5 * (v * 2 - 1) ** 2, (v - .5) * .86], m: 4, nu: 4, nv: 10, lc: 6, gold: 1 }); g.userData.legs = [];
    for (const [x, z, o] of [[.72, .24, 0], [.72, -.24, .7], [-.82, .24, PI], [-.82, -.24, PI + .7]]) { const q = solid(mats, 0, { at: tube(...DEER_LEG), m: 9, nu: 14, nv: 12, lc: 3 }, { at: ball([.03, -1.5, 0], .075, [1.2, .7, 1]), m: 0, nu: 6, nv: 8 }); q.position.set(x, 1.55, z); q.userData.o = o; g.add(q); g.userData.legs.push(q); } return g; }
  function sleigh(mats) {
    const L = [], side = [[-1.75, 2.55], [-1.5, 1.35], [-.9, .95], [.2, .85], [1.0, .95], [1.5, 1.45], [1.95, 2.0], [1.75, 2.35], [1.5, 2.15]], S = Kit.spline(side.map(p => [p[0], p[1], 0])), top = Kit.spline([[-1.75, 2.55, 0], [-1.45, 2.35, 0], [-.7, 1.75, 0], [.3, 1.65, 0], [1.1, 1.75, 0], [1.6, 2.1, 0], [1.75, 2.35, 0]]);
    for (const s of [1, -1]) { L.push({ at: (u, v) => { const a = S(v * .88), b = top(v); return [mix(a[0], b[0], u), mix(a[1], b[1], u), s * (.74 + .12 * Math.sin(u * PI))]; }, m: 8, nu: 8, nv: 44, lr: 4 }, { curve: u => { const p = S(u); return [p[0], p[1], s * .76]; }, seg: 60, gold: 1 }, { curve: u => { const p = top(u); return [p[0], p[1], s * .76]; }, seg: 50, gold: 1 }, { at: tube([[-1.9, .22, s * .7], [-.6, .12, s * .7], [1.6, .14, s * .7], [2.5, .45, s * .7], [2.75, 1.05, s * .7], [2.45, 1.4, s * .7], [2.2, 1.15, s * .7]], .05), m: 1, nu: 60, nv: 8 });
      for (const x of [-1.1, .1, 1.2]) L.push({ at: tube([[x, .15, s * .7], [x + .12, .5, s * .74], [x, .95, s * .68]], .04), m: 1, nu: 8, nv: 6 }); for (let k = 0; k < 3; k++) L.push({ curve: u => { const t = u * 7, r = .30 * (1 - u * .85); return [-.75 + k * .72 + Math.cos(t) * r, 1.32 + Math.sin(t) * r, s * .88]; }, seg: 28, gold: 1 }); }
    L.push({ at: (u, v) => { const a = S(u * .88); return [a[0], a[1] + .02, (v - .5) * 1.5]; }, m: 8, nu: 40, nv: 4, lc: 3 }, { at: (u, v) => [-1.35 + .9 * u, 1.55 + .1 * Math.sin(v * PI), (v - .5) * 1.35], m: 11, nu: 4, nv: 8, lc: 4 });
    // 女王と、毛皮にくるまれた少年
    L.push(person({ p: [-.75, .75, 0], s: .40, m: 8, mb: 1, mh: 8, hair: 'crown', robe: [[1.9, 1.2], [1.7, 2], [1.1, 3], [.72, 3.8], [.62, 4.3], [.85, 4.9], [.75, 5.4], [.2, 5.75]], arms: [[[0, 5.2, .6], [1.1, 4.3, .8], [2.3, 4.4, .5]], [[0, 5.2, -.6], [1.1, 4.3, -.8], [2.3, 4.4, -.5]]] }), { at: tube([[-1.05, 2.85, 0], [-1.6, 2.55, 0], [-2.4, 2.45, 0], [-3.3, 2.75, .1]], u => .30 + .35 * u, { flat: 1.4 }), m: 11, nu: 18, nv: 18, lc: 10, lr: 8 }, person({ p: [.35, .95, .1], s: .24, m: 4, hair: 'short', arms: [] }));
    for (const z of [.62, -.62]) { L.push({ curve: u => [.15 + 3.6 * u, 2.5 - .55 * u - .35 * Math.sin(u * PI), z * (1 - .35 * u)], seg: 24, gold: 1 }); L.push({ geo: new T.SphereGeometry(.13, 14, 10), m: 3, at0: [1.95, 2.0, z * 1.25], edge: false }, { geo: new T.CylinderGeometry(.15, .15, .34, 8, 1, true), m: 1, at0: [1.95, 2.0, z * 1.25] }); }
    return solid(mats, 700, L);
  }
  const FIR = i => { const l = [], t = [], N = 6; l.push([[0, 0, 0], [0, .16, 0]]); for (let k = 0; k < N; k++) { const y0 = .12 + k * .135, y1 = y0 + .24, r = .27 * (1 - k / N * .82), M = 9; for (let j = 0; j < M; j++) { const a = j / M * TAU + k, b = (j + 1) / M * TAU + k, A = [Math.cos(a) * r, y0 - .02 * (j % 2), Math.sin(a) * r], B = [Math.cos(b) * r, y0 - .02 * ((j + 1) % 2), Math.sin(b) * r], C = [0, y1, 0]; l.push([A, C, 0], [A, B, 1]); t.push([A, B, C]); } } return { l, t }; };

  window.Work = {
    id: 'snowqueen', title: '雪の女王', by: 'アンデルセン', label: 'オーロラの下、凍った湖を北へ駆けるトナカイのそりの 3D シーン',
    hint: ['ドラッグで見回す', '氷を押すと波紋、空を押すと流れ星'], go: '駆ける', next: 'へ', viewNames: ['湖畔', '先頭', '窓辺', '空'], rails: false, marks: false, flower: 'vec3(.10,.16,.24),vec3(.78,.90,1.)', ground: '(uHor*.55+vec3(.030,.045,.075))',
    skyAdd: `  { float az=atan(d.x,-d.z); for(int i=0;i<3;i++){ float fi=float(i),h=.24+.10*fi+.055*sin(az*2.7+uT*.10+fi*2.1)+.025*sin(az*7.1-uT*.17+fi),e=d.y-h; if(e<-.03)continue;
    float ray=.45+.55*sin(az*46.+sin(az*8.+uT*.22+fi)*4.)*sin(az*17.-uT*.13); float a=smoothstep(-.03,.012,e)*exp(-max(e,0.)*(6.5-fi))*(.35+.65*ray*ray)*(.55+.45*sin(az*1.6+uT*.07+fi*1.7));
    c+=mix(mix(vec3(.10,.95,.50),uNA*2.,.25),vec3(.55,.18,.85),smoothstep(.0,.26,e))*a*(.26-.05*fi); } }\n`,
    views: { shore: { az: .35, el: -.095, r: 20, t: [.6, 4.1, 0], fov: 38 }, front: { az: .92, el: -.02, r: 10.6, t: [2.6, 2.9, -.4], fov: 46 } },
    frame: frame({
      hole: 'float y=p.y+.02; return max(box(p-vec2(0.,-.12),vec2(uHalf,.27),.004),-1.)<0.?box(p-vec2(0.,-.12),vec2(uHalf,.27),.004):length((p-vec2(0.,.15))*vec2(min(1.,.30/uHalf),1.))-.30;',
      who: 'vec2 a=p-vec2(-.125,-.225),b=p-vec2(.045,-.250); float r=.053; float h=min(bust(a,r),length((a-vec2(0.,r*.42))*vec2(.86,1.1))-r*.98); h=min(h,length(a-vec2(0.,r*1.55))-r*.26); float g=bust(b,r*.95); for(int i=0;i<2;i++){ float m=float(i)*2.-1.; vec2 q=b-vec2(m*r*1.02,-r*.55); g=min(g,sm(length(q)-r*.24,length((q+vec2(-m*.004,r*.95))*vec2(1.5,.75))-r*.42,.014)); } return min(h,g);',
      cloth: 'vec2 a=p-vec2(-.125,-.225),b=p-vec2(.045,-.250); if(p.y<-.31){ bool o=slope(b,.050,1.)<slope(a,.053,1.); vec3 l=o?vec3(.34,.05,.07):vec3(.05,.10,.16); vec2 g=fract(p*vec2(24.,24.))-.5; l+=smoothstep(.12,.06,abs(abs(g.x)+abs(g.y)-.26))*.10; c+=l*.55; } vec2 s=o_scarf(p);'.replace(' vec2 s=o_scarf(p);', ' if(abs(a.y+.072)<.013&&abs(a.x)<.045) c+=vec3(.40,.10,.08); if(length(vec2(abs(b.x)-.052,b.y+.078)*vec2(.7,1.))<.011) c+=vec3(.8,.25,.3);'),
      over: 'if(d<0.){ float e=-d; vec2 q=p*7.; float k=0.; for(int i=0;i<4;i++){ q=abs(fract(q)-.5); q=r2(q,.9)*1.9; k+=abs(q.x-q.y)*.35; } float fr=smoothstep(.17,.0,e+.05*sin(p.x*13.)*sin(p.y*11.))*(.35+.65*smoothstep(.55,.2,abs(fract(k*2.)-.5)*2.)); o=vec4((uKey*.35+vec3(.45,.55,.68))*fr,fr*.62); float m=min(abs(p.x),min(abs(p.y-.13),abs(abs(p.x)-uHalf*.52)+step(.13,p.y))); if(m<.0105) o=vec4(vec3(.20,.23,.27)*(1.1-m*50.),1.); }',
      wall: 'float gr=n1(vec2(floor(p.x*180.),1.))*.3; c=mix(vec3(.030,.040,.058),vec3(.052,.066,.090),gr+.3)*lamp; float rm=smoothstep(.070,.062,d); c=mix(c,vec3(.13,.145,.17)*lamp*(.7+.5*exp(-abs(d-.03)*90.)),rm); vec2 q=vec2(abs(p.x)-uHalf-.02,p.y+.10); for(int i=0;i<7;i++){ float fi=float(i); vec2 z=q-vec2(.035+.030*sin(fi*2.4),-.27+fi*.075); float l=length(z),a=atan(z.y,z.x); if(i==0||i==2||i==4||i==5){ if(l<.026){ float s=.5+.5*sin(l*420.+a*2.); c=mix(vec3(.20,.015,.035),vec3(.62,.09,.14),s)*(lamp+.35); } } else { float lf=length(z*vec2(.7,1.4))-.022; if(lf<0.) c=vec3(.02,.12,.06)*(lamp+.5)*(1.+.6*step(abs(z.y),.002)); } }' }),
    sound: { ch: [[52, 59, 64, 67, 71], [48, 55, 60, 64, 71], [45, 52, 57, 60, 67], [50, 57, 62, 66, 73], [47, 54, 59, 62, 66], [52, 59, 64, 68, 75]], beat: 'sleigh', air: [1100, .7, .16], go: 'bells' },
    stops: [
      { n: '砕けた鏡', s: '鏡', q: ['鏡は億ものかけらに砕け、', '砂粒ほどのひとつが', '人の目に入れば、そこにとどまった。'], zen: [.004, .012, .044], hor: [.045, .080, .160], a: [.12, .24, .58], b: [.32, .26, .50], key: [.72, .88, 1], y: 18.2, k: 1.42, int: .46 },
      { n: '薔薇の窓', s: '薔薇', q: ['屋根と屋根のあいだ、', '木箱に植えた薔薇が枝をのばし、', '窓と窓をむすんでいた。'], zen: [.016, .008, .038], hor: [.130, .070, .130], a: [.34, .16, .42], b: [.56, .22, .26], key: [1, .70, .78], y: 18.6, k: 1.32, int: .42 },
      { n: '雪の女王', s: '女王', q: ['そのひとは氷でできていた。', 'まぶしく光る氷で。', 'それでも、生きていた。'], zen: [.004, .010, .042], hor: [.050, .080, .150], a: [.14, .24, .60], b: [.30, .30, .56], key: [.80, .92, 1], y: 18.4, k: 1.28, int: .46 },
      { n: '北の光', s: '北光', q: ['「あれがぼくの、なつかしい北の光だ。', 'ごらん、', 'なんて光るんだろう。」'], zen: [.002, .016, .034], hor: [.022, .090, .110], a: [.08, .36, .40], b: [.26, .20, .52], key: [.62, 1, .82], y: 18.0, k: 1.42, int: .44 },
      { n: '氷の城', s: '城', q: ['城の壁は吹きつける雪、', '窓と扉は、', '身を切る風。'], zen: [.004, .010, .040], hor: [.055, .090, .165], a: [.14, .28, .60], b: [.34, .26, .56], key: [.76, .92, 1], y: -.4, k: 1.62, int: .40 },
      { n: '永遠', s: '永遠', q: ['「この言葉を綴れたら、', 'おまえを自由にしてやろう。', '世界のすべてと、新しいスケート靴も。」'], zen: [.006, .008, .040], hor: [.060, .070, .150], a: [.18, .20, .58], b: [.40, .26, .50], key: [.88, .92, 1], y: 18.6, k: 1.25, int: .50 }
    ],
    anim: `
  if(d.z>2.5&&d.z<3.5){ float a=uT*(.3+.3*d.y); p.x+=sin(a+d.x*30.)*1.2; p.y-=mod(uT*(.5+.7*d.x)+d.y*3.,3.)-1.5; f=.5+.5*sin(uT*2.+d.x*90.); }
  else if(m<.5){ if(d.z>.5){ float l=fract(d.x+uT*.035),a=d.y*6.283,b=uT*(.6+d.x)+d.x*30.; p.xy=r2(p.xy,b); p.xz=r2(p.xz,b*.8); float r=mix(.6,9.5,pow(l,.7)); p+=vec3(.6+cos(a)*r,1.4+sin(a)*r*.9-l*l*1.5,sin(d.x*50.)*2.*l); f=smoothstep(0.,.08,l)*(1.-smoothstep(.75,1.,l))*(.6+.6*pow(.5+.5*sin(b*2.),4.)); } }
  else if(m<1.5){ if(d.z>1.5){ float l=fract(d.y+uT*.03); p.y+=6.-13.*l; p.x+=sin(uT*.7+d.x*30.)*1.; f=smoothstep(0.,.1,l)*(1.-smoothstep(.85,1.,l)); } else { p.x+=sin(uT*.7+d.x*9.)*.16*(d.z>.5?1.:d.y); p.y+=sin(uT*.9+d.x*7.)*.08*(d.z>.5?1.:d.y); } }
  else if(m<2.5){ if(d.z>.5&&d.z<1.5){ p.x+=sin(uT*1.1-d.x*5.+d.y*2.)*.55*d.x; p.y+=cos(uT*.9-d.x*4.+d.y*3.)*.35*d.x; } else if(d.z>1.5) p.y+=sin(uT*.8+d.y)*.3; else p.y+=.0; }
  else if(m<3.5){ if(d.z>.5){ p.x+=sin(uT*.35+d.y)*.7*(.4+d.x); p.y+=sin(uT*.5+d.y*1.7)*.4; f=.55+.45*sin(uT*.9+d.y*3.); } else p.y+=.25*sin(uT*.9); }
  else if(m<4.5){ f=.85+.15*sin(uT*1.2+p.y*1.3+p.x); }
  else { if(d.z>3.5){ p.xy=r2(p.xy,-uT*.06); p.z+=sin(uT*.6+d.y*5.)*.4; } else p.xy=r2(p.xy,uT*.035); p.xz=r2(p.xz,.30*sin(uT*.25)); }
`,
    figures: n => [mirror, roses, queen, stag, castle, eternal].map(g => g(n)),
    vehicle: {
      build(mats) { return [{ g: sleigh(mats), s: -1.6, h: 1.3 }, { g: reindeer(mats), s: 3.2, h: .9, z: .55 }, { g: reindeer(mats), s: 5.6, h: .9, z: -.5 }]; },
      pose(l, path, dist) { ride(l, path, dist, .28, .05); l.forEach((v, i) => { (v.g.userData.legs || []).forEach(q => { q.rotation.z = .62 * Math.sin(dist * .95 + q.userData.o + i); }); if (i) v.g.position.y += .14 * Math.abs(Math.sin(dist * .475 + i)); }); }
    },
    stage(k) {
      field(k, { n: 130, near: 4, z: [-10, -56], size: [3.5, 9.5], sway: .12, make: FIR, color: 'float K=floor(aK+.5); c=mix(vec3(.45,.72,1.),vec3(.35,.80,.80),far)*(K<.5?.13+.22*h:.42)*(1.-.5*far);', dark: 'c=uHor*(.10+.22*far)+vec3(.004,.010,.016);' });
      motes(k, { n: 2600, y: [.1, 15], rise: -.045, even: 1, drift: 1.6, ps: .085, max: 12, color: 'c=mix(uKey,vec3(1.),.6)*.55;' });
      trail(k, { from: 0, w: 1.1, y: .25, haze: .35, tall: .35, color: 'vec3(.85,.94,1.)' });
    }
  };
})();
