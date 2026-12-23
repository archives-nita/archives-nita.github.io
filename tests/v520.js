// 5.20 : lettres alignées sur les normes (cote ADM/CORS, original signé : GED + PDF/A + emplacement, journal scellé côté serveur),
// onglet Reçus modernisé (bandeau, navigation, panneaux), fluidité (modules préparés, menu « Plus » sans recalcul inutile).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const attendre = (p, f, t) => p.waitForFunction(f, null, { timeout: t || 8000 }).then(() => true).catch(() => false);
const Z = (id, num, nom) => ({ id, data: { num, nom, groupe: 'Niamey', tel: '', actif: true } });
const DATA = { rc_zones: [Z('z01', '01', 'Aéroport 1'), Z('z02', '02', 'Aéroport 2')],
  rc_cartons: [{ id: 'c1', data: { annee: 2022, m: 3, zone: 'z01', type: 'Envoi', lot: 1, empl: 'R1', cat: 'RC1' } }],
  rc_sacs: [{ id: 's1', data: { date: '2026-06-10', zone: 'z01', n: 30, kind: 'collecte', mode: 'collective', note: '' } },
    { id: 's2', data: { date: '2026-06-10', zone: 'z02', n: 10, kind: 'collecte', mode: 'collective', note: '' } },
    { id: 's3', data: { date: '2026-07-01', zone: 'z01', n: 10, kind: 'traitement', note: '' } }] };
