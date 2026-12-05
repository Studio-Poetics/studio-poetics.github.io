/* Sand to Shine animatic: engine.
 * Everything drawn is a pure function of time t. No CSS animation, no unseeded
 * randomness, no state carried between frames. seek(scene, t) always gives the
 * same picture, which is what a later frame-by-frame video capture needs.
 */
(function () {
  'use strict';
  const SM = (window.SM = { scenes: [], W: 1950, H: 1200 });
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- math ---------- */
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  SM.clamp = clamp;
  SM.lerp = (a, b, t) => a + (b - a) * t;
  SM.seg = (t, a, b) => clamp((t - a) / (b - a)); // 0..1 progress of t inside [a,b]
  SM.rad = (d) => (d * Math.PI) / 180;

  SM.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const E = (SM.ease = {
    lin: (t) => t,
    in: (t) => t * t * t,
    inQ: (t) => t * t,
    out: (t) => 1 - Math.pow(1 - t, 3),
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    smooth: (t) => t * t * t * (t * (t * 6 - 15) + 10),
    expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    expoInOut: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
    backOut: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    pow: (p) => (t) => Math.pow(t, p),
    bump: (t) => Math.sin(Math.PI * clamp(t)), // 0 -> 1 -> 0
  });

  /* Hermite track through keyframes. keys: [time, [values], stiffness?]
   * Tangents come from neighbouring keys so motion flows through each key
   * instead of stopping at it. stiffness 0 = come to rest, 1 = flow through. */
  SM.track = function (keys) {
    const n = keys.length;
    const T = keys.map((k) => k[0]);
    const V = keys.map((k) => k[1]);
    const M = keys.map((k, i) => {
      if (i === 0 || i === n - 1) return V[i].map(() => 0);
      const s = k[2] == null ? 1 : k[2];
      return V[i].map((_, j) => (s * (V[i + 1][j] - V[i - 1][j])) / (T[i + 1] - T[i - 1]));
    });
    return (t) => {
      if (t <= T[0]) return V[0].slice();
      if (t >= T[n - 1]) return V[n - 1].slice();
      let i = 0;
      while (T[i + 1] < t) i++;
      const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
      const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
      return V[i].map((_, j) => h00 * V[i][j] + h10 * h * M[i][j] + h01 * V[i + 1][j] + h11 * h * M[i + 1][j]);
    };
  };

  /* ---------- svg helpers ---------- */
  const f = (n) => Math.round(n * 10) / 10;
  const el = (SM.el = function (tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  });
  SM.g = (parent, attrs) => el('g', attrs, parent);
  SM.xf = (node, x, y, rot, sc) =>
    node.setAttribute('transform', `translate(${f(x)} ${f(y)})` + (rot ? ` rotate(${f(rot)})` : '') + (sc != null && sc !== 1 ? ` scale(${sc})` : ''));

  /* world point of a local point on a part at (ox,oy) rotated by deg */
  SM.toWorld = (ox, oy, deg, lx, ly) => {
    const a = SM.rad(deg), c = Math.cos(a), s = Math.sin(a);
    return [ox + lx * c - ly * s, oy + lx * s + ly * c];
  };

  /* ---------- pencil drawing kit ---------- */
  let SEED = 1;
  SM.seed = (n) => { SEED = n; };

  function catmull(pts, closed) {
    const n = pts.length;
    const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + (closed ? 'Z' : '');
  }

  /* straight-edged polyline with a hand wobble; corners stay sharp */
  function wobPoly(P, rnd, amp, step, over) {
    let d = '';
    for (let i = 0; i < P.length - 1; i++) {
      let a = P[i], b = P[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      if (over && i === 0) a = [a[0] - ux * rnd() * over, a[1] - uy * rnd() * over];
      if (over && i === P.length - 2) b = [b[0] + ux * rnd() * over, b[1] + uy * rnd() * over];
      const n = Math.max(1, Math.round(L / step)), nx = -uy, ny = ux;
      const pts = [a];
      for (let k = 1; k < n; k++) {
        const u = k / n, o = (rnd() - 0.5) * 2 * amp;
        pts.push([a[0] + dx * u + nx * o, a[1] + dy * u + ny * o]);
      }
      pts.push(b);
      const seg = catmull(pts, false);
      d += i === 0 ? seg : seg.replace(/^M[^C]*/, '');
    }
    return d;
  }

  const inkAttrs = (cls, w, op) => ({ class: cls, 'stroke-width': w, ...(op != null ? { opacity: op } : {}) });

  /* poly(g, pts, {closed, fill, w, amp, ghost, op}) */
  SM.WOB = 0; // global line wobble scale (0 = clean technical pen, 1 = original pencil)
  SM.poly = function (g, pts, o) {
    o = o || {};
    const P = o.closed ? pts.concat([pts[0]]) : pts;
    const out = [];
    if (o.fill) {
      out.push(el('path', {
        d: 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + (o.closed ? 'Z' : ''),
        fill: o.fill === true ? 'var(--paper)' : o.fill, stroke: 'none',
      }, g));
    }
    const w = o.w || 2.4, amp = SM.WOB * (o.amp != null ? o.amp : 1.0), step = o.step || 34;
    out.push(el('path', { d: wobPoly(P, SM.rng(++SEED * 7919), amp, step, 0), ...inkAttrs('ink', w, o.op), ...(o.dash ? { 'stroke-dasharray': o.dash } : {}) }, g));
    if (o.ghost === true) {
      out.push(el('path', { d: wobPoly(P, SM.rng(++SEED * 104729), amp * 1.7, step, o.over != null ? o.over : 6), ...inkAttrs('ink ghost', w * 0.5, o.op) }, g));
    }
    return out;
  };

  /* smooth curve through points */
  SM.curve = function (g, pts, o) {
    o = o || {};
    const w = o.w || 2.4, amp = SM.WOB * (o.amp != null ? o.amp : 0.9);
    const jit = (seed, k) => { const r = SM.rng(seed); return pts.map((p) => [p[0] + (r() - 0.5) * 2 * amp * k, p[1] + (r() - 0.5) * 2 * amp * k]); };
    const out = [];
    if (o.fill) out.push(el('path', { d: catmull(pts, !!o.closed), fill: o.fill === true ? 'var(--paper)' : o.fill, stroke: 'none' }, g));
    out.push(el('path', { d: catmull(jit(++SEED * 7919, 1), !!o.closed), ...inkAttrs('ink', w, o.op), ...(o.dash ? { 'stroke-dasharray': o.dash } : {}) }, g));
    if (o.ghost === true) out.push(el('path', { d: catmull(jit(++SEED * 104729, 1.8), !!o.closed), ...inkAttrs('ink ghost', w * 0.5, o.op) }, g));
    return out;
  };

  SM.line = (g, x1, y1, x2, y2, o) => SM.poly(g, [[x1, y1], [x2, y2]], o);

  SM.circle = function (g, cx, cy, r, o) {
    o = o || {};
    const rnd = SM.rng(++SEED * 2654435761);
    if (o.fill) el('circle', { cx: f(cx), cy: f(cy), r: f(r), fill: o.fill === true ? 'var(--paper)' : o.fill, stroke: 'none' }, g);
    const n = clamp(Math.round(r * 0.7), 10, 40), w = o.w || 2.4, out = [];
    const arc = (k, sweep) => {
      const a0 = rnd() * 6.28, pts = [], jk = SM.WOB > 0 ? k : 0;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (i / n) * sweep, rr = r * (1 + (rnd() - 0.5) * 0.02 * jk) + (i / n) * 0.9 * jk;
        pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
      }
      return catmull(pts, false);
    };
    out.push(el('path', { d: arc(1, 6.4), ...inkAttrs('ink', w, o.op) }, g));
    if (o.ghost === true && r > 6) out.push(el('path', { d: arc(2.2, 6.1), ...inkAttrs('ink ghost', w * 0.5, o.op) }, g));
    return out;
  };

  SM.rrect = function (g, x, y, w, h, r, o) {
    r = Math.min(r, w / 2, h / 2);
    const pts = [], arc = (cx, cy, a0) => { for (let i = 0; i <= 3; i++) { const a = SM.rad(a0 + i * 30); pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    arc(x + w - r, y + r, -90); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, 90); arc(x + r, y + r, 180);
    return SM.poly(g, pts, Object.assign({ closed: true, step: 60 }, o));
  };

  /* hatch lines clipped to a polygon; one path */
  SM.hatch = function (g, poly, ang, gap, o) {
    o = o || {};
    const a = SM.rad(ang), c = Math.cos(a), s = Math.sin(a);
    const R = poly.map((p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]);
    let minY = Infinity, maxY = -Infinity;
    R.forEach((p) => { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; });
    const rnd = SM.rng(++SEED * 31);
    let d = '';
    for (let y = minY + gap / 2; y < maxY; y += gap) {
      const xs = [];
      for (let i = 0; i < R.length; i++) {
        const p = R[i], q = R[(i + 1) % R.length];
        if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const j = SM.WOB > 0 ? 1 : 0, x0 = xs[k] + (o.inset || 3) + rnd() * gap * 0.4 * j, x1 = xs[k + 1] - (o.inset || 3) - rnd() * gap * 0.4 * j;
        if (x1 - x0 < 5) continue;
        const yy = y + (rnd() - 0.5) * gap * 0.25 * j;
        d += `M${f(x0 * c - yy * s)} ${f(x0 * s + yy * c)}L${f(x1 * c - yy * s)} ${f(x1 * s + yy * c)}`;
      }
    }
    return el('path', { d, class: 'ink', 'stroke-width': o.w || 1.1, opacity: o.op != null ? o.op : 0.55 }, g);
  };

  function inPoly(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  /* stipple dots inside a polygon (gravel / sand texture) */
  SM.stipple = function (g, poly, count, o) {
    o = o || {};
    const rnd = SM.rng(++SEED * 977);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    poly.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const buckets = [[], [], []];
    let tries = 0;
    while (buckets[0].length + buckets[1].length + buckets[2].length < count && tries++ < count * 40) {
      const p = [x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0)];
      if (inPoly(p, poly)) buckets[Math.floor(rnd() * 3)].push(p);
    }
    const sizes = o.sizes || [1.6, 2.6, 3.6];
    return buckets.map((b, i) => el('path', {
      d: b.map((p) => `M${f(p[0])} ${f(p[1])}h0.1`).join(''), stroke: o.color || 'var(--ink)', 'stroke-width': sizes[i],
      'stroke-linecap': 'round', fill: 'none', opacity: o.op != null ? o.op : 0.7,
    }, g));
  };

  SM.mixColor = (c1, c2, t) => `rgb(${Math.round(c1[0] + (c2[0] - c1[0]) * t)},${Math.round(c1[1] + (c2[1] - c1[1]) * t)},${Math.round(c1[2] + (c2[2] - c1[2]) * t)})`;

  /* tube-style hydraulic cylinder between two moving points */
  SM.cylinder = function (g) {
    const mk = (w, col, cap) => el('line', { stroke: col, 'stroke-width': w, 'stroke-linecap': cap }, g);
    const barrelO = mk(19, 'var(--m-ink, var(--ink))', 'butt'), barrelI = mk(14.5, 'var(--paper)', 'butt');
    const rodO = mk(10, 'var(--m-ink, var(--ink))', 'butt'), rodI = mk(6, 'var(--paper)', 'butt');
    const set = (l, a, b) => { l.setAttribute('x1', f(a[0])); l.setAttribute('y1', f(a[1])); l.setAttribute('x2', f(b[0])); l.setAttribute('y2', f(b[1])); };
    return function (p, q) {
      const m = [p[0] + (q[0] - p[0]) * 0.56, p[1] + (q[1] - p[1]) * 0.56];
      const r0 = [p[0] + (q[0] - p[0]) * 0.5, p[1] + (q[1] - p[1]) * 0.5];
      set(rodO, r0, q); set(rodI, r0, q); set(barrelO, p, m); set(barrelI, p, m);
    };
  };

  /* ---------- scene registry ---------- */
  SM.defineScene = (id, fn) => { SM.builders = SM.builders || {}; SM.builders[id] = fn; };
})();
