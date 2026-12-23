/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   5.19 : « Lettres et fiches » (module chargé à la demande, onglet du Service Archivage ; observateur en lecture).
   Modèles de lettre, termes de référence, attestation et fiches d'expression de besoin (Direction d'Exploitation ou CCAL),
   aperçu immédiat, numérotation définitive par le serveur (lettre_numeroter), PDF au modèle NITA (Times, filigrane,
   pied de page) avec QR code d'authenticité, registre du courrier départ et suivi (signée, envoyée, annulée).
   Ne pas modifier sans relancer tests/csp.js. */
(function(){
"use strict";
/* ---------- largeurs des polices standard du PDF (WinAnsi, codes 32 à 255, en millièmes) ---------- */
const LARG={"Times-Roman":[250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541,500,500,500,333,500,444,1000,500,500,333,1000,556,333,889,500,611,500,500,333,333,444,444,350,500,1000,333,980,389,333,722,500,444,722,250,333,500,500,500,500,200,500,333,760,276,500,564,333,760,333,400,564,500,500,333,500,453,250,333,500,310,500,750,750,750,444,722,722,722,722,722,722,889,667,611,611,611,611,333,333,333,333,722,722,722,722,722,722,722,564,722,722,722,722,722,722,556,500,444,444,444,444,444,444,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,564,500,500,500,500,500,500,500,500],"Times-Bold":[250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520,500,500,500,333,500,500,1000,500,500,333,1000,556,333,1000,500,667,500,500,333,333,500,500,350,500,1000,333,1000,389,333,722,500,444,722,250,333,500,500,500,500,220,500,333,747,300,500,570,333,747,333,400,570,500,500,333,556,540,250,333,500,330,500,750,750,750,500,722,722,722,722,722,722,1000,722,667,667,667,667,389,389,389,389,722,722,778,778,778,778,778,570,778,722,722,722,722,722,611,556,500,500,500,500,500,500,722,444,444,444,444,444,278,278,278,278,500,556,500,500,500,500,500,570,500,556,556,556,556,500,556,500],"Times-Italic":[250,333,420,500,500,833,778,214,333,333,500,675,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,675,675,675,500,920,611,611,667,722,611,611,722,722,333,444,667,556,833,667,722,611,722,611,500,556,722,611,833,611,556,556,389,278,389,422,500,333,500,500,444,500,444,278,500,500,278,278,444,278,722,500,500,500,500,389,389,278,500,444,667,444,444,389,400,275,400,541,500,500,500,333,500,556,889,500,500,333,1000,500,333,944,500,556,500,500,333,333,556,556,350,500,889,333,980,389,333,667,500,389,556,250,389,500,500,500,500,275,500,333,760,276,500,675,333,760,333,400,675,500,500,333,500,523,250,333,500,310,500,750,750,750,500,611,611,611,611,611,611,889,667,611,611,611,611,333,333,333,333,722,667,722,722,722,722,722,675,722,722,722,722,722,556,611,500,500,500,500,500,500,500,667,444,444,444,444,444,278,278,278,278,500,500,500,500,500,500,500,675,500,500,500,500,500,444,500,444],"Helvetica-Bold":[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,500,556,500,278,556,500,1000,556,556,333,1000,667,333,1000,500,611,500,500,278,278,500,500,350,556,1000,333,1000,556,333,944,500,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,500,500,333,611,556,278,333,500,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],"Helvetica":[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,500,556,500,222,556,333,1000,556,556,333,1000,667,333,1000,500,611,500,500,222,222,333,333,350,556,1000,333,1000,500,333,944,500,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,500,500,333,556,537,278,333,500,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500]};
const FN={F1:"Times-Roman",F2:"Times-Bold",F3:"Times-Italic",F4:"Helvetica-Bold",F5:"Helvetica"};
const CP={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159," ":160," ":32};
const code=c=>{const k=c.charCodeAt(0);if(CP[c]!=null)return CP[c];if(k>=32&&k<=255&&!(k>=128&&k<160))return k;if(k<32)return 32;const n=c.normalize("NFD").charCodeAt(0);return n>=32&&n<=126?n:63};
const cw=(c,f)=>LARG[FN[f]][code(c)-32]||500;
const tw=(t,sz,f)=>{let w=0;for(const c of String(t))w+=cw(c,f);return w*sz/1000};
const enc=t=>{let r="";for(const c of String(t)){const k=code(c),ch=String.fromCharCode(k);r+=(ch==="\\"||ch==="("||ch===")")?"\\"+ch:ch}return r};
const colr=h=>{h=h.replace("#","");return [0,2,4].map(i=>(parseInt(h.substr(i,2),16)/255).toFixed(3)).join(" ")};
/* typographie française : espace insécable avant : ; ? ! et dans les guillemets */
const typo=t=>String(t==null?"":t).replace(/\s+([:;?!»])/g," $1").replace(/«\s+/g,"« ").replace(/'/g,"’").replace(/ - /g," – ");
/* ---------- dates et nombres ---------- */
const LT_MOIS=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const JOURS=["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
const dObj=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(s||""));return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3])):null};
const dLong=s=>{const d=dObj(s);return d?(d.getUTCDate()===1?"1er":d.getUTCDate())+" "+LT_MOIS[d.getUTCMonth()]+" "+d.getUTCFullYear():"…"};
const dJour=s=>{const d=dObj(s);return d?JOURS[d.getUTCDay()]+" "+dLong(s):"…"};
const ajd=()=>{const t=new Date(Date.now()+3600e3);return t.toISOString().slice(0,10)};
const nb=n=>String(Math.round(+n||0)).replace(/\B(?=(\d{3})+(?!\d))/g," ");
function lettresNb(n){n=Math.floor(Math.abs(+n||0));if(!n)return "zéro";
  /* orthographe traditionnelle : « deux cent quatre-vingt mille », « vingt et un », « quatre-vingts » */
  const U=["","un","deux","trois","quatre","cinq","six","sept","huit","neuf","dix","onze","douze","treize","quatorze","quinze","seize","dix-sept","dix-huit","dix-neuf"],D=["","dix","vingt","trente","quarante","cinquante","soixante"];
  const c99=(x,fin)=>{if(x<20)return U[x];const d=Math.floor(x/10),u=x%10;
    if(d===7)return "soixante"+(u===1?" et onze":"-"+U[10+u]);if(d===9)return "quatre-vingt-"+U[10+u];
    if(d===8)return "quatre-vingt"+(u?"-"+U[u]:(fin?"s":""));return D[d]+(u===1?" et un":u?"-"+U[u]:"")};
  const c999=(x,fin)=>{const c=Math.floor(x/100),r=x%100;let s="";if(c)s=(c>1?U[c]+" cent":"cent")+(c>1&&!r&&fin?"s":"");if(r)s+=(s?" ":"")+c99(r,fin);return s};
  const parts=[];const mi=Math.floor(n/1e6),k=Math.floor(n%1e6/1000),r=n%1000;
  if(mi)parts.push(c999(mi,true)+" million"+(mi>1?"s":""));if(k)parts.push(k===1?"mille":c999(k,false)+" mille");if(r)parts.push(c999(r,true));return parts.join(" ")}
