// Fuzz test: random taps on every control in turn-based mode; restarts after each game over.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const steps = +process.argv[2] || 8000;
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport:{width:390,height:820}, isMobile:true, hasTouch:true })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
  await p.addInitScript(() => localStorage.setItem('atc.v1', JSON.stringify({ set:{ sound:false, vibrate:false, speed:'turns', map:'default' } })));
  await p.goto('file://' + path.resolve(__dirname, '../assets/index.html'));
  const out = await p.evaluate(async steps => {
    const maps = ['easy', 'default', 'crossfire']; let games = 0, maxSafe = 0, maxT = 0, ticks = 0; const ends = {};
    const rnd = a => a[Math.floor(Math.random() * a.length)];
    for (let i = 0; i < steps; i++) {
      await new Promise(r => setTimeout(r, 0));
      const pan = document.getElementById('paneel');
      if (!pan.hidden) { const st = [...pan.querySelectorAll('button[data-start]')]; if (st.length) { st[Math.floor(Math.random() * st.length)].click(); games++; } else pan.querySelector('button')?.click(); continue; }
      if (G && G.over) { const k = G.over.msg.replace(/Planes? \w( and \w)?/, 'Plane X').replace(/\d+/g, '#'); ends[k] = (ends[k] || 0) + 1; maxSafe = Math.max(maxSafe, G.safe); maxT = Math.max(maxT, G.t); openPanel('over'); continue; }
      const r = Math.random();
      if (r < .3) { document.getElementById('bplay').click(); ticks++; }
      else if (r < .45) { const ls = [...document.querySelectorAll('#list button')]; if (ls.length) rnd(ls).click(); }
      else if (r < .6) { const c = document.getElementById('c'), rc = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerup', { clientX: rc.left + Math.random() * rc.width, clientY: rc.top + Math.random() * rc.height })); }
      else { const bs = [...document.querySelectorAll('#compass button:not([disabled]),#alts button:not([disabled]),#extra button:not([disabled])')]; if (bs.length) rnd(bs).click(); }
      if (i % 700 === 350) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    }
    return { games, maxSafe, maxT, ticks, ends };
  }, steps);
  console.log(`steps ${steps}  games ${out.games}  updates ${out.ticks}  best safe ${out.maxSafe}  longest ${out.maxT} updates`);
  for (const [k, v] of Object.entries(out.ends).sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(5), k);
  console.log('errors:', errs.length ? [...new Set(errs)] : 'none');
  await b.close();
})();
