const app = document.getElementById('app'), dialog = document.getElementById('photo');
let hi = new URLSearchParams(location.search).get('l') !== 'en';
let book = null, fail = '', tab = 'home', farmer = null, today = dayOf(new Date());
let find = '', kind = '', late = false, from = '', to = '';
const T = (h, e) => (hi ? h : e);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const date = (d) => new Date(d * 864e5).toLocaleDateString(hi ? 'hi-IN-u-nu-latn' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const month = (d) => { const x = new Date(d * 864e5); return String(x.getUTCMonth() + 1).padStart(2, '0') + '/' + x.getUTCFullYear(); };
const iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
const live = (rows) => rows.filter((r) => !r.cancelled);
const KIND = () => ({ SALE: T('बिक्री', 'Sale'), PURCHASE: T('खरीद', 'Purchase'), OPENING: T('पहले से दुकान में', 'Already in the shop'), EXPIRED: T('एक्सपायर माल निकाला', 'Expired stock removed') });
const CAT = () => ({ PESTICIDE: T('कीटनाशक', 'Pesticide'), FERTILISER: T('खाद', 'Fertiliser'), SEED: T('बीज', 'Seed') });

async function open(file) {
  fail = '';
  try {
    const b = await readBackup(file);
    // The app puts the date in the file name. The file's own date changes when it is copied, so the last entry is the fallback.
    const named = /(\d{4}-\d{2}-\d{2})/.exec(file.name), last = [...b.data.khata, ...b.data.moves].reduce((m, r) => Math.max(m, r.day), 0);
    book = { ...b, made: (named && Date.parse(named[1]) / 864e5) || last || today };
    tab = 'home'; farmer = null;
  } catch (e) {
    console.error(e);
    fail = T('यह फ़ाइल नहीं खुली। ऐप में "मेरी दुकान → बैकअप लें" से बनी .zip फ़ाइल चुनें।', 'This file did not open. Choose the .zip file made in the app with "My shop → Save backup".');
  }
  draw();
}

// Map.groupBy needs Chrome 117, and Windows 7 and 8 stop at 109.
function groupBy(rows, key) {
  const groups = new Map();
  for (const r of rows) { const k = key(r); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
  return groups;
}
function people() {
  const lines = groupBy(live(book.data.khata), (k) => k.farmerId);
  return book.data.farmers.map((f) => ({ ...f, ...dues(lines.get(f.id) ?? [], today) }));
}
function bills() {
  const credit = new Map();
  for (const k of book.data.khata) if (k.billId) credit.set(k.billId, (credit.get(k.billId) ?? 0) + (k.type === 'CREDIT' ? k.amountPaise : -k.amountPaise));
  return [...groupBy(book.data.moves, (m) => m.billId)].map(([id, rows]) => ({ ...rows[0], id, rows, total: rows.reduce((s, m) => s + m.ratePaise * m.packs, 0), udhaar: credit.get(id) ?? 0 }))
    .sort((a, b) => b.day - a.day || b.createdAt - a.createdAt);
}
const items = (b) => b.rows.map((m) => `${m.product} ${sizeText(m.packSize, m.unit)} × ${m.packs}`).join(', ');
const table = (heads, rows, none) => rows.length ? `<div class="wide"><table><thead><tr>${heads.map(([h, n]) => `<th class="${n ? 'n' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : `<p class="empty">${none}</p>`;
const search = (label) => `<label>${label}<input id="find" type="search" value="${esc(find)}"></label>`;
const out = () => `<button class="btn" data-do="csv">${T('Excel फ़ाइल', 'Excel file')}</button><button class="btn" data-do="print">${T('प्रिंट', 'Print')}</button>`;
const has = (...text) => text.join(' ').toLowerCase().includes(find.trim().toLowerCase());

// Every view gives its title, its page and the rows for Excel.
const VIEWS = {
  home() {
    const all = people(), lots = stockLots(live(book.data.moves)), sales = live(book.data.moves).filter((m) => m.kind === 'SALE');
    const now = new Date(today * 864e5), months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1)));
    const sums = months.map((m, i) => { const a = m / 864e5, z = i < 11 ? months[i + 1] / 864e5 : Infinity; return sales.reduce((s, x) => s + (x.day >= a && x.day < z ? x.ratePaise * x.packs : 0), 0); });
    const top = Math.max(...sums, 1), soon = lots.filter((l) => l.expiryDay !== undefined && l.left > 0 && l.expiryDay <= today + 90).sort((a, b) => a.expiryDay - b.expiryDay);
    const owe = all.filter((f) => f.balance > 0).sort((a, b) => b.overdue - a.overdue || b.balance - a.balance);
    return { title: T('होम', 'Home'), html: `<div class="figs"><div><span>${T('कुल उधार', 'Total udhaar')}</span><b>${rupees(owe.reduce((s, f) => s + f.balance, 0))}</b></div><div><span>${T('समय निकल गया', 'Overdue')}</span><b class="due">${rupees(all.reduce((s, f) => s + f.overdue, 0))}</b></div><div><span>${T('इस महीने की बिक्री', 'Sales this month')}</span><b>${rupees(sums[11])}</b></div><div><span>${T('90 दिन में या पहले से एक्सपायर', 'Expired or expiring in 90 days')}</span><b>${soon.length} ${T('बैच', soon.length === 1 ? 'batch' : 'batches')}</b></div></div>
<h2>${T('हर महीने की बिक्री', 'Sales each month')}</h2><div class="bars">${months.map((m, i) => `<div><span>${sums[i] ? rupees(Math.round(sums[i] / 100) * 100) : ''}</span><svg viewBox="0 0 40 150" preserveAspectRatio="none" role="img" aria-label="${month(m / 864e5)}: ${rupees(sums[i])}"><rect x="0" y="${150 - sums[i] / top * 146}" width="40" height="${sums[i] / top * 146}"/><rect x="0" y="149" width="40" height="1"/></svg>${m.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { month: 'short', timeZone: 'UTC' })}</div>`).join('')}</div>
<div class="cols"><section><h2>${T('किससे पैसा लेना है', 'Who owes money')}</h2>${table([[T('किसान', 'Farmer')], [T('समय निकल गया', 'Overdue'), 1], [T('बाकी', 'Owes'), 1]], owe.slice(0, 8).map((f) => `<tr><td><button class="link" data-farmer="${esc(f.id)}">${esc(f.name)}</button><br>${esc(f.village)}</td><td class="n due">${f.overdue ? rupees(f.overdue) : ''}</td><td class="n">${rupees(f.balance)}</td></tr>`), T('किसी पर उधार बाकी नहीं', 'Nobody owes anything'))}</section>
<section><h2>${T('पहले यह माल निकालें', 'Stock to move first')}</h2>${table([[T('सामान', 'Product')], [T('पैक', 'Packs'), 1], [T('एक्सपायरी', 'Expiry'), 1]], soon.slice(0, 8).map((l) => `<tr><td>${esc(l.product)} ${sizeText(l.packSize, l.unit)}<br>${esc(l.batch)}</td><td class="n">${l.left}</td><td class="n">${expiry(l)}</td></tr>`), T('90 दिन में कुछ एक्सपायर नहीं होगा', 'Nothing expires in 90 days'))}</section></div>` };
  },
  udhaar() {
    if (farmer) return VIEWS.khata();
    const rows = people().filter((f) => has(f.name, f.village, f.phone) && (!late || f.overdue > 0)).sort((a, b) => b.balance - a.balance);
    return { title: T('उधार', 'Udhaar'), tools: search(T('किसान, गांव या मोबाइल', 'Farmer, village or mobile')) + `<button class="btn ${late ? 'main' : ''}" data-do="late" aria-pressed="${late}">${T('सिर्फ समय निकल गया', 'Overdue only')}</button>`,
      html: table([[T('किसान', 'Farmer')], [T('गांव', 'Village')], [T('मोबाइल', 'Mobile')], [T('कब तक', 'Due')], [T('समय निकल गया', 'Overdue'), 1], [T('बाकी', 'Owes'), 1]], rows.map((f) => `<tr><td><button class="link" data-farmer="${esc(f.id)}">${esc(f.name)}</button></td><td>${esc(f.village)}</td><td>${esc(f.phone)}</td><td>${f.next === null ? '' : date(f.next)}</td><td class="n due">${f.overdue ? rupees(f.overdue) : ''}</td><td class="n">${f.balance < 0 ? T('एडवांस ', 'Advance ') + rupees(-f.balance) : rupees(f.balance)}</td></tr>`), T('कोई किसान नहीं मिला', 'No farmer found')),
      csv: [[T('किसान', 'Farmer'), T('गांव', 'Village'), T('मोबाइल', 'Mobile'), T('कब तक', 'Due'), T('समय निकल गया', 'Overdue'), T('बाकी', 'Owes')], ...rows.map((f) => [f.name, f.village, f.phone, f.next === null ? '' : iso(f.next), f.overdue / 100, f.balance / 100])] };
  },
  khata() {
    const f = people().find((x) => x.id === farmer); let sum = 0;
    const lines = live(book.data.khata).filter((k) => k.farmerId === farmer).sort((a, b) => a.day - b.day || a.createdAt - b.createdAt).map((k) => ({ ...k, sum: (sum += k.type === 'CREDIT' ? k.amountPaise : -k.amountPaise) }));
    return { title: esc(f.name), sub: [f.village, f.phone].filter(Boolean).map(esc).join(' · '), name: f.name, tools: `<button class="btn" data-do="back">← ${T('सब किसान', 'All farmers')}</button>`,
      html: `<div class="figs"><div><span>${f.balance < 0 ? T('एडवांस', 'Advance') : T('बाकी', 'Owes')}</span><b>${rupees(Math.abs(f.balance))}</b></div><div><span>${T('समय निकल गया', 'Overdue')}</span><b class="due">${rupees(f.overdue)}</b></div></div>` + table([[T('तारीख', 'Date')], [T('विवरण', 'Details')], [T('कब तक', 'Due')], [T('उधार', 'Udhaar'), 1], [T('पैसा मिला', 'Received'), 1], [T('बाकी', 'Balance'), 1]], lines.map((k) => `<tr><td>${date(k.day)}</td><td>${esc(k.note)}</td><td>${k.dueDay === undefined ? '' : date(k.dueDay)}</td><td class="n">${k.type === 'CREDIT' ? rupees(k.amountPaise) : ''}</td><td class="n">${k.type === 'PAYMENT' ? rupees(k.amountPaise) : ''}</td><td class="n">${rupees(k.sum)}</td></tr>`), T('अभी कोई एंट्री नहीं', 'No entries yet')),
      csv: [[T('तारीख', 'Date'), T('विवरण', 'Details'), T('कब तक', 'Due'), T('उधार', 'Udhaar'), T('पैसा मिला', 'Received'), T('बाकी', 'Balance')], ...lines.map((k) => [iso(k.day), k.note, k.dueDay === undefined ? '' : iso(k.dueDay), k.type === 'CREDIT' ? k.amountPaise / 100 : '', k.type === 'PAYMENT' ? k.amountPaise / 100 : '', k.sum / 100])] };
  },
  stock() {
    const rows = stockLots(live(book.data.moves)).filter((l) => has(l.product, l.technical, l.batch, l.manufacturer) && (!kind || l.category === kind)).sort((a, b) => a.product.localeCompare(b.product) || (a.expiryDay ?? 1e9) - (b.expiryDay ?? 1e9));
    return { title: T('स्टॉक', 'Stock'), tools: search(T('सामान या बैच', 'Product or batch')) + select('kind', T('किस्म', 'Type'), CAT()),
      html: table([[T('सामान', 'Product')], [T('टेक्निकल नाम', 'Technical name')], [T('बैच', 'Batch')], [T('एक्सपायरी', 'Expiry')], [T('पैक', 'Packs'), 1], [T('कुल मात्रा', 'Total quantity'), 1]], rows.map((l) => `<tr><td>${esc(l.product)} ${sizeText(l.packSize, l.unit)}</td><td>${esc(l.technical)}</td><td>${esc(l.batch)}</td><td>${expiry(l)}</td><td class="n">${l.left}</td><td class="n">${sizeText(l.left * l.packSize, l.unit)}</td></tr>`), T('कोई माल नहीं मिला', 'No stock found')),
      csv: [[T('सामान', 'Product'), T('पैक साइज़', 'Pack size'), T('किस्म', 'Type'), T('टेक्निकल नाम', 'Technical name'), T('बैच', 'Batch'), T('एक्सपायरी', 'Expiry'), T('पैक', 'Packs')], ...rows.map((l) => [l.product, sizeText(l.packSize, l.unit), CAT()[l.category], l.technical, l.batch, l.expiryDay === undefined ? '' : iso(l.expiryDay), l.left])] };
  },
  bills() {
    const a = from ? Date.parse(from) / 864e5 : 0, z = to ? Date.parse(to) / 864e5 : Infinity;
    const rows = bills().filter((b) => b.day >= a && b.day <= z && (!kind || b.kind === kind) && has(b.counterparty, b.address, b.billNo, items(b))), good = rows.filter((b) => !b.cancelled);
    const sum = (k) => rupees(good.filter((b) => b.kind === k).reduce((s, b) => s + b.total, 0));
    return { title: T('बिल', 'Bills'), sub: `${T('बिक्री', 'Sales')} ${sum('SALE')} · ${T('खरीद', 'Purchases')} ${sum('PURCHASE')}`, tools: search(T('नाम, सामान या बिल नंबर', 'Name, product or bill no.')) + select('kind', T('बिल', 'Bill'), KIND()) + `<label>${T('कब से', 'From')}<input id="from" type="date" value="${from}"></label><label>${T('कब तक', 'To')}<input id="to" type="date" value="${to}"></label>`,
      html: table([[T('तारीख', 'Date')], [T('बिल', 'Bill')], [T('नाम', 'Name')], [T('सामान', 'Items')], [T('उधार', 'Udhaar'), 1], [T('कुल', 'Total'), 1]], rows.slice(0, 500).map((b) => `<tr class="${b.cancelled ? 'off' : ''}"><td>${date(b.day)}</td><td><span class="tag">${b.cancelled ? T('रद्द', 'Cancelled') : KIND()[b.kind]}</span> ${esc(b.billNo)}${b.photo ? ` <button class="link" data-photo="${esc(b.photo)}">${T('फोटो', 'Photo')}</button>` : ''}</td><td>${esc(b.counterparty)}</td><td>${esc(items(b))}</td><td class="n">${b.udhaar > 0 ? rupees(b.udhaar) : ''}</td><td class="n">${b.total ? rupees(b.total) : ''}</td></tr>`), T('कोई बिल नहीं मिला', 'No bills found')) + (rows.length > 500 ? `<p class="empty">${T(`${rows.length} में से पहले 500 दिख रहे हैं। Excel फ़ाइल में सब हैं।`, `Showing the first 500 of ${rows.length}. The Excel file has all of them.`)}</p>` : ''),
      csv: [[T('तारीख', 'Date'), T('बिल', 'Bill'), T('बिल नंबर', 'Bill no.'), T('नाम', 'Name'), T('गांव', 'Village'), T('सामान', 'Product'), T('बैच', 'Batch'), T('पैक', 'Packs'), T('रेट', 'Rate'), T('कुल', 'Total'), T('रद्द', 'Cancelled')], ...rows.flatMap((b) => b.rows.map((m) => [iso(m.day), KIND()[m.kind], m.billNo, m.counterparty, m.address, `${m.product} ${sizeText(m.packSize, m.unit)}`, m.batch, m.packs, m.ratePaise / 100, m.ratePaise * m.packs / 100, m.cancelled ? T('हां', 'Yes') : '']))] };
  },
};
const expiry = (l) => l.expiryDay === undefined ? '' : `<span class="tag ${l.expiryDay < today ? 'old' : l.expiryDay <= today + 90 ? 'soon' : ''}">${month(l.expiryDay)}${l.expiryDay < today ? ' ' + T('एक्सपायर', 'expired') : ''}</span>`;
const select = (id, label, options) => `<label>${label}<select id="${id}"><option value="">${T('सब', 'All')}</option>${Object.entries(options).map(([k, v]) => `<option value="${k}" ${kind === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;

function draw() {
  document.documentElement.lang = hi ? 'hi' : 'en';
  document.title = T('कृषि किताब: कंप्यूटर पर हिसाब', 'Krishi Kitab: accounts on a computer');
  const brand = `<div class="brand"><img src="../icon.svg" alt="">${T('कृषि किताब', 'Krishi Kitab')}</div>`, lang = `<button class="btn" data-do="lang">${T('English', 'हिंदी')}</button>`;
  if (!book) {
    app.innerHTML = `<div class="start"><div>${brand}<h1>${T('दुकान का हिसाब, बड़ी स्क्रीन पर', 'Your shop’s accounts on a big screen')}</h1><p>${T('उधार, स्टॉक और बिल कंप्यूटर पर देखें, प्रिंट करें या Excel में निकालें।', 'See udhaar, stock and bills on a computer, print them or save them for Excel.')}</p><ol><li>${T('ऐप में "मेरी दुकान" खोलें और "बैकअप लें" दबाएं।', 'In the app, open "My shop" and press "Save backup".')}</li><li>${T('वह .zip फ़ाइल USB केबल से कंप्यूटर पर लाएं।', 'Copy that .zip file to this computer with a USB cable.')}</li><li>${T('यहां वही फ़ाइल चुनें।', 'Choose that file here.')}</li></ol><p>${T('यहां सिर्फ देख सकते हैं। नई बिक्री फोन के ऐप में ही लिखें।', 'You can only view here. Enter new sales in the phone app.')}</p><p>${lang}</p></div>
<div class="pick"><label class="drop">${T('बैकअप फ़ाइल चुनें', 'Choose the backup file')}<small>${T('या फ़ाइल यहां लाकर छोड़ें', 'or drop the file here')}</small><input id="file" type="file" accept=".zip,application/zip"></label>${fail ? `<div class="bad" role="alert">${fail}</div>` : ''}<button class="btn" data-do="sample">${T('नमूना दुकान देखें', 'See the sample shop')}</button><p>${T('फ़ाइल इसी कंप्यूटर पर खुलती है। यह पेज उसे कहीं नहीं भेजता, और पेज बंद करते ही सब हट जाता है।', 'The file opens on this computer. This page does not send it anywhere, and it is gone when you close the page.')}</p></div></div>`;
    return;
  }
  const v = VIEWS[tab](), s = book.data.shop, old = today - book.made;
  app.innerHTML = `<div class="shell"><aside>${brand}${[['home', T('होम', 'Home')], ['udhaar', T('उधार', 'Udhaar')], ['stock', T('स्टॉक', 'Stock')], ['bills', T('बिल', 'Bills')]].map(([k, n]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${n}</button>`).join('')}<button class="push" data-do="lang">${T('English', 'हिंदी')}</button><button data-do="close">${T('फ़ाइल बंद करें', 'Close the file')}</button></aside>
