// 4.97 : lecteur PDF pdf.js 6.5.438 (version « legacy »), empreintes SRI, CSP et options d'ouverture.
// Contrôle statique : ne dépend ni du réseau ni d'un navigateur.
const fs = require('fs');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const lire = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = lire('index.html'), ged = lire('js/ged.js') + lire('js/lancement.js'), arc = lire('js/archives.js'), noyau = lire('js/noyau.js');
const V = '6.5.438';
// 1. une seule version de pdf.js, partout
const vers = new Set([...(html + ged + arc).matchAll(/pdfjs-dist@([0-9.]+)/g)].map(m => m[1]));
ok(vers.size === 1 && vers.has(V), 'pdf.js ' + V + ' seul utilisé (' + [...vers].join(', ') + ')');
// 2. CSP : la bibliothèque est autorisée (script, police, connexion) et WebAssembly permis (décodeurs d'images)
const csp = (html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/) || [])[1] || '';
const dir = n => (csp.match(new RegExp('(?:^|;)\\s*' + n + '\\s+([^;]+)')) || [])[1] || '';
ok(dir('script-src').includes('pdfjs-dist@' + V), 'CSP script-src autorise pdf.js ' + V);
ok(dir('connect-src').includes('pdfjs-dist@' + V), 'CSP connect-src autorise pdf.js ' + V + ' (polices, wasm, profils de couleur)');
ok(dir('script-src').includes("'wasm-unsafe-eval'"), 'CSP : WebAssembly autorisé pour les décodeurs JPEG 2000 / JBIG2');
// 3. empreintes SRI présentes (bibliothèque et worker)
ok(/PJS="sha384-[A-Za-z0-9+/]{64}"/.test(ged) && /PJW="sha384-[A-Za-z0-9+/]{64}"/.test(ged), 'empreintes SRI de pdf.min.mjs et pdf.worker.min.mjs présentes');
ok(/s\.integrity=PJS/.test(ged) && /integrity:PJW/.test(ged), 'empreintes vérifiées au chargement (script et worker)');
// 4. chaque ouverture de PDF : pas d'évaluation de code, pas de formulaires XFA, chemins wasm et icc fournis
const appels = [...(ged + arc).matchAll(/getDocument\(\{([^}]*)\}/g)].map(m => m[1]);
ok(appels.length >= 5, appels.length + ' ouverture(s) de PDF repérée(s)');
ok(appels.every(a => a.includes('isEvalSupported:false') && a.includes('enableXfa:false')), 'toutes les ouvertures : isEvalSupported:false et enableXfa:false');
ok(appels.every(a => a.includes('wasmUrl:PJ+"wasm/"') && a.includes('iccUrl:PJ+"iccs/"')), 'toutes les ouvertures : wasmUrl et iccUrl fournis (pdf.js 6)');
// 5. repère de version identique dans la page et dans le script
const v1 = (html.match(/const APP_VER="([^"]+)"/) || [])[1], v2 = (noyau.match(/const APP_VER="([^"]+)"/) || [])[1];
ok(v1 && v1 === v2 && / \d+\.\d+[a-z]?$/.test(v1), 'version identique dans index.html et js/noyau.js');
console.log(`\n${pass} réussis, ${fail} échecs`);
process.exit(fail ? 1 : 0);
