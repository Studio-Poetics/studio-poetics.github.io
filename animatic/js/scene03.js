/* Scene 03: Glass making. 25 s, one continuous panorama: float bath, annealing lehr, cutting and inspection.
 * 0-1 trigger | 1-8 float (1050 to 600 C) | 8-16.5 annealing (600 to 60 C) | 15.8-23.5 robot cuts, scans, rejects one sheet.
 * The ribbon moves at a constant V px/s. Its colour is a function of x only (steady state), so it reads as cooling.
 */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C, set = SM.set;
  const GY = 990, RY = 787, RH = 26, V = 100, X0 = 60, CUTX = 1450, PL = 240, GAP = 130;
  const S = [X0 + 0, 0, 0, 0]; // piece start times set below
  const T0 = 1 + (CUTX - X0) / V; // ribbon front reaches cutter
  const PS = [T0, T0 + PL / V, T0 + 2 * PL / V, T0 + 3 * PL / V]; // 14.9, 17.3, 19.7, 22.1
  const PASS_X = 1700, SH = { x: 1580, y: 560 }, L1 = 170, L2 = 170;

  const STOPS = [[1100, [255, 232, 160]], [1050, [255, 190, 90]], [820, [255, 120, 40]], [600, [196, 58, 34]], [330, [128, 64, 52]], [60, [188, 214, 218]]];
  function tc(T) {
    for (let i = 0; i < STOPS.length - 1; i++) {
      const a = STOPS[i], b = STOPS[i + 1];
      if (T <= a[0] && T >= b[0]) return SM.mixColor(a[1], b[1], (a[0] - T) / (a[0] - b[0]));
    }
    return T > 1100 ? SM.mixColor(STOPS[0][1], STOPS[0][1], 0) : SM.mixColor(STOPS[5][1], STOPS[5][1], 0);
  }
  function temp(x) {
    if (x <= 120) return 1050 + (120 - x) * 0.4;
    if (x <= 760) return lerp(1050, 600, (x - 120) / 640);
    if (x <= 800) return 600;
    if (x <= 1350) return lerp(600, 60, (x - 800) / 550);
    return 60;
  }
  function wrap(s, n) {
    const out = []; let cur = '';
    s.split(' ').forEach((w) => { if ((cur + ' ' + w).length > n && cur) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
    if (cur) out.push(cur); return out;
  }
  function pieceX0(k, t) {
    const tau = t - PS[k + 1], sh = V * tau + GAP * E.smooth(seg(tau, 0, 0.9));
    return CUTX + sh;
  }

  SM.defineScene('03', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(303);

    /* ---------- IDLE ---------- */
    SM.poly(idle, [[0, GY], [1950, GY], [1950, 1200], [0, 1200]], { closed: true, fill: true, w: 2.8, ghost: true });
    SM.stipple(idle, [[0, GY], [1950, GY], [1950, 1200], [0, 1200]], 420, { op: 0.45 });

    // furnace spout and lip
    SM.poly(idle, [[8, 640], [118, 640], [118, 730], [86, 770], [34, 770], [8, 730]], { closed: true, fill: true, w: 3 });
    SM.hatch(idle, [[12, 646], [114, 646], [114, 726], [84, 764], [36, 764], [12, 726]], 55, 11, { op: 0.35 });
    SM.text(idle, 8, 680, 'FROM FURNACE', { mono: true, size: 18, fill: 'var(--muted)', ls: 3 });
    SM.poly(idle, [[24, 813], [116, 813], [116, 828], [24, 828]], { closed: true, fill: true, w: 2.2 });

    // tin bath
    SM.poly(idle, [[116, 806], [764, 806], [764, 890], [116, 890]], { closed: true, fill: true, w: 3 });
    SM.hatch(idle, [[120, 862], [760, 862], [760, 886], [120, 886]], 0, 8, { op: 0.35, w: 1 });
    SM.poly(idle, [[116, 690], [764, 690], [764, 745], [116, 745]], { closed: true, fill: true, w: 3 });
    SM.hatch(idle, [[120, 694], [760, 694], [760, 741], [120, 741]], 50, 14, { op: 0.35 });
    SM.poly(idle, [[116, 745], [130, 745], [130, 782], [116, 782]], { closed: true, fill: true, w: 2.2, ghost: false });
    SM.poly(idle, [[750, 745], [764, 745], [764, 782], [750, 782]], { closed: true, fill: true, w: 2.2, ghost: false });
    const heaters = []; for (let i = 0; i < 8; i++) { const x = 180 + i * 76; SM.line(idle, x, 745, x, 768, { w: 2.2, ghost: false }); SM.circle(idle, x, 772, 5, { fill: true, w: 1.8, ghost: false }); heaters.push(x); }
    [160, 440, 720].forEach((x) => { SM.line(idle, x, 890, x - 10, GY, { w: 2.4 }); SM.line(idle, x + 20, 890, x + 30, GY, { w: 2.4 }); });

    // lehr
    for (let i = 0; i < 5; i++) {
      const x = 800 + i * 110;
      SM.poly(idle, [[x, 690], [x + 110, 690], [x + 110, 765], [x, 765]], { closed: true, fill: true, w: 2.8 });
      SM.hatch(idle, [[x + 4, 694], [x + 106, 694], [x + 106, 761], [x + 4, 761]], 52, 15, { op: 0.3, w: 1 });
      SM.line(idle, x + 18, 765, x + 18, 780, { w: 1.6, ghost: false }); SM.line(idle, x + 92, 765, x + 92, 780, { w: 1.6, ghost: false });
    }
    SM.line(idle, 790, 860, 1610, 860, { w: 3.2 });
    [800, 1070, 1340, 1610].forEach((x) => SM.line(idle, x, 860, x - 6, GY, { w: 2.2 }));

    // robot (stands behind the line) and portal
    SM.poly(idle, [[1545, GY], [1545, 600], [1615, 600], [1615, GY]], { closed: true, fill: true, w: 3 });
    SM.hatch(idle, [[1549, 980], [1549, 610], [1578, 610], [1578, 980]], 70, 11, { op: 0.35, w: 1 });
    SM.rrect(idle, 1520, 962, 120, 28, 4, { fill: true, w: 2.6 });
    SM.circle(idle, SH.x, SH.y, 38, { fill: true, w: 3.2 }); SM.circle(idle, SH.x, SH.y, 12, { fill: true, w: 2, ghost: false });
    SM.line(idle, 1652, 712, 1652, 860, { w: 2.6 }); SM.line(idle, 1748, 712, 1748, 860, { w: 2.6 });
    SM.poly(idle, [[1640, 690], [1760, 690], [1760, 714], [1640, 714]], { closed: true, fill: true, w: 3 });
    SM.poly(idle, [[1684, 714], [1716, 714], [1716, 738], [1684, 738]], { closed: true, fill: true, w: 2.2 });
    SM.text(idle, 1700, 672, 'INSPECT', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 3 });
    SM.text(idle, 1830, 768, 'TO SURFACE PREP', {mono:true,size:18,anchor:'middle',fill:'var(--muted)',ls:2}); 
    // cullet bin
    SM.poly(idle, [[1620, 884], [1860, 884], [1840, GY - 4], [1640, GY - 4]], { closed: true, fill: true, w: 3 });
    SM.hatch(idle, [[1630, 896], [1850, 896], [1836, 982], [1644, 982]], 60, 13, { op: 0.28, w: 1 });
    SM.line(idle, 1610, 952, 1250, 952, { w: 1.4, op: 0.5, dash: '4 10', ghost: false });
    SM.poly(idle, [[1266, 944], [1250, 952], [1266, 960]], { w: 1.6, ghost: false });
    SM.text(idle, 1250, 936, 'BROKEN GLASS BACK TO MELTING', { mono: true, size: 18, fill: 'var(--muted)', ls: 2 });

    // rollers
    const rx = []; for (let x = 810; x <= 1930; x += 64) rx.push(x);
    SM.rollerSet(idle, rx, 829, 16);

    // section labels
    SM.text(idle, 440, 1018, 'FLOAT TIN BATH', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    SM.text(idle, 1075, 1018, 'ANNEALING LEHR', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    SM.text(idle, 1740, 1018, 'CUT AND INSPECT', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });

    // resting arm
    function makeArm(parent) {
      const ink = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 26, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
      const pap = el('path', { fill: 'none', stroke: 'var(--paper)', 'stroke-width': 20, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
      const j1 = el('circle', { r: 13, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 2.6 }, parent);
      const tool = el('rect', { width: 28, height: 30, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 2.6 }, parent);
      const wheel = el('circle', { r: 9, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 2.4 }, parent);
      return function (tx, ty) {
        const dx = tx - SH.x, dy = ty - SH.y, d = Math.min(Math.hypot(dx, dy), L1 + L2 - 2);
        const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
        const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
        const ex = SH.x + ux * a - uy * h * -1 * -1 * -1, ey = SH.y + uy * a + ux * h * -1;
        // perpendicular (-uy, ux) bulges left-up for a target below-left of the shoulder
        const px = SH.x + ux * a + (-uy) * h, py = SH.y + uy * a + ux * h;
        const exx = px < SH.x + ux * a ? px : SH.x + ux * a + uy * h, eyy = px < SH.x + ux * a ? py : SH.y + uy * a - ux * h;
        const dd = `M${SH.x} ${SH.y}L${exx.toFixed(1)} ${eyy.toFixed(1)}L${tx.toFixed(1)} ${(ty - 36).toFixed(1)}`;
        ink.setAttribute('d', dd); pap.setAttribute('d', dd);
        set(j1, { cx: exx.toFixed(1), cy: eyy.toFixed(1) });
        set(tool, { x: (tx - 14).toFixed(1), y: (ty - 48).toFixed(1) });
        set(wheel, { cx: tx.toFixed(1), cy: (ty - 8).toFixed(1) });
      };
    }
    const armIdle = makeArm(idle); armIdle(CUTX, 660);

    const C0 = SM.chrome(idle, fx, {
      step: 3, title: 'GLASS MAKING', sample: 'FLOAT GLASS SAMPLE', tag: 'FORM',
      copy: '', copyAt: 999, dur: 25,
      path: 'M230 1056 C 260 960, 150 900, 70 800',
      targets: [[440, 800, 360, 110]],
    });

    /* ---------- FX ---------- */
    const defs = el('defs', {}, fx);
    const gr = el('linearGradient', { id: 'g03sweep', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    el('stop', { offset: 0, 'stop-color': C.MOLTEN, 'stop-opacity': 0 }, gr);
    el('stop', { offset: 0.55, 'stop-color': C.MOLTEN, 'stop-opacity': 0.5 }, gr);
    el('stop', { offset: 1, 'stop-color': C.MOLTEN, 'stop-opacity': 0 }, gr);

    // tin
    const tin = el('rect', { x: 120, y: 808, width: 640, height: 78, fill: '#c9ced2' }, fx);
    const tinLine = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.6, opacity: 0.6 }, fx);
    const tinTicks = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 2.4, opacity: 0.7, 'stroke-linecap': 'round' }, fx);
    SM.text(fx, 440, 852, 'LIQUID TIN', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 6 });

    // heaters
    const heatEls = heaters.map((x) => el('circle', { cx: x, cy: 772, r: 7, fill: C.MOLTEN, opacity: 0 }, fx));
    const sweep = el('rect', { y: 700, width: 240, height: 130, fill: 'url(#g03sweep)', opacity: 0 }, fx);
    const entry = el('ellipse', { cx: 70, cy: 790, rx: 90, ry: 60, fill: C.MOLTEN, opacity: 0 }, fx);

    // lehr zones and band
    const zones = [0, 1, 2, 3, 4].map((i) => el('rect', { x: 800 + i * 110, y: 690, width: 110, height: 75, fill: tc(temp(800 + i * 110 + 55)), opacity: 0 }, fx));
    const band = el('rect', { x: 780, y: 776, width: 580, height: 48, fill: '#ffe9b0', opacity: 0 }, fx);
    const chev = [0, 1, 2].map(() => el('path', { fill: 'none', stroke: C.HOT, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fx));

    // temperature bars
    function bar(x0, x1, y) {
      const g = SM.g(fx);
      for (let x = x0; x < x1; x += 10) el('rect', { x, y, width: 10.6, height: 14, fill: tc(temp(x + 5)) }, g);
      el('rect', { x: x0, y, width: x1 - x0, height: 14, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.6 }, g);
      return g;
    }
    const bar1 = bar(130, 750, 626), bar2 = bar(810, 1350, 626);
    SM.text(bar1, 130, 612, '1050 °C', { mono: true, size: 22, weight: 700 });
    SM.text(bar1, 750, 612, '600 °C', { mono: true, size: 22, weight: 700, anchor: 'end' });
    SM.text(bar2, 810, 612, '600 °C', { mono: true, size: 22, weight: 700 });
    SM.text(bar2, 1350, 612, '60 °C', { mono: true, size: 22, weight: 700, anchor: 'end' });
    const mark = SM.g(fx);
    el('path', { d: 'M0 628 L-9 614 L9 614Z', fill: C.HOT }, mark);
    const mTxt = SM.text(mark, 0, 584, '', { size: 30, weight: 800, anchor: 'middle', fill: C.HOT });

    // rollers and ribbon
    const rolls = SM.rollerSet(fx, rx, 829, 16);
    const cells = []; for (let x = X0; x < CUTX; x += 20) cells.push({ x, e: el('rect', { x, y: RY, width: 0, height: RH, fill: tc(temp(x + 10)) }, fx) });
    const outline = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fx);
    const sheen = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.55 }, fx);
    const stream = el('path', { fill: 'none', stroke: C.MOLTEN, 'stroke-width': 22, 'stroke-linecap': 'round' }, fx);
    const streamC = el('path', { fill: 'none', stroke: '#ffe9b0', 'stroke-width': 8, 'stroke-linecap': 'round' }, fx);

    // pieces
    const pcs = [0, 1, 2, 3].map((k) => {
      const g = SM.g(fx);
      const r = el('rect', { y: RY, height: RH, fill: C.GLASS, stroke: 'var(--ink)', 'stroke-width': 2.6 }, g);
      const gl = el('path', { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.7 }, g);
      const cr = k === 1 ? el('path', { fill: 'none', stroke: C.HOT, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, g) : null;
      return { g, r, gl, cr };
    });
    const sparks = el('path', { fill: 'none', stroke: '#ffb347', 'stroke-width': 3, 'stroke-linecap': 'round' }, fx);
    const cutLine = el('path', { d: `M${CUTX} 730 V860`, fill: 'none', stroke: C.HOT, 'stroke-width': 3, 'stroke-dasharray': '5 9', opacity: 0 }, fx);
    const robotRing = el('ellipse', { cx: 1520, cy: 700, rx: 190, ry: 180, fill: 'none', stroke: C.HOT, 'stroke-width': 3, 'stroke-dasharray': '4 12', opacity: 0 }, fx);
    const armFx = makeArm(fx);
    const scan = el('path', { d: `M${PASS_X} 738 V${RY}`, stroke: '#2f8aa8', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.9 }, fx);
    const scanGlow = el('rect', { x: PASS_X - 26, y: 738, width: 52, height: RY - 738, fill: '#2f8aa8', opacity: 0 }, fx);

    // shards
    const shards = []; { const r = SM.rng(77); for (let i = 0; i < 9; i++) shards.push({ u: (i + 0.5) / 9, vx: (r() - 0.5) * 60, rot: (r() - 0.5) * 540, s: 14 + r() * 14, off: r() * 10, el: el('path', { fill: C.GLASS, stroke: 'var(--ink)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, fx) }); shards.forEach((s) => { const a = s.s; s.el.setAttribute('d', `M${-a} ${a * 0.4}L${-a * 0.2} ${-a * 0.7}L${a} ${a * 0.2}L${a * 0.2} ${a * 0.7}Z`); }); }
    const retPath = el('path', { d: 'M1620 952 H1262', fill: 'none', stroke: C.HOT, 'stroke-width': 3, 'stroke-dasharray': '6 12', opacity: 0 }, fx);

    // marks
    function markG(kind) {
      const g = SM.g(fx);
      if (kind === 'ok') { el('path', { d: 'M-22 0 L-6 16 L24 -18', fill: 'none', stroke: '#3f8f5a', 'stroke-width': 9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); SM.text(g, 0, 50, 'PASS', { mono: true, size: 22, weight: 700, anchor: 'middle', fill: '#3f8f5a', ls: 4 }); }
      else { el('path', { d: 'M-20 -20 L20 20 M20 -20 L-20 20', fill: 'none', stroke: C.HOT, 'stroke-width': 9, 'stroke-linecap': 'round' }, g); SM.text(g, 0, 50, 'DEFECT', { mono: true, size: 22, weight: 700, anchor: 'middle', fill: C.HOT, ls: 4 }); }
      return g;
    }
    const markA = markG('ok'), markB = markG('bad'), markC = markG('ok');
    const marks = [markA, markB, markC];

    // captions
    function cap(tag, copy) {
      const g = SM.g(fx), ls = wrap(copy, 78), bh = 70 + ls.length * 42;
      el('rect', { x: 400, y: 1200 - bh - 6, width: 1480, height: bh, fill: 'var(--paper)', opacity: 0.94 }, g);
      el('rect', { x: 400, y: 1200 - bh - 6, width: 6, height: bh, fill: C.HOT }, g);
      SM.text(g, 430, 1200 - bh + 30, tag, { mono: true, size: 26, fill: C.HOT, ls: 4 });
      ls.forEach((l, i) => SM.text(g, 430, 1200 - bh + 76 + i * 42, l, { size: 34 }));
      return g;
    }
    const caps = [
      { g: cap('FORM', 'Molten glass is shaped into a continuous, flat ribbon.'), a: 1.6, b: 8.0 },
      { g: cap('CONTINUOUS LINE', 'The glass ribbon travels through controlled processing stages.'), a: 8.3, b: 16.0 },
      { g: cap('CUT AND INSPECT', 'Continuous ribbon of glass cut as per the standard sizes and glass is inspected for visual defects and physical stress.'), a: 16.4, b: 23.7 },
    ];

    function render(t) {
      const fade = C0.update(t);
      const head = Math.max(X0, X0 + V * (t - 1));

      // tin
      const tinOn = E.out(seg(t, 0.4, 1.2));
      tin.setAttribute('opacity', tinOn);
      let wd = 'M120 808'; for (let x = 120; x <= 760; x += 10) wd += `L${x} ${(808 + Math.sin(x * 0.05 - t * 2.2) * 2.2).toFixed(1)}`;
      set(tinLine, { d: wd, opacity: 0.6 * tinOn });
      let tk = ''; for (let i = 0; i < 14; i++) { const x = 140 + ((i * 47 + t * 18) % 600); tk += `M${x.toFixed(1)} ${(868 - (i % 3) * 14)}l16 0`; }
      set(tinTicks, { d: tk, opacity: 0.7 * tinOn });

      // entry glow and sweep
      const eg = E.out(seg(t, 0.5, 1.0)) * (1 - E.smooth(seg(t, 3.0, 4.5)));
      entry.setAttribute('opacity', (eg * (0.28 + 0.12 * Math.sin(t * 9))).toFixed(3));
      const sp = E.inOut(seg(t, 1.0, 5.0));
      set(sweep, { x: (-60 + sp * 800).toFixed(1), opacity: E.out(seg(t, 1.0, 1.4)) * (1 - E.smooth(seg(t, 4.2, 5.0))) });
      heatEls.forEach((h, i) => h.setAttribute('opacity', (E.out(seg(t, 1.2 + i * 0.12, 2.0 + i * 0.12)) * (0.65 + 0.35 * Math.sin(t * 5 + i))).toFixed(3)));

      // pour stream
      const pour = E.out(seg(t, 0.8, 1.1));
      const sd = pour > 0.01 ? `M${X0} 764L${X0} ${(764 + 26 * pour).toFixed(1)}` : '';
      set(stream, { d: sd }); set(streamC, { d: sd });

      // ribbon
      const xe = Math.min(head, CUTX);
      cells.forEach((c) => c.e.setAttribute('width', Math.max(0, Math.min(20.6, head - c.x)).toFixed(1)));
      let od = '';
      if (head > X0) { od = `M${X0} ${RY}H${xe}M${X0} ${RY + RH}H${xe}`; if (head < CUTX) od += `M${xe} ${RY}V${RY + RH}`; }
      outline.setAttribute('d', od);
      let sh = '';
      for (let i = 0; i < 40; i++) { const x = X0 + ((i * 61 + V * t) % 1400); if (x < xe - 24 && x > X0 + 4 && t > 1) sh += `M${x.toFixed(1)} ${RY + 20}l18 -14`; }
      sheen.setAttribute('d', sh);

      // rollers
      SM.spin(rolls, t > 1 ? (V * (t - 1) / 16) * 57.3 : 0);

      // lehr zones, band, chevrons
      zones.forEach((z, i) => {
        const tz = 1 + (800 + i * 110 - X0) / V;
        z.setAttribute('opacity', (0.42 * E.out(seg(t, tz, tz + 0.6)) * (0.8 + 0.2 * Math.sin(t * 4 - i))).toFixed(3));
      });
      const an = E.out(seg(t, 8.0, 8.8)) * (1 - E.smooth(seg(t, 15.6, 16.4)));
      band.setAttribute('opacity', (an * (0.3 + 0.18 * Math.sin(t * 5))).toFixed(3));
      chev.forEach((c, i) => {
        const p = ((t * 130 + i * 190) % 570) / 570, x = 790 + p * 570;
        set(c, { d: `M${x.toFixed(1)} 892L${(x + 16).toFixed(1)} 904L${x.toFixed(1)} 916`, opacity: (an * Math.sin(p * Math.PI)).toFixed(3) });
      });

      // temperature bars and live marker
      bar1.setAttribute('opacity', E.out(seg(t, 1.2, 2.2)));
      bar2.setAttribute('opacity', E.out(seg(t, 7.2, 8.4)));
      const mx = Math.min(Math.max(head, 130), 1350);
      const mOp = E.out(seg(t, 1.4, 2.0)) * (1 - E.smooth(seg(t, 14.0, 14.8)));
      set(mark, { transform: `translate(${mx.toFixed(1)} 0)`, opacity: mOp });
      mTxt.textContent = Math.round(temp(mx)) + ' °C';

      // robot
      let ty = 660;
      [PS[1], PS[2], PS[3]].forEach((tcut) => {
        const dn = E.inOut(seg(t, tcut - 0.55, tcut - 0.1)), up = E.inOut(seg(t, tcut + 0.05, tcut + 0.55));
        ty = Math.min(ty, 660 + 140 * (dn - up) * 1 + 0 * 0);
        if (dn > 0 && up < 1) ty = 660 + 140 * (dn * (1 - up));
      });
      // tool descends only around a cut; it returns to rest between cuts
      let dip = 0;
      PS.slice(1).forEach((tcut) => { dip = Math.max(dip, E.inOut(seg(t, tcut - 0.55, tcut - 0.1)) * (1 - E.inOut(seg(t, tcut + 0.05, tcut + 0.55)))); });
      const pre = E.expoOut(seg(t, 15.2, 16.4)) * (1 - E.smooth(seg(t, 22.6, 23.6)));
      armFx(CUTX + (1 - pre) * 0, 660 + 140 * dip - pre * 0);
      const flash = [PS[1], PS[2], PS[3]].reduce((m, tc0) => Math.max(m, 1 - Math.min(1, Math.abs(t - tc0) / 0.35)), 0);
      let spd = ''; if (flash > 0.05) for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.4; spd += `M${CUTX} 796l${(Math.cos(a) * 30 * flash).toFixed(1)} ${(Math.sin(a) * 30 * flash).toFixed(1)}`; }
      sparks.setAttribute('d', spd);
      const tr = E.out(seg(t, 15.2, 15.8)) * (1 - E.smooth(seg(t, 16.8, 17.3)));
      cutLine.setAttribute('opacity', (tr * (0.6 + 0.4 * Math.sin(t * 12))).toFixed(3));
      robotRing.setAttribute('opacity', tr);

      // pieces
      pcs.forEach((p, k) => {
        const tcut = PS[k + 1];
        let x0, w, show = t >= PS[k];
        if (!show) { p.g.setAttribute('opacity', 0); return; }
        if (k === 3 || t < tcut) { x0 = CUTX; w = Math.min(PL, V * (t - PS[k])); }
        else { x0 = pieceX0(k, t); w = PL; }
        let vis = w > 0.5;
        if (k === 1 && t >= PS[2] + 0.48) vis = false;
        p.g.setAttribute('opacity', vis ? 1 : 0);
        set(p.r, { x: x0.toFixed(1), width: w.toFixed(1) });
        let g2 = ''; [0.2, 0.5].forEach((f) => { if (w * f + 24 < w) g2 += `M${(x0 + w * f).toFixed(1)} ${RY + RH - 4}l20 -18`; });
        p.gl.setAttribute('d', g2);
        if (p.cr) { const cx0 = x0 + w * 0.3; p.cr.setAttribute('d', w > 120 ? `M${cx0.toFixed(1)} ${RY}l10 8 l-6 7 l12 6 l-8 5` : ''); }
      });

      // inspection scan
      const scanNow = [1, 2, 3].reduce((m, k) => Math.max(m, t > PS[k] && t < PS[k] + 1.0 ? 1 : 0), 0);
      scanGlow.setAttribute('opacity', (scanNow * (0.14 + 0.1 * Math.sin(t * 30))).toFixed(3));
      scan.setAttribute('opacity', (0.3 + 0.7 * scanNow).toFixed(2));
      marks.forEach((m, i) => {
        const ts = PS[i + 1] + 0.48, u = E.backOut(seg(t, ts, ts + 0.4)) * (1 - E.smooth(seg(t, ts + 1.5, ts + 2.0)));
        set(m, { transform: `translate(${PASS_X} 590) scale(${(u || 0.001).toFixed(3)})`, opacity: u > 0.001 ? 1 : 0 });
      });

      // shards from defect sheet
      const tsh = PS[2] + 0.48, bx0 = pieceX0(1, tsh);
      shards.forEach((s) => {
        const tau = t - tsh;
        if (tau < 0) { s.el.setAttribute('opacity', 0); return; }
        const x = bx0 + s.u * PL + s.vx * Math.min(tau, 0.9), y0 = RY + 13, floor = 966 - s.off;
        const y = Math.min(floor, y0 + 0.5 * 760 * tau * tau);
        const land = y >= floor, rot = s.rot * Math.min(tau, 0.75);
        set(s.el, { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`, opacity: 1 });
      });
      retPath.setAttribute('stroke-dashoffset', (-t * 40).toFixed(1));
      retPath.setAttribute('opacity', (E.out(seg(t, tsh + 0.9, tsh + 1.5)) * 0.9).toFixed(3));

      // captions
      caps.forEach((c) => {
        const o = E.expoOut(seg(t, c.a, c.a + 0.8)) * (1 - E.smooth(seg(t, c.b - 0.5, c.b)));
        set(c.g, { opacity: o, transform: `translate(0 ${((1 - o) * 16).toFixed(1)})` });
      });
    }

    return { title: '03  Glass making', duration: 25, render };
  });
})();
