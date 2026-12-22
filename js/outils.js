/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   5.02 – Outils d’administration chargés à la demande : export Excel (sauvegarde), paquet d’archives BagIt, import du classeur Excel.
   Ce fichier n’est pas lu au démarrage : il est chargé (avec son empreinte SRI) au premier usage, ou en arrière-plan pour un administrateur.
   Il est appelé depuis index.html par <link rel="nita-module" data-mod="outils">. Ne pas modifier sans relancer tests/csp.js. */
/* ---- Export Excel (sauvegarde) ---- */
async function exportCsv(){
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const H=["Direction","Service","Année","Mois","Type","Intitulé","Nombre","Cote","Emplacement","Mots-clés","Observations","Statut"];
  const q=v=>{let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  const rows=[...docs].sort((x,y)=>ocmp(x.direction,y.direction)||ocmp(x.service,y.service)||x.annee-y.annee||tcmp(x,y)).map(d=>[d.direction,d.service,d.annee,d.mois||"",d.type,d.intitule,d.nb,d.cote||"",d.empl||"",d.mots||"",d.obs||"",d.statut==="en_pret"?"En sortie":"Disponible"]);
  const csv="\ufeff"+[H,...rows].map(r=>r.map(q).join(";")).join("\r\n");
  try{await dl.save({filename:"inventaire-archives-"+today()+".csv",data:csv});toast("Bibliothèque Excel indisponible : export CSV enregistré (s’ouvre dans Excel).")}catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+((e&&e.message)||e))}
}
let pe=null;

