// 5.40 : rien n'est envoyé avant le code de double vérification ; appareil enregistré et repère posé juste après le code ;
// repère « appareil déjà accepté » = empreinte (compte + appareil), gardé à la déconnexion.
const { launch, UID } = require('./harness');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const DEV = 'fedcba9876543210fedcba9876543210', CLE = crypto.createHash('sha256').update('nita-dev|' + UID + '|' + DEV).digest('hex').slice(0, 32);
const ATTENTE = 1200;

async function ouvrir(root, o) {
  const h = await launch(Object.assign({ root, mobile: false, viewport: { width: 1280, height: 800 } }, o.launch)); const p = h.page;
  const t = { av: [], avFin: [], lot: [], docs: [], code: null, avant: [] };
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.route(/\/rest\/v1\/rpc\/appareil_vu/, r => { if (r.request().method() === 'OPTIONS') return r.fallback(); t.av.push(Date.now());
    setTimeout(() => { t.avFin.push(Date.now()); r.fulfill({ status: 200, headers: H, body: JSON.stringify(o.reponse || { nouveau: false, autorise: true }) }).catch(() => { }) }, ATTENTE) });
  p.on('request', q => { const u = q.url(); if (q.method() === 'OPTIONS') return;
    if (/\/rpc\/demarrage_lot/.test(u)) t.lot.push(Date.now());
    if (/\/rest\/v1\/documents\?.*collection=eq\.docs/.test(u)) t.docs.push(Date.now());
    if (/\/auth\/v1\/factors\/[^/]+\/verify/.test(u)) t.code = Date.now();
    if (/\/rest\/v1\//.test(u) && t.code === null) t.avant.push(u.replace(/^.*\/rest\/v1\//, '').split('?')[0]) });
  await p.goto(h.origin + '/');
  return { h, p, t };
}
const saisirCode = async p => { const c = await p.waitForSelector('#sb_code', { timeout: 25000 }).catch(() => null); if (c) { await c.fill('123456'); await p.keyboard.press('Enter') } return !!c };
const pret = p => p.waitForFunction(() => window.SBME && window.SBME() && document.querySelector('#app .kpi'), null, { timeout: 30000 }).catch(() => null);

(async () => {
  const root = path.resolve(__dirname, '..'), lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  const noy = lire('js/noyau.js'), cpl = lire('js/complements.js');

  // 1. Code
  ok(/async function cleDev\(uid\)\{try\{const b=await crypto\.subtle\.digest\("SHA-256"/.test(noy), 'repère = empreinte SHA-256 du couple compte + appareil');
  ok(/async function codeAttendu\(\)\{try\{const \{data\}=await sb\.auth\.mfa\.getAuthenticatorAssuranceLevel\(\);return !!\(data&&data\.currentLevel==="aal1"&&data\.nextLevel==="aal2"\)/.test(noy), 'code attendu lu sur l’appareil (niveau de la session), sans requête');
  ok(/if\(window\.PLATFORM_SB&&session&&!attendCode\)\{if\(!\(await enregistrer\(\)\)\)return\}/.test(noy), 'appareil non enregistré avant le code');
  ok(/if\(attendCode\)\{[^}]*for\(const k in PREF\)delete PREF\[k\];\s*if\(devOk\)prefetch\(PREF_ALL\);\s*if\(!\(await enregistrer\(\)\)\)return;\s*if\(!devOk\)prefetch\(PREF_ALL\);/.test(noy), 'après le code : mêmes règles qu’à l’ouverture (repère → en même temps, sinon après)');
  ok(/APP_VER="22 déc\. 2026 – [^"]+ 5\.40"/.test(noy) && /5\.40/.test(lire('index.html')), 'numéro de version 5.40');
  ok(!/"nita_dev_ok"\]\.forEach/.test(cpl) && /if\(\/-\/\.test\(localStorage\.getItem\("nita_dev_ok"\)/.test(cpl), 'déconnexion : empreinte gardée, ancien repère en clair effacé');

  // 2. Matin : session ouverte par mot de passe ou Face ID, code attendu, repère présent
  { const { h, p, t } = await ouvrir(root, { launch: { role: 'admin', mfa: 'verified', ls: { nita_appareil: DEV, nita_dev_ok: CLE } } });
    const vu = await saisirCode(p); await pret(p); await p.waitForTimeout(ATTENTE + 600);
    ok(vu, 'écran du code affiché');
    ok(!t.avant.some(u => /appareil_vu|demarrage_lot|^documents/.test(u)), 'avant le code : ni enregistrement de l’appareil ni demande de données (' + (t.avant.join(', ') || 'rien') + ')');
    ok(t.av.length === 1 && t.av[0] > t.code, 'après le code : appareil enregistré une seule fois (' + t.av.length + ')');
    ok(t.lot.length === 1 && t.lot[0] > t.code && t.lot[0] < t.avFin[0], 'après le code : données demandées sans attendre l’appareil (' + (t.avFin[0] - t.lot[0]) + ' ms avant sa réponse)');
    ok(t.docs.length && t.docs[0] < t.avFin[0], 'après le code : inventaire demandé en même temps');
    ok(await p.evaluate(() => localStorage.getItem('nita_dev_ok')) === CLE, 'repère toujours présent (empreinte)');
    ok(await p.evaluate(() => !!document.querySelector('#app .kpi')), 'tableau de bord affiché');
    ok(!h.errors.filter(e => /pageerror|integrity/.test(e)).length, 'aucune erreur de script, tous les fichiers acceptés (empreintes SRI)');
    await h.close(); }

  // 3. Première connexion sur cet appareil : code attendu, pas de repère → données après l'appareil, puis repère posé
  { const { h, p, t } = await ouvrir(root, { launch: { role: 'admin', mfa: 'verified', ls: { nita_appareil: DEV } } });
    await saisirCode(p); await pret(p); await p.waitForTimeout(400);
    ok(t.av.length === 1 && t.lot.length === 1 && t.lot[0] >= t.avFin[0], 'sans repère : données demandées après l’enregistrement de l’appareil');
    ok(await p.evaluate(() => localStorage.getItem('nita_dev_ok')) === CLE, 'repère posé juste après le code');
    const v = await p.evaluate(() => localStorage.getItem('nita_dev_ok') || '');
    ok(/^[0-9a-f]{32}$/.test(v) && !v.includes(UID.replace(/-/g, '').slice(0, 8)), 'aucun identifiant du compte lisible dans le repère');
    await h.close(); }

  // 4. Appareil refusé après le code
  { const { h, p } = await ouvrir(root, { launch: { role: 'admin', mfa: 'verified', ls: { nita_appareil: DEV, nita_dev_ok: CLE } }, reponse: { nouveau: false, autorise: false } });
    await saisirCode(p);
    await p.waitForFunction(() => /n’est pas autorisé/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => { });
    ok(/n’est pas autorisé pour ce compte/.test(await p.evaluate(() => document.body.innerText)), 'refus après le code : écran de blocage');
    ok(await p.evaluate(() => localStorage.getItem('nita_dev_ok')) === null, 'refus après le code : repère effacé');
    await h.close(); }

  // 5. Session déjà vérifiée (réouverture) : comportement de la 5.39
  { const { h, p, t } = await ouvrir(root, { launch: { role: 'admin', mfa: 'aal2', ls: { nita_appareil: DEV, nita_dev_ok: CLE } } });
    await pret(p); await p.waitForTimeout(ATTENTE + 300);
    ok(t.av.length === 1 && t.lot.length === 1 && t.lot[0] < t.avFin[0], 'session vérifiée + repère : données en même temps que l’appareil');
    await h.close(); }

  // 6. Rôles sans code : enregistrement à l'ouverture, comme avant
  for (const role of ['demandeur', 'responsable', 'lecteur']) {
    const { h, p, t } = await ouvrir(root, { launch: { role, mfa: 'none', perimDir: 'Direction Finance et Comptabilité', perimSrv: 'Service Finance et Comptabilité', ls: { nita_appareil: DEV, nita_dev_ok: CLE } } });
    await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 30000 }).catch(() => { }); await p.waitForTimeout(ATTENTE + 300);
    ok(t.av.length === 1 && t.lot.length === 1 && t.lot[0] < t.avFin[0], role + ' : appareil enregistré à l’ouverture, données en même temps (repère)');
    await h.close();
  }

  // 7. Observateur sur un appareil sans repère : les données attendent l'appareil (verrou d'appareil)
  { const { h, p, t } = await ouvrir(root, { launch: { role: 'observateur', mfa: 'none', ls: { nita_appareil: DEV } } });
    await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 30000 }).catch(() => { }); await p.waitForTimeout(300);
    ok(t.av.length === 1 && t.lot.length === 1 && t.lot[0] >= t.avFin[0], 'observateur, appareil nouveau : données après l’enregistrement de l’appareil');
    await h.close(); }

  // 8. Déconnexion d'un appareil non personnel : empreinte gardée, ancien repère en clair effacé
  { const { h, p } = await ouvrir(root, { launch: { role: 'admin', mfa: 'aal2', ls: { nita_appareil: DEV } } });
    await pret(p);
    const r = await p.evaluate(async cle => { localStorage.removeItem('arch_perso');
      localStorage.setItem('nita_dev_ok', cle); await window.localWipe(); const a = localStorage.getItem('nita_dev_ok');
      localStorage.setItem('nita_dev_ok', '11111111-2222-4333-8444-555555555555'); await window.localWipe(); const b = localStorage.getItem('nita_dev_ok');
      return [a, b] }, CLE);
    ok(r[0] === CLE, 'déconnexion : repère (empreinte) gardé');
    ok(r[1] === null, 'déconnexion : ancien repère 5.39 (identifiant en clair) effacé');
    await h.close(); }

  console.log(pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
