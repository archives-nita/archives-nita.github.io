// 5.02 : GED – dépôt de 3 à 4 fichiers en même temps, résumé avant l'envoi, lots de 500, reprise d'un dossier interrompu ;
// affichage téléphone et tablette (bouton « + », filtres, champ de filtre, onglets GED) ; outils d'administration chargés à la demande.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const ouvrir = async (h, attente) => { const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(attente || 1500); return p };
const erreurs = h => h.errors.filter(e => /pageerror/.test(e));

/* GED simulée dans la page : stockage, contrôle serveur et base, avec un temps de réponse et le nombre d'envois simultanés */
const GED_SIM = () => {
  const S = window.__sim = { put: 0, max: 0, cours: 0, dos: 0, fic: 0, appels: 0 };
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  window.gPut = async () => { S.put++; S.cours++; S.max = Math.max(S.max, S.cours); await attendre(25); S.cours--; return { ok: true, status: 200 } };
  window.gR2 = async (a, o) => { S.appels++; await attendre(5); if (a === 'depot') return { chemin: 'srv1/' + Math.random().toString(36).slice(2), url: 'https://r2.invalid/x' }; return {} };
  const table = t => ({ insert: row => ({ select: async () => { await attendre(3);
    if (t === 'ged_dossiers') { S.dos++; return { data: [{ id: 'dos' + S.dos, service_id: row.service_id, parent: row.parent, nom: row.nom }], error: null } }
    S.fic++; return { data: [Object.assign({ id: 'f' + S.fic, lignee: 'l' + S.fic, version: 1, courant: true, statut: 'actif' }, row)], error: null } } }) });
  window.GEDSB = () => ({ from: table, rpc: async () => ({ data: [], error: null }) });
  G.srv = 'srv1'; G.dos = null; G.D = []; G.F = []; G.cache = {}; G.stop = false;
};
/* un dossier fictif : n fichiers texte dans 3 sous-dossiers, plus des cas à refuser */
const DOSSIER = n => { const L = [], f = (nom, txt) => new File([txt], nom, { type: 'text/plain' });
  for (let i = 0; i < n; i++) L.push({ f: f('piece-' + i + '.txt', 'Contenu de la pièce ' + i), rel: ['Contrats 2025', ['Janvier', 'Février', 'Mars'][i % 3]] });
  L.push({ f: f('programme.exe', 'MZ'), rel: ['Contrats 2025'] }, { f: f('vide.txt', ''), rel: ['Contrats 2025'] }, { f: f('Thumbs.db', 'x'), rel: ['Contrats 2025'] },
    { f: f('copie-a.txt', 'même contenu'), rel: ['Contrats 2025'] }, { f: f('copie-b.txt', 'même contenu'), rel: ['Contrats 2025'] });
  return L };

