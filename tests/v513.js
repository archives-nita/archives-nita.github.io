// 5.13 : onglet « Reçus » (module js/recus.js chargé à la demande) : cartons archivés, collecte des sacs par zone,
// zones et téléphones des chefs d'agence, rapports PDF/Excel ; visible pour l'administrateur, invisible pour un responsable.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const Z = (id, num, nom, tel, groupe = 'Niamey') => ({ id, data: { num, nom, groupe, tel, actif: true, note: '' } });
const DATA = {
  rc_zones: [Z('z01', '01', 'Aéroport 1', '+227 97 26 35 90'), Z('z17', '17', 'Poudrière', '+227 96 38 82 38'), Z('z29', '29', 'Agadez', '', 'Régions')],
  rc_cartons: [
    { id: 'c00001', data: { annee: 2021, m: 3, zone: 'z17', type: 'Envoi', lot: 1, empl: 'Rayonnage 1', cat: 'RC1' } },
    { id: 'c00002', data: { annee: 2021, m: 3, zone: 'z17', type: 'Envoi', lot: 2, empl: 'Rayonnage 1', cat: 'RC1' } },
    { id: 'c00003', data: { annee: 2022, m: 7, zone: 'z01', type: 'Retrait', lot: 1, empl: '', cat: 'RC1' } }],
  rc_sacs: [{ id: 's00001', data: { date: '2026-11-11', zone: 'z01', n: 29, kind: 'collecte', mode: 'collective', note: '' } },
    { id: 's00002', data: { date: '2026-11-11', zone: 'z17', n: 12, kind: 'collecte', mode: 'collective', note: '' } }]
};
const txt = p => p.evaluate(() => document.getElementById('app').textContent);
const attendre = async (p, f, n = 40) => { for (let i = 0; i < n; i++) { if (await p.evaluate(f)) return true; await p.waitForTimeout(100) } return false };

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8'), index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(1[3-9]|[2-9]\d)[a-z]?"/.test(noyau), 'version 5.13 ou suivante dans js/noyau.js');
  ok(/rel="nita-module" data-mod="recus" href="js\/recus\.js\?v=[0-9a-f]{10}" integrity="sha384-/.test(index), 'module js/recus.js déclaré avec son empreinte (chargé à la demande)');

  // ---- administrateur ----
  let h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40, data: DATA }); let p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => { const b = document.getElementById('nrcu'); return b && b.style.display !== 'none' }), 'administrateur : bouton « Reçus » visible dans le menu');
  ok(await p.evaluate(() => typeof window.recusView !== 'function'), 'module des reçus non chargé tant que l’onglet n’est pas ouvert');
  await p.click('nav button[data-v="recus"]');
  ok(await attendre(p, () => /cartons archivés/.test(document.getElementById('app').textContent) && /reçus estimés/.test(document.getElementById('app').textContent)), 'onglet ouvert : chiffres clés affichés');
  let t = await txt(p);
  ok(/3\s*cartons archivés/.test(t.replace(/ | /g, ' ')) && /41\s*sacs en attente/.test(t.replace(/ | /g, ' ')), '3 cartons et 41 sacs en attente comptés');
  ok(/Couverture par mois/.test(t) && /Durée d’utilité administrative/.test(t), 'couverture par mois et échéances de conservation');
  // cartons : ajout de 2 cartons → numéros 3 et 4 de la série Poudrière / Envoi / mars 2021
  await p.click('[data-rc="v"][data-v="reg"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelectorAll('.rctb tbody tr').length === 3), 'liste des cartons (3 lignes)');
  await p.click('[data-rc="cnew"]'); await p.waitForTimeout(150);
  await p.selectOption('[data-rcf="d_annee"]', '2021'); await p.selectOption('[data-rcf="d_m"]', '3'); await p.selectOption('[data-rcf="d_zone"]', 'z17'); await p.selectOption('[data-rcf="d_type"]', 'Envoi');
  ok(await p.evaluate(() => document.getElementById('rc_lot').value === '3'), 'numéro du carton proposé automatiquement (3)');
  await p.fill('[data-rcf="d_qty"]', '2'); await p.fill('[data-rcf="d_empl"]', 'Rayonnage 2 – Tablette 1');
  await p.click('[data-rc="csave"]'); await p.waitForTimeout(400);
  let lots = h.MF.log.filter(x => x.startsWith('lot:')); const lc = lots.find(x => x.includes('rc_cartons')) || '';
  ok(/"c":"rc_cartons"/.test(lc) && /"lot":3/.test(lc) && /"lot":4/.test(lc) && /Rayonnage 2/.test(lc), '2 cartons enregistrés en un seul envoi (n° 3 et 4, emplacement)');
  // collecte collective
  await p.click('[data-rc="v"][data-v="col"]'); await p.waitForTimeout(200);
  await p.fill('[data-rcq="z01"]', '5'); await p.fill('[data-rcq="z17"]', '7');
  ok(await p.evaluate(() => document.getElementById('rc_qt').textContent.trim() === '12'), 'total de la collecte calculé (12 sacs)');
  await p.click('[data-rc="colsave"]'); await p.waitForTimeout(400);
  const ls = h.MF.log.filter(x => x.startsWith('lot:') && x.includes('rc_sacs')).pop() || '';
  ok(/"zone":"z01","n":5/.test(ls) && /"zone":"z17","n":7/.test(ls) && /"kind":"collecte"/.test(ls), 'collecte collective enregistrée par zone');
  // zones : ajout d'une zone de Niamey et changement du téléphone d'un chef d'agence
  await p.click('[data-rc="v"][data-v="zon"]'); await p.waitForTimeout(200);
  t = await txt(p); ok(/\+227 97 26 35 90/.test(t), 'téléphones des chefs d’agence affichés');
  await p.click('[data-rc="znew"]'); await p.waitForTimeout(150);
  await p.fill('#rz_num', '48'); await p.fill('#rz_nom', 'Saga Nord'); await p.fill('#rz_tel', '+227 90 11 22 33');
  await p.click('[data-rc="zsave"]'); await p.waitForTimeout(400);
  ok(h.MF.log.some(x => x.startsWith('lot:') && /"c":"rc_zones"/.test(x) && /Saga Nord/.test(x) && /"groupe":"Niamey"/.test(x)), 'nouvelle zone de Niamey ajoutée');
  const rq = []; p.on('request', r => { if (/rpc\/merge_doc/.test(r.url())) rq.push(r.postData() || '') });
  await p.click('[data-rc="zedit"][data-v="z17"]'); await p.waitForTimeout(150);
  await p.fill('#rz_tel', '+227 99 00 00 01'); await p.click('[data-rc="zsave"]'); await p.waitForTimeout(500);
  ok(rq.some(x => /rc_zones/.test(x) && /z17/.test(x) && /\+227 99 00 00 01/.test(x)), 'téléphone du chef d’agence modifié');
  // rapports
  await p.click('[data-rc="v"][data-v="rap"]'); await p.waitForTimeout(200);
  t = await txt(p); ok(/Rapport mensuel du traitement des reçus/.test(t) && /Poudrière/.test(t) && /Envoi/.test(t), 'rapport mensuel du traitement : cartons enregistrés dans le mois (critère par défaut)');
  await p.selectOption('[data-rcf="r_base"]', 'recus'); await p.waitForTimeout(200); await p.selectOption('[data-rcf="r_mode"]', 'tout'); await p.waitForTimeout(200);
  t = await txt(p); ok(/Rapport d’archivage des reçus/.test(t) && /Poudrière/.test(t) && /Retrait/.test(t), 'rapport d’archivage selon la période des reçus (toutes les années)');
  await p.click('[data-rc="rpdf"]');
  ok(await attendre(p, () => { const d = document.getElementById('dlg'); return d && d.open && /Rapport d’archivage des reçus/.test(d.textContent) }, 60), 'rapport PDF produit');
  await p.evaluate(() => { const d = document.getElementById('dlg'); if (d.open) d.close() });
  await p.click('[data-rc="rk"][data-v="sacs"]'); await p.waitForTimeout(200);
  t = await txt(p); ok(/Rapport de collecte des reçus/.test(t) && /sacs collectés/.test(t), 'rapport de collecte des sacs');
  ok(!erreurs(h).length, 'administrateur : aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();

  // ---- responsable : aucun accès ----
  h = await launch({ root, role: 'responsable', mfa: 'none', mobile: true, nDocs: 40, data: DATA }); p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => { const b = document.getElementById('nrcu'); return !b || b.style.display === 'none' }), 'responsable : bouton « Reçus » masqué');
  await p.evaluate(() => { tab = 'recus'; render() }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => tab !== 'recus' && typeof window.recusView !== 'function'), 'responsable : onglet refusé, module jamais chargé');
  ok(!erreurs(h).length, 'responsable : aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
