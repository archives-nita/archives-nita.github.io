// 4.93 – Essai d'injection : toutes les données fictives (intitulés, cotes, observations, emprunteurs, directions, services, noms…)
// contiennent du code HTML piégé. On parcourt les écrans, les fiches et les fenêtres : aucun élément piégé ne doit apparaître dans la page.
// Usage : node tests/securite.js <dossier>
const { launch, mkData, UID } = require('./harness');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const PIEGE = '"\'><b class="xpi">P</b><img src=x class="xpi"><a href="javascript:alert(1)" class="xpi">L</a>';
const pieger = o => { for (const k of Object.keys(o)) if (typeof o[k] === 'string' && o[k] && !/^(statut|mode|type|mois|retour|sortie|prevu|valide|par|docId|grp)$/.test(k) && !/^\d{4}-/.test(o[k])) o[k] = o[k] + PIEGE; return o };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const D = mkData(120);
  for (const c of ['docs', 'prets', 'directions', 'services']) D[c].forEach(r => pieger(r.data));
  // 4.93 : détail d'une demande liée à une sortie dont la référence est piégée (référence affichée sans échappement en 4.92)
  D.demandes = [{ id: 'dmx', data: { docId: D.docs[0].id, statut: 'traitee', par: UID, valPar: UID, valLe: '2026-10-01', creeLe: '2026-09-30', mode: 'Prêt interne', objet: 'Contrôle' } }];
  D.prets.push({ id: 'px', data: { ...D.prets[0].data, demId: 'dmx', docId: D.docs[0].id, ref: 'BS-2026-777' + PIEGE, statut: 'en_cours' } });
  for (const mobile of [false, true]) {
    const app = mobile ? 'téléphone' : 'ordinateur';
    const h = await launch({ root, mfa: 'aal2', mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, nDocs: 120, data: D });
    const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
    await p.addInitScript(() => { window.__xpi = []; new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; const l = n.matches('.xpi') ? [n] : [...n.querySelectorAll('.xpi')];
      l.forEach(e => window.__xpi.push((document.querySelector('nav button.on') || {}).dataset?.v + ' › ' + (e.parentElement && (e.parentElement.id || e.parentElement.className || e.parentElement.tagName)))) } }).observe(document, { childList: true, subtree: true }) });
    await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(1500);
    let clics = 0;
    for (const v of ['dash', 'inv', 'vers', 'pret', 'cons', 'isad', 'rap', 'team', 'adm']) {
      await p.evaluate(v => { const b = document.querySelector(`nav button[data-v="${v}"]`); if (b) b.click() }, v); await p.waitForTimeout(600);
      // boutons de l'écran qui ouvrent une fiche, une fenêtre ou un détail (sans téléchargement ni impression)
      const n = await p.evaluate(() => [...document.querySelectorAll('#app [data-a]')].filter(b => !/^(tab|close|print|xls|xlsx|csv|pdf|ead|zip|bag|dl|exp|logout|out)/.test(b.dataset.a) && b.offsetParent).length);
      for (let i = 0; i < Math.min(n, 14); i++) {
        await p.evaluate(i => { const L = [...document.querySelectorAll('#app [data-a]')].filter(b => !/^(tab|close|print|xls|xlsx|csv|pdf|ead|zip|bag|dl|exp|logout|out)/.test(b.dataset.a) && b.offsetParent); if (L[i]) L[i].click() }, i).catch(() => { });
        clics++; await p.waitForTimeout(250);
        await p.evaluate(() => { const d = document.getElementById('dlg'); if (d && d.open) d.close(); document.querySelectorAll('dialog[open]').forEach(x => x.close()) }).catch(() => { });
        await p.evaluate(v => { const b = document.querySelector(`nav button[data-v="${v}"]`); if (b && !b.classList.contains('on')) b.click() }, v).catch(() => { }); await p.waitForTimeout(150);
      }
      // fiche d'un document (inventaire)
      if (v === 'inv') { await p.evaluate(() => { const c = document.querySelector('#lst .card,#lst tr.ir'); if (c) c.click() }); await p.waitForTimeout(600); clics++; await p.keyboard.press('Escape') }
    }
    // détail de la demande liée à la sortie piégée
    if (!mobile) { await p.evaluate(() => { document.querySelector('nav button[data-v="pret"]').click() }); await p.waitForTimeout(500);
      const d = await p.evaluate(async () => { try { await demDetail('dmx'); await new Promise(r => setTimeout(r, 400)); const g = document.getElementById('dlg'); return { ouvert: !!(g && g.open), ref: !!(g && g.innerText.includes('BS-2026-777')), piege: g ? g.querySelectorAll('.xpi').length : -1 } } catch (e) { return { err: String(e) } } });
      ok(d.ouvert && d.ref && d.piege === 0, 'détail d’une demande : référence de sortie piégée affichée comme du texte ' + JSON.stringify(d));
      await p.evaluate(() => { const g = document.getElementById('dlg'); if (g && g.open) g.close() }); }
    // recherche rapide
    await p.keyboard.press('Control+k').catch(() => { }); await p.waitForTimeout(300); await p.keyboard.type('Factures'); await p.waitForTimeout(500); await p.keyboard.press('Escape');
    const r = await p.evaluate(() => ({ trouves: [...new Set(window.__xpi)], dans: document.querySelectorAll('.xpi').length, texte: document.body.innerText.includes('<b class="xpi">') }));
    ok(r.trouves.length === 0 && r.dans === 0, app + ' : aucune balise piégée insérée dans la page (' + clics + ' boutons essayés)' + (r.trouves.length ? ' → ' + r.trouves.slice(0, 8).join(' | ') : ''));
    ok(r.texte, app + ' : le code piégé est bien affiché comme du texte (preuve que les données ont été affichées)');
    const err = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
    ok(!err.length, app + ' : aucune erreur JavaScript ' + JSON.stringify(err.slice(0, 3)));
    await h.close();
  }
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
