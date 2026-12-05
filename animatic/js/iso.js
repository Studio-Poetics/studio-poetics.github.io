/* Isometric helpers and the coating-line factory for the isometric versions of scenes 04 to 07.
 * World axes: x along the belt, y across it (towards the viewer's left), z up. Viewer sits at +x +y +z. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C;
  const OX = 470, OY = 280, K = 1.1, CX = 0.866 * K, SYK = 0.5 * K;
  const P = (x, y, z) => [OX + (x - y) * CX, OY + (x + y) * SYK - z * K];
  const I = (SM.iso = { P, W: 240, BL: 900, ZG: -70, GH: 190, SZ: 17, LEN: 221, Y0: 12, Y1: 228 });
  const { W, BL, ZG, GH, SZ, LEN, Y0, Y1 } = I;

  const D = (a) => 'M' + a.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
  const F = (x0, y0, z0, x1, y1, z1) => ({
    t: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
    f: [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)],
    r: [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)],
  });
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(Math.min(255, c * f)).toString(16).padStart(2, '0')).join('');
  };
  const ring = (cx, cy, cz, r, plane, n) => {
    const a = []; n = n || 28;
    for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2, c = Math.cos(q) * r, s = Math.sin(q) * r; a.push(plane === 'xz' ? P(cx + c, cy, cz + s) : P(cx + c, cy + s, cz)); }
    return a;
  };
  Object.assign(I, { D, F, shade, ring });

  /* pencil box: three visible faces, painted back to front */
  I.box = function (g, b, o) {
    o = o || {}; const f = F(...b);
    ['r', 'f', 't'].forEach((k) => SM.poly(g, f[k], { closed: true, fill: o.fill || true, w: o.w || 2.4, ghost: o.ghost !== false }));
  };

  /* floor, legs, rails and rollers. returns roller x list. Pass the pencil groups. */
  I.lineIdle = function (g) {
    const fl = [P(-70, -70, ZG), P(BL + 70, -70, ZG), P(BL + 70, W + 70, ZG), P(-70, W + 70, ZG)];
    SM.poly(g, fl, { closed: true, fill: true, w: 2.6 });
    SM.stipple(g, fl, 320, { op: 0.4 });
    const legs = [30, 300, 580, 860];
    legs.forEach((x) => SM.line(g, ...P(x, -16, -16), ...P(x, -16, ZG), { w: 2.4 }));
    I.box(g, [-10, -22, -16, BL + 10, -10, 6]);
    const xs = []; for (let x = 10; x <= BL - 6; x += 34) xs.push(x);
    xs.forEach((x) => SM.line(g, ...P(x, -10, 0), ...P(x, W + 26, 0), { w: 2, ghost: false }));
    I.box(g, [-10, W + 10, -16, BL + 10, W + 22, 6]);
    legs.forEach((x) => SM.line(g, ...P(x, W + 16, -16), ...P(x, W + 16, ZG), { w: 2.4 }));
    xs.forEach((x) => SM.poly(g, ring(x, W + 26, 0, 9, 'xz', 16), { closed: true, fill: true, w: 2, ghost: false }));
    return xs;
  };
  /* roller end discs with a spoke; rotation angle in radians */
  I.rollSpokes = function (fx, xs) {
    const p = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2, 'stroke-linecap': 'round' }, fx);
    return (th) => {
      let d = '';
      xs.forEach((x) => { for (let k = 0; k < 3; k++) { const a = th + k * 2.094, c = P(x, W + 26, 0), e = P(x + Math.cos(a) * 8, W + 26, Math.sin(a) * 8); d += `M${c[0].toFixed(1)} ${c[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; } });
      p.setAttribute('d', d);
    };
  };

  /* glass sheet with stacked coat layers. set(l, [{cx, col}]) */
  I.sheet = function (fx, nLayers) {
    const mk = (fill, w) => el('path', { fill, stroke: 'var(--ink)', 'stroke-width': w, 'stroke-linejoin': 'round' }, fx);
    const body = { r: mk(shade(C.GLASS, 0.78), 2.4), f: mk(shade(C.GLASS, 0.92), 2.4), t: mk('#d6e8ea', 2.4) };
    const layers = []; for (let k = 0; k < nLayers; k++) layers.push({ r: mk('none', 1.2), f: mk('none', 1.2), t: mk('none', 1.2) });
    const gl = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.75 }, fx);
    return {
      set(l, cs) {
        const f = F(l, Y0, 9, l + LEN, Y1, SZ);
        for (const k in body) body[k].setAttribute('d', D(f[k]));
        layers.forEach((L, k) => {
          const c = cs[k], a = c ? Math.max(l, c.cx) : 0, b = l + LEN;
          if (!c || b - a < 0.5) { for (const q in L) L[q].setAttribute('d', ''); return; }
          const g = F(a, Y0, 9, b, Y1, SZ + 1.4 * (k + 1)), sh = { t: 1, f: 0.88, r: 0.74 };
          for (const q in L) { L[q].setAttribute('d', D(g[q])); L[q].setAttribute('fill', shade(c.col, sh[q])); }
        });
        const a1 = P(l + 36, 70, SZ), a2 = P(l + 66, 70, SZ), b1 = P(l + 110, 70, SZ), b2 = P(l + 132, 70, SZ);
        gl.setAttribute('d', `M${a1[0].toFixed(1)} ${a1[1].toFixed(1)}L${a2[0].toFixed(1)} ${a2[1].toFixed(1)}M${b1[0].toFixed(1)} ${b1[1].toFixed(1)}L${b2[0].toFixed(1)} ${b2[1].toFixed(1)}`);
      },
    };
  };

  /* fan spray in the plane x = nx, from the nozzle tip down to the sheet. returns update(t, on) */
  I.spray = function (fx, nx, color, seed, n, z0) {
    z0 = z0 || 62;
    const A = [nx, W / 2, z0];
    const cone = el('path', { d: D([P(...A), P(nx, Y0, SZ + 2), P(nx, Y1, SZ + 2)]), fill: color, opacity: 0 }, fx);
    const d = el('path', { fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }, fx);
    const f = SM.dropField(seed, n || 14);
    return function (t, on) {
      cone.setAttribute('opacity', (0.24 * on).toFixed(3));
      let s = '';
      if (on > 0.02) f.forEach((q) => {
        const p = (t * q.v * 0.9 + q.p) % 1, by = lerp(Y0, Y1, q.u), p2 = Math.min(1, p + q.l * on / 90);
        const a = P(nx, lerp(W / 2, by, p), lerp(z0, SZ + 2, p)), b = P(nx, lerp(W / 2, by, p2), lerp(z0, SZ + 2, p2));
        s += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
      });
      d.setAttribute('d', s); d.setAttribute('opacity', on);
    };
  };

  /* back post and arm (pencil, behind the sheet) */
  I.gantryIdle = function (g, nx) {
    SM.line(g, ...P(nx, -16, -16), ...P(nx, -16, GH), { w: 3 });
    SM.line(g, ...P(nx, -16, GH), ...P(nx, W / 2, GH), { w: 3.4 });
    SM.line(g, ...P(nx, -16, GH - 50), ...P(nx, -16 + 40, GH), { w: 2, ghost: false });
  };
  /* nozzle that hangs in front of the sheet. ghost=true for the pencil copy, false for the opaque fx copy */
  I.nozzle = function (g, nx, ghost) {
    const o = { w: 2.6, ghost };
    SM.line(g, ...P(nx, W / 2, GH), ...P(nx, W / 2, 112), o);
    I.box(g, [nx - 12, W / 2 - 12, 78, nx + 12, W / 2 + 12, 112], o);
    I.box(g, [nx - 5, W / 2 - 5, 62, nx + 5, W / 2 + 5, 78], o);
  };
  /* paint curtain head across the belt */
  I.head = function (g, nx, ghost) {
    const o = { w: 2.6, ghost };
    SM.line(g, ...P(nx, W + 24, -16), ...P(nx, W + 24, 112), o);
    I.box(g, [nx - 14, -24, 108, nx + 14, W + 28, 128], o);
  };
  I.label = function (g, nx, s, up) {
    const p = P(nx, -16, GH);
    SM.text(g, p[0], p[1] - 28 - (up || 0), s, { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 3 });
  };

  /* coating line factory for 05i to 07i. cfg as SM.coatScene, with nx in belt units */
  I.coatScene = function (cfg) {
    const L0 = 0, L1 = 663, nx0 = cfg.coats[0].nx;
    SM.defineScene(cfg.id, function (svg) {
      const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
      SM.seed(cfg.seed);
      const xs = I.lineIdle(idle);
      I.box(idle, [L1, Y0, 9, L1 + LEN, Y1, SZ], { w: 2.2, ghost: false, fill: 'none' });
      cfg.coats.forEach((c) => { I.gantryIdle(idle, c.nx); I.label(idle, c.nx, c.label, c.up); (c.paint ? I.head : I.nozzle)(idle, c.nx, true); });
      const tp = P(nx0, W + 30, 30);
      const ch = SM.chrome(idle, fx, { step: cfg.step, title: cfg.title, sample: cfg.sample, tag: cfg.tag, copy: cfg.copy, dur: cfg.dur,
        path: `M230 1056 C 300 900, ${Math.round(tp[0] - 260)} 800, ${Math.round(tp[0])} ${Math.round(tp[1])}`, targets: [[...P(nx0, W / 2, SZ), 150, 70]] });
      const spokes = I.rollSpokes(fx, xs);
      const sheet = I.sheet(fx, cfg.pre.length + cfg.coats.length);
      const sys = cfg.coats.map((c, i) => {
        if (!c.paint) return { spray: I.spray(fx, c.nx, c.col, c.nx, 14) };
        const cur = el('path', { fill: c.col, opacity: 0 }, fx), st = el('path', { fill: 'none', stroke: shade(c.col, 0.7), 'stroke-width': 2, 'stroke-dasharray': '16 10', opacity: 0 }, fx);
        return { cur, st };
      });
      cfg.coats.forEach((c) => { (c.paint ? I.head : I.nozzle)(fx, c.nx, false); });
      const extra = cfg.extra ? cfg.extra(idle, fx) : null;
      const run0 = 1.0, run1 = cfg.dur - 2.2;
      function render(t) {
        const fade = ch.update(t);
        const m = E.inOut(seg(t, run0, run1)), l = lerp(L0, L1, m);
        const cs = cfg.pre.map((col) => ({ cx: -1e9, col }));
        cfg.coats.forEach((c) => cs.push({ cx: c.nx, col: c.col }));
        sheet.set(l, cs);
        spokes(-(l - L0) / 9);
        cfg.coats.forEach((c, i) => {
          const near = l + LEN > c.nx - 20 && l < c.nx + 10 ? 1 : 0, on = near * E.out(seg(t, 0.8, 1.6)) * (m > 0 && m < 1 ? 1 : 0);
          const s = sys[i];
          if (s.spray) s.spray(t, on);
          else {
            const zb = lerp(112, SZ + 2, on), q = [P(c.nx, Y0 - 6, 112), P(c.nx, Y1 + 6, 112), P(c.nx, Y1 + 6, zb), P(c.nx, Y0 - 6, zb)];
            s.cur.setAttribute('d', D(q)); s.cur.setAttribute('opacity', (0.85 * on).toFixed(3));
            let d = ''; for (let k = 0; k < 9; k++) { const y = lerp(Y0, Y1, k / 8), a = P(c.nx, y, 112), b = P(c.nx, y, zb); d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
            s.st.setAttribute('d', d); s.st.setAttribute('stroke-dashoffset', (-t * 60).toFixed(1)); s.st.setAttribute('opacity', 0.5 * on);
          }
        });
        if (extra) extra(t, fade, l);
      }
      return { title: cfg.id + '  ' + cfg.title + ' (isometric)', duration: cfg.dur, render };
    });
  };
})();
