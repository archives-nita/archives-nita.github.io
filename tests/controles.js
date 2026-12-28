// Archives NITA – contrôles avant publication (lancés automatiquement par GitHub à chaque dépôt).
// Si un seul contrôle échoue, la publication est annulée et la version en ligne reste inchangée.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RACINE = path.resolve(__dirname, '..');
let echecs = 0; const RESUME = [];   // 5.33 : détail des échecs, repris dans le résumé GitHub
const ok = (c, m, detail) => { console.log((c ? '  ok  ' : 'ECHEC ') + m); if (!c) { echecs++; RESUME.push([m, detail || '']); } };
const lire = f => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (e) { return null; } };

// 4.93 : la page est découpée en fichiers ; liste des fichiers obligatoires (avec une taille minimale, contre les fichiers tronqués)
const FICHIERS = { 'index.html': 15000, 'js/navigateur.js': 3000, 'css/app.css': 60000, 'js/demarrage.js': 8000, 'js/ecran.js': 2000, 'js/noyau.js': 100000,
  'js/archives.js': 150000, 'js/admin.js': 90000, 'js/lancement.js': 15000, 'js/ged.js': 120000, 'js/complements.js': 40000, 'js/outils.js': 15000, 'js/recus.js': 20000, 'js/cours.js': 12000, 'js/lettres.js': 40000, 'sw.js': 2000, 'manifest.json': 100, 'js/lib/supabase-2.120.1.js': 200000 };

