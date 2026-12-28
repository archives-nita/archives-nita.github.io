/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   Démarrage : protection anti-cadre, thème, menu, chargement différé des bibliothèques – fichier issu du découpage de index.html (4.93). Ne pas modifier sans relancer tests/csp.js. */
/* ---- ancien script intégré n°1 ---- */
try{if(window.top!==window.self){document.documentElement.style.visibility="hidden";try{window.top.location.replace(window.self.location.href)}catch(e){}}
}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°2 ---- */

/* Thème (automatique / clair / sombre) et icônes du menu */
/* La balise color-scheme reste « light dark » : elle empêche Chrome et Samsung Internet d'assombrir la page de force, quel que soit le thème choisi */
const thmMeta=m=>{const x=document.querySelector('meta[name="color-scheme"]');if(x)x.content="light dark";const c=m==="doux"?"#f3eee3":m==="light"?"#f2f4fb":m==="dark"?"#060a1b":m==="nita"?"#25348A":null;document.querySelectorAll('meta[name="theme-color"]').forEach(t=>{if(!t.dataset.o)t.dataset.o=t.content;t.content=c||t.dataset.o})};
/* Thème : « auto » par défaut pour tous (Doux le jour, Sombre si l'appareil est en mode sombre) ; le choix de l'utilisateur est ensuite mémorisé */
const THMQ=matchMedia("(prefers-color-scheme: dark)");let THM="nita";
function thmApply(m){THM=m;const e=m==="auto"?(THMQ.matches?"dark":"doux"):m;document.documentElement.dataset.theme=e;thmMeta(e)}
(function(){let t=null;try{if(localStorage.getItem("arch_theme_v")!=="3"){localStorage.setItem("arch_theme","nita");localStorage.setItem("arch_theme_v","3")}t=localStorage.getItem("arch_theme")}catch(e){}thmApply(["auto","doux","light","dark","nita"].includes(t)?t:"nita");try{THMQ.addEventListener("change",()=>{if(THM==="auto"){thmApply("auto");if(typeof thmPaint==="function")thmPaint()}})}catch(e){}})();
/* 5.24 : état replié du menu latéral (ordinateur) appliqué tôt pour éviter un clignotement */
try{if(localStorage.getItem("arch_side")==="col")document.documentElement.classList.add("scol")}catch(e){}
/* 5.25 : état replié de la barre des espaces de la GED (ordinateur) */
try{if(localStorage.getItem("arch_gnav")==="col")document.documentElement.classList.add("gncol")}catch(e){}
const NAVI={lettres:'<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',recus:'<path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21z"/><path d="M9 8h6M9 12h6M9 16h4"/>',adm:'<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>',dash:'<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
inv:'<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
vers:'<path d="M12 3v10m-4-4 4 4 4-4"/><path d="M3 14h5l1.5 3h5L16 14h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
ged:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 16v-6m-3 3 3-3 3 3"/>',
pret:'<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
cons:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
isad:'<path d="M12 3v5M6 13v-2.5h12V13M6 13v3M18 13v3M12 8v5"/><rect x="9" y="2" width="6" height="4" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/>',
rap:'<path d="M4 20V11M10 20V4M16 20v-8M21 20H3"/>',
team:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a5.5 5.5 0 0 1 3.5 6"/>',
ia:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
aide:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.7M12 17h.01"/>',
doux:'<path d="M5 19c0-8 6-13 15-14-1 9-6 15-14 15"/><path d="M5 19l7-7"/>',
light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
dark:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
out:'<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M14 17l5-5-5-5M19 12H9"/>',
auto:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'};
NAVI.nita='<path d="M6 19V5l12 14V5"/><path d="M3 21h18" stroke="#E8561A"/>';
NAVI.install='<rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M12 7v7.5M9 11.5l3 3 3-3"/><path d="M10.5 18.5h3"/>';
NAVI.plus='<circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/>';
const appInstallee=()=>{try{return matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches||navigator.standalone===true}catch(e){return false}};
const navIco=v=>'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true">'+(NAVI[v]||"")+'</svg>';
const navEsc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function navH(b,n){const l=b.dataset.l||b.textContent;return navIco(b.dataset.v||b.dataset.i)+'<span class="nl">'+navEsc(l)+'</span><span class="ns">'+navEsc(b.dataset.s||l)+'</span>'+(n?'<em class="nbg">'+n+'</em>':'')}
/* Téléphone et tablette : 4 onglets principaux + « Plus » (les autres onglets dans un panneau) */
const NAV_PRI=["dash","inv","ged","pret","vers","isad","rap","cons"];
function navMore(){const nv=document.querySelector("nav");if(!nv)return;let pb=document.getElementById("nplus");
  /* 5.20 / 5.38 : la répartition (4 onglets + « Plus ») ne se recalcule que si la largeur, le rôle ou les onglets visibles changent ;
     un changement d’onglet ou de pastille ne met à jour que le bouton « Plus » (plus de recalcul forcé des styles à chaque affichage) */
  /* 5.41 : largeur gardée en mémoire (la lire ici obligeait le navigateur à recalculer toute la page à chaque changement d’onglet) */
  if(!navMore.l)navMore.l=innerWidth;
  var cle=navMore.l+"|"+document.documentElement.className+"|"+[].filter.call(document.body.classList,function(c){return /^r-/.test(c)}).join(".")+"|"+[].map.call(nv.querySelectorAll("button"),function(b){return b===pb?"":(b.dataset.v||b.id)+(b.style.display==="none"?"-":"+")+(b.hidden?"h":"")}).join(",");
  if(pb&&nv._nmk===cle)return navPlus(nv,pb);nv._nmk=cle;
  if(!pb){pb=document.createElement("button");pb.type="button";pb.id="nplus";pb.setAttribute("aria-haspopup","dialog");nv.appendChild(pb);pb.addEventListener("click",navMoreOpen)}
  const all=[...nv.querySelectorAll("button")].filter(b=>b!==pb);all.forEach(b=>b.classList.remove("nmore"));
  const vis=all.filter(b=>b.style.display!=="none"&&getComputedStyle(b).display!=="none"),keep=[];
  NAV_PRI.forEach(v=>{const b=vis.find(x=>x.dataset.v===v);if(b&&keep.length<4)keep.push(b)});vis.forEach(b=>{if(keep.length<4&&!keep.includes(b))keep.push(b)});
  vis.filter(b=>!keep.includes(b)).forEach(b=>b.classList.add("nmore"));
  navPlus(nv,pb)}
function navPlus(nv,pb){const more=[...nv.querySelectorAll("button.nmore")];
  const n=more.reduce((t,b)=>{const e=b.querySelector(".nbg");return t+(e?(+e.textContent||0):0)},0),on=more.some(b=>b.classList.contains("on"));
  const h=navIco("plus")+'<span class="nl">Plus</span><span class="ns">Plus</span>'+(n?'<em class="nbg">'+n+'</em>':'');
  if(pb._h!==h){pb.innerHTML=h;pb._h=h}pb.classList.toggle("on",on);pb.hidden=!more.length;pb.setAttribute("aria-label","Plus d’onglets"+(n?" ("+n+" à traiter)":""))}
function navMoreOpen(){const more=[...document.querySelectorAll("nav button.nmore")];const d=document.getElementById("dlg");
  d.innerHTML='<h2>Plus</h2><div class="nmgrid">'+more.map((b,i)=>{const e=b.querySelector(".nbg");return '<button type="button" class="nmi'+(b.classList.contains("on")?" on":"")+'" data-nm="'+i+'">'+navIco(b.dataset.v||b.dataset.i)+'<span>'+navEsc(b.dataset.l||b.textContent)+'</span>'+(e?'<em class="nbg">'+e.textContent+'</em>':'')+'</button>'}).join("")+'</div><div class="acts"><button data-a="close">Fermer</button></div>';
  d.querySelectorAll("[data-nm]").forEach(x=>x.addEventListener("click",()=>{d.close();more[+x.dataset.nm].click()}));if(!d.open)d.showModal()}
addEventListener("resize",()=>{navMore.l=0;clearTimeout(window.__nmT);window.__nmT=setTimeout(navMore,150)});
/* Barres d'outils qui défilent : fondu à droite tant qu'il reste des boutons à voir */
function toolsFade(){document.querySelectorAll(".row.tools").forEach(t=>t.classList.toggle("ovf",t.scrollWidth-t.clientWidth-t.scrollLeft>4))}
document.addEventListener("scroll",e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("tools"))toolsFade()},true);
function navSync(){const nv=document.querySelector("nav"),on=nv&&nv.querySelector("button.on");if(!on||nv._on===on)return;nv._on=on;if(nv.scrollWidth<=nv.clientWidth+2)return;nv.scrollTo({left:on.offsetLeft-(nv.clientWidth-on.offsetWidth)/2,behavior:"smooth"})}
const THN={doux:"Thème doux (confort de lecture)",auto:"Thème automatique (Doux le jour, Sombre en mode sombre)",light:"Thème clair",dark:"Thème sombre",nita:"Thème NITA (bleu et orange de l’entreprise)"},THS={doux:"Doux",auto:"Auto",light:"Clair",dark:"Sombre",nita:"NITA"};
function thmPaint(){const b=document.getElementById("thm");if(!b)return;const m=THM;b.innerHTML=navIco(m)+'<span class="tl">'+THS[m]+'</span>';b.title=THN[m]+" (cliquer pour changer)";b.setAttribute("aria-label",b.title)}
function thmNext(){const n=THM==="auto"?"doux":THM==="doux"?"light":THM==="light"?"dark":THM==="dark"?"nita":"auto";thmApply(n);try{localStorage.setItem("arch_theme",n)}catch(e){}thmPaint();try{toast(THN[n]+(n==="doux"?" : couleurs douces, lecture reposante.":n==="auto"?" : Doux le jour, Sombre si votre appareil est en mode sombre.":n==="nita"?" : aux couleurs de NITA Transfert d’Argent.":"."))}catch(e){}}
document.addEventListener("DOMContentLoaded",()=>{const a=document.querySelector('nav button[data-a="aide"]');if(a){a.dataset.i="aide";a.dataset.l=a.textContent;a.innerHTML=navH(a,0)}const ni=document.getElementById("ninst");if(ni){ni.dataset.i="install";ni.dataset.l=ni.textContent;ni.innerHTML=navH(ni,0);ni.title="Installer Archives NITA sur cet appareil ou un autre";if(appInstallee())ni.style.display="none"}document.querySelectorAll("nav button[data-v]").forEach(b=>{b.dataset.l=b.dataset.l||b.textContent;b.innerHTML=navH(b,0)});thmPaint();const t=document.getElementById("thm");if(t)t.addEventListener("click",thmNext);
/* 5.24 : flèche de repli du menu latéral (ordinateur) */
const sc=document.getElementById("sidecol");
if(sc){const sp=()=>{const c=document.documentElement.classList.contains("scol");sc.setAttribute("aria-expanded",c?"false":"true");const l=c?"Déplier le menu":"Replier le menu";sc.setAttribute("aria-label",l);sc.title=l};sp();sc.addEventListener("click",()=>{const c=document.documentElement.classList.toggle("scol");try{localStorage.setItem("arch_side",c?"col":"")}catch(e){}sp()})}
  /* 5.25 : flèche de repli de la barre des espaces GED (bouton redessiné à chaque vue → écouteur délégué) */
  document.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest(".gnavtgl");if(!g)return;const c=document.documentElement.classList.toggle("gncol");try{localStorage.setItem("arch_gnav",c?"col":"")}catch(e){}const l=c?"Afficher les espaces":"Replier les espaces";g.setAttribute("aria-expanded",c?"false":"true");g.setAttribute("aria-label",l);g.title=l});});

