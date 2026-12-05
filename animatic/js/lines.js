/* Shared helpers for the side-view sheet-line scenes (04 to 07). */
(function () {
  const SM = window.SM, el = SM.el, C = SM.C;
  SM.ground = function (g, y) {
    const P = [[0, y], [1950, y], [1950, 1200], [0, 1200]];
    SM.poly(g, P, { closed: true, fill: true, w: 2.8, ghost: true });
    SM.stipple(g, P, 380, { op: 0.45 });
  };
  /* line weights for the vinyl print: silhouette, interior detail, hatch */
  const WS = 3.2, WD = 2.0, WH = 1.0;
  SM.LW = { S: WS, D: WD, H: WH };
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  /* hatched section (cut steel / concrete) */
  SM.cutWall = function (g, x0, y0, x1, y1, o) {
    o = o || {};
    SM.poly(g, box(x0, y0, x1, y1), { closed: true, fill: true, w: o.w || WS, ghost: false });
    SM.hatch(g, box(x0, y0, x1, y1), o.ang || 45, o.gap || 9, { w: WH, op: 0.7, inset: 1 });
  };
  /* straight pipe as a double line with paper inside */
  SM.pipeV = function (g, x, y0, y1, r) { r = r || 5; el('rect', { x: x - r, y: Math.min(y0, y1), width: 2 * r, height: Math.abs(y1 - y0), fill: 'var(--paper)' }, g); SM.line(g, x - r, y0, x - r, y1, { w: WD, ghost: false }); SM.line(g, x + r, y0, x + r, y1, { w: WD, ghost: false }); };
  SM.pipeH = function (g, x0, x1, y, r) { r = r || 5; el('rect', { x: Math.min(x0, x1), y: y - r, width: Math.abs(x1 - x0), height: 2 * r, fill: 'var(--paper)' }, g); SM.line(g, x0, y - r, x1, y - r, { w: WD, ghost: false }); SM.line(g, x0, y + r, x1, y + r, { w: WD, ghost: false }); };
  /* gate valve on a vertical pipe with a handwheel */
  SM.valveV = function (g, x, y) {
    SM.poly(g, [[x - 11, y - 11], [x + 11, y - 11], [x - 11, y + 11], [x + 11, y + 11]], { closed: true, fill: true, w: WD, ghost: false });
    SM.line(g, x + 11, y, x + 26, y, { w: WD, ghost: false }); SM.line(g, x + 26, y - 9, x + 26, y + 9, { w: WS, ghost: false });
  };
  SM.gauge = function (g, x, y, dir) {
    dir = dir || -1;
    SM.line(g, x, y, x + dir * 16, y, { w: WD, ghost: false });
    SM.circle(g, x + dir * 28, y, 12, { fill: true, w: WD, ghost: false });
    SM.line(g, x + dir * 28, y, x + dir * 28 + 6, y - 7, { w: WH * 1.4, ghost: false });
  };

  /* roller conveyor: rollers (centre y = cy, 64 apart), channel side rail, bearing blocks,
   * legs with foot plates, stretcher, knee braces and a drive motor + gearbox. returns x list */
  SM.railIdle = function (g, x0, x1, cy, gy) {
    const xs = []; for (let x = x0; x <= x1; x += 64) xs.push(x);
    const r0 = cy + 22, r1 = cy + 46, legs = [];
    for (let x = x0 + 40; x < x1; x += 330) legs.push(x);
    /* legs, braces and stretcher sit behind the rail */
    const sy = gy - 52;
    SM.line(g, legs[0] + 18, sy, legs[Math.min(4, legs.length - 1)], sy, { w: WD });
    SM.line(g, legs[0] + 18, sy + 10, legs[Math.min(4, legs.length - 1)], sy + 10, { w: WH * 1.4, ghost: false });
    legs.forEach((x) => {
      SM.poly(g, box(x, r1, x + 18, gy - 10), { closed: true, fill: true, w: WS, ghost: false });
      SM.line(g, x + 9, r1 + 8, x + 9, gy - 18, { w: WH, ghost: false, op: 0.6 });
      SM.poly(g, box(x - 10, gy - 10, x + 28, gy), { closed: true, fill: true, w: WD, ghost: false });
      [-1, 1].forEach((d) => { const a = d < 0 ? x : x + 18; SM.line(g, a, r1 + 52, a + d * 46, r1, { w: WD, ghost: false }); });
    });
    /* drive: motor with cooling fins, gearbox, plinth and a belt up to the roller above the pulley */
    const mx = 1560, px = 1720;
    if (x1 >= px + 64) {
      SM.cutWall(g, mx - 14, gy - 22, px + 46, gy, { gap: 10 });
      SM.rrect(g, mx, gy - 84, 130, 62, 8, { fill: true, w: WS });
      for (let k = 1; k < 9; k++) SM.line(g, mx + k * 14, gy - 80, mx + k * 14, gy - 26, { w: WH, ghost: false });
      SM.poly(g, box(mx - 14, gy - 70, mx, gy - 36), { closed: true, fill: true, w: WD, ghost: false });
      SM.poly(g, box(mx + 130, gy - 96, px + 32, gy - 22), { closed: true, fill: true, w: WS, ghost: false });
      SM.line(g, mx + 130, gy - 60, px + 32, gy - 60, { w: WH * 1.4, ghost: false });
      SM.line(g, px - 12, gy - 96, px - 12, gy - 112, { w: WD, ghost: false }); SM.line(g, px + 12, gy - 96, px + 12, gy - 112, { w: WD, ghost: false });
      SM.circle(g, px, gy - 118, 14, { fill: true, w: WD, ghost: false });
      SM.line(g, px - 14, gy - 118, px - 15, cy, { w: WD, ghost: false }); SM.line(g, px + 14, gy - 118, px + 15, cy, { w: WD, ghost: false });
    }
    /* channel rail with flange line, bolts and a bearing block under every roller */
    SM.poly(g, box(x0 - 34, r0, x1 + 34, r1), { closed: true, fill: true, w: WS, ghost: false });
    SM.line(g, x0 - 34, r0 + 7, x1 + 34, r0 + 7, { w: WH * 1.4, ghost: false });
    SM.line(g, x0 - 34, r1 - 7, x1 + 34, r1 - 7, { w: WH * 1.4, ghost: false });
    xs.forEach((x) => {
      SM.poly(g, box(x - 9, cy + 10, x + 9, r0), { closed: true, fill: true, w: WD, ghost: false });
      el('circle', { cx: x, cy: (r0 + r1) / 2, r: 2.6, class: 'ink', 'stroke-width': WH, fill: 'var(--ink)' }, g);
    });
    SM.rollerSet(g, xs, cy, 16);
    return xs;
  };

  /* cutaway spray booth over nozzles xs (tips at y 700). o: {manifold, flaps} */
  SM.booth = function (g, xs, cy, o) {
    o = o || {};
    const a = Math.min(...xs) - 130, b = Math.max(...xs) + 130, top = 486, bot = 750;
    /* frame posts down to the conveyor rail */
    [a - 40, b + 26].forEach((x) => { SM.poly(g, box(x, top - 6, x + 14, cy + 22), { closed: true, fill: true, w: WD, ghost: false }); });
    SM.cutWall(g, a - 46, top - 14, b + 46, top);
    SM.cutWall(g, a - 14, top, a, bot); SM.cutWall(g, b, top, b + 14, bot);
    /* rubber entry flaps */
    [a - 7, b + 7].forEach((x) => { for (let k = 0; k < 3; k++) SM.line(g, x - 5 + k * 5, bot + 2, x - 5 + k * 5, bot + 30, { w: WH * 1.4, ghost: false, op: 0.8 }); });
    /* exhaust duct */
    const ex = b - 46;
    SM.poly(g, box(ex - 20, top - 58, ex + 20, top - 14), { closed: true, fill: true, w: WD, ghost: false });
    SM.poly(g, box(ex - 30, top - 70, ex + 30, top - 58), { closed: true, fill: true, w: WD, ghost: false });
    for (let k = 0; k < 3; k++) SM.line(g, ex - 14, top - 50 + k * 10, ex + 14, top - 50 + k * 10, { w: WH, ghost: false });
    const drop = (x, y0) => {
      SM.pipeV(g, x, y0, 676, 5);
      SM.poly(g, box(x - 11, 670, x + 11, 684), { closed: true, fill: true, w: WD, ghost: false });
      SM.line(g, x - 4, 670, x - 4, 684, { w: WH, ghost: false }); SM.line(g, x + 4, 670, x + 4, 684, { w: WH, ghost: false });
      SM.poly(g, [[x - 13, 684], [x + 13, 684], [x + 6, 700], [x - 6, 700]], { closed: true, fill: true, w: WD, ghost: false });
    };
    if (o.manifold) {
      const fx0 = a + 44;
      SM.pipeH(g, a + 30, b - 30, 598, 7);
      [a + 30, b - 30].forEach((x) => SM.poly(g, box(x - 4, 588, x + 4, 608), { closed: true, fill: true, w: WD, ghost: false }));
      xs.forEach((x) => drop(x, 605));
      SM.pipeV(g, fx0, 420, 591, 6); SM.pipeH(g, fx0 - 6, fx0 + 46, 420, 6);
      SM.valveV(g, fx0, 452); SM.gauge(g, fx0, 540, 1);
    } else {
      xs.forEach((x) => {
        drop(x, 420); SM.pipeH(g, x - 5, x + 40, 420, 5);
        SM.valveV(g, x, 452); SM.gauge(g, x, 560, -1);
      });
    }
    return { a, b };
  };

  /* curtain coater over x = nx: beam, hopper with paint level, slot lip at y 520-536, feed
   * pipe on side `side` (1 right, -1 left), catch trough under the rail with a drain pump */
  SM.curtainIdle = function (g, nx, cy, gy, side) {
    side = side || 1;
    SM.cutWall(g, nx - 150, 430, nx + 150, 444);
    [-100, 100].forEach((d) => { SM.line(g, nx + d - 4, 444, nx + d - 4, 462, { w: WD, ghost: false }); SM.line(g, nx + d + 4, 444, nx + d + 4, 462, { w: WD, ghost: false }); });
    const hop = [[nx - 112, 460], [nx + 112, 460], [nx + 90, 520], [nx - 90, 520]];
    SM.poly(g, hop, { closed: true, fill: true, w: WS });
    SM.line(g, nx - 105, 479, nx + 105, 479, { w: WD, ghost: false, dash: '10 7' });
    SM.hatch(g, [[nx - 104, 483], [nx + 104, 483], [nx + 90, 518], [nx - 90, 518]], -30, 10, { w: WH, op: 0.6 });
    SM.poly(g, [[nx - 90, 520], [nx + 90, 520], [nx + 90, 536], [nx - 90, 536]], { closed: true, fill: true, w: WD, ghost: false });
    for (let k = -2; k <= 2; k++) el('circle', { cx: nx + k * 36, cy: 528, r: 2.4, fill: 'var(--ink)' }, g);
    /* feed pipe enters the hopper from the side */
    const fxp = nx + side * 200;
    SM.pipeH(g, Math.min(nx + side * 106, fxp), Math.max(nx + side * 106, fxp), 474, 6);
    SM.pipeV(g, fxp, 400, 480, 6);
    SM.valveV(g, fxp, 432);
    /* catch trough and drain */
    const t0 = cy + 56, t1 = cy + 108;
    SM.poly(g, [[nx - 124, t0], [nx - 124, t1], [nx + 124, t1], [nx + 124, t0]], { fill: true, w: WS, ghost: false });
    SM.hatch(g, box(nx - 120, t0 + 26, nx + 120, t1 - 2), 30, 10, { w: WH, op: 0.5 });
    SM.line(g, nx - 120, t0 + 24, nx + 120, t0 + 24, { w: WH * 1.4, ghost: false, dash: '10 7' });
    SM.pipeV(g, nx + 90, t1, gy - 24, 5);
    SM.circle(g, nx + 90, gy - 22, 14, { fill: true, w: WD, ghost: false });
    SM.poly(g, box(nx + 70, gy - 8, nx + 110, gy), { closed: true, fill: true, w: WD, ghost: false });
  };

  /* animated sheet: set(l, coats) with coats [{x, fill}] stacked in order */
  SM.sheetFx = function (fx, cy, len, nCoats) {
    const top = cy - 36, body = el('rect', { y: top, height: 20, width: len, fill: C.GLASS, stroke: 'var(--ink)', 'stroke-width': 2.8 }, fx);
    const gl = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.7 }, fx);
    const cs = []; for (let k = 0; k < nCoats; k++) cs.push(el('rect', { y: top - 6 * (k + 1), height: 6, stroke: 'var(--ink)', 'stroke-width': 1.2, width: 0 }, fx));
    return {
      body,
      set(l, coats) {
        SM.set(body, { x: l.toFixed(1), width: len });
        SM.set(gl, { d: `M${(l + 40).toFixed(1)} ${top + 14}l22 -8M${(l + 170).toFixed(1)} ${top + 14}l22 -8` });
        cs.forEach((c, k) => {
          const co = coats[k]; if (!co) { c.setAttribute('width', 0); return; }
          const a = Math.max(l, co.x), b = co.e != null ? Math.min(co.e, l + len) : l + len, w = Math.max(0, b - a);
          SM.set(c, { x: a.toFixed(1), width: w.toFixed(1), fill: co.fill, opacity: w > 0.5 ? 1 : 0 });
        });
      },
    };
  };
  /* spray cone from nozzle (x, y0) down to y1 with drops. returns update(t, on, color) */
  SM.sprayFx = function (fx, x, y0, y1, spread, seed, color, n) {
    const cone = el('path', { d: `M${x} ${y0}L${x - spread} ${y1}L${x + spread} ${y1}Z`, fill: color, opacity: 0 }, fx);
    const d = el('path', { fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }, fx);
    const f = SM.dropField(seed, n || 14);
    return function (t, on) {
      cone.setAttribute('opacity', (0.22 * on).toFixed(3));
      let s = ''; if (on > 0.02) f.forEach((q) => {
        const p = (t * q.v * 0.9 + q.p) % 1, yy = y0 + (y1 - y0) * p, w = spread * p * (q.u * 2 - 1) * 0.95;
        s += `M${(x + w).toFixed(1)} ${yy.toFixed(1)}l0 ${(q.l * on).toFixed(1)}`;
      });
      d.setAttribute('d', s); d.setAttribute('opacity', on);
    };
  };
  SM.nozzle = function (g, x, y0, y1) {
    SM.pipeV(g, x, y0, y1 - 24, 5);
    SM.poly(g, box(x - 11, y1 - 30, x + 11, y1 - 16), { closed: true, fill: true, w: WD, ghost: false });
    SM.poly(g, [[x - 13, y1 - 16], [x + 13, y1 - 16], [x + 6, y1], [x - 6, y1]], { closed: true, fill: true, w: WD, ghost: false });
  };
  SM.wrapText = function (s, n) {
    const out = []; let cur = '';
    s.split(' ').forEach((w) => { if ((cur + ' ' + w).length > n && cur) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
    if (cur) out.push(cur); return out;
  };

  /* Coating line factory for scenes 05 to 07.
   * cfg: id,seed,step,title,sample,tag,copy,dur,pre:[fill..],coats:[{fill,nx,label,col,paint}],
   *      extra(idle,fx)->fn(t,fade) optional */
  SM.coatScene = function (cfg) {
    const E = SM.ease, seg = SM.seg, lerp = SM.lerp, GY = 990, CY = 829, LEN = 420, L0 = 120, L1 = 1380;
    SM.defineScene(cfg.id, function (svg) {
      const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
      SM.seed(cfg.seed); SM.ground(idle, GY);
      const xs = SM.railIdle(idle, 120, 1830, CY, GY);
      SM.rrect(idle, 1380, CY - 36, LEN, 20, 1, { w: 2.2, ghost: false, op: 0.6 });
      const sprays = cfg.coats.filter((c) => !c.paint).map((c) => c.nx);
      if (sprays.length) SM.booth(idle, sprays, CY);
      const sys = cfg.coats.map((c) => {
        if (c.paint) SM.curtainIdle(idle, c.nx, CY, GY, c.side);
        SM.text(idle, c.nx, 388, c.label, { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 3 });
        return c.paint ? null : SM.sprayFx(fx, c.nx, 700, CY - 36, 60, c.nx, c.col, 12);
      });
      const ch = SM.chrome(idle, fx, { step: cfg.step, title: cfg.title, sample: cfg.sample, tag: cfg.tag, copy: cfg.copy, dur: cfg.dur,
        path: 'M230 1056 C 300 900, 450 700, ' + (cfg.coats[0].nx - 40) + ' 640', targets: [[cfg.coats[0].nx, 760, 150, 80]] });
      const rolls = SM.rollerSet(fx, xs, CY, 16);
      const sheet = SM.sheetFx(fx, CY, LEN, cfg.pre.length + cfg.coats.length);
      const curt = cfg.coats.map((c) => c.paint ? el('rect', { x: c.nx - 80, y: 536, width: 160, height: 0, fill: c.col, opacity: 0.9 }, fx) : null);
      const extra = cfg.extra ? cfg.extra(idle, fx) : null;
      const run0 = 1.0, run1 = cfg.dur - 2.2;
      function render(t) {
        const fade = ch.update(t);
        const m = E.inOut(seg(t, run0, run1)), l = lerp(L0, L1, m);
        const coats = cfg.pre.map((f) => ({ x: -1e9, e: 1e9, fill: f }));
        cfg.coats.forEach((c, i) => coats.push({ x: c.nx, fill: c.col }));
        sheet.set(l, coats);
        SM.spin(rolls, (l - L0) / 16 * 57.3);
        cfg.coats.forEach((c, i) => {
          const near = l + LEN > c.nx - 40 && l < c.nx + 20 ? 1 : 0, on = near * E.out(seg(t, 0.8, 1.6));
          if (sys[i]) sys[i](t, on * (m > 0 && m < 1 ? 1 : 0.0001));
          if (curt[i]) { const h = (CY - 36 - 536) * on; SM.set(curt[i], { height: h.toFixed(1), opacity: 0.85 * on }); }
        });
        if (extra) extra(t, fade, l);
      }
      return { title: cfg.id + '  ' + cfg.title, duration: cfg.dur, render };
    });
  };
})();
