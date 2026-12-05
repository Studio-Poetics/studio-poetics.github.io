/* Scene 01: Silica sand mining and loading. 10 s.
 * 0.0-1.0 trigger, 1.0-6.8 dig / lift / dump, 6.4-8.8 truck leaves, 8.8-10 reset fade.
 */
(function () {
  const SM = window.SM, E = SM.ease, seg = SM.seg, lerp = SM.lerp;
  const GY = 990; // ground line
  const SAND = '#d9b36a', SAND_D = '#b98f43', HOT = '#b4532a';

  SM.defineScene('01', function (svg) {
    const root = SM.g(svg);
    const idle = SM.g(root, { id: 'idle' });
    const fx = SM.g(root, { id: 'fx' });
    SM.seed(101);

    /* ---------- IDLE: landscape ---------- */
    // far ridge
    const far = [[0, 520], [160, 470], [330, 500], [520, 410], [690, 450], [860, 380], [1050, 440], [1240, 360], [1430, 420], [1620, 350], [1800, 400], [1950, 370]];
    SM.poly(idle, far.concat([[1950, 620], [0, 620]]), { closed: true, fill: true, w: 2, amp: 1.2, ghost: false, op: 0.55 });
    SM.hatch(idle, far.concat([[1950, 620], [0, 620]]), 62, 16, { op: 0.28, w: 1 });
    // terraced pit wall (right), stepped benches
    const steps = [[1180, GY], [1180, 800], [1330, 800], [1330, 700], [1480, 700], [1480, 600], [1640, 600], [1640, 500], [1800, 500], [1800, 430], [1950, 430]];
    const wall = steps.concat([[1950, GY]]);
    SM.poly(idle, wall, { closed: true, fill: true, w: 2.6, amp: 1.4 });
    SM.hatch(idle, wall, 48, 13, { op: 0.4 });
    steps.slice(1).forEach((p, i, a) => { if (i % 2 === 0 && a[i + 1]) SM.line(idle, p[0], p[1] + 12, a[i + 1][0], a[i + 1][1] + 12, { w: 1.4, ghost: false, op: 0.5 }); });
    // left slope with benches
    const L = [[0, 560], [140, 610], [260, 640], [380, 700], [470, 760], [520, 800], [520, GY], [0, GY]];
    SM.poly(idle, L, { closed: true, fill: true, w: 2.4, amp: 1.3 });
    SM.hatch(idle, L, -40, 12, { op: 0.34 });
    // ground band
    const G = [[0, GY], [1950, GY], [1950, 1200], [0, 1200]];
    SM.poly(idle, G, { closed: true, fill: true, w: 2.8, amp: 1.2, ghost: true });
    SM.stipple(idle, G, 520, { op: 0.55 });
    SM.hatch(idle, [[0, GY + 6], [1950, GY + 6], [1950, GY + 60], [0, GY + 60]], 0, 9, { op: 0.35 });
    // rocks
    [[760, GY - 2, 34], [1420, GY - 2, 26], [200, GY - 2, 40]].forEach(([x, y, r]) => {
      SM.curve(idle, [[x - r, y], [x - r * 0.7, y - r * 0.7], [x, y - r], [x + r * 0.8, y - r * 0.55], [x + r, y]], { fill: true, w: 2 });
    });
    // distant haul truck on bench
    const dt = SM.g(idle);
    SM.xf(dt, 1560, 600);
    SM.rrect(dt, -40, -34, 52, 28, 4, { fill: true, w: 1.8, ghost: false });
    SM.poly(dt, [[-52, -34], [-52, -52], [-4, -52], [12, -34]], { closed: true, fill: true, w: 1.8, ghost: false });
    SM.circle(dt, -30, -4, 9, { fill: true, w: 1.8, ghost: false }); SM.circle(dt, 2, -4, 9, { fill: true, w: 1.8, ghost: false });
    // sand pile (full outline, fx colours it)
    const pileOutline = [[740, GY], [790, 960], [830, 925], [870, 905], [905, 898], [940, 920], [975, GY]];
    SM.curve(idle, pileOutline, { w: 2.2 });

    // excavator static body
    const ex = SM.g(idle);
    const trackBody = [[330, GY - 70], [610, GY - 70], [650, GY - 38], [610, GY], [330, GY], [290, GY - 38]];
    SM.poly(ex, trackBody, { closed: true, fill: true, w: 3 });
    for (let i = 0; i < 7; i++) SM.line(ex, 345 + i * 38, GY - 66, 345 + i * 38, GY - 4, { w: 1.2, ghost: false, op: 0.5 });
    [[345, GY - 36, 30], [470, GY - 36, 22], [595, GY - 36, 30]].forEach(([x, y, r]) => { SM.circle(ex, x, y, r, { fill: true, w: 2.2 }); SM.circle(ex, x, y, r * 0.35, { w: 1.6, ghost: false }); });
    SM.poly(ex, [[360, GY - 80], [620, GY - 80], [620, GY - 110], [360, GY - 110]], { closed: true, fill: true, w: 2.6 });
    const house = [[350, GY - 110], [610, GY - 110], [610, 790], [545, 770], [545, 690], [425, 690], [425, 760], [350, 790]];
    SM.poly(ex, house, { closed: true, fill: true, w: 3 });
    SM.hatch(ex, [[355, GY - 114], [440, GY - 114], [440, 800], [355, 800]], 58, 9, { op: 0.45 });
    SM.poly(ex, [[440, 700], [535, 700], [535, 765], [440, 765]], { closed: true, fill: true, w: 2.2 }); // cab glass
    SM.line(ex, 488, 702, 488, 764, { w: 1.4, ghost: false });
    SM.poly(ex, [[425, 690], [545, 690], [555, 672], [415, 672]], { closed: true, fill: true, w: 2.2 });
    SM.line(ex, 470, 672, 470, 650, { w: 2 }); SM.circle(ex, 470, 646, 6, { w: 1.6, ghost: false });
    SM.poly(ex, [[606, 790], [606, 740], [570, 740], [570, 790]], { closed: true, fill: true, w: 2.2 }); // boom foot
    SM.circle(ex, 520, 740, 14, { fill: true, w: 2.4 });

    // sample zone marker (the physical sample sits here)
    const zone = SM.g(idle);
    SM.circle(zone, 230, 1070, 54, { w: 2, op: 0.7 });
    SM.circle(zone, 230, 1070, 62, { w: 1, op: 0.35, ghost: false });
    const breath = el('circle', { cx: 230, cy: 1070, r: 70, fill: 'none', stroke: HOT, 'stroke-width': 2 }, idle);
    function el(t, a, p) { return SM.el(t, a, p); }
    const zoneLabel = el('text', { x: 230, y: 1172, 'text-anchor': 'middle', 'font-family': 'Menlo, monospace', 'font-size': 22, fill: 'var(--muted)', 'letter-spacing': 3 }, idle);
    zoneLabel.textContent = 'SILICA SAND SAMPLE';

    // text
    const title = el('text', { x: 80, y: 120, 'font-size': 66, 'font-weight': 800, fill: 'var(--ink)', 'font-family': 'Iowan Old Style, Georgia, serif' }, idle);
    title.textContent = 'SILICA SAND MINING';
    const kick = el('text', { x: 80, y: 66, 'font-size': 24, 'font-family': 'Menlo, monospace', fill: HOT, 'letter-spacing': 5 }, idle);
    kick.textContent = 'STEP 01 OF 07';

    /* ---------- FX: moving parts ---------- */
    const pile = SM.g(fx);
    const pileFill = el('path', { fill: SAND, stroke: 'none' }, pile);
    const pileStip = SM.g(pile);
    const pPoly = pileOutline.map((p) => [p[0], p[1]]);
    SM.stipple(pileStip, pPoly.concat([[740, GY]]), 120, { color: SAND_D, op: 0.8 });
    const pileD = (s) => {
      const cx = 857, base = GY;
      return 'M' + pileOutline.map((p) => `${(cx + (p[0] - cx) * (0.98 - 0.0 * s)).toFixed(1)} ${(base + (p[1] - base) * (1 - 0.34 * s)).toFixed(1)}`).join('L') + 'Z';
    };

    // dust at the dig
    const dust = [];
    { const r = SM.rng(5); for (let i = 0; i < 16; i++) dust.push({ el: SM.circle(SM.g(fx), 0, 0, 1, { w: 1.6, ghost: false, op: 0.0 })[0], x: 850 + r() * 90, t0: 2.3 + r() * 0.8, r: 14 + r() * 22, dx: (r() - 0.3) * 80, dy: -50 - r() * 70 }); }
    const dustG = dust.map((d) => d.el);

    // arm
    const armG = SM.g(fx);
    const boomL = 340, stickL = 280;
    const boomG = SM.g(armG), stickG = SM.g(armG), bucketG = SM.g(armG);
    const cylBoom = SM.cylinder(armG), cylStick = SM.cylinder(armG);
    SM.poly(boomG, [[0, -26], [boomL * 0.45, -42], [boomL, -20], [boomL, 20], [boomL * 0.45, 30], [0, 28]], { closed: true, fill: true, w: 3 });
    SM.line(boomG, 30, -6, boomL - 28, 2, { w: 1.2, ghost: false, op: 0.5 });
    SM.circle(boomG, 0, 0, 15, { fill: true, w: 2.4 }); SM.circle(boomG, boomL, 0, 13, { fill: true, w: 2.4 });
    SM.poly(stickG, [[0, -16], [stickL, -10], [stickL, 12], [0, 18]], { closed: true, fill: true, w: 2.8 });
    SM.circle(stickG, 0, 0, 12, { fill: true, w: 2.2 }); SM.circle(stickG, stickL, 0, 11, { fill: true, w: 2.2 });
    const bucketSand = el('path', { d: 'M-4 -18 L32 -26 L72 -12 L44 6 L-4 8Z', fill: SAND, stroke: 'none' }, bucketG);
    SM.poly(bucketG, [[-16, -24], [34, -32], [98, 16], [72, 36], [-10, 26]], { closed: true, fill: 'none', w: 3 });
    SM.poly(bucketG, [[98, 16], [110, 28], [96, 34]], { closed: true, fill: true, w: 2.4, ghost: false });
    SM.circle(bucketG, 0, 0, 9, { fill: true, w: 2 });
    const bucketFront = el('path', { d: 'M-16 -24 L34 -32 L98 16 L72 36 L-10 26Z', fill: 'none', stroke: 'none' }, bucketG);

    const arm = SM.track([
      [0.0, [-28, 35, 60]], [1.0, [-28, 35, 60], 0], [2.1, [-20, 80, 100], 0.4], [2.7, [-18, 85, 102], 0],
      [3.5, [-22, 78, 34], 0.6], [4.5, [-30, 0, 34], 0.5], [5.1, [-30, 0, 36], 0], [5.8, [-30, 0, 122], 0.2], [6.2, [-30, 0, 126], 0],
      [7.4, [-28, 35, 60], 0], [10, [-28, 35, 60]],
    ]);
    const P0 = [520, 740];
    function armPose(t) {
      const a = arm(t);
      const bEnd = SM.toWorld(P0[0], P0[1], a[0], boomL, 0);
      const sEnd = SM.toWorld(bEnd[0], bEnd[1], a[1], stickL, 0);
      return { a, bEnd, sEnd };
    }

    // truck
    const truck = SM.g(fx);
    const tOX = 1000;
    const bedFill = el('path', { fill: SAND, stroke: 'none' }, truck);
    const bedStip = SM.g(truck);
    SM.poly(truck, [[0, -108], [-18, -208], [8, -214], [264, -214], [276, -208], [262, -108]], { closed: true, fill: 'none', w: 3 });
    SM.line(truck, 20, -190, 250, -190, { w: 1.2, ghost: false, op: 0.4 });
    SM.poly(truck, [[-6, -108], [400, -108], [400, -78], [-6, -78]], { closed: true, fill: true, w: 2.8 });
    SM.poly(truck, [[285, -108], [285, -204], [336, -222], [388, -168], [402, -108]], { closed: true, fill: true, w: 3 });
    SM.poly(truck, [[300, -160], [300, -200], [334, -210], [372, -162]], { closed: true, fill: true, w: 2 });
    SM.line(truck, 344, -158, 344, -204, { w: 1.2, ghost: false });
    SM.poly(truck, [[402, -90], [418, -90], [418, -76], [402, -76]], { closed: true, w: 2, ghost: false });
    SM.poly(truck, [[168, -78], [250, -78], [250, -60], [168, -60]], { closed: true, fill: true, w: 2, ghost: false });
    const wheels = [[70, 0], [152, 0], [330, 0]].map(([x]) => {
      const w = SM.g(truck); w.setAttribute('transform', `translate(${x} -50)`);
      const rot = SM.g(w);
      SM.circle(rot, 0, 0, 50, { fill: true, w: 3.2 });
      SM.circle(rot, 0, 0, 33, { w: 1.6, ghost: false });
      for (let i = 0; i < 8; i++) { const a = SM.rad(i * 45); SM.line(rot, Math.cos(a) * 36, Math.sin(a) * 36, Math.cos(a) * 48, Math.sin(a) * 48, { w: 3, ghost: false }); }
      SM.circle(rot, 0, 0, 10, { fill: true, w: 2 });
      return rot;
    });
    const bedPoly = [[14, -108], [4, -190], [260, -190], [252, -108]];
    SM.stipple(bedStip, bedPoly, 80, { color: SAND_D, op: 0.7 });
    const bedClipId = 'bedClip';
    const defs = el('defs', null, svg);
    const clip = el('clipPath', { id: bedClipId }, defs);
    const clipRect = el('rect', { x: 8, y: -214, width: 250, height: 106 }, clip);
    bedStip.setAttribute('clip-path', 'url(#bedClip)');
    const bedMask = (h) => {
      const top = -108 - h;
      return `M14 -108 L${14 - (h / 82) * 10} ${top + 6} Q60 ${top - 10} 120 ${top + 2} T258 ${top + 8} L${252 + (h / 82) * 8} ${top + 8} L252 -108Z`;
    };

    // exhaust
    const smoke = [];
    { const r = SM.rng(9); for (let i = 0; i < 14; i++) smoke.push({ el: SM.circle(SM.g(truck), 0, 0, 1, { w: 1.4, ghost: false, op: 0 })[0], t0: 6.3 + i * 0.15, dx: -60 - r() * 80, dy: -80 - r() * 80, r: 12 + r() * 18, x: 396 }); }

    // grains
    const grains = [];
    { const r = SM.rng(77); for (let i = 0; i < 170; i++) grains.push({ t0: 5.55 + r() * 0.6, vx: 70 + r() * 150, vy: -10 + r() * 60, ox: r() * 70 - 30, oy: r() * 40 - 20, s: Math.floor(r() * 3), j: r() }); }
    const gPaths = [0, 1, 2].map((i) => el('path', { stroke: i === 2 ? SAND_D : SAND, 'stroke-width': [3.2, 4.4, 5.6][i], 'stroke-linecap': 'round', fill: 'none' }, fx));

    // trigger
    const trigLine = el('path', { d: 'M230 1056 C 240 920, 330 800, 480 690', fill: 'none', stroke: HOT, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '6 14' }, fx);
    const halo1 = el('circle', { cx: 230, cy: 1070, r: 60, fill: 'none', stroke: HOT, 'stroke-width': 4 }, fx);
    const halo2 = el('ellipse', { cx: 470, cy: 840, rx: 230, ry: 190, fill: 'none', stroke: HOT, 'stroke-width': 3, 'stroke-dasharray': '4 12' }, fx);
    const halo3 = el('ellipse', { cx: 1130, cy: 880, rx: 250, ry: 190, fill: 'none', stroke: HOT, 'stroke-width': 3, 'stroke-dasharray': '4 12' }, fx);

    // copy line (appears with the animation)
    const copy = el('text', { x: 80, y: 1010, 'font-size': 34, fill: 'var(--ink)', 'font-family': 'Iowan Old Style, Georgia, serif', 'font-style': 'italic' }, fx);
    copy.textContent = '';
    const copyBox = SM.g(fx);
    const c1 = el('text', { x: 975, y: 1118, 'text-anchor': 'middle', 'font-size': 40, 'font-weight': 700, 'font-family': 'Iowan Old Style, Georgia, serif' }, copyBox);
    c1.innerHTML = '<tspan fill="' + HOT + '" font-family="Menlo, monospace" font-size="26" letter-spacing="4">FROM EARTH</tspan>';
    const c2 = el('text', { x: 975, y: 1168, 'text-anchor': 'middle', 'font-size': 34, 'font-family': 'Iowan Old Style, Georgia, serif' }, copyBox);
    c2.textContent = 'Silica-rich sand is collected as a key raw material for glass.';
    copy.remove();

    // lead-out particles toward scene 02
    const lead = []; { const r = SM.rng(31); for (let i = 0; i < 26; i++) lead.push({ t0: 7.0 + i * 0.06, y: 940 + (r() - 0.5) * 40, v: 600 + r() * 400, s: r() }); }
    const leadP = el('path', { stroke: SAND, 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' }, fx);

    const set = (n, o) => { for (const k in o) n.setAttribute(k, o[k]); };

    function render(t) {
      /* master fade for reset */
      const fade = 1 - E.smooth(seg(t, 8.8, 10));
      const trig = seg(t, 0, 1.0);

      // idle breathing marker: loop with period 3s, deterministic in t
      const b = 0.5 + 0.5 * Math.sin((t / 3) * Math.PI * 2);
      set(breath, { r: 66 + b * 10, opacity: 0.35 + 0.4 * (1 - b) });

      // trigger
      const pulse = E.expoOut(seg(t, 0, 0.5));
      set(halo1, { r: 54 + pulse * 28, opacity: (1 - E.in(seg(t, 0.2, 1.6))) * (t < 1.6 ? 1 : 0) });
      const travel = E.expoOut(seg(t, 0.05, 0.9));
      trigLine.setAttribute('stroke-dashoffset', -travel * 120);
      set(trigLine, { opacity: (1 - seg(t, 1.0, 1.8)) * (t > 0.02 ? 1 : 0), 'stroke-dasharray': `${6} ${14}` });
      trigLine.style.clipPath = '';
      const hOp = E.out(seg(t, 0.35, 0.9)) * (1 - E.smooth(seg(t, 1.6, 2.4)));
      set(halo2, { opacity: hOp }); set(halo3, { opacity: hOp });

      // pile
      const taken = E.smooth(seg(t, 2.7, 3.5));
      pileFill.setAttribute('d', pileD(taken));
      pileStip.setAttribute('opacity', 1 - taken * 0.4);
      pile.setAttribute('opacity', fade);

      // arm
      const pose = armPose(t);
      const [a1, a2, a3] = pose.a;
      SM.xf(boomG, P0[0], P0[1], a1);
      SM.xf(stickG, pose.bEnd[0], pose.bEnd[1], a2);
      SM.xf(bucketG, pose.sEnd[0], pose.sEnd[1], a3);
      const cb0 = [560, 800], cb1 = SM.toWorld(P0[0], P0[1], a1, boomL * 0.38, 40);
      cylBoom(cb0, cb1);
      const cs0 = SM.toWorld(P0[0], P0[1], a1, boomL * 0.78, -34);
      const cs1 = SM.toWorld(pose.bEnd[0], pose.bEnd[1], a2, stickL * 0.2, -22);
      cylStick(cs0, cs1);
      const load = E.smooth(seg(t, 2.9, 3.5)) * (1 - E.smooth(seg(t, 5.7, 6.0)));
      bucketSand.setAttribute('opacity', load > 0.02 ? 1 : 0);
      bucketSand.setAttribute('transform', `scale(${(0.6 + 0.4 * load).toFixed(3)})`);

      // dust
      dust.forEach((d, i) => {
        const u = seg(t, d.t0, d.t0 + 1.3);
        const e = E.out(u);
        const op = u > 0 && u < 1 ? 0.7 * (1 - u) : 0;
        const c = dustG[i];
        set(c, { cx: d.x + d.dx * e, cy: GY - 70 + d.dy * e, r: 4 + d.r * e, opacity: op });
      });

      // truck motion
      const drive = E.expoInOut(seg(t, 6.3, 8.9)) * 1100;
      const tx = tOX + drive;
      SM.xf(truck, tx, GY, 0);
      const rolled = (drive / 50) * (180 / Math.PI);
      wheels.forEach((w) => w.setAttribute('transform', `rotate(${rolled.toFixed(2)})`));
      // suspension judder while idling after load
      const shake = (t > 6.0 && t < 7.6) ? Math.sin(t * 60) * 1.4 * E.bump(seg(t, 6.0, 7.6)) : 0;
      truck.setAttribute('transform', `translate(${tx.toFixed(1)} ${(GY + shake).toFixed(1)})`);

      // bed fill from the stream
      const fillH = 76 * E.out(seg(t, 5.6, 6.6));
      bedFill.setAttribute('d', fillH > 0.5 ? bedMask(fillH) : '');
      if (fillH > 0.5) clipRect.setAttribute('y', -108 - fillH - 8), clipRect.setAttribute('height', fillH + 10);
      else clipRect.setAttribute('height', 0);
      bedStip.setAttribute('opacity', fillH > 0.5 ? 1 : 0);

      // grains
      const ds = ['', '', ''];
      const surf = GY - 108 - fillH; // world y of sand surface in bed (local rim)
      const tipOff = (t0) => {
        const q = armPose(t0);
        return SM.toWorld(q.sEnd[0], q.sEnd[1], q.a[2], 90, 22);
      };
      grains.forEach((g) => {
        if (t < g.t0) return;
        const dt = t - g.t0;
        const o = tipOff(g.t0);
        const x = o[0] + g.ox * 0.4 + g.vx * dt, y = o[1] + g.oy * 0.3 + g.vy * dt + 0.5 * 1500 * dt * dt;
        const inBed = x > tOX + 20 && x < tOX + 250;
        if (inBed && y > surf - 6) return;
        if (y > GY + 30) return;
        const len = Math.min(16, 3 + dt * 40);
        const vy = g.vy + 1500 * dt;
        const k = len / Math.hypot(g.vx, vy);
        ds[g.s] += `M${x.toFixed(1)} ${y.toFixed(1)}l${(-g.vx * k).toFixed(1)} ${(-vy * k).toFixed(1)}`;
      });
      gPaths.forEach((p, i) => { p.setAttribute('d', ds[i]); p.setAttribute('opacity', fade); });

      // exhaust
      smoke.forEach((s) => {
        const u = seg(t, s.t0, s.t0 + 1.6);
        const e = E.out(u);
        set(s.el, { cx: s.x + s.dx * e * 0.5, cy: -210 + s.dy * e, r: 3 + s.r * e, opacity: u > 0 && u < 1 ? 0.65 * (1 - u) : 0 });
      });

      // lead-out stream toward scene 02
      let ld = '';
      lead.forEach((p) => {
        const dt = t - p.t0; if (dt < 0 || dt > 1.8) return;
        const x = 1500 + p.v * E.out(dt / 1.8) * 1.0, y = p.y - 80 * Math.sin(dt * 1.7) * p.s;
        ld += `M${x.toFixed(1)} ${y.toFixed(1)}l${(-6 - p.s * 10).toFixed(1)} 0`;
      });
      leadP.setAttribute('d', ld);
      leadP.setAttribute('opacity', fade);

      // arm / truck fade at reset: fade fx, idle linework stays
      armG.setAttribute('opacity', 1);
      truck.setAttribute('opacity', 1);
      // copy
      const cin = E.expoOut(seg(t, 1.4, 2.4));
      copyBox.setAttribute('opacity', cin * fade);
      copyBox.setAttribute('transform', `translate(0 ${((1 - cin) * 18).toFixed(1)})`);

      // reset: truck line art returns to rest position with the fade
      if (t > 8.8) {
        const r = E.smooth(seg(t, 8.8, 10));
        truck.setAttribute('opacity', 1 - r);
        if (t >= 10) truck.setAttribute('opacity', 1);
      }
    }

    return { title: '01  Silica sand mining and loading', duration: 10, render };
  });
})();
