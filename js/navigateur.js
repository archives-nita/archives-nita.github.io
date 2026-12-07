/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   5.01 – Contrôle du navigateur au démarrage.
   Ce fichier est chargé AVANT tous les autres et il est volontairement écrit en JavaScript ancien (ES5 : var, function, pas de =>)
   pour fonctionner même sur un navigateur très vieux. La bibliothèque de connexion (supabase-js 2.120) exige au minimum
   Chrome 85, Firefox 79, Safari 14 ou Samsung Internet 14 (syntaxe ES2021 : ||=, &&=). Un navigateur plus ancien ne peut pas la lire :
   au lieu de « Impossible de charger le service de connexion », on affiche un message clair qui dit quel navigateur mettre à jour.
   Le contrôle porte sur les fonctions réellement disponibles (Promise.any et String.prototype.replaceAll, apparues en même temps
   que cette syntaxe), pas seulement sur le numéro de version annoncé, que certains navigateurs maquillent. */
(function () {
  "use strict";
  var w = window, ua = "";
  try { ua = String(navigator.userAgent || ""); } catch (e) {}
  function num(re) { var m = ua.match(re); return m ? parseInt(m[1], 10) : 0; }
  function nomNav() {
    if (/HuaweiBrowser\//i.test(ua) || /\bHBPC\b/.test(ua)) return { cle: "huawei", nom: "Huawei Browser", v: num(/HuaweiBrowser\/(\d+)/i) };
    if (/SamsungBrowser\//.test(ua)) return { cle: "samsung", nom: "Samsung Internet", v: num(/SamsungBrowser\/(\d+)/) };
    if (/Firefox\/|FxiOS\//.test(ua)) return { cle: "firefox", nom: "Firefox", v: num(/(?:Firefox|FxiOS)\/(\d+)/) };
    if (/Edg(?:e|A|iOS)?\//.test(ua)) return { cle: "edge", nom: "Microsoft Edge", v: num(/Edg(?:e|A|iOS)?\/(\d+)/) };
    if (/OPR\/|Opera/.test(ua)) return { cle: "autre", nom: "Opera", v: num(/OPR\/(\d+)/) };
    if (/Chrome\/|CriOS\//.test(ua)) return { cle: "chrome", nom: "Google Chrome", v: num(/(?:Chrome|CriOS)\/(\d+)/) };
    if (/Safari\//.test(ua) && /Version\//.test(ua)) return { cle: "safari", nom: "Safari", v: num(/Version\/(\d+)/) };
    return { cle: "autre", nom: "votre navigateur", v: 0 };
  }
  var android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua);
  /* fonctions modernes indispensables (présentes à partir de Chrome 85, Firefox 79, Safari 14) */
  var ok = false;
  try {
    ok = typeof Promise === "function" && typeof Promise.any === "function" &&
         typeof String.prototype.replaceAll === "function" &&
         typeof w.fetch === "function" && typeof w.AbortController === "function" &&
         typeof w.TextEncoder === "function" && !!(w.crypto && w.crypto.subtle);
  } catch (e) { ok = false; }
  var nav = nomNav();
  w.__navInfo = { ok: ok, cle: nav.cle, nom: nav.nom, version: nav.v };
  if (ok) return;
  w.__navAncien = true;

  function conseil() {
    if (nav.cle === "chrome") return android
      ? "Ouvrez <b>Play Store</b>, cherchez <b>Chrome</b> puis touchez <b>Mettre à jour</b>. Si aucune mise à jour n’est proposée (téléphone trop ancien), installez <b>Firefox</b> depuis le Play Store."
      : ios ? "Mettez à jour l’iPhone (Réglages › Général › Mise à jour logicielle), puis Chrome dans l’App Store."
      : "Dans Chrome : menu ⋮ › Aide › À propos de Google Chrome : la mise à jour se lance seule.";
    if (nav.cle === "huawei") return "Ouvrez <b>AppGallery</b>, cherchez <b>Huawei Browser</b> (Navigateur) puis touchez <b>Mettre à jour</b>. Vous pouvez aussi utiliser <b>Chrome</b> ou <b>Firefox</b> à jour.";
    if (nav.cle === "firefox") return android
      ? "Ouvrez <b>Play Store</b>, cherchez <b>Firefox</b> puis touchez <b>Mettre à jour</b>."
      : "Dans Firefox : menu ☰ › Aide › À propos de Firefox : la mise à jour se lance seule.";
    if (nav.cle === "samsung") return "Ouvrez <b>Galaxy Store</b> ou <b>Play Store</b>, cherchez <b>Samsung Internet</b> puis touchez <b>Mettre à jour</b>.";
    if (nav.cle === "safari") return "Mettez à jour l’appareil (Réglages › Général › Mise à jour logicielle) : Safari est mis à jour avec le système.";
    if (nav.cle === "edge") return "Mettez à jour Microsoft Edge (Play Store, App Store ou menu … › Aide › À propos de Microsoft Edge).";
    return "Installez ou mettez à jour <b>Google Chrome</b> ou <b>Firefox</b>.";
  }
  w.__navMessage = function () {
    return '<div id="navancien" role="alert" style="max-width:520px;margin:0 auto;text-align:left;line-height:1.5">' +
      '<p style="font-size:1.15em;margin:0 0 .6em"><b>Votre navigateur est trop ancien</b></p>' +
      '<p style="margin:0 0 .6em">' + nav.nom + (nav.v ? " " + nav.v : "") + " ne peut pas ouvrir l’application Archives NITA. " +
      "Mettez à jour " + (nav.cle === "autre" ? "votre navigateur" : nav.nom) + " puis rouvrez l’application.</p>" +
      '<p style="margin:0 0 .6em">' + conseil() + "</p>" +
      '<p style="margin:0;opacity:.75;font-size:.9em">Versions minimales : Chrome 85, Firefox 79, Samsung Internet 14, Safari 14 (navigateurs récents conseillés). ' +
      "En cas de difficulté, contactez le Service Archivage.</p></div>";
  };
  /* affichage : par-dessus la page, dès que le corps du document existe (aucune autre partie de l'application ne pourra démarrer) */
  function afficher() {
    try {
      if (document.getElementById("navancien")) return;
      var d = document.createElement("div");
      d.setAttribute("style", "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;background:#f2f4fb;color:#14194a;" +
        "font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:32px 20px;overflow:auto");
      d.innerHTML = w.__navMessage();
      (document.body || document.documentElement).appendChild(d);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", afficher); else afficher();
})();

/* 5.14 – Secours : si la mise en forme (css/app.css) n'a pas pu être chargée (mise à jour en cours, fichier refusé),
   la page vide le cache de l'application et se recharge une seule fois, au lieu d'afficher une page de connexion brute. */
(function () {
  var K = "nita_css_rep";
  function cssOk() {
    try { var s = document.styleSheets, i, h;
      for (i = 0; i < s.length; i++) { h = s[i].href || ""; if (h.indexOf("css/app.css") >= 0) { try { return s[i].cssRules.length > 0; } catch (e) { return true; } } }
    } catch (e) {}
    return false;
  }
  window.addEventListener("load", function () {
    if (cssOk()) { try { sessionStorage.removeItem(K); } catch (e) {} return; }
    try { if (sessionStorage.getItem(K)) return; sessionStorage.setItem(K, "1"); } catch (e) { return; }
    var go = function () { location.reload(); };
    try {
      if (window.caches && caches.keys) {
        caches.keys().then(function (ks) { var p = [], i; for (i = 0; i < ks.length; i++) if (ks[i].indexOf("archives-") === 0) p.push(caches["delete"](ks[i])); return Promise.all(p); }).then(go, go);
        return;
      }
    } catch (e) {}
    go();
  });
})();
