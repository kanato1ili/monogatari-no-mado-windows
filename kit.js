/* 作品づくりの道具。乱数の種は固定なので、毎回同じ絵になる。 */
(function () {
  let sd = 20;
  const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const G = () => Math.sqrt(-2 * Math.log(Math.max(R(), 1e-9))) * Math.cos(6.28318 * R());
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const PI = Math.PI, TAU = PI * 2;


  /* 粒子 N 個と光の線でできた「空の姿」 */
  class Figure {
    constructor(n) {
      this.n = n; this.i = 0;
      this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.dat = new Float32Array(n * 4);
      this.lp = []; this.lc = []; this.ld = []; this.lr = [];
    }
    pt(p, c, size, d) {
      if (this.i >= this.n) return;
      const i = this.i++;
      this.pos.set(p, i * 3); this.col.set([c[0], c[1], c[2], size], i * 4); this.dat.set(d || [0, 0, 0, 0], i * 4);
    }
    fill(list) { // [重み, 生成関数] の表から残りの粒子を埋める
      const tot = list.reduce((s, l) => s + l[0], 0), rest = this.n - this.i;
      list.forEach((l, k) => {
        const m = k === list.length - 1 ? this.n - this.i : Math.floor(rest * l[0] / tot);
        for (let j = 0; j < m; j++) l[1](j, m);
      });
    }
    curve(fn, n, c, d, r0, r1) { // fn(u) を折れ線にする
      let a = fn(0);
      for (let i = 1; i <= n; i++) {
        const u0 = (i - 1) / n, u = i / n, b = fn(u);
        this.lp.push(...a, ...b);
        const c0 = typeof c === 'function' ? c(u0) : c, c1 = typeof c === 'function' ? c(u) : c;
        this.lc.push(...c0, ...c1);
        this.ld.push(...(typeof d === 'function' ? d(u0, a) : d || [0, 0, 0, 0]), ...(typeof d === 'function' ? d(u, b) : d || [0, 0, 0, 0]));
        this.lr.push(mix(r0 || 0, r1 === undefined ? 1 : r1, u0), mix(r0 || 0, r1 === undefined ? 1 : r1, u));
        a = b;
      }
    }
    done() {
      const A = (a, s) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), s);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', A(this.lp, 3)); g.setAttribute('aCol', A(this.lc, 3));
      g.setAttribute('aDat', A(this.ld, 4)); g.setAttribute('aRev', A(this.lr, 1));
      return { pos: A(this.pos, 3), col: A(this.col, 4), dat: A(this.dat, 4), lines: g };
    }
  }

  /* 立体の部品を「塗り(面)・稜線(線)・燐光(点)」で同時に組み立てる */
  const T = window.THREE, M4 = () => new T.Matrix4();
  class Kit {
    constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.id = []; this.ep = []; this.em = []; }
    add(geo, mat, o = {}) {
      const m = M4().compose(new T.Vector3(...(o.at || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))), new T.Vector3(...(o.scale || [1, 1, 1])));
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
      const a = g.attributes, k = a.position.count;
      for (let i = 0; i < k; i++) {
        this.p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); this.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
        this.u.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); this.m.push(mat); this.id.push(o.id || 0);
      }
      if (o.edge !== false) { const e = new T.EdgesGeometry(geo, o.edge || 28).applyMatrix4(m).attributes.position; for (let i = 0; i < e.count; i++) { this.ep.push(e.getX(i), e.getY(i), e.getZ(i)); this.em.push(mat === 1 || o.gold ? 1 : 0); } }
      return this;
    }
    line(pts, gold) { for (let i = 1; i < pts.length; i++) { this.ep.push(...pts[i - 1], ...pts[i]); this.em.push(gold ? 1 : 0, gold ? 1 : 0); } return this; }
    group(mats, dots) {
      const F = (a, s) => new T.Float32BufferAttribute(a, s), grp = new T.Group();
      const g = new T.BufferGeometry(); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('aM', F(this.m, 1)); g.setAttribute('aId', F(this.id, 1));
      const me = new T.Mesh(g, mats.solid); me.renderOrder = 20; grp.add(me);
      const l = new T.BufferGeometry(); l.setAttribute('position', F(this.ep, 3)); l.setAttribute('aM', F(this.em, 1));
      const ln = new T.LineSegments(l, mats.line); ln.renderOrder = 21; grp.add(ln);
      if (dots) {
        const q = [], sd = [], c = this.ep.length / 6;
        for (let i = 0; i < dots; i++) { const e = Math.floor(R() * c) * 6, t = R(); for (let j = 0; j < 3; j++) q.push(this.ep[e + j] * (1 - t) + this.ep[e + 3 + j] * t + G() * .012); sd.push(R()); }
        const d = new T.BufferGeometry(); d.setAttribute('position', F(q, 3)); d.setAttribute('aSeed', F(sd, 1));
        const pt = new T.Points(d, mats.dot); pt.renderOrder = 22; grp.add(pt);
      }
      grp.traverse(o => { o.frustumCulled = false; });
      return grp;
    }
  }
  const box = (x, y, z) => new T.BoxGeometry(x, y, z);
  const cylX = (r, l, s = 32, r2) => new T.CylinderGeometry(r2 === undefined ? r : r2, r, l, s).rotateZ(-PI / 2); // +x 側が r2
  const cylZ = (r, l, s = 28) => new T.CylinderGeometry(r, r, l, s).rotateX(PI / 2);

  /* ── 形。どれも at(u, v) → [x, y, z] の関数で、光の姿にも立体にもなる ── */
  const cl = x => Math.min(1, Math.max(0, x)), V = a => new T.Vector3(a[0], a[1], a[2] || 0);
  const spline = (a, closed) => { const c = new T.CatmullRomCurve3(a.map(V), !!closed); return u => { const p = c.getPoint(cl(u)); return [p.x, p.y, p.z]; }; };
  const tube = (pts, w, o = {}) => { // 背骨に沿った管。w(u) は太さ、flat はつぶれ
    const N = o.N || 160, c = new T.CatmullRomCurve3(pts.map(V), !!o.closed), F = [], W = typeof w === 'function' ? w : () => w;
    for (let i = 0; i <= N; i++) { const t = c.getTangent(i / N), a = Math.abs(t.z) > .95 ? new T.Vector3(1, 0, 0) : new T.Vector3(-t.y, t.x, 0).normalize(); F.push([c.getPoint(i / N), a, t.clone().cross(a).normalize()]); }
    return (u, v, k = 1) => { const [p, a, b] = F[Math.round(cl(u) * N)], r = W(cl(u)) * k, x = Math.cos(v * TAU) * r, y = Math.sin(v * TAU) * r * (o.flat || 1); return [p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y]; };
  };
  const lathe = (prof, o = {}) => { // ろくろ。prof は [半径, 高さ]
    const c = new T.CatmullRomCurve3(prof.map(p => new T.Vector3(p[0], p[1], 0)), false, 'catmullrom', o.hard ? 0 : .5), n = o.flute || [0, 1, 0];
    return (u, v, k = 1) => { const p = c.getPoint(cl(u)), a = v * TAU, r = Math.max(0, p.x) * k * (1 + n[0] * Math.cos(a * n[1] + u * (n[2] || 0))); return [Math.cos(a) * r, p.y, Math.sin(a) * r * (o.flat || 1)]; };
  };
  const ball = (p, r, s = [1, 1, 1]) => (u, v, k = 1) => { const y = Math.cos(u * PI), q = Math.sin(u * PI) * r * k, a = v * TAU; return [p[0] + Math.cos(a) * q * s[0], p[1] + y * r * k * s[1], p[2] + Math.sin(a) * q * s[2]]; };
  const move = (at, p = [0, 0, 0], rot = [0, 0, 0], s = 1) => { const m = M4().compose(V(p), new T.Quaternion().setFromEuler(new T.Euler(...rot)), Array.isArray(s) ? V(s) : new T.Vector3(s, s, s)), q = new T.Vector3(); return (...a) => { const r = at(...a); q.set(r[0], r[1], r[2] || 0).applyMatrix4(m); return [q.x, q.y, q.z]; }; };
  const poly = (pts, closed = true) => { const a = closed ? [...pts, pts[0]] : pts, n = a.length - 1; return u => { const t = cl(u) * n, i = Math.min(n - 1, Math.floor(t)), g = t - i, A = a[i], B = a[i + 1]; return [mix(A[0], B[0], g), mix(A[1], B[1], g), mix(A[2] || 0, B[2] || 0, g)]; }; };
  const ring = (p, r, ax = 'z', s = 1) => u => { const c = Math.cos(u * TAU) * r, q = Math.sin(u * TAU) * r * s; return ax === 'z' ? [p[0] + c, p[1] + q, p[2]] : ax === 'y' ? [p[0] + c, p[1], p[2] + q] : [p[0], p[1] + c, p[2] + q]; };

  /* 部品の表から姿を作る。
     {at, c, n:粒の重み, ribs, rings, li:線の明るさ, pi:粒の明るさ, ps:粒の大きさ, d:動き, r:[現れ始め, 終わり], halo}
     {curve, seg, ...} {star:[x,y,z], size, c} {dust:()=>点, n, c, ps} */
  function compose(n, list) {
    const f = new Figure(n), fl = [], F = (c, ...a) => typeof c === 'function' ? c(...a) : c, Z = [0, 0, 0, 0];
    for (const s of list.flat(9)) {
      const c = s.c || [.7, .85, 1], li = s.li === undefined ? .35 : s.li, pi = s.pi === undefined ? .45 : s.pi, ps = s.ps || .06, r = s.r || [0, .85], d = (u, v, p) => F(s.d, u, v, p) || Z, sz = () => ps * (.8 + .5 * R() + 1.5 * R() ** 6);
      if (s.star) { for (let i = 0; i < 12; i++) f.pt([s.star[0] + G() * .04 * s.size, s.star[1] + G() * .04 * s.size, s.star[2] || 0], mul(F(c, 0, 0), i ? .5 : .85), i ? s.size * .28 : s.size, d(0, 0, s.star)); }
      else if (s.curve) {
        if (li) f.curve(s.curve, s.seg || 24, u => mul(F(c, u, 0), li * (s.fade ? 1 - s.fade * u : 1)), (u, p) => d(u, 0, p), r[0], r[1]);
        if (s.n) fl.push([s.n, () => { const u = R(), p = s.curve(u), j = s.j || .03, q = [p[0] + G() * j, p[1] + G() * j, (p[2] || 0) + G() * j]; f.pt(q, mul(F(c, u, 0), pi * (.4 + R())), sz(), d(u, 0, p)); }]);
      } else if (s.at) {
        const A = s.ribs === undefined ? 12 : s.ribs, B = s.rings === undefined ? 12 : s.rings, C = (u, v) => mul(F(c, u, v), li);
        for (let j = 0; j < A; j++) f.curve(u => s.at(u, j / A), s.su || 36, u => C(u, j / A), (u, p) => d(u, j / A, p), r[0], r[1]);
        for (let j = 1; j < B; j++) { const u = j / B, q = mix(r[0], r[1], u * .85); f.curve(v => s.at(u, v), s.sv || 24, v => C(u, v), (v, p) => d(u, v, p), q, Math.min(1, q + .12)); }
        if (s.n !== 0) fl.push([s.n || 1, () => { const u = R(), v = R(), p = s.at(u, v); f.pt(p, mul(F(c, u, v), pi * (.4 + R())), sz(), d(u, v, p)); }]);
        if (s.halo) fl.push([(s.n || 1) * .3, () => { const u = R(), v = R(), k = 1 + s.halo * R() * R(), p = s.at(u, v, k); f.pt(p, mul(F(c, u, v), .22 * R()), ps * 1.5, d(u, v, p)); }]);
      } else if (s.dust) fl.push([s.n || 1, () => { const p = s.dust(); f.pt(p, mul(F(c, R(), R()), pi * (.3 + R())), sz(), d(R(), R(), p)); }]);
    }
    f.fill(fl); return f.done();
  }

  // 立体の部品にも同じ形を使う
  Kit.prototype.surf = function (at, mat, o = {}) {
    const nu = o.nu || 24, nv = o.nv || 24, p = [], uv = [], ix = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...at(i / nu, j / nv)); uv.push(j / nv, i / nu); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    this.add(g, mat, { edge: false, id: o.id });
    for (let j = 0; j < (o.ribs || 0); j++) { const c = []; for (let i = 0; i <= nu; i++) c.push(at(i / nu, j / o.ribs)); this.line(c, o.gold); }
    for (let i = 1; i < (o.rings || 0); i++) { const c = []; for (let j = 0; j <= nv; j++) c.push(at(i / o.rings, j / nv)); this.line(c, o.gold); }
    return this;
  };
  // 部品の表を立体にする。{at, m:材質, lc:縦の線, lr:横の線, gold} {curve, gold} {geo, m, at0, rot, scale, edge, id}
  Kit.prototype.shapes = function (list) {
    for (const s of list.flat(9)) {
      if (s.geo) this.add(s.geo, s.m, { at: s.at0, rot: s.rot, scale: s.scale, edge: s.edge, id: s.id, gold: s.gold });
      else if (s.at && s.m !== undefined) this.surf(s.at, s.m, { nu: s.nu, nv: s.nv, ribs: s.lc, rings: s.lr, gold: s.gold, id: s.id });
      else if (s.curve) { const c = [], n = s.seg || 24; for (let i = 0; i <= n; i++) c.push(s.curve(i / n)); this.line(c, s.gold); }
    }
    return this;
  };
  const solid = (mats, dots, ...list) => new Kit().shapes(list).group(mats, dots);

  /* 人。足もとが原点、背丈はおよそ 7。c 衣・c2 髪や帯・arms は袖の通り道・hair は long/bun/short/none */
  function person(o = {}) {
    const M = (at, p, rot, s) => move(p ? move(at, p, rot, s) : at, o.p, o.rot, o.s || 1), c = o.c || [.6, .8, 1], c2 = o.c2 || mul(c, .6), sk = o.skin || [1, .86, .74], d = o.d, r = o.r, L = [], w = o.w || 1, B = { d, r };
    L.push({ ...B, at: M(lathe(o.robe || [[1.75 * w, 0], [1.45 * w, 1], [1.02 * w, 2.4], [.60, 3.7], [.50, 4.15], [.70, 4.9], [.62, 5.4], [.18, 5.72]], { flat: .72, flute: [.05, 9] })), c, ribs: 20, rings: 9, n: o.n || 2, m: o.m === undefined ? 4 : o.m, lc: 9, nv: 26 });
    L.push({ ...B, at: M(lathe([[.52, 3.9], [.49, 4.15], [.55, 4.45]], { flat: .74 })), c: o.belt || [1, .78, .36], ribs: 14, rings: 4, li: .6, n: .2, m: o.mb === undefined ? 1 : o.mb, nu: 4, gold: 1 });
    L.push({ ...B, at: M(ball([0, 6.25, 0], .50, [.86, 1.08, .92])), c: sk, ribs: 10, rings: 8, n: .5, m: 12 });
    const H = { ...B, c: c2, m: o.mh || 0 }, hr = o.hair || 'long';
    if (hr !== 'none') L.push({ ...H, at: M((u, v) => ball([0, 0, 0], .57, [.92, 1.05, 1])(u * .62, v), [-.03, 6.33, 0], [0, 0, .5]), ribs: 14, rings: 5, n: .4 });
    if (hr === 'long') L.push({ ...H, at: M(tube([[-.32, 6.5], [-.60, 5.9], [-.66, 4.9], [-.78, 3.6], [-1.0, 2.2]], u => .34 - .12 * u, { flat: 1.35 })), ribs: 14, rings: 4, n: .8, lc: 6 });
    if (hr === 'bun') for (const z of [.3, -.3]) L.push({ ...H, curve: M(ring([-.02, 7.05, z], .32)), li: .8, n: .2, gold: 1 }, { ...H, curve: M(ring([-.02, 7.05, z], .24)), li: .5 });
    if (hr === 'knot') L.push({ ...H, at: M(ball([-.22, 7.0, 0], .2, [.8, 1.3, .8])), ribs: 6, rings: 4, n: .1, nu: 8, nv: 10 }, { ...B, curve: M(ring([-.18, 6.82, 0], .15, 'y')), c: [1, .78, .36], li: .8, gold: 1 });
    if (hr === 'crown') for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = i % 2 ? .55 : .95; L.push({ ...B, curve: M(poly([[Math.cos(a - .3) * .46, 6.72, Math.sin(a - .3) * .46], [Math.cos(a) * .56, 6.72 + h, Math.sin(a) * .56], [Math.cos(a + .3) * .46, 6.72, Math.sin(a + .3) * .46]], false)), seg: 4, c: [.95, .98, 1], li: 1, n: .1, gold: 1 }); }
    (o.arms || [[[0, 5.2, .55], [.6, 4.4, .85], [1.3, 4.3, .5]], [[0, 5.2, -.55], [.6, 4.4, -.85], [1.3, 4.3, -.5]]]).forEach(a => L.push({ ...B, at: M(tube(a, o.sleeve || (u => .19 + .26 * u * u))), c, ribs: 9, rings: 6, n: .5, m: o.m === undefined ? 4 : o.m, lc: 4 }));
    return L;
  }
  /* 鳥。+x が頭。動きの番号は d = [羽ばたく量, 個体, 組, 0] */
  function bird(o) {
    const s = o.s || 1, id = o.id || 0, g = o.g || 0, M = at => move(at, o.p, o.rot, s), c = o.c, c2 = o.c2 || mul(c, .6), sp = o.span || 1.5, ch = o.chord || .55, L = [], z = [0, id, g, 0];
    for (const q of [1, -1]) L.push({ at: M((u, v) => [.26 - .75 * u * u * (o.sweep || 1) - (ch - .35 * ch * u) * v * (1 + .25 * Math.sin(u * 22)), .04 + .10 * Math.sin(u * PI), q * (.06 + sp * u)]), c: (u, v) => mix3(c, c2, v), d: u => [u * u * s * sp * .5 * (o.flap || 1), id, g, 0], ribs: o.ribs || 4, rings: o.rings || 5, su: 7, sv: 3, li: o.li || .5, n: o.n || 1, m: o.m, nu: 8, nv: 3, lc: 2, lr: 5 });
    L.push({ at: M(tube([[-.62, 0], [-.3, .02], [.1, .03], [.45, .10], [.68, .10], [.86, .06]], u => .17 * Math.sin(Math.min(1, u * 1.08 + .04) * PI) ** .7 + .01, { N: 24 })), c: o.cb || c, d: z, ribs: 5, rings: 5, su: 9, sv: 8, n: (o.n || 1) * .5, li: o.li || .5, m: o.mb === undefined ? o.m : o.mb, nu: 10, nv: 8 });
    L.push({ at: M((u, v) => [-.5 - (o.tail || .7) * u, .02, (v - .5) * (.10 + .3 * u)]), c: c2, d: z, ribs: 5, rings: 2, su: 3, sv: 3, n: .2, li: o.li || .5, m: o.m, nu: 3, nv: 3, lc: 3 });
    return L;
  }
  /* 鹿。蹄が y=0。legs:false なら胴だけ(脚は別に動かす) */
  const DEER_LEG = [[[0, 0, 0], [.06, -.55, 0], [-.04, -.95, 0], [.02, -1.5, 0]], u => .15 * (1 - u) ** 1.2 + .05];
  function deer(o = {}) {
    const M = at => move(at, o.p, o.rot, o.s || 1), c = o.c || [.8, .9, 1], c2 = o.c2 || [1, .8, .45], d = o.d, L = [], B = { c, d, m: o.m === undefined ? 9 : o.m, li: o.li }, n = o.n || 1;
    L.push({ ...B, at: M(tube([[-1.15, 1.72, 0], [-.6, 1.72, 0], [.2, 1.62, 0], [.85, 1.78, 0], [1.15, 2.0, 0]], u => .12 + .36 * Math.sin(Math.min(1, u * 1.05 + .08) * PI) ** .6, { flat: .82 })), ribs: 14, rings: 16, n: 4 * n, lc: 8, lr: 0 });
    L.push({ ...B, at: M(tube([[.85, 1.85, 0], [1.25, 2.3, 0], [1.55, 2.75, 0]], u => .30 - .13 * u)), ribs: 12, rings: 7, n: 1.5 * n, lc: 6 }, { ...B, at: M(tube([[1.42, 2.8, 0], [1.75, 2.78, 0], [2.2, 2.55, 0]], u => .19 * (1 - u * .55))), ribs: 10, rings: 7, n: n, lc: 6 }, { ...B, at: M(ball([2.22, 2.53, 0], .085)), c: c2, m: o.mn === undefined ? 0 : o.mn, ribs: 5, rings: 4, n: .1 * n, nu: 8, nv: 8 }, { ...B, at: M(ball([-1.25, 1.85, 0], .13, [1, 1.3, .8])), m: 8, ribs: 5, rings: 4, n: .1 * n, nu: 8, nv: 8 });
    for (const s of [1, -1]) { L.push({ ...B, at: M((u, v) => [1.38 - .12 * u, 2.88 + .16 * u, s * (.12 + .32 * u) + (v - .5) * .02]), ribs: 2, rings: 2, su: 2, sv: 2, n: .05, nu: 2, nv: 2, lc: 2 });
      const A = tube([[1.45, 2.9, s * .10], [1.25, 3.4, s * .35], [1.0, 3.9, s * .55], [1.25, 4.35, s * .62], [1.65, 4.55, s * .55]], u => .05 * (1 - u * .7)); L.push({ ...B, at: M(A), c: c2, m: 1, ribs: 5, rings: 12, n: .6 * n, li: .7, nu: 20, nv: 8, lc: 2, gold: 1 });
      for (const [q, x, y] of [[.12, .5, .35], [.38, -.35, .3], [.6, -.35, .32], [.8, .05, .45]]) { const b = A(q, 0); L.push({ ...B, at: M(tube([b, [b[0] + x * .6, b[1] + y * .5, b[2] + s * .04], [b[0] + x, b[1] + y, b[2] + s * .10]], u => .035 * (1 - u * .7))), c: c2, m: 1, ribs: 4, rings: 4, n: .12 * n, li: .7, nu: 6, nv: 6, lc: 1, gold: 1 }); } }
    if (o.legs) o.legs.forEach(([x, z, a, b]) => L.push({ ...B, at: M(tube([[x, 1.6, z], [x + Math.sin(a) * .6, 1.6 - Math.cos(a) * .6, z], [x + Math.sin(a) * .6 + Math.sin(b) * .85, 1.6 - Math.cos(a) * .6 - Math.cos(b) * .85, z]], DEER_LEG[1])), ribs: 7, rings: 8, n: .5 * n }));
    return L;
  }
  /* 魚。+x が頭。d = [尾の振れ, 個体, 組, 0] */
  function fish(o) {
    const s = o.s || 1, id = o.id || 0, g = o.g || 0, H = o.h || .42, M = at => move(at, o.p, o.rot, s), c = o.c, c2 = o.c2 || mul(c, .6), D = (u, v, p) => [0, id, g, 0], L = [], dt = x => [s * .22 * cl((.5 - x) / 1.9) ** 1.5, id, g, 0];
    const body = (u, v) => { const x = 1 - 1.75 * u, r = Math.sin(Math.min(1, u * .93 + .03) * PI) ** .62, a = v * TAU; return [x, Math.cos(a) * H * r, Math.sin(a) * .2 * r]; }, dd = u => dt(1 - 1.75 * u);
    L.push({ at: M(body), c: (u, v) => mix3(c, c2, .5 - .5 * Math.cos(v * TAU)), d: dd, ribs: o.ribs || 7, rings: o.rings || 8, su: 12, sv: 12, li: o.li || .5, n: o.n || 1, m: o.m, nu: 16, nv: 14, lc: 6, lr: 9, gold: o.gold });
    L.push({ at: M((u, v) => { const y = (v * 2 - 1); return [-.68 - .62 * u * (.55 + .45 * Math.abs(y)), y * (.08 + .5 * u) * (H / .42), 0]; }), c: c2, d: u => dt(-.68 - .62 * u), ribs: 8, rings: 3, su: 4, sv: 8, li: o.li || .5, n: (o.n || 1) * .35, m: o.m, nu: 5, nv: 8, lc: 8 });
    for (const q of [1, -1]) L.push({ at: M((u, v) => [.45 - 1.0 * u - .12 * v, q * (H * Math.sin(Math.min(1, (.55 + 1.0 * u) / 1.75 * .93 + .03) * PI) ** .62 * .97 + v * .30 * Math.sin(u * PI) ** .6), 0]), c: c2, d: u => dt(.45 - u), ribs: 9, rings: 2, su: 2, sv: 9, li: o.li || .5, n: (o.n || 1) * .2, m: o.m, nu: 9, nv: 2, lc: 0 });
    for (const q of [1, -1]) L.push({ at: M(ball([.66, .08, q * .13], .055)), c: [1, .95, .8], d: D, ribs: 4, rings: 3, su: 5, sv: 6, li: .8, n: .06, m: 1, nu: 6, nv: 8 });
    return L;
  }
  /* 海月。d = [拍動, 個体, 組, 触手の深さ] */
  function jelly(o) {
    const s = o.s || 1, id = o.id || 0, g = o.g || 0, c = o.c, c2 = o.c2 || mul(c, .7), M = at => move(at, o.p, o.rot, s), L = [];
    L.push({ at: M(lathe([[.02, .92], [.55, .80], [.92, .42], [1.05, 0], [.96, -.14], [.86, -.06]], { flute: [.05, 8] })), c: (u, v) => mix3(c, [1, 1, 1], u > .8 ? .5 : 0), d: u => [1, id, g, 0], ribs: o.ribs || 16, rings: 9, su: 16, sv: 24, li: .42, n: 3, halo: .5 });
    L.push({ at: M(lathe([[.02, .5], [.4, .35], [.45, .1], [.2, 0]])), c: c2, d: () => [1, id, g, 0], ribs: 8, rings: 4, su: 6, sv: 12, li: .5, n: 1 });
    for (let i = 0; i < (o.arms || 14); i++) { const a = i / (o.arms || 14) * TAU, l = (o.len || 2.8) * (.7 + .5 * R()), r = i % 3 ? .92 : .25; L.push({ curve: M(u => [Math.cos(a) * r * (1 - u * .35), -.1 - l * u, Math.sin(a) * r * (1 - u * .35)]), seg: 16, c: u => mix3(c, c2, u), li: i % 3 ? .45 : .75, fade: .7, n: .22, d: u => [1, id + a * .05, g, u * l * s] }); }
    return L;
  }
  // 珊瑚・枝。先へ行くほど細かく分かれる
  function coral(p, o = {}) { const L = [], go = (q, a, b, l, k) => { const e = [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l, q[2] + b * l], m = [mix(q[0], e[0], .5) - Math.sin(a) * l * .10, mix(q[1], e[1], .5), mix(q[2], e[2], .5)]; L.push({ at: tube([q, m, e], (o.w || .16) * .62 ** k, { N: 12 }), ribs: k < 2 ? 6 : 3, rings: k < 2 ? 5 : 2, su: 6, sv: 7, c: mix3(o.c, o.c2 || o.c, k / (o.deep || 4)), li: .5, n: .6 ** k * 2, d: [cl((e[1] - p[1]) / 9), 0, o.g || 0, 0], r: [k * .14, .45 + k * .12], m: o.m, nu: 5, nv: 7, lc: 3 }); if (k >= (o.deep || 4)) { L.push({ star: e, size: o.tip || .4, c: o.c2 || o.c, d: [cl((e[1] - p[1]) / 9), 0, o.g || 0, 0] }); return; } const N = k ? 2 : 3; for (let i = 0; i < N; i++) go(e, a + (i - (N - 1) / 2) * (o.spread || .72) + G() * .12, b * .5 + G() * .22, l * (.72 + .14 * R()), k + 1); }; go(p, o.a === undefined ? PI / 2 : o.a, 0, o.l || 2.6, 0); return L; }
  /* 反り屋根の楼 */
  function hall(o) {
    const [x, y, z] = o.p, w = o.w, D = o.d || w * .55, h = o.h, c = o.c || [1, .34, .30], g = o.roof || [1, .76, .34], r = o.r || [0, .8], L = [], roof = s => (u, v) => { const t = v * 2 - 1, e = 1.36, k = 1 - u * .72; return [x + t * w * e * k, y + h + .5 * w * .18 * Math.abs(t) ** 3 * (1 - u) + (o.rise || .9) * u ** .7, z + s * D * e * (1 - u)]; };
    for (const s of [1, -1]) L.push({ at: roof(s), ribs: 26, rings: 9, su: 6, sv: 24, c: (u, v) => mix3(g, [1, .95, .8], u), li: .34, n: 4, r }, { curve: v => roof(s)(0, v), c: g, li: .9, r });
    for (let j = 0; j <= 8; j++) for (const s of [1, -1]) for (const q of [-.05, .05]) L.push({ curve: poly([[x + (j / 4 - 1) * w + q, y, z + s * D], [x + (j / 4 - 1) * w + q, y + h, z + s * D]], false), seg: 2, c, li: .7, n: .25, r });
    for (const t of [0, .07, .30, .9, 1]) L.push({ curve: poly([[x - w, y + t * h, z - D], [x + w, y + t * h, z - D], [x + w, y + t * h, z + D], [x - w, y + t * h, z + D]]), seg: 16, c: t < .4 ? g : c, li: .6, n: .8, r });
    for (let i = 0; i < 6; i++) L.push({ star: [x + (i / 5 * 2 - 1) * w * .8, y + h * .5, z + D], size: .8, c: [1, .68, .3] }); return L;
  }
  // 舟の胴。L 半長・W 半幅・H 舷の高さ・a,b 舳先のそり(底・舷)
  const hull = (L, W, H, a = .5, b = 1, e = 3) => (u, v) => { const t = cl(u) * 2 - 1, k = (v - .5) * PI, A = Math.abs(t), w = W * Math.sqrt(Math.max(0, 1 - A ** e)), lo = a * A ** 2.4, hi = H + b * A ** 2.6; return [t * L, mix(hi, lo, Math.cos(k) ** .8), Math.sin(k) * w]; };
  /* 帆船。+x が舳先、船底が y=0。帆は横から見えるように開いてある(yaw) */
  function ship(o = {}) {
    const M = at => move(at, o.p, o.rot, o.s || 1), c = o.c || [.5, .8, 1], cs = o.sail || [.9, .96, 1], g = o.trim || [1, .78, .4], d = o.d, n = o.n || 1, B = { d, c, m: o.m === undefined ? 9 : o.m }, S = { d, c: cs, m: o.ms === undefined ? 8 : o.ms }, L = [], h = hull(3.7, 1.08, 1.05, .35, .95, 3), yaw = o.yaw || .95, sn = Math.sin(yaw), cs0 = Math.cos(yaw), K = o.s || 1, at0 = q => M(() => q)(), sc = [K, K, K];
    const block = (x0, x1, w0, w1, y0, y1) => (u, v) => { const t = v * 4, k = Math.floor(t) % 4, f = t - Math.floor(t), P = [[x0, -1], [x1, -1], [x1, 1], [x0, 1]], a = P[k], b = P[(k + 1) % 4], w = mix(w0, w1, u); return [mix(a[0], b[0], f), mix(y0, y1, u), mix(a[1], b[1], f) * w]; };
    L.push({ ...B, at: M(h), ribs: 20, rings: 24, su: 40, sv: 14, li: .4, n: 9 * n, nu: 48, nv: 22, lc: 10 }, { ...B, at: M((u, v) => { const a = h(u, 0), b = h(u, 1); return [a[0], a[1] - .14, mix(a[2], b[2], v) * .97]; }), ribs: 0, rings: 0, n: .8 * n, nu: 30, nv: 2, lc: 0 });
    for (const v of [0, .10, .90, 1]) L.push({ d, c: g, curve: M(u => { const a = h(u, v); return [a[0], a[1] + (v % 1 ? 0 : .02), a[2] * 1.01]; }), seg: 48, li: .9, n: .6 * n, gold: 1 });
    L.push({ ...B, at: M(block(-3.35, -1.75, .66, .72, 1.1, 2.25)), ribs: 16, rings: 6, su: 4, sv: 32, n: 2 * n, nu: 3, nv: 32 }, { ...B, at: M(block(-3.5, -2.35, .62, .70, 2.25, 2.85)), ribs: 12, rings: 3, su: 3, sv: 32, n: n, nu: 2, nv: 32 }, { ...B, at: M((u, v) => [mix(-3.5, -1.75, u), u < .66 ? 2.86 : 2.26, (v - .5) * 1.4]), ribs: 0, rings: 0, n: 0, nu: 3, nv: 2 });
    for (const [x0, x1, w, y] of [[-3.35, -1.75, .74, 2.27], [-3.5, -2.35, .72, 2.87], [-3.5, -2.35, .72, 3.12]]) L.push({ d, c: g, curve: M(poly([[x0, y, -w], [x1, y, -w], [x1, y, w], [x0, y, w]])), seg: 16, li: .9, n: .3 * n, gold: 1 });
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const q = [-3.12 + i * .40, 1.72, s * .72]; L.push({ geo: new T.BoxGeometry(.24, .42, .05), m: 2, at0: at0(q), scale: sc, id: 3 + i }, { d, c: [1, .72, .34], star: M(() => q)(), size: .7 * (o.s || 1) }); } for (let i = 0; i < 5; i++) L.push({ geo: new T.CylinderGeometry(.09, .09, .06, 12).rotateX(PI / 2), m: 1, at0: at0([-1.2 + i * .62, .86, s * 1.03]), scale: sc }); }
    L.push({ geo: new T.SphereGeometry(.16, 14, 10), m: 3, at0: at0([-3.72, 3.35, 0]), scale: sc, edge: false }, { d, c: [1, .7, .3], star: M(() => [-3.72, 3.35, 0])(), size: 1.6 * (o.s || 1) }, { d, c: g, curve: M(poly([[-3.5, 2.8, 0], [-3.78, 3.0, 0], [-3.72, 3.7, 0]], false)), seg: 6, gold: 1 });
    L.push({ ...B, at: M(tube([[3.0, 1.75, 0], [4.2, 2.3, 0], [5.4, 2.9, 0]], u => .085 - .04 * u)), ribs: 4, rings: 5, n: .4 * n, nu: 8, nv: 8 });
    for (const [x, H, k] of [[-1.55, 6.3, .84], [.35, 7.5, 1], [2.15, 6.6, .86]]) {
      L.push({ ...B, at: M(tube([[x, .8, 0], [x, H * .5, 0], [x, H, 0]], u => .10 - .06 * u)), ribs: 4, rings: 6, n: .5 * n, nu: 6, nv: 8 });
      [[1.9, 3.75, 2.9], [3.95, 5.45, 2.3], [5.6, 6.65, 1.6]].forEach(([a, b, w], i) => { const y0 = x < -1 ? Math.max(a, 3.0) * k + .3 : a * k + .25, y1 = b * k + .25, W = w * k; if (y1 - y0 < .3) return; const at = (u, v) => { const q = (v - .5) * W * (1 + .16 * u), e = .52 * Math.sin(u * PI * .9 + .2) * (1 - (v * 2 - 1) ** 2 * .6) * k; return [x + .1 - sn * q + cs0 * e, mix(y1, y0, u) + .12 * u * (v * 2 - 1) ** 2, cs0 * q + sn * e]; };
        L.push({ ...S, at: M(at), ribs: 11, rings: 7, su: 8, sv: 12, li: .42, n: 3.4 * k * n, nu: 8, nv: 12, lc: 5, lr: 3 }, { d, c: g, curve: M(v => { const q = at(0, v * 1.12 - .06); return [q[0], q[1] + .05, q[2]]; }), seg: 6, li: .8, n: .2 * n, gold: 1 }); if (o.mark && x > 0 && x < 1 && !i) L.push(o.mark((a, b) => { const q = at(a, b); return M(() => [q[0] + cs0 * .05, q[1], q[2] + sn * .05])(); })); });
      for (const s of [1, -1]) for (const e of [-.55, 0, .55]) L.push({ d, c, curve: M(poly([[x + e, 1.3, s * .92], [x, H * .82, 0]], false)), seg: 5, li: .4 });
      L.push({ d, c: o.flag || [1, .4, .4], at: M((u, v) => [x + .95 * u * k, H + .05 - .16 * v - .16 * u * (v - .5) * -1 + .06 * Math.sin(u * 6), .10 * Math.sin(u * 5)]), ribs: 3, rings: 5, su: 6, sv: 2, li: .8, n: .3 * n, m: o.mf === undefined ? 4 : o.mf, nu: 8, nv: 2 });
    }
    for (const [a, b] of [[[3.6, 2.05], [2.25, 5.6]], [[4.5, 2.5], [2.25, 6.3]], [[5.35, 2.9], [2.2, 6.6]]]) L.push({ ...S, at: M((u, v) => { const t = [mix(a[0], b[0], u), mix(a[1], b[1], u)], e = [mix(a[0], b[0] + .35, u) - .75 * (1 - u) * v - .1 * v, mix(a[1], b[1], u) - .15 * v * (1 - u)]; return [mix(t[0], e[0], v), mix(t[1], e[1], v), .30 * Math.sin(v * PI) * Math.sin(u * PI)]; }), ribs: 4, rings: 6, su: 8, sv: 3, li: .45, n: n, nu: 8, nv: 4, lc: 2, lr: 4 });
    L.push({ d, c, curve: M(poly([[5.4, 2.9, 0], [2.15, 6.6, 0], [.35, 7.5, 0], [-1.55, 6.3, 0], [-3.5, 2.9, 0]], false)), seg: 16, li: .5, n: .3 * n }); return L;
  }
  // 進む道に乗せる。v: {g, s:位置, h:前後の幅, y, z, t:揺れの番号, tilt}
  const ride = (list, path, dist, lift = .6, sway = .12) => { for (const v of list) {
    const a = path(v.s + v.h), b = path(v.s - v.h), dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], q = (v.t || 0) * 2.1;
    v.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + lift + (v.y || 0) + sway * Math.sin(dist * .32 + q), (a[2] + b[2]) / 2 + (v.z || 0));
    v.g.rotation.set(sway * .35 * Math.sin(dist * .23 + q), Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)) + (v.tilt || 0) + sway * .25 * Math.cos(dist * .32 + q), 'YZX');
  } };

  /* ── 舞台装置(main.js の stage から呼ぶ) ── */
  const HEAD = (S, a) => S.COMMON + a + ' varying vec3 vC; varying float vY; vec2 r2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}\n';
  // 流れていく並木。make() は {l:[[a,b,種類]...], t:[[a,b,c]...]}。高さ 1 で作る
  function field(k, o) {
    const p = [], b = [], q = [], tp = [], tb = [], [z0, z1] = o.z || [-9, -55], [s0, s1] = o.size || [4, 9], M = Math.round(o.n * (k.SMALL ? .6 : 1));
    for (let i = 0; i < M; i++) { const g = o.make(i), B = [R() * 160, i < (o.near || 0) ? -4.6 - R() * 4 : mix(z0, z1, R()), mix(s0, s1, R()), R()]; for (const [A, C, kd] of g.l) { p.push(...A, ...C); b.push(...B, ...B); q.push(kd || 0, kd || 0); } for (const t of g.t || []) for (const v of t) { tp.push(...v); tb.push(...B); } }
    const sh = c => HEAD(k.S, 'attribute vec4 aB; attribute float aK;') + `void main(){ float x=mod(aB.x-uDist+80.,160.)-80.; vec3 p=position; float h=p.y,far=smoothstep(-6.,-42.,aB.y),R=aB.w; ${o.spin === false ? '' : 'p.xz=r2(p.xz,R*6.283);'} p*=aB.z;
 p.x+=(sin(uT*.7+R*30.)*.5+sin(uT*1.6+R*70.)*.12)*h*h*${(o.sway === undefined ? .5 : o.sway).toFixed(3)}; p+=vec3(x,0.,aB.y); vY=p.y+.01; vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w;
 float e=1.-smoothstep(56.,78.,abs(x)); vec3 c=vec3(0.); ${c} vC=c*e; gl_PointSize=1.; }`;
    if (tp.length) k.put(new T.Mesh(k.geo({ position: [tp, 3], aB: [tb, 4], aK: [new Float32Array(tp.length / 3), 1] }), k.mat(sh(o.dark || 'c=uHor*(.05+.10*far);'), k.S.lineF)), 1, k.world);
    if (p.length) k.put(new T.LineSegments(k.geo({ position: [p, 3], aB: [b, 4], aK: [q, 1] }), k.glow(sh(o.color), k.S.lineF)), 3, k.world);
  }
  // 漂う粒。rise で上り下り、color は GLSL(aS の乱数 4 つと t が使える)
  function motes(k, o) {
    const n = Math.round(o.n * (k.SMALL ? .45 : 1)), [y0, y1] = o.y || [.4, 8], [z0, z1] = o.z || [7, -26], fx = x => Number(x).toFixed(3), w = o.x || 90;
    return k.put(new T.Points(k.geo({ position: [new Float32Array(n * 3), 3], aS: [k.seeds(n), 4] }), k.glow(HEAD(k.S, 'attribute vec4 aS;') + `void main(){ float t=uT,x=mod(aS.x*${fx(w)}-uDist*${fx(o.flow === undefined ? 1 : o.flow)}+${fx(w / 2)},${fx(w)})-${fx(w / 2)};
 float y=mix(${fx(y0)},${fx(y1)},fract(aS.y${o.even ? '' : '*aS.y'}+t*${fx(o.rise || 0)}*(.6+.8*aS.w))); vec3 p=vec3(x+sin(t*.6+aS.z*40.)*${fx(o.drift === undefined ? 1.2 : o.drift)},y+sin(t*.8+aS.w*50.)*.4,mix(${fx(z0)},${fx(z1)},aS.z)+cos(t*.5+aS.x*40.)); vY=p.y; vec4 q=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*q;
 vec3 c; ${o.color} vC=c*(1.-smoothstep(${fx(w * .4)},${fx(w * .5)},abs(x))); gl_PointSize=clamp(${fx(o.ps || .16)}*(.5+aS.w)*uPx/gl_Position.w,1.2,${fx(o.max || 22)}); }`, o.frag || k.S.dotF)), o.order || 7, k.world);
  }
  // 乗り物の後ろに残る雲・泡・火の粉
  function trail(k, o = {}) {
    const n = k.SMALL ? 900 : 2000, fx = x => Number(x).toFixed(3);
    k.put(new T.Points(k.geo({ position: [new Float32Array(n * 3), 3], aS: [k.seeds(n), 4] }), k.glow(HEAD(k.S, 'attribute vec4 aS;') + `void main(){ float s0=${fx(o.from === undefined ? 4 : o.from)},s=mix(s0,-34.,pow(aS.x,1.3)),l=smoothstep(s0,s0-4.,s)*(1.-smoothstep(-12.,-34.,s)*.9); s-=fract(uT*.03+aS.y)*3.; vec3 p=path(s); float a=aS.z*6.283+uT*(.15+.2*aS.w),r=(.3+${fx(o.w || 1)}*aS.w)*(1.+max(0.,-s-4.)*.06);
 p+=vec3(sin(a*2.)*.5,${fx(o.y === undefined ? .3 : o.y)}+sin(a)*r*${fx(o.tall || .4)},cos(a)*r*1.1); vY=p.y; vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w; float big=step(${fx(1 - (o.haze === undefined ? .4 : o.haze))},aS.y);
 vec3 c=${o.color || 'mix(uKey,vec3(1.,.88,.7),.45)'}; vC=c*l*mix(.7*pow(.5+.5*sin(uT*(1.+aS.w*2.)+aS.x*300.),2.),.032,big); gl_PointSize=min(mix(${fx(o.ps || .06)}*(.6+aS.w),1.4+1.2*aS.w,big)*uPx/gl_Position.w,260.); }`, k.S.dotF)), 24, k.world);
  }
  // 月。返り値で毎フレーム位置と大きさを決める
  function moon(k, o = {}) {
    const uA = k.u(1), uPhase = k.u(o.phase || 0), m = k.put(new T.Mesh(new T.PlaneGeometry(2, 2), k.glow('varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', k.S.COMMON + `varying vec2 vP; uniform float uPhase,uA;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vP*2.6; float r=length(p); mat2 R=mat2(.8,.6,-.6,.8); vec2 a=p*1.5+3.; float n=0.,w=.5; for(int i=0;i<6;i++){n+=w*ns(a);a=R*a*2.03+1.7;w*=.5;} float sea=smoothstep(.40,.62,n);
 float ph=uPhase>.0?smoothstep(-.02,.05,length(p-vec2(uPhase,uPhase*.35))-.98):1.; if(uMoon>=0.) ph=moonLit(p);
 vec3 T0=${o.tint || 'vec3(1.,.93,.74)'}; vec3 c=T0*(.60-.27*sea+.10*(n-.5))*(1.-.35*r*r)*smoothstep(1.006,.99,r)*.50*ph; c+=mix(uKey,T0,.6)*(exp(-max(r-1.,0.)*3.4)*.12*smoothstep(.985,1.006,r)*(.5+.5*ph)+(exp(-pow((r-1.9)*7.,2.))*.022+exp(-pow((r-1.88)*(r<1.88?8.:3.6),2.))*.045*uDay.z))*smoothstep(2.6,1.9,r); gl_FragColor=vec4(c*uA,1.); }`, { uPhase, uA }, { depthTest: false })), -10, k.world);
    return Object.assign((q, size, dx = 10, y = 88) => { const r = 78 * size; m.position.set(q.cen.x * 4.6 + dx, y, q.cen.z * 4.6); m.scale.set(r, r, 1); m.lookAt(0, 0, 0); }, { mesh: m, alpha: uA });
  }
  const ease = q => { const g = q.k * q.k * (3 - 2 * q.k); return f => f(q.cur) + (f(q.nxt) - f(q.cur)) * g; };

  /* ── 海の中 ── */
  const SEA = {
    sky: `vec3 sky(vec3 d){ float up=clamp(d.y,0.,1.),an=atan(d.x,-d.z); vec4 n=texture2D(uNeb,vec2(an/6.2831853+.5+uT*.0012,asin(clamp(d.y,-1.,1.))/3.14159265+.5));
  vec3 c=mix(uHor*.5,uZen,smoothstep(0.,.32,up))+uNA*pow(up,1.7)*1.15;
  float q=an*3.2+d.y*.9,sh=pow(.5+.5*sin(q*3.1+uT*.11+sin(q*1.7-uT*.07)*2.),3.)*.6+pow(.5+.5*sin(q*7.3-uT*.16+1.),4.)*.4;
  c+=uNA*sh*smoothstep(.0,.55,d.y)*.34; c+=uNB*n.g*n.g*(.10+.25*n.a)*.7; return c; }`,
    water: `varying vec3 vW; uniform sampler2D uWave; uniform vec4 uRip[10]; uniform vec3 uKeyDir,uNA;
void main(){ vec2 p=vec2(vW.x+uDist,vW.z); float D=length(cameraPosition-vW),near=1./(1.+D*.03); vec3 a=texture2D(uWave,p/vec2(22.,15.)).xyz,b=texture2D(uWave,p/vec2(5.,3.2)+a.xy*.05).xyz;
  vec3 e=texture2D(uWave,p/vec2(11.,9.)+uT*vec2(.012,.009)).xyz,g=texture2D(uWave,p/vec2(9.,11.)-uT*vec2(.010,.013)).xyz; float ca=pow(clamp(1.-abs(e.z+g.z)*1.7,0.,1.),5.),glow=0.;
  for(int i=0;i<10;i++){ vec4 r=uRip[i]; if(r.w<=0.)continue; float t=uT-r.z,w=length(vW.xz-r.xy)-t*2.2; glow+=exp(-w*w*2.2)*exp(-t*.8)*r.w*smoothstep(0.,.2,t); }
  float rp=.5+.5*sin((p.y*2.2+p.x*.35+a.z*3.+b.x*1.2)*2.); vec3 n=normalize(vec3(-a.x*.35-b.x*.2,1.,-a.y*.35-b.y*.2-.25*cos((p.y*2.2+p.x*.35+a.z*3.)*2.)*near));
  vec3 base=uHor*.34+vec3(.012,.018,.022); vec3 col=base*(.35+.65*max(dot(n,normalize(vec3(uKeyDir.x*.4,1.,uKeyDir.z*.4))),0.))*(.75+.35*rp*near+.2*a.z);
  col+=mix(uKey,uNA,.4)*ca*.20*near*1.6+mix(uKey,vec3(.8,.95,1.),.4)*glow*.6; col=mix(col,uHor*.5,1.-exp(-max(D-12.,0.)*.026)); gl_FragColor=vec4(col,1.); }`
  };
  const BUBBLE = `precision highp float; varying vec3 vC; varying float vY; void main(){ if(vY<0.)discard; vec2 q=(gl_PointCoord-.5)*2.; float r=length(q); if(r>1.)discard; float a=smoothstep(.62,.92,r)*smoothstep(1.,.93,r)+.8*exp(-dot(q-vec2(-.35,-.4),q-vec2(-.35,-.4))*22.)+.05; gl_FragColor=vec4(vC*a,1.); }`;

  /* ── 窓辺の眺め。hole(p) は開口の形(内側が負)、who(p) は人影、cloth は人影の色、wall は壁の色、over は開口に掛かるもの ── */
  const frame = o => `precision highp float; uniform float uT,uHalf; uniform vec3 uKey; varying vec2 vP;
float n1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);} vec2 r2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float slope(vec2 q,float r,float w){ float x=abs(q.x)/r; return max(q.y+r*(1.42+.16*x*x*step(x,2.)+max(x-1.25,0.)*.62*w),abs(q.x)-r*(2.35+max(-q.y/r-2.4,0.)*.16))*.72; }   // なで肩
float bust(vec2 q,float r){ return sm(sm(length(q*vec2(1.04,.88))-r,box(q+vec2(0.,r*1.15),vec2(r*.34,r*.6),.006),r*.22),slope(q,r,1.),r*.35); }
float hole(vec2 p){ ${o.hole || 'return box(p-vec2(0.,.03),vec2(uHalf,.40),.05);'} }
float who(vec2 p){ ${o.who} }
void main(){ vec2 p=vP; float d=hole(p),b=who(p),lamp=.25+1.1*exp(-dot(p-vec2(0.,.85),p-vec2(0.,.85))*2.2); vec3 c; vec4 o=vec4(0.);
  { ${o.over || ''} }
  if(b>0.&&o.a>0.){ gl_FragColor=o; return; }
  if(d<0.&&b>0.){ float gl=smoothstep(.55,1.,fract((p.x*.8+p.y)*1.1+.1))*.012*${o.glass === false ? '0.' : '1.'}; gl_FragColor=vec4(vec3(1.,.7,.4)*gl+vec3(1.,.6,.3)*exp(d*60.)*.03,.02+exp(d*90.)*.3); return; }
  if(b<=0.){ c=vec3(.006,.007,.012); { ${o.cloth || ''} } c+=mix(uKey,vec3(.85,.92,1.),.35)*exp(b*150.)*.5*smoothstep(-.45,-.1,p.y); }
  else { c=vec3(0.); { ${o.wall} } c+=uKey*exp(-d*70.)*.10; c*=.45+.55*smoothstep(0.,.05,d); }
  gl_FragColor=vec4(c,1.); }`;

  window.Kit = { rnd: R, gauss: G, mix, mix3, mul, PI, TAU, Figure, Parts: Kit, box, cylX, cylZ, cl, spline, tube, lathe, ball, move, poly, ring, compose, solid, person, bird, deer, DEER_LEG, fish, jelly, coral, hall, hull, ship, ride, field, motes, trail, moon, ease, SEA, BUBBLE, frame };
})();
