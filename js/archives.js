/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   Conservation, rapports, ISAD(G), fiches et QR, copies scannées, contrôles, sauvegardes – fichier issu du découpage de index.html (4.93). Ne pas modifier sans relancer tests/csp.js. */
/* ---- ancien script intégré n°7 (2/4) ---- */
/* ---- Calendrier de conservation, demandes, destruction ---- */
const CAL=[["RC1","Reçus de caisse clients (toutes catégories)",10,"D"],["RC2","Rapports de collecte et de traitement des reçus",5,"D"],
["ADM1","Courriers entrants et sortants",5,"D"],["ADM2","PV de réunion interne",10,"V"],["ADM3","Notes de service internes",3,"D"],["ADM4","Rapports intermédiaires",3,"D"],["ADM5","Rapports annuels d’activité",10,"V"],["ADM6","Brochures, supports médias, publications",5,"T"],
["RH1","Dossier individuel du personnel",10,"P"],["RH2","Registres du personnel",30,"V"],["RH3","Dossiers de recrutement (non retenus)",5,"D"],["RH4","Dossiers de congés, absences",5,"D"],["RH5","Bulletins de paie",10,"D"],["RH6","Dossiers disciplinaires",10,"D"],["RH7","Déclarations fiscales et sociales (ITS, CNSS)",10,"D"],
["F1","Factures fournisseurs et pièces comptables",10,"D"],["F2","Bilans, comptes de résultat, états financiers",10,"V"],["F3","Journaux comptables, grands livres",10,"D"],["F4","Bons de commande, pièces d’achat",5,"D"],["F5","Quittances, reçus de paiement internes",5,"D"],["F6","TDR de collecte et documents budgétaires",5,"D"],
["J1","Contrats et conventions (IRBP, TP, baux)",10,"V"],["J2","Conventions partenaires et accords commerciaux",10,"V"],["J3","Dossiers de contentieux et recouvrement",10,"D"],["J4","PV de caisse, demandes d’explication, décharges",5,"D"],["J5","Documents à valeur probante",10,"V"],
["M1","Factures et reçus MyNITA, NIGELEC, NDE",10,"D"],["M2","Contrats de partenariat, plateformes monétiques",10,"V"],["M3","Rapports de transaction et journaux électroniques",10,"D"],
["A1","Archivage : bordereaux, PV de destruction, plan de classement",0,"C"],["A2","Archivage : fiches de prêt, de sortie et de réservation",3,"D"],["A3","Archivage : registres, autorisations de consultation, rapports mensuels et de classement",5,"D"],["A4","Archivage : rapports d’activité annuels",10,"V"]];
const SORT={D:"Destruction",V:"Versement aux archives historiques",C:"Conservation définitive",T:"Tri / sélection",P:"Destruction partielle à évaluer"};
const AP=["Chef de service producteur","Directeur du service producteur","Directeur AJ/RH","Directeur Normes et Conformité","DGA (documents sensibles)"];
const cal=id=>CAL.find(c=>c[0]===id);
const fin=d=>{const c=cal(d.cat);return c&&c[2]&&d.annee?d.annee+c[2]:null};
const echu=d=>{const c=cal(d.cat),f=fin(d);return !!(c&&f&&c[3]==="D"&&new Date().getFullYear()>f&&!d.gel&&!d.liste&&d.statut==="disponible")};
const bientot=d=>{const c=cal(d.cat),f=fin(d);if(!(c&&f&&c[3]==="D"&&!d.gel&&!d.liste&&d.statut==="disponible"))return false;const e=new Date(f+1,0,1)-Date.now();return e>0&&e<=183*864e5};
const sfd=d=>{const c=cal(d.cat),f=fin(d);return !!(c&&f&&["V","T","P"].includes(c[3])&&new Date().getFullYear()>f&&!d.gel&&d.statut==="disponible")};
const echAn=d=>{const c=cal(d.cat),f=fin(d);return !!(c&&f&&c[3]==="D"&&f===new Date().getFullYear()&&!d.gel&&!d.liste&&d.statut==="disponible")};
function calHTML(){
  const y=new Date().getFullYear(),j=Math.max(0,Math.ceil((new Date(y+1,0,1)-Date.now())/864e5)),by={};
  docs.forEach(d=>{if(d.statut!=="disponible"||d.gel)return;const c=cal(d.cat),f=fin(d);if(!c||!f||f<y||f>y+5)return;(by[f]=by[f]||{D:0,A:0})[c[3]==="D"?"D":"A"]++});
  const ys=[0,1,2,3,4,5].map(i=>y+i),mx=Math.max(1,...ys.map(k=>by[k]?by[k].D+by[k].A:0));
  return `<div class="card"><div class="top"><b>Calendrier de conservation</b><span class="mu">prochaine échéance : 1er janvier ${y+1} (dans ${j} jour${j>1?"s":""})</span></div>
  <div class="mu" style="margin:4px 0 8px">Entrées qui arriveront au terme de leur durée de conservation. Les responsables des services concernés sont prévenus 90 puis 30 jours avant l’échéance ; le Service Archivage reçoit un point chaque lundi.</div>
  ${ys.map(k=>{const o=by[k]||{D:0,A:0},t=o.D+o.A;return `<div class="calr"><span>1er janvier ${k+1}</span><span class="mu">${t?t+accNb(t," entrée(s)")+(o.D?" · "+o.D+" à éliminer":"")+(o.A?" · "+o.A+" sort final à décider":""):"aucune entrée"}</span></div><div class="bar"><i style="width:${t/mx*100}%"></i></div>`}).join("")}</div>`;
}
async function mkList(el){
  if(!el.length)return;const p0=el[0];
  /* 4.96 : liste et marquage des entrées enregistrés ensemble (tout ou rien) ; numéro repris si un autre poste l’a pris entre-temps */
  for(let essai=0;;essai++){
    const num=await freeNum("destructions","PV",destr);
    const ops=[{k:"i",p:"destructions/"+hid(num),o:{num,statut:"a_valider",motif:"Expiration de la durée de conservation (calendrier, Annexe 21)",sensible:false,ap:{},par:P.id||"x",creeLe:today(),direction:p0.direction,srv:[...new Set(el.map(d=>d.service))],items:el.map(d=>({id:d.id,label:`${d.intitule} (${d.service}, ${d.annee})`,nb:d.nb,fin:fin(d)}))}},
      ...el.map(d=>({k:"u",p:"docs/"+d.id,o:{liste:num}}))];
    try{await db.lot(ops)}catch(e){if(essai<2&&/duplicate|23505|unique/i.test((e&&(e.message||e.code))||""))continue;throw e}
    jr("Liste de destruction créée",num+" · "+el.length+accNb(el.length," entrée(s)"));return num;
  }
}
function prepEl(){
  const G={};docs.filter(echu).forEach(d=>{const k=d.direction+"\u0001"+d.service;(G[k]=G[k]||[]).push(d)});
  const ks=Object.keys(G).sort((a,b)=>G[b].length-G[a].length),nl=k=>Math.ceil(G[k].length/150);
  if(!ks.length)return toast("Aucune entrée arrivée à échéance.");
  $("#dlg").innerHTML=`<h2>Préparer les listes d’élimination</h2><p class="mu">Une liste par service (150 entrées au plus par liste). Chaque liste suit ensuite le circuit de validation : chef de service, directeur, Directeur AJ/RH, Directeur Normes et Conformité, et DGA si elle est sensible. Aucune destruction n’est possible sans tous les visas.</p>
  <div class="row"><button class="sm" type="button" data-a="pelall">Tout cocher</button><button class="sm" type="button" data-a="pelnone">Tout décocher</button></div>
  ${ks.map((k,i)=>{const [d,sv]=k.split("\u0001");return `<label class="pel"><input type="checkbox" class="pelx" data-k="${i}" checked><span><b>${esc(sv||"Service non précisé")}</b> <span class="mu">· ${esc(d)}</span><br><span class="mu">${G[k].length} entrée${pls(G[k].length)}${nl(k)>1?" · "+nl(k)+" listes":""}</span></span></label>`}).join("")}
  <div class="acts"><button class="pri w" data-a="pelgo">Créer les listes</button><button data-a="close">Annuler</button></div>`;
  window.__PEL={G,ks};$("#dlg").showModal();
}
async function pelGo(){
  const Z=window.__PEL;if(!Z)return;const sel=[...$("#dlg").querySelectorAll(".pelx:checked")].map(x=>Z.ks[+x.dataset.k]);
  if(!sel.length)return toast("Cochez au moins un service.");
  const b=$('#dlg [data-a="pelgo"]');if(b)b.disabled=true;let n=0,e0=0;
  for(const k of sel){const L=Z.G[k].map(d=>docs.find(x=>x.id===d.id)).filter(d=>d&&echu(d));for(let i=0;i<L.length;i+=150){if(b)b.textContent="Création de la liste "+(n+1)+"…";try{await mkList(L.slice(i,i+150));n++}catch(e){e0++}}}
  if($("#dlg").open)$("#dlg").close();window.__PEL=null;
  toast(n+accNb(n," liste(s) d’élimination créée(s)")+(e0?", "+e0+accNb(e0," échec(s)"):"")+" : elles attendent maintenant les visas.");
}
const aeval=d=>{const c=cal(d.cat),f=fin(d);return !!(c&&f&&(c[3]==="P"||c[3]==="T")&&new Date().getFullYear()>f&&!d.gel&&d.statut==="disponible")};
const cb=d=>(d.ctl==="absent"?'<span class="b er">Introuvable</span> ':d.ctl==="degrade"?'<span class="b wa">Dégradé</span> ':"")+cb0(d);
function cb0(d){const c=cal(d.cat);if(d.statut==="detruit")return `<span class="b er">Détruit · ${esc(d.pv)}</span>`;if(!c)return '<span class="b wa">Catégorie à définir</span>';if(d.gel)return '<span class="b er">Destruction suspendue</span>';const f=fin(d);return `<span class="b ${echu(d)||aeval(d)?"er":""}">${echu(d)?"À éliminer":aeval(d)?"À évaluer · "+f:(f?"Échéance "+f+" · ":"")+SORT[c[3]]}</span>`}
function applyRole(){const m=membres.find(x=>x.uid===P.id);P.fn=m?m.fonction:(P.sb?P.fn:"");P.arch=P.admin||P.owner||(P.write&&(!membres.length||["Archiviste","Administrateur"].includes(P.fn)));P.val=P.admin||P.owner||["Responsable de service","Administrateur"].includes(P.fn);document.body.classList.toggle("ro",!P.arch);document.body.classList.toggle("nw",!P.write);
  P.stf=!!(P.admin||P.owner||["Archiviste","Responsable de service","Observateur"].includes(P.fn));P.dem=!P.stf&&P.fn==="Demandeur";P.lect=!P.stf&&!P.dem&&P.sb;
  if(P.sb&&typeof clLoad==="function")clLoad();
  const B=document.body.classList;P.obs=P.fn==="Observateur";B.toggle("r-obs",P.obs);B.toggle("stf",P.stf);B.toggle("r-dem",P.dem);B.toggle("r-lect",P.lect);
  const ok={recus:!!(P.arch||P.obs),lettres:!!(P.arch||P.obs),pret:!P.lect,cons:P.stf,rap:P.stf,vers:!P.dem&&!P.lect,team:!!(P.admin||P.owner),ia:!!(P.admin||P.owner),adm:!!(P.admin||P.owner)};if(ok[tab]===false)tab="dash";{const rb=document.getElementById("nrcu");if(rb)rb.style.display=ok.recus?"":"none"}{const lb=document.getElementById("nlet");if(lb)lb.style.display=ok.lettres?"":"none"}
  const nb=document.querySelector('nav button[data-v="pret"]');if(nb){const l=P.dem?"Mes demandes":"Prêts",c=P.dem?"Demandes":l;if(nb.dataset.l!==l){nb.dataset.l=l;nb.dataset.s=c;nb._h=""}}
  PH.pret=P.dem?["Mes demandes","Vos demandes de consultation et de reproduction, et leur suivi."]:["Prêts et consultations","Sorties, retours et demandes de consultation."]}
const FER=new Set(["01-01","04-24","05-01","08-03","12-18","12-25"]);
const addWork=(s,n)=>{const d=new Date(s+"T12:00:00");if(isNaN(d))return "";let g=0;while(n>0&&g++<60){d.setDate(d.getDate()+1);if(d.getDay()%6&&!FER.has(ymd(d).slice(5)))n--}return ymd(d)};
const DST={a_valider:"À valider",validee:"Validée",refusee:"Refusée",traitee:"Traitée (sortie enregistrée)",annulee:"Annulée"};