console.log('== 1. Fichiers de l\'application');
const html = lire('index.html');
ok(!!html, 'index.html présent');
if (!html) process.exit(1);
for (const [f, min] of Object.entries(FICHIERS)) { const c = lire(f); ok(c !== null && c.length >= min, f + (c === null ? ' ABSENT' : ' présent et complet (' + Math.round(c.length / 1024) + ' Ko)')); }
const noyau = lire('js/noyau.js') || '';
const ver = (noyau.match(/const APP_VER="([^"]*)"/) || [])[1], repere = (html.match(/const APP_VER="([^"]*)"/) || [])[1];
ok(!!ver, 'numéro de version présent : ' + (ver || 'ABSENT'));
ok(!!ver && ver === repere, 'repère de version de index.html identique à js/noyau.js (sinon les appareils ne verraient pas la mise à jour)');
ok(/<\/html>\s*$/.test(html), 'index.html se termine correctement (pas de fichier tronqué)');
ok(/\/\* ---- ancien script intégré n°7 \(4\/4\) ---- \*\//.test(lire('js/lancement.js') || '') && /\ninit\(\);\n/.test(lire('js/lancement.js') || '') && /\n\s*$/.test(lire('js/lancement.js') || ''), 'js/lancement.js complet (démarrage de l’application)');
ok(/\/\* ---- GED : gestion électronique des documents/.test(lire('js/ged.js') || '') && /\n\s*$/.test(lire('js/ged.js') || ''), 'js/ged.js complet (module chargé à la demande)');
try { JSON.parse(lire('manifest.json')); ok(true, 'manifest.json valide'); } catch (e) { ok(false, 'manifest.json invalide : ' + e.message); }
const swv = ((lire('sw.js') || '').match(/const V = "([^"]+)"/) || [])[1];
ok(!!swv, 'numéro de cache du service worker : ' + (swv || 'ABSENT'));

console.log('== 2. Code JavaScript');
const JS = Object.keys(FICHIERS).filter(f => f.endsWith('.js'));
for (const f of JS) { const c = lire(f); if (c === null) continue; try { new Function(c); ok(true, f + ' sans erreur de syntaxe'); } catch (e) { ok(false, f + ' : ' + e.message); } }
// les fichiers sont chargés l'un après l'autre et partagent leurs déclarations : un même nom déclaré deux fois bloquerait la page
{ const noms = {}, dbl = []; for (const f of JS.filter(f => f.startsWith('js/') && !f.startsWith('js/lib/'))) { const c = lire(f) || '';
    for (const m of c.matchAll(/^(?:const|let|class|function)\s+([A-Za-z_$][\w$]*)/gm)) { if (noms[m[1]] && noms[m[1]] !== f) dbl.push(m[1] + ' (' + noms[m[1]] + ' et ' + f + ')'); noms[m[1]] = f; } }
  ok(!dbl.length, 'aucun nom global déclaré dans deux fichiers' + (dbl.length ? ' : ' + dbl.slice(0, 5).join(', ') : '')); }

console.log('== 3. Protection du navigateur (CSP) et empreintes des fichiers');
const csp = spawnSync(process.execPath, [path.join(__dirname, 'csp.js'), path.join(RACINE, 'index.html'), 'check'], { encoding: 'utf8' });
(csp.stdout || '').trim().split('\n').forEach(l => console.log('   ' + l));
ok(csp.status === 0, 'CSP stricte et empreintes des fichiers à jour (sinon le navigateur refuserait les fichiers)', 'Un fichier css/ ou js/ ne correspond plus à son empreinte dans index.html : déposez index.html en même temps que les fichiers css/ et js/ de la même livraison. ' + ((csp.stdout || '').split('\n').filter(l => /empreinte|problème|ABSENT|refus/i.test(l)).slice(0, 3).join(' / ')));

console.log('== 4. Essais dans un vrai navigateur (données fictives)');
// 5.33 : garde-fous sur les essais eux-mêmes (panne du 16/12/2026 : tests/v532.js ne chargeait jamais la page)
const ESSAIS = [['interface.js', 'interface (ordinateur et téléphone)'], ['observateur.js', 'rôle Observateur (lecture seule)'], ['v493.js', 'page découpée : fichiers, CSP, empreintes SRI, cache par version'], ['securite.js', 'essai d’injection : données piégées affichées comme du texte'], ['v494.js', 'Observateur : recherches en consultation seule'], ['v496.js', 'écritures groupées, entrées gelées, contrôles clé par clé'], ['v497.js', 'lecteur PDF pdf.js 6 : version, CSP, empreintes, options d’ouverture'], ['v498.js', 'emplacements renommés, versements ligne par ligne avec date'], ['v499.js', 'polices intégrées, demandes de reproduction, registre des reproductions en PDF'], ['v500.js', 'connexion de secours si jsDelivr est bloqué'], ['v501.js', 'navigateur trop ancien : message clair ; supabase-js 2.120.1'], ['v502.js', 'GED : dépôt parallèle, résumé, lots, reprise ; affichage 360-1440 px ; outils chargés à la demande'], ['v503.js', 'GED chiffrée : en-têtes de clé sur les envois et lectures, gros fichiers en flux'], ['v503b.js', 'GED : historique d’un document ouvert depuis Récents, Favoris ou la recherche'], ['v503c.js', 'GED : vérification d’intégrité affichée une seule fois'], ['v505.js', 'GED : issue de chaque téléchargement au journal'], ['v506.js', 'GED : PDF ouvert tout de suite, progression et premières pages'], ['v507.js', 'GED rapide : liens gardés, actions sans attente'], ['v508.js', 'GED : lecteur PDF préparé et partagé'], ['v509.js', 'GED moderne : glissement, Annuler, panneau tiré vers le bas'], ['v510.js', 'bulletin technique : erreurs notées, bulletin dans Santé du système'], ['v511.js', 'QR d’authenticité, vérification, numérisation GED, emplacement à l’écran'], ['v512.js', 'calendrier de conservation : M3 conservé 10 ans'], ['v513.js', 'onglet Reçus : cartons, collecte des sacs, zones, rapports ; accès réservé'], ['v514.js', 'tableau de bord : Documents archivés, demandes à traiter, mes dernières demandes'], ['v515.js', 'mise à jour sans page brute ; flèches et glissement du sommaire des sections'], ['v516.js', 'reçus : collectes modifiables ; demandeur automatique ; « J’ai terminé »'], ['v517.js', 'reçus : formulaire « Modifier » toujours affiché (iPhone)'], ['v518.js', 'petits cours d’archivage par profil ; suggestions sur le tableau de bord'], ['v519.js', 'lettres et fiches : modèles, numérotation, QR code et registre'], ['v520.js', 'lettres alignées sur les normes ; Reçus modernisés ; fluidité'], ['v523.js', 'audit de sécurité ; bandeau GED harmonisé ; état vide illustré'], ['v524.js', 'menu latéral repliable (flèche), ordinateur et téléphone'], ['v525.js', 'flèche de repli de la barre des espaces de la GED'], ['v526.js', 'bouton Prêt (demande à valider, date de retour) et flèche du panneau de fiche'], ['v527.js', 'mise à jour fiable sur téléphone (page à jour, secours de mise en forme)'], ['v528.js', 'bouton Prêt à côté de Fiche dans l’inventaire'], ['v529.js', 'transmettre un document de la GED à un collègue'], ['v530.js', 'échanges GED : suivi, relance, prolongation, journal, tableau de bord'], ['v531.js', 'échanges GED : dossiers, discussion, confirmation de lecture'], ['v532.js', 'numéros attribués par le serveur, connexions sans insertion refusée'], ['v533.js', 'inventaire sans défilement de côté sur portable ; contrôles de publication renforcés'], ['v534.js', 'ouverture plus rapide après la connexion (lecture groupée) ; code envoyé une seule fois'], ['v535.js', 'GED chargée à la demande, lecture des PDF fiable (page bloquée sautée, pause, reprise), supabase-js 2.120.1'], ['v536.js', 'lecture des scans quand l’application est en arrière-plan (onglet caché)'], ['v537.js', 'publication sécurisée, numéros BS et BE donnés par le serveur, lisibilité et cibles (WCAG 2.2)'], ['v538.js', 'style Clarté et fluidité (barre du bas, vérifications après affichage)'], ['v539.js', 'préchargement en même temps que l’appareil connu, feuille de style allégée'], ['v540.js', 'rien avant le code de double vérification, appareil enregistré après le code, repère en empreinte'], ['v541.js', 'audit complet : accords, recherche par pertinence, listes, menu entier, bandeaux, raccourcis'], ['v542.js', 'version 5.42 : documents en pleine largeur sur ordinateur, boutons de la GED jamais coupés'], ['v543.js', 'rien de coupé (tableaux en fiches, flèches), double appui, postes simultanés, beaucoup de données'], ['v544.js', 'clavier : boutons jamais sous les flèches, « Annuler » nommé, thèmes clairs protégés de l’assombrissement'], ['v545.js', 'saisie jamais interrompue, aucun redessin inutile, flèches du clavier, messages visibles et lus, menu entier']];
{ const absents = [], sansPage = [], nonListes = [];
  for (const [f] of ESSAIS) { const c = lire('tests/' + f); if (c === null) { absents.push(f); continue; }
    if (/\blaunch\(/.test(c) && !/\.goto\(/.test(c)) sansPage.push(f); }
  for (const f of fs.readdirSync(__dirname)) if (/^v\d{3}[a-z]?\.js$/.test(f) && !ESSAIS.some(e => e[0] === f)) nonListes.push(f);
  ok(!absents.length, 'tous les essais listés sont présents dans tests/' + (absents.length ? ' : manque ' + absents.join(', ') : ''), absents.length ? 'Déposez ces fichiers dans le dossier tests/ : ' + absents.join(', ') : '');
  ok(!sansPage.length, 'chaque essai ouvre bien la page avant de la tester' + (sansPage.length ? ' : ' + sansPage.join(', ') : ''), sansPage.length ? 'Ces essais appellent launch() sans page.goto(h.origin + \'/\') : ' + sansPage.join(', ') : '');
  ok(!nonListes.length, 'chaque fichier tests/vXYY.js est bien lancé par les contrôles' + (nonListes.length ? ' : oublié ' + nonListes.join(', ') : ''), nonListes.length ? 'Ajoutez-les à la liste ESSAIS de tests/controles.js : ' + nonListes.join(', ') : ''); }
for (const [f, nom] of ESSAIS) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f), RACINE], { encoding: 'utf8', timeout: 600000 });
  const out = (r.stdout || '') + (r.stderr || '');
  out.split('\n').filter(l => /ECHEC|Error|réussis/.test(l)).forEach(l => console.log('   ' + l));
  const lignes = out.split('\n').filter(l => /ECHEC|Error/.test(l)).slice(0, 4).map(l => l.trim().slice(0, 240));
  ok(r.status === 0, nom, f + (lignes.length ? ' — ' + lignes.join(' / ') : r.error ? ' — ' + r.error.message : ''));
}

console.log('\n' + (echecs ? '✗ ' + echecs + ' contrôle(s) en échec : PUBLICATION ANNULÉE, la version en ligne ne change pas.' : '✓ Tous les contrôles sont passés : publication de la version « ' + ver + ' ».'));
// 5.33 : résumé en français affiché sur la page de l'action GitHub (onglet « Summary »), pour voir d'un coup d'œil ce qui bloque
if (process.env.GITHUB_STEP_SUMMARY) try {
  const md = s => String(s).replace(/[|<>]/g, ' ');
  const t = echecs
    ? ['## ✗ Publication annulée', '', 'La version en ligne ne change pas. ' + echecs + ' contrôle(s) en échec :', '', '| Contrôle | Détail |', '|---|---|', ...RESUME.map(([m, d]) => '| ' + md(m) + ' | ' + md(d) + ' |'), '']
    : ['## ✓ Tous les contrôles sont passés', '', 'Version publiée : **' + md(ver) + '**', ''];
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t.join('\n') + '\n');
} catch (e) { }
process.exit(echecs ? 1 : 0);
