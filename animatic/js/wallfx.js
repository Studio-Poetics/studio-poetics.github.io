/* Sand to Mirror, 20x10 ft wall: projected motion layer.
   Pure function of t. Every anchor is absolute wall mm and matches the linework in wall.js
   (station offsets already applied). Each step holds its settled colours once finished. */
(function () {
  const C = { SAND: '#d9b36a', SAND_D: '#b98f43', HOT: '#b4532a', GLASS: '#bcd6da', SILVER: '#aeb6bc',
    COPPER: '#b8743a', PAINT: '#59372e', WATER: '#7fb0c2', MOLTEN: '#ff9a3c', SMOKE: '#9a948a', LIGHT: '#fff6e0' };
  const BAND = { x0: 304.8, x1: 5791.2, y0: 457.2, y1: 1981.2 };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (t, a, b) => clamp((t - a) / (b - a));
  const expo = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
  const smooth = (u) => u * u * (3 - 2 * u);
  const lerp = (a, b, u) => a + (b - a) * u;
  const f = (n) => Math.round(n * 10) / 10;
  const frac = (x) => x - Math.floor(x);
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  function bez(p, u) {
    const v = 1 - u;
    return [0, 1].map((i) => v * v * v * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u * u * u * p[3][i]);
  }
  const pts = (a) => a.map((p) => `${f(p[0])},${f(p[1])}`).join(' ');
  const poly = (a, fill, op = 1) => `<polygon points="${pts(a)}" fill="${fill}" fill-opacity="${f(op * 100) / 100}"/>`;
  const rect = (x, y, w, h, fill, op = 1) => w > 0 && h > 0 ? `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" fill-opacity="${f(op * 100) / 100}"/>` : '';
  const circ = (x, y, r, fill, op = 1) => r > 0 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" fill-opacity="${f(op * 100) / 100}"/>` : '';
  const line = (x1, y1, x2, y2, col, w, op = 1, dash) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${col}" stroke-width="${w}" stroke-opacity="${f(op * 100) / 100}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const flicker = (t, k) => 0.82 + 0.1 * Math.sin(t * 7.3 + k) + 0.08 * Math.sin(t * 13.1 + k * 2.7);

  /* a sheet of glass lying on a roller bed, seen in the same oblique as the print (top face depth d) */
  function sheet(x0, x1, yTop, col, op = 1, d = 40) {
    const ox = d * 0.5, oy = d * -0.3;
    return poly([[x0, yTop], [x1, yTop], [x1 + ox, yTop + oy], [x0 + ox, yTop + oy]], col, op * 0.75) + rect(x0, yTop, x1 - x0, 8, col, op);
  }
  /* falling grains or drops along a cubic path, looping */
  function stream(p, t, n, col, r, op, speed, seed) {
    let s = '';
    const g = rng(seed);
    for (let i = 0; i < n; i++) { const u = frac(t * speed + i / n + g() * 0.05); const q = bez(p, u); s += circ(q[0] + (g() - 0.5) * 8, q[1], r, col, op); }
    return s;
  }
  /* an irregular angular grain: 5-6 vertices with seeded radius jitter, rotated by rot, with a light facet */
  function grain(x, y, r, seed, col, op, rot) {
    const g = rng(seed), n = 5 + Math.floor(g() * 2), a = [];
    for (let i = 0; i < n; i++) { const th = rot + (i / n) * 2 * Math.PI, rr = r * (0.65 + 0.5 * g()); a.push([x + rr * Math.cos(th), y + rr * 0.8 * Math.sin(th)]); }
    return poly(a, col, op) + (r > 4 ? poly([a[0], a[1], [x, y]], C.LIGHT, op * 0.35) : '');
  }
  function spray(xs, yTop, yBot, col, op, t) {
    let s = '';
    xs.forEach((x, i) => {
      const w = 0.85 + 0.15 * Math.sin(t * 9 + i);
      s += poly([[x, yTop], [x - 22 * w, yBot], [x + 22 * w, yBot]], col, op * 0.45);
      const g = rng(i * 31 + 7);
      for (let k = 0; k < 7; k++) { const u = frac(t * 1.6 + g()); const sx = (g() - 0.5) * 40 * u; s += circ(x + sx, lerp(yTop, yBot, u), 2.6, col, op * 0.9); }
    });
    return s;
  }
  const dashLine = (ptsStr, col, w, op, dash, off) => `<polyline points="${ptsStr}" fill="none" stroke="${col}" stroke-width="${w}" stroke-opacity="${f(op * 100) / 100}" stroke-dasharray="${dash}" stroke-dashoffset="${f(off)}" stroke-linecap="round"/>`;
  /* Station offsets each step's fx was drawn against. When WALL.LAYOUT moves a station,
     at() shifts its fx and label by the difference, so motion stays on the linework. */
  const REF = {
    'step-01-mining': [0, 450], 'step-02-melting': [0, 150], 'step-03a-float': [0, 150], 'step-03b-anneal': [0, 150],
    'step-03c-cut': [80, 310], 'step-04-surface': [90, 0], 'step-05-silver': [80, -140], 'step-06-copper': [0, -500], 'step-07-paint': [-30, 360],
  };
  function delta(id) {
    const r = REF[id], l = (window.WALL && window.WALL.LAYOUT && window.WALL.LAYOUT[id]) || r;
    return r ? [l[0] - r[0], l[1] - r[1]] : [0, 0];
  }
  // layer markers split one builder's output into per-element chunks (see layers())
  const MK = (name) => '\u0001' + name + '\u0002';
  const MKRE = /\u0001([^\u0002]*)\u0002/g;
  function at(id, svg) {
    const [dx, dy] = delta(id);
    if (!(dx || dy)) return svg;
    const open = `<g transform="translate(${f(dx)} ${f(dy)})">`;
    return open + svg.replace(MKRE, (m) => '</g>' + m + open) + '</g>';
  }

  /* ---------- 01 Mining ---------- */
  // Anchors follow the Illustrator art in wall.js mining() (fx mm = file pt * 3.527778 - [61.4, 3.8]).
  const U = (a) => a.map(([x, y]) => [x * 3.527778 - 61.4, y * 3.527778 - 3.8]);
  // the visible sand of the two dotted mounds, kept clear of the excavator
  const SANDS = [
    U([[97, 525.4], [106, 520.6], [119.5, 512.7], [140.7, 494.6], [150, 487], [160, 485], [172, 488], [183, 494], [171, 513.5], [130, 514], [130, 526], [110, 527]]),
    U([[196.3, 513.4], [208.5, 509.6], [220.8, 501.3], [232, 497], [242.8, 501.9], [263, 516], [263, 548], [259.8, 553], [240, 543], [220, 531], [205, 521]]),
  ];
  const inPoly = (x, y, p) => p.reduce((c, [xi, yi], i) => { const [xj, yj] = p[(i + p.length - 1) % p.length]; return (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !c : c; }, false);
  const SPARK = (() => {
    const g = rng(11), out = [];
    SANDS.forEach((p) => {
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (let n = 0, k = 0; n < 26 && k < 400; k++) { const x = lerp(x0, x1, g()), y = lerp(y0, y1, g()); if (inPoly(x, y, p)) { out.push([x, y]); n++; } }
    });
    return out;
  })();
  // truck wheels [x, y, tyre r, hub r]: two rear, one front
  const WHEELS = [[912.5, 1912.7, 37.2, 18.7], [996.2, 1912.7, 37.2, 18.7], [1136.4, 1920, 40.2, 20.2]];
  const LOAD0 = 0.4, SCOOP = 1.5, GO = 5.2, SPEEDUP = 1.6, SPEED = 300; // s, s, s, s, mm/s
  // distance rolled by step-local time tl: smoothstep speed-up, then constant
  const rolled = (tl) => { const u = clamp((tl - GO) / SPEEDUP); return SPEED * (SPEEDUP * (u * u * u - (u * u * u * u) / 2) + Math.max(0, tl - GO - SPEEDUP)); };
  const ROAD = { x0: 840, x1: 1570, y0: 1958, y1: 2000 };
  function s01(t, tl = t) {
    let s = '';
    const wash = 0.38 * expo(ramp(t, 0, 2));
    SANDS.forEach((p) => { s += poly(p, C.SAND, wash); });
    SPARK.forEach(([x, y], i) => { s += circ(x, y, 3.2, C.SAND_D, ramp(t, 0.3, 1.5) * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7))); });
    s += MK('bucket-loads');
    // three loads pour from the bucket into the bed; the heap grows with each one
    for (let c = 0; c < 3; c++) {
      const tc = t - LOAD0 - SCOOP * c;
      if (tc < 0 || tc >= 1.3) continue;
      const gg = rng(40 + c);
      for (let k = 0; k < 46; k++) {
        const u = (tc - gg() * 0.8) / 0.45, dx = gg() - 0.5, sz = 3 + gg() * 3.5;
        if (u < 0 || u >= 1) continue;
        s += circ(962 - 30 * u + dx * (14 + 34 * u), lerp(1712, 1777, u * u), sz, k % 3 ? C.SAND_D : C.SAND, 1);
      }
    }
    s += MK('truck-pile');
    // heap above the bed rim, kept low under the bucket
    const h = [0, 1, 2].reduce((v, c) => v + smooth(ramp(t, LOAD0 + SCOOP * c + 0.4, LOAD0 + SCOOP * c + 1.3)) / 3, 0);
    if (h > 0.02) {
      const Y = 1781, H = (d) => Y - d * h;
      s += poly([[874, Y], [890, H(18)], [916, H(36)], [938, H(22)], [958, H(6)], [992, H(5)], [1020, H(17)], [1044, H(22)], [1062, H(12)], [1078, Y]], C.SAND, 0.95);
      const g = rng(23);
      for (let i = 0; i < 16; i++) { const x = 884 + g() * 66; s += circ(x, Y - (3 + g() * 24 * (1 - Math.abs(x - 916) / 50)) * h, 2.8, C.SAND_D, h); }
    }
    // from here on the truck drives off in place: road slides under it, wheels turn, lamp lights the way
    const d = rolled(tl), on = smooth(ramp(tl, GO - 0.4, GO + 0.2));
    s += MK('truck-road');
    if (on > 0) {
      const W = ROAD.x1 - ROAD.x0, fade = (x) => clamp(Math.min(x - ROAD.x0, ROAD.x1 - x) / 110);
      const strip = (y, h2, col, op) => { let o = ''; for (let x = ROAD.x0; x < ROAD.x1; x += 10) o += rect(x, y, 10.2, h2, col, op * fade(x + 5)); return o; };
      s += strip(ROAD.y0, ROAD.y1 - ROAD.y0, '#77716a', 0.42 * on) + strip(ROAD.y0, 3, INK, 0.7 * on) + strip(ROAD.y1 - 3, 3, INK, 0.7 * on);
      // centre dashes and grit travel right to left (the truck faces right)
      const dash = (x, y, len, th, col, op) => { const a = Math.max(x, ROAD.x0), b = Math.min(x + len, ROAD.x1); return b > a ? rect(a, y, b - a, th, col, op * fade((a + b) / 2)) : ''; };
      for (let k = 0; k < 8; k++) s += dash(ROAD.x0 - 50 + frac((k * 105 - d) / 840) * 840, 1976, 52, 7, '#ffffff', on);
      const g = rng(71);
      for (let k = 0; k < 34; k++) { const x = ROAD.x0 + frac(g() - d / W) * W, y = lerp(ROAD.y0 + 6, ROAD.y1 - 8, g()); s += dash(x, y, 5 + g() * 9, 2.5, INK, 0.45 * on); }
    }
    s += MK('truck-headlight');
    if (on > 0) {
      const lit = on * (0.92 + 0.08 * Math.sin(tl * 11));
      const beam = (far0, far1, op) => poly([[1262, 1895], [1272, 1895], [far1, 1976], [far1 - 20, 1998], [far0, 1998], [1262, 1915]], '#ffc83d', op * lit);
      s += beam(1318, 1570, 0.22) + beam(1345, 1520, 0.22) + beam(1380, 1470, 0.22);
      s += circ(1266, 1905, 17, '#ffc83d', 0.45 * lit) + circ(1266, 1905, 8, '#fff2b8', lit);
    }
    s += MK('truck-wheels');
    if (on > 0) {
      WHEELS.forEach(([x, y, r, hub]) => {
        const a0 = d / r;
        s += circ(x, y, hub - 2, '#cfc8bc', 0.9 * on);
        for (let k = 0; k < 5; k++) { const a = a0 + (k * 2 * Math.PI) / 5; s += line(x, y, x + (hub - 3) * Math.cos(a), y + (hub - 3) * Math.sin(a), INK, 4.5, on); }
        for (let k = 0; k < 10; k++) { const a = a0 + (k * 2 * Math.PI) / 10; s += line(x + (hub + 5) * Math.cos(a), y + (hub + 5) * Math.sin(a), x + (r - 4) * Math.cos(a + 0.12), y + (r - 4) * Math.sin(a + 0.12), INK, 6, 0.75 * on); }
        s += circ(x, y, 4.5, INK, on);
      });
      // dust kicked up behind the rear wheel
      const moving = clamp((tl - GO) / SPEEDUP);
      for (let k = 0; k < 6; k++) { const u = frac(tl * 1.1 + k / 6); s += circ(872 - 70 * u, 1944 - 22 * u + 6 * Math.sin(k * 2.3), 5 + 11 * u, C.SAND, 0.5 * (1 - u) * moving); }
    }
    return at('step-01-mining', s);
  }

  /* ---------- 02 Batching and melting ---------- */
  const SILO = [1236, 1320, 1404, 1488], TINT = [C.SAND, '#e3c98f', '#cdb79a', '#7fae98'];
  const PCT = [70, 15, 10, 5], NAME = ['SILICA SAND', 'SODA ASH', 'LIMESTONE', 'RECYCLED GLASS'];
  function s02(t) {
    let s = '';
    // silo fill height follows the mix ratio (70/15/10/5 of a 320 mm full silo); the % sits on top of each silo
    s += `<text x="1198" y="700" font-family="${MONO}" font-size="20" letter-spacing="7" fill="${C.HOT}" fill-opacity="${op2(ramp(t, 0.2, 0.8))}">BATCH MIX</text>`;
    SILO.forEach((cx, i) => {
      const lv = smooth(ramp(t, 0.3 + 0.3 * i, 2 + 0.3 * i));
      if (lv > 0) {
        s += `<text x="${cx}" y="752" text-anchor="middle" font-family="${IOWAN}" font-style="italic" font-size="40" fill="${C.HOT}" fill-opacity="${op2(lv)}">${Math.round(PCT[i] * lv)}%</text>`;
        s += `<text transform="translate(${cx + 7} 1080) rotate(-90)" font-family="${MONO}" font-size="18" letter-spacing="2" fill="${C.PAINT}" fill-opacity="${op2(0.85 * lv)}">${NAME[i]}</text>`;
      }
    });
    s += MK('silos');
    SILO.forEach((cx, i) => {
      const lv = smooth(ramp(t, 0.3 + 0.3 * i, 2 + 0.3 * i)), fh = 320 * PCT[i] / 70 * lv;
      s += rect(cx - 38, 1090 - fh, 76, fh, TINT[i], 0.6);
      if (lv > 0) s += poly([[cx - 38, 1090], [cx + 38, 1090], [cx + 9, 1160], [cx - 9, 1160]], TINT[i], 0.55 * lv);
      // batch falls through the open gap onto the collector belt
      const on = ramp(t, 2.5, 3), g = rng(20 + i);
      if (on > 0) for (let k = 0; k < 8; k++) { const u = frac(t * 1.1 + k / 8 + i * 0.13), sz = 3 + 3 * g(); s += grain(cx + (g() - 0.5) * 12, lerp(1170, 1388, u * u), sz, 40 * i + k, TINT[i], 0.95 * on, t * 5 + k); }
    });
    s += MK('conveyor-collector-belt');
    const bo = ramp(t, 2.5, 3);
    s += dashLine('1190,1390 1500,1390 1650,1282', C.SAND, 8, 0.8 * bo, '18 22', -t * 60);
    // belt load: a dense mixed layer of grains riding at belt speed, bunching up the incline, tipping into the hopper
    const gb = rng(77);
    for (let k = 0; k < 46 && bo > 0; k++) {
      const sz = 3.5 + 4.5 * gb(), lane = gb(), ph = gb(), ci = Math.floor(gb() * 4);
      const d = frac(t * 0.2 + k / 46 + ph * 0.02) * 495;
      const jit = Math.sin(t * 11 + k * 1.7) * 0.9, up = (1 - lane * 0.9) * sz * 1.1;
      const q = d < 310 ? [1190 + d, 1380 - up + jit] : [1500 + (d - 310) * 150 / 185, 1380 - up - (d - 310) * 108 / 185 + jit];
      const fall = d > 470 ? (d - 470) / 25 : 0;
      s += grain(q[0] + fall * 14, q[1] + fall * fall * 30, sz, 300 + k, TINT[ci], 0.92 * bo * (1 - fall * 0.7), k + d * 0.02);
    }
    s += MK('furnace-melt');
    const lv = smooth(ramp(t, 3.5, 6));
    if (lv > 0) { const yt = 1362 - 62 * lv, e = 22 * (1362 - yt) / 62; s += poly([[1644 - e, yt], [1690 + e, yt], [1690, 1362], [1644, 1362]], C.SAND, 0.8); }
    // burners fire downward onto the melt
    const on = ramp(t, 4, 5);
    for (let x = 1632; x <= 1920; x += 48) {
      const fl = flicker(t, x);
      s += poly([[x - 8, 1408], [x + 8, 1408], [x, 1408 + 30 * fl]], C.HOT, 0.8 * on) + poly([[x - 4, 1408], [x + 4, 1408], [x, 1408 + 16 * fl]], C.MOLTEN, 0.9 * on);
    }
    // open mouth: glowing melt seen through the front
    const gl = ramp(t, 4.5, 6.5), fk = flicker(t, 3);
    if (gl > 0) {
      s += `<path d="M1660,1602 L1660,1522 A120,56 0 0 1 1900,1522 L1900,1602 Z" fill="${C.MOLTEN}" fill-opacity="${f(75 * gl * fk) / 100}"/>`;
      s += `<path d="M1690,1602 L1690,1550 A90,40 0 0 1 1870,1550 L1870,1602 Z" fill="${C.LIGHT}" fill-opacity="${f(55 * gl) / 100}"/>`;
      const a = []; for (let i = 0; i <= 23; i++) { const x = 1665 + i * 10; a.push([x, 1562 + 4 * Math.sin(t * 2.4 + i * 0.7)]); }
      s += poly(a.concat([[1895, 1602], [1665, 1602]]), C.HOT, 0.8 * gl);
    }
    s += rect(1960, 1520, 96, 16, C.MOLTEN, 0.85 * ramp(t, 6.5, 8) * flicker(t, 5));
    s += MK('furnace-temp-counter');
    // furnace temperature counter with a thermometer bar
    const ft = expo(ramp(t, 3.8, 6.2)), fo = ramp(t, 3.4, 4);
    if (fo > 0) {
      s += `<text x="1750" y="1228" font-family="${MONO}" font-size="20" letter-spacing="7" fill="${C.HOT}" fill-opacity="${op2(fo)}">FURNACE</text>`;
      s += `<text x="1750" y="1306" font-family="${IOWAN}" font-style="italic" font-size="72" fill="${C.HOT}" fill-opacity="${op2(fo)}">${Math.round(20 + 1680 * ft)} °C</text>`;
      s += rect(1750, 1322, 210, 8, C.HOT, 0.2 * fo) + rect(1750, 1322, 210 * ft, 8, ft > 0.6 ? C.MOLTEN : C.HOT, 0.9 * fo);
    }
    return at('step-02-melting', s);
  }

  /* ---------- 03 Glass making: float bath, lehr, cutting ---------- */
  const ZONE = [3016, 3122, 3245, 3367, 3474], FANS = [3073, 3196, 3318, 3441];
  const CUT = { x0: 3580, x1: 4010, y: 1810, ox: 70, oy: -42, scores: [3690, 3800, 3910] };
  function s03(t) {
    let s = '';
    s += rect(1960, 1520, 96, 16, C.MOLTEN, 0.8 * flicker(t, 5));
    // tin bath: ribbon spreads downstream and cools from molten to glass
    const p = expo(ramp(t, 0.2, 3.6)), xr = lerp(2040, 2880, p);
    if (p > 0) {
      s += `<polygon points="${pts([[2040, 1530], [xr, 1530], [xr + 55, 1497], [2095, 1497]])}" fill="url(#wfx-ribbon)" fill-opacity="0.9"/>`;
      s += rect(2040, 1530, xr - 2040, 10, 'url(#wfx-ribbon)', 0.9);
      for (let k = 0; k < 4; k++) { const x = 2060 + frac(t * 0.18 + k / 4) * 800; if (x < xr - 20) s += line(x, 1524, x + 30, 1506, C.LIGHT, 3, 0.5); }
    }
    s += MK('lehr-ribbon');
    // lehr: the ribbon rides the rollers through zones that step down from hot to cool
    const lp = expo(ramp(t, 3.8, 8)), zon = ramp(t, 3.8, 4.6) * (1 - 0.6 * ramp(t, 8, 9));
    if (lp > 0) s += rect(2880, 1525, 680 * lp, 6, 'url(#wfx-lehr)', 0.95);
    s += MK('conveyor-lehr-rollers');
    s += dashLine('2880,1542 3560,1542', C.GLASS, 6, 0.6 * zon, '6 24', -t * 80);
    s += MK('lehr-zones-fans');
    for (let z = 0; z < 4; z++) s += rect(ZONE[z] + 3, 1489, ZONE[z + 1] - ZONE[z] - 6, 57, C.HOT, zon * [0.45, 0.32, 0.2, 0.1][z] * (0.85 + 0.15 * Math.sin(t * 3 - z)));
    FANS.forEach((cx, i) => { for (let b = 0; b < 3; b++) { const a = t * 6 + i + b * 2.094; s += line(cx, 1385, cx + 15 * Math.cos(a), 1385 + 15 * Math.sin(a), C.WATER, 5, zon); } });
    s += MK('temp-chart');
    // temperature profile: 1050 °C at the bath inlet, 600 °C into the lehr, 60 °C out; a live marker rides the glass front
    const yOf = (T) => 1325 - 200 * T / 1050;
    const tOf = (x) => { if (x <= 2880) return 1050 - 450 * (x - 2040) / 840; const v = (x - 2880) / 680; return 600 - 540 * (1 - Math.exp(-3 * v)) / (1 - Math.exp(-3)); };
    const co = ramp(t, 0.1, 0.6), mx = t < 3.8 ? xr : 2880 + 680 * lp;
    if (co > 0) {
      const all = [], cur = [];
      for (let x = 2040; x <= 3560; x += 20) { all.push([x, yOf(tOf(x))]); if (x <= mx) cur.push([x, yOf(tOf(x))]); }
      cur.push([mx, yOf(tOf(mx))]);
      s += `<polyline points="${pts(all)}" fill="none" stroke="${C.HOT}" stroke-width="3" stroke-opacity="${op2(0.35 * co)}" stroke-dasharray="4 12" stroke-linecap="round"/>`;
      s += `<polygon points="${pts(cur.concat([[mx, 1325], [2040, 1325]]))}" fill="url(#wfx-temp)" fill-opacity="${op2(0.35 * co)}"/>`;
      s += `<polyline points="${pts(cur)}" fill="none" stroke="${C.HOT}" stroke-width="5" stroke-opacity="${op2(co)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += line(2040, 1325, 3560, 1325, C.HOT, 3, 0.4 * co) + line(2880, 1315, 2880, 1335, C.HOT, 3, 0.6 * co);
      [[2040, 1050, 1112], [2880, 600, 1195]].forEach(([x, T, y]) => {
        const o = clamp((mx - x - 80) / 120) * co;
        if (o > 0) s += `<text x="${x}" y="${y}" font-family="${MONO}" font-size="24" fill="${C.HOT}" fill-opacity="${op2(0.75 * o)}">${T} °C</text>`;
      });
      const my = yOf(tOf(mx));
      s += poly([[mx - 12, my - 22], [mx + 12, my - 22], [mx, my - 4]], C.HOT, co);
      s += line(mx, my + 6, mx, 1325, C.HOT, 2, 0.6 * co, '4 8');
      s += `<text x="${f(mx + 16)}" y="${f(my - 16)}" font-family="${IOWAN}" font-style="italic" font-size="48" fill="${C.HOT}" fill-opacity="${op2(co)}">${Math.round(tOf(mx))} °C</text>`;
    }
    let c = '', hop = '';
    // annealed glass hops off the lehr onto the cutting table (FLOW is absolute, so not shifted)
    if (FLOW && t > 7.8 && t < 9.2) { const u = (t - 7.8) / 1.1; hop = comet(FLOW.B.p, smooth(clamp(u)), C.GLASS, 1 - ramp(u, 1, 1.27)); }
    // cutting table: the glass slides right under a FIXED scoring head (x 3780), stops, the head crosses the sheet
    // front to back and scores it, then the glass advances to the next mark. Pieces part at the end.
    const land = ramp(t, 8.4, 9.2);
    if (land > 0) {
      const XC = 3780, LEN = 270, PW = LEN / 4, D0 = 3330;
      const dK = [XC - 3 * PW, XC - 2 * PW, XC - PW];             // glass offset at each cut, first cut is the farthest mark
      const mv = (a, b) => smooth(ramp(t, a, b));
      const T = [[8.8, 10.6], [11.6, 12.6], [13.6, 14.6]];       // advance windows
      const SC = [[10.6, 11.6], [12.6, 13.6], [14.6, 15.6]];     // scoring windows
      let d = D0;
      d = lerp(D0, dK[0], mv(T[0][0], T[0][1]));
      d = lerp(d, dK[1], mv(T[1][0], T[1][1]));
      d = lerp(d, dK[2], mv(T[2][0], T[2][1]));
      const gp = 7 * smooth(ramp(t, 15.8, 17));
      const sh = (i) => gp * (i - 1.5);
      const clip = `<clipPath id="wfx-cutclip"><rect x="3582" y="1700" width="560" height="140"/></clipPath>`;
      let g = '';
      for (let i = 0; i < 4; i++) {
        const a = d + i * PW + sh(i), b = d + (i + 1) * PW + sh(i) - 2;
        g += poly([[a, CUT.y], [b, CUT.y], [b + CUT.ox, CUT.y + CUT.oy], [a + CUT.ox, CUT.y + CUT.oy]], C.GLASS, 0.85 * land);
        g += rect(a, CUT.y, b - a, 7, '#fff', 0.55 * land);
      }
      // score lines ride on the glass: score k sits at local 3 - k pieces from the left
      let head = '';
      SC.forEach(([a, b], k) => {
        const u = smooth(ramp(t, a, b)), px = (3 - k) * PW;       // k=0 scores the mark nearest the leading edge
        const x = d + (3 - k) * PW + sh(3 - k) - (px === 0 ? 0 : 0);
        if (u > 0) g += line(x, CUT.y, x + CUT.ox * u, CUT.y + CUT.oy * u, C.LIGHT, 3.5, 0.95);
        if (u > 0 && u < 1) {
          const hx = XC + CUT.ox * u, hy = CUT.y + CUT.oy * u;
          head += circ(hx, hy, 16, C.LIGHT, 0.45) + circ(hx, hy, 8, '#fff', 0.95);
          for (let q = 0; q < 5; q++) { const aq = t * 9 + q * 1.3; head += line(hx, hy, hx + 22 * Math.cos(aq), hy - 14 * Math.abs(Math.sin(aq)) - 4, C.LIGHT, 2, 0.7); }
        }
      });
      // the head rests at the table front between cuts
      const moving = SC.some(([a, b]) => t > a && t < b);
      if (!moving) head += circ(XC, CUT.y, 7, C.LIGHT, 0.55 * land);
      c += `<defs>${clip}</defs><g clip-path="url(#wfx-cutclip)">${g}</g>` + head;
    }
    return at('step-03a-float', s) + MK('connector-hop-B') + hop + MK('cutting-table') + at('step-03c-cut', c);
  }

  /* ---------- 04 Surface prep ---------- */
  function s04(t) {
    const x0 = lerp(4100, 4250, smooth(ramp(t, 0, 7))), on = ramp(t, 0.5, 1.2) * (1 - ramp(t, 6.4, 7.2));
    let s = sheet(x0, x0 + 300, 1781, C.GLASS, 0.9);
    s += MK('polishing-discs');
    // polishing discs: each descends onto the glass, spins and buffs, then lifts clear; staggered so they ripple
    [4220, 4340, 4460].forEach((cx, k) => {
      if (on <= 0) return;
      const ph = frac((t - 0.8 - k * 0.55) / 1.7), w = 0.5 - 0.5 * Math.cos(2 * Math.PI * ph); // 0 = up, 1 = down
      const press = smooth(clamp((w - 0.6) / 0.4));
      const dy = lerp(-34, 6, w);
      s += line(cx, 1690 + dy, cx, 1748 + dy, C.WATER, 7, 0.8 * on);
      s += `<ellipse cx="${cx}" cy="${f(1756 + dy)}" rx="54" ry="13" fill="${C.WATER}" fill-opacity="${f((0.16 + 0.3 * press) * on * 100) / 100}" stroke="${C.WATER}" stroke-width="5" stroke-opacity="${f(on * 90) / 100}" stroke-dasharray="20 14" stroke-dashoffset="${f(-t * (120 + 260 * press))}"/>`;
      if (press > 0.2) s += circ(cx, 1778, 8 * press, C.LIGHT, 0.6 * on) + line(cx - 40, 1779, cx + 40, 1779, C.LIGHT, 3, 0.7 * press * on);
    });
    s += MK('wash-sprays');
    if (on > 0) s += spray([4160, 4280, 4400, 4520], 1700, 1778, C.WATER, on * 0.7, t);
    s += MK('conveyor');
    s += dashLine('4090,1800 4580,1800', C.GLASS, 6, 0.6 * ramp(t, 0, 0.6), '6 24', -t * 60);
    s += MK('glint');
    const gl = ramp(t, 6, 7.6);
    if (gl > 0 && gl < 1) { const gx = lerp(x0, x0 + 300, gl); s += line(gx, 1781, gx + 20, 1769, C.LIGHT, 6, 0.9 * Math.sin(Math.PI * gl)); }
    return at('step-04-surface', s);
  }

  /* ---------- 05 / 06: spray gantry over a roller bed, coat advances with the glass ---------- */
  function coated(cfg, t) {
    const on = ramp(t, 0.6, 1.2) * (1 - ramp(t, 7, 7.8)), p = smooth(ramp(t, 1, 7));
    const front = lerp(cfg.sx0, cfg.sx1, p);
    let s = dashLine(`${cfg.bx0},${cfg.by} ${cfg.bx1},${cfg.by}`, cfg.base, 6, 0.6 * ramp(t, 0, 0.6), '6 24', -t * 60);
    s += MK('glass-sheet');
    s += sheet(cfg.sx0, cfg.sx1, cfg.top, cfg.base, 0.85);
    s += MK('silver-coat');
    if (p > 0) s += sheet(cfg.sx0, front, cfg.top, cfg.coat, 0.95);
    s += MK('spray-gantry');
    cfg.nz.forEach((nx, i) => {
      const k = on * clamp(1 - Math.abs(nx - front) / 90);
      if (k > 0.02) s += spray([nx], cfg.tip, cfg.top - 4, cfg.coat, k, t + i * 0.37);
    });
    return s;
  }
  const NZ05 = []; for (let x = 4676; x <= 4936; x += 52) NZ05.push(x);
  const s05 = (t) => at('step-05-silver', coated({ bx0: 4610, bx1: 5030, by: 1300, nz: NZ05, tip: 1210, sx0: 4650, sx1: 4950, top: 1281, base: C.GLASS, coat: C.SILVER }, t));
  /* ---------- 06 Copper: rinse, copper gantry, final rinse and air knife on one long bed ---------- */
  const NZ06 = [[5096, C.WATER, 1226], [5148, C.WATER, 1226], [5262, C.COPPER, 1214], [5314, C.COPPER, 1214], [5394, C.COPPER, 1214], [5446, C.COPPER, 1214], [5582, C.WATER, 1226], [5634, C.WATER, 1226]];
  function s06(t) {
    const on = ramp(t, 0.6, 1.2) * (1 - ramp(t, 7.4, 8)), a = lerp(4960, 5450, smooth(ramp(t, 0.5, 7.5))), b = a + 300;
    const sh = (x0, x1, col, op) => { x0 = Math.max(x0, 5030); x1 = Math.min(x1, 5755); return x1 - x0 > 2 ? sheet(x0, x1, 1281, col, op) : ''; };
    let s = dashLine('5030,1300 5755,1300', C.SILVER, 6, 0.6 * ramp(t, 0, 0.6), '6 24', -t * 60);
    // the silvered sheet rides left to right; copper only lands once it passes the copper gantry
    s += MK('sheets') + sh(a, b, C.SILVER, 0.85) + sh(Math.max(a, 5262), b, C.COPPER, 0.95);
    // each nozzle sprays only while glass is under it
    s += MK('sprayers');
    NZ06.forEach(([nx, col, tip], i) => {
      const k = on * clamp((nx - a) / 40) * clamp((b - nx) / 40);
      if (k > 0.02) s += spray([nx], tip, 1277, col, k, t + i * 0.37);
    });
    s += MK('rinse-drips');
    if (a < 5708 && b > 5708) [5696, 5708, 5720].forEach((x, i) => { s += line(x, 1266, x - 12, 1286, C.WATER, 3, 0.8 * on * (0.6 + 0.4 * Math.sin(t * 9 + i))); });
    return at('step-06-copper', s);
  }

  /* ---------- 07 Paint: coat 1, IR dryer, coat 2; glass runs right to left towards the frame ---------- */
  const V07 = 120, X0 = 5120, X1 = 5725, CU = [[5630, 1.8, 0.55], [5210, 5.3, 0.95]], DRY = [5374, 5526], TOFF = 8.2;
  function s07(t) {
    const on = ramp(t, 0.6, 1.2) * (1 - ramp(t, 7.6, 8.4));
    // the riser passes behind the roller bed, so the dash is hidden where the glass and rollers are
    let s = dashLine('5330,1874 5330,1810', C.PAINT, 8, 0.85 * on, '16 18', -t * 120);
    s += dashLine('5330,1760 5330,1525 5210,1525 5210,1566', C.PAINT, 8, 0.85 * on, '16 18', -t * 120 - 134);
    s += dashLine('5330,1760 5330,1525 5630,1525 5630,1566', C.PAINT, 8, 0.85 * on, '16 18', -t * 120 - 134);
    s += circ(5330, 1874, 14 + 4 * Math.sin(t * 8), C.PAINT, 0.5 * on);
    // curtains fall from each head onto the passing glass
    s += MK('curtains');
    CU.forEach(([cx, t0], i) => {
      const cu = expo(ramp(t, t0 - 0.8, t0)) * (1 - ramp(t, TOFF, TOFF + 0.6)) * 132;
      if (cu <= 0) return;
      s += rect(cx - 55, 1646, 110, cu, C.PAINT, 0.5);
      for (let x = cx - 48; x < cx + 52; x += 14) s += line(x, 1646 + frac(t * 2 + x * 0.01 + i * 0.3) * cu * 0.6, x, 1646 + cu, C.PAINT, 3, 0.8);
    });
    // glass pieces ride right to left; each coat starts where its curtain meets the glass
    const sh = (x0, x1, col, op) => { x0 = Math.max(x0, X0); x1 = Math.min(x1, X1); return x1 - x0 > 2 ? sheet(x0, x1, 1781, col, op) : ''; };
    const d = ramp(t, 2.6, 3.3) * (1 - 0.7 * ramp(t, 8.2, 9));
    s += MK('sheets');
    for (let k = -1; k <= 3; k++) {
      const a = 5900 - (t * V07) % 220 - k * 220, b = a + 170;
      s += sh(a, b, C.COPPER, 0.85);
      CU.forEach(([cx, t0, op]) => {
        if (t <= t0) return;
        s += sh(Math.max(a, cx - V07 * (t - t0)), Math.min(b, t > TOFF ? cx - V07 * (t - TOFF) : cx), C.PAINT, op);
      });
      if (d > 0) s += sh(Math.max(a, DRY[0]), Math.min(b, DRY[1]), C.HOT, 0.35 * d);
    }
    // dryer: heater tubes glow, the window washes warm, heat leaves the open roof line
    s += MK('dryer');
    if (d > 0) {
      s += rect(5374, 1664, 152, 136, C.HOT, 0.16 * d);
      for (let k = 0; k < 3; k++) s += rect(5384, 1676 + 14 * k, 132, 7, C.MOLTEN, 0.9 * d * flicker(t, 9 + k));
      for (let k = 0; k < 3; k++) {
        const w = []; for (let i = 0; i <= 8; i++) w.push([5410 + k * 40 + 6 * Math.sin(t * 4 + i * 0.9 + k), 1660 - i * 9]);
        s += `<polyline points="${pts(w)}" fill="none" stroke="${C.HOT}" stroke-width="3" stroke-opacity="${f(d * 60) / 100}"/>`;
      }
    }
    s = at('step-07-paint', s);
    // the finished piece leaves the line for the frame, which lights up as a mirror
    s += MK('connector-hop-G');
    if (FLOW && FLOW.G && t > 6.6 && t < 8) { const u = (t - 6.6) / 1.2; s += comet(FLOW.G.p, smooth(clamp(u)), C.GLASS, 1 - ramp(u, 1, 1.17)); }
    const M = (window.WALL && window.WALL.MIR) || { cx: 4865, cy: 1735, k: 0.76 }, mk = M.k || 0.76, mo = ramp(t, 7.8, 8.6);
    s += MK('mirror-glow');
    if (mo > 0) s += `<ellipse cx="${M.cx}" cy="${M.cy}" rx="${124*mk}" ry="${164*mk}" fill="${C.SILVER}" fill-opacity="${op2(0.2 * mo)}"/>`;
    const gl = ramp(t, 7.6, 8.8);
    s += MK('mirror-glint');
    if (gl > 0 && gl < 1) { const gx = lerp(M.cx - 200*mk, M.cx + 200*mk, expo(gl)); s += `<g clip-path="url(#wfx-mirror)">${line(gx - 45*mk, M.cy + 180*mk, gx + 45*mk, M.cy - 180*mk, C.LIGHT, 20*mk, 0.8 * Math.sin(Math.PI * gl))}</g>`; }
    return s;
  }

  /* ---------- animated text layer ---------- */
  const IOWAN = `'Iowan Old Style', 'Palatino Linotype', Georgia, serif`, MONO = `Menlo, 'SF Mono', monospace`;
  const SLOT = {
    '01': { x: 380, y: 1150, w: 600, N: 220, T: 96, F: 28, lines: ['Mining'], col: C.HOT, kick: 'FROM EARTH', fact: 'Silica-rich sand is collected as a key raw material for glass.' },
    '02': { x: 1590, y: 625, w: 400, N: 180, T: 72, F: 26, lines: ['Batching and', 'melting'], col: C.HOT, fact: 'Raw materials are taken and prepared before glass making.' },
    '03': { x: 2080, y: 600, w: 1400, N: 220, T: 96, F: 28, lines: ['Glass making'], col: C.HOT, phases: [[0, 'FLOAT', '1050 °C to 600 °C'], [4, 'ANNEALING', '600 °C to 60 °C'], [8, 'CUTTING', '']] },
    '04': { x: 3680, y: 960, w: 420, N: 170, T: 64, F: 24, lines: ['Surface', 'preparation'], col: C.WATER, fact: 'Fine sprays wash the entire surface evenly and polishing discs rotate over the glass sheet' },
    '05': { x: 4610, y: 640, w: 360, N: 120, T: 56, F: 20, lines: ['Silvering'], col: C.WATER, fact: 'silver nitrate solution which is then sprayed on glass sheet to give a reflective surface to it.' },
    '06': { x: 5010, y: 640, w: 330, N: 120, T: 56, F: 20, lines: ['Copper', 'coating'], col: C.COPPER, fact: 'Copper coat protects silver from atmosphere oxygen.' },
    '07': { x: 5380, y: 640, w: 400, N: 120, T: 56, F: 20, lines: ['Paint coating'], col: C.HOT, fact: 'Two layers of protective paint are coated.' },
  };
  const op2 = (v) => f(clamp(v) * 100) / 100;
  function wrap(str, n) {
    const out = []; let cur = '';
    str.split(' ').forEach((w) => { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; });
    if (cur) out.push(cur);
    return out;
  }
  const base = (L, k) => L.y + 0.8 * L.N + 10 + 0.85 * L.T + k * 1.05 * L.T;
  // typed monospace block with a blinking caret; t0 = when typing starts
  function typed(L, str, tl, t0, y0, op) {
    if (!str || tl < t0 || op <= 0) return '';
    const rows = wrap(str, Math.floor(L.w / (0.6 * L.F)));
    let left = Math.floor((tl - t0) * 30), s = '', cx = L.x, cy = y0;
    rows.forEach((r, k) => {
      if (left <= 0) return;
      const vis = r.slice(0, left), y = y0 + k * 1.4 * L.F;
      s += `<text x="${L.x}" y="${f(y)}" font-family="${MONO}" font-size="${L.F}" fill="${L.col}" fill-opacity="${op2(op)}" style="white-space:pre">${vis}</text>`;
      cx = L.x + vis.length * 0.6 * L.F; cy = y; left -= r.length + 1;
    });
    // caret blinks while typing and for a second after, then the line simply stays
    if (tl < t0 + str.length / 30 + 1 && Math.floor(tl * 2) % 2 === 0) s += rect(cx + 4, cy - 0.8 * L.F, 0.55 * L.F, 0.95 * L.F, L.col, 0.8 * op);
    return s;
  }
  function label(st, tl) {
    const L = SLOT[st.id];
    let s = '';
    // numeral: stroked outline wiped in by a growing clip, then a faint fill; it stays for the rest of the loop
    const rev = expo(ramp(tl, 0, 0.8)), W = 1.25 * L.N;
    const cid = `wfx-num-${st.id}`;
    s += `<clipPath id="${cid}"><rect x="${f(L.x - 10)}" y="${L.y - 20}" width="${f(W * rev + 10)}" height="${f(L.N + 40)}"/></clipPath>`;
    s += `<text x="${L.x}" y="${f(L.y + 0.78 * L.N)}" clip-path="url(#${cid})" font-family="${IOWAN}" font-size="${L.N}" fill="${L.col}" fill-opacity="${op2(0.25 * ramp(tl, 0.6, 1.3))}" stroke="${L.col}" stroke-width="${f(Math.max(3, 0.02 * L.N))}">${st.id}</text>`;
    // kicker beside the numeral
    const kx = L.x + 1.2 * L.N + 20, ky = L.y + 0.32 * L.N, kin = expo(ramp(tl, 0.4, 1.2));
    const kick = (txt, o) => `<text x="${f(kx)}" y="${f(ky)}" font-family="${MONO}" font-size="${f(L.F * 0.9)}" letter-spacing="${f(L.F * 0.35)}" fill="${L.col}" fill-opacity="${op2(o)}">${txt}</text>`;
    if (L.phases) {
      // phase kickers stack under STEP 03; the current phase is full strength, past ones dim
      s += kick(`STEP 03`, kin);
      L.phases.forEach((ph, i) => {
        const nx = L.phases[i + 1], a = expo(ramp(tl, ph[0], ph[0] + 0.5));
        if (a <= 0) return;
        const o = a * (nx && tl >= nx[0] ? 1 - 0.45 * ramp(tl, nx[0], nx[0] + 0.4) : 1);
        s += `<g transform="translate(${f(18 * (1 - a))} ${f((i + 1) * 1.2 * L.F)})">${kick(ph[1], o)}</g>`;
      });
    } else s += kick(L.kick || `STEP ${st.id}`, kin);
    // title: letters rise in one by one
    let gi = 0;
    L.lines.forEach((ln, k) => {
      let prev = 0, ts = '';
      for (const ch of ln) {
        const a = expo(ramp(tl, 0.3 + 0.04 * gi, 1.2 + 0.04 * gi)), off = 40 * (1 - a);
        ts += `<tspan dy="${f(off - prev)}" fill-opacity="${op2(a)}">${ch}</tspan>`;
        prev = off; gi++;
      }
      s += `<text x="${L.x}" y="${f(base(L, k))}" font-family="${IOWAN}" font-style="italic" font-size="${L.T}" fill="${L.col}" style="white-space:pre">${ts}</text>`;
    });
    // rule drawn on under the title
    const ry = base(L, L.lines.length - 1) + 0.38 * L.T, rw = L.w * expo(ramp(tl, 0.9, 1.6));
    if (rw > 1) s += line(L.x, ry, L.x + rw, ry, L.col, 3, 0.8);
    // fact typed out in monospace
    const fy = ry + 1.3 * L.F;
    if (L.phases) {
      let j = 0;
      L.phases.forEach((ph) => { if (ph[2]) s += typed(L, `${ph[1]}  ${ph[2]}`, tl, ph[0] + 0.5, fy + 1.4 * L.F * j++, 1); });
    } else s += typed(L, L.fact, tl, 1.5, fy, 1);
    return s;
  }
  // finale: each title lights up as the sweep passes over it
  function finaleTitles(sx) {
    let s = '';
    STEPS.forEach((st) => {
      const L = SLOT[st.id], g = st.groups[0], dx = delta(g)[0], cx = L.x + dx + L.w / 2, o = 0.9 * Math.exp(-Math.pow((sx + 250 - cx) / 300, 2));
      if (o < 0.02) return;
      let t = '';
      L.lines.forEach((ln, k) => { t += `<text x="${L.x}" y="${f(base(L, k))}" font-family="${IOWAN}" font-style="italic" font-size="${L.T}" fill="${L.col}" fill-opacity="${op2(o)}" style="white-space:pre">${ln}</text>`; });
      s += at(g, t);
    });
    return s;
  }

  /* ---------- zoom circles: magnified insets beside the action ---------- */
  const INK = '#2b2a28';
  // ring + clip + dotted leader. inner(cx,cy,R) is drawn clipped to the circle. u = 0..1 reveal.
  function zoomShell(id, cx, cy, R, u, inner, leader) {
    if (u <= 0) return '';
    const r = R * expo(clamp(u * 1.4));
    const circum = 2 * Math.PI * R;
    let s = `<g data-zoom="${id}"><defs><clipPath id="wfx-z-${id}"><circle cx="${cx}" cy="${cy}" r="${f(r)}"/></clipPath></defs>`;
    if (leader) {
      const [tx, ty] = leader, a = Math.atan2(ty - cy, tx - cx), lu = smooth(ramp(u, 0.1, 0.7));
      const sx = cx + Math.cos(a) * (R + 8), sy = cy + Math.sin(a) * (R + 8);
      s += line(sx, sy, lerp(sx, tx, lu), lerp(sy, ty, lu), INK, 3, 0.7, '2 9');
      s += circ(lerp(sx, tx, lu), lerp(sy, ty, lu), 7 * lu, INK, 0.8);
    }
    s += circ(cx, cy, r, '#f6efde', 0.97);
    s += `<g clip-path="url(#wfx-z-${id})">${inner(ramp(u, 0.35, 1))}</g>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${f(r)}" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="${f(circum * clamp(u * 1.3))} ${f(circum)}" transform="rotate(-90 ${cx} ${cy})"/>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${f(r + 13)}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-opacity="0.5" stroke-dasharray="2 10"/>`;
    return s + '</g>';
  }
  // text along the top (dir 1) or bottom (dir -1) arc of radius rr
  function arcText(id, cx, cy, rr, dir, txt, size, col, op, sp = 6) {
    if (op <= 0) return '';
    const d = dir > 0 ? `M ${cx - rr} ${cy} A ${rr} ${rr} 0 0 1 ${cx + rr} ${cy}` : `M ${cx - rr} ${cy} A ${rr} ${rr} 0 0 0 ${cx + rr} ${cy}`;
    return `<path id="wfx-arc-${id}" d="${d}" fill="none"/><text font-family="${MONO}" font-size="${size}" letter-spacing="${sp}" fill="${col}" fill-opacity="${op2(op)}" text-anchor="middle"><textPath href="#wfx-arc-${id}" startOffset="50%">${txt}</textPath></text>`;
  }
  // inside of the furnace: molten bath, melting grains, bubbles, gas flames from above
  function zoomFurnace(tl, t) {
    const cx = 700, cy = 850, R = 200, u = ramp(tl, 1.2, 3.2);
    const inner = (v) => {
      const g = rng(77);
      let s = rect(cx - R, cy - R, 2 * R, 2 * R, '#3a2a22', 1);
      // bath, rocking surface
      const sy = cy + 20;
      let top = `M ${cx - R} ${sy}`;
      for (let x = -R; x <= R; x += 20) top += ` L ${cx + x} ${f(sy + 7 * Math.sin(t * 2 + x * 0.04))}`;
      s += `<path d="${top} L ${cx + R} ${cy + R} L ${cx - R} ${cy + R} Z" fill="${C.MOLTEN}"/>`;
      s += rect(cx - R, cy + 90, 2 * R, R - 90, C.HOT, 0.55);
      // convection: glowing swirls
      for (let k = 0; k < 3; k++) {
        const a0 = t * 0.6 + k * 2.1;
        s += `<path d="M ${f(cx - 120 + 30 * k)} ${cy + 80} q ${f(60 * Math.cos(a0))} -50 120 0 t 110 20" fill="none" stroke="${C.LIGHT}" stroke-width="5" stroke-opacity="0.35" stroke-linecap="round"/>`;
      }
      // sand grains dropping in and dissolving at the surface
      for (let i = 0; i < 16; i++) {
        const ph = frac(t * 0.35 + i / 16 + g() * 0.1), gx = cx - 140 + g() * 280;
        const gy = lerp(cy - R + 30, sy + 4, ph);
        s += grain(gx, gy, 9 * (1 - ph * 0.5), 400 + i, C.SAND, 1 - ph * 0.3, ph * 300);
      }
      // bubbles rising through the melt
      for (let i = 0; i < 14; i++) {
        const ph = frac(t * 0.25 + i / 14 + g() * 0.2), bx = cx - 160 + g() * 320 + 8 * Math.sin(t * 2 + i), r0 = 4 + g() * 8;
        const by = lerp(cy + R - 10, sy + 6, ph);
        s += `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(r0)}" fill="none" stroke="${C.LIGHT}" stroke-width="2" stroke-opacity="0.8"/>` + circ(bx - r0 * 0.3, by - r0 * 0.3, r0 * 0.25, C.LIGHT, 0.9);
      }
      // gas flames licking down from the crown
      for (let k = 0; k < 5; k++) {
        const fx = cx - 140 + k * 70, L = 90 + 28 * Math.sin(t * 9 + k * 2) ;
        s += `<path d="M ${fx - 22} ${cy - R} Q ${fx + 6 * Math.sin(t * 11 + k)} ${cy - R + L * 0.6} ${fx} ${cy - R + L} Q ${fx + 4} ${cy - R + L * 0.5} ${fx + 22} ${cy - R} Z" fill="${C.MOLTEN}" fill-opacity="0.9"/>`;
        s += `<path d="M ${fx - 10} ${cy - R} Q ${fx} ${cy - R + L * 0.5} ${fx} ${cy - R + L * 0.7} Q ${fx} ${cy - R + L * 0.4} ${fx + 10} ${cy - R} Z" fill="${C.LIGHT}" fill-opacity="0.85"/>`;
      }
      return s;
    };
    const a = ramp(tl, 2.6, 3.6), b = ramp(tl, 3.2, 4.2);
    let s = zoomShell('furnace', cx, cy, R, u, inner, [1640, 1540]);
    s += arcText('f1', cx, cy, R + 30, 1, 'GAS JETS HEAT THE BATCH TO 1700 °C', 24, C.HOT, a);
    s += arcText('f2', cx, cy, R + 40, -1, 'INSIDE THE FURNACE', 20, INK, b, 8);
    if (u > 0.6) {
      s += `<text x="${cx}" y="${cy + 10}" text-anchor="middle" font-family="${IOWAN}" font-style="italic" font-weight="700" font-size="50" fill="${C.LIGHT}" stroke="#3a2a22" stroke-width="1.5" paint-order="stroke" fill-opacity="${op2(a)}">Red-hot</text>`;
      s += `<text x="${cx}" y="${cy + 62}" text-anchor="middle" font-family="${IOWAN}" font-style="italic" font-weight="700" font-size="50" fill="${C.LIGHT}" stroke="#3a2a22" stroke-width="1.5" paint-order="stroke" fill-opacity="${op2(b)}">liquid glass</text>`;
    }
    return s;
  }
  // cross-section of the coating stack, grows through steps 05, 06, 07; layers are not to scale
  function zoomStack(t) {
    const cx = 4350, cy = 800, R = 190;
    const s5 = STEPS[4].start, s6 = STEPS[5].start, s7 = STEPS[6].start;
    const u = ramp(t, s5 + 0.6, s5 + 2.6);
    if (u <= 0) return '';
    const gt = cy + 50; // glass top
    const L = [ // slot, thickness, colour, grows at [from, to]
      [3, 8, '#8a8f93', [s5 + 1.5, s5 + 2.5]],
      [2, 16, '#cfd6db', [s5 + 3, s5 + 5.5]],
      [1, 20, C.COPPER, [s6 + 1, s6 + 3.5]],
      [0, 30, C.PAINT, [s7 + 1.5, s7 + 4]],
      [0, 30, '#7a4e40', [s7 + 4.5, s7 + 7]],
    ];
    // tag slots, top to bottom, evenly spaced 46 apart; name 20 px, thickness 16 px under it
    const SLOT = [['PAINT', '2 coats'], ['COPPER', '40 to 80 nm'], ['SILVER', '80 to 120 nm'], ['TIN', ''], ['GLASS', '']];
    const sy = (i) => cy - 100 + i * 52, tx = cx + 2;
    const x0 = cx - R, x1 = cx - 34;
    const inner = () => {
      let s = rect(x0, gt, x1 - x0, R, C.GLASS, 0.9) + rect(x0, gt, x1 - x0, 3, '#fff', 0.7);
      let tags = '';
      const tag = (i, yc, k) => {
        const [nm, sub] = SLOT[i], yy = sy(i);
        tags += `<polyline points="${x1},${f(yc)} ${x1 + 14},${f(yc)} ${tx - 8},${yy - 6}" fill="none" stroke="${INK}" stroke-width="2" stroke-opacity="${op2(0.6 * k)}"/>`;
        tags += `<text x="${tx}" y="${yy}" font-family="${MONO}" font-size="26" font-weight="700" letter-spacing="1" fill="${INK}" fill-opacity="${op2(k)}">${nm}</text>`;
        if (sub) tags += `<text x="${tx}" y="${yy + 23}" font-family="${MONO}" font-size="19" letter-spacing="0" fill="${INK}" fill-opacity="${op2(0.75 * k)}">${sub}</text>`;
      };
      tag(4, gt + 30, 1);
      let y = gt, seen = {};
      L.forEach(([slot, h, col, [a, b]]) => {
        const k = smooth(ramp(t, a, b)), hh = h * k;
        if (k <= 0) return;
        y -= hh;
        s += rect(x0, y, x1 - x0, hh, col, 1);
        if (!seen[slot]) { seen[slot] = 1; tag(slot, y + hh / 2, k); }
      });
      return s + tags;
    };
    let s = zoomShell('stack', cx, cy, R, u, inner, null);
    s += arcText('s1', cx, cy, R + 34, 1, 'MAGNIFIED CROSS SECTION', 24, INK, ramp(t, s5 + 1.6, s5 + 2.6), 4);
    s += arcText('s2', cx, cy, R + 56, -1, 'LAYER BY LAYER, NOT TO SCALE', 20, C.HOT, ramp(t, s5 + 2.4, s5 + 3.4), 4);
    return s;
  }
  // hair vs silver, same scale
  function zoomHair(t) {
    const cx = 4350, cy = 1310, R = 165, s5 = STEPS[4].start;
    const tl = t - s5, u = ramp(tl, 4.2, 6.2);
    if (u <= 0) return '';
    const inner = (v) => {
      const bw = smooth(ramp(v, 0, 0.5)), hy = cy - 120;
      let s = '';
      s += rect(cx - R, hy, 2 * R * bw, 72, '#4a3328', 1);
      for (let k = 0; k < 7; k++) s += line(cx - R, hy + 6 + k * 10, cx - R + 2 * R * bw, hy + 6 + k * 10, '#7a5a48', 1.5, 0.6);
      const sv = smooth(ramp(v, 0.5, 0.8)), pulse = 0.65 + 0.35 * Math.sin(t * 5);
      s += line(cx - R, cy + 22, cx - R + 2 * R * sv, cy + 22, C.SILVER, 3, 1);
      s += line(cx - R, cy + 22, cx - R + 2 * R * sv, cy + 22, '#fff', 1.2, pulse);
      return s;
    };
    const w = ramp(u, 0.6, 1), w2 = ramp(u, 0.8, 1);
    let s = zoomShell('hair', cx, cy, R, u, inner, [4795, 1281]);
    s += `<text x="${cx}" y="${cy - 73}" text-anchor="middle" font-family="${IOWAN}" font-style="italic" font-weight="700" font-size="32" fill="#f6efde" fill-opacity="${op2(w)}">Human hair</text>`;
    s += `<text x="${cx}" y="${cy - 20}" text-anchor="middle" font-family="${MONO}" font-size="21" letter-spacing="1" fill="${INK}" fill-opacity="${op2(w)}">80,000 to 100,000 nm</text>`;
    s += `<text x="${cx}" y="${cy + 52}" text-anchor="middle" font-family="${MONO}" font-size="21" letter-spacing="1" fill="${INK}" fill-opacity="${op2(w2)}">SILVER 80 to 120 nm</text>`;
    s += `<text x="${cx}" y="${cy + 98}" text-anchor="middle" font-family="${IOWAN}" font-style="italic" font-weight="700" font-size="27" fill="${C.HOT}" fill-opacity="${op2(w2)}">up to 1000x thinner</text>`;
    s += arcText('h1', cx, cy, R + 34, 1, 'THE SILVER COAT VS A HAIR', 24, INK, ramp(u, 0.5, 1), 4);
    return s;
  }

  /* ---------- tour ---------- */
  const STEPS = [
    { id: '01', title: 'Mining', dur: 8, r: s01, groups: ['step-01-mining'] },
    { id: '02', title: 'Batching and melting', dur: 9, r: s02, groups: ['step-02-melting'] },
    { id: '03', title: 'Glass making', dur: 17, r: s03, groups: ['step-03a-float', 'step-03b-anneal', 'step-03c-cut'] },
    { id: '04', title: 'Surface preparation', dur: 8, r: s04, groups: ['step-04-surface'] },
    { id: '05', title: 'Silvering', dur: 8, r: s05, groups: ['step-05-silver'] },
    { id: '06', title: 'Copper coating', dur: 8, r: s06, groups: ['step-06-copper'] },
    { id: '07', title: 'Paint coating', dur: 9, r: s07, groups: ['step-07-paint', 'mirror-frame'] },
  ];
  // comet that carries the material from one station to the next, along WALL.FLOW
  const HOPS = [['A', C.SAND], ['canal', C.MOLTEN], ['C', C.GLASS], ['D', C.GLASS], ['E', C.SILVER], ['F', C.COPPER]];
  const HOP = 1.3, FINALE = 3.5;
  let t0 = 0;
  STEPS.forEach((s, i) => { s.start = t0; t0 += s.dur + (i < STEPS.length - 1 ? HOP : 0); });
  const DURATION = t0 + FINALE;

  // dot with a fading trail; tail (0..1) shrinks the trail and fades it out once the head has arrived
  function comet(p, u, col, tail = 1) {
    let s = '';
    for (let k = 0; k < 9; k++) { const q = bez(p, clamp(u - k * 0.035 * tail)); s += circ(q[0], q[1], 13 - k * 1.2, col, (1 - k / 9) * 0.95 * tail); }
    return s;
  }
  // a function so the mirror clip follows WALL.MIR if the frame moves
  const DEFS = () => { const M = (window.WALL && window.WALL.MIR) || { cx: 4865, cy: 1735 }; return `<defs><linearGradient id="wfx-ribbon" gradientUnits="userSpaceOnUse" x1="2040" y1="0" x2="2880" y2="0">
<stop offset="0" stop-color="${C.MOLTEN}"/><stop offset="0.35" stop-color="${C.HOT}"/><stop offset="0.8" stop-color="${C.GLASS}"/><stop offset="1" stop-color="${C.GLASS}"/></linearGradient>
<linearGradient id="wfx-lehr" gradientUnits="userSpaceOnUse" x1="3000" y1="0" x2="3490" y2="0"><stop offset="0" stop-color="${C.HOT}"/><stop offset="1" stop-color="${C.GLASS}"/></linearGradient>
<linearGradient id="wfx-sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.LIGHT}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.LIGHT}" stop-opacity="0.75"/><stop offset="1" stop-color="${C.LIGHT}" stop-opacity="0"/></linearGradient>
<linearGradient id="wfx-temp" gradientUnits="userSpaceOnUse" x1="2040" y1="0" x2="3560" y2="0"><stop offset="0" stop-color="${C.MOLTEN}"/><stop offset="0.55" stop-color="${C.HOT}"/><stop offset="1" stop-color="${C.GLASS}"/></linearGradient>
<clipPath id="wfx-mirror"><ellipse cx="${M.cx}" cy="${M.cy}" rx="${124*(M.k||0.76)}" ry="${164*(M.k||0.76)}"/></clipPath>
<clipPath id="wfx-band"><rect x="${BAND.x0}" y="${BAND.y0}" width="${BAND.x1 - BAND.x0}" height="${BAND.y1 - BAND.y0}"/></clipPath></defs>`; };


  /* ---------- machine / process tags: small Menlo caps with a tick, fade in once their step starts, then persist ---------- */
  // [step index, x, y, text, anchor, tick (+1 tick points down to the machine, -1 up)]
  const MTAGS = [
    [0, 345, 1590, 'SAND STOCKPILE', 'start', 1], [0, 884, 1592, 'EXCAVATOR', 'start', 1], [0, 1112, 1725, 'DUMP TRUCK', 'start', 1],
    [1, 1345, 1655, 'BATCH CONVEYOR', 'middle', -1], [1, 1690, 1690, 'MELTING FURNACE', 'middle', -1],
    [2, 2120, 1690, 'TIN BATH', 'middle', -1], [2, 2955, 1690, 'ANNEALING LEHR', 'middle', -1], [2, 3790, 1530, 'CUTTING TABLE', 'middle', 1],
    [3, 4060, 1540, 'WASH SPRAYS', 'middle', 1], [3, 4390, 1540, 'POLISHING DISCS', 'middle', 1],
    [4, 4832, 1010, 'SILVER SPRAY GANTRY', 'middle', 1],
    [5, 5123, 1010, 'RINSE', 'middle', 1], [5, 5375, 1010, 'COPPER GANTRY', 'middle', 1], [5, 5630, 1010, 'AIR KNIFE', 'middle', 1],
    [6, 5196, 1504, 'COATER 2', 'middle', 1, 'second coat', 24], [6, 5338, 1504, 'FEED', 'middle', 1, 'paint', 24],
    [6, 5472, 1504, 'IR DRYER', 'middle', 1, 'heat cures', 24], [6, 5644, 1504, 'COATER 1', 'middle', 1, 'first coat', 24],
    [6, 4870, 1560, 'FINISHED MIRROR', 'middle', 1, 'glass, 1 ft tall', 24],
  ];
  function machineTags(t, only) {
    let s = '';
    const n = {};
    MTAGS.forEach(([k, x, y, txt, anc, tk, sub, fs]) => {
      n[k] = (n[k] || 0) + 1;
      if (only != null && k !== only) return;
      const o = smooth(ramp(t, STEPS[k].start + 0.6 + 0.3 * n[k], STEPS[k].start + 1.4 + 0.3 * n[k]));
      if (o <= 0) return;
      const half = anc === 'middle' ? 0 : 0, tx = anc === 'middle' ? x : x + 6;
      s += `<g fill-opacity="${op2(o)}"><text x="${x}" y="${y}" text-anchor="${anc}" font-family="${MONO}" font-size="${fs || 30}" font-weight="700" letter-spacing="2" fill="${INK}" stroke="#f6efde" stroke-width="7" stroke-linejoin="round" paint-order="stroke" fill-opacity="${op2(0.9 * o)}" stroke-opacity="${op2(0.85 * o)}">${txt}</text>`;
      if (sub) s += `<text x="${x}" y="${y - 27}" text-anchor="${anc}" font-family="${IOWAN}" font-style="italic" font-size="23" fill="${C.HOT}" stroke="#f6efde" stroke-width="6" stroke-linejoin="round" paint-order="stroke" fill-opacity="${op2(o)}" stroke-opacity="${op2(0.85 * o)}">${sub}</text>`;
      s += line(tx, tk > 0 ? y + 8 : y - 26, tx, tk > 0 ? y + 26 : y - 44, INK, 2.5, 0.6 * o) + '</g>';
    });
    return s;
  }

  function stepAt(t) { let k = 0; STEPS.forEach((s, i) => { if (t >= s.start) k = i; }); return STEPS[k]; }

  let FLOW = null;
  function render(t, flow) {
    FLOW = flow || (window.WALL && window.WALL.FLOW) || null;
    flow = FLOW;
    t = clamp(t, 0, DURATION);
    let s = '';
    STEPS.forEach((st) => {
      const tl = t - st.start;
      if (tl < 0) return;
      s += `<g data-step="${st.id}">${st.r(Math.min(tl, st.dur), tl).replace(MKRE, '')}</g>`;
      s += `<g data-label="${st.id}">${at(st.groups[0], label(st, tl))}</g>`;
    });
    s += machineTags(t);
    s += at('step-02-melting', zoomFurnace(t - STEPS[1].start, t));
    s += zoomStack(t) + zoomHair(t);
    STEPS.forEach((st, i) => {
      if (i >= HOPS.length || !flow) return;
      const u = (t - st.start - st.dur) / HOP;
      if (u > 0 && u < 1.25) s += comet(flow[HOPS[i][0]].p, smooth(clamp(u)), HOPS[i][1], 1 - ramp(u, 1, 1.25));
    });
    // finale: one band of light crosses the finished line, lighting each title, then everything fades
    const tf = t - (DURATION - FINALE);
    if (tf > 0) {
      // hold the finished line; the only shimmer left is a white glint crossing the mirror glass
      const M = (window.WALL && window.WALL.MIR) || { cx: 4865, cy: 1735, k: 0.66 }, MK = M.k || 0.66, gl = frac(tf / 1.6);
      const gx = lerp(M.cx - 200 * MK, M.cx + 200 * MK, expo(gl));
      s += `<g clip-path="url(#wfx-mirror)">${line(gx - 45 * MK, M.cy + 180 * MK, gx + 45 * MK, M.cy - 180 * MK, '#ffffff', 20 * MK, 0.85 * Math.sin(Math.PI * gl))}</g>`;
    }
    const fade = 1 - ramp(t, DURATION - 1.2, DURATION);
    return `${DEFS()}<g id="fxroot" clip-path="url(#wfx-band)" opacity="${f(fade * 100) / 100}"><g transform="translate(0 ${-((window.WALL && window.WALL.SHIFT) || 0)})">${s}</g></g>`;
  }


  /* ---------- per-element layers (capture.html): every machine, conveyor, connector, label and zoom as its own stream ---------- */
  const SLUG = ['01-mining', '02-batching-melting', '03-glass-making', '04-surface-prep', '05-silvering', '06-copper', '07-paint'];
  const HOPN = ['A', 'B', 'C', 'D', 'E', 'F'];
  const SPLITRE = /\u0001([^\u0002]*)\u0002/;
  const lyr = (prefix, str, dflt) => {
    const parts = str.split(SPLITRE), out = [];
    for (let i = 0; i < parts.length; i += 2) out.push([prefix + '/' + (i === 0 ? dflt : parts[i - 1]), parts[i]]);
    return out;
  };
  const DFLT = ['sand-mound', 'batch-mix-labels', 'tin-bath', 'glass-sheet', 'conveyor', 'conveyor', 'paint-feed'];
  const HOPS_ID = HOPS.map((h) => h[0]);
  // windows: [t0, t1] in loop seconds during which the layer can draw anything
  function layerList() {
    const L = [], T = DURATION, endOf = (i) => (i === STEPS.length - 1 ? T : STEPS[i].start + STEPS[i].dur + HOP);
    const names = [
      ['sand-mound', 'bucket-loads', 'truck-pile', 'truck-road', 'truck-headlight', 'truck-wheels'],
      ['batch-mix-labels', 'silos', 'conveyor-collector-belt', 'furnace-melt', 'furnace-temp-counter'],
      ['tin-bath', 'lehr-ribbon', 'conveyor-lehr-rollers', 'lehr-zones-fans', 'temp-chart', 'connector-hop-B', 'cutting-table'],
      ['glass-sheet', 'polishing-discs', 'wash-sprays', 'conveyor', 'glint'],
      ['conveyor', 'glass-sheet', 'silver-coat', 'spray-gantry'],
      ['conveyor', 'sheets', 'sprayers', 'rinse-drips'],
      ['paint-feed', 'curtains', 'sheets', 'dryer', 'connector-hop-G', 'mirror-glow', 'mirror-glint'],
    ];
    STEPS.forEach((st, i) => {
      const t0 = st.start, t1 = endOf(i);
      L.push({ key: SLUG[i] + '/text', group: SLUG[i], label: st.id + ' text animation', t0, t1 });
      L.push({ key: SLUG[i] + '/machine-tags', group: SLUG[i], label: st.id + ' machine labels', t0, t1 });
      // the truck keeps driving after its step, so those layers last the whole loop
      names[i].forEach((n) => L.push({ key: SLUG[i] + '/' + n, group: SLUG[i], label: st.id + ' ' + n, t0, t1: /^truck-/.test(n) ? T : t1 }));
    });
    HOPS.forEach((h, i) => L.push({ key: 'connectors/hop-' + h[0], group: 'connectors', label: 'connector ' + h[0], t0: STEPS[i].start + STEPS[i].dur, t1: STEPS[i].start + STEPS[i].dur + 1.25 * HOP }));
    L.push({ key: 'zoom/furnace', group: 'zoom', label: 'zoom furnace', t0: STEPS[1].start, t1: endOf(1) });
    L.push({ key: 'zoom/stack', group: 'zoom', label: 'zoom layer stack', t0: STEPS[4].start, t1: endOf(5) });
    L.push({ key: 'zoom/hair', group: 'zoom', label: 'zoom silver vs hair', t0: STEPS[4].start, t1: endOf(5) });
    L.push({ key: 'finale/mirror-glint', group: 'finale', label: 'finale glint', t0: T - FINALE, t1: T });
    // dedupe (connector-hop-B/G live inside their step folders)
    const seen = new Set();
    return L.filter((l) => !seen.has(l.key) && seen.add(l.key));
  }
  // ordered [key, svg] pairs; only = optional key or prefix to restrict the work
  function layers(t, flow, only) {
    FLOW = flow || (window.WALL && window.WALL.FLOW) || null;
    flow = FLOW;
    t = clamp(t, 0, DURATION);
    const out = [], want = (pre) => only == null || only.indexOf(pre) === 0 || pre.indexOf(only) === 0;
    STEPS.forEach((st, i) => {
      const tl = t - st.start;
      if (tl < 0 || !want(SLUG[i])) return;
      if (want(SLUG[i] + '/text')) out.push([SLUG[i] + '/text', `<g data-label="${st.id}">${at(st.groups[0], label(st, tl))}</g>`]);
      if (want(SLUG[i] + '/machine-tags')) out.push([SLUG[i] + '/machine-tags', machineTags(t, i)]);
      lyr(SLUG[i], st.r(Math.min(tl, st.dur), tl), DFLT[i]).forEach((l) => out.push(l));
    });
    if (want('zoom')) {
      out.push(['zoom/furnace', at('step-02-melting', zoomFurnace(t - STEPS[1].start, t))]);
      out.push(['zoom/stack', zoomStack(t)]);
      out.push(['zoom/hair', zoomHair(t)]);
    }
    if (want('connectors') && flow) STEPS.forEach((st, i) => {
      if (i >= HOPS.length) return;
      const u = (t - st.start - st.dur) / HOP;
      if (u > 0 && u < 1.25) out.push(['connectors/hop-' + HOPS_ID[i], comet(flow[HOPS[i][0]].p, smooth(clamp(u)), HOPS[i][1], 1 - ramp(u, 1, 1.25))]);
    });
    const tf = t - (DURATION - FINALE);
    if (tf > 0 && want('finale')) {
      const M = (window.WALL && window.WALL.MIR) || { cx: 4865, cy: 1735, k: 0.66 }, mk = M.k || 0.66, gl = frac(tf / 1.6);
      const gx = lerp(M.cx - 200 * mk, M.cx + 200 * mk, expo(gl));
      out.push(['finale/mirror-glint', `<g clip-path="url(#wfx-mirror)">${line(gx - 45 * mk, M.cy + 180 * mk, gx + 45 * mk, M.cy - 180 * mk, '#ffffff', 20 * mk, 0.85 * Math.sin(Math.PI * gl))}</g>`]);
    }
    return out;
  }
  const HASINK = /<(rect|path|circle|text|polygon|line|ellipse|polyline)\b/;
  // standalone SVG body for one layer (same defs, clip, shift and fade as render); '' when nothing is drawn
  function renderLayer(t, key, flow) {
    const s = layers(t, flow, key).filter((l) => l[0] === key).map((l) => l[1]).join('');
    if (!HASINK.test(s)) return '';
    const fade = 1 - ramp(clamp(t, 0, DURATION), DURATION - 1.2, DURATION);
    return `${DEFS()}<g id="fxroot" clip-path="url(#wfx-band)" opacity="${f(fade * 100) / 100}"><g transform="translate(0 ${-((window.WALL && window.WALL.SHIFT) || 0)})">${s}</g></g>`;
  }


  /* ---------- physical touch points: 5 in (127 mm) discs, centred 3.5 ft above the floor ---------- */
  const TP_R = 63.5, TP_Y = 3048 - 3.5 * 304.8; // y 1981.2 mm
  // one point per step, centred under the station art (union of the step's groups); needs the DOM
  // 05-07 stations overlap in x (stacked decks, mirror frame), so their discs use fixed x for left-to-right order and >= 190 mm edge gaps
  const TP_X = { '05': 4830, '06': 5150, '07': 5470 };
  function touchPoints() {
    return STEPS.map((st) => {
      let x0 = 1e9, x1 = -1e9;
      st.groups.forEach((id) => { const b = document.getElementById(id).getBBox(); x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.width); });
      return { id: st.id, title: st.title, start: st.start, x: ((window.WALL.TOUCH || []).find((k) => k.id === st.id) || {}).x || TP_X[st.id] || Math.round((x0 + x1) / 2), y: TP_Y, r: TP_R };
    });
  }
  // drawn outside the band clip. Idle: slow breathing halo. Active step: filled disc.
  function touchMarks(t, pts) {
    const act = stepAt(t).id;
    return pts.map((p, i) => {
      const on = p.id === act, ph = (t * 0.5 + i * 0.37) % 1, pu = expo(ph);
      return `<g data-touch="${p.id}">` +
        `<circle cx="${p.x}" cy="${p.y}" r="${f(p.r + 30 * pu)}" fill="none" stroke="${C.HOT}" stroke-width="3" stroke-opacity="${f(0.45 * (1 - ph))}"/>` +
        `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${on ? C.HOT : '#f6efde'}" stroke="${INK}" stroke-width="4"/>` +
        `<circle cx="${p.x}" cy="${p.y}" r="${p.r - 12}" fill="none" stroke="${on ? '#f6efde' : INK}" stroke-width="2" stroke-dasharray="6 8"/>` +
        `<text x="${p.x}" y="${p.y + 17}" text-anchor="middle" font-family="${IOWAN}" font-style="italic" font-weight="700" font-size="48" fill="${on ? '#f6efde' : INK}">${p.id}</text></g>`;
    }).join('');
  }
  window.WALLFX = { C, BAND, STEPS, HOP, FINALE, DURATION, stepAt, render, layers, renderLayer, layerList, touchPoints, touchMarks, TP_R, TP_Y };
})();
