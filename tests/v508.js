// 5.08 : lecteur PDF préparé à l'avance. Le moteur de lecture (pdf.js et son « worker » de 1,3 Mo) est chargé en arrière-plan
// dès l'affichage de la GED, puis partagé par toutes les ouvertures de la session (plus de nouveau moteur à chaque document).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const R2 = 'https://f92edec61ff92d382d5b06cca034e830.r2.cloudflarestorage.com/archives-ged/';
const CLE = { 'x-amz-server-side-encryption-customer-algorithm': 'AES256', 'x-amz-server-side-encryption-customer-key': 'Q0xFLUQtRVNTQUktTkUtUEFTLVVUSUxJU0VSLTMyb2N0ZXQ=', 'x-amz-server-side-encryption-customer-key-md5': 'bWQ1LWQtZXNzYWktMTZvYw==' };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const pause = ms => new Promise(r => setTimeout(r, ms));

// PDF d'essai : 40 pages, chacune avec un texte et un flux de remplissage de 300 Ko (≈ 12 Mo au total, comme un document numérisé), table xref classique
function pdfEssai(n) {
  const objs = [], add = s => { objs.push(Buffer.isBuffer(s) ? s : Buffer.from(s, 'latin1')); return objs.length };
  const cat = add(''), pages = add(''), font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const kids = [];
  for (let i = 1; i <= n; i++) {
    const txt = `BT /F1 36 Tf 72 700 Td (Page ${i}) Tj ET\n% ` + 'x'.repeat(300000) + '\n';
    const c = add(`<< /Length ${Buffer.byteLength(txt, 'latin1')} >>\nstream\n${txt}endstream`);
    kids.push(add(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${c} 0 R >>`));
  }
  objs[cat - 1] = Buffer.from(`<< /Type /Catalog /Pages ${pages} 0 R >>`, 'latin1');
  objs[pages - 1] = Buffer.from(`<< /Type /Pages /Count ${n} /Kids [${kids.map(k => k + ' 0 R').join(' ')}] >>`, 'latin1');
  const parts = [Buffer.from('%PDF-1.4\n', 'latin1')]; const off = []; let pos = parts[0].length;
  objs.forEach((o, i) => { const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`, 'latin1'), o, Buffer.from('\nendobj\n', 'latin1')]); off.push(pos); parts.push(b); pos += b.length });
  const x = ['xref', `0 ${objs.length + 1}`, '0000000000 65535 f '].concat(off.map(o => String(o).padStart(10, '0') + ' 00000 n ')).join('\n') + '\n';
  parts.push(Buffer.from(x + `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${pos}\n%%EOF\n`, 'latin1'));
  return Buffer.concat(parts);
}



(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), arch = fs.readFileSync(path.join(root, 'js/archives.js'), 'utf8'), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(0[8-9]|[1-9]\d)[a-z]?"/.test(noyau), 'version 5.08 ou suivante dans js/noyau.js');
  const nGet = (ged.match(/getDocument\(\{/g) || []).length + (arch.match(/getDocument\(\{/g) || []).length, nW = (ged.match(/worker:gPdfWk\(L\)/g) || []).length + (arch.match(/worker:gPdfWk\(L\)/g) || []).length;
  ok(nGet > 0 && nGet === nW, 'toutes les ouvertures de PDF utilisent le moteur partagé (' + nW + ' / ' + nGet + ')');

  const PJD = path.join(__dirname, 'node_modules/pdfjs-dist/');
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  await p.addInitScript(() => { const W = window.Worker; window.__nw = 0; window.Worker = function (u, o) { window.__nw++; return new W(u, o) }; window.Worker.prototype = W.prototype });
  await p.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@6\.5\.438\//, r => { const rel = r.request().url().split('pdfjs-dist@6.5.438/')[1].split('?')[0], f = path.join(PJD, rel);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, headers: { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : 'application/octet-stream', 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) });
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.route(/\/functions\/v1\/ged-r2/, async r => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
    let b = {}; try { b = JSON.parse(q.postData() || '{}') } catch (e) { }
    if (b.action === 'lien') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ url: R2 + b.chemin + '?X-Amz-Signature=essai', entetes: CLE }) });
    return r.fulfill({ status: 200, headers: H, body: '{}' }) });
  const PDF = pdfEssai(4), T = PDF.length;
  await p.route(R2 + '**', async r => { const q = r.request(), hd = q.headers();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (hd['x-amz-server-side-encryption-customer-key'] !== CLE['x-amz-server-side-encryption-customer-key']) return r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: 'InvalidRequest' });
    const m = /bytes=(\d+)-(\d+)/.exec(hd['range'] || '');
    if (!m) return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/pdf' }, body: PDF });
    const a = +m[1], b = Math.min(T - 1, +m[2]);
    return r.fulfill({ status: 206, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-type': 'application/pdf', 'content-range': `bytes ${a}-${b}/${T}` }, body: PDF.subarray(a, b + 1) }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  const avant = await p.evaluate(() => ({ lib: !!window.pdfjsLib, w: window.__nw }));
  ok(!avant.lib && avant.w === 0, 'rien n’est chargé tant que la GED n’est pas affichée');
  await p.evaluate(() => { tab = 'ged'; render() });
  let pret = false; for (let i = 0; i < 100 && !pret; i++) { await p.waitForTimeout(100); pret = await p.evaluate(() => !!window.pdfjsLib && window.__nw === 1) }
  ok(pret, 'lecteur PDF et moteur préparés en arrière-plan dès l’affichage de la GED');

  const ouvrir = async n => { const t0 = Date.now(); await p.evaluate(([n, T]) => { gedOpen({ id: 'f' + n, stockage: 'r2', chemin: 'sv0/aaaaaaaa-0000-4000-8000-00000000000' + n, taille: T, nom: 'doc' + n + '.pdf', mime: 'application/pdf', service_id: 'sv0' }).catch(e => { window.__e = String(e) }) }, [n, T]);
    for (let i = 0; i < 200; i++) { await p.waitForTimeout(40); if (await p.evaluate(() => !!document.querySelector('#dlg .gpp[data-p="1"] canvas'))) { const d = Date.now() - t0; await p.evaluate(() => document.getElementById('dlg').close()); await p.waitForTimeout(200); return d } } return -1 };
  const d = [await ouvrir(1), await ouvrir(2), await ouvrir(3)];
  const nw = await p.evaluate(() => window.__nw);
  ok(d.every(x => x > 0), 'trois documents différents ouverts (1re page en ' + d.join(', ') + ' ms)');
  ok(nw === 1, 'un seul moteur pour les trois ouvertures (' + nw + ')');
  const e = await p.evaluate(() => window.__e || '');
  ok(!e && !erreurs(h).length, 'aucune erreur ' + e + ' ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
