/* Scene 04 isometric: Surface prep. 12 s. Wash sprays, then polishing discs with water and cerium oxide. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C, I = SM.iso;
  const { P, W, GH, SZ, LEN, Y0, Y1, D, ring } = I;
  const NZ = [232, 305, 379], DX = [511, 584, 658], CER = 716, DZ = 47, DR = 32, CERC = '#e8c9c0';
  const PIPE = [[200, W / 2, -50], [130, W / 2, -50], [130, W / 2, GH + 16], [379, W / 2, GH + 16]];
  const pipeD = 'M' + PIPE.map((p) => P(...p).map((v) => v.toFixed(1)).join(' ')).join('L');

  SM.defineScene('04i', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(404);
    const xs = I.lineIdle(idle);
    // collector tray under the belt, then redraw the front leg that crosses it
    I.box(idle, [200, -8, -60, 470, W + 8, -40], { w: 2.6 });
    SM.line(idle, ...P(300, W + 16, -16), ...P(300, W + 16, I.ZG), { w: 2.4 });
    const tp = P(335, W + 8, -50);
    SM.text(idle, tp[0] - 60, tp[1] + 120, 'WATER COLLECTED AND RECYCLED', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 2 });
    SM.poly(idle, PIPE.map((p) => P(...p)), { w: 1.6, ghost: false, dash: '3 9', op: 0.6 });
    I.box(idle, [484, Y0, 9, 484 + LEN, Y1, SZ], { w: 2.2, ghost: false, fill: 'none' });
    NZ.forEach((x) => I.gantryIdle(idle, x));
    DX.forEach((x) => I.gantryIdle(idle, x));
    I.gantryIdle(idle, CER);
    I.label(idle, NZ[1], 'WASH SPRAYS');
    I.label(idle, DX[1], 'POLISHING DISCS');
    I.label(idle, CER, 'WATER + CERIUM OXIDE');
    const shaft = (g, x, ghost) => { SM.line(g, ...P(x, W / 2, GH), ...P(x, W / 2, DZ), { w: 3, ghost }); };
    NZ.forEach((x) => I.nozzle(idle, x, true));
    I.nozzle(idle, CER, true);
    DX.forEach((x) => { shaft(idle, x, true); SM.poly(idle, ring(x, W / 2, DZ, DR), { closed: true, fill: true, w: 2.6, ghost: false }); });

    const ch = SM.chrome(idle, fx, { step: 4, title: 'SURFACE PREP', sample: 'MIRROR SAMPLE', tag: 'CLEAN AND POLISH',
      copy: 'Fine sprays wash the entire surface evenly and polishing discs rotate over the glass sheet and water+ cerium oxide is also sprayed.',
      dur: 12, path: `M230 1056 C 300 900, ${Math.round(P(NZ[0], W + 30, 30)[0] - 260)} 800, ${Math.round(P(NZ[0], W + 30, 30)[0])} ${Math.round(P(NZ[0], W + 30, 30)[1])}`,
      targets: [[...P(NZ[1], W / 2, SZ), 200, 70]] });

    const pool = el('path', { fill: C.WATER, opacity: 0 }, fx);
    const rec = el('path', { d: pipeD, fill: 'none', stroke: C.WATER, 'stroke-width': 4, 'stroke-dasharray': '10 12', opacity: 0 }, fx);
    const spokes = I.rollSpokes(fx, xs);
    const sheet = I.sheet(fx, 0);
    const dirt = []; { const r = SM.rng(9); for (let i = 0; i < 34; i++) dirt.push({ u: r(), v: r(), e: el('circle', { r: 2 + r() * 2.4, fill: '#8a7a62' }, fx) }); }
    const shine = el('path', { fill: '#fff', opacity: 0 }, fx);
    const sprays = NZ.map((x, i) => I.spray(fx, x, C.WATER, 40 + i, 12));
    const cer = I.spray(fx, CER, CERC, 55, 10);
    NZ.forEach((x) => I.nozzle(fx, x, false));
    I.nozzle(fx, CER, false);
    const discs = DX.map((x) => {
      shaft(fx, x, false);
      el('path', { d: D(ring(x, W / 2, DZ, DR)), fill: '#e6e0d3', stroke: 'var(--ink)', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, fx);
      return el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, fx);
    });
    const poolD = D([P(210, 6, -40), P(460, 6, -40), P(460, W - 6, -40), P(210, W - 6, -40)]);

    function render(t) {
      const fade = ch.update(t);
      const m1 = E.inOut(seg(t, 1.0, 3.0)), m2 = E.inOut(seg(t, 6.0, 8.3));
      const l = lerp(-5, 221, m1) + (484 - 221) * m2;
      sheet.set(l, []);
      spokes(-(l + 5) / 9);
      sprays.forEach((s, i) => s(t, E.out(seg(t, 3.0 + i * 0.3, 3.6 + i * 0.3)) * (1 - E.out(seg(t, 5.4 + i * 0.15, 6.0 + i * 0.15)))));
      cer(t, E.out(seg(t, 7.8, 8.4)) * (1 - E.out(seg(t, 10.2, 10.8))));
      dirt.forEach((d) => {
        const x = l + 8 + d.u * (LEN - 16), y = lerp(Y0 + 10, Y1 - 10, d.v), p = P(x, y, SZ);
        const op = E.out(seg(t, 0.2, 0.8)) * (1 - E.smooth(seg(t, 4.0 + d.u * 1.2, 4.8 + d.u * 1.2)));
        SM.set(d.e, { cx: p[0].toFixed(1), cy: p[1].toFixed(1), opacity: op });
      });
      const on = E.out(seg(t, 7.8, 8.4));
      discs.forEach((p, i) => {
        const th = (t - 7.8) * 4.5 * (i % 2 ? -1 : 1) * on;
        let d = ''; for (let k = 0; k < 8; k++) { const a = th + k * Math.PI / 4, c = P(DX[i], W / 2, DZ), e = P(DX[i] + Math.cos(a) * DR * 0.85, W / 2 + Math.sin(a) * DR * 0.85, DZ); d += `M${c[0].toFixed(1)} ${c[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; }
        p.setAttribute('d', d);
      });
      const wet = E.out(seg(t, 3.4, 4.2)) * (1 - E.smooth(seg(t, 5.8, 6.6)));
      SM.set(pool, { d: poolD, opacity: 0.45 * wet });
      rec.setAttribute('opacity', wet); rec.setAttribute('stroke-dashoffset', (t * 30).toFixed(1));
      const a = Math.max(l, 457), b = l + LEN;
      shine.setAttribute('d', b - a > 1 ? D([P(a, Y0, SZ), P(b, Y0, SZ), P(b, Y1, SZ), P(a, Y1, SZ)]) : '');
      shine.setAttribute('opacity', 0.35 * E.out(seg(t, 8.8, 9.6)));
    }
    return { title: '04i  Surface prep (isometric)', duration: 12, render };
  });
})();
