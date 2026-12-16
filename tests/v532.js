// 5.32 : numéros VERS, PV et CTRL attribués par le serveur (numero_suivant) ; fiche lue juste avant mise à jour sans insertion refusée (plus de 409 à chaque connexion).
// Le serveur est simulé ; la fonction numero_suivant a été vérifiée sur la base par un essai annulé.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
(async () => {
  const root = path.resolve(__dirname, '..');
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8'), admin = fs.readFileSync(path.join(root, 'js/admin.js'), 'utf8'), archives = fs.readFileSync(path.join(root, 'js/archives.js'), 'utf8');

  // 1. lecture du code
  ok(/async function freeNum\(c,p,a\)\{[^\n]*sb\.rpc\("numero_suivant",\{p_prefixe:p\}\)/.test(noyau), 'freeNum demande le numéro au serveur (numero_suivant)');
  ok(!/function nextNum\(/.test(noyau + admin + archives) && !/nextNum\(/.test(noyau + admin + archives), 'plus aucun calcul local du numéro (nextNum retiré)');
  ok(/async set\(o,opt\)\{/.test(noyau) && /\(opt&&opt\.existe\)/.test(noyau), 'set accepte l’option « existe » (mise à jour directe)');
  ok(/await r\.set\(\{[^\n]*\},\{existe:s\.exists\}\)/.test(noyau), 'journal des connexions : mise à jour directe si la fiche existe');
  ok(/ref\.set\(\{[^\n]*\},\{existe:!!\(sn&&sn\.exists\)\}\)/.test(admin), 'profil : mise à jour directe de la fiche de connexion si elle existe');
  ok((admin.match(/freeNum\(/g) || []).length >= 2 && (archives.match(/freeNum\(/g) || []).length >= 2, 'versements, propositions, PV et contrôles passent tous par freeNum');

  // 2. dans la page
  const patchs = [];
  const h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40, rest: { '/rest/v1/documents': (m, b, S) => { patchs.push([m, S.get('collection'), S.get('id')]); return m === 'PATCH' ? [{ id: (S.get('id') || '').replace('eq.', '') }] : [] } } });
  const p = h.page;
  // 5.32b : ouvrir la page (oubli de la première livraison : sans elle, freeNum n'existe pas et l'essai échoue)
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME() && typeof freeNum === 'function', null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(800);
  const an = new Date().getFullYear();
  const r = await p.evaluate(async () => { const o = []; for (const x of ['VERS', 'VERS', 'PV', 'CTRL']) o.push(await freeNum('x', x, 0)); return o });
  ok(JSON.stringify(r) === JSON.stringify(['VERS-' + an + '-001', 'VERS-' + an + '-002', 'PV-' + an + '-001', 'CTRL-' + an + '-001']), 'numéros reçus du serveur, jamais deux fois le même : ' + r.join(', '));
  ok(h.MF.log.filter(x => /^rpc:numero_suivant:/.test(x)).length === 4, 'un appel au serveur par numéro');
  const avant = h.MF.log.filter(x => /^insert:/.test(x)).length;
  await p.evaluate(async () => { await db.doc('connexions/essai532').set({ n: 2 }, { existe: true }) });
  ok(h.MF.log.filter(x => /^insert:/.test(x)).length === avant && patchs.some(x => x[0] === 'PATCH' && /essai532/.test(x[2] || '')), 'fiche existante : mise à jour directe, aucune insertion refusée');
  await h.close();

  // 3. serveur indisponible ou refus : pas de numéro inventé
  for (const [nom, statut, corps] of [['refus du serveur', 400, { code: 'P0001', message: 'Réservé au Service Archivage' }], ['réponse invalide', 200, 'XX-1']]) {
    const h2 = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40 }); const p2 = h2.page;
    await p2.route(/\/rest\/v1\/rpc\/numero_suivant/, r => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } }) : r.fulfill({ status: statut, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(corps) }));
    await p2.goto(h2.origin + '/'); await p2.waitForFunction(() => window.SBME && window.SBME() && typeof freeNum === 'function', null, { timeout: 25000 }).catch(() => { }); await p2.waitForTimeout(600);
    const e = await p2.evaluate(async () => { try { await freeNum('versements', 'VERS', 0); return 'aucune erreur' } catch (x) { return 'erreur' } });
    ok(e === 'erreur', nom + ' : aucun numéro attribué, l’enregistrement s’arrête avec un message');
    ok(!erreurs(h2).length, nom + ' : aucune erreur de script' + (erreurs(h2)[0] ? ' — ' + erreurs(h2)[0] : ''));
    await h2.close();
  }
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
