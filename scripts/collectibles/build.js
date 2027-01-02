// Builds collectible pins from the placed files and merges them into a copy of the test data.json.
const fs = require('fs');
const dir = __dirname;
const [dataIn, dataOut, pinsOut] = process.argv.slice(2);
const { byId } = require('./place.js');
const r5 = n => Math.round(n * 1e5) / 1e5;
const all = {}; const manual = {};
// matches checked by hand and found too loose
const DEMOTE = { 'Otis Adams (Teal)': 'approx', 'Anthony Herndon (Silver)': 'approx', 'Mario': 'area', 'Daisy': 'area' };
// WAiNK: hand-picked gtadb landmarks
all['g6-col-020'] = fs.readFileSync(dir + '/waink.txt', 'utf8').split(/\r?\n/).filter(Boolean).map(line => {
  const [label, id, precision, note, off] = line.split('|');
  const l = byId[id];
  const [dx, dy] = (off || '0,0').split(',').map(Number);
  return { label, x: r5(l.x + dx), y: r5(l.y + dy), precision: precision === 'area' ? 'approx' : precision, where: note || l.name, gtadb: id };
});
let curM = null;
for (const line of fs.readFileSync(dir + '/manual.txt', 'utf8').split(/\r?\n/)) {
  if (!line.trim()) continue;
  if (line.startsWith('## ')) { curM = line.slice(3).trim(); continue; }
  const [label, id, precision, note, off] = line.split('|'); const l = byId[id]; const [dx, dy] = (off || '0,0').split(',').map(Number);
  (manual[curM] ||= {})[label] = { label, x: r5(l.x + dx), y: r5(l.y + dy), precision, where: note, gtadb: id };
}
for (const f of ['cards', 'others', 'flamingos', 'stunts']) {
  const placed = JSON.parse(fs.readFileSync(`${dir}/${f}.placed.json`, 'utf8'));
  for (const [item, list] of Object.entries(placed)) {
    all[item] = list.map((p, i) => manual[item]?.[p.label] ?? ({
      label: f === 'flamingos' ? `Flamingo ${p.label}` : p.label,
      x: p.x == null ? null : r5(p.x), y: p.y == null ? null : r5(p.y),
      precision: DEMOTE[p.label] ?? p.precision,
      where: `${p.district}: ${p.loc}`,
      gtadb: p.ref,
    }));
  }
}
fs.writeFileSync(pinsOut, JSON.stringify({ about: 'Collectible spots placed on the gtadb map from written guide descriptions. precision: exact = gtadb names the object; near = at a named gtadb building/business; street = on the named street; area = only the district is known (no map pin).', items: all }, null, 1));
const data = JSON.parse(fs.readFileSync(dataIn, 'utf8'));
const col = data.categories.find(c => c.id === 'collectibles'); data.version = Math.round((data.version + 0.1) * 10) / 10;
const stats = {};
for (const item of col.items) {
  const spots = all[item.id];
  if (!spots) continue;
  const onMap = spots.filter(s => s.precision !== 'area' && s.x != null);
  stats[item.name] = `${onMap.length} pinned / ${spots.length} known`;
  if (onMap.length) item.pins = onMap.map(s => ({ x: s.x, y: s.y, label: `${s.label} · ${s.where.replace(/^[^:]*: /, '')}${s.precision === 'street' ? ' (somewhere on this street)' : s.precision === 'approx' ? ' (approximate)' : ''}` }));
}
fs.writeFileSync(dataOut, JSON.stringify(data, null, 2) + '\n');
console.log(stats);
// The map's spots file format (map/gtadb-day/spots.json): [n, x, y, sure, title, hint, near].
if (process.argv[5]) {
  const P = { exact: 'e', near: 'n', street: 'n', approx: 'n', area: 'a', none: '-' };
  const sets = {};
  for (const [item, spots] of Object.entries(all)) sets[item] = spots.map((s, i) => [i + 1, s.x ?? 0, s.y ?? 0, P[s.precision] || '-', `#${i + 1} ${s.label}`, s.where.replace(/^[^:]*: /, ''), s.gtadb && byId[s.gtadb] ? byId[s.gtadb].name : '']);
  fs.writeFileSync(process.argv[5], JSON.stringify({ version: 1, note: 'Positions: gtadb.org landmark positions (CC BY 4.0) on the Day map crop. Hints: our own notes from written guides. [n, x, y, sure(e exact, n near a named place, a area only, - not placed), title, hint, near]', sets }));
  console.log('spots file', Object.values(sets).reduce((a, v) => a + v.length, 0));
}
