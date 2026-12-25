/* 浦島太郎: 助けた海亀の背に乗って、珊瑚の海を竜宮へ */
(function () {
  if (!window.THREE) return;
  const { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, cylX, tube, lathe, ball, move, poly, ring, compose, solid, person, fish, jelly, coral, hall, ride, field, motes, trail, frame, SEA, BUBBLE } = Kit, T = THREE;
  const Au = [1, .77, .36], San = [1, .42, .40], Momo = [1, .62, .66], Mizu = [.42, .92, 1], Mi = [.36, 1, .74], Shi = [.95, .98, 1], Fuji = [.76, .56, 1];

  /* 0 ── 珊瑚の門 */
  const gate = n => compose(n, [
    [-1, 1].map(s => [coral([s * 6.4, 0, 0], { c: San, c2: Momo, l: 3.0, w: .42, a: PI / 2 - s * .06, deep: 5, spread: .66, tip: .5 }), coral([s * 9.6, 0, 1], { c: Fuji, c2: Shi, l: 1.7, w: .25, deep: 4 }), coral([s * 3.9, 0, 1.4], { c: Mi, c2: Mizu, l: 1.1, w: .18, deep: 4, spread: .9 })]),
    { at: tube([[-7.6, 10.4, 0], [-3.5, 11.2, 0], [0, 11.5, 0], [3.5, 11.2, 0], [7.6, 10.4, 0]], .22), ribs: 8, rings: 40, c: San, n: 3, li: .4 },
    Array.from({ length: 13 }, (_, i) => { const x = (i - 6) * 1.05, y = 11.3 - .02 * x * x, h = 1 + .7 * Math.abs(Math.sin(i * 1.7)); return [{ curve: poly([[x, y, 0], [x, y - h, 0]], false), seg: 3, c: Au, li: .5, d: [.6, i, 1, 0] }, { star: [x, y - h - .2, 0], size: 1.0, c: i % 2 ? Shi : Mizu, d: [.6, i, 1, 0] }]; }),
    { dust: () => [G() * 5, Math.abs(G()) * 5, G() * 1.5], n: 12, c: Mizu, pi: .3 }]);

  /* 1 ── 鯛と平目の舞 */
  const dance = n => { const L = []; for (let i = 0; i < 36; i++) { const k = i % 4, id = (Math.floor(i / 4) + k * .25 + .25 * R()) / 9; L.push(fish({ s: k === 3 ? 1.55 : .85 + .4 * R(), id, g: 1 + k, h: k === 1 ? .56 : .40, c: [San, Momo, Au, Mizu][k], c2: [Au, Shi, Momo, Fuji][k], ribs: 6, rings: 7, li: .5 })); }
    for (let j = 0; j < 5; j++) L.push({ curve: u => { const a = u * TAU, r = 3 + j * 1.5; return [Math.cos(a) * r, (j - 2) * 1.0, Math.sin(a) * r * .55]; }, seg: 90, c: Shi, li: .10, n: 2, pi: .4 }); L.push({ star: [0, 0, 0], size: 2.2, c: Au }, { dust: () => [G() * 4, G() * 3, G() * 2], n: 6, c: Shi, pi: .3 }); return compose(n, L); };

  /* 2 ── 海月の灯 */
  const lanterns = n => compose(n, [jelly({ p: [0, 1.6, 0], s: 3.4, id: .1, c: Momo, c2: Fuji, arms: 26, len: 2.3, ribs: 32 }), ...[[-7, 3.6, -1, 1.5, Mizu], [6.8, 4.4, -.6, 1.7, Mi], [-5, -2.4, 1, 1.15, Fuji], [5.4, -1.6, 1, 1.25, Au], [-9.4, -.4, -1, .9, Momo], [9.8, .4, -.4, 1, Mizu], [2.8, 6.6, -1, .9, Shi], [-3.4, 6.8, -1, .8, Au]].map((q, i) => jelly({ p: q.slice(0, 3), s: q[3], id: .2 + i * .1, c: q[4], c2: mix3(q[4], Shi, .4), arms: 11, ribs: 12 })), { dust: () => [G() * 6, G() * 4, G() * 1.5], n: 5, c: Shi, pi: .35 }]);

  /* 3 ── 竜宮城 */
  const palace = n => compose(n, [hall({ p: [0, 1.2, 0], w: 5, d: 2.4, h: 2.1, c: San, roof: Mi, rise: 1.2 }), hall({ p: [0, 4.6, 0], w: 3.6, d: 1.9, h: 1.7, c: San, roof: Mi, r: [.15, .9] }), hall({ p: [0, 7.4, 0], w: 2.3, d: 1.4, h: 1.5, c: San, roof: Au, rise: 1.4, r: [.3, 1] }), ...[-1, 1].map(s => [hall({ p: [s * 8, .6, .5], w: 2.1, h: 1.6, c: San, roof: Mi }), hall({ p: [s * 8, 3.1, .5], w: 1.4, h: 1.2, c: San, roof: Au, r: [.2, .9] }), coral([s * 11.2, 0, 1], { c: Momo, c2: Shi, l: 1.6, w: .22, deep: 4 }), coral([s * 5.8, 0, 2.6], { c: Fuji, c2: Mizu, l: .9, w: .15, deep: 4 })]),
    { at: lathe([[3.4, 0], [3.4, 1.2], [3.2, 1.2]], { hard: 1, flat: .6 }), ribs: 30, rings: 5, c: Au, li: .3, n: 3 }, { star: [0, 11.4, 0], size: 3.4, c: Shi }, { curve: ring([0, 2.0, 2.45], .95), seg: 40, c: Au, li: 1, n: 1 }, { curve: ring([0, 2.0, 2.45], .8), seg: 40, c: Shi, li: .7 },
    { dust: () => { const a = R() * TAU, r = 6 + 6 * R(); return [Math.cos(a) * r, Math.abs(G()) * .8, Math.sin(a) * r * .5]; }, n: 14, c: Mizu, pi: .3 }]);

  /* 4 ── 乙姫 */
  const otohime = n => { const L = [person({ p: [0, -6, 0], rot: [0, -.35, 0], s: 1.62, c: Momo, c2: [.62, .5, 1], hair: 'bun', w: 1.55, belt: Au, n: 40, arms: [[[0, 5.2, .55], [.9, 5.2, 1.3], [1.8, 6.1, 1.6]], [[0, 5.2, -.55], [.8, 4.3, -1.2], [1.6, 4.3, -.9]]] })];
    for (const s of [1, -1]) for (let k = 0; k < 9; k++) L.push({ curve: u => { const a = -.9 + u * 4.4, r = 1.6 + 4.4 * u; return [s * (Math.sin(a) * r + 1.2 * u), 1.6 + Math.cos(a) * r * .72 - 3.2 * u + k * .10, -.5 + s * .4 + k * .07]; }, seg: 70, c: u => mix3(Mizu, k % 2 ? Shi : Au, u * .5), li: .5, fade: .55, n: 1.6, d: u => [u, k * .06 + (s > 0 ? 0 : 2), 1, 0], r: [.15, 1] });
    for (let j = 0; j < 34; j++) { const a = j / 34 * TAU; L.push({ curve: u => [Math.cos(a) * (2.3 + u * (j % 2 ? .5 : 1.1)), 4.3 + Math.sin(a) * (2.3 + u * (j % 2 ? .5 : 1.1)), -.9], seg: 2, c: Au, li: .7, fade: .6 }); } for (const r of [2.0, 2.2]) L.push({ curve: ring([0, 4.3, -.9], r), seg: 70, c: Au, li: .7, n: 1.5 });
    L.push({ dust: () => [G() * 4, G() * 4, G()], n: 7, c: Shi, pi: .35 }); return compose(n, L); };

  /* 5 ── 玉手箱と、立ちのぼる歳月 */
  const box5 = n => { const L = [], B = (y0, y1, w, c, li) => { for (const y of [y0, y1]) L.push({ curve: poly([[-w, y, -w * .7], [w, y, -w * .7], [w, y, w * .7], [-w, y, w * .7]]), seg: 24, c, li, n: 2 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.push({ curve: poly([[a * w, y0, b * w * .7], [a * w, y1, b * w * .7]], false), seg: 4, c, li, n: .4 }); };
    B(1.0, 3.6, 2.6, Au, .9); B(1.15, 3.45, 2.5, San, .5); for (const s of [1, -1]) L.push({ at: (u, v) => [(v * 2 - 1) * 2.6, 1 + u * 2.6, s * 1.82], ribs: 18, rings: 9, su: 4, sv: 12, c: San, li: .2, n: 4 }, { curve: ring([0, 2.3, s * 1.84], .62), seg: 30, c: Au, li: .9 }); for (let k = 0; k < 5; k++) L.push({ curve: u => [Math.cos(k * 1.257 + 1.57) * .32 + Math.cos(u * TAU) * .24, 2.3 + Math.sin(k * 1.257 + 1.57) * .32 + Math.sin(u * TAU) * .24, 1.86], seg: 14, c: Au, li: .9 });
    L.push({ at: move((u, v) => [(v * 2 - 1) * 2.75, 0, (u * 2 - 1) * 1.95], [-3.9, 1.4, .5], [0, .2, 1.05]), ribs: 14, rings: 9, su: 6, sv: 12, c: San, li: .4, n: 3 }, { curve: u => [Math.sin(u * 14) * (2.8 * (1 - u)) + 2.5 * u, .9 - .5 * u + .25 * Math.cos(u * 20), 2 + 1.2 * u], seg: 60, c: San, li: .8, n: 1 }, { star: [0, 3.7, 0], size: 4.2, c: Shi });
    L.push({ dust: () => [G() * .9, 3.5, G() * .6], n: 58, c: Shi, pi: .36, ps: .09, d: () => [R(), R(), 1, 1] });
    for (let k = 0; k < 12; k++) L.push({ curve: u => [0, 3.6 + u * .001, 0], seg: 44, c: u => mix3(Shi, Fuji, u), li: .4, d: u => [u, k / 12, 2, 1], r: [.2, 1] }); return compose(n, L); };

  /* 海亀と浦島 */
  function turtle(mats) {
    const L = [], sh = (u, v) => { const p = ball([0, 0, 0], 1, [1.9, .86, 1.42])(u * .5, v); return [p[0] - .1 * p[1], p[1] + .9, p[2]]; }, flip = (l, w, back) => (u, v) => [-back * l * u ** 1.4 + (v - .5) * w * (1 - .55 * u) * Math.sin(Math.min(1, u * .9 + .28) * PI) ** .5, .02 * Math.sin(v * PI), l * u];
    L.push({ at: sh, m: 10, nu: 20, nv: 36, lr: 0 }, { at: (u, v) => { const p = ball([0, .9, 0], 1, [1.98, .40, 1.50])(.5 + u * .5, v); return p; }, m: 1, nu: 10, nv: 36, lc: 12 }, { curve: ring([0, .9, 0], 1.99, 'y', .757), seg: 60, gold: 1 }, { curve: ring([0, .97, 0], 1.88, 'y', .757), seg: 60, gold: 1 });
    // 甲羅の亀甲もよう
    const top = (x, z) => .9 + .87 * Math.sqrt(Math.max(0, 1 - (x / 1.9) ** 2 - (z / 1.42) ** 2)); for (const [cx, cz, r] of [[0, 0, .46], [.80, 0, .44], [-.80, 0, .44], [.40, .69, .44], [-.40, .69, .44], [.40, -.69, .44], [-.40, -.69, .44], [1.2, .62, .34], [-1.2, .62, .34], [1.2, -.62, .34], [-1.2, -.62, .34]]) for (const k of [1, .62]) L.push({ curve: u => { const a = Math.floor(u * 6.0001) * PI / 3, b = a + PI / 3, t = u * 6 - Math.floor(u * 6.0001), x = cx + r * k * mix(Math.cos(a), Math.cos(b), t), z = cz + r * k * mix(Math.sin(a), Math.sin(b), t); return [x, top(x, z) + .015, z]; }, seg: 24, gold: k === 1 });
    L.push({ at: tube([[1.6, .85, 0], [2.1, 1.0, 0], [2.5, 1.22, 0]], .30), m: 10, nu: 8, nv: 14, lc: 6 }, { at: ball([2.75, 1.32, 0], .42, [1.25, .85, .82]), m: 10, nu: 14, nv: 18, lc: 8, lr: 6 }, ...[1, -1].map(s => ({ at: ball([2.95, 1.42, s * .30], .075), m: 1, nu: 8, nv: 10 })), { at: (u, v) => [-1.8 - .5 * u, .78, (v - .5) * .3 * (1 - u)], m: 10, nu: 3, nv: 3, lc: 3 });
    // 浦島: 腰みのと釣竿、魚籠
    const P = [-.25, 1.35, 0]; L.push(person({ p: P, rot: [0, 0, -.06], s: .37, m: 11, mb: 1, hair: 'knot', robe: [[1.25, 1.1], [1.2, 1.5], [.9, 2.4], [.62, 3.4], [.55, 4.1], [.74, 4.9], [.64, 5.4], [.18, 5.72]], arms: [[[0, 5.2, .6], [.8, 4.3, .9], [1.7, 4.6, .4]], [[0, 5.2, -.6], [1.1, 4.4, -.8], [2.3, 3.9, -.3]]] }));
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; L.push({ curve: poly([[P[0] + Math.cos(a) * .28, P[1] + 1.45, Math.sin(a) * .22], [P[0] + Math.cos(a) * .72, P[1] + .45 + (i % 3) * .06, Math.sin(a) * .56]], false), seg: 2, gold: 1 }); }
    L.push({ curve: u => [P[0] + .55 - 2.9 * u, P[1] + 1.75 + 1.9 * u - .5 * u * u, .16], seg: 20, gold: 1 }, { curve: u => [P[0] - 2.35, P[1] + 3.15 - 1.4 * u, .16 + .1 * Math.sin(u * 3)], seg: 8 }, { at: move(lathe([[.16, 0], [.24, .15], [.2, .32], [.13, .38]]), [-.95, 1.62, .55]), m: 9, nu: 6, nv: 14, lc: 9, lr: 5, gold: 1 });
    const g = solid(mats, 900, L); g.userData.fl = [];
    for (const s of [1, -1]) { const f = solid(mats, 60, { at: flip(2.5, 1.35, .6), m: 10, nu: 14, nv: 7, lc: 5, lr: 9, gold: 1 }); f.position.set(1.15, .85, s * 1.0); f.scale.z = s; g.add(f); g.userData.fl.push([f, 1, s]); const b = solid(mats, 20, { at: flip(1.05, .8, .9), m: 10, nu: 8, nv: 6, lc: 4, lr: 6 }); b.position.set(-1.3, .8, s * .8); b.scale.z = s; g.add(b); g.userData.fl.push([b, 0, s]); }
    return g;
  }
  const uo = (mats, i) => solid(mats, 60, fish({ s: [.62, .5, .72][i % 3], h: i % 3 === 1 ? .56 : .42, c: [1, 1, 1], m: [14, 1, 4][i % 3], gold: 1 }));

  window.Work = {
    id: 'urashima', title: '浦島太郎', by: '日本の昔話', label: '海亀の背に乗って、珊瑚の海を竜宮へ向かう 3D シーン',
    hint: ['ドラッグで見回す', '底を押すと光の輪、水を押すと光のすじ'], go: '潜る', next: 'へ', viewNames: ['海の底', '正面', '丸窓', '見おろす'], rails: false, marks: false, stars: false, shore: false, refl: false, sky: SEA.sky, water: SEA.water,
    views: { shore: { az: .35, el: -.095, r: 19.5, t: [-.6, 4.1, 0], fov: 38 }, front: { az: .92, el: .0, r: 9.4, t: [1.4, 3.2, -.4], fov: 46 } },
    frame: frame({
      hole: 'return box(p-vec2(0.,.03),vec2(uHalf,.41),min(uHalf,.41)-.001);',
      who: 'vec2 a=p-vec2(-.105,-.215),b=p-vec2(.085,-.235); float r=.052; float h=sm(bust(a,r),length((a-vec2(0.,r*1.2))*vec2(1.4,1.))-r*.34,.01); float g=bust(b,r*.95); for(int i=0;i<2;i++){ vec2 q=b-vec2(float(i)*.056-.028,r*1.05); q=r2(q,(float(i)-.5)*.7); g=min(g,abs(length(q*vec2(1.5,1.))-.026)-.0085); } return min(h,g);',
      cloth: 'vec2 a=p-vec2(-.105,-.215),b=p-vec2(.085,-.235); if(p.y<-.293){ bool o=slope(b,.0495,1.)<slope(a,.052,1.); vec2 q=o?b:a; vec3 l=o?vec3(.36,.07,.12):vec3(.03,.08,.22); float k=fract(q.y*26.+abs(q.x)*10.); l+=(o?vec3(.5,.36,.14):vec3(.10,.18,.30))*smoothstep(.12,.0,abs(k-.5))*.6; c+=l*.6; }',
      over: 'float R=min(uHalf,.41); for(int i=0;i<2;i++){ float m=float(i)*2.-1.; vec2 q=p-vec2(m*(uHalf-.02),-.20); float an=0.; for(int j=0;j<4;j++){ float fj=float(j); vec2 s=q-vec2(-m*(.03+.045*fj),0.); s.x+=.012*sin(p.y*16.+uT*.9+fj*2.); float hh=.10+.05*fj*(3.2-fj); if(abs(s.x)<.009*(1.-smoothstep(-.2,hh,s.y))+.002&&s.y<hh&&d<0.) o=vec4(mix(vec3(.02,.20,.16),vec3(.30,.05,.10),step(1.5,fj))*(.5+.5*smoothstep(-.2,hh,s.y))*1.2,.92); } }',
      wall: 'vec2 q=p*13.; q.x+=.5*mod(floor(q.y),2.); vec2 g=fract(q)-vec2(.5,0.); float s=length(g*vec2(1.,1.)); float w=smoothstep(.03,.0,abs(s-.5))+smoothstep(.03,.0,abs(s-.34))*.7+smoothstep(.03,.0,abs(s-.18))*.5; c=mix(vec3(.05,.010,.016),vec3(.085,.014,.022),n1(floor(q)))*lamp+vec3(1.,.70,.32)*w*.05*lamp*smoothstep(.07,.11,d); c+=vec3(1.,.70,.30)*(exp(-abs(d-.014)*140.)+exp(-abs(d-.055)*240.)*.7)*.24*lamp; float sg=abs(fract(atan(p.y-.03,p.x)*7.64)-.5); c+=vec3(.6,.9,1.)*exp(-pow(abs(d-.035)*110.,2.))*smoothstep(.22,.0,sg)*.30*lamp;' }),
    sound: { ch: [[48, 55, 60, 62, 67], [50, 57, 62, 64, 69], [45, 52, 57, 60, 64], [53, 60, 65, 67, 72], [46, 53, 58, 62, 65], [43, 50, 55, 58, 62]], voice: 'pluck', beat: 'bubble', air: [220, .5, .5], go: 'dive' },
    stops: [
      { n: '珊瑚の門', s: '珊瑚', q: ['助けた亀が迎えに来て、', '背に乗れという。', '波の下にも、道はあった。'], zen: [.004, .060, .100], hor: [.020, .120, .155], a: [.16, .52, .56], b: [.50, .24, .30], key: [.72, 1, .96], y: -.4, k: 1.22, int: .58 },
      { n: '鯛と平目の舞', s: '舞', q: ['鯛や平目が輪をつくり、', '鱗のひかりで', '舞ってみせる。'], zen: [.006, .046, .108], hor: [.030, .100, .170], a: [.20, .46, .66], b: [.60, .30, .20], key: [1, .88, .66], y: 18.4, k: 1.5, int: .34 },
      { n: '海月の灯', s: '海月', q: ['くらげは灯籠、', 'ともっては消え、', '消えてはともる。'], zen: [.012, .022, .090], hor: [.050, .060, .160], a: [.28, .30, .66], b: [.50, .22, .50], key: [.92, .76, 1], y: 18.4, k: 1.32, int: .50 },
      { n: '竜宮城', s: '竜宮', q: ['玻璃の瓦に珊瑚の柱。', '四方の窓を開ければ、', '春夏秋冬がいちどに見えた。'], zen: [.004, .056, .086], hor: [.030, .130, .140], a: [.24, .56, .50], b: [.62, .36, .18], key: [1, .92, .70], y: -.4, k: 1.42, int: .46 },
      { n: '乙姫', s: '乙姫', q: ['「どうか、いつまでも。」', '三日と思った日々は、', '地上の三百年。'], zen: [.022, .024, .084], hor: [.085, .065, .150], a: [.46, .34, .62], b: [.66, .28, .36], key: [1, .78, .86], y: 18.2, k: 1.28, int: .48 },
      { n: '玉手箱', s: '玉手箱', q: ['開けてはならぬ箱のなかに、', 'しまわれていたのは、', '過ぎた歳月だった。'], zen: [.008, .018, .056], hor: [.040, .070, .120], a: [.30, .36, .54], b: [.36, .26, .46], key: [.90, .92, 1], y: 10.5, k: 1.3, int: .52 }
    ],
    anim: `
  if(d.z>-.5&&m>=1.&&m<1.5){ if(d.z>.5){ float id=d.y,g=id*6.283+uT*(.30+.10*d.z)*(mod(d.z,2.)<.5?-1.:1.),sp=2.6+d.z*1.45,s=mod(d.z,2.)<.5?-1.:1.; p.z+=sin(uT*5.+id*50.-p.x*2.)*d.x*2.; p.xz=r2(p.xz,-(g+1.5708*s)); p+=vec3(cos(g)*sp*1.05,(d.z-2.5)*1.5+sin(g*2.+id*6.)*.9,sin(g)*sp*.62); } }
  if(m<.5){ p.x+=sin(uT*.6+p.y*.4)*.35*d.x*d.x; if(d.z>.5) p.x+=sin(uT*1.1+d.y)*.12; }
  else if(m>1.5&&m<2.5){ float b=sin(uT*1.5+d.y*30.); p.y+=b*.35+sin(uT*.4+d.y*20.)*.5; if(d.w>0.){ p.x+=sin(uT*1.2-d.w*1.1+d.y*40.)*.22*d.w; p.z+=cos(uT*1.0-d.w*.9+d.y*31.)*.18*d.w; p.y+=b*.12*d.w; } f=.75+.35*b*step(.5,d.x); }
  else if(m>3.5&&m<4.5){ if(d.z>.5){ p.y+=sin(uT*1.0-d.x*7.+d.y*3.)*.55*d.x; p.x+=cos(uT*.7-d.x*5.+d.y*3.)*.45*d.x; } p.y+=.18*sin(uT*.6); }
  else if(m>4.5&&d.w>.5){ float l=d.z>1.5?d.x:fract(d.x+uT*(.030+.02*d.y)),q=sqrt(l),a=d.y*6.283+l*5.+uT*.25; p.x=p.x*(1.+2.*q)*(d.z>1.5?0.:1.)+cos(a)*(.4+3.6*q*l+.6*q)+l*l*3.; p.z+=sin(a)*(.3+1.6*l); p.y+=l*13.; f=(1.-l)*smoothstep(0.,.06,l)*1.4; }
`,
    figures: n => [gate, dance, lanterns, palace, otohime, box5].map(g => g(n)),
    vehicle: {
      build(mats) { const l = [{ g: turtle(mats), s: 0, h: 1.4 }]; [[4.6, 2.4, -1.4], [5.6, 1.2, .8], [6.6, 3.2, -.2], [-4.2, 2.6, 1.0], [-5.0, 1.4, -1.0], [-6.0, 3.0, -.6], [-7.2, 1.8, .8], [-8.6, 2.7, -1.2], [-10, 1.6, .2]].forEach((q, i) => l.push({ g: uo(mats, i), s: q[0], h: .4, y: q[1], z: q[2], t: i + 1 })); return l; },
      pose(l, path, dist) { ride(l, path, dist, 1.05, .22); l[0].g.userData.fl.forEach(([f, big, s]) => { const a = Math.sin(dist * .55 - (big ? 0 : 1)); f.rotation.x = -s * (big ? .05 + .55 * a : .25 * a); f.rotation.y = s * (big ? .22 * Math.cos(dist * .55) : .2); }); l.forEach(v => { if (v.t) v.g.rotation.y += .22 * Math.sin(dist * 1.6 + v.t * 2); }); }
    },
    stage(k) {
      field(k, { n: 130, near: 8, z: [-6, -50], size: [2.2, 8], sway: 1.3, make(i) { const l = []; if (i % 3 === 0) { const go = (q, a, len, d) => { const e = [q[0] + Math.cos(a) * len, q[1] + Math.sin(a) * len, q[2] + (R() - .5) * len * .6]; l.push([q, e, 1 + i % 2]); if (d < 4) for (const s of [-1, 1]) go(e, a + s * (.35 + .25 * R()), len * .74, d + 1); }; for (let j = 0; j < 2; j++) go([0, 0, 0], PI / 2 + (j - .5) * .6, .16, 0); } else for (let j = 0; j < 4; j++) { const a = R() * TAU, x0 = Math.cos(a) * .05, z0 = Math.sin(a) * .05, h = .6 + .4 * R(), w = t => [x0 + .014 * Math.sin(t * 6 + j) + x0 * t, t * h, z0 + .014 * Math.cos(t * 5 + j)]; for (let q = 0; q < 14; q++) { const A = w(q / 14), B = w((q + 1) / 14); l.push([A, B]); if (q > 1) { const s = q % 2 ? 1 : -1; l.push([B, [B[0] + s * .035, B[1] + .05, B[2] + .02 * s]]); } } } return { l }; },
        color: 'float K=floor(aK+.5); c=(K<.5?mix(vec3(.10,.72,.44),vec3(.45,.95,.40),h):K<1.5?vec3(1.,.36,.40):vec3(.80,.48,1.))*(.30+.35*h)*(.85+.2*sin(uT+R*40.)); c=mix(c,uHor*.6,far*.7);' });
      motes(k, { n: 320, y: [.1, 13], rise: .055, even: 1, frag: BUBBLE, drift: .5, ps: .26, max: 30, color: 'c=mix(vec3(.6,.95,1.),vec3(1.),aS.w)*.42;' });
      motes(k, { n: 900, y: [.2, 14], rise: -.004, even: 1, ps: .05, max: 6, color: 'c=mix(uNA0(),vec3(1.),.4)*.25*(.5+.5*sin(t+aS.y*60.));'.replace('uNA0()', 'uKey') });
      trail(k, { from: 1, w: .8, y: .8, haze: .12, tall: .7, color: 'vec3(.7,1.,1.)' });
    }
  };
})();
