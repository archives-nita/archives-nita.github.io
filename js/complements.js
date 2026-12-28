/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   Recherche rapide, sécurité de l’appareil, fluidité, installation, finitions – fichier issu du découpage de index.html (4.93). Ne pas modifier sans relancer tests/csp.js. */
/* ---- ancien script intégré n°8 ---- */
try{
/* ---- Recherche rapide (Ctrl+K) : onglets, actions, inventaire et GED ---- */
(function(){
  const dlg=document.createElement("dialog");dlg.id="cmdk";dlg.className="cmdk";dlg.setAttribute("aria-label","Recherche rapide");
  dlg.innerHTML='<div class="cmdh"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="cmdq" type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="Rechercher un document, un fichier de la GED, un onglet…" aria-label="Rechercher"><button type="button" class="cmdx" id="cmdx" aria-label="Fermer"><span class="cxo">Échap</span><span class="cxt">Fermer</span></button></div><div id="cmdr" class="cmdr" role="listbox"></div><div class="cmdf"><span>↑ ↓ choisir</span><span>Entrée ouvrir</span><span>Échap fermer</span></div>';
  document.body.appendChild(dlg);
  let items=[],sel=0,idx=null,idxOf=null,HW=[];
  const hl=t=>{t=String(t||"");if(!HW.length)return esc(t);const C=[...t],N=C.map(c=>(c.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()[0]||c)).join(""),M=new Array(C.length).fill(0);HW.forEach(w=>{if(w.length<2)return;let i=N.indexOf(w);while(i>=0){for(let k=i;k<i+w.length;k++)M[k]=1;i=N.indexOf(w,i+w.length)}});let o="",on=0;C.forEach((c,i)=>{if(M[i]&&!on){o+="<mark>";on=1}if(!M[i]&&on){o+="</mark>";on=0}o+=esc(c)});return o+(on?"</mark>":"")};
  const q=()=>document.getElementById("cmdq");
  const mk=(grp,ico,t,sub,run)=>({grp,ico,t,sub,run});
  function docIdx(){if(idxOf===docs)return idx;idxOf=docs;idx=docs.map(d=>[norm([d.intitule,d.cote,d.service,d.direction,d.annee,d.mois,d.empl,d.mots,d.type].join(" ")),d]);return idx}
  /* 5.41 : résultats classés par pertinence : cote exacte, puis mots au début de l’intitulé, dans l’intitulé, dans la cote, enfin ailleurs (mots-clés, service…) ; à égalité, le plus récent d’abord */
  const note=(e,ws,s)=>{if(e.length<4)e.push(norm(e[1].intitule),norm(e[1].cote));const t=" "+e[2],c=e[3],n=norm(s);
    if(c&&c===n)return 100;let r=0;if(t.startsWith(" "+n))r+=40;if(ws.every(w=>t.includes(" "+w)))r+=30;else if(ws.every(w=>t.includes(w)))r+=20;else r+=ws.filter(w=>t.includes(w)).length*4;if(c&&c.startsWith(n))r+=35;else if(c&&ws.some(w=>/\d/.test(w)&&c.includes(w)))r+=6;return r};
  const docIt=(grp,d)=>mk(grp,"inv",d.intitule||"(sans intitulé)",[d.service,d.annee,d.mois,d.empl,d.cote,d.statut==="en_pret"?"en sortie":""].filter(Boolean).join(" · "),()=>{const dj=tab==="inv";if(!dj)goTab("inv");setTimeout(()=>openFiche(d.id),dj?10:150)});
  /* 5.41 : rubriques de l’administration accessibles par la recherche (« sauvegarde », « maintenance », « journal »…) */
  const ADMR=[["Santé du système","supervision contrôle bulletin failles restauration"],["Mode maintenance","fermer application travaux"],["Suggestions des utilisateurs","idées problèmes messages"],["Registre des accès aux documents","accès accordés demandes"],["Intégrité du journal","preuves scellement vérifier"],["Sauvegarde automatique de nuit","copie externe r2 restauration"],["Organisation","directions services renommer"],["Emplacements","étagère armoire bureau renommer"],["Maintenance des données","cotes manquantes compléter en masse"],["Rapport d’activité (PDF)","activité utilisateurs"],["Journal des modifications","historique traces"]];
  const adm=()=>(typeof P!=="undefined"&&P.admin)?ADMR.map(([t,k])=>Object.assign(mk("Administration","adm",t,"Administration",()=>{goTab("adm");setTimeout(()=>{const n=norm(t),h=[...document.querySelectorAll("#app h2")].find(x=>norm(x.textContent).startsWith(n));if(h)scrollTo({top:h.getBoundingClientRect().top+scrollY-(innerWidth<1024?70:16),behavior:"smooth"})},180)}),{k})):[];
  function gedFiles(){if(typeof G==="undefined")return[];const m=new Map();Object.values(G.cache||{}).forEach(c=>(c.F||[]).forEach(f=>m.set(f.id,f)));(G.RC||[]).forEach(f=>m.set(f.id,f));return [...m.values()].filter(f=>f.courant&&f.statut!=="corbeille")}
  const gi=(x,sv)=>Object.assign(mk("GED","ged",x.nom,[sv.nom,typeof gsz==="function"?gsz(x.taille):""].filter(Boolean).join(" · "),async()=>{if(tab!=="ged")goTab("ged");try{await gedPret();await gedAct("open",x.id)}catch(e){toast("Ouverture impossible : "+(e.message||e))}}),{id:x.id});
  let srvT=null;
  function srvSearch(s){clearTimeout(srvT);if(!window.PLATFORM_SB||norm(s).length<2)return;
    srvT=setTimeout(async()=>{let r=[];try{await gedPret();r=await gSearchAll(s)}catch(e){return}if(!dlg.open||q().value!==s)return;
      const have=new Set(items.filter(x=>x.id).map(x=>x.id)),add=r.filter(x=>!have.has(x.id)).slice(0,10).map(x=>gi(x,gsrv(x.service_id)));if(!add.length)return;
      const fb=items.findIndex(x=>x.grp==="GED"&&!x.id);if(fb>=0)items.splice(fb,1);
      let at=items.length;for(let i=items.length-1;i>=0;i--){if(items[i].grp==="GED"){at=i+1;break}}items.splice(at,0,...add);paint()},250)}
  function goTab(v){const b=document.querySelector('nav button[data-v="'+v+'"]');if(b)b.click()}
  function build(){
    const s=q().value,ws=norm(s).split(" ").filter(Boolean),out=[],hit=k=>ws.every(w=>k.includes(w));
    const navs=[...document.querySelectorAll("nav button")].filter(b=>getComputedStyle(b).display!=="none").map(b=>mk("Aller à",b.dataset.v||b.dataset.i||"aide",b.dataset.l||b.textContent,"",()=>b.click()));
    const fab=document.getElementById("fab"),acts=[];
    if(fab&&getComputedStyle(fab).display!=="none")acts.push(mk("Actions","inv","Nouvelle entrée dans l’inventaire","Ajouter un document",()=>fab.click()));
    /* actions courantes, affichées seulement si le profil y a droit (mêmes règles que les boutons de l'accueil) */
    const vis=cls=>{const t=document.createElement("button");t.className=cls;t.style.position="absolute";t.style.visibility="hidden";document.body.appendChild(t);const ok=getComputedStyle(t).display!=="none";t.remove();return ok};
    const fire=(a,cls)=>{const t=document.createElement("button");t.className=cls;t.dataset.a=a;t.style.display="none";document.body.appendChild(t);t.click();setTimeout(()=>t.remove(),0)};
    if(vis("rq"))acts.push(mk("Actions","pret","Demander une consultation","Choisir un document et faire la demande",()=>fire("dem","rq")));
    if(vis("w"))acts.push(mk("Actions","pret","Remise directe","Remettre tout de suite un document à un agent présent",()=>fire("lend","w")));
    if(vis("w")&&typeof P!=="undefined"&&P.arch)acts.push(mk("Actions","rap","Délivrer une copie","Reproduction : envoyer une copie scannée",()=>fire("copie","w")));
    else if(vis("rq"))acts.push(mk("Actions","rap","Demande de reproduction","Demander une copie scannée",()=>fire("demcopie","rq")));
    if(window.PLATFORM_SB&&typeof P!=="undefined"&&!P.lect&&!P.obs&&typeof rcNew==="function")acts.push(mk("Actions","isad","Je cherche un document introuvable","Publier une recherche pour les collègues et le Service Archivage",()=>rcNew()));
    const acct=document.getElementById("acct");
    if(acct&&getComputedStyle(acct).display!=="none"){acts.push(mk("Mon compte","team","Mon compte","Mot de passe, double vérification, notifications",()=>acct.click()));
      acts.push(mk("Mon compte","team","Mes appareils et connexions","Voir où mon compte est ouvert, déconnecter les autres appareils",()=>{acct.click();setTimeout(()=>{const h=document.getElementById("acc_devh");if(h)h.scrollIntoView({block:"start",behavior:"smooth"})},350)}))}
    acts.push(mk("Actions",THM,"Changer de thème","Automatique, doux, clair, sombre ou NITA",()=>{thmNext();build()}));
    if(!ws.length){out.push(...(window.FVUES||[]).map(i=>docs.find(d=>d.id===i)).filter(Boolean).slice(0,4).map(d=>docIt("Consultés récemment",d)),...navs,...acts)}
    else{
      out.push(...[...navs,...acts,...adm()].filter(x=>hit(norm(x.t+" "+x.sub+" "+(x.k||"")))));
      const tr=[];for(const e of docIdx()){if(e[1].statut!=="detruit"&&hit(e[0]))tr.push([note(e,ws,s),+e[1].annee||0,e[1]])}
      const ds=tr.sort((a,b)=>b[0]-a[0]||b[1]-a[1]).slice(0,8).map(x=>x[2]);
      ds.forEach(d=>out.push(docIt("Inventaire",d)));
      if(tr.length>8)out.push(mk("Inventaire","inv","Voir les "+tr.length+" résultats dans l’inventaire","Ouvre l’inventaire avec cette recherche",()=>{goTab("inv");setTimeout(()=>{const i=document.getElementById("q");if(i){i.value=s;i.dispatchEvent(new Event("input",{bubbles:true}));i.focus()}},150)}));
      const gs=gedFiles().filter(x=>hit(norm([x.nom,x.description,x.cat,x.annee,x.cree_nom].join(" ")))).slice(0,8);
      gs.forEach(x=>{const sv=(typeof gsrv==="function"?gsrv(x.service_id):{nom:""});out.push(gi(x,sv,))});
      if(typeof G!=="undefined"&&window.PLATFORM_SB&&!gs.length)out.push(mk("GED","ged","Chercher « "+s+" » dans la GED","Ouvre la GED avec cette recherche",()=>{goTab("ged");setTimeout(()=>{const i=document.getElementById("gq");if(i){i.value=s;i.dispatchEvent(new Event("input",{bubbles:true}))}},400)}));
    }
    HW=ws;items=out;sel=0;paint();if(ws.length)srvSearch(s);
  }
  function paint(){
    const r=document.getElementById("cmdr");let g="",h="";
    if(!items.length){r.innerHTML='<div class="cmde">Aucun résultat. Essayez un autre mot (intitulé, cote, service, année…).</div>';return}
    items.forEach((x,i)=>{if(x.grp!==g){g=x.grp;h+='<div class="cmdg">'+esc(g)+'</div>'}h+='<button type="button" class="cmdi'+(i===sel?" on":"")+'" data-ci="'+i+'" role="option" aria-selected="'+(i===sel)+'">'+navIco(x.ico)+'<span class="cmdt"><b>'+hl(x.t)+'</b>'+(x.sub?'<small>'+hl(x.sub)+'</small>':"")+'</span></button>'});
    r.innerHTML=h;const o=r.querySelector(".cmdi.on");if(o)o.scrollIntoView({block:"nearest"});
  }
  function run(i){const x=items[i];if(!x)return;dlg.close();setTimeout(()=>x.run(),10)}
  window.cmdOpen=()=>{if(dlg.open)return;const d=document.getElementById("dlg");if(d&&d.open)d.close();q().value="";build();dlg.showModal();setTimeout(()=>q().focus(),20)};
  let tm=null;dlg.addEventListener("input",e=>{if(e.target.id==="cmdq"){clearTimeout(tm);tm=setTimeout(build,60)}});
  dlg.addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();dlg.close()}else if(e.key==="ArrowDown"){e.preventDefault();sel=Math.min(items.length-1,sel+1);paint()}else if(e.key==="ArrowUp"){e.preventDefault();sel=Math.max(0,sel-1);paint()}else if(e.key==="Enter"){e.preventDefault();run(sel)}});
  dlg.addEventListener("click",e=>{const b=e.target.closest(".cmdi");if(b)return run(+b.dataset.ci);if(e.target.id==="cmdx"||e.target===dlg)dlg.close()});
  document.addEventListener("keydown",e=>{const t=e.target,typing=t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable);
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){if(document.getElementById("sbauth"))return;e.preventDefault();cmdOpen()}
    else if(e.key==="/"&&!typing&&!document.querySelector("dialog[open]")&&!document.getElementById("sbauth")){e.preventDefault();cmdOpen()}});
  /* 5.41 : raccourci « Rechercher » de l’icône installée (?ouvrir=recherche) : la recherche s’ouvre une fois la personne connectée et les données lues */
  if(window.__rechOuv){let n=0;const t=setInterval(()=>{if(++n>240)return clearInterval(t);if(document.getElementById("sbauth")||!(window.SBME&&window.SBME())||!document.querySelector("#app .kpi"))return;clearInterval(t);window.__rechOuv=0;if(!document.querySelector("dialog[open]"))cmdOpen()},500)}
  const hb=document.getElementById("cmdb");if(hb)hb.addEventListener("click",()=>cmdOpen());
  /* Bouton + flottant : se cache quand on fait défiler vers le bas sur téléphone, réapparaît en remontant */
  let ly=scrollY;addEventListener("scroll",()=>{const fb=document.getElementById("fab");if(!fb)return;const y=scrollY;if(innerWidth<1024){if(y>ly+10&&y>120)fb.classList.add("hid");else if(y<ly-10)fb.classList.remove("hid")}else fb.classList.remove("hid");ly=y},{passive:true});
})();

}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°9 ---- */
try{
/* ---- Sécurité de l'appareil, compte personnel, connexion et confidentialité ---- */
(function(){
  /* Effacement des données locales à la déconnexion (sauf appareil personnel déclaré).
     5.40 : le repère « appareil déjà accepté » (nita_dev_ok, simple empreinte) est gardé ; l'ancien repère 5.39 (identifiant du compte) est effacé */
  window.localWipe=async function(){
    let perso=false;try{perso=localStorage.getItem("arch_perso")==="1"}catch(e){}
    try{sessionStorage.clear()}catch(e){}
    if(perso)return;
    try{["bonMail","arch_visiteur","bk"].forEach(k=>localStorage.removeItem(k));if(/-/.test(localStorage.getItem("nita_dev_ok")||""))localStorage.removeItem("nita_dev_ok");Object.keys(localStorage).filter(k=>/^ged_vu_/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}
    try{await new Promise(r=>{const q=indexedDB.deleteDatabase("archives-bk");q.onsuccess=q.onerror=q.onblocked=()=>r();setTimeout(r,1500)})}catch(e){}
    /* le cache de l'application (code public, sans données) est conservé : la page suivante s'ouvre instantanément */
  };
  /* Bandeau hors connexion */
  const bar=document.createElement("div");bar.id="offl";bar.setAttribute("role","status");bar.innerHTML='<span class="dot"></span><span>Hors connexion : les modifications ne seront pas enregistrées tant que la connexion n’est pas rétablie.</span>';document.body.appendChild(bar);
  const net=()=>{const off=navigator.onLine===false;bar.classList.toggle("on",off);document.body.classList.toggle("offline",off)};
  addEventListener("offline",net);addEventListener("online",()=>{net();try{toast("Connexion rétablie.")}catch(e){}});net();
  /* Écran de confidentialité : contenu flouté quand l'application passe en arrière-plan sur téléphone */
  const touch=matchMedia("(pointer:coarse)").matches;
  document.addEventListener("visibilitychange",()=>{if(touch)document.body.classList.toggle("veil",document.visibilityState==="hidden")});
  addEventListener("pagehide",()=>{if(touch)document.body.classList.add("veil")});addEventListener("pageshow",()=>document.body.classList.remove("veil"));
  if(!window.PLATFORM_SB)return;
  /* Bouton « Mon compte » */
  const hb=document.getElementById("acct");
  const ini=n=>String(n||"?").split(/[\s@.]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join("")||"?";
  const paint=()=>{if(!hb)return;const me=window.SBME&&window.SBME();if(!me){hb.style.display="none";return}hb.style.display="";const nm=((me.prenom||"")+" "+(me.nom||"")).trim()||me.email,court=me.prenom||nm.split(" ")[0];hb.innerHTML='<span class="av">'+esc(ini(nm))+'</span><span class="tl">'+esc(court)+'</span>';hb.title="Mon compte ("+me.email+")";hb.setAttribute("aria-label","Mon compte")};
  (function loop(n){paint();const ok=window.SBME&&window.SBME();if(!ok&&n<180)setTimeout(()=>loop(n+1),1000);else if(ok&&n<200)setTimeout(()=>{paint();if(n<3)loop(n+100)},4000)})(0);
  const ROLE={admin:"Administrateur",archiviste:"Archiviste",responsable:"Responsable de service",demandeur:"Demandeur",lecteur:"Lecteur",observateur:"Observateur"};
  function force(pw,me){const p=String(pw);let c=0;if(/[a-z]/.test(p))c++;if(/[A-Z]/.test(p))c++;if(/[0-9]/.test(p))c++;if(/[^A-Za-z0-9]/.test(p))c++;
    const low=p.toLowerCase(),loc=String(me&&me.email||"").split("@")[0].toLowerCase();
    if(p.length<8)return [0,"8 caractères minimum"];
    if(!/[A-Z]/.test(p))return [0,"il faut au moins une lettre majuscule"];
    if(!/[a-z]/.test(p))return [0,"il faut au moins une lettre minuscule"];
    if(!/[0-9]/.test(p))return [0,"il faut au moins un chiffre"];
    if(/(password|motdepasse|azerty|qwerty|123456|nita|archives)/.test(low)||(loc.length>=3&&low.includes(loc)))return [1,"trop facile à deviner (mot courant, nom ou e-mail)"];
    if(/(.)\1{3,}/.test(p))return [1,"évitez les répétitions (aaaa, 1111…)"];
    return [p.length>=12&&c===4?3:2,p.length>=12&&c===4?"très solide":p.length>=12||c===4?"solide":"correct (plus long ou avec un signe, il serait plus solide)"]}
  async function open(){
    const sb=window.GEDSB&&window.GEDSB(),me=window.SBME&&window.SBME();if(!sb||!me)return;
    let u=null;try{u=(await sb.auth.getUser()).data.user}catch(e){}
    const last=u&&u.last_sign_in_at?new Date(u.last_sign_in_at).toLocaleString("fr-FR",{dateStyle:"long",timeStyle:"short"}):"–";
    let perso=false;try{perso=localStorage.getItem("arch_perso")==="1"}catch(e){}
    const nm=((me.prenom||"")+" "+(me.nom||"")).trim()||me.email;
    const d=$("#dlg");d.innerHTML=`<h2>Mon compte</h2>
    <div class="acc-id"><span class="av lg">${esc(ini(nm))}</span><div><b>${esc(nm)}</b><div class="mu">${esc(me.email)} · ${esc(ROLE[me.role]||me.role)}</div><div class="mu">Dernière connexion : ${esc(last)}</div></div></div>
    <div class="accq"><button type="button" data-q="thm">Changer de thème</button><button type="button" data-q="scanb">Scanner une étiquette</button><button type="button" class="dg" data-q="sbout">Se déconnecter</button></div>
    <h3>Changer mon mot de passe</h3>
    <label for="acc_old">Mot de passe actuel</label><input id="acc_old" type="password" autocomplete="current-password">
    <label for="acc_n1">Nouveau mot de passe</label><input id="acc_n1" type="password" autocomplete="new-password">
    <div class="pwm"><i id="acc_bar"></i></div><div id="acc_f" class="mu">8 caractères minimum, avec au moins une majuscule, une minuscule et un chiffre.</div>
    <label for="acc_n2">Confirmez le nouveau mot de passe</label><input id="acc_n2" type="password" autocomplete="new-password">
    <div id="acc_codew" style="display:none"><label for="acc_code">Code de double vérification (6 chiffres)</label><input id="acc_code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456"></div>
    <div id="acc_msg" class="mu" style="min-height:20px;margin:6px 0"></div>
    <div class="acts" style="position:static;border:0;padding:0;margin:0"><button class="pri" id="acc_pw">Changer le mot de passe</button></div>
    <h3>Double vérification</h3>
    <p class="mu" id="acc_mfa">Vérification…</p>
    <h3>Notifications par e-mail</h3>
    <label class="lsr" style="border:0"><input type="checkbox" id="nt_on" disabled> <span><b>Recevoir les e-mails</b> à <b>${esc(me.email)}</b> : demandes de consultation, validations, documents prêts, rappels de restitution${["admin","archiviste"].includes(me.role)?", nouveaux versements et récapitulatif chaque matin":""}.</span></label>
    <div id="nt_st" class="mu" style="min-height:18px"></div>
    <div class="acts" style="position:static;border:0;padding:0;margin:0 0 6px"><button id="nt_test">M’envoyer un e-mail de test</button></div>
    <h3>Face ID / empreinte</h3>
    <p class="mu" id="pk_info">${window.SBPK&&window.SBPK.ok()?"Connectez-vous sans mot de passe sur cet appareil, avec Face ID, l’empreinte digitale ou le code de déverrouillage. Votre empreinte ne quitte jamais l’appareil.":"Ce navigateur ne permet pas la connexion par Face ID / empreinte."}</p>
    <ul class="pkl" id="pk_list"></ul>
    ${window.SBPK&&window.SBPK.ok()?`<div class="acts" style="position:static;border:0;padding:0;margin:0 0 6px"><button id="pk_add">Activer sur cet appareil</button></div><div id="pk_m" class="mu" style="min-height:18px"></div>`:""}
    <h3>Cet appareil</h3>
    <label class="lsr" style="border:0"><input type="checkbox" id="acc_perso" ${perso?"checked":""}> <span><b>Appareil personnel</b> : garder vos préférences (thème, filtres, appareil reconnu) après la déconnexion. Laissez décoché sur un ordinateur partagé : tout est effacé à la déconnexion. Aucune archive n’est jamais conservée sur l’appareil.</span></label>
    <h3 id="acc_devh">Appareils et connexions</h3>
    <p class="mu">Les appareils où votre compte a été ouvert. Une connexion depuis un nouvel appareil vous est signalée par e-mail.</p>
    <div id="acc_dev" class="devl"><div class="sk" style="height:52px"></div></div>
    <h3>Notifications sur cet appareil</h3><div id="push_box" class="mu" data-role="${esc(me.role||"")}"><div class="sk" style="height:40px"></div></div>
    <h3>Sécurité du compte</h3>
    <p class="mu">Si vous ne reconnaissez pas un appareil, ou pensez que quelqu’un connaît votre mot de passe : changez-le, puis déconnectez les autres appareils.</p>
    <div class="acts" style="position:static;border:0;padding:0;margin:0 0 6px;flex-wrap:wrap"><button class="pri" id="acc_oth">Déconnecter les autres appareils</button><button id="acc_all">Se déconnecter de tous les appareils</button></div>
    <div class="acts"><button data-a="close">Fermer</button></div>`;
    if(!d.open)d.showModal();
    try{window.addEye&&window.addEye(d)}catch(e){}
    try{window.pushRender&&window.pushRender()}catch(e){}
    const devLoad=async()=>{const box=$("#acc_dev");if(!box)return;let L=null;try{const {data,error}=await sb.rpc("mes_appareils");if(error)throw error;L=data||[]}catch(e){box.innerHTML='<p class="mu">Liste des appareils indisponible pour le moment.</p>';return}
      const moi=typeof devId==="function"?devId():"",fd=t=>new Date(t).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"});
      if(!L.length){box.innerHTML='<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun appareil enregistré pour l’instant : il apparaîtra à votre prochaine connexion.</div></div></div>';return}
      box.innerHTML=L.map(a=>`<div class="devi${a.appareil===moi?" moi":""}"><span class="devic">${/iPhone|Android|iPad/.test(a.libelle||"")?'<svg viewBox="0 0 24 24"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>':'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'}</span>
        <div class="devt"><b>${esc(a.libelle||"Appareil")}</b>${a.appareil===moi?' <span class="b ok">Cet appareil</span>':""}<div class="mu">Dernière connexion : ${esc(fd(a.derniere))} · ${esc(a.nb)} connexion${a.nb>1?"s":""}${a.ip?" · IP "+esc(a.ip):""}</div><div class="mu">Première fois : ${esc(fd(a.premiere))}</div></div>
        ${a.appareil===moi?"":`<button class="sm" data-devx="${esc(a.appareil)}">Retirer</button>`}</div>`).join("");
      box.querySelectorAll("[data-devx]").forEach(x=>x.onclick=async()=>{if(!await ask("Retirer cet appareil de la liste ? S’il se reconnecte, une nouvelle alerte vous sera envoyée. Pour le déconnecter vraiment, touchez « Déconnecter les autres appareils ».","Retirer"))return;
        try{const {error}=await sb.rpc("appareil_oublier",{p_appareil:x.dataset.devx});if(error)throw error;devLoad()}catch(e){toast("Action impossible.")}})};
    devLoad();
    $("#acc_oth").onclick=async()=>{if(!await ask("Déconnecter tous vos autres appareils (ordinateurs, téléphones) ? Vous restez connecté sur celui-ci.","Déconnecter les autres"))return;
      try{const {error}=await sb.auth.signOut({scope:"others"});if(error)throw error;toast("Les autres appareils ont été déconnectés.")}catch(e){toast("Déconnexion impossible : "+((e&&e.message)||e))}};
    const f=()=>{const r=force($("#acc_n1").value,me),b=$("#acc_bar");b.style.width=[8,35,70,100][r[0]]+"%";b.className="s"+r[0];$("#acc_f").textContent=$("#acc_n1").value?"Force : "+r[1]+".":"8 caractères minimum, avec au moins une majuscule, une minuscule et un chiffre."};
    $("#acc_n1").addEventListener("input",f);
    (async()=>{const e=$("#acc_mfa");if(!e)return;const on=window.SBMFA&&await window.SBMFA.needed();
      if(on){$("#acc_codew").style.display="";e.innerHTML="<b style=\"color:var(--ok)\">Activée</b> : un code à 6 chiffres de votre application d’authentification est demandé à chaque connexion. Téléphone perdu ? Le propriétaire du projet Supabase peut retirer le code (Authentication → Users → votre compte), puis vous en activerez un nouveau."}
      else e.textContent=me.role==="admin"?"Non activée : elle vous sera demandée à la prochaine connexion.":"Non activée (obligatoire seulement pour les administrateurs)."})();
    $("#acc_perso").addEventListener("change",e=>{try{e.target.checked?localStorage.setItem("arch_perso","1"):localStorage.setItem("arch_perso","0")}catch(x){}toast(e.target.checked?"Appareil personnel : les sauvegardes locales sont conservées.":"Appareil partagé : tout sera effacé de cet appareil à la déconnexion.")});
    $("#acc_pw").onclick=async()=>{const m=$("#acc_msg"),o=$("#acc_old").value,a=$("#acc_n1").value,b=$("#acc_n2").value,r=force(a,me);m.style.color="var(--er)";
      if(!o)return m.textContent="Saisissez votre mot de passe actuel.";if(r[0]<2)return m.textContent="Nouveau mot de passe refusé : "+r[1]+".";if(a!==b)return m.textContent="Les deux nouveaux mots de passe sont différents.";if(a===o)return m.textContent="Le nouveau mot de passe doit être différent de l’actuel.";
      const bt=$("#acc_pw");bt.disabled=true;m.style.color="var(--mu)";m.textContent="Vérification…";
      const n=window.SBPWNED?await window.SBPWNED.check(a):-1;if(n>0){bt.disabled=false;m.style.color="var(--er)";return m.textContent=window.SBPWNED.msg(n)}
      const mf=window.SBMFA&&await window.SBMFA.needed();if(mf&&!$("#acc_code").value.trim()){bt.disabled=false;$("#acc_codew").style.display="";m.style.color="var(--er)";$("#acc_code").focus();return m.textContent="Saisissez aussi le code de votre application d’authentification."}
      const v=await sb.auth.signInWithPassword({email:me.email,password:o});if(v.error){bt.disabled=false;m.style.color="var(--er)";return m.textContent="Mot de passe actuel incorrect."}
      if(mf){try{await window.SBMFA.verify($("#acc_code").value)}catch(e){bt.disabled=false;m.style.color="var(--er)";return m.textContent=e.message}$("#acc_code").value=""}
      const up=await sb.auth.updateUser({password:a});bt.disabled=false;if(up.error){m.style.color="var(--er)";return m.textContent="Changement refusé : "+(up.error.message||up.error)}
      let ko=false;try{const r=await sb.auth.signOut({scope:"others"});ko=!!(r&&r.error)}catch(e){ko=true}
      ["acc_old","acc_n1","acc_n2"].forEach(i=>$("#"+i).value="");f();m.style.color="var(--ok)";m.textContent=ko?"Mot de passe changé. Touchez « Déconnecter les autres appareils » pour fermer vos autres sessions.":"Mot de passe changé. Vos autres appareils ont été déconnectés.";toast("Mot de passe changé.")};
    $("#acc_all").onclick=async()=>{if(!await ask("Se déconnecter de tous les appareils, y compris celui-ci ? Il faudra se reconnecter partout.","Tout déconnecter"))return;try{await sb.auth.signOut({scope:"global"})}catch(e){}try{await window.localWipe()}catch(e){}location.reload()};
    const pkList=async()=>{const ul=$("#pk_list");if(!ul||!sb.auth.passkey)return;try{const {data,error}=await sb.auth.passkey.list();if(error)throw error;
        ul.innerHTML=(data||[]).length?(data||[]).map(k=>`<li><span><b>${esc(k.friendly_name||"Appareil")}</b> <span class="mu">· ajouté le ${esc(new Date(k.created_at).toLocaleDateString("fr-FR"))}${k.last_used_at?" · utilisé le "+esc(new Date(k.last_used_at).toLocaleDateString("fr-FR")):""}</span></span><button class="sm" data-pk="${esc(k.id)}">Retirer</button></li>`).join(""):'<li class="mu">Aucun appareil enregistré.</li>';
        ul.querySelectorAll("[data-pk]").forEach(x=>x.onclick=async()=>{if(!await ask("Retirer cet appareil ? Il faudra le mot de passe pour s’y connecter.","Retirer"))return;const r=await sb.auth.passkey.delete({passkeyId:x.dataset.pk});if(r.error)return toast(window.SBPK.err(r.error));toast("Appareil retiré.");pkList()})}
      catch(e){ul.innerHTML='<li class="mu">'+esc(window.SBPK?window.SBPK.err(e):String(e))+'</li>'}};
    pkList();
    (async()=>{const cb=$("#nt_on"),st=$("#nt_st");if(!cb)return;
      try{const {data,error}=await sb.rpc("mes_notifs",{});if(error)throw error;cb.checked=!!data;cb.disabled=false}catch(e){st.textContent="Notifications indisponibles pour le moment."}
      cb.onchange=async()=>{cb.disabled=true;const {data,error}=await sb.rpc("mes_notifs",{p_actif:cb.checked});cb.disabled=false;if(error){cb.checked=!cb.checked;return toast("Réglage impossible : "+error.message)}cb.checked=!!data;toast(data?"Notifications par e-mail activées.":"Notifications par e-mail désactivées.")};
      if(me.role==="admin"){try{const {data:e}=await sb.rpc("notif_etat");if(e)st.innerHTML=e.configure?`Service d’envoi <b style="color:var(--ok)">actif</b> · ${e.envoyes_7j} envoyé${pls(e.envoyes_7j)} sur 7 jours · ${e.attente} en attente${e.echecs_7j?` · <b style="color:var(--er)">${e.echecs_7j} échec${pls(e.echecs_7j)}</b>`:""}${e.derniere_erreur&&e.echecs_7j?"<br>Dernière erreur : "+esc(String(e.derniere_erreur).slice(0,160)):""}`:'Service d’envoi <b style="color:var(--er)">pas encore configuré</b> : les e-mails sont mis en attente et partiront dès la configuration (clé Brevo).'}catch(x){}}
      $("#nt_test").onclick=async()=>{const b=$("#nt_test");b.disabled=true;const {data,error}=await sb.rpc("notif_test");b.disabled=false;if(error)return toast(error.message);
        if(!cb.checked)return toast("Activez d’abord la case « Recevoir les e-mails ».");toast(data==="ok"?"E-mail de test envoyé : vérifiez votre boîte (et les indésirables) d’ici 1 à 2 minutes.":"E-mail de test mis en attente : il partira dès que le service d’envoi sera configuré.")}})();
    const pa=$("#pk_add");if(pa)pa.onclick=async()=>{const m=$("#pk_m");pa.disabled=true;m.style.color="var(--mu)";m.textContent="Suivez les instructions de votre appareil…";
      try{const {error}=await sb.auth.registerPasskey();if(error)throw error;m.style.color="var(--ok)";m.textContent="Activé : à la prochaine connexion, touchez « Face ID / empreinte ».";toast("Face ID / empreinte activé sur cet appareil.");pkList()}
      catch(e){m.style.color="var(--er)";m.textContent=window.SBPK.err(e)}pa.disabled=false};
  }
  if(hb)hb.addEventListener("click",open);
  /* Première fois sur l'ordinateur d'un administrateur ou archiviste qui avait déjà des sauvegardes locales : considéré comme personnel */
  setTimeout(()=>{try{if(localStorage.getItem("arch_perso")===null&&(P.admin||P.arch)&&localStorage.getItem("bk"))localStorage.setItem("arch_perso","1")}catch(e){}},5000);
})();

}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°10 ---- */
try{
/* ---- Fluidité : chargement automatique de la suite des listes, préchargement de la GED ---- */
(function(){
  const io=("IntersectionObserver" in window)?new IntersectionObserver(es=>{es.forEach(e=>{const b=e.target;if(e.isIntersecting&&!b._auto&&b.isConnected&&!document.querySelector("dialog[open]")){b._auto=1;io.unobserve(b);setTimeout(()=>{if(b.isConnected)b.click()},30)}})},{rootMargin:"700px 0px"}):null;
  const watch=()=>{if(!io)return;document.querySelectorAll('#app button[data-a="more"],#app button[data-g="more"]').forEach(b=>{if(!b._obs){b._obs=1;io.observe(b)}})};
  const app=document.getElementById("app");if(app&&window.MutationObserver)new MutationObserver(()=>watch()).observe(app,{childList:true,subtree:true});
  /* GED préparée en arrière-plan : l'onglet s'ouvre instantanément */
  if(window.PLATFORM_SB){let essais=0;const pre=()=>{try{if(typeof G==="undefined"||G.ready||G.busy||navigator.onLine===false)return;
      // attendre l'utilisateur et la liste des services, sinon réessayer une seconde plus tard (10 fois au plus)
      if(!P.id||!refSrv.length){if(++essais<10)setTimeout(pre,1000);return}gedPret().then(()=>{if(!G.ready&&!G.busy)gedLoad()}).catch(()=>{})}catch(e){}};
    const idle=window.requestIdleCallback||(f=>setTimeout(f,1));setTimeout(()=>idle(pre,{timeout:1500}),1500)}
})();
/* ---- 5.09 : sur téléphone, une fenêtre ouverte en panneau se ferme en la tirant vers le bas (depuis le haut du panneau) ----
   Seulement si la fenêtre propose « Fermer » (un dépôt en cours, sans bouton Fermer, ne peut pas être interrompu ainsi). */
(function(){
  if(!("ontouchstart" in window))return;
  let d=null,y0=0,dy=0,t0=0;
  const btn=g=>{const b=g.querySelector('[data-a="close"]');return b&&!b.hidden&&!b.disabled&&b.offsetParent!==null?b:null};
  document.addEventListener("touchstart",e=>{const g=e.target.closest&&e.target.closest("dialog[open]");d=null;
    if(!g||g.classList.contains("ask")||g.classList.contains("cmdk")||!matchMedia("(max-width:599px)").matches||e.touches.length!==1||g.scrollTop>0||!btn(g))return;
    const r=g.getBoundingClientRect();if(e.touches[0].clientY-r.top>64||e.target.closest("input,textarea,select,canvas,iframe"))return;
    d=g;y0=e.touches[0].clientY;dy=0;t0=Date.now();d.style.transition="none"},{passive:true});
  document.addEventListener("touchmove",e=>{if(!d)return;dy=Math.max(0,e.touches[0].clientY-y0);d.style.transform=dy?"translateY("+dy+"px)":""},{passive:true});
  document.addEventListener("touchend",()=>{if(!d)return;const g=d;d=null;const vite=dy>40&&Date.now()-t0<250;g.style.transition="transform .18s ease-out";
    if(dy>120||vite){g.style.transform="translateY(100%)";setTimeout(()=>{g.style.transform="";g.style.transition="";const b=btn(g);if(b)b.click();else if(g.open)g.close()},170)}
    else{g.style.transform="";setTimeout(()=>{g.style.transition=""},200)}},{passive:true});
})();
/* ---- Confirmation par mot de passe avant les actions sensibles (valable 10 minutes) ---- */
(function(){
  if(!window.PLATFORM_SB)return;
  let okT=0,busy=false;
  const SENS={a:{delm:"retirer une personne de l’équipe",deldoc:"supprimer une entrée de l’inventaire",doexec:"enregistrer une destruction",dorest:"restaurer une sauvegarde",bkrs:"restaurer une sauvegarde locale",insgo:"créer un compte à partir d’une demande d’accès"},g:{purge:"supprimer définitivement un document de la GED","acc-clear":"retirer tous les accès d’un utilisateur à la GED"}};
  const dlg=document.createElement("dialog");dlg.className="ask sudo";document.body.appendChild(dlg);
  async function sudoCode(what){const me=window.SBME&&window.SBME();if(!me)return false;return new Promise(res=>{
    dlg.innerHTML=`<h2>Confirmez votre identité</h2><p class="mu">Action sensible : <b>${esc(what)}</b>. Saisissez le code de votre application d’authentification. Cette confirmation reste valable 10 minutes.</p><label for="sudo_code">Code à 6 chiffres</label><input id="sudo_code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123456" style="font-size:22px;letter-spacing:.3em;text-align:center"><div id="sudo_m" class="mu" style="min-height:20px;margin:6px 0;color:var(--er)"></div><div class="acts"><button class="pri" id="sudo_ok">Confirmer</button><button id="sudo_no">Annuler</button></div>`;
    const end=v=>{dlg.close();res(v)};dlg.querySelector("#sudo_no").onclick=()=>end(false);dlg.oncancel=e=>{e.preventDefault();end(false)};
    const go=async()=>{const b=dlg.querySelector("#sudo_ok"),m=dlg.querySelector("#sudo_m");b.disabled=true;m.style.color="var(--mu)";m.textContent="Vérification…";
      try{await window.SBMFA.verify(dlg.querySelector("#sudo_code").value);okT=Date.now();end(true)}catch(e){b.disabled=false;m.style.color="var(--er)";m.textContent=e.message}};
    dlg.querySelector("#sudo_ok").onclick=go;dlg.querySelector("#sudo_code").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
    dlg.showModal();setTimeout(()=>dlg.querySelector("#sudo_code").focus(),40)})}
  async function sudo(what){if(window.SBMFA&&await window.SBMFA.needed())return sudoCode(what);return sudoPw(what)}
  function sudoPw(what){return new Promise(res=>{
    const me=window.SBME&&window.SBME(),sb=window.GEDSB&&window.GEDSB();if(!me||!sb)return res(false);
    dlg.innerHTML=`<h2>Confirmez votre identité</h2><p class="mu">Action sensible : <b>${esc(what)}</b>. Saisissez votre mot de passe ou utilisez Face ID / empreinte. Cette confirmation reste valable 10 minutes.</p><label for="sudo_pw">Mot de passe</label><input id="sudo_pw" type="password" autocomplete="current-password"><div id="sudo_m" class="mu" style="min-height:20px;margin:6px 0;color:var(--er)"></div><div class="acts"><button class="pri" id="sudo_ok">Confirmer</button>${window.SBPK&&window.SBPK.ok()?'<button id="sudo_pk">Face ID / empreinte</button>':""}<button id="sudo_no">Annuler</button></div>`;
    const end=v=>{dlg.close();res(v)};
    dlg.querySelector("#sudo_no").onclick=()=>end(false);dlg.oncancel=e=>{e.preventDefault();end(false)};
    const go=async()=>{const b=dlg.querySelector("#sudo_ok"),m=dlg.querySelector("#sudo_m"),pw=dlg.querySelector("#sudo_pw").value;if(!pw)return m.textContent="Saisissez votre mot de passe.";b.disabled=true;m.style.color="var(--mu)";m.textContent="Vérification…";
      const r=await sb.auth.signInWithPassword({email:me.email,password:pw});b.disabled=false;if(r.error){m.style.color="var(--er)";m.textContent="Mot de passe incorrect.";return}okT=Date.now();end(true)};
    const spk=dlg.querySelector("#sudo_pk");if(spk)spk.onclick=async()=>{const m=dlg.querySelector("#sudo_m");spk.disabled=true;m.style.color="var(--mu)";m.textContent="Vérification Face ID / empreinte…";
      try{const {data,error}=await sb.auth.signInWithPasskey();if(error)throw error;
        if(!data||!data.user||data.user.id!==me.id){try{await sb.auth.signOut({scope:"local"})}catch(x){}location.reload();return}
        okT=Date.now();end(true)}catch(e){spk.disabled=false;m.style.color="var(--er)";m.textContent=window.SBPK.err(e)}};
    dlg.querySelector("#sudo_ok").onclick=go;dlg.querySelector("#sudo_pw").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
    dlg.showModal();setTimeout(()=>dlg.querySelector("#sudo_pw").focus(),40)})}
  document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-a],[data-g]");if(!b||b.closest("dialog.sudo"))return;
    const what=(b.dataset.g&&SENS.g[b.dataset.g])||(b.dataset.a&&SENS.a[b.dataset.a]);if(!what||Date.now()-okT<600000)return;
    e.stopImmediatePropagation();e.preventDefault();if(busy)return;busy=true;
    sudo(what).then(ok=>{busy=false;if(ok&&b.isConnected)b.click()})},true);
})();
/* ---- Application installable rapide : service worker, mises à jour, mesures de performance ---- */
(function(){
  const M={lcp:0,cls:0,inp:0,fcp:0,lt:0};
  try{new PerformanceObserver(l=>{const e=l.getEntries();if(e.length)M.lcp=Math.round(e[e.length-1].startTime)}).observe({type:"largest-contentful-paint",buffered:true})}catch(e){}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)M.cls+=e.value}).observe({type:"layout-shift",buffered:true})}catch(e){}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId&&e.duration>M.inp)M.inp=Math.round(e.duration)}).observe({type:"event",buffered:true,durationThreshold:16})}catch(e){}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==="first-contentful-paint")M.fcp=Math.round(e.startTime)}).observe({type:"paint",buffered:true})}catch(e){}
  try{new PerformanceObserver(l=>{for(const e of l.getEntries())M.lt+=Math.max(0,e.duration-50)}).observe({type:"longtask",buffered:true})}catch(e){}
  /* Service worker : seulement en HTTPS (ou localhost), jamais en aperçu de fichier */
  const swOk="serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")&&window.PLATFORM_SB;
  let reg=null,fresh=false;
  function updBar(){if(document.getElementById("upd"))return;const b=document.createElement("div");b.id="upd";b.setAttribute("role","status");b.innerHTML='<span>Nouvelle version de l’application disponible.</span><button class="pri sm" id="upd_go">Actualiser</button>';document.body.appendChild(b);requestAnimationFrame(()=>b.classList.add("in"));b.querySelector("#upd_go").onclick=()=>window.verMaj?window.verMaj("bouton",true):location.reload()}
  /* la page s'ouvre depuis la copie de l'appareil ; le service worker prévient quand une nouvelle version est arrivée */
  /* Mise à jour automatique : dès qu'une nouvelle version est déposée sur GitHub, elle est chargée
     à l'ouverture, à la connexion et au retour sur l'application, sans jamais interrompre une saisie en cours. */
  let majEnCours=false;
  const tranquille=()=>!document.querySelector("dialog[open]")&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)&&document.activeElement.value)&&!window.__envoi&&!(typeof IX!=="undefined"&&IX.run);
  /* Vérification légère : une requête HEAD (moins de 1 Ko) compare la signature de la page publiée (ETag / date / taille)
     avec celle de la version en cours ; la page complète (≈ 240 Ko) n'est téléchargée que si elle a changé. */
  window.verMaj=async function(quand,force){
    if(majEnCours||!window.PLATFORM_SB||!navigator.onLine)return false;
    majEnCours=true;
    try{let sig="";
      if(!force){try{const h=await fetch("./?v="+Date.now(),{method:"HEAD",cache:"no-store",credentials:"same-origin"});
          if(h.ok)sig=[h.headers.get("etag"),h.headers.get("last-modified"),h.headers.get("content-length")].filter(Boolean).join("|")}catch(e){}
        let mem=null;try{mem=JSON.parse(localStorage.getItem("maj_sig")||"null")}catch(e){}
        if(sig&&mem&&mem.v===APP_VER&&mem.s===sig)return false;}
      const r=await fetch("./?version="+Date.now(),{cache:"no-store",credentials:"same-origin"});if(!r.ok)return false;
      const html=await r.text(),m=html.match(/const APP_VER="([^"]+)"/);if(!m||!/Content-Security-Policy/.test(html))return false;
      if(m[1]===APP_VER&&!force){if(sig)try{localStorage.setItem("maj_sig",JSON.stringify({v:APP_VER,s:sig}))}catch(e){}return false}
      const garder=async()=>{try{if(window.caches){for(const k of await caches.keys())if(k.startsWith("archives-")){const c=await caches.open(k);await c.put(new Request("./"),new Response(html,{headers:{"content-type":"text/html; charset=utf-8"}}))}}}catch(e){}};
      // écran de connexion ou de code affiché : jamais de rechargement pendant la saisie ; la mise à jour attend l'entrée dans l'application
      const ecr=document.getElementById("sbauth"),saisie=()=>!!(ecr&&window.__tape);
      // écran de connexion : mise à jour immédiate s'il n'y a pas de saisie ; sinon elle attend l'entrée dans l'application
      if(!force&&ecr&&saisie()){await garder();window.__majAttente=1;return false}
      if(!force&&quand!=="ouverture"&&quand!=="connexion"&&!tranquille()){updBar();return false}
      // la nouvelle page remplace la copie gardée par l'appareil, puis l'application se recharge (la connexion est conservée)
      await garder();
      if(!force&&ecr&&saisie()){window.__majAttente=1;return false}   // l'utilisateur a commencé à taper pendant la vérification
      try{if(sessionStorage.getItem("maj_essai")===m[1]){updBar();return false}sessionStorage.setItem("maj_essai",m[1]);sessionStorage.setItem("maj_faite",m[1])}catch(e){}   // jamais deux rechargements pour la même version
      if(sig)try{localStorage.setItem("maj_sig",JSON.stringify({v:m[1],s:sig}))}catch(e){}   // la signature relevée est celle de la nouvelle version : pas de second téléchargement après le rechargement
      location.reload();return true;
    }catch(e){return false}finally{majEnCours=false}};
  window.addEventListener("nita-pret",()=>{if(window.__majAttente){window.__majAttente=0;setTimeout(()=>{if(tranquille())window.verMaj("connexion");else updBar()},600)}});
  if(swOk)try{navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.t==="maj")window.verMaj("service")})}catch(e){}
  if(window.PLATFORM_SB){
    ["input","keydown","paste"].forEach(ev=>document.addEventListener(ev,e=>{const o=document.getElementById("sbauth");if(o&&o.contains(e.target))window.__tape=Date.now()},true));   // l'utilisateur a commencé à taper sur l'écran de connexion
    if(document.getElementById("sbauth"))window.verMaj("ouverture");   // écran de connexion : vérification tout de suite
    addEventListener("load",()=>setTimeout(()=>window.verMaj("ouverture"),document.getElementById("sbauth")?300:1200));
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")window.verMaj("retour")});
    setInterval(()=>{if(document.visibilityState==="visible")window.verMaj("periodique")},5*60000);
    addEventListener("load",()=>{try{const v=sessionStorage.getItem("maj_faite");if(v){sessionStorage.removeItem("maj_faite");setTimeout(()=>{try{toast("Application mise à jour : "+v.replace(/^.*– /,"version "))}catch(e){}},1500)}}catch(e){}});
  }
  if(swOk)addEventListener("load",()=>{
    navigator.serviceWorker.register("sw.js",{scope:"./"}).then(r=>{reg=r;
      r.addEventListener("updatefound",()=>{const w=r.installing;if(w)w.addEventListener("statechange",()=>{if(w.state==="activated"&&navigator.serviceWorker.controller&&fresh)updBar()})});
      setTimeout(()=>{fresh=true},4000);
      try{if(localStorage.getItem("arch_perso")==="1"&&navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
      document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")try{const u=r.update();if(u&&u.catch)u.catch(()=>{})}catch(e){}});   /* 5.33 : échec réseau de la mise à jour ignoré (plus d’erreur « Failed to update a ServiceWorker » au bulletin) */
    }).catch(()=>{});
  });
  /* Purge du cache de l'appareil lors de l'effacement local (ordinateur partagé) */

  /* Diagnostic technique (Aide) */
  const cl=(v,g,w)=>v<=g?"g":v<=w?"w":"r";
  window.diagOpen=async function(){
    const n=performance.getEntriesByType("navigation")[0]||{},c=navigator.connection||{},sb=window.GEDSB&&window.GEDSB();
    let st="–";try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();st=(e.usage/1048576).toFixed(1)+" Mo utilisés"}}catch(e){}
    let pers="–";try{if(navigator.storage&&navigator.storage.persisted)pers=(await navigator.storage.persisted())?"oui":"non"}catch(e){}
    let ping="–",pc="";if(sb){try{const t=performance.now();await sb.from("members").select("user_id",{head:true,count:"exact"}).limit(1);const d=Math.round(performance.now()-t);ping=d+" ms";pc=cl(d,300,900)}catch(e){ping="échec";pc="r"}}
    const csp=!!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),sri=document.querySelectorAll("script[integrity]").length;
    const ctl=navigator.serviceWorker&&navigator.serviceWorker.controller;
    const R=[["Version",esc(typeof APP_VER!=="undefined"?APP_VER:"–")],
      ["Appareil",esc((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||"–")+" · "+innerWidth+"×"+innerHeight+" · ×"+devicePixelRatio],
      ["Mode",matchMedia("(display-mode: standalone)").matches||navigator.standalone?'<span class="g">application installée</span>':"navigateur"],
      ["Réseau",(navigator.onLine?'<span class="g">en ligne</span>':'<span class="r">hors ligne</span>')+(c.effectiveType?" · "+esc(c.effectiveType)+(c.downlink?" · "+c.downlink+" Mb/s":"")+(c.saveData?" · économie de données":""):"")],
      ["Serveur (aller-retour)",pc?`<span class="${pc}">${ping}</span>`:ping],
      ["Chargement de la page",n.responseStart?Math.round(n.responseStart)+" ms (1er octet) · "+Math.round(n.domContentLoadedEventEnd||0)+" ms (prête)":"–"],
      ["Premier affichage (FCP)",M.fcp?`<span class="${cl(M.fcp,1800,3000)}">${M.fcp} ms</span>`:"–"],
      ["Plus grand affichage (LCP)",M.lcp?`<span class="${cl(M.lcp,2500,4000)}">${M.lcp} ms</span>`:"–"],
      ["Réactivité (INP)",`<span class="${cl(M.inp,200,500)}">${M.inp} ms</span>`],
      ["Stabilité visuelle (CLS)",`<span class="${cl(M.cls,.1,.25)}">${M.cls.toFixed(3)}</span>`],
      ["Blocages du processeur",Math.round(M.lt)+" ms"],
      ["Mémoire JavaScript",performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1)+" Mo":"–"],
      ["Mise en cache (service worker)",ctl?'<span class="g">active</span> · page toujours à jour (demandée au réseau), aucune donnée gardée':swOk?'<span class="w">en cours d’installation</span>':"indisponible ici"],
      ["Stockage sur l’appareil",st+" · persistant : "+pers],
      ["Sécurité de la page",(csp?'<span class="g">CSP stricte</span>':'<span class="r">sans CSP</span>')+" · "+sri+(sri>1?" bibliothèques vérifiées":" bibliothèque vérifiée")+" (SRI) · "+(window.isSecureContext?"HTTPS":"non sécurisé")+(top===self?"":" · encadrée !")],
      ["Face ID / empreinte",window.SBPK&&window.SBPK.ok()?'<span class="g">pris en charge</span>':"non pris en charge"]];
    if(typeof svgLoad==="function"&&typeof P!=="undefined"&&P.admin){const S=await svgLoad(true);if(S&&!S.err){const h=S.dernier_ok?(Date.now()-Date.parse(S.dernier_ok))/36e5:null;R.push(["Sauvegarde externe de nuit",S.dernier_ok?`<span class="${h<36?"g":"r"}">${esc(new Date(S.dernier_ok).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}))}</span>${S.detail?" · "+esc(S.detail):""}`:'<span class="r">aucune réussie</span>'])}}
    const txt=R.map(r=>r[0]+" : "+r[1].replace(/<[^>]+>/g,"")).join("\n");
    $("#dlg").innerHTML=`<h2>Diagnostic technique</h2><p class="mu">Mesures prises sur cet appareil, pour cette session. Vert = bon, orange = moyen, rouge = à améliorer.</p><table class="diag">${R.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table><div class="acts"><button id="dg_cp">Copier</button><button data-a="aide">Retour à l’aide</button><button data-a="close">Fermer</button></div>`;
    if(!$("#dlg").open)$("#dlg").showModal();
    $("#dg_cp").onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast("Diagnostic copié.")}catch(e){toast("Copie impossible sur ce navigateur.")}};
  };
})();
/* ---- Visite guidée (une fois par compte, revoir depuis l'Aide) ---- */
(function(){
  const steps=()=>{const ro=(window.SBME&&window.SBME()||{}).role||"",nm=(P&&P.name)||"";
    const L=[["Bienvenue"+(nm?", "+nm.split(" ")[0]:""),"L’application Archives NITA réunit l’inventaire des archives papier, les sorties et demandes de documents, et la GED pour les fichiers numériques. Cette visite dure 30 secondes.","dash"],
      ["Tout trouver en un geste","La loupe en haut (ou Ctrl+K sur ordinateur) cherche à la fois dans l’inventaire, dans la GED et dans les onglets. Tapez quelques lettres : intitulé, cote, service, année…","rap"]];
    if(ro==="demandeur")L.push(["Demander un document","Depuis l’accueil, « Demander » envoie une demande de consultation au Service Archivage. Vous suivez ensuite son avancement.","pret"]);
    else if(ro==="lecteur")L.push(["Consulter l’inventaire","L’onglet Inventaire liste tous les documents archivés, avec filtres par direction, service, année et support.","inv"]);
    else L.push(["Inventaire et sorties","L’onglet Inventaire liste les documents archivés ; « + Nouvelle entrée » en ajoute un. Les sorties, retours et demandes se suivent dans l’onglet Prêts.","inv"]);
    if(window.PLATFORM_SB)L.push(["La GED","Déposez vos fichiers dans l’espace de votre service, épinglez ceux que vous utilisez souvent, et retrouvez les nouveautés dans « Récents ». Chaque fichier est contrôlé avant le dépôt.","ged"]);
    L.push(["Votre sécurité","Votre rond d’initiales ouvre « Mon compte » : mot de passe, appareil personnel, déconnexion de tous les appareils. Sans activité pendant 30 minutes, l’application vous déconnecte.","team"]);
    return L};
  let i=0;const d=document.createElement("dialog");d.className="ask tour";document.body.appendChild(d);
  const show=()=>{const L=steps(),s=L[i];d.innerHTML=`<div class="tico">${navIco(s[2])}</div><h2>${esc(s[0])}</h2><p>${esc(s[1])}</p><div class="tdots">${L.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("")}</div><div class="acts">${i>0?'<button id="t_prev">Précédent</button>':'<button id="t_skip">Passer</button>'}<button class="pri" id="t_next">${i<L.length-1?"Suivant":"Terminer"}</button></div>`;
    const fin=()=>{d.close();try{const sb=window.GEDSB&&window.GEDSB();if(sb)sb.auth.updateUser({data:{visite:1}})}catch(e){}try{localStorage.setItem("arch_visite","1")}catch(e){}};
    const n=d.querySelector("#t_next");n.onclick=()=>{if(i<L.length-1){i++;show()}else fin()};
    const p=d.querySelector("#t_prev");if(p)p.onclick=()=>{i--;show()};const sk=d.querySelector("#t_skip");if(sk)sk.onclick=fin;d.oncancel=e=>{e.preventDefault();fin()};
    if(!d.open)d.showModal();setTimeout(()=>n.focus(),30)};
  window.tourOpen=()=>{i=0;const x=document.getElementById("dlg");if(x&&x.open)x.close();show()};
  const auto=async(n)=>{try{if(localStorage.getItem("arch_visite")==="1")return}catch(e){}
    if(window.PLATFORM_SB){const sb=window.GEDSB&&window.GEDSB();if(!sb||!(window.SBME&&window.SBME()))return n<8&&setTimeout(()=>auto(n+1),1500);let u=null;try{u=(await sb.auth.getUser()).data.user}catch(e){}if(u&&u.user_metadata&&u.user_metadata.visite){try{localStorage.setItem("arch_visite","1")}catch(e){}return}}
    if(document.querySelector("dialog[open]")||document.getElementById("sbauth"))return n<8&&setTimeout(()=>auto(n+1),2500);
    window.tourOpen()};
  setTimeout(()=>auto(0),3000);
})();

}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°11 ---- */
try{
/* ---- Proposition d'installation de l'application (Android, ordinateur, iPhone) ---- */
(function(){
  if(!window.PLATFORM_SB)return;
  const ua=navigator.userAgent||"",standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  if(standalone)return;
  let later=0;try{later=+localStorage.getItem("arch_inst_plus_tard")||0}catch(e){}
  if(Date.now()-later<30*864e5){addEventListener("beforeinstallprompt",e=>{e.preventDefault();window.__instP=e});addEventListener("appinstalled",()=>{window.__instP=null});return}
  const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),android=/Android/.test(ua);
  const inApp=/FBAN|FBAV|FB_IAB|Instagram|Line\/|GSA\/|Snapchat|Twitter|LinkedInApp|MicroMessenger|; wv\)|WhatsApp/i.test(ua);
  const SH='<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-4-8 4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const box=document.createElement("div");box.id="inst";box.setAttribute("role","dialog");box.setAttribute("aria-label","Installer l’application");document.body.appendChild(box);
  const close=(perm)=>{box.classList.remove("on");if(perm)try{localStorage.setItem("arch_inst_plus_tard",String(Date.now()))}catch(e){}};
  function show(html,btn){
    box.innerHTML=`<img alt="" src="icone-192.png"><div class="it">${html}</div><div class="ia">${btn||""}<button type="button" class="ix" aria-label="Plus tard">Plus tard</button></div>`;
    box.querySelector(".ix").onclick=()=>close(true);setTimeout(()=>box.classList.add("on"),30)}
  let dp=null;
  addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e;window.__instP=e;
    show("<b>Installer Archives NITA</b><span>Une icône sur votre écran d’accueil, ouverture en plein écran.</span>",'<button type="button" class="pri" id="inst_go">Installer</button>');
    box.querySelector("#inst_go").onclick=async()=>{const p=dp;dp=null;close(false);if(!p)return;p.prompt();try{const r=await p.userChoice;if(r&&r.outcome==="dismissed")close(true)}catch(x){}}});
  addEventListener("appinstalled",()=>{window.__instP=null;close(false);try{toast("Application installée : retrouvez l’icône Archives NITA sur votre écran d’accueil.")}catch(e){}});
  setTimeout(()=>{if(box.classList.contains("on"))return;
    if(inApp){const nav=ios?"Safari":"Chrome";show(`<b>Ouvrez ce lien dans ${nav}</b><span>Ce navigateur intégré ne permet pas d’installer l’application. Touchez le menu (⋮ ou •••), puis « Ouvrir dans ${nav} » (ou « Ouvrir dans le navigateur »).</span>`,'<button type="button" class="pri" id="inst_cp">Copier le lien</button>');
      const c=box.querySelector("#inst_cp");c.onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+"/");c.textContent="Lien copié"}catch(e){c.textContent=location.host}};return}
    if(ios){const tab=/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);show(`<b>Installer Archives NITA sur l’${tab?"iPad":"iPhone"}</b><span>Touchez <span class="ish">${SH}</span> <b>Partager</b> (${tab?"en haut à droite de l’écran":"en bas de l’écran, ou dans « ••• »"}), puis <b>« Sur l’écran d’accueil »</b> et <b>Ajouter</b>.</span>`)}
  },android||ios?2500:1500);
})();

}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°12 ---- */
try{
/* ---- 4.73, 5.43 – Barres horizontales (flèches, onglet ouvert visible), tableaux en fiches, onglet courant du sommaire ---- */
(function(){
  /* 5.43 : toute barre qui défile montre une flèche à droite ou à gauche quand il y a une suite ; l’onglet ouvert est toujours amené à l’écran */
  const SEL=".secnav,.rcnav,.gtabs,.row.tools,.row.filt,.row.seg",MEM={};
  const fleche=(c,sens)=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sens<0?"M15 5l-7 7 7 7":"M9 5l7 7-7 7"}"/></svg>`;
  const glisse=(el,sens)=>el.scrollBy({left:sens*Math.max(140,el.clientWidth*.7),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
  const maj=el=>{const d=el.scrollLeft>4,f=el.scrollLeft+el.clientWidth<el.scrollWidth-4;el.classList.toggle("fx-d",d);el.classList.toggle("fx-f",f);
    if((d||f)&&!el.classList.contains("secnav")&&!el.querySelector(":scope>.flh"))for(const s of [-1,1]){const b=document.createElement("button");b.type="button";b.className="flh "+(s<0?"g":"d");b.tabIndex=-1;b.setAttribute("aria-hidden","true");b.innerHTML=fleche("",s);b.addEventListener("click",e=>{e.stopPropagation();e.preventDefault();glisse(el,s)});s<0?el.prepend(b):el.append(b)}};
  const actif=el=>el.querySelector(":scope>.cur,:scope>.on,:scope>[aria-pressed=true],:scope>[aria-selected=true]");
  const voir=(el,b)=>{if(!b||el.scrollWidth<=el.clientWidth+4)return;const a=el.getBoundingClientRect(),r=b.getBoundingClientRect();if(r.left<a.left+40||r.right>a.right-40)el.scrollLeft+=r.left-a.left-(a.width-r.width)/2};
  const cle=el=>(typeof tab!=="undefined"?tab:"")+"|"+el.className.replace(/\s*fx-[df]/g,"");
  const lier=el=>{if(el.__fx){if(el.__sw!==el.scrollWidth&&!el.__main){el.__sw=el.scrollWidth;voir(el,actif(el))}return}
    el.__fx=1;el.__sw=el.scrollWidth;const k=cle(el),b=actif(el),nom=b?b.textContent.trim():"",m=MEM[k];if(m&&m.nom===nom)el.scrollLeft=m.x;else voir(el,b);
    for(const v of ["pointerdown","wheel","touchstart"])el.addEventListener(v,()=>{el.__main=1},{passive:true});
    el.addEventListener("scroll",()=>{const c=actif(el);MEM[k]={nom:c?c.textContent.trim():"",x:el.scrollLeft};maj(el)},{passive:true})};
  /* Tableaux : s’ils ne tiennent pas dans la largeur, chaque ligne devient une fiche ; une grille (mois par année) garde son défilement, avec deux flèches */
  const tableau=t=>{const c=t.parentElement;if(!c||!c.clientWidth)return;const W=c.clientWidth,n=t.rows.length;if(t.__w===W&&t.__n===n)return;t.__w=W;t.__n=n;
    c.classList.remove("tk");const large=t.scrollWidth>W+1||t.offsetWidth>W+1;
    if(t.classList.contains("rccov")){let b=c.previousElementSibling;if(!(b&&b.classList.contains("flt")))b=null;c.tabIndex=large?0:-1;if(large){c.setAttribute("role","region");c.setAttribute("aria-label","Tableau à faire défiler")}else{c.removeAttribute("role");c.removeAttribute("aria-label")}if(!large){if(b)b.remove();return}
      if(!b){b=document.createElement("div");b.className="flt";b.innerHTML=`<span>Suite du tableau</span><button type="button" class="flh2" aria-label="Voir les colonnes précédentes">${fleche("",-1)}</button><button type="button" class="flh2" aria-label="Voir les colonnes suivantes">${fleche("",1)}</button>`;c.before(b);const [g,d]=b.querySelectorAll("button"),et=()=>{g.disabled=c.scrollLeft<4;d.disabled=c.scrollLeft+c.clientWidth>c.scrollWidth-4};g.onclick=()=>glisse(c,-1);d.onclick=()=>glisse(c,1);c.addEventListener("scroll",et,{passive:true});et()}return}
    if(!large)return;const H=t.tHead&&t.tHead.rows[0]?[...t.tHead.rows[0].cells].map(x=>x.textContent.trim()):[];if(!H.length)return;
    t.setAttribute("role","table");for(const l of t.rows){l.setAttribute("role","row");if(l.parentElement===t.tHead)continue;[...l.cells].forEach((x,i)=>{x.setAttribute("role","cell");x.dataset.l=H[i]||"";x.classList.toggle("tl",x.textContent.trim().length>30)})}
    c.classList.add("tk")};
  const tout=()=>{document.querySelectorAll(SEL).forEach(el=>{lier(el);maj(el)});document.querySelectorAll(".tb>table,.rcsc>table").forEach(tableau)};
  /* 5.44 : au clavier, le bouton choisi vient entre les deux flèches (marge : scroll-padding de la feuille de style) ; le navigateur ne le fait pas s’il est déjà en partie visible. Jamais au doigt ni à la souris : la barre bougerait sous l’appui */
  let appui=-1e4;addEventListener("pointerdown",()=>{appui=performance.now()},{passive:true,capture:true});
  document.addEventListener("focusin",e=>{const b=e.target,el=b.closest&&b.closest(SEL);if(!el||b.matches(".flh,.snf")||performance.now()-appui<700||el.scrollWidth<=el.clientWidth+4)return;el.__main=1;
    const v=()=>{if(document.activeElement===b)b.scrollIntoView({block:"nearest",inline:"nearest"})};v();requestAnimationFrame(()=>requestAnimationFrame(v))}); /* 2e passage : une flèche qui apparaît décale les boutons */
  let raf=0;const plus=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;tout()})};
  if(window.MutationObserver)for(const id of ["app","dlg"]){const e=document.getElementById(id);if(e)new MutationObserver(plus).observe(e,{childList:true,subtree:true})}
  addEventListener("resize",plus);setTimeout(tout,600);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(plus).catch(()=>{});
  let t=0,prec=null;addEventListener("scroll",()=>{if(t)return;t=setTimeout(()=>{t=0;const n=document.querySelector("#app > .secnav");if(!n)return;
    const bs=[...n.querySelectorAll("button[data-cible]")];let cur=null;
    for(const b of bs){const h=document.getElementById(b.dataset.cible);if(h&&h.getBoundingClientRect().top<160)cur=b}
    bs.forEach(b=>b.classList.toggle("cur",b===cur));if(cur!==prec){prec=cur;voir(n,cur)}},120)},{passive:true});
})();
/* ---- Navigation dans les longues pages : sommaire des sections ---- */
(function(){
  const app=document.getElementById("app");if(!app||!window.MutationObserver)return;
  const TABS={team:1,adm:1,cons:1,pret:1,rap:1};let busy=false;
  const clean=t=>String(t).replace(/\s*\(\d+[^)]*\)\s*$/,"").trim();
  function build(){if(busy)return;busy=true;try{
    const old=app.querySelector(":scope > .secnav");
    if(!TABS[typeof tab!=="undefined"?tab:""]){if(old)old.remove();return}
    const hs=[...app.querySelectorAll(":scope > h2, :scope > div > h2, :scope > section > h2")].filter(h=>h.offsetParent!==null);
    if(hs.length<4){if(old)old.remove();return}
    const sig=hs.map(h=>clean(h.textContent)).join("|");if(old&&old.dataset.sig===sig)return;
    const n=document.createElement("div");n.className="secnav";n.dataset.sig=sig;n.setAttribute("role","navigation");n.setAttribute("aria-label","Sections de la page");
    const fl=(c,t,l)=>{const b=document.createElement("button");b.type="button";b.className="snf "+c;b.setAttribute("aria-label",l);b.title=l;b.innerHTML=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${t==="‹"?"M15 5l-7 7 7 7":"M9 5l7 7-7 7"}"/></svg>`;b.onclick=e=>{e.stopPropagation();n.scrollBy({left:(c==="g"?-1:1)*Math.max(160,n.clientWidth*.7),behavior:"smooth"})};return b};
    n.appendChild(fl("g","‹","Sections précédentes"));
    hs.forEach((h,i)=>{if(!h.id)h.id="sec_"+i;const b=document.createElement("button");b.type="button";b.dataset.cible=h.id;b.textContent=clean(h.textContent);b.onclick=()=>{const y=h.getBoundingClientRect().top+scrollY-(innerWidth<1024?70:16);scrollTo({top:y,behavior:"smooth"})};n.appendChild(b)});
    n.appendChild(fl("d","›","Sections suivantes"));
    const ph=app.querySelector(":scope > .phd");if(old)old.replaceWith(n);else if(ph)ph.after(n);else app.prepend(n);
  }finally{busy=false}}
  /* 5.14 : à la souris, la barre se fait glisser (cliquer-tirer) ; la molette la fait défiler (js/noyau.js) */
  let dr=null;
  document.addEventListener("pointerdown",e=>{const n=e.target.closest&&e.target.closest(".secnav");if(!n||e.pointerType!=="mouse"||e.button!==0||n.scrollWidth<=n.clientWidth+1||e.target.closest(".snf"))return;dr={n,x:e.clientX,l:n.scrollLeft,m:false}});
  document.addEventListener("pointermove",e=>{if(!dr)return;const dx=e.clientX-dr.x;if(!dr.m&&Math.abs(dx)>5){dr.m=true;dr.n.classList.add("snd")}if(dr.m)dr.n.scrollLeft=dr.l-dx});
  document.addEventListener("pointerup",()=>{if(dr&&dr.m){dr.n.__nc=Date.now();dr.n.classList.remove("snd")}dr=null});
  document.addEventListener("click",e=>{const n=e.target.closest&&e.target.closest(".secnav");if(n&&n.__nc&&Date.now()-n.__nc<350){e.stopPropagation();e.preventDefault()}},true);
  /* construit avant l’affichage de l’écran : le contenu ne « saute » plus vers le bas */
  /* 5.38 : sommaire des sections calculé juste après l’affichage de l’onglet (l’écran s’affiche d’abord) */
  let bt=0;new MutationObserver(()=>{if(bt)return;bt=requestAnimationFrame(()=>setTimeout(()=>{bt=0;build()},0))}).observe(app,{childList:true,subtree:false});
  setTimeout(build,800);
})();
/* ---- Fiche : historique des versions (administrateur, lecture seule ; copie conservée par le serveur à chaque modification) ---- */
(function(){
  const NOMS={intitule:"Intitulé",direction:"Direction",service:"Service",annee:"Année",mois:"Mois",type:"Support",nb:"Unités",cote:"Cote",empl:"Emplacement",cat:"Catégorie",statut:"Statut",obs:"Observations",mots:"Mots-clés",gel:"Destruction suspendue",pv:"PV",detruitLe:"Détruit le",liste:"Liste de destruction"};
  const val=v=>v===undefined||v===null||v===""?"(vide)":typeof v==="object"?"(modifié)":String(v);
  document.addEventListener("toggle",async e=>{const d=e.target;if(!d.classList||!d.classList.contains("vh")||!d.open||d.dataset.ok)return;d.dataset.ok="1";
    const box=d.querySelector(".vhl"),sb=window.GEDSB&&window.GEDSB(),cur=(typeof docs!=="undefined"&&docs.find(x=>x.id===d.dataset.id))||{};
    try{const {data,error}=await sb.from("documents_historique").select("t,nom,op,ancien").eq("collection","docs").eq("doc_id",d.dataset.id).order("t",{ascending:false}).limit(20);if(error)throw error;
      if(!data.length){box.textContent="Aucune modification enregistrée depuis la mise en place de l’historique (17/11/2026).";return}
      let apres=cur;const out=[];
      for(const v of data){const av=v.ancien||{},ch=[...new Set([...Object.keys(av),...Object.keys(apres)])].filter(k=>!/^(moves|t|id|_.*)$/.test(k)&&JSON.stringify(av[k])!==JSON.stringify(apres[k]));
        out.push(`<div class="vhi"><b>${esc(new Date(v.t).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}))}</b> · ${esc(v.nom||"–")}${v.op==="delete"?" · <span style=\"color:var(--er)\">suppression</span>":""}<br>${ch.length?ch.slice(0,8).map(k=>`${esc(NOMS[k]||k)} : <s>${esc(val(av[k]))}</s> → ${esc(val(apres[k]))}`).join("<br>"):"(aucun champ visible modifié)"}</div>`);apres=av}
      box.innerHTML=out.join("");
    }catch(x){box.textContent="Historique indisponible : "+(x&&x.message||x)}},true);
})();
/* ---- Inventaire : toucher une carte ouvre sa fiche ---- */
document.addEventListener("click",e=>{const c=e.target.closest&&e.target.closest("#lst .card,#lst tr.ir");if(!c||e.target.closest("button,a,input,select,textarea,label"))return;if(getSelection&&String(getSelection()).length)return;const f=c.querySelector('button[data-a="fiche"]');if(f)f.click()});
/* ---- 4.82 : menus déroulants, bouton « + » discret au défilement, actions rapides du compte ---- */
document.addEventListener("click",e=>{document.querySelectorAll("details.mnu[open]").forEach(d=>{if(!d.contains(e.target)||(e.target.closest&&e.target.closest(".mnul button")))d.open=false})},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll("details.mnu[open]").forEach(d=>d.open=false)});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-q]");if(!b)return;const q=b.dataset.q,t=document.getElementById(q);if(!t)return;if(q!=="thm"){const d=document.getElementById("dlg");if(d&&d.open)d.close()}t.click()});
document.getElementById("dlg")&&document.getElementById("dlg").addEventListener("close",()=>document.getElementById("dlg").classList.remove("lat"));
(function(){let y0=scrollY,t=0;addEventListener("scroll",()=>{if(t)return;t=requestAnimationFrame(()=>{t=0;const y=scrollY,dn=y>y0+6,up=y<y0-6;if(dn&&y>140)document.body.classList.add("fabh");else if(up||y<140)document.body.classList.remove("fabh");if(dn||up)y0=y})},{passive:true})})();

