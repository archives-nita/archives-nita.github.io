// 4.93 : page découpée en fichiers – mêmes écrans que la 4.92, CSP stricte respectée, SRI actif, cache du service worker par version.
// Usage : node tests/v493.js <dossier 4.93> [dossier 4.92 de référence, facultatif]
const { launch } = require('./harness');
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const SWV = (fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').match(/const V = "([^"]+)"/) || [])[1];
const reseau = p => p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
const pret = async p => { await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(1500) };
const ONGLETS = ['dash', 'inv', 'vers', 'pret', 'cons', 'isad', 'rap', 'team', 'adm'];
const csp = p => p.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)) });
// texte de chaque onglet (sans les heures et durées, qui changent d'une seconde à l'autre)
async function releve(root, mobile) {
  const h = await launch({ root, mfa: 'aal2', mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, nDocs: 400 });
  const p = h.page; await reseau(p); await csp(p); await p.goto(h.origin + '/'); await pret(p);
  const out = {};
  for (const v of ONGLETS) { await p.evaluate(v => { const b = document.querySelector(`nav button[data-v="${v}"]`); if (b) b.click() }, v); await p.waitForTimeout(700);
    out[v] = await p.evaluate(() => document.getElementById('app').innerText.replace(/\d{1,2}[:h]\d{2}(:\d{2})?/g, '#').replace(/il y a [^\n]*/g, '#').replace(/version [^\n]*\d+\.\d\d/g, 'version #').replace(/\d+ ?(ms|s|min)\b/g, '#')); }
  const info = await p.evaluate(() => ({ ver: typeof APP_VER === 'string' ? APP_VER : '', integres: [...document.scripts].filter(s => !s.src).length, csp: window.__csp, styles: getComputedStyle(document.body).fontFamily, cls: document.styleSheets.length }));
  const files = h.srvLog.filter(l => /\/(css|js)\//.test(l));
  const errors = h.errors.slice(); await h.close(); return { out, info, files, errors };
}
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), ref = process.argv[3] && path.resolve(process.argv[3]);
  for (const mobile of [false, true]) {
    const app = mobile ? 'téléphone' : 'ordinateur';
    const n = await releve(root, mobile);
    ok(/\d+\.\d\d[a-z]?$/.test(n.info.ver), app + ' : version ' + (n.info.ver || '').split(' ').pop() + ' chargée');
    ok(n.info.integres === 0, app + ' : aucun script intégré dans la page');
    ok(n.files.filter(l => !/\/js\/(outils|cours|recus|lettres|ged)\.js\?v=/.test(l)).length === 9 && ['css/app.css', 'js/navigateur.js', 'js/demarrage.js', 'js/ecran.js', 'js/noyau.js', 'js/archives.js', 'js/admin.js', 'js/lancement.js', 'js/complements.js'].every(f => n.files.some(l => l.includes('/' + f + '?v='))), app + ' : les 9 fichiers chargés avec leur numéro de version (' + n.files.length + ', outils d’administration à la demande compris)');
    ok(!n.info.csp.length, app + ' : aucune violation de la CSP ' + JSON.stringify(n.info.csp.slice(0, 3)));
    const err = n.errors.filter(e => !/net::ERR_FAILED|Failed to load resource|ERR_ABORTED|fonts/.test(e));
    ok(!err.length, app + ' : aucune erreur JavaScript ' + JSON.stringify(err.slice(0, 3)));
    ok(/Inter|Space|sans/i.test(n.info.styles) && Object.values(n.out).every(t => t.length > 20), app + ' : styles appliqués et 9 onglets affichés');
    if (ref) { const a = await releve(ref, mobile), diff = ONGLETS.filter(v => a.out[v] !== n.out[v]);
      ok(!diff.length, app + ' : écrans identiques à la 4.92 (onglets comparés : ' + ONGLETS.length + (diff.length ? ', différents : ' + diff.join(',') : '') + ')'); }
  }
  // SRI : un fichier modifié (ou d'une autre version) est refusé par le navigateur
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nita493-')); fs.cpSync(root, tmp, { recursive: true, filter: s => !/node_modules|\.git$/.test(s) });
  fs.appendFileSync(path.join(tmp, 'js/lancement.js'), '\nwindow.__pirate=1;\n');
  { const h = await launch({ root: tmp, mfa: 'aal2', mobile: false }); await reseau(h.page); await h.page.goto(h.origin + '/'); await h.page.waitForTimeout(2500);
    const r = await h.page.evaluate(() => ({ p: !!window.__pirate, noyau: typeof APP_VER === 'string' }));
    ok(!r.p && r.noyau && h.errors.some(e => /integrity|intégrité/i.test(e)), 'SRI : un fichier js modifié sans recalcul des empreintes est bloqué (le reste de la page n’exécute pas le code ajouté)');
    await h.close(); }
  // contrôle avant publication : un fichier modifié sans recalcul des empreintes fait échouer csp.js
  const c = spawnSync(process.execPath, [path.join(__dirname, 'csp.js'), path.join(tmp, 'index.html'), 'check'], { encoding: 'utf8' });
  ok(c.status !== 0 && /périmée : js\/lancement\.js/.test(c.stdout), 'contrôle GitHub : empreinte périmée détectée → publication refusée');
  // service worker : fichiers gardés par version, contrôle du contenu, purge des anciennes versions
  fs.cpSync(root, tmp, { recursive: true, filter: s => !/node_modules|\.git$/.test(s) });
  { const h = await launch({ root: tmp, mfa: 'aal2', mobile: true, sw: true }); const p = h.page; await reseau(p);
    await p.goto(h.origin.replace('127.0.0.1', 'localhost') + '/'); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => { });
    await p.waitForTimeout(2000);
    const k1 = await p.evaluate(async SWV => { const c = await caches.open(SWV); return (await c.keys()).map(r => new URL(r.url).pathname + new URL(r.url).search) }, SWV);
    ok(k1.filter(k => /\/(css|js)\/.*\?v=/.test(k) && !/\/js\/(outils|cours|recus|lettres|ged)\.js/.test(k)).length === 9, 'service worker : les 9 fichiers mis en cache à l’installation (' + k1.length + ' entrées)');
    // nouvelle version d'un fichier : nouvelle adresse, l'ancienne est retirée du cache
    fs.appendFileSync(path.join(tmp, 'js/admin.js'), '\n/* modification */\n'); spawnSync(process.execPath, [path.join(__dirname, 'csp.js'), path.join(tmp, 'index.html')]);
    const nv = (fs.readFileSync(path.join(tmp, 'index.html'), 'utf8').match(/js\/admin\.js\?v=([0-9a-f]+)/) || [])[1];
    await p.reload(); await p.waitForTimeout(2500); await p.reload(); await p.waitForTimeout(2500);
    const k2 = await p.evaluate(async SWV => { const c = await caches.open(SWV); return (await c.keys()).map(r => new URL(r.url).pathname + new URL(r.url).search) }, SWV);
    const adm = k2.filter(k => k.includes('/js/admin.js'));
    ok(adm.length === 1 && adm[0].endsWith(nv), 'service worker : nouvelle version gardée, ancienne retirée (' + JSON.stringify(adm) + ')');
    // un contenu qui ne correspond pas au numéro de version n'est jamais gardé
    const bad = await p.evaluate(async SWV => { const r = await fetch('js/ged.js?v=0000000000'); const c = await caches.open(SWV); return { st: r.status, garde: !!(await c.match('js/ged.js?v=0000000000')) } }, SWV);
    ok(bad.st === 200 && !bad.garde, 'service worker : contenu non conforme à la version jamais mis en cache');
    ok(await p.evaluate(() => typeof APP_VER === 'string'), 'service worker : application chargée depuis le cache');
    await h.close(); }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
