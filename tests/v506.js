// 5.06 : ouverture d'un PDF de la GED. La fenêtre s'ouvre tout de suite avec une barre de progression ; les premières pages
// s'affichent dès qu'elles arrivent ; le reste du fichier se charge en arrière-plan jusqu'à 100 % ; ensuite, sur ordinateur,
// le document peut être ouvert dans le lecteur du navigateur (recherche dans le texte). Toutes les lectures portent la clé.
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
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(0[6-9]|[1-9]\d)[a-z]?"/.test(noyau), 'version 5.06 ou suivante dans js/noyau.js');
  ok(/gDlg\(`<h2>\$\{esc\(f\.nom\)\}<\/h2><div id="gpvw">\$\{gPdfAttente\(\)\}<\/div>/.test(ged), 'la fenêtre s’ouvre avant la demande du lien');
  ok(/ctl\.remplir=async\(\)=>/.test(ged) && /ctl\.tout=async\(\)=>/.test(ged), 'lecture du reste du fichier en arrière-plan, puis fichier complet');

  const PJD = path.join(__dirname, 'node_modules/pdfjs-dist/');
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  await p.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@6\.5\.438\//, r => { const rel = r.request().url().split('pdfjs-dist@6.5.438/')[1].split('?')[0], f = path.join(PJD, rel);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, headers: { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : 'application/octet-stream', 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) });
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.route(/\/functions\/v1\/ged-r2/, async r => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
    let b = {}; try { b = JSON.parse(q.postData() || '{}') } catch (e) { }
    if (b.action === 'lien') { await pause(700); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ url: R2 + b.chemin + '?X-Amz-Signature=essai', entetes: CLE }) }) }
    return r.fulfill({ status: 200, headers: H, body: '{}' }) });
  const PDF = pdfEssai(40), T = PDF.length, plages = [];
  await p.route(R2 + '**', async r => { const q = r.request(), hd = q.headers();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const cle = hd['x-amz-server-side-encryption-customer-key'] === CLE['x-amz-server-side-encryption-customer-key'];
    if (!cle) return r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: 'InvalidRequest' });
    const m = /bytes=(\d+)-(\d+)/.exec(hd['range'] || ''); await pause(100);
    if (!m) return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/pdf' }, body: PDF });
    const a = +m[1], b = Math.min(T - 1, +m[2]); plages.push([a, b]);
    return r.fulfill({ status: 206, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-type': 'application/pdf', 'content-range': `bytes ${a}-${b}/${T}` }, body: PDF.subarray(a, b + 1) }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  await p.evaluate(T => { window.__o = gedOpen({ id: 'f1', stockage: 'r2', chemin: 'srv1/aaaaaaaa-0000-4000-8000-000000000009', taille: T, nom: 'rapport.pdf', mime: 'application/pdf', service_id: 'srv1' }).catch(e => { window.__e = String(e) }) }, T);
  await p.waitForTimeout(150);
  const t0 = await p.evaluate(() => { const b = document.querySelector('#dlg #gpv_p'), t = document.querySelector('#dlg #gpv_net'); return { barre: !!b, txt: t ? t.textContent : '' } });
  ok(t0.barre && /Ouverture/.test(t0.txt), 'la fenêtre s’ouvre aussitôt avec la barre de progression, avant le lien (« ' + t0.txt + ' »)');

  // première page affichée alors que le fichier n'est pas encore entièrement lu
  let premiere = null;
  for (let i = 0; i < 150 && !premiere; i++) { await p.waitForTimeout(100);
    premiere = await p.evaluate(() => { const c = document.querySelector('#dlg .gpp[data-p="1"] canvas'), b = document.querySelector('#dlg #gpv_p'), t = document.querySelector('#dlg #gpv_net');
      return c ? { pc: b ? +b.value : -1, txt: t ? t.textContent : '', pages: document.querySelectorAll('#dlg .gpp').length } : null }) }
  ok(!!premiere && premiere.pages === 40, 'les 40 pages sont prêtes à l’écran et la page 1 est dessinée (' + JSON.stringify(premiere) + ')');
  ok(!!premiere && premiere.pc < 100 && /Ouverture… \d+ %/.test(premiere.txt), 'la page 1 s’affiche avant la fin du chargement, avec le pourcentage (' + (premiere && premiere.txt) + ')');

  // le reste du fichier se charge en arrière-plan jusqu'à 100 %
  let fin = null;
  for (let i = 0; i < 600 && !fin; i++) { await p.waitForTimeout(100);
    fin = await p.evaluate(() => { const t = document.querySelector('#dlg #gpv_net'), b = document.querySelector('#dlg #gpv_p'), n = document.querySelector('#dlg #gpv_nav');
      return t && /entièrement chargé/.test(t.textContent) ? { txt: t.textContent, pc: b ? +b.value : -1, nav: n ? !n.hidden : false } : null }) }
  ok(!!fin && fin.pc === 100, 'le fichier atteint 100 % en arrière-plan (« ' + (fin && fin.txt) + ' »)');
  ok(!!fin && fin.nav, 'sur ordinateur, « Lecteur du navigateur » est proposé à 100 %');
  const couvert = (() => { const s = plages.slice().sort((x, y) => x[0] - y[0]); let c = 0; for (const [a, b] of s) { if (a > c) return false; c = Math.max(c, b + 1) } return c >= T })();
  ok(couvert, 'tout le fichier a été lu par plages (' + plages.length + ' requêtes, toutes avec la clé)');

  await p.evaluate(() => document.querySelector('#dlg #gpv_nav').click());
  await p.waitForTimeout(800);
  const ifr = await p.evaluate(() => { const f = document.querySelector('#dlg iframe'); return f ? f.getAttribute('src') : '' });
  ok(/^blob:/.test(ifr), 'lecteur du navigateur : document reconstitué localement, jamais le lien R2 (' + ifr.slice(0, 12) + '…)');
  const e = await p.evaluate(() => window.__e || '');
  ok(!e && !erreurs(h).length, 'aucune erreur ' + e + ' ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
