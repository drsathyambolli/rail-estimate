// "Make from sizes": turns a few sizes into DSR / USSOR items with measurement rows.
// Row = [description, nos, nos, L, B, D]. Reinforcement rows are [text,1,1,cum,kg per cum,null].
const Build = (() => {
  const R = x => Math.round(x * 1000) / 1000;
  const it = (c, ...m) => ({ c, m: m.filter(Boolean) });
  const F = (id, label, v, unit = 'm') => ({ id, label, v, unit });
  const types = {
    room: {
      t: 'Room building', note: 'Gate lodge, relay hut, office, quarters, shed with walls',
      k: 'gate lodge hut room building office quarters house shed cabin goomty gumty relay ibs rest room store pump watchman duty',
      f: [F('L', 'Inside length', 4.2), F('B', 'Inside width', 4.2), F('H', 'Wall height above floor', 3), F('pl', 'Plinth height', .6), F('fd', 'Footing depth', 1.5), F('part', 'Inner wall length', 0), F('doors', 'Doors', 1, 'nos'), F('win', 'Windows 1.2 x 1.2', 2, 'nos'), F('wc', 'Toilets', 1, 'nos')],
      name: p => `Construction of ${p.what || 'room building'} ${p.L} x ${p.B} m${p.wc ? ' with toilet' : ''}`,
      make(p) {
        const t = .23, Lo = R(p.L + 2 * t), Bo = R(p.B + 2 * t), P = R(2 * (p.L + t) + 2 * (p.B + t)), out = R(2 * (Lo + Bo));
        const n = (Math.ceil((p.L + t) / 4.5) + 1) * (Math.ceil((p.B + t) / 4.5) + 1), fs = 1.5, below = R(p.fd - .4 + p.pl);
        const wc = p.wc, tw = R(2.7 * wc), sep = wc ? 1 : 0, Ls = R(Lo + .6), Bs = R(Bo + .6), wD = R(Math.max(.35 + p.pl - .3, .1));
        const roof = [`Roof slab`, 1, 1, Ls, Bs, null], vol = r => r.slice(1).reduce((a, x) => x === null ? a : a * x, 1), sum = a => R(a.filter(Boolean).reduce((s, r) => s + vol(r), 0));
        const ex = [['Column footings', 1, n, fs, fs, p.fd], ['Wall trench', 1, 1, P, .6, .45], sep && ['Septic tank', 1, 1, 2.7, 1.7, 1.5], sep && ['Soak pit', 1, 1, 1.5, 1.5, 1.5]];
        const lowF = [['Footings', 1, n, fs, fs, .3]], lowC = [['Columns up to plinth', 1, n, .23, .3, below]], lowB = [['Plinth beams', 1, 1, P, .23, .3]];
        const upC = [['Columns above plinth', 1, n, .23, .3, p.H]], upB = [['Roof beams', 1, 1, P, .23, .3], ['Lintels', 1, 1, P, .23, .15]], upS = [['Roof slab with 0.30 m projection', 1, 1, Ls, Bs, .125], p.win && ['Window sunshades', 1, p.win, 1.5, .45, .075]];
        const steel = (x, a, k) => [x, 1, 1, sum(a), k, null];
        const inner = [['Inside walls', 1, 2, R(p.L + p.B), null, p.H], p.part && ['Inner walls, both sides', 1, 2, p.part, null, p.H], wc && ['Toilet walls, both sides', 1, 2, tw, null, p.H], p.doors && ['Deduct doors', -1, p.doors, 1, null, 2.1], p.win && ['Deduct windows', -1, p.win, 1.2, null, 1.2]];
        const outer = [['Outside walls with plinth', 1, 1, out, null, R(p.H + p.pl)], p.win && ['Deduct windows', -1, p.win, 1.2, null, 1.2], p.doors && ['Deduct doors', -1, p.doors, 1, null, 2.1]];
        const ceil = ['Ceiling and projection', 1, 1, Ls, Bs, null];
        return [
          it('2.8.1', ...ex),
          it('2.25', ['Back filling, half of excavated earth', 1, 1, R(sum(ex) / 2), null, null]),
          it('2.25A', ['Plinth filling', 1, 1, p.L, p.B, R(Math.max(p.pl - .25, .05))]),
          it('2.27', ['Sand under floor', 1, 1, p.L, p.B, .15]),
          it('4.1.8', ['Under footings', 1, n, fs, fs, .1], ['Under walls', 1, 1, P, .6, .1], ['Floor base', 1, 1, p.L, p.B, .1], sep && ['Septic tank base', 1, 1, 2.7, 1.7, .15]),
          it('4.17', ['Plinth protection all round', 1, 1, R(out + 3.6), .9, null]),
          it('5.33.1.1', ...lowF, ...lowC, ...lowB),
          it('5.33.2.1', ...upC, ...upB, ...upS),
          it('5.9.1', ['Footing sides', n, 4, fs, null, .3]),
          it('5.9.3', roof),
          it('5.9.5', ['Plinth beams, two sides', 1, 2, P, null, .3], ['Roof beams, two sides', 1, 2, P, null, .3], ['Lintels, two sides', 1, 2, P, null, .15]),
          it('5.9.6', ['Columns, four sides', 1, n, 1.06, null, R(below + p.H)]),
          p.win && it('5.9.19', ['Sunshades', 1, p.win, 1.5, .45, null]),
          it('5.22.6', steel('Footings, 80 kg per cum', lowF, 80), steel('Columns, 150 kg per cum', lowC, 150), steel('Plinth beams, 120 kg per cum', lowB, 120)),
          it('5.22A.6', steel('Columns, 150 kg per cum', upC, 150), steel('Beams and lintels, 120 kg per cum', upB, 120), steel('Slab and sunshades, 90 kg per cum', upS, 90), sep && ['Septic tank cover', 1, 1, .359, 90, null]),
          sep && it('5.12', ['Septic tank cover slabs', 1, 1, 2.46, 1.46, .1]),
          sep && it('6.1.2', ['Septic tank walls', 1, 1, 6.92, .23, 1.5]),
          it('6.4.2', ['Outer walls', 1, 1, P, .23, R(p.H - .45)], p.doors && ['Deduct doors', -1, p.doors, 1, .23, 2.1], p.win && ['Deduct windows', -1, p.win, 1.2, .23, 1.2]),
          (p.part || wc) && it('6.13.2', p.part && ['Inner walls', 1, 1, p.part, null, p.H], wc && ['Toilet walls', 1, 1, tw, null, p.H], wc && ['Deduct toilet doors', -1, wc, .75, null, 2.1]),
          it('7.1.1', ['Basement wall up to plinth beam', 1, 1, P, .45, wD]),
          p.doors && it('9.1.1', ['Door frames', 1, p.doors, 5.2, .1, .06]),
          p.doors && it('9.21.1', ['Door shutters', 1, p.doors, 1, null, 2.1]),
          p.win && it('9.147.A3.1', ['Sliding windows with fly mesh', 1, p.win, 1.2, null, 1.2]),
          p.win && it('9.48.2', ['Window grills, 12 kg per sqm', 1, p.win, 1.44, 12, null]),
          p.doors && it('9.96.1', ['Doors', 1, p.doors, null, null, null]),
          p.doors && it('9.97.3', ['Doors', 2, p.doors, null, null, null]),
          p.doors && it('9.100.1', ['Doors', 2, p.doors, null, null, null]),
          wc && it('9.141', ['Toilet door frames', 1, wc, 4.95, null, null]),
          wc && it('9.142.1', ['Toilet door shutters', 1, wc, .75, null, 2.1]),
          it('11.41A.1.1', ['Room floor', 1, 1, p.L, p.B, null], wc && ['Deduct toilet floor', -1, wc, 1.5, 1.2, null]),
          wc && it('11.38', ['Toilet floor', 1, wc, 1.5, 1.2, null]),
          wc && it('8.31', ['Toilet walls to 2.10 m', 1, wc, 5.4, null, 2.1], ['Deduct door', -1, wc, .75, null, 2.1]),
          it('12.41.2', ['Rain water pipes', 1, 2, R(p.H + p.pl), null, null]),
          it('12.42.5.2', ['Bends', 1, 2, null, null, null]),
          it('13.4.2', ...inner, sep && ['Septic tank inside', 1, 2, 3, null, 1.5]),
          it('13.5.2', ...outer),
          it('13.16.1', ceil),
          it('13.80', ...inner, ceil),
          it('13.48.1', ...inner, ceil),
          it('13.47.1', ...outer),
          (p.doors || p.win) && it('13.61.1', p.doors && ['Doors, both sides', 2, p.doors, 1, null, 2.1], p.win && ['Window grills', 1, p.win, 1.2, null, 1.2]),
          it('14.90.1', roof),
          wc && it('17.1.1', ['Toilet', 1, wc, null, null, null]),
          wc && it('17.7.3', ['Wash basin', 1, wc, null, null, null]),
          wc && it('18.8.1', ['Inside water pipe', 1, wc, 15, null, null]),
          wc && it('18.8.3', ['Main water pipe', 1, 1, 10, null, null]),
          wc && it('18.48', ['Water tank 500 litre', 1, wc, 500, null, null]),
          wc && it('18.49.1', ['Taps', 3, wc, null, null, null]),
          wc && it('19.1.1', ['Drain pipe to septic tank', 1, 1, 10, null, null]),
          wc && it('19.4.1.1', ['Gully trap', 1, wc, null, null, null]),
          wc && it('2.10.1.2', ['Pipe trench', 1, 1, 10, null, null])
        ].filter(Boolean);
      }
    },
    wall: {
      t: 'Boundary wall', note: 'RCC columns at 3 m with block walls, plastered', k: 'boundary compound wall fencing enclosure',
      f: [F('L', 'Wall length', 100), F('H', 'Height above ground', 2.1), F('bay', 'Column spacing', 3), F('gate', 'Steel gates 4 m wide', 1, 'nos')],
      name: p => `Construction of boundary wall, ${p.L} m long and ${p.H} m high`,
      make(p) {
        const n = Math.ceil(p.L / p.bay) + 1, w = R(p.L - n * .23), ft = R(n * .9 * .9 * .2), cl = R(n * .23 * .23 * .8), pb = R(p.L * .23 * .3), cu = R(n * .23 * .23 * p.H), cp = R(p.L * .25 * .075);
        return [
          it('2.8.1', ['Column pits', 1, n, 1, 1, 1.1], ['Plinth beam trench', 1, 1, p.L, .45, .3]),
          it('2.25', ['Back filling', 1, 1, R(n * .8 + p.L * .05), null, null]),
          it('4.1.8', ['Under footings', 1, n, 1, 1, .1], ['Under plinth beam', 1, 1, p.L, .45, .1]),
          it('5.33.1.1', ['Footings', 1, n, .9, .9, .2], ['Columns below ground', 1, n, .23, .23, .8], ['Plinth beam', 1, 1, p.L, .23, .3]),
          it('5.33.2.1', ['Columns above ground', 1, n, .23, .23, p.H], ['Coping', 1, 1, p.L, .25, .075]),
          it('5.9.1', ['Footings', n, 4, .9, null, .2]),
          it('5.9.5', ['Plinth beam', 1, 2, p.L, null, .3], ['Coping', 1, 2, p.L, null, .075]),
          it('5.9.6', ['Columns', n, 4, .23, null, R(p.H + .8)]),
          it('5.22.6', ['Footings, 80 kg per cum', 1, 1, ft, 80, null], ['Columns, 150 kg per cum', 1, 1, cl, 150, null], ['Plinth beam, 120 kg per cum', 1, 1, pb, 120, null]),
          it('5.22A.6', ['Columns, 150 kg per cum', 1, 1, cu, 150, null], ['Coping, 80 kg per cum', 1, 1, cp, 80, null]),
          it('6.47', ['Panels', 1, 1, w, .2, p.H]),
          p.gate && it('10.25.2', ['Gates, 250 kg each', 1, p.gate, 250, null, null]),
          it('13.5.2', ['Both sides', 1, 2, p.L, null, p.H], ['Top', 1, 1, p.L, .25, null]),
          it('13.44.1', ['Both sides', 1, 2, p.L, null, p.H], ['Top', 1, 1, p.L, .25, null]),
          p.gate && it('13.61.1', ['Gates, both sides', 2, p.gate, 4, null, 2])
        ].filter(Boolean);
      }
    },
    drain: {
      t: 'RCC drain', note: 'Track side or yard drain, USSOR items', k: 'drain drainage side drain nala gutter channel storm water',
      f: [F('L', 'Drain length', 100), F('W', 'Clear width', .6), F('D', 'Clear depth', .9), F('t', 'Wall and base thickness', .15), F('side', 'Number of drains', 1, 'nos'), F('cov', 'Cover slabs (1 yes, 0 no)', 0, '')],
      name: p => `Construction of RCC drain, ${p.side} x ${p.L} m`,
      make(p) {
        const o = R(p.W + 2 * p.t), s = p.side, base = R(s * p.L * o * p.t), wal = R(2 * s * p.L * p.t * p.D), pcc = R(s * p.L * (o + .2) * .1), cv = p.cov ? R(s * p.L * o * .1) : 0;
        return [
          it('022011', ['Drain excavation', 1, s, p.L, R(o + .6), R(p.D + p.t + .1)]),
          it('022035', ['Levelling course', 1, s, p.L, R(o + .2), .1]),
          it('022040', ['Base slab', 1, s, p.L, o, p.t]),
          it('022052', ['Side walls', s, 2, p.L, p.t, p.D]),
          it('025031', ['Walls, both faces', s, 4, p.L, null, p.D], ['Base sides', s, 2, p.L, null, p.t]),
          it('022070', ['Weep holes at 2 m', s, 2 * Math.ceil(p.L / 2), p.t, null, null]),
          it('025072', ['Item 022035, 0.22 t per cum', 1, 1, pcc, .22, null], ['Items 022040 and 022052, 0.34 t per cum', 1, 1, R(base + wal), .34, null]),
          it('025082', ['Base and walls, 80 kg per cum', 1, 1, R(base + wal), 80, null], cv && ['Cover slabs, 100 kg per cum', 1, 1, cv, 100, null]),
          it('052260', ['Lump sum', 1, 1, 100, null, null]),
          cv && it('5.12', ['Cover slabs', 1, s, p.L, o, .1])
        ].filter(Boolean);
      }
    },
    road: {
      t: 'Cement concrete road', note: 'Approach road, goods shed road', k: 'road cc road concrete road pavement approach link diversion',
      f: [F('L', 'Road length', 100), F('W', 'Road width', 7), F('gsb', 'Sub-base thickness', .15), F('pcc', 'Lean concrete 1:3:6', .1), F('t', 'M30 concrete thickness', .2), F('sh', 'Moorum shoulder width, each side', 1)],
      name: p => `Construction of cement concrete road, ${p.L} x ${p.W} m`,
      make(p) {
        const d = R(p.gsb + p.pcc + p.t);
        return [
          it('2.31', ['Road width with shoulders', 1, 1, p.L, R(p.W + 2 * p.sh), null]),
          it('2.6.1', ['Box cutting', 1, 1, p.L, p.W, R(Math.max(d - .1, .1))]),
          it('16.1', ['Sub grade', 1, 1, p.L, p.W, null]),
          p.gsb && it('16.78.1', ['Granular sub-base', 1, 1, p.L, p.W, p.gsb]),
          p.pcc && it('4.1.6', ['Lean concrete', 1, 1, p.L, p.W, p.pcc]),
          it('16.43.1', ['Road slab', 1, 1, p.L, p.W, p.t]),
          it('5.22.6', ['Dowels and edge steel, 3 kg per sqm', 1, 1, R(p.L * p.W), 3, null]),
          p.sh && it('16.3.10', ['Shoulders', 1, 2, p.L, p.sh, .15])
        ].filter(Boolean);
      }
    },
    shed: {
      t: 'Steel shed or platform cover', note: 'Steel columns and trusses with sheet roof', k: 'steel shed cover over platform cop shelter roof sheet parking canopy godown',
      f: [F('L', 'Shed length', 24), F('W', 'Shed width', 8), F('H', 'Column height', 4.5), F('bay', 'Column spacing', 6), F('row', 'Column rows', 2, 'nos'), F('kg', 'Steel weight per sqm of roof', 30, 'kg'), F('fl', 'Floor concrete thickness', .1)],
      name: p => `Construction of steel shed, ${p.L} x ${p.W} m`,
      make(p) {
        const n = (Math.ceil(p.L / p.bay) + 1) * p.row, A = R(p.L * p.W);
        return [
          it('2.8.1', ['Column footings', 1, n, 1.5, 1.5, 1.5]),
          it('2.25', ['Back filling', 1, n, 1.5, 1.5, .9]),
          it('4.1.8', ['Under footings', 1, n, 1.5, 1.5, .1]),
          it('5.33.1.1', ['Footings', 1, n, 1.4, 1.4, .3], ['Pedestals', 1, n, .5, .5, 1.3]),
          it('5.9.1', ['Footings', n, 4, 1.4, null, .3]),
          it('5.9.6', ['Pedestals', n, 4, .5, null, 1.3]),
          it('5.22.6', ['Footings, 80 kg per cum', 1, 1, R(n * .588), 80, null], ['Pedestals, 150 kg per cum', 1, 1, R(n * .325), 150, null]),
          it('10.2', ['Columns, trusses and purlins', 1, 1, A, p.kg, null]),
          it('10.19', ['Holding down bolts, 4 per column at 3 kg', n, 4, 3, null, null]),
          it('12.50', ['Roof sheets with slope and overhang', 1, 1, R(p.L + .6), R((p.W + .6) * 1.06), null]),
          it('12.41.2', ['Rain water pipes', 1, Math.max(2, Math.ceil(p.L / 12)), p.H, null, null]),
          it('13.50.3', ['Steel work, 0.03 sqm per kg', 1, 1, R(A * p.kg), .03, null]),
          it('13.61.1', ['Steel work, 0.03 sqm per kg', 1, 1, R(A * p.kg), .03, null]),
          p.fl && it('4.1.3', ['Floor', 1, 1, p.L, p.W, p.fl])
        ].filter(Boolean);
      }
    },
    paving: {
      t: 'Platform or yard surfacing', note: 'Paver blocks, Kota stone or VDF concrete', k: 'platform surfacing paver paving flooring yard parking circulating footpath kota vdf',
      f: [F('L', 'Length', 100), F('W', 'Width', 5), F('type', 'Surface (1 paver, 2 Kota, 3 VDF concrete)', 1, ''), F('pcc', 'Base concrete thickness', .1), F('kerb', 'Kerb length', 200)],
      name: p => `Surfacing of ${p.L} x ${p.W} m with ${['paver blocks', 'Kota stone', 'VDF concrete'][p.type - 1] || 'paver blocks'}`,
      make(p) {
        return [
          it('2.31', ['Clearing', 1, 1, p.L, p.W, null]),
          it('2.6.1', ['Excavation', 1, 1, p.L, p.W, .2]),
          it('16.1', ['Sub grade', 1, 1, p.L, p.W, null]),
          p.pcc && it('4.1.6', ['Base concrete', 1, 1, p.L, p.W, p.pcc]),
          p.type == 2 ? it('11.26.1', ['Kota stone', 1, 1, p.L, p.W, null]) : p.type == 3 ? it('16.75', ['VDF concrete', 1, 1, p.L, p.W, .15]) : it('16.91.2', ['80 mm paver blocks', 1, 1, p.L, p.W, null]),
          p.kerb && it('16.69', ['Kerb stones', 1, 1, p.kerb, .125, .3])
        ].filter(Boolean);
      }
    }
  };
  // finds the best builder for a sentence and reads sizes like "4.2 x 4.2" or "120 m"
  function read(text) {
    const s = ' ' + text.toLowerCase().replace(/×|\*/g, 'x') + ' ';
    let best = null, top = 0;
    for (const [id, b] of Object.entries(types)) {
      let n = 0; for (const w of new Set(b.k.split(' '))) if (w.length > 1 && s.includes(' ' + w)) n += ['lodge', 'hut', 'drain', 'boundary', 'compound', 'road', 'shed', 'cop', 'paver', 'surfacing', 'quarters', 'office'].includes(w) ? 3 : 1;
      if (n > top) { top = n; best = id; }
    }
    if (!best || top < 2) return null;
    const p = {}; for (const f of types[best].f) p[f.id] = f.v;
    const a = s.match(/(\d+(?:\.\d+)?)\s*m?\s*x\s*(\d+(?:\.\d+)?)/), one = s.match(/(\d+(?:\.\d+)?)\s*(?:m|mtr|mtrs|meter|metre|metres|rmt)\b/);
    if (a) { p.L = +a[1]; p[best === 'room' ? 'B' : best === 'wall' ? 'H' : 'W'] = +a[2]; if (best === 'drain') { p.L = 100; p.W = +a[1]; p.D = +a[2]; const l = s.replace(a[0], ' ').match(/(\d+(?:\.\d+)?)\s*(?:m|mtr|mtrs|meter|metre|metres|rmt)\b/); if (l) p.L = +l[1]; } }
    else if (one) p.L = +one[1];
    if (best === 'room') { const w = s.match(/(temporary )?(gate lodge|gate hut|relay hut|ibs hut|watchman shed|staff quarters|quarters|office|store room|rest room|pump room|running room)/); if (w) p.what = w[0]; const area = p.L * p.B; p.win = Math.max(2, Math.round(area / 12)); p.doors = Math.max(1, Math.round(area / 25)); p.part = area > 30 ? Math.round(area / 6) : 0; if (/no toilet|without toilet/.test(s)) p.wc = 0; }
    if (best === 'paving') { if (s.includes('kota')) p.type = 2; if (s.includes('vdf')) p.type = 3; p.kerb = 2 * p.L; }
    return { id: best, p, score: top };
  }
  return { types, read };
})();
if (typeof module !== 'undefined') module.exports = Build;
