/* CorelDRAW-friendly SVG for the 20x10 wall: Print_Illustration (vinyl art only) and
   Animatics_Illustration (art + one overlaid fx frame per step + labels, tags, zoom insets).
   Built on WALLEXPORT.layered(), then trimmed and normalised for Corel:
   - print drops the fx / label / tag / zoom layers
   - fill-opacity / stroke-opacity pushed down from groups onto the shapes and text
   - single font family per text (first name of the CSS stack), xml:space instead of CSS white-space
   - live <text> kept; no textPath, no CSS, no filters */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const PRINT_KEEP = /^(00_background|01_art_linework_print|02_intro_text_and_captions|03_touch_discs|08_registration_marks)$/;

  function pushOpacity(root, attr) {
    root.querySelectorAll(`g[${attr}]`).forEach((g) => {
      const v = g.getAttribute(attr);
      g.removeAttribute(attr);
      if (v === '1') return;
      g.querySelectorAll('*').forEach((e) => {
        if (['g', 'defs', 'clipPath', 'linearGradient', 'stop'].includes(e.tagName)) return;
        if (!e.hasAttribute(attr)) e.setAttribute(attr, v);
      });
    });
  }

  function corelize(doc) {
    const d = new DOMParser().parseFromString(doc, 'image/svg+xml');
    const root = d.documentElement;
    // opacity inheritance: Corel is unreliable with it on groups
    for (let i = 0; i < 3; i++) { pushOpacity(root, 'fill-opacity'); pushOpacity(root, 'stroke-opacity'); }
    // groups that carry fill-opacity="1" only: already removed above
    root.querySelectorAll('text').forEach((t) => {
      const fam = (t.getAttribute('font-family') || '').split(',')[0].replace(/['"]/g, '').trim();
      if (fam) t.setAttribute('font-family', fam);
      if (t.getAttribute('style') === 'white-space:pre') {
        t.removeAttribute('style');
        t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
      }
      // tspans inherit the family from the text
      t.querySelectorAll('tspan').forEach((s) => s.removeAttribute('font-family'));
    });
    // unused defs (ids never referenced) are dropped so Corel does not import empty objects
    const xml = new XMLSerializer().serializeToString(d);
    root.querySelectorAll('defs > *[id]').forEach((e) => {
      const id = e.getAttribute('id');
      if (!xml.includes(`url(#${id})`) && !xml.includes(`#${id}"`)) e.remove();
    });
    root.querySelectorAll('defs:empty').forEach((e) => e.remove());
    root.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    return new XMLSerializer().serializeToString(d).replace(/^(?!<\?xml)/, '<?xml version="1.0" encoding="UTF-8"?>\n');
  }

  function trimToPrint(doc) {
    const d = new DOMParser().parseFromString(doc, 'image/svg+xml');
    [...d.documentElement.children].forEach((n) => {
      if (n.tagName === 'defs') return;
      if (!PRINT_KEEP.test(n.getAttribute('id') || '')) n.remove();
    });
    return new XMLSerializer().serializeToString(d);
  }

  window.WALLCOREL = {
    animatic() { return corelize(window.WALLEXPORT.layered()); },
    print() { return corelize(trimToPrint(window.WALLEXPORT.layered())); }
  };
})();
