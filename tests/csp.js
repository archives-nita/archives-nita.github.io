// Protection du navigateur (CSP) et empreintes des fichiers du site (4.93).
// Depuis le découpage, index.html ne contient plus aucun script intégré : la CSP autorise les scripts du site ('self')
// et les bibliothèques précises de jsDelivr. Chaque fichier css/ et js/ est appelé avec :
//   - une empreinte SRI (integrity="sha384-…") : le navigateur refuse un fichier modifié ou d'une autre version ;
//   - un numéro de version dans l'adresse (?v=…) : les appareils ne gardent jamais un ancien fichier avec une nouvelle page.
// Usage : node tests/csp.js index.html          -> met à jour les empreintes et numéros de version
//         node tests/csp.js index.html check    -> vérifie seulement (utilisé par controles.js)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const f = process.argv[2], check = process.argv[3] === 'check', racine = path.dirname(path.resolve(f));
let s = fs.readFileSync(f, 'utf8'), pb = [];
const csp = (s.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/) || [])[1] || '';
const scr = (csp.match(/script-src ([^;]*)/) || [])[1] || '';
if (!csp) pb.push('CSP absente');
if (/'unsafe-inline'|'unsafe-eval'|'sha256-|'nonce-/.test(scr)) pb.push("script-src ne doit contenir ni 'unsafe-inline', ni 'unsafe-eval', ni empreinte de script intégré");
if (!/'self'/.test(scr)) pb.push("script-src doit contenir 'self'");
if (!/object-src[^;]*/.test(csp) || !/base-uri 'none'/.test(csp) || !/form-action 'none'/.test(csp)) pb.push('object-src, base-uri ou form-action manquant');
const intégrés = (s.match(/<script(?![^>]*\ssrc=)[^>]*>/g) || []).length;
if (intégrés) pb.push(intégrés + ' script(s) intégré(s) dans index.html : ils seraient bloqués par la CSP');
if (/\son[a-z]+\s*=\s*["']/i.test(s.replace(/<!--[\s\S]*?-->/g, ''))) pb.push('attribut on…= dans index.html : il serait bloqué par la CSP');
// fichiers du site
const re = /(href|src)="((?:css|js)\/[A-Za-z0-9_-]+\.(?:css|js))(?:\?v=[0-9a-f]*)?"( integrity="[^"]*")?/g;
let n = 0, maj = 0;
s = s.replace(re, (tout, attr, fic, integ) => {
  n++; const p = path.join(racine, fic);
  if (!fs.existsSync(p)) { pb.push('fichier manquant : ' + fic); return tout; }
  const buf = fs.readFileSync(p), sri = 'sha384-' + crypto.createHash('sha384').update(buf).digest('base64');
  const v = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
  const neuf = attr + '="' + fic + '?v=' + v + '" integrity="' + sri + '"';
  if (neuf !== tout) { maj++; if (check) pb.push('empreinte ou version périmée : ' + fic + ' (relancer node tests/csp.js index.html)'); }
  return neuf;
});
if (!n) pb.push('aucun fichier css/ ou js/ appelé par index.html');
// fichiers présents dans css/ et js/ mais jamais appelés (oubli ou reste d'une ancienne version) ; js/lib/ = copies de secours chargées à la demande (5.00)
for (const d of ['css', 'js']) { try { for (const x of fs.readdirSync(path.join(racine, d))) if (!(d === 'js' && x === 'lib') && !s.includes('"' + d + '/' + x + '?v=')) pb.push('fichier non appelé par index.html : ' + d + '/' + x); } catch (e) { } }
console.log('fichiers du site appelés: ' + n + ' | empreintes à mettre à jour: ' + maj + ' | problèmes: ' + pb.length);
pb.forEach(x => console.log('   - ' + x));
if (!check && maj) { fs.writeFileSync(f, s); console.log('empreintes et numéros de version mis à jour'); }
process.exit(check && pb.length ? 1 : 0);
