// Reads the app's backup and repeats the app's own sums. The rules must stay the same as ledger/Stock.kt and ledger/Udhaar.kt.
const LAST_DAY = 47481; // end of 2099
const dayOf = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;

// Returns { data, photo(name) } or throws.
async function readBackup(file) {
  const buf = await file.arrayBuffer(), v = new DataView(buf), entries = {};
  let end = buf.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('not a zip');
  let p = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    const len = v.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, len));
    entries[name] = { method: v.getUint16(p + 10, true), packed: v.getUint32(p + 20, true), full: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) };
    p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const open = (name, type) => {
    const e = entries[name];
    if (!e || e.full > 1e8) throw new Error('missing or too big: ' + name);
    const from = e.at + 30 + v.getUint16(e.at + 26, true) + v.getUint16(e.at + 28, true), blob = new Blob([new Uint8Array(buf, from, e.packed)]);
    return e.method === 0 ? new Response(blob, { headers: { 'content-type': type } }) : new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw')), { headers: { 'content-type': type } });
  };
  const data = await open('backup.json', 'application/json').json();
  checkBackup(data);
  return { data, photo: async (name) => (entries['photos/' + name] ? open('photos/' + name, 'image/jpeg').blob() : null) };
}

function checkBackup(d) {
  const need = (ok) => { if (!ok) throw new Error('not a backup of this app'); };
  need(d && d.app === 'krishikitab' && d.version === 1 && d.shop && Array.isArray(d.farmers) && Array.isArray(d.khata) && Array.isArray(d.moves));
  const day = (x) => Number.isInteger(x) && x >= 0 && x <= LAST_DAY, ids = new Set(d.farmers.map((f) => f.id));
  need(d.khata.every((k) => ids.has(k.farmerId) && Number.isInteger(k.amountPaise) && k.amountPaise > 0 && day(k.day) && (k.dueDay === undefined || day(k.dueDay)) && ['CREDIT', 'PAYMENT'].includes(k.type)));
  need(d.moves.every((m) => ['OPENING', 'PURCHASE', 'SALE', 'EXPIRED'].includes(m.kind) && Number.isInteger(m.packs) && m.packs > 0 && Number.isInteger(m.packSize) && m.packSize > 0 && Number.isInteger(m.ratePaise) && m.ratePaise >= 0 && day(m.day) && (m.expiryDay === undefined || day(m.expiryDay))));
}

function dues(lines, today) {
  let paid = 0, balance = 0, overdue = 0, next = null;
  for (const l of lines) if (l.type === 'PAYMENT') paid += l.amountPaise; else balance += l.amountPaise;
  balance -= paid;
  for (const c of lines.filter((l) => l.type === 'CREDIT').sort((a, b) => (a.dueDay ?? 1e9) - (b.dueDay ?? 1e9))) {
    const settled = Math.min(paid, c.amountPaise), left = c.amountPaise - settled;
    paid -= settled;
    if (left > 0 && c.dueDay !== undefined) { next ??= c.dueDay; if (c.dueDay < today) overdue += left; }
  }
  return { balance, overdue, next };
}

const signedPacks = (m) => (m.kind === 'OPENING' || m.kind === 'PURCHASE' ? m.packs : -m.packs);

function stockLots(moves) {
  const lots = new Map();
  for (const m of moves) {
    const key = [m.product.trim().toLowerCase(), m.technical.trim().toLowerCase(), m.unit, m.batch.trim().toLowerCase(), m.packSize, m.expiryDay, m.category].join('|');
    if (!lots.has(key)) lots.set(key, { ...m, left: 0 });
    lots.get(key).left += signedPacks(m);
  }
  return [...lots.values()].filter((l) => l.left !== 0);
}

function rupees(paise) {
  const abs = Math.abs(paise), rest = abs % 100;
  return (paise < 0 ? '-' : '') + '₹' + Math.floor(abs / 100).toLocaleString('en-IN') + (rest ? '.' + String(rest).padStart(2, '0') : '');
}
const sizeText = (base, unit) => (Math.abs(base) < 1000 ? `${base} ${unit}` : `${base / 1000} ${unit === 'ml' ? 'L' : 'kg'}`);
// A name such as "=HYPERLINK(...)" must stay text when the file opens in Excel.
const csv = (rows) => '\ufeff' + rows.map((r) => r.map((c) => { let s = String(c ?? ''); if (typeof c === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; }).join(',')).join('\r\n');

// A made-up shop, the same one the app shows under "नमूना देखें".
function sampleBackup(today) {
  const F = { f1: ['Ramesh Patil', 'Biroda'], f2: ['Suresh Mahajan', 'Shahpur'], f3: ['Dinesh Chouhan', 'Khaknar'] };
  const P = { i: ['Demo Imida', 'Imidacloprid 17.8% SL', 'PESTICIDE', 'IM204', 400, 250, 'ml'], m: ['Demo Manco', 'Mancozeb 75% WP', 'PESTICIDE', 'MZ118', 45, 1000, 'g'], u: ['Urea', '', 'FERTILISER', '', undefined, 45000, 'g'] };
  const move = (billId, kind, ago, k, packs, rate, party) => { const [product, technical, category, batch, exp, packSize, unit] = P[k], f = Object.values(F).find((x) => x[0] === party);
    return { id: billId + k, billId, kind, day: today - ago, product, technical, category, batch, manufacturer: '', expiryDay: exp === undefined ? undefined : today + exp, packSize, unit, packs, ratePaise: rate * 100, counterparty: party, address: f ? f[1] : '', billNo: kind === 'PURCHASE' ? 'D-' + billId : '', cancelled: false, createdAt: today - ago }; };
  const khata = (id, farmerId, billId, ago, type, amount, due, note) => ({ id, farmerId, billId, day: today - ago, type, amountPaise: amount * 100, dueDay: due === null ? undefined : today + due, note, cancelled: false, createdAt: today - ago });
  return { app: 'krishikitab', version: 1, shop: { shop: 'Demo Krishi Kendra', owner: 'Demo', licence: 'DEMO-0000', town: 'Burhanpur', phone: '' },
    farmers: Object.entries(F).map(([id, [name, village]]) => ({ id, name, village, phone: '' })),
    khata: [khata('k1', 'f1', 's1', 40, 'CREDIT', 2340, -5, 'Demo Imida 250 ml × 6'), khata('k2', 'f2', 's2', 20, 'CREDIT', 5270, 70, 'Demo Manco 1 kg × 5, Urea 45 kg × 10'), khata('k3', 'f2', 's2', 20, 'PAYMENT', 2000, null, ''), khata('k4', 'f1', undefined, 10, 'PAYMENT', 1000, null, '')],
    moves: [move('p1', 'PURCHASE', 50, 'i', 40, 310, 'Demo Distributor'), move('p1', 'PURCHASE', 50, 'm', 25, 420, 'Demo Distributor'), move('p2', 'PURCHASE', 45, 'u', 60, 240, 'Demo Distributor'),
      move('s1', 'SALE', 40, 'i', 6, 390, 'Ramesh Patil'), move('s2', 'SALE', 20, 'm', 5, 520, 'Suresh Mahajan'), move('s2', 'SALE', 20, 'u', 10, 267, 'Suresh Mahajan'), move('s3', 'SALE', 0, 'i', 2, 390, 'Dinesh Chouhan')] };
}
