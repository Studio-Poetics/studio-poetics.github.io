/* Player: builds each scene once, then only ever calls render(t). */
(function () {
  'use strict';
  const SM = window.SM;
  const wall = document.getElementById('wall');
  const scrub = document.getElementById('scrub');
  const timeEl = document.getElementById('time');
  const labelEl = document.getElementById('label');
  const playBtn = document.getElementById('play');
  const tabs = document.getElementById('tabs');

  const ids = Object.keys(SM.builders);
  const built = {};
  let cur = null, t = 0, playing = false, last = 0;

  function show(id) {
    if (!built[id]) {
      const svg = SM.el('svg', { viewBox: `0 0 ${SM.W} ${SM.H}`, preserveAspectRatio: 'xMidYMid meet' });
      built[id] = SM.builders[id](svg);
      built[id].svg = svg;
    }
    wall.replaceChildren(built[id].svg);
    cur = id;
    labelEl.textContent = built[id].title;
    [...tabs.children].forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    seek(id, 0);
  }

  function seek(id, tt) {
    if (id !== cur) show(id);
    const sc = built[cur];
    t = Math.max(0, Math.min(sc.duration, tt));
    sc.render(t);
    scrub.value = Math.round((t / sc.duration) * 1000);
    timeEl.textContent = t.toFixed(2) + ' / ' + sc.duration.toFixed(1) + ' s';
  }

  ids.forEach((id) => {
    const b = document.createElement('button');
    b.className = 'alt'; b.dataset.id = id; b.textContent = id;
    b.onclick = () => { playing = false; playBtn.textContent = 'Play'; show(id); };
    tabs.appendChild(b);
  });

  function tick(ts) {
    if (playing) {
      const dt = (ts - last) / 1000;
      if (t + dt >= built[cur].duration) { seek(cur, 0); } else seek(cur, t + dt);
    }
    last = ts;
    requestAnimationFrame(tick);
  }

  playBtn.onclick = () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; };
  scrub.oninput = () => { playing = false; playBtn.textContent = 'Play'; seek(cur, (scrub.value / 1000) * built[cur].duration); };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); playBtn.click(); }
    if (e.code === 'ArrowRight') seek(cur, t + 0.1);
    if (e.code === 'ArrowLeft') seek(cur, t - 0.1);
  });

  window.seek = seek; // for headless frame capture later
  window.sceneInfo = () => ids.map((id) => ({ id, duration: (built[id] || (show(id), built[id])).duration }));

  show(ids[0]);
  requestAnimationFrame(tick);
})();