/* ---------- modèles ---------- */
const LT_SA="Service Archivage – NITA SA",DAJR="Direction des Affaires Juridiques, RH & Archives (DAJR)";
const AMPL1="DAJR/SA 1\nDE 1\nDNC 1\nChrono 1";
const CH_COLL=[{k:"debut",l:"Début de la collecte",t:"date"},{k:"jours",l:"Durée (jours)",t:"number",d:8},{k:"zones",l:"Nombre de zones",t:"number",d:28},{k:"region",l:"Région",t:"text",d:"Niamey"}];
const POLIT="Nous vous prions d’agréer, {appel}, l’expression de nos salutations distinguées.";
const M=[
 {id:"collecte_zones",g:"lettre",s:"LET",t:"Collecte des reçus – lettre aux chefs de zone",dest:"Messieurs les Chefs de zone de Niamey",appel:"Messieurs les Chefs de zone",objet:"Collecte des reçus de NITA Transfert d’Argent",ch:CH_COLL,
  ampl:"DAJR/SA 1\nDE 1\nDNC 1\nZones de Niamey 1\nChrono 1",polit:"Comptant sur votre diligence habituelle, nous vous prions d’agréer, {appel}, l’expression de notre considération distinguée.",
  corps:f=>`Dans le cadre de nos activités courantes, le Service Archivage organise une opération de collecte de l’ensemble des reçus de la région de ${f.region}, couvrant ses ${f.zones} zones. Cette opération débutera le ${dJour(f.debut)} et s’étendra sur une durée de ${f.jours} jours.\n\nAfin d’en assurer le bon déroulement, nous sollicitons votre précieuse collaboration. Nous vous prions de bien vouloir regrouper et conditionner soigneusement l’ensemble des reçus de votre zone dans une seule agence, comme cela a toujours été fait avec succès par le passé.`},
 {id:"collecte_dir",g:"lettre",s:"LET",t:"Collecte des reçus – information des directeurs",dest:"Monsieur le Directeur des Affaires Juridiques, RH & Archives\nMonsieur le Directeur de l’Exploitation\nde NITA Transfert d’Argent",appel:"Messieurs les Directeurs",objet:"Collecte des reçus",ch:CH_COLL,ampl:AMPL1,polit:POLIT,
  corps:f=>`Dans le cadre de nos activités courantes, le Service Archivage prévoit d’organiser une opération de collecte de l’ensemble des reçus de la région de ${f.region}, couvrant ses ${f.zones} zones. Cette opération est programmée pour débuter le ${dJour(f.debut)} et s’étendra sur une durée de ${f.jours} jours.\n\nÀ cet effet, nous informerons tous les chefs des zones concernées afin qu’ils prennent les dispositions nécessaires à la réussite de cette opération. L’emballage et le regroupement des reçus dans les lieux de stockage respectifs devront être effectués avant son lancement.`},
 {id:"tdr_collecte",g:"tdr",s:"LET",t:"Termes de référence – collecte des reçus",objet:"Termes de référence pour les travaux de collecte des reçus de transfert d’argent",
  ch:CH_COLL.concat([{k:"equipe",l:"Équipe (personnes, chauffeur compris)",t:"number",d:6},{k:"contexte",l:"Contexte (facultatif)",t:"textarea",d:""}]),ampl:"DAJR/SA 1\nDFC 1\nChrono 1",
  lignes:[{d:"Prime opérateur",pu:5000,j:8,p:5},{d:"Prime chauffeur",pu:5000,j:8,p:1},{d:"Carburant",f:40000}],
  corps:f=>`La collecte des reçus de transfert d’argent constitue une étape essentielle de l’archivage de ces documents.${f.contexte?" "+String(f.contexte).trim():""} L’opération débutera le ${dJour(f.debut)}.\n\nUne période de ${f.jours} jours sera nécessaire pour couvrir les ${f.zones} zones de ${f.region}. Une équipe de ${f.equipe} personnes, chauffeur compris, devra être mobilisée pour assurer la réussite de cette mission.`},
 {id:"rappel_retour",g:"lettre",s:"LET",t:"Rappel de retour d’un document emprunté",dest:"",appel:"Madame, Monsieur",objet:"Rappel – retour d’un document emprunté",ampl:"DAJR/SA 1\nChrono 1",polit:POLIT,
  ch:[{k:"document",l:"Document emprunté (intitulé, cote)",t:"textarea",d:""},{k:"sortie",l:"Date de sortie",t:"date"},{k:"retour",l:"Date de retour prévue",t:"date"}],
  corps:f=>`Le ${dLong(f.sortie)}, le Service Archivage vous a remis le document suivant : ${f.document||"…"}. Sa date de retour était fixée au ${dLong(f.retour)}.\n\nSauf erreur de notre part, ce document n’a pas encore été restitué. Nous vous prions de bien vouloir le retourner au Service Archivage dans les meilleurs délais, ou de toucher « J’ai terminé » dans l’application Archives NITA afin que nos agents viennent le récupérer.\n\nNous vous rappelons que tout document emprunté reste sous la responsabilité de l’emprunteur jusqu’à son retour.`},
 {id:"invitation_versement",g:"lettre",s:"LET",t:"Invitation à verser (campagne de versement)",dest:"Mesdames et Messieurs les Chefs de service",appel:"Mesdames, Messieurs",objet:"Campagne de versement des archives",ampl:AMPL1,polit:POLIT,
  ch:[{k:"periode",l:"Période de la campagne",t:"text",d:"du … au …"},{k:"annees",l:"Années concernées",t:"text",d:""}],
  corps:f=>`Dans le cadre de la gestion des archives de NITA SA, le Service Archivage organise une campagne de versement ${f.periode}. Elle concerne les dossiers clos ${f.annees?"des années "+f.annees+" ":""}dont vos services n’ont plus besoin au quotidien.\n\nNous vous prions de bien vouloir trier ces dossiers, retirer les agrafes, élastiques et trombones, puis saisir votre proposition de versement dans l’application Archives NITA (onglet « Versements »). Le Service Archivage fixera avec vous la date du transfert et contrôlera les documents à leur réception.\n\nNos agents restent à votre disposition pour vous accompagner.`},
 {id:"accuse_versement",g:"lettre",s:"LET",t:"Accusé de réception d’un versement",dest:"Monsieur le Chef du Service …",appel:"Monsieur le Chef de service",objet:"Accusé de réception d’un versement",ampl:"DAJR/SA 1\nChrono 1",polit:POLIT,
  ch:[{k:"num",l:"Numéro du versement",t:"text",d:"VERS-"},{k:"recu",l:"Date de réception",t:"date"},{k:"volume",l:"Volume (ex. 3 boîtes)",t:"text",d:""}],
  corps:f=>`Nous accusons réception du versement ${f.num} de votre service, reçu le ${dLong(f.recu)}${f.volume?" ("+f.volume+")":""}.\n\nLes documents ont été contrôlés et enregistrés dans l’inventaire des archives de NITA SA. Ils restent consultables par votre service sur simple demande dans l’application Archives NITA.`},
 {id:"reponse_demande",g:"lettre",s:"LET",t:"Réponse à une demande de document",dest:"",appel:"Madame, Monsieur",objet:"Réponse à votre demande de document",ampl:"DAJR/SA 1\nChrono 1",polit:POLIT,
  ch:[{k:"document",l:"Document demandé",t:"textarea",d:""},{k:"decision",l:"Décision",t:"select",o:["accordée","refusée"],d:"accordée"},{k:"motif",l:"Précision ou motif",t:"textarea",d:""}],
  corps:f=>`Nous avons bien reçu votre demande relative au document suivant : ${f.document||"…"}.\n\n`+(f.decision==="refusée"?`Nous avons le regret de vous informer qu’elle ne peut être satisfaite pour le motif suivant : ${f.motif||"…"}.`:`Nous avons le plaisir de vous informer qu’elle est accordée. Le document est à votre disposition au Service Archivage.${f.motif?" "+String(f.motif).trim():""}`)},
 {id:"avant_destruction",g:"lettre",s:"LET",t:"Information avant destruction",dest:"Monsieur le Chef du Service …",appel:"Monsieur le Chef de service",objet:"Liste de destruction – demande d’approbation",ampl:"DAJR/SA 1\nDNC 1\nChrono 1",polit:POLIT,
  ch:[{k:"liste",l:"Numéro de la liste (PV-…)",t:"text",d:"PV-"},{k:"n",l:"Nombre de documents",t:"number",d:1},{k:"limite",l:"Approuver avant le",t:"date"}],
  corps:f=>`La durée de conservation de ${f.n} document${pls(f.n)} de votre service est arrivée à échéance, conformément au calendrier de conservation de NITA SA. Ces documents figurent sur la liste de destruction ${f.liste}, jointe à la présente.\n\nNous vous prions de bien vouloir l’examiner et l’approuver dans l’application Archives NITA avant le ${dLong(f.limite)}. Elle sera ensuite soumise à votre Directeur, au Directeur DAJR et au Directeur des Normes et Conformité. Aucun document visé par un litige, un contrôle ou un prêt en cours ne sera détruit.`},
 {id:"attestation_recherche",g:"attestation",s:"LET",t:"Attestation de recherche infructueuse",objet:"Attestation de recherche infructueuse",ampl:"DAJR/SA 1\nIntéressé 1\nChrono 1",
  ch:[{k:"demandeur",l:"À la demande de",t:"text",d:""},{k:"document",l:"Document recherché",t:"textarea",d:""},{k:"du",l:"Recherches du",t:"date"},{k:"au",l:"au",t:"date"},{k:"portee",l:"Fonds consultés",t:"textarea",d:"l’inventaire des archives, les versements du service producteur et les magasins d’archives"}],
  corps:f=>`Je soussigné, ${f.signataire||"…"}, Chef du Service Archivage de NITA SA, atteste que les recherches menées du ${dLong(f.du)} au ${dLong(f.au)} dans les archives de NITA SA, à la demande de ${f.demandeur||"…"}, n’ont pas permis de retrouver le document suivant : ${f.document||"…"}.\n\nLes recherches ont porté sur ${f.portee||"…"}.\n\nLa présente attestation est délivrée pour servir et valoir ce que de droit.`},
 {id:"lettre_libre",g:"lettre",s:"LET",t:"Lettre libre",dest:"",appel:"Madame, Monsieur",objet:"",ampl:"DAJR/SA 1\nChrono 1",polit:POLIT,ch:[],corps:()=>""},
 {id:"fiche_ccal",g:"fiche",s:"FEB",t:"Fiche d’expression de besoin – achat (CCAL)",vis:"ccal",fdest:"Cellule Achat et Logistique",sous:"Fournitures d’archivage – achat de boîtes d’archives",objet:"Achat de 200 boîtes d’archives pour le Service Archivage",
  lignes:[{d:"Boîtes d’archives",q:"200 unités",u:"Ranger les documents des différents services de la Direction"}],ch:[],corps:()=>""},
 {id:"fiche_de",g:"fiche",s:"FEB",t:"Fiche d’expression de besoin – Direction d’Exploitation",vis:"de",fdest:"Direction d’Exploitation",sous:"Intervention technique – …",objet:"Intervention d’un technicien pour …",lignes:[],ch:[],
  corps:()=>"Le Service Archivage sollicite l’intervention d’un technicien afin de …"}
];
const MD=id=>M.find(m=>m.id===id)||M[M.length-3];
const GL={lettre:"Lettre",tdr:"Termes de référence",attestation:"Attestation",fiche:"Fiche de besoin"};
const ST={brouillon:["Brouillon","wa"],numerotee:["Numérotée","in"],signee:["Signée","ok"],envoyee:["Envoyée","ok"],annulee:["Annulée","er"]};
/* ---------- état ---------- */
const LT={liste:null,cpt:[],fil:"tous",q:"",an:"",ed:null,charge:false,occ:false,vu:40};
const peut=()=>!!(P.arch&&!P.obs);
const ltRr=()=>{if(tab==="lettres")render()};
async function charger(){if(LT.charge)return;LT.charge=true;
  try{const [a,b]=await Promise.all([gsb().from("lettres").select("*").order("cree_le",{ascending:false}).limit(1000),gsb().from("lettres_compteurs").select("*")]);
    if(a.error)throw a.error;LT.liste=a.data||[];LT.cpt=(b&&b.data)||[]}catch(e){LT.liste=LT.liste||[];toast("Registre des lettres indisponible pour le moment.")}finally{LT.charge=false;ltRr()}}
const dernierAvec=k=>{const x=(LT.liste||[]).find(l=>l.data&&l.data[k]);return x?x.data[k]:""};
function nouveau(id){const m=MD(id),f={signataire:dernierAvec("signataire")};(m.ch||[]).forEach(c=>f[c.k]=c.t==="date"?ajd():c.d!=null?c.d:"");
  const ed={id:null,modele:m.id,serie:m.s,date_lettre:ajd(),objet:m.objet||"",destinataire:m.fdest||m.dest||"",
    data:{appel:m.appel||"",polit:(m.polit||"").replace("{appel}",m.appel||""),ampl:m.ampl||"",cel:dernierAvec("cel"),email:dernierAvec("email"),signataire:f.signataire,titreSign:"Le Chef du Service Archivage",
      f,manuel:false,sous:m.sous||"",lignes:JSON.parse(JSON.stringify(m.lignes||[])),corps:""}};
  ed.data.corps=m.corps(Object.assign({},f,{signataire:ed.data.signataire}));LT.ed=ed;ltRr();window.scrollTo(0,0)}
