/* Scene 02 isometric: Batching and melting. 10 s. Four feeds load a belt, the furnace heats to 1700 C, molten glass runs out. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C, I = SM.iso;
  const { P, D, F, shade } = I;
  const S = 1.05, CXS = 722, CYS = 500, WY = 610;                       // art is scaled about its centre onto the wall
  const T = (x, y, z) => { const p = P(x, y, z); return [975 + S * (p[0] - CXS), WY + S * (p[1] - CYS)]; };
  const MATS = [
    { n: 'SILICA SAND', p: 70, c: C.SAND }, { n: 'SODA ASH', p: 15, c: '#f3efe3' },
    { n: 'LIMESTONE', p: 10, c: '#a39d90' }, { n: 'RECYCLED GLASS', p: 5, c: '#7fae98' }];
  const BX = [70, 180, 290, 400], BELT = [20, 82, 450, 128, 30, 38], V = 120, FUR = [480, 40, 0, 620, 200, 120];
  const HT = [0.2, 0.2, 0.2, 0.2].map((_, i) => MATS[i].p * 0.2);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join(''); };

  SM.defineScene('02i', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(202);
    const tf = `translate(975 ${WY}) scale(${S}) translate(${-CXS} ${-CYS})`;
    const ga = SM.g(idle, { transform: tf }), gf = SM.g(fx, { transform: tf });

    // ground slab
    SM.poly(ga, [P(0, 20, -20), P(780, 20, -20), P(780, 230, -20), P(0, 230, -20)], { closed: true, w: 1.6, ghost: true, fill: false, dash: '3 9', op: 0.5 });
    // belt with legs
    I.box(ga, [20, 82, 30, 450, 128, 38], { w: 2.4 });
    [60, 160, 260, 360, 440].forEach((x) => SM.line(ga, ...P(x, 128, 30), ...P(x, 128, -20), { w: 2 }));
    for (let x = 30; x < 450; x += 24) SM.line(ga, ...P(x, 82, 38), ...P(x, 128, 38), { w: 1, op: 0.4 });
    // bins, chutes
    BX.forEach((x, i) => {
      I.box(ga, [x - 36, 60, 88, x + 36, 150, 150], { w: 2.4, ghost: false });
      SM.poly(ga, [P(x - 36, 150, 88), P(x + 36, 150, 88), P(x + 10, 115, 52), P(x - 10, 115, 52)], { closed: true, w: 2, ghost: false, fill: false });
      [[x - 36, 60], [x + 36, 60]].forEach(([a, b]) => SM.line(ga, ...P(a, b, 88), ...P(a, b, -20), { w: 2, op: 0.6 }));
    });
    // furnace, chimney, spout trough
    I.box(ga, [500, 100, 120, 524, 124, 200], { w: 2.2, ghost: false });
    I.box(ga, FUR, { w: 2.8, ghost: false });
    I.box(ga, [620, 100, 40, 780, 140, 54], { w: 2.4, ghost: false });
    [640, 760].forEach((x) => SM.line(ga, ...P(x, 140, 40), ...P(x, 140, -20), { w: 2 }));
    // gas line
    SM.poly(ga, [P(490, 230, -20), P(490, 230, 12), P(520, 200, 12)], { w: 2, ghost: false, fill: false, dash: '3 8', op: 0.7 });
    const lp = T(250, 150, 190);
    SM.text(idle, lp[0], lp[1] - 80, '', { mono: true });
    // idle labels (screen space)
    const lab = (x, y, z, s, o) => { const p = T(x, y, z); SM.text(idle, p[0], p[1], s, Object.assign({ mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 3 }, o)); };
    lab(730, 185, 0, 'TO FLOAT BATH');
    lab(560, 215, -38, 'FURNACE');
    BX.forEach((x, i) => {
      const w = MATS[i].n.split(' ');
      const p = T(x - 10, 70, 215);
      SM.text(idle, p[0], p[1] - 34 - (w.length > 1 ? 24 : 0), MATS[i].p + '', { size: 50, weight: 800, anchor: 'middle' });
      w.forEach((s, k) => SM.text(idle, p[0], p[1] - 4 - (w.length - 1 - k) * 24, s, { mono: true, size: 19, anchor: 'middle', fill: 'var(--muted)', ls: 2 }));
    });
    // batch mix bar frame (screen space)
    const BXs = 330, BYs = 880, BW = 560;
    SM.text(idle, BXs, BYs - 18, 'BATCH MIX', { mono: true, size: 22, fill: 'var(--muted)', ls: 4 });
    SM.rrect ? null : null;
    SM.poly(idle, [[BXs, BYs], [BXs + BW, BYs], [BXs + BW, BYs + 34], [BXs, BYs + 34]], { closed: true, w: 2.2, ghost: false, fill: false });

    const ch = SM.chrome(idle, fx, { step: 2, title: 'BATCHING AND MELTING', sample: 'BATCHING SAMPLE', tag: 'PREPARE',
      copy: 'Raw materials are taken and prepared before glass making.', copyAt: 1.8, dur: 10,
      path: `M230 1056 C 300 940, 400 820, ${Math.round(T(40, 105, 34)[0])} ${Math.round(T(40, 105, 34)[1])}`,
      targets: [[...T(250, 105, 40), 200, 70]] });

    // ---- fx art (inside gf) ----
    const mk = (fill, w) => el('path', { fill, stroke: 'var(--ink)', 'stroke-width': w || 1.6, 'stroke-linejoin': 'round' }, gf);
    const layers = MATS.map((m) => ({ r: mk(shade(m.c, 0.74)), f: mk(shade(m.c, 0.9)), t: mk(m.c) }));
    const drops = MATS.map((m, i) => { const f = SM.dropField(20 + i, 7); return { f, e: Array.from({ length: 7 }, () => el('circle', { r: 3.2, fill: m.c, stroke: 'var(--ink)', 'stroke-width': 0.8 }, gf)) }; });
    // furnace window on the front (y = 200) face
    const WX0 = 500, WX1 = 600, WZ0 = 22, WZ1 = 92;
    const wq = (x, z) => P(x, 200, z);
    el('path', { d: D([wq(WX0, WZ0), wq(WX1, WZ0), wq(WX1, WZ1), wq(WX0, WZ1)]), fill: '#2a241f', stroke: 'var(--ink)', 'stroke-width': 2.4 }, gf);
    const melt = el('path', { fill: C.SAND, opacity: 0 }, gf);
    const surf = el('path', { fill: 'none', stroke: '#fff3d6', 'stroke-width': 2.4, opacity: 0, 'stroke-linecap': 'round' }, gf);
    const halo = el('path', { d: D([wq(WX0 - 6, WZ0 - 6), wq(WX1 + 6, WZ0 - 6), wq(WX1 + 6, WZ1 + 6), wq(WX0 - 6, WZ1 + 6)]), fill: 'none', stroke: C.MOLTEN, 'stroke-width': 5, opacity: 0 }, gf);
    const flames = [510, 550, 590].map(() => el('path', { fill: C.MOLTEN, stroke: 'var(--ink)', 'stroke-width': 1.4, opacity: 0 }, gf));
    const smoke = Array.from({ length: 8 }, () => el('circle', { fill: '#d8d1c3', stroke: 'var(--ink)', 'stroke-width': 1, opacity: 0 }, gf));
    // spout stream and trough fill
    const stream = el('path', { fill: C.MOLTEN, stroke: 'var(--ink)', 'stroke-width': 1.6, opacity: 0 }, gf);
    const trough = { r: mk(shade(C.MOLTEN, 0.74)), f: mk(shade(C.MOLTEN, 0.9)), t: mk(C.MOLTEN) };
    const lip = el('path', { fill: 'none', stroke: '#fff3d6', 'stroke-width': 2, opacity: 0, 'stroke-linecap': 'round' }, gf);
    // screen-space readouts
    const tp = T(560, 215, -38);
    const temp = SM.text(fx, tp[0], tp[1] + 38, '20 °C', { mono: true, size: 28, weight: 700, anchor: 'middle', fill: 'var(--accent)', ls: 2 });
    const bars = MATS.map((m) => el('rect', { y: BYs, height: 34, width: 0, fill: m.c, stroke: 'var(--ink)', 'stroke-width': 1.6 }, fx));
    const bv = Array.from({ length: 4 }, () => 0);

    const setBox = (o, b) => { const f = F(...b); ['r', 'f', 't'].forEach((k) => o[k].setAttribute('d', f[k].length ? D(f[k]) : '')); };
    const hideBox = (o) => ['r', 'f', 't'].forEach((k) => o[k].setAttribute('d', ''));
    const cumBelow = (i) => HT.slice(0, i).reduce((a, b) => a + b, 0);

    function render(t) {
      const fade = ch.update(t);
      let tot = 0;
      MATS.forEach((m, i) => {
        const ti = 1.2 + i * 0.7, te = ti + 1.5, x0 = BX[i];
        const head = Math.min(450, x0 + V * Math.max(0, t - ti)), tail = Math.min(450, x0 + V * Math.max(0, t - te));
        const on = t > ti && head > tail + 0.5;
        if (on) setBox(layers[i], [tail, BELT[1] + 6, BELT[5], head, BELT[3] - 6, BELT[5] + 0.001 + HT[i] + cumBelow(i) * 0 + 0]); else hideBox(layers[i]);
        // stack on top of the layers below (same x range sits on them)
        if (on) { const base = BELT[5] + cumBelow(i); setBox(layers[i], [tail, BELT[1] + 6, base, head, BELT[3] - 6, base + HT[i]]); }
        // falling grains
        const live = t > ti && t < te, g = drops[i];
        g.e.forEach((c, k) => {
          const f = g.f[k % g.f.length], p = ((t * 1.6 + f.p) % 1), z = lerp(70, BELT[5] + cumBelow(i) + HT[i], p);
          const pt = P(x0 + (f.u - 0.5) * 12, 115 + (f.u - 0.5) * 10, z);
          c.setAttribute('cx', pt[0].toFixed(1)); c.setAttribute('cy', pt[1].toFixed(1)); c.setAttribute('opacity', live ? 1 : 0);
        });
        bv[i] = E.out(seg(t, ti, te)) * m.p;
        tot += bv[i];
      });
      let off = 0;
      bars.forEach((r, i) => { const w = bv[i] / 100 * BW; r.setAttribute('x', BXs + off); r.setAttribute('width', Math.max(0, w)); off += w; });

      // furnace
      const hm = E.inOut(seg(t, 3.4, 6.2)), lvl = E.out(seg(t, 3.6, 5.6));
      const hz = WZ0 + (WZ1 - WZ0) * 0.78 * lvl;
      const col = mix(C.SAND, C.MOLTEN, E.smooth(seg(t, 4.4, 6.2)));
      melt.setAttribute('d', lvl > 0.01 ? D([wq(WX0 + 3, WZ0 + 2), wq(WX1 - 3, WZ0 + 2), wq(WX1 - 3, hz), wq(WX0 + 3, hz)]) : '');
      melt.setAttribute('fill', col); melt.setAttribute('opacity', lvl > 0.01 ? 1 : 0);
      const wob = Math.sin(t * 4) * 1.4;
      surf.setAttribute('d', lvl > 0.01 ? `M${wq(WX0 + 3, hz).map((v) => v.toFixed(1)).join(' ')}L${wq(WX1 - 3, hz + wob * 0.4).map((v) => v.toFixed(1)).join(' ')}` : '');
      surf.setAttribute('opacity', lvl);
      halo.setAttribute('opacity', 0.55 * E.smooth(seg(t, 4.6, 6.2)) * (0.8 + 0.2 * Math.sin(t * 9)));
      flames.forEach((f, i) => {
        const x = [510, 550, 590][i], h = (8 + 7 * Math.abs(Math.sin(t * 11 + i * 2.1))) * E.out(seg(t, 3.4, 3.9));
        const a = wq(x - 6, 4), b = wq(x + 6, 4), c = wq(x + wob * 0.6, 4 + h);
        f.setAttribute('d', h > 0.5 ? D([a, b, c]) : ''); f.setAttribute('opacity', h > 0.5 ? 1 : 0);
      });
      const cur = 20 + 1680 * hm;
      temp.textContent = Math.round(cur / 10) * 10 + ' °C';
      SM.set(temp, { opacity: 1 });
      smoke.forEach((c, k) => {
        const p = ((t * 0.35 + k / smoke.length) % 1), on = E.out(seg(t, 3.4, 4.2));
        const pt = P(512 + Math.sin(p * 6 + k) * 8 + p * 20, 112, 202 + p * 80);
        c.setAttribute('cx', pt[0].toFixed(1)); c.setAttribute('cy', pt[1].toFixed(1)); c.setAttribute('r', (5 + p * 12).toFixed(1));
        c.setAttribute('opacity', (on * (1 - p) * 0.9).toFixed(2));
      });

      // molten out
      const so = E.out(seg(t, 6.0, 6.5)), fillU = E.inOut(seg(t, 6.2, 8.8));
      const xe = 620 + 150 * fillU;
      stream.setAttribute('d', so > 0.01 ? D([P(616, 116, 60), P(626, 116, 60), P(xe < 640 ? 640 : Math.min(xe, 640), 124, 54), P(618, 124, 54)]) : '');
      stream.setAttribute('opacity', so * (1 - E.smooth(seg(t, 8.6, 8.9))));
      if (fillU > 0.01) setBox(trough, [620, 104, 54, xe, 136, 55.5]); else hideBox(trough);
      lip.setAttribute('d', fillU > 0.01 ? `M${P(620, 104, 55.5).map((v) => v.toFixed(1)).join(' ')}L${P(xe, 104, 55.5).map((v) => v.toFixed(1)).join(' ')}` : '');
      lip.setAttribute('opacity', fillU > 0.01 ? 0.8 : 0);
    }
    return { title: '02i  Batching and melting (isometric)', duration: 10, render };
  });
})();
