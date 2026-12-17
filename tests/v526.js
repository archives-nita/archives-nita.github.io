// 5.26 : bouton « Prêt » depuis la fiche (demande self-service à valider, document + nom + poste repris, date de retour) ;
//        flèche de repli du panneau de fiche (à droite, ordinateur).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const arch = fs.readFileSync(path.join(root, 'js/archives.js'), 'utf8'), ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8'));
  // --- code ---
  ok(/data-a="fdem"[^>]*>Prêt<\/button>/.test(arch), 'fiche : bouton « Prêt » (demande) pour les non-archivistes');
  ok(/a==="fdem"\)\{const d=docs\.find\(x=>x\.id===v\);openDem\("Prêt interne"\)/.test(ged), 'le bouton Prêt ouvre la demande en mode « Prêt interne »');
  ok(/const loan=\["Prêt interne","Remise au service"\]\.includes\(g\("mode"\)\);if\(loan&&!g\("ret"\)\)return toast/.test(arch), 'date de retour obligatoire pour un prêt');
  ok(/ret:loan\?g\("ret"\):""/.test(arch), 'la date de retour est enregistrée dans la demande');
  ok(/prevu:sp\?today\(\):\(x\.ret\|\|in7\)/.test(arch), 'au traitement, le retour prévu reprend la date souhaitée');
  ok(/statut:"a_valider"/.test(arch), 'la demande part en « à valider » (circuit existant)');
  ok(/class="latclose" data-a="close"/.test(arch), 'fiche : flèche de repli du panneau présente');
  // --- exécution (ordinateur) ---
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 80 }); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('nav button[data-v="inv"]').click()); await p.waitForTimeout(900);
  // panneau de fiche à droite + flèche
  await p.evaluate(() => { const c = document.querySelector('#lst tr.ir td.icote') || document.querySelector('#lst tr.ir .itl'); c && c.click(); }); await p.waitForTimeout(500);
  const fi = await p.evaluate(() => { const d = document.getElementById('dlg'); const b = d.querySelector('.latclose'); return { lat: d.classList.contains('lat'), arrow: !!b && getComputedStyle(b).display !== 'none' }; });
  ok(fi.lat && fi.arrow, 'fiche : panneau à droite avec sa flèche de repli (ordinateur)');
  await p.evaluate(() => document.getElementById('dlg').close()); await p.waitForTimeout(150);
  // formulaire de prêt pré-rempli avec la date de retour
  await p.evaluate(() => openDem('Prêt interne')); await p.waitForTimeout(400);
  const f1 = await p.evaluate(() => ({ titre: (document.querySelector('#dlg h2') || {}).textContent, mode: (document.getElementById('f_mode') || {}).value, retShown: !!document.getElementById('f_ret') && !document.getElementById('f_retwrap').hidden, moi: !!document.getElementById('f_poste') }));
  ok(/prêt/i.test(f1.titre) && f1.mode === 'Prêt interne' && f1.retShown, 'Prêt : titre « Demande de prêt », modalité Prêt interne, date de retour affichée');
  ok(f1.moi, 'Prêt : champs demandeur (nom, service, poste) présents — repris du compte');
  // la date de retour disparaît pour une consultation sur place, revient pour un prêt
  const f2 = await p.evaluate(() => { const m = document.getElementById('f_mode'); m.value = 'Consultation sur place'; m.dispatchEvent(new Event('change')); const a = document.getElementById('f_retwrap').hidden; m.value = 'Prêt interne'; m.dispatchEvent(new Event('change')); const b = document.getElementById('f_retwrap').hidden; return { a, b }; });
  ok(f2.a === true && f2.b === false, 'la date de retour s’affiche pour un prêt, se cache pour une consultation sur place');
  ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'ordinateur : aucune erreur de script');
  await h.close();
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