function ouvrirBrouillon(id){const l=(LT.liste||[]).find(x=>x.id===id);if(!l)return;LT.ed=JSON.parse(JSON.stringify(l));LT.ed.data.f=LT.ed.data.f||{};ltRr();window.scrollTo(0,0)}
function dupliquer(id){const l=(LT.liste||[]).find(x=>x.id===id);if(!l)return;const e=JSON.parse(JSON.stringify(l));
  LT.ed={id:null,modele:e.modele,serie:e.serie,date_lettre:ajd(),objet:e.objet,destinataire:e.destinataire,data:Object.assign(e.data||{},{remplace:null})};ltRr();window.scrollTo(0,0)}
/* ---------- calculs ---------- */
const lgMontant=r=>r.pu!==""&&r.pu!=null&&+r.pu?(+r.pu||0)*(+r.j||0)*(+r.p||0):(+r.f||0);
const total=d=>(d.lignes||[]).reduce((s,r)=>s+lgMontant(r),0);
const amplL=t=>String(t||"").split("\n").map(x=>x.trim()).filter(Boolean).map(x=>{const m=/^(.*?)[\s:=]+(\d+)$/.exec(x);return m?[m[1].trim(),m[2]]:[x,""]});
const politTxt=d=>String(d.polit||"");
/* ---------- PDF au modèle NITA ---------- */
function pdfLettre(L,o){o=o||{};const m=MD(L.modele),d=L.data||{},g=m.g;
  /* 5.20 : présentation moderne, alignée sur les usages internationaux de la lettre (A4 ISO 216, bloc d’adresse
     pour enveloppe DL à fenêtre, références groupées, repères de pliage) et métadonnées d’archivage (Dublin Core / XMP) */
  const W=595.28,H=841.89,X=57,CW=W-2*X,NAV="#1F2D6B",ORA="#E8561A",GRI="#6B7390",pages=[];let cur,y;const BOT=H-64-(o.qr?52:0);
  const T=(t,x,yy,sz,f,c,al,w,tc)=>{if(t==null||t==="")return;tc=tc||0;const ww=tw(t,sz,f)+tc*Math.max(0,String(t).length-1);if(al==="c")x+=(w-ww)/2;else if(al==="r")x+=w-ww;cur.push(`BT /${f||"F1"} ${sz} Tf ${colr(c||"#111111")} rg ${tc?tc+" Tc ":""}${x.toFixed(2)} ${(H-yy-sz*0.8).toFixed(2)} Td (${enc(t)}) Tj${tc?" 0 Tc":""} ET`)};
  const TJ=(t,x,yy,sz,f,ws)=>cur.push(`BT /${f||"F1"} ${sz} Tf 0.067 0.067 0.067 rg ${ws?ws.toFixed(3)+" Tw ":""}${x.toFixed(2)} ${(H-yy-sz*0.8).toFixed(2)} Td (${enc(t)}) Tj${ws?" 0 Tw":""} ET`);
  const R=(x,yy,w,h,c)=>cur.push(`${colr(c)} rg ${x.toFixed(2)} ${(H-yy-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const RS=(x,yy,w,h,c,lw)=>cur.push(`${lw||0.6} w ${colr(c)} RG ${x.toFixed(2)} ${(H-yy-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  const Ln=(x1,y1,x2,y2,c,lw)=>cur.push(`${lw||0.5} w ${colr(c||"#999999")} RG ${x1.toFixed(2)} ${(H-y1).toFixed(2)} m ${x2.toFixed(2)} ${(H-y2).toFixed(2)} l S`);
  const wrap=(t,w,sz,f)=>{const out=[];String(t==null?"":t).split("\n").forEach(par=>{let l="";par.split(/ +/).forEach(wd=>{if(!wd)return;const c=l?l+" "+wd:wd;if(tw(c,sz,f)<=w||!l)l=c;else{out.push(l);l=wd}});out.push(l)});return out};
  const lab=(t,x,yy,c,al,w)=>T(String(t).toUpperCase(),x,yy,6.6,"F4",c||GRI,al,w,0.9);
  const fond=()=>{
    if(o.projet)cur.push(`q ${colr("#F7DCD7")} rg 0.7071 0.7071 -0.7071 0.7071 ${(W/2-150).toFixed(2)} ${(H/2-150).toFixed(2)} cm BT /F2 90 Tf 0 0 Td (${enc("PROJET")}) Tj ET Q`);
    R(0,0,W*0.66,5,NAV);R(W*0.66,0,W*0.34,5,ORA);R(0,H-5,W*0.34,5,ORA);R(W*0.34,H-5,W*0.66,5,NAV);
    /* repères de pliage (tiers, enveloppe DL) et de perforation */
    Ln(0,280.6,11,280.6,"#B8BFD0",0.5);Ln(0,561.3,11,561.3,"#B8BFD0",0.5);Ln(0,420.9,6,420.9,"#B8BFD0",0.5);
    Ln(X,H-50,W-X,H-50,"#E1E5F0",0.6);
    T("NITA SA · Siège social : Quartier Boukoki, Boulevard Mali Bero, CN-2 (Ex Rimbo Transport Voyageurs) · BP 11770 Niamey",X,H-43,6.8,"F5",GRI,"c",CW);
    T("NIF 41472/S · RCCM/NI/NIA/2022/M/402 · Tél. +227 20 36 11 66 · 20 36 11 55 · 80 78 78 78 · info@nitatransfert.com",X,H-34,6.8,"F5",GRI,"c",CW)};
  const np=()=>{cur=[];pages.push(cur);fond();
    if(o.logo){const lh=40,lw=lh*o.logo.w/o.logo.h;cur.push(`q ${lw.toFixed(2)} 0 0 ${lh} ${X} ${(H-24-lh).toFixed(2)} cm /Im1 Do Q`)}else T("NITA – Transfert d’argent",X,30,16,"F4",NAV);
    T("SIMPLE · RAPIDE · FIABLE",X,68,6.4,"F4",NAV,null,0,1.4);
    lab("Direction générale",X,25,"#8A93AE","r",CW);T("Direction des Affaires Juridiques, RH & Archives",X,36,9,"F5",NAV,"r",CW);T("SERVICE ARCHIVAGE",X,48,9.4,"F4",ORA,"r",CW,1.1);
    if(pages.length===1&&(d.cel||d.email))T([d.cel?"Tél. "+d.cel:"",d.email||""].filter(Boolean).join(" · "),X,60,7.8,"F5",GRI,"r",CW);
    Ln(X,80,W-X,80,"#E1E5F0",0.8);Ln(X,80,X+46,80,ORA,1.8);y=pages.length>1?94:100};
  const need=h=>{if(y+h>BOT){np();y+=6}};
  const parJ=(t,sz,f,ind,lead,gap,x0,w0)=>{x0=x0==null?X:x0;w0=w0||CW;String(typo(t)).split(/\n\s*\n|\n/).forEach(p=>{p=p.trim();if(!p)return;
    const first=wrap(p,w0-ind,sz,f)[0]||"",rest=p.slice(first.length).trim(),ls=[first].concat(rest?wrap(rest,w0,sz,f):[]);
    ls.forEach((l,i)=>{need(lead);const xx=x0+(i?0:ind),ww=w0-(i?0:ind),sp=(l.match(/ /g)||[]).length,last=i===ls.length-1;
      const ws=!last&&sp?(ww-tw(l,sz,f))/sp:0;TJ(l,xx,y,sz,f,ws>0&&ws<sz?ws:0);y+=lead});y+=gap})};
  const titre=(sur,tt,sous)=>{lab(sur,X,y,ORA);y+=12;wrap(typo(tt),CW,18,"F2").forEach(l=>{T(l,X,y,18,"F2",NAV);y+=21});if(sous){wrap(typo(sous),CW,11,"F3").forEach(l=>{T(l,X,y+1,11,"F3","#4A5270");y+=14})}y+=4};
  const refl=()=>{const p=[(g==="attestation"?"Réf. N° ":g==="fiche"?"":"Lettre N° ")+(num||"à attribuer"),L.cote?"Cote "+L.cote:"","Niamey, le "+dLong(L.date_lettre)].filter(Boolean).join("   ·   ");
    T(p,X,y,8.6,"F5",GRI);y+=14;Ln(X,y,W-X,y,"#E1E5F0",0.6);y+=16};
  np();
  const num=L.numero||"",projet=!num;
  if(projet){T("PROJET – document non numéroté, sans valeur officielle",X,86,7.6,"F4","#C62828",null,0,0.4)}
  if(g==="lettre"){
    /* références à gauche, adresse dans la zone de la fenêtre (110 mm du bord gauche, 45 mm du haut) */
    const rows=[["Référence",(num?"Lettre N° "+num:"à attribuer à la numérotation")],["Cote",L.cote||(num?"–":"à attribuer")],["Date","Niamey, le "+dLong(L.date_lettre)]],ph=rows.length*27+8;
    R(X,y,226,ph,"#F4F6FB");R(X,y,2.6,ph,NAV);rows.forEach((r,i)=>{lab(r[0],X+12,y+8+i*27);T(r[1],X+12,y+17.5+i*27,10,"F1",r[0]==="Référence"&&num?NAV:"#111111")});
    const ax=312,aw=W-X-ax;let ay=127.6;lab("Destinataire",ax,ay-10);wrap(typo(L.destinataire||"…"),aw,11.5,"F2").forEach(l=>{T(l,ax,ay,11.5,"F2");ay+=15});
    y=Math.max(y+ph,ay)+26;
    lab("Objet",X,y,ORA);y+=11;wrap(typo(L.objet||"…"),CW,12,"F2").forEach(l=>{T(l,X,y,12,"F2",NAV);y+=15.5});y+=14;
    if(d.appel){T(typo(d.appel)+",",X,y,12,"F1");y+=24}
    parJ(d.corps,12,"F1",0,16.5,9);parJ(politTxt(d),12,"F1",0,16.5,9)}
  else if(g==="tdr"||g==="attestation"){
    titre(g==="tdr"?"Termes de référence":"Attestation",g==="tdr"?L.objet:"Attestation de recherche infructueuse");refl();
    parJ(d.corps,12,"F1",0,16.5,9);
    if(g==="tdr"&&(d.lignes||[]).length){
      const cols=[["N°",0.06,"c"],["Désignation",0.25,"l"],["Homme/jour",0.13,"r"],["Nombre de jours",0.12,"r"],["Homme/période",0.14,"r"],["Personnel",0.11,"r"],["Montant",0.19,"r"]].map(c=>({h:c[0],w:c[1]*CW,al:c[2]}));
      const row=(cells,f,fill,fc,sz,z)=>{const ls=cells.map((c,i)=>wrap(c,cols[i].w-10,sz,f)),h=Math.max(...ls.map(a=>a.length))*sz*1.2+10;need(h);if(fill)R(X,y,CW,h,fill);else if(z)R(X,y,CW,h,"#F7F8FC");let x=X;
        cells.forEach((c,i)=>{ls[i].forEach((l,j)=>T(l,x+5,y+5+j*sz*1.2,sz,f,fc,cols[i].al==="l"?null:cols[i].al==="c"?"c":"r",cols[i].w-10));x+=cols[i].w});Ln(X,y+h,W-X,y+h,"#E1E5F0",0.5);y+=h};
      y+=4;row(cols.map(c=>c.h),"F4",NAV,"#FFFFFF",7.2);
      d.lignes.forEach((r,i)=>{const pu=+r.pu||0,a=pu?[nb(pu),String(r.j||""),nb(pu*(+r.j||0)),String(r.p||"")]:["–","–","–","–"];row([String(i+1),typo(r.d||""),a[0],a[1],a[2],a[3],nb(lgMontant(r))],"F1",null,"#111111",10.5,i%2)});
      const tot=total(d);need(24);R(X,y,CW,22,"#E9ECF8");R(X,y,2.6,22,ORA);lab("Montant total",X+12,y+8,NAV);T(nb(tot)+" FCFA",X,y+6,12,"F2",NAV,"r",CW-8);y+=34;
      parJ(`Ainsi, le budget opérationnel estimatif de cette collecte s’élève à ${lettresNb(tot)} (${nb(tot)}) francs CFA.`,12,"F1",0,16.5,9)}}
  else{/* fiche d'expression de besoin */
    titre("Service Archivage · demande interne","Fiche d’expression de besoin",d.sous);refl();
    const id=[["Référence",num||"à attribuer à la numérotation"],["Service demandeur",LT_SA],["Direction de rattachement",DAJR],["Destinataire",L.destinataire||"…"],["Objet de la demande",L.objet||"…"]];
    const lw=150;id.forEach((r,i)=>{const ls=wrap(typo(r[1]),CW-lw-20,11,"F1"),h=Math.max(1,ls.length)*14+12;need(h);R(X,y,lw,h,"#F4F6FB");if(!i)R(X,y,2.6,h,NAV);lab(r[0],X+12,y+(h-7)/2);ls.forEach((l,j)=>T(l,X+lw+12,y+6+j*14,11,r[0]==="Objet de la demande"||r[0]==="Référence"?"F2":"F1",r[0]==="Référence"?NAV:"#111111"));Ln(X,y+h,W-X,y+h,"#E1E5F0",0.5);y+=h});
    y+=20;need(40);R(X,y+1,3,13,ORA);T("Description du besoin",X+10,y,13,"F2",NAV);y+=24;
    if(String(d.corps||"").trim())parJ(d.corps,11.5,"F1",0,15.5,8);
    if((d.lignes||[]).length){const cols=[{h:"Désignation",w:CW*0.3},{h:"Quantité",w:CW*0.2},{h:"Utilisation",w:CW*0.5}];
      const row=(cells,hd,z)=>{const sz=hd?7.4:11,f=i=>hd?"F4":(i===1?"F2":"F1"),ls=cells.map((c,i)=>wrap(hd?c.toUpperCase():typo(c),cols[i].w-16,sz,f(i))),h=Math.max(...ls.map(a=>a.length))*sz*1.3+(hd?12:14);need(h);if(hd)R(X,y,CW,h,NAV);else if(z)R(X,y,CW,h,"#F7F8FC");let x=X;
        cells.forEach((c,i)=>{ls[i].forEach((l,j)=>T(l,x+8,y+(hd?6:7)+j*sz*1.3,sz,f(i),hd?"#FFFFFF":"#111111",i===1?"c":null,cols[i].w-16,hd?0.8:0));x+=cols[i].w});Ln(X,y+h,W-X,y+h,"#E1E5F0",0.5);y+=h};
      row(cols.map(c=>c.h),true);d.lignes.forEach((r,i)=>row([r.d||"",r.q||"",r.u||""],false,i%2));y+=18}
    const vis=m.vis==="ccal"?[["Chef Service Archivage","Directeur DAJR","CCAL"],["DGA","DG"]]:[["Chef Service Archivage","Directeur DAJR"]];
    const bw=150,bh=92,gap=12;need(vis.length*(bh+gap)+16);lab("Visas",X,y,ORA);y+=14;
    vis.forEach(rg=>{const tot=rg.length*bw+(rg.length-1)*gap;let x=X+(CW-tot)/2;rg.forEach(v=>{R(x,y,bw,20,"#EEF1FA");R(x,y,bw,2,NAV);lab(v,x,y+7,NAV,"c",bw);RS(x,y,bw,bh,"#C9CED8",0.6);x+=bw+gap});y+=bh+gap})}
  /* signatures et ampliations */
  if(g!=="fiche"){
    const am=amplL(d.ampl);y+=8;
    if(g==="tdr"){need(100);const sw=CW/3,sg=[["",d.titreSign||"Le Chef du Service Archivage"],["Lu et validé par","Le Directeur DAJR"],["Lu et approuvé par","Le DGA"]];
      sg.forEach((s,i)=>{if(s[0])lab(s[0],X+i*sw,y,GRI,"c",sw);T(s[1],X+i*sw,y+11,11,"F2","#111111","c",sw)});if(d.signataire)T(d.signataire,X,y+80,11,"F2","#111111","c",sw);y+=100}
    else{need(110);const sx=X+CW*0.52,sw=CW*0.48;T(d.titreSign||"Le Chef du Service Archivage",sx,y,11.5,"F2","#111111","c",sw);if(d.signataire)T(d.signataire,sx,y+70,11.5,"F2","#111111","c",sw);}
    if(am.length){const ah=14+am.length*12.5,yy=g==="tdr"?y:y+4;if(g==="tdr")need(ah+6);R(X,yy,2,ah,ORA);lab("Ampliations",X+10,yy+1,ORA);
      am.forEach((a,i)=>{T(a[0],X+10,yy+13+i*12.5,9.5,"F1");if(a[1])T(a[1],X+10,yy+13+i*12.5,9.5,"F1",GRI,"r",140)});y=Math.max(y+(g==="tdr"?0:96),yy+ah+8)}
    else if(g!=="tdr")y+=96}
  /* code QR d'authenticité et pagination */
  const N=pages.length;pages.forEach((pg,i)=>{cur=pg;
    if(o.qr){const q=o.qr,S=44,qx=W-X-S,qy=H-50-S-6,u=S/q.n;cur.push("0 0 0 rg");for(let r=0;r<q.n;r++)for(let c=0;c<q.n;c++)if(q.m[r*q.n+c])cur.push(`${(qx+c*u).toFixed(2)} ${(H-qy-(r+1)*u).toFixed(2)} ${(u+0.02).toFixed(2)} ${(u+0.02).toFixed(2)} re f`);
      lab("Document authentifiable",X,qy+12,NAV,"r",CW-S-10);T("Scannez le code QR ou saisissez le code sur archives-nita.github.io",X,qy+22,7.4,"F5",GRI,"r",CW-S-10);T("Code : "+q.code,X,qy+32,8.6,"F4","#111111","r",CW-S-10)}
    if(N>1)T("Page "+(i+1)+" / "+N,X,H-58,7.4,"F5",GRI,"r",CW)});
  o._pages=N;
  /* métadonnées d’archivage : dictionnaire Info + XMP (Dublin Core, ISO 15836) ; dates tirées du document (fichier reproductible à l’identique) */
  const iso=(L.numerote_le||((L.date_lettre||"2000-01-01")+"T00:00:00Z")).replace(/\.\d+/,"").replace(/\+00:00$/,"Z"),pd="D:"+iso.slice(0,19).replace(/[-:T]/g,"")+"Z";
  const titreDoc=(GL[g]||"Document")+(num?" "+num:" (projet)")+" – "+(L.objet||""),u16=t=>"<FEFF"+Array.from(String(t)).map(c=>{const k=c.charCodeAt(0);return k.toString(16).padStart(4,"0")}).join("").toUpperCase()+">";
  const xa=t=>String(t||"").replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"}[c]));
  const xmp=unescape(encodeURIComponent(`<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xa(titreDoc)}</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>NITA SA – Service Archivage</rdf:li></rdf:Seq></dc:creator><dc:identifier>${xa(num||"projet")}</dc:identifier><dc:subject><rdf:Bag><rdf:li>${xa(L.cote||"ADM/CORS")}</rdf:li><rdf:li>${xa(GL[g]||"")}</rdf:li></rdf:Bag></dc:subject><dc:language><rdf:Bag><rdf:li>fr-FR</rdf:li></rdf:Bag></dc:language><dc:date><rdf:Seq><rdf:li>${xa(L.date_lettre||"")}</rdf:li></rdf:Seq></dc:date><xmp:CreateDate>${xa(iso)}</xmp:CreateDate><xmp:CreatorTool>Archives NITA</xmp:CreatorTool><pdf:Producer>Archives NITA</pdf:Producer><pdf:Keywords>${xa([L.cote,num,"courrier départ"].filter(Boolean).join(", "))}</pdf:Keywords></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="r"?>`));
  /* assemblage (aucune date d’horloge : un même document produit toujours le même fichier) */
  const out=[],off=[];let len=0;const push=t=>{out.push(t);len+=t.length};const obj=(i,t)=>{off[i]=len;push(i+" 0 obj\n"+t+"\nendobj\n")};
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");const img=!!o.logo,base=img?11:10,kids=pages.map((_,i)=>(base+2*i)+" 0 R").join(" ");
  obj(1,"<< /Type /Catalog /Pages 2 0 R /Metadata 8 0 R /Lang (fr-FR) /ViewerPreferences << /DisplayDocTitle true >> >>");obj(2,`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  ["Times-Roman","Times-Bold","Times-Italic","Helvetica-Bold","Helvetica"].forEach((f,i)=>obj(3+i,`<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`));
  obj(8,`<< /Type /Metadata /Subtype /XML /Length ${xmp.length} >>\nstream\n${xmp}\nendstream`);
  obj(9,`<< /Title ${u16(titreDoc)} /Author ${u16("NITA SA – Service Archivage")} /Subject ${u16((L.cote?"Cote "+L.cote+" – ":"")+(GL[g]||""))} /Keywords ${u16([L.cote,num,"courrier départ"].filter(Boolean).join(", "))} /Creator (Archives NITA) /Producer (Archives NITA) /CreationDate (${pd}) /ModDate (${pd}) >>`);
  if(img)obj(10,`<< /Type /XObject /Subtype /Image /Width ${o.logo.w} /Height ${o.logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${o.logo.data.length} >>\nstream\n${o.logo.data}\nendstream`);
  pages.forEach((pg,i)=>{const c=pg.join("\n");obj(base+2*i,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R /F5 7 0 R >>${img?" /XObject << /Im1 10 0 R >>":""} >> /Contents ${base+2*i+1} 0 R >>`);obj(base+2*i+1,`<< /Length ${c.length} >>\nstream\n${c}\nendstream`)});
  const tot=base+2*N,xr=len;push(`xref\n0 ${tot}\n0000000000 65535 f \n`);for(let i=1;i<tot;i++)push(String(off[i]||0).padStart(10,"0")+(off[i]==null?" 65535 f \n":" 00000 n \n"));push(`trailer\n<< /Size ${tot} /Root 1 0 R /Info 9 0 R >>\nstartxref\n${xr}\n%%EOF`);
  const s=out.join(""),u8=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u8[i]=s.charCodeAt(i)&255;return new Blob([u8],{type:"application/pdf"})}
const qrDe=c=>{const q=qrcode(0,"M");q.addData("https://archives-nita.github.io/?verifier="+encodeURIComponent(c));q.make();const n=q.getModuleCount(),m=new Uint8Array(n*n);for(let r=0;r<n;r++)for(let k=0;k<n;k++)m[r*n+k]=q.isDark(r,k)?1:0;return {code:c,n,m}};
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");
const nomF=L=>((L.numero?"":"projet-")+(GL[MD(L.modele).g]||"document")+"-"+(L.numero||L.objet||"")).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w-]+/g,"_").slice(0,80)+".pdf";
/* PDF d'un document du registre : code d'authenticité créé une fois, puis PDF reproduit à l'identique */
async function pdfDe(L){
  if(!L.numero){pdfVoir(pdfLettre(L,{logo:pdfLogo(),projet:true}),"Projet – "+(L.objet||"document"),nomF(L));return}
  let qr=null;try{await libQ();if(window.qrcode&&L.code_auth)qr=qrDe(L.code_auth)}catch(e){}
  if(!L.code_auth&&peut()){try{await libQ();
      const {data:c,error}=await gsb().rpc("authentifier_reserver",{p_type:GL[MD(L.modele).g]||"Lettre",p_titre:String(L.objet||"Document").slice(0,200),p_ref:L.numero,p_resume:{"Objet":String(L.objet||"").slice(0,160),"Destinataire":String(L.destinataire||"–").slice(0,160),"Date":dLong(L.date_lettre)}});
      if(error||!c)throw error||0;qr=qrDe(c);const o={logo:pdfLogo(),qr},b=pdfLettre(L,o),h=await sha(b);
      const f=await gsb().rpc("authentifier_finaliser",{p_code:c,p_sha256:h,p_pages:o._pages});if(f.error)throw f.error;
      const a=await gsb().rpc("lettre_authentifier",{p_id:L.id,p_code:c});if(a.error)throw a.error;L.code_auth=c;L.sha256=h;pdfVoir(b,L.numero,nomF(L));return}
    catch(e){toast("PDF produit sans QR code (authentification indisponible).")}}
  const o={logo:pdfLogo(),qr},b=pdfLettre(L,o);pdfVoir(b,L.numero,nomF(L));
  if(qr&&L.sha256){try{if(await sha(b)!==L.sha256)toast("Réimpression : le fichier diffère de l’original (logo ou navigateur différent) ; le code reste vérifiable.")}catch(e){}}}
