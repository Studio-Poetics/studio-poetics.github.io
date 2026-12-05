/* Scene 05: Silver. 10 s. Thin tin layer first, then silver nitrate spray. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, el = SM.el;
  SM.coatScene({ id: '05', seed: 505, step: 5, title: 'SILVER', sample: 'SILVER NITRATE SAMPLE', tag: 'REFLECTIVE LAYER', dur: 10,
    copy: 'The silver extracted from mines is used to prepare silver nitrate solution which is then sprayed on glass sheet to give a reflective surface to it.',
    pre: [], coats: [{ nx: 640, col: '#e9d9b8', label: 'THIN TIN LAYER' }, { nx: 960, col: '#aeb6bc', label: 'SILVER SPRAY' }],
    extra(idle, fx) {
      // silver mine vignette, top-right: headframe over a shaft, ore cart, rock strata
      const X0 = 1380, X1 = 1880, Y0 = 130, GL = 252, Y1 = 300;
      SM.poly(idle, [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]], { closed: true, fill: true, w: 3.2, ghost: false });
      SM.text(idle, 1760, 168, 'SILVER FROM MINES', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 3 });
      SM.line(idle, X0, GL, X1, GL, { w: 2.4 });
      const st = [[X0, GL], [X1, GL], [X1, Y1], [X0, Y1]];
      SM.hatch(idle, st, 20, 11, { w: 1, op: 0.5 });
      SM.curve(idle, [[X0, 276], [1500, 270], [1640, 282], [1760, 272], [X1, 278]], { w: 1.4, ghost: false });
      // shaft cut through the strata, cage on the rope
      el('rect', { x: 1462, y: GL, width: 36, height: Y1 - GL - 2, fill: 'var(--paper)' }, idle);
      SM.line(idle, 1462, GL, 1462, Y1, { w: 2 }); SM.line(idle, 1498, GL, 1498, Y1, { w: 2 });
      SM.poly(idle, [[1468, 262], [1492, 262], [1492, 286], [1468, 286]], { closed: true, fill: true, w: 1.6, ghost: false });
      // headframe legs, cross braces, sheave wheel
      SM.line(idle, 1440, GL, 1474, 170, { w: 3.2 }); SM.line(idle, 1520, GL, 1486, 170, { w: 3.2 });
      [[1452, 224, 1508, 224], [1463, 198, 1497, 198], [1452, 224, 1497, 198], [1508, 224, 1463, 198]].forEach((l) => SM.line(idle, l[0], l[1], l[2], l[3], { w: 1.4, ghost: false }));
      SM.circle(idle, 1480, 166, 15, { fill: true, w: 2.4 });
      SM.circle(idle, 1480, 166, 3, { fill: 'var(--ink)', w: 1, ghost: false });
      SM.line(idle, 1480, 181, 1480, 262, { w: 1.2, ghost: false });
      SM.line(idle, 1495, 166, 1590, 238, { w: 1.2, ghost: false });
      // winding house
      SM.poly(idle, [[1580, 252], [1580, 222], [1610, 204], [1640, 222], [1640, 252]], { closed: true, fill: true, w: 2.4 });
      SM.poly(idle, [[1600, 230], [1620, 230], [1620, 252], [1600, 252]], { closed: true, w: 1.4, ghost: false });
      // ore cart on rails
      SM.line(idle, 1660, GL - 2, 1860, GL - 2, { w: 1.4, ghost: false });
      SM.poly(idle, [[1690, 214], [1770, 214], [1760, 242], [1700, 242]], { closed: true, fill: true, w: 2.4 });
      SM.curve(idle, [[1694, 214], [1712, 202], [1730, 206], [1748, 198], [1766, 214]], { w: 1.6, ghost: false });
      SM.circle(idle, 1712, 245, 6, { fill: true, w: 1.8, ghost: false }); SM.circle(idle, 1748, 245, 6, { fill: true, w: 1.8, ghost: false });
      // scale bars: human hair outline (printed) fills with projected colour, silver is a sliver
      SM.poly(idle, [[1400, 318], [1860, 318], [1860, 334], [1400, 334]], { closed: true, w: 1.6, ghost: false });
      SM.hatch(idle, [[1400, 318], [1860, 318], [1860, 334], [1400, 334]], 45, 9, { w: 1, op: 0.45 });
      SM.line(idle, 1400, 312, 1400, 346, { w: 1.6, ghost: false });
      SM.text(idle, 1630, 372, '80-120 nm SILVER', { mono: true, size: 22, anchor: 'middle', fill: 'var(--ink)', ls: 2 });
      SM.text(idle, 1630, 404, 'vs HUMAN HAIR 80,000-1,00,000 nm', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 1 });
      const hair = el('rect', { x: 1400, y: 318, height: 16, width: 0, fill: '#3b2f27', opacity: 0.85 }, fx);
      const bar = el('rect', { x: 1400, y: 338, height: 8, width: 0, fill: '#aeb6bc' }, fx);
      return (t) => {
        const a = E.expoOut(seg(t, 0.8, 2.2)), b = E.expoOut(seg(t, 5.5, 6.5));
        SM.set(hair, { width: 460 * a }); SM.set(bar, { width: 4 * b });
      };
    } });
})();
