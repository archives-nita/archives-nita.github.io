// 5.03c : une vérification d'intégrité laisse deux lignes au journal (lecture inscrite par le serveur, résultat inscrit par la page).
// Le journal garde les deux ; l'historique du document et le journal de la GED n'affichent que la ligne du résultat.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(0[3-9]|[1-9]\d)[a-z]?"/.test(noyau) && !/5\.03b?"/.test(noyau.match(/const APP_VER="[^"]*"/)[0]), "version 5.03c ou suivante dans js/noyau.js");
  ok(/rows=gjFusion\(await gq\(sb\.from\("ged_journal"\)/.test(ged), 'historique du document : lignes fusionnées');
  ok(/R\.data=\{per,sc,files,jr:gjFusion\(jr\)\}/.test(ged), 'journal de la GED (rapports) : lignes fusionnées');
  ok(/gR2\("lien",\{chemin:f\.chemin,usage:"verification"\}\)/.test(ged), 'la lecture pour vérification passe toujours par le serveur (journal impossible à contourner)');

  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 40 }); const p = h.page;
  const U = 'u-1', V = 'u-2';
  const J = [
    { id: 6, t: '2026-12-03T16:50:00Z', action: 'verification', nom: 'B', user_id: U, fichier: 'v2-doc', detail: 'contrat.pdf' },          // lecture sans résultat (vérification annulée) : gardée
    { id: 5, t: '2026-12-03T16:48:09Z', action: 'verification', nom: 'B', user_id: U, fichier: 'v2-doc', detail: 'contrat.pdf · conforme' },
    { id: 4, t: '2026-12-03T16:48:07Z', action: 'verification', nom: 'B', user_id: U, fichier: 'v2-doc', detail: 'contrat.pdf' },          // doublon : masqué
    { id: 3, t: '2026-12-03T16:40:00Z', action: 'verification', nom: 'C', user_id: V, fichier: 'v2-doc', detail: 'contrat.pdf' },          // autre personne : gardée
    { id: 2, t: '2026-12-03T16:30:00Z', action: 'consultation', nom: 'B', user_id: U, fichier: 'v2-doc', detail: 'contrat.pdf' },
    { id: 1, t: '2026-12-01T09:00:00Z', action: 'depot', nom: 'A', user_id: V, fichier: 'v1-doc', detail: 'contrat.pdf' }];
  await p.route(/\/rest\/v1\/ged_fichiers\?.*lignee=eq\./, r => r.fulfill({ status: 200, headers: H, body: JSON.stringify([{ id: 'v1-doc' }, { id: 'v2-doc' }]) }));
  await p.route(/\/rest\/v1\/ged_journal\?/, r => r.fulfill({ status: 200, headers: H, body: JSON.stringify(J) }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  const r = await p.evaluate(async (J) => {
    G.srv = 'srvA'; G.F = []; G.RC = [{ id: 'v2-doc', lignee: 'L1', version: 2, service_id: 'srvB', nom: 'contrat.pdf', courant: true, statut: 'actif' }];
    let z = document.getElementById('g_hist'); if (!z) { z = document.createElement('div'); z.id = 'g_hist'; document.body.appendChild(z) }
    await gedHist('v2-doc');
    return { lignes: z.querySelectorAll('tr').length, verif: (z.textContent.match(/Vérification d’intégrité/g) || []).length, conforme: /conforme/.test(z.textContent), ids: gjFusion(J).map(j => j.id), vide: gjFusion([]).length, nul: gjFusion(null).length };
  }, J);
  ok(JSON.stringify(r.ids) === '[6,5,3,2,1]', 'fusion : seul le doublon (lecture suivie du résultat) est masqué (' + r.ids.join(',') + ')');
  ok(r.lignes === 5 && r.verif === 3 && r.conforme, 'historique : 5 lignes, le résultat « conforme » affiché (' + r.lignes + ' lignes)');
  ok(r.vide === 0 && r.nul === 0, 'journal vide ou absent : aucune erreur');
  ok(!erreurs(h).length, 'aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
