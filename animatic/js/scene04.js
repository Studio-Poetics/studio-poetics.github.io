/* Scene 04: Surface prep. 12 s. Wash sprays, then polishing discs with water and cerium oxide. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C;
  const GY = 990, CY = 829, LEN = 420, NZ = [560, 700, 840], DX = [1090, 1230, 1370];
  SM.defineScene('04', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(404);
    SM.ground(idle, GY);
    const xs = SM.railIdle(idle, 120, 1830, CY, GY);
    NZ.forEach((x) => SM.nozzle(idle, x, 560, 700));
    SM.line(idle, NZ[0], 560, NZ[2], 560, { w: 3 });
    SM.text(idle, 700, 524, 'WASH SPRAYS', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    // collector tray
    SM.poly(idle, [[480, 900], [940, 900], [900, 970], [520, 970]], { closed: true, fill: true, w: 3 });
    SM.hatch(idle, [[500, 908], [920, 908], [892, 962], [528, 962]], 60, 13, { op: 0.3, w: 1 });
    SM.text(idle, 710, 1016, 'WATER COLLECTED AND RECYCLED', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 2 });
    // discs
    SM.line(idle, DX[0] - 60, 520, DX[2] + 60, 520, { w: 3.2 });
    DX.forEach((x) => { SM.line(idle, x, 520, x, 690, { w: 3 }); SM.circle(idle, x, 738, 52, { fill: true, w: 3, ghost: false }); });
    SM.text(idle, 1230, 484, 'POLISHING DISCS', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    SM.nozzle(idle, 1480, 600, 700); SM.line(idle, 1480, 520, 1480, 600, { w: 2.6 });
    SM.text(idle, 1480, 568, 'WATER + CERIUM OXIDE', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 2 });
    // resting sheet
    SM.rrect(idle, 540, CY - 36, LEN, 20, 1, { w: 2.2, ghost: false, op: 0.6 });

    const ch = SM.chrome(idle, fx, { step: 4, title: 'SURFACE PREP', sample: 'MIRROR SAMPLE', tag: 'CLEAN AND POLISH',
      copy: 'Fine sprays wash the entire surface evenly and polishing discs rotate over the glass sheet and water+ cerium oxide is also sprayed.',
      dur: 12, path: 'M230 1056 C 300 900, 450 700, 560 620', targets: [[700, 780, 280, 70]] });

    const rolls = SM.rollerSet(fx, xs, CY, 16);
    const sheet = SM.sheetFx(fx, CY, LEN, 0);
    const sprays = NZ.map((x, i) => SM.sprayFx(fx, x, 700, CY - 36, 70, 40 + i, C.WATER, 12));
    const cer = SM.sprayFx(fx, 1480, 700, CY - 36, 50, 55, '#e8c9c0', 10);
    const dirt = []; { const r = SM.rng(9); for (let i = 0; i < 34; i++) dirt.push({ u: r(), v: r(), e: el('circle', { r: 2 + r() * 2.4, fill: '#8a7a62' }, fx) }); }
    const discs = DX.map((x) => { const g = SM.g(fx); g.setAttribute('transform', `translate(${x} 738)`); const r = SM.g(g); el('circle', { r: 50, fill: '#e6e0d3', stroke: 'var(--ink)', 'stroke-width': 3 }, r); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; el('path', { d: `M${Math.cos(a) * 16} ${Math.sin(a) * 16}L${Math.cos(a) * 42} ${Math.sin(a) * 42}`, stroke: 'var(--ink)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, r); } return r; });
    const pool = el('path', { fill: C.WATER, opacity: 0 }, fx);
    const rec = el('path', { d: 'M520 940 C 420 940 380 940 300 940 L300 880', fill: 'none', stroke: C.WATER, 'stroke-width': 4, 'stroke-dasharray': '10 12', opacity: 0 }, fx);
    const shine = el('rect', { y: CY - 36, height: 20, fill: '#fff', opacity: 0 }, fx);

    function render(t) {
      const fade = ch.update(t);
      const m1 = E.inOut(seg(t, 1.0, 3.0)), m2 = E.inOut(seg(t, 6.0, 8.3));
      const l = lerp(110, 540, m1) + (1040 - 540) * m2;
      sheet.set(l, []);
      const rotv = (m1 * 430 + m2 * 500) / 16 * 57.3 * 0.5;
      SM.spin(rolls, rotv);
      sprays.forEach((s, i) => s(t, E.out(seg(t, 3.0 + i * 0.3, 3.6 + i * 0.3)) * (1 - E.out(seg(t, 5.4 + i * 0.15, 6.0 + i * 0.15)))));
      cer(t, E.out(seg(t, 7.8, 8.4)) * (1 - E.out(seg(t, 10.2, 10.8))));
      dirt.forEach((d) => {
        const x = l + 12 + d.u * (LEN - 24), clean = (x > NZ[0] - 30 && t > 3.4 + (x - NZ[0]) / 400) ? 1 : 0;
        const op = Math.max(0, E.out(seg(t, 0.2, 0.8)) * (1 - E.smooth(seg(t, 4.0 + d.u * 1.2, 4.8 + d.u * 1.2))));
        SM.set(d.e, { cx: x.toFixed(1), cy: (CY - 40 + d.v * 4).toFixed(1), opacity: op });
      });
      discs.forEach((r, i) => { const on = E.out(seg(t, 7.8, 8.4)); r.setAttribute('transform', `rotate(${((t - 7.8) * 260 * (i % 2 ? -1 : 1) * on).toFixed(1)})`); });
      const wet = E.out(seg(t, 3.4, 4.2)) * (1 - E.smooth(seg(t, 5.8, 6.6)));
      SM.set(pool, { d: 'M520 900H940L915 936H545Z', opacity: 0.55 * wet });
      rec.setAttribute('opacity', wet); rec.setAttribute('stroke-dashoffset', (-t * 30).toFixed(1));
      SM.set(shine, { x: Math.max(l, 1020 - 30).toFixed(1), width: Math.max(0, l + LEN - (1020 - 30)), opacity: 0.55 * E.out(seg(t, 8.8, 9.6)) * 0 + 0.25 * E.out(seg(t, 8.8, 9.6)) });
    }
    return { title: '04  Surface prep', duration: 12, render };
  });
})();