/* ---------- enregistrement ---------- */
function ligneBD(e){return {modele:e.modele,serie:e.serie,objet:String(e.objet||"").slice(0,300),destinataire:String(e.destinataire||"").slice(0,400),date_lettre:e.date_lettre,data:e.data}}
async function sauver(silence){const e=LT.ed;if(!e||LT.occ)return null;LT.occ=true;
  try{let r;if(e.id){r=await gsb().from("lettres").update(ligneBD(e)).eq("id",e.id).select().single()}else{r=await gsb().from("lettres").insert(ligneBD(e)).select().single()}
    if(r.error)throw r.error;e.id=r.data.id;const i=(LT.liste||[]).findIndex(x=>x.id===e.id);if(i>=0)LT.liste[i]=r.data;else (LT.liste=LT.liste||[]).unshift(r.data);
    if(!silence)toast("Brouillon enregistré.");return r.data}catch(x){toast("Enregistrement impossible : "+((x&&x.message)||"réessayez"));return null}finally{LT.occ=false}}
async function numeroter(){const e=LT.ed;if(!e)return;if(!String(e.objet||"").trim())return toast("Indiquez l’objet.");
  if(!confirm("Numéroter ce document ?\n\nLe numéro est définitif et le document ne pourra plus être modifié (seulement annulé)."))return;
  const l=await sauver(true);if(!l)return;
  try{const {data,error}=await gsb().rpc("lettre_numeroter",{p_id:l.id});if(error)throw error;if(!data)throw new Error("réponse incomplète du serveur, réessayez.");const i=LT.liste.findIndex(x=>x.id===data.id);if(i>=0)LT.liste[i]=data;
    LT.ed=null;ltRr();toast("Numéro attribué : "+data.numero);await pdfDe(data);
    const j=LT.liste.findIndex(x=>x.id===data.id);if(j>=0)LT.liste[j]=data;ltRr()}catch(x){toast((x&&x.message)||"Numérotation impossible.")}}
