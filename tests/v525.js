// 5.25 : flèche de repli de la barre des espaces de la GED (ordinateur). Téléphone : barre remplacée par un menu déroulant.
const { launch } = require('./harness');
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const toGed = async p => { await p.evaluate(() => { const b = document.querySelector('nav button[data-v="ged"]'); if (b) b.click(); }); return p.waitForSelector('.gnavtgl', { timeout: 15000 }).then(() => true).catch(() => false); };
// masquage réel de la barre : sonde .gnav dans une .gwrap, display calculé selon :root.gncol
const gnavHidden = p => p.evaluate(() => {
  let w = document.getElementById('gsonde');
  if (!w) { w = document.createElement('div'); w.id = 'gsonde'; w.className = 'gwrap'; w.innerHTML = '<aside class="gnav">x</aside><div class="gcol"></div>'; document.body.appendChild(w); }
  return getComputedStyle(w.querySelector('.gnav')).display === 'none';
});

(async () => {
  const path = require('path'); const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  // --- ordinateur ---
  let h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 60 }); let p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(700);
  ok(await toGed(p), 'GED : flèche « Espaces » présente dans l’en-tête (ordinateur)');
  ok(!(await gnavHidden(p)), 'départ : la barre des espaces est affichée (règle CSS)');
  await p.click('.gnavtgl'); await p.waitForTimeout(300);
  const r1 = await p.evaluate(() => ({ col: document.documentElement.classList.contains('gncol'), exp: document.querySelector('.gnavtgl').getAttribute('aria-expanded'), ls: localStorage.getItem('arch_gnav') }));
  ok(r1.col && r1.exp === 'false' && r1.ls === 'col', 'repli : classe posée, aria-expanded=false, choix mémorisé');
  ok(await gnavHidden(p), 'repli : la barre des espaces est masquée, contenu en pleine largeur (règle CSS)');
  await p.reload(); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.documentElement.classList.contains('gncol')), 'repli : état mémorisé après rechargement');
  await toGed(p); await p.click('.gnavtgl'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.documentElement.classList.contains('gncol') && localStorage.getItem('arch_gnav') !== 'col') && !(await gnavHidden(p)), 'dépli : barre des espaces réaffichée');
  ok(await p.evaluate(() => { const b = document.getElementById('sidecol'); return b && getComputedStyle(b).display !== 'none'; }), 'le menu latéral principal garde sa flèche (5.24)');
  ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'ordinateur : aucune erreur de script');
  await h.close();
  // --- téléphone : flèche masquée (nDocs ≥ 40 requis par le banc) ---
  h = await launch({ root, mfa: 'aal2', mobile: true, nDocs: 40 }); p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(600);
  await p.evaluate(() => { const b = document.querySelector('nav button[data-v="ged"]'); if (b) b.click(); }); await p.waitForTimeout(1000);
  ok(await p.evaluate(() => { const g = document.querySelector('.gnavtgl'); return !g || getComputedStyle(g).display === 'none'; }), 'téléphone : flèche « Espaces » masquée (menu déroulant à la place)');
  await h.close();
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
