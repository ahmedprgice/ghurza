/* The embroidered olive tree that becomes a bag. Raw WebGL2, no libraries.
   Every stitch is one instanced quad holding two poses: A on the tree, B on the bag. */
const Scene = (() => {
  const { sin, cos, PI, sqrt, abs, min, max, floor, round, hypot } = Math;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const sub = (a, b) => add(a, b, -1);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => hypot(a[0], a[1], a[2]);
  const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod4 = x => ((x % 4) + 4) % 4;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
  // smooth lookup in [[x, a, b..], ...]
  function table(rows, x, col = 1) {
    let i = 0;
    while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
    const p = rows[i], q = rows[i + 1];
    return lerp(p[col], q[col], ease((x - p[0]) / (q[0] - p[0])));
  }

  /* ---------- geometry ---------- */
  // stitches wrapped round a curve C(t); r(t, angle) is its radius, colour(k, row) its thread
  function wrap(out, C, r, cell, colour, order) {
    let length = 0; for (let i = 0; i < 40; i++) length += len(sub(C((i + 1) / 40), C(i / 40)));
    const rows = max(2, round(length / cell)); let side = null;
    for (let v = 0; v < rows; v++) {
      const t = v / rows, c = C(t), T = unit(sub(C(min(1, t + .01)), C(max(0, t - .01))));
      side = unit(side ? add(side, T, -dot(side, T)) : cross(T, abs(T[2]) > .9 ? [1, 0, 0] : [0, 0, 1])); const up = cross(T, side);
      const n = max(4, round(2 * PI * r(t, 0) / cell));
      for (let k = 0; k < n; k++) {
        const a = k / n * 2 * PI, R = r(t, a), o = add(side.map(x => x * cos(a)), up, sin(a)), q = add(up.map(x => x * cos(a)), side, -sin(a));
        out.push({ p: add(c, o, R), n: o, t: q, su: 2 * PI * R / n, sv: length / rows, c: colour(k, v), s: order(t) });
      }
    }
  }
  const bend = (a, b, c) => t => [0, 1, 2].map(j => a[j] * (1 - t) ** 2 + 2 * b[j] * t * (1 - t) + c[j] * t * t);

  function buildTree() {
    let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, spread = k => (rnd() - .5) * 2 * k;
    const out = [], G = -1.75, bark = (k, v) => mod4(k + round(1.6 * sin(v * .22))) < 2 ? 3 : mod4(k + v) === 0 ? 2 : 0;
    // the round cloth, a low mound
    const cell = .05, R = 48;
    for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) {
      const r = hypot(x, z); if (r > R) continue;
      const u = r / R, slope = .3 * u; // height falls with the square of the distance
      const n = unit([x / (r || 1) * slope, 1, z / (r || 1) * slope]);
      out.push({ p: [x * cell, G + .1 - .36 * u * u, z * cell], n, t: unit([1, -n[0], 0]), su: cell, sv: cell, c: Motifs.cloth(x, z, r, R), s: .16 * u });
    }
    // old twisted trunk
    const spine = t => [.16 * sin(t * 4.2), G + t * 1.95, .1 * sin(t * 3 + 1)];
    wrap(out, spine, (t, a) => (.3 + .3 * (1 - t) ** 3 + .1 * t * t) * (1 + .16 * sin(a * 3 + t * 5) + .07 * sin(a * 5 - t * 7)), .052, bark, t => .16 + .24 * t);
    const top = spine(.93), tips = [];
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * 2 * PI + .35 + spread(.2), far = i === 6 ? .12 : (i % 2 ? .78 : 1.12) + spread(.1), up = i === 6 ? 1.75 : (i % 2 ? 1.2 : .7) + rnd() * .3;
      const end = add(top, [cos(a) * far * 1.2, up, sin(a) * far]), limb = bend(top, add(top, [cos(a) * far * .75, up * .22, sin(a) * far * .6]), end);
      wrap(out, limb, t => .19 - .125 * t, .052, bark, t => .38 + .14 * t); tips.push(end, limb(.72));
      for (let k = 0; k < 3; k++) {
        const from = limb(.5 + k * .2), b = a + spread(1.3), tip = add(from, [cos(b) * .55, .3 + rnd() * .45, sin(b) * .5]);
        wrap(out, bend(from, add(from, [cos(b) * .32, .06, sin(b) * .3]), tip), t => .07 - .04 * t, .05, bark, t => .5 + .08 * t); tips.push(tip);
      }
    }
    // slim leaves hanging outward from every twig
    const wide = [1, 2, 3, 3, 3, 2, 1], leafs = 1450, lc = .043;
    for (let i = 0; i < leafs; i++) {
      const c = tips[i % tips.length], d = unit([spread(1), spread(1) + .15, spread(1)]), rad = .2 + .42 * sqrt(rnd()), base = add(c, [d[0] * rad * 1.15, d[1] * rad * .82, d[2] * rad * 1.1]);
      const along = unit(add(add(d, [spread(.8), spread(.7), spread(.8)]), [0, -.35, 0])), face = unit(add(cross(along, unit([spread(1), .2, spread(1)])), d, .55)), n = unit(add(face, along, -dot(face, along))), across = cross(n, along);
      const tone = rnd(), order = .6 + .4 * clamp(len(sub(base, top)) / 2.6) * (.75 + .25 * rnd());
      wide.forEach((w, r) => { for (let q = 0; q < w; q++) {
        const x = q - (w - 1) / 2; out.push({ p: add(add(add(base, along, r * lc), across, x * lc), n, -.004 * r * r), n: unit(add(n, across, x * .35)), t: across, su: lc, sv: lc, c: tone > .95 ? 4 : tone > .64 || (x === 0 && w === 3) ? 2 : 1, s: order });
      } });
    }
    // olives
    for (let i = 0; i < 120; i++) {
      const c = tips[floor(rnd() * tips.length)], d = unit([spread(1), spread(.8) - .3, spread(1)]), m = add(c, d, .5 + rnd() * .16);
      for (let k = 0; k < 14; k++) { const y = 1 - (k + .5) / 7, a = k * 2.4, h = sqrt(1 - y * y), o = [cos(a) * h, y, sin(a) * h]; out.push({ p: add(m, [o[0] * .055, o[1] * .072, o[2] * .055]), n: o, t: unit(cross(o, [.1, 1, .2])), su: .05, sv: .05, c: i % 3 ? 3 : 4, s: .97 + .03 * rnd() }); }
    }
    return out;
  }

  function buildBag() {
    const cell = .05, W = 58, H = 60, D = 16, top = .92, out = [], y = v => top - v * cell, order = p => clamp((p[1] + 2.1) / 4.4);
    const swell = (u, v) => .17 * cos(PI * u / W) * sin(PI * (.12 + .84 * v / H)), pinch = (w, v) => .13 * cos(PI * w / D) * sin(PI * (.05 + .9 * v / H) * .8 + .5);
    const put = (P, u, v, n0, c, zone = -1) => {
      const p = P(u + .5, v + .5), du = sub(P(u + 1, v + .5), P(u, v + .5)), dv = sub(P(u + .5, v + 1), P(u + .5, v)); let n = unit(cross(du, dv)); if (dot(n, n0) < 0) n = n.map(x => -x);
      out.push({ p, n, t: unit(du), su: len(du), sv: len(dv), c, s: order(p), zone });
    };
    for (const f of [1, -1]) for (let v = 0; v < H; v++) for (let i = 0; i < W; i++) {
      const u = i - W / 2, x = u; // the visitor's own design covers 43 x 43 stitches in the middle; -2 is its plain margin
      const zone = f > 0 && v > 5 && v < 54 && abs(u) < 28 ? (abs(u) <= 21 && v >= 8 && v <= 50 ? (v - 8) * 43 + u + 21 : -2) : -1;
      put((a, b) => [a * cell * f, y(b), f * (D / 2 * cell + swell(a, b))], u, v, [0, 0, f], Motifs.bag(x, v), zone);
    }
    for (const f of [1, -1]) for (let v = 0; v < H; v++) for (let i = 0; i < D; i++) put((a, b) => [f * (W / 2 * cell - pinch(a, b)), y(b), a * cell], i - D / 2, v, [f, 0, 0], Motifs.bagSide(i - D / 2, v));
    for (let k = 0; k < D; k++) for (let i = 0; i < W; i++) put((a, b) => [a * cell, y(H), (b - D / 2) * cell], i - W / 2, k, [0, -1, 0], 0);
    // two corded handles, sewn onto the panels
    for (const f of [1, -1]) {
      // leg, arch, leg at an even speed, so the stitches keep their spacing
      const z = f * (D / 2 * cell + .1), leg = .5, arch = 3.3, all = leg * 2 + arch, C = t => {
        const d = t * all, down = max(0, leg - d, d - leg - arch), a = PI * (1 - clamp((d - leg) / arch));
        return [cos(a) * .78, top - .02 + sin(a) * 1.26 - down, z + f * .04 * min(1, down * 4) - f * .1 * sin(a)];
      };
      wrap(out, C, () => .072, .045, (k, v) => mod4(k + v) < 2 ? 1 : mod4(k + v) === 2 ? 4 : 2, t => .82 + .18 * sin(t * PI));
    }
    return out;
  }

  function buildThobe() {
    const cell = 0.03, out = [];
    // [y, half width, half depth]
    const body = [[2.28, .25, .18], [2.15, .44, .25], [2.0, .64, .31], [1.6, .72, .4], [1.15, .72, .43], [.45, .74, .44], [-.3, .82, .5], [-1.4, .97, .6], [-2.62, 1.16, .74]];
    const X = y => { let i = 0; while (i < body.length - 2 && y < body[i + 1][0]) i++; const a = body[i], b = body[i + 1], t = clamp((a[0] - y) / (a[0] - b[0])), m = i < 2 ? t : i > 5 ? t : ease(t); return [lerp(a[1], b[1], m), lerp(a[2], b[2], m)]; };
    const P = (ang, y) => {
      const [w, d] = X(y), k = clamp((.6 - y) / 3.2), f = 1 + k * .06 * sin(ang * 9 + sin(ang * 3) * 1.2) + k * .01 * sin(ang * 19);
      return [sin(ang) * w * f, y - (y > 2.1 ? .1 * max(0, cos(ang)) : 0) , cos(ang) * d * f];
    };
    const put = (P, n0, u0, u1, v1, c, order, zone = -1) => {
      const p = P(u0, 0), du = sub(P(u1, 0), p), dv = sub(P(u0, v1), p);
      let n = unit(cross(du, dv)); if (dot(n, n0) < 0) n = n.map(x => -x);
      out.push({ p, n, t: unit(du), su: len(du), sv: len(dv), c, s: order, zone });
    };
    const ys = []; for (let y = 2.28; y > -2.62;) { ys.push(y); const [w] = X(y), [w2] = X(y - .01); y -= cell / hypot(1, (w2 - w) / .01); }
    ys.forEach((y, r) => {
      const [w, d] = X(y), per = PI * (3 * (w + d) - sqrt((3 * w + d) * (w + 3 * d))), half = round(per / cell / 2), next = ys[r + 1] ?? y - cell;
      // equal arc steps from centre front, so vertical bands stay vertical
      const arc = [0]; const ang = [0]; let acc = 0;
      for (let k = 1; k <= 400; k++) { const a = k / 400 * PI, q = (k - .5) / 400 * PI; acc += hypot(cos(q) * w, sin(q) * d) * PI / 400; arc.push(acc); ang.push(a); }
      let j = 0; const A = i => { const t = clamp(i / half) * acc; if (arc[j] > t) j = 0; while (j < 399 && arc[j + 1] < t) j++; return lerp(ang[j], ang[j + 1], (t - arc[j]) / (arc[j + 1] - arc[j])); };
      for (let i = -half; i < half; i++) {
        const a0 = i < 0 ? -A(-i) : A(i), a1 = i + 1 <= 0 ? -A(-(i + 1)) : A(i + 1), back = abs(i) > half / 2;
        put((a, dy) => P(a, y + dy), [sin(a0), .15, cos(a0)], a0, a1, next - y, Motifs.thobe(i, r, ys.length, back), (2.28 - y) / 4.9,
          // the part of the chest that a visitor's own design replaces: -2 is its plain margin
          !back && abs(i) <= 21 && r >= 29 && r <= 81 ? (r >= 34 && r <= 76 ? (r - 34) * 43 + i + 21 : -2) : -1);
      }
    });
    const S = 2.2, rowsS = round(S / cell);
    for (const side of [-1, 1]) {
      const C = t => [side * (.48 + .86 * t + .12 * sin(t * PI)), 1.7 - 1.98 * t + .1 * sin(t * PI), .02 + .24 * t * t];
      const Q = (a, t) => {
        const c = C(t), T = unit(sub(C(t + .01), C(t - .01))), o = unit(add([side, .4, 0], T, -dot([side, .4, 0], T))), z = cross(T, o);
        const r = table([[0, .24], [.5, .235], [1, .3]], t), f = 1 + .08 * t * sin(a * 7);
        return add(add(c, o, cos(a) * r * f * .8), z, sin(a) * r * f);
      };
      for (let r = 0; r < rowsS; r++) {
        const t = r / rowsS, n = round(2 * PI * table([[0, .24], [.5, .235], [1, .3]], t) * .9 / cell);
        for (let i = 0; i < n; i++) {
          const k = i - floor(n / 2), a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI;
          put((x, dt) => Q(x, t + dt), sub(Q(a, t), C(t)), a, b, 1 / rowsS, Motifs.sleeve(k, r, rowsS), .1 + t * .4);
        }
      }
    }
    return out;
  }

  /* ---------- shaders ---------- */
  const HEADROT = `
  uniform mat4 uVP; uniform vec2 uShift; uniform vec3 uPivot; uniform vec2 uLook; uniform float uTime;
  vec3 yaw(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);}
  vec3 pit(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
  vec3 look(vec3 p,float w){return pit(yaw(p,uLook.x*w),uLook.y*w);}
  vec4 proj(vec3 p){vec4 q=uVP*vec4(p,1.);q.xy+=uShift*q.w;return q;}`;
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aQ;
  layout(location=1) in vec4 pA; layout(location=2) in vec4 nA; layout(location=3) in vec4 tA;
  layout(location=4) in vec4 pB; layout(location=5) in vec4 nB; layout(location=6) in vec4 tB;
  layout(location=8) in float aCB; // thread on the dress
  layout(location=7) in vec4 aR; // order on the tree, order on the bag, rand, rand
  ${HEADROT}
  uniform float uMorph,uRot,uWipe,uGrow; uniform vec3 uPal0[5],uPal1[5];
  out vec2 vQ; out vec3 vN,vT,vB,vP,vC; out float vFly,vSeed,vBase;
  void main(){
    float d=(1.-aR.x)*.35+aR.y*.45+aR.z*.2;
    float m=clamp(uMorph*1.75-d*.75,0.,1.), e=m*m*(3.-2.*m), fly=sin(3.14159*m);
    // leaves stir in the wind, and the crown leans a little towards the pointer
    float leaf=smoothstep(.56,.62,aR.x), hw=.3*smoothstep(-1.4,2.2,pA.y);
    vec3 a=pA.xyz+leaf*vec3(sin(uTime*1.3+pA.y*2.+pA.x),.5*sin(uTime*1.7+pA.x*3.),sin(uTime*1.1+pA.z*2.))*.028;
    a=uPivot+look(yaw(a,uRot)-uPivot,hw);
    vec3 na=look(yaw(nA.xyz,uRot),hw), ta=look(yaw(tA.xyz,uRot),hw);
    vec3 b=yaw(pB.xyz,uRot), nb=yaw(nB.xyz,uRot), tb=yaw(tB.xyz,uRot);
    b+=nb*sin(uTime*.9+b.y*1.6+b.x)*.012*smoothstep(1.,-2.6,pB.y);
    vec3 p=mix(a,b,e);
    float h=aR.z*6.283, w=aR.w*6.283;
    vec3 swirl=vec3(cos(h+m*4.),sin(w+m*2.)*.75,sin(h+m*4.));
    p+=swirl*fly*(.35+1.7*aR.w*aR.w)+fly*vec3(1.5*sin(m*3.1+aR.w*2.),.7*sin(m*6.283),.5); // a gust carries them off and round
    vec3 n=mix(na,nb,e), t=mix(ta,tb,e);
    float spin=fly*(4.+8.*aR.z);
    n=normalize(yaw(pit(normalize(n+vec3(0,0,.001)),spin*step(.001,fly)),spin*.6));
    t=yaw(pit(t,spin*step(.001,fly)),spin*.6); t=normalize(t-n*dot(n,t)+vec3(1e-5,0,0));
    vec3 bt=cross(n,t);
    vec2 sz=mix(vec2(pA.w,nA.w),vec2(pB.w,nB.w),e)*mix(.51,.56,e)*(1.+fly*.25);
    float grown=smoothstep(0.,.07,uGrow*1.07-aR.x); sz*=mix(grown,1.,e)*(1.-.24*fly);
    p+=n*(aR.w-.5)*.002*(1.-e);
    vec3 q=p+t*aQ.x*sz.x+bt*aQ.y*sz.y;
    int ia=int(tA.w+.5), ib=int(aCB+.5);
    float wp=smoothstep(0.,.12,uWipe*1.12-mix(aR.x,aR.y,e));
    vec3 ca=mix(uPal0[ia],uPal1[ia],wp), cb=mix(uPal0[ib],uPal1[ib],wp);
    vec3 th=mix(uPal0[1],uPal1[1],wp);
    vC=mix(mix(ca,cb,e),th,fly*.75);
    vBase=mix(float(ia==0),float(ib==0),e);
    vQ=aQ; vN=n; vT=t; vB=bt; vP=q; vFly=fly; vSeed=aR.z;
    gl_Position=proj(q);
  }`;
  const LIGHT = `
  uniform vec3 uEye,uRim; uniform float uDay;
  const vec3 L1=vec3(-.42,.66,.62);`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 vQ; in vec3 vN,vT,vB,vP,vC; in float vFly,vSeed,vBase; out vec4 o;
  ${LIGHT}
  void main(){
    float a=(vQ.x+vQ.y)*.7071, b=(vQ.x-vQ.y)*.7071;
    const float W=.4;
    float px=fwidth(vQ.x)+fwidth(vQ.y), fine=1.-smoothstep(.25,1.1,px);
    bool top=abs(a)<W, bot=abs(b)<W;
    float along=top?b:a, c=(top?a:b)/W;
    if(!top&&!bot&&vFly>.03) discard;
    vec3 V=normalize(uEye-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N;
    vec3 dirA=normalize(vT+vB), dirB=normalize(vT-vB);
    vec3 fib=top?dirB:dirA, side=top?dirA:dirB;
    float strand=sin(along*15.+c*5.5+vSeed*40.), hair=sin(along*52.+c*24.+vSeed*90.);
    float bend=-along*.55;
    vec3 n=normalize(N*sqrt(max(.05,1.-c*c*.85))+side*c*.85*fine+fib*(bend+strand*.22)*fine);
    vec3 F=normalize(fib+side*strand*.22*fine+N*bend*.5);
    vec3 L=normalize(L1), H=normalize(L+V);
    float dif=max(dot(n,L),0.)*.8+.2*max(dot(N,L),0.);
    float fh=dot(F,H), sp=pow(max(0.,1.-fh*fh),22.)*max(dot(N,L)+.25,0.);
    float rim=.55*pow(1.-max(dot(N,V),0.),2.6)*max(dot(N,normalize(vec3(.75,.35,-.5)))+.45,0.);
    float ao=mix(.72,(1.-.6*c*c)*(top?1.:mix(.4,1.,smoothstep(W*.9,.85,abs(along)))),fine);
    ao*=1.+.13*strand*fine+.07*hair*fine;
    vec3 col=vC*(.16+.16*uDay+dif*1.12)*ao*(.86+.28*vSeed);
    col+=(vC*.6+.13)*sp*mix(.6,.5,vBase)*mix(.6,1.,fine);
    col+=uRim*rim*(1.1-.8*uDay);
    if(!top&&!bot) col=vec3(.022,.016,.015)*(1.+dif);
    else if(vFly<.03) col=mix(col,col*.82,(1.-fine)*.5);
    o=vec4(pow(col,vec3(.92)),1.);
  }`;
  // the loose thread
  const VS2 = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU;
  ${HEADROT}
  out vec3 vN,vP; out vec2 vU;
  void main(){vec3 p=aP; p.y+=sin(uTime*.8+aU.x*22.)*.05; vN=aN; vP=p; vU=aU; gl_Position=proj(p);}`;
  const FS2 = `#version 300 es
  precision highp float;
  in vec3 vN,vP; in vec2 vU; out vec4 o;
  ${LIGHT}
  uniform vec3 uCol; uniform vec2 uRange;
  void main(){
    if(vU.x<uRange.x||vU.x>uRange.y) discard;
    vec3 V=normalize(uEye-vP),N=normalize(vN),L=normalize(L1),H=normalize(L+V);
    vec3 c=uCol*(.3+.85*max(dot(N,L),0.))*(1.+.25*sin(vU.x*900.+vU.y*12.566))+uCol*pow(max(dot(N,H),0.),24.)*.7;
    o=vec4(c,1.);
  }`;

  /* ---------- engine ---------- */
  function create(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const compile = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const cache = {};
      return { p, u: n => n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n)) };
    };
    const main = compile(VS, FS), extra = compile(VS2, FS2);

    const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    // two lists of stitches → one set of instances that can morph from the first to the second
    function pack(A, B) {
      const byOrder = (a, b) => a.s - b.s, n = max(A.length, B.length); A.sort(byOrder); if (B !== A) B.sort(byOrder);
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // spread the shorter list evenly over the longer one
      const pick = (list, i) => list[floor(i * list.length / n)];
      const data = new Float32Array(n * 28), plain = new Float32Array(n), zones = new Int32Array(n);
      for (let i = 0; i < n; i++) {
        const a = pick(A, i), b = pick(B, i);
        data.set([...a.p, a.su, ...a.n, a.sv, ...a.t, a.c, ...b.p, b.su, ...b.n, b.sv, ...b.t, b.c, a.s, b.s, rnd(), rnd()], i * 28);
        plain[i] = b.c; zones[i] = b.zone ?? -1;
      }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      buf(data);
      for (let i = 0; i < 7; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 112, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
      const threads = buf(plain); gl.enableVertexAttribArray(8); gl.vertexAttribPointer(8, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(8, 1);
      gl.bindVertexArray(null);
      return { vao, n, plain, zones, wear(a) { gl.bindBuffer(gl.ARRAY_BUFFER, threads); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a); } };
    }
    const story = pack(buildTree(), buildBag()); let dress = null; // the thobe is built when it is first shown
    const pivot = [0, -1.75, 0];

    const mesh = (verts, idx) => {
      const v = gl.createVertexArray(); gl.bindVertexArray(v); buf(new Float32Array(verts));
      [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 32, o); });
      buf(new Uint32Array(idx), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
      return { v, n: idx.length };
    };
    const grid = (nu, nv, f) => {
      const v = [], ix = [];
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) v.push(...f(i / nu, j / nv));
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      return [v, ix];
    };
    const tube = (C, r, nu, nv) => grid(nu, nv, (u, v) => {
      const c = C(u), t = unit(sub(C(u + .002), C(u - .002))), a = unit(cross(t, abs(t[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), b = cross(t, a), k = v * 2 * PI;
      const q = add(a.map(x => x * cos(k)), b, sin(k)), R = typeof r === 'function' ? r(u) : r;
      return [...add(c, q, R), ...q, u, v];
    });
    const strand = mesh(...tube(u => {
      const a = u * PI * 5.2, k = ease((u - .15) / .3), r = lerp(4.6, 1.75, k) - .3 * u;
      return [cos(a + 2.7) * r, lerp(-1.6, 2.1, u) + .35 * sin(u * 19), sin(a + 2.7) * r * .8 + .5];
    }, .021, 700, 7));

    let W = 0, Hh = 0;
    const st = { morph: 0, rot: 0, look: [0, 0], shift: [0, 0], cam: [0, 2, 9], target: [0, 0, 0], day: 0, time: 0, from: 'olive', to: 'olive', wipe: 1, grow: 1, strand: [0, 0], fov: 33 };
    const flats = {}, flat = k => flats[k] ??= new Float32Array(Motifs.PALETTES[k].threads.flatMap(h => rgb(h).map(v => v ** 1.25)));

    function viewProj(asp, cam, target, fov) {
      const z = unit(sub(cam, target)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov * PI / 360), near = .08, far = 60;
      const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, cam), -dot(y, cam), -dot(z, cam), 1];
      const P = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
      const M = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M[c * 4 + r] += P[k * 4 + r] * V[c * 4 + k];
      return M;
    }
    function draw(s, w, h, set = story) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const vp = viewProj(w / h, s.cam, s.target, s.fov), rim = rgb(Motifs.PALETTES[s.to].glow).map(v => v * 1.6);
      const common = g => {
        gl.useProgram(g.p); gl.uniformMatrix4fv(g.u('uVP'), false, vp); gl.uniform2fv(g.u('uShift'), s.shift); gl.uniform3fv(g.u('uPivot'), pivot);
        gl.uniform2fv(g.u('uLook'), s.look); gl.uniform1f(g.u('uTime'), s.time); gl.uniform3fv(g.u('uEye'), s.cam); gl.uniform3fv(g.u('uRim'), rim); gl.uniform1f(g.u('uDay'), s.day);
      };
      common(main);
      gl.uniform1f(main.u('uMorph'), s.morph); gl.uniform1f(main.u('uRot'), s.rot); gl.uniform1f(main.u('uWipe'), s.wipe); gl.uniform1f(main.u('uGrow'), s.grow);
      gl.uniform3fv(main.u('uPal0'), flat(s.from)); gl.uniform3fv(main.u('uPal1'), flat(s.to));
      gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.n);
      if (s.strand[1] > s.strand[0]) {
        common(extra); gl.uniform3fv(extra.u('uCol'), rgb(Motifs.PALETTES[s.wipe > .9 ? s.to : s.from].threads[1])); gl.uniform2fv(extra.u('uRange'), s.strand);
        gl.bindVertexArray(strand.v); gl.drawElements(gl.TRIANGLES, strand.n, gl.UNSIGNED_INT, 0);
      }
      gl.bindVertexArray(null);
    }
    return {
      state: st, count: story.n,
      resize(w, h) { W = w; Hh = h; },
      render() { if (W && Hh) draw(st, W, Hh); },
      // draws any moment of the morph and hands back the canvas
      still(w, h, opts) { draw({ ...st, look: [0, 0], shift: [0, 0], day: 0, wipe: 1, grow: 1, strand: [0, 0], ...opts }, w, h); return canvas; },
      // draws a finished piece, 'bag' or 'thobe', and hands back the canvas; copy it in the same task
      piece(kind, w, h, { color = 'olive', rot = 0, focus = 'full', day = 1, design = null, limit = Infinity } = {}) {
        const thobe = kind === 'thobe', set = thobe ? (dress ??= (l => pack(l, l))(buildThobe())) : story;
        if (design) set.wear(set.plain.map((c, i) => { const z = set.zones[i]; return z === -1 ? c : z === -2 || design.o[z] > limit ? 0 : design.c[z]; }));
        const view = (thobe ? { full: [[0, .1, 10.4], [0, -.18, 0]], chest: [[0, 1.35, 4.3], [0, 1.15, 0]], design: [[0, .95, 4.9], [0, .85, 0]], sleeve: [[2.1, .3, 4.2], [1.1, .4, .1]] }
          : { full: [[0, .35, 9.4], [0, .02, 0]], close: [[.55, -.1, 4.1], [.12, -.35, .4]], design: [[0, -.3, 6.6], [0, -.32, 0]] })[focus];
        const k = focus === 'full' || focus === 'design' ? max(1, (thobe ? (focus === 'full' ? 3.4 : 0) : 3.7) / (w / h) / (2 * len(sub(view[0], view[1])) * .296)) : 1;
        draw({ ...st, morph: 1, grow: 1, rot, look: [0, 0], shift: [0, 0], cam: add(view[1], sub(view[0], view[1]), k), target: view[1], day, from: color, to: color, wipe: 1, strand: [0, 0], time: 0 }, w, h, set);
        if (design) set.wear(set.plain);
        return canvas;
      },
    };
  }
  return { create, lerp, clamp, ease };
})();
