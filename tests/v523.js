// 5.23 : audit de sécurité ; GED avec le même bandeau que les autres pages ; état vide illustré.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  ok(/const APP_VER="[^"]*5\.(2[3-9]|[3-9]\d)[a-z]?"/.test(fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8')), 'version 5.23 ou suivante');
  for (const mobile of [false, true]) {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40, mobile });
    const p = h.page;
    await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
    await p.evaluate(() => { tab = 'ged'; render() }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ n: document.querySelectorAll('#app .phd.hx').length, t: (document.querySelector('#app .phd.hx h2') || {}).textContent || '',
      tabs: document.querySelectorAll('#app .ghd .gtab').length, vide: !!document.querySelector('#app .card.empty'), ancien: !!document.querySelector('#app h2.ptit') }));
    const q = mobile ? ' (téléphone)' : ' (ordinateur)';
    ok(r.n === 1 && r.t === 'GED', 'GED : un seul bandeau de page, titre « GED »' + q);
    ok(r.tabs >= 2 && !r.ancien, 'GED : onglets conservés sous le bandeau, ancien titre retiré' + q);
    ok(r.vide, 'GED : état vide illustré quand aucun espace n’est ouvert' + q);
    await p.evaluate(() => { tab = 'inv'; render() }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelectorAll('#app .phd.hx').length === 1), 'Inventaire : bandeau inchangé (un seul)' + q);
    const err = h.errors.filter(e => /pageerror/.test(e));
    ok(!err.length, 'aucune erreur de script' + q + (err.length ? ' : ' + err[0] : ''));
    await h.close();
  }
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
