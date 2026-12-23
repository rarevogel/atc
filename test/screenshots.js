// Makes the README screenshots in docs/screenshots/ (Playwright + Chromium).
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../assets/index.html');
const out = n => path.resolve(__dirname, '../docs/screenshots', n + '.png');
(async () => {
  const b = await chromium.launch();
  const page = async (w, h, map, theme = 'green') => { const p = await (await b.newContext({ viewport:{ width:w, height:h }, deviceScaleFactor:2, isMobile:true, hasTouch:true })).newPage();
    await p.addInitScript(([m, t]) => { if (!localStorage.getItem('atc.v1')) localStorage.setItem('atc.v1', JSON.stringify({ set:{ sound:false, vibrate:false, speed:'turns', map:m, theme:t } })) }, [map, theme]);
    await p.goto(url); await p.waitForTimeout(300); return p };
  // a realistic moment: planes placed by hand, one update played, plane A selected
  const play = async (p, map, msg) => { await p.click(`#paneel button[data-start="${map}"]`); await p.waitForTimeout(200);
    await p.evaluate(([map, msg]) => {
      const mk = (id, jet, x, y, dir, alt, dest, extra = {}) => Object.assign({ id, jet, x, y, dir, alt, talt:alt, tdir:null, circle:0, delay:null, dest, from:{k:'E',n:0}, fuel:120, holding:false }, extra);
      G.planes = {
        default: [mk('A',true,5,5,3,6,{k:'E',n:3}), mk('b',false,18,7,6,4,{k:'A',n:0},{talt:3}), mk('C',true,12,12,4,7,{k:'E',n:4},{delay:{b:1,dir:2}}), mk('D',true,24,4,5,8,{k:'E',n:5}), mk('e',false,20,18,2,0,{k:'E',n:1},{holding:true,from:{k:'A',n:1}})],
        easy: [mk('A',true,4,7,2,6,{k:'E',n:1},{delay:{b:0,dir:4}}), mk('b',false,7,3,4,5,{k:'A',n:0},{talt:3}), mk('C',true,12,12,7,8,{k:'E',n:0},{talt:9})],
        crossfire: [mk('A',true,4,4,3,6,{k:'A',n:1}), mk('b',false,20,12,6,5,{k:'E',n:7}), mk('C',true,13,15,0,7,{k:'E',n:1},{delay:{b:1,dir:2}}), mk('D',true,22,3,5,8,{k:'E',n:6}), mk('E',true,8,17,1,3,{k:'A',n:0}), mk('f',false,7,14,2,0,{k:'E',n:3},{holding:true,from:{k:'A',n:0}})]
      }[map];
      G.t = 41; G.safe = map === 'default' ? 6 : 3; G.letter = G.planes.length; tick(); save(); refresh(); say(msg) }, [map, msg]);
    await p.click('#list button[data-id="A"]'); await p.waitForTimeout(150) };
  const p1 = await page(390, 844, 'default'); await p1.screenshot({ path: out('atc-start') });
  await play(p1, 'default', 'Plane C will turn → at beacon *1.'); await p1.screenshot({ path: out('atc-default') });
  await p1.setViewportSize({ width:844, height:390 }); await p1.waitForTimeout(300); await p1.screenshot({ path: out('atc-landscape') });
  const p2 = await page(390, 844, 'easy', 'amber'); await play(p2, 'easy', 'Plane C climbs to 9 for exit 0.'); await p2.screenshot({ path: out('atc-easy') });
  const p3 = await page(390, 844, 'crossfire'); await play(p3, 'crossfire', 'Crossfire: two airports facing each other.');
  await p3.evaluate(() => { const a = G.planes.find(q => q.id === 'b'); const c = G.planes.find(q => q.id === 'C'); if (a && c) { a.x = 14; a.y = 12; a.alt = 6; c.x = 13; c.y = 13; c.alt = 6 } refresh(); say('Conflict alert: planes close at nearly the same altitude!', true) });
  await p3.waitForTimeout(400); await p3.screenshot({ path: out('atc-conflict') });
  await b.close();
})();
