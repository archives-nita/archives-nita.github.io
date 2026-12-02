// 5.00 : connexion possible quand jsDelivr est inaccessible (pare-feu, DNS) : la bibliothèque supabase-js est chargée depuis le site, même empreinte SRI.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  const lib = fs.readFileSync(path.join(root, 'js/lib/supabase-2.119.2.js'));
  const sri = 'sha384-' + crypto.createHash('sha384').update(lib).digest('base64');
  const cdn = (html.match(/supabase-js@2\.119\.2\/dist\/umd\/supabase\.js" integrity="(sha384-[^"]+)"/) || [])[1];
  ok(cdn === sri, 'copie locale identique octet pour octet au fichier de jsDelivr (même empreinte SRI)');
  ok(noyau.includes('"js/lib/supabase-2.119.2.js","' + sri + '"'), 'secours local déclaré avec cette empreinte');
  for (const bloque of [false, true]) {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 60 });
    const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
    if (bloque) await p.route(/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/, r => r.abort('connectionrefused'));
    const local = []; p.on('response', r => { if (/\/js\/lib\/supabase-2\.119\.2\.js/.test(r.url())) local.push(r.status()) });
    await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ me: !!(window.SBME && window.SBME()), sec: window.__sbSecours === true, msg: /Impossible de charger le service de connexion/.test(document.body.innerText), docs: (window.docs || []).length || (typeof docs !== 'undefined' ? docs.length : 0) }));
    if (bloque) {
      ok(r.me && r.sec && !r.msg && local.length === 1 && local[0] === 200, 'jsDelivr bloqué : connexion réussie grâce à la copie locale (' + JSON.stringify(r) + ')');
      ok(r.docs > 0, 'jsDelivr bloqué : inventaire chargé (' + r.docs + ' entrées)');
    } else ok(r.me && !r.sec && !local.length, 'jsDelivr accessible : la copie locale n’est pas téléchargée');
    const err = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_|supabase-js/.test(e));
    ok(!err.length, 'aucune erreur JavaScript' + (bloque ? ' (jsDelivr bloqué) ' : ' ') + JSON.stringify(err.slice(0, 3)));
    await h.close();
  }
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
