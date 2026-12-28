/* A visitor's own design: a list of motifs and names placed on a 43 x 43 stitch grid.
   Element: { k: 'star'|'cypress'|'diamond'|'branch'|'tree'|'text', x, y (centre, 0 is the middle), s: 1|2, c: 0 own colours | 1 | 3 | 4, t: text } */
const Design = (() => {
  const N = 43, H = 21, MAX = 16, half = v => Math.trunc(v / 2);
  const KINDS = {
    star: { w: 17, h: 17, f: Motifs.star }, diamond: { w: 17, h: 17, f: (x, y) => Motifs.diamond(x, y, 8) },
    cypress: { w: 11, h: 20, f: (x, y) => Motifs.cypress(x, y + 10) }, branch: { w: 11, h: 19, f: (x, y) => Math.abs(y) < 10 ? Motifs.branch(x, y) : 0 },
    tree: { w: 35, h: 39, f: (x, y) => Motifs.tree(x, y + 19) },
  };
  let cache = new Map();
  // draws the text large, then keeps every stitch cell that is mostly covered
  function lettering(text, size) {
    const key = size + text; if (cache.has(key)) return cache.get(key);
    const S = 8, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = N * S; c.height = N * S;
    const font = px => `500 ${px * S}px "Readex Pro", Tahoma, sans-serif`, wide = (t, px) => { g.font = font(px); return g.measureText(t).width / S; };
    const fit = lines => Math.min(size === 2 ? 25 : 17, ...lines.map(l => 41 / wide(l, 1)));
    let lines = [text], px = fit(lines); const words = text.split(/\s+/);
    if (words.length > 1 && px < 14) { // two lines read better than tiny letters
      let best = null; for (let i = 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], p = Math.min(fit(l), 16); if (!best || p > best.p) best = { l, p }; }
      if (best.p > px) { lines = best.l; px = best.p; }
    }
    g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = /[\u0600-\u06ff]/.test(text) ? 'rtl' : 'ltr'; g.fillStyle = '#000';
    lines.forEach((l, i) => g.fillText(l, N * S / 2, N * S / 2 + (i - (lines.length - 1) / 2) * px * 1.25 * S));
    const d = g.getImageData(0, 0, N * S, N * S).data, on = new Uint8Array(N * N); let x0 = N, x1 = -1, y0 = N, y1 = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) a += d[((y * S + j) * N * S + x * S + i) * 4 + 3];
      if (a / (S * S * 255) > .43) { on[y * N + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), ox = x0 + (w >> 1), oy = y0 + (h >> 1);
    const r = { w, h, f: (x, y) => { x += ox; y += oy; return x >= 0 && y >= 0 && x < N && y < N && on[y * N + x] ? 4 : 0; } };
    cache.set(key, r); return r;
  }
  const shape = e => {
    if (e.k === 'text') return lettering(e.t, e.s);
    const k = KINDS[e.k]; return e.s === 2 ? { w: k.w * 2, h: k.h * 2, f: (x, y) => k.f(half(x), half(y)) } : k;
  };
  const box = e => { const { w, h } = shape(e); return { x: e.x - (w >> 1), y: e.y - (h >> 1), w, h }; };
  // → { c: colour per cell, o: sewing order per cell, n: number of stitches }
  function sew(els) {
    const c = new Uint8Array(N * N), o = new Uint16Array(N * N); let n = 0;
    for (const e of els) {
      const { w, h, f } = shape(e), rx = (w >> 1) + 1, ry = (h >> 1) + 1;
      for (let y = -ry; y <= ry; y++) for (let i = -rx; i <= rx; i++) {
        const x = y & 1 ? -i : i, X = e.x + x + H, Y = e.y + y + H, v = f(x, y);
        if (v && X >= 0 && Y >= 0 && X < N && Y < N) { c[Y * N + X] = e.c || v; o[Y * N + X] = ++n; }
      }
    }
    return { c, o, n, count: c.reduce((s, v) => s + (v > 0), 0) };
  }
  const at = (d, x, y, limit = Infinity) => { x += H; y += H; if (x < 0 || y < 0 || x >= N || y >= N) return 0; const i = y * N + x; return d.o[i] <= limit ? d.c[i] : 0; };
  const int = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0));
  // keeps only what is valid, whatever was stored
  const clean = els => (Array.isArray(els) ? els : []).filter(e => e && (KINDS[e.k] || (e.k === 'text' && typeof e.t === 'string' && e.t.trim()))).slice(0, MAX)
    .map(e => ({ k: e.k, x: int(e.x, -H, H), y: int(e.y, -H, H), s: e.s === 2 && e.k !== 'tree' ? 2 : 1, c: [1, 3, 4].includes(e.c) ? e.c : 0, ...(e.k === 'text' ? { t: e.t.trim().slice(0, 14) } : {}) }));
  return { N, H, MAX, box, sew, at, clean, forget: () => { cache = new Map(); } };
})();