const FEATS=[
["Tableau de bord","Salutation, indicateurs clés, documents actuellement en sortie (qui détient quoi), retours en retard, à faire."],
["Inventaire","Liste des documents par direction › service › année › intitulé › support ; recherche, filtres (direction, service, année, support, statut), ajout/modification/suppression (admin), import et export Excel, étiquettes avec code QR, liste PDF."],
["Fiche et emplacement","Fiche détaillée d’un document, emplacement physique, catégorie du calendrier de conservation, destruction suspendue."],
["Versements","Enregistrement d’un versement (bordereau), contrôle et acceptation, ajout automatique à l’inventaire, rapport PDF/Excel/e-mail, versements historiques."],
["Sorties / prêts","Sortie d’un ou plusieurs documents (consultation sur place, prêt interne, remise au service), bon de sortie PDF classé par année et type, envoi par e-mail, retour des documents, annulation d’un retour ou d’une sortie."],
["Bon d’entrée","Retour de documents avec bon d’entrée PDF, retour partiel, annulation d’entrée."],
["Rapports de sorties","Sélection de plusieurs sorties, rapport groupé PDF, regroupement en une seule sortie."],
["Demandes","Demande de prêt par un demandeur, validation par le responsable, détail et PDF d’une demande, annulation, historique."],
["Conservation","Calendrier de conservation, contrôles périodiques, listes et procès-verbaux de destruction."],
["Rapports","Rapports et statistiques de l’activité."],
["Équipe","Comptes, rôles (admin, archiviste, responsable, demandeur, lecteur), périmètres, demandes d’accès."],
["Administration","Santé du système, sauvegardes, intégrité du journal, mode maintenance, organisation, emplacements, journal des modifications, rapport d’activité PDF."],
["GED","Espaces de documents numériques par service : dépôt, versions, niveaux d’accès, journal, archivage."],
["Sécurité","Connexion par mot de passe (double vérification pour les administrateurs et archivistes), déconnexion automatique après 30 minutes d’inactivité, sessions fermées par le serveur après 3 heures sans activité et au plus tard 12 heures après la connexion, accès refusé depuis un VPN, un proxy ou Tor, droits contrôlés côté serveur, journal des actions."],
["Autres","Salutation Bonjour/Bonsoir, installation sur téléphone et ordinateur, export PDF et e-mail partout, saisie rapide."]];
async function backupXls(){
  if(!P.admin)return toast("Réservé à l’administrateur.");
  if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger. Réessayez.");
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  toast("Préparation de la sauvegarde…");
  const get=async c=>{try{return (await db.collection(c).get()).docs.map(d=>({id:d.id,...d.data()}))}catch(e){return []}};
  const [dirs,srvs,jrn,ctrl,dem,lot,cop]=await Promise.all(["directions","services","journal","controles","demandes","lots","copies"].map(get));
  const val=v=>v==null?"":typeof v==="object"?JSON.stringify(v):v;
  const gen=(rows,first=[])=>{const keys=[...first];rows.forEach(r=>Object.keys(r).forEach(k=>{if(!keys.includes(k))keys.push(k)}));return rows.map(r=>{const o={};keys.forEach(k=>o[k]=val(r[k]));return o})};
  const emp=d=>{const p=d.statut==="en_pret"&&prets.find(x=>x.docId===d.id&&x.statut==="en_cours");return p?p.demandeur+(p.service?" ("+p.service+")":""):""};
  const inv=[...docs].sort((x,y)=>ocmp(x.direction,y.direction)||ocmp(x.service,y.service)||x.annee-y.annee||tcmp(x,y)).map(d=>({"Direction":d.direction,"Service":d.service,"Année":d.annee,"Mois":d.mois||"","Intitulé":d.intitule,"Support":d.type,"Nombre":d.nb,"Catégorie":d.cat||"","Cote":d.cote||"","Emplacement":d.empl||"","Mots-clés":d.mots||"","Statut":d.statut==="en_pret"?"En sortie":d.statut==="detruit"?"Détruit":"Disponible","Emprunteur":emp(d),"Destruction suspendue":d.gel?"Oui":"","Observations":d.obs||"","ID":d.id}));
  const ver=[];[...versements].sort((a,b)=>String(a.num).localeCompare(String(b.num))).forEach(v=>{const L=v.lignes&&v.lignes.length?v.lignes:[["","",""]];L.forEach((l,i)=>ver.push({"N° versement":v.num,"Statut":v.statut==="accepte"?"Accepté":"À contrôler","Direction":v.direction,"Service":v.service,"Support":v.type,"Année":v.annee,"Période":v.periode||"","Date":v.date||"","Emplacement":v.empl||"","Observations":v.obs||"","Ligne":i+1,"Document":l[0],"Nombre":l[1],"Anomalie":l[2]||""}))});
  const sor=gen([...prets].sort((a,b)=>String(b.sortie).localeCompare(String(a.sortie))),["ref","docLabel","demandeur","service","mode","valide","sortie","prevu","retour","statut"]);
  const eq=membres.map(m=>({"Nom":m.nom,"Prénom":m.prenom,"Fonction":m.fonction,"Actif":m.actif===false?"Non":"Oui"}));
  const jr2=gen(jrn.sort((a,b)=>String(b.t).localeCompare(String(a.t))),["t","nom","act","label"]);
  const wb=XLSX.utils.book_new(),add=(rows,name)=>{const ws=XLSX.utils.json_to_sheet(rows.length?rows:[{"(vide)":""}]);const k=Object.keys(rows[0]||{"(vide)":""});ws["!cols"]=k.map(h=>({wch:Math.min(60,Math.max(12,h.length+2))}));XLSX.utils.book_append_sheet(wb,ws,name)};
  const info=[["SAUVEGARDE – Archives, inventaire et suivi – NITA SA"],[""],["Date de la sauvegarde",new Date().toLocaleString("fr-FR")],["Établie par",(P.name||"")+(P.email?" ("+P.email+")":"")],[""],["Contenu","Lignes"],["Inventaire (documents)",inv.length],["Sorties / prêts",sor.length],["Versements (lignes)",ver.length],["Demandes",dem.length],["Destructions (listes)",destr.length],["Contrôles",ctrl.length],["Directions",dirs.length],["Services",srvs.length],["Journal",jrn.length],[""],["Remarque","Cette sauvegarde est une copie à la date indiquée : elle ne se met pas à jour toute seule. L’application reste la référence. Refaire une sauvegarde régulièrement (bouton « Sauvegarde Excel » dans l’Inventaire)."]];
  const w0=XLSX.utils.aoa_to_sheet(info);w0["!cols"]=[{wch:34},{wch:90}];XLSX.utils.book_append_sheet(wb,w0,"Lisez-moi");
  const w1=XLSX.utils.aoa_to_sheet([["Fonctionnalité","Description"],...FEATS]);w1["!cols"]=[{wch:24},{wch:120}];XLSX.utils.book_append_sheet(wb,w1,"Fonctionnalités");
  add(inv,"Inventaire");add(sor,"Sorties");add(ver,"Versements");add(gen(dem),"Demandes");add(gen(destr),"Destructions");add(gen(ctrl),"Contrôles");
  add(gen(dirs.map(d=>({Direction:d.nom,ID:d.id}))).concat(gen(srvs.map(x=>({Direction:x.direction,Service:x.nom,ID:x.id})))),"Directions-Services");add(eq,"Équipe");add(jr2,"Journal");
  try{await dl.save({filename:`Sauvegarde_Archives_NITA_${today()}.xlsx`,data:XLSX.write(wb,{bookType:"xlsx",type:"array"})});jr("Sauvegarde Excel","Sauvegarde complète exportée ("+inv.length+" documents)")}
  catch(e){if(!e||e.code!=="declined")toast("Sauvegarde impossible : "+(e&&e.message||e))}
}
async function exportXls(){
  if(!await libX())return exportCsv();
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const A=[...docs].sort((x,y)=>ocmp(x.direction,y.direction)||ocmp(x.service,y.service)||x.annee-y.annee||tcmp(x,y)).map(d=>({"Direction":d.direction,"Service":d.service,"Année":d.annee,"Mois":d.mois||"","Type":d.type,"Intitulé":d.intitule,"Nombre":d.nb,"Cote":d.cote||"","Emplacement":d.empl||"","Mots-clés":d.mots||"","Observations":d.obs||"","Statut":d.statut==="en_pret"?"En sortie":"Disponible","Emprunteur":(d.statut==="en_pret"&&(pe=prets.find(p=>p.docId===d.id&&p.statut==="en_cours")))?pe.demandeur+(pe.service?" ("+pe.service+")":""):""}));
  const B=prets.map(p=>({"Document":p.docLabel,"Demandeur":p.demandeur,"Service":p.service,"Modalité":p.mode,"Validé par":p.valide||"","Sortie":p.sortie,"Retour prévu":p.prevu,"Retour réel":p.retour||"","Statut":p.statut==="en_cours"?"En cours":"Rendu"}));
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(A),"Inventaire");
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(B),"Prêts");
  try{await dl.save({filename:`archives_NITA_${today()}.xlsx`,data:XLSX.write(wb,{bookType:"xlsx",type:"array"})})}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}

