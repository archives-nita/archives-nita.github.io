// 5.19 : onglet « Lettres et fiches » : modèles, aperçu immédiat (jour de la semaine calculé), brouillon, numérotation par le serveur,
// PDF au modèle NITA avec QR code, registre et suivi ; réservé au Service Archivage (observateur en lecture, demandeur sans accès).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const attendre = (p, f, t) => p.waitForFunction(f, null, { timeout: t || 8000 }).then(() => true).catch(() => false);
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(19|[2-9]\d)[a-z]?"/.test(fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8')), 'version 5.19 ou suivante');
  ok(/rel="nita-module" data-mod="lettres" href="js\/lettres\.js\?v=[0-9a-f]{10}" integrity="sha384-/.test(index), 'module js/lettres.js déclaré avec son empreinte (chargé à la demande)');

  // 1. Administrateur
  const reg = [];
  let h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40,
    rest: { '/rest/v1/lettres': (m, b) => { if (m === 'POST') { const r = Object.assign({ id: '11111111-1111-4111-8111-111111111111', statut: 'brouillon', numero: null, auteur: 'Essai TEST' }, b); reg.unshift(r); return r } if (m === 'PATCH') { Object.assign(reg[0], b); return reg[0] } return reg },
      '/rest/v1/lettres_compteurs': () => [{ serie: 'LET', annee: 2026, dernier: 3 }, { serie: 'FEB', annee: 2026, dernier: 3 }] },
    rpc: { lettre_numeroter: () => Object.assign({}, reg[0], { statut: 'numerotee', numero: '04/12/2026/DAJR/SA', seq: 4, annee: 2026, mois: 12 }),
      authentifier_reserver: 'ABCD-1234', authentifier_finaliser: true, lettre_authentifier: true } });
  let p = h.page;
  // bibliothèque QR servie depuis node_modules (comme v511)
  await p.route(/cdn\.jsdelivr\.net\/npm\/qrcode-generator@1\.4\.4\//, r => { const f = path.join(__dirname, 'node_modules', 'qrcode-generator', 'qrcode.js');
    return fs.existsSync(f) ? r.fulfill({ status: 200, headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => { const b = document.getElementById('nlet'); return !!b && b.style.display !== 'none' }), 'onglet « Lettres » visible pour l’administrateur');
  await p.evaluate(() => { tab = 'lettres'; render() });
  ok(await attendre(p, () => /Lettres et fiches/.test(document.getElementById('app').textContent) && /lettre 03, fiche 03/.test(document.getElementById('app').textContent)), 'registre et derniers numéros affichés');
  await p.click('[data-lt="new"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.querySelectorAll('#dlg [data-lt="mod"]').length) >= 12, 'choix des modèles (lettres, termes de référence, attestation, fiches)');
  await p.click('#dlg [data-lt="mod"][data-v="collecte_zones"]'); await p.waitForTimeout(300);
  await p.fill('[data-lk="f.debut"]', '2026-01-18'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => /dimanche 18 janvier 2026/.test(document.getElementById('ltprev').textContent)), 'jour de la semaine calculé à partir de la date (18/01/2026 = dimanche)');
  ok(await p.evaluate(() => /Messieurs les Chefs de zone,/.test(document.getElementById('ltprev').textContent)), 'formule d’appel accordée au pluriel');
  await p.fill('[data-lk="objet"]', 'Collecte des reçus – essai'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => /Collecte des reçus – essai/.test(document.getElementById('ltprev').textContent)), 'aperçu mis à jour à chaque saisie');
  await p.click('[data-lt="save"]'); await p.waitForTimeout(700);
  const ins = h.MF.log.find(x => x.startsWith('rest:POST:/rest/v1/lettres')) || '';
  ok(/"modele":"collecte_zones"/.test(ins) && /"serie":"LET"/.test(ins) && !/"numero"/.test(ins), 'brouillon enregistré sans numéro (le serveur numérote)');
  p.once('dialog', d => d.accept());
  await p.click('[data-lt="num"]'); await p.waitForTimeout(1500);
  ok(h.MF.log.some(x => x.startsWith('rpc:lettre_numeroter')), 'numérotation demandée au serveur');
  ok(h.MF.log.some(x => x.startsWith('rpc:authentifier_reserver')) && h.MF.log.some(x => x.startsWith('rpc:lettre_authentifier')), 'QR code d’authenticité réservé puis rattaché au document');
  ok(await attendre(p, () => typeof VOIR !== 'undefined' && VOIR && VOIR.blob && VOIR.blob.size > 3000), 'PDF produit');
  const txt = await p.evaluate(async () => { const a = new Uint8Array(await VOIR.blob.arrayBuffer()); let s = ''; for (const x of a) s += String.fromCharCode(x); return s });
  ok(/Lettre N\\260 04\/12\/2026\/DAJR\/SA/.test(txt) || /Lettre N\xB0 04\/12\/2026\/DAJR\/SA/.test(txt), 'numéro imprimé dans la lettre');
  ok(/Code : ABCD-1234/.test(txt) && /Times-Roman/.test(txt) && /<dc:identifier>04\/12\/2026\/DAJR\/SA<\/dc:identifier>/.test(txt) && /DisplayDocTitle true/.test(txt), 'PDF au modèle NITA (Times, code QR, métadonnées Dublin Core)');
  ok(await p.evaluate(() => window.lettresTest.lettresNb(280000) === 'deux cent quatre-vingt mille' && window.lettresTest.lettresNb(71) === 'soixante et onze'), 'montants écrits en lettres');
  ok(!h.errors.some(e => e.startsWith('pageerror')), 'aucune erreur de page (administrateur)' + (h.errors.length ? ' : ' + h.errors.slice(0, 2).join(' | ') : ''));
  await h.close();

  // 2. Fiche d'expression de besoin sur téléphone (archiviste) : visas selon le destinataire
  h = await launch({ root, role: 'archiviste', mfa: 'aal2', mobile: true, viewport: { width: 390, height: 844 }, nDocs: 40, rest: { '/rest/v1/lettres': () => [], '/rest/v1/lettres_compteurs': () => [] } });
  p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  await p.evaluate(() => { tab = 'lettres'; render() }); await attendre(p, () => !!document.querySelector('[data-lt="new"]'));
  await p.click('[data-lt="new"]'); await p.waitForTimeout(250); await p.click('#dlg [data-lt="mod"][data-v="fiche_ccal"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('#ltprev .ltpv span').length) === 5, 'fiche CCAL : 5 visas (Chef de service, DAJR, CCAL, DGA, DG)');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'éditeur sans débordement sur téléphone');
  await h.close();

  // 3. Demandeur : pas d’onglet
  h = await launch({ root, role: 'demandeur', mfa: 'none', nDocs: 40 }); p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => { const b = document.getElementById('nlet'); return !b || b.style.display === 'none' }), 'demandeur : pas d’onglet « Lettres »');
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