const demCirc=x=>x.circuit||"service";
const DATT={service:"le responsable du service (chef de service ou directeur)",direction:"le directeur de la direction",exception:"le Service Archivage (validation exceptionnelle)",admin:"le responsable du service ou un autre administrateur"};
function demCanVal(x){if(!x||x.statut!=="a_valider"||!P.val||x.par===P.id)return false;if(P.admin||P.owner)return true;const c=demCirc(x),m=membres.find(y=>y.uid===P.id)||{};if(c==="direction")return !m.perimSrv;if(c==="exception")return !m.perimSrv&&m.perimDir==="Direction Générale";if(c==="admin")return true;return true}
const demExcReq=x=>(P.admin||P.owner)&&demCirc(x)!=="admin";
const demExcTag=x=>x.exception?`<span class="b wa" title="${esc(x.motifException||"")}">Validée par exception</span>`:"";
const demCanCancel=x=>(x.statut==='a_valider'&&(P.val||P.arch||x.par===P.id))||(x.statut==='validee'&&(P.val||P.arch));
function demCard(x){
  const lt=x.statut==="validee"&&(a=>!!a&&a<today())(addWork(x.valLe,1));
  return `<div class="card ${lt?"late":""}"><div class="top"><b>${dItems(x).length>1?dItems(x).length+" documents demandés":esc(x.docLabel)}</b><span class="b ${x.statut==="refusee"||x.statut==="annulee"?"er":x.statut==="validee"||x.statut==="traitee"?"ok":"wa"}">${DST[x.statut]||esc(x.statut)}</span></div>
  <div class="mu">${x.mode==="Copie scannée"?"Reproduction (copie scannée)":esc(x.mode)} · souhaitée le ${fmt(x.sou)}</div><div class="mu">Demandeur : ${x.nom?`<b>${esc(x.nom)}</b>`:`<span data-uid="${esc(x.par)}"></span>`} · ${esc(x.srv)}${x.poste&&x.poste!=="—"?" · "+esc(x.poste):""}</div><div class="mu">${x.mode==="Copie scannée"?"Pièce voulue":"Objet"} : ${esc(x.objet)}${x.grpN>1?` <span class="b">pièce ${+x.grpI||"?"} / ${+x.grpN}</span>`:""}</div>${x.motif?`<div class="mu">Motif : ${esc(x.motif)}</div>`:""}${dItems(x).length>1?`<div class="mu">${dItems(x).map(i=>esc(i.label)).join(" ; ")}</div>`:""}
  ${x.statut==="a_valider"?`<div class="mu">Validation attendue : <b>${DATT[demCirc(x)]||DATT.service}</b></div>`:""}${x.exception?`<div class="mu">${demExcTag(x)} Motif de l’exception : ${esc(x.motifException||"–")}</div>`:""}${x.statut==="validee"?`<div class="mu">Validée le ${fmt(x.valLe)} · à traiter avant le ${fmt(addWork(x.valLe,1))} (24 h ouvrables)</div>`:""}${x.statut==="refusee"&&(x.motifRefus||(x.mode!=="Copie scannée"&&x.motif))?`<div class="mu">Motif du refus : ${esc(x.motifRefus||x.motif)}</div>`:""}
  <div class="acts">${demCanVal(x)?`<button class="sm pri" data-a="dval" data-v="${esc(x.id)}">${demExcReq(x)?"Valider par exception":"Valider"}</button><button class="sm" data-a="dref" data-v="${esc(x.id)}">Refuser</button>`:""}${x.statut==="validee"?`<button class="sm pri w" data-a="dtr" data-v="${esc(x.id)}">${x.mode==="Copie scannée"?"Traiter : délivrer la reproduction":"Traiter : enregistrer la sortie"}</button>`:""}${x.mode==="Copie scannée"&&x.statut==="traitee"?mcLigne(x):""}<button class="sm" data-a="ddet" data-v="${esc(x.id)}">Détails / PDF</button>${demCanCancel(x)?`<button class="sm" data-a="dcan" data-v="${esc(x.id)}">Annuler la demande</button>`:""}</div></div>`;
}
const demOf=p=>demandes.find(x=>x.id===p.demId)||demandes.filter(x=>x.docId===p.docId&&x.statut==="traitee"&&(!p.sortie||(x.valLe||"")<=p.sortie)).sort((a,b)=>(b.valLe||"").localeCompare(a.valLe||""))[0];
const prOf=x=>prets.find(p=>p.demId===x.id)||(x.statut==="traitee"?prets.filter(p=>p.docId===x.docId&&!p.demId&&(p.sortie||"")>=(x.valLe||"")).sort((a,b)=>(a.sortie||"").localeCompare(b.sortie||""))[0]:null);
async function demNames(x){const ids=[x.par,x.valPar,x.annulePar].filter(Boolean),nm={};try{const ps=await user.profiles(ids);ids.forEach(i=>nm[i]=(ps[i]&&ps[i].name)||"")}catch(e){}return nm}
async function demDetail(id){
  const x=demandes.find(y=>y.id===id);if(!x)return;const d=docs.find(z=>z.id===x.docId)||{},nm=await demNames(x),pr=prOf(x),its=dItems(x),prs=prets.filter(p=>p.demId===x.id);
  const r=(k,v)=>v?`<tr><td class="mu" style="padding:3px 8px 3px 0;vertical-align:top;white-space:nowrap">${k}</td><td>${v}</td></tr>`:"";
  $("#dlg").innerHTML=`<h2>Détails de la demande</h2><span class="b ${x.statut==="refusee"||x.statut==="annulee"?"er":x.statut==="validee"||x.statut==="traitee"?"ok":"wa"}">${esc(DST[x.statut]||x.statut)}</span>
  <table style="margin-top:8px;width:100%">${its.length>1?r("Documents ("+its.length+")",`<ol style="margin:0;padding-left:18px">${its.map(i=>{const dd=docs.find(z=>z.id===i.id)||{};return `<li>${esc(dd.intitule||i.label)} <span class="mu">${esc([dd.type,dd.annee,dd.service].filter(Boolean).join(" · "))}${dd.empl?" · "+esc(dd.empl):""}</span></li>`}).join("")}</ol>`):r("Document",esc(d.intitule||x.docLabel))+r("Cote / type",esc([d.cote,d.type,d.annee].filter(Boolean).join(" · ")))+r("Provenance",esc([d.direction,d.service].filter(Boolean).join(" › ")))+r("Emplacement",esc(d.empl||""))}
  ${r("Demandeur",esc(x.nom||nm[x.par]||"–"))}${r("Service",esc(x.srv))}${r("Poste",esc(x.poste||""))}${x.nom&&nm[x.par]?r("Saisie par",esc(nm[x.par])):""}${r("Modalité",esc(x.mode))}${r("Objet",esc(x.objet))}${r("Date souhaitée",fmt(x.sou))}${r("Demande créée le",fmt(x.creeLe))}
  ${x.statut==="a_valider"?r("Validation attendue",esc(DATT[demCirc(x)]||DATT.service)):""}${x.valLe?r("Validée",fmt(x.valLe)+(nm[x.valPar]?" par "+esc(nm[x.valPar]):"")+(x.exception?" – validation exceptionnelle":"")):""}${x.exception?r("Motif de l’exception",esc(x.motifException||"–")):""}${x.motif&&x.mode==="Copie scannée"?r("Motif de la demande",esc(x.motif)):""}${(x.motifRefus||(x.mode!=="Copie scannée"&&x.motif))?r("Motif du refus",esc(x.motifRefus||x.motif)):""}${x.statut==="annulee"?r("Annulée",fmt(x.annuleLe)+(nm[x.annulePar]?" par "+esc(nm[x.annulePar]):"")):""}
  ${pr?r("Sortie",(pr.ref?esc(pr.ref)+" · ":"")+(prs.length>1?prs.length+" documents · ":"")+fmt(pr.sortie)+" · retour prévu "+(pr.prevu?fmt(pr.prevu):"non précisé")+" · "+(pr.statut==="rendu"?"rendu le "+fmt(pr.retour):pr.statut==="annule"?"annulée":"en cours")):""}</table>
  <div class="acts"><button class="pri" data-a="dpdf" data-v="${esc(x.id)}">PDF / e-mail</button>${demCanCancel(x)?`<button data-a="dcan" data-v="${esc(x.id)}">Annuler la demande</button>`:""}${prs.some(q=>q.statut==="en_cours")&&P.arch?`<button data-a="dcs" data-v="${esc(x.id)}">Annuler la demande et la sortie</button>`:""}<button data-a="close">Fermer</button></div>`;
  const L2=$("#dlg");if(!L2.open)L2.showModal();
}
async function demPdf(id){
  const x=demandes.find(y=>y.id===id);if(!x)return;const nm=await demNames(x),pr=prOf(x),ref="DC-"+(x.creeLe||"").replace(/-/g,"")+"-"+String(x.id).slice(0,4).toUpperCase();
  const items=dItems(x).map(i=>{const d=docs.find(z=>z.id===i.id)||{};return {titre:d.intitule||i.label,type:d.type||"",annee:d.annee||"",cote:d.cote||"",loc:(d.direction||"")+(d.service?" > "+d.service:""),etat:DST[x.statut]||""}});
  const meta=[["Demandeur",x.nom||nm[x.par]||"–"],["Service",x.srv],...(x.poste?[["Poste",x.poste]]:[]),["Modalité",x.mode],["Date souhaitée",fmtR(x.sou)],["Demande créée le",fmtR(x.creeLe)],["Statut",DST[x.statut]||x.statut]];
  if(x.valLe)meta.push(["Validée le",fmtR(x.valLe)+(nm[x.valPar]?" par "+nm[x.valPar]:"")+(x.exception?" (validation exceptionnelle)":"")]);if(x.exception)meta.push(["Motif de l’exception",x.motifException||"–"]);
  if(pr)meta.push(["Sortie",fmtR(pr.sortie)+" · retour prévu "+(pr.prevu?fmtR(pr.prevu):"non précisé")+" · "+(pr.statut==="rendu"?"rendu le "+fmtR(pr.retour):pr.statut==="annule"?"annulée":"en cours")]);
  if(x.statut==="annulee")meta.push(["Annulée le",fmtR(x.annuleLe)+(nm[x.annulePar]?" par "+nm[x.annulePar]:"")]);
  const blob=await pdfAuth({titre:"FICHE DE DEMANDE DE CONSULTATION",ref,logo:pdfLogo(),types:TYPES,items,simple:true,recapType:"",meta,obs:"Objet : "+(x.objet||"–")+(x.motif&&x.mode==="Copie scannée"?" · Motif : "+x.motif:"")+((x.motifRefus||(x.mode!=="Copie scannée"&&x.motif))?" · Motif du refus : "+(x.motifRefus||x.motif):""),sign:["Le demandeur\n"+(nm[x.par]||""),"Validation (chef de service / directeur)\n"+(nm[x.valPar]||""),"Archiviste"]});
  pdfDialog("Demande "+ref,"demande-"+ref+".pdf",blob,"Fiche de demande "+ref+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver la fiche de la demande de consultation ${ref} (${items.length>1?items.length+" documents":items[0].titre}), demandeur : ${nm[x.par]||"–"} (${x.srv}).\nStatut : ${DST[x.statut]||x.statut}.\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
async function demCancel(id){
  const x=demandes.find(y=>y.id===id);if(!x||!demCanCancel(x))return;
  if(!await ask("Annuler cette demande de consultation ?","Annuler la demande"))return;
  try{await db.doc("demandes/"+id).update({statut:"annulee",annuleLe:today(),annulePar:P.id||""});jr("Demande annulée",x.docLabel);const L2=$("#dlg");if(L2.open)L2.close()}catch(e){fail(e)}
}
async function cancelPret(id){
  const p=prets.find(x=>x.id===id);if(!p||p.statut!=="en_cours")return;const dm=demOf(p);
  if(!await ask("Annuler cette sortie ? Le document redevient disponible"+(dm?" et la demande associée est annulée":"")+".","Annuler la sortie"))return;
  try{
    const ops=[{k:"u",p:"prets/"+id,o:{statut:"annule",annuleLe:today(),annulePar:P.id||""}},{k:"u",p:"docs/"+p.docId,o:{statut:"disponible"}}];
    if(dm&&dm.statut==="traitee"&&!prets.some(q=>q.demId===dm.id&&q.id!==id&&q.statut!=="annule"))ops.push({k:"u",p:"demandes/"+dm.id,o:{statut:"annulee",annuleLe:today(),annulePar:P.id||""}});
    await db.lot(ops);   /* 4.96 : les trois écritures ensemble (tout ou rien) */
    jr("Sortie annulée",(p.ref||"")+" · "+(p.titre||p.docLabel));const L2=$("#dlg");if(L2.open)L2.close()
  }catch(e){fail(e)}
}
const MOISL=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
function actRange(per,ref){
  const d=new Date(ref+"T12:00:00");let a,b,lab,code;
  if(per==="jour"){a=b=ref;lab="Jour : "+fmtR(ref);code="J-"+ref.replace(/-/g,"")}
  else if(per==="semaine"){const w=(d.getDay()+6)%7,x=new Date(d);x.setDate(d.getDate()-w);const y2=new Date(x);y2.setDate(x.getDate()+6);a=ymd(x);b=ymd(y2);lab="Semaine du "+fmtR(a)+" au "+fmtR(b);code="S-"+a.replace(/-/g,"")}
  else if(per==="mois"){a=ref.slice(0,8)+"01";const e=new Date(d.getFullYear(),d.getMonth()+1,0);b=ymd(e);lab="Mois de "+MOISL[d.getMonth()]+" "+d.getFullYear();code="M-"+ref.slice(0,7).replace("-","")}
  else{a=d.getFullYear()+"-01-01";b=d.getFullYear()+"-12-31";lab="Année "+d.getFullYear();code="A-"+d.getFullYear()}
  return {a,b,lab,code};
}
async function actRapport(){
  const per=$("#ra_per").value,ref=$("#ra_date").value||today(),r=actRange(per,ref);
  const L=journal.filter(j=>{if(!j.t)return false;const d=ymd(new Date(j.t));return d>=r.a&&d<=r.b}).sort((x,y)=>(x.t||"").localeCompare(y.t||""));
  const cnt=f=>{const c={};L.forEach(j=>{const k=f(j)||"?";c[k]=(c[k]||0)+1});return Object.entries(c).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0],"fr")).map(([k,n])=>[k,String(n)])};
  const hm=t=>{const d=new Date(t);return fmtR(ymd(d))+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
  const ref2="RA-"+r.code;
  const blob=await pdfAuth({titre:"RAPPORT D’ACTIVITÉ ET DE MODIFICATIONS",ref:ref2,logo:pdfLogo(),types:TYPES,items:[],recapType:"",
    meta:[["Période",r.lab],["Du / au",fmtR(r.a)+" au "+fmtR(r.b)],["Nombre d’actions",String(L.length)],["Établi par",P.name||"–"]],
    sections:[
      {titre:"Synthèse par utilisateur",cols:[{w:380},{w:135.28,al:"r"}],head:["Utilisateur","Actions"],rows:cnt(j=>j.nom)},
      {titre:"Synthèse par type d’action",cols:[{w:380},{w:135.28,al:"r"}],head:["Action","Nombre"],rows:cnt(j=>j.act)},
      {titre:"Détail chronologique",cols:[{w:78},{w:100},{w:120},{w:217.28}],head:["Date / heure","Utilisateur","Action","Détail"],rows:L.map(j=>[hm(j.t),j.nom||"?",j.act||"",j.label||""])}],
    sign:["Chef du Service Archivage","Direction (visa)"]});
  pdfDialog("Rapport d’activité ("+r.lab+")","rapport-activite-"+r.code+".pdf",blob,"Rapport d’activité – "+r.lab+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver le rapport d’activité et de modifications du Service Archivage : ${r.lab} (${L.length} action${pls(L.length)}).\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
function demSec(){
  const all=(P.arch||P.val)?demandes:demandes.filter(x=>x.par===P.id);
  const o=all.filter(x=>x.statut==="a_valider"||x.statut==="validee"||(x.statut==="refusee"&&x.par===P.id)).sort((a,b)=>a.creeLe<b.creeLe?1:-1);
  const oi=new Set(o.map(x=>x.id)),hi=all.filter(x=>!oi.has(x.id)&&["traitee","annulee","refusee"].includes(x.statut)).sort((a,b)=>(a.creeLe||"")<(b.creeLe||"")?1:-1);
  return `<h2>Demandes de consultation et de reproduction (${o.length})</h2>${o.map(demCard).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune demande en attente.</div></div></div>'}${hi.length?`<details style="margin:8px 0"><summary class="mu" style="cursor:pointer">Historique des demandes (${hi.length})</summary>${hi.map(demCard).join("")}</details>`:""}`;
}
let DS=new Map();
const dItems=x=>x.items&&x.items.length?x.items:[{id:x.docId,label:x.docLabel}];
function dsSel(){const n=DS.size;$("#f_dsel").innerHTML=n?`<b>${n} document${pls(n)} sélectionné${pls(n)}</b> : ${[...DS.values()].map(esc).join(" ; ")}`:"Aucun document sélectionné pour l’instant.";}
function dsSrv(){const dr=$("#f_ddir").value,sv=[...new Set(docs.filter(d=>d.statut==="disponible"&&(!dr||d.direction===dr)).map(d=>d.service).filter(Boolean))].sort(ocmp);$("#f_dsrv").innerHTML='<option value="">Tous les services</option>'+sv.map(x=>`<option>${esc(x)}</option>`).join("")}
function fillDocs(){
  const ws=norm($("#f_dq").value).split(" ").filter(Boolean),dr=$("#f_ddir").value,sv=$("#f_dsrv").value,an=$("#f_dan").value;
  const all=dispSorted().filter(d=>(!dr||d.direction===dr)&&(!sv||d.service===sv)&&(!an||String(d.annee)===an)&&(!ws.length||(t=>ws.every(w=>t.includes(w)))(srchKey(d))));
  const r=all.slice(0,60);
  $("#f_dl").innerHTML=r.map(d=>`<label style="display:flex;gap:8px;align-items:flex-start;padding:7px 6px;border-bottom:1px solid var(--bd);cursor:pointer"><input type="checkbox" data-dd="${esc(d.id)}" ${DS.has(d.id)?"checked":""} style="width:auto;margin-top:3px"><span><b>${esc(d.intitule)}</b><br><span class="mu">${esc(d.annee)} · ${esc(d.type)} · ${esc(d.service)}</span></span></label>`).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun document disponible ne correspond.</div></div></div>';
  const rc=$("#f_drc");if(rc){const q=$("#f_dq").value.trim(),ok=window.PLATFORM_SB&&!P.lect&&!P.obs;
    rc.innerHTML=!ok?"":!all.length&&q?`<div class="card" style="margin-top:6px;border-color:var(--wa)"><b>Vous ne trouvez pas ce document ?</b><div class="mu" style="margin:2px 0 6px">Il est peut-être classé sous un autre intitulé, dans la GED, ou détenu par un autre service. Publiez une recherche : vos collègues et le Service Archivage vous aideront à le localiser.</div><button class="sm pri" data-a="rcdepuis">Publier une recherche « ${esc(q.slice(0,60))} »</button></div>`
      :`<div class="mu" style="margin-top:6px;font-size:13px">Vous ne trouvez pas le document ? <button class="sm" data-a="rcdepuis">Publier une recherche</button></div>`}
  $("#f_dn").textContent=all.length>60?`${all.length} résultats, 60 affichés : précisez l’intitulé ou filtrez par direction, service et année.`:`${all.length} document${pls(all.length)} disponible${pls(all.length)}.`;
}
function openDem(preMode){
  DS=new Map();const dirs=[...new Set(docs.filter(d=>d.statut==="disponible").map(d=>d.direction).filter(Boolean))].sort(ocmp);
  $("#dlg").innerHTML=`<h2>${preMode==="Prêt interne"?"Demande de prêt":"Demande de consultation"}</h2><label for="f_dq">Rechercher un document (intitulé)</label><input id="f_dq" placeholder="Écrivez l’intitulé du document…" autocomplete="off">
  <div class="flt3"><select id="f_ddir" aria-label="Direction"><option value="">Toutes les directions</option>${dirs.map(x=>`<option>${esc(x)}</option>`).join("")}</select><select id="f_dsrv" aria-label="Service"><option value="">Tous les services</option></select><select id="f_dan" aria-label="Année"><option value="">Toutes les années</option>${[...new Set(docs.filter(d=>d.statut==="disponible"&&d.annee).map(d=>String(d.annee)))].sort().map(x=>`<option>${esc(x)}</option>`).join("")}</select></div>
  <div class="mu" id="f_dn" style="margin:4px 0"></div><div id="f_dl" style="max-height:230px;overflow:auto;border:1px solid var(--bd);border-radius:10px"></div><div id="f_drc"></div>
  <div class="mu" id="f_dsel" style="margin:6px 0 2px"></div>
  <div id="dm_moi"><div class="mu">Chargement de votre compte…</div></div><label for="f_mode">Modalité souhaitée</label><select id="f_mode">${[...MODES,"Copie scannée"].map(m=>`<option value="${m}"${m===preMode?" selected":""}>${m==="Copie scannée"?"Reproduction (copie scannée)":m}</option>`).join("")}</select>
  ${inp("objet","Objet de la consultation (pour une reproduction : pièce voulue)")}${inp("sou","Date souhaitée",today(),'type="date"')}
  <div id="f_retwrap"${["Prêt interne","Remise au service"].includes(preMode)?"":" hidden"}>${inp("ret","Date de retour souhaitée (pour un prêt)",plus(7),'type="date"')}</div>
  <div class="mu">Vous pouvez cocher plusieurs documents dans une même demande. Votre chef de service ou directeur valide la demande, puis les archives la traitent sous 24 heures ouvrables.</div>
  <div class="acts"><button class="pri" data-a="savedem">Envoyer la demande</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();dsSrv();dsSel();requestAnimationFrame(()=>requestAnimationFrame(()=>{if($("#f_dl"))fillDocs()}));demMoi();
  const mm=$("#f_mode");if(mm)mm.addEventListener("change",()=>{const w=$("#f_retwrap");if(w)w.hidden=!["Prêt interne","Remise au service"].includes(mm.value)});
}
/* 5.16 : nom et service repris du compte connecté (le serveur les impose aussi) ; le Service Archivage peut saisir pour une autre personne */
async function demMoi(autre){const o=$("#dm_moi");if(!o)return;
  let m=null;if(!autre)try{const {data}=await gsb().from("members").select("nom,prenom,perim_dir,perim_srv").eq("user_id",P.id).maybeSingle();m=data}catch(e){}
  let poste="";try{poste=localStorage.getItem("nita_poste")||""}catch(e){}
  const nom=autre?"":((m&&((m.prenom||"")+" "+(m.nom||"")).trim())||P.name||""),srv=autre?"":((m&&(m.perim_srv||m.perim_dir))||""),ro=(v,t)=>v&&!autre?` value="${esc(v)}" readonly aria-readonly="true" title="${t}"`:"";
  if(!$("#dm_moi"))return;
  o.innerHTML=`<label for="f_nom">Nom et prénom du demandeur</label><input id="f_nom" autocomplete="name"${ro(nom,"Repris de votre compte")}>
    <label for="f_srv">Service du demandeur</label><input id="f_srv" list="dl_srv"${ro(srv,"Repris de votre compte")}>
    <label for="f_poste">Poste du demandeur</label><input id="f_poste" maxlength="120" value="${esc(autre?"":poste)}" placeholder="Ex. : comptable, chargé de clientèle…" autocomplete="organization-title">
    ${autre?'<div class="mu" style="font-size:12px">Demande saisie pour une autre personne : indiquez son nom, son service et son poste.</div>':`<div class="mu" style="font-size:12px">Nom et service repris de votre compte${P.arch?' · <button type="button" class="lnk" data-a="demautre">Saisir pour une autre personne</button>':" : demandez au Service Archivage de les corriger si besoin"}.</div>`}`;
  if(autre){const n=$("#f_nom");if(n)n.focus()}}
async function saveDem(){
  const g=k=>$("#f_"+k).value.trim(),sel=[...DS.keys()].map(id=>docs.find(x=>x.id===id)).filter(Boolean);
  if(!sel.length||!g("nom")||!g("srv")||!g("poste")||!g("objet"))return toast("Au moins un document, le nom et prénom, le service, le poste et l’objet sont obligatoires.");
  const loan=["Prêt interne","Remise au service"].includes(g("mode"));if(loan&&!g("ret"))return toast("Indiquez la date de retour souhaitée du document.");
  const items=sel.map(d=>({id:d.id,label:`${d.intitule} (${d.annee}, ${d.service})`})),label=items.length>1?`${items[0].label} + ${nbAcc(items.length-1," autre(s)")}`:items[0].label;
  try{localStorage.setItem("nita_poste",g("poste"))}catch(e){}
  try{await db.collection("demandes").doc().set({docId:items[0].id,docLabel:label,items,nom:g("nom"),srv:g("srv"),poste:g("poste"),mode:g("mode"),objet:g("objet"),sou:g("sou"),ret:loan?g("ret"):"",statut:"a_valider",par:P.id||"x",creeLe:today()});jr("Demande créée",items.length+accNb(items.length," document(s) · ")+items[0].label+" · "+g("nom")+" ("+g("srv")+")");$("#dlg").close()}catch(e){fail(e)}
}
async function treatDem(id){
  const x=demandes.find(y=>y.id===id);if(!x)return;
  if(x.mode==="Copie scannée"){const it=dItems(x)[0];return openCopie(it&&it.id,{demId:id,uid:x.par,nom:x.nom,srv:x.srv,piece:x.objet,motif:x.motif})}
  const its=dItems(x).map(i=>docs.find(z=>z.id===i.id)).filter(Boolean),ok=its.filter(d=>d.statut==="disponible"),ko=its.length-ok.length;
  if(!ok.length)return toast("Ces documents ne sont plus disponibles.");
  if(ko&&!await ask(ko+accNb(ko," document(s) de cette demande ne sont plus disponibles. Enregistrer la sortie des ")+ok.length+accNb(ok.length," autre(s) ?"),"Traiter la demande"))return;
  let nom=x.nom||"Demandeur";if(!x.nom)try{const ps=await user.profiles([x.par]);nom=(ps[x.par]&&ps[x.par].name)||nom}catch(e){}
  let ref;try{ref=await lsRef()}catch(e){return fail(e)}
  const sp=x.mode==="Consultation sur place",in7=plus(7),grp=ref;
  try{
    /* 4.96 : sorties, documents et demande enregistrés ensemble (tout ou rien) */
    await db.lot([...ok.flatMap(d=>[
      {k:"i",p:"prets/"+db.collection("prets").doc().id,o:{demId:id,docId:d.id,docLabel:`${d.intitule} (${d.annee}, ${d.service})`,titre:d.intitule||"",type:d.type||"",cote:d.cote||"",annee:d.annee||"",direction:d.direction||"",dservice:d.service||"",ref,grp,demandeur:nom,emp:x.par||"",service:x.srv,mode:x.mode,valide:"",valideUid:x.valPar||"",sortie:today(),prevu:sp?today():(x.ret||in7),retour:"",statut:"en_cours",par:P.id||""}},
      {k:"u",p:"docs/"+d.id,o:{statut:"en_pret"}}]),{k:"u",p:"demandes/"+id,o:{statut:"traitee"}}]);
    jr(ok.length>1?"Sortie groupée (demande traitée)":"Demande traitée : sortie enregistrée",ref+" · "+ok.length+accNb(ok.length," document(s) · ")+nom);
  }catch(e){fail(e)}
}
async function demCancelSortie(id){
  const x=demandes.find(y=>y.id===id),ps=prets.filter(p=>p.demId===id&&p.statut==="en_cours");if(!x||!ps.length)return;
  if(!await ask("Annuler la demande et la sortie de "+ps.length+accNb(ps.length," document(s) ? Les documents redeviennent disponibles."),"Annuler la sortie"))return;
  try{await db.lot([...ps.flatMap(p=>[{k:"u",p:"prets/"+p.id,o:{statut:"annule",annuleLe:today(),annulePar:P.id||""}},{k:"u",p:"docs/"+p.docId,o:{statut:"disponible"}}]),{k:"u",p:"demandes/"+id,o:{statut:"annulee",annuleLe:today(),annulePar:P.id||""}}]);
    jr("Demande et sortie annulées",x.docLabel);const L2=$("#dlg");if(L2.open)L2.close()}catch(e){fail(e)}
}

function destCard(x){
  const done=x.statut==="detruit",ap=x.ap||{},ok=AP.filter((a,i)=>i<4||x.sensible).every((a,i)=>ap[i]),n=(x.items||[]).reduce((s,i)=>s+(+i.nb||0),0);
  return `<div class="card"><div class="top"><b>${esc(x.num)}</b><span class="b ${done?"ok":"wa"}">${done?"Détruit le "+fmt(x.date):"En préparation"}</span></div>
  <div class="mu">${(x.items||[]).length} entrées · ${n} unités · ${esc((x.srv||[]).join(", "))}</div>
  ${done?`<div class="mu">${esc(x.methode)} · en présence de ${esc(x.obs)} · motif : ${esc(x.motif)}</div>`:`${destBloq(x).length?`<div class="mu" style="color:var(--bad,#b42318);margin:6px 0"><b>${nbAcc(destBloq(x).length," entrée(s) gelée(s)")} ou en sortie</b> : la destruction sera refusée tant qu’elles restent dans la liste. <button class="sm w" type="button" data-a="dxret" data-v="${esc(x.id)}">Retirer ces entrées de la liste</button></div>`:""}<details><summary class="mu">Documents concernés</summary>${(x.items||[]).map(i=>`<div class="mu">• ${esc(i.label)} (fin ${i.fin})</div>`).join("")}</details>
  ${AP.map((a,i)=>i<4||x.sensible?`<div class="top"><span>${ap[i]?"✔":"○"} ${a}${ap[i]?` · <span data-uid="${esc(ap[i])}"></span>`:""}</span>${!ap[i]&&P.val&&visaOk(i,x)?`<button class="sm" data-a="apv" data-v="${esc(x.id)}" data-k="${esc(i)}">Valider</button>`:""}</div>`:"").join("")}
  <div class="acts"><button class="sm" data-a="sens" data-v="${esc(x.id)}" ${P.val?"":"disabled"}>Document sensible : ${x.sensible?"oui":"non"}</button>${ok&&!destBloq(x).length?`<button class="sm pri w" data-a="exec" data-v="${esc(x.id)}">Enregistrer la destruction</button>`:""}<button class="sm w" data-a="cxl" data-v="${esc(x.id)}">Annuler la liste</button><button class="sm" data-a="xpv" data-v="${esc(x.id)}">Exporter la liste</button></div>`}${done?`<div class="acts"><button class="sm" data-a="xpv" data-v="${esc(x.id)}">Exporter le PV</button></div>`:""}</div>`;
}
function echeancier(){
  const A=docs.filter(d=>d.statut!=="detruit"&&cal(d.cat)),by={},bc={};
  A.forEach(d=>{const c=cal(d.cat),y=fin(d)?fin(d)+1:"Sans limite";(by[y]=by[y]||{D:0,V:0,n:0});by[y].n++;by[y][c[3]==="D"?"D":"V"]++;(bc[c[0]]=bc[c[0]]||{c,n:0}).n++});
  const ys=Object.keys(by).sort(),mx=Math.max(1,...ys.map(y=>by[y].n));if(!ys.length)return "";
  return `<details class="card" style="margin:8px 0"><summary style="cursor:pointer"><b>Échéancier de conservation</b> <span class="mu">(${A.length} entrées classées)</span></summary>
  <div class="mu" style="margin:6px 0">Année à partir de laquelle la durée de conservation est écoulée, selon la catégorie et l’année du document.</div>
  ${ys.map(y=>`<div>${esc(y)} <span class="mu">· ${by[y].n} entrée${pls(by[y].n)}${by[y].D?" · "+by[y].D+" à détruire":""}${by[y].V?" · "+by[y].V+" à conserver, verser ou trier":""}</span></div><div class="bar"><i style="width:${by[y].n/mx*100}%"></i></div>`).join("")}
  <div style="margin-top:10px"><b>Par catégorie</b></div>${Object.values(bc).sort((a,b)=>cmp(a.c[0],b.c[0])).map(o=>`<div class="mu">${esc(o.c[0])} – ${esc(o.c[1])} · ${o.c[2]?o.c[2]+" ans":"sans limite"} · ${esc(SORT[o.c[3]]||"")} : <b>${o.n}</b></div>`).join("")}</details>`;
}
function cons(){
  if(ctlId)return ctlView();
  const el=docs.filter(echu),sf=docs.filter(sfd),nc=docs.filter(d=>!d.cat&&d.statut!=="detruit").length,open=destr.filter(x=>x.statut!=="detruit"),done=destr.filter(x=>x.statut==="detruit").sort((a,b)=>cmp(b.num,a.num)),y=new Date().getFullYear();
  return `<div class="kpis"><div class="kpi${(el.length)?"":" z"}"><b>${el.length}</b><span class="mu">À éliminer</span></div><div class="kpi${(docs.filter(echAn).length)?"":" z"}"><b>${docs.filter(echAn).length}</b><span class="mu">Échéance au 1er janvier ${y+1}</span></div><div class="kpi${(sf.length)?"":" z"}"><b>${sf.length}</b><span class="mu">Sort final à décider</span></div><div class="kpi${(nc)?"":" z"}"><b>${nc}</b><span class="mu">Sans catégorie</span></div><div class="kpi${(docs.filter(d=>d.gel).length)?"":" z"}"><b>${docs.filter(d=>d.gel).length}</b><span class="mu">Destruction suspendue</span></div><div class="kpi${(done.length)?"":" z"}"><b>${done.length}</b><span class="mu">PV de destruction</span></div></div>
  <div class="row"><button class="w" data-a="bulkcat">Affecter une catégorie en masse</button></div>
  ${calHTML()}${echeancier()}<h2>Listes de destruction en cours</h2>${open.map(destCard).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune liste en cours.</div></div></div>'}
  <h2 style="margin-top:16px">Arrivés à échéance (${el.length})</h2>
  ${el.length?`<div class="row"><button class="pri w" data-a="prepel">Préparer les listes d’élimination</button></div>${pgRend("echu",el,d=>`<div class="card"><b>${esc(d.intitule)}</b><div class="mu">${esc(d.direction)} › ${esc(d.service)} › ${esc(d.annee)} · ${esc(cal(d.cat)[1])} · fin ${fin(d)}</div></div>`,25)}`:vide("Aucune entrée arrivée à échéance sans liste d’élimination.")}
  ${sf.length?`<h2 style="margin-top:16px">Sort final à décider (${sf.length})</h2><div class="mu" style="margin-bottom:6px">Durée écoulée pour des documents à verser aux archives historiques, à trier ou à évaluer : décidez de leur sort avec le service producteur.</div>${pgRend("sfd",sf,d=>`<div class="card"><b>${esc(d.intitule)}</b><div class="mu">${esc(d.direction)} › ${esc(d.service)} › ${esc(d.annee)} · ${esc(cal(d.cat)[1])} · <b>${esc(SORT[cal(d.cat)[3]]||"")}</b> · fin ${fin(d)}</div></div>`,25)}`:""}
  <h2 style="margin-top:16px">Registre des destructions</h2>${done.map(destCard).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune destruction enregistrée.</div></div></div>'}${ctlList()}`;
}
/* 4.96 : entrées d’une liste qui bloquent la destruction (gel posé après la création de la liste, ou document en sortie) */
const destBloq=x=>(x.items||[]).map(i=>orgx().I.get(i.id)).filter(d=>d&&d.statut!=="detruit"&&(d.gel||d.statut==="en_pret"));
async function destRetirer(id){
  const x=destr.find(y=>y.id===id),bl=x?destBloq(x):[];if(!bl.length)return;
  if(!await ask("Retirer de la liste "+x.num+" les "+bl.length+accNb(bl.length," entrée(s) gelée(s) ou en sortie ? Elles pourront figurer dans une liste ultérieure."),"Retirer"))return;
  const ids=new Set(bl.map(d=>d.id));
  try{await db.lot([{k:"u",p:"destructions/"+id,o:{items:x.items.filter(i=>!ids.has(i.id))}},...bl.filter(d=>d.liste===x.num).map(d=>({k:"u",p:"docs/"+d.id,o:{liste:""}}))]);
    jr("Entrées retirées d’une liste de destruction",x.num+" · "+bl.length+accNb(bl.length," entrée(s) gelée(s) ou en sortie"));toast(bl.length+accNb(bl.length," entrée(s) retirée(s) de la liste."))}catch(e){fail(e)}
}
async function cancelList(id){
  const x=destr.find(y=>y.id===id);if(!x||!await ask("Annuler cette liste de destruction ?"))return;
  /* 4.96 : entrées libérées et liste supprimée ensemble (tout ou rien) */
  try{await db.lot([...(x.items||[]).filter(it=>{const d=docs.find(z=>z.id===it.id);return !d||d.liste===x.num}).map(it=>({k:"u",p:"docs/"+it.id,o:{liste:""}})),{k:"d",p:"destructions/"+id}]);jr("Liste de destruction annulée",x.num)}catch(e){fail(e)}
}
async function approve(id,k){
  const x=destr.find(y=>y.id===id);if(!x||!P.val)return;if(!visaOk(k,x))return toast("Ce visa est réservé à une autre fonction.");
  const me=P.id||"x",autre=Object.entries(x.ap||{}).some(([i,u])=>u===me&&String(i)!==String(k));
  if(autre&&!await ask("Vous avez déjà validé une autre étape de cette liste. Les étapes correspondent à des fonctions différentes. Valider quand même ?"))return;
  /* 4.96 : seul ce visa est écrit (deux validations simultanées ne s’effacent plus) */
  db.lot([{k:"cle",p:"destructions/"+id,a:"ap",b:String(k),v:me}]).then(()=>jr("Validation de destruction",x.num+" · étape "+(+k+1))).catch(fail)
}
function toggleSens(id){const x=destr.find(y=>y.id===id);if(x&&P.val)db.doc("destructions/"+id).update({sensible:!x.sensible}).catch(fail)}
function openExec(id){
  $("#dlg").innerHTML=`<h2>Enregistrer la destruction</h2><label for="f_met">Méthode</label><select id="f_met"><option>Broyage industriel</option><option>Incinération contrôlée</option><option>Prestataire agréé</option></select>
  ${inp("obs","Personne ou prestataire ayant assisté à la destruction")}${inp("dt","Date de destruction",today(),'type="date"')}
  <div class="mu">Action définitive : les documents passent au statut « Détruit » et le PV est conservé de façon permanente. Avant de détruire : exportez la liste, faites-la signer sur papier par le chef de service et le directeur, puis classez l’original.</div>
  <div class="acts"><button class="pri" data-a="doexec" data-v="${esc(id)}">Confirmer</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
}
async function doExec(id){
  const x=destr.find(y=>y.id===id),g=k=>$("#f_"+k).value.trim();
  if(!x||!g("obs"))return toast("Indiquez qui a assisté à la destruction.");
  const manq=AP.filter((a,i)=>i<4||x.sensible).filter((a,i)=>!(x.ap||{})[i]);
  if(manq.length)return toast("Destruction impossible : validation manquante ("+manq.join(", ")+").");
  if(!/^\d{4}-\d{2}-\d{2}$/.test(g("dt"))||g("dt")>today())return toast("Indiquez une date de destruction valide (pas dans le futur).");
  const bl=destBloq(x);if(bl.length)return toast("Destruction impossible : "+bl.length+accNb(bl.length," entrée(s) gelée(s) ou en sortie. Retirez-les d’abord de la liste."));
  try{
    /* 4.96 : entrées détruites et PV enregistrés ensemble (tout ou rien) ; le serveur refuse aussi toute entrée gelée ou en sortie */
    await db.lot([...(x.items||[]).filter(it=>{const d=docs.find(z=>z.id===it.id);return !d||d.statut!=="detruit"}).map(it=>({k:"u",p:"docs/"+it.id,o:{statut:"detruit",pv:x.num,detruitLe:g("dt")}})),
      {k:"u",p:"destructions/"+id,o:{statut:"detruit",methode:g("met"),obs:g("obs"),date:g("dt"),execPar:P.id||"x"}}]);
    jr("Destruction exécutée",x.num+" · "+x.items.length+accNb(x.items.length," entrée(s)"));$("#dlg").close();
  }catch(e){fail(e)}
}



/* ---- Affectation de catégories en masse ---- */
function bulkSel(){
  const g=k=>($("#f_"+k)||{value:""}).value.trim(),q=norm(g("bq")),m=g("bm"),an=g("ban"),only=$("#f_bo")&&$("#f_bo").checked;
  return docs.filter(d=>d.statut!=="detruit"&&(!g("bd")||d.direction===g("bd"))&&(!an||String(d.annee)===an)&&(!only||!d.cat)&&(!q||(m==="debut"?norm(d.intitule).startsWith(q):norm(d.intitule).includes(q))));
}
function bulkPreview(){
  const out=$("#bcount");if(!out||!$("#f_bc"))return;
  const s=bulkSel();
  out.innerHTML=`<b>${s.length}</b> entrée${pls(s.length)} concernée${pls(s.length)}`+(s.length?"<br>Exemples : "+s.slice(0,5).map(d=>esc(d.intitule)).join(" · "):"");
  $("#go2").disabled=!s.length||!$("#f_bc").value;
}
function openBulk(){
  const dirs=[...new Set(docs.map(d=>d.direction))].sort(ocmp);
  $("#dlg").innerHTML=`<h2>Affecter une catégorie en masse</h2>
  ${inp("bq","Intitulé contenant ou commençant par (ex. Journal Achat)")}
  <label for="f_bm">Recherche</label><select id="f_bm"><option value="contient">Contient</option><option value="debut">Commence par</option></select>
  <label for="f_bd">Direction</label><select id="f_bd"><option value="">Toutes</option>${dirs.map(x=>`<option>${esc(x)}</option>`).join("")}</select>
  ${inp("ban","Année (facultatif)","",'type="number" inputmode="numeric"')}
  <label for="f_bc">Catégorie de conservation à appliquer</label><select id="f_bc"><option value="">Choisir…</option>${CAL.map(c=>`<option value="${esc(c[0])}">${esc(c[1])} (${c[2]?c[2]+" ans":"permanent"})</option>`).join("")}</select>
  <label><input type="checkbox" id="f_bo" checked style="width:auto"> Seulement les entrées sans catégorie</label>
  <p id="bcount" class="mu"></p>
  <div class="acts"><button class="pri" id="go2" data-a="dobulk" disabled>Appliquer</button><button data-a="close">Fermer</button></div>`;
  $("#dlg").oninput=bulkPreview;$("#dlg").onchange=bulkPreview;$("#dlg").showModal();bulkPreview();
}
async function doBulk(){
  const s=bulkSel(),c=$("#f_bc").value;if(!s.length||!c)return;
  if(!await ask(`Appliquer cette catégorie à ${s.length} entrée${pls(s.length)} ?`))return;
  $("#go2").disabled=true;
  try{
    for(let i=0;i<s.length;i+=200){
      await db.lot(s.slice(i,i+200).map(d=>({k:"u",p:"docs/"+d.id,o:{cat:c}})));
      $("#bcount").textContent=`Application… ${Math.min(s.length,i+200)} / ${s.length}`;
    }
    $("#bcount").textContent=`Terminé : ${s.length} entrée${pls(s.length)} mises à jour.`;
  }catch(e){$("#bcount").textContent="Interrompu : "+(e&&e.message||e);$("#go2").disabled=false}
}


/* ---- Rapports ---- */
let rp={t:"mens",ym:today().slice(0,7),y:new Date().getFullYear(),dir:"",rep:null,ad:"",af:""};
/* ---- 4.77 – Rapport d’audit et de conformité (administrateur) ---- */
function audPer(){const d=new Date(),y=d.getFullYear(),q=Math.floor(d.getMonth()/3),iso=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
  const qd=(yy,qq)=>new Date(yy,qq*3,1),qf=(yy,qq)=>new Date(yy,qq*3+3,0),pq=q?[y,q-1]:[y-1,3],nom=["1er","2e","3e","4e"];
  return [[iso(qd(y,q)),today(),nom[q]+" trimestre "+y+" (à ce jour)"],[iso(qd(pq[0],pq[1])),iso(qf(pq[0],pq[1])),nom[pq[1]]+" trimestre "+pq[0]],[y+"-01-01",today(),"Année "+y+" (à ce jour)"],[(y-1)+"-01-01",(y-1)+"-12-31","Année "+(y-1)]]}
async function genAudit(){
  if(!rp.ad||!rp.af){const p=audPer()[0];rp.ad=p[0];rp.af=p[1]}
  if(rp.af<rp.ad)return toast("La fin de la période doit suivre son début.");
  const b=document.querySelector('[data-a="rgen"]');if(b){b.disabled=true;b.textContent="Analyse en cours…"}
  try{const {data,error}=await gsb().rpc("audit_rapport",{p_debut:rp.ad,p_fin:rp.af});if(error)throw error;rp.rep=repAudit(data);render()}
  catch(e){toast("Rapport impossible : "+((e&&e.message)||e))}finally{if(b){b.disabled=false;b.textContent="Générer"}}
}
function repAudit(D){
  const C=D.comptes||{},A=D.acces||{},N=D.anomalies||{},K=D.conservation||{},I=D.integrite||{},X=D.conformite||[],pd=D.periode||{},G=A.ged||{},Dm=A.demandes||{},Rp=A.reproductions||{},At=A.acces_temporaires||{},Ins=C.inscriptions||{},Ds=K.destructions||{},Vs=K.versements||{},Cp=K.campagne,R0=I.restauration||{};
  const okn=X.filter(x=>x.ok).length,v=x=>x==null?"–":x,RL={admin:"Administrateurs",archiviste:"Archivistes",responsable:"Responsables de service",demandeur:"Demandeurs",lecteur:"Lecteurs"};
  const REC=[[/Double vérification/,"Activer la double vérification sur chaque compte administrateur ou archiviste (Équipe)."],[/inutilisés/,"Désactiver les comptes inutilisés, ou relancer leurs titulaires."],[/Traçabilité/,"Contrôler le registre de preuves (Administration › Santé du système) et le scellement nocturne."],[/Sauvegardes/,"Examiner le journal des sauvegardes et relancer une sauvegarde."],[/restauration/,"Lancer un test de restauration (Santé du système › Tester la restauration)."],[/Calendrier/,"Affecter une catégorie de conservation aux entrées non classées (Conservation › Affecter une catégorie en masse)."],[/Éliminations/,"Préparer les listes d’élimination des entrées échues (Conservation › Préparer les listes d’élimination) et les faire valider."],[/Cloisonnement/,"Activer le cloisonnement après avoir rattaché chaque compte à son service."],[/Surveillance/,"Réactiver la tâche planifiée de surveillance de sécurité."],[/santé/,"Traiter les points signalés par le contrôle de santé quotidien."],[/vulnérabilités/,"Mettre à jour les bibliothèques concernées (préparées et testées par la veille mensuelle), puis publier la version corrigée de l’application."]];
  const rec=X.filter(x=>!x.ok).map(x=>{const r=REC.find(z=>z[0].test(x.point));return [x.point,r?r[1]:"À examiner."]});
  if(A.retards)rec.push(["Documents en retard de restitution",A.retards+accNb(A.retards," sortie(s) en retard : relancer les emprunteurs (onglet Prêts).")]);
  if(N.introuvables||N.degrades)rec.push(["Contrôle physique",(N.introuvables||0)+" entrée(s) introuvable(s) et "+(N.degrades||0)+" dégradée(s) : rechercher ou faire restaurer."]);
  if(N.problemes_ouverts)rec.push(["Problèmes signalés par les utilisateurs",N.problemes_ouverts+accNb(N.problemes_ouverts," signalement(s) encore ouvert(s) : les traiter (Administration › Suggestions).")]);
  if(Cp&&+Cp.retard)rec.push(["Campagne de versement "+Cp.annee,Cp.retard+accNb(Cp.retard," service(s) en retard : les relancer.")]);
  if(!rec.length)rec.push(["Aucune action corrective","Tous les points contrôlés sont conformes : maintenir les contrôles en place."]);
  return {titre:"Rapport d’audit et de conformité",ref:"AUD-"+(pd.debut||"")+"-"+(pd.fin||""),audit:true,
  meta:[["Période","Du "+fmtR(pd.debut)+" au "+fmtR(pd.fin)+" ("+v(pd.jours)+" jours)"],["Conformité",okn+accNb(okn," point(s) conforme(s) sur ")+X.length],["Service","Service Archivage – NITA SA"],["Établi par",D.par||P.name||""],["Généré le",D.genere_le||""]],
  sections:[
  {titre:"Synthèse",head:["Indicateur","Valeur"],rows:[["Points de conformité respectés",okn+" / "+X.length],["Comptes actifs",v(C.actifs)],["Comptes à privilèges sans double vérification",v(C.privilegies_sans_mfa)],["Alertes de sécurité émises",v(N.alertes_securite)],["Connexions refusées (VPN, proxy, Tor)",v(N.vpn)],["Entrées échues sans liste d’élimination",v(K.echues_non_traitees)],["Sauvegardes réussies / en échec",v(I.sauvegardes_ok)+" / "+v(I.sauvegardes_echec)],["Intégrité du journal",I.preuves_ok?"Vérifiée ("+v(I.preuves_verifiees)+" preuves)":"Anomalie détectée"]]},
  {titre:"Points de conformité",head:["Référence","Point de contrôle","État","Constat"],w:[0.17,0.36,0.12,0.35],rows:X.map(x=>[x.ref,x.point,x.ok?"Conforme":"À corriger",x.detail])},
  {titre:"Contrôle des accès : comptes et droits",head:["Indicateur","Valeur"],rows:[...Object.entries(C.par_role||{}).map(([k,n])=>[RL[k]||k,n]),["Comptes créés sur la période",v(C.crees)],["Comptes désactivés",v(C.inactifs)],["Comptes bloqués",v(C.bloques)],["Comptes inutilisés depuis 60 jours / jamais connectés",v(C.dormants_60j)+" / "+v(C.jamais_connectes)],["Demandes d’accès reçues / acceptées / refusées",v(Ins.recues)+" / "+v(Ins.acceptees)+" / "+v(Ins.refusees)],["Modifications de droits signalées",v(C.droits_modifies)],["Utilisateurs connectés sur la période",v(C.utilisateurs_connectes)],["Nouveaux appareils",v(C.nouveaux_appareils)]]},
  {titre:"Communication des archives et accès aux documents",head:["Indicateur","Valeur"],rows:[["Demandes de consultation ou de reproduction",v(Dm.total)],["dont validées / refusées / validations exceptionnelles",v(Dm.validees)+" / "+v(Dm.refusees)+" / "+v(Dm.exceptions)],["Sorties de documents",v(A.sorties)],["Sorties en retard (à ce jour)",v(A.retards)],["Reproductions délivrées (hors périmètre / sensibles)",v(Rp.total)+" ("+v(Rp.hors_perimetre)+" / "+v(Rp.sensibles)+")"],["Ouvertures de reproductions refusées",v(A.ouvertures_refusees)],["Accès temporaires demandés / accordés / refusés",v(At.demandes)+" / "+v(At.accordes)+" / "+v(At.refuses)],["Accès temporaires en cours",v(A.acces_en_cours)],["GED : consultations / téléchargements",v(G.consultations)+" / "+v(G.telechargements)],["GED : dépôts / suppressions",v(G.depots)+" / "+v(G.suppressions)],["GED : fichiers refusés par le contrôle de sécurité / captures détectées",v(G.refus_securite)+" / "+v(G.captures)]]},
  {titre:"Anomalies et incidents",head:["Indicateur","Valeur"],rows:[["Alertes de sécurité envoyées",v(N.alertes_securite)],["Adresses VPN, proxy ou Tor détectées",v(N.vpn)],["Blocages après erreurs de connexion",v(N.blocages)],["Entrées introuvables / dégradées (dernier contrôle)",v(N.introuvables)+" / "+v(N.degrades)],["Contrôles périodiques réalisés",v(N.controles)],["Anomalies signalées dans les versements",v(N.versements_anomalies)],["Problèmes signalés par les utilisateurs (encore ouverts)",v(N.problemes_signales)+" ("+v(N.problemes_ouverts)+")"],["Points d’alerte du dernier contrôle de santé",v(N.sante_alertes)]]},
  {titre:"Conservation, versements et éliminations",head:["Indicateur","Valeur"],rows:[["Entrées d’inventaire",v(K.inventaire)],["Taux de classement (catégorie de conservation)",String(v(K.taux_classement)).replace(".",",")+" %"],["Entrées échues sans liste d’élimination",v(K.echues_non_traitees)],["Destructions suspendues (gel)",v(K.gel)],["Listes d’élimination en cours de validation",v(K.listes_en_cours)],["Procès-verbaux de destruction (entrées détruites)",v(Ds.pv)+" ("+v(Ds.entrees)+")"],["Versements enregistrés / acceptés / proposés",v(Vs.enregistres)+" / "+v(Vs.acceptes)+" / "+v(Vs.proposes)],["Dossiers versés et acceptés",v(Vs.dossiers)],...(Cp?[["Campagne de versement "+Cp.annee+" (date limite "+fmtR(Cp.echeance)+")",v(Cp.verses)+" service(s) versé(s) sur "+v(Cp.services)+", "+v(Cp.retard)+" en retard"]]:[])]},
  {titre:"Intégrité et continuité",head:["Indicateur","Valeur"],rows:[["Preuves vérifiées / anomalies",v(I.preuves_verifiees)+" / "+v(I.preuves_anomalies)],["Dernier scellement du journal",v(I.dernier_scellement)],["Scellements sur la période",v(I.scellements)],["Sauvegardes réussies / en échec",v(I.sauvegardes_ok)+" / "+v(I.sauvegardes_echec)],["Dernière sauvegarde réussie",v(I.derniere_sauvegarde)],["Dernier test de restauration",(R0.le||"–")+(R0.ok===true?" – réussi":R0.ok===false?" – en échec":"")],["Actions inscrites au journal",v(I.journal_actions)],["Écritures tracées (audit technique)",v(I.ecritures)]]},
  {titre:"Recommandations",head:["Constat","Action recommandée"],w:[0.4,0.6],rows:rec},
  {titre:"Visa et approbation",head:VISA[0],rows:VISA.slice(1)}]};
}
/* 5.11 : rapport → options du générateur PDF (partagé par les rapports et la liste d'un emplacement) */
function repOpts(r,sign){const CW=515.28;
  const sections=r.sections.filter(x=>x.titre!=="Visa et approbation").map(x=>{
    if(!x.head)return {titre:x.titre,cols:[{w:CW}],head:[" "],rows:[[String(x.text||"")]]};
    const n=x.head.length,w0=n===1?CW:n===2?CW*0.62:n===3?CW*0.42:n===4?CW*0.31:CW*0.24,W=x.w?x.w.map(f=>f*CW):x.head.map((_,i)=>i?(CW-w0)/(n-1):w0);
    return {titre:x.titre,cols:W.map(w=>({w})),head:x.head.map(h=>String(h)),rows:(x.rows||[]).map(l=>l.map(c=>c==null?"":String(c)))};
  });
  return {titre:r.titre.toUpperCase(),ref:r.ref,logo:pdfLogo(),types:TYPES,items:[],recapType:"",meta:(r.meta||[]).map(m=>[String(m[0]),String(m[1])]),sections,sign:sign||["Rédacteur","Chef du Service Archivage","Directeur"]};
}
/* 5.11 : liste de contrôle d'un emplacement – le PDF s'ouvre directement à l'écran (Imprimer, Partager), sans téléchargement */
async function locPdf(loc){const r=repEmpl(loc),o=repOpts(r,["Contrôle effectué par","Chef du Service Archivage"]);
  o.sections.forEach(sc=>{if(sc.head.length===6)sc.cols=[{w:70},{w:215.28},{w:45},{w:45},{w:45},{w:95}].map((c,i)=>i===3?{w:45,al:"r"}:c)});
  pdfVoir(pdfBuild(o),r.titre,(r.ref+"-"+loc).replace(/[^\w-]+/g,"_")+".pdf")}
async function repPdf(){
  if(!rp.rep&&rp.t!=="audit")rp.rep=RMAKE[rp.t]();const r=rp.rep;if(!r)return toast("Générez d’abord le rapport.");
  const blob=await pdfAuth(repOpts(r),"Rapport");
  pdfDialog(r.titre,(r.ref||"rapport").replace(/[^\w-]+/g,"_")+".pdf",blob,r.titre+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver ci-joint le document « ${r.titre} » (réf. ${r.ref}).\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
const MOIS=["Janv.","Févr.","Mars","Avril","Mai","Juin","Juil.","Août","Sept.","Oct.","Nov.","Déc."];
const TDOC=["Décisions / Arrêtés","Correspondances","Rapports","Contrats / Marchés","Dossiers du personnel","Documents financiers","Registres","Autres"];
const VISA=[["Rédacteur","Chef de service Archives","Directeur"],["Nom et prénom :","Nom et prénom :","Nom et prénom :"],["Date :","Date :","Date :"],["Signature et cachet :","Signature et cachet :","Signature et cachet :"]];
const art=v=>(v.lignes||[]).reduce((n,l)=>n+(+l[1]||0),0);
function tdoc(c){if(!c)return"Autres";if(c==="RH2"||c==="A3")return"Registres";if(c==="ADM1")return"Correspondances";if(["ADM4","ADM5","A4"].includes(c))return"Rapports";if(/^RH/.test(c))return"Dossiers du personnel";if(/^(RC|F|M)\d/.test(c))return"Documents financiers";if(/^J/.test(c))return"Contrats / Marchés";return"Autres"}
function repMens(){
  const ym=rp.ym,y=ym.slice(0,4),vs=versements.filter(v=>(v.date||"").startsWith(ym)),cu=versements.filter(v=>(v.date||"").startsWith(y)&&(v.date||"").slice(0,7)<=ym);
  const S=a=>a.reduce((n,v)=>n+art(v),0),an=[];
  vs.forEach(v=>(v.lignes||[]).filter(l=>l[2]).forEach(l=>an.push([v.num,l[0],l[2]])));
  const ob=vs.filter(v=>v.obs).map(v=>[v.num,v.obs]);
  return{titre:"Rapport mensuel des documents reçus aux archives",ref:"RMR-"+ym,
  meta:[["Période",ym.slice(5)+" / "+y],["Service des Archives","NITA SA"],["Rédacteur",P.name||""],["Date d’établissement",fmt(today())]],
  sections:[
  {titre:"Synthèse des entrées du mois",head:["Indicateur","Mois en cours","Cumul annuel"],rows:[["Nombre de versements reçus",vs.length,cu.length],["Nombre total d’articles",S(vs),S(cu)],["Métrage linéaire (ml)","non suivi","non suivi"],["Dons et dépôts","non suivi","non suivi"],["Transferts inter-services","non suivi","non suivi"],["Documents électroniques reçus","non suivi","non suivi"]]},
  {titre:"Détail des documents reçus",head:["N°","Date réception","Service versant","Type doc.","Support","Nbre art.","BV réf."],rows:vs.map((v,i)=>[i+1,fmt(v.date),v.direction+" › "+v.service,tdoc(v.cat),v.type,art(v),v.num]).concat([["","","","","Total",S(vs),""]])},
  {titre:"Répartition par type de document",head:["Type de document","Papier","Numérique","Mixte"],rows:TDOC.map(x=>[x,S(vs.filter(v=>tdoc(v.cat)===x)),0,0])},
  {titre:"Anomalies détectées",head:["Versement","Dossier","Anomalie"],rows:an.length?an:[["","Aucune anomalie signalée",""]]},
  {titre:"Observations et recommandations des versements",head:["Versement","Observations"],rows:ob.length?ob:[["","Aucune observation"]]},
  {titre:"Visa et approbation",head:VISA[0],rows:VISA.slice(1)}]};
}
function repAnn(){
  const y=String(rp.y),m=i=>y+"-"+String(i+1).padStart(2,"0"),vs=versements.filter(v=>(v.date||"").startsWith(y));
  const per=(arr,f)=>MOIS.map((_,i)=>arr.filter(x=>(f(x)||"").startsWith(m(i))));
  const row=(lab,gr,fn)=>{const c=gr.map(fn);return[lab,...c,c.reduce((a,b)=>a+b,0)]};
  const vg=per(vs,v=>v.date),dg=per(demandes,d=>d.creeLe),pg=per(prets,p=>p.sortie),el=destr.filter(x=>x.statut==="detruit"&&(x.date||"").startsWith(y));
  const H=["Indicateur",...MOIS,"Total"];
  return{titre:"Rapport annuel d’activité du Service des Archives",ref:"RAA-"+y,
  meta:[["Exercice",y],["Période couverte","Du 01/01/"+y+" au 31/12/"+y],["Service des Archives","NITA SA"],["Établi par",P.name||""],["Date d’établissement",fmt(today())]],
  sections:[
  {titre:"Activités d’entrée et de versement",head:H,rows:[row("Versements reçus (nbre)",vg,g=>g.length),row("Articles versés (nbre)",vg,g=>g.reduce((n,v)=>n+art(v),0))]},
  {titre:"Communication et consultation",head:H,rows:[row("Demandes de consultation",dg,g=>g.length),row("Documents communiqués (sorties)",pg,g=>g.length),row("Consultations sur place",pg,g=>g.filter(p=>p.mode==="Consultation sur place").length),row("Demandes refusées",dg,g=>g.filter(d=>d.statut==="refusee").length)]},
  {titre:"Traitement archivistique",head:["Indicateur","Valeur"],rows:[["Entrées d’inventaire (état actuel)",docs.length],["Unités archivées (état actuel)",docs.filter(d=>d.statut!=="detruit").reduce((n,d)=>n+(+d.nb||0),0)],["Procès-verbaux de destruction de l’année",el.length],["Éliminations réalisées (unités)",el.reduce((n,x)=>n+(x.items||[]).reduce((s,i)=>s+(+i.nb||0),0),0)]]},
  {titre:"Inventaire par direction (état actuel)",head:["Direction","Entrées","Unités"],rows:[...new Set(docs.map(d=>d.direction))].sort(ocmp).map(dn=>{const a=docs.filter(d=>d.direction===dn&&d.statut!=="detruit");return[dn,a.length,a.reduce((n,d)=>n+(+d.nb||0),0)]})},
  {titre:"À compléter manuellement",head:["Rubrique","Indicateurs non suivis dans l’application"],rows:[["Ressources humaines et matérielles","Effectifs, formations, locaux, équipements, travaux"],["Entrées","Métrage linéaire reçu, dons et dépôts"],["Traitement","Documents numérisés ou restaurés, instruments de recherche"],["Bilan financier","Personnel, fonctionnement, équipements (prévu et réalisé)"]]},
  {titre:"Visa et approbation",head:VISA[0],rows:VISA.slice(1)}]};
}
function repInv(){
  const dn=rp.dir,a=docs.filter(d=>d.statut!=="detruit"&&(!dn||d.direction===dn)),G={};
  a.forEach(d=>{const k=[d.annee,d.service,d.type].join("|"),c=cal(d.cat),u=+d.nb||0,g=G[k]||(G[k]={an:d.annee,s:d.service,t:d.type,u:0,e:0,v:0,n:0,d:0});
    g.u+=u;if(!c)g.n+=u;else if(c[3]==="C"||c[3]==="V")g.d+=u;else if(echu(d))g.e+=u;else g.v+=u});
  const rows=Object.values(G).sort((x,y)=>x.an-y.an||cmp(x.s,y.s)||cmp(x.t,y.t)).map(g=>[g.an,g.s,g.t,g.u,g.e,g.v,g.n,g.d]),T=i=>rows.reduce((n,r)=>n+r[i],0);
  return{titre:"Rapport d’inventaire et de situation juridique",ref:"RIS-"+today(),
  meta:[["Direction",dn||"Toutes les directions"],["Service des Archives","NITA SA"],["Établi par",P.name||""],["Date d’établissement",fmt(today())]],
  sections:[
  {titre:"Synthèse (en unités)",head:["Indicateur","Unités"],rows:[["Unités inventoriées",T(3)],["Éliminables (échéance dépassée)",T(4)],["Encore valables",T(5)],["Sans catégorie (statut à déterminer)",T(6)],["Conservation définitive ou versement",T(7)]]},
  {titre:"Détail par année, service et support",head:["Année","Service","Support","Unités","À éliminer","Encore valables","Sans catégorie","Conservation définitive / versement"],rows:rows},
  {titre:"Base juridique",text:"Les durées appliquées sont celles du calendrier de conservation (Annexe 21). Une entrée sans catégorie n’a pas de statut juridique tant que sa catégorie n’est pas renseignée. Toute destruction reste soumise à validation et à la suspension éventuelle pour litige ou audit."},
  {titre:"Visa et approbation",head:VISA[0],rows:VISA.slice(1)}]};
}
function repGlob(){
  const dn=rp.dir,a=docs.filter(d=>d.statut!=="detruit"&&(!dn||d.direction===dn)),N=a.length,U=a.reduce((n,d)=>n+(+d.nb||0),0);
  const pc=(x,t=N)=>t?(100*x/t).toFixed(1).replace(".",",")+" %":"—";
  const grp=f=>{const m={};a.forEach(d=>{const k=f(d)||"(non renseigné)",g=m[k]||(m[k]={e:0,u:0});g.e++;g.u+=+d.nb||0});return m};
  const tab=(m,s)=>Object.entries(m).sort(s||((x,y)=>y[1].e-x[1].e)).map(([k,g])=>[k,g.e,g.u,pc(g.e)]);
  const H=["","Entrées","Unités","Part"];
  const noCote=a.filter(d=>!d.cote).length,noCat=a.filter(d=>!d.cat).length,noSrv=a.filter(d=>!d.service||norm(d.service)==="non precise").length,noEmp=a.filter(d=>!d.empl).length,noNom=a.filter(d=>/sans nom|non renseign/i.test(d.intitule||"")).length;
  const t={};a.forEach(d=>{const k=norm(d.intitule||"")+"|"+d.annee;t[k]=(t[k]||0)+1});const dupG=Object.values(t).filter(c=>c>1).length;
  const ys=a.map(d=>+d.annee).filter(Boolean),vs=versements.filter(v=>!dn||v.direction===dn),vl=x=>{const s=VSTAT[x];return Array.isArray(s)?s[0]:(s||x)};
  const srv=tab(grp(d=>d.direction+" › "+d.service)),open=prets.filter(p=>p.statut==="en_cours");
  return{titre:"Rapport global sur l’inventaire des documents archivés",ref:"RGI-"+today(),
  meta:[["Direction",dn||"Toutes les directions"],["Service des Archives","NITA SA"],["Établi par",P.name||""],["Date d’établissement",fmt(today())]],
  sections:[
  {titre:"Chiffres clés",head:["Indicateur","Valeur"],rows:[["Entrées d’inventaire",N],["Unités archivées",U],["Directions",new Set(a.map(d=>d.direction)).size],["Services",new Set(a.map(d=>d.direction+"|"+d.service)).size],["Années couvertes",ys.length?Math.min(...ys)+" à "+Math.max(...ys):"—"],["Versements enregistrés",vs.length],["Entrées détruites (registre)",docs.filter(d=>d.statut==="detruit"&&(!dn||d.direction===dn)).length]]},
  {titre:"Répartition par année",head:["Année",...H.slice(1)],rows:tab(grp(d=>String(d.annee)),(x,y)=>cmp(x[0],y[0]))},
  {titre:"Répartition par support",head:["Support",...H.slice(1)],rows:tab(grp(d=>d.type))},
  {titre:"Répartition par direction et service"+(srv.length>40?" (40 premiers)":""),head:["Direction › service",...H.slice(1)],rows:srv.slice(0,40)},
  {titre:"Répartition par emplacement",head:["Emplacement",...H.slice(1)],rows:tab(grp(d=>d.empl))},
  {titre:"Versements enregistrés",...(vs.length?{head:["Versement","Période","Entrées","Statut"],rows:[...vs].sort((x,y)=>cmp(x.num,y.num)).map(v=>[v.num,v.periode||"",(v.lignes||[]).length,vl(v.statut)])}:{text:"Aucun versement enregistré."})},
  {titre:"Qualité des données",head:["Indicateur","Entrées","Part","Commentaire"],rows:[["Sans cote",noCote,pc(noCote),"À attribuer (Maintenance des données)"],["Sans catégorie de conservation",noCat,pc(noCat),"Aucune échéance calculable"],["Service producteur non précisé",noSrv,pc(noSrv),"Empêche les listes de destruction par service"],["Sans emplacement",noEmp,pc(noEmp),"À localiser"],["Désignation absente",noNom,pc(noNom),"À identifier"],["Intitulés en doublon (groupes)",dupG,"—","À vérifier"]]},
  {titre:"Situation de conservation",head:["Indicateur","Entrées"],rows:[["Classées",N-noCat],["À éliminer (échéance dépassée)",a.filter(echu).length],["À évaluer (tri ou destruction partielle)",a.filter(aeval).length],["Échéance dans 6 mois",a.filter(bientot).length],["Introuvables ou dégradées au dernier contrôle",a.filter(d=>d.ctl==="absent"||d.ctl==="degrade").length]]},
  {titre:"Activité",head:["Indicateur","Valeur"],rows:[["Sorties en cours",open.length],["Retours en retard",open.filter(late).length],["Copies scannées envoyées",copies.length],["Listes de destruction",destr.length],["Contrôles périodiques",controles.length]]},
  {titre:"Visa et approbation",head:VISA[0],rows:VISA.slice(1)}]};
}
const RMAKE={glob:repGlob,mens:repMens,ann:repAnn,inv:repInv,audit:()=>rp.rep||{titre:"Rapport d’audit et de conformité",ref:"AUD",meta:[],sections:[{titre:"Rapport non généré",text:"Choisissez la période puis touchez « Générer »."}]}};
const tbl=(h,r)=>`<div style="overflow-x:auto"><table><tr>${h.map(x=>`<th>${esc(x)}</th>`).join("")}</tr>${r.map(x=>`<tr>${x.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
function repHTML(r){return `<h2 style="margin-top:14px">${esc(r.titre)}</h2><div class="mu">Réf. ${esc(r.ref)}</div>`+(r.meta||[]).map(m=>`<div class="mu">${esc(m[0])} : <b>${esc(m[1])}</b></div>`).join("")+r.sections.map(s=>`<h3>${esc(s.titre)}</h3>${s.text?`<div class="mu">${esc(s.text)}</div>`:""}${s.head?tbl(s.head,s.rows):""}`).join("")}
function rapports(){
  const dirs=[...new Set(docs.map(d=>d.direction))].sort(ocmp);
  const sel=(id,o,v)=>`<select id="${id}">${o.map(x=>`<option value="${esc(x[0])}" ${x[0]===v?"selected":""}>${esc(x[1])}</option>`).join("")}</select>`;
  const RT=[["mens","Mensuel","Documents reçus dans le mois"],["ann","Annuel","Activité de l’année"],["inv","Situation juridique","Inventaire et échéances"],["glob","Global","Vue complète de l’inventaire"],...(P.admin||P.obs?[["audit","Audit et conformité","Accès, anomalies, conformité"]]:[])];
  if(rp.t==="audit"&&!(P.admin||P.obs))rp.t="mens";
  if(rp.t==="audit"&&!rp.ad){const p0=audPer()[0];rp.ad=p0[0];rp.af=p0[1]}
  const AP0=audPer(),apSel=AP0.find(p=>p[0]===rp.ad&&p[1]===rp.af);
  return `<div class="rtg" role="radiogroup" aria-label="Type de rapport">${RT.map(x=>`<button class="rtc${x[0]===rp.t?" on":""}" role="radio" tabindex="${x[0]===rp.t?0:-1}" aria-checked="${x[0]===rp.t}" data-a="rtype" data-v="${x[0]}"><b>${esc(x[1])}</b><span>${esc(x[2])}</span></button>`).join("")}</div>
  <div class="row">${rp.t==="audit"?`<select id="rap" aria-label="Période">${AP0.map(p=>`<option value="${p[0]}|${p[1]}"${apSel===p?" selected":""}>${esc(p[2])}</option>`).join("")}<option value="perso"${apSel?"":" selected"}>Période personnalisée</option></select><input type="date" id="rad" value="${esc(rp.ad)}" aria-label="Début de la période"><input type="date" id="raf" value="${esc(rp.af)}" aria-label="Fin de la période">`:rp.t==="mens"?`${moisSel(rp.ym)}`:rp.t==="ann"?`<input type="number" inputmode="numeric" id="ry" value="${rp.y}">`:sel("rd",[["","Toutes les directions"],...dirs.map(x=>[x,x])],rp.dir)}</div>
  <div class="row"><button class="pri" data-a="rgen">Générer</button><button data-a="rexp">Exporter Excel</button><button data-a="rexph">Version imprimable</button><button data-a="rpdf">PDF / e-mail</button></div>
  ${rp.t==="audit"?'<p class="mu" style="margin:4px 0 0">Contrôle des accès, anomalies et incidents, conservation, intégrité du journal et des sauvegardes, points de conformité (ISO 15489, ISO 27001, SA-POL-001) et recommandations. La génération est inscrite au journal.</p>':""}
  <div class="tb">${rp.rep?repHTML(rp.rep):empty("rap","Aucun rapport affiché","Choisissez le type de rapport et la période, puis touchez « Générer ». Vous pourrez ensuite l’imprimer ou l’exporter vers Excel.")}</div>`;
}
function rptChange(e){const id=e.target.id,v=e.target.value;if(id==="vs_f"){VS.f=v;if(PG.cs)PG.cs.p=0;render();return true}if(id==="rap"){if(v!=="perso"){const [x,y]=v.split("|");rp.ad=x;rp.af=y}rp.rep=null;render();return true}if(id==="rad"){rp.ad=v;rp.rep=null;return true}if(id==="raf"){rp.af=v;rp.rep=null;return true}if(id==="rt"){rp.t=v;rp.rep=null;render();return true}if(id==="rym_m"||id==="rym_y"){const m0=$("#rym_m"),y0=$("#rym_y");if(m0&&y0)rp.ym=y0.value+"-"+m0.value;rp.rep=null;render();return true}if(id==="rym"){rp.ym=v;return true}if(id==="ry"){rp.y=+v||rp.y;return true}if(id==="rd"){rp.dir=v;return true}if(id==="cf"){ctlFilt=v;render();return true}return false}
async function expRep(){
  if(!rp.rep)rp.rep=RMAKE[rp.t]();const r=rp.rep;
  if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger. Rechargez la page.");
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const aoa=[["NITA SA – Service des Archives"],[r.titre],["Réf. "+r.ref],...(r.meta||[]),[]];
  r.sections.forEach(s=>{aoa.push([s.titre]);if(s.text)aoa.push([s.text]);if(s.head)aoa.push(s.head,...s.rows);aoa.push([])});
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),"Rapport");
  try{await dl.save({filename:r.ref+".xlsx",data:XLSX.write(wb,{bookType:"xlsx",type:"array"})})}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}


/* ---- Scanner d'étiquettes : appareil photo → code QR → fiche du dossier ---- */
let _pjq=null;
const libJsQR=()=>window.jsQR?Promise.resolve(true):(_pjq=_pjq||_lib("https://cdn.jsdelivr.net/gh/cozmo/jsQR@8e6a036beafa7053dd44b1b76ac578d22b1b3311/dist/jsQR.js","sha384-cZTKky7cz5Oq0xyzxf7MB8E+03uCPGEe6K+lSuL2ozIvIaDDEhBkA8CmFyncqXwm").then(ok=>{if(!ok)_pjq=null;return ok}));
// le contenu scanné ne sert qu'à retrouver un identifiant de dossier : aucune navigation vers une adresse inconnue
function scanId(t){t=String(t||"").trim();const m=t.match(/#([A-Za-z0-9_-]{1,64})$/);if(m)return m[1];return /^[A-Za-z0-9_-]{1,64}$/.test(t)?t:null}
async function scanOuvrir(){
  if(!docs.length)return toast("Connectez-vous d’abord pour scanner une étiquette.");
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast("L’appareil photo n’est pas accessible sur cet appareil.");
  const dlg=$("#dlg");
  dlg.innerHTML=`<h2>Scanner une étiquette</h2><p class="mu" style="margin:0">Visez le code QR collé sur la boîte ou le chrono.</p><div class="scanbox"><video id="scv" playsinline muted autoplay></video><i></i><b id="scm">Recherche du code…</b></div><div class="acts"><button data-a="close">Fermer</button></div>`;
  dlg.showModal();
  let st=null,stop=false;const fin=()=>{stop=true;try{st&&st.getTracks().forEach(t=>t.stop())}catch(e){}};
  dlg.addEventListener("close",fin,{once:true});
  try{st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:1280}},audio:false})}
  catch(e){if(dlg.open)dlg.close();return toast("Accès à l’appareil photo refusé : autorisez-le dans les réglages du navigateur.")}
  if(stop){fin();return}
  const v=$("#scv");v.srcObject=st;try{await v.play()}catch(e){}
  let det=null;
  if("BarcodeDetector" in window){try{const f=await BarcodeDetector.getSupportedFormats();if(f.includes("qr_code"))det=new BarcodeDetector({formats:["qr_code"]})}catch(e){}}
  if(!det&&!(await libJsQR())){fin();if(dlg.open)dlg.close();return toast("Lecteur de codes QR indisponible : vérifiez la connexion.")}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});let vu="";
  const tick=async()=>{
    if(stop)return;
    try{
      if(v.readyState>=2&&v.videoWidth){
        let txt=null;
        if(det){const r=await det.detect(v);if(r&&r[0])txt=r[0].rawValue}
        else{const w=v.videoWidth,h=v.videoHeight,k=Math.min(1,720/Math.max(w,h));cv.width=w*k|0;cv.height=h*k|0;cx.drawImage(v,0,0,cv.width,cv.height);const im=cx.getImageData(0,0,cv.width,cv.height);const r=window.jsQR(im.data,im.width,im.height,{inversionAttempts:"dontInvert"});if(r)txt=r.data}
        if(txt&&txt!==vu){
          vu=txt;const id=scanId(txt),d=id&&docs.find(x=>x.id===id);
          if(d){fin();if(dlg.open)dlg.close();try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}openFiche(d.id);return}
          const m=$("#scm");if(m)m.textContent=id?"Dossier introuvable ou non accessible avec votre compte.":"Ce code QR n’est pas une étiquette Archives NITA.";
        }
      }
    }catch(e){}
    setTimeout(tick,det?160:220);
  };
  tick();
}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("#scanb");if(b){e.preventDefault();scanOuvrir()}});
/* retour enregistré depuis la fiche (par ex. juste après le scan de l’étiquette) */
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-fb]");if(!b||b.disabled||!P.arch)return;b.disabled=true;const id=b.dataset.fb;const p=prets.find(x=>x.id===id);const ok=await back(id);if(!ok){b.disabled=false;return}if($("#dlg").open)$("#dlg").close();toast("Retour enregistré : "+((p&&(p.titre||p.docLabel))||"document")+".")});
/* ---- Relance des retours en retard par e-mail (un e-mail groupé par emprunteur et par jour) ---- */
async function relancer(ids){
  if(!P.arch)return;const sb=gsb();if(!sb)return toast("Service d’envoi indisponible pour le moment.");
  const {data,error}=await sb.rpc("relancer_retards",ids?{p_ids:ids}:{});
  if(error||!data||data.erreur)return toast("Relance impossible"+(error?" : "+error.message:"."));
  const sc=data.sans_compte||[];let m=data.emails?`${data.emails} e-mail${pls(data.emails)} de rappel envoyé${pls(data.emails)} pour ${data.documents} document${pls(data.documents)}.`:data.deja?"Le rappel a déjà été envoyé aujourd’hui.":"Aucun e-mail envoyé.";
  if(sc.length)m+=` À prévenir autrement (pas de compte ou notifications désactivées) : ${sc.join(", ")}.`;
  toast(m);if(data.emails)jr("Relance des retards par e-mail",data.emails+accNb(data.emails," e-mail(s), ")+data.documents+accNb(data.documents," document(s)"));
}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-rl]");if(!b||b.disabled)return;const v=b.dataset.rl;b.disabled=true;const t=b.textContent;b.textContent="Envoi…";relancer(v==="tous"?null:[v]).finally(()=>{b.disabled=false;b.textContent=t})});
/* ---- Relance e-mail des emprunteurs : un seul emprunteur ou tous les emprunteurs (un e-mail par personne, avec la liste de ses documents) ---- */
const rsCle=p=>String(p.demandeur||"").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\s+/g," ");
function rsDocs(k){const L=(typeof grpOf==="function"?grpOf(k):[]);const A=(L&&L.length?L:prets.filter(p=>p.id===k)).filter(p=>p.statut==="en_cours");return A}
function rsGroupes(){const m=new Map();prets.filter(p=>p.statut==="en_cours").forEach(p=>{const c=rsCle(p);if(!m.has(c))m.set(c,{c,nom:p.demandeur||"(sans nom)",srv:p.service||"",L:[]});m.get(c).L.push(p)});return [...m.values()].sort((x,y)=>cmp(x.nom,y.nom))}
function openRelance(k){
  if(!P.arch)return;const G=rsGroupes();if(!G.length)return toast("Aucun document en sortie.");
  const p0=k?rsDocs(k)[0]:null,sel=p0?rsCle(p0):"",nl=G.reduce((a,g)=>a+g.L.filter(late).length,0);
  $("#dlg").innerHTML=`<h2>Relance par e-mail</h2><p class="mu">Chaque emprunteur reçoit un e-mail avec la liste de ses documents à rapporter.</p>
  <label>Destinataire(s)</label>
  <label class="lsr"><input type="radio" name="rsm" value="un" ${sel?"checked":""}><span><b>Un seul emprunteur</b></span></label>
  <select id="rs_qui" style="margin:2px 0 8px 28px;width:calc(100% - 28px)">${G.map(g=>`<option value="${esc(g.c)}" ${g.c===sel?"selected":""}>${esc(g.nom)} – ${g.L.length} doc.${g.L.some(late)?" · "+g.L.filter(late).length+" en retard":""}</option>`).join("")}</select>
  <label class="lsr"><input type="radio" name="rsm" value="tous" ${sel?"":"checked"}><span><b>Tous les emprunteurs</b> <span class="mu" style="display:block">${G.length} emprunteur${pls(G.length)} · ${nbAcc(G.reduce((a,g)=>a+g.L.length,0)," document(s)")}${nl?` dont ${nl} en retard`:""}</span></span></label>
  <label class="lsr" style="margin-top:6px"><input type="checkbox" id="rs_ret" ${nl?"checked":""}><span>Seulement les documents en retard</span></label>
  <div id="rs_cnt" style="margin:8px 0;font-weight:600"></div>
  <p class="mu" style="font-size:12px">Un emprunteur n’est relancé qu’une fois par jour pour les mêmes documents.</p>
  <div class="acts"><button class="pri w" id="rs_go">Envoyer</button><button data-a="close">Annuler</button></div>`;
  rsCount();const d=$("#dlg");if(!d.open)d.showModal();
}
function rsCibles(){const m=(document.querySelector('input[name="rsm"]:checked')||{}).value,q=($("#rs_qui")||{}).value,r=($("#rs_ret")||{}).checked;
  return rsGroupes().filter(g=>m==="tous"||g.c===q).map(g=>({...g,L:r?g.L.filter(late):g.L})).filter(g=>g.L.length)}
function rsCount(){const el=$("#rs_cnt"),b=$("#rs_go");if(!el)return;const C=rsCibles(),n=C.reduce((a,g)=>a+g.L.length,0),q=$("#rs_qui");
  if(q)q.disabled=(document.querySelector('input[name="rsm"]:checked')||{}).value!=="un";
  el.textContent=C.length?(C.length===1?`1 e-mail à ${C[0].nom} pour ${n} document${pls(n)}.`:`${C.length} e-mails (un par emprunteur) pour ${n} document${pls(n)}.`):"Aucun document à relancer avec ce choix.";if(b)b.disabled=!C.length}
async function rsEnvoyer(){
  const C=rsCibles(),ids=C.flatMap(g=>g.L.map(p=>p.id));if(!ids.length)return;const sb=gsb();if(!sb)return toast("Service d’envoi indisponible pour le moment.");
  const b=$("#rs_go");if(b){b.disabled=true;b.textContent="Envoi…"}
  try{const {data,error}=await sb.rpc("relancer_sortie",{p_ids:ids,p_mode:"groupee"});
    if(error||!data||data.erreur){toast("Relance impossible"+(error?" : "+error.message:"."));return}
    const sc=data.sans_compte||[];let m=data.emails?`${data.emails} e-mail${pls(data.emails)} de relance envoyé${pls(data.emails)} pour ${data.documents} document${pls(data.documents)}.`:data.deja?"Cette relance a déjà été envoyée aujourd’hui.":"Aucun e-mail envoyé.";
    if(data.emails&&data.deja)m+=` ${data.deja} emprunteur${pls(data.deja)} déjà relancé${pls(data.deja)} aujourd’hui.`;
    if(sc.length)m+=` À prévenir autrement (pas de compte ou notifications désactivées) : ${sc.join(", ")}.`;
    if($("#dlg").open)$("#dlg").close();toast(m);
    if(data.emails)jr("Relance des emprunteurs par e-mail",(C.length===1?C[0].nom+" – ":"Tous les emprunteurs – ")+data.emails+accNb(data.emails," e-mail(s), ")+data.documents+accNb(data.documents," document(s)"));
  }finally{if(b&&b.isConnected){b.disabled=false;b.textContent="Envoyer"}}
}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target;if(!t)return;
  const b=t.closest("[data-rs]");if(b){e.preventDefault();openRelance(b.dataset.rs);return}
  if(t.closest("#rs_go")){rsEnvoyer()}});
document.addEventListener("change",e=>{const t=e.target;if(t&&(t.name==="rsm"||t.id==="rs_qui"||t.id==="rs_ret"))rsCount()});
/* ---- Description archivistique ISAD(G) : fonds › sous-fonds (direction) › série (service) › sous-série (année) › dossiers ---- */
let isad=[],IS={k:"fonds"};
const IS_PAYS="NE",IS_DEPOT="NITA",IS_FONDS="Fonds NITA SA (NITA Transfert d’Argent)";
const isId=k=>"n"+hid("isad|"+k).slice(1);
const isRec=k=>isad.find(x=>x.k===k)||{};
const isSplit=k=>k==="fonds"?["fonds"]:k.split("|");
const isLvl=k=>({fonds:"Fonds",d:"Sous-fonds",s:"Série",a:"Sous-série"})[isSplit(k)[0]];
const isLvlE=k=>({fonds:"fonds",d:"subfonds",s:"series",a:"subseries"})[isSplit(k)[0]];
let IS_IX=null;
function isIx(){if(IS_IX&&IS_IX.d===docs&&IS_IX.n===docs.length)return IS_IX.m;const m=new Map(),add=(k,d)=>{let a=m.get(k);if(!a)m.set(k,a=[]);a.push(d)};docs.forEach(d=>{const a=norm(d.direction),b=norm(d.service);add("fonds",d);add("d|"+a,d);add("s|"+a+"|"+b,d);add("a|"+a+"|"+b+"|"+d.annee,d)});IS_IX={d:docs,n:docs.length,m};return m}
function isDocs(k){const p=isSplit(k),t=p[0],nk=t==="fonds"?"fonds":t==="d"?"d|"+norm(p[1]):t==="s"?"s|"+norm(p[1])+"|"+norm(p[2]):"a|"+norm(p[1])+"|"+norm(p[2])+"|"+p[3];return (isIx().get(nk)||[]).slice()}
function isKids(k){
  const p=isSplit(k),t=p[0],D=isDocs(k),m=new Map();
  if(t==="a")return [];
  D.forEach(d=>{const c=t==="fonds"?"d|"+d.direction:t==="d"?"s|"+p[1]+"|"+d.service:"a|"+p[1]+"|"+p[2]+"|"+d.annee;if(!m.has(norm(c)))m.set(norm(c),c)});
  return [...m.values()].sort((a,b)=>t==="s"?(+isSplit(b)[3])-(+isSplit(a)[3]):ocmp(isSplit(a).slice(-1)[0],isSplit(b).slice(-1)[0]));
}
function isRef(k){const p=isSplit(k),t=p[0];let r=IS_PAYS+"-"+IS_DEPOT;if(t==="fonds")return r;r+="-"+sigDir(p[1]);if(t==="d")return r;r+="-"+sigCote(p[2]);return t==="s"?r:r+"-"+p[3]}
function isTitre(k){const p=isSplit(k),t=p[0];return t==="fonds"?IS_FONDS:t==="d"?p[1]:t==="s"?p[2]:p[2]+" – année "+p[3]}
function isDates(D){const a=D.map(d=>+d.annee).filter(x=>x>1900);if(!a.length)return "";const lo=Math.min(...a),hi=Math.max(...a);return lo===hi?String(lo):lo+"-"+hi}
function isImp(D){
  const A=D.filter(d=>d.statut!=="detruit"),u=A.reduce((n,d)=>n+(+d.nb||1),0),t=new Map();
  A.forEach(d=>t.set(d.type||"Non précisé",(t.get(d.type||"Non précisé")||0)+(+d.nb||1)));
  return A.length?`${A.length} article${pls(A.length)}, ${u} unité${pls(u)} matérielle${pls(u)} : ${[...t].sort((a,b)=>b[1]-a[1]).map(x=>x[0].toLowerCase()+" ("+x[1]+")").join(", ")}`:"Aucun article conservé";
}
function isAuto(k){
  const p=isSplit(k),t=p[0],D=isDocs(k),det=D.filter(d=>d.statut==="detruit").length;
  const cats=new Map();D.forEach(d=>{const c=cal(d.cat);if(c)cats.set(c[0],c)});
  const sansCat=D.filter(d=>!cal(d.cat)).length;
  const V=versements.filter(v=>v.statut==="accepte"&&(t==="fonds"||(norm(v.direction)===norm(p[1])&&(t==="d"||(norm(v.service)===norm(p[2])&&(t==="s"||String(v.annee)===p[3]))))));
  const lieux=[...new Set(D.map(d=>d.empl).filter(Boolean))];
  return {
    ref:isRef(k),titre:isTitre(k),dates:isDates(D),niveau:isLvl(k),imp:isImp(D),
    prod:t==="fonds"?"NITA SA (NITA Transfert d’Argent), société de transfert d’argent, Niamey (Niger)":t==="d"?p[1]+", NITA SA":p[2]+" ("+p[1]+"), NITA SA",
    entree:(V.length?`Versement(s) accepté(s) : ${V.slice(0,30).map(v=>v.num+(v.accepteLe||v.date?" du "+fmt(v.accepteLe||v.date).replace(/&[^;]+;/g,""):"")).join(" ; ")}${V.length>30?" …":""}. `:"")+"Autres entrées : prise en charge et saisie directe à l’inventaire par le Service Archivage.",
    tri:[...cats.values()].sort((a,b)=>cmp(a[0],b[0])).map(c=>`${c[0]} – ${c[1]} : ${c[2]?c[2]+" ans":"durée illimitée"}, sort final : ${SORT[c[3]]}`).join(" ; ")+(sansCat?`${cats.size?" ; ":""}${sansCat} article${pls(sansCat)} sans catégorie de conservation`:"")+(det?`. Éliminations réalisées : ${det} article${pls(det)} détruit${pls(det)} avec procès-verbal`:"")+(cats.size||sansCat||det?". Calendrier de conservation de la politique d’archivage SA-POL-001.":""),
    accr:"Fonds ouvert : accroissements attendus par versements périodiques des services producteurs.",
    classement:t==="a"?"Articles classés par ordre alphabétique d’intitulé, puis par support.":"Plan de classement de la politique d’archivage SA-POL-001 : direction › service › année › intitulé (ordre alphabétique) › support. Cotes attribuées automatiquement (sigle du service-année-numéro, par exemple FC-2024-017).",
    acces:"Communicable sur demande de consultation validée par le responsable du service producteur, puis traitée par le Service Archivage (consultation sur place, prêt interne ou remise au service). Documents confidentiels et données personnelles : accès restreint aux personnes habilitées.",
    repro:"Reproduction soumise à l’autorisation du Service Archivage ; copies tracées dans l’application.",
    langue:"Français.",
    carac:"Documents papier"+(lieux.length?`, conservés dans ${lieux.length} emplacement${pls(lieux.length)} de stockage du Service Archivage`:"")+". Contrôles périodiques (récolement) de présence et d’état enregistrés dans l’application.",
    instr:"Inventaire en ligne de l’application Archives NITA (recherche par direction, service, année, intitulé, cote et mots-clés) ; présente description ISAD(G) ; export EAD.",
    orig:"Originaux conservés par le Service Archivage, siège de NITA SA, Niamey.",
    regles:"ISAD(G) : Norme générale et internationale de description archivistique, 2e édition, Conseil international des archives, 2000. Codes de pays ISO 3166-1.",
  };
}
/* Les 26 éléments ISAD(G), regroupés en 7 zones. [code, libellé, clé, modifiable] */
const IS_Z=[
  ["3.1","Identification",[["3.1.1","Référence","ref",0],["3.1.2","Intitulé","titre",1],["3.1.3","Dates","dates",1],["3.1.4","Niveau de description","niveau",0],["3.1.5","Importance matérielle et support","imp",1]]],
  ["3.2","Contexte",[["3.2.1","Nom du producteur","prod",1],["3.2.2","Histoire administrative","hist",1],["3.2.3","Historique de la conservation","conserv",1],["3.2.4","Modalités d’entrée","entree",1]]],
  ["3.3","Contenu et structure",[["3.3.1","Présentation du contenu","contenu",1],["3.3.2","Évaluation, tris et éliminations, sort final","tri",1],["3.3.3","Accroissements","accr",1],["3.3.4","Mode de classement","classement",1]]],
  ["3.4","Conditions d’accès et d’utilisation",[["3.4.1","Conditions d’accès","acces",1],["3.4.2","Conditions de reproduction","repro",1],["3.4.3","Langue et écriture des documents","langue",1],["3.4.4","Caractéristiques matérielles et contraintes techniques","carac",1],["3.4.5","Instruments de recherche","instr",1]]],
  ["3.5","Sources complémentaires",[["3.5.1","Existence et lieu de conservation des originaux","orig",1],["3.5.2","Existence et lieu de conservation de copies","copies",1],["3.5.3","Sources complémentaires","compl",1],["3.5.4","Bibliographie","biblio",1]]],
  ["3.6","Notes",[["3.6.1","Notes","notes",1]]],
  ["3.7","Contrôle de la description",[["3.7.1","Note de l’archiviste","archi",1],["3.7.2","Règles ou conventions","regles",1],["3.7.3","Date(s) de la description","datedesc",0]]]];
const IS_ESS=["ref","titre","dates","niveau","imp","prod"];
const ISVC={d:null,i:null,m:new Map()};
function isVals(k){if(ISVC.d!==docs||ISVC.i!==isad){ISVC.d=docs;ISVC.i=isad;ISVC.m.clear()}let v=ISVC.m.get(k);if(!v){v=isVals0(k);ISVC.m.set(k,v)}return v}
function isVals0(k){
  const a=isAuto(k),r=isRec(k),o={},src={};
  IS_Z.forEach(z=>z[2].forEach(e=>{const s=String(r[e[2]]||"").trim();o[e[2]]=s||a[e[2]]||"";src[e[2]]=s?"saisi":a[e[2]]?"auto":""}));
  o.archi=String(r.archi||"").trim()||(r.nom?`Description rédigée par ${r.nom}, Service Archivage de NITA SA.`:"Description générée automatiquement à partir de l’inventaire, à compléter par le Service Archivage.");src.archi=r.archi?"saisi":"auto";
  o.datedesc=r.t?"Dernière mise à jour le "+fmt(String(r.t).slice(0,10)).replace(/&[^;]+;/g,""):"Générée le "+fmt(today()).replace(/&[^;]+;/g,"");src.datedesc="auto";
  return {o,src};
}
function isScore(k){const {o}=isVals(k);let n=0;IS_Z.forEach(z=>z[2].forEach(e=>{if(o[e[2]])n++}));return n}
function isCrumb(k){const p=isSplit(k),t=p[0],L=[["fonds","Fonds NITA SA"]];if(t!=="fonds")L.push(["d|"+p[1],p[1]]);if(t==="s"||t==="a")L.push(["s|"+p[1]+"|"+p[2],p[2]]);if(t==="a")L.push([k,p[3]]);return L}
function isadView(){
  const k=isDocs(IS.k).length||IS.k==="fonds"?IS.k:"fonds";IS.k=k;
  const {o,src}=isVals(k),kids=isKids(k),sc=isScore(k),t=isSplit(k)[0];
  const val=(e)=>{const v=o[e[2]];return v?`${esc(v).replace(/\n/g,"<br>")}${src[e[2]]==="auto"?' <span class="b" title="Valeur calculée à partir de l’inventaire">auto</span>':""}`:'<span class="mu">Non renseigné</span>'};
  const zone=(z,i)=>`<details class="card isz"${i<1?" open":""}><summary><b>${z[0]} ${esc(z[1])}</b> <span class="mu">(${z[2].filter(e=>o[e[2]]).length}/${z[2].length})</span></summary>${z[2].map(e=>`<div class="isr"><div class="mu">${e[0]} ${esc(e[1])}${IS_ESS.includes(e[2])?' <span class="b ok" title="Élément essentiel pour l’échange international">essentiel</span>':""}</div><div>${val(e)}</div></div>`).join("")}</details>`;
  const kidCard=c=>{const D=isDocs(c),r=isRec(c);return `<button class="card isk" data-i="go" data-k="${esc(c)}"><b>${esc(isTitre(c))}</b><span class="mu">${esc(isLvl(c))} · ${esc(isRef(c))} · ${esc(isDates(D)||"sans date")}</span><span class="mu">${esc(isImp(D))}</span><span class="mu">${isScore(c)}/26 éléments renseignés${r.t?"":" · description automatique"}</span></button>`};
  const art=t==="a"?isDocs(k).sort((a,b)=>ocmp(a.intitule,b.intitule)||cmp(a.type,b.type)):[];
  return `  <p class="mu">Description à plusieurs niveaux selon la norme internationale ISAD(G) : fonds, sous-fonds (direction), série (service), sous-série (année), puis les dossiers de l’inventaire. Les éléments marqués « auto » sont calculés à partir de l’inventaire et se mettent à jour seuls.</p>
  <div class="row iscr">${isCrumb(k).map((c,i)=>`${i?"<span>›</span>":""}<button class="sm${c[0]===k?" pri":""}" data-i="go" data-k="${esc(c[0])}">${esc(c[1])}</button>`).join("")}</div>
  <div class="card"><div class="mu">${esc(o.niveau)} · ${esc(o.ref)}</div><b style="font-size:17px">${esc(o.titre)}</b><div class="mu">${esc(o.dates||"sans date")} · ${esc(o.imp)}</div>
  <div class="mu" style="margin-top:4px">${(n=>`<span class="b ${n===IS_ESS.length?"ok":"wa"}">${n}/${IS_ESS.length} éléments essentiels</span>`)(IS_ESS.filter(e=>o[e]).length)} <span class="b">${sc}/26 éléments renseignés</span></div>
  <div class="acts"><button class="sm pri w" data-i="edit" data-k="${esc(k)}">Compléter la description</button><button class="sm" data-i="print" data-k="${esc(k)}">Instrument de recherche</button><button class="sm" data-i="ead" data-k="${esc(k)}">Export EAD (XML)</button></div></div>
  ${IS_Z.map(zone).join("")}
  ${kids.length?`<h2 style="margin-top:14px">${esc({"Sous-fonds":"Sous-fonds","Série":"Séries","Sous-série":"Sous-séries"}[isLvl(kids[0])])} (${kids.length})</h2><div class="isg">${kids.map(kidCard).join("")}</div>`:""}
  ${t==="a"?`<h2 style="margin-top:14px">Dossiers (${art.length})</h2>${pgRend("isad",art,d=>`<div class="card"><b>${esc(d.intitule)}</b><div class="mu">${esc(d.cote||"sans cote")} · ${esc(d.annee)}${d.mois?" "+esc(d.mois):""} · ${esc(d.nb||1)} ${esc((d.type||"").toLowerCase())}${d.statut==="detruit"?' · <span class="b er">Détruit</span>':""}</div><div class="acts"><button class="sm" data-a="fiche" data-v="${esc(d.id)}">Fiche</button></div></div>`,50)}${art.length>300?'<p class="mu">Liste limitée à 300 dossiers : utilisez l’Inventaire pour la suite.</p>':""}`:""}`;
}
function isEdit(k){
  if(!P.arch)return toast("Réservé à l’équipe du Service Archivage.");
  const a=isAuto(k),r=isRec(k);
  const fld=e=>`<label for="is_${e[2]}">${e[0]} ${esc(e[1])}</label><textarea id="is_${e[2]}" rows="${["hist","contenu","conserv","notes"].includes(e[2])?4:2}" maxlength="4000" placeholder="${esc(a[e[2]]?"Automatique : "+a[e[2]]:"")}">${esc(r[e[2]]||"")}</textarea>`;
  $("#dlg").innerHTML=`<h2>Compléter la description</h2><div class="mu">${esc(isLvl(k))} · ${esc(isTitre(k))}</div><p class="mu">Laissez un champ vide pour garder la valeur automatique (affichée en gris).</p>
  ${IS_Z.map(z=>`<h3 style="margin:12px 0 2px">${z[0]} ${esc(z[1])}</h3>`+z[2].filter(e=>e[3]).map(fld).join("")).join("")}
  <div class="acts"><button class="pri" data-i="save" data-k="${esc(k)}">Enregistrer</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
}
async function isSave(k){
  if(!P.arch)return;
  const o={k,t:new Date().toISOString(),par:P.id||"",nom:P.name||""};
  IS_Z.forEach(z=>z[2].forEach(e=>{if(e[3]){const el=$("#is_"+e[2]);const v=el?el.value.trim().slice(0,4000):"";if(v)o[e[2]]=v}}));
  try{await db.doc("isad/"+isId(k)).set(o);$("#dlg").close();jr("Description ISAD(G) mise à jour",isLvl(k)+" : "+isTitre(k));toast("Description enregistrée.")}catch(e){fail(e)}
}
/* ---- Instrument de recherche imprimable (HTML → PDF) ---- */
function isFicheHtml(k,complet){
  const {o}=isVals(k);
  return IS_Z.map(z=>{const L=z[2].filter(e=>o[e[2]]&&(complet||!["regles","langue","acces","repro","instr","orig","accr","archi","datedesc"].includes(e[2])||isRec(k)[e[2]]));
    return L.length?`<h4>${z[0]} ${esc(z[1])}</h4><table class="f">${L.map(e=>`<tr><th>${e[0]} ${esc(e[1])}</th><td>${esc(o[e[2]]).replace(/\n/g,"<br>")}</td></tr>`).join("")}</table>`:""}).join("");
}
function isTree(k,dep){
  const t=isSplit(k)[0],h=Math.min(2+dep,5);
  let s=`<h${h} class="n">${esc(isLvl(k))} ${esc(isRef(k))} – ${esc(isTitre(k))}</h${h}>`+(dep?isFicheHtml(k,false):"");
  if(t==="a"){const A=isDocs(k).sort((a,b)=>ocmp(a.intitule,b.intitule));s+=`<table><tr><th>Cote</th><th>Intitulé du dossier</th><th>Date</th><th>Importance</th><th>Localisation</th><th>Sort final</th></tr>${A.map(d=>{const c=cal(d.cat),f=fin(d);return `<tr><td>${esc(d.cote)}</td><td>${esc(d.intitule)}</td><td>${esc(d.annee)}${d.mois?" "+esc(d.mois):""}</td><td>${esc(d.nb||1)} ${esc((d.type||"").toLowerCase())}</td><td>${esc(d.empl)}</td><td>${d.statut==="detruit"?"Détruit":c?esc(SORT[c[3]])+(f?" ("+f+")":""):"À définir"}</td></tr>`}).join("")}</table>`}
  else isKids(k).forEach(c=>{s+=isTree(c,dep+1)});
  return s;
}
async function isPrint(k){
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const logo=(document.querySelector(".hd img")||{}).src||"",ti="Instrument de recherche – "+isTitre(k);
  const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(ti)}</title><style>body{font:12.5px Arial,sans-serif;color:#111;max-width:860px;margin:20px auto;padding:0 14px}img{height:46px}h1{font-size:20px;color:#2B3A8C;margin:8px 0 2px}h2,h3,h4,h5{color:#2B3A8C}h2.n,h3.n,h4.n,h5.n{border-bottom:2px solid #E8561A;padding-bottom:3px;margin:22px 0 6px}h2.n{font-size:17px}h3.n{font-size:15px}h4.n,h5.n{font-size:13.5px}h4{font-size:12.5px;margin:10px 0 3px}table{border-collapse:collapse;width:100%;margin:4px 0 8px}th,td{border:1px solid #aaa;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef1fb}table.f th{width:34%;font-weight:normal;color:#333}.m{color:#555;font-size:12px}@media print{button{display:none}h2,h3,h4,h5{page-break-after:avoid}tr{page-break-inside:avoid}}</style><body><button onclick="print()">Imprimer / Enregistrer en PDF</button>
  ${logo?`<img src="${logo}" alt="NITA SA">`:""}<h1>${esc(ti)}</h1><div class="m">NITA SA – Service Archivage · Description conforme à la norme ISAD(G), 2e édition (CIA, 2000) · Édité le ${fmt(today())}</div>
  <h2 class="n">${esc(isLvl(k))} ${esc(isRef(k))} – ${esc(isTitre(k))}</h2>${isFicheHtml(k,true)}${(isSplit(k)[0]==="a"?isTree(k,0).replace(/^<h\d[^>]*>.*?<\/h\d>/,""):isKids(k).map(c=>isTree(c,1)).join(""))}</body></html>`;
  try{await dl.save({filename:"Instrument_recherche_"+isRef(k)+".html",data:html})}catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}
/* ---- Export EAD 2002 (échange avec d’autres systèmes d’archives) ---- */
const xe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const xp=s=>String(s||"").split(/\n+/).filter(Boolean).map(l=>`<p>${xe(l)}</p>`).join("")||"<p/>";
function isDid(k,o){const d=o.dates,n=d?d.replace("-","/"):"";return `<did><unitid countrycode="${IS_PAYS}" repositorycode="${IS_DEPOT}">${xe(o.ref)}</unitid><unittitle>${xe(o.titre)}</unittitle>${d?`<unitdate normal="${xe(n)}"${d.includes("-")?' type="inclusive"':""}>${xe(d)}</unitdate>`:""}<origination><corpname>${xe(o.prod)}</corpname></origination><physdesc><extent>${xe(o.imp)}</extent></physdesc><langmaterial><language langcode="fre" scriptcode="Latn">${xe(o.langue)}</language></langmaterial><repository><corpname>NITA SA – Service Archivage, Niamey (Niger)</corpname></repository></did>`}
function isBody(o){
  const m=[["hist","bioghist"],["conserv","custodhist"],["entree","acqinfo"],["contenu","scopecontent"],["tri","appraisal"],["accr","accruals"],["classement","arrangement"],["acces","accessrestrict"],["repro","userestrict"],["carac","phystech"],["instr","otherfindaid"],["orig","originalsloc"],["copies","altformavail"],["compl","relatedmaterial"],["biblio","bibliography"],["notes","odd"]];
  return m.filter(x=>o[x[0]]).map(x=>`<${x[1]}>${xp(o[x[0]])}</${x[1]}>`).join("");
}
function isC(k){
  const {o}=isVals(k),t=isSplit(k)[0];
  const inner=t==="a"?isDocs(k).sort((a,b)=>ocmp(a.intitule,b.intitule)).map(d=>`<c level="file" id="d-${xe(ID(d.id))}"><did>${d.cote?`<unitid>${xe(d.cote)}</unitid>`:""}<unittitle>${xe(d.intitule)}</unittitle>${d.annee?`<unitdate normal="${xe(d.annee)}">${xe(d.annee)}${d.mois?" "+xe(d.mois):""}</unitdate>`:""}<physdesc><extent>${xe((d.nb||1)+" "+(d.type||"").toLowerCase())}</extent></physdesc>${d.empl?`<physloc>${xe(d.empl)}</physloc>`:""}</did>${cal(d.cat)?`<appraisal><p>${xe(cal(d.cat)[0]+" – "+SORT[cal(d.cat)[3]]+(fin(d)?" ("+fin(d)+")":""))}${d.statut==="detruit"?" – détruit":""}</p></appraisal>`:""}</c>`).join(""):isKids(k).map(isC).join("");
  return `<c level="${isLvlE(k)}">${isDid(k,o)}${isBody(o)}${inner}</c>`;
}
async function isEad(k){
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const {o}=isVals(k),c=isC(k),body=c.replace(/^<c level="[a-z]+">/,"").replace(/<\/c>$/,"");
  const i=body.search(/<c level=/),head=i<0?body:body.slice(0,i),dsc=i<0?"":body.slice(i);
  const x=`<?xml version="1.0" encoding="UTF-8"?>
<ead xmlns="urn:isbn:1-931666-22-9" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="urn:isbn:1-931666-22-9 http://www.loc.gov/ead/ead.xsd">
<eadheader langencoding="iso639-2b" countryencoding="iso3166-1" dateencoding="iso8601" scriptencoding="iso15924" relatedencoding="ISAD(G)v2"><eadid countrycode="${IS_PAYS}" mainagencycode="${IS_DEPOT}">${xe(o.ref)}</eadid><filedesc><titlestmt><titleproper>Instrument de recherche : ${xe(o.titre)}</titleproper></titlestmt><publicationstmt><publisher>NITA SA – Service Archivage</publisher><date normal="${today()}">${today()}</date></publicationstmt></filedesc><profiledesc><creation>Export de l’application Archives NITA le <date normal="${today()}">${today()}</date>.</creation><langusage><language langcode="fre" scriptcode="Latn">français</language></langusage><descrules>${xe(o.regles)}</descrules></profiledesc></eadheader>
<archdesc level="${isLvlE(k)}">${head}<processinfo>${xp(o.archi+" "+o.datedesc)}</processinfo>${dsc?`<dsc>${dsc}</dsc>`:""}</archdesc>
</ead>`;
  try{await dl.save({filename:"EAD_"+o.ref+".xml",data:x})}catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}
document.addEventListener("click",async e=>{
  const b=e.target.closest&&e.target.closest("[data-i]");if(!b||!b.dataset.k)return;
  const a=b.dataset.i,k=b.dataset.k;
  if(a==="go"){IS.k=k;render();window.scrollTo(0,0)}
  else if(a==="edit")isEdit(k);
  else if(a==="save")await isSave(k);
  else if(a==="print")await isPrint(k);
  else if(a==="ead")await isEad(k);
});

/* ---- Contrôle périodique (récolement) ---- */
let ctlId=null,ctlFilt="todo";
const CS={p:["Présent","ok"],a:["Absent","er"],d:["Dégradé","wa"]};
function ctlList(){
  const a=[...controles].sort((x,y)=>cmp(y.num,x.num));
  return `<h2 style="margin-top:16px">Contrôle périodique (récolement)</h2><div class="row"><button class="w" data-a="nctl">Nouveau contrôle</button></div>`+(a.map(c=>{
    const r=Object.values(c.res||{}),ab=r.filter(v=>v==="a").length,dg=r.filter(v=>v==="d").length;
    return `<div class="card"><div class="top"><b>${esc(c.num)}</b><span class="b ${c.statut==="clos"?"ok":"wa"}">${c.statut==="clos"?"Clos":"En cours"}</span></div>
    <div class="mu">${esc(c.portee)} · ${fmt(c.date)} · ${r.length}/${c.items.length} contrôlés${ab?` · <span style="color:var(--er)">${ab} absent${pls(ab)}</span>`:""}${dg?` · ${dg} dégradé${pls(dg)}`:""}</div>
    <div class="acts"><button class="sm" data-a="octl" data-v="${esc(c.id)}">Ouvrir</button></div></div>`}).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun contrôle enregistré. Le contrôle périodique (récolement) vérifie que chaque entrée est bien à sa place.</div><button class="sm w" data-a="nctl">Nouveau contrôle</button></div></div>');
}
function ctlView(){
  const c=controles.find(x=>x.id===ctlId);if(!c){ctlId=null;return cons()}
  const r=c.res||{},k=Object.keys(r).length,clos=c.statut==="clos";
  const f=ctlFilt==="todo"?c.items.filter(i=>!r[i[0]]):ctlFilt==="pb"?c.items.filter(i=>r[i[0]]==="a"||r[i[0]]==="d"):c.items;
  return `<div class="row"><button data-a="bctl">← Retour</button></div><h2>${esc(c.num)} · ${esc(c.portee)}</h2>
  <div class="mu">${k} / ${c.items.length} contrôlés · ${fmt(c.date)}${clos?" · clos le "+fmt(c.clos):""}</div>
  <div class="row"><select id="cf"><option value="todo" ${ctlFilt==="todo"?"selected":""}>À contrôler</option><option value="pb" ${ctlFilt==="pb"?"selected":""}>Absents et dégradés</option><option value="all" ${ctlFilt==="all"?"selected":""}>Tous</option></select><button data-a="xctl" data-v="${esc(c.id)}">Exporter Excel</button>${clos?"":`<button class="pri w" data-a="cctl" data-v="${esc(c.id)}">Clôturer</button>`}</div>
  ${clos?"":`<div class="card" style="margin:8px 0"><b>Contrôle par lot avec les étiquettes</b><div class="mu">Scannez à la suite les codes QR des boîtes et chronos : chacun est noté « Présent » automatiquement. ${nbAcc(c.items.length-k," restant(s)")} à contrôler.</div><div class="row" style="margin-top:6px;gap:8px"><button class="pri w" data-a="ctlscan" data-v="${esc(c.id)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Scanner les étiquettes</button>${k<c.items.length?`<button class="w" data-a="ctlabs" data-v="${esc(c.id)}">Marquer les ${c.items.length-k} restants « Absent »</button>`:""}</div></div>`}
  ${pgRend("ctl",f,i=>{const s=r[i[0]];return `<div class="card"><b>${esc(i[1])}</b><div class="mu">${esc(i[2]||"sans emplacement")}${s?` · <span class="b ${CS[s][1]}">${CS[s][0]}</span>`:""}</div>${clos?"":`<div class="acts">${Object.keys(CS).map(x=>`<button class="sm w ${s===x?"pri":""}" data-a="cset" data-v="${esc(c.id)}" data-k="${esc(i[0])}" data-s="${esc(x)}">${CS[x][0]}</button>`).join("")}</div>`}</div>`},50)||'<p class="mu">Rien à afficher.</p>'}${f.length>150?`<p class="mu">… et ${f.length-150} autres : la liste se renouvelle au fur et à mesure.</p>`:""}`;
}
async function ctlScan(id){
  const c=controles.find(x=>x.id===id);if(!c||c.statut==="clos")return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return toast("L’appareil photo n’est pas accessible sur cet appareil.");
  const dlg=$("#dlg"),att=new Map(c.items.map(i=>[i[0],i]));let ok=0,hors=0,deja=0;
  dlg.innerHTML=`<h2>Contrôle par lot · ${esc(c.num)}</h2><p class="mu" style="margin:0">Visez les étiquettes l’une après l’autre ; l’appareil vibre à chaque lecture.</p><div class="scanbox"><video id="scv" playsinline muted autoplay></video><i></i><b id="scm">Recherche du code…</b></div>
  <div id="ctl_cpt" class="row" style="gap:6px;margin:6px 0"></div><div id="ctl_der" style="max-height:150px;overflow:auto"></div><div class="acts"><button class="pri" data-a="close">Terminer</button></div>`;
  const cpt=()=>{const r=c.res||{},n=Object.keys(r).length;$("#ctl_cpt").innerHTML=`<span class="b ok">${ok} présent${pls(ok)} lus</span><span class="b">${n}/${c.items.length} contrôlés</span>${hors?`<span class="b er">${hors} hors contrôle</span>`:""}${deja?`<span class="b">${deja} déjà notés</span>`:""}`};
  const der=(t,cl)=>{const o=$("#ctl_der");if(o)o.insertAdjacentHTML("afterbegin",`<div class="mu" style="padding:3px 0;border-bottom:1px solid var(--bd);color:${cl||"var(--tx)"}">${t}</div>`)};
  cpt();dlg.showModal();
  let st=null,stop=false,file=[],tw=null;const fin=()=>{stop=true;try{st&&st.getTracks().forEach(t=>t.stop())}catch(e){}if(file.length)ctlEcrire(c,file.splice(0))};
  dlg.addEventListener("close",()=>{fin();render()},{once:true});
  const vus=new Map();
  const lu=txt=>{const now=Date.now();if(vus.has(txt)&&now-vus.get(txt)<3000)return;vus.set(txt,now);const did=scanId(txt);const m=$("#scm");
    if(!did){if(m)m.textContent="Ce code QR n’est pas une étiquette Archives NITA.";return}
    const it=att.get(did),d=docs.find(x=>x.id===did);
    if(!it){hors++;der(`⚠ ${esc(d?d.intitule:"Dossier inconnu")} : hors de ce contrôle${d&&d.empl?" (rangé à « "+esc(d.empl)+" »)":""}`,"var(--er)");try{navigator.vibrate&&navigator.vibrate([40,60,40])}catch(e){}cpt();return}
    if((c.res||{})[did]){deja++;der(`↺ ${esc(it[1])} : déjà noté`);cpt();return}
    c.res={...(c.res||{}),[did]:"p"};ok++;file.push(did);try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}der(`✔ ${esc(it[1])}`,"var(--ok)");if(m)m.textContent="Lu : "+it[1].slice(0,60);cpt();
    clearTimeout(tw);tw=setTimeout(()=>{if(file.length)ctlEcrire(c,file.splice(0))},1500)};
  window.__ctlLu=lu;
  try{st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:1280}},audio:false})}catch(e){if(dlg.open)dlg.close();return toast("Accès à l’appareil photo refusé : autorisez-le dans les réglages du navigateur.")}
  if(stop){fin();return}
  const v=$("#scv");v.srcObject=st;try{await v.play()}catch(e){}
  let det=null;if("BarcodeDetector" in window){try{const f=await BarcodeDetector.getSupportedFormats();if(f.includes("qr_code"))det=new BarcodeDetector({formats:["qr_code"]})}catch(e){}}
  if(!det&&!(await libJsQR())){fin();if(dlg.open)dlg.close();return toast("Lecteur de codes QR indisponible : vérifiez la connexion.")}
  const cv=document.createElement("canvas"),cx=cv.getContext("2d",{willReadFrequently:true});
  const tick=async()=>{if(stop)return;try{if(v.readyState>=2&&v.videoWidth){let txt=null;if(det){const r=await det.detect(v);if(r&&r[0])txt=r[0].rawValue}else{const w=v.videoWidth,h=v.videoHeight,k=Math.min(1,720/Math.max(w,h));cv.width=w*k|0;cv.height=h*k|0;cx.drawImage(v,0,0,cv.width,cv.height);const im=cx.getImageData(0,0,cv.width,cv.height);const r=window.jsQR(im.data,im.width,im.height,{inversionAttempts:"dontInvert"});if(r)txt=r.data}if(txt)lu(txt)}}catch(e){}setTimeout(tick,det?140:200)};
  tick();
}
/* 4.96 : seuls les résultats lus sont écrits (clé par clé) : deux personnes peuvent contrôler en même temps sans s’effacer */
const ctlRes=(id,r)=>{const L=Object.entries(r),out=[];for(let i=0;i<L.length;i+=500)out.push(db.lot(L.slice(i,i+500).map(([k,v])=>({k:"cle",p:"controles/"+id,a:"res",b:k,v}))));return Promise.all(out)};
function ctlEcrire(c,ids){if(!ids.length)return;ctlRes(c.id,Object.fromEntries(ids.map(k=>[k,"p"]))).then(()=>jr("Contrôle par lot (étiquettes)",c.num+" · "+ids.length+accNb(ids.length," présent(s) lu(s)"))).catch(fail)}
async function ctlAbsents(id){const c=controles.find(x=>x.id===id);if(!c||c.statut==="clos")return;const reste=c.items.filter(i=>!(c.res||{})[i[0]]);if(!reste.length)return;
  if(!await ask(`Marquer les ${reste.length} entrée${pls(reste.length)} non scannée${pls(reste.length)} comme « Absent » ? Vous pourrez encore corriger avant de clôturer.`,"Marquer absents"))return;
  const r={...(c.res||{})},nv={};reste.forEach(i=>{r[i[0]]="a";nv[i[0]]="a"});c.res=r;render();try{await ctlRes(id,nv);jr("Contrôle : non scannés marqués absents",c.num+" · "+reste.length)}catch(e){fail(e)}}
/* ---- Recherche vocale (navigateurs compatibles : Chrome, Edge, Safari récents) ---- */
const SRC=window.SpeechRecognition||window.webkitSpeechRecognition;
const micB=id=>SRC?`<button type="button" class="mic" data-mic="${id}" aria-label="Rechercher par la voix" title="Rechercher par la voix"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>`:"";
let MIC=null;
function micGo(id,b){
  if(MIC){try{MIC.stop()}catch(e){}return}
  const i=document.getElementById(id);if(!i||!SRC)return;
  const r=new SRC();r.lang="fr-FR";r.interimResults=true;r.maxAlternatives=1;MIC=r;b.classList.add("on");const av=i.value;
  r.onresult=e=>{let t="";for(const x of e.results)t+=x[0].transcript;t=t.replace(/[.?!]+$/,"").trim();i.value=t;i.dispatchEvent(new Event("input",{bubbles:true}));
    if(e.results[e.results.length-1].isFinal&&id==="qs"){i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}))}};
  r.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed")toast("Micro refusé : autorisez-le dans les réglages du navigateur.");else if(e.error==="no-speech")toast("Je n’ai rien entendu : réessayez.");else if(e.error!=="aborted")toast("Recherche vocale indisponible ("+e.error+").")};
  r.onend=()=>{MIC=null;b.classList.remove("on");if(!i.value&&av)i.value=av};
  try{r.start();toast("Parlez : dites par exemple « factures 2019 ».")}catch(e){MIC=null;b.classList.remove("on")}
}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-mic]");if(b){e.preventDefault();micGo(b.dataset.mic,b)}});
function openCtl(){
  const em=[...new Set(docs.filter(d=>d.statut!=="detruit").map(d=>d.empl||""))].sort(cmp),dirs=[...new Set(docs.map(d=>d.direction))].sort(ocmp);
  $("#dlg").innerHTML=`<h2>Nouveau contrôle</h2><label for="f_ce">Emplacement</label><select id="f_ce"><option value="*">Tous les emplacements</option>${em.map(x=>`<option value="${esc(x)}">${esc(x||"Sans emplacement")}</option>`).join("")}</select>
  <label for="f_cd">Direction</label><select id="f_cd"><option value="">Toutes</option>${dirs.map(x=>`<option>${esc(x)}</option>`).join("")}</select>
  <div class="mu">Chaque entrée de l’inventaire est à vérifier physiquement : présente, absente ou dégradée. Limite : 800 entrées par contrôle.</div>
  <div class="acts"><button class="pri" data-a="savectl">Démarrer</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
}
async function saveCtl(){
  const e=$("#f_ce").value,dn=$("#f_cd").value;
  const a=docs.filter(d=>d.statut!=="detruit"&&(e==="*"||(d.empl||"")===e)&&(!dn||d.direction===dn)).sort((x,y)=>cmp(x.empl||"",y.empl||"")||cmp(x.intitule,y.intitule));
  if(!a.length)return toast("Aucune entrée à contrôler.");
  if(a.length>800)return toast("Trop d’entrées ("+a.length+") : choisissez un emplacement ou une direction.");
  let num;try{num=await freeNum("controles","CTRL",controles)}catch(x){return fail(x)}
  try{await db.doc("controles/"+hid(num)).set({num,statut:"en_cours",date:today(),portee:(e==="*"?"Tous les emplacements":e||"Sans emplacement")+(dn?" · "+dn:""),items:a.map(d=>[d.id,d.intitule+" ("+d.annee+", "+d.service+")",d.empl||""]),res:{},par:P.id||"x"});$("#dlg").close()}catch(x){fail(x)}
}
function setCtl(id,k,s){
  const c=controles.find(x=>x.id===id);if(!c||c.statut==="clos")return;
  c.res={...(c.res||{}),[k]:s};render();
  ctlRes(id,{[k]:s}).catch(fail);
}
async function closeCtl(id){
  const c=controles.find(x=>x.id===id);if(!c)return;
  const reste=c.items.length-Object.keys(c.res||{}).length;
  if(!await ask(reste?`Il reste ${reste} entrée${pls(reste)} non contrôlée${pls(reste)}. Clôturer quand même ?`:"Clôturer ce contrôle ?"))return;
  /* 4.96 : anomalies reportées par lots, puis clôture avec le dernier lot ; en cas de coupure, le contrôle reste ouvert et peut être clôturé à nouveau */
  try{const ups=(c.items||[]).map(i=>[i[0],(c.res||{})[i[0]]]).filter(([id,r])=>r&&docs.some(d=>d.id===id&&d.statut!=="detruit"));
    const ops=ups.map(([did,r])=>({k:"u",p:"docs/"+did,o:{ctl:r==="a"?"absent":r==="d"?"degrade":"",ctlLe:today()}}));ops.push({k:"u",p:"controles/"+id,o:{statut:"clos",clos:today(),closPar:P.id||"x"}});
    for(let i=0;i<ops.length;i+=300)await db.lot(ops.slice(i,i+300));
    jr("Contrôle clôturé",c.num+" · "+nbAcc(ups.filter(([,r])=>r!=="p").length," anomalie(s)"))}catch(e){fail(e)}
}
async function expCtl(id){
  const c=controles.find(x=>x.id===id);if(!c)return;
  if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger. Rechargez la page.");
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const r=c.res||{},n=v=>Object.values(r).filter(x=>x===v).length;
  const aoa=[["NITA SA – Service des Archives"],["Contrôle périodique "+c.num],["Périmètre",c.portee],["Date",fmt(c.date)],["Statut",c.statut==="clos"?"Clos le "+fmt(c.clos):"En cours"],["Présents",n("p")],["Absents",n("a")],["Dégradés",n("d")],["Non contrôlés",c.items.length-Object.keys(r).length],[],["N°","Entrée","Emplacement","Résultat"],...c.items.map((i,j)=>[j+1,i[1],i[2],r[i[0]]?CS[r[i[0]]][0]:"Non contrôlé"]),[],["Contrôleur :","","Visa du Chef de service Archives :"]];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),"Contrôle");
  try{await dl.save({filename:c.num+".xlsx",data:XLSX.write(wb,{bookType:"xlsx",type:"array"})})}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}


/* ---- Fiche, étiquettes et codes QR ---- */
const APP_URL=(location.protocol==="https:"&&!/claude\.ai$/.test(location.hostname))?location.origin+location.pathname:"https://archives-nita.github.io/";
let hashId=(location.hash||"").slice(1);
addEventListener("hashchange",()=>{hashId=(location.hash||"").slice(1);render()});
function qrSvg(text){
  const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount();let d="";
  for(let r=0;r<n;r++){let c=0;while(c<n){if(q.isDark(r,c)){let s=c;while(c<n&&q.isDark(r,c))c++;d+=`M${s},${r}h${c-s}v1h-${c-s}z`}else c++}}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${n+2} ${n+2}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}
function openFiche(id){
  const d=docs.find(x=>x.id===id);if(!d)return;
  {const r=window.FVUES=(window.FVUES||[]).filter(x=>x!==id);r.unshift(id);r.length=Math.min(r.length,6)}   /* 5.41 : dernières fiches ouvertes, en mémoire seulement (rien n’est gardé sur l’appareil) */
  $("#dlg").innerHTML=`<button type="button" class="latclose" data-a="close" aria-label="Replier le panneau" title="Replier le panneau"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><h2>${esc(d.intitule)}</h2>
  <div class="fil" role="navigation" aria-label="Classement"><button type="button" class="lnk" data-a="ffil" data-k="dir" data-d="${esc(d.id)}">${esc(d.direction)}</button> › <button type="button" class="lnk" data-a="ffil" data-k="srv" data-d="${esc(d.id)}">${esc(d.service)}</button> › <button type="button" class="lnk" data-a="ffil" data-k="an" data-d="${esc(d.id)}">${esc(d.annee)}</button>${d.mois?" › "+esc(d.mois):""}</div>
  <div style="margin:8px 0"><span class="b ${d.statut==="detruit"?"er":d.statut==="en_pret"?"wa":"ok"}">${d.statut==="detruit"?"Détruit":d.statut==="en_pret"?"En sortie":"Disponible"}</span> ${cb(d)}</div>
  <dl class="kv"><dt>Cote</dt><dd>${d.cote?`<b>${esc(d.cote)}</b> <button type="button" class="lnk cpc" data-a="cpcote" data-v="${esc(d.cote)}" aria-label="Copier la cote">Copier</button>`:"–"}</dd><dt>Support</dt><dd>${esc(d.type)} · ${nbAcc(esc(d.nb)," unité(s)")}</dd><dt>Emplacement</dt><dd>${esc(d.empl||"–")}</dd><dt>Période</dt><dd>${d.mois?esc(d.mois)+" ":""}${esc(d.annee)}</dd>${(c=>c?`<dt>Conservation</dt><dd>${esc(c[0])} – ${esc(c[1])} (${c[2]?esc(c[2])+" ans":"conservation définitive"})</dd>`:"")(cal(d.cat))}</dl>
  ${d.mots?`<div class="mu">Mots-clés : ${esc(d.mots)}</div>`:""}${d.obs?`<div class="mu">${esc(d.obs)}</div>`:""}
  ${(d.moves&&d.moves.length)?`<h4>Historique des emplacements (${d.moves.length})</h4>`+[...d.moves].reverse().slice(0,10).map(m=>`<div class="mu">${fmt((m.t||"").slice(0,10))} · ${esc(m.de||"—")} → ${esc(m.vers)}${m.nom?" · "+esc(m.nom):""}</div>`).join(""):""}
  ${(()=>{const h=prets.filter(p=>p.docId===d.id).sort((a,b)=>cmp(b.sortie||"",a.sortie||""));return h.length?`<h4>Historique des sorties (${h.length})</h4>`+h.slice(0,10).map(p=>`<div class="mu">${fmt(p.sortie)} → ${p.statut==="annule"?"annulée":p.retour?fmt(p.retour):"en cours"} · ${esc(p.demandeur)} (${esc(p.service)}) · ${esc(p.mode)}</div>`).join(""):""})()}
  ${P.admin&&window.GEDSB?`<details class="vh" data-id="${esc(d.id)}"><summary>Historique des modifications</summary><div class="vhl mu">Chargement…</div></details>`:""}
  <div class="fsec" id="fsec" hidden><button class="w" data-a="mloc" data-v="${esc(d.id)}">Changer l’emplacement</button><button class="w" data-a="dup" data-v="${esc(d.id)}">Dupliquer</button><button class="w" data-a="copie" data-v="${esc(d.id)}">Délivrer une reproduction</button><button data-a="fprint" data-v="${esc(d.id)}">Imprimer la fiche</button><button data-a="lab1" data-v="${esc(d.id)}">Étiquette</button></div>
  <div class="acts">${d.ctl?`<button class="w" data-a="found" data-v="${esc(d.id)}">Marquer retrouvé / en bon état</button>`:""}${d.statut==="disponible"?`<button class="pri w" data-a="flend" data-v="${esc(d.id)}">Prêter / consulter</button>`:""}${d.statut==="en_pret"?(pr=>pr?`<button class="pri w" data-fb="${esc(pr.id)}">Enregistrer le retour</button>`:"")(prets.find(x=>x.docId===d.id&&x.statut==="en_cours")):""}${!P.arch&&d.statut==="disponible"?`<button class="pri rq" data-a="fdem" data-v="${esc(d.id)}" title="Demander ce document en prêt (date de retour à indiquer)">Prêt</button>`:""}<button class="w" data-a="fedit" data-v="${esc(d.id)}">Modifier</button><button type="button" class="fsecb" data-fsec aria-expanded="false" aria-controls="fsec">Autres actions</button><button data-a="close">Fermer</button></div>`;
  $("#dlg").classList.toggle("lat",matchMedia("(min-width:1100px)").matches);if(!$("#dlg").open)$("#dlg").showModal();
  {const ae=document.activeElement;if(ae&&ae.tagName==="SUMMARY")ae.blur()}
}
function topStats(){
  const y=new Date().getFullYear(),c={},s={};
  prets.forEach(p=>{if(!String(p.sortie||"").startsWith(String(y)))return;c[p.docId]=(c[p.docId]||0)+1;s[p.service]=(s[p.service]||0)+1});
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,5),D=top(c),S=top(s);
  if(!D.length)return"";
  return `<h2 style="margin-top:16px">Consultations ${y}</h2><div class="card"><h4 aria-level="3">Documents les plus demandés</h4>${D.map(([id,n])=>{const d=docs.find(x=>x.id===id);return `<div class="top"><span>${d?esc(d.intitule):"Document supprimé"}</span><b>${n}</b></div>`}).join("")}<h4 aria-level="3">Services demandeurs</h4>${S.map(([k,n])=>`<div class="top"><span>${esc(k)}</span><b>${n}</b></div>`).join("")}</div>`;
}
async function ficheDoc(id){
  const d=docs.find(x=>x.id===id);if(!d)return;
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const logo=(document.querySelector(".hd img")||{}).src||"",c=cal(d.cat),hist=prets.filter(p=>p.docId===d.id).sort((a,b)=>cmp(b.sortie||"",a.sortie||""));
  const row=(k,v)=>`<tr><th>${k}</th><td>${v||"–"}</td></tr>`;
  const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Fiche ${esc(d.cote||d.intitule)}</title><style>body{font:14px Arial,sans-serif;color:#111;max-width:760px;margin:24px auto;padding:0 16px}img{height:48px}h1{font-size:20px;margin:10px 0}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #999;padding:6px 8px;text-align:left;vertical-align:top}th{width:32%;background:#eef}.s{margin-top:44px;display:flex;gap:40px}.s div{flex:1;border-top:1px solid #333;padding-top:4px;font-size:12px}@media print{button{display:none}}</style><body><button onclick="print()">Imprimer</button> ${logo?`<img src="${logo}">`:""}<h1>Fiche d’entrée d’archives</h1><table>${row("Cote",esc(d.cote))}${row("Intitulé",esc(d.intitule))}${row("Direction › service",esc(d.direction)+" › "+esc(d.service))}${row("Année",d.annee+(d.mois?" · "+esc(d.mois):""))}${row("Support",esc(d.type)+" · "+d.nb+accNb(d.nb," unité(s)"))}${row("Emplacement",esc(d.empl))}${row("Conservation",c?esc(c[1])+" · "+SORT[c[3]]+(fin(d)?" · jusqu’à fin "+fin(d):""):"Non classée")}${row("Statut",d.statut==="detruit"?"Détruit"+(d.pv?" · "+esc(d.pv):""):d.statut==="en_pret"?"En sortie":"Disponible")}${d.ctl?row("Dernier contrôle",d.ctl==="absent"?"Introuvable":"Dégradé"):""}${row("Mots-clés",esc(d.mots))}${row("Observations",esc(d.obs))}</table><h3>Historique des sorties (${hist.length})</h3>${hist.length?`<table><tr><th>Sortie</th><th>Retour</th><th>Demandeur</th><th>Service</th><th>Mode</th></tr>${hist.map(p=>`<tr><td>${fmt(p.sortie)}</td><td>${p.statut==="annule"?"annulée":p.retour?fmt(p.retour):"en cours"}</td><td>${esc(p.demandeur)}</td><td>${esc(p.service)}</td><td>${esc(p.mode)}</td></tr>`).join("")}</table>`:"<p>Aucune sortie enregistrée.</p>"}<p>Édité le ${fmt(today())}.</p><div class="s"><div>Archiviste</div><div>Chef du Service Archivage</div></div></body></html>`;
  try{await dl.save({filename:"fiche-"+String(d.cote||d.id).replace(/[^\w-]+/g,"_")+".html",data:html})}catch(e){if(!e||e.code!=="declined")toast("Enregistrement impossible : "+(e&&e.message||e))}
}
document.addEventListener('change',e=>{const c=e.target;if(c&&c.classList&&c.classList.contains('psel')){c.checked?PS.add(c.value):PS.delete(c.value);psBar()}});
let SMP=null;try{PF.use("sample").then(s=>{SMP=s;const b=$("#nia");if(b&&s)b.style.display=""}).catch(()=>{})}catch(e){}
let ASSETS=null;try{PF.use("assets").then(a=>{ASSETS=a;const e=$("#cfwrap");if(e)e.style.display=a?"":"none"}).catch(()=>{})}catch(e){}
let iaTurns=[],iaCur="",iaBusy=false,iaCtl=null,iaDraft="",iaSug=[],iaSugMsg="";
const iaRules="Tu es l’assistant du Service Archivage de NITA SA (Niamey, Niger). Tu réponds en français, de façon concise et concrète, uniquement à partir des données d’inventaire obtenues avec les outils fournis. Si une donnée manque, dis-le. N’invente jamais de chiffre, de cote ni de règle. Tu consultes seulement : tu ne peux rien modifier.";
const iaTools=()=>[
 {name:"statistiques",description:"Compte les entrées et unités d’inventaire, regroupées par direction, service, annee, type, statut, cat (catégorie de conservation) ou empl (emplacement).",inputSchema:{type:"object",properties:{par:{type:"string",enum:["direction","service","annee","type","statut","cat","empl"]}},required:["par"]},execute:({par})=>{const m={};docs.forEach(d=>{const k=String(d[par]??"")||"(vide)";m[k]=m[k]||{entrees:0,unites:0};m[k].entrees++;m[k].unites+=+d.nb||0});return{total_entrees:docs.length,total_unites:docs.reduce((n,d)=>n+(+d.nb||0),0),groupes:m}}},
 {name:"rechercher",description:"Cherche des entrées par texte (intitulé, cote, mots-clés, emplacement, observations) avec filtres facultatifs. Renvoie au plus 30 entrées et le nombre total trouvé.",inputSchema:{type:"object",properties:{texte:{type:"string"},direction:{type:"string"},service:{type:"string"},annee:{type:"integer"},statut:{type:"string"}}},execute:a=>{const q=norm(a.texte||""),r=docs.filter(d=>(!q||norm([d.intitule,d.cote,d.mots,d.empl,d.obs,d.service,d.direction].join(" ")).includes(q))&&(!a.direction||norm(d.direction).includes(norm(a.direction)))&&(!a.service||norm(d.service).includes(norm(a.service)))&&(!a.annee||+d.annee===a.annee)&&(!a.statut||d.statut===a.statut));return{trouvees:r.length,entrees:r.slice(0,30).map(d=>({cote:d.cote||"",intitule:d.intitule,annee:d.annee,type:d.type,nb:d.nb,emplacement:d.empl||"",statut:d.statut,categorie:d.cat||""}))}}},
 {name:"echeances",description:"Situation de conservation : entrées à éliminer, à évaluer, échues dans 6 mois, et non classées.",inputSchema:{type:"object",properties:{}},execute:()=>({a_eliminer:docs.filter(echu).length,a_evaluer:docs.filter(aeval).length,echeance_6_mois:docs.filter(bientot).length,sans_categorie:docs.filter(d=>!d.cat).length,exemples_a_eliminer:docs.filter(echu).slice(0,10).map(d=>d.intitule+" ("+d.annee+")")})},
 {name:"activite",description:"Prêts, demandes, versements et listes de destruction : compteurs.",inputSchema:{type:"object",properties:{}},execute:()=>({sorties_en_cours:prets.filter(p=>p.statut==="en_cours").length,en_retard:prets.filter(p=>p.statut==="en_cours"&&late(p)).length,demandes_a_valider:demandes.filter(x=>x.statut==="a_valider").length,demandes_validees_a_traiter:demandes.filter(x=>x.statut==="validee").length,versements:versements.length,versements_a_controler:versements.filter(x=>x.statut==="a_controler").length,listes_de_destruction:destr.length,copies_envoyees:copies.length})}
];
function iaPaint(){
  const o=$("#ichat");if(!o)return;
  o.innerHTML=iaTurns.map(t=>`<div class="card"><b>${t.role==="user"?"Vous":"Assistant"}</b><div style="white-space:pre-wrap">${esc(t.content)}</div></div>`).join("")+(iaBusy?`<div class="card"><b>Assistant</b><div style="white-space:pre-wrap">${iaCur?esc(iaCur):"Réflexion…"}</div></div>`:"");
  const b=$("#iask");if(b)b.disabled=iaBusy;const s=$("#istop");if(s)s.style.display=iaBusy?"":"none";
}
function iaPaintSug(){
  const o=$("#isug");if(!o)return;
  const lab=c=>{const x=CAL.find(y=>y[0]===c);return x?x[1]:c};
  o.innerHTML=(iaSugMsg?`<p class="mu">${esc(iaSugMsg)}</p>`:"")+iaSug.map((x,i)=>{const d=docs.find(y=>y.id===x.id);return d?`<label style="display:block;margin:6px 0"><input type="checkbox" class="isk" data-i="${esc(i)}" ${x.conf==="haute"?"checked":""}> ${esc(d.intitule)} (${esc(d.annee)}) → <b>${esc(x.cat)}</b> ${esc(lab(x.cat))} <span class="mu">· confiance ${esc(x.conf)}</span></label>`:""}).join("")+(iaSug.length?`<div class="row"><button class="pri w" data-a="iapply">Appliquer les suggestions cochées</button></div>`:"");
}
function iaView(){
  return `<p class="mu">Posez une question sur l’inventaire, les prêts ou les échéances. L’assistant consulte les données sans rien modifier. Chaque question utilise votre propre compte Claude.</p>
  <div id="ichat"></div>
  <textarea id="iq" rows="3" placeholder="Ex. : combien d’entrées de 2019 sont à l’Étagère 1 ?">${esc(iaDraft)}</textarea>
  <div class="row"><button class="pri" id="iask" data-a="iask">Demander</button><button id="istop" data-a="istop" style="display:none">Arrêter</button><button data-a="iclr">Nouvelle conversation</button></div>
  <h2 style="margin-top:18px">Classement assisté</h2><p class="mu">L’IA propose une catégorie de conservation pour les entrées non classées (40 à la fois). Rien n’est appliqué sans votre validation.</p>
  <div class="row"><button class="w" data-a="isug">Suggérer des catégories</button></div><div id="isug"></div>`;
}
async function iaAsk(){
  const q=(($("#iq")||{}).value||"").trim();if(!q||iaBusy||!SMP)return;
  iaTurns.push({role:"user",content:q});iaDraft="";const iq=$("#iq");if(iq)iq.value="";iaCur="";iaBusy=true;iaCtl=new AbortController();iaPaint();
  let h=iaTurns.slice(-9);while(h.length&&h[0].role!=="user")h.shift();
  try{
    const {text}=await SMP([{role:"user",content:iaRules},{role:"assistant",content:"Compris."},...h],{tools:iaTools(),cache:false,signal:iaCtl.signal,onText:({text})=>{iaCur=text;iaPaint()}});
    iaTurns.push({role:"assistant",content:text});
  }catch(e){
    const m={not_granted:"Accès refusé : autorisez l’assistant pour l’utiliser.",rate_limited:"Trop de demandes : réessayez dans un moment."}[e&&e.code];
    const part=(e&&e.text)||iaCur||"";
    iaTurns.push({role:"assistant",content:(part?part+"\n\n":"")+(e&&e.code==="cancelled"?"(arrêté)":(m||"L’assistant n’a pas pu répondre ("+(e&&e.code||"erreur")+")."))});
  }finally{iaBusy=false;iaCtl=null;iaCur="";iaPaint()}
}
async function iaSuggest(){
  if(!SMP||iaBusy)return;
  const cand=docs.filter(d=>!d.cat&&d.statut!=="detruit").slice(0,40);
  if(!cand.length){iaSug=[];iaSugMsg="Toutes les entrées sont déjà classées.";iaPaintSug();return}
  iaBusy=true;iaSug=[];iaSugMsg="Analyse de "+cand.length+" entrées…";iaPaintSug();
  const cal=CAL.map(c=>c[0]+" = "+c[1]+" ("+c[2]+" ans)").join(" ; ");
  const prompt=`Classe chaque entrée d’inventaire d’archives dans UNE catégorie du calendrier de conservation ci-dessous. Réponds uniquement par un tableau JSON d’objets {"id":"...","cat":"CODE","confiance":"haute|moyenne|faible"}. Si aucune catégorie ne convient, mets "cat":"". Ne devine pas : mets une confiance faible en cas de doute.\n\nCALENDRIER : ${cal}\n\nENTRÉES :\n`+cand.map(d=>JSON.stringify({id:d.id,intitule:d.intitule,annee:d.annee,type:d.type,direction:d.direction})).join("\n");
  try{
    const r=await SMP.json(prompt,{cache:false}),ok=new Set(CAL.map(c=>c[0])),ids=new Set(cand.map(d=>d.id));
    iaSug=(Array.isArray(r)?r:[]).filter(x=>x&&ids.has(x.id)&&ok.has(x.cat)).map(x=>({id:x.id,cat:x.cat,conf:["haute","moyenne","faible"].includes(x.confiance)?x.confiance:"faible"}));
    iaSugMsg=iaSug.length+accNb(iaSug.length," suggestion(s) sur ")+cand.length+" entrées. Vérifiez avant d’appliquer ; seules celles de confiance haute sont cochées.";
  }catch(e){iaSug=[];iaSugMsg="Suggestions impossibles ("+((e&&e.code)||"erreur")+")."}
  finally{iaBusy=false;iaPaintSug();iaPaint()}
}
async function iaApply(){
  const sel=[...document.querySelectorAll(".isk:checked")].map(e=>iaSug[+e.dataset.i]).filter(Boolean);
  if(!sel.length)return toast("Cochez au moins une suggestion.");
  if(!await ask("Appliquer la catégorie proposée à "+sel.length+accNb(sel.length," entrée(s) ?")))return;
  try{
    for(let i=0;i<sel.length;i+=200)await db.lot(sel.slice(i,i+200).map(s=>({k:"u",p:"docs/"+s.id,o:{cat:s.cat}})));
    jr("Catégories suggérées par l’IA appliquées",sel.length+accNb(sel.length," entrée(s)"));
    const done=new Set(sel.map(s=>s.id));iaSug=iaSug.filter(s=>!done.has(s.id));iaSugMsg=sel.length+accNb(sel.length," entrée(s) classée(s).");iaPaintSug();toast(sel.length+accNb(sel.length," entrée(s) classée(s)."));
  }catch(e){fail(e)}
}
let copies=[];
let MC=null,MCt=0;
async function mcLoad(){if(MC&&Date.now()-MCt<60000)return;MCt=Date.now();const sb=gsb();if(!sb)return;try{const {data}=await sb.rpc("mes_copies");MC=data||[];if(tab==="pret")render()}catch(e){}}
const dtFr=t=>t?new Date(t).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
function mcLigne(x){if(!MC){mcLoad();return ""}const c=MC.find(m=>m.demande_id===x.id);if(!c)return "";return c.lien?`<div class="card" style="margin-top:6px;border-color:var(--ok)"><b>Copie disponible</b><div class="mu">Envoyée le ${esc(dtFr(c.cree_le))} · ${c.telecharge_nb}/${c.max_ouvertures} ouverture${pls(c.max_ouvertures)} · jusqu’au ${esc(dtFr(c.expire_le))}${c.lecture_seule?" · lecture seule":""}</div><button class="pri" style="width:100%;margin-top:6px" data-cvo="${esc((c.lien.split("copie=")[1]||""))}">Ouvrir la reproduction</button></div>`:`<div class="mu" style="margin-top:6px">Copie envoyée le ${esc(dtFr(c.cree_le))} · ${c.fichier_supprime_le?"fichier supprimé":"lien expiré"} : demandez une nouvelle copie si besoin.</div>`}
function mcHTML(){if(!MC){mcLoad();return ""}if(!MC.length)return "";const ok=MC.filter(c=>c.lien),ko=MC.filter(c=>!c.lien);
  const carte=c=>`<div class="card" style="${c.lien?"border-color:var(--ok)":""}"><div class="top"><b>${esc(c.piece)}</b>${c.lien?`<span class="b ok">Disponible</span>`:`<span class="b">${c.fichier_supprime_le?"Supprimée":c.telecharge_nb>=c.max_ouvertures?"Ouvertures épuisées":"Expirée"}</span>`}</div><div class="mu">${esc(c.chrono||"")}</div><div class="mu">Reçue le ${esc(dtFr(c.cree_le))}${c.lien?` · ${c.telecharge_nb}/${c.max_ouvertures} ouverture${pls(c.max_ouvertures)} · jusqu’au ${esc(dtFr(c.expire_le))}`:""}${c.lecture_seule?" · lecture seule":""}</div>${c.lien?`<button class="pri" style="width:100%;margin-top:8px" data-cvo="${esc(c.lien.split("copie=")[1]||"")}">Ouvrir la reproduction</button>`:`<div class="mu" style="font-size:12px">Besoin de la revoir ? Faites une nouvelle demande de reproduction.</div>`}</div>`;
  return `<h2 style="margin-top:12px">Mes reproductions (${ok.length} disponible${ok.length>1?"s":""})</h2>${ok.map(carte).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune reproduction disponible pour le moment.</div></div></div>'}${ko.length?`<details style="margin:6px 0"><summary class="mu" style="cursor:pointer">Reproductions expirées (${ko.length})</summary>${ko.map(carte).join("")}</details>`:""}`}
/* ---- Demande de reproduction (agents et responsables) – 4.99 : identité reprise du compte, fonction, une ou plusieurs pièces ;
   chaque pièce devient une demande (validation et délivrance pièce par pièce) ; seuls les chronos du périmètre du compte sont proposés,
   et le serveur refuse tout chrono hors périmètre ---- */
let DC={me:null};
const dpRow=()=>`<div class="dpr card" style="margin:6px 0;padding:10px">
  <div class="top" style="margin-bottom:4px"><b class="dpn">Pièce</b><button type="button" class="sm" data-dpdel="1" aria-label="Retirer cette pièce">Retirer</button></div>
  <label>Chrono (dossier) où se trouve la pièce<input class="dp_q" autocomplete="off" placeholder="Nom du chrono, cote ou année…"></label><input type="hidden" class="dp_doc"><div class="dp_sel"></div><div class="dp_lst clst"></div>
  <label>Pièce souhaitée<input class="dp_p" maxlength="300" placeholder="Ex. : facture n° 245 du 12/03/2025"></label></div>`;
function dpNum(){document.querySelectorAll("#dp_lst .dpr").forEach((r,i,a)=>{const n=r.querySelector(".dpn");if(n)n.textContent=a.length>1?"Pièce "+(i+1):"Pièce";const x=r.querySelector("[data-dpdel]");if(x)x.hidden=a.length<2});const c=$("#dp_nb");if(c){const k=document.querySelectorAll("#dp_lst .dpr").length;c.textContent=k>1?k+" pièces : une demande par pièce, validée et délivrée séparément.":""}}
function dpAdd(){const b=$("#dp_lst");if(!b)return;if(b.querySelectorAll(".dpr").length>=10)return toast("10 pièces au plus par envoi.");b.insertAdjacentHTML("beforeend",dpRow());dpNum();const q=b.lastElementChild.querySelector(".dp_q");if(q)q.focus()}
function dpFill(r,q){const o=r.querySelector(".dp_lst");if(!o)return;const k=norm(q||"").trim();if(!k){o.innerHTML="";return}
  const mots=k.split(/\s+/).filter(Boolean),a=[];for(const d of docs){if(d.statut!=="detruit"&&(t=>mots.every(m=>t.includes(m)))(srchKey(d))){a.push(d);if(a.length>=20)break}}
  o.innerHTML=a.length?a.map(d=>`<button type="button" class="csug" data-dpdoc="${esc(d.id)}"><b>${esc(d.intitule)}</b><span class="mu">${esc(d.cote||"")}${d.annee?" · "+esc(d.annee):""}${d.service?" · "+esc(d.service):""}</span></button>`).join(""):'<div class="mu" style="padding:8px">Aucun chrono de votre périmètre ne correspond.</div>'}
function dpPick(r,id){const d=docs.find(x=>x.id===id);if(!d)return;r.querySelector(".dp_doc").value=d.id;r.querySelector(".dp_lst").innerHTML="";r.querySelector(".dp_q").style.display="none";
  r.querySelector(".dp_sel").innerHTML=`<div class="csel"><span><b>${esc(d.intitule)}</b><span class="mu">${esc(d.cote||"")}${d.annee?" · "+esc(d.annee):""}${d.service?" · "+esc(d.service):""}</span></span><button type="button" class="sm" data-dpx="1">Changer</button></div>`;const p=r.querySelector(".dp_p");if(p&&!p.value)p.focus()}
document.addEventListener("input",e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("dp_q")){const r=t.closest(".dpr");if(r)dpFill(r,t.value)}});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target;if(!t)return;const r=t.closest(".dpr");if(!r)return;
  const c=t.closest("[data-dpdoc]");if(c){dpPick(r,c.dataset.dpdoc);return}
  if(t.closest("[data-dpx]")){r.querySelector(".dp_doc").value="";r.querySelector(".dp_sel").innerHTML="";const q=r.querySelector(".dp_q");q.style.display="";q.value="";q.focus();return}
  if(t.closest("[data-dpdel]")){r.remove();dpNum()}});
