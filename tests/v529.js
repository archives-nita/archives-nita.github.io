// 5.29 : transmettre un document de la GED à un collègue (accès à ce seul fichier, 1 à 30 jours, journal ; confidentiel : accord du chef puis lecture seule).
// Le serveur (fonctions ged_transmettre, ged_transmissions, ged_transmission_traiter, ged_transmission_retirer, collegues_chercher) est simulé ;
// ses règles ont été vérifiées sur la base par un essai annulé (22 vérifications, voir le dossier technique).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const FN = { id: 'f-n', service_id: 'sv0', dossier: null, nom: 'Rapport annuel 2025.pdf', mime: 'application/pdf', taille: 48234567, chemin: 'sv0/aaaaaaaa-0000-4000-8000-000000000001', version: 1, lignee: 'f-n', courant: true, confidentiel: false, statut: 'actif', cree_par: 'x', cree_le: '2026-12-01T08:00:00Z', stockage: 'r2' };
const FK = Object.assign({}, FN, { id: 'f-k', nom: 'Dossier du personnel.pdf', confidentiel: true, lignee: 'f-k', chemin: 'sv0/aaaaaaaa-0000-4000-8000-000000000002' });
const plus = j => new Date(Date.now() + j * 864e5).toISOString();
const LISTE = [
  { id: 't1', sens: 'recu', cree_le: '2026-12-14T09:00:00Z', statut: 'accorde', en_cours: true, expire_le: plus(5), de_nom: 'Aïcha MOUSSA', a_nom: 'Essai TEST', message: 'Pour la réunion de jeudi', lecture_seule: true, duree_jours: 7, fichier_id: 'f-k', fichier_nom: 'Dossier du personnel.pdf', taille: 2400000, mime: 'application/pdf', service_id: 'sv0', confidentiel: true, traite_nom: 'Chef SERVICE', ouvert_le: null },
  { id: 't2', sens: 'recu', cree_le: '2026-12-10T09:00:00Z', statut: 'accorde', en_cours: true, expire_le: plus(2), de_nom: 'Ibrahim SANI', a_nom: 'Essai TEST', message: null, lecture_seule: false, duree_jours: 7, fichier_id: 'f-n', fichier_nom: 'Rapport annuel 2025.pdf', taille: 48234567, mime: 'application/pdf', service_id: 'sv0', confidentiel: false, ouvert_le: '2026-12-10T10:00:00Z' },
  { id: 't3', sens: 'envoye', cree_le: '2026-12-13T09:00:00Z', statut: 'accorde', en_cours: true, expire_le: plus(6), de_nom: 'Essai TEST', a_nom: 'Moussa ISSA', message: 'Bonne lecture', lecture_seule: false, duree_jours: 7, fichier_id: 'f-n', fichier_nom: 'Rapport annuel 2025.pdf', taille: 48234567, mime: 'application/pdf', service_id: 'sv0', confidentiel: false, ouvert_le: '2026-12-13T11:20:00Z' },
  { id: 't4', sens: 'envoye', cree_le: '2026-12-01T09:00:00Z', statut: 'retire', en_cours: false, expire_le: plus(-3), de_nom: 'Essai TEST', a_nom: 'Fati ALI', lecture_seule: false, duree_jours: 3, fichier_id: 'f-n', fichier_nom: 'Ancienne note.docx', taille: 23000, mime: '', service_id: 'sv0', confidentiel: false, retire_nom: 'Essai TEST', ouvert_le: null },
  { id: 't5', sens: 'a_valider', cree_le: '2026-12-14T08:00:00Z', statut: 'attente', en_cours: false, expire_le: null, de_nom: 'Halima BOUBACAR', a_nom: 'Sani GARBA', message: 'Pour la Direction régionale de Zinder', lecture_seule: true, duree_jours: 3, fichier_id: 'f-k', fichier_nom: 'Dossier du personnel.pdf', taille: 2400000, mime: 'application/pdf', service_id: 'sv0', confidentiel: true, ouvert_le: null }
];
async function ouvrir(root, o) {
  const appels = [];
  const rpc = {
    collegues_chercher: b => (b.q || '').length < 2 ? [] : [{ user_id: 'u-1', nom: 'Abdoul Aziz HALIDOU', detail: 'Direction régionale de Maradi' }, { user_id: 'u-2', nom: 'Abdou SALEY', detail: '' }],
    ged_transmettre_v2: b => { appels.push(['transmettre', Object.assign({ p_fichier: (b.p_fichiers || [])[0] }, b)]); return b.p_fichiers && b.p_fichiers[0] === 'f-k' && o.chef === false ? { lot: null, statut: 'attente', accordes: 0, attente: 1, ignores: 0 } : { id: 'nv', statut: 'accorde', accordes: 1, attente: 0, ignores: 0, expire_le: plus(b.p_jours || 7) } },
    ged_transmettre: b => { appels.push(['transmettre', b]); return { id: 'nv', statut: b.p_fichier === 'f-k' && o.chef === false ? 'attente' : 'accorde', expire_le: plus(b.p_jours || 7), destinataire: 'Abdoul Aziz HALIDOU' } },
    ged_transmissions: () => { appels.push(['liste']); return LISTE },
    ged_echanges_v2: () => { appels.push(['liste']); return LISTE.map(x => Object.assign({ avis_etat: 'envoye', avis_le: x.cree_le, vu_le: x.ouvert_le, fil: x.id, msg_nb: 0, msg_non_lus: 0 }, x)) },
    ged_echanges_journal_v2: () => LISTE,
    ged_echanges: () => { appels.push(['liste']); return LISTE.map(x => Object.assign({ avis_etat: 'envoye', avis_le: x.cree_le, vu_le: x.ouvert_le }, x)) },
    ged_echanges_vus: () => 0, ged_echanges_journal: () => LISTE,
    ged_transmission_traiter: b => { appels.push(['traiter', b]); return { ok: true } },
    ged_transmission_retirer: b => { appels.push(['retirer', b]); return { ok: true } }
  };
  const h = await launch({ root, role: o.role || 'admin', mfa: 'aal2', mobile: !!o.mobile, viewport: o.mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 }, nDocs: 40, rpc, ...(o.url ? {} : {}) });
  const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/' + (o.url || '')); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
  return { h, p, appels };
}
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8'), css = fs.readFileSync(path.join(root, 'css/app.css'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(29|[3-9]\d)[a-z]?"/.test(noyau), 'version 5.29 ou suivante dans js/noyau.js');
  ok(/rpc\("ged_transmettre(_v2)?"/.test(ged) && /rpc\("collegues_chercher"/.test(ged) && /rpc\("ged_(transmissions|echanges(_v2)?)"\)/.test(ged), 'la page passe par les fonctions serveur (droits et journal vérifiés par la base)');
  ok(/page toujours à jour \(demandée au réseau\)/.test(fs.readFileSync(path.join(root, 'js/complements.js'), 'utf8')) && !/ouverture instantanée/.test(fs.readFileSync(path.join(root, 'js/complements.js'), 'utf8')), 'diagnostic : libellé du service worker à jour (page demandée au réseau depuis la 5.27)');
  ok(/prefers-reduced-motion:reduce\)\{\.gx-dot/.test(css) && /var\(--or\)/.test(css.split('5.29 – Transmettre')[1] || ''), 'design : couleurs NITA, mouvements coupés si l’appareil le demande');

  // 1. ordinateur, administrateur : fenêtre « Transmettre »
  { const { h, p, appels } = await ouvrir(root, {});
    await p.evaluate(F => { tab = 'ged'; G.F = [F]; render(); gTrOuvrir(F) }, FN); await p.waitForTimeout(400);
    const d = await p.evaluate(() => ({ open: document.getElementById('dlg').open, seg: document.querySelectorAll('.gtr-seg [role=radio]').length, on: (document.querySelector('.gtr-seg [aria-checked=true]') || {}).textContent, go: document.getElementById('gtr_go').disabled, cb: document.getElementById('gtr_q').getAttribute('role'), info: document.querySelectorAll('#gtr_info li').length }));
    ok(d.open && d.seg === 5 && d.on === '7 jours' && d.go && d.cb === 'combobox', 'fenêtre ouverte : 5 durées (7 jours par défaut), bouton désactivé tant qu’aucun collègue n’est choisi, recherche accessible');
    await p.fill('#gtr_q', 'a'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.querySelectorAll('#gtr_res li').length), 'pas de recherche avant 2 lettres');
    await p.fill('#gtr_q', 'ab'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.querySelectorAll('#gtr_res li[role=option]').length === 2 && document.getElementById('gtr_q').getAttribute('aria-expanded') === 'true'), 'recherche : 2 collègues proposés (nom et service seulement)');
    await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const c = await p.evaluate(() => ({ chip: (document.querySelector('.gtr-chip b') || {}).textContent, go: document.getElementById('gtr_go').disabled, q: document.getElementById('gtr_qw').hidden }));
    ok(c.chip === 'Abdoul Aziz HALIDOU' && !c.go, 'choix au clavier : le collègue apparaît en pastille, le bouton s’active');
    await p.click('.gtr-seg [data-id="14"]'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelector('.gtr-seg [data-id="14"]').getAttribute('aria-checked') === 'true' && /Accès jusqu’au/.test(document.getElementById('gtr_info').textContent)), 'durée 14 jours choisie, date de fin recalculée');
    await p.fill('#gtr_msg', 'Pour la réunion de jeudi'); await p.click('#gtr_go'); await p.waitForTimeout(700);
    const t = appels.find(a => a[0] === 'transmettre');
    ok(t && t[1].p_fichier === 'f-n' && t[1].p_dest === 'u-1' && t[1].p_jours === 14 && t[1].p_message === 'Pour la réunion de jeudi', 'envoi au serveur : document, collègue, 14 jours, message');
    ok(await p.evaluate(() => /Document transmis/.test(document.querySelector('.gtr-ok h2').textContent) && !!document.querySelector('.gtr-okv svg')), 'confirmation animée « Document transmis » avec la date de fin');
    await p.click('[data-g="xtrvoir"]'); await p.waitForTimeout(700);
    // 2. onglet Échanges
    const e = await p.evaluate(() => ({ view: G.view, tabs: [...document.querySelectorAll('.gx-seg [role=tab]')].map(b => b.textContent.trim()), sel: (document.querySelector('.gx-seg [aria-selected=true]') || {}).textContent, cartes: document.querySelectorAll('.gx-c').length, vu: (document.querySelector('.gx-c .gx-st li.ok:nth-child(4)') || {}).textContent || '', ret: document.querySelectorAll('.gx-c [data-g="xtrret"]').length, bar: document.querySelectorAll('.gx-c .gx-bar').length, onglet: !!document.querySelector('.gtabs [data-id="echanges"].on') }));
    ok(e.view === 'echanges' && e.onglet && /Envoyés/.test(e.sel) && e.cartes === 2, 'onglet GED › Échanges ouvert sur « Envoyés » (2 envois)');
    ok(e.tabs.length === 4 && /Reçus1/.test(e.tabs[0].replace(/\s/g, '')) && /Àvalider1/.test(e.tabs[2].replace(/\s/g, '')) && /Journal/.test(e.tabs[3]), 'sous-onglets Reçus, Envoyés, À valider (compteurs) et Journal pour l’administrateur (' + e.tabs.join(' | ') + ')');
    ok(/Ouvert/.test(e.vu) && e.ret === 1 && e.bar === 1, 'envoi : étape « Ouvert » cochée, barre de temps restant, « Retirer l’accès » seulement sur l’envoi actif');
    p.once('dialog', d => d.accept());
    await p.evaluate(() => { window.__ask = () => true }); await p.click('.gx-c [data-g="xtrret"]'); await p.waitForTimeout(500);
    ok(appels.some(a => a[0] === 'retirer' && a[1].p_id === 't3'), 'retrait de l’accès envoyé au serveur');
    await p.click('.gx-seg [data-id="recu"]'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const c = [...document.querySelectorAll('.gx-c')]; return { n: c.length, ls: !!c[0].querySelector('.gx-ls'), dl0: !!c[0].querySelector('[data-g="xtrdl"]'), dl1: !!c[1].querySelector('[data-g="xtrdl"]'), msg: (c[0].querySelector('.gx-msg') || {}).textContent, pill: (c[0].querySelector('.gx-pill.ok') || {}).textContent || '' } });
    ok(r.n === 2 && r.ls && !r.dl0 && r.dl1 && r.msg === 'Pour la réunion de jeudi' && /Actif · encore/.test(r.pill), 'reçus : confidentiel en lecture seule (sans Télécharger), message, état « Actif · encore … »');
    await p.click('.gx-seg [data-id="a_valider"]'); await p.waitForTimeout(300);
    await p.click('.gx-c [data-g="xtrko"]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !!document.getElementById('gx_m')), 'refus : le motif est demandé dans la carte');
    await p.fill('#gx_m', 'Doc réservé à la Direction'); await p.click('[data-g="xtrkogo"]'); await p.waitForTimeout(400);
    ok(appels.some(a => a[0] === 'traiter' && a[1].p_id === 't5' && a[1].p_accorder === false && /réservé/.test(a[1].p_motif)), 'refus motivé envoyé au serveur');
    await p.click('.gx-c [data-g="xtrok"]'); await p.waitForTimeout(400);
    ok(appels.some(a => a[0] === 'traiter' && a[1].p_accorder === true), 'acceptation envoyée au serveur');
    ok(!erreurs(h).length, 'ordinateur : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close(); }

  // 3. téléphone, demandeur sans droit sur l'espace : document confidentiel reçu = lecture seule, pas de retransmission
  { const { h, p } = await ouvrir(root, { role: 'demandeur', mobile: true });
    await p.evaluate(F => { tab = 'ged'; G.acc = []; G.accd = []; G.SR = [F]; render() }, FK); await p.waitForTimeout(300);
    const a = await p.evaluate(F => ({ peut: gTrPeut(F), ls: gTrLS(F), btn: gTrBtn(F) }), FK);
    ok(!a.peut && a.ls && a.btn === '', 'document reçu : pas de bouton Transmettre (pas de retransmission), lecture seule');
    await p.evaluate(() => { window.__t = []; const o = window.toast; window.toast = m => { window.__t.push(m); return o && o(m) } });
    await p.evaluate(() => gedAct('dl', 'f-k')); await p.waitForTimeout(200);
    ok(await p.evaluate(() => window.__t.some(m => /lecture seule/.test(m))), 'téléchargement refusé avec un message clair');
    await p.evaluate(() => { G.view = 'echanges'; GT.L = null; render() }); await p.waitForTimeout(800);
    const m = await p.evaluate(() => ({ cartes: document.querySelectorAll('.gx-c').length, deb: Math.max(0, ...[...document.querySelectorAll('.gx-c,.gx-seg')].map(e => e.scrollWidth - e.clientWidth)), large: document.documentElement.scrollWidth <= window.innerWidth + 1 }));
    ok(m.cartes >= 1 && m.large, 'téléphone : onglet Échanges sans débordement horizontal');
    await p.evaluate(F => { gTrOuvrir(Object.assign({}, F, { id: 'f-z', confidentiel: false })) }, FN); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.getElementById('dlg').open || !document.querySelector('.gtr')), 'sans droit sur l’espace : la fenêtre Transmettre ne s’ouvre pas');
    ok(!erreurs(h).length, 'téléphone : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close(); }

  // 4. téléphone, administrateur : fenêtre Transmettre tenue dans l'écran
  { const { h, p } = await ouvrir(root, { mobile: true });
    await p.evaluate(F => { tab = 'ged'; G.F = [F]; render(); gTrOuvrir(F) }, FK); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const d = document.getElementById('dlg'); const r = d.getBoundingClientRect(); return { ok: r.left >= 0 && r.right <= innerWidth + 1, deb: d.scrollWidth - d.clientWidth, conf: /lecture seule/.test(document.getElementById('gtr_info').textContent), cible: Math.min(...[...document.querySelectorAll('.gtr-seg button')].map(b => b.getBoundingClientRect().height)) } });
    ok(m.ok && m.deb <= 1 && m.conf && m.cible >= 40, 'téléphone : fenêtre dans l’écran, boutons de durée ≥ 40 px, mention lecture seule pour un confidentiel');
    await h.close(); }

  // 5. observateur : consultation seulement ; lien des e-mails « ?ouvrir=ged » : onglet Échanges
  { const { h, p } = await ouvrir(root, { role: 'observateur', url: '?ouvrir=ged' });
    const o = await p.evaluate(F => ({ tab, view: G.view, btn: gTrBtn(F) }), FN);
    ok(o.tab === 'ged' && o.view === 'echanges', 'lien des e-mails (?ouvrir=ged) : GED › Échanges');
    ok(o.btn === '', 'observateur : pas de bouton Transmettre');
    await h.close(); }
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
