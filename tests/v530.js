// 5.30 : échanges de la GED – suivi de chaque envoi (envoyé, prévenu par e-mail, vu, ouvert, téléchargé), relance, prolongation,
// plusieurs destinataires, regroupement par date et recherche, journal complet et export pour le Service Archivage, carte du tableau de bord.
// Le serveur est simulé ; ses règles ont été vérifiées sur la base par des essais annulés (17 + 3 vérifications).
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
const plus = j => new Date(Date.now() + j * 864e5).toISOString(), moins = h => new Date(Date.now() - h * 36e5).toISOString();
const FN = { id: 'f-n', service_id: 'sv0', dossier: null, nom: 'Rapport annuel 2025.pdf', mime: 'application/pdf', taille: 48234567, chemin: 'sv0/aaaaaaaa-0000-4000-8000-000000000001', version: 1, lignee: 'f-n', courant: true, confidentiel: false, statut: 'actif', cree_par: 'x', cree_le: '2026-12-01T08:00:00Z', stockage: 'r2' };
const B = { duree_jours: 7, taille: 2400000, mime: 'application/pdf', service_id: 'sv0', confidentiel: false, relances: 0 };
const LISTE = [
  Object.assign({}, B, { id: 'r1', sens: 'recu', cree_le: moins(1), statut: 'accorde', en_cours: true, expire_le: plus(6), de_nom: 'Aïcha MOUSSA', fichier_id: 'f-n', fichier_nom: 'Note de service.pdf', vu_le: null, ouvert_le: null }),
  Object.assign({}, B, { id: 'r2', sens: 'recu', cree_le: moins(30), statut: 'accorde', en_cours: true, expire_le: plus(0.5), de_nom: 'Ibrahim SANI', fichier_id: 'f-n', fichier_nom: 'Budget 2027.xlsx', mime: '', vu_le: moins(29), ouvert_le: moins(29) }),
  Object.assign({}, B, { id: 'e1', sens: 'envoye', cree_le: moins(2), statut: 'accorde', en_cours: true, expire_le: plus(5), a_nom: 'Moussa ISSA', fichier_id: 'f-n', fichier_nom: 'Rapport annuel 2025.pdf', avis_etat: 'envoye', avis_le: moins(2), vu_le: moins(1), ouvert_le: null, telecharge_le: null }),
  Object.assign({}, B, { id: 'e2', sens: 'envoye', cree_le: moins(50), statut: 'accorde', en_cours: true, expire_le: plus(3), a_nom: 'Fati ALI', fichier_id: 'f-n', fichier_nom: 'Plan de continuité.docx', mime: '', avis_etat: 'envoye', avis_le: moins(50), vu_le: moins(48), ouvert_le: moins(47), telecharge_le: moins(47) }),
  Object.assign({}, B, { id: 'e3', sens: 'envoye', cree_le: moins(3), statut: 'accorde', en_cours: true, expire_le: plus(5), a_nom: 'Sani GARBA', fichier_id: 'f-n', fichier_nom: 'Courrier ministère.pdf', avis_etat: 'echec', avis_le: null, vu_le: null, ouvert_le: null, relances: 1, relance_le: moins(20) }),
  Object.assign({}, B, { id: 'v1', sens: 'a_valider', cree_le: moins(4), statut: 'attente', en_cours: false, expire_le: null, de_nom: 'Halima BOUBACAR', a_nom: 'Sani GARBA', fichier_id: 'f-n', fichier_nom: 'Dossier du personnel.pdf', confidentiel: true, lecture_seule: true })
];
const JOURNAL = [
  { id: 'j1', cree_le: moins(2), statut: 'accorde', en_cours: true, expire_le: plus(5), de_nom: 'Essai TEST', a_nom: 'Moussa ISSA', fichier_nom: 'Rapport annuel 2025.pdf', service_id: 'sv0', confidentiel: false, avis_etat: 'envoye', avis_le: moins(2), vu_le: moins(1), ouvert_le: moins(1), relances: 0 },
  { id: 'j2', cree_le: moins(20), statut: 'accorde', en_cours: true, expire_le: plus(2), de_nom: 'Aïcha MOUSSA', a_nom: 'Fati ALI', fichier_nom: '=Formule piégée', message: 'Avec "guillemets"; et point-virgule', service_id: 'sv0', confidentiel: false, avis_etat: 'envoye', relances: 1 },
  { id: 'j3', cree_le: moins(30), statut: 'attente', en_cours: false, de_nom: 'Halima BOUBACAR', a_nom: 'Sani GARBA', fichier_nom: 'Dossier du personnel.pdf', service_id: 'sv0', confidentiel: true, relances: 0 },
  { id: 'j4', cree_le: moins(200), statut: 'retire', en_cours: false, de_nom: 'Essai TEST', a_nom: 'Ali MAMANE', fichier_nom: 'Ancienne note.docx', service_id: 'sv0', confidentiel: false, retire_nom: 'Essai TEST', relances: 0 }
];
async function ouvrir(root, o) {
  const appels = [];
  const rpc = {
    collegues_chercher: b => (b.q || '').length < 2 ? [] : [{ user_id: 'u-1', nom: 'Abdoul Aziz HALIDOU', detail: 'Direction régionale de Maradi' }, { user_id: 'u-2', nom: 'Abdou SALEY', detail: '' }, { user_id: 'u-3', nom: 'Abba KADRI', detail: 'Agence de Zinder' }],
    ged_echanges_v2: () => { appels.push(['liste']); return o.vide ? [] : LISTE.map(x => Object.assign({ fil: x.id, msg_nb: 0, msg_non_lus: 0 }, x)) },
    ged_echanges_vus: () => { appels.push(['vus']); return 1 },
    ged_echanges_journal_v2: b => { appels.push(['journal', b]); return JOURNAL },
    ged_transmission_relancer: b => { appels.push(['relancer', b]); return { ok: true } },
    ged_transmission_prolonger: b => { appels.push(['prolonger', b]); return { ok: true, expire_le: plus(12) } },
    ged_transmission_retirer: b => { appels.push(['retirer', b]); return { ok: true } },
    ged_transmission_traiter: b => { appels.push(['traiter', b]); return { ok: true } }
  };
  const h = await launch({ root, role: o.role || 'admin', mfa: 'aal2', mobile: !!o.mobile, viewport: o.mobile ? { width: 390, height: 844 } : { width: 1366, height: 900 }, nDocs: 40, rpc });
  const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  // transmission : refus du serveur pour un collègue (erreur PostgREST 400), succès pour les autres
  await p.route(/\/rest\/v1\/rpc\/ged_transmettre/, r => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H }); const b = JSON.parse(q.postData() || '{}'); appels.push(['transmettre', b]);
    if (b.p_dest === 'u-2') return r.fulfill({ status: 400, headers: H, body: JSON.stringify({ code: 'P0001', message: 'Ce document est déjà transmis à ce collègue (accès en cours ou en attente)' }) });
    return r.fulfill({ status: 200, headers: H, body: JSON.stringify({ id: 'nv-' + b.p_dest, statut: 'accorde', accordes: 1, attente: 0, ignores: 0, expire_le: plus(b.p_jours || 7) }) }) });
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  return { h, p, appels };
}
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const ged = (fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/lancement.js'), 'utf8')), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  ok(/const APP_VER="[^"]*5\.(3\d|[4-9]\d)[a-z]?"/.test(noyau), 'version 5.30 ou suivante dans js/noyau.js');
  ok(/q\.catch\(\(\)=>\{\}\);M\.set\(k,q\)/.test(ged), 'aperçu PDF fermé pendant le chargement : plus d’erreur « fermé » signalée');
  ok(/transmission_prolongee:"Accès transmis prolongé"/.test(ged), 'journal GED : les actions de transmission ont un libellé clair');

  // 1. tableau de bord (ordinateur, administrateur)
  { const { h, p, appels } = await ouvrir(root, {});
    await p.evaluate(() => { tab = 'dash'; render() }); await p.waitForTimeout(1200);
    const d = await p.evaluate(() => { const c = document.querySelector('.gxd'); return c ? { pills: [...c.querySelectorAll('.gxd-c .gx-pill')].map(x => x.textContent), lignes: c.querySelectorAll('.gxd-l').length, ouvrir: c.querySelectorAll('[data-g="xtro"]').length, valider: c.querySelectorAll('[data-g="xtrvoir"][data-id="a_valider"]').length, suivi: c.querySelectorAll('.gx-st.mini').length } : null });
    ok(!!d, 'tableau de bord : carte « Échanges de documents » affichée');
    ok(d && /1 reçu\(s\) à ouvrir/.test(d.pills.join('|')) && /1 à valider/.test(d.pills.join('|')) && /3 envoi\(s\) en cours · 2 non ouvert\(s\)/.test(d.pills.join('|')), 'carte : reçus à ouvrir, à valider, envois en cours et non ouverts (' + (d && d.pills.join(' | ')) + ')');
    ok(d && d.lignes >= 3 && d.ouvrir === 1 && d.valider >= 1 && d.suivi >= 1, 'carte : actions directes (Valider, Ouvrir) et suivi des envois en étapes');
    await p.click('.gxd-all'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => tab === 'ged' && G.view === 'echanges' && GT.sous === 'a_valider'), '« Tout voir » mène à GED › Échanges, sur ce qui attend l’utilisateur');

    // 2. envoyés : suivi en étapes, relance, prolongation
    await p.click('.gx-seg [data-id="envoye"]'); await p.waitForTimeout(400);
    const e = await p.evaluate(() => { const c = [...document.querySelectorAll('.gx-c')]; const st = el => [...el.querySelectorAll('.gx-st li')].map(l => (l.className || '-') + ':' + l.textContent.replace(/\d.*$/, '').trim()); return { n: c.length, g: [...document.querySelectorAll('.gx-g')].map(x => x.textContent), s1: st(c[0]), s2: st(c[1]), s3: st(c[2]), rel: c.map(x => !!x.querySelector('[data-g="xtrrel"]')), pro: c.map(x => !!x.querySelector('[data-g="xtrpro"]')), tit: (c[2].querySelector('.gx-st li:nth-child(2)') || {}).title } });
    ok(e.n === 3 && e.g.length >= 2, 'envoyés regroupés par date (' + e.g.join(', ') + ')');
    ok(/ok:Envoyé/.test(e.s1[0]) && /ok:Prévenu/.test(e.s1[1]) && /ok:Vu/.test(e.s1[2]) && /^-:Ouvert/.test(e.s1[3]), 'suivi : envoyé ✓, prévenu ✓, vu ✓, pas encore ouvert');
    ok(e.s2.every(x => /^ok/.test(x)) && e.s2.length === 5, 'suivi complet : ouvert et téléchargé cochés');
    ok(/^er:Prévenu/.test(e.s3[1]) && /non remis/.test(e.tit), 'e-mail non remis signalé en rouge, avec l’explication');
    ok(e.rel[0] && !e.rel[1] && e.rel[2] && e.pro.every(Boolean), 'Relancer seulement si le document n’est pas ouvert ; Prolonger sur chaque accès accordé');
    await p.click('.gx-c [data-g="xtrrel"]'); await p.waitForTimeout(400);
    await p.click('.gx-c [data-g="xtrpro"]'); await p.waitForTimeout(400);
    ok(appels.some(a => a[0] === 'relancer' && a[1].p_id === 'e1') && appels.some(a => a[0] === 'prolonger' && a[1].p_id === 'e1' && a[1].p_jours === 7), 'relance et prolongation (+7 jours) envoyées au serveur');
    await p.fill('#gx_q', 'ministere'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelectorAll('.gx-c').length === 1 && /Courrier ministère/.test(document.querySelector('.gx-c').textContent)), 'recherche instantanée, sans tenir compte des accents');
    await p.fill('#gx_q', ''); await p.waitForTimeout(100);

    // 3. reçus : accusé « vu » envoyé une fois ; nouveau signalé ; expire bientôt
    await p.click('.gx-seg [data-id="recu"]'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => { const c = [...document.querySelectorAll('.gx-c')]; return { neuf: c[0].classList.contains('neuf') && !!c[0].querySelector('.gx-new'), bientot: /Expire bientôt/.test(c[1].querySelector('.gx-pill').textContent) } });
    ok(appels.filter(a => a[0] === 'vus').length === 1, 'reçus : accusé « vu » envoyé une seule fois au serveur');
    ok(r.neuf && r.bientot, 'reçus : document non ouvert signalé (pastille orange), « Expire bientôt » à moins de 24 h');

    // 4. journal (Service Archivage) : indicateurs, filtres, export sûr
    await p.click('.gx-seg [data-id="journal"]'); await p.waitForTimeout(700);
    const j = await p.evaluate(() => ({ k: [...document.querySelectorAll('.gx-k .kpi b')].map(b => b.textContent), lignes: document.querySelectorAll('.gx-t tbody tr').length, th: [...document.querySelectorAll('.gx-t th')].map(t => t.textContent) }));
    ok(j.k[0] === '4' && j.k[1] === '50 %' && j.k[2] === '1' && j.k[3] === '1' && j.lignes === 4, 'journal : 4 transmissions, 50 % ouvertes, 1 non ouverte, 1 en attente (' + j.k.join(' | ') + ')');
    ok(appels.some(a => a[0] === 'journal' && a[1].p_du), 'journal : période de 30 jours demandée au serveur par défaut');
    await p.click('.gx-k [data-id="attente"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.querySelectorAll('.gx-t tbody tr').length === 1 && document.getElementById('gx_js').value === 'attente'), 'clic sur un indicateur : filtre appliqué');
    await p.click('.gx-k [data-id="attente"]'); await p.waitForTimeout(300);
    const csv = await p.evaluate(async () => { let blob = null; const o = window.gSave; window.gSave = b => { blob = b }; gTrCSV(); window.gSave = o; if (!blob) return ''; const u = new Uint8Array(await blob.arrayBuffer()); return (u[0] === 0xef && u[1] === 0xbb && u[2] === 0xbf ? '\ufeff' : '') + new TextDecoder().decode(u.subarray(3)) });
    ok(csv.charCodeAt(0) === 0xfeff && csv.split('\r\n').length === 5 && /;"Avec ""guillemets""; et point-virgule";/.test(csv) && /;'=Formule piégée;/.test(csv), 'export : lisible par Excel (UTF-8, point-virgule), guillemets échappés, formules neutralisées');
    await p.click('.gx-jf [data-id="tout"]'); await p.waitForTimeout(500);
    ok(appels.filter(a => a[0] === 'journal').some(a => a[1].p_du === null), 'période « Tout » : journal complet demandé');
    ok(!erreurs(h).length, 'ordinateur : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close(); }

  // 5. plusieurs destinataires, échec partiel affiché clairement
  { const { h, p, appels } = await ouvrir(root, {});
    await p.evaluate(F => { tab = 'ged'; G.F = [F]; render(); gTrOuvrir(F) }, FN); await p.waitForTimeout(400);
    for (const k of [0, 0, 0]) { await p.fill('#gtr_q', 'ab'); await p.waitForTimeout(500); await p.keyboard.press('Enter'); await p.waitForTimeout(150) }
    const m = await p.evaluate(() => ({ chips: document.querySelectorAll('.gtr-chip').length, lab: document.getElementById('gtr_gol').textContent, nb: document.getElementById('gtr_nb').textContent }));
    ok(m.chips === 3 && /à 3 collègues/.test(m.lab) && /3 \/ 10/.test(m.nb), 'trois collègues choisis (sans doublon), bouton « Transmettre à 3 collègues »');
    await p.focus('#gtr_q'); await p.keyboard.press('Backspace'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.querySelectorAll('.gtr-chip').length === 2), 'retour arrière dans le champ vide : dernier collègue retiré');
    await p.fill('#gtr_q', 'ab'); await p.waitForTimeout(500); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    await p.click('#gtr_go'); await p.waitForTimeout(900);
    const b = await p.evaluate(() => ({ h2: document.querySelector('.gtr-ok h2').textContent, li: [...document.querySelectorAll('.gtr-bilan li')].map(l => l.textContent), ko: (document.querySelector('.gtr-ko') || {}).textContent || '' }));
    ok(appels.filter(a => a[0] === 'transmettre').length === 3, 'une transmission par collègue envoyée au serveur');
    ok(/transmis à 2 collègues/.test(b.h2) && b.li.filter(x => /Non transmis/.test(x)).length === 1 && /déjà transmis/.test(b.ko), 'bilan : 2 transmis, 1 refusé avec la raison (' + b.h2 + ')');
    await h.close(); }

  // 6. téléphone, demandeur : carte du tableau de bord sans débordement, pas de journal ; aucun échange = pas de carte
  { const { h, p } = await ouvrir(root, { role: 'demandeur', mobile: true });
    await p.evaluate(() => { tab = 'dash'; render() }); await p.waitForTimeout(1200);
    const t = await p.evaluate(() => ({ carte: !!document.querySelector('.gxd'), large: document.documentElement.scrollWidth <= innerWidth + 1, journal: gTrJournalOK() }));
    ok(t.carte && t.large && !t.journal, 'téléphone (demandeur) : carte affichée sans débordement ; pas d’accès au journal complet');
    await p.evaluate(() => { tab = 'ged'; G.view = 'echanges'; GT.sous = 'envoye'; render() }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && !document.querySelector('.gx-seg [data-id="journal"]')), 'téléphone : échanges sans débordement, sans onglet Journal');
    ok(!erreurs(h).length, 'téléphone : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
    await h.close(); }
  { const { h, p } = await ouvrir(root, { role: 'demandeur', mobile: true, vide: true });
    await p.evaluate(() => { tab = 'dash'; render() }); await p.waitForTimeout(1000);
    ok(await p.evaluate(() => !document.querySelector('.gxd')), 'aucun échange : pas de carte sur le tableau de bord (rien d’inutile)');
    await h.close(); }
  // 7. téléphone, administrateur : journal en cartes lisibles
  { const { h, p } = await ouvrir(root, { mobile: true });
    await p.evaluate(() => { tab = 'ged'; G.view = 'echanges'; GT.sous = 'journal'; GT.J = null; GT.jt = 0; render() }); await p.waitForTimeout(900);
    const j = await p.evaluate(() => { const tr = document.querySelector('.gx-t tbody tr'); return { bloc: tr && getComputedStyle(tr).display === 'block', etiq: tr && getComputedStyle(tr.querySelector('td'), '::before').content, large: document.documentElement.scrollWidth <= innerWidth + 1 } });
    ok(j.bloc && /Date/.test(j.etiq) && j.large, 'téléphone : le journal devient une liste de cartes étiquetées, sans débordement');
    await h.close(); }
  console.log(`   ${pass} réussis, ${fail} échec(s)`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
