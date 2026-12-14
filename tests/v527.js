// 5.27 : mise à jour fiable sur téléphone.
// (1) le service worker demande toujours la page au réseau d'abord : après plusieurs versions publiées le même jour, le téléphone
//     n'affiche plus une page ancienne dont la feuille de style manque (page de connexion sans mise en forme) ;
// (2) le secours de mise en forme reconnaît une feuille refusée (avant : prise pour un succès), se relance après 2 minutes
//     au plus tôt, sans boucle de rechargement.
const { launch } = require('./harness');
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const reseau = p => p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
const style = p => p.evaluate(() => /Inter/.test(getComputedStyle(document.body).fontFamily));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  const sw = lire('sw.js'), nav = lire('js/navigateur.js'), noyau = lire('js/noyau.js');
  ok(/const APP_VER="[^"]*5\.(2[7-9]|[3-9]\d)[a-z]?"/.test(noyau), 'version 5.27 ou suivante dans js/noyau.js');
  ok(!/const V = "archives-v4\.94"/.test(sw), 'service worker : nouveau numéro de cache (l’ancien cache est supprimé à l’activation)');
  ok(/fetch\(e\.request\.url, \{ cache: "no-store"/.test(sw) && !/if \(hit\) \{ e\.waitUntil\(net/.test(sw), 'service worker : page demandée au réseau d’abord, plus de page servie d’avance depuis le cache');
  ok(/navigationPreload\.disable\(\)/.test(sw), 'service worker : préchargement de navigation retiré');
  const sec = nav.split('5.14 – Secours')[1] || '=>';
  ok(/catch \(e\) \{ return false; \}/.test(sec) && /120000/.test(sec), 'secours : feuille refusée reconnue comme absente, nouvel essai après 2 minutes');
  ok(!/=>|\blet\b|\bconst\b/.test(sec), 'secours écrit en JavaScript ancien (ES5)');

  // (1) trois versions publiées l'une après l'autre, feuille de style modifiée à chaque fois : la page affichée est toujours la dernière, mise en forme
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nita527-')); fs.cpSync(root, tmp, { recursive: true, filter: s => !/node_modules|\.git$/.test(s) });
  const publier = n => { fs.appendFileSync(path.join(tmp, 'css/app.css'), '\n/* publication ' + n + ' */\n'); spawnSync(process.execPath, [path.join(__dirname, 'csp.js'), path.join(tmp, 'index.html')]); };
  const vcss = () => (fs.readFileSync(path.join(tmp, 'index.html'), 'utf8').match(/css\/app\.css\?v=([0-9a-f]+)/) || [])[1];
  { const h = await launch({ root: tmp, mfa: 'aal2', mobile: true, sw: true }); const p = h.page; await reseau(p);
    const url = h.origin.replace('127.0.0.1', 'localhost') + '/';
    await p.goto(url); await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => { }); await p.waitForTimeout(2500);
    ok(await style(p), 'téléphone : première ouverture mise en forme');
    let bons = 0;
    for (const n of [2, 3, 4]) { publier(n); await p.goto(url); await p.waitForTimeout(2500);
      const r = await p.evaluate(() => ({ v: (document.querySelector('link[href*="css/app.css"]').getAttribute('href').match(/v=([0-9a-f]+)/) || [])[1], s: /Inter/.test(getComputedStyle(document.body).fontFamily) }));
      if (r.s && r.v === vcss()) bons++; }
    ok(bons === 3, 'téléphone : 3 versions publiées d’affilée, chaque ouverture affiche la dernière avec sa mise en forme (' + bons + '/3)');
    await h.close(); }

  // (2) feuille refusée par le navigateur (empreinte fausse), sans service worker : un seul rechargement de secours, pas de boucle
  fs.cpSync(root, tmp, { recursive: true, filter: s => !/node_modules|\.git$/.test(s) });
  fs.appendFileSync(path.join(tmp, 'css/app.css'), '\n/* modifié sans recalcul */\n');
  { const h = await launch({ root: tmp, mfa: 'aal2', mobile: true }); const p = h.page; await reseau(p);
    let nav = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) nav++ });
    await p.goto(h.origin + '/'); await p.waitForTimeout(9000);
    const k = await p.evaluate(() => { try { return localStorage.getItem('nita_css_rep') } catch (e) { return null } });
    ok(!!k && nav === 2, 'feuille refusée : secours déclenché, un seul rechargement (' + nav + ' chargements), pas de boucle');
    await h.close(); }
  { const h = await launch({ root, mfa: 'aal2', mobile: true }); const p = h.page; await reseau(p);
    await p.goto(h.origin + '/'); await p.waitForTimeout(2500);
    ok(await style(p) && await p.evaluate(() => { try { return localStorage.getItem('nita_css_rep') === null } catch (e) { return false } }), 'mise en forme chargée : aucun secours déclenché');
    await h.close(); }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
