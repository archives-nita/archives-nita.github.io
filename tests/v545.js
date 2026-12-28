// 5.45 : saisie jamais interrompue par le changement d’un collègue, aucun redessin inutile, flèches du clavier, messages visibles et lus, menu entier sur écran bas.
const { launch } = require('./harness');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, RACINE = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const zones = Array.from({ length: 28 }, (_, i) => ({ id: 'z' + i, data: { num: String(i + 1).padStart(2, '0'), nom: 'Zone ' + (i + 1), groupe: 'Niamey', tel: '', actif: true, note: '' } }));
const sacs = [{ id: 's1', data: { date: '2026-12-08', zone: 'z1', n: 12, kind: 'collecte', mode: 'collective', note: '', lot: 'L1' } }];
const cartons = [{ id: 'c1', data: { annee: 2024, m: 5, zone: 'z1', type: 'Envoi', lot: 1, empl: 'R1', saisie: '2026-12-01', cat: 'RC1' } }];
const ouvrir = async o => { const h = await launch(Object.assign({ root: RACINE, mfa: 'aal2', role: 'admin', mobile: false, nDocs: 120, data: { rc_zones: zones, rc_cartons: cartons, rc_sacs: sacs }, rpc: { authentifications_liste: () => [] } }, o));
  await h.page.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await h.page.goto(h.origin + '/'); await h.page.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 30000 }).catch(() => { }); await h.page.waitForTimeout(2500); return h };
const onglet = async (p, v) => { await p.evaluate(v => document.querySelector('nav button[data-v="' + v + '"]').click(), v); await p.waitForTimeout(900) };
const clic = async (p, s) => { await p.evaluate(s => document.querySelector(s).click(), s); await p.waitForTimeout(500) };
// Changement d’un collègue visible à l’écran (l’inventaire, les prêts et les reçus bougent), reçu en arrière-plan
const collegue = p => p.evaluate(async () => { if (tab === 'recus') RECUS.sacs = RECUS.sacs.concat([{ id: 'n' + Math.random(), date: '2026-12-09', zone: 'z2', n: 3, kind: 'collecte', mode: 'collective', note: '', lot: 'N' + Math.random() }]); window.__force = (window.__force || 0) + 1; RD.h = ''; renderFond(); await new Promise(r => setTimeout(r, 250)) });

