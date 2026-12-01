// 4.96 : revue du code – écritures groupées « tout ou rien », entrées gelées bloquant la destruction,
// résultats de contrôle écrits clé par clé, surlignage sans couper les entités, aucune erreur JavaScript.
const { launch, mkData } = require('./harness');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const D = mkData(60), d0 = D.docs[0], d1 = D.docs[1], d2 = D.docs[2];
  [d0, d1, d2].forEach(d => { d.data.statut = 'disponible'; d.data.liste = 'PV-2026-901' });
  d1.data.gel = true;
  const ap = { 0: 'u1', 1: 'u2', 2: 'u3', 3: 'u4' };
  const data = { docs: D.docs, prets: [], directions: D.directions, services: D.services,
    destructions: [{ id: 'x901', data: { num: 'PV-2026-901', statut: 'a_valider', ap, sensible: false, direction: d0.data.direction, srv: [d0.data.service], items: [d0, d1, d2].map(d => ({ id: d.id, label: d.data.intitule, nb: 1, fin: 2020 })) } }],
    controles: [{ id: 'c901', data: { num: 'CTRL-2026-901', statut: 'en_cours', date: '2026-12-01', portee: 'Essai', items: [[d0.id, 'a', ''], [d2.id, 'b', '']], res: {} } }] };
  const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 60, data });
  const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(2000);
  // 1. écriture groupée
  const n = await p.evaluate(async () => { try { return await db.lot([{ k: 'u', p: 'docs/d000005', o: { obs: 'essai 4.96' } }, { k: 'cle', p: 'controles/c901', a: 'res', b: 'd000005', v: 'p' }]) } catch (e) { return 'err:' + e.message } });
  ok(n === 2, 'écriture groupée envoyée en une seule requête au serveur (' + n + ')');
  ok(h.MF.log.some(l => l.startsWith('lot:') && l.includes('"k":"cle"') && l.includes('"a":"res"')), 'écriture d’une seule clé (résultat de contrôle) transmise au serveur');
  // 2. liste de destruction avec une entrée gelée : destruction non proposée, retrait proposé
  const bl = await p.evaluate(() => { const x = destr.find(y => y.id === 'x901'); return x ? destBloq(x).map(d => d.id) : null });
  ok(JSON.stringify(bl) === JSON.stringify([d1.id]), 'entrée gelée repérée dans la liste de destruction (' + JSON.stringify(bl) + ')');
  await p.evaluate(() => { tab = 'cons'; renderNow() }); await p.waitForTimeout(400);
  const ui = await p.evaluate(() => ({ exec: !!document.querySelector('[data-a="exec"][data-v="x901"]'), ret: !!document.querySelector('[data-a="dxret"][data-v="x901"]') }));
  ok(!ui.exec && ui.ret, 'bouton « Enregistrer la destruction » masqué, « Retirer ces entrées » proposé');
  h.MF.log.length = 0;
  await p.evaluate(() => { window.__ask = () => true; const b = document.querySelector('[data-a="dxret"][data-v="x901"]'); b && b.click() }); await p.waitForTimeout(800);
  const lot = h.MF.log.find(l => l.startsWith('lot:')) || '';
  ok(lot.includes('destructions') && lot.includes(d1.id) && lot.includes('"liste":""'), 'retrait : liste et entrée gelée mises à jour ensemble');
  // 3. contrôle : un clic n'écrit que la clé concernée
  h.MF.log.length = 0;
  await p.evaluate(id => setCtl('c901', id, 'a'), d2.id); await p.waitForTimeout(400);
  const lc = h.MF.log.find(l => l.startsWith('lot:')) || '';
  ok(lc.includes('"b":"' + d2.id + '"') && !lc.includes('"o":{"res"'), 'contrôle : seul le résultat cliqué est écrit (pas la liste entière)');
  // 4. surlignage de la recherche : entités intactes
  const hl = await p.evaluate(() => gHl('R&D amp', 'amp'));
  ok(hl === 'R&amp;D <mark>amp</mark>', 'surlignage sans couper « &amp; » (' + hl + ')');
  // 5. ancien onglet « Mes fichiers » retiré, aucune erreur
  const fic = await p.evaluate(() => typeof window.ficView === 'undefined' && typeof window.ficList === 'undefined');
  ok(fic, 'code de l’ancien onglet « Mes fichiers » retiré');
  const err = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
  ok(!err.length, 'aucune erreur JavaScript ' + JSON.stringify(err.slice(0, 3)));
  await h.close();
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
