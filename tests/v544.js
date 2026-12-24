// 5.44 : au clavier, un bouton choisi n’est jamais caché par la flèche fixe d’une barre ; « Annuler » nommé avec le code du document ; Safari n’assombrit pas les thèmes clairs.
const { launch } = require('./harness');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, RACINE = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const zones = Array.from({ length: 28 }, (_, i) => ({ id: 'z' + i, data: { num: String(i + 1).padStart(2, '0'), nom: 'Zone ' + (i + 1), groupe: 'Niamey', tel: '', actif: true, note: '' } }));
const auth = Array.from({ length: 6 }, (_, i) => ({ code: 'ABCD-EFGH-JKLM-' + (1000 + i), type: 'Rapport', titre: 'RAPPORT MENSUEL', ref: 'RTR-2026-12', emis_le: '23/12/2026 12:40', emis_par: 'Essai', complet: true, revoque: i === 3, nb_verif: 0 }));
const ouvrir = async o => { const h = await launch(Object.assign({ root: RACINE, mfa: 'aal2', role: 'admin', nDocs: 60, data: { rc_zones: zones, rc_cartons: [], rc_sacs: [] }, rpc: { authentifications_liste: () => auth } }, o));
  await h.page.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await h.page.goto(h.origin + '/'); await h.page.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 30000 }).catch(() => { }); await h.page.waitForTimeout(1500); return h };
const onglet = async (p, v) => { await p.evaluate(v => document.querySelector('nav button[data-v="' + v + '"]').click(), v); await p.waitForTimeout(800) };
// Parcourt une barre avec la vraie touche Tab (puis Maj+Tab) et mesure, à chaque bouton choisi, les pixels cachés par une flèche
const parcours = async (p, sel, touche) => {
  const n = await p.evaluate(([s, t]) => { const b = document.querySelector(s); if (!b) return 0; b.scrollLeft = t === 'Tab' ? 0 : b.scrollWidth; const L = [...b.querySelectorAll('button,input,select')].filter(x => x.tabIndex >= 0 && !x.matches('.flh,.snf') && x.offsetWidth); const d = t === 'Tab' ? L[0] : L[L.length - 1]; d.focus({ preventScroll: true }); return L.length }, [sel, touche]);
  let pire = 0, vus = 0, defile = false;
  for (let i = 1; i < n + 3 && vus < n - 1; i++) { await p.keyboard.press(touche); await p.waitForTimeout(260);
    const m = await p.evaluate(s => { const b = document.querySelector(s), a = document.activeElement; if (!b || !b.contains(a) || a.matches('.flh,.snf')) return null; const r = a.getBoundingClientRect(), B = b.getBoundingClientRect(); let c = 0;
      for (const f of b.querySelectorAll('.flh,.snf')) { if (getComputedStyle(f).display === 'none') continue; const q = f.getBoundingClientRect(); c = Math.max(c, Math.min(r.right, q.right) - Math.max(r.left, q.left)) }
      return { c, large: r.width > B.width - 84, x: b.scrollLeft } }, sel);
    if (!m) continue; vus++; if (m.x > 4) defile = true; if (!m.large) pire = Math.max(pire, m.c) }
  return { n, vus, pire: Math.round(pire), defile } };

(async () => {
  const h = await ouvrir({ mobile: true, viewport: { width: 390, height: 844 } }), p = h.page;
  await onglet(p, 'recus'); await p.waitForFunction(() => document.querySelector('.rcnav'), null, { timeout: 10000 }).catch(() => { }); await p.waitForTimeout(500);
  for (const [t, nom] of [['Tab', 'Tab'], ['Shift+Tab', 'Maj+Tab']]) { const r = await parcours(p, '.rcnav', t); ok(r.vus >= 3 && r.defile && r.pire <= 0, 'Reçus, ' + nom + ' : aucun bouton choisi sous une flèche (' + r.vus + ' boutons, au pire ' + r.pire + ' px cachés)') }
  await onglet(p, 'adm'); await p.waitForFunction(() => document.querySelector('.secnav') && document.querySelector('[data-a="aurev"]'), null, { timeout: 10000 }).catch(() => { }); await p.waitForTimeout(500);
  for (const [t, nom] of [['Tab', 'Tab'], ['Shift+Tab', 'Maj+Tab']]) { const r = await parcours(p, '.secnav', t); ok(r.vus >= 3 && r.defile && r.pire <= 0, 'Administration (sommaire), ' + nom + ' : aucun bouton choisi sous une flèche (' + r.vus + ' boutons, au pire ' + r.pire + ' px cachés)') }
  // Au doigt ou à la souris, la barre ne bouge pas sous l’appui
  { const m = await p.evaluate(() => { const b = document.querySelector('.secnav'); b.scrollLeft = 300; const B = b.getBoundingClientRect(), c = [...b.querySelectorAll('button:not(.snf)')].find(x => { const r = x.getBoundingClientRect(); return r.right > B.right - 34 && r.left < B.right - 50 }), r = c.getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2, s: b.scrollLeft } });
    await p.mouse.move(m.x, m.y); await p.mouse.down(); await p.waitForTimeout(120); const s = await p.evaluate(() => document.querySelector('.secnav').scrollLeft); await p.mouse.up();
    ok(Math.abs(s - m.s) < 2, 'à l’appui (doigt ou souris), la barre ne bouge pas (' + Math.round(m.s) + ' → ' + Math.round(s) + ')'); await p.waitForTimeout(700) }
  // Documents authentifiés : un nom différent par bouton, qui commence par le mot affiché (WCAG 2.5.3)
  const a = await p.evaluate(() => [...document.querySelectorAll('[data-a="aurev"]')].map(b => ({ v: b.dataset.v, t: b.textContent.trim(), n: b.getAttribute('aria-label') || b.textContent.trim() })));
  ok(a.length === 5 && new Set(a.map(x => x.n)).size === 5 && a.every(x => x.t === 'Annuler' && x.n.startsWith('Annuler') && x.n.includes(x.v)), 'lecteur d’écran : chaque « Annuler » porte le code de son document, affichage inchangé (' + (a[0] || {}).n + ')');
  await p.click('[data-a="aurev"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(c => document.getElementById('dlg').open && document.getElementById('dlg').textContent.includes(c), a[0].v), '« Annuler » ouvre toujours la fenêtre du bon document');
  await p.evaluate(() => document.getElementById('dlg').close());
  // Safari 27.3 (assombrissement automatique) : téléphone en mode sombre, chaque thème clair demande « only light »
  await p.emulateMedia({ colorScheme: 'dark' });
  const cs = await p.evaluate(() => { const r = document.documentElement, av = r.dataset.theme, o = {}; for (const t of ['nita', 'doux', 'light', 'dark']) { r.dataset.theme = t; o[t] = getComputedStyle(r).colorScheme } r.dataset.theme = av; return o });
  ok(['nita', 'doux', 'light'].every(t => /only/.test(cs[t]) && /light/.test(cs[t]) && !/dark/.test(cs[t])) && cs.dark === 'dark', 'appareil en mode sombre : thèmes clairs protégés de l’assombrissement automatique ' + JSON.stringify(cs));
  ok(!h.errs || !h.errs.filter(e => !/Failed to load resource/.test(e)).length, 'aucune erreur JavaScript');
  await h.browser.close();
  console.log(`\n${pass} réussis, ${fail} en échec`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
