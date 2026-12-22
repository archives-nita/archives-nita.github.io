// 5.41 : audit complet – accords en nombre, recherche par pertinence, listes de choix, menu entier sur portable, bandeaux harmonisés, raccourcis de l'icône.
const { launch, mkData } = require('./harness');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const ouvrir = async (o, adr = '/') => { const h = await launch(Object.assign({ mfa: 'aal2' }, o)); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + adr); await p.waitForFunction(() => window.SBME && window.SBME() && document.querySelector('#app .kpi'), null, { timeout: 30000 }).catch(() => { }); await p.waitForTimeout(900); return h };
const aller = (p, v) => p.evaluate(v => document.querySelector('nav button[data-v="' + v + '"]').click(), v);

(async () => {
  const root = path.resolve(__dirname, '..'), lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  // 1. Icône installée
  const man = JSON.parse(lire('manifest.json'));
  ok(man.icons.some(i => i.purpose === 'maskable' && fs.existsSync(path.join(root, i.src))), 'icône adaptée aux formes Android présente');
  ok((man.shortcuts || []).length === 4 && man.shortcuts.every(s => /^\/\?ouvrir=(recherche|inv|pret|ged)$/.test(s.url)), 'quatre raccourcis sur l’icône installée');

  // 2. Ordinateur portable 1366 × 768
  const D = mkData(400); D.prets = D.prets.filter(x => x.data.statut !== 'en_cours').concat(D.prets.filter(x => x.data.statut === 'en_cours').slice(0, 1));
  D.docs.push({ id: 'zz1', data: { ...D.docs[0].data, intitule: 'Convention de partenariat NIGELEC', cote: 'JU-2019-777', annee: 2019, mots: '', statut: 'disponible' } });
  D.docs.unshift({ id: 'aa0', data: { ...D.docs[0].data, intitule: 'Courrier divers', cote: 'AD-2020-001', annee: 2026, mots: 'convention, partenariat', statut: 'disponible' } });
  { const h = await ouvrir({ root, mobile: false, viewport: { width: 1366, height: 768 }, data: D }), p = h.page;
    const m = await p.evaluate(() => { const s = document.querySelector('.side'), b = [...document.querySelectorAll('nav button')].filter(x => x.offsetParent); return { d: s.scrollHeight - s.clientHeight, bas: b[b.length - 1].getBoundingClientRect().bottom, h: Math.min(...b.map(x => x.offsetHeight)) } });
    ok(m.d <= 1 && m.bas <= 768 && m.h >= 24, 'menu entier visible à 1366 × 768 sans défilement ' + JSON.stringify(m));
    ok(await p.evaluate(() => ['offl', 'inst'].every(i => { const e = document.getElementById(i); return !e || e.classList.contains('on') || (getComputedStyle(e).boxShadow === 'none' && getComputedStyle(e).visibility === 'hidden') })), 'aucune ombre ni bouton caché des bandeaux masqués');
    ok(await p.evaluate(() => pls(1) === '' && pls(0) === '' && pls(2) === 's' && pls('1\u202f672') === 's' && pls('–') === '(s)' && nbAcc(1, ' entrée(s) arrivent à échéance') === '1 entrée arrive à échéance' && nbAcc(3, ' entrée(s) arrivent à échéance') === '3 entrées arrivent à échéance'), 'accords en nombre : 0 et 1 au singulier, 2 et plus au pluriel');
    ok(await p.evaluate(() => { const t = document.querySelector('.tdl').innerText; return /(^|\n)1 retour en retard/.test(t) && !/\(s\)/.test(t) }), 'tableau de bord : « 1 retour en retard », plus de « (s) »');
    // animation du bandeau : au changement d'onglet seulement, pas à chaque actualisation des données
    await p.waitForTimeout(900); ok(await p.evaluate(() => { renderNow(); const e = document.querySelector('#app .hx'); return e.getAnimations().length === 0 && getComputedStyle(e).opacity === '1' }), 'actualisation des données : le bandeau ne clignote plus');
    // recherche rapide
    const q = async t => { await p.evaluate(() => cmdOpen()); await p.fill('#cmdq', t); await p.waitForTimeout(350); const r = await p.evaluate(() => [...document.querySelectorAll('#cmdr .cmdi b')].map(b => b.textContent)); await p.evaluate(() => document.getElementById('cmdk').close()); return r };
    let r = await q('convention partenariat'); ok(r[0] === 'Convention de partenariat NIGELEC' && r.includes('Courrier divers'), 'recherche : l’intitulé passe avant les mots-clés (' + r.slice(0, 2).join(' | ') + ')');
    r = await q('ju-2019-777'); ok(r[0] === 'Convention de partenariat NIGELEC', 'recherche : cote exacte en premier');
    r = await q('maintenance'); ok(r.some(x => /^Mode maintenance/.test(x)), 'recherche : rubriques de l’administration trouvées');
    await p.evaluate(() => { openFiche('zz1'); document.getElementById('dlg').close(); cmdOpen() }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => (document.querySelector('#cmdr .cmdg') || {}).textContent === 'Consultés récemment' && document.querySelector('#cmdr .cmdi b').textContent === 'Convention de partenariat NIGELEC'), 'recherche vide : fiches consultées récemment');
    ok(await p.evaluate(() => { for (let i = 0; i < localStorage.length; i++) if (/zz1|NIGELEC/.test(localStorage.getItem(localStorage.key(i)))) return false; return true }), 'fiches récentes en mémoire seulement (rien sur l’appareil)');
    await p.evaluate(() => document.getElementById('cmdk').close());
    // bandeaux et listes
    for (const v of ['isad', 'cons', 'inv']) { await aller(p, v); await p.waitForTimeout(300); ok(await p.evaluate(() => !!document.querySelector('#app > .phd.hx h2')), 'bandeau commun : ' + v) }
    ok(await p.evaluate(() => { const L = [...document.querySelectorAll('#app select')].filter(s => s.offsetParent); return L.length >= 5 && L.every(s => /svg/.test(getComputedStyle(s).backgroundImage) && parseFloat(getComputedStyle(s).paddingRight) >= 28) }), 'listes de choix : flèche visible');
    await aller(p, 'cons'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => new Set([...document.querySelectorAll('.kpis .kpi')].map(k => Math.round(k.getBoundingClientRect().left))).size % 3 === 0), 'conservation : chiffres clés sans case vide');
    ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'aucune erreur de script'); await h.close(); }

  // 3. Téléphone : pastille à côté de l'icône ; raccourci « Rechercher »
  { const h = await ouvrir({ root, mobile: true, viewport: { width: 390, height: 844 } }, '/?ouvrir=recherche'), p = h.page;
    ok(await p.waitForFunction(() => document.getElementById('cmdk').open, null, { timeout: 8000 }).then(() => true, () => false), 'raccourci « Rechercher » : la recherche s’ouvre une fois connecté');
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.cmdx .cxt')).display !== 'none' && getComputedStyle(document.querySelector('.cmdx .cxo')).display === 'none'), 'téléphone : bouton « Fermer » au lieu de « Échap »');
    await p.evaluate(() => document.getElementById('cmdk').close());
    ok(await p.evaluate(() => { const b = document.querySelector('nav button[data-v="pret"]'), i = b.querySelector('.ni').getBoundingClientRect(), n = b.querySelector('.nbg').getBoundingClientRect(); const l = Math.max(0, Math.min(i.right, n.right) - Math.max(i.left, n.left)); return l / i.width < 0.4 }), 'pastille des prêts : l’icône reste visible');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement horizontal');
    ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'aucune erreur de script'); await h.close(); }
  console.log(pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
