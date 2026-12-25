/* 物語メーカー: 10作品の部品を組み合わせて、1つの作品にする。
   このファイルを works/ より先に読むと、作品が読み込まれるたびに棚(Mix.shelf)へ集まる。全部集まったら Mix.make() で window.Work を置く。
   ?v=乗り物 &s=景色 &f=空の姿 &c=色 &n=音 &t=題 &b=添え書き &w=言葉(改行は / ) */
(function () {
  const shelf = {}; let now = null;
  Object.defineProperty(window, 'Work', { configurable: true, get: () => now, set(w) { now = w; shelf[w.id] = w; } });
  const P = new URLSearchParams(location.search), pick = k => shelf[P.get(k)] || shelf.ginga;
  window.Mix = {
    shelf,
    make() {
      const V = pick('v'), S = pick('s'), F = pick('f'), C = pick('c'), N = pick('n'), lines = (P.get('w') || '').split('/').filter(Boolean).slice(0, 4), title = P.get('t') || '名のない物語', W = {};
      // 景色: 空・水・岸と舞台装置
      for (const k of ['sky', 'skyAdd', 'water', 'refl', 'stars', 'shore', 'grass', 'ground', 'flower', 'marks', 'stage']) if (S[k] !== undefined) W[k] = S[k];
      // 乗り物: 窓辺の眺めと、眺める場所の名も乗り物に合わせる
      for (const k of ['vehicle', 'lamp', 'steam', 'rails', 'views', 'frame', 'viewNames', 'go', 'next']) if (V[k] !== undefined) W[k] = V[k];
      Object.assign(W, { id: 'mix', title, by: P.get('b') || '', label: title + 'の 3D シーン', hint: [V.hint[0], S.hint[1]], anim: F.anim, figures: F.figures, hole: F.hole, sound: N.sound, alone: V === S });
      W.stops = F.stops.map((f, i) => { const c = C.stops[i], s = Object.assign({}, f, { zen: c.zen, hor: c.hor, a: c.a, b: c.b, key: c.key, q: lines.length ? lines : f.q }); delete s.moon; if (S.stops[i].moon !== undefined) s.moon = S.stops[i].moon; return s; });
      Object.defineProperty(window, 'Work', { value: W, configurable: true, writable: true });
    }
  };
})();
