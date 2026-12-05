/* Scene 01 isometric: Silica sand mining and loading. 10 s. An excavator digs the bank twice and loads a truck. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, C = SM.C, I = SM.iso;
  const { D, F, shade, ring } = I;
  const OXW = 212, OYW = -103;                       // world shift that centres the art on the wall
  const q = (x, y, z) => I.P(x + OXW, y + OYW, z);
  const bx = (g, b, o) => I.box(g, [b[0] + OXW, b[1] + OYW, b[2], b[3] + OXW, b[4] + OYW, b[5]], o);
  const fc = (b) => F(b[0] + OXW, b[1] + OYW, b[2], b[3] + OXW, b[4] + OYW, b[5]);
  const rg = (cx, cy, cz, r, pl, n) => ring(cx + OXW, cy + OYW, cz, r, pl, n);
  const SAND = C.SAND, SAND_D = '#b98f43', PAPER = '#efe8d8';
  const XB = 265, YE = 170, Z0 = 34, L1 = 70, L2 = 55, L3 = 22;
  const BANK = [[0, 0, 0, 60, 230, 90], [60, 0, 0, 120, 230, 60], [120, 0, 0, 180, 230, 30]];
  const DEG = Math.PI / 180;
  // arm poses: [swing, boom, stick, bucket] in degrees. swing 180 faces the bank, 90 faces the truck
  const A = [180, 55, -20, -10], DG = [180, 40, -70, -30], DC = [180, 45, -62, -95], V = [90, 55, -10, -95], U = [90, 45, -5, -35];
  const KEYS = [[0, A], [0.25, DG], [0.4, DC], [0.7, V], [0.85, U], [1, A]];
  const CY = [[1.0, 3.9], [3.9, 6.8]];
  function pose(t) {
    let u = 0;
    for (const [a, b] of CY) if (t >= a && t < b) u = (t - a) / (b - a);
    for (let k = 0; k < KEYS.length - 1; k++) {
      const [u0, p0] = KEYS[k], [u1, p1] = KEYS[k + 1];
      if (u <= u1) { const e = E.inOut(seg(u, u0, u1)); return p0.map((v, i) => lerp(v, p1[i], e)); }
    }
    return A;
  }
  function armPts(p) {
    const [psi, a1, a2, a3] = p.map((v) => v * DEG), c = Math.cos(psi), s = Math.sin(psi);
    const j0 = [0, Z0], j1 = [L1 * Math.cos(a1), Z0 + L1 * Math.sin(a1)];
    const j2 = [j1[0] + L2 * Math.cos(a2), j1[1] + L2 * Math.sin(a2)];
    const tp = [j2[0] + L3 * Math.cos(a3), j2[1] + L3 * Math.sin(a3)];
    const nb = [-Math.sin(a3) * 12, Math.cos(a3) * 12];
    const wd = (r, z) => [XB + r * c, YE + r * s, z];
    const sc = (r, z) => q(...wd(r, z));
    return { j: [j0, j1, j2].map((j) => sc(...j)), tip: sc(...tp), tipW: wd(...tp), bk: [sc(...j2), sc(...tp), sc(tp[0] + nb[0], tp[1] + nb[1]), sc(j2[0] + nb[0] * 0.8, j2[1] + nb[1] * 0.8)], blob: sc(tp[0] + nb[0] * 0.5, tp[1] + nb[1] * 0.5) };
  }
  const pl = (a) => 'M' + a.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

  SM.defineScene('01i', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(101);
    // ground slab and truck road
    const gr = [q(-50, -20, 0), q(760, -20, 0), q(760, 340, 0), q(-50, 340, 0)];
    bx(idle, [-50, -20, -30, 760, 340, 0], { w: 2.6 });
    SM.stipple(idle, gr, 300, { op: 0.4 });
    SM.poly(idle, [q(-50, 285, 0), q(760, 285, 0)], { w: 1.6, ghost: false, dash: '3 10', op: 0.6 });
    BANK.forEach((b) => bx(idle, b, { w: 2.6 }));
    BANK.forEach((b) => { const f = fc(b); SM.hatch(idle, f.r, 40, 8, { op: 0.35, w: 1 }); });
    // excavator body (static); the arm lives in fx
    bx(idle, [XB - 36, 148, 0, XB + 36, 160, 12], { w: 2.4 });
    bx(idle, [XB - 36, 180, 0, XB + 36, 192, 12], { w: 2.4 });
    bx(idle, [XB - 26, 150, 12, XB + 26, 190, 28], { w: 2.4 });
    bx(idle, [XB + 4, 156, 28, XB + 26, 184, 52], { w: 2.4 });
    SM.poly(idle, [q(XB + 26, 160, 36), q(XB + 26, 180, 36), q(XB + 26, 180, 48), q(XB + 26, 160, 48)], { closed: true, fill: true, w: 1.8, ghost: false });
    const rest = armPts(A);
    SM.poly(idle, rest.j, { w: 7, ghost: true, op: 0.55 });
    SM.poly(idle, rest.bk, { closed: true, w: 2.2, ghost: true });
    const lb = q(30, -20, 100);
    SM.text(idle, lb[0], lb[1] - 14, 'SAND BANK', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    const tb = q(650, 285, 10);
    SM.text(idle, tb[0] + 30, tb[1] + 34, 'TO BATCHING', { mono: true, size: 20, anchor: 'start', fill: 'var(--muted)', ls: 4 });

    const tgt = q(180, 115, 15);
    const ch = SM.chrome(idle, fx, { step: 1, title: 'SILICA SAND MINING', sample: 'SILICA SAND SAMPLE', tag: 'FROM EARTH',
      copy: 'Silica-rich sand is collected as a key raw material for glass.', dur: 10,
      path: `M230 1056 C 260 800, 520 640, ${Math.round(tgt[0])} ${Math.round(tgt[1])}`, targets: [[Math.round(tgt[0]), Math.round(tgt[1]), 110, 50]] });

    // sand tint on the bank faces
    BANK.forEach((b) => {
      const f = fc(b);
      el('path', { d: D(f.r), fill: shade(SAND, 0.82), opacity: 0.85 }, fx);
      el('path', { d: D(f.t), fill: SAND, opacity: 0.85 }, fx);
    });

    // truck, built once at its loading position and slid along x
    const tr = SM.g(fx);
    const tb2 = (b, o) => bx(tr, b, Object.assign({ ghost: false }, o));
    tb2([208, 262, 16, 332, 308, 28]);
    tb2([215, 258, 28, 298, 312, 32]);
    tb2([215, 258, 32, 219, 312, 46]);
    tb2([215, 258, 32, 298, 262, 46]);
    const mound = ['r', 'f', 't'].map((k) => el('path', { fill: k === 'r' ? shade(SAND, 0.8) : k === 'f' ? shade(SAND, 0.92) : SAND, stroke: 'var(--ink)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, tr));
    tb2([215, 308, 32, 298, 312, 46]);
    tb2([294, 258, 32, 298, 312, 54]);
    tb2([300, 262, 28, 330, 308, 56]);
    el('path', { d: D([q(330, 268, 38), q(330, 302, 38), q(330, 302, 50), q(330, 268, 50)]), fill: C.GLASS, stroke: 'var(--ink)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, tr);
    const WX = [236, 300];
    WX.forEach((x) => el('path', { d: D(rg(x, 311, 13, 13, 'xz', 22)), fill: '#d8d0c0', stroke: 'var(--ink)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, tr));
    const spk = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 2, 'stroke-linecap': 'round' }, tr);

    // dust and falling grains
    const rr = SM.rng(11);
    const dust = []; for (let i = 0; i < 8; i++) dust.push({ jx: rr() - 0.5, jy: rr() - 0.5, e: el('circle', { fill: '#d8c79a' }, fx) });
    const grains = []; for (let i = 0; i < 16; i++) grains.push({ jx: rr() - 0.5, jy: rr() - 0.5, e: el('circle', { r: 2.6, fill: SAND_D }, fx) });

    // arm
    const armO = el('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fx);
    const armI = el('path', { fill: 'none', stroke: PAPER, 'stroke-width': 7.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, fx);
    const bucket = el('path', { fill: '#d9d0bd', stroke: 'var(--ink)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, fx);
    const blob = el('ellipse', { rx: 9, ry: 6, fill: SAND, stroke: SAND_D, 'stroke-width': 1.4 }, fx);
    const hub = el('circle', { r: 7, fill: PAPER, stroke: 'var(--ink)', 'stroke-width': 2.4 }, fx);

    function render(t) {
      const fade = ch.update(t);
      const p = pose(t), a = armPts(p);
      // truck
      const dx = -330 * (1 - E.out(seg(t, 0.3, 1.2))) + 440 * E.in(seg(t, 6.4, 8.8));
      tr.setAttribute('transform', `translate(${(dx * 0.953).toFixed(1)} ${(dx * 0.55).toFixed(1)})`);
      tr.setAttribute('opacity', (E.out(seg(t, 0.3, 0.8)) * (1 - E.out(seg(t, 8.2, 8.8)))).toFixed(3));
      const th = -dx / 13; let sd = '';
      WX.forEach((x) => { const c = q(x, 311, 13); for (let k = 0; k < 3; k++) { const an = th + k * 2.094, e = q(x + Math.cos(an) * 11, 311, 13 + Math.sin(an) * 11); sd += `M${c[0].toFixed(1)} ${c[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; } });
      spk.setAttribute('d', sd);
      const dumpIn = (c) => E.smooth(seg(t, c[0] + (c[1] - c[0]) * 0.72, c[0] + (c[1] - c[0]) * 0.9));
      const h = 11 * (dumpIn(CY[0]) + dumpIn(CY[1])), mf = fc([222, 264, 32, 292, 306, 32 + Math.max(0.01, h)]);
      ['r', 'f', 't'].forEach((k, i) => mound[i].setAttribute('d', h > 0.2 ? D(mf[k]) : ''));
      // arm
      armO.setAttribute('d', pl(a.j)); armI.setAttribute('d', pl(a.j));
      bucket.setAttribute('d', pl(a.bk) + 'Z');
      SM.set(hub, { cx: a.j[0][0].toFixed(1), cy: a.j[0][1].toFixed(1) });
      let load = 0, uu = 0;
      CY.forEach(([s, e]) => { if (t >= s && t < e) uu = (t - s) / (e - s); });
      if (uu > 0.3 && uu < 0.9) load = E.out(seg(uu, 0.3, 0.42)) * (1 - E.smooth(seg(uu, 0.72, 0.88)));
      SM.set(blob, { cx: a.blob[0].toFixed(1), cy: a.blob[1].toFixed(1), opacity: load });
      // dust at the dig
      const dig = Math.max(0, Math.sin(Math.PI * seg(uu, 0.12, 0.45)));
      dust.forEach((d, i) => {
        const f = ((t * 1.3 + i / dust.length) % 1), pt = q(172 + d.jx * 24, YE + d.jy * 30, 14 + f * 34);
        SM.set(d.e, { cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), r: (4 + f * 11).toFixed(1), opacity: (0.5 * (1 - f) * dig).toFixed(3) });
      });
      // grains falling from the bucket into the bed
      const fall = uu > 0.72 && uu < 0.9 ? 1 : 0;
      grains.forEach((g, i) => {
        const f = ((t * 2.8 + i / grains.length) % 1), w = a.tipW, pt = q(w[0] + g.jx * 14, w[1] + g.jy * 14, lerp(w[2], 46, f * f));
        SM.set(g.e, { cx: pt[0].toFixed(1), cy: pt[1].toFixed(1), opacity: fall * 0.9 });
      });
    }
    return { title: '01i  Silica sand mining (isometric)', duration: 10, render };
  });
})();