<main><div class="only">${esc(s.shop)}${s.town ? ', ' + esc(s.town) : ''} · ${T(`${date(book.made)} के बैकअप से`, `From the backup of ${date(book.made)}`)}</div><div class="top"><div><h1>${v.title}</h1><p>${v.sub ?? esc(s.shop)}</p></div></div>
${book.sample ? `<p class="note">${T('यह नमूना दुकान है, असली हिसाब नहीं।', 'This is a sample shop, not real accounts.')}</p>` : `<p class="note">${T(`यह हिसाब ${date(book.made)} के बैकअप का है।`, `These accounts are from the backup of ${date(book.made)}.`)} ${old > 0 ? T('उसके बाद की बिक्री इसमें नहीं है। नया देखने के लिए नया बैकअप खोलें।', 'Later sales are not in it. Open a new backup to see them.') : ''}</p>`}
${v.csv ? `<div class="tools">${v.tools ?? ''}${out()}</div>` : ''}<div id="view">${v.html}</div></main></div>`;
}
// Typing in a filter must not lose the cursor, so only the result is redrawn.
function refresh() { const v = VIEWS[tab](); document.getElementById('view').innerHTML = v.html; if (v.sub) document.querySelector('.top p').textContent = v.sub; }

document.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.tab) { tab = d.tab; farmer = null; find = kind = from = to = ''; late = false; draw(); scrollTo(0, 0); }
  if (d.farmer) { tab = 'udhaar'; farmer = d.farmer; draw(); scrollTo(0, 0); }
  if (d.photo) { const blob = await book.photo(d.photo); const img = dialog.querySelector('img'); if (!blob) { b.textContent = T('फोटो नहीं मिली', 'Photo missing'); return; } URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob); dialog.showModal(); }
  if (d.do === 'lang') { hi = !hi; fail = ''; draw(); }
  if (d.do === 'late') { late = !late; draw(); }
  if (d.do === 'back') { farmer = null; draw(); }
  if (d.do === 'close') { book = null; dialog.querySelector('img').removeAttribute('src'); draw(); }
  if (d.do === 'print') print();
  if (d.do === 'sample') { book = { data: sampleBackup(today), photo: async () => null, made: today, sample: true }; tab = 'home'; farmer = null; draw(); }
  if (d.do === 'csv') { const v = VIEWS[tab](), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv(v.csv)], { type: 'text/csv' })); a.download = `${v.name ?? tab}-${iso(today)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
});
document.addEventListener('input', (e) => {
  const { id, value } = e.target;
  if (id === 'find') find = value; else if (id === 'kind') kind = value; else if (id === 'from') from = value; else if (id === 'to') to = value; else return;
  refresh();
});
document.addEventListener('change', (e) => { if (e.target.id === 'file' && e.target.files[0]) open(e.target.files[0]); });
document.addEventListener('dragover', (e) => { e.preventDefault(); document.querySelector('.drop')?.classList.add('over'); });
document.addEventListener('dragleave', () => document.querySelector('.drop')?.classList.remove('over'));
document.addEventListener('drop', (e) => { e.preventDefault(); if (!book && e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });
draw();
