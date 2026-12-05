/* Shared scene chrome: title, sample zone, trigger state, on-screen copy, reset fade.
 * Every moving or coloured thing goes in `fx`; `idle` holds only permanent linework.
 * update(t) returns the master fade (1 -> 0 over the last 1.2 s) which is already applied to fx.
 */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, el = SM.el;
  const SERIF = 'Iowan Old Style, Georgia, serif', MONO = 'Menlo, monospace';
  SM.C = { SAND: '#d9b36a', SAND_D: '#b98f43', HOT: '#b4532a', GLASS: '#bcd6da', SILVER: '#aeb6bc', COPPER: '#b8743a', PAINT: '#59372e', WATER: '#7fb0c2', MOLTEN: '#ff9a3c' };
  const HOT = SM.C.HOT;
  const set = (n, o) => { for (const k in o) n.setAttribute(k, o[k]); return n; };
  SM.set = set;

  function wrap(s, n) {
    const out = []; let cur = '';
    s.split(' ').forEach((w) => { if ((cur + ' ' + w).length > n && cur) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
    if (cur) out.push(cur);
    return out;
  }

  /* o: {step, title, sample, tag, copy, copyAt, dur, path, targets:[[cx,cy,rx,ry]], sx, sy, trigEnd} */
  SM.chrome = function (idle, fx, o) {
    const sx = o.sx || 230, sy = o.sy || 1070, trigEnd = o.trigEnd || 1.0;
    const zone = SM.g(idle);
    SM.circle(zone, sx, sy, 54, { w: 2, op: 0.7 });
    SM.circle(zone, sx, sy, 62, { w: 1, op: 0.35, ghost: false });
    const breath = el('circle', { cx: sx, cy: sy, r: 70, fill: 'none', stroke: HOT, 'stroke-width': 2 }, idle);
    const lab = el('text', { x: sx, y: sy + 102, 'text-anchor': 'middle', 'font-family': MONO, 'font-size': 22, fill: 'var(--muted)', 'letter-spacing': 3 }, idle);
    lab.textContent = o.sample;
    const title = el('text', { x: 80, y: 120, 'font-size': 66, 'font-weight': 800, fill: 'var(--ink)', 'font-family': SERIF }, idle);
    title.textContent = o.title;
    const kick = el('text', { x: 80, y: 66, 'font-size': 24, 'font-family': MONO, fill: HOT, 'letter-spacing': 5 }, idle);
    kick.textContent = o.step ? 'STEP 0' + o.step + ' OF 07' : o.kicker || '';

    const trig = el('path', { d: o.path || '', fill: 'none', stroke: HOT, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '6 14' }, fx);
    const halo = el('circle', { cx: sx, cy: sy, r: 60, fill: 'none', stroke: HOT, 'stroke-width': 4 }, fx);
    const tg = (o.targets || []).map((t) => el('ellipse', { cx: t[0], cy: t[1], rx: t[2], ry: t[3], fill: 'none', stroke: HOT, 'stroke-width': 3, 'stroke-dasharray': '4 12', opacity: 0 }, fx));

    /* copy box, bottom band right of the sample */
    const copyBox = SM.g(fx);
    const lines = wrap(o.copy || '', 78);
    const bh = 70 + lines.length * 42;
    el('rect', { x: 400, y: 1200 - bh - 6, width: 1480, height: bh, fill: 'var(--paper)', opacity: 0.94 }, copyBox);
    el('rect', { x: 400, y: 1200 - bh - 6, width: 6, height: bh, fill: HOT }, copyBox);
    const t0 = el('text', { x: 430, y: 1200 - bh + 30, 'font-family': MONO, 'font-size': 26, fill: HOT, 'letter-spacing': 4 }, copyBox);
    t0.textContent = o.tag || '';
    lines.forEach((ln, i) => {
      const tx = el('text', { x: 430, y: 1200 - bh + 76 + i * 42, 'font-size': 34, 'font-family': SERIF, fill: 'var(--ink)' }, copyBox);
      tx.textContent = ln;
    });
    const copyAt = o.copyAt != null ? o.copyAt : 1.6, dur = o.dur;

    return {
      copyBox, set,
      update(t) {
        const fade = 1 - E.smooth(seg(t, dur - 1.2, dur));
        const b = 0.5 + 0.5 * Math.sin((t / 3) * Math.PI * 2);
        set(breath, { r: 66 + b * 10, opacity: 0.35 + 0.4 * (1 - b) });
        const pulse = E.expoOut(seg(t, 0, 0.5));
        set(halo, { r: 54 + pulse * 28, opacity: t < 1.6 ? 1 - E.in(seg(t, 0.2, 1.6)) : 0 });
        const travel = E.expoOut(seg(t, 0.05, 0.9));
        set(trig, { 'stroke-dashoffset': -travel * 120, opacity: t > 0.02 ? 1 - seg(t, trigEnd, trigEnd + 0.8) : 0 });
        const hOp = E.out(seg(t, 0.35, 0.9)) * (1 - E.smooth(seg(t, 1.6, 2.4)));
        tg.forEach((n) => n.setAttribute('opacity', hOp));
        const cin = E.expoOut(seg(t, copyAt, copyAt + 1.0));
        set(copyBox, { opacity: cin, transform: `translate(0 ${((1 - cin) * 18).toFixed(1)})` });
        fx.setAttribute('opacity', fade);
        return fade;
      },
    };
  };

  /* roller row: circles with spokes so rotation is visible. returns rotating groups */
  SM.rollerSet = function (g, xs, y, r) {
    return xs.map((x) => {
      const w = SM.g(g); w.setAttribute('transform', `translate(${x} ${y})`);
      const rot = SM.g(w);
      SM.circle(rot, 0, 0, r, { fill: true, w: 2.6, ghost: false });
      SM.circle(rot, 0, 0, r * 0.62, { w: 1.2, ghost: false, op: 0.6 });
      for (let i = 0; i < 6; i++) { const a = SM.rad(i * 60); SM.line(rot, Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, { w: 1.6, ghost: false }); }
      SM.circle(rot, 0, 0, r * 0.14, { fill: true, w: 1.6, ghost: false });
      return rot;
    });
  };
  SM.spin = (rots, deg) => rots.forEach((r) => r.setAttribute('transform', `rotate(${deg.toFixed(2)})`));

  /* seeded vertical drops inside a cone: returns d-string builder */
  SM.dropField = function (seed, n, x0, w) {
    const r = SM.rng(seed), a = [];
    for (let i = 0; i < n; i++) a.push({ u: r(), p: r(), v: 0.6 + r() * 0.8, l: 8 + r() * 12 });
    return a;
  };

  SM.text = function (parent, x, y, s, o) {
    o = o || {};
    const t = el('text', { x, y, 'font-family': o.mono ? MONO : SERIF, 'font-size': o.size || 26, fill: o.fill || 'var(--ink)', 'text-anchor': o.anchor || 'start', 'letter-spacing': o.ls || 0, 'font-weight': o.weight || 400, 'font-style': o.italic ? 'italic' : 'normal' }, parent);
    t.textContent = s; return t;
  };
})();