(async () => {
  let h = await ouvrir(), p = h.page;
  // 1. Pendant la frappe, l’écran ne bouge pas ; après, il se met à jour en gardant tout
  const cas = async (nom, prep, sel, frappe, attendu) => {
    await prep(); await p.focus(sel); await p.evaluate(s => { document.querySelector(s).__m = 1 }, sel);
    await p.keyboard.type(frappe[0], { delay: 30 }); await collegue(p);
    const a = await p.evaluate(s => { const e = document.querySelector(s); return { meme: e.__m === 1, act: document.activeElement === e } }, sel);
    await p.keyboard.type(frappe[1], { delay: 30 });
    await p.evaluate(() => { RD.use = -1e6 }); await collegue(p); await collegue(p);      // plus de frappe depuis 12 s : redessin
    const b = await p.evaluate(s => { const e = document.querySelector(s); return { v: e.value, act: document.activeElement === e } }, sel);
    await p.keyboard.type(frappe[2], { delay: 30 }); const v = await p.evaluate(s => document.querySelector(s).value, sel);
    ok(a.meme && a.act && b.act && v === attendu, nom + ' : rien ne bouge pendant la frappe, puis texte et curseur gardés (« ' + v + ' »' + (a.meme ? '' : ', champ redessiné pendant la frappe') + (b.act ? '' : ', curseur perdu') + ')') };
  await cas('Équipe, recherche', () => onglet(p, 'team'), '#ps', ['ab', 'cd', 'ef'], 'abcdef');
  await cas('Administration, message de maintenance', async () => { await onglet(p, 'adm'); await p.fill('#mt_msg', '') }, '#mt_msg', ['Pan', 'ne ', 'ce soir'], 'Panne ce soir');
  await cas('Reçus, nouvelle zone', async () => { await onglet(p, 'recus'); await clic(p, '[data-rc="v"][data-v="zon"]'); await clic(p, '[data-rc="znew"]') }, '#rz_nom', ['Tal', 'lad', 'jé'], 'Talladjé');
  { await p.fill('#rz_note', 'près du marché'); await p.focus('#rz_tel'); await p.evaluate(() => document.activeElement.blur()); await collegue(p);
    const r = await p.evaluate(() => [document.querySelector('#rz_nom').value, document.querySelector('#rz_note').value]); ok(r[0] === 'Talladjé' && r[1] === 'près du marché', 'Reçus, nouvelle zone : texte gardé même après avoir quitté le champ (' + r.join(' ; ') + ')') }
  { await clic(p, '[data-rc="zcancel"]'); await clic(p, '[data-rc="zedit"][data-v="z3"]'); await p.fill('#rz_tel', '+227 11'); await clic(p, '[data-rc="zedit"][data-v="z4"]').catch(() => { }); await p.evaluate(async () => { RECUS.ZE = 'z4'; render(); await new Promise(r => setTimeout(r, 300)) });
    const r = await p.evaluate(() => [document.querySelector('#rz_nom').value, document.querySelector('#rz_tel').value]); ok(r[0] === 'Zone 5' && r[1] === '', 'Reçus : le texte d’une zone ne passe jamais dans une autre (' + r.join(' ; ') + ')'); await clic(p, '[data-rc="zcancel"]') }
  await cas('Reçus, collecte (nombre de sacs)', async () => { await clic(p, '[data-rc="v"][data-v="col"]') }, '[data-rcq="z3"]', ['1', '2', '3'], '123');
  await cas('Reçus, note de la collecte', async () => { }, '[data-rcf="cf_note"]', ['ab', 'cd', 'ef'], 'abcdef');
  { await p.focus('[data-rcf="cf_note"]'); await p.keyboard.press('Home'); await p.keyboard.press('ArrowRight'); await p.evaluate(() => { RD.use = -1e6 }); await collegue(p); await p.keyboard.type('X'); ok(await p.evaluate(() => document.querySelector('[data-rcf="cf_note"]').value) === 'aXbcdef', 'curseur remis au même endroit du texte, pas à la fin') }
  await clic(p, '[data-rc="v"][data-v="reg"]'); await cas('Reçus, recherche d’un carton', async () => { }, '#rc_q', ['zo', 'ne', ' 2'], 'zone 2'); await p.fill('#rc_q', '');
  // Après un enregistrement, le formulaire revient bien à zéro
  { await clic(p, '[data-rc="cnew"]'); await p.fill('[data-rcf="d_qty"]', '5'); await p.evaluate(async () => { RECUS.D.qty = 1; render(); await new Promise(r => setTimeout(r, 300)) }); ok(await p.evaluate(() => document.querySelector('[data-rcf="d_qty"]').value) === '1', 'après un enregistrement, « Nombre de cartons » revient à 1'); await clic(p, '[data-rc="ccancel"]') }
  // 2. Blocs dépliés
  for (const [v, s] of [['cons', '#app details'], ['vers', '#app details'], ['isad', '#app details']]) { await onglet(p, v); const r = await p.evaluate(async s => { const d = document.querySelector(s); if (!d) return null; const a = d.open; d.open = !a; RD.h = ''; renderFond(); await new Promise(r => setTimeout(r, 300)); const n = document.querySelector(s); return n !== d && n.open === !a }, s); ok(r, v + ' : un bloc ouvert (ou fermé) à la main le reste') }
  // 3. Aucun redessin inutile
  for (const v of ['dash', 'inv', 'pret', 'cons', 'rap', 'recus', 'team', 'adm']) { await onglet(p, v); await p.waitForTimeout(400);
    const n = await p.evaluate(async () => { renderFond(); await new Promise(r => setTimeout(r, 300)); let n = 0; const o = new MutationObserver(l => { for (const m of l) if (m.target.id === 'app') n += m.addedNodes.length }); o.observe(document.getElementById('app'), { childList: true }); const e = document.getElementById('app').firstElementChild; for (let i = 0; i < 3; i++) { renderFond(); await new Promise(r => setTimeout(r, 120)) } o.disconnect(); return e === document.getElementById('app').firstElementChild ? n : -1 });
    ok(n === 0, v + ' : un changement qui ne concerne pas l’écran ne redessine rien') }
  { await onglet(p, 'dash'); const r = await p.evaluate(async () => { const a = document.querySelector('.kpi b').textContent; docs = docs.slice(0, 100); renderFond(); await new Promise(r => setTimeout(r, 900)); return [a, document.querySelector('.kpi b').textContent] }); ok(r[0] !== r[1], 'un changement qui concerne l’écran s’affiche bien (' + r.join(' → ') + ')') }
  // 4. Clavier
  await onglet(p, 'rap'); await p.focus('.rtc.on'); const T = () => p.evaluate(() => [document.querySelector('.rtc.on').dataset.v, document.activeElement.dataset.v, document.querySelectorAll('.rtc[tabindex="0"]').length].join());
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); const t1 = await T(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); const t2 = await T(); await p.keyboard.press('Home'); await p.waitForTimeout(300); const t3 = await T(); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); const t4 = await T();
  ok(t1 === 'ann,ann,1' && t2 === 'inv,inv,1' && t3 === 'mens,mens,1' && t4 === 'audit,audit,1', 'Rapports : flèches, Début et retour au dernier (' + [t1, t2, t3, t4].join(' | ') + ')');
  await onglet(p, 'recus'); await p.focus('[data-rc="v"][data-v="rap"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok(await p.evaluate(() => document.activeElement.dataset.v) === 'rap', 'après Entrée sur une rubrique, le clavier reste sur le bouton (il repartait en haut de la page)');
  await p.evaluate(() => { tab = 'dash'; renderNow() }); await p.waitForTimeout(300); await p.evaluate(() => { const b = document.querySelector('[data-a="sgopen"]'); b && b.click() }); await p.waitForTimeout(500);
  { const r = await p.evaluate(() => { const b = document.querySelector('#dlg .sgtt.on'); if (!b) return 'absent'; b.focus(); return 'ok' }); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(100); const v = await p.evaluate(() => [(document.querySelector('#sg_type') || {}).value, document.activeElement.dataset.sgt, document.querySelectorAll('#dlg .sgtt[tabindex="0"]').length].join()); ok(r === 'ok' && /^(\w+),\1,1$/.test(v) && !v.startsWith('idee'), 'Suggestions : les flèches choisissent le type (' + v + ')'); await p.evaluate(() => document.getElementById('dlg').close()) }
  await onglet(p, 'inv'); ok(await p.evaluate(() => !!document.querySelector('.mnul') && !document.querySelector('[role=menu]')), 'menu « Exporter et imprimer » : de simples boutons pour les lecteurs d’écran');
  await onglet(p, 'ged'); await p.evaluate(async () => { await gedPret(); G.view = 'echanges'; render() }); await p.waitForTimeout(700);
  { const r = await p.evaluate(() => { const b = document.querySelector('.gx-seg [aria-selected="true"]'); if (!b) return ''; b.focus(); return b.dataset.id }); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600); const v = await p.evaluate(() => { const b = document.querySelector('.gx-seg [aria-selected="true"]'); return b ? b.dataset.id + ',' + (document.activeElement === b) : '' }); ok(r && v.endsWith(',true') && !v.startsWith(r + ','), 'GED › Échanges : les flèches changent de rubrique (' + r + ' → ' + v + ')') }
  ok(!h.errs || !h.errs.filter(e => !/Failed to load resource/.test(e)).length, 'aucune erreur JavaScript (ordinateur) ' + JSON.stringify((h.errs || []).filter(e => !/Failed to load resource/.test(e)).slice(0, 2)));
  await h.browser.close();
  // 5. Menu entier sur un portable à écran bas (150 %)
  for (const [w, ht] of [[1280, 640], [1280, 540], [1366, 700]]) { h = await ouvrir({ viewport: { width: w, height: ht }, nDocs: 40 }); const m = await h.page.evaluate(() => { const s = document.querySelector('.side'), b = [...document.querySelectorAll('nav button')].filter(x => x.offsetWidth); return { d: s.scrollHeight - s.clientHeight, h: Math.min(...b.map(x => x.offsetHeight)), n: b.length } }); ok(m.d <= 0 && m.h >= 24 && m.n >= 13, 'menu entier sans défilement en ' + w + ' × ' + ht + ' (' + m.n + ' boutons de ' + m.h + ' px)'); await h.browser.close() }
  // 6. Message visible par-dessus un formulaire ouvert, sur téléphone
  h = await ouvrir({ mobile: true, viewport: { width: 390, height: 844 } }); p = h.page; await onglet(p, 'inv'); await p.evaluate(() => document.getElementById('fab').click()); await p.waitForTimeout(500);
  { const o = await p.evaluate(() => document.getElementById('dlg').open); await p.evaluate(() => document.querySelector('#dlg [data-a="savedoc"]').click()); await p.waitForTimeout(400);
    const m = await p.evaluate(() => { const t = document.getElementById('toast'), r = t.getBoundingClientRect(); return { pop: t.matches(':popover-open'), txt: t.textContent, l: Math.round(r.left), r: Math.round(r.right), b: Math.round(r.bottom), role: t.getAttribute('role'), lu: (document.querySelector('#dlg>.tlu') || {}).textContent, W: innerWidth, H: innerHeight } });
    ok(o && m.pop && /obligatoires/.test(m.txt) && m.l >= 0 && m.r <= m.W && m.b <= m.H, 'message d’erreur affiché par-dessus le formulaire, entier (' + JSON.stringify([m.l, m.r, m.b]) + ')');
    ok(m.role === 'status' && m.lu === m.txt, 'message lu par les lecteurs d’écran, y compris dans une fenêtre') }
  ok(!h.errs || !h.errs.filter(e => !/Failed to load resource/.test(e)).length, 'aucune erreur JavaScript (téléphone)');
  await h.browser.close();
  console.log(`\n${pass} réussis, ${fail} en échec`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
