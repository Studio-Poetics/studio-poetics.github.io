/* Final wall composition: idle sketches of scenes 01-08 in a 3x3 grid (9th cell is the legend), reading left to right then down. */
(function () {
  const SM = window.SM;
  SM.defineScene('wall', function (svg) {
    const root = SM.g(svg), GX = 30, GY = 18, TOP = 66;
    const PH = (1200 - TOP - 20 - 2 * GY) / 3, S = PH / 1200, PW = 1950 * S, M = (1950 - 3 * PW - 2 * GX) / 2;
    const cell = (i) => [M + (i % 3) * (PW + GX), TOP + Math.floor(i / 3) * (PH + GY)];
    SM.text(root, 975, 46, 'FINAL WALL COMPOSITION   13 x 8 ft   idle state above each physical sample', { mono: true, size: 22, anchor: 'middle', fill: 'var(--muted)', ls: 3 });
    ['01', '02', '03', '04', '05', '06', '07', '08'].forEach((id, i) => {
      const [x, y] = cell(i);
      const g = SM.g(root, { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${S.toFixed(4)})` });
      const sc = SM.builders[id](SM.g(g)); sc.render(sc.duration);
      const fx = g.querySelector('#fx'); if (fx) fx.setAttribute('opacity', 0);
      SM.rrect(g, 0, 0, 1950, 1200, 0, { w: 5, ghost: false, op: 0.5 });
      if (i % 3 < 2 && i < 7) SM.text(root, x + PW + GX / 2, y + PH / 2 + 10, '>', { mono: true, size: 26, anchor: 'middle', fill: SM.C.HOT, weight: 800 });
    });
    const [lx, ly] = cell(8);
    SM.text(root, lx + 20, ly + 50, 'READING ORDER', { mono: true, size: 22, fill: SM.C.HOT, ls: 4 });
    ['01 Mining', '02 Batching and melting', '03 Glass making', '04 Surface prep', '05 Silver', '06 Copper', '07 Paint', '08 Distribution (epilogue)']
      .forEach((s, i) => SM.text(root, lx + 20, ly + 92 + i * 31, s, { size: 24 }));
    SM.text(root, lx + 20, ly + PH - 6, 'Touch a sample, the animation plays over its sketch.', { size: 18, italic: true, fill: 'var(--muted)' });
    return { title: 'Wall composition', duration: 4, render() {} };
  });
})();
