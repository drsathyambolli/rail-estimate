// Writes and reads estimates in the office layout:
// Sl | Item No. | Description | Nos x Nos | L | B | D | Qty | Total Qty | Unit | Rate | Amount
const Excel = (() => {
  const thin = { style: 'thin' }, box = { left: thin, right: thin, top: thin, bottom: thin };
  const num = v => { if (v && typeof v === 'object') v = v.result ?? v.text ?? (v.richText ? v.richText.map(x => x.text).join('') : null); if (v === null || v === undefined || v === '') return null; if (typeof v === 'number') return v; const n = Number(String(v).replace(/[,₹\s]/g, '')); return Number.isFinite(n) ? n : null; };
  const txt = v => { if (v && typeof v === 'object') v = v.richText ? v.richText.map(x => x.text).join('') : v.result ?? v.text ?? ''; return String(v ?? '').replace(/\s+/g, ' ').trim(); };

  async function write(est) {
    const wb = new ExcelJS.Workbook(); wb.creator = 'Rail Estimate';
    const ws = wb.addWorksheet('Estimate', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .35, right: .35, top: .4, bottom: .5, header: .2, footer: .2 }, printTitlesRow: '5:5' } });
    [5, 11, 31, 5, 2.5, 5, 9, 8, 7, 11, 12, 3, 9, 10, 15].forEach((w, i) => ws.getColumn(i + 1).width = w);
    let r = 0;
    const row = (cells, o = {}) => {
      r++; const x = ws.getRow(r);
      for (let c = 1; c <= 15; c++) { const k = x.getCell(c); k.font = { name: 'Book Antiqua', size: 10, bold: !!o.b }; k.border = box; k.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; }
      for (const [c, v] of Object.entries(cells)) x.getCell(+c).value = v;
      if (o.h) x.height = o.h; return x;
    };
    const join = a => ws.mergeCells(a), left = (x, c, h = 'left') => x.getCell(c).alignment = { horizontal: h, vertical: 'middle', wrapText: true };
    const tall = (t, w) => Math.min(400, Math.max(15, Math.ceil(t.length / w) * 13.8 + 2));
    row({ 1: est.office || 'SOUTH CENTRAL RAILWAY' }, { b: 1, h: 21 }); join('A1:O1');
    let x = row({ 1: 'Name of Work:', 3: est.name }, { b: 1, h: tall(est.name, 100) + 8 }); left(x, 1); left(x, 3); x.getCell(3).font = { name: 'Book Antiqua', size: 10 }; join('A2:B2'); join('C2:O2');
    x = row({ 1: 'Ref:', 3: est.ref || '' }, { b: 1 }); left(x, 1); left(x, 3); join('A3:B3'); join('C3:O3');
    row({ 1: 'DETAILED & ABSTRACT ESTIMATE' }, { b: 1 }); join('A4:O4');
    row({ 1: 'Sl. No.', 2: 'Item No.', 3: 'Description of work', 4: 'Nos.', 7: 'L', 8: 'B', 9: 'D', 10: 'Qty', 11: 'Total Qty', 12: 'Unit', 14: 'Rate', 15: 'Amount' }, { b: 1, h: 30 }); join('D5:F5'); join('L5:M5');
    const T = Core.totals(est), sub = {}, idx = []; let sl = 0;
    for (const g of Core.groups(est)) {
      row({ 1: g.t }, { b: 1 }); join(`A${r}:O${r}`); const from = r + 1;
      for (const i of g.items) {
        const it = Core.get(i), q = Core.qty(i), last = r + i.m.length + 2;
        x = row({ 1: ++sl, 2: i.c, 3: it.d, 11: { formula: `J${last}`, result: q }, 12: 1, 13: it.u, 14: it.r, 15: { formula: `ROUNDDOWN(K${r + 1}*N${r + 1}/L${r + 1},2)`, result: Core.amount(i) } }, { h: tall(it.d, 92) });
        join(`C${r}:J${r}`); left(x, 3); x.getCell(2).numFmt = '@'; x.getCell(11).numFmt = '0.000'; x.getCell(14).numFmt = '0.00'; x.getCell(15).numFmt = '0.00';
        idx.push({ i, it, r }); const a = r + 1;
        for (const m of i.m) {
          const v = c => m[c] === null || m[c] === '' || m[c] === undefined ? null : +m[c], k = { 3: m[0] || '' };
          [[4, 1], [6, 2], [7, 3], [8, 4], [9, 5]].forEach(([c, n]) => { if (v(n) !== null) k[c] = v(n); });
          const cols = [['D', 1], ['F', 2], ['G', 3], ['H', 4], ['I', 5]].filter(([, n]) => v(n) !== null).map(([c]) => c + (r + 1));
          if (v(1) !== null && v(2) !== null) k[5] = 'x';
          if (cols.length) k[10] = { formula: cols.join('*'), result: Core.rowQty(m) };
          x = row(k, { h: tall(m[0] || '', 30) }); left(x, 3, 'right'); [7, 8, 9, 10].forEach(c => x.getCell(c).numFmt = '0.00##');
        }
        x = row({ 3: 'Total Qty', 10: { formula: i.m.length ? `ROUND(SUM(J${a}:J${r}),6)` : '0', result: q } }, { b: 1 }); join(`C${r}:I${r}`); left(x, 3, 'right'); x.getCell(10).numFmt = '0.000';
      }
      const f = idx.filter(z => z.r >= from).map(z => 'O' + z.r), chunks = []; while (f.length) chunks.push('SUM(' + f.splice(0, 60).join(',') + ')');
      x = row({ 1: 'Total of ' + g.t, 15: { formula: chunks.join('+'), result: T[g.b] } }, { b: 1 }); join(`A${r}:N${r}`); left(x, 1, 'right'); x.getCell(15).numFmt = '0.00'; sub[g.b] = r;
    }
    const line = (t, f, v) => { x = row({ 1: t, 15: { formula: f, result: v } }, { b: 1 }); join(`A${r}:N${r}`); left(x, 1, 'right'); x.getCell(15).numFmt = '0.00'; return r; };
    let dr = 0;
    if (sub['DSR 2023'] && +est.ded) dr = line(`Deduction on DSR items (-${+est.ded}%)`, `-ROUNDDOWN(O${sub['DSR 2023']}*${+est.ded}/100,2)`, T.ded);
    const parts = [...Object.values(sub), dr].filter(Boolean).map(n => 'O' + n).join('+') || '0'; let gf = parts;
    if (+est.con) { const n = line('Net total', parts, T.net), c = line(`Contingencies (${+est.con}%)`, `ROUNDDOWN(O${n}*${+est.con}/100,2)`, T.con); gf = `O${n}+O${c}`; }
    const gr = line('Grand Total Amount: Rs.', `ROUND(${gf},2)`, T.grand);
    r += 3; const s = ws.getRow(r); s.getCell(3).value = est.sign2 || 'ADEN'; s.getCell(11).value = est.sign1 || 'SSE/Works'; [3, 11].forEach(c => s.getCell(c).font = { name: 'Book Antiqua', size: 10, bold: true });
    ws.pageSetup.printArea = `A1:O${r}`; ws.views = [{ state: 'frozen', ySplit: 5 }];

    const ab = wb.addWorksheet('Abstract', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [6, 13, 62, 12, 12, 13, 16].forEach((w, i) => ab.getColumn(i + 1).width = w);
    const put = (vals, b, h) => { const y = ab.addRow(vals); y.height = h || 16; for (let c = 1; c <= 7; c++) { const k = y.getCell(c); k.border = box; k.font = { name: 'Book Antiqua', size: 10, bold: !!b }; k.alignment = { horizontal: c === 3 ? 'left' : 'center', vertical: 'middle', wrapText: true }; } y.getCell(4).numFmt = '0.000'; y.getCell(6).numFmt = '0.00'; y.getCell(7).numFmt = '0.00'; return y; };
    put(['ABSTRACT OF COST'], 1); ab.mergeCells('A1:G1'); put([est.name], 0, tall(est.name, 120) + 4); ab.mergeCells('A2:G2');
    put(['Sl. No.', 'Item No.', 'Description of work', 'Qty', 'Unit', 'Rate', 'Amount'], 1);
    idx.forEach((z, n) => { const y = put([n + 1, z.i.c, z.it.d, { formula: `Estimate!K${z.r}`, result: Core.qty(z.i) }, z.it.u, { formula: `Estimate!N${z.r}`, result: z.it.r }, { formula: `Estimate!O${z.r}`, result: Core.amount(z.i) }], 0, tall(z.it.d, 62)); y.getCell(2).numFmt = '@'; });
    for (const [b, t] of Core.sched) if (sub[b]) put(['', '', 'Total of ' + t, '', '', '', { formula: `Estimate!O${sub[b]}`, result: T[b] }], 1);
    if (dr) put(['', '', `Deduction on DSR items (-${+est.ded}%)`, '', '', '', { formula: `Estimate!O${dr}`, result: T.ded }], 1);
    if (+est.con) put(['', '', `Contingencies (${+est.con}%)`, '', '', '', { formula: `Estimate!O${gr - 1}`, result: T.con }], 1);
    put(['', '', 'Grand Total Amount: Rs.', '', '', '', { formula: `Estimate!O${gr}`, result: T.grand }], 1);
    return wb.xlsx.writeBuffer();
  }

  // Reads an estimate back, from this website or from an office file with the same column heads.
  async function read(buf, want) {
    const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
    const found = [];
    for (const s of wb.worksheets) {
      if (s.name === 'Abstract' && found.length) continue;
      for (let r = 1; r <= Math.min(25, s.rowCount); r++) {
        const h = {}; s.getRow(r).eachCell((c, n) => { const t = txt(c.value).toLowerCase(); if (!(t in h)) h[t] = n; });
        const f = re => { const k = Object.keys(h).find(k => re.test(k)); return k ? h[k] : 0; };
        const c = { item: f(/^item/), d: f(/^desc/), no: f(/^nos?\.?$/), L: f(/^l$/), B: f(/^(b|w)$/), D: f(/^(d|h)$/), q: f(/^(qty|quantity)/), tq: f(/^total q/), u: f(/^unit/), rate: f(/^rate/) };
        if (c.item && c.d && c.rate && (c.q || c.tq) ) { found.push([s, r, c]); break; }
      }
    }
    const [ws, hr, C] = found.find(f => f[0].name === want) || found[0] || [];
    if (!ws) throw new Error('No estimate table found. The sheet needs the heads Item No., Description, Nos., L, B, D, Qty, Unit and Rate.');
    const est = { name: '', ref: '', office: txt(ws.getCell('A1').value), items: [], ded: 0, con: 0 }, notes = [];
    for (let r = 1; r < hr; r++) { const t = txt(ws.getRow(r).getCell(1).value), v = txt(ws.getRow(r).getCell(3).value); if (/name of/i.test(t)) est.name = v || t.replace(/^name of\s*work\s*:?-?/i, '').trim(); if (/^ref/i.test(t) && v !== t) est.ref = v; }
    let cur = null, total = null;
    const close = () => { if (cur) { const q = Core.qty(cur); if (total !== null && Math.abs(q - total) > Math.max(.05, Math.abs(total) * .005)) { cur.m = [['Quantity from Excel', 1, 1, total, null, null]]; notes.push(cur.c + ': used the total quantity ' + total); } if (!cur.m.length) cur.m = [['', 1, 1, null, null, null]]; } cur = null; total = null; };
    for (let r = hr + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r); if (row.hidden) continue;
      const cell = c => { if (!c) return null; const k = row.getCell(c); return k.isMerged && k.master !== k && k.master.address !== k.address ? null : k.value; };
      const head = txt(cell(1)); let m;
      if (m = head.match(/deduction.*?-?\s*(\d+(?:\.\d+)?)\s*%/i)) { est.ded = +m[1]; close(); continue; }
      if (m = head.match(/contingenc.*?(\d+(?:\.\d+)?)\s*%/i)) { est.con = +m[1]; close(); continue; }
      if (/total|schedule|escalation/i.test(head)) { close(); continue; }
      let code = txt(cell(C.item)), rate = num(cell(C.rate)); const d = txt(cell(C.d));
      if (code && rate !== null && /^(\d|n\.?s|mr)/i.test(code)) {
        close(); if (/^\d{5}$/.test(code)) code = '0' + code;
        if (!Core.items.has(code)) { const alt = [code + '0', code.toUpperCase()].find(k => Core.items.has(k)); if (alt) code = alt; }
        const bk = Core.items.get(code); total = num(cell(C.tq)); if (total === null && C.q) total = num(cell(C.q));
        let u = txt(cell(C.u)); if (/^\d*$/.test(u)) u = txt(cell(C.u + 1));
        cur = { c: code, m: [] };
        if (!bk || (Math.abs(bk.r - rate) > .011)) {
          if (bk) notes.push(`${code}: Excel rate ${rate}, book rate ${bk.r}. The Excel rate is kept as a non-schedule item.`);
          Object.assign(cur, { ns: 1, d, u, r: rate });
        }
        est.items.push(cur); continue;
      }
      if (!cur) continue;
      if (/^total/i.test(d)) continue;
      const n1 = num(cell(C.no)), n2 = num(cell(C.no + 2)), dims = [C.L, C.B, C.D].map(c => num(cell(c))), q = num(cell(C.q));
      if (n1 === null && n2 === null && dims.every(v => v === null)) { if (q) cur.m.push([d, 1, 1, q, null, null]); else if (d) cur.m.push([d, null, null, null, null, null]); continue; }
      cur.m.push([d, n1, n2 === null && n1 !== null ? null : n2, ...dims]);
    }
    close(); if (!est.items.length) throw new Error('The sheet was read, but no item numbers with rates were found.');
    return { est, notes, sheets: found.map(f => f[0].name), sheet: ws.name };
  }
  return { write, read };
})();
if (typeof module !== 'undefined') module.exports = Excel;
