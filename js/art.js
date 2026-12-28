/* Product pictures, stitched on 2D canvas from the same motifs as the 3D scene. */
const Art = (() => {
  const M = Motifs, tiles = new Map();

  // one embroidered cross, pre-rendered per colour and size
  function tile(hex, px) {
    const key = hex + px;
    if (tiles.has(key)) return tiles.get(key);
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d'), w = px * .4;
    g.lineCap = 'round';
    const line = (x1, y1, x2, y2, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const a = px * .2, b = px * .8;
    line(a, b, b, a, '#0007', w * 1.25); line(a, b, b, a, hex, w); line(a, b, b, a, '#0003', w);
    line(a, a, b, b, '#0008', w * 1.3); line(a, a, b, b, hex, w);
    line(a + w * .12, a - w * .1, b + w * .05, b - w * .18, '#fff5', w * .28);
    tiles.set(key, c); return c;
  }
  // fn(x, y) → thread index; ground stitches are skipped unless `all`
  function stitch(g, fn, cols, rows, x0, y0, cell, threads, all) {
    const s = Math.max(4, Math.ceil(cell * 1.6 * Math.max(1, Math.hypot(g.getTransform().a, g.getTransform().b))));
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const k = fn(x, y);
      if (k > 0 || all) g.drawImage(tile(threads[k], s), x0 + x * cell, y0 + y * cell, cell, cell);
    }
  }
  const grad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => q.addColorStop(p, c)); return q; };
  const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const shadow = (g, blur, dy, fn) => { g.save(); g.shadowColor = '#0009'; g.shadowBlur = blur; g.shadowOffsetY = dy; fn(); g.restore(); };
  const weave = (g, x, y, w, h) => { g.save(); g.globalAlpha = .1; g.fillStyle = '#fff'; for (let i = 0; i < h; i += 4) g.fillRect(x, y + i, w, 1); g.fillStyle = '#000'; for (let i = 0; i < w; i += 4) g.fillRect(x + i, y, 1, h); g.restore(); };

  function room(g, W, H, p, warm) {
    if (warm) {
      g.fillStyle = grad(g, 0, 0, W, H, [[0, '#e9d3b0'], [.6, '#d0ac7d'], [1, '#b98d5c']]); g.fillRect(0, 0, W, H);
      g.save(); g.globalAlpha = .28; g.fillStyle = '#fff1d2'; g.transform(1, 0, -.55, 1, W * .5, 0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(W * (i * .3 - .1), H * (j * .36 + .02), W * .26, H * .32); g.restore();
      g.fillStyle = grad(g, 0, H * .78, 0, H, [[0, '#c79f6e'], [1, '#a77a49']]); g.fillRect(0, H * .8, W, H * .2);
    } else {
      const q = g.createRadialGradient(W * .4, H * .3, 0, W * .5, H * .45, H * .85);
      q.addColorStop(0, p.glow); q.addColorStop(1, p.deep); g.fillStyle = q; g.fillRect(0, 0, W, H);
    }
  }

  const draw = {
    shawl(g, W, H, p) {
      room(g, W, H, p);
      const w = W * .6, x = (W - w) / 2, y = H * .16, h = H * .62, cell = w / 73;
      g.strokeStyle = '#caa257'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 30, 0); g.lineTo(x + 30, y); g.moveTo(x + w - 30, 0); g.lineTo(x + w - 30, y); g.stroke();
      // fringe
      g.lineWidth = Math.max(1.5, W * .004);
      for (let i = 0; i <= 60; i++) { const fx = x + 3 + i * (w - 6) / 60; g.strokeStyle = i % 3 ? p.threads[1] : p.threads[2]; g.beginPath(); g.moveTo(fx, y + h - 4); g.quadraticCurveTo(fx + Math.sin(i * 1.7) * 5, y + h + H * .05, fx + Math.sin(i * 2.3) * 8, y + h + H * .1); g.stroke(); }
      shadow(g, 50, 26, () => { g.fillStyle = p.threads[0]; g.fillRect(x, y, w, h); });
      weave(g, x, y, w, h);
      const rows = Math.floor(h / cell);
      stitch(g, (i, j) => {
        const a = i - 36, b = j - Math.floor(rows / 2), ex = 36 - Math.abs(a), ey = Math.min(j, rows - 1 - j);
        const e = Math.min(ex, ey);
        if (e === 1 || e === 10) return 1; if (e === 2) return 4;
        if (e > 2 && e < 10) { const run = ex < ey ? b : a; return M.diamond(M.mid(run, 9), e - 6, 4) ; }
        if (e < 11) return 0;
        const big = M.star(Math.trunc(a / 2), Math.trunc(b / 2)); if (Math.max(Math.abs(a), Math.abs(b)) < 18) return big;
        const v = Math.abs(b) - 28; if (v > -9 && v < 9) return M.star(M.mid(a, 18), v);
        return 0;
      }, 73, rows, x, y, cell, p.threads);
      g.fillStyle = grad(g, x, 0, x + w, 0, [[0, '#0008'], [.12, '#fff1'], [.3, '#0003'], [.5, '#fff1'], [.72, '#0004'], [.88, '#fff1'], [1, '#0008']]); g.fillRect(x, y, w, h);
      g.fillStyle = grad(g, 0, y - 9, 0, y + 9, [[0, '#f4d48e'], [.5, '#b98938'], [1, '#6b4a16']]); round(g, x - 26, y - 8, w + 52, 15, 8); g.fill();
    },
    clutch(g, W, H, p) {
      room(g, W, H, p, true);
      const w = W * .7, h = w * .56, x = (W - w) / 2, y = H * .42, cell = w / 80;
      g.strokeStyle = '#b98938'; g.lineWidth = W * .008; g.setLineDash([W * .012, W * .006]); g.beginPath(); g.moveTo(x + w * .08, y + 6); g.bezierCurveTo(x - w * .16, H * .1, x + w * 1.16, H * .1, x + w * .92, y + 6); g.stroke(); g.setLineDash([]);
      shadow(g, 46, 30, () => { g.fillStyle = p.threads[0]; round(g, x, y, w, h, [10, 10, 34, 34]); g.fill(); });
      g.save(); round(g, x, y, w, h, [10, 10, 34, 34]); g.clip(); weave(g, x, y, w, h);
      const rows = Math.floor(h / cell);
      stitch(g, (i, j) => {
        const a = i - 40, b = j - 23;
        if (j === 5 || j === rows - 5) return i % 2 ? 1 : 4;
        if (M.zig(i, j, 3) && ((j > 6 && j < 10) || (j > rows - 10 && j < rows - 6))) return 1;
        if (Math.abs(a) < 9) return M.star(a, b + 0);
        const X = M.mid(Math.abs(a) - 16, 13); return Math.abs(a) < 36 ? M.cypress(X, j - 13) : 0;
      }, 80, rows, x, y, cell, p.threads);
      g.fillStyle = grad(g, x, y, x + w, y + h, [[0, '#fff3'], [.4, '#fff0'], [1, '#0007']]); g.fillRect(x, y, w, h); g.restore();
      g.fillStyle = grad(g, 0, y - 12, 0, y + 12, [[0, '#fbe3a8'], [.45, '#c99a45'], [1, '#6f4c17']]); round(g, x - 4, y - 11, w + 8, 20, 9); g.fill();
      for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * 9, y - 16, 10, 0, 7); g.fill(); }
    },
    cushion(g, W, H, p, own) {
      room(g, W, H, p);
      const s = W * .68, x = (W - s) / 2, y = H * .5 - s / 2, k = s * .06, cell = s / 65;
      const shape = () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s / 2, y + k, x + s, y); g.quadraticCurveTo(x + s - k, y + s / 2, x + s, y + s); g.quadraticCurveTo(x + s / 2, y + s - k, x, y + s); g.quadraticCurveTo(x + k, y + s / 2, x, y); };
      shadow(g, 70, 40, () => { g.fillStyle = p.threads[0]; shape(); g.fill(); });
      g.save(); shape(); g.clip(); weave(g, x, y, s, s);
      stitch(g, (i, j) => {
        const a = i - 32, b = j - 32, r = Math.max(Math.abs(a), Math.abs(b)), d = Math.abs(a) + Math.abs(b);
        if (r === 27) return 1; if (r === 26) return (i + j) % 2 ? 4 : 0;
        if (r > 25) return 0; if (own) return own(a, b);
        const X = Math.abs(a) - 16, Y = Math.abs(b) - 16;
        if (Math.abs(X) < 9 && Math.abs(Y) < 9) { const q = M.star(X, Y); if (q) return q; }
        if (d === 9 || d === 11) return 1; if (d < 8) return M.diamond(a, b, 7);
        return 0;
      }, 65, 65, x, y, cell, p.threads);
      const q = g.createRadialGradient(x + s * .4, y + s * .35, s * .05, x + s / 2, y + s / 2, s * .75); q.addColorStop(0, '#ffffff22'); q.addColorStop(.5, '#0000'); q.addColorStop(1, '#000c'); g.fillStyle = q; g.fillRect(x, y, s, s); g.restore();
      for (const [cx, cy, a] of [[x, y, -2.4], [x + s, y, -.7], [x, y + s, 2.4], [x + s, y + s, .7]]) { g.strokeStyle = p.threads[1]; g.lineWidth = 3; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a + i * .1) * s * .1, cy + Math.sin(a + i * .1) * s * .1); g.stroke(); } g.fillStyle = p.threads[4]; g.beginPath(); g.arc(cx, cy, s * .017, 0, 7); g.fill(); }
    },
    belt(g, W, H, p) {
      room(g, W, H, p, true);
      const bw = H * .15, cell = bw / 21, R = W * .3, cx = W / 2, cy = H * .47;
      // a coiled strip: each stitch placed on a spiral ellipse, back to front
      const path = t => { const a = t * Math.PI * 2, r = R * (1 + t * .1); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * .42 + t * H * .1, Math.sin(a), -Math.sin(a) * r, Math.cos(a) * r * .42 + H * .016]; };
      const n = 520, seg = [];
      for (let i = 0; i < n; i++) seg.push([...path(-.1 + i / n * 1.72), i]);
      g.save(); g.filter = `blur(${W * .02}px)`; g.fillStyle = '#4a2c0c99'; g.beginPath(); g.ellipse(cx, cy + H * .25, R * 1.15, R * .42, 0, 0, 7); g.fill(); g.restore();
      const ord = seg.slice().sort((a, b) => a[2] - b[2] || a[5] - b[5]), step = W * .0085;
      for (const [x, y, z, , , i] of ord) {
        g.fillStyle = z < 0 ? '#33241c' : p.threads[0]; g.fillRect(x - step, y - 2, step * 2, bw + 4);
      }
      for (const [x, y, z, dx, , i] of ord) {
        if (z < -.02) { g.fillStyle = '#0003'; g.fillRect(x - 1, y, 2, bw); continue; }
        const face = Math.abs(dx) / R; if (i % 2 || face < .1) continue;
        const u = i >> 1;
        for (let j = 0; j < 21; j++) { const e = Math.min(j, 20 - j), X = M.mid(u, 18), k = e === 0 ? 4 : e === 1 ? 1 : M.star(X, j - 10); if (k) g.drawImage(tile(p.threads[k], 12), x - cell * face / 2, y + j * cell, cell * Math.max(face, .3), cell); }
        g.fillStyle = `rgba(0,0,0,${(1 - face) * .35})`; g.fillRect(x - step / 2, y, step, bw);
      }
      const [ex, ey] = path(1.62); g.lineWidth = 2.5;
      for (let i = 0; i < 16; i++) { g.strokeStyle = i % 4 ? p.threads[1] : p.threads[4]; g.beginPath(); g.moveTo(ex, ey + bw * (i + .5) / 16); g.quadraticCurveTo(ex - W * .03, ey + bw * i / 16 + 14, ex - W * .06, ey + bw * (.3 + i / 13) + 20); g.stroke(); }
    },
    tote(g, W, H, p, own) {
      room(g, W, H, p, true);
      const w = W * .5, h = H * .46, x = (W - w) / 2, y = H * .42, T = W * .05;
      const handle = (dx, dy, front) => {
        const pts = []; for (let i = 0; i <= 150; i++) { const a = Math.PI * (1 + i / 150); pts.push([W / 2 + dx + Math.cos(a) * w * .33, y + dy + Math.sin(a) * H * .27, a]); }
        g.lineWidth = T; g.lineCap = 'butt'; g.strokeStyle = p.threads[0]; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
        const c = T / 9; pts.forEach(([a, b, t], i) => { for (let j = -4; j <= 4; j++) { const k = Math.abs(j) === 4 ? 4 : M.diamond(M.mid(i, 10), j, 4); if (k) { g.save(); g.translate(a + Math.cos(t) * j * c, b + Math.sin(t) * j * c); g.rotate(t); g.drawImage(tile(p.threads[k], 10), -c / 2, -c / 2, c, c); g.restore(); } } });
        if (!front) { g.lineWidth = T; g.strokeStyle = '#0007'; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); }
      };
      g.save(); g.filter = `blur(${W * .025}px)`; g.fillStyle = '#3d220988'; g.beginPath(); g.ellipse(W / 2 + w * .14, y + h, w * .65, h * .07, 0, 0, 7); g.fill(); g.restore();
      handle(w * .05, -8);
      g.fillStyle = '#0d0a09'; g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w * 1.09, y - 14); g.lineTo(x + w * 1.09, y + h - 20); g.lineTo(x + w, y + h); g.fill();
      g.fillStyle = grad(g, x, y, x + w, y + h, [[0, '#3a322e'], [1, '#1b1614']]); g.fillRect(x, y, w, h); weave(g, x, y, w, h);
      const cell = w / 54, R = Math.floor(h / cell);
      const face = own || ((x, y) => M.tree(x, y + 19));
      stitch(g, (i, j) => j === 2 || j === R - 3 ? 1 : j === 3 || j === R - 4 ? (i % 2 ? 4 : 0) : face(i - 27, j - (R >> 1)), 54, R, x, y, cell, p.threads);
    },
    hoop(g, W, H, p) {
      room(g, W, H, p, true);
      const R = W * .34, cx = W / 2, cy = H * .47, cell = R * 2 / 37;
      g.strokeStyle = '#7a5a36'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, cy - R); g.stroke();
      shadow(g, 40, 26, () => { g.fillStyle = p.threads[0]; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); });
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); weave(g, cx - R, cy - R, R * 2, R * 2);
      stitch(g, (i, j) => { const a = i - 18, b = j - 18, d = Math.hypot(a, b); if (Math.max(Math.abs(a), Math.abs(b)) < 9) { const s = M.star(a, b); if (s) return s; } return Math.abs(d - 14.5) < .55 ? 4 : Math.abs(d - 12.4) < .5 ? 1 : 0; }, 37, 37, cx - R, cy - R, cell, p.threads); g.restore();
      for (const [r, w, c] of [[R + W * .012, W * .036, '#8a5f33'], [R + W * .008, W * .026, '#c9965a'], [R + W * .004, W * .006, '#e8c18a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      g.fillStyle = grad(g, cx - 20, 0, cx + 20, 0, [[0, '#7d5a1d'], [.5, '#f0cf87'], [1, '#7d5a1d']]); round(g, cx - W * .035, cy - R - W * .055, W * .07, W * .042, 4); g.fill();
    },
    purse(g, W, H, p) {
      room(g, W, H, p);
      const w = W * .52, h = w * 1.12, x = (W - w) / 2, y = H * .38, cell = w / 49;
      g.strokeStyle = p.threads[2]; g.lineWidth = W * .014; g.beginPath(); g.moveTo(x + 14, y + 20); g.bezierCurveTo(x - w * .1, -H * .12, x + w * 1.1, -H * .12, x + w - 14, y + 20); g.stroke();
      shadow(g, 50, 30, () => { g.fillStyle = p.threads[0]; round(g, x, y, w, h, [8, 8, 44, 44]); g.fill(); });
      g.save(); round(g, x, y, w, h, [8, 8, 44, 44]); g.clip(); weave(g, x, y, w, h);
      const rows = Math.floor(h / cell);
      stitch(g, (i, j) => { const a = i - 24, b = j - 34, e = 24 - Math.abs(a); if (e === 1) return j % 2 ? 4 : 1; const d = Math.abs(a) + Math.abs(b); if (d <= 15) return M.diamond(a, b, 15); return d === 18 ? 2 : j === rows - 2 ? 1 : 0; }, 49, rows, x, y, cell, p.threads);
      g.shadowColor = '#000b'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = p.threads[2]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * .16); g.quadraticCurveTo(x + w / 2, y + h * .46, x, y + h * .16); g.fill(); g.shadowColor = '#0000';
      stitch(g, (i, j) => j === 3 || j === 7 ? 4 : j > 3 && j < 7 && M.zig(i, j, 2) ? 1 : 0, 49, 9, x, y, cell, p.threads); g.restore();
      const q = g.createRadialGradient(W / 2 - 5, y + h * .27, 1, W / 2, y + h * .275, W * .026); q.addColorStop(0, '#ffeab8'); q.addColorStop(1, '#9a6f24'); g.fillStyle = q; g.beginPath(); g.arc(W / 2, y + h * .275, W * .025, 0, 7); g.fill();
    },
    notebook(g, W, H, p) {
      room(g, W, H, p, true);
      g.save(); g.translate(W / 2, H * .5); g.rotate(-.09);
      const w = W * .56, h = w * 1.4, x = -w / 2, y = -h / 2, cell = w / 47;
      shadow(g, 44, 30, () => { g.fillStyle = '#efe4cc'; g.fillRect(x + 8, y + 9, w, h); });
      g.fillStyle = '#cdbb98'; for (let i = 0; i < 5; i++) g.fillRect(x + 8, y + h + i * 2, w, 1);
      g.fillStyle = p.threads[0]; round(g, x, y, w, h, 7); g.fill(); weave(g, x, y, w, h);
      const rows = Math.floor(h / cell);
      stitch(g, (i, j) => { const a = i - 23, ex = 23 - Math.abs(a), ey = Math.min(j, rows - 1 - j), e = Math.min(ex, ey); if (e === 2) return 1; if (e === 3) return (i + j) % 2 ? 4 : 0; if (e < 6) return 0; const c = Math.round(a / 13), top = c ? 17 : 11; return Math.abs(c) < 2 && j > top && j < rows - 12 ? (j > rows - 22 ? (a === c * 13 ? 3 : 0) : M.branch(a - c * 13, j)) : 0; }, 47, rows, x, y, cell, p.threads);
      g.fillStyle = grad(g, x, 0, x + w, 0, [[0, '#000a'], [.05, '#fff2'], [.09, '#0006'], [.13, '#0000'], [1, '#0002']]); g.fillRect(x, y, w, h);
      g.fillStyle = p.threads[1]; g.fillRect(x + w * .86, y, W * .012, h); g.restore();
    },
    coasters(g, W, H, p) {
      room(g, W, H, p, true);
      const s = W * .37, cell = s / 27, f = [(a, b) => M.star(a, b), (a, b) => M.cypress(a, b + 9), (a, b) => M.diamond(a, b, 9), (a, b) => Math.abs(b) < 9 ? M.branch(a, b) : 0];
      f.forEach((fn, k) => {
        g.save(); g.translate(W * (k % 2 ? .705 : .285), H * (k > 1 ? .67 : .33)); g.rotate([-.07, .05, .06, -.05][k]);
        shadow(g, 26, 14, () => { g.fillStyle = p.threads[0]; round(g, -s / 2, -s / 2, s, s, 8); g.fill(); }); weave(g, -s / 2, -s / 2, s, s);
        stitch(g, (i, j) => { const a = i - 13, b = j - 13, m = Math.max(Math.abs(a), Math.abs(b)); return m === 12 ? 1 : m === 11 ? ((i + j) % 2 ? 4 : 0) : m > 10 ? 0 : fn(a, b); }, 27, 27, -s / 2, -s / 2, cell, p.threads); g.restore();
      });
    },
    bookmarks(g, W, H, p) {
      room(g, W, H, p);
      const w = W * .17, cell = w / 15, h = H * .6, rows = Math.floor(h / cell);
      [[.24, -.1, .1], [.5, .02, .06], [.76, .11, .12]].forEach(([fx, r, fy], k) => {
        g.save(); g.translate(W * fx, H * fy); g.rotate(r); const x = -w / 2;
        shadow(g, 30, 18, () => { g.fillStyle = p.threads[0]; g.fillRect(x, 0, w, h); }); weave(g, x, 0, w, h);
        stitch(g, (i, j) => { const a = i - 7, e = 7 - Math.abs(a); if (j < 1 || j > rows - 2) return 1; if (e === 0) return j % 2 ? 1 : 2; return e < 2 ? 0 : k === 0 ? M.diamond(a, M.mid(j - 6, 12), 5) : k === 1 ? M.branch(a, j) : M.cypress(a, j % 21); }, 15, rows, x, 0, cell, p.threads);
        g.lineWidth = 3; for (let i = -7; i <= 7; i++) { g.strokeStyle = i % 3 ? p.threads[1] : p.threads[4]; g.beginPath(); g.moveTo(0, h + 16); g.quadraticCurveTo(i * 3, h + H * .05, i * 3.4, h + H * .13); g.stroke(); }
        g.fillStyle = p.threads[4]; round(g, -11, h - 2, 22, 22, 5); g.fill(); g.restore();
      });
    },
    runner(g, W, H, p) {
      room(g, W, H, p);
      const cols = 45, w = W * .46, cell = w / cols;
      g.save(); g.translate(W / 2, H / 2); g.transform(1, -.16, .3, .96, 0, 0);
      const h = H * 1.3, x = -w / 2, y = -h / 2, rows = Math.floor(h / cell);
      shadow(g, 50, 26, () => { g.fillStyle = p.threads[0]; g.fillRect(x, y, w, h); }); weave(g, x, y, w, h);
      stitch(g, (i, j) => { const a = i - 22, e = 22 - Math.abs(a); if (e === 1) return 4; if (e === 2 || e === 8) return 1; if (e < 8) return M.zig(j, e, 3) ? 2 : 0; const r = Math.floor(j / 22), Y = j % 22 - 10; return e < 9 ? 0 : (r % 2 ? M.cypress(M.mid(a - 6, 13), j % 22) : M.star(a, Y)); }, cols, rows, x, y, cell, p.threads);
      g.fillStyle = grad(g, x, y, x, y + h, [[0, '#000a'], [.35, '#fff1'], [.6, '#0003'], [1, '#000b']]); g.fillRect(x, y, w, h); g.restore();
    },
  };

  let scene = null;
  function solid(g, W, H, p, key, opt, kind) { // pieces with a 3D model
    if (opt.plain) { g.fillStyle = '#f3ebdd'; g.fillRect(0, 0, W, H); } else room(g, W, H, p, kind === 'bag');
    if (scene) {
      if (!['chest', 'sleeve', 'design', 'close'].includes(opt.focus)) { const q = g.createRadialGradient(W / 2, H * .93, 0, W / 2, H * .93, W * .45); q.addColorStop(0, '#0008'); q.addColorStop(1, '#0000'); g.save(); g.translate(0, H * .93 * .9); g.scale(1, .1); g.fillStyle = q; g.fillRect(0, 0, W, H * 9); g.restore(); }
      g.drawImage(scene.piece(kind, W, H, { color: key, rot: opt.rot ?? -.35, focus: opt.focus || 'full', day: opt.plain ? 1 : .3, design: opt.design, limit: opt.limit }), 0, 0);
      return;
    }
    // flat fallback where WebGL is missing
    const cell = W / 120, rows = Math.floor(H * .84 / cell), y0 = H * .08;
    g.save(); g.beginPath(); const X = f => W / 2 + W * f, Y = f => y0 + H * .84 * f;
    [[-.07, 0], [-.2, .07], [-.4, .42], [-.27, .5], [-.17, .3], [-.32, 1], [.32, 1], [.17, .3], [.27, .5], [.4, .42], [.2, .07], [.07, 0]].forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.closePath(); g.fillStyle = p.threads[0]; g.fill(); g.clip();
    stitch(g, (i, j) => M.thobe(i - 60, j, rows, false), 120, rows, 0, y0, cell, p.threads); g.restore();
  }

  function paint(canvas, kind, key, opt = {}) {
    const W = canvas.width, H = canvas.height, g = canvas.getContext('2d'), p = M.PALETTES[key];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    if (kind === 'thobe' || (kind === 'tote' && scene)) return solid(g, W, H, p, key, opt, kind === 'tote' ? 'bag' : kind);
    if (opt.focus === 'close') { g.translate(-W * .8, -H * .8); g.scale(2.6, 2.6); } // redrawn larger, so stitches stay sharp
    draw[kind](g, W, H, p, opt.design && ((x, y) => Design.at(opt.design, x, y, opt.limit))); g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function motif(canvas, name, key) {
    const n = name === 'tree' ? 41 : 23, h = n >> 1, c = canvas.width / n, g = canvas.getContext('2d'), p = M.PALETTES[key];
    const f = { star: (x, y) => M.star(x, y), cypress: (x, y) => M.cypress(x, y + 10), branch: (x, y) => Math.abs(y) < 10 ? M.branch(x, y) : 0, diamond: (x, y) => M.diamond(x, y, 10), tree: (x, y) => M.tree(x, y + 19) }[name];
    g.fillStyle = p.threads[0]; g.fillRect(0, 0, canvas.width, canvas.height);
    stitch(g, (x, y) => f(x - h, y - h), n, n, 0, 0, c, [p.threads[0] === '#000' ? '#111' : '#2a201d', ...p.threads.slice(1)], true);
  }
  // the working grid of the design page
  function board(canvas, d, key, pick) {
    const g = canvas.getContext('2d'), n = Design.N, c = canvas.width / n, p = M.PALETTES[key], W = canvas.width;
    g.fillStyle = p.threads[0]; g.fillRect(0, 0, W, W); g.fillStyle = '#ffffff30';
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) g.fillRect(x * c - 1, y * c - 1, 2, 2);
    g.fillStyle = '#ffffff12'; g.fillRect(21 * c, 0, c, W); g.fillRect(0, 21 * c, W, c);
    stitch(g, (x, y) => d.c[y * n + x], n, n, 0, 0, c, p.threads);
    if (pick) { const x = (pick.x + 21 - .5) * c, y = (pick.y + 21 - .5) * c, w = (pick.w + 1) * c, h = (pick.h + 1) * c; g.lineWidth = 5; g.strokeStyle = '#000a'; g.strokeRect(x, y, w, h); g.lineWidth = 2.5; g.setLineDash([12, 8]); g.strokeStyle = '#fff'; g.strokeRect(x, y, w, h); g.setLineDash([]); }
  }
  // still olive tree for browsers without WebGL
  function still(canvas, key) {
    const g = canvas.getContext('2d'), p = M.PALETTES[key]; g.clearRect(0, 0, 900, 900);
    stitch(g, (x, y) => M.tree(x - 20, y - 1), 41, 41, 0, 0, 900 / 41, p.threads);
  }
  return { paint, motif, board, still, use: s => { scene = s; } };
})();
