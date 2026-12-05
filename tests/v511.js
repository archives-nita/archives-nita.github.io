// 5.11 : (1) la liste de contrôle d'un emplacement s'ouvre à l'écran (aperçu, Imprimer, Partager) sans téléchargement ;
// (2) les documents officiels portent un QR code d'authenticité (code enregistré au serveur avec l'empreinte du PDF) ;
// (3) écran « Vérifier un document » sans connexion ; (4) numérisation au téléphone dans la GED (recadrage, un seul PDF) ;
// (5) registre des documents authentifiés dans Administration.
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
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(1[1-9]|[2-9]\d)[a-z]?"/.test(noyau), 'version 5.11 ou suivante dans js/noyau.js');
  const NM = path.join(__dirname, 'node_modules/'), J = { 'content-type': 'application/json', 'access-control-allow-origin': '*' };
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  let telechargements = 0; p.on('download', () => telechargements++);
  await p.route(/cdn\.jsdelivr\.net\/npm\/(pdfjs-dist@6\.5\.438|pdf-lib@1\.17\.1|qrcode-generator@1\.4\.4)\//, r => { const u = r.request().url().split('/npm/')[1].split('?')[0], i = u.indexOf('/'), pk = u.slice(0, i).replace(/@[\d.]+$/, ''), f = path.join(NM, pk, u.slice(i + 1));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, headers: { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : 'application/octet-stream', 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) });
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  const rpc = { res: [], fin: [], ver: [] };
  await p.route(/\/rest\/v1\/rpc\/authentifier_reserver/, r => { rpc.res.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: 200, headers: J, body: '"K7QM-4XWA-9TRB-2ZPH"' }) });
  await p.route(/\/rest\/v1\/rpc\/authentifier_finaliser/, r => { rpc.fin.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: 200, headers: J, body: 'true' }) });
  await p.route(/\/rest\/v1\/rpc\/verifier_document/, r => { rpc.ver.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: 200, headers: J, body: JSON.stringify({ trouve: true, code: 'K7QM-4XWA-9TRB-2ZPH', type: 'Bon de sortie', titre: 'BON DE SORTIE DE DOCUMENTS', ref: 'BS-2026-001', resume: { Demandeur: 'Essai' }, emis_le: '05/12/2026 à 10:00', emis_par: 'Service Archivage', pages: 1, complet: true, revoque: false, fichier_identique: null }) }) });
  await p.route(/\/rest\/v1\/rpc\/authentifications_liste/, r => r.fulfill({ status: 200, headers: J, body: JSON.stringify([{ code: 'K7QM-4XWA-9TRB-2ZPH', type: 'Bon de sortie', titre: 'BON DE SORTIE DE DOCUMENTS', ref: 'BS-2026-001', emis_le: '05/12/2026 10:00', emis_par: 'Essai', complet: true, revoque: false, nb_verif: 2 }]) }));

  // (3) vérification publique depuis le QR code (avant l'application)
  await p.goto(h.origin + '/?verifier=K7QM-4XWA-9TRB-2ZPH');
  let vu = false; for (let i = 0; i < 60 && !vu; i++) { await p.waitForTimeout(150); vu = await p.evaluate(() => /Document authentique/.test((document.getElementById('sbauth') || {}).textContent || '')) }
  ok(vu && rpc.ver.length >= 1 && rpc.ver[0].p_code === 'K7QM-4XWA-9TRB-2ZPH', 'QR scanné : écran « Vérifier un document » et résultat « Document authentique »');
  await p.evaluate(() => document.getElementById('vf_app').click());
  await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  ok(!/verifier=/.test(await p.evaluate(() => location.search)) && await p.evaluate(() => !!window.SBME && !!window.SBME()), '« Continuer vers l’application » ouvre l’application normalement');

  // (1) liste de contrôle d'un emplacement : aperçu à l'écran, pas de téléchargement
  await p.evaluate(() => { const d = docs[0]; d.empl = d.empl || 'Armoire 1'; window.__loc = d.empl; locPdf(d.empl) });
  let pages = 0; for (let i = 0; i < 80 && !pages; i++) { await p.waitForTimeout(100); pages = await p.evaluate(() => document.querySelectorAll('#voir_pg canvas').length) }
  const bt = await p.evaluate(() => ({ imp: !!document.querySelector('[data-a="voirprint"]'), par: !!document.querySelector('[data-a="voirshare"]') }));
  ok(pages >= 1 && bt.imp && bt.par && telechargements === 0, 'liste de l’emplacement ouverte à l’écran (' + pages + ' page) avec Imprimer et Partager, sans téléchargement');
  await p.evaluate(() => document.getElementById('dlg').close());

  // (2) document officiel avec QR code d'authenticité
  const a = await p.evaluate(async () => { const o = repOpts({ titre: 'Rapport d’essai', ref: 'R-ESSAI', meta: [['Période', 'Décembre 2026'], ['Contrôle effectué par', '………………']], sections: [{ titre: 'Section', head: ['A', 'B'], rows: [['1', '2'], ['3', '4']] }] });
    const b = await pdfAuth(o, 'Rapport'), t = new TextDecoder('latin1').decode(await b.arrayBuffer());
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer())), x => x.toString(16).padStart(2, '0')).join('');
    return { code: /Code : K7QM-4XWA-9TRB-2ZPH/.test(t), carres: (t.match(/ re f/g) || []).length, auth: /Authenticit/.test(t), sha, pages: o._pages } });
  ok(a.code && a.auth && a.carres > 200, 'PDF officiel avec QR code (' + a.carres + ' modules) et code d’authenticité imprimé');
  ok(rpc.res.length === 1 && rpc.res[0].p_type === 'Rapport' && rpc.res[0].p_resume && rpc.res[0].p_resume['Période'] === 'Décembre 2026' && !('Contrôle effectué par' in rpc.res[0].p_resume), 'code réservé au serveur avec un résumé (champs vides exclus)');
  ok(rpc.fin.length === 1 && rpc.fin[0].p_sha256 === a.sha && rpc.fin[0].p_pages === a.pages, 'empreinte SHA-256 du PDF final enregistrée (identique au fichier remis)');

  // (4) numérisation au téléphone dans la GED
  const sc = await p.evaluate(async () => {
    tab = 'ged'; G.ready = true; G.err = ''; G.esp = [{ service_id: 'sv0', actif: true }]; G.srv = 'sv0'; G.cache['sv0'] = { D: [], F: [], t: Date.now() }; gUse(); G.view = 'docs'; render();
    gedDepotDlg(null); const btn = !!document.querySelector('[data-g="scan-add"]'), cam = (document.getElementById('g_scan') || {}).getAttribute && document.getElementById('g_scan').getAttribute('capture');
    const mk = () => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#2a2a2a'; x.fillRect(0, 0, 800, 600); x.fillStyle = '#f4f4f0'; x.fillRect(160, 100, 480, 400); x.fillStyle = '#222'; for (let i = 0; i < 12; i++)x.fillRect(200, 140 + i * 28, 380, 6); return c };
    const c1 = mk(), cad = gScanCadre(c1); GSC.pages = [{ c: c1, rot: 0, cadre: cad }, { c: mk(), rot: 90, cadre: gScanCadre(mk()) }]; gScanPaint();
    const vign = document.querySelectorAll('#g_scanp canvas').length, f = await gScanPdf(), PD = await PDFLib.PDFDocument.load(await f.arrayBuffer());
    const p1 = PD.getPage(0).getSize(), p2 = PD.getPage(1).getSize();
    return { btn, cam, cad, vign, n: PD.getPageCount(), nom: f.name, type: f.type, l1: p1.width > p1.height, l2: p2.width > p2.height } });
  ok(sc.btn && sc.cam === 'environment', 'bouton « Numériser avec l’appareil photo » dans la fenêtre de dépôt (caméra arrière)');
  ok(sc.cad && Math.abs(sc.cad.x - 160) < 25 && Math.abs(sc.cad.y - 100) < 25 && Math.abs(sc.cad.w - 480) < 40 && Math.abs(sc.cad.h - 400) < 40, 'recadrage automatique sur la feuille (' + JSON.stringify(sc.cad && { x: Math.round(sc.cad.x), y: Math.round(sc.cad.y), w: Math.round(sc.cad.w), h: Math.round(sc.cad.h) }) + ')');
  ok(sc.vign === 2 && sc.n === 2 && /\.pdf$/.test(sc.nom) && sc.type === 'application/pdf' && sc.l1 && !sc.l2, 'deux photos → un seul PDF de 2 pages, rotation appliquée (' + sc.nom + ')');
  await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close() });

  // (5) registre des documents authentifiés
  await p.evaluate(() => { tab = 'adm'; render() }); let reg = false;
  for (let i = 0; i < 30 && !reg; i++) { await p.waitForTimeout(100); reg = await p.evaluate(() => /Documents authentifiés/.test(document.getElementById('app').textContent) && /K7QM-4XWA-9TRB-2ZPH/.test(document.getElementById('app').textContent) && !!document.querySelector('[data-a="aurev"]')) }
  ok(reg, 'registre des documents authentifiés dans Administration, avec « Annuler »');
  ok(!erreurs(h).length, 'aucune erreur ' + erreurs(h).slice(0, 3).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
