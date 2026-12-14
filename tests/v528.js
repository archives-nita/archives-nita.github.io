// 5.28 : bouton « Prêt » à côté de « Fiche » sur chaque document de l'inventaire (cartes du téléphone et tableau de l'ordinateur),
//        pour les comptes qui ne sont pas archivistes : il ouvre la demande de prêt avec le document déjà choisi.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
async function ouvrir(root, role, mobile) {
  const h = await launch({ root, role, mfa: 'aal2', mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, nDocs: 80 }); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(800);
  await p.evaluate(() => { tab = 'inv'; renderNow(); }); await p.waitForTimeout(1200);
  return h;
}
const releve = p => p.evaluate(() => {
  const vis = b => !!b && getComputedStyle(b).display !== 'none' && b.offsetParent !== null;
  const cartes = [...document.querySelectorAll('#lst .card')], lignes = [...document.querySelectorAll('#lst tr.ir')];
  const zone = cartes.length ? cartes : lignes;
  const dispo = zone.filter(c => /Disponible/.test(c.textContent));
  const avec = dispo.filter(c => vis(c.querySelector('[data-a="fdem"]')));
  const voisin = cartes.length ? cartes.filter(c => { const f = c.querySelector('[data-a="fiche"]'); return f && f.nextElementSibling && f.nextElementSibling.dataset.a === 'fdem' }).length : -1;
  const sortis = zone.filter(c => /En sortie|Détruit/.test(c.textContent) && c.querySelector('[data-a="fdem"]')).length;
  return { n: zone.length, dispo: dispo.length, avec: avec.length, voisin, sortis, cartes: cartes.length };
});
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(2[8-9]|[3-9]\d)[a-z]?"/.test(noyau), 'version 5.28 ou suivante dans js/noyau.js');
  ok((noyau.match(/!P\.arch&&d\.statut==="disponible"\?`<button class="sm pri rq" data-a="fdem"/g) || []).length === 2, 'inventaire : bouton Prêt prévu sur les cartes et dans le tableau');
  // téléphone, compte demandeur
  { const h = await ouvrir(root, 'demandeur', true), p = h.page, r = await releve(p);
    ok(r.cartes > 0 && r.dispo > 0 && r.avec === r.dispo, 'téléphone (demandeur) : bouton Prêt sur chaque document disponible (' + r.avec + '/' + r.dispo + ')');
    ok(r.voisin === r.avec, 'téléphone : le bouton Prêt est juste à côté de Fiche');
    ok(r.sortis === 0, 'aucun bouton Prêt sur un document en sortie ou détruit');
    const d = await p.evaluate(() => { const b = [...document.querySelectorAll('#lst .card [data-a="fdem"]')][0]; const id = b.dataset.v; b.click(); return id; }); await p.waitForTimeout(600);
    const f = await p.evaluate(id => ({ open: document.getElementById('dlg').open, titre: (document.querySelector('#dlg h2') || {}).textContent || '', mode: (document.getElementById('f_mode') || {}).value, choisi: typeof DS !== 'undefined' && DS.has(id), ret: !!document.getElementById('f_ret') }), d);
    ok(f.open && /prêt/i.test(f.titre) && f.mode === 'Prêt interne' && f.ret, 'toucher Prêt : « Demande de prêt » ouverte, modalité Prêt interne, date de retour à saisir');
    ok(f.choisi, 'le document touché est déjà choisi dans la demande');
    ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'téléphone : aucune erreur de script');
    await h.close(); }
  // ordinateur, compte demandeur (tableau)
  { const h = await ouvrir(root, 'demandeur', false), r = await releve(h.page);
    ok(r.cartes === 0 ? (r.dispo > 0 && r.avec === r.dispo) : r.avec === r.dispo, 'ordinateur (demandeur) : bouton Prêt sur chaque document disponible (' + r.avec + '/' + r.dispo + ')');
    await h.close(); }
  // archiviste : pas de bouton de demande (il garde « Prêter / consulter »)
  { const h = await ouvrir(root, 'admin', true), r = await releve(h.page);
    ok(r.avec === 0 && await h.page.evaluate(() => !!document.querySelector('#lst [data-a="lend"]')), 'administrateur : pas de bouton de demande, « Prêter / consulter » conservé');
    await h.close(); }
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