async function statut(id,s){let motif=null;if(s==="annulee"){motif=prompt("Motif de l’annulation (obligatoire) :","");if(motif==null)return}
  else if(!confirm(s==="signee"?"Marquer ce document comme signé ?":"Marquer ce document comme envoyé ?"))return;
  try{const {data,error}=await gsb().rpc("lettre_statut",{p_id:id,p_statut:s,p_motif:motif});if(error)throw error;const i=LT.liste.findIndex(x=>x.id===id);if(i>=0&&data)LT.liste[i]=data;ltRr();toast("Statut mis à jour.")}
  catch(x){toast((x&&x.message)||"Mise à jour impossible.")}}
async function supprimer(id){if(!confirm("Supprimer ce brouillon ?"))return;
  try{const {error}=await gsb().from("lettres").delete().eq("id",id);if(error)throw error;LT.liste=LT.liste.filter(x=>x.id!==id);if(LT.ed&&LT.ed.id===id)LT.ed=null;ltRr()}catch(x){toast("Suppression impossible.")}}
async function compteur(){const an=new Date(Date.now()+3600e3).getUTCFullYear();const c=s=>((LT.cpt||[]).find(x=>x.serie===s&&x.annee===an)||{}).dernier||0;
  const a=prompt("Dernier numéro de LETTRE utilisé en "+an+" (y compris hors application) :",c("LET"));if(a==null)return;
  const b=prompt("Dernier numéro de FICHE d’expression de besoin utilisé en "+an+" :",c("FEB"));if(b==null)return;
  try{for(const [s,v] of [["LET",a],["FEB",b]]){const {error}=await gsb().rpc("lettre_compteur",{p_serie:s,p_annee:an,p_dernier:parseInt(v,10)||0});if(error)throw error}
    const {data}=await gsb().from("lettres_compteurs").select("*");LT.cpt=data||[];ltRr();toast("Numérotation mise à jour.")}catch(x){toast((x&&x.message)||"Réglage impossible.")}}
/* ---------- original signé (5.20) : copie numérisée déposée dans la GED du Service Archives, copie PDF/A, emplacement du papier ---------- */
function origDlg(id,signer){const l=(LT.liste||[]).find(x=>x.id===id);if(!l)return;const d=$("#dlg");
  d.innerHTML=`<h2>${signer?"Document signé":"Original signé"}</h2><p class="mu">${esc(l.numero)} · ${esc(l.objet||"")}</p>
  <p>Numérisez la page signée et cachetée, puis joignez-la : elle est rangée dans la GED (Service Archives › Courrier départ › ${esc(l.annee)}) avec une copie de conservation PDF/A. Indiquez aussi où est classé l’original papier.</p>
  <label class="ltfl"><span>Copie signée numérisée (PDF, JPG ou PNG)</span><input id="lt_scan" type="file" accept="application/pdf,image/jpeg,image/png"></label>
  <label class="ltfl"><span>Emplacement de l’original papier</span><input id="lt_lieu" value="${esc(l.original_lieu||"Chrono courrier départ "+l.annee+(l.cote?" · "+l.cote:""))}"></label>
  <div id="lt_oprog" class="mu" aria-live="polite"></div>
  <div class="acts"><button class="pri" data-lt="origok" data-v="${l.id}" data-s="${signer?1:0}">Enregistrer</button><button data-a="close">Annuler</button></div>`;if(!d.open)d.showModal()}
async function gedArchives(){if(!window.G&&typeof G==="undefined")throw new Error("GED indisponible");await gedPret();if(!G.esp||!G.esp.length)await gedBoot();
  const s=(typeof gmine==="function"?gmine():[]).find(x=>/archiv/i.test(x.nom||""));if(!s)throw new Error("espace GED du Service Archives inaccessible");return s.id}
