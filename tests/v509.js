// 5.09 : interface plus moderne dans la GED. (1) La liste glisse à l'entrée ou à la sortie d'un dossier ;
// (2) « Annuler » proposé après une mise à la corbeille ; (3) sur téléphone, un panneau se ferme en le tirant vers le bas.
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
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8'), css = fs.readFileSync(path.join(root, 'css/app.css'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(09|[1-9]\d)[a-z]?"/.test(noyau), 'version 5.09 ou suivante dans js/noyau.js');
  ok(/prefers-reduced-motion:no-preference\)\{#glist\.gsl-f/.test(css), 'glissement désactivé si l’appareil demande moins d’animations');

  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 40 }); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  const FICH = { id: 'f7', service_id: 'sv0', dossier: 'd2', nom: 'note-essai.pdf', mime: 'application/pdf', taille: 1000, sha256: 'a', chemin: 'sv0/aaaaaaaa-0000-4000-8000-000000000007', version: 1, lignee: 'f7', courant: true, description: '', annee: 2024, cat: '', confidentiel: false, statut: 'actif', gel: false, cree_par: 'x', cree_nom: 'Essai', cree_le: '2026-12-01T10:00:00Z', modifie_le: null, modifie_nom: null, stockage: 'r2', ancien_format: false, sha_verifie: true };
  const D = [{ id: 'd1', service_id: 'sv0', parent: null, nom: 'Contrats' }, { id: 'd2', service_id: 'sv0', parent: 'd1', nom: '2024' }];
  const patchs = [];
  await p.route(/\/rest\/v1\/ged_fichiers/, async r => { const q = r.request(), J = { 'content-type': 'application/json', 'content-range': '0-0/1', 'access-control-allow-origin': '*' };
    if (q.method() === 'PATCH') { let b = {}; try { b = JSON.parse(q.postData() || '{}') } catch (e) { } patchs.push(b.statut); return r.fulfill({ status: 200, headers: J, body: JSON.stringify([Object.assign({}, FICH, b)]) }) }
    if (q.method() === 'GET') return r.fulfill({ status: 200, headers: J, body: JSON.stringify([FICH]) });
    return r.continue() });
  await p.route(/\/rest\/v1\/ged_dossiers/, r => r.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'content-range': '0-1/2', 'access-control-allow-origin': '*' }, body: JSON.stringify(D) }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  await p.evaluate(([F, D]) => { tab = 'ged'; G.ready = true; G.err = ''; G.esp = [{ service_id: 'sv0', actif: true }]; G.srv = 'sv0'; G.cache['sv0'] = { D, F: [F], t: Date.now() }; gUse(); G.view = 'docs'; G.dos = null; render() }, [FICH, D]);
  await p.waitForTimeout(300);

  // (1) glissement
  await p.evaluate(() => gedAct('dos', 'd1')); const c1 = await p.evaluate(() => (document.getElementById('glist') || {}).className || '');
  await p.evaluate(() => gedAct('dos', 'd2')); await p.waitForTimeout(50);
  await p.evaluate(() => gedAct('dos', 'd1')); const c2 = await p.evaluate(() => (document.getElementById('glist') || {}).className || '');
  ok(/gsl-f/.test(c1) && /gsl-b/.test(c2), 'la liste glisse vers la gauche en entrant dans un dossier, vers la droite en revenant (' + c1 + ' / ' + c2 + ')');

  // (2) annulation d'une mise à la corbeille
  await p.evaluate(() => { window.ask = async () => true; gedAct('trash', 'f7') });
  await p.waitForTimeout(600);
  const t = await p.evaluate(() => { const e = document.getElementById('toast'), b = e && e.querySelector('.tact'); return { txt: e ? e.textContent : '', b: !!b, pe: b ? getComputedStyle(b).pointerEvents : '' } });
  ok(t.b && /corbeille/.test(t.txt) && t.pe !== 'none', '« Annuler » proposé après la mise à la corbeille (' + t.txt + ')');
  await p.evaluate(() => document.querySelector('#toast .tact').click()); await p.waitForTimeout(600);
  ok(patchs.join(',') === 'corbeille,actif' && await p.evaluate(() => G.F.find(x => x.id === 'f7').statut === 'actif'), 'Annuler remet le document en place (' + patchs.join(' → ') + ')');

  // (3) panneau fermé en le tirant vers le bas
  await p.evaluate(() => gedOpen(G.F[0]).catch(() => { })); await p.waitForTimeout(400);
  const ouvert = await p.evaluate(() => document.getElementById('dlg').open);
  const tire = async (dy) => p.evaluate(dy => { const g = document.getElementById('dlg'), r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 20, el = document.elementFromPoint(x, y) || g;
    const T = y => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [T(y)], targetTouches: [T(y)], changedTouches: [T(y)] }));
    for (let k = 1; k <= 6; k++) el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [T(y + dy * k / 6)], targetTouches: [T(y + dy * k / 6)], changedTouches: [T(y + dy * k / 6)] }));
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], targetTouches: [], changedTouches: [T(y + dy)] })) }, dy);
  await tire(40); await p.waitForTimeout(400); const encore = await p.evaluate(() => document.getElementById('dlg').open);
  await tire(200); await p.waitForTimeout(500); const ferme = await p.evaluate(() => !document.getElementById('dlg').open);
  ok(ouvert && encore && ferme, 'petit geste : le panneau reste ouvert ; tiré vers le bas : il se ferme');
  ok(!erreurs(h).length, 'aucune erreur ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
