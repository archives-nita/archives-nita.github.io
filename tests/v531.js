// 5.31 : échanges de la GED – transmettre un dossier entier, discussion par échange, confirmation de lecture « J'ai pris connaissance ».
// Le serveur est simulé ; ses règles ont été vérifiées sur la base par un essai annulé (23 vérifications).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const plus = j => new Date(Date.now() + j * 864e5).toISOString(), moins = h => new Date(Date.now() - h * 36e5).toISOString();
const B = { duree_jours: 7, taille: 1200000, mime: 'application/pdf', service_id: 'sv0', confidentiel: false, relances: 0, msg_nb: 0, msg_non_lus: 0 };
const LOT = 'aaaaaaaa-1111-4000-8000-00000000000a', LOT2 = 'aaaaaaaa-2222-4000-8000-00000000000b';
const LISTE = [
  // dossier reçu (3 documents, 1 ouvert, confirmation demandée), 2 messages non lus
  ...['Budget 2027.pdf', 'Annexe A.pdf', 'Annexe B.pdf'].map((n, i) => Object.assign({}, B, { id: 'l' + i, sens: 'recu', cree_le: moins(2), statut: 'accorde', en_cours: true, expire_le: plus(6), de_nom: 'Aïcha MOUSSA', fichier_id: 'fl' + i, fichier_nom: n,
    lot: LOT, lot_nom: 'Budget 2027', fil: LOT, confirmation_requise: true, confirme_le: null, ouvert_le: i === 0 ? moins(1) : null, msg_nb: 2, msg_non_lus: 2, message: 'Merci de valider avant vendredi' })),
  // document seul reçu, confirmation demandée, ouvert
  Object.assign({}, B, { id: 's1', sens: 'recu', cree_le: moins(5), statut: 'accorde', en_cours: true, expire_le: plus(4), de_nom: 'Ibrahim SANI', fichier_id: 'fs1', fichier_nom: 'Note de service.pdf', fil: 's1', confirmation_requise: true, ouvert_le: moins(4) }),
  // dossier envoyé (2 documents, 1 ouvert, 1 confirmé)
  ...['Rapport.pdf', 'Tableau.xlsx'].map((n, i) => Object.assign({}, B, { id: 'e' + i, sens: 'envoye', cree_le: moins(30), statut: 'accorde', en_cours: true, expire_le: plus(3), a_nom: 'Moussa ISSA', fichier_id: 'fe' + i, fichier_nom: n,
    lot: LOT2, lot_nom: 'Rapport annuel', fil: LOT2, confirmation_requise: true, confirme_le: i === 0 ? moins(20) : null, ouvert_le: i === 0 ? moins(25) : null, avis_etat: 'envoye', avis_le: moins(30), vu_le: moins(28), relance_le: moins(20), relances: 1 })),
  // dossier confidentiel à valider
  ...['Paie janvier.pdf', 'Paie février.pdf'].map((n, i) => Object.assign({}, B, { id: 'v' + i, sens: 'a_valider', cree_le: moins(1), statut: 'attente', en_cours: false, de_nom: 'Halima BOUBACAR', a_nom: 'Sani GARBA', fichier_id: 'fv' + i, fichier_nom: n,
    lot: 'aaaaaaaa-3333-4000-8000-00000000000c', lot_nom: 'Paie 2026', fil: 'aaaaaaaa-3333-4000-8000-00000000000c', confidentiel: true, lecture_seule: true }))
];
const MSG = [{ id: 1, cree_le: moins(3), auteur_nom: 'Aïcha MOUSSA', moi: false, texte: 'Voici le budget.\nPage 3 à revoir.' }, { id: 2, cree_le: moins(1), auteur_nom: 'Essai TEST', moi: true, texte: 'Bien reçu <b>merci</b>' }];
async function ouvrir(root, o) {
  const appels = [];
  const rpc = {
    collegues_chercher: b => (b.q || '').length < 2 ? [] : [{ user_id: 'u-1', nom: 'Abdoul Aziz HALIDOU', detail: 'Direction régionale de Maradi' }],
    ged_echanges_v2: () => { appels.push(['liste']); return LISTE },
    ged_echanges_vus: () => 0,
    ged_echange_messages: b => { appels.push(['messages', b]); return MSG },
    ged_echange_ecrire: b => { appels.push(['ecrire', b]); return { ok: true, id: 3 } },
    ged_transmission_confirmer: b => { appels.push(['confirmer', b]); return { ok: true, confirmes: 1, restants: 2 } },
    ged_lot_agir: b => { appels.push(['lot', b]); return { ok: true, n: 2 } },
    ged_transmission_traiter_lot: b => { appels.push(['traiterlot', b]); return { ok: true, traites: 2 } },
    ged_transmettre_v2: b => { appels.push(['transmettre', b]); return { lot: 'nv', accordes: 4, attente: 1, ignores: 0, expire_le: plus(7) } }
  };
  const h = await launch({ root, role: o.role || 'admin', mfa: 'aal2', mobile: !!o.mobile, viewport: o.mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 }, nDocs: 40, rpc });
  const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  return { h, p, appels };
}
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(3[1-9]|[4-9]\d)[a-z]?"/.test(noyau), 'version 5.31 ou suivante dans js/noyau.js');
  ok(/rpc\("ged_transmettre_v2"/.test(ged) && /rpc\("ged_echange_ecrire"/.test(ged) && /rpc\("ged_transmission_confirmer"/.test(ged), 'la page passe par les fonctions serveur 5.31');

  // 1. reçus : dossier regroupé, confirmation, discussion
  { const { h, p, appels } = await ouvrir(root, {});
    await p.evaluate(() => { tab = 'ged'; G.view = 'echanges'; GT.sous = 'recu'; render() }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const c = [...document.querySelectorAll('.gx-c')]; const l = c.find(x => x.classList.contains('gx-lot')); return { n: c.length, lot: !!l, titre: l && l.querySelector('.gx-nom').textContent, docs: l && l.querySelectorAll('.gx-ld li').length, ouvert: l && l.querySelector('.gx-ld').open, resume: l && l.querySelector('.gx-ld summary').textContent, conf: l && !!l.querySelector('[data-g="xtrconf"]'), nl: l && (l.querySelector('.gx-nl') || {}).textContent } });
    ok(r.n === 2 && r.lot && /Dossier « Budget 2027 »/.test(r.titre), 'reçus : les 3 documents du dossier forment une seule carte « Dossier » (2 cartes au lieu de 4)');
    ok(r.docs === 3 && r.ouvert && /3 document\(s\) du dossier · 1 ouvert\(s\) · 0 confirmé\(s\)/.test(r.resume), 'carte de dossier : liste dépliée tant qu’il reste des documents à ouvrir (' + r.resume + ')');
    ok(r.conf && r.nl === '2', 'carte de dossier : « J’ai pris connaissance » et 2 messages non lus signalés');
    await p.click('.gx-lot [data-g="xtrconf"]'); await p.waitForTimeout(400);
    ok(appels.some(a => a[0] === 'confirmer' && a[1].p_fil === 'aaaaaaaa-1111-4000-8000-00000000000a'), 'confirmation de lecture envoyée pour tout le dossier');
    // discussion
    await p.click('.gx-lot [data-g="xtrmsg"]'); await p.waitForTimeout(600);
    const d = await p.evaluate(() => ({ h2: document.getElementById('gfil_t').textContent, bulles: document.querySelectorAll('.gfil-m').length, moi: document.querySelectorAll('.gfil-m.moi').length, br: document.querySelector('.gfil-m .gfil-b').innerHTML, esc: document.querySelectorAll('.gfil-m.moi .gfil-b b').length, log: document.getElementById('gfil_l').getAttribute('role') }));
    ok(/Discussion avec Aïcha MOUSSA/.test(d.h2) && d.bulles === 2 && d.moi === 1 && d.log === 'log', 'discussion : 2 bulles (la mienne à droite), zone annoncée aux lecteurs d’écran');
    ok(/<br>/.test(d.br) && d.esc === 0, 'discussion : retours à la ligne gardés, texte des messages jamais interprété comme du code');
    await p.fill('#gfil_t2', 'Je regarde la page 3 aujourd’hui.'); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(500);
    ok(appels.some(a => a[0] === 'ecrire' && /page 3/.test(a[1].p_texte)) && await p.evaluate(() => document.getElementById('gfil_t2').value === ''), 'Ctrl + Entrée envoie le message et vide le champ');
    ok(await p.evaluate(() => GT.L.filter(x => x.lot === 'aaaaaaaa-1111-4000-8000-00000000000a').every(x => x.msg_non_lus === 0)), 'messages marqués lus à l’ouverture de la discussion');
    await p.evaluate(() => document.getElementById('dlg').close());

    // 2. envoyés : dossier avec ouverts k/n et confirmés k/n ; actions groupées
    await p.evaluate(() => { GT.sous = 'envoye'; render() }); await p.waitForTimeout(400);
    const e = await p.evaluate(() => { const l = document.querySelector('.gx-lot'); return { st: [...l.querySelectorAll('.gx-st li')].map(x => (x.className || '-') + ':' + x.querySelector('span').childNodes[0].textContent.trim()), rel: !!l.querySelector('[data-id^="relancer|"]'), pro: !!l.querySelector('[data-id^="prolonger|"]'), ret: !!l.querySelector('[data-id^="retirer|"]') } });
    ok(e.st.some(x => x === 'wa:Ouvert 1/2') && e.st.some(x => x === 'wa:Confirmé 1/2'), 'suivi du dossier : « Ouvert 1/2 » et « Confirmé 1/2 » en cours (' + e.st.join(', ') + ')');
    ok(e.rel && e.pro && e.ret, 'dossier envoyé : Relancer, Prolonger, Retirer pour tout le dossier');
    await p.click('.gx-lot [data-id^="prolonger|"]'); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__ask = () => true }); await p.click('.gx-lot [data-id^="retirer|"]'); await p.waitForTimeout(400);
    ok(appels.some(a => a[0] === 'lot' && a[1].p_action === 'prolonger' && a[1].p_lot === 'aaaaaaaa-2222-4000-8000-00000000000b') && appels.some(a => a[0] === 'lot' && a[1].p_action === 'retirer'), 'prolongation et retrait du dossier envoyés au serveur (une seule action)');

    // 3. à valider : dossier confidentiel accepté d'un geste
    await p.evaluate(() => { GT.sous = 'a_valider'; render() }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => /Accepter \(2\)/.test(document.querySelector('.gx-lot [data-g="xtrlok"]').textContent)), 'à valider : « Accepter (2) » pour tout le dossier confidentiel');
    await p.click('.gx-lot [data-g="xtrlok"]'); await p.waitForTimeout(400);
    ok(appels.some(a => a[0] === 'traiterlot' && a[1].p_accorder === true), 'validation du dossier envoyée au serveur');

    // 4. tableau de bord : lectures à confirmer, messages non lus
    await p.evaluate(() => { tab = 'dash'; render() }); await p.waitForTimeout(800);
    const t = await p.evaluate(() => [...document.querySelectorAll('.gxd-c .gx-pill')].map(x => x.textContent).join(' | '));
    ok(/2 lecture\(s\) à confirmer/.test(t) && /2 message\(s\) non lu\(s\)/.test(t), 'tableau de bord : lectures à confirmer et messages non lus (' + t + ')');
    ok(!erreurs(h).length, 'aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close(); }

  // 5. transmettre un dossier : bouton dans le dossier ouvert, fenêtre, confirmation demandée
  { const { h, p, appels } = await ouvrir(root, {});
    await p.evaluate(() => {
      tab = 'ged'; G.view = 'docs'; G.srv = 'sv0'; G.dos = 'd1';
      G.D = [{ id: 'd1', service_id: 'sv0', parent: null, nom: 'Budget 2027' }, { id: 'd2', service_id: 'sv0', parent: 'd1', nom: 'Annexes' }];
      const f = (id, dos, nom, c) => ({ id, service_id: 'sv0', dossier: dos, nom, mime: 'application/pdf', taille: 1000000, courant: true, statut: 'actif', confidentiel: !!c, lignee: id, version: 1, cree_le: '2026-12-01T08:00:00Z' });
      G.F = [f('a', 'd1', 'Budget.pdf'), f('b', 'd2', 'Annexe.pdf'), f('c', 'd2', 'Paie.pdf', 1), f('z', null, 'Hors dossier.pdf')];
      gTrOuvrir(null, { id: 'd1', nom: 'Budget 2027' });
    }); await p.waitForTimeout(400);
    const w = await p.evaluate(() => ({ h2: document.getElementById('gtr_t').textContent, doc: document.querySelector('.gtr-doc').textContent, sw: document.getElementById('gtr_conf').getAttribute('role') }));
    ok(/Transmettre le dossier/.test(w.h2) && /3 document\(s\), sous-dossiers compris/.test(w.doc) && /Contient du confidentiel/.test(w.doc), 'fenêtre « Transmettre le dossier » : 3 documents (sous-dossiers compris), mention du confidentiel');
    ok(w.sw === 'switch', 'option « Demander une confirmation de lecture » accessible (interrupteur)');
    await p.fill('#gtr_q', 'ab'); await p.waitForTimeout(500); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    await p.evaluate(() => { document.getElementById('gtr_conf').checked = true });
    await p.click('#gtr_go'); await p.waitForTimeout(800);
    const tr = appels.find(a => a[0] === 'transmettre');
    ok(tr && tr[1].p_dossier === 'd1' && tr[1].p_fichiers === null && tr[1].p_confirmation === true, 'envoi au serveur : le dossier (et non une liste de fichiers), confirmation demandée');
    ok(await p.evaluate(() => /Dossier transmis/.test(document.querySelector('.gtr-ok h2').textContent) && /Transmis \(4\)/.test(document.querySelector('.gtr-bilan').textContent) && /1 en attente d’accord/.test(document.querySelector('.gtr-bilan').textContent)), 'bilan : 4 transmis, 1 confidentiel en attente d’accord');
    ok(/data-g="deldos">Supprimer le dossier<\/button>`:""}\$\{G\.dos&&!P\.obs&&gniv\(G\.srv\)&&G\.vue!=="corbeille"\?` <button class="sm gtr-b" data-g="xtrdos"/.test(ged), 'bouton « Transmettre le dossier » dans le fil d’Ariane d’un dossier ouvert (pas pour l’observateur, pas dans la corbeille)');
    await h.close(); }

  // 6. téléphone : discussion et carte de dossier sans débordement
  { const { h, p } = await ouvrir(root, { role: 'demandeur', mobile: true });
    await p.evaluate(() => { tab = 'ged'; G.view = 'echanges'; GT.sous = 'recu'; render() }); await p.waitForTimeout(800);
    const a = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    await p.click('.gx-lot [data-g="xtrmsg"]'); await p.waitForTimeout(600);
    const b = await p.evaluate(() => { const d = document.getElementById('dlg').getBoundingClientRect(), e = document.querySelector('.gfil-env').getBoundingClientRect(); return d.right <= innerWidth + 1 && e.width >= 44 && e.height >= 44 });
    ok(a && b, 'téléphone : carte de dossier et discussion dans l’écran, bouton d’envoi ≥ 44 px');
    ok(!erreurs(h).length, 'téléphone : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close(); }
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
