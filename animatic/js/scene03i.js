/* Scene 03 isometric: Glass making. 25 s. Float bath, annealing lehr, cut and inspect, reject to cullet. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C, I = SM.iso;
  const { P, W, GH, SZ, Y0, Y1, D, F, shade } = I;
  const S = 0.9, CXS = 785, CYS = 566, WY = 640;
  const T = (x, y, z) => { const p = P(x, y, z); return [975 + S * (p[0] - CXS), WY + S * (p[1] - CYS)]; };
  const V = 100, PL = 60, CUTX = 640, BATH = 260, LEHR = [290, 560];
  const CUTS = [{ tc: 16.4, stop: 840 }, { tc: 17.8, stop: 770, bad: true }, { tc: 19.2, stop: 700 }];
  CUTS.forEach((c) => {
    c.ts = c.tc + 1.0; c.dur = (c.stop - CUTX) / V * 1.2; c.arr = c.ts + c.dur;
  });
  CUTS[0].scan = 19.9; CUTS[1].scan = 20.9; CUTS[2].scan = 21.8;
  const SLIDE = [22.0, 23.0], DY = W + 90;
  const STOPS = [[1100, [255, 232, 160]], [1050, [255, 190, 90]], [820, [255, 120, 40]], [600, [196, 58, 34]], [330, [128, 64, 52]], [60, [188, 214, 218]]];
  const tc = (Tm) => {
    for (let i = 0; i < STOPS.length - 1; i++) {
      const a = STOPS[i], b = STOPS[i + 1];
      if (Tm <= a[0] && Tm >= b[0]) { const u = (a[0] - Tm) / (a[0] - b[0]); return a[1].map((v, k) => v + (b[1][k] - v) * u); }
    }
    return STOPS[STOPS.length - 1][1];
  };
  const rgb = (c, f) => `rgb(${Math.round(c[0] * (f || 1))},${Math.round(c[1] * (f || 1))},${Math.round(c[2] * (f || 1))})`;
  const temp = (x) => x <= 0 ? 1100 : x <= BATH ? lerp(1050, 600, x / BATH) : x <= LEHR[0] ? 600 : x <= LEHR[1] ? lerp(600, 60, (x - LEHR[0]) / (LEHR[1] - LEHR[0])) : 60;
  const wrap = (s, n) => { const w = s.split(' '), o = []; let c = ''; w.forEach((x) => { if ((c + ' ' + x).trim().length > n) { o.push(c); c = x; } else c = (c + ' ' + x).trim(); }); if (c) o.push(c); return o; };
  const pd = (a) => a.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');

  SM.defineScene('03i', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(303);
    const tf = `translate(975 ${WY}) scale(${S}) translate(${-CXS} ${-CYS})`;
    const ga = SM.g(idle, { transform: tf }), gf = SM.g(fx, { transform: tf });
    const both = (fn) => { fn(ga, true); fn(gf, false); };

    const xs = I.lineIdle(ga);
    // furnace and lip
    I.box(ga, [-130, 30, 10, -40, 210, 110], { w: 2.6, ghost: false });
    I.box(ga, [-110, 60, 110, -70, 100, 170], { w: 2.4, ghost: false });
    I.box(ga, [-40, 30, 30, 6, 210, 46], { w: 2.4, ghost: false });
    SM.poly(ga, [P(-118, 210, 36), P(-52, 210, 36), P(-52, 210, 84), P(-118, 210, 84)], { closed: true, w: 2.2, ghost: false, fill: false });
    // tin bath
    I.box(ga, [0, -6, -8, BATH, W + 6, 6], { w: 2.6, ghost: false });
    // bath heaters
    [60, 130, 200].forEach((x) => {
      both((g, gh) => {
        SM.line(g, ...P(x, -16, 0), ...P(x, -16, GH), { w: 2.6, ghost: gh });
        SM.line(g, ...P(x, -16, GH), ...P(x, W + 16, GH), { w: 3, ghost: gh });
        SM.line(g, ...P(x, W + 16, 0), ...P(x, W + 16, GH), { w: 2.6, ghost: gh });
      });
      I.box(ga, [x - 16, 30, GH - 26, x + 16, W - 30, GH - 8], { w: 2.2, ghost: false });
    });
    // lehr canopy on four posts
    const LZ = [150, 164];
    [[LEHR[0], -16], [LEHR[1], -16]].forEach(([x, y]) => SM.line(ga, ...P(x, y, 0), ...P(x, y, LZ[0]), { w: 2.6 }));
    I.box(ga, [LEHR[0] - 6, -10, LZ[0], LEHR[1] + 6, W + 10, LZ[1]], { w: 2.6, ghost: false });
    both((g, gh) => [LEHR[0], LEHR[1]].forEach((x) => SM.line(g, ...P(x, W + 16, 0), ...P(x, W + 16, LZ[0]), { w: 2.6, ghost: gh })));
    for (let x = LEHR[0] + 30; x < LEHR[1]; x += 40) SM.line(ga, ...P(x, 10, LZ[0]), ...P(x, W - 10, LZ[0]), { w: 1.2, op: 0.5 });
    // cutter arch
    both((g, gh) => {
      SM.line(g, ...P(CUTX, -16, 0), ...P(CUTX, -16, GH), { w: 2.8, ghost: gh });
      SM.line(g, ...P(CUTX, -16, GH), ...P(CUTX, W + 16, GH), { w: 3, ghost: gh });
      SM.line(g, ...P(CUTX, W + 16, 0), ...P(CUTX, W + 16, GH), { w: 2.8, ghost: gh });
    });
    // reject tray and stack end stop
    I.box(ga, [740, W + 50, -44, 860, W + 140, -24], { w: 2.4, ghost: false });
    SM.line(ga, ...P(740, W + 140, -44), ...P(740, W + 140, ZG0()), { w: 2.2 });
    SM.line(ga, ...P(860, W + 140, -44), ...P(860, W + 140, ZG0()), { w: 2.2 });
    function ZG0() { return I.ZG; }
    I.box(ga, [902, Y0, 0, 912, Y1, 40], { w: 2.4, ghost: false });

    // resting glass: ribbon outline and two good stacked pieces
    I.box(ga, [0, Y0, 9, CUTX, Y1, SZ], { w: 1.8, ghost: false, fill: 'none' });
    I.box(ga, [CUTS[0].stop, Y0, 9, CUTS[0].stop + PL, Y1, SZ], { w: 1.8, ghost: false, fill: 'none' });
    I.box(ga, [CUTS[2].stop, Y0, 9, CUTS[2].stop + PL, Y1, SZ], { w: 1.8, ghost: false, fill: 'none' });
    // labels (screen space, inside the idle group so they stay as the wall sketch)
    const lab = (g, x, y, z, s, dx, dy, op) => {
      const p = T(x, y, z), q = [p[0] + (dx || 0), p[1] + (dy || -60)];
      SM.line(g, p[0], p[1], q[0], q[1] + 8, { w: 1.4, ghost: false, op: 0.6 });
      return SM.text(g, q[0], q[1], s, { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 2 });
    };
    lab(idle, -85, 120, 170, 'FROM FURNACE', 0, -40);
    lab(idle, 130, W / 2, GH + 4, 'FLOAT TIN BATH', -30, -70);
    lab(idle, 425, W / 2, LZ[1], 'ANNEALING LEHR', 0, -52);
    lab(idle, CUTX, W / 2, GH, 'CUT AND INSPECT', 60, -60);
    const outLab = lab(idle, 905, W / 2, 40, 'TO SURFACE PREP', 90, -50);
    lab(idle, 800, W + 140, -24, 'BROKEN GLASS BACK TO MELTING', 230, 60);

    const P0 = T(-20, 120, 40), pt = T(CUTX, W / 2, 20);
    const ch = SM.chrome(idle, fx, { step: 3, title: 'GLASS MAKING', sample: 'FLOAT GLASS SAMPLE', tag: 'FORM', copy: '', copyAt: 999, dur: 25,
      path: `M230 1056 C 300 900, ${Math.round(P0[0] - 260)} 760, ${Math.round(P0[0])} ${Math.round(P0[1])}`,
      targets: [[P0[0], P0[1], 150, 100]] });

    // ----- fx art -----
    const tin = el('path', { d: D([P(2, -4, 6), P(BATH - 2, -4, 6), P(BATH - 2, W + 4, 6), P(2, W + 4, 6)]), fill: '#b9bfc2', opacity: 0 }, gf);
    const tinLine = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0 }, gf);
    const pour = el('path', { d: D([P(-40, 40, 46), P(6, 40, 46), P(6, 200, 46), P(-40, 200, 46)]), fill: '#ff9a3c', opacity: 0 }, gf);
    const win = el('path', { d: D([P(-118, 210, 36), P(-52, 210, 36), P(-52, 210, 84), P(-118, 210, 84)]), fill: '#ff9a3c', stroke: 'var(--ink)', 'stroke-width': 2.2, opacity: 0 }, gf);
    const heat = [60, 130, 200].map((x) => el('path', { d: D(F(x - 16, 30, GH - 26, x + 16, W - 30, GH - 8).f), fill: '#ff7a2c', opacity: 0 }, gf));
    const heatLn = el('path', { fill: 'none', stroke: '#ff7a2c', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0 }, gf);
    const rib = [];
    for (let i = 0; i < 40; i++) rib.push({
      t: el('path', { 'stroke-width': 1.6, 'stroke-linejoin': 'round', stroke: 'var(--ink)' }, gf),
      f: el('path', { 'stroke-width': 1.6, 'stroke-linejoin': 'round', stroke: 'var(--ink)' }, gf),
    });
    const cap = el('path', { 'stroke-width': 1.8, 'stroke-linejoin': 'round', stroke: 'var(--ink)' }, gf);
    const shim = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.7 }, gf);
    const spokes = I.rollSpokes(gf, xs);

    // detached pieces
    const mkSlab = () => ({
      r: el('path', { fill: shade('#bcd6da', 0.78), stroke: 'var(--ink)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, gf),
      f: el('path', { fill: shade('#bcd6da', 0.92), stroke: 'var(--ink)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, gf),
      t: el('path', { fill: '#d6e8ea', stroke: 'var(--ink)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, gf),
    });
    const setSlab = (s, L, dy, dz, on) => {
      if (!on) { for (const k in s) s[k].setAttribute('d', ''); return; }
      const f = F(L, Y0 + dy, 9 + dz, L + PL, Y1 + dy, SZ + dz);
      for (const k in s) s[k].setAttribute('d', D(f[k]));
    };
    const pieces = CUTS.map(() => mkSlab());
    // front posts and cutter head redrawn over glass
    const scoreLn = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.4, opacity: 0 }, gf);
    const cutter = el('path', { fill: '#e6e0d3', stroke: 'var(--ink)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, gf);
    const cutterLn = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.8, 'stroke-linecap': 'round' }, gf);
    const sparkP = el('path', { fill: 'none', stroke: C.MOLTEN, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, gf);
    const beam = el('path', { fill: '#ff3a2a', opacity: 0 }, gf);
    const beamLn = el('path', { fill: 'none', stroke: '#ff3a2a', 'stroke-width': 3, opacity: 0 }, gf);
    // shards in tray
    const shards = []; { const r = SM.rng(31); for (let i = 0; i < 9; i++) shards.push({ x: 755 + r() * 90, y: W + 62 + r() * 66, s: 8 + r() * 12, a: r() * 3, e: el('path', { fill: '#d6e8ea', stroke: 'var(--ink)', 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: 0 }, gf) }); }
    const ret = el('path', { d: 'M' + [[800, W + 100, -34], [-85, W + 100, -34], [-85, 230, -34], [-85, 215, 40]].map((p) => P(...p).map((v) => v.toFixed(1)).join(' ')).join('L'),
      fill: 'none', stroke: '#7a9a8a', 'stroke-width': 3.4, 'stroke-dasharray': '10 12', opacity: 0 }, gf);
    // marks
    const marks = CUTS.map((c) => {
      const p = T(c.stop + PL / 2, W / 2, 110), g = SM.g(fx, { transform: `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})` });
      el('circle', { r: 28, fill: 'var(--paper)', stroke: c.bad ? C.HOT : '#4a7a4a', 'stroke-width': 4 }, g);
      el('path', { d: c.bad ? 'M-12 -12L12 12M12 -12L-12 12' : 'M-14 0L-4 11L15 -12', fill: 'none', stroke: c.bad ? C.HOT : '#4a7a4a', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      if (c.bad) SM.text(g, 0, 60, 'DEFECT', { mono: true, size: 20, anchor: 'middle', fill: C.HOT, ls: 3 });
      return g;
    });
    // temperature readout and parcel marker
    const hud = SM.g(fx), hx = 1500, hy = 250;
    el('rect', { x: hx - 20, y: hy - 56, width: 400, height: 120, fill: 'var(--paper)', opacity: 0.94 }, hud);
    el('rect', { x: hx - 20, y: hy - 56, width: 5, height: 120, fill: C.HOT }, hud);
    SM.text(hud, hx, hy - 24, 'GLASS TEMPERATURE', { mono: true, size: 20, fill: 'var(--muted)', ls: 3 });
    const hudT = SM.text(hud, hx, hy + 38, '1050 °C', { size: 62, weight: 800 });
    const parcel = el('ellipse', { rx: 22, ry: 12, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-dasharray': '5 5' }, gf);

    // captions
    function capBox(tag, copy) {
      const g = SM.g(fx), ls = wrap(copy, 78), bh = 70 + ls.length * 42;
      el('rect', { x: 400, y: 1200 - bh - 6, width: 1480, height: bh, fill: 'var(--paper)', opacity: 0.94 }, g);
      el('rect', { x: 400, y: 1200 - bh - 6, width: 6, height: bh, fill: C.HOT }, g);
      SM.text(g, 430, 1200 - bh + 30, tag, { mono: true, size: 26, fill: C.HOT, ls: 4 });
      ls.forEach((l, i) => SM.text(g, 430, 1200 - bh + 76 + i * 42, l, { size: 34 }));
      return g;
    }
    const caps = [
      { g: capBox('FORM', 'Molten glass is shaped into a continuous, flat ribbon.'), a: 1.6, b: 8.0 },
      { g: capBox('CONTINUOUS LINE', 'The glass ribbon travels through controlled processing stages.'), a: 8.3, b: 16.0 },
      { g: capBox('CUT AND INSPECT', 'Continuous ribbon of glass cut as per the standard sizes and glass is inspected for visual defects and physical stress.'), a: 16.4, b: 23.7 },
    ];

    function render(t) {
      ch.update(t);
      // furnace, tin, heaters
      const on = E.out(seg(t, 0.3, 1.2));
      pour.setAttribute('opacity', (0.9 * on).toFixed(3));
      win.setAttribute('opacity', (0.85 * on * (0.85 + 0.15 * Math.sin(t * 7))).toFixed(3));
      tin.setAttribute('opacity', on.toFixed(3));
      let tl = ''; for (let i = 0; i < 16; i++) { const x = 12 + ((i * 37 + t * 14) % 236), y = i % 2 ? -1 : W + 1, a = P(x, y, 6), b = P(x + 14, y, 6); tl += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
      tinLine.setAttribute('d', tl); tinLine.setAttribute('opacity', 0.6 * on);
      heat.forEach((h, i) => h.setAttribute('opacity', (on * (0.7 + 0.25 * Math.sin(t * 5 + i * 1.7))).toFixed(3)));
      let hl = ''; [60, 130, 200].forEach((x, i) => { for (let k = 0; k < 4; k++) { const y = 50 + k * 45 + Math.sin(t * 4 + k + i) * 4, a = P(x - 12, y, GH - 32 - ((t * 20 + k * 9) % 24)), b = P(x + 12, y, GH - 32 - ((t * 20 + k * 9) % 24)); hl += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; } });
      heatLn.setAttribute('d', hl); heatLn.setAttribute('opacity', 0.5 * on);

      // ribbon
      let H = Math.min(700, Math.max(0, V * (t - 1)));
      CUTS.forEach((c) => { if (t >= c.ts) H = CUTX + PL * seg(t, c.ts, c.ts + 0.6); });
      const NS = 20, n = Math.ceil(H / NS);
      rib.forEach((s, i) => {
        if (i >= n) { s.t.setAttribute('d', ''); s.f.setAttribute('d', ''); return; }
        const a = i * NS, b = Math.min(H, a + NS), col = tc(temp((a + b) / 2)), f = F(a, Y0, 9, b, Y1, SZ);
        s.t.setAttribute('d', D(f.t)); s.t.setAttribute('fill', rgb(col));
        s.f.setAttribute('d', D(f.f)); s.f.setAttribute('fill', rgb(col, 0.8));
      });
      if (H > 1) { const f = F(H - 1, Y0, 9, H, Y1, SZ); cap.setAttribute('d', D(f.r)); cap.setAttribute('fill', rgb(tc(temp(H)), 0.65)); } else cap.setAttribute('d', '');
      let sh = ''; for (let k = 0; k < 5; k++) { const x0 = ((t * 60 + k * 190) % 900), x1 = x0 + 26; if (x0 < H - 30 && x0 > 6) { const y = lerp(Y0 + 30, Y1 - 30, (k * 0.31) % 1), a = P(x0, y, SZ), b = P(x1, y, SZ); sh += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`; } }
      shim.setAttribute('d', sh);
      spokes(-V * t / 9 * E.out(seg(t, 0.4, 1.4)));

      // parcel marker and readout
      const pm = Math.max(0, Math.min(700, V * (t - 1.4))), pOn = E.out(seg(t, 1.4, 2.0));
      const pp = P(pm, W / 2, SZ);
      set(parcel, { cx: pp[0].toFixed(1), cy: pp[1].toFixed(1), opacity: pOn * (t < 16 ? 1 : 0) });
      hudT.textContent = Math.round(temp(pm)) + ' °C';
      hud.setAttribute('opacity', (pOn * (t < 16.2 ? 1 : 1 - E.smooth(seg(t, 16.2, 16.8)))).toFixed(3));

      // cutter
      let yc = Y0, cutting = 0, spark = 0;
      CUTS.forEach((c) => {
        if (t >= c.tc && t < c.tc + 0.9) { yc = lerp(Y0, Y1, E.inOut(seg(t, c.tc, c.tc + 0.9))); cutting = 1; }
        else if (t >= c.tc + 0.9 && t < c.tc + 1.6) yc = lerp(Y1, Y0, E.inOut(seg(t, c.tc + 0.9, c.tc + 1.6)));
        else if (t >= c.tc + 1.6 && yc === Y0) yc = Y0;
      });
      const cw = 12, cf = F(CUTX - cw, yc - cw, 52, CUTX + cw, yc + cw, 78);
      cutter.setAttribute('d', D(cf.t) + D(cf.f) + D(cf.r));
      cutterLn.setAttribute('d', pd([P(CUTX, yc, GH), P(CUTX, yc, 78)]) + pd([P(CUTX, yc, 52), P(CUTX, yc, SZ + 2)]));
      let sc = ''; CUTS.forEach((c) => { if (t >= c.tc) { const e = t < c.tc + 0.9 ? yc : Y1; if (t < c.ts) sc += pd([P(CUTX, Y0, SZ), P(CUTX, e, SZ)]); } });
      scoreLn.setAttribute('d', sc); scoreLn.setAttribute('opacity', 1);
      if (cutting) { let s = ''; for (let k = 0; k < 6; k++) { const a = t * 40 + k * 1.9, r1 = 6 + (k * 7) % 12; const q = P(CUTX + Math.cos(a) * r1, yc + Math.sin(a) * r1 * 0.5, SZ + 4), q2 = P(CUTX + Math.cos(a) * (r1 + 10), yc + Math.sin(a) * (r1 + 10) * 0.5, SZ + 12); s += `M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${q2[0].toFixed(1)} ${q2[1].toFixed(1)}`; } sparkP.setAttribute('d', s); sparkP.setAttribute('opacity', 0.9); } else sparkP.setAttribute('opacity', 0);

      // pieces
      let scanD = '', scanLn = '';
      CUTS.forEach((c, k) => {
        if (t < c.ts) { setSlab(pieces[k], 0, 0, 0, false); return; }
        let L = lerp(CUTX + 1, c.stop, E.out(seg(t, c.ts, c.arr))), dy = 0, dz = 0, vis = true;
        if (c.bad) {
          const u = E.inOut(seg(t, SLIDE[0], SLIDE[1]));
          dy = DY * u * 0.62; dz = -26 * u;
          if (t >= SLIDE[1]) vis = false;
        }
        setSlab(pieces[k], L, dy, dz, vis);
        // scan beam
        const s0 = c.scan, s1 = c.scan + 0.8;
        if (t >= s0 && t < s1) {
          const x = lerp(L, L + PL, E.inOut(seg(t, s0, s1)));
          scanD += D([P(x - 2, Y0, SZ + 1), P(x + 2, Y0, SZ + 1), P(x + 2, Y1, SZ + 1), P(x - 2, Y1, SZ + 1)]);
          scanLn += pd([P(x, Y0, SZ), P(x, Y0, 105)]) + pd([P(x, Y1, SZ), P(x, Y1, 105)]) + pd([P(x, Y0, 105), P(x, Y1, 105)]);
        }
      });
      beam.setAttribute('d', scanD); beam.setAttribute('opacity', scanD ? 0.8 : 0);
      beamLn.setAttribute('d', scanLn); beamLn.setAttribute('opacity', scanLn ? 0.55 : 0);
      marks.forEach((m, k) => {
        const c = CUTS[k], u = E.expoOut(seg(t, c.scan + 0.8, c.scan + 1.2)) * (c.bad ? 1 - E.smooth(seg(t, SLIDE[1], SLIDE[1] + 0.4)) : 1);
        m.setAttribute('opacity', u.toFixed(3));
      });
      // shards and return path
      const sh0 = E.out(seg(t, SLIDE[1] - 0.2, SLIDE[1] + 0.5));
      shards.forEach((s) => {
        const p0 = P(s.x, s.y, -22), p1 = P(s.x + Math.cos(s.a) * s.s, s.y + Math.sin(s.a) * s.s * 0.6, -22), p2 = P(s.x - Math.sin(s.a) * s.s * 0.8, s.y + Math.cos(s.a) * s.s * 0.5, -22 + s.s * 0.5);
        s.e.setAttribute('d', 'M' + [p0, p1, p2].map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z'); s.e.setAttribute('opacity', sh0.toFixed(3));
      });
      ret.setAttribute('opacity', (0.9 * E.out(seg(t, SLIDE[1] + 0.2, SLIDE[1] + 0.8))).toFixed(3));
      ret.setAttribute('stroke-dashoffset', (-t * 40).toFixed(1));

      caps.forEach((c) => {
        const o = E.expoOut(seg(t, c.a, c.a + 0.8)) * (1 - E.smooth(seg(t, c.b - 0.5, c.b)));
        c.g.setAttribute('opacity', o.toFixed(3)); c.g.setAttribute('transform', `translate(0 ${((1 - o) * 16).toFixed(1)})`);
      });
    }
    function set(e, o) { SM.set(e, o); }

    return { title: '03i  Glass making (isometric)', duration: 25, render };
  });
})();
