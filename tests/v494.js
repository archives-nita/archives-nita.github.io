// 4.94 : l'Observateur consulte les recherches de documents sans pouvoir publier, répondre ni clore (le serveur refuse aussi).
const { launch } = require('./harness');
const path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok  ' : 'ECHEC ') + m) };
const H = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const ACTIONS = ['rcdepuis', 'rcpub', 'rcrep', 'rcclos', 'rcaussi', 'rcacc', 'rclier', 'rcpick'];
async function etat(root, role) {
  const h = await launch({ root, role, mfa: 'aal2', mobile: false, viewport: { width: 1440, height: 900 }, nDocs: 200 });
  const p = h.page; await p.route(/\/functions\/v1\/reseau/, r => r.fulfill({ status: 200, headers: H, body: '{"vpn":false}' }));
  await p.goto(h.origin + '/'); await p.waitForFunction(() => window.SBME && window.SBME(), null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(1500);
  // recherche rapide : action « Je cherche un document introuvable »
  await p.keyboard.press('Control+k'); await p.waitForTimeout(300); await p.keyboard.type('cherche un document'); await p.waitForTimeout(500);
  const palette = await p.evaluate(() => (document.getElementById('cmdr') || {}).innerText || '');
  await p.keyboard.press('Escape');
  // boutons d'écriture des recherches : visibles ou masqués
  const vis = await p.evaluate(A => { const w = document.createElement('div'); w.id = 'essai494'; w.innerHTML = A.map(a => `<button data-a="${a}">x</button>`).join(''); document.getElementById('app').appendChild(w);
    const r = [...w.children].filter(b => getComputedStyle(b).display !== 'none').map(b => b.dataset.a); w.remove(); return r }, ACTIONS);
  const lu = await p.evaluate(() => ({ obs: document.body.classList.contains('r-obs'), lecture: !!document.querySelector('nav button[data-v="inv"]') }));
  const err = h.errors.filter(e => !/net::|Failed to load resource|fonts|ERR_/.test(e));
  await h.close(); return { palette, vis, lu, err };
}
(async () => {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const o = await etat(root, 'observateur');
  ok(o.lu.obs && o.lu.lecture, 'observateur : application ouverte en consultation');
  ok(!/Je cherche un document introuvable/.test(o.palette), 'observateur : « Je cherche un document introuvable » absent de la recherche rapide');
  ok(o.vis.length === 0, 'observateur : boutons publier, répondre, clore, « moi aussi », joindre masqués (' + JSON.stringify(o.vis) + ')');
  ok(!o.err.length, 'observateur : aucune erreur JavaScript ' + JSON.stringify(o.err.slice(0, 2)));
  const a = await etat(root, 'admin');
  ok(/Je cherche un document introuvable/.test(a.palette), 'administrateur : action « Je cherche un document introuvable » toujours proposée');
  ok(a.vis.length === ACTIONS.length, 'administrateur : boutons des recherches toujours visibles (' + a.vis.length + '/' + ACTIONS.length + ')');
  console.log('\n' + pass + ' réussis, ' + fail + ' échec(s)'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
