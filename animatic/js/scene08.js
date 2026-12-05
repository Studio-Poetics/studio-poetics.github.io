/* Scene 08: Epilogue. 8 s. Packing, truck, reflection at home. No trigger. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp, el = SM.el, GY = 990;
  SM.defineScene('08', function (svg) {
    const root = SM.g(svg), idle = SM.g(root, { id: 'idle' }), fx = SM.g(root, { id: 'fx' });
    SM.seed(808); SM.ground(idle, GY);
    SM.text(idle, 80, 66, 'EPILOGUE', { mono: true, size: 24, fill: SM.C.HOT, ls: 5 });
    SM.text(idle, 80, 120, 'DISTRIBUTION', { size: 66, weight: 800 });
    // crate
    SM.rrect(idle, 240, 800, 220, 190, 2, { w: 3 }); SM.line(idle, 240, 860, 460, 860, { w: 2 });
    SM.text(idle, 350, 1040, 'PACKED', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    // truck road
    SM.line(idle, 0, 990, 1950, 990, { w: 3.5 });
    // house
    SM.poly(idle, [[1300, 990], [1300, 640], [1600, 540], [1900, 640], [1900, 990]], { closed: true, w: 3.2 });
    SM.rrect(idle, 1540, 790, 120, 200, 2, { w: 2.6 });
    SM.text(idle, 1600, 1040, 'HOME', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 4 });
    // mirror on wall
    SM.rrect(idle, 1700, 700, 120, 190, 6, { w: 3.2 });
    // girl (stick figure, line sketch)
    const gx = 1480; SM.circle(idle, gx, 790, 26, { w: 3 }); SM.poly(idle, [[gx, 816], [gx, 920], [gx - 30, 990]], { w: 3 }); SM.line(idle, gx, 920, gx + 30, 990, { w: 3 });
    SM.line(idle, gx, 840, gx + 60, 800, { w: 3 }); SM.line(idle, gx, 840, gx - 36, 884, { w: 3 });
    // truck fx
    const truck = SM.g(fx);
    el('rect', { x: 0, y: 780, width: 300, height: 170, fill: '#efe7d3', stroke: 'var(--ink)', 'stroke-width': 3.2 }, truck);
    el('path', { d: 'M300 830H380L420 890V950H300Z', fill: '#efe7d3', stroke: 'var(--ink)', 'stroke-width': 3.2 }, truck);
    [60, 340].forEach((x) => el('circle', { cx: x, cy: 960, r: 30, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 3.2 }, truck));
    el('rect', { x: 40, y: 810, width: 90, height: 110, fill: '#bcd6da', stroke: 'var(--ink)', 'stroke-width': 2.4 }, truck);
    const crate = el('rect', { x: 240, y: 800, width: 220, height: 190, fill: '#e3d2a8', stroke: 'var(--ink)', 'stroke-width': 3, opacity: 0 }, fx);
    const refl = el('rect', { x: 1706, y: 706, width: 108, height: 178, rx: 4, fill: '#bcd6da', opacity: 0 }, fx);
    const glint = el('path', { d: 'M1730 860L1790 720', stroke: '#fff', 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0 }, fx);
    const gl2 = el('path', { d: 'M1740 700L1760 680M1830 710L1850 690', stroke: SM.C.HOT, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0 }, fx);
    const cap = SM.text(fx, 975, 500, 'SAND TO SHINE', { size: 90, weight: 800, anchor: 'middle' });
    function render(t) {
      const fade = 1 - E.smooth(seg(t, 6.8, 8)); fx.setAttribute('opacity', fade);
      const load = E.inOut(seg(t, 0.4, 1.8)), drive = E.inOut(seg(t, 2.0, 5.0));
      crate.setAttribute('opacity', 1 - E.out(seg(t, 1.5, 1.8)) * 0.0);
      const cx = lerp(240, 40, load);
      SM.set(crate, { x: cx + (drive * 0), y: 800 - load * 20, opacity: t < 1.8 ? 1 : 0 });
      truck.setAttribute('transform', `translate(${lerp(-20, 1100, drive) + lerp(0, -0, 0)} 0)`);
      const a = E.out(seg(t, 5.2, 6)); refl.setAttribute('opacity', a * 0.9); glint.setAttribute('opacity', a * (0.5 + 0.5 * Math.sin(t * 4)));
      gl2.setAttribute('opacity', E.out(seg(t, 5.8, 6.4)));
      cap.setAttribute('opacity', E.expoOut(seg(t, 5.6, 6.6)));
    }
    return { title: '08  Epilogue', duration: 8, render };
  });
})();