async function deposerScan(f,l){const srv=await gedArchives(),sv={srv:G.srv,dos:G.dos};
  try{if(!G.cache[srv])await gedSrvLoad(srv);G.srv=srv;gUse();G.dos=null;
    const ext=(f.name.match(/\.[a-z0-9]+$/i)||[""])[0].toLowerCase(),nom=("Original signé "+l.numero+" "+(l.objet||"")).replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g," ").trim().slice(0,110)+ext;
    const g=new File([f],nom,{type:f.type});
    const r=await gedUpload([{f:g,rel:["Courrier départ",String(l.annee)]}],{description:"Original signé – "+l.numero+" – cote "+(l.cote||"")+" – "+(l.objet||""),annee:l.annee,cat:"ADM1",confidentiel:false});
    if(!r||!r.rows||!r.rows.length)throw new Error((r&&r.errs&&r.errs[0])||"dépôt refusé");return r.rows[0]}
  finally{G.srv=sv.srv;G.dos=sv.dos;try{gUse()}catch(e){}}}
async function origOk(id,b){const l=(LT.liste||[]).find(x=>x.id===id);if(!l||LT.occ)return;const inp=$("#lt_scan"),f=inp&&inp.files&&inp.files[0],lieu=(($("#lt_lieu")||{}).value||"").trim(),signer=b&&b.dataset.s==="1",msg=t=>{const o=$("#lt_oprog");if(o)o.textContent=t};
  if(!f&&lieu.length<3)return toast("Joignez la copie signée ou indiquez où est rangé l’original.");
  LT.occ=true;if(b)b.disabled=true;
  try{let gid=null;if(f){msg("Dépôt de la copie signée dans la GED…");const row=await deposerScan(f,l);gid=row.id;msg("Copie de conservation PDF/A…");try{await gPdfAMake(row,true)}catch(e){}}
    const o=await gsb().rpc("lettre_original",{p_id:id,p_ged:gid,p_lieu:lieu});if(o.error)throw o.error;let r=o.data;
    if(signer){const s=await gsb().rpc("lettre_statut",{p_id:id,p_statut:"signee",p_motif:null});if(s.error)throw s.error;r=s.data}
    const i=LT.liste.findIndex(x=>x.id===id);if(i>=0&&r)LT.liste[i]=r;const d=$("#dlg");if(d.open)d.close();toast(f?"Original signé conservé dans la GED.":"Emplacement de l’original enregistré.");ltRr()}
  catch(x){msg("");toast((x&&x.message)||"Enregistrement impossible.")}finally{LT.occ=false;if(b)b.disabled=false}}
async function origVoir(gid){try{await gedPret();const {data,error}=await gsb().from("ged_fichiers").select(GCOLS).eq("id",gid).single();if(error||!data)throw error||0;await gedOpen(data)}catch(e){toast("Original signé introuvable dans la GED (droits ou suppression).")}}
/* ---------- affichage (5.20 : interface modernisée) ---------- */
const badge=s=>{const b=ST[s]||[s,""];return `<span class="b ${b[1]}">${b[0]}</span>`};
const LIC={lettre:'<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',tdr:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h5"/>',attestation:'<circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/>',fiche:'<path d="M9 4h6v3H9z"/><path d="M6 5h3M15 5h3v16H6V5"/><path d="M9 12h6M9 16h4"/>',
  tous:'<path d="M4 5h16M4 12h16M4 19h10"/>',signer:'<path d="M3 17c3 0 4-6 6-6s1 5 3 5 2-3 4-3 2 2 5 2"/><path d="M3 21h18"/>',brouillon:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',plus:'<path d="M12 5v14M5 12h14"/>',
  chercher:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',pdf:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M12 11v6m-3-3 3 3 3-3"/>',retour:'<path d="M15 18l-6-6 6-6"/>'};
