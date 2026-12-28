/* Tatreez motifs as integer-grid functions, shared by the 3D scene and the 2D product art.
   Every function returns a thread index: 0 ground, 1 main, 2 main dark, 3 leaf, 4 accent. */
const Motifs = (() => {
  const mod = (x, n) => ((x % n) + n) % n;
  const mid = (x, n) => mod(x + (n >> 1), n) - (n >> 1); // centred modulo

  const PALETTES = {
    olive:  { name: 'زيتي',   ui: '#5a6b1e', threads: ['#15160f', '#a3b63f', '#64772a', '#bd7440', '#f1dfae'], deep: '#0c1209', glow: '#465820' },
    red:    { name: 'رمّاني', ui: '#b3222f', threads: ['#1a1312', '#d5303a', '#8b1a24', '#a8743c', '#edc36a'], deep: '#17070a', glow: '#6d1a22' },
    indigo: { name: 'نيلي',   ui: '#2f51a3', threads: ['#10131b', '#5e8ae0', '#31529c', '#c28a3a', '#f0e3c2'], deep: '#070b18', glow: '#24407a' },
  };

  // eight-pointed star, 17x17
  function star(x, y) {
    const a = Math.abs(x), b = Math.abs(y), hi = Math.max(a, b), lo = Math.min(a, b);
    if (hi === 0) return 4;
    if (a === b && a <= 2) return 3;
    if (lo >= 1 && lo <= 4 && hi - lo >= 1 && hi - lo <= 4) return hi - lo === 4 ? 2 : 1;
    return 0;
  }
  // nested diamond (amulet)
  function diamond(x, y, r = 8) {
    const d = Math.abs(x) + Math.abs(y);
    if (d > r) return 0;
    if (d <= 1) return 4;
    return (r - d) % 3 === 0 ? 1 : (d === 3 ? 3 : 0);
  }
  // cypress, y runs 0 (tip) .. 19 (foot)
  function cypress(x, y) {
    const a = Math.abs(x);
    if (y < 0 || y > 19) return 0;
    if (y > 16) return a === 0 ? 2 : 0;
    const w = [0, 1, 1, 2, 3, 2, 3, 4, 3, 4, 5, 3, 4, 5, 3, 4, 2][y]; // slim, feathered
    if (a > w) return 0;
    if (a === 0) return 3;
    return a === w ? 2 : 1;
  }
  // olive branch: paired leaves up a stem, an olive at every other joint
  function branch(x, y) {
    const a = Math.abs(x), k = mod(y + a, 7), odd = mod(Math.floor((y + a) / 7), 2) === (x > 0 ? 1 : 0);
    if (a === 0) return 3;
    if (a <= 5 && k < 2) return a === 1 ? 3 : k === 0 ? 1 : (a > 1 && a < 5 ? 2 : 0);
    if (odd && a >= 2 && a <= 3 && (k === 4 || k === 5) && !(a === 3 && k === 5)) return 4;
    return 0;
  }
  // olive tree, 35 wide, y runs 0 (top) .. 38 (roots)
  const crown = [[0, 8, 8.4], [-9, 13, 7.6], [9, 13, 7.6], [-4, 15, 7.5], [5, 15, 7.5]];
  function tree(x, y) {
    const a = Math.abs(x);
    if (y < 0 || y > 38 || a > 17) return 0;
    if (crown.some(([cx, cy, r]) => Math.hypot(x - cx, y - cy) < r)) {
      if (a % 6 === 3 && y % 6 === 2) return 4;
      const k = mod(a + y, 4); return k === 0 ? 2 : k < 3 ? 1 : 0;
    }
    if (y > 16 && y < 27 && Math.abs(a - (27 - y) * .8) < 1) return 3;
    const w = y < 26 ? 0 : y < 33 ? 2 : y - 31; return y >= 20 && a <= w ? (mod(x + (y >> 1), 3) ? 3 : 2) : 0;
  }
  const zig = (x, y, p = 6) => Math.abs(mid(x, p * 2)) === mod(y, p * 2) || Math.abs(mid(x, p * 2)) === p * 2 - mod(y, p * 2);

  // continuous field of motifs, 18 x 22 repeat
  function field(u, v) {
    const c = Math.floor((u + 9) / 18), x = mid(u, 18), r = Math.floor((v + 11) / 22), y = mid(v, 22);
    if (y === -11) return mod(u, 2) ? 2 : 0;
    const k = mod(r + c, 3);
    if (Math.abs(x) >= 8 && k !== 0) return mod(v, 4) < 2 && Math.abs(x) === 8 ? 2 : 0;
    return k === 0 ? star(x, y) : k === 1 ? diamond(x, y, 7) : branch(x, y);
  }

  // the round embroidered cloth the tree stands on; r: cells from the middle, R: cells to the edge
  function cloth(x, z, r, R) {
    const e = R - r;
    if (e < 1.2) return 1; if (e < 2.4) return 4; if (e < 4) return 0; if (e < 5) return 1;
    return field(x, z);
  }
  // front of the olive bag: x from the middle, y from the top edge, 58 x 60
  function bagEdge(x, y) {
    const a = x < 0 ? -x - 1 : x;
    if (y === 1 || y === 58) return 1; if (y === 2 || y === 57) return mod(x, 2) ? 4 : 0;
    if (y === 4 || y === 55) return 1;
    return 0;
  }
  const bag = (x, y) => bagEdge(x, y) || (y > 5 && y < 54 && tree(x, y - 11)) || (Math.abs(x) > 18 && Math.abs(x) < 28 && y > 38 && y < 54 ? diamond(Math.abs(x) - 23, y - 46, 4) : 0);
  const bagSide = (x, y) => bagEdge(x, y) || (y > 6 && y < 53 ? branch(x, y) : 0);

  // x: signed cells from centre front, y: rows from the neckline, back: true on the back half
  function thobe(x, y, rows, back) {
    const a = Math.abs(x), foot = rows - y;
    if (y < 3) return y === 1 ? 4 : 1;
    if (foot < 4) return foot % 2 ? 1 : 3;
    if (foot < 46) return foot === 5 || foot === 45 ? 1 : foot === 44 ? (mod(x, 2) ? 4 : 0) : tree(mid(x, 40), 44 - foot);
    if (!back && y < 29) { // pointed yoke
      const d = Math.round((28 - y) * 1.15) - a;
      return d < 0 ? 0 : d < 2 ? 1 : d === 2 ? 4 : d < 5 ? 0 : d === 5 ? 1 : mod(a + y, 6) === 0 || mod(a - y, 6) === 0 ? 2 : 0;
    }
    if (y < 32) return 0;
    const lane = mid(x, 32), l = Math.abs(lane); // long branches with a line of stars between them
    if (l >= 11) return branch(16 - l, y) && l > 10 ? branch(lane > 0 ? 16 - l : l - 16, y) : 0;
    return y < 100 ? (l === 10 ? 0 : star(lane, mid(y - 42, 22))) : (l === 0 && mod(y, 6) < 2 ? 2 : 0);
  }
  // x: cells from the outer seam, y: rows from shoulder
  function sleeve(x, y, rows) {
    const a = Math.abs(x), foot = rows - y;
    if (foot < 3) return foot % 2 ? 4 : 1;
    if (foot < 22) return foot === 21 || foot === 4 ? 1 : diamond(mid(x, 16), foot - 12, 7);
    return a <= 5 ? branch(x, y) : a === 8 ? (y % 3 ? 2 : 4) : 0;
  }
  return { mod, mid, PALETTES, star, diamond, cypress, branch, tree, zig, field, cloth, bag, bagEdge, bagSide, thobe, sleeve };
})();