async function openDemCopie(){
  $("#dlg").innerHTML=`<h2>Demande de reproduction</h2><div class="mu">Le Service Archivage scanne la ou les pièces voulues et vous les délivre en copie numérique, par e-mail et dans « Mes reproductions ».</div>
  <h3 style="margin:12px 0 4px">Demandeur</h3>
  <div id="dc_moi" class="card" style="margin:4px 0"><div class="mu">Chargement de votre compte…</div></div>
  <h3 style="margin:12px 0 4px">Pièce(s) souhaitée(s)</h3><div class="mu" id="dc_per" style="font-size:12px"></div>
  <div id="dp_lst">${dpRow()}</div>
  <div class="row" style="margin-top:4px"><button type="button" class="sm" data-a="dpadd">+ Ajouter une autre pièce</button><span class="mu" id="dp_nb" aria-live="polite"></span></div>
  <label for="f_dcm">Motif de la demande</label><input id="f_dcm" maxlength="300" placeholder="Ex. : contrôle fiscal, réclamation client…">
  <label for="f_dcs">Date souhaitée</label><input id="f_dcs" type="date" min="${today()}" value="${today()}">
  <div class="mu" style="font-size:12px;margin-top:6px">Votre chef de service valide la demande, puis le Service Archivage délivre la copie. Elle porte votre nom, ne s’ouvre qu’avec votre compte (3 ouvertures pendant 3 jours) ; un document confidentiel se lit seulement dans l’application.</div>
  <div class="acts"><button class="pri" data-a="savedemcopie">Envoyer la demande</button><button data-a="close">Annuler</button></div>`;
  if(!$("#dlg").open)$("#dlg").showModal();dpNum();
  let m=null;try{const {data}=await gsb().from("members").select("nom,prenom,perim_dir,perim_srv").eq("user_id",P.id).maybeSingle();m=data}catch(e){}
  let poste="";try{poste=localStorage.getItem("nita_poste")||""}catch(e){}
  DC.me={nom:((m&&((m.prenom||"")+" "+(m.nom||"")).trim())||P.name||""),srv:(m&&(m.perim_srv||m.perim_dir))||"",dir:(m&&m.perim_dir)||"",poste};
  const o=$("#dc_moi");if(o)o.innerHTML=`<label>Nom et prénom<input id="f_dcnom" value="${esc(DC.me.nom)}" readonly aria-readonly="true" title="Repris de votre compte"></label>
    ${DC.me.srv?`<label>Service<input value="${esc(DC.me.srv)}${DC.me.dir&&DC.me.dir!==DC.me.srv?" – "+esc(DC.me.dir):""}" readonly aria-readonly="true" title="Repris de votre compte"></label>`:`<label for="f_dcsv">Service</label><input id="f_dcsv" list="dl_srv">`}
    <label for="f_dcpo">Fonction</label><input id="f_dcpo" maxlength="120" value="${esc(poste)}" placeholder="Ex. : comptable, chargé de clientèle…" autocomplete="organization-title">
    <div class="mu" style="font-size:12px">Nom et service repris de votre compte : demandez au Service Archivage de les corriger si besoin.</div>`;
  const pz=$("#dc_per");if(pz)pz.textContent=DC.me.srv?"Seuls les chronos de votre périmètre ("+DC.me.srv+") sont proposés.":"Seuls les chronos auxquels votre compte a accès sont proposés.";
  setTimeout(()=>{const q=document.querySelector("#dp_lst .dp_q");if(q)q.focus()},60);
}
async function saveDemCopie(){
  const g=k=>String(($("#f_"+k)||{}).value||"").trim();
  const me=DC.me||{nom:P.name||"",srv:""},srv=me.srv||g("dcsv"),fonction=g("dcpo");
  const R=[...document.querySelectorAll("#dp_lst .dpr")].map((r,i)=>({i:i+1,id:r.querySelector(".dp_doc").value,p:r.querySelector(".dp_p").value.trim().slice(0,300)})).filter(x=>x.id||x.p);
  if(!R.length)return toast("Choisissez le chrono et indiquez la pièce souhaitée.");
  const k1=R.find(x=>!x.id||!docs.some(d=>d.id===x.id));if(k1)return toast((R.length>1?"Pièce "+k1.i+" : ":"")+"choisissez le chrono dans la liste.");
  const k2=R.find(x=>!x.p);if(k2)return toast((R.length>1?"Pièce "+k2.i+" : ":"")+"indiquez la pièce souhaitée.");
  if(!fonction)return toast("Indiquez votre fonction.");
  if(!srv)return toast("Indiquez votre service.");
  if(!g("dcm"))return toast("Indiquez le motif de la demande.");
  try{localStorage.setItem("nita_poste",fonction)}catch(e){}
  const grp=R.length>1?"rp"+Math.random().toString(36).slice(2,10):"",b=$("[data-a=savedemcopie]");if(b)b.disabled=true;let ok=0,err=null;
  for(const x of R){const d=docs.find(y=>y.id===x.id),item={id:d.id,label:`${d.intitule} (${d.annee}, ${d.service})`};
    try{await db.collection("demandes").doc().set({docId:d.id,docLabel:item.label,items:[item],nom:me.nom,srv,poste:fonction,fonction,mode:"Copie scannée",objet:x.p,motif:g("dcm"),sou:g("dcs")||today(),statut:"a_valider",par:P.id||"x",creeLe:today(),...(grp?{grp,grpN:R.length,grpI:x.i}:{})});ok++;
      jr("Demande de reproduction",x.p+" · "+d.intitule+" · "+me.nom+" ("+srv+")")}catch(e){err=e;break}}
  if(b)b.disabled=false;
  if(err){if(!ok)return fail(err);toast(ok+accNb(ok," pièce(s) sur ")+R.length+accNb(R.length," envoyée(s) ; la suite a été refusée : ")+((err&&err.message)||err));$("#dlg").close();return}
  $("#dlg").close();toast(ok>1?ok+" demandes de reproduction envoyées (une par pièce). Vous serez prévenu par e-mail dès qu’elles seront prêtes.":"Demande de reproduction envoyée. Vous serez prévenu par e-mail dès qu’elle sera prête.")}
