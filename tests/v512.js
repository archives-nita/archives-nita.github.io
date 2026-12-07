// 5.12 : calendrier de conservation – les rapports de transaction et journaux électroniques (M3) sont conservés 10 ans
// (obligation de conservation d'au moins dix ans des opérations, loi uniforme LBC/FT de l'UMOA) ; échéance calculée en conséquence.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  const arch = fs.readFileSync(path.join(root, 'js/archives.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(1[2-9]|[2-9]\d)[a-z]?"/.test(noyau), 'version 5.12 ou suivante dans js/noyau.js');
  ok(/\["M3","Rapports de transaction et journaux électroniques",10,"D"\]/.test(arch), 'M3 : 10 ans, sort final destruction, dans js/archives.js');
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const c = CAL.find(x => x[0] === 'M3'); return { n: CAL.length, m3: c && c[2], s: c && c[3] } });
  ok(r.n === 33, '33 catégories au calendrier (' + r.n + ')');
  ok(r.m3 === 10 && r.s === 'D', 'calendrier chargé dans la page : M3 = ' + r.m3 + ' ans, sort ' + r.s);
  ok(!erreurs(h).length, 'aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