/* ---- ancien script intégré n°3 ---- */

/* Bibliothèques lourdes (Excel ≈ 1 Mo, codes QR) : chargées seulement quand on en a besoin, pour ouvrir l'application plus vite */
function _lib(src,sri){return new Promise(r=>{const s=document.createElement("script");if(sri){s.integrity=sri;s.crossOrigin="anonymous"}s.referrerPolicy="no-referrer";s.src=src;s.onload=()=>r(true);s.onerror=()=>r(false);document.head.appendChild(s)})}
let _px=null,_pq=null;
/* Bibliothèques externes : adresse et empreinte fixes (SRI) ; un fichier modifié sur le serveur est refusé par le navigateur */
/* Excel : SheetJS 0.20.3 (failles CVE-2023-30533 et CVE-2024-22363 corrigées), hébergé avec l'application ;
   secours (4.79) : la même version 0.20.3 sur jsDelivr, fichier identique octet pour octet (même empreinte SHA-384).
   L'ancienne version 0.18.5, vulnérable, n'est plus jamais chargée. */
const XLIBS=[["./xlsx.full.min.js","sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT"],
  ["https://cdn.jsdelivr.net/npm/@e965/xlsx@0.20.3/dist/xlsx.full.min.js","sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT"]];
/* Lecture des fichiers Excel reçus (import, GED) dans un processus isolé : un fichier piégé ne peut pas toucher l'application */
let _xb=null;
async function xlsxSafe(buf,raw){
  const copy=buf.slice(0);
  try{return await xlsxIso(buf,raw)}catch(e){
    if(!/importScripts|Worker|blob|module Excel/i.test(String(e&&e.message||e)))throw e;
    /* navigateur sans processus isolé : lecture classique, options minimales */
    if(!await libX()||!window.XLSX)throw e;
    const wb=XLSX.read(new Uint8Array(copy),{type:"array",cellFormula:false,cellHTML:false,cellStyles:false,bookVBA:false,bookFiles:false}),o={SheetNames:wb.SheetNames.slice(0,60).map(String),Sheets:Object.create(null)};
    o.SheetNames.forEach(n=>{o.Sheets[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:"",raw:!!raw}).slice(0,200000)});return JSON.parse(JSON.stringify(o));
  }
}
async function xlsxIso(buf,raw){
  if(typeof Worker==="undefined")throw new Error("Worker indisponible");
  if(!_xb){let txt=null;for(const [u,h] of XLIBS){try{const r=await fetch(u,{integrity:h,mode:u.startsWith("./")?"same-origin":"cors",credentials:"omit",referrerPolicy:"no-referrer"});if(r.ok){txt=await r.text();break}}catch(x){}}
    if(txt===null)throw new Error("module Excel indisponible : vérifiez la connexion");_xb=URL.createObjectURL(new Blob([txt],{type:"text/javascript"}))}
  const src='self.onmessage=function(e){try{importScripts(e.data.lib);var wb=XLSX.read(e.data.buf,{type:"array",cellFormula:false,cellHTML:false,cellStyles:false,bookVBA:false,bookFiles:false});var o={SheetNames:wb.SheetNames.slice(0,60).map(String),Sheets:{}};o.SheetNames.forEach(function(n){o.Sheets[n]=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:"",raw:!!e.data.raw}).slice(0,200000)});postMessage({ok:JSON.stringify(o)})}catch(x){postMessage({err:String(x&&x.message||x)})}};';
  const wu=URL.createObjectURL(new Blob([src],{type:"text/javascript"})),w=new Worker(wu);
  return new Promise((res,rej)=>{const fin=()=>{clearTimeout(t);w.terminate();URL.revokeObjectURL(wu)},t=setTimeout(()=>{fin();rej(new Error("lecture du fichier Excel trop longue : fichier suspect ou trop volumineux"))},60000);
    w.onmessage=e=>{fin();if(e.data.err)rej(new Error(e.data.err));else{try{res(JSON.parse(e.data.ok))}catch(x){rej(new Error("contenu Excel illisible"))}}};
    w.onerror=()=>{fin();rej(new Error("lecture du fichier Excel impossible"))};
    w.postMessage({lib:_xb,buf,raw:!!raw},[buf])});
}
const libX=()=>window.XLSX?Promise.resolve(true):(_px=_px||(async()=>{for(const [u,h] of XLIBS){if(await _lib(u,h)&&window.XLSX)return true}_px=null;return false})());
const libQ=()=>window.qrcode?Promise.resolve(true):(_pq=_pq||_lib("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js","sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k").then(ok=>{if(!ok)_pq=null;return ok}));

