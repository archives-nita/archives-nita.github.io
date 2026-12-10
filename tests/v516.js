// 5.16 : (1) reçus : collectes regroupées, date et nombres modifiables, sacs en attente en grille ;
// (2) demande de consultation : nom et service repris du compte ; (3) « J'ai terminé » : l'emprunteur prévient le Service Archivage.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const attendre = async (p, f, n = 50) => { for (let i = 0; i < n; i++) { if (await p.evaluate(f)) return true; await p.waitForTimeout(100) } return false };
const Z = (id, num, nom) => ({ id, data: { num, nom, groupe: 'Niamey', tel: '', actif: true, note: '' } });
const S = (id, zone, n, lot, date) => ({ id, data: { date, zone, n, kind: 'collecte', mode: 'collective', note: '', lot } });
const DATA = {
  rc_zones: [Z('z01', '01', 'Aéroport 1'), Z('z02', '02', 'Aéroport 2'), Z('z17', '17', 'Poudrière')],
  rc_cartons: [],
  rc_sacs: [S('s1', 'z01', 17, 'cA', '2026-12-08'), S('s2', 'z17', 10, 'cA', '2026-12-08'), S('s3', 'z01', 9, 'cB', '2026-12-08'), S('s4', 'z17', 4, 'cB', '2026-12-08'),
    { id: 's5', data: { date: '2026-12-08', zone: 'z01', n: 20, kind: 'traitement', mode: 'collective', note: '' } }]
};

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  ok(/const APP_VER="[^"]*5\.(1[6-9]|[2-9]\d)[a-z]?"/.test(lire('js/noyau.js')), 'version 5.16 ou suivante dans js/noyau.js');

  // ---------- administrateur : reçus ----------
  let h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40, data: DATA }); let p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  await p.click('nav button[data-v="recus"]');
  ok(await attendre(p, () => !!document.querySelector('.rcatt')), 'accueil des reçus : sacs en attente présentés en grille par zone');
  ok(await p.evaluate(() => [...document.querySelectorAll('.rcatt > div')].map(d => d.querySelector('span').textContent + '=' + d.querySelector('b').textContent).join('|') === '01 · Aéroport 1=6|17 · Poudrière=14'), 'grille : 6 sacs à Aéroport 1 (26 − 20 traités), 14 à Poudrière');
  ok(await p.evaluate(() => /dernière collecte (:|le) 08\/12\/2026/i.test(document.getElementById('app').textContent)), 'date de la dernière collecte affichée');
  await p.click('[data-rc="v"][data-v="col"]'); await p.waitForTimeout(250);
  let r = await p.evaluate(() => ({ g: document.querySelectorAll('.rcgl .rcgi').length, lab: !!document.querySelector('[data-rcf="cf_date"]') && /Date de la collecte/.test(document.getElementById('app').textContent) }));
  ok(r.g === 3, 'deux collectes du même jour distinguées + le traitement (3 lignes)');
  ok(r.lab, 'champ « Date de la collecte » dans le formulaire');
  // modifier la date et un nombre de la collecte cB
  const kB = await p.evaluate(() => { const b = [...document.querySelectorAll('[data-rc="gedit"]')].find(x => x.dataset.v === 'cB'); return !!b });
  ok(kB, 'bouton « Modifier » sur chaque collecte');
  await p.click('[data-rc="gedit"][data-v="cB"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => !!document.getElementById('rc_ce') && document.querySelector('[data-rcf="cf_edate"]').value === '2026-12-08' && document.querySelector('[data-rcq="z01"]').value === '9'), 'formulaire de modification prérempli (date, sacs par zone)');
  await p.fill('[data-rcf="cf_edate"]', '2026-10-20'); await p.fill('[data-rcq="z17"]', '6'); await p.fill('[data-rcq="z02"]', '3');
  ok(await p.evaluate(() => document.getElementById('rc_qt').textContent.trim() === '18'), 'total recalculé pendant la modification (18)');
  await p.click('[data-rc="cesave"]'); await p.waitForTimeout(500);
  let ls = h.MF.log.filter(x => x.startsWith('lot:') && x.includes('rc_sacs')).pop() || '';
  ok(/"k":"u","c":"rc_sacs","id":"s3","o":\{"date":"2026-10-20","n":9/.test(ls) && /"id":"s4","o":\{"date":"2026-10-20","n":6/.test(ls) && /"k":"i".*"zone":"z02","n":3.*"lot":"cB"/.test(ls), 'modification enregistrée : nouvelle date, nombre corrigé, zone ajoutée à la même collecte');
  // réduire une collecte sous les sacs déjà traités : refusé avant envoi
  const n0 = h.MF.log.length;
  await p.click('[data-rc="gedit"][data-v="cA"]'); await p.waitForTimeout(250);
  await p.fill('[data-rcq="z01"]', '1'); await p.click('[data-rc="cesave"]'); await p.waitForTimeout(300);
  ok(!h.MF.log.slice(n0).some(x => x.startsWith('lot:')), 'réduction sous les sacs déjà traités refusée (rien envoyé)');
  await p.click('[data-rc="cecancel"]'); await p.waitForTimeout(150);
  ok(!erreurs(h).length, 'administrateur : aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();

  // ---------- demandeur : identité automatique, « J'ai terminé » ----------
  const SORTIES = [{ id: 'p1', doc_label: 'Contrats CDI – Zone Katako (2026, Service Gestion des Contrats)', ref: 'LS-1', sortie: '2026-12-08', prevu: '2026-12-15', mode: 'Prêt', fin_le: null },
    { id: 'p2', doc_label: 'Banque Atlantique 2021 (1)', ref: 'LS-1', sortie: '2026-12-08', prevu: '2026-12-15', mode: 'Prêt', fin_le: null }];
  h = await launch({ root, role: 'demandeur', mfa: 'none', mobile: true, nDocs: 40, rpc: { mes_sorties: SORTIES, signaler_fin_utilisation: b => (b.p_ids || []).length } }); p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  ok(await attendre(p, () => /Documents en ma possession \(2\)/.test(document.getElementById('app').textContent)), 'accueil : « Documents en ma possession (2) »');
  await p.click('[data-a="msfin"][data-v="p1"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.getElementById('dlg').open && /Contrats CDI – Zone Katako/.test(document.getElementById('dlg').textContent)), '« J’ai terminé » : confirmation avec le document');
  await p.fill('#f_msn', 'Bureau 12'); await p.click('[data-a="msok"]'); await p.waitForTimeout(400);
  const rp = h.MF.log.filter(x => x.startsWith('rpc:signaler_fin_utilisation')).pop() || '';
  ok(/"p_ids":\["p1"\]/.test(rp) && /Bureau 12/.test(rp), 'Service Archivage prévenu (document et lieu transmis au serveur)');
  // demande de consultation : nom et service non modifiables
  await p.evaluate(() => { tab = 'pret'; renderNow() }); await p.waitForTimeout(300);
  await p.click('[data-a="dem"]'); await p.waitForTimeout(300);
  ok(await attendre(p, () => { const n = document.getElementById('f_nom'); return n && n.readOnly && n.value.length > 1 }), 'demande de consultation : nom repris du compte, non modifiable');
  ok(await p.evaluate(() => !document.querySelector('[data-a="demautre"]')), 'un demandeur ne peut pas saisir pour une autre personne');
  ok(!erreurs(h).length, 'demandeur : aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();

  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