/* ---- Paquet d'archives normalisé : BagIt (RFC 8493) + Dublin Core (ISO 15836) + CSV, empreintes SHA-256 (ISO 14721 / OAIS) ---- */
async function bagExport(){
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  if(!crypto.subtle)return toast("Calcul des empreintes impossible sur ce navigateur.");
  const enc=new TextEncoder(),xe=v=>String(v??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const ST={disponible:"Disponible",en_pret:"En sortie",detruit:"Détruit"},jour=today();
  const L=[...docs].sort((x,y)=>ocmp(x.direction,y.direction)||ocmp(x.service,y.service)||x.annee-y.annee||tcmp(x,y));
  const meta=d=>{const c=cal(d.cat),f=fin(d);return {cat:c?c[0]+" – "+c[1]:"",dua:c?(c[2]?c[2]+" ans":"Illimitée"):"",ech:f||"",sort:c?SORT[c[3]]||c[3]:"",gel:d.gel?"Oui":"Non",st:ST[d.statut]||d.statut||""}};
  const cv=v=>{v=String(v??"");return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const csv=rows=>"\ufeff"+rows.map(r=>r.map(cv).join(";")).join("\r\n")+"\r\n";
  const inv=csv([["Identifiant","Cote","Intitulé","Direction","Service","Année","Mois","Support","Nombre d’unités","Emplacement","Mots-clés","Observations","Catégorie de conservation","Durée d’utilité administrative","Échéance","Sort final","Destruction suspendue","Statut"],
    ...L.map(d=>{const m=meta(d);return [d.id,d.cote||"",d.intitule,d.direction,d.service||"",d.annee,d.mois||"",d.type||"",d.nb||1,d.empl||"",d.mots||"",d.obs||"",m.cat,m.dua,m.ech,m.sort,m.gel,m.st]})]);
  const prt=csv([["Document","Demandeur","Service","Modalité","Validé par","Sortie","Retour prévu","Retour réel","Statut"],...prets.map(p=>[p.docLabel,p.demandeur,p.service,p.mode,p.valide||"",p.sortie,p.prevu,p.retour||"",p.statut==="en_cours"?"En cours":"Rendu"])]);
  const dc='<?xml version="1.0" encoding="UTF-8"?>\n<metadata xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/">\n'+L.map(d=>{const m=meta(d),e=(k,v)=>v===""||v==null?"":`  <dc:${k}>${xe(v)}</dc:${k}>\n`;
    return "<oai_dc:dc>\n"+e("identifier",d.cote)+e("identifier","urn:nita-archives:"+d.id)+e("title",d.intitule)+e("creator","NITA SA – "+d.direction+(d.service?" – "+d.service:""))+e("publisher","NITA SA – Service Archivage")+e("date",d.annee)+e("type","Text")+e("format",d.type)+
      String(d.mots||"").split(/[,;]/).map(x=>x.trim()).filter(Boolean).map(x=>e("subject",x)).join("")+e("description",[d.mois?"Mois : "+d.mois:"",(d.nb||1)+" unité(s)",d.empl?"Emplacement physique : "+d.empl:"",d.obs||""].filter(Boolean).join(" · "))+e("language","fr")+
      e("rights",[m.cat?"Calendrier de conservation : "+m.cat+" ("+m.dua+(m.ech?", échéance "+m.ech:"")+", sort final : "+m.sort+")":"Catégorie de conservation à définir",d.gel==true?"Destruction suspendue":"","Statut : "+m.st].filter(Boolean).join(" · "))+"</oai_dc:dc>\n"}).join("")+"</metadata>\n";
  const lis="Paquet d’archives – NITA SA, Service Archivage\r\nProduit le "+jour+" par l’application Archives – inventaire et suivi ("+APP_VER+").\r\n\r\n"+
    "Contenu (dossier data) :\r\n- inventaire.csv : registre complet ("+L.length+" entrées), séparateur point-virgule, UTF-8.\r\n- dublin-core.xml : mêmes entrées en Dublin Core (ISO 15836, schéma OAI-DC).\r\n- prets.csv : sorties et consultations ("+prets.length+").\r\n\r\n"+
    "Intégrité : chaque fichier est listé avec son empreinte SHA-256 dans manifest-sha256.txt (format BagIt, RFC 8493). "+
    "Toute modification d’un fichier est détectable en recalculant son empreinte (par exemple « certutil -hashfile fichier SHA256 » sous Windows, « shasum -a 256 fichier » sur Mac).\r\n";
  const pay=[["data/inventaire.csv",inv],["data/dublin-core.xml",dc],["data/prets.csv",prt],["data/lisez-moi.txt",lis]].map(([p,t])=>({path:p,data:enc.encode(t)}));
  const H=async u=>await gsha(u);
  let man="";for(const f of pay)man+=await H(f.data)+"  "+f.path+"\n";
  const oct=pay.reduce((n,f)=>n+f.data.length,0);
  const tags=[["bagit.txt","BagIt-Version: 1.0\nTag-File-Character-Encoding: UTF-8\n"],
    ["bag-info.txt","Source-Organization: NITA SA – Service Archivage\nOrganization-Address: Niamey, Niger\nExternal-Description: Inventaire des archives (registre, métadonnées Dublin Core, sorties)\nExternal-Identifier: NITA-ARCHIVES-"+jour+"\nBagging-Date: "+jour+"\nBag-Count: 1 of 1\nPayload-Oxum: "+oct+"."+pay.length+"\nBag-Software-Agent: Archives NITA "+APP_VER+"\n"],
    ["manifest-sha256.txt",man]].map(([p,t])=>({path:p,data:enc.encode(t)}));
  let tman="";for(const f of tags)tman+=await H(f.data)+"  "+f.path+"\n";
  if(!man.split("\n").filter(Boolean).every(l=>/^[0-9a-f]{64}  /.test(l)))return toast("Calcul des empreintes impossible sur ce navigateur.");
  const nom="NITA-archives-paquet-"+jour,items=[...tags,{path:"tagmanifest-sha256.txt",data:enc.encode(tman)},...pay].map(f=>({...f,path:nom+"/"+f.path}));
  try{await dl.save({filename:nom+".zip",data:await (await gedPret(),gZipBuild)(items).arrayBuffer()});toast("Paquet d’archives créé : "+L.length+" entrées, empreintes SHA-256 incluses.")}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}

/* ---- Import du classeur Excel ---- */
let pend=[];
const SYN={direction:["direction"],service:["service"],annee:["annee","exercice"],mois:["mois"],type:["type","support","type de support","contenant","type de document"],nb:["nombre","nb","quantite","qte","unites","nombre d unites","nombre de chronos","nb chronos","volume"],cote:["cote","reference","code","code plan","cote plan"],empl:["emplacement","localisation","armoire","rayon","etagere"],mots:["mots cles","mots cle"],obs:["observations","observation","remarques","remarque","commentaire","commentaires","notes"],intitule:["intitule","designation","libelle","titre","nom du document","description","document","contenu","objet"]};
function parseSheets(wb){
  let best=null;
  for(const name of wb.SheetNames){
    const rows=(Array.isArray(wb.Sheets[name])?wb.Sheets[name]:XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:"",raw:true}));
    for(let i=0;i<Math.min(rows.length,25);i++){
      const map={},used=new Set();
      rows[i].forEach((c,j)=>{const n=norm(c);if(!n||used.has(j))return;for(const k in SYN)if(map[k]===undefined&&SYN[k].some(s=>n===s||n.startsWith(s+" "))){map[k]=j;used.add(j);break}});
      if(map.direction!==undefined&&map.service!==undefined&&map.annee!==undefined){
        const rest=rows.slice(i+1),ok=r=>String(r[map.direction]).trim()&&String(r[map.service]).trim(),data=rest.filter(ok),sans=rest.filter(r=>!ok(r)&&r.some(c=>String(c??"").trim())).length;
        if(!best||data.length>best.data.length)best={name,map,data,sans};
        break;
      }
    }
  }
  return best;
}
let skipN=0;
function toEntries(b){
  skipN=0;
  const g=(r,k)=>b.map[k]===undefined?"":String(r[b.map[k]]??"").trim(),agg={};
  for(const r of b.data){
    const tn=norm(g(r,"type")),type=tn.includes("carton")?"Carton":tn.includes("chemise")?"Chemise":"Chrono";
    const o={direction:g(r,"direction"),service:g(r,"service"),annee:parseInt(g(r,"annee"))||0,mois:g(r,"mois"),type,intitule:g(r,"intitule"),nb:Math.max(1,parseInt(g(r,"nb"))||1),cote:g(r,"cote"),empl:g(r,"empl"),mots:g(r,"mots"),obs:g(r,"obs")};
    if(!o.annee||o.annee<1900||o.annee>new Date().getFullYear()+1||!o.direction||!o.service){if(r.some(c=>String(c??"").trim()))skipN++;continue}
    if(!o.intitule)o.intitule=`${type}s${o.mois?" "+o.mois:""} ${o.annee}`;
    const key=[o.direction,o.service,o.annee,o.mois,o.type,o.intitule].join("|");
    if(agg[key])agg[key].nb+=o.nb;else agg[key]={...o,id:hid(key)};
  }
  return Object.values(agg);
}
function openImp(){
  pend=[];
  $("#dlg").innerHTML=`<h2>Importer le classeur Excel</h2>
  <p class="mu">Choisissez le fichier .xlsx. Colonnes reconnues : Direction, Service, Année (obligatoires), puis Mois, Type, Intitulé, Nombre, Cote, Emplacement, Mots-clés, Observations. Les entrées déjà présentes sont ignorées, vous pouvez donc réimporter sans doublons.</p>
  ${lots.length?`<div class="mu">Lots préparés (annexes du rapport DFC) :</div><div class="acts">${[...lots].sort((a,b)=>cmp(a.id,b.id)).map(l=>`<button class="sm" data-a="lot" data-v="${esc(l.id)}">${esc(l.titre)} (${l.items.length})</button>`).join("")}</div><div class="mu" style="margin-top:8px">Ou un fichier Excel :</div>`:""}<input type="file" id="xf" accept=".xlsx,.xlsm,.xls"><p id="imsg" class="mu"></p>
  <div class="acts"><button class="pri" id="go" data-a="doimp" disabled>Importer</button><button data-a="close">Fermer</button></div>`;
  $("#dlg").showModal();
}
function loadLot(id){
  const l=lots.find(x=>x.id===id);if(!l)return;
  const all=l.items.map(i=>({id:i[0],direction:l.direction,service:i[1],annee:i[2],mois:"",type:i[3],intitule:i[4],nb:i[5],cote:"",empl:i[6],mots:i[7],obs:i[8],cat:"",gel:false})),have=new Set(docs.map(d=>d.id));
  pend=all.filter(e=>!have.has(e.id));
  $("#imsg").innerHTML=`Lot « ${esc(l.titre)} » : ${all.length} entrées (${all.reduce((n,e)=>n+e.nb,0)} unités).<br>Déjà présentes : ${all.length-pend.length}. À importer : <b>${pend.length}</b>.`;
  $("#go").disabled=!pend.length;
}
async function readXls(file){
  if(!file)return;const out=$("#imsg");
  if(file.size>5e6){out.textContent="Fichier trop volumineux (5 Mo maximum). N’importez que des fichiers de confiance.";return}
  if(!await libX()){out.textContent="La bibliothèque Excel n’a pas pu se charger. Rechargez la page.";return}
  try{
    const wb=await xlsxSafe(await file.arrayBuffer(),true),b=parseSheets(wb);
    if(!b){pend=[];$("#go").disabled=true;out.innerHTML="Aucune feuille avec les colonnes <b>Direction</b>, <b>Service</b> et <b>Année</b> n’a été trouvée. Feuilles lues : "+esc(wb.SheetNames.join(", "));return}
    const all=toEntries(b),have=new Set(docs.map(d=>d.id));skipN+=b.sans||0;
    pend=all.filter(e=>!have.has(e.id));
    out.innerHTML=`Feuille « ${esc(b.name)} » : ${b.data.length} lignes, soit ${all.length} entrées (${all.reduce((n,e)=>n+e.nb,0)} unités).<br>Déjà présentes : ${all.length-pend.length}. À importer : <b>${pend.length}</b>.${skipN?`<br><span style="color:var(--wa)">Lignes ignorées (année invalide, direction ou service manquant) : <b>${skipN}</b>.</span>`:""}`;
    $("#go").disabled=!pend.length;
  }catch(e){out.textContent="Fichier illisible : "+e.message}
}
async function doImp(){
  $("#go").disabled=true;const out=$("#imsg");
  try{
    for(let i=0;i<pend.length;i+=10){
      await Promise.all(pend.slice(i,i+10).map(({id,...o})=>db.doc("docs/"+id).set({...o,statut:"disponible"})));
      out.textContent=`Import en cours… ${Math.min(pend.length,i+10)} / ${pend.length}`;
    }
    jr("Import Excel",pend.length+accNb(pend.length," entrée(s)"));out.textContent=`Terminé : ${pend.length} entrées importées.`;pend=[];
  }catch(e){out.textContent="Import interrompu : "+(e&&e.message||e)+". Relancez : les entrées déjà écrites seront ignorées.";$("#go").disabled=false}
}
