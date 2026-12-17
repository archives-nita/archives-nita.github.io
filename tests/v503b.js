// 5.03b : historique d'un document de la GED ouvert depuis « Récents », les favoris ou la recherche.
// Avant : la page demandait le journal de l'espace AFFICHÉ et des versions déjà chargées -> « Aucune action enregistrée ».
// Après : espace du document lui-même et toutes ses versions (lignée) lues sur le serveur.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(0[3-9]|[1-9]\d)[a-z]?"/.test(noyau) && !/5\.03"/.test(noyau.match(/const APP_VER="[^"]*"/)[0]), "version 5.03b ou suivante dans js/noyau.js");
  ok(/capture:"Tentative de capture d’écran"/.test(ged), 'journal de la GED : libellé « Tentative de capture d’écran »');
  ok(!/eq\("service_id",G\.srv\)\.in\("fichier",G\.F\./.test(ged), 'historique : plus de filtre sur l’espace affiché ni sur la liste chargée');

  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  const req = [];
  await p.route(/\/rest\/v1\/ged_fichiers\?.*lignee=eq\./, r => { req.push(decodeURIComponent(r.request().url()));
    return r.fulfill({ status: 200, headers: H, body: JSON.stringify([{ id: 'v1-doc' }, { id: 'v2-doc' }]) }) });
  await p.route(/\/rest\/v1\/ged_journal\?/, r => { const u = decodeURIComponent(r.request().url()); req.push(u);
    const bon = /service_id=eq\.srvB/.test(u) && /v1-doc/.test(u) && /v2-doc/.test(u);
    return r.fulfill({ status: 200, headers: H, body: JSON.stringify(bon ? [{ id: 1, t: '2026-12-03T10:00:00Z', action: 'capture', nom: 'Essai TEST', detail: 'contrat.pdf' }, { id: 2, t: '2026-12-01T09:00:00Z', action: 'depot', nom: 'Essai TEST', detail: 'contrat.pdf' }] : []) }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  // Document d'un autre espace (srvB), connu seulement par « Récents » : absent de G.F, espace affiché = srvA
  const txt = await p.evaluate(async () => { G.srv = 'srvA'; G.F = []; G.RC = [{ id: 'v2-doc', lignee: 'L1', version: 2, service_id: 'srvB', nom: 'contrat.pdf', courant: true, statut: 'actif' }];
    let z = document.getElementById('g_hist'); if (!z) { z = document.createElement('div'); z.id = 'g_hist'; document.body.appendChild(z) }
    await gedHist('v2-doc'); return z.textContent });
  ok(req.some(u => /ged_fichiers\?.*lignee=eq\.L1/.test(u)), 'versions du document lues sur le serveur (lignée)');
  ok(req.some(u => /ged_journal\?.*service_id=eq\.srvB/.test(u)) && !req.some(u => /ged_journal\?.*service_id=eq\.srvA/.test(u)), 'journal demandé pour l’espace du document (srvB), pas l’espace affiché');
  ok(/Tentative de capture d’écran/.test(txt) && /Dépôt/.test(txt) && !/Aucune action/.test(txt), 'historique affiché avec ses actions (' + txt.slice(0, 60) + '…)');

  // Erreur réseau : message clair, pas d'erreur JavaScript
  await p.unroute(/\/rest\/v1\/ged_journal\?/); await p.route(/\/rest\/v1\/ged_journal\?/, r => r.fulfill({ status: 500, headers: H, body: '{"message":"panne"}' }));
  const t2 = await p.evaluate(async () => { await gedHist('v2-doc'); return document.getElementById('g_hist').textContent });
  ok(/indisponible/.test(t2), 'panne du serveur : « Historique indisponible », sans blocage');
  ok(!erreurs(h).length, 'aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