let CJ={per:"30",du:"",au:"",qui:"",q:"",rows:null,t:0,busy:false};
const dPlus=(s,n)=>{const d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return ymd(d)};
function cjBornes(){const t=today();return CJ.per==="jour"?[t,t]:CJ.per==="7"?[dPlus(t,-6),t]:CJ.per==="30"?[dPlus(t,-29),t]:CJ.per==="mois"?[t.slice(0,8)+"01",t]:CJ.per==="perso"?[CJ.du||null,CJ.au||null]:[null,null]}
async function cjLoad(force){if(!P.arch||CJ.busy)return;if(!force&&CJ.rows&&Date.now()-CJ.t<30000)return;const sb=gsb();if(!sb)return;CJ.busy=true;try{const [du,au]=cjBornes();const {data,error}=await sb.rpc("copies_journal_liste",{p_du:du,p_au:au});if(!error){CJ.rows=data||[];CJ.t=Date.now()}}catch(e){}finally{CJ.busy=false}const el=$("#cjbox");if(el)el.innerHTML=cjCorps()}
const cjQui=r=>r.dem_uid||("n:"+norm(r.demandeur||""));
function cjFiltre(){const k=norm(CJ.q||"");return (CJ.rows||[]).filter(r=>(!CJ.qui||cjQui(r)===CJ.qui)&&(!k||norm([r.demandeur,r.service,r.piece,r.chrono,r.canal,r.envoye_par_nom,r.dem_email].join(" ")).includes(k)))}
function cjStatut(r){if(r.telecharge_nb>0)return [`Ouverte ${r.telecharge_nb}/${r.max_ouvertures||3} · 1re le ${dtFr(r.premier_telecharge)}`,"ok"];if(r.fichier_supprime_le)return ["Fichier supprimé (90 jours)","mu"];if(!r.jeton)return [r.canal==="WhatsApp"?"Envoyée par WhatsApp":"Envoyée","wa"];if(new Date(r.expire_le)<new Date())return [r.canal==="WhatsApp"?"Partagée par WhatsApp · lien non ouvert":"Lien expiré sans ouverture","er"];if(r.canal==="WhatsApp")return ["Partagée par WhatsApp","wa"];return [`En attente (lien jusqu’au ${dtFr(r.expire_le)})`,"wa"]}
function cjHTML(){setTimeout(()=>cjLoad(false),0);
  const P2=[["jour","Aujourd’hui"],["7","7 jours"],["30","30 jours"],["mois","Ce mois"],["tout","Tout"],["perso","Période…"]];
  return `<h2 style="margin-top:16px">Registre des reproductions délivrées</h2><div class="mu" style="margin-bottom:6px">Toutes les reproductions (copies scannées) délivrées, à qui et quand. Les traces restent même après la suppression des fichiers (90 jours).</div>
  <div class="row seg" role="group" aria-label="Période" style="flex-wrap:wrap">${P2.map(([v,l])=>`<button class="sm ${CJ.per===v?"pri":""}" aria-pressed="${CJ.per===v}" data-cjp="${v}">${l}</button>`).join("")}</div>
  <div class="row" id="cj_perso" style="gap:8px;margin-top:6px;${CJ.per==="perso"?"":"display:none"}"><label style="flex:1">Du<input type="date" id="cj_du" value="${esc(CJ.du)}"></label><label style="flex:1">Au<input type="date" id="cj_au" value="${esc(CJ.au)}"></label></div>
  <div class="row" style="gap:8px;margin-top:6px"><select id="cj_qui" style="flex:1"></select><input id="cj_q" placeholder="Rechercher (pièce, chrono, service…)" value="${esc(CJ.q)}" style="flex:1"></div>
  <div id="cjbox">${CJ.rows?cjCorps():'<div class="sk" style="height:90px;margin-top:8px"></div>'}</div>`}
