// 5.39 : préchargement lancé en même temps que l'enregistrement de l'appareil quand celui-ci est déjà accepté ;
// feuille de style allégée (déclarations écrasées et sélecteurs sans classe retirés).
const { launch, UID } = require('./harness');
const DEV = '0123456789abcdef0123456789abcdef', CLE = require('crypto').createHash('sha256').update('nita-dev|' + UID + '|' + DEV).digest('hex').slice(0, 32);   // 5.40 : repère = empreinte
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const ATTENTE = 1500;   // appareil_vu répond lentement : on voit si le préchargement l'attend ou non

async function scenario(root, ls, reponse) {
  const h = await launch({ root, mfa: 'aal2', mobile: false, viewport: { width: 1280, height: 800 }, ls }); const p = h.page;
  const t = { av: null, avFin: null, lot: [], docs: null };
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.route(/\/rest\/v1\/rpc\/appareil_vu/, r => { if (r.request().method() === 'OPTIONS') return r.fallback(); t.av = Date.now();
    setTimeout(() => { t.avFin = Date.now(); r.fulfill({ status: 200, headers: H, body: JSON.stringify(reponse) }).catch(() => { }) }, ATTENTE) });
  p.on('request', q => { const u = q.url(); if (q.method() === 'OPTIONS') return;
    if (/\/rpc\/demarrage_lot/.test(u)) t.lot.push(Date.now());
    if (!t.docs && /\/rest\/v1\/documents\?.*collection=eq\.docs/.test(u)) t.docs = Date.now() });
  await p.goto(h.origin + '/');
  return { h, p, t };
}

(async () => {
  const root = path.resolve(__dirname, '..'), lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  const noy = lire('js/noyau.js'), cpl = lire('js/complements.js'), css = lire('css/app.css');

  // 1. Code
  ok(/const DEV_OK="nita_dev_ok"/.test(noy) && /devOk=localStorage\.getItem\(DEV_OK\)===devKey/.test(noy), 'repère local nita_dev_ok propre au compte et à l’appareil (empreinte, 5.40)');
  ok(/const prefTot=!!\(window\.PLATFORM_SB&&session&&devOk&&!attendCode\);if\(prefTot\)prefetch\(PREF_ALL\);/.test(noy) && noy.indexOf('if(prefTot)prefetch') < noy.indexOf('await enregistrer()'), 'préchargement lancé avant la réponse de appareil_vu seulement si l’appareil est déjà accepté');
  ok(/async function loadMe\(session,dejaLancee,dejaPref\)\{\s*if\(!dejaPref\)prefetch\(PREF_ALL\)/.test(noy) && /loadMe\(session,moiP,prefTot\|\|attendCode\)/.test(noy), 'pas de second préchargement après la lecture du compte');
  ok(/autorise===false\)\{try\{localStorage\.removeItem\(DEV_OK\)\}catch\(e\)\{\}for\(const k in PREF\)delete PREF\[k\]/.test(noy), 'appareil refusé : repère effacé et préchargement abandonné');
  ok(/if\(\/-\/\.test\(localStorage\.getItem\("nita_dev_ok"\)/.test(cpl), 'déconnexion : ancien repère en clair effacé, empreinte gardée (5.40)');
  // 2. Feuille de style
  ok(css.length < 150000, 'feuille de style allégée (' + Math.round(css.length / 1024) + ' Ko, 153 Ko en 5.38)');
  ok(!/(^|[}\s,])\.(ltf|lth|ltpb|ltpr|ltpd|chip|gxd-tt|hxt)\b/.test(css), 'sélecteurs sans classe dans le code retirés (anciennes lettres, GED)');
  ok(/5\.38 – Thème « Clarté »/.test(css) && /:root\{/.test(css) && /@font-face/.test(css), 'couches de style conservées (Clarté, variables, polices)');

  // 3. Appareil déjà accepté : le préchargement n'attend pas appareil_vu
  { const { h, p, t } = await scenario(root, { nita_appareil: DEV, nita_dev_ok: CLE }, { nouveau: false, autorise: true });
    await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }); await p.waitForTimeout(1200);
    ok(t.av && t.lot.length && t.lot[0] < t.avFin, 'appareil accepté : lecture groupée partie sans attendre appareil_vu (' + (t.avFin - t.lot[0]) + ' ms avant sa réponse)');
    ok(t.docs && t.docs < t.avFin, 'appareil accepté : inventaire demandé pendant l’enregistrement de l’appareil');
    ok(t.lot.length === 1, 'une seule lecture groupée au démarrage (' + t.lot.length + ')');
    ok(await p.evaluate(() => !!document.querySelector('#app .kpi')), 'tableau de bord affiché');
    ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'aucune erreur de script');
    await h.close(); }

  // 4. Appareil nouveau : comportement d'avant, puis repère posé
  { const { h, p, t } = await scenario(root, { nita_appareil: DEV }, { nouveau: true, autorise: true });
    await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }); await p.waitForTimeout(1200);
    ok(t.lot.length === 1 && t.lot[0] >= t.avFin && (!t.docs || t.docs >= t.avFin), 'appareil nouveau : le préchargement attend appareil_vu');
    ok((await p.evaluate(() => localStorage.getItem('nita_dev_ok'))) === CLE, 'appareil accepté : repère posé pour ce compte (empreinte)');
    await h.close(); }

  // 5. Repère d'un autre compte : traité comme un appareil nouveau
  { const { h, p, t } = await scenario(root, { nita_appareil: DEV, nita_dev_ok: '99999999-0000-4000-8000-000000000000' }, { nouveau: false, autorise: true });
    await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }); await p.waitForTimeout(800);
    ok(t.lot.length === 1 && t.lot[0] >= t.avFin, 'repère d’un autre compte : le préchargement attend appareil_vu');
    await h.close(); }

  // 6. Appareil devenu refusé : écran de blocage, repère effacé
  { const { h, p } = await scenario(root, { nita_appareil: DEV, nita_dev_ok: CLE }, { nouveau: false, autorise: false });
    await p.waitForFunction(() => /n’est pas autorisé/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => { });
    ok(/n’est pas autorisé pour ce compte/.test(await p.evaluate(() => document.body.innerText)), 'appareil refusé : écran de blocage');
    ok((await p.evaluate(() => localStorage.getItem('nita_dev_ok'))) === null, 'appareil refusé : repère effacé');
    ok(!(await p.evaluate(() => !!(window.SBME && window.SBME() && document.querySelector('#app .kpi')))), 'appareil refusé : aucune donnée affichée');
    await h.close(); }

  console.log(pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
