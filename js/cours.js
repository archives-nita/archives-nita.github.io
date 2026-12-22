/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   5.18 : « Petits cours d’archivage » (module chargé à la demande). Fiches d’une minute adaptées au profil connecté,
   questions de contrôle, « J’ai lu », fiche PDF à imprimer au modèle NITA et suivi des lectures (administrateur,
   archiviste, observateur). Contenu aligné sur SA-POL-001 et SA-PROC-001 v1.2. Ne pas modifier sans relancer tests/csp.js. */
(function(){
"use strict";
const CRS_I=p=>`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CRS_ICO={
  boite:'<path d="M3 7h18v4H3z"/><path d="M5 11v9h14v-9"/><path d="M10 15h4"/>',
  sablier:'<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 10 5 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 5-10 9s10 4 10 9"/>',
  cadenas:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/>',
  main:'<path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h5"/>',
  livre:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6"/>',
  camion:'<path d="M2 7h12v9H2z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  valide:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  ciseaux:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  circuit:'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6 8l5 8M18 8l-5 8"/>',
  loupe:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="m8 11 2 2 4-4"/>',
  sac:'<path d="M6 8h12l1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/>'
};
/* p : profils (tous, dem = demandeur et chef de service, resp = chef de service, obs = directeur observateur, arch = Service Archivage) */
const CRS_F=[
 {id:"pourquoi",n:1,t:"Pourquoi archiver ?",p:["tous"],ic:"boite",
  pts:["Un document archivé est une preuve : il protège NITA SA et ses agents lors d’un litige, d’un contrôle ou d’un audit.",
   "Bien classé et coté dans l’inventaire, il se retrouve en quelques minutes au lieu de plusieurs jours.",
   "Archiver ne veut pas dire tout garder : le calendrier de conservation fixe ce qu’on garde, combien de temps, puis ce qu’on détruit ou verse aux archives historiques.",
   "La politique d’archivage SA-POL-001 est alignée sur les normes ISO 15489-1 et ISO 30301."],
  pq:"Moins de temps perdu à chercher, moins de risques juridiques et des bureaux désencombrés.",
  q:[["À quoi sert d’abord un document archivé ?",["À servir de preuve","À occuper les rayonnages","À être détruit à la fin du dossier"],0],
     ["Archiver, est-ce tout garder pour toujours ?",["Oui, par prudence","Non : le calendrier de conservation fixe la durée et le sort final"],1]]},
 {id:"durees",n:2,t:"Durées de conservation",p:["tous"],ic:"sablier",
  pts:["Chaque document appartient à une catégorie du calendrier de conservation, qui fixe sa durée et son sort final.",
   "Exemples : reçus de caisse des clients (RC1) et bulletins de paie (RH5) 10 ans ; courriers (ADM1) 5 ans ; contrats et conventions (J1) 10 ans, puis versement aux archives historiques.",
   "La durée court à partir de l’année de référence : année du document, de l’exercice ou de l’événement (départ de l’agent, fin du contrat, clôture du litige).",
   "Un document visé par un litige, une procédure judiciaire ou un audit est gelé : il ne peut pas être détruit, même à l’échéance."],
  pq:"Garder juste le temps qu’il faut : assez pour se défendre, pas plus pour ne pas saturer les magasins.",
  q:[["Combien de temps garde-t-on les reçus de caisse des clients (RC1) ?",["3 ans","10 ans","Pour toujours"],1],
     ["Un dossier en litige arrive à échéance. Que se passe-t-il ?",["Il est détruit automatiquement","Il est gelé et conservé jusqu’à la fin de la procédure"],1]]},
 {id:"confid",n:3,t:"Confidentialité et données personnelles",p:["tous"],ic:"cadenas",
  pts:["Dossiers du personnel, contentieux et données des clients sont confidentiels : accès sur autorisation (ACA) ou accès temporaire accordé dans l’application.",
   "Les données personnelles des clients sont protégées par la loi n° 2022-59 : ne les communiquez qu’aux personnes habilitées.",
   "Ne donnez jamais votre mot de passe ni votre code de double authentification : le Service Archivage ne vous les demandera jamais.",
   "Une copie scannée est délivrée par un lien personnel (3 ouvertures, 3 jours, filigrane) : ne la transférez pas. Perte, vol ou accès suspect : signalez-le sans délai."],
  pq:"Une fuite d’information peut coûter cher à NITA SA et à ses clients ; chaque accès est tracé dans l’application.",
  q:[["Un collègue vous demande votre code de double authentification. Que faites-vous ?",["Je le lui donne","Je refuse et je le signale"],1],
     ["Le lien d’une copie scannée peut-il être transféré à un tiers ?",["Oui, librement","Non : il est personnel et chaque ouverture est tracée"],1]]},
 {id:"demander",n:4,t:"Bien demander un document",p:["dem"],ic:"main",
  pts:["Faites la demande dans l’application (« Consultation » ou « Reproduction ») : vos nom et service sont repris de votre compte.",
   "Précisez le document (intitulé, année, cote si vous la connaissez), la date souhaitée et le motif.",
   "Votre chef de service valide la demande ; le Service Archivage la traite ensuite sous 24 h ouvrables.",
   "Sans compte dans l’application : remplissez la fiche de réservation (FRD) au moins 48 h à l’avance."],
  pq:"Une demande précise est servie plus vite et évite les allers-retours.",
  q:[["Qui valide votre demande avant le Service Archivage ?",["Votre chef de service","Le Directeur Général","Personne"],0],
     ["Quel est le délai de traitement après validation ?",["24 h ouvrables","Une semaine","Un mois"],0]]},
 {id:"emprunt",n:5,t:"Prendre soin d’un document emprunté",p:["dem"],ic:"livre",
  pts:["Vous signez le bon de sortie (BS) en recevant le document : vous en êtes responsable jusqu’à son retour.",
   "Ne l’annotez pas, n’en retirez aucune pièce, protégez-le de l’eau, de la chaleur et des regards non autorisés ; ne le passez pas à un collègue.",
   "Quand vous avez fini, touchez « J’ai terminé » : le Service Archivage est prévenu et vient le récupérer.",
   "Au retour, l’état du document est contrôlé et l’application produit le bon d’entrée (BE). Respectez la date de retour prévue : les retards sont relancés."],
  pq:"Un document abîmé ou perdu ne se remplace pas : c’est une preuve en moins pour NITA SA.",
  q:[["Vous avez fini avec un dossier emprunté. Que faites-vous ?",["Je le range dans mon tiroir","Je touche « J’ai terminé » dans l’application","Je le donne à un collègue"],1],
     ["Peut-on retirer une pièce d’un dossier emprunté ?",["Oui, si j’en ai besoin","Non, jamais"],1]]},
 {id:"versement",n:6,t:"Préparer un versement",p:["resp","arch"],ic:"camion",
  pts:["Sélectionnez les dossiers clos dont le service n’a plus besoin au quotidien ; triez-les et classez-les selon le plan de classement.",
   "Retirez agrafes, élastiques et trombones ; placez les documents dans des chemises puis des boîtes normalisées, étiquetées (intitulé, période, service, cote).",
   "Saisissez la proposition de versement dans l’application, ligne par ligne : elle reçoit un numéro PROP-AAAA-NNN.",
   "Le Service Archivage l’examine, fixe la date du transfert, contrôle les documents reçus et accepte le versement : les entrées sont créées dans l’inventaire."],
  pq:"Des bureaux libérés, des dossiers protégés, et un bordereau signé qui prouve ce qui a été remis.",
  q:[["Que faut-il retirer avant de verser des documents ?",["Les agrafes, élastiques et trombones","Les pages de garde","Rien"],0],
     ["Où saisit-on la proposition de versement ?",["Dans l’application","Par téléphone"],0]]},
 {id:"valider",n:7,t:"Valider une demande",p:["resp"],ic:"valide",
  pts:["Les demandes de vos agents apparaissent dans « À traiter » et vous êtes prévenu par e-mail et par notification.",
   "Vérifiez que le document est utile au travail de l’agent et qu’il relève bien du périmètre du service.",
   "Validez ou refusez avec un motif : l’agent est prévenu ; une demande validée est traitée par le Service Archivage sous 24 h ouvrables.",
   "Pour un document confidentiel, une autorisation (ACA) ou un accès temporaire reste nécessaire."],
  pq:"Votre validation est le premier contrôle d’accès : elle protège les documents de votre service.",
  q:[["Où trouvez-vous les demandes à valider ?",["Dans « À traiter » du tableau de bord","Dans la corbeille"],0],
     ["Un refus doit-il être motivé ?",["Oui","Non"],0]]},
 {id:"destruction",n:8,t:"Approuver une liste de destruction",p:["resp","obs","arch"],ic:"ciseaux",
  pts:["Un document n’est détruit qu’après expiration de sa durée de conservation, sans litige, gel, prêt ni demande en cours (contrôlé par l’application).",
   "La liste PV-AAAA-NNN est validée dans l’application par le chef de service producteur, son directeur, le DAJR et le Directeur des Normes et Conformité.",
   "Pour un document sensible, une cinquième validation, celle du DGA, est exigée.",
   "Le procès-verbal de destruction est signé sur papier avant la destruction, qui est définitive."],
  pq:"Détruire au bon moment libère de la place et réduit les risques ; détruire trop tôt engage la responsabilité de son auteur.",
  q:[["Combien de validations faut-il pour une liste ordinaire ?",["2","4","10"],1],
     ["Un document en prêt peut-il être détruit ?",["Oui","Non"],1]]},
 {id:"circuit",n:9,t:"Circuit de validation et rapports",p:["obs"],ic:"circuit",
  pts:["Demande de document : l’agent demande, son chef de service valide, le Service Archivage traite sous 24 h ouvrables et enregistre la sortie (BS) puis le retour (BE).",
   "Versement : proposition du service, examen et contrôle par le Service Archivage, acceptation dans l’application, bordereau signé.",
   "Destruction : 4 validations (5 pour un document sensible), puis procès-verbal signé.",
   "Rapports produits par l’application avec code QR d’authenticité : collecte des reçus, versement, classement, activité annuelle."],
  pq:"Une vue d’ensemble pour suivre l’activité et contrôler le respect des procédures sans ouvrir chaque dossier.",
  q:[["Qui valide la demande d’un agent ?",["Son chef de service","Le Service Archivage seul"],0],
     ["Comment vérifier qu’un rapport imprimé est authentique ?",["Par son code QR","Par la couleur du papier"],0]]},
 {id:"controle",n:10,t:"Contrôler un versement et les sorties",p:["arch"],ic:"loupe",
  pts:["À la réception, vérifiez la correspondance avec le bordereau et l’état physique (moisissures, déchirures, salissures) ; consignez toute anomalie.",
   "Acceptez le versement : cote, catégorie et échéance sont attribuées ; rangez selon Direction → Service → Année → ordre alphabétique → support, emplacement saisi.",
   "Sortie : enregistrez-la dans l’application (bon de sortie signé) ; retour : contrôlez l’état, l’application produit le bon d’entrée.",
   "Suivez chaque jour « À traiter » : demandes hors délai de 24 h, retards, documents terminés à récupérer chez l’emprunteur."],
  pq:"Un inventaire exact au jour le jour, c’est un document retrouvé en quelques minutes.",
  q:[["Que vérifie-t-on à la réception d’un versement ?",["La correspondance avec le bordereau et l’état des documents","Seulement le nombre de boîtes"],0],
     ["Que produit l’application au retour d’un document ?",["Un bon d’entrée (BE)","Un bon de commande"],0]]},
 {id:"recus",n:11,t:"Reçus des clients",p:["arch"],ic:"sac",
  pts:["Les reçus sont collectés par zone dans des sacs de 50 à 100 kg ; la collecte est saisie le jour même dans l’onglet « Reçus » (date réelle pour une collecte ancienne).",
   "Les sacs traités sont enregistrés au fil de l’eau : le stock de sacs en attente au magasin reste à jour.",
   "Mise en cartons : 6 lots de 500 reçus, une seule zone, un type de reçu et un mois par carton ; l’application attribue le numéro et l’échéance (RC1, 10 ans).",
   "Une erreur se corrige avec « Modifier » ; chaque modification est tracée dans le journal."],
  pq:"Des reçus retrouvables par zone, type et mois quand un client conteste une opération.",
  q:[["Combien de reçus contient un carton ?",["500","3 000 (6 lots de 500)","10 000"],1],
     ["Combien de temps garde-t-on les reçus (RC1) ?",["10 ans","2 ans"],0]]}
];
const CRS_PUB={tous:"Tous les agents",dem:"Agents qui demandent des documents",resp:"Chefs de service",obs:"Direction",arch:"Service Archivage"};
function crs_profils(){if(P.admin||P.owner)return null;const fn=P.fn||"",s=["tous"];
  if(fn==="Archiviste")s.push("arch");else if(fn==="Observateur")s.push("obs");else if(fn==="Responsable de service")s.push("resp","dem");else if(fn==="Demandeur")s.push("dem");return s}
function crs_mesFiches(){const s=crs_profils();return CRS_F.filter(x=>!s||x.p.some(k=>s.includes(k)))}
const CRS_C={lus:null,t:0,suivi:null};
async function crs_charger(force){if(!force&&CRS_C.lus&&Date.now()-CRS_C.t<120000)return;if(CRS_C.enc)return CRS_C.enc;CRS_C.t=Date.now();return CRS_C.enc=(async()=>{
  try{const {data,error}=await gsb().from("members").select("cours").eq("user_id",P.id).maybeSingle();if(error)throw error;CRS_C.lus=(data&&data.cours)||{}}catch(e){CRS_C.lus=CRS_C.lus||{}}
  crs_majCarte()})().finally(()=>{CRS_C.enc=null})}
function crs_nLus(){const L=crs_mesFiches();return L.filter(x=>CRS_C.lus&&CRS_C.lus[x.id]).length}
function crs_carteHTML(){const L=crs_mesFiches(),n=crs_nLus(),pc=Math.round(n/Math.max(1,L.length)*100);
  return `<div class="card crs"><div class="crsh"><span class="crsi">${CRS_I(CRS_ICO.livre)}</span><div><b>Petits cours d’archivage</b><div class="mu">${L.length} fiche${pls(L.length)} d’une minute pour bien archiver${CRS_C.lus?" · "+n+accNb(n," lue(s) sur ")+L.length:""}</div></div></div>
  ${CRS_C.lus?`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}" aria-label="Fiches lues"><i style="width:${pc}%"></i></div>`:""}
  <div class="acts"><button class="sm pri" data-a="cours">${n&&n<L.length?"Continuer":n===L.length&&n?"Revoir les fiches":"Commencer"}</button>${P.admin||P.owner||P.arch||P.obs?'<button class="sm" data-a="crssuivi">Suivi des lectures</button>':""}</div></div>`}
function crs_majCarte(){const o=document.getElementById("crswrap");if(o)o.innerHTML=crs_carteHTML()}
function crs_liste(){const L=crs_mesFiches(),d=$("#dlg");
  d.innerHTML=`<h2>Petits cours d’archivage</h2><p class="mu">Une fiche se lit en une minute. Touchez une fiche, lisez-la, répondez aux questions puis touchez « J’ai lu ». Chaque fiche s’imprime en PDF pour l’afficher dans le service.</p>
  <div class="crsl">${L.map(x=>{const l=CRS_C.lus&&CRS_C.lus[x.id];return `<button class="crsit${l?" lu":""}" data-a="crsf" data-v="${esc(x.id)}"><span class="crsi">${CRS_I(CRS_ICO[x.ic])}</span><span><b>${esc(x.t)}</b><small class="mu">${esc(x.p.map(k=>CRS_PUB[k]).join(" · "))}${l?" · lue"+(l.total?" ("+l.score+"/"+l.total+")":""):""}</small></span>${l?'<span class="b ok">Lu ✓</span>':""}</button>`}).join("")}</div>
  <div class="acts"><button data-a="close">Fermer</button></div>`;
  if(!d.open)d.showModal()}
function crs_fiche(id){const x=CRS_F.find(y=>y.id===id);if(!x)return crs_liste();const d=$("#dlg"),l=CRS_C.lus&&CRS_C.lus[x.id];
  d.innerHTML=`<div class="crsf"><span class="crsi gd">${CRS_I(CRS_ICO[x.ic])}</span><div><small class="mu">Fiche ${x.n} · 1 minute · ${esc(x.p.map(k=>CRS_PUB[k]).join(" · "))}</small><h2 style="margin:2px 0 0">${esc(x.t)}</h2></div></div>
  <ol class="crsp">${x.pts.map(p=>`<li>${esc(p)}</li>`).join("")}</ol>
  <div class="crsy"><b>Pourquoi c’est utile</b><div>${esc(x.pq)}</div></div>
  <h3 style="margin-top:14px">Vérifiez-vous</h3>${x.q.map((q,i)=>`<fieldset class="crsq"><legend>${esc(q[0])}</legend>${q[1].map((r,j)=>`<label><input type="radio" name="crq${i}" value="${j}"> ${esc(r)}</label>`).join("")}<div class="crsr" id="crr${i}" aria-live="polite"></div></fieldset>`).join("")}
  ${l?`<p class="mu">Déjà lue le ${esc(String(l.le||"").slice(0,10).split("-").reverse().join("/"))}${l.total?" · "+l.score+"/"+l.total+accNb(l.total," bonne(s) réponse(s)"):""}.</p>`:""}
  <div class="acts"><button class="pri" data-a="crslu" data-v="${esc(x.id)}">J’ai lu ✓</button><button data-a="crspdf" data-v="${esc(x.id)}">PDF à imprimer</button><button data-a="cours">Toutes les fiches</button><button data-a="close">Fermer</button></div>`;
  if(!d.open)d.showModal();d.scrollTop=0}
let crsOcc=false;
async function crs_marquer(id,b){const x=CRS_F.find(y=>y.id===id);if(!x||crsOcc)return;
  const rep=x.q.map((q,i)=>{const r=document.querySelector('input[name="crq'+i+'"]:checked');return r?+r.value:null}),nr=rep.filter(r=>r!==null).length;
  if(nr&&nr<x.q.length)return toast("Répondez à toutes les questions, ou à aucune.");
  let sc=null;if(nr){sc=0;x.q.forEach((q,i)=>{const ok=rep[i]===q[2];if(ok)sc++;const o=$("#crr"+i);if(o){o.className="crsr "+(ok?"ok":"ko");o.textContent=ok?"Bonne réponse.":"Réponse attendue : "+q[1][q[2]]}})}
  crsOcc=true;if(b)b.disabled=true;
  try{const {data,error}=await gsb().rpc("cours_marquer",{p_cours:x.id,p_score:sc,p_total:nr?x.q.length:null});if(error)throw error;CRS_C.lus=data||CRS_C.lus;CRS_C.t=Date.now();crs_majCarte();
    toast(sc===null?"Fiche marquée comme lue.":"Fiche lue : "+sc+accNb(sc," bonne(s) réponse(s) sur ")+x.q.length+".");
    if(b){b.textContent="Lu ✓";b.classList.remove("pri")}}
  catch(e){toast((e&&e.message)||"Enregistrement impossible pour le moment.")}finally{crsOcc=false;if(b)b.disabled=false}}
function crs_pdf(id){const x=CRS_F.find(y=>y.id===id);if(!x)return;
  const r={titre:"Petit cours d’archivage – "+x.t,ref:"SA-COURS-"+String(x.n).padStart(2,"0"),
    meta:[["Public",x.p.map(k=>CRS_PUB[k]).join(", ")],["Temps de lecture","1 minute"],["Références","SA-POL-001 et SA-PROC-001 v1.2"]],
    sections:[{titre:"L’essentiel",head:["N°","À retenir"],w:[0.08,0.92],rows:x.pts.map((p,i)=>[i+1,p])},
      {titre:"Pourquoi c’est utile",text:x.pq},
      {titre:"Vérifiez-vous",head:["Question","Bonne réponse"],w:[0.55,0.45],rows:x.q.map(q=>[q[0],q[1][q[2]]])},
      {titre:"Pour aller plus loin",text:"Toutes les fiches sont dans l’application Archives NITA, carte « Petits cours d’archivage » du tableau de bord. Une question ? Service Archivage, ou « Une idée ou un problème ? Écrivez-nous » en bas du tableau de bord."}]};
  try{pdfVoir(pdfBuild(repOpts(r,["Le Chef du Service Archivage"])),r.titre,"cours-archivage-"+x.id+".pdf")}catch(e){toast("PDF impossible pour le moment.")}}
async function crs_suivi(){const d=$("#dlg");d.innerHTML=`<h2>Suivi des lectures</h2><div id="crss"><div class="sk" style="height:90px"></div></div><div class="acts"><button data-a="close">Fermer</button></div>`;if(!d.open)d.showModal();
  let L=[];try{const {data,error}=await gsb().rpc("cours_suivi");if(error)throw error;L=data||[]}catch(e){const o=$("#crss");if(o)o.innerHTML='<p class="mu">Suivi indisponible pour le moment.</p>';return}
  const pour=r=>{const fn={admin:null,archiviste:"arch",observateur:"obs",responsable:"resp",demandeur:"dem",lecteur:""}[r.role];return CRS_F.filter(x=>fn===null||x.p.includes("tous")||(fn&&x.p.includes(fn))||(r.role==="responsable"&&x.p.includes("dem")))};
  const rows=L.map(r=>{const fs=pour(r),n=fs.filter(x=>r.cours&&r.cours[x.id]).length;return {nom:[r.prenom,r.nom].filter(Boolean).join(" ")||"–",role:r.role,n,t:fs.length}}).sort((a,b)=>a.n/a.t-b.n/b.t||String(a.nom).localeCompare(b.nom,"fr"));
  const tot=rows.reduce((s,r)=>s+r.n,0),max=rows.reduce((s,r)=>s+r.t,0),fini=rows.filter(r=>r.n===r.t).length;
  const o=$("#crss");if(o)o.innerHTML=`<p class="mu">${fini} personne${pls(fini)} sur ${rows.length} ont lu toutes leurs fiches · ${tot} lecture${pls(tot)} sur ${max}.</p><div class="crst">${rows.map(r=>`<div class="crsrw"><span>${esc(r.nom)}<small class="mu"> · ${esc(r.role)}</small></span><b>${r.n}/${r.t}</b></div><div class="bar"><i style="width:${Math.round(r.n/Math.max(1,r.t)*100)}%"></i></div>`).join("")}</div>`}
window.crsCarteHTML=()=>{if(!CRS_C.lus)crs_charger();return crs_carteHTML()};
window.crsAct=(a,v,b)=>{if(a==="cours"){if(!CRS_C.lus)crs_charger();return crs_liste()}if(a==="crsf")return crs_fiche(v);if(a==="crslu")return crs_marquer(v,b);if(a==="crspdf")return crs_pdf(v);if(a==="crssuivi")return crs_suivi()};
window.crsFiches=CRS_F;
crs_charger();
})();
