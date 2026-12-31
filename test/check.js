// node test/check.js : every item number used must exist in the rate books
const fs = require('fs'), Core = require('../core.js'), Build = require('../build.js'), j = f => JSON.parse(fs.readFileSync(__dirname + '/../data/' + f));
const T = fs.existsSync(__dirname + '/../data/templates.json') ? j('templates.json') : [], W = T.length ? j('works.json') : [];
Core.load(j('dsr-2023.json'), j('ussor-2021.json')); let bad = 0;
console.log('rated items', Core.list.filter(x => x.b[0] === 'D').length, Core.list.filter(x => x.b[0] === 'U').length);
for (const t of T) for (const i of t.i) if (!Core.get(i)) { bad++; console.log('missing', t.id, i.c); }
for (const [id, b] of Object.entries(Build.types)) {
  const p = {}; b.f.forEach(f => p[f.id] = f.v); const est = { items: b.make(p), ded: 0 };
  for (const i of est.items) { if (!Core.get(i)) { bad++; console.log('missing', id, i.c); } else if (!(Core.qty(i) > 0) && i.c !== '025012') { bad++; console.log('no quantity', id, i.c, Core.qty(i)); } }
  console.log(id, est.items.length, 'items', Core.totals(est).grand.toLocaleString('en-IN'));
}
for (const w of W) if (w.t && !(w.t.startsWith('build:') ? Build.types[w.t.slice(6)] : T.some(t => t.id === w.t))) { bad++; console.log('works link', w); }
for (const q of ['build new gate lodge', 'gate lodge 4.2 x 5', 'compound wall 250 m', 'RCC drain 0.6 x 0.9 300 m', 'cc road 500 x 7', 'construct overhead water tank']) console.log(q, '->', JSON.stringify(Build.read(q)));
process.exit(bad ? 1 : 0);
