// 4.99 : polices intégrées (plus de Google Fonts), demande de reproduction (fonction, plusieurs pièces, périmètre), registre des reproductions en PDF.
const { launch, mkData } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  // 1. Polices : fichiers présents, CSP sans Google, préchargement
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), css = fs.readFileSync(path.join(root, 'css/app.css'), 'utf8');
  ok(!/fonts\.(googleapis|gstatic)\.com/.test(html), 'aucun appel à Google Fonts (page et CSP)');
  ok(['fonts/inter-latin-wght.woff2', 'fonts/space-grotesk-latin-wght.woff2', 'fonts/LICENCE-polices.txt'].every(f => fs.existsSync(path.join(root, f))), 'polices et licence présentes dans le site');
  ok(/font-src 'self'/.test(html) && /rel="preload" href="fonts\/inter-latin-wght\.woff2" as="font"/.test(html), 'CSP : polices du site seulement ; police principale préchargée');
  ok((css.match(/@font-face\{font-family:"(Inter|Space Grotesk)"/g) || []).length === 2, '@font-face Inter et Space Grotesk dans la feuille de style');

  const D = mkData(60), srvNom = D.docs[0].data.service, dirNom = D.docs[0].data.direction;
  const h = await launch({ root, role: 'demandeur', mobile: true, nDocs: 60, perimDir: dirNom, perimSrv: srvNom, data: { docs: D.docs, prets: [], directions: D.directions, services: D.services } });
  const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  const polices = []; p.on('response', r => { if (/\/fonts\/.*\.woff2$/.test(r.url())) polices.push(r.status()) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(2500);
  const fnt = await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('600 16px Inter') && [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded') });
  ok(fnt && polices.length && polices.every(s => s === 200), 'police Inter chargée depuis le site (' + polices.join(',') + ')');

  // 2. Demande de reproduction visible dès l’accueil
  await p.evaluate(() => { tab = 'dash'; renderNow() }); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const b = document.querySelector('.qa [data-a="demcopie"]'); return !!b && b.offsetParent !== null }), 'accueil : bouton « Demander une reproduction » visible');
  await p.evaluate(() => document.querySelector('.qa [data-a="demcopie"]').click()); await p.waitForTimeout(800);
  const id = await p.evaluate(() => [document.querySelector('#f_dcnom') && document.querySelector('#f_dcnom').value, document.querySelector('#f_dcnom') && document.querySelector('#f_dcnom').readOnly, !!document.querySelector('#f_dcpo')]);
  ok(id[0] === 'Essai TEST' && id[1] === true && id[2], 'nom et prénom repris du compte (non modifiable), champ Fonction présent');
  // une pièce sans fonction : refus
  await p.fill('#dp_lst .dpr:nth-child(1) .dp_q', D.docs[0].data.intitule.split(' ')[0]); await p.waitForTimeout(200);
  const sug = await p.evaluate(() => [...document.querySelectorAll('#dp_lst .dpr:nth-child(1) [data-dpdoc]')].map(b => docs.find(d => d.id === b.dataset.dpdoc)).filter(Boolean).map(d => d.service));
  ok(sug.length > 0 && await p.evaluate(s => document.querySelector('#dc_per').textContent.includes(s), srvNom), 'chronos proposés parmi ceux du compte, périmètre rappelé (' + srvNom + ')');
  await p.evaluate(() => document.querySelector('#dp_lst .dpr:nth-child(1) [data-dpdoc]').click());
  await p.fill('#dp_lst .dpr:nth-child(1) .dp_p', 'Facture n° 245');
  await p.evaluate(() => document.querySelector('[data-a="dpadd"]').click());
  await p.fill('#dp_lst .dpr:nth-child(2) .dp_q', D.docs[1].data.intitule.split(' ')[0]); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('#dp_lst .dpr:nth-child(2) [data-dpdoc]').click());
  await p.fill('#dp_lst .dpr:nth-child(2) .dp_p', 'Bon de commande 77');
  await p.fill('#f_dcm', 'Contrôle fiscal'); await p.fill('#f_dcpo', '');
  h.MF.log.length = 0;
  await p.evaluate(() => { window.__toast = ''; const t0 = window.toast; window.toast = m => { window.__toast = m; t0 && t0(m) }; document.querySelector('[data-a="savedemcopie"]').click() }); await p.waitForTimeout(500);
  ok(/fonction/i.test(await p.evaluate(() => window.__toast)) && !h.MF.log.some(l => /demandes/.test(l)), 'fonction obligatoire : rien n’est envoyé sans elle');
  ok(await p.evaluate(() => document.querySelector('#dp_nb').textContent.includes('2 pièces')), 'deux pièces annoncées : une demande par pièce');
  await p.fill('#f_dcpo', 'Comptable'); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelector('[data-a="savedemcopie"]').click()); await p.waitForTimeout(1500);
  const env = h.MF.log.filter(l => /demandes/.test(l) && /Copie scann/.test(l));
  ok(env.length === 2, 'deux demandes envoyées (' + env.length + ')');
  const dm = await p.evaluate(() => demandes.filter(x => x.mode === 'Copie scannée' && x.motif === 'Contrôle fiscal').map(x => [x.fonction, x.poste, x.objet, x.grpN, x.grpI].join('|')).sort());
  ok(dm.length === 2 && dm[0] === 'Comptable|Comptable|Bon de commande 77|2|2' && dm[1] === 'Comptable|Comptable|Facture n° 245|2|1', 'chaque demande porte la fonction, la pièce et le lot : ' + JSON.stringify(dm));
  const err1 = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
  ok(!err1.length, 'aucune erreur JavaScript (demandeur) ' + JSON.stringify(err1.slice(0, 3)));
  await h.close();

  // 3. Registre des reproductions en PDF (Service Archivage)
  const h2 = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 60 });
  const q = h2.page; await q.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await q.goto(h2.origin + '/'); await q.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await q.waitForTimeout(2500);
  const r = await q.evaluate(async () => {
    const t = new Date().toISOString();
    CJ.rows = [{ id: 'j1', cree_le: t, demandeur: 'Awa Ibrahim', service: 'Service Finance', piece: 'Facture n° 245 (été « spécial »)', chrono: 'Chrono factures 2025', canal: 'E-mail', jeton: 'x', telecharge_nb: 1, max_ouvertures: 3, expire_le: t, dem_uid: 'u1' },
      { id: 'j2', cree_le: t, demandeur: 'Moussa Ali', service: 'Service RH', piece: 'Contrat de travail', chrono: 'Dossiers du personnel', canal: 'WhatsApp', jeton: null, telecharge_nb: 0, sensible: true, dem_uid: 'u2' }];
    CJ.t = Date.now(); tab = 'pret'; pv = ''; renderNow(); await new Promise(z => setTimeout(z, 400));
    const b = document.querySelector('[data-a="cjpdf"]'); if (!b) return { b: false }; b.click(); await new Promise(z => setTimeout(z, 300));
    const txt = BON && BON.blob ? new TextDecoder('latin1').decode(new Uint8Array(await BON.blob.arrayBuffer())) : '';
    return { b: true, titre: document.querySelector('#dlg h2') && document.querySelector('#dlg h2').textContent, fn: BON && BON.fn, pdf: txt.slice(0, 5), lignes: /Awa Ibrahim/.test(txt) && /Moussa Ali/.test(txt), synth: /Synth\S*se par service/.test(txt) };
  });
  ok(r.b, 'registre : bouton « Télécharger le registre (PDF) »');
  ok(r.pdf === '%PDF-' && /^Registre_reproductions_.*\.pdf$/.test(r.fn || ''), 'PDF produit : ' + r.fn);
  ok(r.lignes && r.synth && /Registre des reproductions/.test(r.titre || ''), 'PDF : synthèse par service et une ligne par reproduction');
  const err2 = h2.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
  ok(!err2.length, 'aucune erreur JavaScript (administrateur) ' + JSON.stringify(err2.slice(0, 3)));
  await h2.close();
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
