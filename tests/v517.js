// 5.17 : sur iPhone, le formulaire « Modifier » d'une collecte restait vide (carte en content-visibility:auto atteinte par
// défilement programmé) ; les cartes de l'onglet Reçus sont désormais toujours rendues et le défilement attend l'affichage.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const Z = (id, num, nom) => ({ id, data: { num, nom, groupe: 'Niamey', tel: '', actif: true, note: '' } });
const S = (id, zone, n, lot) => ({ id, data: { date: '2026-12-08', zone, n, kind: 'collecte', mode: 'collective', note: '', lot } });
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  ok(/const APP_VER="[^"]*5\.(1[7-9]|[2-9]\d)[a-z]?"/.test(fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8')), 'version 5.17 ou suivante');
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, viewport: { width: 390, height: 844 }, nDocs: 40,
    data: { rc_zones: [Z('z01', '01', 'Aéroport 1'), Z('z02', '02', 'Aéroport 2')], rc_cartons: [], rc_sacs: [S('s1', 'z01', 17, 'cA'), S('s2', 'z02', 10, 'cA')] } });
  const p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  await p.evaluate(() => { tab = 'recus'; renderNow() }); await p.waitForTimeout(800);
  await p.click('[data-rc="v"][data-v="col"]'); await p.waitForTimeout(300);
  await p.click('[data-rc="gedit"][data-v="cA"]'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const e = document.getElementById('rc_ce'); if (!e) return null; const b = e.getBoundingClientRect(), d = e.querySelector('[data-rcf="cf_edate"]');
    return { cv: getComputedStyle(e).contentVisibility || 'visible', top: Math.round(b.top), h: Math.round(b.height), foc: document.activeElement === d, val: d && d.value } });
  ok(r && r.cv === 'visible', 'carte « Modifier » toujours rendue (content-visibility : ' + (r && r.cv) + ')');
  ok(r && r.top >= -5 && r.top < 430 && r.h > 150, 'la carte « Modifier » est amenée à l’écran (haut ' + (r && r.top) + ' px, hauteur ' + (r && r.h) + ' px)');
  ok(r && r.foc && r.val === '2026-12-08', 'le champ « Date de la collecte » est prêt à être modifié');
  ok(await p.evaluate(() => [...document.querySelectorAll('.card')].filter(c => c.querySelector('[data-rc],[data-rcf],[data-rcq]')).every(c => (getComputedStyle(c).contentVisibility || 'visible') === 'visible')), 'toutes les cartes de saisie des reçus sont rendues normalement');
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
