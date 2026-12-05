/* Sand to Mirror: single 20 x 10 ft wall composition (print linework).
   Units are millimetres. Wall 6096 x 3048. Illustration band: 1 ft in from
   left/right, 3.5 ft up from the floor, 5 ft tall. Everything is written with
   literal stroke/fill attributes so the exported SVG opens in Illustrator or
   a print RIP without CSS. Each step lives in its own <g id="step-..">. */
(function () {
  'use strict';
  const FT = 304.8;
  const WALL = { w: 20 * FT, h: 10 * FT };
  const BAND = { x0: FT, x1: WALL.w - FT, y0: WALL.h - 3.5 * FT - 5 * FT, y1: WALL.h - 3.5 * FT };
  const INK = '#1d1a16', BG = '#ffffff';
  const S = 4, D = 2.5, H = 1.2;          // silhouette, detail, hatch (mm)
  const K = [0.5, -0.3];                  // oblique depth vector per mm of depth

  let out = [];
  const f = (n) => Math.round(n * 10) / 10;
  const pd = (pts, closed) => 'M' + pts.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + (closed ? 'Z' : '');
  const stroke = (w, extra) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra || ''}`;

  /* ---------- primitives ---------- */
  function path(d, w, dash) { out.push(`<path d="${d}" ${stroke(w, dash ? ` stroke-dasharray="${dash}"` : '')}/>`); }
  function fillPath(d, col) { out.push(`<path d="${d}" fill="${col || BG}" stroke="none"/>`); }
  function PL(pts, w, o) {
    o = o || {};
    if (o.fill) fillPath(pd(pts, true), o.fill === true ? BG : o.fill);
    path(pd(pts, o.closed), w == null ? D : w, o.dash);
  }
  const L = (x1, y1, x2, y2, w, dash) => PL([[x1, y1], [x2, y2]], w, { dash });
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function R(x, y, w, h, wt, fill) { PL(rect(x, y, w, h), wt, { closed: true, fill: fill !== false }); }
  function C(cx, cy, r, w, fill) {
    out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" ${fill === 'ink' ? `fill="${INK}" stroke="none"` : stroke(w == null ? D : w).replace('fill="none"', `fill="${fill === false ? 'none' : BG}"`)}/>`);
  }
  function E(cx, cy, rx, ry, w, fill) {
    out.push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" ${stroke(w == null ? D : w).replace('fill="none"', `fill="${fill === false ? 'none' : BG}"`)}/>`);
  }
  function arcPath(cx, cy, rx, ry, a0, a1, n) {
    const p = []; n = n || 24;
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    return p;
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* parallel hatch clipped to a polygon, one path */
  function hatch(poly, ang, gap, o) {
    o = o || {};
    const a = ang * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ins = o.inset == null ? 4 : o.inset;
    const Rp = poly.map((p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]);
    let y0 = Infinity, y1 = -Infinity;
    Rp.forEach((p) => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    let d = '';
    for (let y = y0 + gap / 2; y < y1; y += gap) {
      const xs = [];
      for (let i = 0; i < Rp.length; i++) {
        const p = Rp[i], q = Rp[(i + 1) % Rp.length];
        if ((p[1] <= y && q[1] > y) || (q[1] <= y && p[1] > y)) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = xs[k] + ins, x1 = xs[k + 1] - ins;
        if (x1 - x0 < 3) continue;
        d += `M${f(x0 * c - y * s)} ${f(x0 * s + y * c)}L${f(x1 * c - y * s)} ${f(x1 * s + y * c)}`;
      }
    }
    if (d) path(d, o.w || H);
  }

  function inPoly(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  /* ink stipple; density can fall off toward the top of the shape */
  function stipple(poly, n, seed, o) {
    o = o || {};
    const r = rng(seed), xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    const sizes = o.sizes || [1.4, 2.0, 2.8];
    let d = '', placed = 0, tries = 0;
    while (placed < n && tries < n * 30) {
      tries++;
      const p = [bx0 + r() * (bx1 - bx0), by0 + r() * (by1 - by0)];
      if (!inPoly(p, poly)) continue;
      if (o.falloff && r() > Math.pow((p[1] - by0) / (by1 - by0), o.falloff) + 0.12) continue;
      const rr = sizes[Math.floor(r() * sizes.length)];
      d += `M${f(p[0] - rr)} ${f(p[1])}a${rr} ${rr} 0 1 0 ${f(rr * 2)} 0a${rr} ${rr} 0 1 0 ${f(-rr * 2)} 0`;
      placed++;
    }
    out.push(`<path d="${d}" fill="${INK}" stroke="none"/>`);
  }

  function hull(pts) {
    const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    P.forEach((p) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    P.slice().reverse().forEach((p) => { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }

  /* Extrude a convex front-elevation polygon back along the oblique vector.
     Light comes from the upper left: faces turned right are hatched. */
  function extrude(poly, d, o) {
    o = o || {};
    const ox = d * K[0], oy = d * K[1];
    const back = poly.map((p) => [p[0] + ox, p[1] + oy]);
    const sil = d ? hull(poly.concat(back)) : poly;
    fillPath(pd(sil, true));
    let A = 0;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; A += p[0] * q[1] - q[0] * p[1]; }
    const faces = [];
    if (d) for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1];
      const n = A > 0 ? [ey, -ex] : [-ey, ex];
      if (n[0] * ox + n[1] * oy <= 0) continue;
      faces.push({ a, b, n, q: [a, b, [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]] });
    }
    faces.forEach((F) => { if (o.shade !== false && F.n[0] > Math.abs(F.n[1]) * 0.6) hatch(F.q, 45, o.gap || 13); });
    if (o.inner) o.inner(ox, oy);
    PL(poly, D, { closed: true });
    faces.forEach((F) => PL([F.a, F.q[3], F.q[2], F.b], D));
    PL(sil, S, { closed: true });
    return { ox, oy };
  }
  const box = (x, y, w, h, d, o) => extrude(rect(x, y, w, h), d, o);

  /* a straight bar of width wd between two points (booms, struts, chutes) */
  function bar(x1, y1, x2, y2, wd, w) {
    const L0 = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L0 * wd / 2, ny = (x2 - x1) / L0 * wd / 2;
    PL([[x1 + nx, y1 + ny], [x2 + nx, y2 + ny], [x2 - nx, y2 - ny], [x1 - nx, y1 - ny]], w == null ? S : w, { closed: true, fill: true });
  }

  function ground(x0, x1, G) { L(x0, G, x1, G, D); }

  /* fabricated legs with foot plates, knee braces and a low stretcher */
  function legs(xs, y0, G, o) {
    o = o || {};
    const h = G - y0;
    if (h > 90 && xs.length > 1) L(xs[0], y0 + h * 0.68, xs[xs.length - 1], y0 + h * 0.68, D);
    xs.forEach((x, i) => {
      R(x - 9, y0, 18, h - 7, D);
      R(x - 26, G - 7, 52, 7, D);
      if (o.braces !== false && h > 70) {
        const k = Math.min(48, h * 0.35);
        if (i > 0) L(x - 9, y0 + k, x - 9 - k, y0, D);
        if (i < xs.length - 1) L(x + 9, y0 + k, x + 9 + k, y0, D);
      }
    });
  }
  const spread = (x0, x1, n) => Array.from({ length: n }, (_, i) => x0 + (x1 - x0) * (i / (n - 1)));

  /* roller conveyor: rail beam with rollers sitting on it */
  function rollerBed(x0, x1, yTop, d) {
    const r = 11, gap = 34;
    box(x0, yTop + r, x1 - x0, 18, d || 60, { gap: 9 });
    for (let x = x0 + gap / 2; x < x1 - 4; x += gap) { C(x, yTop, r, D); C(x, yTop, 2.4, 0, 'ink'); }
  }

  /* vertical cylinder (silo, tank, stack) with shading on the right */
  function cyl(cx, y0, y1, r, o) {
    o = o || {};
    const ry = r * 0.26;
    fillPath(pd([[cx - r, y0], [cx + r, y0], [cx + r, y1], [cx - r, y1]], true));
    out.push(`<ellipse cx="${f(cx)}" cy="${f(y1)}" rx="${f(r)}" ry="${f(ry)}" fill="${BG}" stroke="none"/>`);
    hatch([[cx + r * 0.42, y0], [cx + r, y0], [cx + r, y1 + ry * 0.6], [cx + r * 0.42, y1 + ry * 0.9]], 90, o.gap || 10);
    L(cx - r, y0, cx - r, y1, S); L(cx + r, y0, cx + r, y1, S);
    PL(arcPath(cx, y1, r, ry, 0, Math.PI), S);
    E(cx, y0, r, ry, D);
    (o.bands || []).forEach((y) => PL(arcPath(cx, y, r, ry, 0, Math.PI), H));
  }

  /* spray manifold with nozzles and fan guides inside a booth window */
  function manifold(x0, x1, y, yb) {
    R(x0, y - 7, x1 - x0, 14, D);
    for (let x = x0 + 26; x < x1 - 10; x += 52) {
      PL([[x - 7, y + 7], [x + 7, y + 7], [x, y + 20]], D, { closed: true, fill: true });
      L(x, y + 24, x - 22, yb, H, '3 9'); L(x, y + 24, x + 22, yb, H, '3 9');
    }
  }

  /* ---------- stations ---------- */
  /* Per-station offsets (mm). Stations are drawn in local coords; the stagger
     keeps 01 low, 02/03a/03b on one shared ground so the canal stays level,
     03c/04/06 low, and 05/07 high, leaving slots for the projected text. */
  const LAYOUT = {
    'step-01-mining': [0, 450],
    'step-02-melting': [-60, 90],
    'step-03a-float': [-60, 90],
    'step-03b-anneal': [-60, 90],
    'step-03c-cut': [80, 310],
    'step-04-surface': [90, 0],
    'step-05-silver': [80, -140],
    'step-06-copper': [0, -500],
    'step-07-paint': [-30, 360],
  };
  const idOf = (k) => Object.keys(LAYOUT).find((id) => id.startsWith('step-' + k + '-'));
  // a station-local point to absolute wall coords
  const at = (k, x, y) => { const [dx, dy] = LAYOUT[idOf(k)]; return [x + dx, y + dy]; };

  // outer group carries the id, inner group the offset, so getBBox on the id includes the shift
  function group(id, fn) {
    const [dx, dy] = LAYOUT[id] || [0, 0];
    out.push(`<g id="${id}">`);
    if (dx || dy) out.push(`<g transform="translate(${dx} ${dy})">`);
    fn();
    if (dx || dy) out.push('</g>');
    out.push('</g>');
  }

  /* Step 01 art as redrawn by hand in Illustrator (corel files/Print_Illustration.svg): hills, sand
     mounds, excavator, dump truck. Paths stay in that file's points; the matrix maps them to
     station-local mm (measured from its registration marks). wallfx.js s01 is placed on this geometry. */
  function mining() {
    out.push('<g transform="matrix(3.527778 0 0 3.527778 -61.4 -453.8)">', ...[
      "<path d=\"M126.91,539.86l3.17-1.45,3.2-1.64,3.17-1.79,3.2-1.11,3.17-1.87,3.2-.79,3.17-1.11,3.2-1.02,3.17-1.33\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"0.34\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<path d=\"M149.22,542.49l3.2-.51,3.17-.62,3.2-.17,3.17-.34h3.2l3.17-.37,3.2.06,3.17-.03,3.2-.14h3.17l3.2.45h3.17l3.2.28,3.17.28\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"0.34\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<path d=\"M110.95,553.83h274.96\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<g><rect x=\"289.86\" y=\"528.27\" width=\"42.79\" height=\"6.14\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></rect><polyline points=\"345.68 502.33 342.15 497.71 334.19 497.71 324.05 506.11 263.44 506.11 263.44 526.41 312.24 530.39 327.3 530.39 327.3 525.22 332.65 525.22\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"276.06\" cy=\"543.26\" r=\"10.55\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"276.06\" cy=\"543.26\" r=\"5.31\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"363.84\" cy=\"544.76\" r=\"9.04\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"363.84\" cy=\"544.76\" r=\"4.55\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><path d=\"M373.47,522.3v24.15h-19.66c.03-.36.04-.73.04-1.1,0-7.91-6.41-14.32-14.32-14.32-2.5,0-4.85.64-6.89,1.76v-13.12h38.19c1.45,0,2.63,1.18,2.63,2.63Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><line x1=\"354.8\" y1=\"539.29\" x2=\"373.47\" y2=\"539.29\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><path d=\"M373.47,537.17h2.9c.52,0,.95.42.95.95v6.29c0,.52-.42.95-.95.95h-2.9v-8.18h0Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><rect x=\"354.8\" y=\"507.37\" width=\"3.98\" height=\"12.3\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></rect><polygon points=\"370.62 519.67 351.8 519.67 351.8 507.37 365.67 507.37 370.62 519.67\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polygon><polyline points=\"367.73 507.37 367.73 501.67 362.96 501.67\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><line x1=\"327.3\" y1=\"525.22\" x2=\"327.3\" y2=\"508.45\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><path d=\"M343.82,499.9h-4.33l-6.85,14.58v5.19l8.22-17.34h17.05l.92-1.7c.85-1.57,2.49-2.54,4.27-2.54h6.64c1.32,0,2.4,1.07,2.4,2.4v6.88h-30.22v12.3\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><line x1=\"272.14\" y1=\"511.21\" x2=\"272.14\" y2=\"521.28\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><line x1=\"281.8\" y1=\"511.21\" x2=\"281.8\" y2=\"522.43\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><line x1=\"291.45\" y1=\"511.21\" x2=\"291.45\" y2=\"523.14\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><line x1=\"301.1\" y1=\"511.21\" x2=\"301.1\" y2=\"524.2\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><line x1=\"310.76\" y1=\"511.21\" x2=\"310.76\" y2=\"525.22\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><line x1=\"320.41\" y1=\"511.21\" x2=\"320.41\" y2=\"525.61\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><path d=\"M312.79,534.41h13.16v8.76c0,.41-.34.75-.75.75h-11.66c-.41,0-.75-.34-.75-.75v-8.76h0Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M291.6,541.52h-2.14c-.85-6.65-6.53-11.79-13.41-11.79s-12.56,5.14-13.41,11.79h-2.13c.86-7.82,7.49-13.91,15.54-13.91s14.68,6.08,15.55,13.91Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><circle cx=\"299.78\" cy=\"543.26\" r=\"10.55\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"299.78\" cy=\"543.26\" r=\"5.31\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><polyline points=\"353.81 546.45 325.94 546.45 325.94 539.29\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"339.54\" cy=\"545.35\" r=\"11.4\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"339.54\" cy=\"545.35\" r=\"5.74\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle></g>",
      "<path d=\"M259.8,553.46c-6.52,1.86-48.57-22.06-74.34-50.57-26.31-29.11-36.05-14.73-44.78-8.3-12.41,9.14-21.21,18.14-21.21,18.14,0,0-14.8,15.26-26,13.2\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<path d=\"M221.87,500.43s-17.54-10.27-38.75-27.5c-25.07-20.36-30.12-8.89-39.38-3.93-9.26,4.95-25.33,15.33-25.33,15.33,0,0-12.07,9.22-21.4,7.21\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<path d=\"M263.47,516.29s-4.67-3.83-20.67-14.37c-13.19-8.68-18.46-3.06-22-.67-2.56,1.73-6.29,4.45-12.27,8.4,0,0-6.2,3.97-12.2,3.77\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<path d=\"M164.14,462.33s-1.07,14.4-21.47,24.8c-20.4,10.4-25.6,20.4-25.6,20.4\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path>",
      "<g><line x1=\"155.9\" y1=\"487.8\" x2=\"152.79\" y2=\"491.54\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"144.52\" y1=\"498.35\" x2=\"142.24\" y2=\"501.19\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"149.99\" y1=\"496.18\" x2=\"147.71\" y2=\"499.02\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"152.9\" y1=\"504.13\" x2=\"152.26\" y2=\"505.56\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"156.42\" y1=\"504.27\" x2=\"156.2\" y2=\"505.82\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"154.66\" y1=\"497.79\" x2=\"154.02\" y2=\"499.21\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"162.58\" y1=\"496.87\" x2=\"161.85\" y2=\"495.49\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"165.93\" y1=\"497.21\" x2=\"165.21\" y2=\"495.83\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"164.47\" y1=\"503.15\" x2=\"163.74\" y2=\"501.77\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"169.03\" y1=\"501.81\" x2=\"167.94\" y2=\"500.7\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"165.02\" y1=\"492.09\" x2=\"163.92\" y2=\"490.98\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"174.35\" y1=\"499.77\" x2=\"173.34\" y2=\"498.58\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"174.53\" y1=\"503.47\" x2=\"173.53\" y2=\"502.28\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"180.94\" y1=\"502.88\" x2=\"179.94\" y2=\"501.68\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"179.12\" y1=\"506.41\" x2=\"178.11\" y2=\"505.22\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"182.8\" y1=\"511.28\" x2=\"181.8\" y2=\"510.09\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"175.94\" y1=\"510.35\" x2=\"174.94\" y2=\"509.16\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"171.96\" y1=\"507.61\" x2=\"170.96\" y2=\"506.41\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"167.01\" y1=\"507.17\" x2=\"166\" y2=\"505.98\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"168.32\" y1=\"512.67\" x2=\"167.31\" y2=\"511.47\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"178.75\" y1=\"514.87\" x2=\"178.11\" y2=\"513.45\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"164.62\" y1=\"515.7\" x2=\"164.32\" y2=\"514.17\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"162.34\" y1=\"510.76\" x2=\"161.17\" y2=\"508.67\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"157.72\" y1=\"498.07\" x2=\"157.6\" y2=\"500.28\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"157.32\" y1=\"490.52\" x2=\"156.2\" y2=\"493.53\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"148.67\" y1=\"509.26\" x2=\"148.03\" y2=\"510.68\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"152.94\" y1=\"511.89\" x2=\"152.85\" y2=\"513.45\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"158.38\" y1=\"514.16\" x2=\"158.24\" y2=\"515.71\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"148.03\" y1=\"506.11\" x2=\"147.39\" y2=\"507.54\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"141.51\" y1=\"511.4\" x2=\"140.61\" y2=\"512.67\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"137.51\" y1=\"515.65\" x2=\"136.61\" y2=\"516.92\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"130.29\" y1=\"516.18\" x2=\"129.39\" y2=\"517.45\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"145.91\" y1=\"515.01\" x2=\"145\" y2=\"516.28\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"135.04\" y1=\"510.76\" x2=\"134.14\" y2=\"512.03\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"141.07\" y1=\"505.68\" x2=\"140.01\" y2=\"506.82\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"129.57\" y1=\"508.34\" x2=\"127.18\" y2=\"510.84\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"171.76\" y1=\"497.12\" x2=\"168.12\" y2=\"493.54\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"134.33\" y1=\"506.11\" x2=\"133.27\" y2=\"507.26\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line></g>",
      "<g><line x1=\"227.24\" y1=\"500.36\" x2=\"225.31\" y2=\"502.7\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"216.45\" y1=\"510.21\" x2=\"214.18\" y2=\"513.06\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"221.92\" y1=\"508.04\" x2=\"219.65\" y2=\"510.88\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"224.83\" y1=\"516\" x2=\"224.19\" y2=\"517.42\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"228.35\" y1=\"516.13\" x2=\"228.14\" y2=\"517.68\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"226.6\" y1=\"509.65\" x2=\"225.96\" y2=\"511.07\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"234.51\" y1=\"508.73\" x2=\"233.79\" y2=\"507.35\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"237.87\" y1=\"509.07\" x2=\"237.14\" y2=\"507.69\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"236.4\" y1=\"515.02\" x2=\"235.68\" y2=\"513.64\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"240.97\" y1=\"513.67\" x2=\"239.87\" y2=\"512.56\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"236.95\" y1=\"503.96\" x2=\"235.85\" y2=\"502.85\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"246.28\" y1=\"511.64\" x2=\"245.28\" y2=\"510.44\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"246.47\" y1=\"515.34\" x2=\"245.46\" y2=\"514.14\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"252.88\" y1=\"514.74\" x2=\"251.87\" y2=\"513.55\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"251.05\" y1=\"518.28\" x2=\"250.05\" y2=\"517.08\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"254.74\" y1=\"523.14\" x2=\"253.73\" y2=\"521.95\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"247.88\" y1=\"522.21\" x2=\"246.87\" y2=\"521.02\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"243.89\" y1=\"519.47\" x2=\"242.89\" y2=\"518.28\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"238.94\" y1=\"519.04\" x2=\"237.94\" y2=\"517.84\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"240.25\" y1=\"524.53\" x2=\"239.25\" y2=\"523.34\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"250.69\" y1=\"526.74\" x2=\"250.05\" y2=\"525.31\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"236.55\" y1=\"527.57\" x2=\"236.25\" y2=\"526.04\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"234.27\" y1=\"522.63\" x2=\"233.1\" y2=\"520.53\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"229.66\" y1=\"509.93\" x2=\"229.54\" y2=\"512.14\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"229.26\" y1=\"502.39\" x2=\"228.14\" y2=\"505.39\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"220.61\" y1=\"521.12\" x2=\"219.97\" y2=\"522.55\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"224.88\" y1=\"523.75\" x2=\"224.78\" y2=\"525.31\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"230.31\" y1=\"526.02\" x2=\"230.17\" y2=\"527.58\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"219.97\" y1=\"517.98\" x2=\"219.33\" y2=\"519.4\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"213.45\" y1=\"523.26\" x2=\"212.54\" y2=\"524.53\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"217.84\" y1=\"526.88\" x2=\"216.94\" y2=\"528.15\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"213\" y1=\"517.54\" x2=\"211.94\" y2=\"518.68\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"243.69\" y1=\"508.98\" x2=\"240.06\" y2=\"505.4\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line><line x1=\"206.27\" y1=\"517.98\" x2=\"205.21\" y2=\"519.12\" fill=\"none\" stroke=\"#231f20\" stroke-width=\"0.4\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" stroke-miterlimit=\"10\"></line></g>",
      "<g><polyline points=\"272.21 461.64 296.4 472 295.61 474.88 271.27 464.4\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polygon points=\"198.65 475.4 238.76 452.66 238.76 455.49 201.22 479.66 198.65 475.4\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polygon><g><path d=\"M301.33,472.07l-1.88,6.1s5.42,8.79.93,15.47l-1.42,1.37-4.47,2.86,4.14,1.93s8.95,1.13,13.97-8.57l2.06-10c.33-1.58-.48-3.18-1.94-3.86l-11.4-5.3Z\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M299.44,478.16l-11.97,9.19s7.46,7.11,1.8,12.51l-2.83,3.25,3.67,1.19s4.17,1.09,7.73-.59,11.16-7.66,11.16-7.66\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><line x1=\"286.44\" y1=\"503.11\" x2=\"294.49\" y2=\"497.86\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><polyline points=\"301.31 471.87 289.73 480.97 287.47 487.35\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline></g><path d=\"M245.06,465.61l-5.92-7.71s-.96-2-.26-4.35c.36-1.22,1.6-1.95,2.85-1.68l11.63,2.48,7.36,7.24,29.55,15.48-2.31,5.25-42.47-16.14\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M161.81,513.45h27.62c.9,0,1.64.73,1.64,1.64v15.74c0,2.45-1.99,4.44-4.44,4.44h-24.81c-.9,0-1.64-.73-1.64-1.64v-18.55c0-.9.73-1.64,1.64-1.64Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M166.38,513.45h18.69c.9,0,1.64.73,1.64,1.64v11.43c0,.9-.73,1.64-1.64,1.64h-17.05c-.9,0-1.64-.73-1.64-1.64v-13.07h0Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><polyline points=\"238.33 463.37 184.11 488.84 166.52 524.34 166.99 524.98 175.1 525.03 192.09 498.49 241.14 468.67\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"240.63\" cy=\"465.58\" r=\"3.13\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><polyline points=\"190.54 498.34 180.46 528.16 184.49 528.16 193.85 498.49 190.64 497.92\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"192.58\" cy=\"496.31\" r=\"2.81\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><path d=\"M135.09,516.25h23.08c1.14,0,2.21.52,2.93,1.4l5.9,7.33h7.49c2.08,0,3.76,1.68,3.76,3.76v6.54h-44.13c-2.07,0-3.75-1.67-3.76-3.74-.01-3.01-.03-7.27-.03-10.53,0-2.63,2.13-4.76,4.76-4.76Z\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><path d=\"M140.05,513.33h5.26c.56,0,1.02.46,1.02,1.02v1.9h-7.3v-1.9c0-.56.46-1.02,1.02-1.02Z\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></path><line x1=\"130.32\" y1=\"531.25\" x2=\"152.26\" y2=\"531.25\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></line><rect x=\"149.69\" y=\"535.28\" width=\"28.55\" height=\"2.03\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></rect><rect x=\"120.92\" y=\"537.31\" width=\"83.68\" height=\"17.12\" rx=\"8.56\" ry=\"8.56\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></rect><rect x=\"133.05\" y=\"540.43\" width=\"59.18\" height=\"1.99\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></rect><rect x=\"133.05\" y=\"549.49\" width=\"59.18\" height=\"1.99\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></rect><circle cx=\"129.71\" cy=\"545.87\" r=\"6.77\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"195.72\" cy=\"545.87\" r=\"6.77\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"129.71\" cy=\"545.87\" r=\"4.62\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"195.72\" cy=\"545.87\" r=\"4.62\" fill=\"#ffffff\" stroke=\"#1d1a17\" stroke-width=\"0.71\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><polyline points=\"254.06 455.03 272.35 460.79 270.93 464.98 263.09 462.82\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"199.91\" cy=\"477.93\" r=\"3.13\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"289.53\" cy=\"479.92\" r=\"3.13\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle><circle cx=\"296.49\" cy=\"473.71\" r=\"2.44\" fill=\"none\" stroke=\"#1d1a17\" stroke-width=\"1.13\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></circle></g>",
    ], '</g>');
  }

  function melting() {
    const G = 1500;
    // four silos on braced legs, outlets well clear of the collector belt
    const silos = [1236, 1320, 1404, 1488];
    silos.forEach((cx) => {
      legs([cx - 30, cx + 30], 950, G, { braces: false });
      L(cx - 30, 1270, cx + 30, 1440, H); L(cx + 30, 1270, cx - 30, 1440, H);
    });
    silos.forEach((cx) => {
      PL([[cx - 38, 940], [cx - 9, 1010], [cx + 9, 1010], [cx + 38, 940]], S, { fill: true });
      hatch([[cx + 16, 940], [cx + 38, 940], [cx + 9, 1010], [cx + 3, 1010]], 90, 9);
      cyl(cx, 620, 940, 38, { bands: [730, 840] });
      R(cx - 10, 1010, 20, 14, D);
    });
    // collector belt under the outlets, then the incline into the hopper
    legs([1200], 1254, G, { braces: false });
    legs([1572], 1202, G, { braces: false });
    PL([[1190, 1240], [1500, 1240], [1650, 1132]], D);
    PL([[1190, 1254], [1500, 1254], [1650, 1146]], D);
    C(1190, 1247, 9, D); C(1500, 1247, 9, D); C(1650, 1139, 9, D);
    PL([[1622, 1150], [1712, 1150], [1690, 1212], [1644, 1212]], S, { closed: true, fill: true });
    // furnace: burner deck on top, open arched mouth showing the melt
    box(1600, 1226, 360, 274, 80);
    for (let x = 1632; x < 1950; x += 48) C(x, 1258, 9, D);
    L(1600, 1284, 1960, 1284, D);
    [1362, 1394, 1426].forEach((y) => { L(1606, y, 1630, y, H); L(1930, y, 1954, y, H); });
    L(1606, 1484, 1954, 1484, H);
    const ring = [[1634, 1452]].concat(arcPath(1780, 1372, 146, 80, Math.PI, 2 * Math.PI, 32), [[1926, 1452]]);
    PL(ring, D, { fill: true });
    for (let i = 1; i < 12; i++) {
      const a = Math.PI + Math.PI * i / 12;
      L(1780 + Math.cos(a) * 120, 1372 + Math.sin(a) * 56, 1780 + Math.cos(a) * 146, 1372 + Math.sin(a) * 80, H);
    }
    const mouth = [[1660, 1452], [1660, 1372]].concat(arcPath(1780, 1372, 120, 56, Math.PI, 2 * Math.PI, 32), [[1900, 1372], [1900, 1452]]);
    PL(mouth, S, { closed: true, fill: true });
    PL([[1690, 1452], [1690, 1400]].concat(arcPath(1780, 1400, 90, 40, Math.PI, 2 * Math.PI, 24), [[1870, 1400], [1870, 1452]]), H);
    const melt = [];
    for (let x = 1662; x <= 1898; x += 8) melt.push([x, 1412 + Math.sin(x / 13) * 3]);
    PL(melt, D);
    [1424, 1436].forEach((y, i) => L(1680 + i * 16, y, 1880 - i * 16, y, H, '18 14'));
    R(1648, 1452, 264, 14, D);
    ground(1180, 1990, G);
  }

  function floatBath() {
    const G = 1500;
    // canal from the furnace into the bath inlet
    box(1960, 1370, 96, 16, 40);
    // tin bath: long shallow tub, top face left open for the ribbon
    box(2040, 1380, 840, 60, 110, { inner: () => {} });
    [2060, 2460, 2860].forEach((x) => R(x - 8, 1280, 16, 100, D));
    // atmosphere hood
    box(2050, 1250, 820, 30, 110);
    legs(spread(2080, 2840, 5), 1440, G);
    ground(2020, 2900, G);
  }

  /* annealing lehr: open-ended tunnel over a roller bed, the ribbon running
     through it and out both ends, zone fans on the roof, front inspection window */
  function lehr() {
    const G = 1500;
    rollerBed(2896, 3560, 1392, 60);
    extrude(rect(2880, 1375, 680, 6), 50, { shade: false });
    legs(spread(2920, 3540, 5), 1421, G);
    const u = (t, y) => [3490 + 45 * t, y - 27 * t];
    box(3000, 1262, 490, 141, 90, { inner: () => {
      const hole = [u(0.12, 1282), u(0.88, 1282), u(0.88, 1403), u(0.12, 1403)];
      PL(hole, D, { closed: true, fill: true });
      hatch(hole, -45, 7);
      PL([u(0.12, 1375), u(0.88, 1375), u(0.88, 1381), u(0.12, 1381)], H, { closed: true, fill: true });
    } });
    L(3000, 1316, 3490, 1316, H);
    R(3016, 1336, 458, 63, D);
    for (let x = 2913; x < 3556; x += 34) if (x > 3028 && x < 3462) PL(arcPath(x, 1392, 11, 7, Math.PI, 2 * Math.PI, 8), H);
    L(3016, 1375, 3474, 1375, D); L(3016, 1381, 3474, 1381, H);
    [3122, 3245, 3367].forEach((x) => L(x, 1336, x, 1399, D));
    // zone fan units on the roof deck
    [3061, 3184, 3306, 3429].forEach((x) => {
      box(x - 16, 1215, 56, 40, 30);
      const cx = x + 12, cy = 1235;
      C(cx, cy, 16, D);
      [0.4, 1.97, 3.54, 5.11].forEach((a) => L(cx, cy, cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, H));
      C(cx, cy, 3, 0, 'ink');
    });
    ground(2880, 3570, G);
  }

  function cutting() {
    const G = 1640;
    const T = { x: 3500, y: 1500, w: 430, h: 30, d: 140 };
    const ox = T.d * K[0], oy = T.d * K[1];
    legs(spread(3520, 3910, 4), T.y + T.h, G);
    box(T.x, T.y, T.w, T.h, T.d, { inner: () => {
      [3610, 3720, 3830].forEach((x) => L(x, T.y, x + ox, T.y + oy, H, '10 8'));
      L(T.x + ox / 2 + 6, T.y + oy / 2, T.x + T.w + ox / 2 - 6, T.y + oy / 2, H, '10 8');
    } });
    // gantry spanning the table depth
    const fx = 3700, bx = fx + ox, top = 1300;
    R(bx - 10, top + oy, 20, T.y - top, D);
    PL([[fx - 14, top - 14], [bx + 14, top + oy - 14], [bx + 14, top + oy + 12], [fx - 14, top + 12]], S, { closed: true, fill: true });
    box(fx + ox / 2 - 16, top + oy / 2 + 4, 32, 46, 14);
    L(fx + ox / 2, top + oy / 2 + 50, fx + ox / 2, T.y + oy / 2 - 10, D);
    C(fx + ox / 2, T.y + oy / 2 - 5, 6, D);
    box(fx - 11, top, 22, T.y - top, 10);
    ground(3480, 3960, G);
  }

  function surfacePrep() {
    const G = 1950;
    rollerBed(4000, 4490, 1800, 60);
    legs(spread(4020, 4470, 4), 1829, G);
    box(4030, 1610, 22, 179, 0); box(4448, 1610, 22, 179, 0);
    box(4018, 1586, 464, 26, 60);
    [4130, 4250, 4370].forEach((c) => {
      L(c, 1680, c, 1748, D);
      E(c, 1756, 54, 13, S);
      PL(arcPath(c, 1766, 54, 13, 0, Math.PI), D);
      L(c - 54, 1756, c - 54, 1766, D); L(c + 54, 1756, c + 54, 1766, D);
      box(c - 26, 1616, 52, 64, 28);
    });
    ground(3990, 4510, G);
  }

  /* open spray gantry: two posts and a beam over the roller bed, drop rods
     carrying the nozzle manifolds, a middle leg under the bed */
  function gantry(x0, x1, beamY, bedY, G, mans, rods, o) {
    [x0 + 20, x1 - 20].forEach((x, i) => {
      R(x - 9, beamY + 26, 18, G - beamY - 33, D);
      R(x - 26, G - 7, 52, 7, D);
      const s = i ? -1 : 1;
      L(x + 9 * s, beamY + 70, x + 9 * s + 44 * s, beamY + 26, D);
    });
    box(x0 - 4, beamY, x1 - x0 + 8, 26, 50);
    rods.forEach((x) => L(x, beamY + 26, x, mans[0][2] - 7, D));
    mans.forEach(([a, b, y]) => manifold(a, b, y, bedY - 14));
    if (!o || o.bed !== false) { rollerBed(x0, x1, bedY, 60); legs([(x0 + x1) / 2], bedY + 29, G); }
  }

  /* light portal frame (two posts and a beam) for the rinse and air-knife stations */
  function portal(x0, x1, beamY, G) {
    [x0 + 12, x1 - 12].forEach((x) => { R(x - 7, beamY + 20, 14, G - beamY - 27, D); R(x - 20, G - 7, 40, 7, D); });
    box(x0, beamY, x1 - x0, 20, 30);
  }

  function silver() {
    const G = 1590;
    gantry(4530, 4950, 1180, 1440, G, [[4570, 4910, 1330]], [4600, 4880]);
    ground(4520, 4955, G);
  }

  /* one long spray line beside silver: water rinse, copper gantry, final rinse
     and an air knife, all over a single roller bed */
  function copper() {
    const G = 1950;
    portal(5058, 5182, 1630, G);
    L(5120, 1650, 5120, 1713, D);
    manifold(5070, 5170, 1720, 1786);
    gantry(5200, 5520, 1540, 1800, G, [[5236, 5352, 1690], [5368, 5484, 1690]], [5294, 5426], { bed: false });
    portal(5536, 5754, 1630, G);
    L(5608, 1650, 5608, 1713, D); L(5706, 1650, 5706, 1705, D);
    manifold(5556, 5660, 1720, 1786);
    extrude([[5684, 1705], [5730, 1705], [5716, 1758], [5698, 1758]], 20);
    [5696, 5708, 5720].forEach((x) => L(x, 1766, x - 26, 1786, H, '3 6'));
    rollerBed(5030, 5755, 1800, 60);
    legs([5090, 5390, 5690], 1829, G);
    ground(5030, 5760, G);
  }

  /* two curtain coaters with an open IR drying tunnel between them; the glass
     rides one roller bed through coat 1, the dryer and coat 2 */
  function paint() {
    const G = 1590;
    // supply line from the tank, teed to both curtain heads (bed and heads occlude it)
    PL([[5354, 1514], [5354, 1165], [5246, 1165], [5246, 1206]], D);
    PL([[5366, 1514], [5366, 1165], [5654, 1165], [5654, 1206]], D);
    PL([[5234, 1206], [5234, 1153], [5666, 1153], [5666, 1206]], D);
    cyl(5360, 1514, 1580, 40, { gap: 8 });
    rollerBed(5150, 5755, 1440, 50);
    legs([5180, 5470, 5735], 1469, G);
    // curtain heads, coat 1 and coat 2
    [5163, 5583].forEach((x) => {
      extrude([[x, 1210], [x + 154, 1210], [x + 138, 1280], [x + 16, 1280]], 60);
      L(x + 22, 1286, x + 22, 1418, H, '6 8'); L(x + 132, 1286, x + 132, 1418, H, '6 8');
    });
    // IR dryer: open-ended tunnel, heater tubes under a reflector, glass passing through
    const u = (t, y) => [5568 + 20 * t, y - 12 * t];
    box(5392, 1290, 176, 158, 40, { inner: () => {
      const hole = [u(0.15, 1306), u(0.85, 1306), u(0.85, 1440), u(0.15, 1440)];
      PL(hole, D, { closed: true, fill: true });
      hatch(hole, -45, 7);
      PL([u(0.15, 1421), u(0.85, 1421), u(0.85, 1429), u(0.15, 1429)], H, { closed: true, fill: true });
    } });
    R(5404, 1304, 152, 136, D);
    L(5404, 1358, 5556, 1358, H);
    [1316, 1330, 1344].forEach((y) => { R(5414, y, 132, 7, H); C(5414, y + 3.5, 3.5, H); C(5546, y + 3.5, 3.5, H); });
    for (let x = 5167; x < 5776; x += 34) if (x > 5414 && x < 5546) PL(arcPath(x, 1440, 11, 7, Math.PI, 2 * Math.PI, 8), H);
    L(5404, 1421, 5556, 1421, D); L(5404, 1429, 5556, 1429, H);
    ground(5140, 5760, G);
  }

  /* royal mirror frame beside paint, absolute coords: the finished product */
  const MIR = { cx: 4865, cy: 1735, k: 0.66 }; // k: frame drawn at 400 mm tall, scaled so the glass is 1 ft (305 mm)
  function mirrorFrame() {
    const { cx, cy } = MIR;
    E(cx, cy, 160, 200, S);
    // shaded crescent on the right between the outer edge and the ring
    hatch(arcPath(cx, cy, 159, 199, -1.1, 1.1, 16).concat(arcPath(cx, cy, 147, 187, 1.1, -1.1, 16)), 45, 9);
    E(cx, cy, 146, 186, D, false);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * 2 * Math.PI; C(cx + 153 * Math.cos(a), cy + 193 * Math.sin(a), 3.2, 0, 'ink'); }
    E(cx, cy, 132, 172, D, false);
    E(cx, cy, 124, 164, H, false);
    // reflection streaks across the glass, clipped analytically to the glass ellipse
    const a = -50 * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
    [[-62, -40, 1], [-40, -20, 0.55], [30, 40, 0.4]].forEach(([ox, oy, k]) => {
      const px = ox / 124, py = oy / 164, ux = dx / 124, uy = dy / 164;
      const A = ux * ux + uy * uy, B = 2 * (px * ux + py * uy), Cc = px * px + py * py - 1, disc = B * B - 4 * A * Cc;
      if (disc <= 0) return;
      const r = Math.sqrt(disc), t0 = (-B - r) / (2 * A), t1 = (-B + r) / (2 * A), m = (t0 + t1) / 2, h = (t1 - t0) / 2 * k * 0.8;
      L(cx + ox + dx * (m - h), cy + oy + dy * (m - h), cx + ox + dx * (m + h), cy + oy + dy * (m + h), H);
    });
    // side C-scrolls with curled ends
    [-1, 1].forEach((sg) => {
      const x = cx + sg * 160;
      PL(arcPath(x, cy, 22, 44, sg < 0 ? Math.PI / 2 : -Math.PI / 2, sg < 0 ? 1.5 * Math.PI : Math.PI / 2, 16), D, { fill: true });
      [-1, 1].forEach((v) => PL(arcPath(x + sg * 6, cy + v * 50, 8, 8, 0, 1.6 * Math.PI * v, 12), D));
    });
    // shell crest with flutes and a finial
    const sh = arcPath(cx, 1547, 50, 34, Math.PI, 2 * Math.PI, 20);
    PL(sh, D, { closed: true, fill: true });
    for (let i = 1; i < 7; i++) { const t = Math.PI + (i / 7) * Math.PI; L(cx, 1547, cx + 50 * Math.cos(t), 1547 + 34 * Math.sin(t), H); }
    [-1, 1].forEach((sg) => PL(arcPath(cx + sg * 62, 1547, 12, 10, sg < 0 ? 0 : Math.PI, sg < 0 ? -1.7 * Math.PI : 2.7 * Math.PI, 14), D));
    C(cx, 1504, 6, D);
    // acanthus drop at the foot
    PL([[cx - 36, 1928], [cx - 18, 1946], [cx, 1958], [cx + 18, 1946], [cx + 36, 1928], [cx, 1938]], D, { closed: true, fill: true });
    L(cx, 1938, cx, 1956, H);
    [-1, 1].forEach((sg) => PL(arcPath(cx + sg * 44, 1930, 8, 8, sg < 0 ? 0 : Math.PI, sg < 0 ? -1.6 * Math.PI : 2.6 * Math.PI, 12), D));
  }

  /* material flow between stations, absolute mm, cubic Bezier control points,
     written in station-local coords through at(). Drawn segments are printed
     as a fine dashed guide; all are exported for the projection. */
  const FLOW = {
    A: { p: [at('01', 1065, 1285), at('01', 1090, 1000), at('02', 1110, 662), at('02', 1195, 662)], drawn: true },
    canal: { p: [at('03a', 1960, 1378), at('03a', 1990, 1378), at('03a', 2020, 1378), at('03a', 2050, 1378)], drawn: false },
    B: { p: [at('03b', 3570, 1378), at('03b', 3650, 1378), at('03c', 3480, 1460), at('03c', 3525, 1496)], drawn: true },
    C: { p: [at('03c', 3932, 1498), at('03c', 3965, 1496), at('04', 3980, 1802), at('04', 4010, 1800)], drawn: false },
    D: { p: [at('04', 4500, 1790), at('04', 4550, 1700), at('05', 4520, 1470), at('05', 4545, 1432)], drawn: true },
    E: { p: [at('05', 4930, 1440), at('05', 4945, 1440), at('06', 5035, 1800), at('06', 5050, 1800)], drawn: false },
    // long line exit loops down the right edge into paint, which runs right to left
    F: { p: [at('06', 5755, 1792), at('06', 5788, 1920), at('07', 5815, 1340), at('07', 5760, 1430)], drawn: true },
    // finished mirror leaves paint at its left end and arrives at the frame
    G: { p: [at('07', 5145, 1432), at('07', 5105, 1440), at('07', 5090, 1385), at('07', 5062, 1375)], drawn: true },
  };
  function flowGuides() {
    Object.values(FLOW).forEach(({ p, drawn }) => {
      if (!drawn) return;
      path(`M${p[0]}C${p[1]} ${p[2]} ${p[3]}`.replace(/,/g, ' '), H, '14 12');
      const [x, y] = p[3], a = Math.atan2(y - p[2][1], x - p[2][0]), s = 16, w = 0.5;
      PL([[x - s * Math.cos(a - w), y - s * Math.sin(a - w)], [x, y], [x - s * Math.cos(a + w), y - s * Math.sin(a + w)]], H);
    });
  }

  /* ---------- static print layer: title, intro column, touch-point captions (outside #art) ---------- */
  const TOUCH = [
    { id: '01', x: 450, a: 'Mining' }, { id: '02', x: 1200, a: 'Batching, melting' }, { id: '03', x: 2150, a: 'Glass making' },
    { id: '04', x: 3928, a: 'Surface prep' }, { id: '05', x: 4452, a: 'Silvering' }, { id: '06', x: 4869, a: 'Copper coating' }, { id: '07', x: 5486, a: 'Paint coating' },
  ];
  const SHIFT = 85; // art and fx sit this many mm higher so the touch discs clear the graphics
  const TY = 3048 - 3.5 * 304.8;
  function printLayer() {
    const SER = "'Iowan Old Style', 'Palatino Linotype', Georgia, serif", MO = "Menlo, 'SF Mono', monospace";
    let s = '<g id="intro">';
    s += `<text x="3048" y="318" text-anchor="middle" font-family="${SER}" font-style="italic" fill="#2b2a28"><tspan font-size="120" font-weight="400">From </tspan><tspan font-size="250" font-weight="800" fill="#c9993f">Sand</tspan><tspan font-size="120" font-weight="400"> to </tspan><tspan font-size="250" font-weight="800" fill="#b4532a">Shine</tspan></text>`;
    s += `<line x1="2193" y1="352" x2="3903" y2="352" stroke="#2b2a28" stroke-width="3"/>`;
    s += `<text x="3048" y="410" text-anchor="middle" font-family="${MO}" font-size="38" letter-spacing="3" fill="#6b645a">AN INTERACTIVE WALL: FOLLOW ONE GRAIN OF SAND TO A FINISHED MIRROR</text>`;
    const para = ['Every mirror begins as', 'a handful of sand. Follow', 'it from quarry to frame', 'as heat, tin, silver and', 'copper turn each grain', 'into a reflection of you.'];
    s += `<text x="44" y="760" font-family="${MO}" font-size="16" font-weight="700" letter-spacing="3" fill="#b4532a">ABOUT THIS WALL</text>`;
    s += `<line x1="44" y1="778" x2="130" y2="778" stroke="#b4532a" stroke-width="3"/>`;
    para.forEach((l, i) => { s += `<text x="44" y="${822 + i * 32}" font-family="${SER}" font-style="italic" font-size="23" fill="#2b2a28">${l}</text>`; });
    s += `<text x="44" y="1100" font-family="${MO}" font-size="16" font-weight="700" letter-spacing="3" fill="#b4532a">JOIN IN</text>`;
    s += `<line x1="44" y1="1118" x2="130" y2="1118" stroke="#b4532a" stroke-width="3"/>`;
    ['Tap any glowing disc', 'and watch it unfold.'].forEach((l, i) => { s += `<text x="44" y="${1160 + i * 32}" font-family="${SER}" font-weight="700" font-size="23" fill="#2b2a28">${l}</text>`; });
    TOUCH.forEach((k) => {
      s += `<text x="${k.x + 88}" y="${TY - 10}" font-family="${MO}" font-size="21" font-weight="700" letter-spacing="2" fill="#b4532a">TAP TO EXPLORE</text>`;
      s += `<text x="${k.x + 88}" y="${TY + 34}" font-family="${SER}" font-style="italic" font-weight="700" font-size="42" fill="#2b2a28">${k.a}</text>`;
    });
    return s + '</g>';
  }

  /* ---------- registration marks (print frame, mm, NOT shifted) ----------
     Printed crosshair + ring + centre dot, used to hand-align the projection (align.html).
     g = global set (needed, 8), s = per-step set under each station (optional touch-up). */
  const REG = [
    { id: 'G1', x: 150, y: 150 }, { id: 'G2', x: 5946, y: 150 },
    { id: 'G3', x: 150, y: 1500 }, { id: 'G4', x: 5946, y: 1500 },
    { id: 'G5', x: 150, y: 2898 }, { id: 'G6', x: 3048, y: 2898 }, { id: 'G7', x: 5946, y: 2898 },
    { id: 'G8', x: 3048, y: 2500 },
  ].concat(TOUCH.map((k, i) => ({ id: 'S' + (i + 1), x: k.x, y: 2250 })));
  function regLayer() {
    const C = '#2b2a28', MO = "Menlo, 'SF Mono', monospace";
    let s = '<g id="reg">';
    REG.forEach((m) => {
      s += `<g id="reg-${m.id}"><circle cx="${m.x}" cy="${m.y}" r="9" fill="none" stroke="${C}" stroke-width="1.6"/>` +
        `<path d="M${m.x - 16} ${m.y}H${m.x - 4}M${m.x + 4} ${m.y}H${m.x + 16}M${m.x} ${m.y - 16}V${m.y - 4}M${m.x} ${m.y + 4}V${m.y + 16}" stroke="${C}" stroke-width="1.6" fill="none"/>` +
        `<circle cx="${m.x}" cy="${m.y}" r="1.4" fill="${C}"/>` +
        `<text x="${m.x + 22}" y="${m.y + 5}" font-family="${MO}" font-size="14" fill="${C}">${m.id}</text></g>`;
    });
    return s + '</g>';
  }

  function build() {
    out = [];
    group('step-01-mining', mining);
    group('step-02-melting', melting);
    group('step-03a-float', floatBath);
    group('step-03b-anneal', lehr);
    group('step-03c-cut', cutting);
    group('step-04-surface', surfacePrep);
    group('step-05-silver', silver);
    group('step-06-copper', copper);
    group('step-07-paint', paint);
    group('mirror-frame', () => { out.push(`<g transform="translate(${MIR.cx} ${MIR.cy}) scale(${MIR.k}) translate(${-MIR.cx} ${-MIR.cy})">`); mirrorFrame(); out.push('</g>'); });
    group('flow', flowGuides);
    return `<g id="art"><g transform="translate(0 ${-SHIFT})">${out.join('')}</g></g>` + printLayer() + regLayer();
  }

  window.WALL = { FT, WALL, BAND, INK, BG, LAYOUT, FLOW, MIR, TOUCH, SHIFT, REG, build };
})();
