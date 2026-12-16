// 5.34 : démarrage plus rapide après la connexion.
// - les petites collections et les repères arrivent en une seule requête (demarrage_lot), l'inventaire garde ses pages ;
// - si la fonction manque côté serveur, chaque collection est relue comme avant ;
// - le préchargement attend toujours l'enregistrement de l'appareil (verrou de l'observateur) ;
// - le code de double vérification n'est envoyé qu'une fois, sans relire la liste des facteurs ;
// - la liste des inscriptions n'est lue qu'une fois au démarrage.
const { launch } = require('./harness');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const PETITES = ['prets', 'demandes', 'destructions', 'controles', 'versements', 'directions', 'services', 'copies', 'journal', 'isad', 'lots'];
function suivre(p) {
  const L = [], t0 = Date.now();
  p.on('request', q => { const u = q.url(); if (/\/rest\/v1|\/auth\/v1/.test(u)) L.push({ t: Date.now() - t0, m: q.method(), u: decodeURIComponent(u.replace(/^https?:\/\/[^/]+/, '')) }) });
  return L;
}
const pret = p => p.waitForFunction(() => document.querySelector('.kpi'), null, { timeout: 30000 }).then(() => true, () => false);
(async () => {
  const root = path.resolve(__dirname, '..');

  // 1. ouverture normale (session déjà vérifiée)
  let h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 1672 }); let p = h.page; let L = suivre(p);
  await p.goto(h.origin + '/'); let vu = await pret(p); await p.waitForTimeout(2500);
  const lots = L.filter(x => /rpc\/demarrage_lot/.test(x.u)), petites = L.filter(x => /\/rest\/v1\/documents\?/.test(x.u) && PETITES.some(c => x.u.includes('collection=eq.' + c + '&')));
  const reperes = L.filter(x => /select=updated_at&collection=eq\./.test(x.u)), docs = L.filter(x => /collection=eq\.docs&order=id/.test(x.u));
  ok(vu, 'tableau de bord affiché');
  ok(lots.length === 1, 'une seule lecture groupée au démarrage (' + lots.length + ')');
  ok(petites.length === 0, 'aucune lecture séparée des petites collections (' + petites.length + ')');
  ok(reperes.length === 0, 'aucune demande séparée de repère de mise à jour (' + reperes.length + ')');
  ok(docs.length >= 2, 'inventaire lu par pages (' + docs.length + ' pages)');
  const av = L.find(x => /rpc\/appareil_vu/.test(x.u)), lt = lots[0];
  ok(av && lt && av.t <= lt.t, 'le préchargement part après l’enregistrement de l’appareil');
  const ins = L.filter(x => /\/rest\/v1\/inscriptions\?/.test(x.u));
  ok(ins.length === 1, 'liste des inscriptions lue une seule fois (' + ins.length + ')');
  const avant = L.length;
  const n = await p.evaluate(async () => { const db = await window.PLATFORM.db(); return await new Promise(r => { const off = db.collection('prets').onSnapshot(s => { r(s.size != null ? s.size : (s.docs || []).length); try { off() } catch (e) { } }) }) }).catch(() => -1);
  ok(n > 0, 'les prêts reçus par la lecture groupée sont bien disponibles (' + n + ')');
  ok(!erreurs(h).length, 'aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
  await h.close();

  // 2. serveur sans la fonction : relecture collection par collection, comme avant
  h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 300 }); p = h.page; L = suivre(p);
  await p.route('**/rest/v1/rpc/demarrage_lot', r => r.fulfill({ status: 404, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.demarrage_lot' }) }));
  await p.goto(h.origin + '/'); vu = await pret(p); await p.waitForTimeout(2000);
  const sep = L.filter(x => /\/rest\/v1\/documents\?/.test(x.u) && x.u.includes('collection=eq.prets&'));
  ok(vu && sep.length >= 1, 'fonction absente : les collections sont relues une par une et le tableau de bord s’affiche');
  ok(!erreurs(h).length, 'fonction absente : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
  await h.close();

  // 3. double vérification : un seul envoi du code, sans relire les facteurs
  h = await launch({ root, role: 'admin', mfa: 'verified', nDocs: 300 }); p = h.page; L = suivre(p);
  await p.goto(h.origin + '/');
  const champ = await p.waitForSelector('#sb_code', { timeout: 25000 }).catch(() => null);
  ok(!!champ, 'écran du code affiché');
  if (champ) {
    await p.waitForTimeout(300); const t = L.length;
    await champ.fill('123456'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter');
    vu = await pret(p); await p.waitForTimeout(800);
    const apres = L.slice(t);
    const ch = apres.filter(x => /factors\/[^/]+\/challenge/.test(x.u)).length, ve = apres.filter(x => /factors\/[^/]+\/verify/.test(x.u)).length, us = apres.filter(x => /\/auth\/v1\/user/.test(x.u) && x.m === 'GET').length;
    ok(ch === 1 && ve === 1, 'code envoyé une seule fois malgré saisie automatique + Entrée ×2 (' + ch + ' défi, ' + ve + ' vérification)');
    ok(us === 0, 'pas de relecture de la liste des facteurs au moment du code (' + us + ')');
    ok(vu, 'tableau de bord affiché après le code');
    ok(apres.filter(x => /rpc\/demarrage_lot/.test(x.u)).length === 1, 'après le code : une seule lecture groupée');
  }
  ok(!erreurs(h).length, 'double vérification : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
  await h.close();

  // 4. observateur et responsable : démarrage normal
  for (const role of ['observateur', 'responsable']) {
    h = await launch({ root, role, mfa: 'none', nDocs: 200 }); p = h.page; L = suivre(p);
    await p.goto(h.origin + '/'); vu = await pret(p); await p.waitForTimeout(1200);
    ok(vu && L.filter(x => /rpc\/demarrage_lot/.test(x.u)).length === 1, role + ' : tableau de bord affiché avec la lecture groupée');
    ok(!erreurs(h).length, role + ' : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close();
  }

  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
