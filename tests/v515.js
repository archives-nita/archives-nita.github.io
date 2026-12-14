// 5.15 : (1) pendant une mise à jour, le service worker garde les fichiers de la page déjà affichée (plus de page de connexion
// sans mise en forme) et la page se répare seule si sa feuille de style n'a pas pu être chargée ;
// (2) sommaire des sections : flèches ‹ › quand il y a une suite, glissement à la souris.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  const noyau = lire('js/noyau.js'), sw = lire('sw.js'), nav = lire('js/navigateur.js');
  ok(/const APP_VER="[^"]*5\.(1[5-9]|[2-9]\d)[a-z]?"/.test(noyau), 'version 5.15 ou suivante dans js/noyau.js');
  ok(/purgerFic\(c, nouveau \+ \(ancien \? await ancien : ""\)\)/.test(sw) || /fetch\(e\.request\.url, \{ cache: "no-store"/.test(sw), 'service worker : jamais de page sans les fichiers qu’elle appelle (5.27 : page demandée au réseau d’abord)');
  ok(/nita_css_rep/.test(nav) && !/=>|\blet\b|\bconst\b/.test(nav.split('5.14 – Secours')[1] || '=>'), 'secours de mise en forme écrit en JavaScript ancien (ES5)');

  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, viewport: { width: 1100, height: 800 }, nDocs: 60 }); const p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => { try { return sessionStorage.getItem('nita_css_rep') === null } catch (e) { return false } }), 'mise en forme chargée : aucun rechargement de secours');
  await p.evaluate(() => { tab = 'adm'; renderNow(); scrollTo(0, 0) }); await p.waitForTimeout(1500);
  let r = await p.evaluate(() => { const n = document.querySelector('#app > .secnav'); if (!n) return null; const v = s => { const b = n.querySelector(s); return !!b && getComputedStyle(b).display !== 'none' }; return { deb: n.scrollWidth > n.clientWidth + 1, g: v('.snf.g'), d: v('.snf.d'), l: n.scrollLeft } });
  ok(r && r.deb, 'Administration : sommaire des sections plus large que l’écran');
  ok(r && r.d && !r.g, 'flèche › visible (il y a une suite), flèche ‹ cachée au début');
  await p.click('#app > .secnav .snf.d'); await p.waitForTimeout(700);
  r = await p.evaluate(() => { const n = document.querySelector('#app > .secnav'); return { l: n.scrollLeft, g: getComputedStyle(n.querySelector('.snf.g')).display !== 'none' } });
  ok(r.l > 50 && r.g, 'clic sur › : la barre avance et la flèche ‹ apparaît (' + Math.round(r.l) + ' px)');
  const bx = await p.evaluate(() => { const n = document.querySelector('#app > .secnav'), b = n.getBoundingClientRect(); n.scrollLeft = 0; return { x: b.left + b.width / 2, y: b.top + b.height / 2 } }); await p.waitForTimeout(200);
  await p.mouse.move(bx.x, bx.y); await p.mouse.down(); await p.mouse.move(bx.x - 150, bx.y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('#app > .secnav').scrollLeft > 80), 'glissement à la souris : la barre défile');
  ok(!erreurs(h).length, 'aucune erreur de page' + (erreurs(h).length ? ' : ' + erreurs(h)[0] : ''));
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
