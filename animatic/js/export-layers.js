/* Layered, still SVG export of the 20x10 wall for Illustrator.
   No animation. Top-level <g id> groups become Illustrator layers; all <text> stays live.
   After Effects does not read SVG: open this in Illustrator, save as .ai, import the .ai as layers. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function parse(markup) {
    const d = new DOMParser().parseFromString(`<svg xmlns="${NS}">${markup}</svg>`, 'image/svg+xml');
    return d.documentElement;
  }
  const ser = (nodes) => nodes.map((n) => new XMLSerializer().serializeToString(n).replace(/ xmlns="[^"]*"/g, '')).join('\n');
  function layer(id, inner, hidden) {
    return `<g id="${id}"${hidden ? ' display="none"' : ''}>\n${inner}\n</g>`;
  }
  window.WALLEXPORT = {
    layered() {
      const { WALL: W, BAND: B, SHIFT } = window.WALL, FX = window.WALLFX;
      const built = parse(window.WALL.build());
      const kids = [...built.children];
      const art = kids.filter((n) => n.id === 'art'), intro = kids.filter((n) => n.id === 'intro'), reg = kids.filter((n) => n.id === 'reg');
      const out = [];
      out.push(layer('01_art_linework_print', ser(art)));
      out.push(layer('02_intro_text_and_captions', ser(intro)));
      out.push(layer('08_registration_marks', ser(reg)));
      // touch discs, idle look (first step highlighted off: pass a time before step 01 begins)
      const tps = FX.touchPoints();
      out.push(layer('03_touch_discs', ser([...parse(FX.touchMarks(-1, tps)).children])));
      // fx per step: frame at 55 percent of the step (peak action), strips defs.
      // 01 is late so the loaded truck is driving; 02 is late so the furnace counter reads 1700.
      const AT = { '01': 0.9, '02': 0.75 };
      const fxLayers = [], txtLayers = [];
      const Tfin = FX.DURATION - FX.FINALE;
      FX.STEPS.forEach((st) => {
        const r = parse(FX.render(st.start + st.dur * (AT[st.id] || 0.55), window.WALL.FLOW));
        const inner = r.querySelector('#fxroot > g');
        const g = [...inner.children].find((n) => n.getAttribute('data-step') === st.id);
        if (g) {
          g.removeAttribute('data-step');
          fxLayers.push(layer(`04_fx_step_${st.id}_${st.title.replace(/[^A-Za-z0-9]+/g, '_')}`, ser([g])));
        }
      });
      const fin = parse(FX.render(Tfin, window.WALL.FLOW));
      const defs = ser([...fin.children].filter((n) => n.tagName === 'defs'));
      const inner = fin.querySelector('#fxroot > g');
      const rest = [...inner.children];
      const labels = rest.filter((n) => n.hasAttribute('data-label'));
      const tags = rest.filter((n) => !n.hasAttribute('data-label') && !n.hasAttribute('data-step') && n.tagName === 'g' && n.hasAttribute('fill-opacity'));
      const zoom = rest.filter((n) => !labels.includes(n) && !tags.includes(n) && !n.hasAttribute('data-step'));
      labels.forEach((n) => { const id = n.getAttribute('data-label'); n.removeAttribute('data-label'); n.setAttribute('id', `step_${id}_label`); });
      // a still shows every step 03 phase at full strength (the loop dims past phases)
      labels.forEach((n) => n.querySelectorAll('text').forEach((t) => {
        if (/^(FLOAT|ANNEALING|CUTTING)$/.test(t.textContent)) t.setAttribute('fill-opacity', '1');
      }));
      const shiftG = (ns) => `<g transform="translate(0 ${-SHIFT})" clip-path="url(#wfx-band)">${ser(ns)}</g>`;
      out.push(layer('05_step_labels_text', shiftG(labels)));
      out.push(layer('06_machine_tags_text', shiftG(tags)));
      out.push(layer('07_zoom_insets_and_overlays', shiftG(zoom)));
      // animation layers last, after the text, hidden by default is off: visible so they can be toggled
      fxLayers.forEach((l) => out.push(l.replace('">', `"><g transform="translate(0 ${-SHIFT})" clip-path="url(#wfx-band)">`).replace(/\n<\/g>$/, '\n</g></g>')));
      const doc = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="${NS}" width="6096mm" height="3048mm" viewBox="0 0 ${W.w} ${W.h}">\n${defs}\n<rect id="00_background" width="${W.w}" height="${W.h}" fill="${window.WALL.BG}"/>\n${out.join('\n')}\n</svg>\n`;
      return this.clean(doc);
    },
    // Illustrator-safe: text on path becomes per-letter rotated live text, redundant clips are dropped
    clean(doc) {
      const d = new DOMParser().parseFromString(doc, 'image/svg+xml');
      const root = d.documentElement;
      const live = document.importNode(root, true);
      live.setAttribute('width', '2000'); live.setAttribute('height', '1000');
      live.style.cssText = 'position:absolute;left:-9999px;top:0';
      document.body.appendChild(live);
      live.querySelectorAll('text').forEach((t) => {
        const tp = t.querySelector('textPath');
        if (!tp) return;
        const path = live.querySelector(tp.getAttribute('href'));
        const L = path.getTotalLength(), n = tp.textContent.length;
        const w = t.getComputedTextLength();
        const sp = parseFloat(t.getAttribute('letter-spacing') || 0);
        const start = L / 2 - (w - sp) / 2;
        const g = d.createElementNS(NS, 'g');
        g.setAttribute('id', 'arc_text');
        for (let i = 0; i < n; i++) {
          // substring lengths include letter-spacing; per-char positions drift on textPath
          const a = i ? t.getSubStringLength(0, i) : 0;
          const cw = t.getSubStringLength(i, 1) - sp;
          const m = start + a + cw / 2;
          const p = path.getPointAtLength(m), q = path.getPointAtLength(Math.min(L, m + 0.5)), r = path.getPointAtLength(Math.max(0, m - 0.5));
          const ang = Math.atan2(q.y - r.y, q.x - r.x) * 180 / Math.PI;
          const c = tp.textContent[i];
          if (c === ' ') continue;
          const e = d.createElementNS(NS, 'text');
          ['font-family', 'font-size', 'fill', 'fill-opacity', 'font-weight', 'font-style'].forEach((k) => { if (t.hasAttribute(k)) e.setAttribute(k, t.getAttribute(k)); });
          e.setAttribute('text-anchor', 'middle');
          e.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${ang.toFixed(2)})`);
          e.textContent = c;
          g.appendChild(e);
        }
        // the live copy is the measuring clone; apply to the real doc by matching document order
        t.__g = g;
      });
      const realTexts = [...root.querySelectorAll('text')], liveTexts = [...live.querySelectorAll('text')];
      liveTexts.forEach((lt, i) => { if (lt.__g) realTexts[i].replaceWith(lt.__g); });
      live.remove();
      root.querySelectorAll('path[id^="wfx-arc-"]').forEach((e) => e.remove());
      // touch discs are printed ink: drop the halo ring and un-fill the highlighted disc
      // (touchMarks(-1) still resolves to step 01)
      root.querySelectorAll('g[data-touch]').forEach((g) => {
        const [halo, disc, dash] = g.querySelectorAll('circle');
        const ink = disc.getAttribute('stroke');
        halo.remove();
        disc.setAttribute('fill', '#f6efde');
        dash.setAttribute('stroke', ink);
        g.querySelector('text').setAttribute('fill', ink);
      });
      // clips that are fully open in a still: band clip and numeral wipes
      root.querySelectorAll('[clip-path]').forEach((e) => {
        const id = e.getAttribute('clip-path');
        if (/wfx-band|wfx-num-/.test(id)) e.removeAttribute('clip-path');
      });
      root.querySelectorAll('clipPath[id^="wfx-band"],clipPath[id^="wfx-num-"]').forEach((e) => e.remove());
      return new XMLSerializer().serializeToString(d).replace(/^(?!<\?xml)/, '<?xml version="1.0" encoding="UTF-8"?>\n');
    },
    download() {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([this.layered()], { type: 'image/svg+xml' }));
      a.download = 'sand-to-mirror-wall-20x10-layered.svg';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };
})();
