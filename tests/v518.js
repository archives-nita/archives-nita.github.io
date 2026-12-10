// 5.18 : « Petits cours d’archivage » sur le tableau de bord (fiches par profil, questions, « J’ai lu », PDF, suivi)
// et lien « Une idée ou un problème ? Écrivez-nous » ; suggestions nouvelles comptées pour l’administrateur.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const attendre = (p, f, t) => p.waitForFunction(f, null, { timeout: t || 8000 }).then(() => true).catch(() => false);
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(1[8-9]|[2-9]\d)[a-z]?"/.test(fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8')), 'version 5.18 ou suivante');
  ok(/rel="nita-module" data-mod="cours" href="js\/cours\.js\?v=[0-9a-f]{10}" integrity="sha384-/.test(index), 'module js/cours.js déclaré avec son empreinte (chargé à la demande)');

  // 1. Demandeur sur téléphone
  let h = await launch({ root, role: 'demandeur', mfa: 'none', mobile: true, viewport: { width: 390, height: 844 }, nDocs: 40,
    rpc: { cours_marquer: b => ({ [b.p_cours]: { le: '2026-12-09T10:00', score: b.p_score, total: b.p_total } }) } });
  let p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  ok(await attendre(p, () => /5 fiche\(s\)/.test((document.getElementById('crswrap') || {}).textContent || '')), 'carte « Petits cours d’archivage » : 5 fiches pour un demandeur');
  ok(await p.evaluate(() => !!document.querySelector('.sgl [data-a="sgopen"]')), 'lien « Une idée ou un problème ? Écrivez-nous » en bas du tableau de bord');
  await p.click('.sgl [data-a="sgopen"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.getElementById('dlg').open && !!document.getElementById('sg_txt')), 'le lien ouvre la boîte de suggestion');
  await p.evaluate(() => document.getElementById('dlg').close());
  await p.click('#crswrap [data-a="cours"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('#dlg .crsit').length) === 5, 'liste des fiches du profil');
  await p.click('#dlg .crsit[data-v="pourquoi"]'); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.querySelectorAll('#dlg .crsp li').length >= 3 && !!document.querySelector('#dlg .crsy') && document.querySelectorAll('#dlg .crsq').length >= 2), 'fiche : points clés, « Pourquoi c’est utile », questions');
  await p.click('#dlg input[name="crq0"][value="0"]'); await p.click('[data-a="crslu"]'); await p.waitForTimeout(900);
  ok(!h.MF.log.some(x => x.startsWith('rpc:cours_marquer')), 'réponses incomplètes : rien n’est enregistré');
  await p.click('#dlg input[name="crq1"][value="1"]'); await p.click('[data-a="crslu"]'); await p.waitForTimeout(600);
  const rp = h.MF.log.filter(x => x.startsWith('rpc:cours_marquer')).pop() || '';
  ok(/"p_cours":"pourquoi"/.test(rp) && /"p_score":2/.test(rp) && /"p_total":2/.test(rp), '« J’ai lu » enregistre la fiche et le score (' + rp.slice(0, 90) + ')');
  ok(await p.evaluate(() => document.querySelectorAll('#dlg .crsr.ok').length) === 2, 'correction affichée sous chaque question');
  ok(await p.evaluate(() => /1 lue\(s\) sur 5/.test(document.getElementById('crswrap').textContent)), 'progression mise à jour sur la carte');
  await p.click('[data-a="crspdf"]');
  ok(await attendre(p, () => typeof VOIR !== 'undefined' && VOIR && VOIR.blob && VOIR.blob.size > 2000), 'fiche PDF à imprimer produite au modèle NITA');
  ok(!h.errors.some(e => e.startsWith('pageerror')), 'aucune erreur de page (demandeur)' + (h.errors.length ? ' : ' + h.errors.slice(0, 2).join(' | ') : ''));
  await h.close();

  // 2. Administrateur sur ordinateur : toutes les fiches, suivi des lectures, comptage des suggestions
  h = await launch({ root, role: 'admin', mfa: 'aal2', nDocs: 40,
    rpc: { cours_suivi: [{ nom: 'ADAMOU', prenom: 'Awa', role: 'demandeur', cours: { pourquoi: { le: 'x' }, durees: { le: 'x' }, confid: { le: 'x' }, demander: { le: 'x' }, emprunt: { le: 'x' } } },
      { nom: 'ISSA', prenom: 'Ali', role: 'responsable', cours: {} }] } });
  p = h.page;
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  ok(await attendre(p, () => /11 fiche\(s\)/.test((document.getElementById('crswrap') || {}).textContent || '')), 'administrateur : les 11 fiches');
  ok([...h.log.unknown].some(x => /suggestions/.test(x)), 'suggestions nouvelles comptées pour « À traiter »');
  await p.click('#crswrap [data-a="crssuivi"]');
  ok(await attendre(p, () => /1 personne\(s\) sur 2/.test((document.getElementById('crss') || {}).textContent || '')), 'suivi des lectures par personne');
  ok(!h.errors.some(e => e.startsWith('pageerror')), 'aucune erreur de page (administrateur)');
  await h.close();
  console.log(`\n${pass} réussi(s), ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