const lic=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||18}" height="${s||18}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LIC[k]||""}</svg>`;
const MDESC={collecte_zones:"Annonce de la collecte et regroupement des reçus par zone",collecte_dir:"Information de la Direction avant la collecte",tdr_collecte:"Objectifs, équipe et budget estimatif de la collecte",rappel_retour:"Relance d’un emprunteur pour le retour d’un document",
  invitation_versement:"Campagne annuelle de versement des services",accuse_versement:"Confirmation de réception d’un versement",reponse_demande:"Accord ou refus d’une demande de document",avant_destruction:"Approbation d’une liste de destruction",
  attestation_recherche:"Document non retrouvé après recherches",lettre_libre:"Page blanche au modèle NITA",fiche_ccal:"Achat : visas Chef de service, DAJR, CCAL, DGA, DG",fiche_de:"Intervention technique : visas Chef de service et DAJR"};
const anC=()=>new Date(Date.now()+3600e3).getUTCFullYear();
const filtres=()=>{const q=LT.q.trim().toLowerCase();
  let L=(LT.liste||[]).filter(l=>LT.fil==="tous"||(LT.fil==="brouillon"?l.statut==="brouillon":LT.fil==="signer"?l.statut==="numerotee":LT.fil==="fiche"?l.serie==="FEB":l.serie==="LET"&&l.statut!=="brouillon"));
  if(LT.an)L=L.filter(l=>String(l.date_lettre||"").startsWith(LT.an));
  if(q)L=L.filter(l=>[l.numero,l.cote,l.objet,l.destinataire,l.auteur].join(" ").toLowerCase().includes(q));return L};
function heroL(){const an=anC(),A=LT.liste||[],num=A.filter(l=>l.numero&&l.statut!=="annulee"),an2=num.filter(l=>l.annee===an);
  const nL=an2.filter(l=>l.serie==="LET").length,nF=an2.filter(l=>l.serie==="FEB").length,aS=A.filter(l=>l.statut==="numerotee").length,br=A.filter(l=>l.statut==="brouillon").length;
  const avecO=num.filter(l=>l.original_le).length,pc=num.length?Math.round(avecO/num.length*100):100,der=num.filter(l=>l.serie==="LET").sort((a,b)=>(b.numerote_le||"").localeCompare(a.numerote_le||""))[0];
  const cp=s=>((LT.cpt||[]).find(x=>x.serie===s&&x.annee===an)||{}).dernier||0;
  if(LT.liste===null)return `<section class="rchero" aria-busy="true"><div class="rchh"><div><div class="rcey">Courrier départ</div><div class="rcht" role="heading" aria-level="2">Lettres et fiches</div><p>Chargement…</p></div></div><div class="rckp"><div class="sk rck"></div><div class="sk rck"></div><div class="sk rck"></div><div class="sk rck"></div></div></section>`;
  return `<section class="rchero lthero" aria-label="Lettres et fiches"><div class="rchh"><div><div class="rcey">Courrier départ · plan de classement ADM/CORS · ISO 15489</div><div class="rcht" role="heading" aria-level="2">Lettres et fiches</div>
    <p><span class="rclive" aria-hidden="true"></span>${aS?aS+accNb(aS," courrier(s) à faire signer · "):""}${br?br+accNb(br," brouillon(s) · "):""}derniers numéros ${an} : lettre ${String(cp("LET")).padStart(2,"0")}, fiche ${String(cp("FEB")).padStart(2,"0")}${der?" · dernière lettre : N° "+esc(der.numero):""}${P.obs?" · consultation en lecture seule":""}</p>
    ${peut()?`<div class="ltha"><button class="ltcta" data-lt="new">${lic("plus",17)}Nouveau document</button>${P.admin||P.owner?'<button class="ltgh" data-lt="cpt">Numérotation</button>':""}</div>`:""}</div>
    <div class="rcring" style="--p:${pc}" role="img" aria-label="Originaux signés conservés : ${pc} %"><b>${pc}<small>%</small></b><span>originaux conservés</span></div></div>
    <div class="rckp">${[[nL,"lettres "+an,"lettre"],[nF,"fiches "+an,"fiche"],[aS,"à faire signer","signer"],[br,"brouillons","brouillon"]].map(([v,l,f])=>`<button class="rck${LT.fil===f?" on":""}" data-lt="fil" data-v="${f}"><b>${v}</b><span>${l}</span></button>`).join("")}</div></section>`}
function barreL(){const ans=[...new Set((LT.liste||[]).map(l=>String(l.date_lettre||"").slice(0,4)).filter(Boolean))].sort().reverse();
  const V=[["tous","Tous","tous"],["lettre","Lettres","lettre"],["fiche","Fiches","fiche"],["signer","À signer","signer"],["brouillon","Brouillons","brouillon"]];
  return `<div class="rcseg rcnav" role="navigation" aria-label="Filtrer le registre">${V.map(([k,l,i])=>`<button class="${LT.fil===k?"pri on":""}" aria-pressed="${LT.fil===k}" data-lt="fil" data-v="${k}">${lic(i)}<span>${l}</span></button>`).join("")}</div>
  <div class="ltbar0"><label class="ltsrch">${lic("chercher",17)}<input id="lt_q" type="search" placeholder="Rechercher : numéro, cote, objet, destinataire" value="${esc(LT.q)}" aria-label="Rechercher dans le registre"></label>
    <select id="lt_an" aria-label="Année"><option value="">Toutes les années</option>${ans.map(a=>`<option${LT.an===a?" selected":""}>${a}</option>`).join("")}</select></div>`}
const ETAPES=["brouillon","numerotee","signee","envoyee"],ETL=["Brouillon","Numérotée","Signée","Envoyée"];
function stepper(l){if(l.statut==="annulee")return `<div class="ltst x"><span class="on">Annulée</span></div>`;const k=ETAPES.indexOf(l.statut);
  return `<div class="ltst" aria-label="Étape : ${esc(ETL[k]||l.statut)}">${ETL.map((t,i)=>`<span class="${i<=k?"on":""}${i===k?" cur":""}">${t}</span>`).join("")}</div>`}
function item(l){const m=MD(l.modele),dr=l.statut==="brouillon";
  return `<article class="lti st-${esc(l.statut)}"><div class="ltic" aria-hidden="true">${lic(m.g)}</div><div class="ltib">
    <div class="ltt"><b class="ltn">${esc(l.numero?(l.serie==="LET"?"N° ":"")+l.numero:"Brouillon")}</b>${badge(l.statut)}<small class="mu">${esc(GL[m.g]||"")} · ${esc(dLong(l.date_lettre))}</small></div>
    <div class="lto">${esc(l.objet||"(sans objet)")}</div>${l.destinataire?`<div class="mu ltd">${esc(String(l.destinataire).split("\n")[0])}</div>`:""}
    ${l.statut==="annulee"&&l.motif?`<div class="mu">Motif : ${esc(l.motif)}</div>`:""}
    ${stepper(l)}
    <div class="ltco">${l.cote?`<span>Cote ${esc(l.cote)}</span>`:""}${l.original_le?`<span class="ok">Original : ${esc(l.original_lieu||"")}${l.original_ged?" · copie numérisée (PDF/A)":""}</span>`:l.cote&&l.statut!=="annulee"&&l.statut!=="numerotee"?`<span class="wa">Original signé à joindre</span>`:""}${l.code_auth?`<span>QR ${esc(l.code_auth)}</span>`:""}${l.auteur?`<span>${esc(l.auteur)}</span>`:""}</div>
    <div class="acts"><button class="sm" data-lt="pdf" data-v="${l.id}">${dr?"Aperçu PDF":"PDF"}</button>${peut()?(dr?`<button class="sm pri" data-lt="edit" data-v="${l.id}">Modifier</button><button class="sm" data-lt="del" data-v="${l.id}">Supprimer</button>`:
      (l.statut==="numerotee"?`<button class="sm pri" data-lt="sign" data-v="${l.id}">Signée</button>`:"")+(l.statut!=="numerotee"&&l.statut!=="annulee"&&!l.original_ged?`<button class="sm" data-lt="orig" data-v="${l.id}">Joindre l’original signé</button>`:"")+(l.original_ged?`<button class="sm" data-lt="vorig" data-v="${l.original_ged}">Original signé</button>`:"")+(l.statut==="signee"?`<button class="sm" data-lt="env" data-v="${l.id}">Envoyée</button>`:"")+(l.statut!=="annulee"?`<button class="sm" data-lt="annul" data-v="${l.id}">Annuler</button>`:"")+`<button class="sm" data-lt="dup" data-v="${l.id}">Reprendre</button>`):""}</div></div></article>`}
function listeCorps(){if(LT.liste===null)return '<div class="sk" style="height:140px"></div>';const L=filtres(),p=L.slice(0,LT.vu||40);
  return L.length?`<div class="mu ltcount">${L.length} document${pls(L.length)}</div><div class="ltl">${p.map(item).join("")}</div>${L.length>p.length?`<div class="acts" style="justify-content:center"><button class="sm" data-lt="plus">Afficher ${Math.min(40,L.length-p.length)} de plus</button></div>`:""}`
    :`<div class="ltvide">${lic("lettre",28)}<b>Aucun document</b><span class="mu">${LT.q||LT.an||LT.fil!=="tous"?"Changez la recherche ou le filtre.":"Créez votre première lettre à partir d’un modèle."}</span>${peut()&&!LT.q?'<button class="pri" data-lt="new">Nouveau document</button>':""}</div>`}
function liste(){return `<div class="ltx">${heroL()}${barreL()}<div class="card rcpan" id="ltlist">${listeCorps()}</div></div>`}
function choix(){const d=$("#dlg"),grp=[["lettre","Lettres"],["tdr","Termes de référence"],["attestation","Attestation"],["fiche","Fiches d’expression de besoin"]];
  d.innerHTML=`<h2>Nouveau document</h2><p class="mu">Choisissez un modèle : le texte se remplit avec vos renseignements et reste modifiable. Le numéro et la cote sont attribués à la numérotation.</p>${grp.map(g=>`<div class="ltmh">${lic(g[0],16)}<b>${g[1]}</b></div><div class="ltm">${M.filter(m=>m.g===g[0]).map(m=>`<button class="ltmt g-${m.g}" data-lt="mod" data-v="${m.id}"><span class="ltmi">${lic(m.g,20)}</span><span><b>${esc(m.t)}</b><small>${esc(MDESC[m.id]||"")}</small></span></button>`).join("")}</div>`).join("")}<div class="acts"><button data-a="close">Fermer</button></div>`;
  if(!d.open)d.showModal()}
const ltFld=(l,h)=>`<label class="ltfl"><span>${l}</span>${h}</label>`;
const ltInp=(k,v,t,ex)=>`<input data-lk="${k}" type="${t||"text"}" value="${esc(v==null?"":v)}"${ex||""}>`;
const ta=(k,v,r)=>`<textarea data-lk="${k}" rows="${r||3}">${esc(v||"")}</textarea>`;
const sec=(n,t,h,o)=>`<details class="ltsec"${o===false?"":" open"}><summary><span class="ltsn">${n}</span><b>${t}</b></summary><div class="ltsb">${h}</div></details>`;
function editeur(){const e=LT.ed,m=MD(e.modele),d=e.data,f=d.f||{},g=m.g;
  const spec=(m.ch||[]).map(c=>ltFld(c.l,c.t==="textarea"?ta("f."+c.k,f[c.k],2):c.t==="select"?`<select data-lk="f.${c.k}">${c.o.map(o=>`<option${f[c.k]===o?" selected":""}>${o}</option>`).join("")}</select>`:ltInp("f."+c.k,f[c.k],c.t))).join("");
  const lg=g==="tdr"?`<div class="ltlg"><div class="ltr ltrh" aria-hidden="true"><span>Désignation</span><span>Montant/jour</span><span>Jours</span><span>Personnes</span><span>Forfait</span><span></span></div>${(d.lignes||[]).map((r,i)=>`<div class="ltr">${ltInp("lg."+i+".d",r.d)}${ltInp("lg."+i+".pu",r.pu,"number",' placeholder="Montant/jour" aria-label="Montant par jour"')}${ltInp("lg."+i+".j",r.j,"number",' placeholder="Jours" aria-label="Jours"')}${ltInp("lg."+i+".p",r.p,"number",' placeholder="Personnes" aria-label="Personnes"')}${ltInp("lg."+i+".f",r.f,"number",' placeholder="Forfait" aria-label="Forfait"')}<button class="sm" data-lt="dell" data-v="${i}" aria-label="Retirer la ligne">✕</button></div>`).join("")}</div><button class="sm" data-lt="addl">Ajouter une ligne</button><div class="lttot">Total estimatif <b id="lt_tot">${nb(total(d))} FCFA</b></div>`
    :g==="fiche"?`<div class="ltlg"><div class="ltr f ltrh" aria-hidden="true"><span>Désignation</span><span>Quantité</span><span>Utilisation</span><span></span></div>${(d.lignes||[]).map((r,i)=>`<div class="ltr f">${ltInp("lg."+i+".d",r.d,"text",' placeholder="Désignation" aria-label="Désignation"')}${ltInp("lg."+i+".q",r.q,"text",' placeholder="Quantité" aria-label="Quantité"')}${ltInp("lg."+i+".u",r.u,"text",' placeholder="Utilisation" aria-label="Utilisation"')}<button class="sm" data-lt="dell" data-v="${i}" aria-label="Retirer la ligne">✕</button></div>`).join("")}</div><button class="sm" data-lt="addl">Ajouter un article</button>`:"";
  let n=0;const S=[];
  S.push(sec(++n,g==="lettre"?"Destinataire et objet":g==="fiche"?"Destinataire et objet":"Titre et date",
    `<div class="ltg2">${ltFld("Date",ltInp("date_lettre",e.date_lettre,"date"))}${g==="fiche"?ltFld("Destinataire",`<select data-lk="destinataire">${["Direction d’Exploitation","Cellule Achat et Logistique"].concat(["Direction d’Exploitation","Cellule Achat et Logistique"].includes(e.destinataire)?[]:[e.destinataire]).map(o=>`<option${o===e.destinataire?" selected":""}>${esc(o)}</option>`).join("")}</select>`):""}</div>
    ${g==="fiche"?ltFld("Sous-titre",ltInp("sous",d.sous)):""}${g==="lettre"?ltFld("Destinataire (une ligne par ligne d’adresse)",ta("destinataire",e.destinataire,3)):""}
    ${ltFld(g==="tdr"?"Titre":"Objet",ltInp("objet",e.objet))}${g==="lettre"?ltFld("Formule d’appel",ltInp("appel",d.appel)):""}`));
  if(spec||lg)S.push(sec(++n,g==="tdr"?"Renseignements et budget":g==="fiche"?"Articles demandés":"Renseignements",spec+lg));
  S.push(sec(++n,g==="fiche"?"Description du besoin":"Texte",ltFld(g==="fiche"?"Description (facultative si les articles suffisent)":"Texte de la lettre",ta("corps",d.corps,g==="fiche"?4:10))+(spec&&d.manuel?'<button class="sm" data-lt="regen">Régénérer le texte depuis les renseignements</button>':"")+(g==="lettre"?ltFld("Formule de politesse",ta("polit",d.polit,2)):"")));
  if(g!=="fiche")S.push(sec(++n,"Ampliations et signature",ltFld("Ampliations (une par ligne, avec le nombre d’exemplaires)",ta("ampl",d.ampl,4))+`<div class="ltg2">${ltFld("Signataire (nom sous la signature)",ltInp("signataire",d.signataire))}${ltFld("Titre du signataire",ltInp("titreSign",d.titreSign))}</div><div class="ltg2">${ltFld("Téléphone (en-tête)",ltInp("cel",d.cel,"tel"))}${ltFld("E-mail (en-tête)",ltInp("email",d.email,"email"))}</div>`,!!e.id));
  return `<div class="ltx">
  <section class="rchero mini lthero"><div class="rchh"><div><div class="rcey">${esc(GL[g]||"Document")} · ${e.id?"brouillon enregistré":"nouveau brouillon"}</div><div class="rcht" role="heading" aria-level="2">${esc(m.t)}</div><p><span class="rclive" aria-hidden="true"></span><span id="lt_auto">${e.id?"Enregistrement automatique activé":"Le brouillon sera enregistré à la première sauvegarde"}</span></p></div>
    <button class="ltgh" data-lt="back">${lic("retour",16)}Registre</button></div></section>
  <div class="lted"><div class="ltform">${S.join("")}</div>
  <div class="ltpw"><div class="ltpl"><span>Aperçu en direct</span><button class="sm" data-lt="apercu">${lic("pdf",15)} PDF</button></div><div id="ltprev" class="ltp">${apercu()}</div></div></div>
  <div class="ltact"><button data-lt="save">Enregistrer</button><button data-lt="apercu">Aperçu PDF</button>${peut()?'<button class="pri" data-lt="num">Numéroter et produire le PDF</button>':""}</div></div>`}
/* aperçu HTML (proche du PDF) mis à jour pendant la saisie */
function apercu(){const e=LT.ed,m=MD(e.modele),d=e.data,g=m.g,P2=t=>String(typo(t)).split(/\n\s*\n|\n/).filter(x=>x.trim()).map(x=>`<p>${esc(x)}</p>`).join("");
  let h=`<div class="ltpt"></div><div class="ltph"><div><b>NITA</b><small>SIMPLE · RAPIDE · FIABLE</small></div><div class="r"><small>DIRECTION GÉNÉRALE</small><span>Direction des Affaires Juridiques, RH &amp; Archives</span><i>SERVICE ARCHIVAGE</i></div></div>`;
  if(g==="lettre")h+=`<div class="ltpr2"><div class="ref"><small>RÉFÉRENCE</small><span>Lettre N° à attribuer</span><small>DATE</small><span>Niamey, le ${esc(dLong(e.date_lettre))}</span></div><div class="dest"><small>DESTINATAIRE</small><b>${esc(e.destinataire||"…").replace(/\n/g,"<br>")}</b></div></div>
    <small class="ltpk">OBJET</small><p class="ltpo">${esc(e.objet||"…")}</p>${d.appel?`<p>${esc(d.appel)},</p>`:""}<div class="ltpc">${P2(d.corps)}${P2(d.polit)}</div>`;
  else{h+=`<small class="ltpk">${g==="tdr"?"TERMES DE RÉFÉRENCE":g==="fiche"?"SERVICE ARCHIVAGE · DEMANDE INTERNE":"ATTESTATION"}</small><h4>${esc(g==="tdr"?e.objet:g==="fiche"?"Fiche d’expression de besoin":"Attestation de recherche infructueuse")}</h4>${g==="fiche"&&d.sous?`<p class="ltps2"><i>${esc(d.sous)}</i></p>`:""}<p class="ltpm">Niamey, le ${esc(dLong(e.date_lettre))}</p>`;
    if(g==="fiche")h+=`<table><tr><th>Destinataire</th><td>${esc(e.destinataire)}</td></tr><tr><th>Objet</th><td><b>${esc(e.objet||"…")}</b></td></tr></table><p class="ltpk2">Description du besoin</p>`;
    h+=`<div class="ltpc">${P2(d.corps)}</div>`;
    if(g==="tdr"&&(d.lignes||[]).length){const t=total(d);h+=`<table><tr><th>Désignation</th><th class="r">Montant</th></tr>${d.lignes.map(r=>`<tr><td>${esc(r.d||"")}</td><td class="r">${nb(lgMontant(r))}</td></tr>`).join("")}<tr class="tot"><th>Montant total</th><th class="r">${nb(t)} FCFA</th></tr></table><div class="ltpc"><p>Ainsi, le budget opérationnel estimatif de cette collecte s’élève à ${esc(lettresNb(t))} (${nb(t)}) francs CFA.</p></div>`}
    if(g==="fiche"&&(d.lignes||[]).length)h+=`<table><tr><th>Désignation</th><th>Quantité</th><th>Utilisation</th></tr>${d.lignes.map(r=>`<tr><td>${esc(r.d||"")}</td><td><b>${esc(r.q||"")}</b></td><td>${esc(r.u||"")}</td></tr>`).join("")}</table>`;
    if(g==="fiche")h+=`<div class="ltpv">${(m.vis==="ccal"?["Chef Service Archivage","Directeur DAJR","CCAL","DGA","DG"]:["Chef Service Archivage","Directeur DAJR"]).map(v=>`<span><i>${v}</i></span>`).join("")}</div>`}
  if(g!=="fiche"){const am=amplL(d.ampl);h+=`<div class="ltps">${am.length?`<div class="am"><small>AMPLIATIONS</small>${am.map(a=>`<div>${esc(a[0])} <span>${esc(a[1])}</span></div>`).join("")}</div>`:"<div></div>"}<div class="sg">${g==="tdr"?"Chef du Service Archivage · Directeur DAJR · DGA":esc(d.titreSign||"")}<br><br>${esc(d.signataire||"")}</div></div>`}
  return h+`<div class="ltpf">NITA SA · Siège social : Quartier Boukoki, Niamey · info@nitatransfert.com</div><div class="ltpb2"></div>`}
window.lettresView=()=>{if(LT.liste===null&&!LT.charge)charger();return LT.ed?editeur():liste()};
/* ---------- saisie ---------- */
function regen(){const e=LT.ed,m=MD(e.modele);e.data.corps=m.corps(Object.assign({},e.data.f||{},{signataire:e.data.signataire}));e.data.manuel=false;const t=document.querySelector('[data-lk="corps"]');if(t)t.value=e.data.corps}
document.addEventListener("input",ev=>{const t=ev.target;if(tab!=="lettres"||!t)return;
  if(t.id==="lt_q"){LT.q=t.value;LT.vu=40;clearTimeout(LT.tq);LT.tq=setTimeout(()=>{const o=document.getElementById("ltlist");if(o)o.innerHTML=listeCorps()},120);return}
  const k=t.dataset&&t.dataset.lk;if(!k||!LT.ed)return;const e=LT.ed,d=e.data,v=t.value;
  if(["date_lettre","objet","destinataire"].includes(k))e[k]=v;
  else if(k.startsWith("f.")){d.f=d.f||{};d.f[k.slice(2)]=v;if(!d.manuel)regen()}
  else if(k.startsWith("lg.")){const [,i,c]=k.split(".");d.lignes[+i][c]=["pu","j","p","f"].includes(c)?(v===""?"":+v):v;const x=document.getElementById("lt_tot");if(x)x.textContent=nb(total(d))+" FCFA"}
  else if(k==="corps"){d.corps=v;if((MD(e.modele).ch||[]).length&&!d.manuel){d.manuel=true}}
  else{d[k]=v;if(k==="appel"&&!d.politManuel){const m=MD(e.modele);if(m.polit)d.polit=m.polit.replace("{appel}",v);const p=document.querySelector('[data-lk="polit"]');if(p)p.value=d.polit}if(k==="polit")d.politManuel=true;if(k==="signataire"&&MD(e.modele).g==="attestation"&&!d.manuel)regen()}
  apMaj();autoSave()});
/* aperçu redessiné une fois par image ; enregistrement automatique 2,5 s après la dernière saisie (brouillon déjà enregistré) */
function apMaj(){if(LT.raf)return;LT.raf=requestAnimationFrame(()=>{LT.raf=0;const pv=document.getElementById("ltprev");if(pv&&LT.ed)pv.innerHTML=apercu()})}
function autoSave(){const e=LT.ed;if(!e||!e.id||!peut())return;const a=document.getElementById("lt_auto");if(a)a.textContent="Modifications en cours…";clearTimeout(LT.ta);
  LT.ta=setTimeout(async()=>{if(!LT.ed||LT.ed.id!==e.id)return;const r=await sauver(true);const b=document.getElementById("lt_auto");if(b)b.textContent=r?"Enregistré automatiquement à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"Enregistrement automatique impossible : utilisez « Enregistrer »"},2500)}
document.addEventListener("change",ev=>{const t=ev.target;if(tab!=="lettres"||!t)return;if(t.id==="lt_an"){LT.an=t.value;ltRr()}});
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-lt]");if(!b||b.disabled||(tab!=="lettres"&&b.dataset.lt!=="mod"))return;ev.preventDefault();const a=b.dataset.lt,v=b.dataset.v;
  if(a==="new")return choix();if(a==="mod"){const d=$("#dlg");if(d.open)d.close();return nouveau(v)}
  if(a==="fil"){LT.fil=LT.fil===v&&v!=="tous"?"tous":v;LT.vu=40;return ltRr()}if(a==="plus"){LT.vu=(LT.vu||40)+40;const o=document.getElementById("ltlist");if(o)o.innerHTML=listeCorps();return}if(a==="back"){clearTimeout(LT.ta);if(LT.ed&&LT.ed.id&&peut())sauver(true);LT.ed=null;return ltRr()}if(a==="cpt")return compteur();
  if(a==="edit")return ouvrirBrouillon(v);if(a==="dup")return dupliquer(v);if(a==="del")return supprimer(v);
  if(a==="sign"||a==="orig")return origDlg(v,a==="sign");if(a==="origok")return origOk(v,b);if(a==="vorig")return origVoir(v);if(a==="env")return statut(v,"envoyee");if(a==="annul")return statut(v,"annulee");
  if(a==="pdf"){const l=(LT.liste||[]).find(x=>x.id===v);if(l)pdfDe(l);return}
  if(a==="save"){clearTimeout(LT.ta);return sauver().then(r=>{const b=document.getElementById("lt_auto");if(r&&b)b.textContent="Enregistré à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+" · enregistrement automatique activé";if(r&&!document.getElementById("lt_auto"))ltRr()})}if(a==="num")return numeroter();
  if(a==="apercu"){const e=LT.ed;if(e)pdfVoir(pdfLettre(e,{logo:pdfLogo(),projet:true}),"Aperçu",nomF(e));return}
  if(a==="regen"){regen();const pv=document.getElementById("ltprev");if(pv)pv.innerHTML=apercu();return ltRr()}
  if(a==="addl"){const e=LT.ed;e.data.lignes=e.data.lignes||[];e.data.lignes.push(MD(e.modele).g==="tdr"?{d:"",pu:"",j:"",p:"",f:""}:{d:"",q:"",u:""});return ltRr()}
  if(a==="dell"){LT.ed.data.lignes.splice(+v,1);return ltRr()}});
window.lettresTest={pdfLettre,lettresNb,dJour,M};
})();
