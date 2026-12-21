// 5.37 : publication sécurisée, numéros BS et BE donnés par le serveur, lisibilité et cibles tactiles (WCAG 2.2 AA).
// Le serveur est simulé ; la fonction numero_suivant (préfixes BS et BE) a été vérifiée sur la base par un essai annulé.
const { launch } = require('./harness');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
(async () => {
  const root = path.resolve(__dirname, '..');
  const lire = f => fs.readFileSync(path.join(root, f), 'utf8');

  // 1. Chaîne de publication
  const wf = lire('.github/workflows/publier.yml');
  const haut = wf.split(/\njobs:/)[0], jobs = wf.split(/\njobs:/)[1] || '';
  const ctrl = jobs.split(/\n  publier:/)[0], pub = jobs.split(/\n  publier:/)[1] || '';
  ok(/\npermissions:\n  contents: read\n/.test(haut) && !/pages: write|id-token: write/.test(haut), 'workflow : droits en lecture seule par défaut');
  ok(!/pages: write|id-token: write/.test(ctrl) && /pages: write/.test(pub) && /id-token: write/.test(pub), 'workflow : écriture Pages et jeton réservés à l’étape « Publication »');
  const uses = [...wf.matchAll(/uses:\s*(\S+)/g)].map(m => m[1]);
  ok(uses.length === 4 && uses.every(u => /@[0-9a-f]{40}$/.test(u)), 'workflow : les 4 actions sont figées par leur empreinte complète');
  ok(/npm ci --ignore-scripts/.test(wf) && !/npm install/.test(wf), 'workflow : installation verrouillée (npm ci, sans scripts)');
  const verrou = JSON.parse(lire('tests/package-lock.json')), pk = JSON.parse(lire('tests/package.json'));
  ok(Object.entries(pk.devDependencies).every(([n, v]) => verrou.packages['node_modules/' + n] && verrou.packages['node_modules/' + n].version === v), 'package-lock.json présent et conforme à package.json');
  ok(fs.existsSync(path.join(root, '.github/dependabot.yml')), 'Dependabot : propositions mensuelles de mise à jour');

  // 2. Numéros BS et BE
  const noyau = lire('js/noyau.js'), arch = lire('js/archives.js');
  ok(/function lsRef\(\)\{return freeNum\("prets","BS"\)\}/.test(noyau), 'bon de sortie : numéro demandé au serveur');
  ok(/ref=await freeNum\("prets","BE"\)/.test(noyau) && !/"BE-"\+new Date/.test(noyau), 'bon d’entrée : numéro demandé au serveur, plus calculé sur l’appareil');
  ok(!/=lsRef\(\)/.test(noyau + arch) && (noyau + arch).split('await lsRef()').length === 4, 'les 3 usages du numéro de sortie attendent la réponse du serveur');

  // 3. Affichage sur le plus petit téléphone
  const h = await launch({ root, mfa: 'aal2', mobile: true, viewport: { width: 320, height: 640 } }); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/');
  await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }); await p.waitForTimeout(1500);
  const num = await p.evaluate(async () => [await lsRef(), await freeNum('prets', 'BE')]);
  const an = new Date().getFullYear();
  ok(new RegExp('^BS-' + an + '-\\d{3}$').test(num[0]) && new RegExp('^BE-' + an + '-\\d{3}$').test(num[1]), 'numéros reçus du serveur : ' + num.join(' et '));
  ok(h.MF.log.includes('rpc:numero_suivant:BS') && h.MF.log.includes('rpc:numero_suivant:BE'), 'un appel au serveur par numéro');
  const petits = () => p.evaluate(() => { const r = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { const el = n.parentElement; if (!n.textContent.trim() || !el || !el.getClientRects().length || el.closest('[hidden],dialog:not([open])')) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue; if (parseFloat(cs.fontSize) < 12) r.push(el.className + ' ' + cs.fontSize) } return [...new Set(r)] });
  const pt = await petits();
  ok(!pt.length, 'tableau de bord : aucun texte sous 12 px' + (pt.length ? ' (' + pt.slice(0, 3).join(', ') + ')' : ''));
  const yc = await p.evaluate(() => { const b = [...document.querySelectorAll('.ycb')]; const l = [...document.querySelectorAll('.ycl')].filter(x => x.textContent.trim()).map(x => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect() });
    return { n: b.length, min: Math.min(...b.map(x => x.getBoundingClientRect().width)), chev: l.some((r, i) => i && r.left < l[i - 1].right + 2) } });
  ok(yc.n > 1 && yc.min >= 24 && !yc.chev, `graphique des années : ${yc.n} barres d’au moins 24 px (${Math.round(yc.min)} px), libellés séparés`);
  await p.evaluate(() => document.querySelector('nav button[data-v="inv"]').click()); await p.waitForTimeout(1200);
  const mn = await p.evaluate(async () => { const d = document.querySelector('details.mnu'); d.open = true; await new Promise(r => setTimeout(r, 100)); const m = d.querySelector('.mnul').getBoundingClientRect(); d.open = false; return [m.left, m.right, document.documentElement.clientWidth] });
  ok(mn[0] >= 0 && mn[1] <= mn[2], `menu « Exporter et imprimer » entièrement dans l’écran (${Math.round(mn[0])} → ${Math.round(mn[1])} / ${mn[2]} px)`);
  await p.evaluate(() => document.querySelector('nav button[data-v="pret"]').click()); await p.waitForTimeout(1200);
  const ps = await p.evaluate(() => [...document.querySelectorAll('.psel')].map(c => { const r = c.getBoundingClientRect(); return Math.min(r.width, r.height) }));
  ok(ps.length && Math.min(...ps) >= 24, `prêts : cases à cocher d’au moins 24 px (${ps.length} cases)`);
  const pt2 = await petits();
  ok(!pt2.length, 'prêts : aucun texte sous 12 px' + (pt2.length ? ' (' + pt2.slice(0, 3).join(', ') + ')' : ''));
  await p.evaluate(() => { const b = [...document.querySelectorAll('#app button')].find(b => /Demander une consultation/.test(b.textContent)); b.click() }); await p.waitForTimeout(900);
  const fl = await p.evaluate(() => [...document.querySelectorAll('.flt3 select')].map(s => Math.round(s.getBoundingClientRect().width)));
  ok(fl.length === 3 && Math.min(...fl) >= 130, 'demande de consultation : filtres assez larges pour être lus (' + fl.join(', ') + ' px)');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement horizontal à 320 px');
  ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'aucune erreur de script');
  await h.close();
  console.log(pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
