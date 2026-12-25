/* 壁紙のページに、アプリが先に入れておく部品: 幕（読み込みの間を隠す）、アイコンの後ろを暗くする膜、マウスの受け渡し */
(() => {
  if (window.top !== window) return;
  const send = s => window.chrome.webview.postMessage(s), deep = (location.search.match(/[?&]deep=([0-9A-Fa-f]{6})/) || [])[1] || '040814';
  const make = css => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;' + css; return d; };
  const veil = make(`z-index:2147483647;background:#${deep};opacity:1;transition:opacity .85s ease`), dark = make('z-index:5;opacity:0;transition:opacity .5s');
  const put = () => { if (document.documentElement) { document.documentElement.append(dark, veil); return true; } };
  if (!put()) { const o = new MutationObserver(() => { if (put()) o.disconnect(); }); o.observe(document, { childList: true }); }
  const lift = () => { veil.style.transitionDuration = '1.6s'; veil.style.opacity = 0; };
  for (const k of ['info', 'warn', 'error']) {
    const f = console[k];
    console[k] = (...a) => {
      f.apply(console, a); const s = a.join(' ');
      if (s.startsWith('ginga:')) { if (s.startsWith('ginga:drawn')) setTimeout(lift, 120); send(s); }
      else if (k === 'error') send('error ' + s.slice(0, 400));
    };
  }
  addEventListener('error', e => send('error ' + (e.message || e.type) + ' ' + (e.filename || '') + ':' + (e.lineno || '')));
  const fire = (t, x, y, b) => {
    const c = document.querySelector('canvas');
    if (c) c.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x * innerWidth, clientY: y * innerHeight, buttons: b }));
  };
  const SHADE = ['none', 'linear-gradient(90deg,#000 0,#000c 14%,#0000 38%)', 'linear-gradient(0deg,#000 0,#000c 14%,#0000 40%)', '#000'];   // しない・左・下・全体
  window.Win = {
    veil(on) { veil.style.transitionDuration = '.85s'; veil.style.opacity = on ? 1 : 0; },
    set(o) { const n = o.winShade || [0, 0]; if (n[0]) dark.style.background = SHADE[n[0]]; dark.style.opacity = n[0] ? n[1] : 0; },
    move(x, y) { if (window.Ginga) Ginga.tilt(x * 2 - 1, 1 - y * 2); },
    hover(x, y) { fire('pointermove', x, y, 0); },
    tap(x, y) { fire('pointerdown', x, y, 1); fire('pointerup', x, y, 0); }
  };
})();
