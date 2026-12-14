/* Archives NITA – service worker (v5.27 : page toujours demandée au réseau d’abord (plus de page périmée dont la mise en forme manque) ; v5.14 : fichiers de la page affichée gardés pendant une mise à jour ; v5.02 : modules chargés à la demande, pas mis en cache d’avance ; v4.99 : polices hébergées par l’application ; v4.93 : page découpée en fichiers css/ et js/ ; v4.5 : notifications, mise à jour forcée des pages anciennes) */
const V = "archives-v5.27";
const SHELL = ["./", "manifest.json", "icone-192.png", "icone-512.png"];
/* fichiers du site appelés par la page : « css/app.css?v=… », « js/noyau.js?v=… » (v = début de l'empreinte SHA-256 du contenu) */
const RE_FIC = /(?:css|js)\/[A-Za-z0-9_-]+\.(?:css|js)\?v=[0-9a-f]{10}/g;
const estFic = u => u.origin === location.origin && /^\/(?:.*\/)?(?:css|js)\/[A-Za-z0-9_-]+\.(?:css|js)$/.test(u.pathname) && /^\?v=[0-9a-f]{10}$/.test(u.search);
/* un fichier n'est gardé que si son contenu correspond exactement à la version demandée (jamais d'ancien fichier sous une nouvelle adresse) */
async function conforme(u, r) { try { const h = new Uint8Array(await crypto.subtle.digest("SHA-256", await r.clone().arrayBuffer())); let x = ""; for (const b of h.slice(0, 5)) x += b.toString(16).padStart(2, "0"); return x === new URL(u).searchParams.get("v"); } catch (e) { return false; } }
async function garderFic(c, u, r) { if (okToStore(r) && await conforme(u, r)) await c.put(u, r.clone()); }
/* liste des fichiers mis en cache à l'installation : la page d'accueil, l'icône, le manifeste, puis les fichiers css/js qu'elle appelle */
self.addEventListener("install", e => { e.waitUntil((async () => { try { const c = await caches.open(V); await c.addAll(SHELL);
  const page = await (await c.match("./")).text(), mods = new Set((page.match(/rel="nita-module"[^>]*href="[^"]+"/g) || []).map(m => m.match(/href="([^"]+)"/)[1]));   /* 5.02 : modules à la demande non téléchargés d'avance */
  for (const f of new Set(page.match(RE_FIC) || [])) { if (mods.has(f)) continue; try { const u = new URL(f, self.registration.scope).href; await garderFic(c, u, await fetch(u, { cache: "no-store" })); } catch (x) {} }
} catch (x) {} })()); self.skipWaiting(); });
/* après une nouvelle page : les fichiers css/js qu'elle n'appelle plus sont retirés du cache */
async function purgerFic(c, page) { const garde = new Set((page.match(RE_FIC) || []).map(f => new URL(f, self.registration.scope).href));
  for (const k of await c.keys()) { try { if (estFic(new URL(k.url)) && !garde.has(k.url)) await c.delete(k); } catch (x) {} } }
async function fichier(req) { const c = await caches.open(V), hit = await c.match(req); if (hit) return hit; const r = await fetch(req); await garderFic(c, req.url, r); return r; }
self.addEventListener("activate", e => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== V && k.startsWith("archives-")) await caches.delete(k); if (self.registration.navigationPreload) try { await self.registration.navigationPreload.disable(); } catch (x) {}   /* 5.27 : préchargement retiré (il pouvait servir une page gardée par le navigateur) */ await self.clients.claim();
  /* nouvelle version installée : les pages en arrière-plan sont rechargées tout de suite ; les pages affichées sont prévenues
     et se mettent à jour dès que l'utilisateur n'est pas en train de saisir (versions anciennes : rechargement à la prochaine ouverture, le cache ayant été vidé) */
  for (const c of await self.clients.matchAll({ type: "window" })) { try { if (c.visibilityState === "hidden" && c.navigate) await c.navigate(c.url); else c.postMessage({ t: "maj" }); } catch (x) {} }
})()); });
const okToStore = r => r && r.ok && (r.type === "basic" || r.type === "cors");
const HORS_LIGNE = () => new Response("<h1>Hors connexion</h1><p>Reconnectez-vous puis actualisez.</p>", { headers: { "content-type": "text/html; charset=utf-8" } });
/* 5.27 : la page est toujours demandée au réseau d'abord. L'application ne fonctionne pas hors connexion (règle du service),
   garder une page d'avance n'apportait rien et, après plusieurs mises à jour publiées le même jour, le téléphone affichait
   une page ancienne dont la feuille de style n'avait jamais été téléchargée : page de connexion sans mise en forme.
   La copie en cache ne sert plus que si le réseau ne répond pas (message « Hors connexion » ou dernière page affichée). */
