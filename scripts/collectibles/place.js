// Places collectible spots on the gtadb map by matching their written location to gtadb landmark names.
const fs = require('fs');
const dir = __dirname;
const LM = JSON.parse(fs.readFileSync(dir + '/../../map/gtadb-day/landmarks.json')).landmarks.map(l => ({ id: l[0], name: l[1], x: l[2], y: l[3], low: l[1].toLowerCase() }));
const byId = Object.fromEntries(LM.map(l => [l.id, l]));
const norm = s => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const ALIAS = { 'vcia': 'vice city international airport', '247': '24/7', 'the 247': '24/7', 'frogswater': 'kelly county', 'gellhorn': 'gellhorn', 'washington island': 'washington beach', 'tallaloko': 'tallaloko', 'lake tallaloko': 'tallaloko', 'south vice-dale county': 'vice-dale', 'west vice-dale county': 'vice-dale', 'west vice-dale': 'vice-dale', 'north mariana county': 'mariana county', 'south kelly county': 'kelly county', 'north kelly county': 'kelly county', 'east lummox county': 'lummox county', 'south west lummox county': 'lummox county', 'north leonard county': 'leonard county', 'south leonard county': 'leonard county', 'vice beach': 'vice beach', 'port vice city': 'port vice', 'grassrivers': 'grassrivers', 'big pine': 'big pine', 'king gator adventure golf': 'king gator', 'peacock estates': 'peacock', 'richard barebone state park': 'barebone', 'saint attaway islands': 'attaway', 'draper island': 'draper', 'bluegrass': 'bluegrass', 'pelican valley': 'pelican valley', 'leaf links': 'leaf links', 'casanova island': 'casanova', 'penmarch isle': 'penmarch', 'vespucci island': 'vespucci', 'rialto islands': 'rialto', 'south beach': 'dalton' };
const median = a => { const s = [...a].sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
function area(d) {
  const key = ALIAS[norm(d)] ?? norm(d);
  let m = LM.filter(l => l.low.split(", ").slice(1).some(seg => seg === key || seg.startsWith(key + " ")) || l.low.startsWith(key + ","));
  if (!m.length) m = LM.filter(l => l.low.includes(key));
  if (!m.length) m = LM.filter(l => l.low.includes(key.split(' ')[0]) && key.split(' ')[0].length > 4);
  if (!m.length) return null;
  // the landmark that IS the place, if there is one ("Corsair Key, Mariana County")
  const self = m.find(l => l.low.startsWith(key + ',') && (l.low.split(', ').length === 2 || key.includes(' ')) && !/^(capri|peacock)$/.test(key));
  const pts = m.filter(l => !self || Math.hypot(l.x - self.x, l.y - self.y) < 0.06);
  const cx = self ? self.x : median(pts.map(p => p.x)), cy = self ? self.y : median(pts.map(p => p.y));
  const spread = median(pts.map(p => Math.hypot(p.x - cx, p.y - cy)));
  return { x: cx, y: cy, n: pts.length, self, spread };
}
const GENERIC = /^(xero|ron|ltd|24\/7|globe oil|pay 'n' spray|bean machine|arrow gas|alpha|parking garage|water tower|cell tower|the 24\/7|lifeguard)/;
const STOP = new Set(['the', 'a', 'of', 'in', 'on', 'by', 'at', 'to', 'and', 'behind', 'next', 'near', 'under', 'top', 'back', 'front', 'side', 'house', 'room', 'roof', 'garage', 'office', 'shelf', 'table', 'yard', 'staff', 'bench', 'north', 'south', 'east', 'west']);
function phrases(loc) {
  const out = new Set();
  const txt = loc.replace(/\(.*?\)/g, ' ');
  // capitalised runs: "Xero gas station" -> "Xero", "Omega Pkwy", "Dino Golf Challenge"
  const re = /((?:[A-Z0-9¡][\w'’&.!\-/]*(?:\s+(?:of|de|la|the|and|&|'n'|n'|du|del|y)\s+)?\s*){1,6})/g;
  let m;
  while ((m = re.exec(txt))) {
    const p = m[1].trim().replace(/[.,;]$/, '');
    if (p.length >= 4 && !STOP.has(p.toLowerCase())) out.add(p);
  }
  txt.split(/[,;]| by | behind | next to | opposite | across from | between | beside | above | below | near | in front of | off | toward /i).forEach(s => { s = s.trim(); if (/[A-Z]/.test(s) && s.length >= 5 && s.length < 50) out.add(s.replace(/^(the|a)\s+/i, '')); });
  return [...out].sort((a, b) => b.length - a.length);
}
function place(label, district, loc) {
  const a = area(district);
  const d = l => (a ? Math.hypot(l.x - a.x, l.y - a.y) : 0);
  // a location that names a gtadb landmark outright
  for (const p of phrases(loc)) {
    if (norm(p) === norm(district)) continue;
    const q = norm(p).replace(/^the /, '');
    if (q.length < 4 || /^(n|s|e|w|ne|nw|se|sw)\b/.test(q)) continue;
    let m = LM.filter(l => l.low.includes(q) && !/^[?_]/.test(l.name));
    if (!m.length) continue;
    const streetish = /\b(ave|st|rd|dr|blvd|ln|pkwy|hwy|cir|ct|way|pl|cswy|us-\d+|sr-\d+|i-\d+|cr \d+)$/i.test(q);
    const generic = GENERIC.test(q);
    if (a) {
      const near = m.filter(l => d(l) < (generic || streetish ? 0.025 : 0.045));
      if (near.length) m = near; else if (generic || streetish) continue; else { m = m.filter(l => d(l) < 0.08); if (!m.length) continue; }
    }
    if (m.length > 25 && !streetish) continue;
    m.sort((p1, p2) => d(p1) - d(p2));
    const best = m[0];
    // a street gives only the street: take the middle of its landmarks near the area
    if (streetish) { const xs = m.slice(0, 8); return { x: median(xs.map(l => l.x)), y: median(xs.map(l => l.y)), precision: 'street', via: p, ref: best.id }; }
    return { x: best.x, y: best.y, precision: generic ? 'near' : 'near', via: best.name, ref: best.id };
  }
  if (a) return { x: a.x, y: a.y, precision: a.self && a.spread < 0.012 ? 'approx' : 'area', via: a.self ? a.self.name : district, ref: a.self && a.self.id };
  return null;
}
module.exports = { place, byId, LM, area };
if (require.main === module) {
  const file = process.argv[2];
  let cur = null, n = 0; const res = {}; const stats = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (line.startsWith('## ')) { cur = line.slice(3).trim(); res[cur] = []; continue; }
    const [label, district, loc] = line.split('|');
    const r = place(label, district, loc || '');
    res[cur].push({ label, district, loc, ...(r || { precision: 'none' }) });
    stats[r ? r.precision : 'none'] = (stats[r ? r.precision : 'none'] || 0) + 1; n++;
  }
  fs.writeFileSync(file.replace(/\.txt$/, '.placed.json'), JSON.stringify(res, null, 1));
  console.log(file, n, stats);
}