(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), admin = fs.readFileSync(path.join(root, 'js/admin.js'), 'utf8'), outils = fs.readFileSync(path.join(root, 'js/outils.js'), 'utf8');
  const noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');

  // 1. Fichiers : outils d'administration dans un module déclaré (non lu au démarrage), avec empreinte SRI
  ok(/<link rel="nita-module" data-mod="outils" href="js\/outils\.js\?v=[0-9a-f]{10}" integrity="sha384-[^"]+">/.test(html) && !/<script[^>]+js\/outils\.js/.test(html), 'js/outils.js déclaré comme module à la demande (avec empreinte SRI), pas chargé au démarrage');
  ok(/function doImp\(/.test(outils) && /function bagExport\(/.test(outils) && !/function doImp\(|function bagExport\(/.test(admin) && /^const norm=/m.test(admin) && /^const hid=/m.test(admin), 'export, BagIt et import déplacés ; fonctions partagées (norm, hid) restées dans js/admin.js');
  ok(/aria-label="Chargement des données"><div class="kpis">/.test(noyau) && /aria-label="Chargement des prêts"/.test(noyau), 'squelettes de chargement à l’accueil et dans les prêts');

  // 2. Un demandeur ne télécharge jamais les outils d'administration ; un administrateur les reçoit au premier usage
  {
    const h = await launch({ root, role: 'demandeur', mobile: true, nDocs: 60 }); const p = await ouvrir(h, 9000);
    ok(!h.srvLog.some(x => /outils\.js/.test(x)), 'demandeur : js/outils.js jamais téléchargé (9 s après l’ouverture)');
    await h.close();
  }
  {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 60 }); const p = await ouvrir(h, 1500);
    ok(!h.srvLog.some(x => /outils\.js/.test(x)), 'administrateur : js/outils.js pas lu au démarrage');
    const r = await p.evaluate(async () => await modOutils(() => typeof doImp + '|' + typeof bagExport + '|' + typeof exportXls));
    ok(r === 'function|function|function' && h.srvLog.some(x => /outils\.js\?v=/.test(x)), 'administrateur : outils chargés au premier usage (' + r + ')');
    await p.evaluate(() => { tab = 'inv'; renderNow(); document.querySelector('[data-a="imp"]').click() }); await p.waitForTimeout(600);
    ok(await p.evaluate(() => document.getElementById('dlg').open && !!document.getElementById('xf')), 'bouton « Importer » : fenêtre d’import ouverte');
    ok(!erreurs(h).length, 'administrateur : aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
    await h.close();
  }

  // 3. GED : analyse, envoi parallèle, lots de 500, dossiers créés une fois, doublons, reprise, interruption
  {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: false, nDocs: 60 }); const p = await ouvrir(h, 1500);
    await p.evaluate(GED_SIM);
    const A = await p.evaluate(src => { const L = (new Function('return ' + src))()(1200); const A = gAnalyse(L, null); window.__L = L; return { ok: A.ok.length, refus: A.refus.map(r => r.why).join(' / '), sys: A.sys, doub: A.doub.length, octets: A.octets } }, DOSSIER.toString());
    ok(A.ok === 1202 && A.sys === 1 && /type de fichier non accepté/.test(A.refus) && /fichier vide/.test(A.refus), 'résumé avant l’envoi : ' + A.ok + ' à envoyer, refus expliqués (' + A.refus + '), ' + A.sys + ' fichier système ignoré');
    await p.evaluate(() => { G.drop = window.__L; gedDepotDlg(null, true, window.__L) }); await p.waitForTimeout(300);
    const dlg = await p.evaluate(() => ({ t: document.getElementById('g_res').innerText, b: document.querySelector('[data-g="depot-go"]').textContent }));
    ok(/1202\s*à envoyer/.test(dlg.t) && /2\s*refusé/.test(dlg.t) && /3 lots de 500/.test(dlg.t) && dlg.b === 'Déposer 1202 fichiers', 'fenêtre de dépôt : résumé affiché, découpage annoncé, bouton « ' + dlg.b + ' »');
    await p.evaluate(() => document.getElementById('dlg').close());
    const t0 = Date.now();
    const r = await p.evaluate(async () => { const r = await gedUpload(window.__L, { description: '', annee: null, cat: '', confidentiel: false }, null, { reprise: true }); return { ok: r.ok, errs: r.errs, nd: r.nd, deja: r.deja, max: __sim.max, put: __sim.put, dos: __sim.dos } });
    const ms = Date.now() - t0;
    ok(r.max >= 3 && r.max <= 4, 'envoi de ' + r.max + ' fichiers en même temps (ordinateur)');
    ok(r.ok === 1201 && r.put === 1201, r.ok + ' fichiers déposés en ' + Math.round(ms / 1000) + ' s (au-delà de 1 000 : découpage automatique, plus de refus en bloc)');
    ok(r.dos === 4 && r.nd === 4, 'chaque dossier créé une seule fois malgré les envois simultanés (' + r.dos + ' dossiers)');
    ok(r.errs.some(e => /copie-b\.txt.*identique/.test(e)) && r.errs.filter(e => /identique/.test(e)).length === 1, 'doublon exact dans l’envoi détecté par l’empreinte et non déposé');
    const r2 = await p.evaluate(async () => { __sim.put = 0; const A = gAnalyse(window.__L, null); const r = await gedUpload(window.__L, { description: '', annee: null, cat: '', confidentiel: false }, null, { reprise: true }); return { deja: A.deja.length, ok: r.ok, put: __sim.put, rd: r.deja } });
    ok(r2.deja === 1201 && r2.put === 0 && r2.rd === 1201, 'reprise : les ' + r2.deja + ' fichiers déjà déposés au même endroit ne sont pas renvoyés');
    const r3 = await p.evaluate(async () => { G.F = []; G.D = []; __sim.put = 0; setTimeout(() => { G.stop = true }, 400); const r = await gedUpload(window.__L, { description: '', annee: null, cat: '', confidentiel: false }, null, { reprise: true }); return { ok: r.ok, arret: r.arret } });
    ok(r3.arret > 0 && r3.ok > 0 && r3.ok + r3.arret <= 1202, 'interruption : arrêt propre après les fichiers en cours (' + r3.ok + ' déposés, ' + r3.arret + ' restants)');
    const r4 = await p.evaluate(async () => { const r = await gedUpload([window.__L[0]], { description: '', annee: null, cat: '', confidentiel: false }, null, {}); return { ok: r.ok, errs: r.errs } });
    ok(r4.ok === 0 && /identique déjà présent/.test(r4.errs[0] || ''), 'dossier synchronisé : comportement inchangé (fichier identique signalé)');
    ok(!erreurs(h).length, 'GED : aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
    await h.close();
  }
  {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 60, ua: 'Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }); const p = await ouvrir(h, 1500);
    await p.evaluate(GED_SIM);
    const r = await p.evaluate(async src => { const L = (new Function('return ' + src))()(60); const r = await gedUpload(L, { description: '', annee: null, cat: '', confidentiel: false }, null, { reprise: true }); return { ok: r.ok, max: __sim.max } }, DOSSIER.toString());
    ok(r.max === 3 && r.ok === 61, 'téléphone : ' + r.max + ' fichiers en même temps (' + r.ok + ' déposés)');
    await h.close();
  }

  // 4. Affichage sur 360, 390, 820 et 1 440 px : rien ne déborde, le bouton « + » ne recouvre rien, filtres signalés, champ lisible, onglets GED lisibles
  for (const [w, hgt] of [[360, 780], [390, 844], [820, 1180], [1440, 900]]) {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: w < 1024, viewport: { width: w, height: hgt }, nDocs: 300, scheme: 'light' }); const p = await ouvrir(h, 1500);
    for (const t of ['dash', 'inv']) {
      await p.evaluate(t => { tab = t; renderNow(); scrollTo(0, 0) }, t); await p.waitForTimeout(1300);
      const r = await p.evaluate(() => { const fb = document.getElementById('fab'), B = document.body.classList, cs = getComputedStyle(fb);
        const vis = cs.display !== 'none' && fb.style.visibility !== 'hidden' && !B.contains('fabc') && !B.contains('fabh') && cs.opacity !== '0';
        let gene = []; if (vis) { const a = fb.getBoundingClientRect(); fb.style.pointerEvents = 'none';
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const el = document.elementFromPoint(a.left + a.width * i / 3, a.top + a.height * j / 3); if (el && el.closest('#app') && el.closest('button,a,input,select,.b,.kpi,[data-a]')) gene.push(el.textContent.trim().slice(0, 15)) } fb.style.pointerEvents = '' }
        return { deb: document.documentElement.scrollWidth - document.documentElement.clientWidth, gene: [...new Set(gene)] } });
      ok(r.deb <= 1 && !r.gene.length, w + ' px, ' + (t === 'dash' ? 'accueil' : 'inventaire') + ' : aucun débordement, bouton « + » sans rien recouvrir' + (r.gene.length ? ' (recouvre : ' + r.gene.join('|') + ')' : ''));
    }
    if (w <= 390) {
      const f = await p.evaluate(() => { const r = document.querySelector('.row.filt'), q = document.getElementById('q'), c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(q);
        c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const place = q.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        return { fx: r.classList.contains('fx-f'), fl: (b => b && getComputedStyle(b).display !== 'none' ? 'flèche' : '')(r.querySelector('.flh.d')), ph: c.measureText(q.placeholder).width <= place, add: document.querySelector('.qadd').getBoundingClientRect().width } });
      ok(f.fx && !!f.fl && f.ph && f.add < 70, w + ' px : filtres défilants signalés par « › », texte du champ de filtre entier, bouton « + » compact');
      await p.evaluate(() => { document.getElementById('app').innerHTML = '<div class="ghd"><div class="gtabs"><button class="gtab on">Documents</button><button class="gtab">Récents</button><button class="gtab">Journal et rapports</button><button class="gtab">Gestion des accès</button></div></div>' });
      const g = await p.evaluate(() => [...document.querySelectorAll('.gtab')].map(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height < 50));
      ok(g.every(Boolean), w + ' px : onglets GED lisibles en entier, sur une ligne chacun');
    }
    ok(!erreurs(h).length, w + ' px : aucune erreur JavaScript ' + erreurs(h).slice(0, 2).join(' | '));
    await h.close();
  }

  // 5. Inventaire de plus de 5 000 fiches : seules les cartes visibles sont dessinées
  {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 6000 }); const p = await ouvrir(h, 3000);
    const r = await p.evaluate(() => { tab = 'inv'; const t = performance.now(); renderNow(); const d = performance.now() - t, l = document.getElementById('lst'), c = l && l.querySelector('.card');
      return { lourd: !!(l && l.classList.contains('lourd')), cv: c ? getComputedStyle(c).contentVisibility : '', ms: Math.round(d), n: docs.length } });
    ok(r.lourd && r.cv === 'auto', r.n + ' fiches : liste allégée (content-visibility), affichage en ' + r.ms + ' ms');
    await h.close();
  }
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
