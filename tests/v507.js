// 5.07 : GED plus rapide. (1) Rouvrir un document dans les 4 minutes ne redemande pas le lien au serveur ;
// (2) après une action (restaurer, corbeille, renommer…), la liste est redessinée aussitôt, sans attendre la relecture de l'espace ;
// (3) la connexion au stockage est préparée dès l'affichage de la GED.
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
  ok(/const APP_VER="[^"]*5\.(0[7-9]|[1-9]\d)[a-z]?"/.test(noyau), 'version 5.07 ou suivante dans js/noyau.js');
  ok(/const GLIENS=new Map\(\)/.test(ged) && /Date\.now\(\)-mL\.t<240000/.test(ged), 'liens de lecture gardés 4 minutes en mémoire seulement');
  ok(/update\(p\)\.eq\("id",id\)\.select\(GCOLS\)/.test(ged) && /return gAfterVite\(\)/.test(ged), 'la fiche modifiée est appliquée sur place, puis l’espace est relu en arrière-plan');

  const PJD = path.join(__dirname, 'node_modules/pdfjs-dist/');
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  await p.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@6\.5\.438\//, r => { const rel = r.request().url().split('pdfjs-dist@6.5.438/')[1].split('?')[0], f = path.join(PJD, rel);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, headers: { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : 'application/octet-stream', 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) });
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  let liens = 0;
  await p.route(/\/functions\/v1\/ged-r2/, async r => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
    let b = {}; try { b = JSON.parse(q.postData() || '{}') } catch (e) { }
    if (b.action === 'lien') { liens++; await pause(700); return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ url: R2 + b.chemin + '?X-Amz-Signature=essai', entetes: CLE }) }) }
    return r.fulfill({ status: 200, headers: H, body: '{}' }) });
  const PDF = pdfEssai(6), T = PDF.length;
  await p.route(R2 + '**', async r => { const q = r.request(), hd = q.headers();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (hd['x-amz-server-side-encryption-customer-key'] !== CLE['x-amz-server-side-encryption-customer-key']) return r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: 'InvalidRequest' });
    const m = /bytes=(\d+)-(\d+)/.exec(hd['range'] || '');
    if (!m) return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/pdf' }, body: PDF });
    const a = +m[1], b = Math.min(T - 1, +m[2]);
    return r.fulfill({ status: 206, headers: { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range', 'content-type': 'application/pdf', 'content-range': `bytes ${a}-${b}/${T}` }, body: PDF.subarray(a, b + 1) }) });
  // espace de la GED : relecture volontairement lente (2 s) pour vérifier que l'affichage n'attend pas ; mise à jour : ligne renvoyée
  const FICH = { id: 'f7', service_id: 'sv0', dossier: null, nom: 'note-essai.pdf', mime: 'application/pdf', taille: 1000, sha256: 'a', chemin: 'sv0/aaaaaaaa-0000-4000-8000-000000000007', version: 1, lignee: 'f7', courant: true, description: '', annee: 2024, cat: '', confidentiel: false, statut: 'corbeille', gel: false, cree_par: 'x', cree_nom: 'Essai', cree_le: '2026-12-01T10:00:00Z', modifie_le: null, modifie_nom: null, stockage: 'r2', ancien_format: false, sha_verifie: true };
  let patchs = 0, relus = 0;
  await p.route(/\/rest\/v1\/ged_fichiers/, async r => { const q = r.request(), J = { 'content-type': 'application/json', 'content-range': '0-0/1', 'access-control-allow-origin': '*' };
    if (q.method() === 'PATCH') { patchs++; let b = {}; try { b = JSON.parse(q.postData() || '{}') } catch (e) { } return r.fulfill({ status: 200, headers: J, body: JSON.stringify([Object.assign({}, FICH, b)]) }) }
    if (q.method() === 'GET') { relus++; await pause(2000); return r.fulfill({ status: 200, headers: J, body: JSON.stringify([Object.assign({}, FICH, { statut: 'actif' })]) }) }
    return r.continue() });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  // (3) préconnexion au stockage à l'affichage de la GED
  await p.evaluate(() => { tab = 'ged'; render() }); await p.waitForTimeout(400);
  const pre = await p.evaluate(() => !!document.querySelector('link[rel="preconnect"][href*="r2.cloudflarestorage.com"]'));
  ok(pre, 'connexion au stockage préparée dès l’affichage de la GED');

  // (1) deux ouvertures du même document : un seul lien demandé, la seconde ouverture n'attend pas le serveur
  const F = { id: 'f1', stockage: 'r2', chemin: 'sv0/aaaaaaaa-0000-4000-8000-000000000009', taille: T, nom: 'rapport.pdf', mime: 'application/pdf', service_id: 'sv0' };
  const ouvrir = async () => { const t0 = Date.now(); await p.evaluate(F => { gedOpen(F).catch(e => { window.__e = String(e) }) }, F);
    for (let i = 0; i < 200; i++) { await p.waitForTimeout(50); if (await p.evaluate(() => !!document.querySelector('#dlg .gpp[data-p="1"] canvas'))) return Date.now() - t0 } return -1 };
  const d1 = await ouvrir(); await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close() }); await p.waitForTimeout(300);
  const d2 = await ouvrir(); await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close() });
  ok(liens === 1, 'un seul lien demandé pour deux ouvertures du même document (' + liens + ')');
  ok(d1 > 0 && d2 > 0 && d2 < d1 - 400, 'seconde ouverture plus rapide : 1re page en ' + d2 + ' ms au lieu de ' + d1 + ' ms');

  // (2) action sur un document : affichage immédiat, relecture en arrière-plan
  await p.evaluate(F => { G.srv = 'sv0'; G.cache['sv0'] = { D: [], F: [F], t: Date.now() }; gUse(); G.vue = 'corbeille'; G.view = 'docs'; render() }, FICH);
  await p.waitForTimeout(200);
  const t0 = Date.now(); await p.evaluate(() => { window.__act = gedAct('restore', 'f7') });
  let vu = -1; for (let i = 0; i < 40 && vu < 0; i++) { await p.waitForTimeout(25); if (await p.evaluate(() => { const f = G.F.find(x => x.id === 'f7'); return !!f && f.statut === 'actif' })) vu = Date.now() - t0 }
  ok(patchs === 1 && vu >= 0 && vu < 900, 'document restauré affiché en ' + vu + ' ms, sans attendre la relecture de 2 s');
  await p.waitForTimeout(2800);
  ok(relus >= 1, 'espace relu ensuite en arrière-plan (' + relus + ')');
  const e = await p.evaluate(() => window.__e || '');
  ok(!e && !erreurs(h).length, 'aucune erreur ' + e + ' ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