async function pageFast(e) {
  const c = await caches.open(V);
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
    const r = await fetch(e.request.url, { cache: "no-store", credentials: "same-origin", signal: ctl.signal }); clearTimeout(t);
    if (okToStore(r)) {
      const nouveau = await r.clone().text();
      await c.put("./", r.clone());
      const pf = purgerFic(c, nouveau).catch(() => {}); try { e.waitUntil(pf); } catch (x) {}
    }
    return r;
  } catch (x) {
    const hit = await c.match("./");
    return hit || HORS_LIGNE();
  }
}
async function cacheFirst(req) { const c = await caches.open(V), hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (okToStore(r)) c.put(req, r.clone()); return r; }
async function staleWhileRevalidate(req) { const c = await caches.open(V), hit = await c.match(req); const net = fetch(req).then(r => { if (okToStore(r)) c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return; const u = new URL(req.url);
  if (/\.supabase\.co$/.test(u.hostname)) return;
  if (/\.r2\.cloudflarestorage\.com$/.test(u.hostname)) return;
  if (req.mode === "navigate" && u.origin === location.origin) return e.respondWith(pageFast(e));
  if (u.hostname === "cdn.jsdelivr.net" && (/@\d+\.\d+\.\d+\//.test(u.pathname) || /\/gh\/[^/]+\/[^/@]+@[0-9a-f]{40}\//.test(u.pathname))) return e.respondWith(cacheFirst(req));
  if (u.origin === location.origin && /^\/(?:.*\/)?fonts\/[a-z0-9-]+\.woff2$/.test(u.pathname)) return e.respondWith(cacheFirst(req));   /* 4.99 : polices de l’application */
  if (u.origin === location.origin && /^\/(?:.*\/)?js\/lib\/[a-z0-9-]+-\d+\.\d+\.\d+\.js$/.test(u.pathname)) return e.respondWith(cacheFirst(req));   /* 5.00 : copie locale de secours des bibliothèques (nom versionné) */
  if (estFic(u)) return e.respondWith(fichier(req));
  if (u.origin === location.origin && /\.(png|json)$/.test(u.pathname)) return e.respondWith(staleWhileRevalidate(req));
});
self.addEventListener("message", e => { if (e.data === "purge") e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("archives-")).map(k => caches.delete(k))))); });

/* Notifications (Web Push) : affichage du message reçu, puis ouverture de l'application au bon endroit */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { t: "Archives NITA", b: e.data ? e.data.text() : "" }; }
  const titre = String(d.t || "Archives NITA").slice(0, 120);
  e.waitUntil(self.registration.showNotification(titre, { body: String(d.b || "").slice(0, 300), icon: "icone-192.png", badge: "icone-192.png", lang: "fr", tag: "nita-" + Date.now(), data: { u: d.u || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  let u; try { u = new URL((e.notification.data && e.notification.data.u) || "./", self.registration.scope); } catch (x) { u = new URL("./", self.registration.scope); }
  if (u.origin !== self.location.origin) u = new URL("./", self.registration.scope);
  const v = u.searchParams.get("ouvrir") || "";
  e.waitUntil((async () => {
    const L = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of L) if (c.url.startsWith(self.registration.scope) && "focus" in c) { await c.focus(); c.postMessage({ t: "ouvrir", v }); return; }
    if (self.clients.openWindow) await self.clients.openWindow(u.href);
  })());
});