function cjCorps(){
  const qs=$("#cj_qui");if(qs&&CJ.rows){const m=new Map();CJ.rows.forEach(r=>{const k=cjQui(r);if(!m.has(k))m.set(k,{n:r.demandeur,s:r.service,c:0});m.get(k).c++});qs.innerHTML=`<option value="">Tous les utilisateurs</option>`+[...m.entries()].sort((a,b)=>cmp(a[1].n,b[1].n)).map(([k,v])=>`<option value="${esc(k)}" ${k===CJ.qui?"selected":""}>${esc(v.n)}${v.s?" ("+esc(v.s)+")":""} – ${v.c}</option>`).join("");if(CJ.qui&&!m.has(CJ.qui)){CJ.qui=""}}
  const L=cjFiltre();if(!L.length)return '<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune reproduction délivrée sur cette période.</div></div></div>';
  const lien=L.filter(r=>r.jeton),tel=lien.filter(r=>r.telecharge_nb>0),dl=L.filter(r=>r.demande_le).map(r=>(new Date(r.cree_le)-new Date(r.demande_le))/3600000).filter(h=>h>=0);
  const par=new Map();L.forEach(r=>{const k=r.service||r.direction||"Sans service";par.set(k,(par.get(k)||0)+1)});
  const tu=(v,l)=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
  return `<div class="kpis" style="margin-top:8px">${tu(L.length,"reproductions")}${tu(new Set(L.map(cjQui)).size,"destinataires")}${tu(lien.length?Math.round(tel.length*100/lien.length)+" %":"–","liens ouverts")}${tu(dl.length?(dl.reduce((a,b)=>a+b,0)/dl.length<48?Math.round(dl.reduce((a,b)=>a+b,0)/dl.length)+" h":Math.round(dl.reduce((a,b)=>a+b,0)/dl.length/24)+" j"):"–","délai moyen demande → envoi")}</div>
  <div class="mu" style="margin:6px 0">Par service : ${[...par.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>esc(k)+" ("+v+")").join(" · ")}</div>
  <div class="row" style="gap:8px;margin:4px 0 8px"><button class="sm pri" data-a="cjpdf">Télécharger le registre (PDF)</button><button class="sm" data-a="cjx">Exporter en Excel</button><button class="sm" data-a="cjr">Actualiser</button></div>
  ${pgRend("cj",L,r=>{const [st,cl]=cjStatut(r);return `<div class="card"><div class="top"><b>${esc(r.piece)}</b><span class="b ${cl}">${esc(st)}</span></div>
    <div class="mu">${esc(dtFr(r.cree_le))} · à <b>${esc(r.demandeur)}</b>${r.service?" ("+esc(r.service)+")":""}${r.dem_email?" · "+esc(r.dem_email):""}</div>
    <div class="mu">${esc(r.chrono||"")} · ${esc(r.canal)}${r.envoye_par_nom?" · par "+esc(r.envoye_par_nom):""}${r.demande_id?" · suite à une demande":""}</div>
    ${r.sensible||r.hors_perimetre||r.refus_nb||r.lecture_seule?`<div class="mu">${r.lecture_seule?'<span class="b wa">Lecture seule</span> ':r.sensible?'<span class="b wa">Confidentiel</span> ':""}${r.refus_nb?`<span class="b er">${r.refus_nb} tentative${pls(r.refus_nb)} refusée${pls(r.refus_nb)}</span> `:""}${r.hors_perimetre?`<span class="b er">Hors périmètre</span> ${esc(r.motif||"")}`:""}</div>`:""}
    ${r.jeton?`<div class="mu">${r.dernier_appareil?"Dernière ouverture : "+esc(dtFr(r.dernier_telecharge))+" · "+esc(r.dernier_appareil)+" · ":""}<button class="sm" data-cjc="${esc(r.id)}">Voir les consultations</button></div><div id="cjc_${esc(r.id)}"></div>`:""}</div>`},50)}${L.length>200?`<p class="mu">200 premières lignes affichées sur ${L.length} : exportez en Excel pour tout voir.</p>`:""}`}
