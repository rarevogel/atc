// Rule tests: builds exact situations on the Easy airspace and checks the outcome of each update.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('atc.v1', JSON.stringify({ set:{ sound:false, vibrate:false, speed:'turns' } })));
  await p.goto('file://' + path.resolve(__dirname, '../assets/index.html'));
  const res = await p.evaluate(() => {
    const out = [];
    const plane = o => Object.assign({ id:'A', jet:true, dest:{k:'E',n:0}, from:{k:'E',n:2}, tdir:null, circle:0, delay:null, fuel:60, holding:false, talt:o.alt }, o);
    const setup = (...ps) => { newGame('easy'); G.planes = ps.map(plane); G.t = 1; };   // next tick is even: props move too
    const check = (name, cond, extra='') => out.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? '  [' + extra + ']' : ''));
    const ticks = n => { const ev = []; for (let i = 0; i < n && !G.over; i++) ev.push(...tick()); return ev; };
    // 1 exit at altitude 9
    setup({ x:7, y:2, dir:0, alt:9 }); ticks(2);
    check('leaves via the right exit at altitude 9', G.safe === 1 && !G.over && G.planes.length === 0);
    // 2 exit at the wrong altitude
    setup({ x:7, y:2, dir:0, alt:8 }); ticks(3);
    check('wrong exit altitude ends the game', !!G.over && /altitude 8, not 9/.test(G.over.msg), G.over && G.over.msg);
    // 3 wrong exit
    setup({ x:13, y:7, dir:2, alt:9 }); ticks(3);
    check('wrong exit ends the game', !!G.over && /cleared for exit 0/.test(G.over.msg), G.over && G.over.msg);
    // 4 leaving through the side, not at an exit
    setup({ x:1, y:3, dir:6, alt:9 }); ticks(2);
    check('leaving off an exit is illegal', !!G.over && /illegally/.test(G.over.msg), G.over && G.over.msg);
    // 5 landing
    setup({ x:11, y:11, dir:0, alt:1, talt:0, dest:{k:'A',n:0} }); ticks(1);
    check('lands at its airport going north at altitude 0', G.safe === 1 && !G.over);
    // 6 landing the wrong way
    setup({ x:10, y:10, dir:2, alt:1, talt:0, dest:{k:'A',n:0} }); ticks(1);
    check('landing the wrong way ends the game', !!G.over && /wrong way/.test(G.over.msg), G.over && G.over.msg);
    // 7 altitude 0 away from an airport
    setup({ x:3, y:3, dir:2, alt:1, talt:0 }); ticks(1);
    check('altitude 0 in the open is a crash', !!G.over && /crashed into the ground/.test(G.over.msg));
    // 8 collision
    setup({ id:'A', x:3, y:3, dir:2, alt:5 }, { id:'B', x:6, y:3, dir:6, alt:5 }); ticks(1);
    check('two planes side by side at the same altitude collide', !!G.over && /collided/.test(G.over.msg));
    // 9 no collision one altitude apart
    setup({ id:'A', x:3, y:3, dir:2, alt:5 }, { id:'B', x:6, y:3, dir:6, alt:6 }); ticks(1);
    check('one altitude apart is safe', !G.over);
    // 10 take off
    setup({ x:11, y:10, dir:0, alt:0, holding:true, from:{k:'A',n:0} }); ticks(2);
    const pl = G.planes[0]; check('a holding plane stays on the ground', pl.holding && pl.alt === 0 && pl.y === 10);
    cmdAlt(pl, 4); ticks(1);
    check('given an altitude it takes off northward', !pl.holding && pl.alt === 1 && pl.y === 9 && !G.over, `alt ${pl.alt} y ${pl.y}`);
    // 11 turning limits
    setup({ x:7, y:10, dir:0, alt:5 }); cmdTurn(G.planes[0], 4); ticks(1);
    check('a 180° turn takes two moves (90° per move)', G.planes[0].dir === 2 && G.planes[0].tdir === 4);
    ticks(1); check('…and is finished after the second', G.planes[0].dir === 4 && G.planes[0].tdir === null);
    // 12 delayed turn at a beacon
    setup({ x:5, y:7, dir:2, alt:5 }); cmdTurn(G.planes[0], 4, 0); ticks(2);
    check('flies on until the beacon', G.planes[0].x === 7 && G.planes[0].dir === 2 && G.planes[0].delay);
    ticks(1); check('turns at the beacon', G.planes[0].dir === 4 && G.planes[0].y === 8 && !G.planes[0].delay, `dir ${G.planes[0].dir}`);
    // 13 props move every other update
    setup({ id:'a', jet:false, x:3, y:3, dir:2, alt:5 }); G.t = 0; ticks(1); const x1 = G.planes[0].x; ticks(1);
    check('props move every other update', x1 === 3 && G.planes[0].x === 4, `x after 1: ${x1}, after 2: ${G.planes[0].x}`);
    // 14 fuel
    setup({ x:3, y:3, dir:2, alt:5, fuel:1 }); ticks(2);
    check('running out of fuel ends the game', !!G.over && /fuel/.test(G.over.msg));
    // 15 circling
    setup({ x:7, y:10, dir:0, alt:5 }); cmdCircle(G.planes[0], 1); const pos = []; for (let i = 0; i < 4; i++) { ticks(1); pos.push(G.planes[0].x + ',' + G.planes[0].y); }
    check('circling returns to its start after 4 moves', pos[3] === '7,10', pos.join(' '));
    // 16 typed commands
    setup({ id:'A', x:7, y:10, dir:0, alt:5 }, { id:'b', jet:false, x:3, y:3, dir:2, alt:7 });
    const r = [parse('a a 3'), parse('b a c2'), parse('a t c'), parse('b t R a b0'), parse('a c l'), parse('z a 3'), parse('a t q')];
    check('typed commands', G.planes[0].talt === 3 && G.planes[1].talt === 9 && G.planes[1].delay && G.planes[1].delay.dir === 4 && G.planes[0].tdir === 7, r.join(' | '));
    // 17 new planes appear on schedule and spawn away from others
    newGame('default'); let n = 0; for (let i = 0; i < 100; i++) { G.planes = []; const ev = tick(); n += ev.filter(e => e.k === 'new').length; }
    check('new planes keep arriving on the Default airspace', n === 20, n + ' new planes in 100 updates (one every 5)');
    return out;
  });
  console.log(res.join('\n'));
  console.log('page errors:', errs.length ? errs : 'none');
  await b.close();
})();
