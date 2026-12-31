// Rate books, search, quantities and money. Works in the browser and in Node.
const Core = {
  books: {}, items: new Map(), list: [],
  load(dsr, ussor) {
    this.items.clear(); this.list = [];
    for (const [name, rows] of [['DSR 2023', dsr], ['USSOR 2021', ussor]]) {
      const head = new Map(rows.map(r => [r[0], r[1]]));
      for (const [c, d, u, r] of rows) {
        if (r === null) continue;
        const up = [];
        if (name[0] === 'D') {
          const p = c.split('.');
          for (let i = 2; i < p.length; i++) { const h = head.get(p.slice(0, i).join('.')); if (h) up.push(h); }
        } else {
          for (const k of [c.slice(0, 5) + '0']) if (k !== c && head.get(k)) up.push(head.get(k));
        }
        const it = { c, u, r, b: name, d: [...up, d].join(' ').replace(/\s+/g, ' '), s: d };
        it.x = (c + ' ' + it.d).toLowerCase();
        this.items.set(c, it); this.list.push(it);
      }
    }
  },
  get(i) { return i.ns ? { c: i.c, d: i.d, s: i.d, u: i.u, r: i.r, b: 'NS' } : this.items.get(i.c); },
  search(q, n = 40, book = '') {
    const w = q.toLowerCase().split(/[^a-z0-9.]+/).filter(x => x.length > 1 || /\d/.test(x));
    if (!w.length) return [];
    const out = [];
    for (const it of this.list) {
      if (book && it.b !== book) continue;
      let s = it.c.toLowerCase() === w[0] ? 100 : it.c.toLowerCase().startsWith(w[0]) && /^\d/.test(w[0]) ? 30 : 0;
      let hit = 0;
      for (const k of w) if (it.x.includes(k)) { hit++; s += it.s.toLowerCase().includes(k) ? 3 : 2; }
      if (hit === w.length) s += 6;
      const at = w.length > 1 ? it.d.toLowerCase().indexOf(w.join(' ')) : -1; if (at >= 0) s += at < 40 ? 6 : 2;
      if (s && (hit >= Math.ceil(w.length * .6) || s >= 30)) out.push([s - it.d.length / 4000, it]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  },
  rowQty(m) {
    if (m.slice(1).every(x => x === null || x === '' || x === undefined)) return 0;
    let p = 1; for (let i = 1; i < 6; i++) if (m[i] !== null && m[i] !== '' && m[i] !== undefined) p *= +m[i] || 0;
    return p;
  },
  qty(i) { return Math.round(i.m.reduce((s, m) => s + this.rowQty(m), 0) * 1e6) / 1e6; },
  cut(x) { const s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) * 100 + 1e-6) / 100; }, // ROUNDDOWN(x,2)
  amount(i) { const r = this.get(i); return r ? this.cut(this.qty(i) * r.r) : 0; },
  sched: [['DSR 2023', 'Schedule "A" (DSR 2023)'], ['USSOR 2021', 'Schedule "B" (SCR USSOR 2021)'], ['NS', 'Schedule "C" (Non-schedule items)']],
  groups(est) {
    return this.sched.map(([b, t]) => ({ b, t, items: est.items.filter(i => (this.get(i) || {}).b === b) })).filter(g => g.items.length);
  },
  totals(est) {
    const g = {}; for (const [b] of this.sched) g[b] = 0;
    for (const i of est.items) { const r = this.get(i); if (r) g[r.b] += this.amount(i); }
    const ded = -this.cut(g['DSR 2023'] * (+est.ded || 0) / 100);
    const net = g['DSR 2023'] + ded + g['USSOR 2021'] + g.NS;
    const con = this.cut(net * (+est.con || 0) / 100);
    return { ...g, ded, net, con, grand: Math.round((net + con) * 100) / 100 };
  }
};
if (typeof module !== 'undefined') module.exports = Core;
