// 5.36 : lecture des scans quand l'onglet est caché ou la fenêtre réduite.
// Constat du 17/12/2026 (première reprise réelle) : dès que l'application passait en arrière-plan, chaque page scannée
// dépassait 2 min 30 et était sautée. Cause : pdf.js dessine la page « à l'écran » au rythme de requestAnimationFrame,
// que le navigateur suspend pour un onglet caché. Correctif : rendu « impression » (sans requestAnimationFrame).
// Essai : vrai pdf.js 6.5.438, page sans texte (comme un scan), requestAnimationFrame bloqué comme dans un onglet caché.
const { launch } = require('./harness');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
// PDF d'une page de 200 × 200 points sans aucun texte : un rectangle, comme une page scannée
const PDF = 'JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCAyMDAgMjAwXS9Db250ZW50cyA0IDAgUj4+CmVuZG9iago0IDAgb2JqCjw8L0xlbmd0aCAyNT4+CnN0cmVhbQowIDAgMSByZyAxMCAxMCAxMDAgMTAwIHJlIGYKZW5kc3RyZWFtCmVuZG9iagp0cmFpbGVyCjw8L1Jvb3QgMSAwIFI+PgolJUVPRgo=';
(async () => {
  const root = path.resolve(__dirname, '..');
  const ged = fs.readFileSync(path.join(root, 'js/ged.js'), 'utf8');
  ok(/pg\.render\(\{canvasContext:[^}]*intent:"print"\}\)/.test(ged), 'lecture des scans : rendu « impression » (pas de requestAnimationFrame)');
  ok(!/await ixDort\(0\)/.test(ged), 'plus de minuteur enchaîné entre deux pages (ralenti à une fois par minute dans un onglet caché)');

  const h = await launch({ root, mfa: 'aal2', mobile: false }); const p = h.page;
  await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  const nm = path.join(__dirname, 'node_modules/pdfjs-dist/legacy/build/');
  await p.route(/cdn\.jsdelivr\.net\/npm\/pdfjs-dist@6\.5\.438\/legacy\/build\/(pdf|pdf\.worker)\.min\.mjs/, r => {
    const f = /worker/.test(r.request().url()) ? 'pdf.worker.min.mjs' : 'pdf.min.mjs';
    r.fulfill({ status: 200, headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' }, body: fs.readFileSync(nm + f) });
  });
  await p.goto(h.origin + '/');
  await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }); await p.waitForTimeout(1200);
  const r = await p.evaluate(async b64 => {
    const L = await gPdfLib(), data = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const doc = await L.getDocument({ data, worker: gPdfWk(L), isEvalSupported: false }).promise;
    let vu = null;
    window.ocrGet = async () => ({ recognize: async c => { vu = c && c.width; return { data: { text: 'Quittance CNSS lue par la reconnaissance de texte' } } } });
    window.requestAnimationFrame = () => 0;            // onglet caché : le navigateur ne dessine plus
    IXA.tmax = 8000; const t0 = Date.now();
    try { const x = await ixDelai(ixPage(doc, 1), () => { if (IXA.rt) IXA.rt.cancel() }); return { ok: true, t: x.t, meth: x.meth, ms: Date.now() - t0, vu } }
    catch (e) { return { ok: false, err: e.message, ms: Date.now() - t0 } }
  }, PDF);
  ok(r.ok && r.meth === 'ocr' && /Quittance CNSS/.test(r.t) && r.vu >= 600, 'onglet caché : la page scannée est dessinée puis lue (' + (r.ok ? r.ms + ' ms, image de ' + r.vu + ' px' : r.err) + ')');
  ok(!h.errors.filter(e => /pageerror/.test(e)).length, 'aucune erreur de script');
  await h.close();
  console.log(pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ECHEC ' + (e && e.stack || e)); process.exit(1) });
