// Autopilot: plays each airspace with a simple strategy to check that it can be played.
// Uses the rules straight from index.html. Usage: node autopilot.js ../assets/index.html 200
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const pick = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const code = pick('/* ---------- Airspaces', '/* ---------- Storage') + 'let G=null;const D={st:{games:0,safe:0,updates:0}};' + pick('/* ---------- Rules', '/* ---------- Sound');
const E = new Function(code + ';return {MAPS,DX,DY,dirOf,newGame,tick,cmdAlt,cmdTurn,cmdCircle,get G(){return G},set G(v){G=v}}')();
const { MAPS, DX, DY, dirOf } = E;
const head = (x, y, tx, ty) => { const dx = Math.sign(tx - x), dy = Math.sign(ty - y); return [0,1,2,3,4,5,6,7].find(d => DX[d] === dx && DY[d] === dy) ?? -1 };
const turnRes = (dir, t) => { if (t === dir) return dir; const d = (t - dir + 8) % 8; return (dir + (d <= 4 ? Math.min(d, 2) : -Math.min(8 - d, 2)) + 8) % 8 };
function control(G) {
  const m = MAPS[G.map], air = G.planes.filter(p => !p.holding);
  const inside = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h;
  for (const p of G.planes) {
    if (p.holding) { if (!air.some(q => q.alt <= 2 && Math.abs(q.x - p.x) <= 3 && Math.abs(q.y - p.y) <= 3)) E.cmdAlt(p, 3); continue }
    let tx, ty, want = null;
    if (p.dest.k === 'E') { const e = m.exits[p.dest.n]; tx = e[0]; ty = e[1]; const d = Math.max(Math.abs(tx - p.x), Math.abs(ty - p.y));
      if (d <= 12) want = 9;
      if (d <= 9 - p.alt + 1 && p.alt < 8) { if (!p.circle) E.cmdCircle(p, 1); E.cmdAlt(p, 9); continue }   // too low to leave: circle and climb
      if (p.circle) E.cmdTurn(p, p.dir) }
    else {
      const a = m.airports[p.dest.n], ad = dirOf(a[2]), L = Math.min(4, [1,2,3,4].filter(k => inside(a[0] - DX[ad] * k, a[1] - DY[ad] * k)).length), ax = a[0] - DX[ad] * L, ay = a[1] - DY[ad] * L;
      const k = [1,2,3,4,5,6,7].find(k => p.x === a[0] - DX[ad] * k && p.y === a[1] - DY[ad] * k);
      if (k && p.dir === ad) { tx = a[0]; ty = a[1]; want = Math.max(0, Math.min(p.alt, k - 1)) }
      else if (p.x === ax && p.y === ay) { tx = a[0]; ty = a[1]; want = Math.min(p.alt, L - 1) }
      else { tx = ax; ty = ay }
    }
    // heading: closest to the target, but never off the edge unless it is the exit we want at 9
    const goal = head(p.x, p.y, tx, ty), order = [0, 1, -1, 2, -2, 3, -3, 4];
    for (const o of order) { if (goal < 0) break; const h = (goal + o + 8) % 8, nd = turnRes(p.dir, h), nx = p.x + DX[nd], ny = p.y + DY[nd];
      const okExit = p.dest.k === 'E' && nx === tx && ny === ty;
      if (inside(nx, ny) || okExit) { if (h !== p.dir && p.tdir !== h) E.cmdTurn(p, h); else if (h === p.dir) E.cmdTurn(p, h); break } }
    if (want === null) {   // cruise: the altitude 2..8 least used by planes nearby
      let best = p.talt, bs = 1e9;
      for (let a = 2; a <= 8; a++) { let sc = Math.abs(a - p.alt) * .3;
        for (const q of air) if (q !== p && Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y)) <= 5) { if (Math.abs(q.alt - a) <= 0 || Math.abs(q.talt - a) <= 0) sc += 10; else if (Math.abs(q.alt - a) === 1) sc += 2 }
        if (sc < bs) { bs = sc; best = a } }
      want = best }
    E.cmdAlt(p, want);
  }
}
const N = +process.argv[3] || 200;
for (const map of Object.keys(MAPS)) {
  const res = [], why = {};
  for (let g = 0; g < N; g++) { E.newGame(map); let t = 0; while (!E.G.over && t < 2000) { control(E.G); E.tick(); t++ }
    res.push(E.G.safe); const k = E.G.over ? E.G.over.msg.replace(/Planes? \w( and \w)?/, 'Plane X').replace(/\d+/g, '#') : 'still flying after 2000 updates'; why[k] = (why[k] || 0) + 1 }
  res.sort((a, b) => a - b);
  console.log(`${MAPS[map].name.padEnd(9)} planes home: median ${res[N >> 1]}, best ${res[N - 1]}, worst ${res[0]}`);
  for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 4)) console.log('   ', String(v).padStart(4), k);
}
