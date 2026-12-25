/* 舞台の組み立て・カメラ・発車の演出・後処理。 */
(function () {
  const $ = id => document.getElementById(id), cv = $('sky');
  if (!window.THREE || !window.Work) { $('fail').textContent = '3D の部品を読み込めませんでした。通信状況を確かめて、ページを読み込み直してください。'; $('fail').hidden = false; return; }
  const T = THREE, S = GLSL;
  const APP = /[?&]app\b/.test(location.search);                    // Android アプリの中
  const WALL = location.hash === '#wallpaper';                       // 文字なしの壁紙モード
  // 壁紙の負荷(1〜10)。コマ数を落とすのは 1・2 だけで、3 から上は 60 コマのまま画質で重さを変える
  // px=画素数の上限 np=空の姿の粒 aa=縁のなめらかさ rs=映り込みの細かさ alt=映り込みとにじみを1コマおきに描く st=湯気の粒
  const LV = [[.32, 9000, 0, .36, 0, 90, 30], [.50, 12000, 0, .40, 0, 90, 30], [.42, 11000, 2, .36, 1, 90, 60], [.58, 15000, 2, .38, 1, 90, 60], [.78, 20000, 2, .40, 1, 110, 60], [1.0, 24000, 2, .42, 1, 110, 60], [1.3, 30000, 2, .45, 1, 140, 60], [1.7, 36000, 4, .45, 0, 180, 60], [2.2, 46000, 4, .45, 0, 260, 60], [2.9, 56000, 4, .5, 0, 260, 60]];
  const LEVEL = clamp0(parseInt((location.search.match(/q=(\d+)/) || [])[1] || 5, 10)), Q = WALL ? (([px, np, aa, rs, alt, st, fps]) => ({ px: +((location.search.match(/[?&]px=([\d.]+)/) || [])[1] || px) * 1e6, np, aa, rs, alt, st, fps }))(LV[LEVEL - 1]) : null;
  function clamp0(x) { return Math.min(10, Math.max(1, x)); }
  const O = { tilt: 0, clock: false, eco: false, still: false, shade: 0, shadeAt: 0, now: 0, dbl: true, turn: true, stop: -1, every: 75, bright: 1, speed: 1, meteor: 1, fps: Q ? Q.fps : 60 };   // 壁紙の設定(Ginga.wall で変わる)
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LITE = WALL && LEVEL < 9, SMALL = WALL ? LEVEL < 10 : Math.min(innerWidth, innerHeight) < 620;
  if (WALL) document.documentElement.classList.add('wall');
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  let gl;
  try { gl = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); if (!gl.capabilities.isWebGL2 || !(gl.getContext().getExtension('EXT_color_buffer_float') || gl.getContext().getExtension('EXT_color_buffer_half_float'))) throw 0; }
  catch (e) { $('fail').hidden = false; return; }
  // 使い終えた描画先の中身を捨てる(タイル型の GPU で、メモリーへの無駄な書き戻しを省く)。r128 は深度まで写すので、それも省く
  const cx = gl.getContext(), blit = cx.blitFramebuffer.bind(cx); cx.blitFramebuffer = (...a) => { a[8] &= ~cx.DEPTH_BUFFER_BIT; blit(...a); cx.invalidateFramebuffer(cx.READ_FRAMEBUFFER, [cx.COLOR_ATTACHMENT0, cx.DEPTH_ATTACHMENT]); };
  // r128 はこの形式の組み合わせを知らないので、渡す直前に正す
  const tex = cx.texImage2D.bind(cx); cx.texImage2D = (...a) => { if (a.length === 9 && a[2] === cx.R11F_G11F_B10F) a[6] = cx.RGB; tex(...a); };
  gl.autoClear = false; gl.setClearColor(0, 1);

  const WK = window.Work, ST = WK.stops, HOLE = WK.hole === undefined ? -1 : WK.hole;   // 作品の中身

  /* ── 共有ユニフォーム ── */
  const V3 = a => new T.Vector3(...a), u = v => ({ value: v });
  const U = {
    uDay: u(new T.Vector3()), uMoon: u(-1),
    uT: u(0), uFlip: u(1), uPx: u(1), uAsp: u(1), uDist: u(0), uPh: u(0), uLift: u(0), uClimb: u(.42), uSpeed: u(2.2),
    uPtr: u(new T.Vector3(0, 0, 0)), uKey: u(V3(ST[0].key)), uAcc: u(V3([1, .8, .5])), uHor: u(V3(ST[0].hor)), uZen: u(V3(ST[0].zen)), uNA: u(V3(ST[0].a)), uNB: u(V3(ST[0].b)),
    uNeb: u(null), uWave: u(null), uHoleDir: u(new T.Vector3(0, .3, -1)), uHoleR: u(.1), uHole: u(0), uCamL: u(new T.Vector3()), uKeyDir: u(new T.Vector3(0, .4, -1)),
    uHit: u(Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, -99))), uHitOn: u(0), uChime: u(new T.Vector2(-99, 0)),
    uRot: u(0), uNoise: u(0), uMA: u(0), uMB: u(0), uMix: u(0), uInt: u(1), uPA: u(new T.Vector4()), uPB: u(new T.Vector4()),
    uChim: u(new T.Vector3()), uWind: u(new T.Vector3(0, 0, 0)), uRipOn: u(0), uRip: u(Array.from({ length: 10 }, () => new T.Vector4())), uRefl: u(null), uRes: u(new T.Vector2(1, 1)), uHalf: u(.7)
  };
  const mat = (vs, fs, o = {}, ex = {}) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, ex), transparent: true, side: T.DoubleSide }, o));
  const glow = (vs, fs, ex, o) => mat(vs, fs, Object.assign({ blending: T.AdditiveBlending, depthWrite: false }, o), ex);
  const put = (o, order, parent) => { o.renderOrder = order; o.frustumCulled = false; parent.add(o); return o; };
  const geo = at => { const g = new T.BufferGeometry(); for (const k in at) g.setAttribute(k, new T.BufferAttribute(at[k][0] instanceof Float32Array ? at[k][0] : new Float32Array(at[k][0]), at[k][1])); return g; };
  const rnd = Kit.rnd, seeds = (n, f) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(f ? f(i) : [rnd(), rnd(), rnd(), rnd()], i * 4); return a; };
  const zeros = n => new Float32Array(n * 3);

  /* ── 全画面パスと事前の焼き込み ── */
  const qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qMesh = new T.Mesh(new T.PlaneGeometry(2, 2)), qScene = new T.Scene(); qMesh.frustumCulled = false; qScene.add(qMesh);
  const pass = (m, to, clear = true) => { qMesh.material = m; gl.setRenderTarget(to); if (clear) gl.clear(); gl.render(qScene, qCam); };
  const post = (fs, un, o) => new T.ShaderMaterial(Object.assign({ vertexShader: S.full, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false }, o));
  const HF = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  // 縁をなめらかにする描き先(色＋奥行き)も、その形式で本当に作れるか
  const msaaOK = () => { if (!Q.aa) return true; const f = cx.createFramebuffer(), rb = [cx.R11F_G11F_B10F, cx.DEPTH_COMPONENT16].map((fmt, i) => { const b = cx.createRenderbuffer(); cx.bindFramebuffer(cx.FRAMEBUFFER, f); cx.bindRenderbuffer(cx.RENDERBUFFER, b); cx.renderbufferStorageMultisample(cx.RENDERBUFFER, Math.min(Q.aa, cx.getParameter(cx.MAX_SAMPLES)), fmt, 4, 4); cx.framebufferRenderbuffer(cx.FRAMEBUFFER, i ? cx.DEPTH_ATTACHMENT : cx.COLOR_ATTACHMENT0, cx.RENDERBUFFER, b); return b; }); const ok = cx.checkFramebufferStatus(cx.FRAMEBUFFER) === cx.FRAMEBUFFER_COMPLETE; cx.bindFramebuffer(cx.FRAMEBUFFER, null); cx.bindRenderbuffer(cx.RENDERBUFFER, null); rb.forEach(b => cx.deleteRenderbuffer(b)); cx.deleteFramebuffer(f); while (cx.getError()); return ok; };
  // 色は1画素4バイトの形式で持つ(HalfFloat の RGBA の半分)。描けない GPU では元の形式のまま
  const LEAN = WALL && gl.getContext().getExtension('EXT_color_buffer_float') && (() => { const r = new T.WebGLRenderTarget(4, 4, Object.assign({}, HF)); r.texture.internalFormat = 'R11F_G11F_B10F'; gl.setRenderTarget(r); const ok = cx.checkFramebufferStatus(cx.FRAMEBUFFER) === cx.FRAMEBUFFER_COMPLETE; gl.setRenderTarget(null); r.dispose(); return ok && msaaOK(); })();
  const rtNew = (w, h, depth, aa) => { const r = new (aa ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget)(w, h, Object.assign({}, HF, { depthBuffer: !!depth })); if (aa) r.samples = aa; if (LEAN) r.texture.internalFormat = 'R11F_G11F_B10F'; return r; };
  const rtNeb = new T.WebGLRenderTarget(SMALL ? 1536 : 2560, SMALL ? 768 : 1280, Object.assign({}, HF, { wrapS: T.RepeatWrapping }));
  const rtWave = new T.WebGLRenderTarget(512, 512, Object.assign({}, HF, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8 }));
  pass(post(S.nebula, {}), rtNeb); pass(post(S.waves, {}), rtWave); U.uNeb.value = rtNeb.texture; U.uWave.value = rtWave.texture;

  /* ── 舞台 ── */
  const scene = new T.Scene(), world = new T.Group(), near = new T.Group(); scene.add(world, near);
  const cam = new T.PerspectiveCamera(38, 1, .05, 900);

  put(new T.Mesh(new T.SphereGeometry(500, 48, 32), mat(S.skyV, S.skyF, { depthTest: false, depthWrite: false, side: T.BackSide })), -20, world).material.side = T.DoubleSide;
  if (WK.stars !== false) { // 恒星。天の川の帯に近いほど多い
    const n = SMALL ? 5000 : 11000, p = zeros(n), a = new Float32Array(n * 4), A = new T.Vector3(-.34, .30, -.9).normalize(), B = new T.Vector3(.62, .74, -.1).normalize(), N = A.clone().cross(B).normalize(), v = new T.Vector3();
    for (let i = 0; i < n;) {
      v.set(Kit.gauss(), Math.abs(Kit.gauss()) * .9 + .01, Kit.gauss()).normalize(); const q = v.dot(N);
      if (rnd() > .28 + Math.exp(-q * q * 14)) continue;
      p.set([v.x, v.y, v.z], i * 3); const m = Math.pow(rnd(), 9); a.set([1.5 + 5.5 * m, rnd(), rnd(), .28 + .5 * rnd() + 1.6 * m], i * 4); i++;
    }
    put(new T.Points(geo({ position: [p, 3], aS: [a, 4] }), glow(S.starV, S.dotF, {}, { depthTest: false })), -19, world);
  }

  // 空の姿
  const NP = WALL ? Q.np : SMALL ? 26000 : 56000, figs = WK.figures(NP);
  const fg = geo({ position: [zeros(NP), 3], aSeed: [new Float32Array(NP).map(() => rnd()), 1] });
  const setSide = (side, i) => { const f = figs[i]; fg.setAttribute(side ? 'aPosB' : 'position', f.pos); fg.setAttribute(side ? 'aColB' : 'aColA', f.col); fg.setAttribute(side ? 'aDatB' : 'aDatA', f.dat); };
  let cur = clamp(parseInt((location.hash.match(/^#s([0-5])$/) || [])[1] || 0, 10), 0, 5), nxt = cur; setSide(0, cur); setSide(1, cur);
  put(new T.Points(fg, glow(S.figV, S.dotF)), 2, world);
  const figLines = figs.map((f, i) => { const un = { uM: u(i), uReveal: u(0), uP: u(new T.Vector4()), uInt: u(1) }; const l = put(new T.LineSegments(f.lines, glow(S.figLineV, S.lineF, un)), 3, world); l.visible = false; return { l, un }; });

  // 三角標
  if (WK.marks !== false) {
    const M = 120, p = [], b = [], dp = [], db = [], c3 = [0, 1, 2].map(i => [Math.cos(i * 2.0944) * .42, Math.sin(i * 2.0944) * .42]);
    for (let i = 0; i < M; i++) {
      const z = i < 10 ? -6 - rnd() * 6 : -10 - 58 * rnd(), B = [rnd() * 160, z, 1.5 + rnd() * 1.9, rnd()], L = (a, c) => { p.push(...a, ...c); b.push(...B, ...B); }, at = (k, h) => [c3[k % 3][0] * (1 - h), h, c3[k % 3][1] * (1 - h)];
      for (let k = 0; k < 3; k++) { L(at(k, 0), [0, 1, 0]); for (const h of [.02, .3, .55, .76]) L(at(k, h), at(k + 1, h)); L(at(k, .02), at(k + 1, .3)); L(at(k + 1, .3), at(k, .55)); L(at(k, .55), at(k + 1, .76)); }
      dp.push(0, 1.04, 0); db.push(...B);
    }
    put(new T.LineSegments(geo({ position: [p, 3], aB: [b, 4] }), glow(S.markV, S.lineF, { uDot: u(0) })), 3, world);
    put(new T.Points(geo({ position: [dp, 3], aB: [db, 4] }), glow(S.markV, S.dotF, { uDot: u(1) })), 4, world);
  }
  // 線路
  if (WK.rails !== false) {
    const a = []; const seg = (s0, l0, h0, s1, l1, h1, k) => a.push(s0, l0, h0, k, s1, l1, h1, k);
    for (let s = -60; s < 104; s += .6) for (const l of [-.62, .62]) for (const h of [0, -.07]) seg(s, l, h, s + .6, l, h, 0);
    for (let s = -60; s < 104; s += .8) { seg(s, -.95, -.1, s, .95, -.1, 1); seg(s + .16, -.95, -.1, s + .16, .95, -.1, 1); seg(s, .95, -.1, s + .16, .95, -.1, 1); seg(s, -.95, -.1, s + .16, -.95, -.1, 1); }
    put(new T.LineSegments(geo({ position: [zeros(a.length / 4), 3], aR: [a, 4] }), glow(S.railV, S.lineF)), 5, world);
  }
  // 汽車
  const train = WK.vehicle.build({ solid: mat(S.trainV, S.trainF), line: glow(S.trainLineV, S.lineF), dot: glow(S.trainDotV, S.dotF) });
  train.forEach(v => world.add(v.g));
  if (WK.lamp) {
  const beam = new T.Mesh(new T.CylinderGeometry(.13, 2.6, 15, 40, 1, true).rotateZ(PI2()).translate(10.6 + (WK.lamp[0] || 0), 2.1 + (WK.lamp[1] || 0), 0), glow(S.beamV, S.beamF)); function PI2() { return Math.PI / 2; } put(beam, 30, train[0].g);
  const lampDot = put(new T.Points(geo({ position: [[3.24 + (WK.lamp[0] || 0), 2.28 + (WK.lamp[1] || 0), 0], 3], aS: [[0, 0, 0, 0], 4] }), glow(`uniform float uPx,uFlip;varying vec3 vC;varying float vY;void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y*uFlip;gl_Position=projectionMatrix*viewMatrix*w;gl_PointSize=min(1.5*uPx/gl_Position.w,300.);vC=vec3(1.,.78,.45)*.9;}`, S.dotF)), 31, train[0].g);
  }
  // 煙と火の粉。煙は大きな粒の重ね塗りで重いので、軽い段では数を減らして1粒を濃くする
  const NS = WALL ? Q.st : SMALL ? 260 : 620;
  if (WK.steam) {
  put(new T.Points(geo({ position: [zeros(NS), 3], aS: [seeds(NS), 4] }), glow(S.steamV, S.steamF, { uSpark: u(0), uThin: u((260 / Math.min(NS, 260)) ** .45) })), 24, world);
  put(new T.Points(geo({ position: [zeros(SMALL ? 900 : 2600), 3], aS: [seeds(SMALL ? 900 : 2600), 4] }), glow(S.steamV, S.steamF, { uSpark: u(1), uThin: u(1) })), 25, world);
  }
  // 速度線
  { const n = 420, a = new Float32Array(n * 8), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const r = [rnd(), rnd() * rnd(), rnd(), rnd()]; a.set(r, i * 8); a.set(r, i * 8 + 4); e[i * 2 + 1] = 1; } var streak = put(new T.LineSegments(geo({ position: [zeros(n * 2), 3], aS: [a, 4], aE: [e, 1] }), glow(S.streakV, S.lineF)), 26, world); }
  // 流れ星
  const MT = 7, MS = 26, mPos = new Float32Array(MT * MS * 6), mCol = new Float32Array(MT * MS * 8), mGeo = geo({ position: [mPos, 3], aC: [mCol, 4] }), mets = []; put(new T.LineSegments(mGeo, glow(S.meteorV, S.lineF)), 3, world);

  // 水面・川の星・河原
  put(new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), mat(S.waterV, S.waterF)), 0, near);
  put(new T.Points(geo({ position: [zeros(SMALL ? 2200 : 6500), 3], aS: [seeds(SMALL ? 2200 : 6500), 4] }), glow(S.riverV, S.dotF)), 6, near);
  if (WK.shore !== false) put(new T.Mesh(new T.PlaneGeometry(150, 40, LITE ? 110 : 220, LITE ? 24 : 60).rotateX(-Math.PI / 2).translate(0, 0, 27.5), mat(S.shoreV, S.shoreF)), 1, near);
  if (WK.shore !== false && WK.grass !== false) {
    const inst = (base, attr, n, f, kind) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(base, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(attr, 2)); g.setAttribute('aI', new T.InstancedBufferAttribute(seeds(n, f), 4)); g.instanceCount = n; put(new T.Mesh(g, mat(S.grassV, S.grassF, {}, { uKind: u(kind) })), 40, near); };
    const p = [], b = [];
    const ribbon = (f, n, w, part, ang) => { const c = Math.cos(ang), s = Math.sin(ang); for (let i = 0; i < n; i++) { const A = f(i / n), B = f((i + 1) / n), wa = w(i / n), wb = w((i + 1) / n), q = [[A[0] - c * wa, A[1], A[2] - s * wa], [A[0] + c * wa, A[1], A[2] + s * wa], [B[0] + c * wb, B[1], B[2] + s * wb], [B[0] - c * wb, B[1], B[2] - s * wb]]; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...q[k]); b.push(part, k < 2 && k >= 0 ? i / n : (i + 1) / n); } } };
    const G1 = LITE ? 3 : 6, G2 = LITE ? 18 : 40, G3 = LITE ? 2 : 4, FN = LITE ? 8 : 20, FJ = LITE ? 2 : 4;   // 遠目に見えない細かさは削る
    for (let i = 0; i < 7; i++) { const a = i * 2.4, L = .32 + .3 * rnd(), H = .45 + .35 * rnd(); ribbon(t => [Math.cos(a) * L * t * t * 1.2, H * (t * 1.6 - t * t * .75), Math.sin(a) * L * t * t * 1.2], G1, t => .011 * (1 - t) + .001, 0, a + 1.57); }
    const st = t => [.07 * t * t, t, 0]; ribbon(st, G1, () => .0055, 0, 0); ribbon(st, G1, () => .0055, 0, 1.57);
    for (let i = 0; i < G2; i++) { const h = .80 + .22 * (i / G2), a = i * 2.4, o = st(h), L = .20 + .08 * rnd(); ribbon(t => [o[0] + .13 * t * t + Math.cos(a) * .055 * t + .02 * t, h + L * (t * .9 - t * t * .62), Math.sin(a) * .06 * t], G3, t => (LITE ? .0068 : .0042) * (1 - t * .7), 1, a); }
    inst(p, b, LITE ? 220 : SMALL ? 300 : 340, () => { const x = rnd() * 48, cl = .5 + .5 * Math.sin(x * .785) * Math.sin(x * .393 + 1); let z = 9.3 + 7.5 * rnd(); return [x + Kit.gauss() * .5, z, (.62 + .62 * rnd()) * (.66 + .5 * cl), rnd()]; }, 0);
    // りんどう
    const fp = [], fb = []; const tri = (v, e) => { fp.push(...v); fb.push(...e); };
    for (let k = 0; k < 4; k++) {
      const ox = [0, .07, -.06, .01][k], oy = [.42, .33, .29, .22][k], oz = [0, .03, .05, -.06][k], N = FN, rr = (a, v) => (.018 + .042 * Math.pow(v, .7)) * (1 + (v > .7 ? .55 * (v - .7) / .3 * Math.cos(a * 5) : 0)), P = (i, v) => { const a = i / N * 6.2832, r = rr(a, v); return [ox + Math.cos(a) * r, oy + v * .13, oz + Math.sin(a) * r]; };
      for (let j = 0; j < FJ; j++) for (let i = 0; i < N; i++) { const v0 = j / FJ, v1 = (j + 1) / FJ, A = P(i, v0), B = P(i + 1, v0), C = P(i + 1, v1), D = P(i, v1); for (const [q, v] of [[A, v0], [B, v0], [C, v1], [A, v0], [C, v1], [D, v1]]) tri(q, [1, v]); }
      for (const [q, r] of [[[-.006, 0], [.006, 0]], [[0, -.006], [0, .006]]].map(x => x)) { tri([q[0], 0, q[1]], [0, 0]); tri([r[0], 0, r[1]], [0, 0]); tri([ox, oy, oz], [0, 1]); }
    }
    inst(fp, fb, SMALL ? 150 : 170, () => [rnd() * 48, 9.3 + 4.5 * Math.pow(rnd(), 1.2), .62 + .4 * rnd(), rnd()], 1);
  }
  // 車窓
  const frame = put(new T.Mesh(new T.PlaneGeometry(7, 5), mat(S.frameV, WK.frame || S.frameF, { depthTest: false })), 90, scene); frame.visible = false;

  // 作品だけの舞台装置
  const kitArgs = { T, S, U, u, V3, mat, glow, put, geo, seeds, zeros, rnd, scene, world, near, train: WK.alone === false ? [] : train, SMALL }, extra = WK.stage ? WK.stage(kitArgs) : null;
  // 時刻と月(壁紙だけ)。月の出てこない物語には、いま本当に出ている月を小さく添える。海の中には出さない
  const SEA = WK.sky === Kit.SEA.sky, realMoon = WALL && !SEA && !WK.stops.some(s => s.moon) ? Kit.moon(kitArgs, { tint: 'vec3(1.,.96,.86)' }) : null;
  // 満月の夜だけ、月のしずくが降る
  const drops0 = WALL ? Kit.motes(kitArgs, { n: 520, y: [.2, 17], rise: SEA ? .03 : -.03, even: 1, drift: 1.2, ps: .24, max: 26, color: 'c=vec3(1.,.86,.52)*pow(.5+.5*sin(t*(.5+aS.w)+aS.y*90.),2.)*2.6*uDay.z;' }) : null;

  /* ── 後処理の描画先 ── */
  let W = 1, H = 1, rtMain, rtRefl, mips = [], rtRay, scaleQ = 1, stale = true, msaa = WALL ? Q.aa : SMALL ? 2 : 4;
  const mDown = post(S.down, { tA: u(null), uPxl: u(new T.Vector2()), uFirst: u(0) }), mUp = post(S.up, { tA: u(null), uPxl: u(new T.Vector2()), uK: u(1) }, { blending: T.AdditiveBlending, transparent: true }), mRay = post(S.rays, { tA: u(null), uSun: u(new T.Vector2(.5, .6)) });
  const mFin = post(S.final, { tA: u(null), tB: u(null), tR: u(null), uT: U.uT, uAsp: U.uAsp, uKey: U.uKey, uBloom: u(.20), uRay: u(.16), uFade: u(0), uFlash: u(0), uShade: u(new T.Vector2()) });
  function resize() {
    const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight), pr = Math.min(devicePixelRatio || 1, WALL ? 3 : 2, Math.sqrt((WALL ? Q.px : SMALL ? 1.3e6 : 2.1e6) / (w * h))) * scaleQ;
    gl.setPixelRatio(pr); gl.setSize(w, h, false); const s = gl.getDrawingBufferSize(new T.Vector2()); W = s.x; H = s.y;
    [rtMain, rtRefl, rtRay, ...mips].forEach(r => r && r.dispose());
    const rs = WALL ? Q.rs : .45; rtMain = rtNew(W, H, true, msaa); rtRefl = rtNew(Math.ceil(W * rs), Math.ceil(H * rs), true); mips = []; stale = true;
    for (let i = 0; i < 7; i++) { const a = Math.ceil(W / 2 ** (i + 1)), b = Math.ceil(H / 2 ** (i + 1)); if (i && Math.min(a, b) < 6) break; mips.push(rtNew(a, b)); }
    rtRay = rtNew(Math.ceil(W / 4), Math.ceil(H / 4));
    U.uRefl.value = rtRefl.texture; U.uRes.value.set(W, H); U.uAsp.value = w / h; cam.aspect = w / h;
  }
  new ResizeObserver(() => { resize(); if (APP) console.info('ginga:size ' + innerWidth + 'x' + innerHeight); if (O.still && shown) photo(); else if (running) draw(); }).observe(cv); resize();   // 大きさを変えると画面が消えるので、すぐ描き直す

  /* ── カメラ ── */
  const VIEWS = Object.assign({
    shore: { az: .35, el: -.095, r: 21, t: [-2.2, 4.1, 0], fov: 38 }, front: { az: .98, el: -.06, r: 9.6, t: [2.6, 3.0, -.4], fov: 46 },
    window: { fov: 48 }, air: { az: .34, el: .075, r: 38, t: [-3, 9.6, -2], fov: 46 }
  }, WK.views);
  const c = { view: 'shore', az: .35, el: -.095, r: 21, taz: .35, tel: -.095, tr: 21, t: V3(VIEWS.shore.t), yaw: 0, pit: .27, tyaw: 0, tpit: .27, fov: 38 };
  const pos = new T.Vector3(), look = new T.Vector3(), intro = { t: CALM || WALL ? 1 : 0 };
  let viewTimer = 0;
  function setView(v, quick) {
    clearTimeout(viewTimer);
    const go = () => { c.view = v; const q = VIEWS[v]; if (v === 'window') { c.tyaw = c.yaw = .04; c.tpit = c.pit = .25; c.fov = q.fov; } else { c.taz = q.az; c.tel = q.el; c.tr = q.r; } };
    const cut = v === 'window' || c.view === 'window'; if (cut && !quick) { dip = 1; viewTimer = setTimeout(go, 260); } else go();
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  }
  let dip = 0, dipV = 0;

  /* ── 時刻と月 ── 端末の時計だけで決める(通信も位置情報も使わない)。日の出入りは北緯35度・正午に南中として出す */
  const sky = { at: -1e9, day: 0, dusk: 0, am: 0, up: 0, mx: 0 };
  function readClock() {
    sky.at = performance.now(); const d = O.now ? new Date(O.now) : new Date(), rad = Math.PI / 180, hour = d.getHours() + d.getMinutes() / 60, doy = (d - new Date(d.getFullYear(), 0, 1)) / 864e5;
    const dec = -23.44 * rad * Math.cos((doy + 10) / 365.25 * 2 * Math.PI), alt = Math.sin(35 * rad) * Math.sin(dec) + Math.cos(35 * rad) * Math.cos(dec) * Math.cos((hour - 12) * 15 * rad);
    // 太陽と月の黄経の差。0=新月 .25=上弦 .5=満月(主な項だけで、ずれは1時間ほど)
    const J = (d / 864e5 + 2440587.5 - 2451545) / 36525, s = (a, b) => Math.sin((a + b * J) % 360 * rad), D = [297.8502, 445267.1114], M = [357.5291, 35999.0503], N = [134.9634, 477198.8675];
    const ph = (((D[0] + D[1] * J + 6.289 * s(...N) - 2.1 * s(...M) + 1.274 * s(2 * D[0] - N[0], 2 * D[1] - N[1]) + .658 * s(2 * D[0], 2 * D[1])) / 360) % 1 + 1) % 1, h = (hour - 12) * 15 * rad - ph * 2 * Math.PI;
    sky.day = O.clock ? ss(-.06, .42, alt) : 0; sky.dusk = O.clock ? Math.exp(-(((alt - .03) / .13) ** 2)) : 0; sky.am = hour < 12 ? 1 : 0; sky.phase = ph;
    sky.up = O.clock ? ss(-.05, .2, Math.cos(h)) * (1 - .55 * sky.day) * ss(.02, .06, Math.min(ph, 1 - ph)) : 0; sky.mx = Math.sin(h); sky.my = Math.max(0, Math.cos(h));
    U.uMoon.value = O.clock ? clamp(ph, .06, .94) : -1; U.uDay.value.set(sky.day, sky.dusk, O.clock ? (1 - ss(.028, .045, Math.abs(ph - .5))) * (1 - ss(-.12, .02, alt)) : 0);
  }
  /** 物語の色に、昼の明るさと朝夕の色を足す。アイコンの字が読めるよう、昼も明るくしすぎない */
  function tint() {
    const { day, dusk, am } = sky; if (!day && dusk < .004) return; const z = U.uZen.value, h = U.uHor.value, a = U.uNA.value, b = U.uNB.value, add = (v, x, y, w, k) => { v.x += x * k; v.y += y * k; v.z += w * k; };
    if (SEA) { add(z, .004, .040, .060, day); add(h, .008, .050, .062, day); a.multiplyScalar(1 + .9 * day); add(a, am ? .16 : .22, .07, am ? .06 : -.02, dusk); return; }
    add(z, .020, .058, .130, day); add(h, .070, .120, .180, day); a.multiplyScalar(1 - .5 * day); b.multiplyScalar(1 - .5 * day);
    if (am) { add(h, .24, .12, .13, dusk); add(z, .020, .012, .040, dusk); } else { add(h, .30, .115, .035, dusk); add(z, .026, .008, .040, dusk); }
  }

  /* ── 傾き ── 端末から来る -1〜1 の値へ、なめらかに寄せる */
  const til = { x: 0, y: 0, tx: 0, ty: 0 };
  const path = s => {
    const a = Math.max(0, s - 9), k = .075, am = 31.3, b = Math.min(a, am), e = a - b, ph = k * b, P = U.uPh.value;
    return [Math.min(s, 9) + Math.sin(ph) / k + Math.cos(ph) * e + 5 * (1 - Math.cos(e * .085)), .42 + U.uLift.value + U.uClimb.value * a * a / (a + 14) + 2.4 * Math.sin(e * .085), -(1 - Math.cos(ph)) / k - Math.sin(ph) * e + .9 * (Math.sin(s * .05 + P) - Math.sin(P)) * (1 - ss(0, 20, a))];
  };

  /* ── 操作 ── */
  const ptr = { x: 0, y: 0, s: 0, ts: 0 }, down = new Map(); let moved = 0, multi = false, lastTap = -1e9, pinch = 0, ripN = 0, ripT = -99, lastTouch = 0; const ray = new T.Raycaster(), nd = new T.Vector2();
  const ndc = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  const ground = (x, y) => { ray.setFromCamera(nd.set(x, y), cam); const d = ray.ray.direction, o = ray.ray.origin; return d.y < -.004 ? o.clone().addScaledVector(d, -o.y / d.y) : null; };
  function ripple(x, z, a) { ripT = U.uT.value; U.uRip.value[ripN++ % 10].set(x, z, U.uT.value, a); }
  // 空に浮かぶ姿に触れたか。視線がいちばん近づく所で粒を弾けさせる
  let hitN = 0, hitT = -99;
  function strike() {
    const P = U.uPA.value, d = ray.ray.direction, o = ray.ray.origin; if (trip || P.y < 2) return false;
    tmp.set(P.x, P.y, P.z).sub(o); const s = tmp.dot(d); if (s < 5) return false; tmp.copy(d).multiplyScalar(s).add(o);
    if (Math.hypot(tmp.x - P.x, tmp.y - P.y, tmp.z - P.z) > 13) return false;
    hitT = U.uT.value; U.uHit.value[hitN++ % 4].set(tmp.x, tmp.y, tmp.z, hitT); U.uChime.value.set(hitT, .5); return true;
  }
  // 鈴がひとつ鳴るたびに、水に小さな輪が広がり、姿が淡く光る
  Sound.ring = v => { if (!running) return; U.uChime.value.set(U.uT.value, v); ripple(Math.random() * 24 - 12, 3 + Math.random() * 8, .3); };
  function tap(x, y) {
    const g = ground(x, y);
    if (g && g.distanceTo(cam.position) < 75) { ripple(g.x, g.z, 1); setTimeout(() => ripple(g.x - .3, g.z, .5), 330); }
    else if (!strike()) { const d = ray.ray.direction.clone().multiplyScalar(110).add(cam.position); meteor(d.x + 9, d.y + 6, d.z); }
    Sound.drop((x + 1) / 2);
  }
  function hover(x, y, k) { ptr.x = x; ptr.y = y; ptr.ts = k; lastTouch = performance.now(); const g = ground(x, y - .06); if (g) { const w = U.uWind.value; w.x = g.x; w.y = Math.min(g.z, 16); w.z = 1; } }
  function meteor(x, y, z) { const a = 3.5 + rnd() * .5; mets.push({ p: V3([x, Math.max(y, 12), z]), v: new T.Vector3(Math.cos(a) * 52, Math.sin(a) * 34 - 8, 5), t: 0, l: 1.15 + rnd() * .5 }); if (mets.length > MT) mets.shift(); }
  cv.addEventListener('pointerdown', e => { down.set(e.pointerId, e); if (down.size === 1) { moved = 0; multi = false; } else multi = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { } hover(...ndc(e), 1); });
  cv.addEventListener('pointermove', e => {
    const p = down.get(e.pointerId); hover(...ndc(e), 1); if (!p) return;
    const dx = e.clientX - p.clientX, dy = e.clientY - p.clientY; down.set(e.pointerId, e); moved += Math.abs(dx) + Math.abs(dy);
    if (WALL && multi) return; if (down.size === 2) { const [a, b] = [...down.values()], d = Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)); if (pinch) c.tr = clamp(c.tr * pinch / d, 7, 42); pinch = d; return; }
    if (WALL && !O.turn) return; const k = WALL ? .0014 : .0036; if (c.view === 'window') { c.tyaw = clamp(c.tyaw + dx * k * .5, -.42, .42); c.tpit = clamp(c.tpit + dy * k * .4, .08, .5); } else { c.taz = clamp(c.taz - dx * k, -.75, 1.25); c.tel = clamp(c.tel + dy * k * .6, -.25, .8); }
  });
  const up = e => { if (down.delete(e.pointerId) && e.type === 'pointerup' && moved < 9 && !multi) { tap(...ndc(e)); const n = performance.now(); if (WALL && O.dbl && n - lastTap < 350) { lastTap = -1e9; depart(cur + 1); if (O.still && shown) photo(); } else lastTap = n; } pinch = 0; if (e.pointerType !== 'mouse') ptr.ts = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { ptr.ts = 0; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (c.view !== 'window') c.tr = clamp(c.tr * Math.exp(e.deltaY * .0009), 7, 42); }, { passive: false });

  /* ── 発車 ── */
  let trip = null, want = -1, readAt = 0; const DUR = CALM ? 3.2 : 6.2, visited = new Set([cur]);
  function depart(i) {
    i = (i + 6) % 6; if (trip || i === cur) return; nxt = i; autoAt = 0; setSide(1, nxt); trip = { t: 0 }; visited.add(i); if (APP) console.info('ginga:stop=' + i);
    Sound.whistle(); Sound.scene(i); label(i); figLines[nxt].l.visible = true; figLines[nxt].un.uReveal.value = 0;
    if (!WALL && history.replaceState) try { history.replaceState(null, '', '#s' + i); } catch (_) { }
  }
  const nav = $('stops'), quote = $('quote');
  ST.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.id = 'stop' + i; b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = s.s; b.setAttribute('aria-label', s.n + 'へ行く'); b.onclick = () => depart(i); nav.appendChild(b); });
  function label(i) {
    [...nav.children].forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); b.classList.toggle('been', visited.has(k)); });
    $('route').style.setProperty('--at', i / 5); $('name').textContent = ST[i].n; $('next').textContent = ST[(i + 1) % 6].n + WK.next;
    quote.classList.remove('in'); clearTimeout(readAt); readAt = setTimeout(() => { quote.textContent = ''; ST[i].q.forEach((l, k) => { const e = document.createElement('span'); e.textContent = l; e.style.setProperty('--d', k * .5 + 's'); quote.appendChild(e); }); void quote.offsetWidth; quote.classList.add('in'); }, trip && trip.t === 0 ? DUR * 560 : 0);
  }
  document.title = WK.title; $('title').textContent = WK.title; $('by').textContent = WK.by; cv.setAttribute('aria-label', WK.label); $('go').textContent = WK.go; $('go').style.setProperty('--fit', [1, 1, 1, .84, .68][WK.go.length] || .6);
  WK.hint.forEach((l, i) => { if (i) $('hint').appendChild(document.createElement('br')); $('hint').append(l); }); document.querySelectorAll('[data-view]').forEach((b, i) => { b.textContent = WK.viewNames[i]; });
  label(cur);
  $('go').onclick = () => depart(cur + 1);
  document.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => setView(b.dataset.view); });
  $('snd').onclick = () => { const o = Sound.toggle(); $('snd').setAttribute('aria-pressed', o); $('snd').textContent = o ? '音を消す' : '音を出す'; Sound.scene(nxt); };
  const hideUI = v => document.documentElement.classList.toggle('bare', v); $('bare').onclick = () => hideUI(true); cv.addEventListener('click', () => { if (moved < 9 && !WALL) hideUI(false); });
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; if (k === 'ArrowRight') depart(cur + 1); else if (k === 'ArrowLeft') depart(cur - 1); else if (k === 'Escape') hideUI(false); else if (k >= '1' && k <= '4') setView(['shore', 'front', 'window', 'air'][k - 1]); });

  /* ── 毎フレーム ── */
  const PAL = [['uZen', 'zen'], ['uHor', 'hor'], ['uNA', 'a'], ['uNB', 'b'], ['uKey', 'key']]; let fs = 1, last = 0, frames = 0, acc = 0, drops = 0, dist = 0, metAt = 5, autoAt = 0, running = true; const cen = new T.Vector3(), tmp = new T.Vector3(), camL = U.uCamL.value;
  const placeOf = (i, v) => { const s = ST[i], y = s.y > 0 ? s.y * lerp(.93, 1, fs) : s.y; return v.set(cen.x, y, cen.z, s.k * fs); };
  function step(dt) {
    const t = U.uT.value += dt; let k = 0;
    if (trip) { trip.t += dt / DUR; k = Math.min(1, trip.t); }
    const bell = Math.sin(Math.PI * k) ** 2, spd = lerp(2.2 * O.speed, CALM ? 5 : 24, bell); U.uSpeed.value = spd; Sound.speed(spd);
    dist += spd * dt; if (dist > 960) { dist -= 960; } U.uDist.value = dist; U.uPh.value = (U.uPh.value + spd * dt * .05) % (2 * Math.PI); U.uLift.value = bell * (CALM ? .3 : 2.1);
    U.uRip.value.forEach(r => { r.x -= spd * dt; if (t - r.z > 7) r.w = 0; });
    const pk = ss(.2, .85, k); PAL.forEach(([a, b]) => { const A = ST[cur][b], B = ST[nxt][b]; U[a].value.set(lerp(A[0], B[0], pk), lerp(A[1], B[1], pk), lerp(A[2], B[2], pk)); });
    if (WALL) { if (performance.now() - sky.at > 20000) readClock(); tint(); }
    U.uMix.value = ss(.04, .9, k) * .35 + clamp((k - .04) / .86, 0, 1) * .65; U.uInt.value = lerp(ST[cur].int, ST[nxt].int, pk);
    figLines.forEach((f, i) => { f.un.uInt.value = ST[i].int * 1.35; if (i === cur) { f.l.visible = k < .3; f.un.uReveal.value = trip ? 1 - ss(0, .28, k) : Math.min(1, f.un.uReveal.value + dt / (CALM ? .5 : 3)); } else if (i === nxt && trip) f.un.uReveal.value = clamp((k - .66) / .34, 0, .998); else f.l.visible = false; });
    U.uHole.value = (cur === HOLE ? 1 - ss(.05, .4, k) : 0) + (nxt === HOLE && trip ? ss(.6, 1, k) : 0);
    mFin.uniforms.uFlash.value = CALM ? 0 : Math.exp(-(((k - .8) * 9) ** 2)) * (trip ? 1 : 0);
    if (trip && k >= 1) { cur = nxt; setSide(0, cur); trip = null; U.uMix.value = 0; figLines[cur].un.uReveal.value = 1; figLines[cur].l.visible = true; }
    U.uMA.value = cur; U.uMB.value = nxt;

    // カメラ
    const E = 1 - Math.exp(-dt * 3.2), asp = cam.aspect, tall = clamp((1.15 - asp) / .7, 0, 1); fs = clamp(.42 + .56 * asp, .62, 1);
    if (intro.t < 1) intro.t = Math.min(1, intro.t + dt / 5); const io = 1 - (1 - intro.t) ** 3, drift = CALM ? 0 : 1, tk = 1 - Math.exp(-dt * 7), kx = (til.x += ((O.tilt ? til.tx : 0) - til.x) * tk) * O.tilt, ky = (til.y += ((O.tilt ? til.ty : 0) - til.y) * tk) * O.tilt;
    c.az += (c.taz - c.az) * E; c.el += (c.tel - c.el) * E; c.r += (c.tr - c.r) * E; c.yaw += (c.tyaw - c.yaw) * E; c.pit += (c.tpit - c.pit) * E;
    const inW = c.view === 'window'; frame.visible = inW; train.forEach((v, i) => { v.g.visible = !(inW && i > 0); });
    const V = VIEWS[c.view]; let fov = V.fov + tall * (inW ? 14 : 13) + bell * (CALM ? 0 : 9);
    if (inW) {
      const q = path(-5.4); pos.set(q[0] + kx * .16, q[1] + ky * .07 + 1.86 + .006 * Math.sin(dist * 3.9) * drift, q[2] + .1); const yw = c.yaw + .02 * Math.sin(t * .2) * drift + kx * .10; look.set(pos.x - Math.sin(yw) * Math.cos(c.pit), pos.y + Math.sin(c.pit), pos.z - Math.cos(yw) * Math.cos(c.pit));
      frame.position.set(pos.x - kx * .16, pos.y - ky * .07 + .27, pos.z - 1.08); U.uHalf.value = Math.min(.74, Math.tan(fov * Math.PI / 360) * asp * 1.08 * .86);
    } else {
      E && c.t.lerp(tmp.set(V.t[0] + tall * (c.view === 'shore' ? 2.6 : 0), V.t[1] + tall * 1.2, V.t[2]), E); const az = c.az + (.05 * Math.sin(t * .11) + (WALL ? 0 : ptr.s * ptr.x * -.02)) * drift - (1 - io) * .55 + kx * .30, el = c.el + .012 * Math.sin(t * .17) * drift + (1 - io) * .28 + ky * (ky < 0 ? .035 : .13), r = c.r * (1 + tall * .12) + (1 - io) * 16;
      pos.set(c.t.x + r * Math.sin(az) * Math.cos(el), Math.max(.95, c.t.y + r * Math.sin(el)) + U.uLift.value * .35, c.t.z + r * Math.cos(az) * Math.cos(el)); look.copy(c.t); look.y += U.uLift.value * .5;
    }
    cam.position.copy(pos); cam.fov += (fov - cam.fov) * (inW ? 1 : E); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (inW) { frame.rotation.set(0, 0, 0); }

    // 姿の位置: 月のように視線へゆるくついてくる
    const yaw = Math.atan2(-(look.x - pos.x), -(look.z - pos.z)), th = clamp(.05 + yaw * .86, -1.3, 1.3), side = clamp((asp - 1) * .05, 0, .04);
    cen.set(pos.x * .35 - Math.sin(th + side) * 56, 0, -Math.cos(th + side) * 56); U.uRot.value = -th * .55; placeOf(cur, U.uPA.value); placeOf(nxt, U.uPB.value); figLines.forEach((f, i) => placeOf(i, f.un.uP.value));
    const py = ST[k > .5 ? nxt : cur].y < 0 ? 18 : lerp(U.uPA.value.y, U.uPB.value.y, k); cen.y = py; U.uKeyDir.value.copy(cen).normalize();

    if (drops0) drops0.visible = U.uDay.value.z > .01;
    if (realMoon) { const a = sky.up * (1 - U.uHole.value); realMoon.mesh.visible = a > .01; realMoon.alpha.value = a; realMoon({ cen }, .42, sky.mx * 46 * clamp(asp, .45, 1), lerp(92 + 40 * sky.my, 70 + 26 * sky.my, ss(.6, 1, asp))); }
    if (extra) extra(t, dt, { dist, spd, bell, k, cur, nxt, cen, view: c.view });
    ptr.s += (ptr.ts - ptr.s) * (1 - Math.exp(-dt * 5)); U.uPtr.value.set(ptr.x, ptr.y, trip ? ptr.s * .3 : ptr.s); U.uWind.value.z *= Math.exp(-dt * 1.4);
    WK.vehicle.pose(train, path, dist); const L = train[0].g; L.updateMatrix(); U.uChim.value.set(...(WK.steam || [0, 0, 0])).applyMatrix4(L.matrix);

    if ((metAt -= dt * O.meteor) < 0) { metAt = 5 + rnd() * 9; meteor(cen.x + (rnd() - .2) * 70, 34 + rnd() * 16, cen.z - 20); }
    mPos.fill(0); mCol.fill(0); for (let i = mets.length - 1; i >= 0; i--) { const m = mets[i]; m.t += dt; if (m.t > m.l + .5) { mets.splice(i, 1); continue; } const f = Math.min(1, m.t * 7) * ss(m.l + .5, m.l * .5, m.t); for (let j = 0; j < MS; j++) for (let e = 0; e < 2; e++) { const q = (j + e) / MS, tt = Math.max(0, m.t - q * .34), o = i * MS + j; mPos.set([m.p.x + m.v.x * tt, m.p.y + m.v.y * tt, m.p.z + m.v.z * tt], (o * 2 + e) * 3); mCol.set([.8, .92, 1, f * (1 - q) ** 2 * 1.7], (o * 2 + e) * 4); } }
    mGeo.attributes.position.needsUpdate = mGeo.attributes.aC.needsUpdate = true;

    if (dip > 0) { dip -= dt * 1.9; } dipV = dip > 0 ? Math.sin(clamp(dip, 0, 1) * Math.PI) ** .7 : 0; mFin.uniforms.uFade.value = Math.min(1, t * 1.1 + (CALM ? 1 : .15)) * (1 - dipV) * O.bright;
    if (WALL && !down.size && performance.now() - lastTouch > 8000) { const q = VIEWS[c.view], b = 1 - Math.exp(-dt * .5); if (c.view === 'window') { c.tyaw += (.04 - c.tyaw) * b; c.tpit += (.25 - c.tpit) * b; } else { c.taz += (q.az - c.taz) * b; c.tel += (q.el - c.tel) * b; } }
    if (want >= 0 && !trip) { const w = want; want = -1; depart(w); }   // 発車の途中で選ばれた停車場へは、着いてから向かう
    if (WALL && !O.still && !trip && (autoAt += dt) > O.every) { autoAt = 0; depart(O.stop < 0 ? cur + 1 : O.stop); }
  }
  const drop = () => cx.invalidateFramebuffer(cx.FRAMEBUFFER, [cx.DEPTH_ATTACHMENT]);
  let odd = false;
  function draw(full) {
    // 軽い段では、映り込みと、にじみを1コマおきに描く。どちらもぼけた絵なので、動きの滑らかさは変わらない
    const all = stale || !(Q && Q.alt) || full, doRefl = all || (odd = !odd), doGlow = all || !doRefl; stale = false;
    U.uRipOn.value = U.uT.value - ripT < 9 ? 1 : 0; U.uHitOn.value = U.uT.value - hitT < 5 ? 1 : 0;
    const px = 1 / (2 * Math.tan(cam.fov * Math.PI / 360)), hr = HOLE < 0 ? 0 : ST[HOLE].k * fs * 2.95, holeAim = f => { camL.set(cam.position.x, cam.position.y * f, cam.position.z); const p = nxt === HOLE ? U.uPB.value : U.uPA.value; tmp.set(p.x, p.y, p.z).sub(camL); U.uHoleR.value = Math.atan(hr / tmp.length()); U.uHoleDir.value.copy(tmp).normalize(); };
    // 1. 上下反転した世界 → 水面の映り込み
    world.scale.y = -1; U.uFlip.value = -1; near.visible = false; const fv = frame.visible; frame.visible = false; const ps = U.uPtr.value.z; U.uPtr.value.z = 0; holeAim(-1); U.uPx.value = rtRefl.height * px;
    if (WK.refl !== false && doRefl) { gl.setRenderTarget(rtRefl); gl.clear(); gl.render(scene, cam); drop(); }
    // 2. 本番
    world.scale.y = 1; U.uFlip.value = 1; near.visible = true; frame.visible = fv; U.uPtr.value.z = ps; holeAim(1); U.uPx.value = H * px;
    gl.setRenderTarget(rtMain); gl.clear(); gl.render(scene, cam);
    // 3. にじみと光芒
    if (doGlow) { let src = rtMain; mips.forEach((m, i) => { mDown.uniforms.tA.value = src.texture; mDown.uniforms.uPxl.value.set(1 / src.width, 1 / src.height); mDown.uniforms.uFirst.value = i ? 0 : 1; pass(mDown, m); src = m; });
    tmp.set(U.uPA.value.x, cen.y, U.uPA.value.z).project(cam); mRay.uniforms.uSun.value.set(tmp.x * .5 + .5, tmp.y * .5 + .5); mRay.uniforms.tA.value = (mips[2] || mips[0]).texture; pass(mRay, rtRay);
    for (let i = mips.length - 1; i > 0; i--) { mUp.uniforms.tA.value = mips[i].texture; mUp.uniforms.uPxl.value.set(1 / mips[i].width, 1 / mips[i].height); mUp.uniforms.uK.value = .82; pass(mUp, mips[i - 1], false); } }
    mFin.uniforms.tA.value = rtMain.texture; mFin.uniforms.tB.value = mips[0].texture; mFin.uniforms.tR.value = rtRay.texture; pass(mFin, null);
  }
  let raf = 0, fresh = false, began = 0, shown = false;
  // 解像度の自動調整。コマを落とし始めたら画質を下げ、余裕が続いたら少しずつ戻す(戻して落ちたら、次に試すまでを倍に延ばす)
  const SC = [1, .88, .77, .67, .58, .5]; let si = 0, late = 0, calmT = 0, wait = 15, least = 0, raised = false, slow = 0;
  function tune(raw) {
    // 0.3秒を超える間は、一度きりなら引っかかりとみなして数えない。続くなら本当に重い
    if (document.hidden) { frames = acc = late = slow = 0; return; }
    slow = raw > .3 ? Math.min(slow + 1, 8) : Math.max(0, slow - .25); if (raw > .3 && slow < 4) return;
    frames++; acc += raw; if (raw > 1.45 / O.fps) late++; if (acc < .75) return;
    const bad = late / Math.max(1, frames) > .12, t = acc; frames = acc = late = 0; let n = si;
    if (bad) { if (raised) wait = Math.min(wait * 2, 480); n = Math.min(si + 1, SC.length - 1); calmT = 0; raised = false; }
    else if ((calmT += t) > wait && si > least) { n = si - 1; calmT = 0; raised = true; }
    else if (raised && calmT > 5) raised = false;
    if (n !== si) { si = n; scaleQ = SC[si]; drops = si; resize(); }
  }
  function loop(ms) {
    if (!running) return; raf = requestAnimationFrame(loop); if (WALL && ms - last < 1000 / O.fps - 3) return;
    const raw = (ms - last) / 1000; last = ms; if (ms - began > 2500) tune(raw);   // 描く前に変える(後だと、その1コマが消える)
    step(clamp(raw, .001, WALL ? Math.max(.05, 1.5 / O.fps) : .05)); draw(); if (fresh) { fresh = false; console.info('ginga:drawn ' + W + 'x' + H); }
  }
  // 電池が少ないとき: 動かさず、1枚だけ描く。まだ始まったばかりか、行き先が変わっていたら、着いたところまで進めてから
  function photo() {
    cancelAnimationFrame(raf); running = false; Sound.hold(true); readClock(); til.tx = til.ty = 0;
    for (let i = want >= 0 || trip || U.uT.value < 6 ? 480 : 30; i--;) step(1 / 30);
    draw(true); shown = true; console.info('ginga:drawn ' + W + 'x' + H + ' still');
  }
  // 電池が減ってきたとき: 画質の上限を下げる(コマ数は変えない)
  function thrift(on) { least = on ? 3 : 0; const n = on ? Math.max(si, least) : 0; if (n !== si) { si = n; scaleQ = SC[si]; calmT = 0; raised = false; resize(); if (running) draw(); } }
  // アプリ(壁紙)や点検から呼ぶ入口
  window.Ginga = { wall(o) { const s = O.stop; Object.assign(O, o); if (VIEWS[o.view] && o.view !== c.view) setView(o.view, true); document.documentElement.classList.toggle('text', !!O.text); Sound.set(O.sound || 0); mFin.uniforms.uShade.value.set(O.shade, O.shadeAt); if (WALL) { readClock(); thrift(O.eco); } if (O.stop !== s) want = O.stop; }, tilt(x, y) { til.tx = clamp(x, -1, 1); til.ty = clamp(y, -1, 1); }, tap, hover, depart, go(i) { want = i < 0 ? ((trip ? nxt : cur) + 1) % 6 : i; if (O.still && shown) photo(); }, view: setView, next: () => depart(cur + 1), pause() { Sound.hold(true); running = shown = false; cancelAnimationFrame(raf); }, resume() { if (O.still) return photo(); Sound.hold(false); if (!running) { running = true; fresh = APP; stale = true; began = last = performance.now(); raf = requestAnimationFrame(loop); } }, seek(s, live) { for (let i = 0; i < s * 30; i++) step(1 / 30); draw(!live); }, info: () => ({ sky, uDay: U.uDay.value, cur, drops, W, H, LEVEL, lean: !!LEAN, si, tri: gl.info.render }) };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); Ginga.pause(); if (WALL) { console.warn('ginga:context-lost'); return; } $('fail').textContent = '描画が中断されました。ページを読み込み直すと再開します。'; $('fail').hidden = false; });
  if (WALL) setView('shore', true);
  // アプリの中では、画面に出ていると分かる(resume が呼ばれる)まで描き始めない
  if (APP) { running = false; console.info('ginga:stop=' + cur); } else raf = requestAnimationFrame(t => { last = t; loop(t + 16); });
})();