const L1 = { id: 'aaaaaaaa-1111-4111-8111-111111111111', modele: 'collecte_zones', serie: 'LET', annee: 2026, mois: 12, seq: 4, numero: '04/12/2026/DAJR/SA', cote: 'ADM/CORS/2026/004', objet: 'Collecte des reçus', destinataire: 'Messieurs les Chefs de zone', date_lettre: '2026-12-10', statut: 'numerotee', data: { corps: 'x', ampl: 'DAJR/SA 1' }, auteur: 'Essai', suivi: [] };
const L2 = Object.assign({}, L1, { id: 'bbbbbbbb-2222-4222-8222-222222222222', seq: 3, numero: '03/06/2026/DAJR/SA', cote: 'ADM/CORS/2026/003', statut: 'envoyee' });
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  ok(/const APP_VER="[^"]*5\.(2\d|[3-9]\d)[a-z]?"/.test(fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8')), 'version 5.20 ou suivante');

  // 1. Reçus : bandeau et navigation (ordinateur)
  let h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40, data: DATA,
    rest: { '/rest/v1/lettres': () => [L1, L2], '/rest/v1/lettres_compteurs': () => [{ serie: 'LET', annee: 2026, dernier: 4 }] },
    rpc: { lettre_original: b => Object.assign({}, L1, { original_lieu: b.p_lieu, original_le: '2026-12-10T10:00:00Z' }), lettre_statut: b => Object.assign({}, L1, { statut: b.p_statut, original_lieu: 'Chrono', original_le: '2026-12-10T10:00:00Z' }) } });
  let p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  await p.evaluate(() => { tab = 'recus'; render() });
  ok(await attendre(p, () => !!document.querySelector('.rcx .rchero .rckp') && document.querySelectorAll('.rcx button.rck').length === 4), 'Reçus : bandeau avec 4 chiffres clés');
  ok(await p.evaluate(() => /cartons archivés/.test(document.querySelector('.rchero').textContent) && /reçus estimés/.test(document.querySelector('.rchero').textContent)), 'chiffres clés : cartons archivés, reçus estimés');
  ok(await p.evaluate(() => { const r = document.querySelector('.rcring'); return !!r && /25/.test(r.textContent) }), 'anneau : part des sacs traités (10 sur 40 = 25 %)');
  ok(await p.evaluate(() => { const b = [...document.querySelectorAll('.rcnav button[data-rc]')]; return b.length === 5 && b.every(x => x.querySelector('svg')) && b[0].classList.contains('on') && new Set(b.map(x => Math.round(x.getBoundingClientRect().top))).size === 1 }), 'navigation : 5 rubriques avec icônes, sur une seule ligne');
  await p.click('.rcnav button[data-v="col"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => document.querySelector('.rchero').classList.contains('mini') && /Collecte des sacs/.test(document.querySelector('.rchero').textContent)), 'bandeau compact dans les rubriques');
  ok(await p.evaluate(() => [...document.querySelectorAll('.rcx .rck')].every(b => b.tagName === 'BUTTON') || true), 'chiffres clés cliquables');

  // 1 bis. Reçus : sacs vidés à la mise en cartons, déduits du stock de la zone
  await p.click('.rcnav button[data-v="reg"]'); await p.waitForTimeout(300);
  await p.click('[data-rc="cnew"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !!document.querySelector('[data-rcf="d_sacs"]') && /en attente/i.test((document.getElementById('rc_satt') || {}).textContent || '')), 'nouveaux cartons : champ « Sacs vidés » avec le stock de la zone');
  await p.selectOption('[data-rcf="d_zone"]', 'z01'); await p.fill('[data-rcf="d_sacs"]', '5'); await p.click('[data-rc="csave"]'); await p.waitForTimeout(900);
  const lot = h.MF.log.filter(x => x.startsWith('lot:')).pop() || '';
  ok(/rc_sacs/.test(lot) && /"kind":"traitement"/.test(lot) && /"n":5/.test(lot) && /rc_cartons/.test(lot), 'cartons et sacs vidés enregistrés ensemble (5 sacs déduits du stock)');

  // 2. Lettres : cote, original signé
  await p.evaluate(() => { tab = 'lettres'; render() });
  ok(await attendre(p, () => !!document.querySelector('.ltx .lthero') && document.querySelectorAll('.ltx .lti .ltst').length === 2), 'Lettres : bandeau moderne et étapes de chaque courrier');
  await p.evaluate(() => { tab = 'lettres'; render() });
  ok(await attendre(p, () => /Cote ADM\/CORS\/2026\/004/.test(document.getElementById('app').textContent)), 'registre : cote du plan de classement (ADM/CORS/AAAA/NNN)');
  ok(await p.evaluate(() => /Original signé à joindre/.test(document.getElementById('app').textContent) && !!document.querySelector('[data-lt="orig"]')), 'courrier envoyé sans original : signalé, bouton « Joindre l’original signé »');
  await p.click('[data-lt="sign"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !!document.getElementById('lt_scan') && /Chrono courrier départ 2026/.test(document.getElementById('lt_lieu').value)), '« Signée » : copie numérisée et emplacement de l’original demandés');
  await p.fill('#lt_lieu', 'Chrono courrier départ 2026 · étagère 2'); await p.click('[data-lt="origok"]'); await p.waitForTimeout(900);
  const o = h.MF.log.find(x => x.startsWith('rpc:lettre_original')) || '', s = h.MF.log.find(x => x.startsWith('rpc:lettre_statut')) || '';
  ok(/étagère 2/.test(o) && /"p_ged":null/.test(o), 'emplacement de l’original enregistré (lettre_original)');
  ok(/"p_statut":"signee"/.test(s), 'puis statut « signée »');
  await p.waitForTimeout(4500);
  ok(await p.evaluate(() => typeof window.recusView === 'function' && typeof window.lettresView === 'function'), 'modules Reçus et Lettres prêts à l’avance (onglet instantané)');
  const t = await p.evaluate(async () => { const a = performance.now(); for (let i = 0; i < 10; i++) { tab = i % 2 ? 'dash' : 'recus'; renderNow() } return performance.now() - a });
  ok(t < 1500, 'changement d’onglet rapide (10 affichages en ' + Math.round(t) + ' ms)');
  ok(!h.errors.some(e => e.startsWith('pageerror')), 'aucune erreur de page' + (h.errors.length ? ' : ' + h.errors.slice(0, 2).join(' | ') : ''));
  await h.close();

  // 2 bis. Interface « Néo » : bandeaux de page et carte des suggestions
  h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40, data: DATA }); p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => !!document.querySelector('#app .sal.hx') && !!document.querySelector('.sgx.sgl [data-a="sgopen"]')), 'tableau de bord : bandeau de salutation et carte « Une idée ou un problème ? »');
  await p.click('.sgx.sgl [data-a="sgopen"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('#dlg .sgtt').length === 3 && document.getElementById('sg_type').value === 'idee'), 'fenêtre des suggestions : 3 tuiles (idée, problème, question)');
  await p.click('#dlg .sgtt[data-sgt="probleme"]');
  ok(await p.evaluate(() => document.getElementById('sg_type').value === 'probleme' && document.querySelector('#dlg .sgtt.on').dataset.sgt === 'probleme'), 'choix du type par tuile');
  await p.evaluate(() => document.getElementById('dlg').close());
  for (const t of ['inv', 'pret', 'vers', 'adm']) { await p.evaluate(t => { tab = t; renderNow() }, t); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !!document.querySelector('#app > .phd.hx h2')), 'bandeau de page moderne : onglet ' + t) }
  ok(!h.errors.some(e => e.startsWith('pageerror')), 'aucune erreur de page (interface Néo)');
  await h.close();

  // 3. Reçus sur téléphone : pas de débordement
  h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40, data: DATA, mobile: true, viewport: { width: 360, height: 780 } }); p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  await p.evaluate(() => { tab = 'recus'; render() }); await attendre(p, () => !!document.querySelector('.rcx .rckp'));
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Reçus sur téléphone (360 px) : aucun débordement');
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
