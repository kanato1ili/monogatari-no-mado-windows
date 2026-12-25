/* 七夕: かささぎの橋を渡って、天の川の向こう岸へ向かう月の舟 */
(function () {
  if (!window.THREE) return;
  const { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, Parts, box, cylX, tube, lathe, ball, move, poly, ring, spline, compose, solid, person, bird, hull, ride, field, motes, trail, frame } = Kit, T = THREE;
  const Au = [1, .77, .36], Gin = [.74, .87, 1], Beni = [1, .36, .46], Ai = [.36, .56, 1], Mo = [.42, 1, .66], Fuji = [.76, .52, 1], Shi = [1, .95, .84], FIVE = [[.30, .95, .62], [1, .36, .38], [1, .84, .36], [.95, .95, 1], [.66, .46, 1]];

  /* 0 ── かささぎの橋 */
  const bridge = n => { const L = [], arc = x => 10.6 * (1 - (x / 12) ** 2) + .2, N = 84;
    for (let i = 0; i < N; i++) { const t = i / (N - 1) * 2 - 1, x = t * 11.6 + G() * .12, row = i % 3 - 1; L.push(bird({ p: [x, arc(x) + G() * .12, row * .95 + G() * .1], rot: [0, x > 0 ? PI : 0, Math.atan(-2 * 10.6 * x / 144) * (x > 0 ? -1 : 1)], s: .92 + .25 * R(), id: R(), c: Ai, c2: [.95, .97, 1], cb: [.9, .94, 1], span: 1.25, flap: .55, li: .42, r: [0, .8] })); }
    for (const z of [1.7, -1.7]) for (let k = 0; k < 3; k++) L.push({ curve: u => { const x = (u * 2 - 1) * 11.8; return [x, arc(x) + .1 + k * .16, z + .06 * Math.sin(u * 60 + k * 2)]; }, seg: 90, c: k === 1 ? Au : Gin, li: .5, n: 5, j: .05 });
    L.push({ dust: () => { const x = (R() * 2 - 1) * 11.6; return [x, arc(x) - R() ** 2 * 6, G() * 1.2]; }, n: 60, c: [.5, .7, 1], pi: .3 });
    return compose(n, L); };

  /* 1 ── 機を織る姫 */
  const loom = n => { const L = [], F = (a, c = Au, li = .7) => L.push({ curve: poly(a, false), seg: (a.length - 1) * 3, c, li, n: 1 });
    for (const z of [2.2, -2.2]) { for (const o of [0, .22]) { F([[-1.4 + o, -5.6, z], [-1.4 + o, 1.2, z]]); F([[3.4 + o, -5.6, z], [3.4 + o, 4.6, z]]); F([[-1.4, .2 + o, z], [3.4, 3.4 + o, z]]); F([[-1.6, -4 + o, z], [3.8, -4 + o, z]]); } }
    for (const [x, y, r] of [[-1.2, .4, .34], [3.5, 3.9, .42], [3.5, -1.2, .3]]) L.push({ at: (u, v) => [x + Math.cos(v * TAU) * r, y + Math.sin(v * TAU) * r, (u * 2 - 1) * 2.4], ribs: 10, rings: 4, c: Au, li: .5, n: 1 });
    for (let i = 0; i < 46; i++) { const z = (i / 45 * 2 - 1) * 1.95, c = mix3(FIVE[Math.floor(i / 46 * 5)], Shi, .35); L.push({ curve: u => [mix(-1.2, 3.5, u), mix(.7, 4.2, u) + .10 * Math.sin(u * PI) * (i % 2 ? 1 : -1), z], seg: 10, c, li: .45, n: 1, j: .02, r: [.1, .7] }); }
    // 織り上がった布は天の川になって流れ出る
    const cloth = (u, v) => { const x = -1.4 - 9.5 * u, z = (v - .5) * (3.9 + 3 * u); return [x, .5 - 4.2 * Math.sin(Math.min(1, u * 1.5) * PI * .5) + 1.9 * Math.sin(u * 7) * u + .25 * Math.sin(v * 9 + u * 6), z]; };
    L.push({ at: (u, v) => cloth(u, v * .999), ribs: 34, rings: 46, su: 60, sv: 24, c: (u, v) => mix3(FIVE[Math.min(4, Math.floor(v * 5))], Gin, .35 + .5 * u), li: .2, n: 34, pi: .4, d: u => [u, 0, 1, 0], r: [.3, 1] });
    L.push({ dust: () => { const u = R(), p = cloth(u, R()); return [p[0] + G() * .2, p[1] + Math.abs(G()) * .7, p[2]]; }, n: 16, c: Shi, pi: .3, d: [.5, 0, 1, 0] });
    L.push(person({ p: [-3.4, -5.4, 0], s: 1.12, c: Beni, c2: [.5, .5, .9], hair: 'bun', w: 1.35, arms: [[[0, 5.1, .5], [1.2, 4.9, .9], [2.3, 5.5, .7]], [[0, 5.1, -.5], [1.2, 4.6, -.9], [2.5, 4.9, -.7]]], n: 12 }));
    L.push({ star: [-1.2, 1.2, .4], size: 1.6, c: Shi }); return compose(n, L); };

  /* 2 ── 星の笹 */
  const sasa = n => { const L = [], st = spline([[-4.6, -7, 0], [-3.6, -2.4, 0], [-2.2, 1.8, 0], [.2, 5.2, 0], [3.6, 6.8, 0], [6.4, 5.9, 0]]), sway = (u, a) => [u, a, 2, 0];
    L.push({ at: tube([[-4.6, -7, 0], [-3.6, -2.4, 0], [-2.2, 1.8, 0], [.2, 5.2, 0], [3.6, 6.8, 0], [6.4, 5.9, 0]], u => .24 * (1 - u * .85)), ribs: 10, rings: 15, su: 70, c: Mo, li: .6, n: 5, d: u => sway(u, 0) });
    for (let i = 0; i < 21; i++) { const u = .22 + .77 * i / 20, o = st(u), s = i % 2 ? 1 : -1, len = 2.6 - 1.2 * u + R() * .7, a = (i % 2 ? .15 : 2.4) - u * .9 + G() * .2, z = G() * .7, br = v => [o[0] + Math.cos(a) * len * v, o[1] + Math.sin(a) * len * v - .9 * v * v, o[2] + z * v];
      L.push({ curve: br, seg: 9, c: Mo, li: .6, n: .5, d: v => sway(u, v) });
      for (let k = 0; k < 7; k++) { const v = .25 + .75 * k / 6, p = br(v), b = a + (k % 2 ? .7 : -.8) + G() * .2, l = 1 + .5 * R(); for (const w of [.10, -.10]) L.push({ curve: t => [p[0] + Math.cos(b) * l * t - Math.sin(b) * w * Math.sin(t * PI), p[1] + Math.sin(b) * l * t - .35 * t * t + Math.cos(b) * w * Math.sin(t * PI), p[2] + .25 * t * s], seg: 7, c: mix3(Mo, Au, R() * .3), li: .42, n: .45, d: () => sway(u, v) }); }
      const p = br(.62), c = FIVE[i % 5], h = 1.5, w = .42; // 短冊
      L.push({ curve: poly([[p[0], p[1], p[2]], [p[0], p[1] - .5, p[2]]], false), seg: 2, c: Shi, li: .5, d: [u, .6, 3, i] });
      L.push({ at: (a, b) => [p[0] + (b - .5) * w * 2, p[1] - .5 - a * h, p[2] + .02], ribs: 9, rings: 3, su: 4, sv: 2, c, li: .6, n: 2.4, pi: .7, ps: .07, d: a => [u, .6 + a, 3, i], r: [.5, 1] }, { curve: poly([[p[0] - w, p[1] - .5, p[2]], [p[0] + w, p[1] - .5, p[2]], [p[0] + w, p[1] - .5 - h, p[2]], [p[0] - w, p[1] - .5 - h, p[2]]]), seg: 8, c: mix3(c, Shi, .4), li: .9, d: [u, 1, 3, i], r: [.5, 1] }); }
    L.push({ dust: () => { const o = st(R()); return [o[0] + G() * 2.2, o[1] + G() * 1.8 - .6, G() * 1.5]; }, n: 9, c: Shi, pi: .35, d: [.5, .5, 2, 0] }); return compose(n, L); };

  /* 3 ── 夏の三角: 琴(ベガ)・鷲(アルタイル)・デネブ */
  const triangle = n => { const L = [], Ve = [4.9, 4.6, 0], Al = [1.2, -3.2, 0], De = [-6.2, 3.6, 0];
    L.push({ curve: poly([Ve, Al, De]), seg: 90, c: Au, li: .55, n: 5, r: [.5, 1] }, { star: Ve, size: 4.6, c: [.8, .9, 1] }, { star: Al, size: 4.0, c: [1, .95, .85] }, { star: De, size: 3.6, c: [.9, .95, 1] });
    const ly = (a, w, c = Gin) => L.push({ at: move(tube(a, w), [4.9, 4.2, 0], [0, .35, -.15], .95), ribs: 8, rings: 26, su: 40, sv: 10, c, li: .4, n: 6 });   // 竪琴
    for (const s of [1, -1]) ly([[s * .5, -2.9], [s * 1.5, -1.9], [s * 1.7, -.4], [s * 1.15, 1.1], [s * 1.5, 2.2], [s * 2.2, 2.3]], u => .2 - .1 * u); ly([[-1.6, 1.9], [0, 2.1], [1.6, 1.9]], .11, Au); ly([[-1.2, -2.6], [0, -3.1], [1.2, -2.6]], .3, Au);
    for (let i = 0; i < 9; i++) { const x = (i - 4) * .22; L.push({ curve: move(u => [x * 1.35 * (1 - u * .25), mix(-2.7, 1.95, u), 0], [4.9, 4.2, 0], [0, .35, -.15], .95), seg: 12, c: Shi, li: .7, n: .5, d: u => [Math.sin(u * PI), i, 4, 0] }); }
    L.push(bird({ p: [.8, -2.7, .2], rot: [1.15, .25, .55], s: 2.9, id: .2, c: [1, .80, .50], c2: [.50, .62, 1], span: 1.75, chord: .85, ribs: 9, rings: 26, flap: .32, n: 16, li: .40 }));
    L.push(bird({ p: [-5.7, 3.3, 0], rot: [1.2, .1, -.75], s: 2.4, id: .7, c: Gin, c2: Ai, span: 1.8, chord: .7, ribs: 8, rings: 22, flap: .32, n: 11, li: .38, tail: .4 }));
    L.push({ dust: () => { const a = R() * TAU, r = 3 + 6 * R(); return [Math.cos(a) * r, Math.sin(a) * r * .8, G()]; }, n: 8, c: Gin, pi: .3 }); return compose(n, L); };

  /* 4 ── 雲の波、星の林 */
  const moonship = n => { const L = [], cr = (u, v) => { const a = -PI * (.04 + .92 * u), r = 5.2, w = 1.55 * Math.sin(u * PI) ** .9, k = v * TAU; return [Math.cos(a) * (r + Math.cos(k) * w), Math.sin(a) * (r + Math.cos(k) * w) + 3.2, Math.sin(k) * w * .8]; };
    L.push({ at: cr, ribs: 26, rings: 60, su: 70, sv: 20, c: (u, v) => mix3(Au, Shi, .5 + .5 * Math.cos(v * TAU)), li: .30, n: 40, halo: .3 });
    for (let j = 0; j < 40; j++) { const x = (j / 39 * 2 - 1) * 10, y = -3.6 - .9 * Math.abs(Math.sin(j * 2.3)), r = .9 + .8 * R(), z = G() * 1.6; L.push({ curve: u => { const t = u * 4.4 + .3, q = r * (1 - u * .8); return [x + Math.cos(t) * q - r * u * .3, y + Math.sin(t) * q, z]; }, seg: 22, c: mix3(Gin, Fuji, R()), li: .5, fade: .5, n: 1, d: [x, 0, 5, 0] }); }
    for (let k = 0; k < 6; k++) L.push({ curve: u => { const x = (u * 2 - 1) * 11; return [x, -4.2 - k * .35 + .4 * Math.sin(x * .9 + k), 1.5 - k * .5]; }, seg: 60, c: Ai, li: .3, n: 2, d: u => [u * 9, k, 5, 0] });
    for (let i = 0; i < 26; i++) { const x = (i / 25 * 2 - 1) * 9.4 + G() * .3, h = 1.6 + 2.6 * R(), y = -3.8, z = -1.5 + G() * .6; if (Math.abs(x) < 2.2) continue; L.push({ curve: poly([[x, y, z], [x, y + h, z]], false), seg: 3, c: Ai, li: .4 }, { star: [x, y + h, z], size: .8 + .9 * R(), c: mix3(Gin, Shi, R()) }); for (let k = 1; k < 5; k++) for (const s of [1, -1]) L.push({ curve: poly([[x, y + h * (1 - k * .06), z], [x + s * k * .19, y + h * (.86 - k * .17), z]], false), seg: 2, c: Ai, li: .4, n: .1 }); }
    L.push(person({ p: [-.4, -.1, 0], s: .52, c: Ai, c2: [.6, .7, 1], hair: 'knot', n: 5, arms: [[[0, 5.2, .5], [1, 4.6, .7], [1.9, 4.6, .3]], [[0, 5.2, -.5], [.9, 4, -.7], [1.7, 3.8, -.2]]] }), { curve: poly([[1.2, 3.2, .3], [-1.4, -3.2, 1.5]], false), seg: 10, c: Shi, li: .9, n: .6 }); return compose(n, L); };

  /* 5 ── 逢瀬 */
  const meet = n => { const L = [], P = (x, rot, c, hair) => person({ p: [x, -5.2, 0], rot: [0, rot, 0], s: 1.28, c, c2: [.45, .5, 1], hair, w: 1.4, n: 24, arms: [[[0, 5.1, .5], [.9, 4.7, .55], [1.95, 4.8, .12]], [[0, 5.1, -.5], [.9, 4.4, -.55], [1.95, 4.65, -.12]]] });
    L.push(P(-2.55, 0, Ai, 'knot'), P(2.55, PI, Beni, 'bun'), { star: [0, 1.0, .3], size: 3.2, c: Shi });
    for (let k = 0; k < 5; k++) for (const s of [1, -1]) L.push({ curve: u => { const a = u * 3.6 + .3, r = 2.2 + 4.6 * u; return [s * (Math.cos(a) * r * .9 + (1 - u) * .8), 1 + Math.sin(a + k * .05) * r * .95 + k * .10, -.6 + k * .12]; }, seg: 90, c: FIVE[k], li: .55, fade: .5, n: 5, d: u => [u, k, 6, 0], r: [.2, 1] });
    for (let j = 0; j < 90; j++) { const x = (R() * 2 - 1) * 10, y = -6 + R() * 14, l = .5 + R(); L.push({ curve: poly([[x, y, -1.5], [x + .12 * l, y + l, -1.5]], false), seg: 1, c: Gin, li: .5, d: [y, R(), 7, 0] }); }
    L.push({ dust: () => [(R() * 2 - 1) * 9, (R() * 2 - 1) * 7, G()], n: 14, c: Gin, pi: .5, d: () => [0, R(), 7, 0] }); return compose(n, L); };

  /* 舟と鵲 */
  const kasasagi = mats => { const b = bird({ s: 1, c: [1, 1, 1], m: 0, mb: 0, tail: 1.05, span: 1.35 }), g = new T.Group(), K = l => solid(mats, 0, l), w1 = K([b[0]]), w2 = K([b[1]]); g.add(w1, w2, solid(mats, 60, b[2], b[3], { at: ball([.1, -.05, 0], .17, [1.5, .7, .95]), m: 8 }, { at: move(lathe([[.05, 0], [0, .2]]), [.84, .06, 0], [0, 0, -PI / 2]), m: 1, nv: 8 }, [1, -1].map(q => ({ at: (u, v) => [.10 - .3 * v - .2 * u, .10, q * (.10 + .34 * u)], m: 8, nu: 3, nv: 3 })))); g.userData.wings = [w1, w2]; return g; };
  function boat(mats) {
    const L = [], h = hull(3.6, .95, .85, 2.55, 1.75, 2.2);
    L.push({ at: h, m: 1, nu: 40, nv: 18, lc: 9, lr: 22, gold: 1 }, { at: (u, v) => { const a = h(.08 + u * .84, v < .5 ? 0 : 1), y = .55 + 1.2 * Math.abs(u * 1.68 - .84) ** 2.6; return [a[0], Math.min(y, a[1]), a[2] * .96]; }, m: 9, nu: 20, nv: 1 });
    for (const s of [0, 1]) L.push({ curve: u => { const p = h(u, s); return [p[0], p[1] + .04, p[2] * 1.03]; }, seg: 50, gold: 1 });
    for (const x of [-1.5, .9]) for (const z of [.72, -.72]) L.push({ geo: new T.CylinderGeometry(.035, .035, 2.1, 8), m: 1, at0: [x, 1.85, z], edge: false });
    L.push({ at: (u, v) => [mix(-1.95, 1.35, u), 2.9 + .5 * Math.sin(v * PI) ** .7 + .22 * (u * 2 - 1) ** 2, (v - .5) * 2.1], m: 11, nu: 16, nv: 16, lc: 12, lr: 8, gold: 1 });
    for (let i = 0; i < 11; i++) for (const z of [1.04, -1.04]) L.push({ curve: poly([[-1.9 + i * .32, 2.98 + .22 * ((i / 5) - 1) ** 2, z], [-1.9 + i * .32, 2.68, z]], false), seg: 1, gold: 1 });
    L.push({ at: ball([3.05, 2.05, 0], .24, [.85, 1.1, .85]), m: 3, nu: 12, nv: 14, lr: 6 }, { at: ball([.95, 2.55, 0], .20, [.85, 1.2, .85]), m: 3, nu: 12, nv: 14, lr: 6 }, { curve: poly([[3.45, 3.05, 0], [3.05, 2.85, 0], [3.05, 2.3, 0]], false), seg: 6, gold: 1 });
    // 織姫へのおくりものと、漕ぐ彦星
    L.push(person({ p: [-2.35, .85, 0], rot: [0, 0, -.1], s: .34, m: 11, hair: 'knot', mb: 4, arms: [[[0, 5.2, .5], [.9, 4.7, .8], [1.7, 4.9, .6]], [[0, 5.2, -.5], [.9, 4.3, -.3], [1.5, 4.2, .5]]] }), { geo: cylX(.03, 4.6, 8), m: 9, at0: [-2.7, 1.35, 1.0], rot: [.35, .15, 1.0] }, { at: ball([-3.75, -.3, 1.62], .34, [1.3, .7, .12]), m: 9, nu: 8, nv: 14, lc: 4, gold: 1 });
    L.push({ at: move((u, v) => [(u - .5) * 1.1, .28 * Math.sin(v * TAU), .28 * Math.cos(v * TAU)], [-.2, 1.1, 0]), m: 14, nu: 4, nv: 18, lc: 8 });
    return solid(mats, 700, L);
  }

  window.Work = {
    id: 'tanabata', title: '七夕', by: '万葉・古今の歌より', label: 'かささぎの橋の上を、天の川の向こう岸へ渡る月の舟の 3D シーン',
    hint: ['ドラッグで見回す', '川を押すと波紋、空を押すと流れ星'], go: '渡る', next: 'へ', viewNames: ['川辺', '舳先', '舟の中', '空'], rails: false, marks: false, flower: 'vec3(.10,.02,.06),vec3(.95,.34,.52)',
    views: { shore: { az: .35, el: -.095, r: 20, t: [-.6, 4.1, 0], fov: 38 }, front: { az: .95, el: -.02, r: 9.2, t: [1.8, 2.9, -.4], fov: 46 } },
    frame: frame({
      hole: 'float a=box(p-vec2(0.,-.02),vec2(uHalf,.40),.02); return max(a,length((p-vec2(0.,-.55))*vec2(.62,1.))-.94);',
      who: 'vec2 q=p-vec2(-.03,-.205); float r=.055; float h=bust(q,r); h=sm(h,length((q-vec2(0.,r*1.28))*vec2(.72,1.))-r*.36,.012); return sm(h,max(abs(q.x)-r*(.42+.10*sin(q.y*30.)),abs(q.y+r*2.2)-r*2.2),.02);',
      cloth: 'vec2 q=p-vec2(-.03,-.205); if(q.y<-.080&&abs(q.x)>.030){ float k=smoothstep(.0,.05,-.075-q.y); vec3 l=mix(vec3(.02,.04,.17),vec3(.05,.10,.34),k); vec2 g=fract(q*18.)-.5; l+=vec3(.5,.55,.7)*smoothstep(.10,.0,length(g))*.35; l+=vec3(.8,.6,.25)*smoothstep(.004,.0,abs(b+.008)); c+=l*.7; } c+=vec3(1.,.75,.3)*smoothstep(.005,.0,abs(q.y-.058+q.x*q.x*4.))*step(abs(q.x),.022)*.8;',
      over: 'float sw=.012*sin(uT*.7+p.y*6.); for(int s=0;s<2;s++){ float m=float(s)*2.-1.,x=(p.x*m-uHalf*.60-1.5*(p.y+.10)*(p.y+.10)*(p.y>-.10?.75:1.6)+sw)*1.; if(x>0.&&d<0.){ float f=.5+.5*sin(x*150.+p.y*5.); o=vec4(mix(vec3(.05,.08,.30),vec3(.20,.26,.62),f)*.45+vec3(1.,.8,.4)*smoothstep(.006,.0,abs(x-.004))*.5,.46+.25*f); } } for(int i=0;i<9;i++){ float x=(float(i)-4.)*uHalf*.22,l=.055+.02*cos(float(i)*2.),y0=.415-x*x*.38; vec2 q=p-vec2(x+sw*(y0-p.y)*3.,y0-l); if(box(q,vec2(.010,l),.002)<0.&&d<0.){ float k=mod(float(i),5.); vec3 t=k<1.?vec3(.05,.42,.20):k<2.?vec3(.55,.08,.08):k<3.?vec3(.60,.42,.08):k<4.?vec3(.5):vec3(.26,.10,.48); o=vec4(t*(.7+.3*sin(uT+float(i))),.95); } }',
      wall: 'float f=.5+.5*sin(p.x*70.+sin(p.y*9.)*2.); c=mix(vec3(.010,.014,.055),vec3(.022,.034,.12),f)*lamp; vec2 g=fract(p*8.+vec2(.5*mod(floor(p.y*8.),2.),0.))-.5; c+=vec3(.9,.74,.4)*smoothstep(.028,.0,abs(length(g)-.17)-.0)*.05*lamp*smoothstep(.06,.12,d); c+=vec3(1.,.72,.3)*(exp(-abs(d-.012)*160.)+exp(-abs(d-.05)*260.)*.7)*.20*lamp;' }),
    sound: { ch: [[52, 59, 64, 66, 71], [50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [45, 52, 57, 61, 64], [43, 50, 55, 59, 66], [52, 59, 64, 68, 71]], voice: 'pluck', beat: 'wave', air: [700, .5, .12], go: 'rise' },
    stops: [
      { n: 'かささぎの橋', s: '鵲', q: ['かささぎの渡せる橋に置く霜の', '白きを見れば', '夜ぞ更けにける'], zen: [.004, .010, .044], hor: [.05, .10, .22], a: [.16, .26, .66], b: [.46, .28, .46], key: [.62, .78, 1], y: -.4, k: 1.62, int: .20 },
      { n: '機を織る姫', s: '機', q: ['久方の天の川原の渡し守', '君渡りなば', '楫かくしてよ'], zen: [.016, .007, .040], hor: [.14, .07, .17], a: [.34, .16, .46], b: [.54, .26, .28], key: [1, .72, .84], y: 18.8, k: 1.5, int: .55 },
      { n: '星の笹', s: '笹', q: ['恋ひ恋ひて逢ふ夜は今宵', '天の川', '霧立ちわたり明けずもあらなむ'], zen: [.003, .015, .036], hor: [.045, .14, .16], a: [.10, .34, .42], b: [.30, .30, .40], key: [.60, 1, .80], y: 18.2, k: 1.6, int: .62 },
      { n: '夏の三角', s: '三角', q: ['天の川楫の音聞こゆ', '彦星と織女と', '今夜逢ふらしも'], zen: [.004, .010, .038], hor: [.06, .11, .19], a: [.16, .24, .56], b: [.52, .36, .22], key: [.80, .88, 1], y: 18.8, k: 1.45, int: .60 },
      { n: '月の舟', s: '月舟', q: ['天の海に雲の波立ち', '月の舟', '星の林に漕ぎ隠る見ゆ'], zen: [.008, .010, .042], hor: [.11, .11, .20], a: [.18, .20, .52], b: [.60, .42, .18], key: [1, .86, .56], y: 18.6, k: 1.55, int: .45 },
      { n: '逢瀬', s: '逢瀬', q: ['この夕べ降りくる雨は', '彦星の早漕ぐ舟の', '櫂の散りかも'], zen: [.012, .008, .044], hor: [.12, .08, .22], a: [.26, .20, .62], b: [.62, .26, .40], key: [1, .78, .90], y: 18.6, k: 1.55, int: .52 }
    ],
    anim: `
  float wg=sin(uT*(5.+2.*fract(d.y*7.))+d.y*40.);
  if(m<.5){ p.y+=wg*abs(d.x)+.12*sin(uT*.8+p.x*.5); }
  else if(m<1.5){ if(d.z>.5){ p.y+=sin(uT*1.1-d.x*9.)*.5*d.x; p.z+=cos(uT*.8-d.x*7.)*.4*d.x; } }
  else if(m<2.5){ p.x+=sin(uT*.7)*.45*d.x*d.x; p.y+=sin(uT*.9+1.)*.35*d.x*d.x+.10*sin(uT*1.8+d.y*3.+d.x*9.)*d.y; if(d.z>2.5){ float t=max(0.,d.y-.6); p.z+=sin(uT*1.5+d.w)*t*.55; p.x+=sin(uT*1.9+d.w*1.7)*t*.22; } }
  else if(m<3.5){ if(d.z>3.5) p.x+=d.x*.05*sin(uT*22.+d.y*2.)*smoothstep(.6,1.,sin(uT*1.4-d.y*.35)); else { p.y+=wg*.45*abs(d.x)*step(.001,abs(d.x))*(.5+.5*sin(uT*.5+d.y*9.)); } p.y+=.15*sin(uT*.5); }
  else if(m<4.5){ if(d.z>4.5) p.y+=.22*sin(uT*1.1+d.x*1.3+d.y); else { p.xy=r2(p.xy,.05*sin(uT*.6)); p.y+=.2*sin(uT*.8); } }
  else { if(d.z>6.5){ p.y-=mod(uT*(1.2+1.4*d.y),14.); if(p.y<-7.) p.y+=14.; f=.6+.4*sin(uT*3.+d.y*50.); } else if(d.z>5.5){ p.y+=sin(uT*.9-d.x*6.+d.y*.3)*.45*d.x; p.x+=cos(uT*.7-d.x*5.)*.3*d.x; } else p.y+=.08*sin(uT*.7); }
`,
    figures: n => [bridge, loom, sasa, triangle, moonship, meet].map(g => g(n)),
    vehicle: {
      build(mats) { const l = [{ g: boat(mats), s: -.6, h: 1.9 }]; [[5.6, 2.2, .3], [7.4, 3.1, -1.0], [6.2, 1.3, 1.7], [-5.6, 2.8, -1.2], [-6.8, 1.6, 1.2], [-8.4, 3.0, .2], [-10.4, 2.0, -1.4], [-12.4, 2.9, .8]].forEach((q, i) => l.push({ g: kasasagi(mats), s: q[0], h: .5, y: q[1], z: q[2], t: i + 1 })); return l; },
      pose(l, path, dist) { ride(l, path, dist, .75, .16); l.forEach(v => { const w = v.g.userData.wings; if (w) { const a = .15 + .62 * Math.sin(dist * 1.25 + v.t * 1.7); w[0].rotation.x = -a; w[1].rotation.x = a; } }); }
    },
    stage(k) {
      const { S, geo, put, glow, world, zeros } = k;
      // 道に沿って並ぶ鵲の橋
      { const p = [], a = [], W = [[[.25, 0, .05], [-.1, 0, 1.1], 1], [[-.3, 0, .05], [-.45, 0, .9], 1], [[-.1, 0, 1.1], [-.45, 0, .9], 1], [[0, 0, .1], [-.3, 0, 1], 1]], B = [[[-.7, 0, .05], [.6, .05, 0], 0], [[.6, .05, 0], [.8, .02, 0], 0], [[-.7, 0, .05], [-1.5, .02, .12], 0], [[-1.5, .02, .12], [-1.5, .02, -.12], 0], [[-.7, 0, -.05], [-1.5, .02, -.12], 0]];
        for (let i = 0; i < 210; i++) { const s = -40 + i * .66, l = (i % 3 - 1) * .85 + G() * .12, id = R(), add = (q, sg) => { for (const v of [q[0], q[1]]) { p.push(v[0] * .8, v[1], v[2] * sg * .8); a.push(s, l, id, q[2] * Math.abs(v[2])); } }; for (const sg of [1, -1]) W.forEach(q => add(q, sg)); B.forEach(q => add(q, 1)); }
        put(new T.LineSegments(geo({ position: [p, 3], aR: [a, 4] }), glow(S.COMMON + `attribute vec4 aR; varying vec3 vC; varying float vY;
void main(){ float s=aR.x-mod(uDist*.25,.66*3.),far=1./(1.+max(s-20.,0.)*.05); vec3 q=path(s),n=path(s+.1)-q; n=normalize(n); vec3 sd=normalize(vec3(-n.z,0.,n.x)); float w=sin(uT*(6.+2.*aR.z)+aR.z*40.);
 vec3 p=q+n*position.x+sd*(position.z+aR.y)+vec3(0.,.12+position.y+w*.34*aR.w+.08*sin(uT+aR.z*20.),0.); vY=p.y; vec4 c=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*c;
 vC=mix(vec3(.42,.62,1.),vec3(1.),step(.7,abs(position.z)))*(.30+.3*smoothstep(8.,30.,s))*far*smoothstep(-40.,-20.,s)*(1.-smoothstep(70.,98.,s)); }`, S.lineF)), 5, world); }
      // 岸辺の笹飾り
      field(k, { n: 84, near: 5, z: [-9, -52], size: [4, 7.5], sway: .9, make() { const l = [], q = x => .28 * x * x * x; for (let i = 0; i < 9; i++) l.push([[q(i / 9), i / 9 * (1 - .06 * i / 9), 0], [q((i + 1) / 9), (i + 1) / 9 * (1 - .06 * (i + 1) / 9), 0]]); for (let i = 0; i < 26; i++) { const h = .3 + .68 * R(), a = R() * TAU, r = .10 + .12 * R(), o = [q(h), h * (1 - .06 * h), 0], e = [o[0] + Math.cos(a) * r, o[1] - .05, Math.sin(a) * r]; l.push([o, e]); if (i % 3 === 0) { const c = 1 + i / 3 % 5, x = .016; l.push([e, [e[0], e[1] - .03, e[2]], c], [[e[0] - x, e[1] - .03, e[2]], [e[0] - x, e[1] - .12, e[2]], c], [[e[0] + x, e[1] - .03, e[2]], [e[0] + x, e[1] - .12, e[2]], c], [[e[0], e[1] - .03, e[2]], [e[0], e[1] - .12, e[2]], c]); } } return { l }; },
        color: 'float K=floor(aK+.5); c=K<.5?mix(vec3(.30,.95,.62),vec3(.25,.55,.95),far)*.26:(K<1.5?vec3(.2,1.,.5):K<2.5?vec3(1.,.28,.32):K<3.5?vec3(1.,.78,.25):K<4.5?vec3(.9,.95,1.):vec3(.65,.4,1.))*(.85+.25*sin(uT*2.+R*40.+K)); c*=mix(1.,.6,far);' });
      motes(k, { n: 420, y: [.3, 9], color: 'c=mix(vec3(1.,.9,.6),uKey,aS.w)*pow(.5+.5*sin(t*(.8+aS.w)+aS.y*90.),3.);', ps: .11 });
      trail(k, { from: 3, w: .9, y: .5, haze: .3 });
    }
  };
})();
