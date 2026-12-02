// 4.98 : renommer un emplacement ; versement saisi ligne par ligne (intitulé ; nombre ; date du document) ; aucune erreur JavaScript.
const { launch, mkData } = require('./harness');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const D = mkData(60);
  D.docs.forEach((d, i) => { d.data.statut = 'disponible'; d.data.empl = i < 7 ? 'Salle A · Rayon 1' : 'Salle B' });
  const data = { docs: D.docs, prets: [], directions: D.directions, services: D.services };
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 60, data });
  const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(2000);

  // 1. Emplacements : bouton « Renommer » et renommage de toutes les entrées
  await p.evaluate(() => { tab = 'adm'; renderNow() }); await p.waitForTimeout(500);
  const btn = await p.evaluate(() => !!document.querySelector('[data-a="olocren"][data-v="Salle A · Rayon 1"]'));
  ok(btn, 'bouton « Renommer » proposé pour chaque emplacement');
  h.MF.log.length = 0;
  await p.evaluate(() => { window.__askText = () => '  Salle A ·  Rayon 2 '; window.__ask = () => true; document.querySelector('[data-a="olocren"][data-v="Salle A · Rayon 1"]').click() });
  await p.waitForTimeout(1200);
  const lot = h.MF.log.filter(l => l.startsWith('lot:')).join('');
  const nb = (lot.match(/"empl":"Salle A · Rayon 2"/g) || []).length;
  ok(nb === 7, 'les 7 entrées de l’emplacement reçoivent le nouveau nom, espaces nettoyés (' + nb + ')');
  ok(!/moves/.test(lot), 'renommage : l’historique des déplacements n’est pas modifié');

  // 2. Nouveau versement : lignes intitulé ; nombre ; date du document (4.99 : mois et année, ou année seule)
  await p.evaluate(() => { tab = 'vers'; renderNow() }); await p.waitForTimeout(400);
  await p.evaluate(() => openVers()); await p.waitForTimeout(300);
  const champs = await p.evaluate(() => { const r = document.querySelector('#lg_v .lig'); return r ? [...r.querySelectorAll('input,select')].map(i => i.getAttribute('aria-label')) : [] });
  ok(champs.slice(0, 4).join('|') === 'Intitulé du document|Nombre|Mois du document (facultatif)|Année du document', 'chaque ligne : intitulé, nombre, mois, année (' + champs.join(', ') + ')');
  await p.fill('#lg_v .lig:nth-child(1) .lg_t', 'Factures fournisseurs janvier 2025');
  await p.fill('#lg_v .lig:nth-child(1) .lg_n', '3');
  await p.selectOption('#lg_v .lig:nth-child(1) .lg_m', '1');
  await p.fill('#lg_v .lig:nth-child(1) .lg_a', '2025');
  await p.evaluate(() => document.querySelector('[data-a="ligadd"][data-v="v"]').click());
  const nl = await p.evaluate(() => document.querySelectorAll('#lg_v .lig').length);
  ok(nl === 4, '« + Ajouter une ligne » ajoute une ligne (' + nl + ')');
  await p.evaluate(() => { document.querySelector('#lgp_v').value = 'Pièces de caisse ; 2 ; 15/03/2025 ; chemise abîmée\nRelevés bancaires ; 1 ; note sans date'; document.querySelector('[data-a="ligpaste"][data-v="v"]').click() });
  const L = await p.evaluate(() => ligRead('v'));
  ok(L.length === 3, 'lignes vides ignorées, liste collée ajoutée (' + L.length + ')');
  ok(JSON.stringify(L[0]) === JSON.stringify(['Factures fournisseurs janvier 2025', 3, '', '', '2025-01']), 'ligne saisie : ' + JSON.stringify(L[0]));
  ok(JSON.stringify(L[1]) === JSON.stringify(['Pièces de caisse', 2, 'chemise abîmée', '', '2025-03']), 'date JJ/MM/AAAA ramenée au mois : ' + JSON.stringify(L[1]));
  ok(L[2][4] === '' && L[2][2] === 'note sans date', 'texte non daté gardé en remarque : ' + JSON.stringify(L[2]));
  ok(await p.evaluate(() => ligDate('31/02/2025') === '2025-02' && ligDate('2024') === '2024' && ligDate('13/2025') === '' && ligDate('mars 2023') === '2023-03'), 'formats reconnus : AAAA, MM/AAAA, « mars 2023 » ; mois 13 refusé');
  await p.evaluate(() => { const r = document.querySelector('#lg_v .lig:nth-child(3)'); r.querySelector('[data-a="ligdel"]').click() });
  ok(await p.evaluate(() => document.querySelectorAll('#lg_v .lig').length === 2 && ligRead('v').length === 2), 'bouton ✕ : ligne supprimée');
  h.MF.log.length = 0;
  await p.fill('#f_direction', D.directions[0].data.nom); await p.fill('#f_service', D.services[0].data.nom);
  await p.evaluate(() => document.querySelector('[data-a="savevers"]').click()); await p.waitForTimeout(1200);
  const ins = h.MF.log.filter(l => /^(insert|lot):/.test(l)).join(' ');
  ok(/"lignes":\[\["Factures fournisseurs janvier 2025",3,"","","2025-01"\],\["Pièces de caisse",2/.test(ins), 'versement enregistré avec la date de chaque document');

  // 3. Acceptation : la date du document donne l’année et le mois de l’entrée
  const acc = await p.evaluate(() => { const s = accVers.toString(); return /ddoc:ligPer/.test(s) && /MOIS12\[/.test(s) });
  ok(acc, 'acceptation : date du document reportée sur l’entrée (date, année, mois)');
  // 4. compatibilité : ancien versement à 3 colonnes
  const anc = await p.evaluate(() => JSON.stringify(fixVers({ lignes: [['Ancien dossier', '2', 'x']] }).lignes));
  ok(anc === '[["Ancien dossier",2,"x","",""]]', 'anciens versements relus sans perte (' + anc + ')');

  const err = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
  ok(!err.length, 'aucune erreur JavaScript ' + JSON.stringify(err.slice(0, 3)));
  await h.close();
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