/* ---- 5.02 : le bouton « + » ne recouvre plus rien : il s’efface dès qu’un bouton, une pastille ou un champ se trouve dessous (les boutons « + Ajouter » et « + Nouvelle entrée » restent en haut de page) ---- */
(function(){const ZONE="button,a,input,select,textarea,summary,label,.b,.kpi,[data-a],[data-g],[role=button]";let t=0;
  function libre(){t=0;const fb=document.getElementById("fab"),B=document.body.classList;if(!fb)return;if(fb.style.visibility==="hidden"){B.remove("fabc");return}const cs=getComputedStyle(fb);
    if(cs.display==="none"||fb.style.visibility==="hidden"){B.remove("fabc");return}
    const w=fb.offsetWidth,h=fb.offsetHeight,W=document.documentElement.clientWidth,H=innerHeight,x0=W-(parseFloat(cs.right)||16)-w,y0=H-(parseFloat(cs.bottom)||18)-h,m=6;
    const pe=fb.style.pointerEvents;fb.style.pointerEvents="none";let gene=false;
    try{for(let i=0;i<4&&!gene;i++)for(let j=0;j<4&&!gene;j++){const el=document.elementFromPoint(x0-m+(w+2*m)*i/3,y0-m+(h+2*m)*j/3);
      if(el&&el.closest&&el.closest("#app")&&el.closest(ZONE))gene=true}}finally{fb.style.pointerEvents=pe}
    /* effacé tout de suite ; réaffiché seulement quand la place reste libre (pas de clignotement en défilant) */
    if(gene){clearTimeout(libre.r);libre.r=0;B.add("fabc")}else if(B.contains("fabc")){if(libre.ok)B.remove("fabc");else if(!libre.r)libre.r=setTimeout(()=>{libre.r=0;requestAnimationFrame(()=>{libre.ok=1;libre()})},700)}libre.ok=0}
  let t2=0;/* 5.38 : vérifié juste après l’affichage, pas avant */const apres=()=>setTimeout(libre,160);const plus=()=>{if(!t)t=apres();clearTimeout(t2);t2=setTimeout(()=>{if(!t)t=apres()},400)};window.fabLibre=plus;
  addEventListener("scroll",plus,{passive:true});addEventListener("resize",plus);
  const app=document.getElementById("app");if(app&&window.MutationObserver)new MutationObserver(()=>{const fb=document.getElementById("fab");if(fb&&fb.style.visibility!=="hidden")plus()}).observe(app,{childList:true,subtree:true});plus()})();

}catch(e){setTimeout(()=>{throw e})}
/* ---- 5.43 – Double appui : le même bouton touché deux fois en moins de 0,45 s n’agit qu’une fois, seulement s’il enregistre, envoie ou produit un document (pages, filtres, zoom et « + ligne » restent libres) ---- */
(function(){let k0="",t0=0;
  addEventListener("click",e=>{if(!e.isTrusted||!e.target.closest)return;const b=e.target.closest("button");if(!b||b.matches("[aria-pressed],[aria-expanded],[aria-selected],[data-pgk],[data-a=ligadd],[data-a=dpadd]")||b.closest("nav,.secnav")||!(b.matches("[type=submit]")||/^\W*(pdf|excel|csv|rapport|imprimer|t[ée]l[ée]charger|exporter|enregistrer|envoyer|transmettre|cr[ée]er|valider|confirmer|accepter|approuver|refuser|annuler|supprimer|relancer|prolonger|demander|publier|d[ée]poser|importer|ajouter|marquer|clore|cl[ôo]turer|rendre|retour(ner)?\b|r[ée]tablir|restaurer|diffuser|tester|lancer|g[ée]n[ée]rer|num[ée]roter|r[ée]pondre|signaler|appliquer|transf[ée]rer|proposer|autoriser|accorder|d[ée]livrer|bon d|partager|joindre|entrer|oui)/i.test(b.textContent)))return;
    const t=performance.now(),k=JSON.stringify(b.dataset)+"|"+b.id+"|"+b.textContent.trim();if(k.length>6&&k===k0&&t-t0<450){e.stopImmediatePropagation();e.preventDefault();return}k0=k;t0=t},true)})();
/* ---- 5.45 – Choix exclusifs (types de rapport, Échanges de la GED, Suggestions) : flèches, Début et Fin, comme de vrais boutons radio (ARIA, W3C) ---- */
document.addEventListener("keydown",e=>{const b=e.target;if(e.ctrlKey||e.altKey||e.metaKey||!b.matches||!b.matches("[role=radio],[role=tab]"))return;const g=b.closest("[role=radiogroup],[role=tablist]");if(!g)return;
  const L=[...g.querySelectorAll("[role=radio],[role=tab]")].filter(x=>!x.disabled&&x.offsetWidth),i=L.indexOf(b),n=L.length;let j=-1;
  if(e.key==="ArrowRight"||e.key==="ArrowDown")j=(i+1)%n;else if(e.key==="ArrowLeft"||e.key==="ArrowUp")j=(i-1+n)%n;else if(e.key==="Home")j=0;else if(e.key==="End")j=n-1;
  if(j<0||i<0)return;e.preventDefault();if(j===i)return;L[j].focus();L[j].click()});