/* 4.99 : registre des reproductions en PDF (période et filtres affichés), avec synthèse par service */
async function cjPdf(){
  const L=cjFiltre();if(!L.length)return toast("Rien à imprimer sur cette période.");
  const [du,au]=cjBornes(),per=du||au?(du?"du "+fmtR(du):"depuis le début")+" "+(au?"au "+fmtR(au):"à aujourd’hui"):"toutes les dates";
  const qui=CJ.qui?(L[0]&&L[0].demandeur)||"":"",lien=L.filter(r=>r.jeton),ouv=lien.filter(r=>r.telecharge_nb>0).length;
  const par=new Map();L.forEach(r=>{const k=r.service||r.direction||"Sans service";const x=par.get(k)||{n:0,o:0};x.n++;if(r.telecharge_nb>0)x.o++;par.set(k,x)});
  const d=t=>t?new Date(t).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric"}):"";
  const rows=[...L].sort((a,b)=>String(a.cree_le).localeCompare(String(b.cree_le))).map((r,i)=>[String(i+1),d(r.cree_le),r.demandeur+(r.service?" ("+r.service+")":""),r.piece,r.chrono||"",r.canal||"",cjStatut(r)[0]+(r.lecture_seule?" · lecture seule":r.sensible?" · confidentiel":"")+(r.hors_perimetre?" · hors périmètre":"")]);
  const blob=await pdfAuth({titre:"REGISTRE DES REPRODUCTIONS DÉLIVRÉES",ref:"REPRO-"+(du||"debut")+"-"+(au||today()),logo:pdfLogo(),types:[],items:[],recapType:"",
    meta:[["Période",per],["Reproductions",String(L.length)],["Destinataires",String(new Set(L.map(cjQui)).size)],["Liens ouverts",lien.length?ouv+" / "+lien.length:"–"],["Filtre",[qui&&"destinataire : "+qui,CJ.q&&"recherche : « "+CJ.q+" »"].filter(Boolean).join(" · ")||"aucun"],["Établi par",P.name||"–"]],
    sections:[{titre:"Synthèse par service",cols:[{w:300},{w:110,al:"r"},{w:105.28,al:"r"}],head:["Service","Reproductions","Ouvertes"],rows:[...par.entries()].sort((a,b)=>b[1].n-a[1].n).map(([k,x])=>[k,String(x.n),String(x.o)])},
      {titre:"Détail des reproductions ("+L.length+")",cols:[{w:24,al:"r"},{w:52},{w:105},{w:120},{w:84},{w:46},{w:84.28}],head:["N°","Date","Destinataire (service)","Pièce","Chrono","Canal","Statut"],rows}],
    note:"Reproductions numériques délivrées par le Service Archivage. Chaque copie porte le nom de son destinataire ; les ouvertures et les tentatives refusées sont tracées dans l’application.",
    sign:["L’archiviste","Le Chef du Service Archivage"]});
  pdfDialog("Registre des reproductions","Registre_reproductions_"+(du||"debut")+"_"+(au||today())+".pdf",blob,"Registre des reproductions – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver le registre des reproductions délivrées (${per}) : ${L.length} reproduction${pls(L.length)}.\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
  jr("Registre des reproductions (PDF)",L.length+accNb(L.length," ligne(s) · ")+per);
}
async function cjExport(){
  const L=cjFiltre();if(!L.length)return toast("Rien à exporter.");if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger.");let dl=null;try{dl=await PF.use("downloads")}catch(e){}if(!dl)return;
  const rows=L.map(r=>({"Date d’envoi":dtFr(r.cree_le),"Destinataire":r.demandeur,"Service":r.service||"","E-mail":r.dem_email||"","Pièce":r.piece,"Chrono":r.chrono||"","Canal":r.canal,"Envoyé par":r.envoye_par_nom||"","Statut":cjStatut(r)[0],"Ouvertures":(r.telecharge_nb||0)+"/"+(r.max_ouvertures||3),"Première ouverture":dtFr(r.premier_telecharge),"Dernière ouverture":dtFr(r.dernier_telecharge),"Dernier appareil":r.dernier_appareil||"","Tentatives refusées":r.refus_nb||0,"Lecture seule":r.lecture_seule?"Oui":"Non","Lien valable jusqu’au":dtFr(r.expire_le),"Confidentiel":r.sensible?"Oui":"Non","Hors périmètre":r.hors_perimetre?"Oui":"Non","Motif":r.motif||"","Suite à une demande":r.demande_id?"Oui":"Non","Fichier supprimé le":dtFr(r.fichier_supprime_le)}));
  const ws=XLSX.utils.json_to_sheet(rows);ws["!cols"]=Object.keys(rows[0]).map(k=>({wch:Math.max(12,Math.min(40,k.length+4))}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Reproductions délivrées");
  const [du,au]=cjBornes();try{await dl.save({filename:"Registre_reproductions_"+(du||"debut")+"_"+(au||today())+".xlsx",data:XLSX.write(wb,{bookType:"xlsx",type:"array"})});jr("Export du registre des reproductions",L.length+accNb(L.length," ligne(s)"))}catch(e){}}
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-cjc]");if(!b)return;const id=b.dataset.cjc,o=$("#cjc_"+id);if(!o)return;if(o.innerHTML){o.innerHTML="";return}o.innerHTML='<div class="mu">Chargement…</div>';try{const {data}=await gsb().rpc("copies_consultations_liste",{p_journal:id});o.innerHTML=(data||[]).length?`<div style="margin-top:6px;border-top:1px solid var(--bd)">${data.map(c=>`<div class="mu" style="padding:4px 0;border-bottom:1px solid var(--bd)"><b style="color:${/refus/.test(c.action)?"var(--er)":"var(--tx)"}">${esc(c.action)}</b> · ${esc(dtFr(c.t))} · ${esc(c.nom||"")}${c.appareil?" · "+esc(c.appareil):""}${c.ip?" · IP "+esc(c.ip):""}</div>`).join("")}</div>`:'<div class="mu">Aucune ouverture pour le moment.</div>'}catch(x){o.innerHTML='<div class="mu">Chargement impossible.</div>'}});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-cjp]");if(!b)return;CJ.per=b.dataset.cjp;document.querySelectorAll("[data-cjp]").forEach(x=>x.classList.toggle("pri",x===b));const pz=$("#cj_perso");if(pz)pz.style.display=CJ.per==="perso"?"":"none";if(CJ.per!=="perso"||(CJ.du||CJ.au))cjLoad(true)});
document.addEventListener("change",e=>{const t=e.target;if(!t)return;if(t.id==="cj_du"||t.id==="cj_au"){CJ[t.id.slice(3)]=t.value;cjLoad(true)}if(t.id==="cj_qui"){CJ.qui=t.value;const el=$("#cjbox");if(el)el.innerHTML=cjCorps()}});
document.addEventListener("input",e=>{if(e.target&&e.target.id==="cj_q"){CJ.q=e.target.value;clearTimeout(CJ.tq);CJ.tq=setTimeout(()=>{const el=$("#cjbox");if(el)el.innerHTML=cjCorps()},200)}});
function copiesHTML(){
  const a=[...copies].sort((x,y)=>cmp(y.t||"",x.t||"")).filter(c=>!pq||norm([c.demandeur,c.service,c.piece,c.docLabel,c.canal].join(" ")).includes(norm(pq)));
  return `<h2 style="margin-top:16px">Copies scannées envoyées (${a.length})</h2>`+(a.slice(0,30).map(c=>`<div class="card"><b>${esc(c.piece)}</b><div class="mu">${fmt((c.t||"").slice(0,10))} · ${esc(c.demandeur)}${c.service?" ("+esc(c.service)+")":""} · ${esc(c.canal)}</div><div class="mu">${esc(c.docLabel)}</div>${c.fileId?`<div class="mu"><button class="sm" data-a="cview" data-v="${esc(c.fileId)}">Aperçu</button> · <button class="sm" data-a="cdl" data-v="${esc(c.fileId)}">Télécharger</button></div>`:""}</div>`).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune copie envoyée.</div></div></div>');
}
function cDocLabel(d){return (d.cote?d.cote+" · ":"")+d.intitule+" ("+d.annee+")"+(d.empl?" — "+d.empl:"")}
function fillCopieDocs(q,sel){
  const o=$("#c_dlst");if(!o)return;const k=norm(q||"").trim();
  if(sel){const d=docs.find(x=>x.id===sel);if(d){cDocPick(d.id);return}}
  if(!k){o.innerHTML="";return}
  const mots=k.split(/\s+/).filter(Boolean);
  const a=[];for(const d of docs){if(d.statut!=="detruit"&&(t=>mots.every(m=>t.includes(m)))(srchKey(d))){a.push(d);if(a.length>=30)break}}
  o.innerHTML=a.length?a.map(d=>`<button type="button" class="csug" data-cdoc="${esc(d.id)}"><b>${esc(d.intitule)}</b><span class="mu">${esc(d.cote||"")}${d.annee?" · "+esc(d.annee):""}${d.service?" · "+esc(d.service):""}${d.empl?" · "+esc(d.empl):""}</span></button>`).join(""):'<div class="mu" style="padding:8px">Aucun chrono ne correspond.</div>';
}
function cDocPick(id){
  const d=docs.find(x=>x.id===id);if(!d)return;$("#f_cdoc").value=d.id;$("#c_dlst").innerHTML="";
  $("#f_cq").style.display="none";if(typeof csCheck==="function")setTimeout(csCheck,0);$("#c_dsel").innerHTML=`<div class="csel"><span><b>${esc(d.intitule)}</b><span class="mu">${esc(d.cote||"")}${d.annee?" · "+esc(d.annee):""}${d.empl?" · "+esc(d.empl):""}</span></span><button type="button" class="sm" data-cdocx="1">Changer</button></div>`;copiePrev();
}
async function cDemList(q){
  const o=$("#c_ulst");if(!o)return;const k=norm(q||"").trim();if(!k||!user||!user.demandeurs){o.innerHTML="";return}
  let L=[];try{L=await user.demandeurs()}catch(e){}
  if(norm(($("#f_cdem")||{}).value||"").trim()!==k)return;
  const a=L.filter(u=>norm([u.email,u.prenom,u.nom,u.service,u.direction].join(" ")).includes(k)).slice(0,8);
  o.innerHTML=a.map(u=>`<button type="button" class="csug" data-cuser="${esc(u.user_id)}"><b>${esc(((u.prenom||"")+" "+(u.nom||"")).trim()||u.email)}</b><span class="mu">${esc(u.email)}${u.service||u.direction?" · "+esc(u.service||u.direction):""}</span></button>`).join("");
}
async function cDemPick(uid){
  let L=[];try{L=await user.demandeurs()}catch(e){}const u=L.find(x=>x.user_id===uid);if(!u)return;
  $("#f_cdem").value=((u.prenom||"")+" "+(u.nom||"")).trim()||u.email;$("#f_csrv").value=u.service||u.direction||"";$("#f_cdem").dataset.uid=u.user_id;$("#f_cdem").dataset.mail=u.email;CSC.u=u;
  const can=$("#f_ccan"),con=$("#f_ccon");if(can&&con&&(!con.value||con.dataset.auto)){if(can.value==="E-mail"){con.value=u.email;con.dataset.auto="1"}}
  $("#c_ulst").innerHTML="";csCheck();const q=$("#f_cq");if(q&&q.style.display!=="none")q.focus();
}
/* ---- Copie scannée : scan par l'appareil photo, mention de protection, lien sécurisé 3 jours, droit d'accès, journal ---- */
const CS_SENS=/(contrat|personnel|salaire|paie|disciplin|m[ée]dical|confidentiel|carri[èe]re)/i;
const csSensRegle=d=>!!d&&(/^(RH|J)/i.test(String(d.cat||""))||CS_SENS.test(String(d.intitule||"")));
let CSC={pages:[],file:null,demId:"",u:null,res:null,pdf:null};
function openCopie(id,pre){
  copieReuse=null;CSC={pages:[],file:null,demId:(pre&&pre.demId)||"",u:null,res:null,pdf:null,mot:(pre&&pre.motif&&pre.demId)?"Demande validée par le responsable – "+pre.motif:""};
  $("#dlg").innerHTML=`<h2>Reproduction numérique à délivrer</h2><div class="mu">Choisissez le demandeur et le chrono, scannez la pièce, puis délivrez la reproduction.</div>${CSC.demId?'<div class="b wa" style="margin:6px 0;display:inline-block">Réponse à une demande de reproduction</div>':""}
  <label for="f_cdem">Demandeur</label><input id="f_cdem" autocomplete="off" placeholder="Tapez l’e-mail ou le nom de l’utilisateur…"><div id="c_ulst" class="clst"></div>
  <label for="f_csrv">Service</label><input id="f_csrv" placeholder="Renseigné automatiquement">
  <label for="f_cq">Chrono concerné</label><input id="f_cq" autocomplete="off" placeholder="Tapez le nom du chrono, la cote ou l’année…"><input type="hidden" id="f_cdoc"><div id="c_dsel"></div><div id="c_dlst" class="clst"></div>
  <div id="c_acc"></div>
  <label for="f_cpiece">Pièce reproduite</label><input id="f_cpiece" placeholder="Ex. : facture n° 245 du 12/03/2025" value="${esc((pre&&pre.piece)||"")}">
  <div id="cfwrap" style="display:${ASSETS?"":"none"}"><label>Scan de la pièce</label>
    <div class="row" style="gap:8px"><label class="btn csbtn" for="f_ccam"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Scanner avec l’appareil photo</label><label class="btn csbtn" for="f_cfile">Choisir un fichier</label></div>
    <input id="f_ccam" type="file" accept="image/*" capture="environment" multiple hidden><input id="f_cfile" type="file" accept="application/pdf,image/*" multiple hidden>
    <div id="c_pages" class="cspages"></div>
    <label class="lsr" id="c_nbw" style="display:none"><input type="checkbox" id="f_cnb" checked><span>Améliorer la lisibilité (noir et blanc contrasté)</span></label>
  </div><div id="cprev"></div>
  <label class="lsr"><input type="checkbox" id="f_csens"><span><b>Document confidentiel</b> <span class="mu" style="display:block">Envoi seulement par lien sécurisé à un utilisateur de l’application.</span></span></label>
  <label for="f_ccan">Envoi par</label><select id="f_ccan"><option value="WhatsApp">WhatsApp (partage du PDF)</option><option value="E-mail">E-mail (lien réservé au destinataire)</option></select>
  <label for="f_ccon" id="l_ccon">Numéro WhatsApp du demandeur (facultatif)</label><input id="f_ccon">
  <p class="mu" style="font-size:12px;margin:8px 0 0">Chaque page porte la mention « Copie – NITA SA – destinée à … – le … – non certifiée conforme ». Le lien s’ouvre seulement avec le compte du destinataire (3 ouvertures, 3 jours) ; un document confidentiel se lit dans l’application sans téléchargement. Sans compte, seul le partage du PDF par WhatsApp est possible. Le fichier est supprimé de l’application après 90 jours, la trace reste dans le journal des copies.</p>
  <div id="cmsg"></div><div class="acts" id="c_acts"><button class="pri" data-a="csave">Enregistrer et délivrer</button><button data-a="close">Fermer</button></div>`;
  fillCopieDocs("",id);if(!$("#dlg").open)$("#dlg").showModal();
  if(pre&&pre.uid){cDemPick(pre.uid).then(()=>{if(!$("#f_cdem").value&&pre.nom){$("#f_cdem").value=pre.nom;$("#f_csrv").value=pre.srv||""}csCheck()})}
  else if(pre&&pre.nom){$("#f_cdem").value=pre.nom;$("#f_csrv").value=pre.srv||""}
  csCheck();setTimeout(()=>{const f=$("#f_cdem");if(f&&!f.value)f.focus()},60);
}
function csCheck(){
  const box=$("#c_acc");if(!box)return;const d=docs.find(x=>x.id===($("#f_cdoc")||{}).value),u=CSC.u,nom=(($("#f_cdem")||{}).value||"").trim();
  const sr=csSensRegle(d),cb=$("#f_csens");if(cb){if(sr){cb.checked=true;cb.disabled=true}else cb.disabled=false}
  const sens=!!(cb&&cb.checked);let h="";
  let hp=false,why="";
  if(d&&nom){if(!u){hp=true;why="Ce demandeur n’a pas de compte dans l’application : son droit d’accès ne peut pas être vérifié."}
    else if((u.direction&&d.direction!==u.direction)||(u.service&&d.service!==u.service)){hp=true;why=`Ce chrono appartient à ${esc(d.service||d.direction||"un autre service")}, hors du périmètre de ${esc(nom)} (${esc(u.service||u.direction)}).`}}
  if(hp)h+=`<div class="card late" style="margin:8px 0"><b>Droit d’accès à vérifier</b><div class="mu">${why}</div><label for="f_cmot">Motif ou autorisation (obligatoire)</label><input id="f_cmot" placeholder="Ex. : autorisation du chef de service ${esc(d.service||"")}" value="${esc(CSC.mot||"")}"></div>`;
  else if(d&&u)h+=`<div class="mu" style="margin:6px 0;color:var(--ok)">✔ Droit d’accès vérifié : chrono du périmètre de ${esc(nom)}.</div>`;
  if(sens)h+=`<div class="card" style="margin:8px 0;border-color:var(--wa)"><b>Document confidentiel</b><div class="mu">${sr?"Classé confidentiel automatiquement (catégorie ou intitulé). ":""}WhatsApp est désactivé : la copie part par un lien sécurisé de 3 jours, vers l’adresse du compte du demandeur.${u?"":" <b>Choisissez un utilisateur de l’application.</b>"}</div></div>`;
  box.innerHTML=h;
  const can=$("#f_ccan"),con=$("#f_ccon"),lc=$("#l_ccon");if(!can)return;
  can.querySelector('option[value="WhatsApp"]').disabled=sens;can.querySelector('option[value="E-mail"]').disabled=!u&&!sens;if(sens)can.value="E-mail";else if(!u&&can.value==="E-mail")can.value="WhatsApp";
  if(can.value==="E-mail"){lc.textContent=u?"Adresse e-mail (compte du demandeur)":"Adresse e-mail du demandeur";if(u){con.value=u.email;con.readOnly=true}else{con.readOnly=false;if(con.dataset.auto){con.value="";delete con.dataset.auto}}}
  else{lc.textContent="Numéro WhatsApp du demandeur (facultatif)";con.readOnly=false;if(u&&con.value===u.email)con.value=""}
}
async function csAjout(files,cam){
  const L=[...files||[]];if(!L.length)return;
  const pdf=L.find(f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name));
  if(pdf){CSC.file=pdf;CSC.pages=[];csPaint();return}
  CSC.file=null;
  for(const f of L){try{const bm=await createImageBitmap(f,{imageOrientation:"from-image"});const k=Math.min(1,2000/Math.max(bm.width,bm.height)),c=document.createElement("canvas");c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();CSC.pages.push({c,rot:0})}catch(e){toast("Image illisible : "+f.name)}}
  csPaint();
}
function csRendu(p,nb){
  const r=p.rot%360,sw=r%180?p.c.height:p.c.width,sh=r%180?p.c.width:p.c.height,c=document.createElement("canvas");c.width=sw;c.height=sh;const x=c.getContext("2d");
  x.translate(sw/2,sh/2);x.rotate(r*Math.PI/180);x.drawImage(p.c,-p.c.width/2,-p.c.height/2);x.setTransform(1,0,0,1,0,0);
  if(nb){const im=x.getImageData(0,0,sw,sh),d=im.data,hs=new Uint32Array(256),n=d.length/4;
    for(let i=0;i<d.length;i+=4)hs[(d[i]*299+d[i+1]*587+d[i+2]*114)/1000|0]++;
    let lo=0,hi=255,a=0;for(;lo<254;lo++){a+=hs[lo];if(a>n*.01)break}a=0;for(;hi>1;hi--){a+=hs[hi];if(a>n*.03)break}
    const k=hi-lo>24?255/(hi-lo):1;
    for(let i=0;i<d.length;i+=4){let v=((d[i]*299+d[i+1]*587+d[i+2]*114)/1000-lo)*k;v=v<0?0:v>255?255:v;v=255*Math.pow(v/255,1.25);d[i]=d[i+1]=d[i+2]=v}
    x.putImageData(im,0,0)}
  return c;
}
function csPaint(){
  const o=$("#c_pages"),w=$("#c_nbw");if(!o)return;
  if(CSC.file){o.innerHTML=`<div class="csel"><span><b>${esc(CSC.file.name)}</b><span class="mu">PDF · ${(CSC.file.size/1048576).toFixed(1).replace(".",",")} Mo</span></span><button type="button" class="sm" data-csx="f">Retirer</button></div>`;w.style.display="none";return}
  w.style.display=CSC.pages.length?"":"none";o.innerHTML="";
  CSC.pages.forEach((p,i)=>{const t=document.createElement("div");t.className="cspg";const c=csRendu(p,false),k=Math.min(1,96/Math.max(c.width,c.height)),m=document.createElement("canvas");m.width=Math.round(c.width*k);m.height=Math.round(c.height*k);m.getContext("2d").drawImage(c,0,0,m.width,m.height);t.appendChild(m);
    const b=document.createElement("div");b.className="cspgb";b.innerHTML=`<span>p. ${i+1}</span><button type="button" class="sm" data-csr="${i}" aria-label="Tourner la page ${i+1}">↻</button><button type="button" class="sm" data-csd="${i}" aria-label="Retirer la page ${i+1}">✕</button>`;t.appendChild(b);o.appendChild(t)});
  if(CSC.pages.length){const m=document.createElement("div");m.className="mu";m.style.cssText="font-size:12px;align-self:center";m.textContent=CSC.pages.length+accNb(CSC.pages.length," page(s) – ajoutez d’autres photos pour un document de plusieurs pages.");o.appendChild(m)}
}
const csWA=s=>String(s||"").replace(/[–—]/g,"-").replace(/[’‘]/g,"'").replace(/[“”«»]/g,'"').normalize("NFC").replace(/[^\x20-\x7E\xA0-\xFF]/g,"");
async function csPdf(nom){
  const L=await gPdfLibW(),{PDFDocument,StandardFonts,rgb,degrees}=L;let doc;
  const pageImg=async(doc,c)=>{const bl=await new Promise(r=>c.toBlob(r,"image/jpeg",.72)),j=await doc.embedJpg(new Uint8Array(await bl.arrayBuffer())),W=595.28,H=841.89,m=18,k=Math.min((W-2*m)/j.width,(H-2*m-20)/j.height),pg=doc.addPage([W,H]);pg.drawImage(j,{x:(W-j.width*k)/2,y:H-m-j.height*k,width:j.width*k,height:j.height*k})};
  const nb=!!($("#f_cnb")||{}).checked;
  if(CSC.pages.length){doc=await PDFDocument.create();for(const p of CSC.pages)await pageImg(doc,csRendu(p,nb))}
  else{let src=CSC.file;if(!src&&copieReuse&&copieReuse.fileId)src=await assetBlob(copieReuse.fileId);if(!src)return null;
    const t=src.type||"";if(/pdf/.test(t)||/\.pdf$/i.test(src.name||"")){try{doc=await PDFDocument.load(new Uint8Array(await src.arrayBuffer()),{ignoreEncryption:true})}catch(e){throw new Error("ce PDF est protégé ou endommagé : la mention ne peut pas être ajoutée")}}
    else{const bm=await createImageBitmap(src),c=document.createElement("canvas");c.width=bm.width;c.height=bm.height;c.getContext("2d").drawImage(bm,0,0);doc=await PDFDocument.create();await pageImg(doc,c)}}
  const f=await doc.embedFont(StandardFonts.Helvetica),fb=await doc.embedFont(StandardFonts.HelveticaBold),dt=new Date().toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
  const txt=csWA(`Copie - NITA SA - destinée à ${nom} - envoyée le ${dt} par le Service Archivage - usage interne, non certifiée conforme - ne pas transférer`);
  for(const pg of doc.getPages()){const {width:w,height:h}=pg.getSize();let z=7.5;while(z>4.5&&f.widthOfTextAtSize(txt,z)>w-16)z-=.25;
    pg.drawRectangle({x:0,y:0,width:w,height:z+9,color:rgb(1,1,1),opacity:.88});pg.drawText(txt,{x:8,y:4.5,size:z,font:f,color:rgb(.72,.22,.05)});
    const big=Math.min(w,h)/10;pg.drawText("COPIE - NITA SA",{x:w*.16,y:h*.28,size:big,font:fb,color:rgb(.91,.34,.1),opacity:.09,rotate:degrees(Math.atan2(h,w)*180/Math.PI*.8)})}
  doc.setTitle(csWA("Copie - "+(($("#f_cpiece")||{}).value||"")));doc.setAuthor("Service Archivage - NITA SA");doc.setProducer("Archives - NITA SA");doc.setCreator("Archives - NITA SA");
  return await doc.save();
}
async function saveCopie(){
  const g=k=>String(($("#f_"+k)||{}).value||"").trim(),d=docs.find(x=>x.id===g("cdoc")),u=CSC.u,can=g("ccan"),sens=!!($("#f_csens")||{}).checked;
  if(!d)return toast("Choisissez le chrono dans la liste.");
  if(!g("cdem")||!g("cpiece"))return toast("Demandeur, chrono et pièce reproduite sont obligatoires.");
  if($("#f_cmot")&&!g("cmot"))return toast("Indiquez le motif ou l’autorisation : le chrono est hors du périmètre du demandeur.");
  if(sens&&!u)return toast("Document confidentiel : choisissez un utilisateur de l’application.");
  if(can==="E-mail"&&!u)return toast("L’envoi par e-mail est réservé aux utilisateurs de l’application : choisissez le demandeur dans la liste.");
  const aFichier=CSC.pages.length||CSC.file||(copieReuse&&copieReuse.docId===d.id&&copieReuse.fileId);
  if(!aFichier)return toast("Scannez la pièce ou choisissez un fichier.");
  if(!ASSETS)return toast("Le stockage des scans n’est pas disponible pour le moment.");
  const bt=$('[data-a="csave"]'),bl=bt&&bt.textContent;if(bt){bt.disabled=true;bt.textContent="Préparation du PDF…"}
  let up=null;
  try{
    let bytes;try{bytes=await csPdf(g("cdem"))}catch(e){toast("Impossible de préparer le PDF : "+(e&&e.message||e));return}
    if(bytes.length>20*1048576){toast("PDF trop volumineux (20 Mo maximum) : retirez des pages ou réduisez la qualité.");return}
    const nomF="Copie_"+(g("cpiece").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9]+/g,"_").slice(0,50)||"piece")+".pdf",file=new File([bytes],nomF,{type:"application/pdf"});
    if(bt)bt.textContent="Envoi…";
    try{up=await ASSETS.upload(file)}catch(e){toast("Envoi du scan impossible : "+errMsg(e));return}
    const cid="c"+(crypto.randomUUID?crypto.randomUUID().replace(/-/g,"").slice(0,18):Date.now().toString(36));
    const sb=gsb();const {data:j,error}=await sb.rpc("copie_journaliser",{p:{copie_id:cid,demande_id:CSC.demId||"",demandeur:g("cdem"),dem_uid:u?u.user_id:"",service:g("csrv"),direction:u?u.direction:"",chrono_id:d.id,piece:g("cpiece"),canal:can,contact:g("ccon"),fichier:nomF,fichier_id:up.id,taille:String(bytes.length),sensible:sens,motif:g("cmot")}});
    if(error||!j||j.erreur){try{await ASSETS.delete(up.id)}catch(x){}const E={motif:"le motif est obligatoire (chrono hors périmètre ou demandeur sans compte).",sensible_whatsapp:"document confidentiel : WhatsApp n’est pas autorisé.",sensible_compte:"document confidentiel : choisissez un utilisateur de l’application.",email:"adresse e-mail invalide.",email_compte:"l’e-mail est réservé aux utilisateurs de l’application.",chrono:"chrono introuvable.",compte:"compte du demandeur introuvable ou désactivé.",refuse:"réservé au Service Archivage."};toast("Envoi refusé : "+((j&&E[j.erreur])||(error&&error.message)||"erreur"));return}
    const c={t:new Date().toISOString(),demandeur:g("cdem"),service:g("csrv"),piece:g("cpiece"),docId:d.id,docLabel:cDocLabel(d),canal:can,contact:g("ccon"),demUid:u?u.user_id:"",demId:CSC.demId||"",journalId:j.id,par:P.id||"",fileId:up.id,fileName:nomF,fileSize:bytes.length,fileType:"application/pdf",sensible:!!j.sensible};
    /* 4.96 : fiche de la copie et demande traitée ensemble ; un échec est signalé (la copie est déjà au registre serveur) */
    try{await db.lot([{k:"s",p:"copies/"+cid,o:c},...(CSC.demId?[{k:"u",p:"demandes/"+CSC.demId,o:{statut:"traitee",copieId:cid,traiteLe:today()}}]:[])])}
    catch(e){toast("Copie envoyée et inscrite au registre, mais la demande n’a pas pu être marquée « traitée » : marquez-la à la main ("+((e&&e.message)||e)+").")}
    jr("Reproduction délivrée",c.piece+" · "+c.demandeur+" · "+(can==="E-mail"?"lien sécurisé par e-mail":"WhatsApp")+(j.sensible?" · confidentiel":"")+(j.hors_perimetre?" · hors périmètre : "+g("cmot"):""));
    CSC.res={...j,can,nom:g("cdem"),piece:g("cpiece"),chrono:d.intitule,annee:d.annee,tel:g("ccon")};CSC.pdf=file;csResultat();if(typeof CJ!=="undefined")CJ.t=0;
  }finally{if(bt&&bt.isConnected){bt.disabled=false;bt.textContent=bl}}
}
function csMsg(r,lien){return `Bonjour ${r.nom}, voici la reproduction (copie scannée) de « ${r.piece} », extraite du chrono « ${r.chrono} » (${r.annee}).${lien&&r.lien?` Ouvrez-la avec votre compte de l’application (lien personnel, 3 ouvertures, 3 jours) : ${r.lien}`:""} Copie à usage interne, non certifiée conforme. Service Archivage – NITA SA.`}
function csResultat(){
  const r=CSC.res,o=$("#cmsg");if(!r||!o)return;const exp=r.expire_le?new Date(r.expire_le).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
  const share=!!(navigator.canShare&&CSC.pdf&&navigator.canShare({files:[CSC.pdf]}));
  o.innerHTML=r.can==="E-mail"?`<div class="card" style="border-color:var(--ok)"><b>✔ Reproduction délivrée par e-mail</b><div class="mu">Un e-mail part vers <b>${esc(r.email||"")}</b>. Le lien ne s’ouvre qu’avec son compte (${r.max_ouvertures||3} ouvertures, jusqu’au ${esc(exp)})${r.lecture_seule?", en lecture seule sans téléchargement":""}. Le registre des reproductions montre chaque ouverture.</div><div class="row" style="margin-top:6px"><button data-a="cslien">Copier le lien</button></div></div>`
  :`<div class="card" style="border-color:var(--ok)"><b>✔ Reproduction prête</b><div class="mu">Le PDF porte la mention de protection. Envoyez-le :</div>
    <div class="row" style="margin-top:6px;gap:8px">${r.lien?`<a class="btn pri" href="https://wa.me/${esc(String(r.tel||"").replace(/\D/g,""))}?text=${esc(encodeURIComponent(csMsg(r,true)))}" target="_blank" rel="noopener">Envoyer le lien réservé par WhatsApp</a>`:""}${share?`<button class="${r.lien?"":"pri"}" data-a="csshare">Partager le PDF</button>`:`<button class="${r.lien?"":"pri"}" data-a="csdl">Télécharger le PDF</button>`}</div>
    <div class="mu" style="font-size:12px;margin-top:6px">${r.lien?`Conseillé : le lien réservé ne s’ouvre qu’avec le compte de ${esc(r.nom)} (3 ouvertures, jusqu’au ${esc(exp)}) et chaque ouverture est tracée. Le PDF partagé, lui, peut être transféré.`:"Le demandeur n’a pas de compte : seul le PDF peut être partagé. Il porte son nom sur chaque page."}</div></div>`;
  const a=$("#c_acts");if(a)a.innerHTML=`<button data-a="close">Terminer</button>`;
  setTimeout(()=>{try{o.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}},50);
}
/* ---- Ouverture d'une copie reçue : réservée au compte du destinataire, filigrane au nom du lecteur, lecture seule pour les confidentiels ---- */
const cvApp=()=>{const u=navigator.userAgent;const os=/iPhone|iPad/.test(u)?"iPhone/iPad":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac/.test(u)?"Mac":/Linux/.test(u)?"Linux":"Appareil";const b=/Edg\//.test(u)?"Edge":/CriOS|Chrome\//.test(u)?"Chrome":/Firefox|FxiOS/.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"Navigateur";return os+" · "+b+(matchMedia("(display-mode: standalone)").matches?" · application installée":"")};
let CV={bytes:null,meta:null};
async function cvOpen(jeton){
  if(!/^[0-9a-f]{48}$/.test(jeton||""))return;try{sessionStorage.removeItem("nita_copie")}catch(e){}
  const sb=gsb();if(!sb)return;CV={bytes:null,meta:null};
  $("#dlg").innerHTML=`<h2>Reproduction</h2><div class="mu">Ouverture sécurisée…</div><div class="sk" style="height:200px;margin-top:10px"></div><div class="acts"><button data-a="close">Fermer</button></div>`;if(!$("#dlg").open)$("#dlg").showModal();
  let r,meta;try{const {data:{session}}=await sb.auth.getSession();r=await fetch(window.SB_CONFIG.url+"/functions/v1/copie-lien",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+(session&&session.access_token||""),apikey:window.SB_CONFIG.key,"x-appareil":cvApp()},body:JSON.stringify({action:"ouvrir",jeton})})}catch(e){r=null}
  if(!r||!r.ok){let m="Ouverture impossible : vérifiez votre connexion.";try{const j=await r.json();m=j.message||m}catch(e){}$("#dlg").innerHTML=`<h2>Reproduction</h2><div class="card late"><b>Ouverture refusée</b><div class="mu">${esc(m)}</div></div><div class="acts"><button data-a="close">Fermer</button></div>`;return}
  try{meta=JSON.parse(decodeURIComponent(r.headers.get("x-copie")||"%7B%7D"))}catch(e){meta={}}
  const bytes=new Uint8Array(await r.arrayBuffer());CV={bytes,meta};
  const quand=new Date().toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"});
  $("#dlg").innerHTML=`<h2>${esc(meta.piece||"Reproduction")}</h2>
  <div class="card" style="margin:6px 0;border-color:${meta.lecture_seule?"var(--wa)":"var(--bd)"}"><b>${meta.lecture_seule?"Document confidentiel – lecture seule":"Reproduction personnelle"}</b><div class="mu">Réservée à ${esc(meta.nom||"")} · ouverture ${meta.ouverture||1} sur ${meta.max||3} · valable jusqu’au ${esc(dtFr(meta.expire_le))}.${meta.lecture_seule?" Pas de téléchargement ni d’impression.":""} Chaque page porte votre nom : une capture d’écran le montre aussi.</div></div>
  <div id="cvw" class="cvw"></div>
  <div class="acts">${meta.lecture_seule?"":`<button class="pri" data-a="cvdl">Télécharger le PDF</button>`}<button data-a="close">Fermer</button></div>`;
  document.body.classList.add("cvon");{const w=$("#cvw");["contextmenu","dragstart","selectstart"].forEach(ev=>w.addEventListener(ev,e=>e.preventDefault()))}
  try{const L=await gPdfLib(),pdf=await L.getDocument({data:bytes.slice(),worker:gPdfWk(L),isEvalSupported:false,enableXfa:false,standardFontDataUrl:PJ+"standard_fonts/",cMapUrl:PJ+"cmaps/",cMapPacked:true,wasmUrl:PJ+"wasm/",iccUrl:PJ+"iccs/"}).promise,w=$("#cvw");
    for(let i=1;i<=pdf.numPages;i++){const pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),W=Math.min(w.clientWidth||360,900),k=W/v0.width*Math.min(2,window.devicePixelRatio||1),vp=pg.getViewport({scale:k}),c=document.createElement("canvas");c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.style.width="100%";c.className="cvp";
      const x=c.getContext("2d");await pg.render({canvasContext:x,viewport:vp}).promise;cvFiligrane(x,c.width,c.height,`${meta.nom||""} · ${quand} · NITA SA`);if(!$("#cvw"))return;w.appendChild(c)}
  }catch(e){const w=$("#cvw");if(w)w.innerHTML=`<p class="mu">Affichage impossible : ${esc(e&&e.message||e)}</p>`}
}
function cvFiligrane(x,w,h,t){x.save();x.globalAlpha=.16;x.fillStyle="#C2410C";const z=Math.max(14,Math.round(w/26));x.font=`700 ${z}px system-ui,sans-serif`;x.translate(w/2,h/2);x.rotate(-Math.atan2(h,w)*.8);const tw=x.measureText(t).width+z*3;for(let y=-h;y<h;y+=z*5)for(let xx=-w*1.2-((y/(z*5))%2?tw/2:0);xx<w*1.2;xx+=tw)x.fillText(t,xx,y);x.restore();
  x.save();x.globalAlpha=.9;x.fillStyle="#fff";const f=Math.max(10,Math.round(w/60));x.fillRect(0,h-f*1.9,w,f*1.9);x.fillStyle="#9A3412";x.font=`600 ${f}px system-ui,sans-serif`;x.fillText("Consultée par "+t+" – ne pas diffuser",f*.6,h-f*.6);x.restore()}
