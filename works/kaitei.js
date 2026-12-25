/* 海底二万里: 深海の生きものたちの灯のあいだを行く、潜水艦ノーチラス号 */
(function () {
  if (!window.THREE) return;
  const { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, cylX, tube, lathe, ball, move, poly, ring, compose, solid, fish, jelly, ride, field, motes, trail, frame, SEA, BUBBLE } = Kit, T = THREE;
  const Au = [1, .74, .34], Ao = [.30, .62, 1], Mizu = [.36, .96, 1], Aka = [1, .34, .30], Shi = [.93, .97, 1], Mu = [.62, .44, 1], Mi = [.40, 1, .70];

  /* 0 ── 沈んだ帆船 */
  const wreck = n => { const Q = at => move(at, [0, 2.6, 0], [0, .35, -.16]), h = Kit.hull(7.2, 2.3, 3.2, 1.6, 2.4, 2.6), L = [];
    for (let j = 0; j < 30; j++) { const u = .04 + .92 * j / 29, br = Math.abs(u - .60) < .07 ? .35 : 1; for (const s of [0, 1]) L.push({ curve: Q(v => h(u, s ? 1 - v * .5 * br : v * .5 * br)), seg: 12, c: mix3(Ao, Mizu, R()), li: .6, n: .7 }); }
    for (let j = 0; j <= 11; j++) for (const s of [0, 1]) for (const [a, b] of [[.02, .52], [.68, .98]]) L.push({ curve: Q(u => h(mix(a, b, u), s ? 1 - j / 11 * .5 : j / 11 * .5)), seg: 24, c: Ao, li: .42, n: 1 });
    [[-3.6, 8.2, .10], [.4, 9.6, -.12], [4.1, 5.0, .5]].forEach(([x, l, a], i) => { const e = [x + Math.sin(a) * l, 2 + Math.cos(a) * l, 0]; L.push({ at: Q(tube([[x, 1.2, 0], [mix(x, e[0], .5), mix(1.2, e[1], .5), 0], e], .14)), ribs: 6, rings: 8, c: Au, li: .5, n: 1 });
      if (i < 2) for (const t of [.55, .85]) { const p = [mix(x, e[0], t), mix(1.2, e[1], t), 0], w = 2.6 * (1.3 - t); L.push({ curve: Q(poly([[p[0], p[1] - .3, -w], [p[0], p[1] + .3, w]], false)), seg: 6, c: Au, li: .7, n: .5 }); for (let k = 0; k < 9; k++) L.push({ curve: Q(u => [p[0] + .4 * Math.sin(u * 3 + k), p[1] - (.7 + 1.6 * Math.abs(Math.sin(k * 2.7))) * u, mix(-w, w, k / 8) * (1 - .1 * u)]), seg: 8, c: Mizu, li: .4, fade: .6, n: .4, d: u => [u, k, 1, 0] }); }
      for (const s of [1, -1]) for (let k = 0; k < 4; k++) L.push({ curve: Q(poly([[x + (k - 1.5) * .8, 3.2, s * 2.1], [e[0], e[1] * .8, 0]], false)), seg: 10, c: Ao, li: .3 }); });
    for (let i = 0; i < 26; i++) { const p = [G() * 5, .15, 2 + Math.abs(G()) * 1.5]; L.push({ curve: ring(p, .16, 'y'), seg: 10, c: Au, li: .9, n: .1 }); } for (let i = 0; i < 9; i++) L.push({ star: [G() * 5, 2 + 3 * R(), 1.8], size: .8, c: Mizu });
    L.push({ dust: () => [G() * 5.5, Math.abs(G()) * 4, G() * 2], n: 16, c: Mizu, pi: .3, d: () => [R(), R(), 2, 0] }); return compose(n, L); };

  /* 1 ── 大王烏賊 */
  const squid = n => { const L = [], N = 10; L.push({ at: tube([[3.0, 6.6, 0], [1.6, 4.9, 0], [.2, 2.8, 0], [-.9, 1.0, 0]], u => .05 + 1.45 * Math.sin(Math.min(1, u * .78 + .02) * PI * .62) ** .8, { flat: .9 }), ribs: 30, rings: 30, c: (u, v) => mix3(Aka, Shi, .15 + .3 * Math.sin(v * TAU) ** 2), li: .30, n: 26, halo: .3 });
    for (const s of [1, -1]) L.push({ at: (u, v) => { const b = [mix(3.1, 1.4, v), mix(6.7, 4.6, v)], w = 2.0 * Math.sin(v * PI) ** .8 * u; return [b[0] + s * w * .82 + (s > 0 ? .3 : -.3) * u, b[1] - s * w * .58, 0]; }, ribs: 16, rings: 6, su: 6, sv: 16, c: Aka, li: .45, n: 4, d: u => [u * .5, s, 2, 0] });
    L.push({ at: ball([-1.35, .35, 0], .95), ribs: 14, rings: 10, c: Aka, li: .35, n: 3 }); for (const s of [1, -1]) { const e = [-1.35 + s * .62, .35 - s * .42, .62]; for (const r of [.42, .32, .15]) L.push({ curve: ring(e, r), seg: 26, c: r < .2 ? Aka : Au, li: 1, n: .3 }); L.push({ star: e, size: 1.6, c: [1, .86, .4] }); }
    for (let i = 0; i < N; i++) { const lg = i === 2 || i === 7, a = -2.35 + (i / (N - 1) - .5) * 2.7, l = lg ? 10.5 : 6.6 + 1.2 * Math.sin(i * 3), o = [-1.6, .0, 0], z = (i % 3 - 1) * .8, P = u => { const w = a + .55 * Math.sin(u * 3.4 + i * 1.9) * u; return [o[0] + Math.cos(w) * l * u, o[1] + Math.sin(w) * l * u * .82, z * Math.sin(u * PI)]; }, pts = [0, .15, .3, .45, .6, .75, .9, 1].map(P), W = u => lg ? .13 + .30 * Math.exp(-(((u - .92) * 13) ** 2)) : .30 * (1 - u) ** .8 + .02;
      L.push({ at: tube(pts, W), ribs: 6, rings: 26, su: 40, sv: 8, c: (u) => mix3(Aka, Au, u * .5), li: .40, n: 4.4, d: u => [u, i, 1, 0], r: [.2, 1] }); for (let k = 0; k < 16; k++) { const u = (lg ? .82 : .1) + (lg ? .17 : .85) * k / 15, p = tube(pts, W)(u, .5); L.push({ curve: ring(p, W(u) * .55), seg: 8, c: Shi, li: .7, d: [u, i, 1, 0], r: [.4, 1] }); } }
    L.push({ dust: () => [G() * 4, G() * 4, G()], n: 5, c: Mizu, pi: .3 }); return compose(n, L); };

  /* 2 ── アトランティス */
  const atlantis = n => { const L = []; const col = (x, z, h, tilt = 0, c = Mizu) => { const Q = at => move(at, [x, 1.2, z], [0, 0, tilt]); L.push({ at: Q(lathe([[.62, 0], [.60, .3], [.52, .5], [.46, h * .6], [.42, h]], { flute: [.07, 16], hard: 1 })), ribs: 32, rings: 7, su: 10, sv: 48, c, li: .30, n: 3 }); L.push({ at: Q(lathe([[.42, h], [.62, h + .25], [.66, h + .4]], { hard: 1 })), ribs: 12, rings: 4, su: 3, c: Au, li: .6, n: .4 }); };
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 2.0; col(x, 1.8, i === 4 ? 3.4 : 6.2); col(x, -1.8, i === 1 ? 4.2 : 6.2); }
    for (const [w, y] of [[7.2, .0], [6.7, .4], [6.2, .8], [5.9, 1.2]]) L.push({ curve: poly([[-w, y, -3.2], [w, y, -3.2], [w, y, 3.2], [-w, y, 3.2]]), seg: 40, c: Ao, li: .7, n: 2 });
    for (const z of [2.3, -2.3]) for (const g of [0, .5]) L.push({ curve: poly([[-5.8, 7.9 + g, z], [1.6, 7.9 + g, z], [2.0, 8.6 + g * .4, z]], false), seg: 20, c: Au, li: .8, n: 1 }, { curve: poly([[-5.8, 8.4, z], [-.2, 10.9 + g * .3, z], [1.1, 10.2, z]], false), seg: 20, c: Au, li: .8, n: 1 });
    for (let j = 0; j < 26; j++) { const x = mix(-5.4, 1.3, j / 25), y = 8.4 + 2.4 * cl((x + 5.8) / 5.6); L.push({ curve: poly([[x, 8.4, 2.3], [x, y, 2.3]], false), seg: 2, c: Mizu, li: .4, n: .2 }); }
    L.push({ at: move(lathe([[.5, 0], [.46, 3.2]], { flute: [.07, 16], hard: 1 }), [5.2, .7, 3.6], [.2, .4, 1.45]), ribs: 26, rings: 5, c: Mizu, li: .35, n: 2 }, { at: lathe([[9.5, 0], [6, 2.2], [3.4, 5.2], [1.9, 8.2], [1.3, 9.0]].map(p => [p[0], p[1]])), ribs: 0, rings: 0, n: 0 });
    const vol = move(lathe([[7.5, 0], [4.6, 2.4], [2.6, 5.6], [1.2, 8.6]]), [11.5, 0, -9]); L.push({ at: vol, ribs: 40, rings: 14, c: (u) => mix3(Ao, Aka, u ** 2), li: .30, n: 9 }, { dust: () => { const a = R() * TAU; return [11.5 + Math.cos(a) * R(), 8.6, -9 + Math.sin(a)]; }, n: 14, c: [1, .52, .20], pi: .6, ps: .10, d: () => [R(), R(), 3, 1] });
    for (let k = 0; k < 7; k++) L.push(fish({ p: [G() * 4, 3 + 3 * R(), G() * .8], rot: [0, k % 2 ? PI : 0, 0], s: .7, id: R(), c: Au, c2: Mizu, ribs: 5, rings: 6, n: .4 })); L.push({ dust: () => [G() * 5, R() * 9, G() * 2], n: 12, c: Mizu, pi: .28, d: () => [R(), R(), 2, 0] }); return compose(n, L); };
  const cl = Kit.cl;

  /* 3 ── 大真珠 */
  const clam = n => { const L = [], sh = s => (u, v) => { const t = (v * 2 - 1), a = t * 1.35, r = u * 6.0 * (1 - .12 * t * t), f = .55 * Math.cos(t * PI * 5) * u * u; const x = Math.sin(a) * r, q = Math.cos(a) * r, w = s > 0 ? 1.02 : .10, dome = 1.8 * Math.sin(u * PI * .85) * (1 - t * t * .5); return [x, 1.2 + Math.sin(w) * q + (s > 0 ? dome * .5 + f : -dome + f * .8 + .5), -3 + Math.cos(w) * q - (s > 0 ? dome * .6 : 0)]; };
    for (const s of [1, -1]) L.push({ at: (u, v) => sh(s)(u, v * .9999), ribs: 46, rings: 18, su: 26, sv: 70, c: (u, v) => mix3(mix3(Mu, Mizu, u), Shi, .5 * (Math.cos((v * 2 - 1) * PI * 5) > 0 ? 1 : 0)), li: .30, n: 22 }, { curve: v => sh(s)(1, v), seg: 120, c: Au, li: .9, n: 4 });
    L.push({ at: ball([0, 3.0, .8], 1.55), ribs: 26, rings: 20, c: (u, v) => mix3(Shi, [1, .74, .82], .5 + .5 * Math.sin(u * 5 + v * TAU)), li: .30, n: 16, halo: .8 }, { star: [-.45, 3.6, 2.2], size: 4.4, c: Shi });
    for (let j = 0; j < 30; j++) { const a = j / 30 * TAU; L.push({ curve: u => [Math.cos(a) * (1.9 + 3.4 * u), 3 + Math.sin(a) * (1.9 + 3.4 * u), .4], seg: 6, c: Shi, li: .30, fade: 1, n: .4, d: u => [u, j, 4, 0] }); }
    L.push({ dust: () => [G() * 4, 2 + Math.abs(G()) * 4, G() * 2], n: 12, c: Shi, pi: .35, d: () => [R(), R(), 2, 0] }); return compose(n, L); };

  /* 4 ── 抹香鯨 */
  const whale = n => { const L = [], D = x => [cl((1.5 - x) / 9) ** 1.4, 0, 1, 0], bd = (u, v) => { const x = 7.2 - 13.4 * u, a = v * TAU, h = 2.05 * (u < .04 ? Math.sqrt(u / .04) : 1) * (1 - .1 * Math.sin(u * 9) * .4) * (u < .36 ? 1 : 1 - ((u - .36) / .64) ** 1.5 * .93), w = h * .82; return [x, Math.cos(a) * h - (Math.cos(a) < 0 ? .25 * Math.cos(a) * h * (u < .36 ? 1 : 0) * -1 : 0), Math.sin(a) * w]; };
    L.push({ at: bd, ribs: 34, rings: 44, su: 70, sv: 34, c: (u, v) => mix3(Ao, Shi, .15 + .4 * cl(-Math.cos(v * TAU))), li: .26, n: 46, halo: .25, d: (u, v, p) => D(p[0]) });
    for (const s of [1, -1]) { L.push({ at: (u, v) => [-5.9 - 1.5 * v - 1.1 * u * u - .3 * Math.sin(v * PI), .15, s * (.1 + 3.0 * u) * (1 - .15 * v)], ribs: 9, rings: 8, su: 8, sv: 6, c: Mizu, li: .5, n: 3, d: (u, v, p) => D(p[0]) }, { at: (u, v) => [2.0 - 1.4 * u - (1 - .5 * u) * v, -1.3 - 1.3 * u, s * (1.3 + .9 * u)], ribs: 6, rings: 5, su: 6, sv: 5, c: Mizu, li: .5, n: 1 }); const e = [2.9, -.45, s * 1.62]; L.push({ curve: ring(e, .17), seg: 14, c: Au, li: 1 }, { star: e, size: .9, c: Au }); L.push({ at: (u, v) => [6.7 - 4.2 * u, -1.62 - .25 * Math.sin(u * 3) - .22 * v, s * (.35 - .1 * u) * (1 - v * .4)], ribs: 2, rings: 22, su: 20, sv: 2, c: Shi, li: .6, n: 1 }); }
    for (let j = 0; j < 30; j++) { const u = .05 + .3 * R(), v = .1 + .3 * R(), p = bd(u, v), l = .5 + R(); L.push({ curve: q => bd(u + l * .03 * q, v + .05 * Math.sin(q * 4 + j) * q), seg: 8, c: Shi, li: .45, d: D(p[0]) }); }
    L.push({ dust: () => [G() * 6, G() * 3.4, G() * 2], n: 6, c: Mizu, pi: .3 }, { dust: () => [6.6, 2, 0], n: 9, c: Shi, pi: .5, ps: .09, d: () => [R(), R(), 3, 1] }); return compose(n, L); };

  /* 5 ── 大渦 メイルシュトローム */
  const vortex = n => { const L = [], F = lathe([[.35, -6.6], [.7, -4.2], [1.5, -1.4], [3.2, 1.2], [6.2, 3.2], [9.6, 4.2]]);
    for (let j = 0; j < 46; j++) { const a0 = j / 46, k = 1 + .4 * R(); L.push({ curve: u => F(1 - u, a0 + 2.1 * k * u ** .8), seg: 90, c: u => mix3(Mizu, Shi, u * .8), li: .34, n: 3, d: u => [1 - u, 0, 1, 0], r: [0, 1] }); }
    L.push({ at: F, ribs: 0, rings: 34, sv: 70, su: 40, c: u => mix3(Shi, Ao, u), li: .16, n: 40, d: u => [u, 0, 1, 0] }, { star: [0, -6.4, 0], size: 4.0, c: Shi });
    for (let k = 0; k < 9; k++) { const u = .35 + .6 * R(), p = F(u, R(), 1.05); L.push({ curve: move(poly([[-.8, 0, 0], [.8, .15, 0]], false), p, [R() * 3, R() * 3, R()]), seg: 2, c: Au, li: .9, n: .2, d: [u, 0, 1, 0] }); } return compose(n, L); };

  /* ノーチラス号 */
  function nautilus(mats) {
    const L = [], X = u => 4.7 - 9.4 * u, r = u => 1.12 * Math.sin(Math.min(1, Math.max(0, u * .985 + .008)) * PI) ** .62, b = (u, v) => [X(u), 1.6 + Math.cos(v * TAU) * r(u), Math.sin(v * TAU) * r(u)];
    L.push({ at: b, m: 13, nu: 60, nv: 36, lc: 10, lr: 30 }); for (const u of [.12, .27, .73, .86]) L.push({ at: move(tube([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * TAU; return [0, Math.cos(a) * r(u), Math.sin(a) * r(u)]; }), .045, { closed: true }), [X(u), 1.6, 0]), m: 1, nu: 48, nv: 8 });
    // 衝角と、背の鋸歯
    L.push({ at: move(lathe([[.20, 0], [.09, .7], [.0, 1.5]], { flute: [.18, 3, 14] }), [4.55, 1.6, 0], [0, 0, -PI / 2]), m: 1, nu: 24, nv: 14, lc: 3, gold: 1 });
    for (let i = 0; i < 15; i++) { const u = .13 + i * .047, x = X(u), y = 1.6 + r(u), h = .30 * Math.sin((i + 1) / 16 * PI) + .1; L.push({ at: (p, q) => [x + .22 - .44 * q, y - .06 + h * p * (1 - Math.abs(q - .35) * 1.4), 0], m: 1, nu: 3, nv: 6 }, { curve: poly([[x + .22, y, 0], [x + .07, y + h, 0], [x - .22, y, 0]], false), seg: 4, gold: 1 }); }
    // 大窓: 鉄の花びらの縁取り
    for (const s of [1, -1]) for (const [x, R0, id] of [[.75, .56, 3], [-.75, .42, 12], [2.1, .36, 14], [-1.85, .28, 15]]) { const u = (4.7 - x) / 9.4, z = s * r(u) * .97; L.push({ geo: new T.CircleGeometry(R0, 36).rotateY(s > 0 ? 0 : PI), m: 2, at0: [x, 1.62, z + s * .06], edge: false, id }, { geo: new T.TorusGeometry(R0 + .05, .055, 10, 44), m: 1, at0: [x, 1.62, z + s * .05], edge: false }, { geo: new T.TorusGeometry(R0 + .15, .022, 8, 44), m: 1, at0: [x, 1.62, z], edge: false }); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; L.push({ geo: new T.SphereGeometry(.028, 6, 5), m: 1, at0: [x + Math.cos(a) * (R0 + .105), 1.62 + Math.sin(a) * (R0 + .105), z + s * .06], edge: false }); } for (let k = 0; k < 3; k++) L.push({ curve: poly([[x + Math.cos(k * 1.047) * R0, 1.62 + Math.sin(k * 1.047) * R0, z + s * .09], [x - Math.cos(k * 1.047) * R0, 1.62 - Math.sin(k * 1.047) * R0, z + s * .09]], false), seg: 1, gold: 1 }); }
    // 操舵室と探照灯、潜舵、尾
    L.push({ at: ball([1.9, 2.62, 0], .42, [1.3, .8, .9]), m: 1, nu: 16, nv: 24, lr: 6, lc: 10, gold: 1 }, { geo: new T.CylinderGeometry(.17, .22, .34, 20).rotateZ(-PI / 2), m: 1, at0: [4.0, 2.02, 0] }, { geo: new T.SphereGeometry(.17, 18, 12), m: 3, at0: [4.22, 1.98, 0], edge: false });
    for (const s of [1, -1]) L.push({ geo: new T.SphereGeometry(.13, 12, 10), m: 3, at0: [2.2, 2.66, s * .26], edge: false }, { at: (u, v) => [1.9 - .8 * v - .5 * u, 1.25 - .05 * u, s * (1.0 + 1.1 * u)], m: 13, nu: 6, nv: 6, lc: 4, lr: 3, gold: 1 }, { at: (u, v) => [-3.5 - .9 * v - .5 * u, 1.6, s * (.35 + 1.0 * u)], m: 13, nu: 6, nv: 6, lc: 4, lr: 3, gold: 1 }, { at: (u, v) => [-3.4 - .9 * v - .5 * u, 1.6 + s * (.35 + 1.1 * u), 0], m: 13, nu: 6, nv: 6, lc: 4, lr: 3, gold: 1 });
    const g = solid(mats, 1100, L), P = [{ at: move(lathe([[.0, .4], [.14, .2], [.17, 0]]), [0, 0, 0], [0, 0, PI / 2]), m: 1, nu: 8, nv: 14 }]; for (let k = 0; k < 4; k++) P.push({ at: move((u, v) => [(v - .5) * .34 * (.4 + u), .12 + .82 * u, (v - .5) * .45 * (.4 + u)], [0, 0, 0], [k * PI / 2, 0, 0]), m: 1, nu: 8, nv: 6, lc: 4, lr: 3, gold: 1 }); const p = solid(mats, 0, P); p.position.set(-4.85, 1.6, 0); g.add(p); g.userData.prop = p; return g;
  }

  window.Work = {
    id: 'kaitei', title: '海底二万里', by: 'ジュール・ヴェルヌ', label: '深海の生きものの灯のあいだを、潜水艦ノーチラス号が進む 3D シーン',
    hint: ['ドラッグで見回す', '底を押すと光の輪、水を押すと光のすじ'], go: '潜航', next: 'へ', viewNames: ['海の底', '衝角', '大窓', '見おろす'], rails: false, marks: false, stars: false, shore: false, refl: false, sky: SEA.sky, water: SEA.water, lamp: [1.05, -.30],
    views: { shore: { az: .35, el: -.095, r: 20.5, t: [-.5, 4.1, 0], fov: 38 }, front: { az: .92, el: .0, r: 10.6, t: [1.6, 3.0, -.4], fov: 46 } },
    frame: frame({
      hole: 'return length(max(abs(p-vec2(0.,.03))-vec2(max(uHalf-.41,0.),0.),0.))-min(uHalf,.41);',
      who: 'vec2 a=p-vec2(.10,-.205),b=p-vec2(-.12,-.245); float r=.058; float h=bust(a,r); float c1=length((a-vec2(0.,r*.62))*vec2(.80,1.35))-r*.98; c1=max(c1,-(a.y-r*.20)); h=min(h,min(c1,box(a-vec2(0.,r*.32),vec2(r*1.12,r*.16),r*.05))); h=min(h,length((a+vec2(0.,r*1.25))*vec2(.62,1.))-r*.42); float g=min(bust(b,r*.94),length((b-vec2(0.,r*.16))*vec2(1.,1.05))-r*1.02); return min(h,g);',
      cloth: 'vec2 a=p-vec2(.10,-.205); if(abs(a.y+.053)<.028&&abs(a.x)<.042) c+=vec3(.05,.07,.14); float e=min(abs(abs(a.x)-.085)+max(-.115-a.y,0.)*.0,1.); vec2 g=vec2(abs(a.x)-.105,a.y+.108); if(length(g*vec2(.6,1.))<.016) c+=vec3(.95,.66,.22)*(.5+.5*sin(a.x*900.))*.8; if(abs(a.y-.019)<.004&&abs(a.x)<.06) c+=vec3(.95,.66,.22)*.7;',
      over: 'float w=min(uHalf,.41); for(int i=0;i<2;i++){ float x=(float(i)-.5)*uHalf*.86; if(abs(p.x-x)<.011&&d<0.) o=vec4(vec3(.16,.09,.035)*(1.2-abs(p.x-x)*70.)+vec3(.9,.6,.2)*.05,1.); } if(abs(p.y-.03)<.009&&d<0.&&abs(p.x)>uHalf*.43) o=vec4(vec3(.15,.085,.03),1.);',
      wall: 'float an=atan(p.y-.03,(p.x-clamp(p.x,-max(uHalf-.41,0.),max(uHalf-.41,0.)))); float s=p.x*2.+an*3.; float br=n1(vec2(floor(p.x*300.),floor(p.y*3.)))*.3; c=mix(vec3(.030,.022,.018),vec3(.055,.036,.024),br)*lamp; float rim=smoothstep(.095,.085,d); vec3 B=vec3(.52,.32,.11)*(.35+.65*pow(.5+.5*sin(d*66.+.6),2.))*(.6+.5*sin(an*2.+1.))*lamp; c=mix(c,B*.75,rim); vec2 g=vec2(fract((an+p.x*1.6)*3.8)-.5,(d-.052)*4.4); float rv=length(g*vec2(.26,1.)); c+=vec3(1.,.72,.34)*smoothstep(.075,.03,rv)*.30*lamp; vec2 t=fract(p*3.2+.5)-.5; c+=vec3(.8,.5,.2)*smoothstep(.008,.0,min(abs(t.x),abs(t.y)))*.05*lamp*(1.-rim)+vec3(1.,.7,.3)*smoothstep(.030,.018,length(abs(t)-.44))*.12*lamp*(1.-rim);' }),
    sound: { ch: [[38, 45, 50, 53, 57], [36, 43, 48, 51, 55], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [38, 45, 50, 55, 60], [34, 41, 46, 50, 53]], beat: 'sonar', air: [160, .5, .8], go: 'horn' },
    stops: [
      { n: '沈んだ帆船', s: '沈船', q: ['海はすべてだ。', '地球の十分の七を覆い、', 'その息は清く、すこやかだ。'], zen: [.002, .026, .062], hor: [.010, .066, .100], a: [.08, .30, .42], b: [.16, .20, .44], key: [.62, .94, 1], y: -.4, k: 1.42, int: .50 },
      { n: '大王烏賊', s: '烏賊', q: ['そこは果てしない荒野。', 'けれど人は、けっして独りではない。', 'すぐそばに、命のふるえを感じるのだから。'], zen: [.012, .010, .044], hor: [.040, .026, .080], a: [.20, .14, .38], b: [.50, .14, .20], key: [1, .56, .50], y: 18.6, k: 1.42, int: .46 },
      { n: 'アトランティス', s: '古都', q: ['黒い玄武岩に、', 'ただ一語が記されていた。', '――アトランティス。'], zen: [.004, .024, .048], hor: [.022, .066, .080], a: [.14, .32, .34], b: [.56, .24, .10], key: [.78, .96, .90], y: -.4, k: 1.50, int: .44 },
      { n: '大真珠', s: '真珠', q: ['水底の洞に、', '椰子の実ほどの真珠が、', '誰にも告げられず育っていた。'], zen: [.006, .020, .060], hor: [.028, .054, .110], a: [.24, .28, .48], b: [.44, .24, .40], key: [1, .90, .94], y: 11.5, k: 1.35, int: .40 },
      { n: '抹香鯨', s: '鯨', q: ['海は、', 'うごきと愛にほかならない。', 'それは、生きている無限だ。'], zen: [.002, .020, .070], hor: [.012, .056, .120], a: [.10, .30, .56], b: [.14, .20, .50], key: [.66, .86, 1], y: 18.2, k: 1.36, int: .42 },
      { n: '大渦', s: '大渦', q: ['「ここにだけ、独立がある。', 'わたしはここで主を持たない。', 'わたしは自由だ。」'], zen: [.003, .018, .050], hor: [.022, .070, .110], a: [.18, .38, .52], b: [.24, .26, .52], key: [.84, .96, 1], y: 18.4, k: 1.32, int: .42 }
    ],
    anim: `
  if(d.w>.5){ float l=fract(d.x+uT*(.05+.03*d.y)),a=d.y*40.+l*6.; p.x+=cos(a)*l*1.6; p.z+=sin(a)*l*1.4; p.y+=l*(m>3.?6.5:5.); f=(1.-l)*smoothstep(0.,.05,l)*1.3; }
  else if(d.z>1.5&&d.z<2.5&&m!=1.){ p.y+=sin(uT*.4+d.x*40.)*.5; p.x+=cos(uT*.3+d.y*40.)*.5; f=.5+.5*sin(uT*(.6+d.y)+d.x*60.); }
  else if(m<.5){ p.x+=sin(uT*.8+d.y+d.x*3.)*.22*d.x; }
  else if(m<1.5){ if(d.z<1.5){ float w=uT*1.05-d.x*4.4+d.y*1.7; p.x+=sin(w)*.85*d.x; p.y+=cos(w*.9)*.65*d.x; p.z+=sin(w*.7+1.)*.9*d.x; } else p.y+=sin(uT*2.2+p.x)*.35*d.x; float b=sin(uT*1.05); p+=vec3(.20,.30,0.)*b; }
  else if(m<2.5){ p.z+=sin(uT*5.+d.y*50.)*d.x*step(.0001,d.x)*2.; }
  else if(m<3.5){ if(d.z>3.5) f=.55+.45*sin(uT*1.4+d.y*2.1); }
  else if(m<4.5){ p.y+=sin(uT*1.15)*2.1*d.x*d.x+.25*sin(uT*.5); p.xy=r2(p.xy,.05*sin(uT*.4)); }
  else { p.xz=r2(p.xz,-uT*(.22+.75*pow(1.-d.x,2.))); p.x+=sin(uT*.8+p.y*.5)*.35*(1.-d.x); p.z+=cos(uT*.7+p.y*.5)*.35*(1.-d.x); }
`,
    figures: n => [wreck, squid, atlantis, clam, whale, vortex].map(g => g(n)),
    vehicle: { build(mats) { return [{ g: nautilus(mats), s: 0, h: 2.6 }]; }, pose(l, path, dist) { ride(l, path, dist, .95, .16); l[0].g.userData.prop.rotation.x = dist * .9 % TAU; } },
    stage(k) {
      field(k, { n: 120, near: 7, z: [-6, -50], size: [1.6, 5.5], sway: 1.0, make(i) { const l = [], K = i % 3; if (K === 0) { for (let j = 0; j < 7; j++) { const a = R() * TAU, r = .10 * R(), h = .4 + .5 * R(), b = [Math.cos(a) * r, 0, Math.sin(a) * r], t = [b[0] * 1.8, h, b[2] * 1.8]; l.push([b, t, 0]); for (let q = 0; q < 7; q++) { const c = q / 7 * TAU; l.push([t, [t[0] + Math.cos(c) * .06, h + .05, t[2] + Math.sin(c) * .06], 1]); } } } else if (K === 1) { let p = [0, 0, 0]; for (let q = 0; q < 10; q++) { const e = [.02 * Math.sin(q), (q + 1) * .075, .02 * Math.cos(q)]; l.push([p, e, 2]); p = e; } for (let q = 0; q < 16; q++) { const c = q / 16 * TAU; let o = p; for (let w = 1; w <= 4; w++) { const e = [p[0] + Math.cos(c) * .055 * w, p[1] + .10 * Math.sin(w * .75), p[2] + Math.sin(c) * .055 * w]; l.push([o, e, 3]); o = e; } } } else for (let j = 0; j < 9; j++) { const a = j / 9 * TAU; let o = [0, 0, 0]; for (let w = 1; w <= 6; w++) { const e = [Math.cos(a) * .16 * Math.sin(w * .5), w * .12, Math.sin(a) * .16 * Math.sin(w * .5)]; l.push([o, e, 4]); o = e; } } return { l }; },
        color: 'float K=floor(aK+.5); c=K<.5?vec3(.30,.55,.75)*.35:K<1.5?vec3(1.,.28,.30)*.9:K<2.5?vec3(.35,.5,.9)*.4:K<3.5?vec3(.35,1.,.95)*.6:vec3(.70,.45,1.)*.40; c*=.6+.4*pow(.5+.5*sin(uT*(.6+R)+R*50.-h*4.),2.); c=mix(c,uHor*.5,far*.6);' });
      motes(k, { n: 1500, y: [.2, 15], rise: -.006, even: 1, ps: .055, max: 7, color: 'c=mix(uKey,vec3(1.),.4)*.28;' });
      motes(k, { n: 420, y: [.4, 12], even: 1, ps: .17, max: 24, color: 'c=(aS.w<.4?vec3(.25,.9,1.):aS.w<.75?vec3(.35,1.,.6):vec3(.75,.45,1.))*pow(.5+.5*sin(t*(.5+aS.w)+aS.y*90.),6.);' });
      motes(k, { n: 120, y: [.1, 13], rise: .06, even: 1, frag: BUBBLE, drift: .4, ps: .2, max: 26, color: 'c=vec3(.7,.95,1.)*.35;' });
      trail(k, { from: -4.2, w: .5, y: 1.9, haze: .06, tall: .9, color: 'vec3(.75,.97,1.)' });
    }
  };
})();
