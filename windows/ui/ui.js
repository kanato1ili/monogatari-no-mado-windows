/* 設定の画面と操作盤に共通: アプリとのやりとりと、小さな部品 */
const App = (() => {
  const wv = window.chrome && window.chrome.webview, demo = location.search.includes('demo'), on = []; let S = null;
  const send = o => { if (demo) return apply(o); if (wv) wv.postMessage(o); };
  const tell = s => { S = s; on.forEach(f => f(S)); };
  // 見本（アプリなしで開いたとき）は、このページの中だけで値を変える
  const apply = o => { if (!S || !o.set) return; if (o.set.work) { S.now = o.set.work; S.stop = 0; } Object.assign(S.set, o.set); tell(S); };
  if (demo) fetch('works.json').then(r => r.json()).then(w => tell({
    set: { work: 'ginga', stop: -1, every: 75, rotate: 0, favs: [], mine: [], view: 'shore', screens: 'all', load: 6, sharp: false, fps: 60, covered: true, battery: 'auto', remote: true, gpu: 'auto', sound: false, volume: 50, yield: true, bright: 90, shadeAt: 0, shade: 50, clock: true, text: false, speed: 1, meteor: 1, peek: .45, touch: true, dbl: true, keys: false, guided: true },
    works: w.map(x => ({ ...x, look: x.id })), now: 'ginga', stop: 0, paused: false, status: '動いています', auto: false, screens: 2, battery: true, version: '見本'
  }));
  else if (wv) { wv.addEventListener('message', e => tell(e.data)); wv.postMessage({ do: 'ready' }); }
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter(x => x != null)); return e; };
  return { el, send, set: (k, v) => send({ set: { [k]: v } }), do: w => send({ do: w }), listen(f) { on.push(f); if (S) f(S); }, get s() { return S; }, story: s => s.works.find(w => w.id === s.now) || s.works[0] };
})();
