// 5.10 : bulletin technique. (1) Une erreur inattendue de la page est notée discrètement au serveur (erreur_noter),
// au plus 5 fois par message ; (2) le panneau « Santé du système » montre le dernier bulletin et permet de l'envoyer.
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
  ok(/const APP_VER="[^"]*5\.(1\d|[2-9]\d)[a-z]?"/.test(noyau), 'version 5.10 ou suivante dans js/noyau.js');
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  const notes = [], J = { 'content-type': 'application/json', 'access-control-allow-origin': '*' };
  let envois = 0;
  const BU = { le: '07/12/2026 08:03', niveau: 'orange', erreurs: [{ message: 'TypeError: essai', nb: 3, personnes: 2, ecran: 'ged · v5.10' }], perf: { requetes: [{ nom: 'fonction ged_demarrage', appels: 153, moy_ms: 933, outil: false }] }, activite: { comptes_actifs: 9, fiches_modifiees: 222, depots_ged: 4, consultations_ged: 20, base_mo: 41 } };
  await p.route(/\/rest\/v1\/rpc\/erreur_noter/, r => { try { notes.push(JSON.parse(r.request().postData() || '{}')) } catch (e) { } return r.fulfill({ status: 204, headers: J, body: '' }) });
  await p.route(/\/rest\/v1\/rpc\/bulletin_etat/, r => r.fulfill({ status: 200, headers: J, body: JSON.stringify(BU) }));
  await p.route(/\/rest\/v1\/rpc\/bulletin_envoyer/, r => { envois++; return r.fulfill({ status: 200, headers: J, body: JSON.stringify(Object.assign({}, BU, { le: '04/12/2026 21:00' })) }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  // (1) erreurs notées : 7 fois la même → 5 envois au plus ; le message d'aide reste affiché
  await p.evaluate(() => { for (let i = 0; i < 7; i++) setTimeout(() => { Promise.reject(new Error('Erreur d’essai 5.10')) }, i * 30) });
  await p.waitForTimeout(1200);
  const n1 = notes.filter(x => /Erreur d’essai 5\.10/.test(x.p_message || '')).length;
  ok(n1 >= 1 && n1 <= 5, 'erreur inattendue notée au serveur, 5 fois au plus pour un même message (' + n1 + ')');
  ok(notes.length && /v5\.\d\d/.test(notes[0].p_ecran || '') && notes[0].p_version, 'écran et version joints (' + (notes[0] || {}).p_ecran + ')');
  ok(await p.evaluate(() => !!document.getElementById('errbx')), 'le message « Un problème est survenu » reste proposé à l’utilisateur');

  // (2) panneau Santé du système
  await p.evaluate(() => { tab = 'adm'; render() }); let vu = false;
  for (let i = 0; i < 30 && !vu; i++) { await p.waitForTimeout(100); vu = await p.evaluate(() => /Bulletin technique/.test(document.getElementById('app').textContent) && /TypeError: essai/.test(document.getElementById('app').textContent) && !!document.querySelector('[data-a="sabull"]')) }
  ok(vu, 'bulletin affiché dans Santé du système, avec le bouton « Envoyer le bulletin »');
  const txt = await p.evaluate(() => document.getElementById('app').textContent);
  ok(/TypeError: essai/.test(txt) && /ged_demarrage/.test(txt) && /933 ms/.test(txt), 'erreurs et temps de réponse repris du bulletin');
  await p.evaluate(() => document.querySelector('[data-a="sabull"]').click()); await p.waitForTimeout(800);
  ok(envois === 1 && /Bulletin envoyé/.test(await p.evaluate(() => document.getElementById('app').textContent)), 'envoi du bulletin à la demande (' + envois + ')');
  const autres = erreurs(h).filter(e => !/Erreur d’essai 5\.10/.test(e));
  ok(!autres.length, 'aucune autre erreur ' + autres.slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
