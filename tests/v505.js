// 5.05 : l'issue de chaque téléchargement de la GED est inscrite au journal (terminé, annulé ou interrompu, avec le pourcentage atteint).
// L'historique et le journal n'affichent que la ligne de l'issue quand elle suit la remise du lien par le serveur.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(0[5-9]|[1-9]\d)[a-z]?"/.test(noyau), 'version 5.05 ou suivante dans js/noyau.js');
  ok(/gDlFin\(jd,"annulé à "\+jd\.pc\+" %"\)/.test(ged) && /gDlFin\(jd,"terminé \(100 %\)"\)/.test(ged) && /"interrompu à "\+jd\.pc\+" %"\+gDlMotif/.test(ged), 'fenêtre de téléchargement : issue terminé / annulé / interrompu');
  ok(/gedTelechargerLourdFlux\(f,T,fh,jd\);gDlFin\(jd,"terminé \(100 %\)"\)/.test(ged), 'gros fichiers : issue inscrite');
  ok(/\(ZIP\) · terminé \(100 %\)/.test(ged) && /\(ZIP\) · interrompu à "\+pc\+" % du dossier/.test(ged), 'ZIP d’un dossier : issue inscrite');
  ok(/addEventListener\("pagehide"/.test(ged) && /keepalive:true/.test(ged) && /page fermée/.test(ged), 'page fermée en cours de téléchargement : issue envoyée à la fermeture');
  ok(/usage:usage\|\|"consultation"/.test(ged) && /gLienDirect\(f,"telechargement"\)/.test(ged), 'le lien reste délivré et journalisé par le serveur');

  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 40 }); const p = h.page;
  const envois = [];
  await p.route(/\/rest\/v1\/ged_journal(\?|$)/, async r => {
    if (r.request().method() === 'POST') { try { envois.push(JSON.parse(r.request().postData() || 'null')) } catch (e) { } return r.fulfill({ status: 201, headers: H, body: '' }) }
    return r.fulfill({ status: 200, headers: H, body: '[]' });
  });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);

  const r = await p.evaluate(async () => {
    const f = { id: 'f1', service_id: 's1', nom: 'contrat.pdf', stockage: 'r2' };
    const a = await gDlDebut(f); a.pc = 45; gDlFin(a, 'annulé à ' + a.pc + ' %'); gDlFin(a, 'terminé (100 %)'); // 2e appel ignoré
    const b = await gDlDebut(f, ' (gros fichier)'); b.pc = 62; gDlFin(b, 'interrompu à ' + b.pc + ' %' + gDlMotif(new Error('réseau coupé')));
    const c = await gDlDebut(f); gDlFin(c, 'terminé (100 %)');
    await new Promise(x => setTimeout(x, 400));
    const U = 'u1', J = [
      { id: 9, t: '2026-12-04T10:20:00Z', action: 'telechargement', user_id: U, fichier: 'f1', detail: 'contrat.pdf · terminé (100 %)' },
      { id: 8, t: '2026-12-04T10:05:00Z', action: 'telechargement', user_id: U, fichier: 'f1', detail: 'contrat.pdf' },            // lien du 2e téléchargement (gros fichier lent) : masqué
      { id: 7, t: '2026-12-04T10:02:00Z', action: 'telechargement', user_id: U, fichier: 'f1', detail: 'contrat.pdf · annulé à 45 %' },
      { id: 6, t: '2026-12-04T10:00:00Z', action: 'telechargement', user_id: U, fichier: 'f1', detail: 'contrat.pdf' },            // lien du 1er : masqué
      { id: 5, t: '2026-12-04T09:00:00Z', action: 'telechargement', user_id: U, fichier: 'f1', detail: 'contrat.pdf' },            // lien sans issue (ancienne page) : gardé
      { id: 4, t: '2026-12-04T08:00:00Z', action: 'telechargement', user_id: 'u2', fichier: 'f1', detail: 'contrat.pdf · interrompu à 62 % (réseau coupé)' },
      { id: 3, t: '2026-12-04T03:00:00Z', action: 'telechargement', user_id: 'u2', fichier: 'f1', detail: 'contrat.pdf' },          // plus de 3 h avant : gardé
      { id: 2, t: '2026-12-04T07:00:01Z', action: 'verification', user_id: U, fichier: 'f1', detail: 'contrat.pdf · conforme' },
      { id: 1, t: '2026-12-04T07:00:00Z', action: 'verification', user_id: U, fichier: 'f1', detail: 'contrat.pdf' }];
    return { ids: gjFusion(J).map(j => j.id), libs: [gLib(J[0]), gLib(J[2]), gLib(J[5]), gLib(J[4]), gLib(J[7])], enCours: gDlEnCours };
  });
  const d = envois.map(e => e && e.detail);
  ok(envois.length === 3 && envois.every(e => e.action === 'telechargement' && e.fichier === 'f1' && e.service_id === 's1'), '3 issues envoyées au journal, une seule par téléchargement (' + envois.length + ')');
  ok(d[0] === 'contrat.pdf · annulé à 45 %', 'annulation avec pourcentage : « ' + d[0] + ' »');
  ok(d[1] === 'contrat.pdf (gros fichier) · interrompu à 62 % (réseau coupé)', 'interruption avec pourcentage et motif : « ' + d[1] + ' »');
  ok(d[2] === 'contrat.pdf · terminé (100 %)', 'téléchargement terminé : « ' + d[2] + ' »');
  ok(JSON.stringify(r.ids) === '[9,7,5,4,3,2]', 'fusion : seuls les liens suivis de leur issue sont masqués (' + r.ids.join(',') + ')');
  ok(JSON.stringify(r.libs) === JSON.stringify(['Téléchargement terminé', 'Téléchargement annulé', 'Téléchargement interrompu', 'Téléchargement', 'Vérification d’intégrité']), 'libellés : ' + r.libs.join(' / '));
  ok(r.enCours === null, 'aucun téléchargement resté « en cours »');
  ok(!erreurs(h).length, 'aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
  await h.close();
  console.log(`\n${pass} réussis, ${fail} en échec`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