async function cvDl(){if(!CV.bytes||!CV.meta||CV.meta.lecture_seule)return;let dl=null;try{dl=await PF.use("downloads")}catch(e){}if(!dl)return;try{await dl.save({filename:CV.meta.fichier||"copie.pdf",data:CV.bytes})}catch(e){}}
window.addEventListener("nita-pret",()=>{let t=null;try{t=sessionStorage.getItem("nita_copie")}catch(e){}if(t)setTimeout(()=>cvOpen(t),400)});
async function lienDirect(v){if(!v)return;const [k,id]=v.split(":");try{sessionStorage.removeItem("nita_lien")}catch(e){}
  if(k==="rech"){await rcLoad(true).catch(()=>{});rcOpen(id)}else if(k==="gedf")rcGed(id);else if(k==="fiche"){for(let i=0;i<20&&!(docs&&docs.length);i++)await new Promise(r=>setTimeout(r,300));rcFiche(id)}}
window.addEventListener("nita-pret",()=>{let t=null;try{t=sessionStorage.getItem("nita_lien")}catch(e){}if(t)setTimeout(()=>lienDirect(t),450)});
window.addEventListener("hashchange",()=>{const k=/[#&](rech|gedf|fiche)=([0-9a-f-]{36})/.exec(location.hash);if(k){history.replaceState(null,"",location.pathname+location.search);lienDirect(k[1]+":"+k[2])}});
window.addEventListener("hashchange",()=>{const m=/[#&]copie=([0-9a-f]{48})/.exec(location.hash);if(m){history.replaceState(null,"",location.pathname+location.search);cvOpen(m[1])}});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-cvo]");if(b){e.preventDefault();cvOpen(b.dataset.cvo)}});
$("#dlg").addEventListener("close",()=>{document.body.classList.remove("cvon");if(CV.bytes){CV={bytes:null,meta:null}}});
async function csShare(){const r=CSC.res;if(!CSC.pdf||!r)return;try{await navigator.share({files:[CSC.pdf],text:csMsg(r,false),title:"Copie : "+r.piece})}catch(e){if(e&&e.name!=="AbortError")toast("Partage impossible : téléchargez le PDF.")}}
async function csDl(){if(!CSC.pdf)return;let dl=null;try{dl=await PF.use("downloads")}catch(e){}if(!dl)return;try{await dl.save({filename:CSC.pdf.name,data:new Uint8Array(await CSC.pdf.arrayBuffer())})}catch(e){}}
async function csLien(){const r=CSC.res;if(!r||!r.lien)return;try{await navigator.clipboard.writeText(r.lien);toast("Lien copié.")}catch(e){toast(r.lien)}}
async function copyMsg(){
  const t=$("#cmtxt");if(!t)return;
  try{await navigator.clipboard.writeText(t.value);toast("Message copié.")}catch(e){t.removeAttribute("readonly");t.select();try{document.execCommand("copy");toast("Message copié.")}catch(x){toast("Sélectionnez le texte pour le copier.")}t.setAttribute("readonly","")}
}
let copieReuse=null;
function copiePrev(){
  const o=$("#cprev");if(!o)return;
  const id=($("#f_cdoc")||{}).value,a=copies.filter(c=>c.docId===id&&c.fileId).sort((x,y)=>cmp(y.t||"",x.t||""));
  o.innerHTML=a.length?`<div class="card"><b>Déjà scanné pour ce chrono</b>${a.slice(0,5).map(c=>`<div class="mu">${esc(c.piece)} · ${fmt((c.t||"").slice(0,10))} <button class="sm" data-a="creuse" data-v="${esc(c.id)}">Réutiliser</button> <button class="sm" data-a="cview" data-v="${esc(c.fileId)}">Aperçu</button></div>`).join("")}</div>`:"";
}
function copieReuseSet(id){
  copieReuse=copies.find(x=>x.id===id)||null;
  if(copieReuse){const p=$("#f_cpiece");if(p)p.value=copieReuse.piece;toast("Scan existant sélectionné : il sera joint à cette demande.")}
}
async function assetBlob(id){
  if(window.PLATFORM_SB){const a=await PF.use("assets");if(!a||!a.blob)throw new Error("fichier introuvable");return a.blob(id)}
  const r=await fetch("/_blob/"+id);if(!r.ok)throw new Error("fichier introuvable");return r.blob()
}
async function copieDl(fid){
  const c=copies.find(x=>x.fileId===fid);let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl||!c)return toast("Téléchargement indisponible dans cette vue.");
  try{
    const b=await assetBlob(fid);
    const ext=/\.(pdf|png|jpe?g|webp)$/i.test(c.fileName||"")?"":(c.fileType==="application/pdf"?".pdf":c.fileType==="image/png"?".png":c.fileType==="image/webp"?".webp":".jpg");
    await dl.save({filename:(c.fileName||"scan")+ext,data:b});
  }catch(e){if(!e||e.code!=="declined")toast("Téléchargement impossible : "+((e&&e.message)||e))}
}
async function assignCotes(){
  const todo=docs.filter(d=>!d.cote&&d.statut!=="detruit").sort((a,b)=>cmp(a.direction,b.direction)||cmp(a.service,b.service)||a.annee-b.annee||tcmp(a,b)||cmp(a.id,b.id));
  if(!todo.length)return toast("Toutes les entrées ont déjà une cote.");
  if(!await ask("Attribuer une cote à "+todo.length+accNb(todo.length," entrée(s) ? Format : ")+cotePre(todo[0])+"001, numérotation dans l’ordre chronologique. Les cotes existantes ne changent pas."))return;
  const pref=cotePre,used=new Map();
  docs.forEach(d=>{if(d.cote){const p=pref(d);if(d.cote.startsWith(p))used.set(p,Math.max(used.get(p)||0,+d.cote.slice(p.length)||0))}});
  const ups=todo.map(d=>{const p=pref(d),n=(used.get(p)||0)+1;used.set(p,n);return[d.id,p+String(n).padStart(3,"0")]});
  try{
    for(let i=0;i<ups.length;i+=200){await db.lot(ups.slice(i,i+200).map(([id,c])=>({k:"u",p:"docs/"+id,o:{cote:c}})));const m=$("#mmsg");if(m)m.textContent="Cotes attribuées : "+Math.min(i+200,ups.length)+" / "+ups.length}
    jr("Cotes attribuées",ups.length+accNb(ups.length," entrée(s)"));toast(ups.length+accNb(ups.length," cote(s) attribuée(s)."));
  }catch(e){fail(e)}
}
function compSel(){
  const g=k=>($("#f_"+k)||{}).value||"",s=g("cs"),y=+g("cy"),x=norm(g("cx")),e=g("ce2")==="1",cl=g("cl");
  return docs.filter(d=>d.statut!=="detruit"&&(s==="*"||d.service===s)&&(!y||+d.annee===y)&&(!x||norm(d.intitule).includes(x))&&(!e||!d.empl)&&(!cl||cl==="*"||(cl==="__none"?!d.empl:d.empl===cl)));
}
function compPrev(){const o=$("#cpv");if(o){const n=compSel().length;o.textContent=n+accNb(n," entrée(s)")+(n>1?" correspondent.":" correspond.")}}
function openComp(){
  const sv=[...new Set(docs.map(d=>d.service))].sort();
  $("#dlg").innerHTML=`<h2>Compléter en masse</h2><div class="mu">Sélectionnez des entrées, puis indiquez les valeurs à enregistrer. Seuls les champs remplis sont modifiés.</div>
  <label for="f_cs">Service actuel</label><select id="f_cs"><option value="*">Tous</option>${sv.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join("")}</select>
  <label for="f_cy">Année (facultatif)</label><input id="f_cy" type="number" inputmode="numeric">
  <label for="f_cx">Intitulé contenant (facultatif)</label><input id="f_cx">
  <label for="f_ce2">Seulement les entrées sans emplacement</label><select id="f_ce2"><option value="0">Non</option><option value="1">Oui</option></select>
  <label for="f_cl">Emplacement actuel</label><select id="f_cl"><option value="*">Tous</option><option value="__none">(sans emplacement)</option>${[...new Set(docs.map(d=>d.empl).filter(Boolean))].sort((a,b)=>cmp(a,b)).map(e=>`<option value="${esc(e)}">${esc(e)}</option>`).join("")}</select>
  <h4>Nouvelles valeurs</h4><label for="f_ns">Service producteur</label><input id="f_ns" list="dl_srv"><label for="f_ne">Emplacement</label><input id="f_ne" list="dl_emp">
  <div id="cpv" class="mu"></div><div class="acts"><button class="pri" data-a="compdo">Appliquer</button><button data-a="close">Fermer</button></div>`;
  compPrev();if(!$("#dlg").open)$("#dlg").showModal();
}
async function compDo(){
  const ns=(($("#f_ns")||{}).value||"").trim(),ne=(($("#f_ne")||{}).value||"").trim();
  if(!ns&&!ne)return toast("Renseignez au moins une nouvelle valeur.");
  const a=compSel();if(!a.length)return toast("Aucune entrée ne correspond.");
  if(!await ask("Modifier "+a.length+accNb(a.length," entrée(s) ?")))return;
  const patch={};if(ns)patch.service=ns;if(ne)patch.empl=ne;
  const mk=d=>{const p={...patch};if(ne&&norm(ne)!==norm(d.empl||""))p.moves=[...(d.moves||[]),{t:new Date().toISOString(),de:d.empl||"",vers:ne,nom:P.name||""}].slice(-50);return p};
  try{
    for(let i=0;i<a.length;i+=200){await db.lot(a.slice(i,i+200).map(d=>({k:"u",p:"docs/"+d.id,o:mk(d)})));const o=$("#cpv");if(o)o.textContent="Progression : "+Math.min(i+200,a.length)+" / "+a.length}
    jr("Complétion en masse",a.length+accNb(a.length," entrée(s)")+(ns?" · service : "+ns:"")+(ne?" · emplacement : "+ne:""));
    toast(a.length+accNb(a.length," entrée(s) mise(s) à jour."));
  }catch(e){fail(e)}
}
async function expRepHtml(rr){
  const r=rr||(rp.rep||(rp.rep=RMAKE[rp.t]()));let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const logo=(document.querySelector(".hd img")||{}).src||"",tb=(h,rows)=>`<table><tr>${h.map(x=>`<th>${esc(x)}</th>`).join("")}</tr>${rows.map(x=>`<tr>${x.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  const html=`<!doctype html><html lang="fr"><meta charset="utf-8"><title>${esc(r.titre)}</title><style>body{font:13px Arial,sans-serif;color:#111;max-width:800px;margin:20px auto;padding:0 14px}img{height:46px}h1{font-size:19px;color:#2B3A8C;margin:8px 0 2px}h3{font-size:14px;color:#2B3A8C;margin:16px 0 4px;border-bottom:1px solid #E8561A;padding-bottom:2px}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eef}.m{color:#555;font-size:12px}@media print{button{display:none}h3{page-break-after:avoid}tr{page-break-inside:avoid}}</style><body><button onclick="print()">Imprimer / Enregistrer en PDF</button> ${logo?`<img src="${logo}">`:""}<h1>${esc(r.titre)}</h1><div class="m">Réf. ${esc(r.ref)}</div>${(r.meta||[]).map(m=>`<div class="m">${esc(m[0])} : <b>${esc(m[1])}</b></div>`).join("")}${r.sections.map(s=>`<h3>${esc(s.titre)}</h3>${s.text?`<p>${esc(s.text)}</p>`:""}${s.head?tb(s.head,s.rows):""}`).join("")}</body></html>`;
  try{await dl.save({filename:r.ref+".html",data:html})}catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}
/* 4.96 : ancien onglet « Mes fichiers » retiré (remplacé par la GED depuis la 4.4) */
function ask(msg,okLabel){
  if(window.__ask)return Promise.resolve(window.__ask(msg));
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask';
    d.innerHTML='<div style="white-space:pre-wrap;margin-bottom:12px"></div><div class="acts"><button class="pri" data-k="ok"></button><button data-k="no">Annuler</button></div>';
    d.firstChild.textContent=msg;d.querySelector('[data-k=ok]').textContent=okLabel||'Confirmer';
    const end=v=>{d.close();d.remove();res(v)};
    d.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)end(b.dataset.k==='ok')});
    d.addEventListener('cancel',e=>{e.preventDefault();end(false)});
    document.body.appendChild(d);d.showModal();
  });
}
function askText(msg,def){
  if(window.__askText)return Promise.resolve(window.__askText(msg,def));
  return new Promise(res=>{
    const d=document.createElement('dialog');d.className='ask';
    d.innerHTML='<div style="margin-bottom:8px"></div><input type="text"><div class="acts"><button class="pri" data-k="ok">OK</button><button data-k="no">Annuler</button></div>';
    d.firstChild.textContent=msg;const inp=d.querySelector('input');inp.value=def||'';
    const end=v=>{d.close();d.remove();res(v)};
    d.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b)end(b.dataset.k==='ok'?inp.value:null)});
    inp.addEventListener('keydown',e=>{if(e.key==='Enter')end(inp.value)});
    d.addEventListener('cancel',e=>{e.preventDefault();end(null)});
    document.body.appendChild(d);d.showModal();inp.focus();
  });
}

