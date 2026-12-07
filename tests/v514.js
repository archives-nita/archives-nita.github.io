// 5.14 : tableau de bord plus clair – un seul chiffre « Documents archivés » (avec sa portée),
// case « Demandes à traiter » pour le Service Archivage, carte « Mes dernières demandes » avec accès à l'historique
// pour les demandeurs, boutons de l'administrateur renommés (« Remise directe », « Délivrer une copie »).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const UID = '11111111-2222-4333-8444-555555555555';
const dem = (i, st, mode) => ({ id: 'dm' + i, data: { docId: 'd000001', docLabel: 'Document de test ' + i, items: [{ id: 'd000001', label: 'Document de test ' + i }], nom: 'Essai TEST', srv: 'Service test', mode, objet: 'Objet ' + i, motif: 'Motif', sou: '2026-12-0' + i, statut: st, par: UID, creeLe: '2026-12-0' + i } });
const DATA = { demandes: [dem(1, 'traitee', 'Consultation sur place'), dem(2, 'refusee', 'Copie scannée'), dem(3, 'validee', 'Prêt'), dem(4, 'a_valider', 'Copie scannée')] };
const pret = async p => { await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500); };

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(1[4-9]|[2-9]\d)[a-z]?"/.test(noyau), 'version 5.14 ou suivante dans js/noyau.js');

  // ---- administrateur ----
  let h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40, data: DATA }); let p = h.page;
  await p.goto(h.origin + '/'); await pret(p);
  let r = await p.evaluate(() => { const k = [...document.querySelectorAll('#app .kpi')].map(x => x.textContent.replace(/\s+/g, ' ').trim()); const q = [...document.querySelectorAll('.row.qa button')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.textContent.trim()); return { k, q, n: docs.filter(d => d.statut !== 'detruit').length, mes: !!document.querySelector('.mdem') } });
  ok(r.k.some(t => /Documents archivés/i.test(t) && /tous services confondus/i.test(t) && t.includes(String(r.n))), 'administrateur : « Documents archivés – tous services confondus » (' + r.n + ')');
  ok(!r.k.some(t => /Entrées d’inventaire|Unités archivées/i.test(t)), 'administrateur : plus de double chiffre « Entrées d’inventaire » / « Unités archivées »');
  ok(r.k.some(t => /Demandes à traiter/i.test(t)), 'administrateur : case « Demandes à traiter »');
  ok(r.k.length === 4, 'administrateur : 4 cases (' + r.k.length + ')');
  ok(r.q.includes('Remise directe') && r.q.includes('Délivrer une copie') && !r.q.includes('Sortie directe'), 'administrateur : boutons « Remise directe » et « Délivrer une copie » (' + r.q.join(', ') + ')');
  ok(!r.mes, 'administrateur : pas de carte « Mes dernières demandes »');
  ok(!erreurs(h).length, 'administrateur : aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();

  // ---- demandeur ----
  h = await launch({ root, role: 'demandeur', mfa: 'none', mobile: true, nDocs: 40, data: DATA }); p = h.page;
  await p.goto(h.origin + '/'); await pret(p);
  r = await p.evaluate(() => { const k = [...document.querySelectorAll('#app .kpi')].map(x => x.textContent.replace(/\s+/g, ' ').trim()); const c = document.querySelector('.mdem'); const q = [...document.querySelectorAll('.row.qa button')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.textContent.trim()); return { k, q, mes: c ? c.textContent.replace(/\s+/g, ' ') : '', lignes: c ? c.querySelectorAll('.mdl').length : 0 } });
  ok(r.k.some(t => /Documents archivés/i.test(t) && /de votre (service|direction)/i.test(t)), 'demandeur : « Documents archivés – de votre service »');
  ok(r.k.some(t => /Mes demandes en cours/i.test(t)), 'demandeur : case « Mes demandes en cours »');
  ok(r.lignes === 3 && /Mes dernières demandes/.test(r.mes) && /4 au total/.test(r.mes), 'demandeur : carte « Mes dernières demandes » (3 lignes sur 4)');
  ok(/Reproduction/.test(r.mes) && /Consultation/.test(r.mes), 'demandeur : type de chaque demande affiché');
  ok(r.q.includes('Consultation') && r.q.includes('Reproduction'), 'demandeur : demande de consultation et de reproduction depuis l’accueil');
  await p.click('.mdem [data-a=tab][data-v=pret]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => tab === 'pret' && /Historique des demandes|Demandes de consultation/.test(document.getElementById('app').textContent)), 'demandeur : « Voir l’historique » ouvre ses demandes');
  ok(!erreurs(h).length, 'demandeur : aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();

  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
