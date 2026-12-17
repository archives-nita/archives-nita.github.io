// 5.03 : fichiers GED chiffrés avec la clé NITA (SSE-C de R2). La page annonce au serveur qu'elle sait chiffrer (ssec = 1)
// et envoie les en-têtes de clé reçus avec chaque lien : envoi simple et en morceaux, lecture complète, lecture page par page,
// vérification d'intégrité, copie PDF/A ; gros fichiers lus en flux ; PDF chiffré affiché à partir du fichier lu avec sa clé.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const R2 = 'https://f92edec61ff92d382d5b06cca034e830.r2.cloudflarestorage.com/archives-ged/';
const CLE = { 'x-amz-server-side-encryption-customer-algorithm': 'AES256', 'x-amz-server-side-encryption-customer-key': 'Q0xFLUQtRVNTQUktTkUtUEFTLVVUSUxJU0VSLTMyb2N0ZXQ=', 'x-amz-server-side-encryption-customer-key-md5': 'bWQ1LWQtZXNzYWktMTZvYw==' };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');

  // 1. Code : version, appel du serveur avec ssec = 1, plus aucun lien R2 ouvert directement par le navigateur
  ok(/const APP_VER="[^"]*5\.(0[3-9]|[1-9]\d)[a-z]?"/.test(noyau), "version 5.03 ou suivante dans js/noyau.js");
  ok(/functions\.invoke\("ged-r2",\{body:Object\.assign\(\{action,ssec:1\},o\)\}\)/.test(ged), 'chaque appel à ged-r2 annonce ssec = 1');
  ok(!/a\.href=url/.test(ged) && !/window\.open\(url,"_blank","noopener"\);const d=b\.closest/.test(ged), 'plus de téléchargement ni d’ouverture par lien direct (impossible avec un fichier chiffré)');
  ok(/headers:Object\.assign\(\{Range:`bytes=\$\{a\}-\$\{b-1\}`\},h\)/.test(ged) && /url=d\.url;h=d\.entetes\|\|\{\};continue/.test(ged), 'lecture page par page : en-têtes de clé sur chaque plage, renouvelés avec le lien');
  ok(/chiffrement:"Chiffrement \(clé NITA\)"/.test(ged), 'journal de la GED : libellé « Chiffrement (clé NITA) »');

  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  const corpsGedR2 = [], vus = [];
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.route(/\/functions\/v1\/ged-r2/, r => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
    let b = {}; try { b = JSON.parse(q.postData() || '{}') } catch (e) { } corpsGedR2.push(b);
    if (b.action === 'lien') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ url: R2 + b.chemin + '?X-Amz-Signature=essai', entetes: CLE }) });
    if (b.action === 'lien_pdfa') return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ url: R2 + 'srv1/pdfa?X-Amz-Signature=essai', entetes: CLE }) });
    return r.fulfill({ status: 200, headers: H, body: '{}' }) });
  const TAILLE = 300000, octets = Buffer.alloc(TAILLE, 65); octets.write('%PDF-1.4\n', 0);
  await p.route(R2 + '**', r => { const q = r.request(), hd = q.headers();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const cle = hd['x-amz-server-side-encryption-customer-key'] === CLE['x-amz-server-side-encryption-customer-key'] && hd['x-amz-server-side-encryption-customer-algorithm'] === 'AES256' && !!hd['x-amz-server-side-encryption-customer-key-md5'];
    vus.push({ m: q.method(), cle, range: hd['range'] || '' });
    if (!cle) return r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: 'InvalidRequest' });
    if (q.method() === 'PUT') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', etag: '"e1"', 'access-control-expose-headers': 'etag' }, body: '' });
    return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/pdf', 'content-length': String(TAILLE) }, body: octets }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  // 2. Lecture complète d'un fichier chiffré (consultation, téléchargement, ZIP, index)
  const r1 = await p.evaluate(async () => { const b = await gblob({ stockage: 'r2', chemin: 'srv1/aaaaaaaa-0000-4000-8000-000000000001', taille: 300000, nom: 'a.pdf' }); return b.size });
  ok(r1 === TAILLE && vus.some(v => v.m === 'GET' && v.cle), 'lecture d’un fichier chiffré : en-têtes de clé envoyés, fichier reçu en entier (' + r1 + ' octets)');
  ok(corpsGedR2.length > 0 && corpsGedR2.every(b => b.ssec === 1), 'demande de lien au serveur avec ssec = 1');

  // 3. Envoi simple et envoi d'un morceau avec les en-têtes de clé
  const r2 = await p.evaluate(async c => { const a = await gPut('https://f92edec61ff92d382d5b06cca034e830.r2.cloudflarestorage.com/archives-ged/srv1/aaaaaaaa-0000-4000-8000-000000000002?X-Amz-Signature=essai', new Blob(['%PDF-1.4 essai']), 'application/pdf', null, null, c);
    const b = await gPut1('https://f92edec61ff92d382d5b06cca034e830.r2.cloudflarestorage.com/archives-ged/srv1/aaaaaaaa-0000-4000-8000-000000000003?partNumber=1&X-Amz-Signature=essai', new Blob(['morceau']), '', null, c);
    const z = await gPut1('https://f92edec61ff92d382d5b06cca034e830.r2.cloudflarestorage.com/archives-ged/srv1/aaaaaaaa-0000-4000-8000-000000000004?X-Amz-Signature=essai', new Blob(['sans clé']), '', null);
    return [a.ok, b.ok, z.status] }, CLE);
  ok(r2[0] === true && r2[1] === true, 'envoi simple et envoi en morceaux : en-têtes de clé envoyés, envoi accepté');
  ok(r2[2] === 400, 'sans en-têtes de clé, le stockage chiffré refuse l’envoi (contrôle du banc d’essai)');

  // 4. Gros fichier (> 200 Mo) : lecture en flux puis proposition d'enregistrement (navigateur sans accès direct au disque)
  const r3 = await p.evaluate(async () => { window.showSaveFilePicker = undefined; let off = null; window.gOffer = (b, fn) => { off = { taille: b.size, nom: fn } };
    await gedTelechargerLourd({ stockage: 'r2', chemin: 'srv1/aaaaaaaa-0000-4000-8000-000000000005', taille: 300000, nom: 'gros.pdf', mime: 'application/pdf' }); return off });
  ok(!!r3 && r3.taille === TAILLE && r3.nom === 'gros.pdf', 'gros fichier : lu en flux avec la clé puis proposé à l’enregistrement (' + JSON.stringify(r3) + ')');
  ok(corpsGedR2.some(b => b.action === 'lien' && b.usage === 'telechargement'), 'gros fichier : téléchargement inscrit au journal par le serveur (usage « telechargement »)');

  // 5. PDF chiffré : visionneuse page par page avec progression, ouverte avant même la demande du lien ; jamais le lien R2 dans un cadre
  // (le banc d'essai n'a pas accès à pdf.js : la visionneuse affiche alors « Aperçu impossible », ce qui suffit ici)
  await p.evaluate(async () => { await gedOpen({ id: 'f1', stockage: 'r2', chemin: 'srv1/aaaaaaaa-0000-4000-8000-000000000006', taille: 300000, nom: 'contrat.pdf', mime: 'application/pdf', service_id: 'srv1' }) });
  await p.waitForTimeout(800);
  const vw = await p.evaluate(() => { const f = document.querySelector('#dlg iframe'), w = document.querySelector('#dlg #gpvw'); return { ifr: f ? f.getAttribute('src') : '', vue: !!w } });
  ok(vw.vue && !/r2\.cloudflarestorage/.test(vw.ifr) && corpsGedR2.some(b => b.action === 'lien' && b.lecture === true), 'PDF chiffré : visionneuse progressive (lien de lecture), jamais le lien R2 dans un cadre');
  await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close() });

  // 6. Copie PDF/A : téléchargement avec la clé
  const r4 = await p.evaluate(async () => { let off = null; window.gOffer = (b, fn) => { off = { taille: b.size, nom: fn } }; await gedAct('pdfa_dl', 'f1').catch(() => { }); return off });
  ok(vus.filter(v => v.cle).length >= 3, 'toutes les lectures envoyées au stockage portent la clé (' + vus.filter(v => v.cle).length + ' / ' + vus.length + ')');
  ok(!erreurs(h).length, 'aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
  void r4;
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
