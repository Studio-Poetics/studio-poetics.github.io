/* Scene 02: Batching and melting. 10 s.
 * 0-1 trigger, 1.2-4.2 four feeds drop on the belt (70/15/10/5), 3.4-6.2 furnace to 1700 C,
 * 6.0-8.8 molten glass runs out toward the float bath, 8.8-10 reset fade.
 */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C, set = SM.set;
  const GY = 990;
  const MATS = [
    { name: 'SILICA SAND', pct: 70, col: C.SAND, n: 42 },
    { name: 'SODA ASH', pct: 15, col: '#f3efe3', n: 9 },
    { name: 'LIMESTONE', pct: 10, col: '#a39d90', n: 6 },
    { name: 'RECYCLED GLASS', pct: 5, col: '#7fae98', n: 3 },
  ];
  const BX = [190, 365, 540, 715];
  const BELT_Y = 700, SPEED = 260, END_X = 895;

  SM.defineScene('02', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(202);

    /* ---------- IDLE ---------- */
    const G = [[0, GY], [1950, GY], [1950, 1200], [0, 1200]];
    SM.poly(idle, G, { closed: true, fill: true, w: 2.8, ghost: true });
    SM.stipple(idle, G, 480, { op: 0.5 });
    SM.hatch(idle, [[0, GY + 6], [1950, GY + 6], [1950, GY + 50], [0, GY + 50]], 0, 9, { op: 0.3 });

    // bins on a frame
    BX.forEach((cx) => {
      const bin = [[cx - 70, 360], [cx + 70, 360], [cx + 70, 590], [cx + 20, 650], [cx - 20, 650], [cx - 70, 590]];
      SM.poly(idle, bin, { closed: true, fill: true, w: 3 });
      SM.hatch(idle, [[cx - 66, 366], [cx - 36, 366], [cx - 36, 590], [cx - 66, 590]], 62, 9, { op: 0.35, w: 1.1 });
      SM.line(idle, cx - 76, 360, cx + 76, 360, { w: 4 });
      SM.line(idle, cx - 70, 470, cx + 70, 470, { w: 1.3, ghost: false, op: 0.5 });
      SM.rrect(idle, cx - 28, 648, 56, 16, 3, { fill: true, w: 2, ghost: false });
      SM.line(idle, cx - 62, 592, cx - 62, GY, { w: 1.8, op: 0.8 });
      SM.line(idle, cx + 62, 592, cx + 62, GY, { w: 1.8, op: 0.8 });
    });
    SM.line(idle, 110, 596, 800, 596, { w: 2.4 });
    SM.line(idle, 110, 880, 800, 880, { w: 1.4, op: 0.5, ghost: false });

    // conveyor
    const belt = [[110, BELT_Y], [905, BELT_Y], [905, BELT_Y + 26], [110, BELT_Y + 26]];
    SM.poly(idle, belt, { closed: true, fill: true, w: 3 });
    [[122, BELT_Y + 13, 22], [893, BELT_Y + 13, 22]].forEach(([x, y, r]) => { SM.circle(idle, x, y, r, { fill: true, w: 2.6 }); SM.circle(idle, x, y, 6, { w: 1.6, ghost: false }); });
    [200, 500, 800].forEach((x) => { SM.line(idle, x, BELT_Y + 26, x - 18, GY, { w: 2.2 }); SM.line(idle, x, BELT_Y + 26, x + 18, GY, { w: 2.2 }); SM.line(idle, x - 14, 850, x + 14, 850, { w: 1.4, ghost: false }); });

    // hopper
    const hop = [[860, 690], [1040, 690], [1040, 740], [985, 840], [935, 840], [880, 740], [860, 740]];
    SM.poly(idle, hop, { closed: true, fill: true, w: 3.2 });
    SM.hatch(idle, [[864, 696], [900, 696], [938, 836], [900, 760], [864, 740]], 64, 9, { op: 0.35, w: 1.1 });
    SM.line(idle, 850, 690, 1050, 690, { w: 4.4 });
    SM.rrect(idle, 940, 850, 175, 38, 12, { fill: true, w: 2.8 });
    for (let i = 0; i < 6; i++) SM.line(idle, 960 + i * 28, 852, 970 + i * 28, 886, { w: 1.2, ghost: false, op: 0.5 });
    SM.line(idle, 950, 842, 950, 850, { w: 2 }); SM.line(idle, 975, 842, 975, 850, { w: 2 });
    SM.line(idle, 900, 840, 900, GY, { w: 2.2 }); SM.line(idle, 1020, 740, 1020, GY, { w: 2.2 });

    // furnace
    const shell = [[1060, GY], [1060, 600], [1120, 540], [1560, 540], [1620, 600], [1620, GY]];
    SM.poly(idle, shell, { closed: true, fill: true, w: 3.6 });
    SM.hatch(idle, shell, 52, 12, { op: 0.4 });
    const chamber = [[1110, 940], [1110, 640], [1150, 600], [1530, 600], [1570, 640], [1570, 940]];
    SM.poly(idle, chamber, { closed: true, fill: true, w: 2.6 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
      const bx = 1074 + c * 70 + (r % 2) * 20, by = 560 + r * 60;
      if (by < 960) SM.line(idle, 1064, by + 56, 1058, by + 56, { w: 0.1, ghost: false, op: 0 });
    }
    for (let y = 640; y < 960; y += 40) { SM.line(idle, 1062, y, 1106, y, { w: 1.2, ghost: false, op: 0.45 }); SM.line(idle, 1574, y, 1618, y, { w: 1.2, ghost: false, op: 0.45 }); }
    SM.line(idle, 1110, 840, 1570, 840, { w: 1.6, op: 0.7 }); // melt line
    SM.hatch(idle, [[1112, 842], [1568, 842], [1568, 938], [1112, 938]], 8, 14, { op: 0.28, w: 1 });
    // gas line and burners
    SM.line(idle, 1130, 505, 1530, 505, { w: 4.4 });
    SM.line(idle, 1130, 505, 1130, 470, { w: 3 }); SM.circle(idle, 1130, 462, 12, { fill: true, w: 2.2 });
    [1190, 1300, 1410, 1500].forEach((x) => {
      SM.line(idle, x, 505, x, 640, { w: 5.5 });
      SM.rrect(idle, x - 13, 520, 26, 18, 3, { fill: true, w: 2, ghost: false });
      SM.poly(idle, [[x - 12, 628], [x + 12, 628], [x + 7, 642], [x - 7, 642]], { closed: true, fill: true, w: 2, ghost: false });
    });
    // chimney
    const chim = [[1536, 540], [1536, 230], [1596, 230], [1596, 540]];
    SM.poly(idle, chim, { closed: true, fill: true, w: 3.2 });
    for (let y = 250; y < 530; y += 28) SM.line(idle, 1538, y, 1594, y, { w: 1.2, ghost: false, op: 0.5 });
    SM.line(idle, 1526, 230, 1606, 230, { w: 4 });
    // spout and trough
    SM.poly(idle, [[1620, 888], [1700, 888], [1700, 930], [1620, 930]], { closed: true, fill: true, w: 2.6 });
    SM.poly(idle, [[1700, 898], [1950, 898], [1950, 944], [1700, 944]], { closed: true, fill: true, w: 2.6 });
    SM.line(idle, 1700, 920, 1950, 920, { w: 1.2, ghost: false, op: 0.45 });
    [1760, 1880].forEach((x) => { SM.line(idle, x, 944, x - 12, GY, { w: 2.2 }); SM.line(idle, x, 944, x + 12, GY, { w: 2.2 }); });
    SM.text(idle, 1690, 862, 'TO FLOAT BATH', { mono: true, size: 20, fill: 'var(--muted)', ls: 3 });
    SM.text(idle, 400, 984, '', {});

    const C0 = SM.chrome(idle, fx, {
      step: 2, title: 'BATCHING AND MELTING', sample: 'BATCHING SAMPLE', tag: 'PREPARE',
      copy: 'Raw materials are taken and prepared before glass making.', copyAt: 1.8, dur: 10,
      path: 'M230 1056 C 240 960, 160 820, 130 706',
      targets: [[500, 690, 440, 90], [950, 770, 130, 120]],
    });

    /* ---------- FX ---------- */
    // ratio bar
    SM.text(fx, 115, 200, 'BATCH MIX', { mono: true, size: 20, fill: 'var(--muted)', ls: 4 });
    const barX = 115, barW = 675, segs = [];
    { let x0 = barX; MATS.forEach((m) => { const w = barW * m.pct / 100; const r = el('rect', { x: x0, y: 212, width: 0, height: 28, fill: m.col, stroke: 'var(--ink)', 'stroke-width': 1.8 }, fx); segs.push({ r, x0, w }); x0 += w; }); }

    // bin fills and labels
    const fills = MATS.map((m) => el('path', { fill: m.col, stroke: 'none', opacity: 0.9 }, fx));
    const labels = MATS.map((m, i) => {
      const g = SM.g(fx);
      SM.text(g, BX[i], 318, m.pct + '%', { size: 46, weight: 800, anchor: 'middle' });
      SM.text(g, BX[i], 345, m.name, { mono: true, size: 17, anchor: 'middle', fill: 'var(--muted)', ls: 1 });
      return g;
    });

    // particles
    const parts = [];
    {
      const r = SM.rng(5);
      const types = []; MATS.forEach((m, k) => { for (let i = 0; i < m.n; i++) types.push(k); });
      for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
      types.forEach((k, i) => {
        const jx = (r() - 0.5) * 30;
        const t0 = 1.2 + i * 0.05;
        parts.push({ k, t0, jx, j: r(), j2: r(), rot: r() * 90, s: k === 3 ? 7 : k === 0 ? 4.2 : 5.2 });
      });
    }
    const pEls = parts.map((p) => {
      const m = MATS[p.k];
      return p.k === 3 || p.k === 2
        ? el('rect', { width: p.s * 2, height: p.s * 1.7, fill: m.col, stroke: 'var(--ink)', 'stroke-width': 1.4 }, fx)
        : el('circle', { r: p.s, fill: m.col, stroke: 'var(--ink)', 'stroke-width': p.k === 1 ? 1.4 : 0.8 }, fx);
    });
    function partPos(p, t) {
      const cx = BX[p.k] + p.jx * 0.5, dt = t - p.t0;
      if (dt < 0) return null;
      const FALL = 0.22;
      if (dt < FALL) { const u = dt / FALL; return [cx, lerp(660, BELT_Y - p.s - 2, u * u)]; }
      const tBelt = (END_X - 10 - cx) / SPEED;
      const db = dt - FALL;
      if (db < tBelt) return [cx + SPEED * db, BELT_Y - p.s - 2 - (p.j2 * 8)];
      const bx = END_X - 10 + p.j * 20, by = BELT_Y - p.s - 2 - (p.j2 * 8);
      const dh = db - tBelt, HT = 0.5;
      if (dh < HT) { const u = dh / HT; return [bx + (962 - bx + (p.j - 0.5) * 30) * u * u, lerp(by, 832 - p.j2 * 24, u * u)]; }
      const dp = dh - HT, PT = 0.75;
      if (dp < PT) { const u = E.inOut(dp / PT); return [lerp(962 + (p.j - 0.5) * 30, 1130, u), lerp(832 - p.j2 * 24, 868 + (p.j - 0.5) * 12, u)]; }
      return null;
    }

    // belt marks (cleats) moving
    const cleats = []; for (let i = 0; i < 40; i++) cleats.push(el('line', { stroke: 'var(--ink)', 'stroke-width': 1.6, opacity: 0.5 }, fx));
    const driveEls = [];
    [[122, BELT_Y + 13], [893, BELT_Y + 13]].forEach(([x, y]) => { const g = SM.g(fx); g.setAttribute('transform', `translate(${x} ${y})`); const r = SM.g(g); SM.circle(r, 0, 0, 22, { fill: true, w: 2.6, ghost: false }); for (let i = 0; i < 3; i++) { const a = SM.rad(i * 60); SM.line(r, Math.cos(a) * -19, Math.sin(a) * -19, Math.cos(a) * 19, Math.sin(a) * 19, { w: 1.6, ghost: false }); } driveEls.push(r); });
    const beltGlow = el('rect', { x: 110, y: BELT_Y, width: 795, height: 26, fill: C.HOT, opacity: 0 }, fx);
    const hopGlow = el('path', { d: 'M860 690 L1040 690 L1040 740 L985 840 L935 840 L880 740 L860 740Z', fill: C.HOT, opacity: 0 }, fx);

    // furnace colour layers
    const glow = el('path', { d: 'M1110 840 L1110 640 L1150 600 L1530 600 L1570 640 L1570 840Z', fill: C.MOLTEN, opacity: 0 }, fx);
    const pool = el('path', { d: 'M1110 840 L1570 840 L1570 940 L1110 940Z', fill: '#cfc2a0', opacity: 0.95 }, fx);
    const poolLine = el('path', { stroke: 'var(--ink)', 'stroke-width': 1.4, fill: 'none', opacity: 0.55 }, fx);
    const flames = [1190, 1300, 1410, 1500].map(() => ({ o: el('path', { fill: C.HOT, opacity: 0 }, fx), i: el('path', { fill: '#ffd27a', opacity: 0 }, fx) }));
    const bub = []; { const r = SM.rng(88); for (let i = 0; i < 16; i++) bub.push({ x: 1140 + r() * 400, ph: r(), r: 3 + r() * 5 }); }
    const bubEls = bub.map(() => el('circle', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.2 }, fx));
    const temp = SM.g(fx);
    const tNum = SM.text(temp, 1340, 452, '20 °C', { size: 60, weight: 800, anchor: 'middle', fill: C.HOT });
    SM.text(temp, 1340, 408, 'FURNACE', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 5 });

    // smoke
    const smoke = []; { const r = SM.rng(19); for (let i = 0; i < 18; i++) smoke.push({ t0: 4.4 + i * 0.22, dx: (r() - 0.3) * 120, dy: -170 - r() * 90, r: 18 + r() * 24 }); }
    const smokeEls = smoke.map(() => el('circle', { r: 1, fill: '#e4ded2', stroke: 'var(--ink)', 'stroke-width': 1.4, opacity: 0 }, fx));

    // molten run-off
    const runPath = el('path', { fill: 'none', stroke: C.MOLTEN, 'stroke-width': 18, 'stroke-linecap': 'round' }, fx);
    const runCore = el('path', { fill: 'none', stroke: '#ffe0a0', 'stroke-width': 7, 'stroke-linecap': 'round' }, fx);
    const lead = []; { const r = SM.rng(41); for (let i = 0; i < 14; i++) lead.push({ t0: 7.2 + i * 0.1, y: 904 + (r() - 0.5) * 8, v: 260 + r() * 140 }); }
    const leadEl = el('path', { stroke: '#ffe0a0', 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }, fx);

    function render(t) {
      const fade = C0.update(t);

      // ratio bar
      segs.forEach((s, i) => { const u = E.expoOut(seg(t, 1.0 + i * 0.35, 1.8 + i * 0.35)); s.r.setAttribute('width', (s.w * u).toFixed(1)); });
      // bins
      MATS.forEach((m, i) => {
        const drain = (m.pct / 70) * 70 * seg(t, 1.2, 4.2);
        const yl = 372 + drain * 0.9;
        fills[i].setAttribute('d', `M${BX[i] - 68} ${yl.toFixed(1)}L${BX[i] + 68} ${yl.toFixed(1)}L${BX[i] + 68} 590L${BX[i] + 19} 646L${BX[i] - 19} 646L${BX[i] - 68} 590Z`);
        const lu = E.expoOut(seg(t, 1.1 + i * 0.25, 1.9 + i * 0.25));
        set(labels[i], { opacity: lu, transform: `translate(0 ${((1 - lu) * 14).toFixed(1)})` });
      });
      // belt cleats
      const off = (t * SPEED) % 40;
      const run = seg(t, 1.0, 6.0) * (1 - seg(t, 6.0, 6.6));
      cleats.forEach((c, i) => { const x = 110 + i * 40 + (run > 0 ? off : 0); const xx = x > 905 ? x - 800 : x; set(c, { x1: xx, x2: xx, y1: BELT_Y + 4, y2: BELT_Y + 22, opacity: 0.5 }); });
      driveEls.forEach((r) => r.setAttribute('transform', `rotate(${(t * SPEED / 22 * 57.3 % 360).toFixed(1)})`));
      // highlight
      const hl = E.out(seg(t, 0.3, 0.8)) * (1 - E.smooth(seg(t, 1.2, 2.2)));
      const pul = 0.5 + 0.5 * Math.sin(t * 14);
      beltGlow.setAttribute('opacity', (hl * (0.12 + pul * 0.22)).toFixed(3));
      hopGlow.setAttribute('opacity', (hl * (0.12 + pul * 0.22)).toFixed(3));

      // particles
      parts.forEach((p, i) => {
        const pos = partPos(p, t), e = pEls[i];
        if (!pos) { e.setAttribute('opacity', 0); return; }
        e.setAttribute('opacity', 1);
        if (e.tagName === 'circle') { e.setAttribute('cx', pos[0].toFixed(1)); e.setAttribute('cy', pos[1].toFixed(1)); }
        else { e.setAttribute('x', (pos[0] - p.s).toFixed(1)); e.setAttribute('y', (pos[1] - p.s * 0.85).toFixed(1)); e.setAttribute('transform', `rotate(${(p.rot + t * 90).toFixed(0)} ${pos[0].toFixed(1)} ${pos[1].toFixed(1)})`); }
      });

      // furnace heating
      const heat = E.smooth(seg(t, 3.4, 5.6));
      const melt = E.smooth(seg(t, 4.6, 6.4));
      const white = E.smooth(seg(t, 6.0, 8.2));
      glow.setAttribute('opacity', (heat * 0.38).toFixed(3));
      const base = SM.mixColor([207, 194, 160], [255, 120, 40], melt);
      pool.setAttribute('fill', white > 0 ? SM.mixColor([255, 120, 40], [255, 176, 80], white) : base);
      let pd = 'M1112 ' + 842; for (let x = 1112; x <= 1568; x += 12) pd += `L${x} ${(842 + Math.sin(x * 0.04 + t * 3) * 3 * melt).toFixed(1)}`;
      poolLine.setAttribute('d', pd);
      const on = E.expoOut(seg(t, 3.4, 3.9));
      flames.forEach((f, i) => {
        const x = [1190, 1300, 1410, 1500][i];
        const L = on * (96 + 14 * Math.sin(t * 17 + i * 2) + 8 * Math.sin(t * 31 + i)) + 4;
        const d = (w, l) => `M${x - w} 642Q${x - w * 1.5} ${642 + l * 0.5} ${x + Math.sin(t * 23 + i) * 5} ${642 + l}Q${x + w * 1.5} ${642 + l * 0.5} ${x + w} 642Z`;
        set(f.o, { d: d(11, L), opacity: on > 0.01 ? 0.92 : 0 });
        set(f.i, { d: d(5, L * 0.62), opacity: on > 0.01 ? 0.95 : 0 });
      });
      bub.forEach((b, i) => {
        const u = (t * 0.7 + b.ph) % 1;
        set(bubEls[i], { cx: b.x + Math.sin(u * 9 + i) * 6, cy: 934 - u * 86, r: b.r * (0.5 + u * 0.5), opacity: melt * (1 - u) * 0.8 });
      });
      const deg = Math.round(lerp(20, 1700, E.expoOut(seg(t, 3.8, 6.2))));
      temp.setAttribute('opacity', E.out(seg(t, 3.6, 4.2)));
      tNum.textContent = deg + ' °C';

      // smoke
      smoke.forEach((s, i) => {
        const u = seg(t, s.t0, s.t0 + 2.2), e = E.out(u);
        set(smokeEls[i], { cx: 1566 + s.dx * e * 0.6, cy: 226 + s.dy * e, r: 6 + s.r * e, opacity: u > 0 && u < 1 ? 0.7 * (1 - u) : 0 });
      });

      // molten run-off along spout and trough
      const reach = E.inOut(seg(t, 6.0, 8.6));
      const x1 = lerp(1620, 1950, reach);
      const runD = reach > 0.002 ? `M1590 909L${x1.toFixed(1)} 909` : '';
      set(runPath, { d: runD, opacity: 0.95 });
      set(runCore, { d: runD, opacity: 0.9 });
      let ld = '';
      lead.forEach((p) => { const dt = t - p.t0; if (dt < 0 || dt > 1.6) return; const x = 1640 + p.v * dt * 1.1; if (x > 1950) return; ld += `M${x.toFixed(1)} ${p.y.toFixed(1)}l-14 0`; });
      leadEl.setAttribute('d', ld);
    }

    return { title: '02  Batching and melting', duration: 10, render };
  });
})();
