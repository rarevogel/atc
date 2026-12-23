// Screenshots of a game in progress on phone (portrait and landscape) and tablet, plus the panels.
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../assets/index.html');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const page = async (w, h, map) => { const p = await (await b.newContext({ viewport:{width:w,height:h}, deviceScaleFactor:2, isMobile:true, hasTouch:true })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(m => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('atc.v1', JSON.stringify({ set:{ sound:false, vibrate:false, speed:'turns', map:m } })) } }, map);
    await p.goto(url); await p.waitForTimeout(200); return p };
  // a realistic situation: planes placed by hand, then a few updates
  const play = async (p, map, n) => { await p.click(`#paneel button[data-start="${map}"]`); await p.waitForTimeout(200);
    await p.evaluate(([map, n]) => {
      const mk = (id, jet, x, y, dir, alt, dest, extra = {}) => Object.assign({ id, jet, x, y, dir, alt, talt:alt, tdir:null, circle:0, delay:null, dest, from:{k:'E',n:0}, fuel:120, holding:false }, extra);
      const set = {
        default: [mk('A',true,5,5,3,6,{k:'E',n:3}), mk('b',false,18,7,6,4,{k:'A',n:0},{talt:3}), mk('C',true,12,12,4,7,{k:'E',n:4},{delay:{b:1,dir:2}}), mk('D',true,24,4,5,8,{k:'E',n:5}), mk('e',false,20,18,2,0,{k:'E',n:1},{holding:true,from:{k:'A',n:1}})],
        easy: [mk('A',true,4,7,2,6,{k:'E',n:1},{delay:{b:0,dir:4}}), mk('b',false,7,3,4,5,{k:'A',n:0},{talt:3}), mk('C',true,12,12,7,8,{k:'E',n:0},{talt:9})],
        crossfire: [mk('A',true,4,4,3,6,{k:'A',n:1}), mk('b',false,20,12,6,5,{k:'E',n:7}), mk('C',true,13,15,0,7,{k:'E',n:1},{delay:{b:1,dir:2}}), mk('D',true,22,3,5,8,{k:'E',n:6}), mk('E',true,8,17,1,3,{k:'A',n:0}), mk('f',false,7,14,2,0,{k:'E',n:3},{holding:true,from:{k:'A',n:0}})]
      }[map];
      G.planes = set; G.t = 20; G.safe = map === 'default' ? 6 : 3; G.letter = set.length;
      for (let i = 0; i < n; i++) { tick(); if (G.over) { G.over = null } }
      save(); refresh(); }, [map, n]);
    await p.click('#list button[data-id="A"]'); await p.waitForTimeout(150) };
  const p1 = await page(360, 760, 'default'); await p1.screenshot({ path: path.join(__dirname, 'shot_start.png') });
  await play(p1, 'default', 1); await p1.screenshot({ path: path.join(__dirname, 'shot_default.png') });
  await p1.setViewportSize({ width:760, height:360 }); await p1.waitForTimeout(300); await p1.screenshot({ path: path.join(__dirname, 'shot_landscape.png') });
  await p1.setViewportSize({ width:360, height:760 }); await p1.waitForTimeout(300);
  // back button closes the menu; game resumes after reload
  await p1.click('#bmenu'); await p1.waitForTimeout(150); const op = await p1.$eval('#paneel', e => !e.hidden);
  await p1.goBack({ waitUntil:'commit' }).catch(() => {}); await p1.waitForTimeout(200);
  console.log('menu opened:', op, '| closed by back:', await p1.$eval('#paneel', e => e.hidden));
  const before = await p1.evaluate(() => JSON.stringify([G.t, G.planes.map(q => q.id + q.x + ',' + q.y)]));
  await p1.reload(); await p1.waitForTimeout(300);
  console.log('resumed same game:', before === await p1.evaluate(() => JSON.stringify([G.t, G.planes.map(q => q.id + q.x + ',' + q.y)])), '|', await p1.$eval('#msg', e => e.textContent));
  await p1.evaluate(() => { G.planes.push({ id:'Z', jet:true, x:G.planes[0].x, y:G.planes[0].y, dir:0, alt:G.planes[0].alt, talt:G.planes[0].alt, tdir:null, circle:0, delay:null, dest:{k:'E',n:0}, from:{k:'E',n:1}, fuel:9, holding:false }); step() });
  await p1.waitForTimeout(1600); await p1.screenshot({ path: path.join(__dirname, 'shot_over.png') });
  const p2 = await page(360, 760, 'easy'); await play(p2, 'easy', 1); await p2.screenshot({ path: path.join(__dirname, 'shot_easy.png') });
  await p2.click('#bmenu'); await p2.click('#paneel button[data-do="help"]'); await p2.waitForTimeout(100); await p2.screenshot({ path: path.join(__dirname, 'shot_help.png') });
  const p3 = await page(800, 1280, 'crossfire'); await play(p3, 'crossfire', 1); await p3.screenshot({ path: path.join(__dirname, 'shot_tablet.png') });
  for (const [n, p] of [['phone', p2], ['tablet', p3]]) console.log(n, 'horizontal overflow:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
  console.log('errors:', errs.length ? errs : 'none'); await b.close();
})();
