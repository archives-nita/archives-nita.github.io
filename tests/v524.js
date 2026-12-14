// 5.24 : flèche de repli du menu latéral (ordinateur). Téléphone : pas de barre latérale, flèche masquée.
const { launch } = require('./harness');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
(async () => {
  const root = require('path').resolve(process.argv[2] || require('path').join(__dirname, '..'));
  // --- ordinateur ---
  let h = await launch({ root, mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 60 });
  let p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(800);
  const vis = await p.evaluate(() => { const b = document.getElementById('sidecol'); return b && getComputedStyle(b).display !== 'none'; });
  ok(vis, 'ordinateur : flèche de repli visible dans le menu');
  const w0 = await p.evaluate(() => document.querySelector('.side').getBoundingClientRect().width);
  await p.click('#sidecol'); await p.waitForTimeout(450);
  const r1 = await p.evaluate(() => ({ scol: document.documentElement.classList.contains('scol'), w: document.querySelector('.side').getBoundingClientRect().width, exp: document.getElementById('sidecol').getAttribute('aria-expanded'), navok: !!document.querySelector('nav button[data-v="inv"]') }));
  ok(r1.scol && r1.w < w0 - 100 && r1.exp === 'false', 'repli : menu rétréci (' + Math.round(w0) + '→' + Math.round(r1.w) + 'px), aria-expanded=false');
  ok(r1.navok, 'repli : les onglets (icônes) restent présents');
  // navigation encore possible une fois replié
  await p.evaluate(() => document.querySelector('nav button[data-v="inv"]').click()); await p.waitForTimeout(500);
  ok(await p.evaluate(() => /Inventaire/.test(document.querySelector('.phd h2,#app h2') ? document.querySelector('.phd h2,#app h2').textContent : '')), 'repli : navigation vers un module toujours fonctionnelle');
  // persistance après rechargement
  await p.reload(); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(600);
  ok(await p.evaluate(() => document.documentElement.classList.contains('scol')), 'repli : état mémorisé après rechargement');
  await p.screenshot({ path: require('path').join(__dirname, '..', '_v524_scol.png') });
  await p.click('#sidecol'); await p.waitForTimeout(400);
  const r2 = await p.evaluate(() => ({ scol: document.documentElement.classList.contains('scol'), w: document.querySelector('.side').getBoundingClientRect().width }));
  ok(!r2.scol && r2.w > 180, 'dépli : menu réouvert');
  const err = h.errors.filter(e => /pageerror/.test(e)); ok(!err.length, 'ordinateur : aucune erreur de script' + (err[0] ? ' : ' + err[0] : ''));
  await h.close();
  // --- téléphone : pas de barre latérale, flèche masquée ---
  h = await launch({ root, mfa: 'aal2', mobile: true, nDocs: 40 }); p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(700);
  ok(await p.evaluate(() => { const b = document.getElementById('sidecol'); return !b || getComputedStyle(b).display === 'none'; }), 'téléphone : flèche de menu masquée (barre en bas)');
  await h.close();
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
