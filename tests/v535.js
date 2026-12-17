// 5.35 : premier écran plus rapide et lecture des PDF fiable.
// - js/ged.js n'est plus lu au démarrage : le tableau de bord s'affiche sans l'attendre, la GED arrive à l'ouverture de son onglet
//   (ou quand le navigateur est libre) ; un bouton de la GED touché trop tôt est rejoué une fois le module chargé ;
// - lecture des documents : une page bloquée est sautée au bout du délai et notée, la suite continue ; une page qui a fait
//   fermer l'onglet deux fois est sautée sans être relue ; pause pendant un dépôt ; jamais de reprise automatique sur téléphone ;
// - bibliothèque supabase-js 2.120.1 ; dépôt de l'original signé dans la GED (lettres) de nouveau possible.
const { launch } = require('./harness');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const reseau = p => p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));
(async () => {
  const root = path.resolve(__dirname, '..');
  const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
  const html = lire('index.html'), noyau = lire('js/noyau.js'), lanc = lire('js/lancement.js'), ged = lire('js/ged.js'), lettres = lire('js/lettres.js');

  // 1. fichiers : lancement.js appelé au démarrage, ged.js seulement déclaré comme module
  ok(/<script src="js\/lancement\.js\?v=[0-9a-f]{10}" integrity="sha384-[^"]+"><\/script>/.test(html), 'js/lancement.js appelé au démarrage avec son empreinte');
  ok(/<link rel="nita-module" data-mod="ged" href="js\/ged\.js\?v=[0-9a-f]{10}" integrity="sha384-[^"]+">/.test(html) && !/<script[^>]+js\/ged\.js/.test(html), 'js/ged.js déclaré comme module à la demande (plus de balise script)');
  ok(/\ninit\(\);\n/.test(lanc) && !/\ninit\(\);\n/.test(ged), 'le démarrage de l’application (init) est dans js/lancement.js');
  ok(Buffer.byteLength(ged) > 150000 && Buffer.byteLength(lanc) < 40000, 'au démarrage, ' + Math.round(Buffer.byteLength(ged) / 1024) + ' Ko de GED en moins à lire (socle gardé : ' + Math.round(Buffer.byteLength(lanc) / 1024) + ' Ko)');
  ok(!/if\(!window\.G\)throw/.test(lettres) && /await gedPret\(\)/.test(lettres), 'lettres : le dépôt de l’original signé dans la GED ne bute plus sur « GED indisponible »');
  // supabase-js 2.120.1 : même fichier sur jsDelivr (empreinte) et en copie de secours
  const lib = fs.readFileSync(path.join(root, 'js/lib/supabase-2.120.1.js')), sri = 'sha384-' + crypto.createHash('sha384').update(lib).digest('base64');
  ok(html.includes('supabase-js@2.120.1/dist/umd/supabase.js" integrity="' + sri + '"') && noyau.includes('"js/lib/supabase-2.120.1.js","' + sri + '"'), 'supabase-js 2.120.1 : page, copie de secours et empreinte identiques');

  // 2. ordinateur : le tableau de bord s'affiche alors que la GED n'est pas encore arrivée
  let h = await launch({ root, mfa: 'aal2', mobile: false, gedAuto: false }); let p = h.page; await reseau(p);
  let tenir = true; const enAttente = [];
  await p.route(/\/js\/ged\.js\?v=/, r => { if (tenir) enAttente.push(r); else r.continue() });
  await p.goto(h.origin + '/');
  const dash = await p.waitForFunction(() => document.querySelector('.kpi') || /Bonjour/.test((document.getElementById('app') || {}).innerText || ''), null, { timeout: 30000 }).then(() => true, () => false);
  const avant = await p.evaluateBrut(() => typeof gedView);
  ok(dash && avant === 'undefined', 'tableau de bord affiché sans attendre la GED (module pas encore arrivé)');
  ok(await p.evaluateBrut(() => getComputedStyle(document.getElementById('nged')).display !== 'none'), 'bouton GED visible tout de suite');
  await p.evaluateBrut(() => document.querySelector('nav button[data-v="ged"]').click()); await p.waitForTimeout(300);
  ok(await p.evaluateBrut(() => tab === 'ged' && !!document.querySelector('#app .sk')), 'onglet GED : squelette affiché pendant le chargement');
  tenir = false; enAttente.forEach(r => r.continue());
  const charge = await p.waitForFunction(() => typeof gedView === 'function', null, { timeout: 15000 }).then(() => true, () => false);
  await p.waitForTimeout(600);
  ok(charge && await p.evaluateBrut(() => tab === 'ged' && !document.querySelector('#app > .sk:first-child')), 'GED chargée puis affichée à la place du squelette');
  ok(!erreurs(h).length, 'aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));

  // 3. lecture d'un PDF : page bloquée sautée, onglet fermé deux fois sur une page, pause pendant un dépôt
  const r = await p.evaluateBrut(async () => {
    const appels = [], idx = [], txt = [];
    const sb = gsb(), from0 = sb.from.bind(sb);
    sb.from = t => {
      if (t === 'ged_index') return { upsert: async row => { idx.push(row); return { error: null } }, select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
      if (t === 'ged_textes') return { upsert: async rows => { txt.push(...rows); return { error: null } } };
      return from0(t);
    };
    const page = n => ({ getTextContent: async () => ({ items: [{ str: 'Texte de la page ' + n + ' : contrat de travail et avenant signé.', hasEOL: true }] }), getViewport: () => ({ width: 600, height: 800 }), cleanup: () => { } });
    const doc = { numPages: 4, getPage: n => { appels.push(n); return n === 2 ? new Promise(() => { }) : Promise.resolve(page(n)) }, destroy: () => { } };
    window.gPdfLib = async () => ({});
    window.gR2 = async () => ({ url: 'https://exemple.invalid/x', entetes: {} });
    window.gRangeDoc = async () => doc;
    IXA.tmax = 300;
    const f = { id: 'fx', nom: 'dossier.pdf', mime: 'application/pdf', stockage: 'r2', chemin: 'sv0/x', taille: 10 };
    // pause : un dépôt est en cours pendant 1,2 s
    window.__envoi = true; setTimeout(() => { window.__envoi = false }, 1200);
    localStorage.removeItem('nita_ix_page');
    const t0 = Date.now(); await ixFichier(f, null); const duree = Date.now() - t0;
    const finA = Object.assign({}, idx[idx.length - 1] || {}), pagesA = txt.map(x => x.page);
    // reprise après fermeture de l'onglet sur la page 3 (deuxième fois) : la page 3 est sautée sans être relue
    appels.length = 0; txt.length = 0; idx.length = 0;
    localStorage.setItem('nita_ix_page', JSON.stringify({ f: 'fx', p: 3, n: 2 }));
    await ixFichier(f, { etat: 'en_cours', pages_faites: 2, methode: 'texte', erreur: finA.erreur });
    const fin = idx[idx.length - 1] || {};
    return { appels, pagesA, finA, pages: txt.map(x => x.page), fin, duree, repere: localStorage.getItem('nita_ix_page') };
  });
  ok(r.pagesA.join(',') === '1,3,4' && r.finA.etat === 'fini' && /sautée\(s\) : 2$/.test(r.finA.erreur || ''), 'page bloquée sautée au bout du délai, la suite est lue (' + r.pagesA.join(',') + ') et la page est notée : « ' + (r.finA.erreur || '') + ' »');
  ok(r.pages.join(',') === '4' && !r.appels.includes(3) && r.fin.etat === 'fini' && /sautée\(s\) : 2, 3$/.test(r.fin.erreur || ''), 'reprise : la page qui a fait fermer l’onglet deux fois est sautée sans être relue (« ' + (r.fin.erreur || '') + ' »)');
  ok(r.duree >= 1100, 'lecture en pause pendant le dépôt (' + r.duree + ' ms)');
  ok(r.repere === null, 'repère de page en cours effacé à la fin');
  ok(r.fin.par !== undefined, 'chaque enregistrement indique qui lit le document (un autre ordinateur ne le reprend pas en même temps)');
  const d = await p.evaluateBrut(async () => { let annule = false; IXA.tmax = 50; try { await ixDelai(new Promise(() => { }), () => { annule = true }); return { ok: false } } catch (e) { return { ok: !!e.delai, annule, msg: e.message } } });
  ok(d.ok && d.annule, 'délai dépassé : la lecture de la page est arrêtée (' + d.msg + ')');
  ok(await p.evaluateBrut(() => { window.__envoi = true; const a = ixOccupe(); window.__envoi = false; return a && !ixOccupe() }), 'dépôt en cours détecté (pause), puis reprise');
  ok(await p.evaluateBrut(() => ixAutoOK()), 'ordinateur, administrateur : reprise automatique possible');
  ok(/Elle se met en pause pendant un dépôt ou une consultation/.test(await p.evaluateBrut(() => ixHTML())), 'explication affichée dans la GED');
  await h.close();

  // 4. téléphone : jamais de reprise automatique
  h = await launch({ root, mfa: 'aal2', mobile: true }); p = h.page; await reseau(p);
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
  const tel = await p.evaluate(async () => { await gedPret(); return { f: typeof ixAutoOK, v: typeof ixAutoOK === 'function' ? ixAutoOK() : null } });
  ok(tel.f === 'function' && tel.v === false, 'téléphone : la lecture des documents ne démarre jamais seule ' + JSON.stringify(tel));
  ok(!erreurs(h).length, 'téléphone : aucune erreur de script' + (erreurs(h)[0] ? ' — ' + erreurs(h)[0] : ''));
  await h.close();

  console.log(pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ECHEC ' + (e && e.stack || e)); process.exit(1) });