const ERRM={unsupported_type:'format non accepté (utilisez PDF, JPG ou PNG)',too_large:'fichier trop volumineux',quota_exceeded:'espace de l’application plein',not_granted:'autorisation refusée',rate_limited:'trop de demandes, réessayez dans un instant',unavailable:'service momentanément indisponible',invalid_request:'fichier non valide'};
const errMsg=e=>ERRM[e&&e.code]||('erreur '+((e&&e.code)||'inconnue'));
async function copieView(fid){
  const c=copies.find(x=>x.fileId===fid);if(!c)return;
  if(!/^image\//.test(c.fileType||''))return copieDl(fid);
  try{
    $('#dlg').innerHTML=`<h2>${esc(c.piece)}</h2><img id="cimg" alt="" src="${window.PLATFORM_SB?"":"/_blob/"+esc(fid)}" style="max-width:100%;border-radius:8px"><div class="acts"><button data-a="cdl" data-v="${esc(fid)}">Télécharger</button><button data-a="close">Fermer</button></div>`;
    if(!$('#dlg').open)$('#dlg').showModal();
    if(window.PLATFORM_SB){const b=await assetBlob(fid),u=URL.createObjectURL(b),im=$('#cimg');im.src=u;const L=$('#dlg');if(L)L.addEventListener('close',()=>URL.revokeObjectURL(u),{once:true})}
  }catch(e){toast('Aperçu impossible : '+((e&&e.message)||e))}
}
let refDir=[],refSrv=[];
/* 5.43 : directions, services, nombres d’entrées et fiches par identifiant relevés en un seul passage, gardés le temps d’un affichage
   (Équipe et Conservation relisaient tout l’inventaire pour chaque compte ou chaque document : 10 s avec 36 000 entrées) */
let ORGX=null;function orgx(){if(ORGX)return ORGX;const S=new Map(),N=new Map(),I=new Map(),p=(m,k)=>m.set(k,(m.get(k)||0)+1);
  const voir=(d,s)=>{let x=S.get(d);if(!x)S.set(d,x=new Set());if(s)x.add(s)};refDir.forEach(x=>voir(x.nom));refSrv.forEach(x=>voir(x.direction,x.nom));
  for(const x of docs){voir(x.direction,x.service);p(N,x.direction+"");p(N,x.direction+"\u0001"+x.service);I.set(x.id,x)}
  const dirs=[...new Set([...refDir.map(x=>x.nom),...docs.map(d=>d.direction)])].filter(Boolean).sort(ocmp);
  const srv=new Map(),tous=()=>[...new Set([...S.values()].flatMap(x=>[...x]))].filter(Boolean).sort(ocmp);
  ORGX={dirs,I,n:(d,s)=>N.get(s===undefined?d+"":d+"\u0001"+s)||0,srvs:d=>{const k=d||"";let v=srv.get(k);if(!v)srv.set(k,v=d?[...(S.get(d)||[])].filter(Boolean).sort(ocmp):tous());return v}};
  Promise.resolve().then(()=>{ORGX=null});return ORGX}
const orgDirs=()=>orgx().dirs.slice();
const orgSrvs=dir=>orgx().srvs(dir).slice();
function srvList(dir){const o=$("#dl_srv");if(!o)return;const l=dir&&orgSrvs(dir).length?orgSrvs(dir):orgSrvs();o.innerHTML=l.map(x=>`<option value="${esc(x)}">`).join("")}
function orgHTML(){
  const cnt=(d,s)=>orgx().n(d,s);
  return `<div class="adm"><h2 style="margin-top:16px">Organisation</h2><p class="mu">Directions et services proposés dans les formulaires, classés par ordre alphabétique. Vous pouvez en ajouter, les renommer, les supprimer (quand ils sont vides) ou transférer un service, avec toutes ses entrées, vers une autre direction.</p><div class="row"><button class="pri" data-a="odir">+ Nouvelle direction</button></div><div id="omsg" class="mu"></div>`
  +orgDirs().map(d=>{const ss=orgSrvs(d),rd=refDir.find(x=>x.nom===d);return `<div class="card"><div class="top"><b>${esc(d)}</b><span class="mu">${nbAcc(cnt(d)," entrée(s)")}</span></div>${ss.map(s=>{const rs=refSrv.find(x=>x.direction===d&&x.nom===s);return `<div class="mu">• ${esc(s)} · ${nbAcc(cnt(d,s)," entrée(s)")} <button class="sm" data-a="oren" data-v="${esc(d)}" data-s="${esc(s)}">Renommer</button> <button class="sm" data-a="otr" data-v="${esc(d)}" data-s="${esc(s)}">Transférer</button>${rs&&!cnt(d,s)?` <button class="sm" data-a="osdel" data-v="${esc(rs.id)}">Supprimer</button>`:""}</div>`}).join("")||'<div class="mu">Aucun service.</div>'}<div class="acts"><button class="sm" data-a="osrv" data-v="${esc(d)}">+ Service</button><button class="sm" data-a="oren" data-v="${esc(d)}">Renommer</button>${rd&&!ss.length&&!cnt(d)?`<button class="sm" data-a="oddel" data-v="${esc(rd.id)}">Supprimer la direction</button>`:""}</div></div>`}).join("")+`</div>`;
}
async function orgTransfer(dir,svc){
  const dests=orgDirs().filter(x=>x!==dir);
  if(!dests.length)return toast("Il n’y a pas d’autre direction : créez-en une d’abord.");
  const n=docs.filter(d=>d.direction===dir&&d.service===svc).length;
  $("#dlg").innerHTML=`<h2>Transférer un service</h2><div class="card"><b>${esc(svc)}</b><div class="mu">Direction actuelle : ${esc(dir)} · ${n} entrée${pls(n)}</div></div>
  <label for="f_td">Nouvelle direction</label><select id="f_td">${dests.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("")}</select>
  <div class="mu">Toutes les entrées d’inventaire et les versements de ce service suivent le service. Les cotes déjà attribuées ne changent pas. Les anciennes listes de destruction restent telles quelles.</div>
  <div class="acts"><button class="pri" data-a="otrgo" data-v="${esc(dir)}" data-s="${esc(svc)}">Transférer</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
}
/* 4.96 : application des changements d’organisation par lots « tout ou rien » ; les fiches de directions et services
   (créations, suppressions, droits GED) passent dans le dernier lot : en cas de coupure, l’opération peut être relancée sans dégât */
async function orgGedBloque(ids){
  const sb=typeof gsb==="function"&&gsb();if(!sb||!ids.length)return [];const out=[];
  for(const id of ids){const [a,b]=await Promise.all([sb.from("ged_fichiers").select("id",{count:"exact",head:true}).eq("service_id",id),sb.from("ged_dossiers").select("id",{count:"exact",head:true}).eq("service_id",id)]);
    if((a.count||0)+(b.count||0)>0)out.push(id)}
  return out;
}
async function orgAppliquer(ops,msg){
  const L=ops.map(([k,p,o])=>k==="gsrv"||k==="gdir"?{k,de:p,vers:o}:k==="s"?{k:"i",p:p+"/"+db.collection(p).doc().id,o}:k==="d"?{k:"d",p}:p.startsWith("membres/")?{k:"m",p,o}:{k:"u",p,o});
  const struct=x=>x.k==="gsrv"||x.k==="gdir"||/^(services|directions)\//.test(x.p||"");
  const corps=L.filter(x=>!struct(x)),fin=[...L.filter(x=>struct(x)&&x.k!=="d"&&x.k!=="i"),...L.filter(x=>struct(x)&&x.k==="i"),...L.filter(x=>struct(x)&&x.k==="d")];
  const lots=[];for(let i=0;i<corps.length;i+=300)lots.push(corps.slice(i,i+300));lots.push(fin);
  let n=0;for(const l of lots){if(l.length)await db.lot(l);n+=l.length;const m=$("#omsg");if(m)m.textContent=(msg||"Mise à jour")+" : "+n+" / "+L.length}
}
async function orgTransferGo(dir,svc){
  const dest=String(($("#f_td")||{}).value||"");
  if(!dest||dest===dir)return toast("Choisissez la direction de destination.");
  $("#dlg").close();
  const exist=orgSrvs(dest).find(x=>norm(x)===norm(svc)),n=exist||svc;
  const aff=docs.filter(d=>d.direction===dir&&d.service===svc),vs=versements.filter(v=>v.direction===dir&&v.service===svc);
  const msg="Transférer « "+svc+" » de « "+dir+" » vers « "+dest+" » ?"+(exist?"\nCe service existe déjà dans la direction de destination : les deux seront fusionnés.":"")+"\n"+aff.length+accNb(aff.length," entrée(s) d’inventaire et ")+vs.length+accNb(vs.length," versement(s) seront déplacés.");
  if(!(await ask(msg,"Transférer")))return;
  const ops=[],U=(q,o)=>ops.push(["u",q,o]),D=q=>ops.push(["d",q]);
  aff.forEach(d=>U("docs/"+d.id,{direction:dest,service:n}));
  membres.filter(m=>m.perimDir===dir&&m.perimSrv===svc).forEach(m=>U("membres/"+m.uid,{perimDir:dest,perimSrv:n}));
  vs.forEach(v=>U("versements/"+v.id,{direction:dest,service:n}));
  const ro=refSrv.find(x=>x.direction===dir&&x.nom===svc),rn=refSrv.find(x=>x.direction===dest&&norm(x.nom)===norm(svc));
  if(ro&&rn){ops.push(["gsrv",ro.id,rn.id]);D("services/"+ro.id)}else if(ro)U("services/"+ro.id,{direction:dest,nom:n});else if(!rn)ops.push(["s","services",{nom:n,direction:dest,t:new Date().toISOString(),par:P.id||""}]);
  try{
    if(ro&&rn&&(await orgGedBloque([ro.id])).length)return toast("Fusion impossible : « "+svc+" » a des documents dans la GED. Renommez-le plutôt (ou transférez-le sous un autre nom).");
    await orgAppliquer(ops,"Transfert");
    jr("Service transféré",dir+" › "+svc+" → "+dest+" · "+aff.length+accNb(aff.length," entrée(s)")+(exist?" (fusion)":""));
    toast("Service transféré vers « "+dest+" » : "+aff.length+accNb(aff.length," entrée(s) déplacée(s)."));
  }catch(e){fail(e)}
}
async function orgAddDir(){
  const n=((await askText("Nom de la nouvelle direction (division) ?"))||"").trim().slice(0,80);if(!n)return null;
  if(orgDirs().some(x=>norm(x)===norm(n))){toast("Cette direction existe déjà.");return n}
  try{await db.collection("directions").doc().set({nom:n,t:new Date().toISOString(),par:P.id||""});jr("Direction créée",n);toast("Direction « "+n+" » créée.");return n}catch(e){fail(e);return null}
}
async function orgAddSrv(dir){
  if(!dir)return null;const n=((await askText("Nom du nouveau service de « "+dir+" » ?"))||"").trim().slice(0,80);if(!n)return null;
  if(orgSrvs(dir).some(x=>norm(x)===norm(n))){toast("Ce service existe déjà dans cette direction.");return n}
  try{await db.collection("services").doc().set({nom:n,direction:dir,t:new Date().toISOString(),par:P.id||""});jr("Service créé",dir+" › "+n);toast("Service « "+n+" » créé.");return n}catch(e){fail(e);return null}
}
async function orgDel(col,id){
  const o=(col==="directions"?refDir:refSrv).find(x=>x.id===id);if(!o)return;
  if(!(await ask("Retirer « "+o.nom+" » de la liste ? Les entrées déjà saisies ne sont pas modifiées.")))return;
  try{await db.doc(col+"/"+id).delete();jr(col==="directions"?"Direction retirée":"Service retiré",o.nom)}catch(e){fail(e)}
}
function pretTable(o){
  const t=today(),dd=p=>p.prevu?Math.round((new Date(t+"T12:00:00")-new Date(p.prevu+"T12:00:00"))/864e5):null;
  const rows=[...o].sort((x,y)=>cmp(x.prevu||"9999",y.prevu||"9999")),nl=rows.filter(late).length;
  return `<p class="mu"><b>${rows.length}</b> document${pls(rows.length)} en prêt${nl?` · <b style="color:var(--er)">${nl} en retard</b>`:""}</p>`+(rows.map(p=>{
    const d=dd(p),st=p.prevu&&!isNaN(d)?(d>0?`<span class="b er">En retard de ${d} j</span>`:d===0?`<span class="b wa">À rendre aujourd’hui</span>`:`<span class="b">Dans ${-d} j</span>`):'<span class="b">Sans date</span>';
    return `<div class="card"><b>${esc(p.docLabel)}</b><div class="mu">Emprunteur : <b>${esc(p.demandeur)}</b>${p.service?" ("+esc(p.service)+")":""}</div><div class="mu">Prêté le ${fmt(p.sortie)} · Retour prévu le ${fmt(p.prevu)} ${st}</div><div class="mu">${esc(p.mode)}</div><div class="acts"><button class="sm w" data-a="back" data-v="${esc(p.id)}">Enregistrer le retour</button></div></div>`}).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun document en prêt.</div></div></div>')+`<div class="row"><button data-a="pvprint">Version imprimable</button></div>`;
}
function repPrets(){
  const fd=d=>d?String(d).split("-").reverse().join("/"):"",o=prets.filter(p=>p.statut==="en_cours").sort((x,y)=>cmp(x.prevu||"9999",y.prevu||"9999"));
  return{titre:"Documents actuellement en prêt",ref:"PRETS-"+today(),meta:[["Date d’édition",fd(today())],["Documents en prêt",o.length],["En retard",o.filter(late).length]],sections:[{titre:"Liste des documents en prêt",head:["Document","Emprunteur","Service","Prêté le","Retour prévu","Statut"],rows:o.map(p=>[p.docLabel||"",p.demandeur||"",p.service||"",fd(p.sortie),fd(p.prevu),late(p)?"En retard":"Dans les délais"])}]};
}
function locHTML(){
  const m={};docs.filter(d=>d.statut!=="detruit").forEach(d=>{const k=d.empl||"";m[k]=m[k]||{e:0,u:0};m[k].e++;m[k].u+=+d.nb||0});
  const l=Object.entries(m).sort((a,b)=>cmp(a[0]||"￿",b[0]||"￿"));
  return `<div class="adm"><h2 style="margin-top:16px">Emplacements</h2><p class="mu">Où sont rangées vos archives. « Renommer » corrige le nom d’un emplacement sans déplacer les documents ; « Déplacer » range ailleurs tout ou partie de ses entrées.</p>`+(pgRend("lieux",l,([k,g])=>`<div class="card"><div class="top"><b>${esc(k||"Non renseigné")}</b><span class="mu">${g.e} entrée${pls(g.e)} · ${g.u} unité${pls(g.u)}</span></div>${k?`<div class="acts"><button class="sm" data-a="olocren" data-v="${esc(k)}">Renommer</button><button class="sm" data-a="oloc" data-v="${esc(k)}">Déplacer</button><button class="sm" data-a="oloclist" data-v="${esc(k)}">Liste à imprimer</button></div>`:""}</div>`,20)||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune entrée.</div></div></div>')+`</div>`;
}
/* 4.98 : renommer un emplacement = corriger son nom sur toutes ses entrées (pas un déplacement physique : l’historique des déplacements n’est pas modifié) */
async function locRename(old){
  const a=docs.filter(d=>d.statut!=="detruit"&&(d.empl||"")===old);if(!old||!a.length)return toast("Aucune entrée à cet emplacement.");
  const v=await askText("Nouveau nom de l’emplacement « "+old+" » ("+a.length+accNb(a.length," entrée(s)) :"),old);if(v==null)return;
  const n=String(v).replace(/\s+/g," ").trim().slice(0,120);
  if(!n)return toast("Indiquez le nouveau nom.");if(n===old)return;
  const ex=[...new Set(docs.filter(d=>d.statut!=="detruit"&&d.empl&&d.empl!==old).map(d=>d.empl))].find(x=>norm(x)===norm(n));
  if(ex&&!await ask("L’emplacement « "+ex+" » existe déjà. Réunir les "+a.length+accNb(a.length," entrée(s) de « ")+old+" » sous ce nom ?","Réunir"))return;
  const nom=ex||n;let k=0;toast("Renommage en cours…");
  try{for(let i=0;i<a.length;i+=200){await db.lot(a.slice(i,i+200).map(d=>({k:"u",p:"docs/"+d.id,o:{empl:nom}})));k=Math.min(a.length,i+200)}
    jr("Emplacement renommé","« "+old+" » → « "+nom+" » ("+a.length+accNb(a.length," entrée(s))"));toast("Emplacement renommé : "+nom+" ("+a.length+accNb(a.length," entrée(s))."))}
  catch(e){toast("Renommage interrompu après "+k+accNb(k," entrée(s) – ")+(e&&e.message||e))}
  render();
}
function openCompLoc(loc){openComp();const s=$("#f_cl");if(s){s.value=loc;compPrev();const n=$("#f_ne");if(n)n.focus()}}
function repEmpl(loc){
  const fd=d=>d?String(d).split("-").reverse().join("/"):"",a=docs.filter(d=>d.statut!=="detruit"&&(d.empl||"")===loc).sort((x,y)=>cmp(x.cote||"",y.cote||"")||x.annee-y.annee||tcmp(x,y));
  return{titre:"Liste de contrôle de l’emplacement : "+loc,ref:"EMPL-"+today(),meta:[["Emplacement",loc],["Entrées",a.length],["Unités",a.reduce((n,d)=>n+(+d.nb||0),0)],["Date d’édition",fd(today())],["Contrôle effectué par","………………"],["Date du contrôle","………………"]],sections:[{titre:"Entrées classées à cet emplacement",head:["Cote","Intitulé","Année","Unités","Présent","Observations"],rows:a.map(d=>[d.cote||"",d.intitule,d.annee,d.nb,"☐",""])}]};
}
function openMoveLoc(id){
  const d=docs.find(x=>x.id===id);if(!d)return;
  $("#dlg").innerHTML=`<h2>Changer l’emplacement</h2><div class="mu">${esc((d.cote?d.cote+" · ":"")+d.intitule+" ("+d.annee+")")}</div>${d.statut==="en_pret"?'<div class="mu" style="color:var(--wa)">Ce document est actuellement en sortie.</div>':""}<div class="card"><b>Emplacement actuel</b><div>${esc(d.empl||"Non renseigné")}</div></div>
  <label for="f_nl">Nouvel emplacement</label><input id="f_nl" list="dl_emp" placeholder="Ex. : Armoire 2" autocomplete="off">
  <div class="acts"><button class="pri" data-a="mlocsave" data-v="${esc(id)}">Enregistrer</button><button data-a="close">Annuler</button></div>`;
  if(!$("#dlg").open)$("#dlg").showModal();const i=$("#f_nl");if(i)i.focus();
}
async function moveLocSave(id){
  const d=docs.find(x=>x.id===id),n=String(($("#f_nl")||{}).value||"").trim().slice(0,120);if(!d)return;
  if(!n)return toast("Indiquez le nouvel emplacement.");
  if(norm(n)===norm(d.empl||""))return toast("C’est déjà l’emplacement actuel.");
  const mv={t:new Date().toISOString(),de:d.empl||"",vers:n,nom:P.name||""};
  const w=db.doc("docs/"+id).update({empl:n,moves:[...(d.moves||[]),mv].slice(-50)});$("#dlg").close();toast("Emplacement mis à jour : "+n+".");
  try{await w;jr("Emplacement modifié",(d.cote||d.intitule)+" : "+(d.empl||"—")+" → "+n)}catch(e){toast("Changement d’emplacement annulé – "+(e&&e.message||e))}
}
async function orgRename(dir,svc){
  const isS=!!svc,old=isS?svc:dir;
  let n=((await askText("Nouveau nom pour « "+old+" » ?",old))||"").trim().slice(0,80);if(!n||n===old)return;
  const same=norm(n)===norm(old),exists=!same&&(isS?orgSrvs(dir):orgDirs()).some(x=>norm(x)===norm(n));
  if(exists)n=(isS?orgSrvs(dir):orgDirs()).find(x=>norm(x)===norm(n));
  const aff=isS?docs.filter(d=>d.direction===dir&&d.service===old):docs.filter(d=>d.direction===old);
  const msg=(exists?"« "+n+" » existe déjà : fusionner « "+old+" » dedans ?":"Renommer « "+old+" » en « "+n+" » ?")+"\n"+aff.length+accNb(aff.length," entrée(s) seront mises à jour. Les cotes déjà attribuées ne changent pas.");
  if(!(await ask(msg,exists?"Fusionner":"Renommer")))return;
  const ops=[],U=(p,o)=>ops.push(["u",p,o]),D=p=>ops.push(["d",p]),nd=norm(n);
  if(isS){
    aff.forEach(d=>U("docs/"+d.id,{service:n}));
    membres.filter(m=>m.perimDir===dir&&m.perimSrv===old).forEach(m=>U("membres/"+m.uid,{perimSrv:n}));
    versements.filter(v=>v.direction===dir&&v.service===old).forEach(v=>U("versements/"+v.id,{service:n}));
    destr.filter(x=>x.direction===dir&&(x.srv||[]).includes(old)).forEach(x=>U("destructions/"+x.id,{srv:[...new Set(x.srv.map(s=>s===old?n:s))]}));
    const ro=refSrv.find(x=>x.direction===dir&&x.nom===old),rn=refSrv.find(x=>x.direction===dir&&norm(x.nom)===nd&&x!==ro);
    if(ro&&rn){ops.push(["gsrv",ro.id,rn.id]);D("services/"+ro.id)}else if(ro)U("services/"+ro.id,{nom:n});else if(!rn)ops.push(["s","services",{nom:n,direction:dir,t:new Date().toISOString(),par:P.id||""}]);
  }else{
    aff.forEach(d=>U("docs/"+d.id,{direction:n}));
    membres.filter(m=>m.perimDir===old).forEach(m=>U("membres/"+m.uid,{perimDir:n}));
    versements.filter(v=>v.direction===old).forEach(v=>U("versements/"+v.id,{direction:n}));
    destr.filter(x=>x.direction===old).forEach(x=>U("destructions/"+x.id,{direction:n}));
    refSrv.filter(x=>x.direction===old).forEach(x=>{const y=refSrv.find(y=>y.direction!==old&&norm(y.direction)===nd&&norm(y.nom)===norm(x.nom));if(y){ops.push(["gsrv",x.id,y.id]);D("services/"+x.id)}else U("services/"+x.id,{direction:n})});
    const ro=refDir.find(x=>x.nom===old),rn=refDir.find(x=>norm(x.nom)===nd&&x!==ro);
    if(ro&&rn){ops.push(["gdir",ro.id,rn.id]);D("directions/"+ro.id)}else if(ro)U("directions/"+ro.id,{nom:n});else if(!rn)ops.push(["s","directions",{nom:n,t:new Date().toISOString(),par:P.id||""}]);
  }
  try{
    const bq=await orgGedBloque(ops.filter(o=>o[0]==="d"&&o[1].startsWith("services/")).map(o=>o[1].slice(9)));
    if(bq.length)return toast("Fusion impossible : "+bq.map(id=>"« "+((refSrv.find(x=>x.id===id)||{}).nom||id)+" »").join(", ")+" "+(bq.length>1?"ont":"a")+" des documents dans la GED. Choisissez un nom qui n’existe pas encore pour renommer sans fusionner.");
    await orgAppliquer(ops);
    jr(isS?"Service renommé":"Direction renommée",(isS?dir+" › ":"")+old+" → "+n+" · "+aff.length+accNb(aff.length," entrée(s)")+(exists?" (fusion)":""));
    toast((exists?"Fusion terminée : ":"Renommage terminé : ")+aff.length+accNb(aff.length," entrée(s) mise(s) à jour."));
  }catch(e){fail(e)}
}
async function qDir(){
  const n=await orgAddDir();if(!n)return;
  const f=$("#f_direction"),s=$("#f_service");if(f)f.value=n;if(s){s.value="";s.focus()}srvList(n);
}
async function qSrv(){
  const d=((($("#f_direction")||{}).value)||"").trim();if(!d)return toast("Choisissez ou créez d’abord la direction.");
  const n=await orgAddSrv(d);if(!n)return;const s=$("#f_service");if(s)s.value=n;srvList(d);
}
function openAide(){
  const s=(t,x)=>`<h4>${t}</h4><div class="mu">${x}</div>`;
  $("#dlg").innerHTML=`<h2>Aide</h2>`+
  `<div class="card instcard"><img alt="" src="icone-192.png" width="40" height="40"><div><b>Installer l’application</b><div class="mu">Ordinateur, Mac, iPhone, iPad, Android ou tablette : une icône Archives NITA, l’ouverture en plein écran et les notifications.</div></div><button class="pri" data-a="install">Installer</button></div>`+
  s("Inventaire","« + Ajouter » crée une entrée (direction, service, année, intitulé, support, nombre). La cote est automatique. Choisissez la catégorie de conservation : l’échéance en découle. Importer Excel ajoute des entrées sans doublons ; Étiquettes imprime des codes QR.")+
  s("Versements","Un service remet des documents : saisissez le bordereau, contrôlez-le, puis acceptez-le. Les entrées sont alors créées dans l’inventaire.")+
  s("Prêts et consultations","Demande, validation par le responsable, traitement par l’archiviste sous 24 h ouvrables, puis retour. Un prêt interne doit être validé par le chef de service ou le directeur.")+
  s("Reproductions (copies scannées)","La reproduction est la troisième forme de communication des archives, avec la consultation sur place et le prêt. Un agent la demande par « Demande de reproduction (copie scannée) » : chrono, pièce voulue, motif ; son responsable la valide, les administrateurs et archivistes sont prévenus par e-mail. L’archiviste la délivre par « Traiter : délivrer la reproduction » ou « Reproduction » : scan par l’appareil photo, mention « Copie – NITA SA – destinée à … » sur chaque page, lien réservé au compte du destinataire (3 ouvertures, 3 jours), lecture seule pour les documents confidentiels, motif obligatoire hors périmètre. L’agent la retrouve dans « Mes reproductions ». Les fichiers sont supprimés après 90 jours ; le « Registre des reproductions délivrées » garde toutes les traces, par utilisateur ou par période, avec export Excel.")+
  s("Conservation","Les entrées à éliminer sont regroupées en liste. Il faut 4 validations (5 si document sensible), puis la destruction, qui est définitive. Faites signer le procès-verbal sur papier avant de détruire.")+
  s("Contrôles","Le contrôle périodique vérifie chaque entrée : présente, absente ou dégradée. Clôturez-le à la fin.")+
  s("Notifications sur le téléphone","Chaque utilisateur peut recevoir sur son téléphone, comme un message, ce qui le concerne : demande validée ou refusée, documents prêts, rappel de retour et retard, accès à un document accordé ou refusé, réponse à une recherche, alerte de connexion ; les administrateurs reçoivent en plus les nouvelles demandes et les alertes de sécurité. Activation : Mon compte › Notifications sur cet appareil › Activer. Les e-mails continuent d’arriver. Sur iPhone et iPad, installez d’abord l’application sur l’écran d’accueil (Partager › Sur l’écran d’accueil) et ouvrez-la depuis son icône. Le contenu des notifications est chiffré pour votre seul appareil.")+
  s("Demandes d’accès","Une personne sans compte touche « Demander un accès » sur la page de connexion, choisit son mot de passe (son compte reste bloqué jusqu’à l’acceptation, supprimé en cas de refus) et renseigne son nom, son prénom, son téléphone, son e-mail, la Direction Niamey ou sa cellule, puis sa direction et son service (Niamey) ou sa coordination et son service (cellules), et son poste. Les administrateurs reçoivent un e-mail et traitent la demande dans Équipe : en acceptant, ils choisissent le rôle et le périmètre ; la personne reçoit un lien pour choisir son mot de passe. En cas de refus, le motif lui est envoyé.")+
  s("Sauvegardes","Une sauvegarde complète (base et fichiers) est faite automatiquement chaque nuit sur un stockage séparé, contrôlée par empreinte SHA-256, avec un test de restauration chaque dimanche. Rien n’est gardé sur les appareils. La « Sauvegarde Excel » reste disponible pour une copie hors ligne : rangez-la en lieu sûr.")+s("Normes d’archivage","<b>ISO 15489-1</b> (gestion des documents d’activité) : plan de classement, calendrier de conservation, sort final, éliminations avec 4 ou 5 validations et procès-verbal, gel des destructions, contrôles périodiques. <b>ISO 16175 / MoReq</b> : traçabilité de chaque action, droits par rôle et par direction, registre des accès accordés. <b>ISO 23081</b> (métadonnées) et <b>ISO 15836</b> (Dublin Core) : métadonnées de chaque entrée, exportées en Dublin Core dans le paquet d’archives. <b>ISAD(G)</b> et <b>EAD</b> : description archivistique à plusieurs niveaux et export XML EAD (onglet Description). <b>ISO 14721 (OAIS)</b> et <b>BagIt (RFC 8493)</b> : « Paquet d’archives » de l’inventaire (Inventaire › Paquet d’archives), auto-vérifiable par empreintes SHA-256. <b>ISO 19005 (PDF/A-2b)</b> : copies de conservation des fichiers numérisés. <b>Intégrité</b> : journal chaîné par empreintes et scellé chaque nuit, sauvegardes contrôlées et restauration testée chaque semaine.")+
  (window.PLATFORM_SB?`<div class="card" style="margin-top:12px"><b>Une idée, un problème, une question ?</b><div class="mu">Écrivez directement au Service Archivage : votre message arrive par e-mail aux administrateurs, et vous recevez la réponse par e-mail.</div><button class="pri" style="margin-top:8px" data-a="sgopen">Suggestion ou problème</button></div>`:"")+
  `<div class="acts"><button class="pri" data-a="tour">Visite guidée</button><button data-a="diag">Diagnostic technique</button><button data-a="close">Fermer</button></div>`;
  if(!$("#dlg").open)$("#dlg").showModal();
}
/* ---- 4.71 : Aide › Installer l'application (tous les appareils) ---- */
function instAppareil(){
  const u=navigator.userAgent||"",tch=navigator.maxTouchPoints>1;
  const ipad=/iPad/.test(u)||(/Macintosh/.test(u)&&tch),ios=/iPhone|iPod/.test(u)||ipad,android=/Android/.test(u);
  const inApp=/FBAN|FBAV|FB_IAB|Instagram|Line\/|GSA\/|Snapchat|Twitter|LinkedInApp|MicroMessenger|; wv\)|WhatsApp/i.test(u);
  const edge=/Edg\//.test(u),ff=/Firefox|FxiOS/.test(u),samsung=/SamsungBrowser/.test(u),chrome=/Chrome|CriOS/.test(u)&&!edge&&!samsung;
  const nav=inApp?"navigateur intégré":edge?"Edge":ff?"Firefox":samsung?"Samsung Internet":chrome?"Chrome":/Safari/.test(u)?"Safari":"navigateur";
  const k=ios?(ipad?"ipad":"iphone"):android?(/Mobile/.test(u)?"android":"tabandroid"):/Macintosh|Mac OS X/.test(u)?"mac":/Windows/.test(u)?"windows":/CrOS/.test(u)?"chromebook":/Linux/.test(u)?"linux":"autre";
  return {k,nav,inApp,ff,ios,android};
}
const INST_ETAPES={
  iphone:["iPhone",["Ouvrez l’application dans <b>Safari</b> (ou Chrome, Edge).","Touchez <b>Partager</b> (le carré avec une flèche vers le haut), en bas de l’écran ou dans le menu <b>•••</b>.","Faites défiler et touchez <b>« Sur l’écran d’accueil »</b>. Si l’option « Ouvrir comme app web » apparaît, laissez-la activée.","Touchez <b>Ajouter</b> : l’icône Archives NITA apparaît sur l’écran d’accueil. Ouvrez toujours l’application par cette icône (indispensable pour les notifications)."]],
  ipad:["iPad",["Ouvrez l’application dans <b>Safari</b> (ou Chrome, Edge).","Touchez <b>Partager</b> (le carré avec une flèche), en haut à droite de l’écran.","Touchez <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.","Ouvrez ensuite l’application par l’icône Archives NITA."]],
  android:["Téléphone Android",["Ouvrez l’application dans <b>Chrome</b>.","Touchez le menu <b>⋮</b> en haut à droite.","Touchez <b>« Installer l’application »</b> (ou « Ajouter à l’écran d’accueil » puis <b>Installer</b>).","Confirmez : l’icône Archives NITA apparaît sur l’écran d’accueil et dans la liste des applications.","Avec <b>Samsung Internet</b> : menu <b>≡</b> › « Ajouter la page à » › <b>Écran d’accueil</b>."]],
  tabandroid:["Tablette Android",["Ouvrez l’application dans <b>Chrome</b>.","Touchez le menu <b>⋮</b> en haut à droite, puis <b>« Installer l’application »</b>.","Confirmez avec <b>Installer</b> : l’icône apparaît sur l’écran d’accueil."]],
  windows:["Ordinateur Windows",["Ouvrez l’application dans <b>Chrome</b> ou <b>Edge</b> (Firefox ne permet pas l’installation).","Cliquez sur l’icône <b>Installer</b> (un écran avec une flèche) à droite de la barre d’adresse.","Sinon, Chrome : menu <b>⋮</b> › « Caster, enregistrer et partager » › <b>« Installer la page en tant qu’application »</b> ; Edge : menu <b>…</b> › Applications › <b>« Installer ce site en tant qu’application »</b>.","Confirmez avec <b>Installer</b> : l’application s’ouvre dans sa propre fenêtre et se retrouve dans le menu Démarrer (vous pouvez l’épingler à la barre des tâches)."]],
  mac:["Mac",["Avec <b>Safari</b> (macOS Sonoma ou plus récent) : menu <b>Fichier</b> › <b>« Ajouter au Dock »</b>, puis <b>Ajouter</b>.","Avec <b>Chrome</b> ou <b>Edge</b> : cliquez sur l’icône <b>Installer</b> à droite de la barre d’adresse (ou menu › « Installer la page en tant qu’application »).","L’application s’ouvre dans sa propre fenêtre ; elle se retrouve dans le Dock et dans le dossier Applications."]],
  chromebook:["Chromebook",["Ouvrez l’application dans <b>Chrome</b>.","Cliquez sur l’icône <b>Installer</b> à droite de la barre d’adresse (ou menu <b>⋮</b> › « Installer la page en tant qu’application »).","Confirmez : l’application apparaît dans le lanceur."]],
  linux:["Ordinateur Linux",["Ouvrez l’application dans <b>Chrome</b>, <b>Chromium</b> ou <b>Edge</b>.","Cliquez sur l’icône <b>Installer</b> à droite de la barre d’adresse, puis confirmez."]]
};
/* 4.75 – Installation en un toucher : la fenêtre officielle du navigateur s'ouvre directement quand il le permet
   (Android, Chrome ou Edge sur ordinateur) ; sinon (iPhone, iPad, navigateur intégré, Firefox) on affiche les étapes */
function instDirect(){
  const p=window.__instP;
  if(!p||appInstallee())return openInstall();
  window.__instP=null;
  try{p.prompt()}catch(e){return openInstall()}
  Promise.resolve(p.userChoice).then(r=>{if(r&&r.outcome==="accepted"){const d=document.getElementById("dlg");if(d&&d.open)d.close();toast("Installation en cours : l’icône Archives NITA va apparaître sur votre appareil.")}}).catch(()=>{});
}
window.instDirect=instDirect;
addEventListener("appinstalled",()=>{const n=document.getElementById("ninst");if(n){n.style.display="none";try{navMore()}catch(e){}}const l=document.getElementById("sb_inst");if(l&&l.parentNode)l.parentNode.remove()});
function openInstall(){
  const A=instAppareil(),inst=appInstallee();
  const liste=k=>`<ol class="instol">${INST_ETAPES[k][1].map(x=>`<li>${x}</li>`).join("")}</ol>`;
  const ici=INST_ETAPES[A.k];let etat;
  if(inst)etat=`<div class="card ok"><b>✓ L’application est déjà installée sur cet appareil.</b><div class="mu">Pour l’installer ailleurs, choisissez l’appareil ci-dessous ou scannez le code avec le téléphone.</div></div>`;
  else if(window.__instP)etat=`<div class="card"><b>Votre appareil : ${esc(ici?ici[0]:"ordinateur")} (${esc(A.nav)})</b><div class="mu">L’installation se fait en un clic.</div><div class="acts" style="position:static;border:0;padding:0;margin:10px 0 0"><button class="pri" id="inst_maint">Installer maintenant</button></div></div>`;
  else if(A.inApp)etat=`<div class="card late"><b>Ouvrez d’abord ce lien dans ${A.ios?"Safari":"Chrome"}</b><div class="mu">Le navigateur intégré (WhatsApp, Facebook, Gmail…) ne permet pas d’installer l’application. Touchez le menu (⋮ ou •••) puis « Ouvrir dans ${A.ios?"Safari":"Chrome"} », ou copiez le lien ci-dessous et collez-le dans ${A.ios?"Safari":"Chrome"}.</div></div>`;
  else if(A.ff&&!A.ios&&!A.android)etat=`<div class="card late"><b>Firefox ne permet pas d’installer l’application</b><div class="mu">Ouvrez le lien dans Chrome ou Edge (ou Safari sur Mac), puis suivez les étapes ci-dessous.</div></div>`+(ici?`<h4>${esc(ici[0])}</h4>`+liste(A.k):"");
  else etat=ici?`<div class="card"><b>Votre appareil : ${esc(ici[0])} (${esc(A.nav)})</b>${liste(A.k)}</div>`:`<div class="card"><div class="mu">Ouvrez l’application dans Chrome, Edge ou Safari, puis utilisez l’option « Installer » ou « Sur l’écran d’accueil » du navigateur.</div></div>`;
  const autres=Object.keys(INST_ETAPES).filter(k=>k!==A.k||inst||window.__instP);
  const horsSession=!!document.getElementById("sbauth");
  $("#dlg").innerHTML=`<h2><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 18h.01M12 7v6m-2.5-2.5L12 13l2.5-2.5"/></svg>Télécharger l’application</h2>
  <p class="mu">Une fois installée, Archives NITA s’ouvre comme une application : icône sur l’écran d’accueil ou le bureau, plein écran, mises à jour automatiques et notifications (sur iPhone et iPad, les notifications ne fonctionnent qu’avec l’application installée). Aucune donnée n’est gardée sur l’appareil.</p>
  ${etat}
  <h4 style="margin-top:14px">${inst||window.__instP?"Installer sur un autre appareil":"Autres appareils"}</h4>
  ${autres.map(k=>`<details class="vh"><summary>${esc(INST_ETAPES[k][0])}</summary>${liste(k)}</details>`).join("")}
  <div class="card instqr"><div id="inst_qr" aria-hidden="true"></div><div><b>Ouvrir sur le téléphone</b><div class="mu">Scannez ce code avec l’appareil photo du téléphone ou de la tablette, puis suivez les étapes.</div><div class="mu" style="word-break:break-all;margin-top:4px">${esc(APP_URL)}</div><button id="inst_cp" style="margin-top:8px">Copier le lien</button></div></div>
  <div class="acts">${horsSession?"":`<button data-a="aide">Retour à l’Aide</button>`}<button class="pri" data-a="close">Fermer</button></div>`;
  if(!$("#dlg").open)$("#dlg").showModal();
  libQ().then(()=>{const q=$("#inst_qr");if(q&&window.qrcode)q.innerHTML=qrSvg(APP_URL)}).catch(()=>{const q=$("#inst_qr");if(q)q.remove()});
  const cp=$("#inst_cp");if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(APP_URL);cp.textContent="Lien copié"}catch(e){cp.textContent="Copie impossible : notez l’adresse ci-dessus"}};
  const go=$("#inst_maint");if(go)go.onclick=async()=>{const p=window.__instP;if(!p)return;window.__instP=null;p.prompt();
    try{const r=await p.userChoice;if(r&&r.outcome==="accepted"){$("#dlg").close();toast("Installation en cours : l’icône Archives NITA va apparaître sur votre appareil.")}else openInstall()}catch(e){openInstall()}};
}
function labSel(){
  const g=k=>($("#f_"+k)||{value:""}).value.trim(),q=norm(g("lq"));
  return docs.filter(d=>d.statut!=="detruit"&&(!g("ld")||d.direction===g("ld"))&&(!g("lan")||String(d.annee)===g("lan"))&&(!g("le")||(d.empl||"")===g("le"))&&(!q||norm(d.intitule).includes(q)));
}
function labPreview(){
  const o=$("#lcount");if(!o||!$("#go3"))return;const n=labSel().length;
  o.innerHTML=`<b>${n}</b> étiquette${pls(n)}`+(n>200?" : trop nombreuses (200 maximum), affinez la sélection":"");$("#go3").disabled=!n||n>200;
}
function openLabs(){
  const em=[...new Set(docs.filter(d=>d.statut!=="detruit").map(d=>d.empl||""))].filter(Boolean).sort(cmp),dirs=[...new Set(docs.map(d=>d.direction))].sort(ocmp);
  $("#dlg").innerHTML=`<h2>Étiquettes</h2>${inp("lq","Intitulé contenant")}
  <label for="f_ld">Direction</label><select id="f_ld"><option value="">Toutes</option>${dirs.map(x=>`<option>${esc(x)}</option>`).join("")}</select>
  ${inp("lan","Année (facultatif)","",'type="number" inputmode="numeric"')}
  <label for="f_le">Emplacement</label><select id="f_le"><option value="">Tous</option>${em.map(x=>`<option>${esc(x)}</option>`).join("")}</select>
  <p id="lcount" class="mu"></p>
  <div class="mu">Le fichier obtenu s’ouvre dans le navigateur : imprimez-le en A4 (12 étiquettes par page). Chaque étiquette porte l’émetteur, le contenu, la période, la cote et un code QR qui ouvre la fiche.</div>
  <div class="acts"><button class="pri" id="go3" data-a="dolabs" disabled>Générer</button><button data-a="close">Fermer</button></div>`;
  $("#dlg").oninput=labPreview;$("#dlg").onchange=labPreview;$("#dlg").showModal();labPreview();
}
async function genLabels(list){
  if(!list.length)return;
  if(list.length>200)return toast("200 étiquettes au maximum par fichier.");
  if(!await libQ())toast("Le générateur de codes QR n’a pas pu se charger : étiquettes sans code QR.");
  const logo=(document.querySelector(".hd img")||{}).src||"";
  const lab=d=>`<div class="l"><div class="x"><div class="h">Service des Archives</div><div><b>Émetteur :</b> ${esc(d.direction)} › ${esc(d.service)}</div><div><b>Contenu :</b> ${esc(d.intitule)}</div><div><b>Période :</b> ${esc(d.mois?d.mois+" ":"")}${esc(d.annee)}</div><div><b>Cote :</b> ${esc(d.cote||"–")}</div><div class="s">${esc(d.type)}${d.empl?" · "+esc(d.empl):""}</div></div><div class="q">${window.qrcode?qrSvg(APP_URL+"#"+d.id):""}</div></div>`;
  const css=`@page{size:A4;margin:8mm}body{margin:0;font:10px/1.3 Arial,sans-serif;color:#000}.g{display:grid;grid-template-columns:1fr 1fr;gap:3mm}.l{border:1px solid #000;border-radius:3px;padding:2mm;display:flex;gap:2mm;height:44mm;box-sizing:border-box;break-inside:avoid;overflow:hidden}.x{flex:1;min-width:0}.h{font-weight:bold;color:#25348A;border-bottom:2px solid #E8561A;margin-bottom:1mm;padding:2mm 0 1mm 21mm;background:url(${logo}) no-repeat left center/19mm auto;min-height:6mm}.q{width:26mm;flex:none}.q svg{width:100%}.s{color:#444;margin-top:1mm}`;
  const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Étiquettes</title><style>${css}</style></head><body><div class="g">${list.map(lab).join("")}</div></body></html>`;
  // aperçu dans l'application, puis impression ou PDF (le fichier reste proposé en secours)
  let z=document.getElementById("printzone");if(!z){z=document.createElement("div");z.id="printzone";document.body.appendChild(z)}
  const sc=css.replace("body{","#printzone .pzw{").replace(/\.(g|l|x|h|q|s)([{ ])/g,"#printzone .pz$1$2");
  const corps=list.map(lab).join("").replace(/class="(g|l|x|h|q|s)"/g,'class="pz$1"');
  z.innerHTML=`<style>${sc}</style><div class="pzbar"><b>${list.length} étiquette${pls(list.length)} · format A4, 12 par page</b><span><button class="pri" id="pzp">Imprimer / PDF</button><button id="pzf">Fichier</button><button id="pzx">Fermer</button></span></div><div class="pzw"><div class="pzg">${corps}</div></div>`;
  if($("#dlg").open)$("#dlg").close();
  document.body.classList.add("pzon");z.scrollTop=0;
  $("#pzp").onclick=()=>{try{window.print()}catch(e){toast("Impression impossible ici : utilisez « Fichier ».")}};
  $("#pzx").onclick=()=>{document.body.classList.remove("pzon");z.innerHTML=""};
  $("#pzf").onclick=async()=>{let dl=null;try{dl=await PF.use("downloads")}catch(e){}if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");try{await dl.save({filename:"etiquettes.html",data:html})}catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}};
  jr("Étiquettes préparées",list.length+accNb(list.length," étiquette(s)"));
}


/* ---- Contrôles de qualité des données (emplacement, doublons, retours prévus) ---- */
const MZ={d:null,p:null,v:{}};
function mz(k,fn){if(MZ.d!==docs||MZ.p!==prets){MZ.d=docs;MZ.p=prets;MZ.v={}}return k in MZ.v?MZ.v[k]:(MZ.v[k]=fn())}
const nEchu=()=>mz("echu",()=>docs.filter(echu).length);
function chkData(){return mz("chk",chkData0)}
function chkData0(){
  const act=docs.filter(d=>d.statut!=="detruit"),g={};
  act.forEach(d=>{const k=[d.service,d.annee,d.mois||"",String(d.intitule||"").trim().toLowerCase()].join("|");(g[k]=g[k]||[]).push(d)});
  const dbl=Object.values(g).filter(a=>a.length>1&&!/sans nom|non renseign/i.test(a[0].intitule||""));
  return{empl:act.filter(d=>!String(d.empl||"").trim()),dbl,np:prets.filter(p=>p.statut==="en_cours"&&!p.prevu)};
}
function chkList(k){
  const C=chkData(),L=k==="empl"?C.empl.slice().sort((a,b)=>a.annee-b.annee||ocmp(a.intitule,b.intitule)):[];
  const line=(d,x)=>`<div class="card"><div class="top"><div><b>${esc(d.intitule)}</b><div class="mu">${esc(d.service)} · ${esc(d.annee)}${d.mois?" · "+esc(d.mois):""}${d.cote?" · "+esc(d.cote):""}${x||""}</div></div><button class="sm w" data-a="edit" data-v="${esc(d.id)}">Modifier</button></div></div>`;
  let h="";
  if(k==="empl")h=`<h2>Entrées sans emplacement (${L.length})</h2><p class="mu">Ouvrez chaque entrée pour indiquer où elle est rangée (étage, étagère, armoire…).</p>`+pgRend("empl",L,d=>line(d),50);
  else if(k==="dbl")h=`<h2>Doublons probables (${C.dbl.length} groupe${pls(C.dbl.length)})</h2><p class="mu">Ces entrées ont le même service, la même année, le même mois et le même intitulé. Vérifiez sur le rayonnage : s’il s’agit de deux chemises distinctes, précisez l’intitulé (ex. « (1/2) », « (2/2) ») ; sinon supprimez le doublon.</p>`+C.dbl.map(a=>`<h4>${esc(a[0].intitule)} · ${esc(a[0].annee)} (${a.length} entrées)</h4>`+a.map(d=>line(d,d.empl?" · "+esc(d.empl):"")).join("")).join("");
  else if(k==="np")h=`<h2>Sorties sans date de retour prévue (${C.np.length})</h2><p class="mu">Sans date prévue, l’application ne peut pas signaler les retards. Ouvrez l’onglet Prêts pour relancer les emprunteurs ou enregistrer les retours.</p>`+C.np.slice().sort((a,b)=>(a.sortie||"")<(b.sortie||"")?-1:1).slice(0,300).map(p=>`<div class="card"><b>${esc(p.docLabel||p.docId)}</b><div class="mu">${esc(p.demandeur)} · ${esc(p.service)} · sortie le ${fmt(p.sortie)}</div></div>`).join("")+`<div class="acts"><button class="pri" data-a="tab" data-v="pret">Ouvrir les prêts</button></div>`;
  $("#dlg").innerHTML=h+`<div class="acts"><button data-a="close">Fermer</button></div>`;
  if(!$("#dlg").open)$("#dlg").showModal();
}
/* ---- Panneau « À traiter » et export du PV de destruction ---- */
function todo(){
  const L=[],dv=demandes.filter(demCanVal).length,dt=demandes.filter(x=>x.statut==="validee"),dl=dt.filter(x=>(a=>!!a&&a<today())(addWork(x.valLe,1))).length;
  const rl=prets.filter(late).length,lv=destr.filter(x=>x.statut==="a_valider").length,cc=controles.filter(c=>c.statut==="en_cours").length,va=versements.filter(v=>v.statut==="a_controler").length,sc=docs.filter(d=>!d.cat&&d.statut!=="detruit").length;
  const mr=demandes.filter(x=>x.par===P.id&&x.statut==="refusee").length;
  if(P.val&&dv)L.push([dv+accNb(dv," demande(s) à valider"),"pret"]);
  if(P.arch&&dt.length)L.push([dt.length+accNb(dt.length," demande(s) validée(s) à traiter")+(dl?" dont "+dl+" hors délai de 24 h":""),"pret",dl>0]);
  if(P.arch&&rl)L.push([rl+accNb(rl," retour(s) en retard"),"pret",true]);
  const fr=prets.filter(p=>p.statut==="en_cours"&&p.finLe).length;if(P.arch&&fr)L.push([fr+accNb(fr," document(s) terminé(s) à récupérer chez l’emprunteur"),"pret",true]);
  if(mr)L.push([mr+accNb(mr," de vos demandes refusée(s)"),"pret"]);
  const mv=demandes.filter(x=>x.par===P.id&&x.statut==="validee").length;if(!P.stf&&mv)L.push([mv+accNb(mv," de vos demandes validée(s) : le Service Archivage prépare les documents"),"pret"]);
  const nc0=docs.filter(d=>!d.cote&&d.statut!=="detruit").length;if(P.admin&&nc0)L.push([nc0+accNb(nc0," entrée(s) sans cote (Maintenance des données)"),"adm"]);
  const ab=docs.filter(d=>d.ctl==="absent"||d.ctl==="degrade").length;if(P.arch&&ab)L.push([ab+accNb(ab," entrée(s) introuvable(s) ou dégradée(s) au dernier contrôle"),"inv"]);
  const bs=mz("bientot",()=>docs.filter(bientot).length);if(P.arch&&bs)L.push([bs+accNb(bs," entrée(s) arrivent à échéance dans 6 mois (à préparer)"),"cons"]);
  const ev=mz("aeval",()=>docs.filter(aeval).length);if(P.arch&&ev)L.push([ev+accNb(ev," entrée(s) à évaluer (tri ou destruction partielle)"),"cons"]);
  if(P.admin&&SVG&&!SVG.err&&docs.length){const h=SVG.dernier_ok?(Date.now()-Date.parse(SVG.dernier_ok))/36e5:1e9;if(h>36)L.push(["Sauvegarde externe de nuit à vérifier ("+(SVG.dernier_ok?"dernière réussie il y a "+nbAcc(Math.max(1,Math.round(h/24))," jour(s)"):"aucune réussie")+")","adm",true])}
  if(P.arch&&!P.obs&&window.PLATFORM_SB){ltCompte();if(LTN)L.push([LTN+accNb(LTN," courrier(s) numéroté(s) en attente de signature"),"lettres"])}
  if(P.admin&&window.PLATFORM_SB&&typeof sgCompte==="function"){sgCompte();if(SGN)L.push([SGN+accNb(SGN," suggestion(s) à lire"),"sg:"])}
  if(P.admin&&INSC&&INSC.n)L.push([INSC.n+accNb(INSC.n," demande(s) d’accès à l’application à traiter"),"team",true]);
  if(lv)L.push([lv+accNb(lv," liste(s) de destruction en préparation"),"cons"]);
  if(P.arch&&cc)L.push([cc+accNb(cc," contrôle(s) en cours"),"cons"]);
  if(P.arch&&va)L.push([va+accNb(va," versement(s) à contrôler"),"vers"]);
  if(P.arch&&sc)L.push([sc+accNb(sc," entrée(s) sans catégorie de conservation"),"cons"]);
  const C=chkData();
  if(P.arch&&C.empl.length)L.push([C.empl.length+accNb(C.empl.length," entrée(s) sans emplacement"),"chk:empl"]);
  if(P.arch&&C.dbl.length)L.push([C.dbl.length+accNb(C.dbl.length," doublon(s) probable(s) dans l’inventaire (même service, année, mois et intitulé)"),"chk:dbl"]);
  if(P.arch&&C.np.length)L.push([C.np.length+accNb(C.np.length," sortie(s) en cours sans date de retour prévue"),"chk:np"]);
  return L.length?`<h2>À traiter <span class="hn">${L.length}</span></h2><div class="card tdl">`+[...L].sort((x,y)=>(y[2]?1:0)-(x[2]?1:0)).map(l=>{const k=String(l[1]).startsWith("chk:"),g=l[1]==="sg:";return `<button class="tdi${l[2]?" urg":""}" data-a="${esc(g?"sgadm":k?"chk":"tab")}" data-v="${esc(k?l[1].slice(4):l[1])}"><i class="dot" aria-hidden="true"></i><span>${esc(l[0])}</span><svg class="ni chv" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`}).join("")+`</div>`:"";
}
async function expPV(id){
  const x=destr.find(y=>y.id===id);if(!x)return;
  if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger. Rechargez la page.");
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  let ps={};try{const ids=[...new Set(Object.values(x.ap||{}).filter(v=>v&&v!=="x"))];if(ids.length&&user)ps=await user.profiles(ids)}catch(e){}
  const done=x.statut==="detruit",ap=x.ap||{},it=x.items||[],n=it.reduce((s,i)=>s+(+i.nb||0),0),nm=u=>u?((ps[u]&&ps[u].name)||"validé"):"en attente";
  const aoa=[["NITA SA – Service des Archives"],[(done?"Procès-verbal de destruction ":"Liste de destruction ")+x.num],["Motif",x.motif],["Document sensible",x.sensible?"Oui":"Non"],["Nombre d’entrées",it.length],["Nombre d’unités",n],
    ...(done?[["Date de destruction",fmt(x.date)],["Méthode",x.methode],["Personne ou prestataire présent",x.obs]]:[]),[],["Validations"],
    ...AP.filter((a,i)=>i<4||x.sensible).map((a,i)=>[a,nm(ap[i])]),[],["N°","Désignation","Unités","Fin de conservation"],...it.map((i,j)=>[j+1,i.label,i.nb,i.fin]),[],["Le Chef du Service Archives","","Le Directeur AJ/RH"]];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),"PV");
  try{await dl.save({filename:x.num+(done?"":"-liste")+".xlsx",data:XLSX.write(wb,{bookType:"xlsx",type:"array"})})}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}


/* ---- Sauvegarde complète et restauration ---- */
let restData=null;
const RCOLS=()=>({docs:docs,versements:versements,destructions:destr,demandes:demandes,prets:prets,controles:controles,membres:membres,lots:lots,journal:journal,copies:copies,directions:refDir,services:refSrv});
async function expAll(){
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const data={app:"archives-nita",version:1,date:today(),...RCOLS()};
  try{await dl.save({filename:"sauvegarde-archives-"+today()+".json",data:JSON.stringify(data)});try{localStorage.setItem("bk",today())}catch(x){}}
  catch(e){if(!e||e.code!=="declined")toast("Sauvegarde impossible : "+(e&&e.message||e))}
}
function openRest(){
  restData=null;
  $("#dlg").innerHTML=`<h2>Restaurer une sauvegarde</h2><p class="mu">Choisissez un fichier de sauvegarde (.json). Les éléments déjà présents ne sont pas écrasés.</p><input type="file" id="rf" accept=".json,application/json"><p id="rmsg" class="mu"></p><div class="acts"><button class="pri" id="rgo" data-a="dorest" disabled>Restaurer</button><button data-a="close">Fermer</button></div>`;
  $("#dlg").showModal();
}
async function readRest(file){
  if(!file)return;const o=$("#rmsg");
  try{
    const d=JSON.parse(await file.text());if(d.app!=="archives-nita")throw new Error("fichier non reconnu");
    restData=d;const cur=RCOLS(),L=[];let tot=0;
    for(const k in cur){const have=new Set(cur[k].map(x=>x.id)),n=(d[k]||[]).filter(x=>!have.has(x.id)).length;tot+=n;L.push(`${k} : ${n} à restaurer`)}
    o.innerHTML=`Sauvegarde du ${fmt(d.date)}.<br>${L.join("<br>")}`;$("#rgo").disabled=!tot;
  }catch(e){restData=null;o.textContent="Fichier illisible : "+e.message;$("#rgo").disabled=true}
}
async function doRest(){
  if(!restData)return;const o=$("#rmsg"),cur=RCOLS();$("#rgo").disabled=true;let n=0;
  try{
    for(const k in cur){
      const have=new Set(cur[k].map(x=>x.id)),todo=(restData[k]||[]).filter(x=>!have.has(x.id));
      for(let i=0;i<todo.length;i+=10){
        await Promise.all(todo.slice(i,i+10).map(({id,...r})=>db.doc(k+"/"+id).set(r)));
        n+=Math.min(10,todo.length-i);o.textContent=`Restauration… ${n} éléments écrits (${k})`;
      }
    }
    jr("Restauration de sauvegarde",n+accNb(n," élément(s) restauré(s)"));o.textContent=`Terminé : ${n} éléments restaurés.`;restData=null;
  }catch(e){o.textContent="Interrompu : "+(e&&e.message||e)+". Relancez : les éléments déjà écrits seront ignorés.";$("#rgo").disabled=false}
}

function bkSchedule(){} /* 4.63 : plus aucune copie de l’inventaire sur l’appareil (sauvegarde serveur de nuit) */
/* ---- État de la sauvegarde externe de nuit (Cloudflare R2), visible de l’administrateur ---- */
let SVG=null;
async function svgLoad(force){if(!P.admin||!gsb())return null;if(!force&&SVG&&Date.now()-SVG.t<6e5)return SVG;SVG={t:Date.now(),err:1};try{const {data,error}=await gsb().rpc("sauvegarde_etat");if(error)throw error;SVG={t:Date.now(),...(data||{})}}catch(e){}return SVG}
function svgLine(S){if(!S||S.err)return "";const h=S.dernier_ok?(Date.now()-Date.parse(S.dernier_ok))/36e5:null,bon=h!==null&&h<36;return `<div class="card top"><div><b>Sauvegarde externe de nuit</b><div class="mu">${S.dernier_ok?"Dernière réussie le "+esc(new Date(S.dernier_ok).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})):"Aucune réussie pour l’instant"}${S.detail?" · "+esc(S.detail):""}</div></div><span class="b ${bon?"ok":"er"}">${bon?"À jour":"À vérifier"}</span></div>`}
async function bkRender(){
  const o=$("#bklist");if(!o)return;
  const sv=svgLine(await svgLoad());
  o.innerHTML=sv||'<p class="mu">État de la sauvegarde de nuit visible par les administrateurs.</p>';
}
