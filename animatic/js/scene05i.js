/* Scene 05 isometric: Silver. 10 s. Same story as 05, drawn on the isometric coating line. */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, el = SM.el;
  SM.iso.coatScene({ id: '05i', seed: 505, step: 5, title: 'SILVER', sample: 'SILVER NITRATE SAMPLE', tag: 'REFLECTIVE LAYER', dur: 10,
    copy: 'The silver extracted from mines is used to prepare silver nitrate solution which is then sprayed on glass sheet to give a reflective surface to it.',
    pre: [], coats: [{ nx: 274, col: '#e9d9b8', label: 'THIN TIN LAYER' }, { nx: 442, col: '#aeb6bc', label: 'SILVER SPRAY' }],
    extra(idle, fx) {
      const B = [[1380, 150], [1880, 150], [1880, 330], [1380, 330]];
      SM.poly(idle, B, { closed: true, w: 2.6 });
      SM.text(idle, 1630, 190, 'SILVER FROM MINES', { mono: true, size: 20, anchor: 'middle', fill: 'var(--muted)', ls: 3 });
      SM.poly(idle, [[1440, 330], [1500, 250], [1560, 330]], { closed: true, fill: true, w: 2.4 });
      SM.hatch(idle, [[1440, 330], [1500, 250], [1560, 330]], 50, 9, { op: 0.4, w: 1 });
      SM.poly(idle, [[1560, 330], [1620, 270], [1700, 330]], { closed: true, w: 2.4 });
      SM.text(idle, 1630, 372, '80-120 nm SILVER', { mono: true, size: 22, anchor: 'middle', fill: 'var(--ink)', ls: 2 });
      SM.text(idle, 1630, 404, 'vs HUMAN HAIR 80,000-1,00,000 nm', { mono: true, size: 18, anchor: 'middle', fill: 'var(--muted)', ls: 1 });
      const bar = el('rect', { x: 1380, y: 424, height: 8, width: 0, fill: '#aeb6bc', stroke: 'var(--ink)', 'stroke-width': 1.5 }, fx);
      const hair = el('rect', { x: 1380, y: 440, height: 14, width: 0, fill: '#3b2f27' }, fx);
      return (t) => {
        const a = E.expoOut(seg(t, 0.8, 2.2)), b = E.expoOut(seg(t, 5.5, 6.5));
        SM.set(hair, { width: 480 * a }); SM.set(bar, { width: 3 * b });
      };
    } });
})();
