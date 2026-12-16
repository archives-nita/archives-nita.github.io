// 5.33 : inventaire en vue Tableau sans défilement de côté (900 à 1500 px, menu ouvert ou replié) ;
// mise à jour du service worker sans erreur non traitée ; garde-fous des contrôles de publication ; ligne lumineuse du bandeau.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
(async () => {
  const root = path.resolve(__dirname, '..');
  const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  const css = lire('css/app.css'), comp = lire('js/complements.js'), ctl = lire('tests/controles.js');

  // 1. lecture du code
  ok(/const u=r\.update\(\);if\(u&&u\.catch\)u\.catch\(\(\)=>\{\}\)/.test(comp), 'mise à jour du service worker : échec réseau traité (plus d’erreur au bulletin)');
  ok(/chaque essai ouvre bien la page avant de la tester/.test(ctl) && /\\blaunch\\\(/.test(ctl) && /\\\.goto\\\(/.test(ctl), 'contrôles : un essai qui n’ouvre pas la page est refusé (panne du 16/12)');
  ok(/chaque fichier tests\/vXYY\.js est bien lancé/.test(ctl), 'contrôles : un essai oublié dans la liste est signalé');
  ok(/GITHUB_STEP_SUMMARY/.test(ctl), 'contrôles : résumé en français sur la page de l’action GitHub');
  ok(/@media\(prefers-reduced-motion:no-preference\)\{\.hx::after\{[^}]*animation:hxlum/.test(css) && /@keyframes hxlum/.test(css), 'ligne lumineuse animée seulement si l’appareil accepte les animations');

  // 2. inventaire en vue Tableau : aucune largeur de page dépassée
  for (const [vw, replie] of [[900, 0], [1024, 0], [1180, 0], [1280, 0], [1366, 0], [1440, 0], [1024, 1], [1280, 1], [1920, 0]]) {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 200, mobile: false, viewport: { width: vw, height: 900 } }); const p = h.page;
    await p.goto(h.origin + '/'); await p.waitForFunction(() => document.querySelector('.kpi'), null, { timeout: 25000 }).catch(() => { });
    if (replie) await p.evaluate(() => { const b = document.getElementById('sidecol'); if (b && !document.documentElement.classList.contains('scol')) b.click() });
    await p.evaluate(() => { IVUE = 'tab'; tab = 'inv'; render() }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const t = document.querySelector('table.itb'); return { t: !!t, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, b: t ? [...t.querySelectorAll('tbody .ia button')].length : 0 } });
    ok(r.t && r.sw <= r.cw, vw + ' px' + (replie ? ' (menu replié)' : '') + ' : tableau affiché sans défilement de côté (' + r.sw + ' / ' + r.cw + ')');
    if (vw === 1024 && !replie) {
      const v = await p.evaluate(() => { const b = document.querySelector('table.itb tbody .ia button'); if (!b) return false; const x = b.getBoundingClientRect(); return x.width >= 60 && x.height >= 28 && x.right <= document.documentElement.clientWidth });
      ok(v, '1024 px : boutons Prêter / Modifier entiers et faciles à toucher');
    }
    ok(!erreurs(h).length, vw + ' px : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close();
  }

  // 3. téléphone : la vue Cartes reste celle du téléphone (pas de tableau)
  const h3 = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 60 }); const p3 = h3.page;
  await p3.goto(h3.origin + '/'); await p3.waitForFunction(() => document.querySelector('.kpi'), null, { timeout: 25000 }).catch(() => { });
  await p3.evaluate(() => { tab = 'inv'; render() }); await p3.waitForTimeout(600);
  const m = await p3.evaluate(() => ({ t: !!document.querySelector('table.itb'), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  ok(!m.t && m.sw <= m.cw, 'téléphone : cartes, sans défilement de côté');
  await h3.close();

  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
