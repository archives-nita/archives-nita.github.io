// 5.01 : message clair si le navigateur est trop ancien (Chrome, Firefox, Huawei Browser…) ; bibliothèque de connexion supabase-js 2.120.0.
const { launch } = require('./harness');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const UA = {
  huawei: 'Mozilla/5.0 (Linux; Android 10; ELE-L29; HMSCore 6.4.0.312) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/83.0.4103.106 HuaweiBrowser/11.0.4.300 Mobile Safari/537.36',
  chrome: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/80.0.3987.162 Mobile Safari/537.36',
  firefox: 'Mozilla/5.0 (Android 10; Mobile; rv:78.0) Gecko/78.0 Firefox/78.0'
};
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), noyau = fs.readFileSync(path.join(root, 'js/noyau.js'), 'utf8');
  const nav = fs.readFileSync(path.join(root, 'js/navigateur.js'), 'utf8');

  // 1. Fichiers et bibliothèque
  const lib = fs.readFileSync(path.join(root, 'js/lib/supabase-2.120.0.js'));
  const sri = 'sha384-' + crypto.createHash('sha384').update(lib).digest('base64');
  ok(/supabase-js@2\.120\.0\/dist\/umd\/supabase\.js" integrity="/.test(html) && html.includes('supabase-js@2.120.0/dist/umd/supabase.js" integrity="' + sri + '"'), 'supabase-js 2.120.0 appelée sur jsDelivr avec la même empreinte que la copie locale');
  ok(/script-src[^;]*supabase-js@2\.120\.0\/dist\/umd\/supabase\.js/.test(html) && !/2\.119\.2/.test(html + noyau), 'CSP à jour, plus aucune trace de la 2.119.2');
  ok(/<script src="js\/navigateur\.js\?v=[0-9a-f]{10}" integrity="sha384-[^"]+"><\/script>\s*<script src="js\/demarrage\.js/.test(html), 'js/navigateur.js chargé en premier, avec empreinte SRI');
  const code = nav.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/(?:[^/\\\n]|\\.)+\/[gimsuy]*/g, '/x/');
  ok(!/=>|\blet\s|\bconst\s|`|\bclass\s|\.\.\.|\?\.|\?\?/.test(code), 'js/navigateur.js écrit en JavaScript ancien (ES5) : lisible par un très vieux navigateur');

  // 2. Navigateur récent : rien ne change, la connexion fonctionne
  {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 60 });
    const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
    await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 25000 }).catch(() => { }); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({ info: window.__navInfo, ancien: !!window.__navAncien, msg: !!document.getElementById('navancien'), me: !!(window.SBME && window.SBME()), ver: (window.supabase && window.supabase.SupabaseClient) ? 'ok' : '' }));
    ok(r.info && r.info.ok && !r.ancien && !r.msg && r.me, 'navigateur récent : aucun message, connexion réussie (' + JSON.stringify(r.info) + ')');
    const err = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
    ok(!err.length, 'navigateur récent : aucune erreur JavaScript ' + JSON.stringify(err.slice(0, 3)));
    await h.close();
  }

  // 3. Navigateur trop ancien (fonctions ES2021 absentes) : message clair selon le navigateur
  for (const [cle, attendu] of [['huawei', /Huawei Browser[\s\S]*AppGallery/], ['chrome', /Google Chrome 80[\s\S]*Play Store[\s\S]*Chrome/], ['firefox', /Firefox 78[\s\S]*Play Store[\s\S]*Firefox/]]) {
    const h = await launch({ root, role: 'admin', mfa: 'aal2', mobile: true, nDocs: 60 });
    const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
    await p.addInitScript(ua => { try { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); delete Promise.any; delete String.prototype.replaceAll; } catch (e) { } }, UA[cle]);
    await p.goto(h.origin + '/'); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => { const m = document.getElementById('navancien'); const st = m && getComputedStyle(m.parentElement);
      return { ancien: !!window.__navAncien, txt: m ? m.innerText : '', visible: !!(st && st.position === 'fixed' && st.display !== 'none' && m.getBoundingClientRect().height > 50), impossible: /Impossible de charger le service de connexion/.test(document.body.innerText), me: !!(window.SBME && window.SBME()) } });
    ok(r.ancien && r.visible && /Votre navigateur est trop ancien/.test(r.txt) && /puis rouvrez l’application/.test(r.txt) && attendu.test(r.txt), cle + ' ancien : message clair affiché (« ' + r.txt.split('\n').slice(0, 2).join(' / ').slice(0, 140) + '… »)');
    ok(!r.impossible && !r.me, cle + ' ancien : plus de « Impossible de charger le service de connexion », aucune session ouverte');
    await h.close();
  }
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
