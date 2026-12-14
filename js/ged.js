/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   GED : gestion électronique des documents – fichier issu du découpage de index.html (4.93). Ne pas modifier sans relancer tests/csp.js. */
/* ---- ancien script intégré n°7 (4/4) ---- */
/* ---- GED : gestion électronique des documents (version en ligne uniquement) ---- */
const G={FAV:new Set(),SR:[],OT:null,seen:false,prevVu:"",drop:null,ready:false,busy:false,act:false,sload:false,view:"docs",esp:[],acc:[],accd:[],res:{},srv:"",dos:null,D:[],F:[],cache:{},q:"",vue:"actif",tri:"nom",typ:"",lim:150,err:"",t:0,an:null,au:"",aq:"",open:{},pend:null,
  R:{dir:"",srv:"",per:"mois",mois:"",tri:"",an:"",d1:"",d2:"",cons:true,act:"",tous:false,data:null,busy:false}};
const gsb=()=>window.GEDSB?window.GEDSB():null;
try{if(sessionStorage.getItem("nita_gedvue")==="echanges"){G.view="echanges";sessionStorage.removeItem("nita_gedvue")}}catch(e){}
const GEXT={pdf:"application/pdf",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",txt:"text/plain",csv:"text/csv",doc:"application/msword",xls:"application/vnd.ms-excel",ppt:"application/vnd.ms-powerpoint",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation"};
const GMAX_TEL=200*1024*1024,GMAX_PC=1024*1024*1024,GBIG=64*1024*1024,GQUOTA=10737418240;   /* 200 Mo sur téléphone, 1 Go sur ordinateur ; au-delà de 64 Mo : envoi en morceaux */
const gMaxF=()=>gTel()?GMAX_TEL:GMAX_PC,GMAX=GMAX_TEL;
const GR={deposant:1,lecteur:2,contributeur:3,responsable:4},GRN=[null,"deposant","lecteur","contributeur","responsable"];
const GNIV={admin:"Administrateur (tous les droits)",archiviste:"Archiviste (tous les espaces)",deposant:"Déposant (voit seulement ses propres dépôts)",lecteur:"Lecture seule",contributeur:"Lecture et dépôt",responsable:"Lecture, dépôt et modification"};
const GROLE={admin:"Administrateur",archiviste:"Archiviste",responsable:"Responsable de service",demandeur:"Demandeur",lecteur:"Lecteur",observateur:"Observateur"};
const GACT={depot:"Dépôt",nouvelle_version:"Nouvelle version",consultation:"Consultation",telechargement:"Téléchargement",verification:"Vérification d’intégrité",corbeille:"Mise à la corbeille",restauration:"Restauration",archivage:"Archivage",desarchivage:"Retrait des archives",gel:"Gel",degel:"Levée du gel",renommage:"Renommage",deplacement:"Déplacement",fiche:"Fiche modifiée",suppression_definitive:"Suppression définitive",chiffrement:"Chiffrement (clé NITA)",capture:"Tentative de capture d’écran",transmission:"Transmission à un collègue",transmission_validee:"Transmission acceptée (chef de service)",transmission_refusee:"Transmission refusée",transmission_retiree:"Accès transmis retiré",transmission_prolongee:"Accès transmis prolongé",transmission_confirmee:"Prise de connaissance confirmée"};
const GCONS=["consultation","telechargement","verification"];
const gext=n=>((String(n).match(/\.([a-z0-9]+)$/i)||[])[1]||"").toLowerCase();
const gkind=f=>{const e=gext(f.nom);return e==="pdf"?"PDF":/^(png|jpe?g|webp)$/.test(e)?"IMG":/^docx?$/.test(e)?"DOC":/^(xlsx?|csv)$/.test(e)?"XLS":/^pptx?$/.test(e)?"PPT":"TXT"};
const gsz=n=>{n=+n||0;return n>=1099511627776?(n/1099511627776).toFixed(2).replace(".",",")+" To":n>=1073741824?(n/1073741824).toFixed(2).replace(".",",")+" Go":n>=1048576?(n/1048576).toFixed(1).replace(".",",")+" Mo":n>=1024?Math.round(n/1024)+" Ko":n+" o"};
const gdt=t=>t?new Date(t).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}):"–";
const gsrv=id=>refSrv.find(s=>s.id===id)||{id,nom:"Service",direction:""};
const gnivU=(uid,id,acc,accd)=>{let r=0;const a=acc.find(x=>x.user_id===uid&&x.service_id===id);if(a)r=GR[a.niveau]||0;const dn=gsrv(id).direction,d=dn&&refDir.find(x=>x.nom===dn);if(d){const b=accd.find(x=>x.user_id===uid&&x.direction_id===d.id);if(b)r=Math.max(r,GR[b.niveau]||0)}return GRN[r]};
const gniv=id=>P.admin?"admin":P.fn==="Archiviste"?"archiviste":gnivU(P.id,id,G.acc,G.accd);
const gW=()=>["admin","archiviste","deposant","contributeur","responsable"].includes(gniv(G.srv)),gM=()=>["admin","archiviste","responsable"].includes(gniv(G.srv)),gA=()=>["admin","archiviste"].includes(gniv(G.srv));
const gLock=f=>(f.statut==="archive"||f.gel)&&!gA();
const gq=async q=>{const {data,error}=await q;if(error)throw new Error(error.message||String(error));return data};
const gAll=async(t,cols,f)=>{const sb=gsb(),a=await f(sb.from(t).select(cols,{count:"exact"})).range(0,999);if(a.error)throw new Error(a.error.message||String(a.error));
  if(a.data.length<1000)return a.data;const tot=a.count==null?Infinity:a.count,pages=[a.data];
  if(tot===Infinity){for(let i=1000;;i+=1000){const p=await gq(f(sb.from(t).select(cols)).range(i,i+999));pages.push(p);if(p.length<1000)break}return pages.flat()}
  const offs=[];for(let o=1000;o<tot;o+=1000)offs.push(o);let k=0;
  const run=async()=>{while(k<offs.length){const j=k++;pages[j+1]=await gq(f(sb.from(t).select(cols)).range(offs[j],offs[j]+999))}};
  await Promise.all(Array.from({length:Math.min(6,offs.length)},run));return pages.flat()};
const gmine=()=>{const on=new Set(G.esp.filter(e=>e.actif).map(e=>e.service_id));return refSrv.filter(s=>on.has(s.id)&&gniv(s.id)).sort((a,b)=>ocmp(a.direction||"",b.direction||"")||ocmp(a.nom,b.nom))};
const gJ=()=>P.admin||P.fn==="Archiviste"||gmine().some(s=>gniv(s.id)==="responsable");
const gpath=id=>{const o=[];let d=G.D.find(x=>x.id===id),n=0;while(d&&n++<30){o.unshift(d);d=G.D.find(x=>x.id===d.parent)}return o};
const gfile=id=>G.F.find(x=>x.id===id)||(G.RC||[]).find(x=>x.id===id)||(G.FV||[]).find(x=>x.id===id)||(G.SR||[]).find(x=>x.id===id)||Object.values(G.cache).reduce((r,c)=>r||(c.F||[]).find(x=>x.id===id),null);
const gfin=f=>{const c=cal(f.cat);return c&&c[2]&&f.annee?f.annee+c[2]:null};
/* dépôt d'origine et dernière modification d'un document (toutes versions confondues) */
const ginfo=(f,L)=>{const v1=(L||G.F).find(x=>x.lignee===f.lignee&&x.version===1)||f,c=[];if(f.version>1)c.push({t:f.cree_le,nom:f.cree_nom,a:"nouvelle_version"});if(f.modifie_le)c.push({t:f.modifie_le,nom:f.modifie_nom||"",a:"fiche"});c.sort((a,b)=>a.t<b.t?1:-1);return {dep:{t:v1.cree_le,nom:v1.cree_nom},mod:c[0]||null}};
async function gsha(buf){try{if(!crypto.subtle)return "";return [...new Uint8Array(await crypto.subtle.digest("SHA-256",buf))].map(b=>b.toString(16).padStart(2,"0")).join("")}catch(e){return ""}}
const guid=()=>crypto.randomUUID?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g,()=>(Math.random()*16|0).toString(16));
async function gedBoot(){
  const sb=gsb(),[e,a,ad,rs,fv]=await Promise.all([gq(sb.from("ged_espaces").select("*")),gq(sb.from("ged_acces").select("*")),gq(sb.from("ged_acces_dir").select("*")),gq(sb.rpc("ged_resume")),sb.from("ged_favoris").select("lignee").then(r=>r.data||[],()=>[])]);
  G.FAV=new Set((fv||[]).map(x=>x.lignee));
  G.esp=e||[];G.acc=a||[];G.accd=ad||[];G.res={};(rs||[]).forEach(r=>{G.res[r.service_id]=r});
}
async function gedSrvLoad(id){
  const [D,F,AV]=await Promise.all([gAll("ged_dossiers","*",q=>q.eq("service_id",id).order("nom").order("id")),gAll("ged_fichiers",GCOLS,q=>q.eq("service_id",id).order("cree_le",{ascending:false}).order("id")),
    gsb().from("ged_antivirus").select("fichier_id,verdict,moteurs,signature").in("verdict",["suspect","malveillant"]).then(r=>r.data||[],()=>[])]);
  G.AV=G.AV||{};(AV||[]).forEach(x=>{G.AV[x.fichier_id]=x});
  G.cache[id]={D,F,t:Date.now()};
}
/* 4.89 : verdict de l'antivirus (VirusTotal, par empreinte) */
const gAvBloque=f=>!!(f&&G.AV&&G.AV[f.id]&&G.AV[f.id].verdict==="malveillant");
const gAvB=f=>{const a=f&&G.AV&&G.AV[f.id];return !a?"":a.verdict==="malveillant"?`<span class="b er" title="${a.signature?"Logiciel malveillant connu : "+esc(a.signature):"Signalé dangereux par "+esc(String(a.moteurs||"?"))+" antivirus"} : ouverture et téléchargement bloqués">Bloqué : virus détecté</span>`:'<span class="b wa" title="Signalé suspect par l’antivirus : vérifiez son origine avant de l’ouvrir">Suspect (antivirus)</span>'};
const gUse=()=>{try{if(G.srv)localStorage.setItem(GSRV_K,G.srv)}catch(e){}const c=G.cache[G.srv];G.D=c?c.D:[];G.F=c?c.F:[];if(G.dos&&!G.D.some(d=>d.id===G.dos))G.dos=null};
/* ouverture en un seul échange : espaces, droits, résumé, favoris, état de l'index et contenu du dernier espace utilisé */
const GSRV_K="nita_ged_srv",gSrvMem=()=>{try{return localStorage.getItem(GSRV_K)||""}catch(e){return ""}};
async function gedDemarrage(){
  const {data:d,error}=await gsb().rpc("ged_demarrage",{p_srv:G.srv||gSrvMem()});if(error||!d||!Array.isArray(d.esp))throw new Error("démarrage groupé indisponible");
  G.FAV=new Set(d.fav||[]);G.esp=d.esp||[];G.acc=d.acc||[];G.accd=d.accd||[];G.res={};(d.res||[]).forEach(r=>{G.res[r.service_id]=r});
  try{if(d.ix&&typeof IX!=="undefined"){IX.etat=d.ix;IX.t=Date.now()}}catch(e){}
  return d}
async function gedLoad(){
  if(!gsb()||G.busy)return;G.busy=true;G.err="";
  try{let d=null;try{d=await gedDemarrage()}catch(e){await gedBoot()}
    const m=gmine();if(!G.srv&&m.some(s=>s.id===gSrvMem()))G.srv=gSrvMem();if(!m.some(s=>s.id===G.srv)){G.srv=m[0]?m[0].id:"";G.dos=null}
    if(G.srv){if(d&&d.srv===G.srv&&(d.F||[]).length<5001)G.cache[G.srv]={D:d.D||[],F:d.F||[],t:Date.now()};else await gedSrvLoad(G.srv)}gUse()}
  catch(e){G.err=e.message||String(e)}
  G.busy=false;G.ready=true;G.t=Date.now();if(tab==="ged")render();
}
/* 5.07 : après une action, la page est redessinée tout de suite avec la modification déjà appliquée sur place ;
   l'espace est relu en arrière-plan et redessiné seulement s'il a changé et si l'utilisateur n'est pas en train de saisir */
const gSig=c=>c?c.F.map(f=>f.id+f.statut+(f.gel?1:0)+(f.modifie_le||"")+f.nom+(f.dossier||"")+f.courant).join()+"|"+c.D.map(d=>d.id+d.nom+(d.parent||"")).join():"";
function gRemplace(row){if(!row||!row.id)return;const m=a=>{if(!a)return;const i=a.findIndex(x=>x.id===row.id);if(i>=0)a[i]=Object.assign({},a[i],row)};Object.values(G.cache).forEach(c=>m(c.F));m(G.RC);m(G.FV);m(G.SR)}
/* 5.09 : glissement de la liste à l'entrée (vers la gauche) ou à la sortie (vers la droite) d'un dossier */
function gGlisse(sens){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;["glist","gcont"].forEach(i=>{const e=document.getElementById(i);if(!e)return;e.classList.remove("gsl-f","gsl-b");void e.offsetWidth;e.classList.add("gsl-"+sens)})}catch(e){}}
function gRedessin(){if(tab!=="ged")return;const y=window.scrollY;render();if(Math.abs(window.scrollY-y)>2)window.scrollTo(0,y)}
let gFondT=null;
function gAfterFond(){clearTimeout(gFondT);gFondT=setTimeout(async()=>{const id=G.srv,av=gSig(G.cache[id]);try{const [,rs]=await Promise.all([gedSrvLoad(id),gq(gsb().rpc("ged_resume"))]);G.res={};(rs||[]).forEach(r=>{G.res[r.service_id]=r})}catch(e){return}
  G.R.data=null;if(G.srv!==id)return;const libre=()=>!$("#dlg").open&&!/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName||"");gUse();
  if(gSig(G.cache[id])!==av){if(libre())gRedessin();else if($("#dlg").open)$("#dlg").addEventListener("close",()=>setTimeout(()=>{if(G.srv===id&&!$("#dlg").open)gRedessin()},50),{once:true})}},350)}
async function gAfterVite(){gUse();G.R.data=null;gRedessin();gAfterFond()}
async function gAfter(){const sb=gsb();try{const [,rs]=await Promise.all([gedSrvLoad(G.srv),gq(sb.rpc("ged_resume"))]);G.res={};(rs||[]).forEach(r=>{G.res[r.service_id]=r})}catch(e){toast("Actualisation impossible : "+(e.message||e))}gUse();G.R.data=null;if(tab==="ged")render()}
function gedCard(f,showPath){
  const k=gkind(f),tr=f.statut==="corbeille",fn=gfin(f),p=showPath?gpath(f.dossier).map(d=>d.nom).join(" › "):"",i=ginfo(f);
  return `<div class="card gfile"><span class="gk gk-${k}">${k}</span><div class="gmain"><div><b>${esc(f.nom)}</b>${f.ancien_format?' <span class="b wa" title="Ancien format Office : n’activez jamais les macros à l’ouverture">Ancien format</span>':""} ${f.version>1?`<span class="b">v${f.version}</span>`:""}${f.confidentiel?'<span class="b er">Confidentiel</span>':""}${gAvB(f)}${f.statut==="archive"?'<span class="b ok">Archive</span>':""}${f.gel?'<span class="b wa">Gelé</span>':""}</div>
  <div class="mu">Déposé le ${gdt(i.dep.t)}${i.dep.nom?" par <b>"+esc(i.dep.nom)+"</b>":""}</div>
  <div class="mu">${i.mod?"Dernière modification le "+gdt(i.mod.t)+(i.mod.nom?" par <b>"+esc(i.mod.nom)+"</b>":"")+(i.mod.a==="nouvelle_version"?" (nouvelle version)":""):"Aucune modification depuis le dépôt"}</div>
  <div class="mu">${gsz(f.taille)}${f.annee?" · "+f.annee:""}${f.cat?" · "+esc(f.cat)+(fn?" (fin "+fn+")":""):""}${p?" · "+esc(p):""}${f.description?" · "+esc(f.description):""}</div></div>
  <div class="acts">${tr?`${gM()?`<button class="sm pri" data-g="restore" data-id="${esc(f.id)}">Restaurer</button>`:""}${P.admin?`<button class="sm" data-g="purge" data-id="${esc(f.id)}">Supprimer définitivement</button>`:""}`:`<button class="sm pri" data-g="open" data-id="${esc(f.id)}">Ouvrir</button><button class="sm" data-g="dl" data-id="${esc(f.id)}">Télécharger</button>${k==="PDF"?"":`<button class="sm" data-g="pdf" data-id="${esc(f.id)}">PDF</button>`}<button class="sm" data-g="det" data-id="${esc(f.id)}">Détails</button>${gTrBtn(f,true)}${gStar(f)}`}</div></div>`;
}
function gedList(){
  const ws=norm(G.q).split(" ").filter(Boolean),tr=G.vue==="corbeille";
  let fs=G.F.filter(f=>tr?f.statut==="corbeille":(f.courant&&f.statut!=="corbeille"));
  if(G.typ)fs=fs.filter(f=>gkind(f)===G.typ);
  if(ws.length)fs=fs.filter(f=>{const k=norm([f.nom,f.description,f.cat,f.cree_nom,f.modifie_nom||"",f.annee||""].join(" "));return ws.every(w=>k.includes(w))});
  else if(!tr&&!G.typ)fs=fs.filter(f=>(f.dossier||null)===G.dos);
  const lm=f=>{const i=ginfo(f);return (i.mod||i.dep).t||""};
  fs.sort(G.tri==="date"?(a,b)=>lm(a)<lm(b)?1:-1:G.tri==="taille"?(a,b)=>b.taille-a.taille:(a,b)=>NCOL.compare(a.nom,b.nom));
  const flat=ws.length||tr||G.typ,ds=flat?[]:G.D.filter(d=>(d.parent||null)===G.dos).sort((a,b)=>NCOL.compare(a.nom,b.nom));
  const cnt=id=>G.F.filter(f=>f.dossier===id&&f.courant&&f.statut!=="corbeille").length+G.D.filter(d=>d.parent===id).length;
  let h="";
  if(ws.length||G.typ)h+=`<div class="mu" style="margin:4px 0"><b>${fs.length}</b> document(s) trouvé(s) dans tout l’espace</div>`;
  if(tr)h+=`<div class="mu" style="margin:4px 0">Corbeille : ${fs.length} document(s). Un document reste ici jusqu’à sa restauration ou sa suppression définitive par l’administrateur.</div>`;
  if(ds.length)h+=`<div class="gfolds">${ds.map(d=>`<button class="gfold" data-g="dos" data-id="${esc(d.id)}"><span class="gfi" aria-hidden="true"></span><span><b>${esc(d.nom)}</b><br><span class="mu">${cnt(d.id)} élément(s)</span></span></button>`).join("")}</div>`;
  h+=fs.slice(0,G.lim).map(f=>gedCard(f,!!flat)).join("");
  if(fs.length>G.lim)h+=`<div class="row"><button data-g="more">Afficher la suite (${fs.length-G.lim} autres)</button></div>`;
  if(!ds.length&&!fs.length)h+=`<div class="card gempty"><b>${ws.length||G.typ?"Aucun document ne correspond.":tr?"La corbeille est vide.":"Ce dossier est vide."}</b>${!flat&&gW()?`<div class="mu">Touchez « + Déposer des fichiers », ou glissez ici des fichiers ou un dossier entier.${gniv(G.srv)==="deposant"?" Vous ne voyez dans cet espace que vos propres dépôts.":""}</div>`:""}</div>`;
  return h;
}
function gedDocs(){
  const mine=gmine();
  /* 5.23 : état vide illustré, comme dans les autres pages */
  if(!mine.length)return typeof empty==="function"?empty("ged","Aucun espace ne vous est encore ouvert.","Demandez à l’administrateur de vous donner un accès à l’espace de votre service."):`<div class="card"><b>Aucun espace ne vous est encore ouvert.</b><div class="mu">Demandez à l’administrateur de vous donner un accès à l’espace de votre service.</div></div>`;
  const dn=s=>s.direction||"Sans direction",dirs=[...new Set(mine.map(dn))].sort(ocmp),cs=gsrv(G.srv),nd=id=>+(G.res[id]||{}).docs||0,tot=Object.values(G.res).reduce((n,r)=>n+(+r.octets||0),0);
  const nav=`<aside class="gnav"><div class="gnt">Directions et services</div>${dirs.map(d=>{const ss=mine.filter(s=>dn(s)===d);return `<details data-gd="${esc(d)}" ${d===dn(cs)||G.open[d]?"open":""}><summary><span>${esc(d)}</span><span class="gct">${ss.reduce((k,s)=>k+nd(s.id),0)}</span></summary>${ss.map(s=>`<button class="gsv ${s.id===G.srv?"on":""}" data-g="srv" data-id="${esc(s.id)}"><span>${esc(s.nom)}</span><span class="gct">${nd(s.id)}</span></button>`).join("")}</details>`}).join("")}
  ${ixHTML()}<div class="gquota"><div class="mu">Espace utilisé</div><b>${gsz(tot)}</b> <span class="mu">· ${Object.values(G.res).reduce((n,r)=>n+(+r.docs||0),0).toLocaleString("fr-FR")} document(s)</span></div></aside>`;
  const sel=`<select id="gsel" class="gsel" aria-label="Choisir un espace">${dirs.map(d=>`<optgroup label="${esc(d)}">${mine.filter(s=>dn(s)===d).map(s=>`<option value="${esc(s.id)}" ${s.id===G.srv?"selected":""}>${esc(s.nom)} (${nd(s.id)})</option>`).join("")}</optgroup>`).join("")}</select>`;
  if(G.sload)return `<div class="gwrap">${nav}<div class="gcol">${sel}<div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div></div></div>`;
  const cur=G.F.filter(f=>f.courant&&f.statut!=="corbeille"),sz=G.F.reduce((n,f)=>n+(+f.taille||0),0),nt=G.F.filter(f=>f.statut==="corbeille").length,bc=gpath(G.dos);
  return `<div class="gwrap">${nav}<div class="gcol">${sel}
  <div class="gtitle"><div><h3 style="margin:0">${esc(cs.nom)}</h3><div class="mu">${esc(cs.direction||"")} · Votre accès : <b>${esc(GNIV[gniv(G.srv)]||"")}</b></div></div>
  <div class="acts" style="margin:0">${gW()&&G.vue!=="corbeille"?`<button class="pri" data-g="depot">+ Déposer des fichiers</button>${"webkitdirectory" in HTMLInputElement.prototype?'<button data-g="depotdir">+ Déposer un dossier entier</button>':""}<button data-g="newdos">+ Nouveau dossier</button>${syOK()?'<button data-g="sydir">Dossier synchronisé…</button>':""}`:""}</div></div>
  ${syHTML()}
  <div class="kpis"><div class="kpi"><b>${cur.length}</b><span class="mu">Documents</span></div><div class="kpi"><b>${G.D.length}</b><span class="mu">Dossiers</span></div><div class="kpi"><b>${cur.filter(f=>f.statut==="archive").length}</b><span class="mu">Archivés</span></div><div class="kpi"><b style="font-size:20px">${gsz(sz)}</b><span class="mu">Volume de l’espace</span></div></div>
  <div class="row"><input id="gq" type="search" placeholder="Rechercher (nom, description, catégorie, personne…)" value="${esc(G.q)}">
  <select id="gtyp" aria-label="Type de fichier" style="max-width:170px"><option value="">Tous les types</option>${[["PDF","PDF"],["IMG","Images"],["DOC","Word"],["XLS","Excel et CSV"],["PPT","PowerPoint"],["TXT","Texte"]].map(o=>`<option value="${esc(o[0])}" ${G.typ===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select>
  <select id="gtri" aria-label="Tri" style="max-width:190px">${[["nom","Tri : nom"],["date","Tri : plus récents"],["taille","Tri : plus volumineux"]].map(o=>`<option value="${esc(o[0])}" ${G.tri===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select></div>
  <div class="gbc">${G.vue==="corbeille"?'<b>Corbeille</b>':`<button class="glink" data-g="dos" data-id="">${esc(cs.nom)}</button>${bc.map(d=>` › <button class="glink" data-g="dos" data-id="${esc(d.id)}">${esc(d.nom)}</button>`).join("")}${G.dos&&gM()?` <button class="sm" data-g="rendos">Renommer</button><button class="sm" data-g="deldos">Supprimer le dossier</button>`:""}${G.dos&&!P.obs&&gniv(G.srv)&&G.vue!=="corbeille"?` <button class="sm gtr-b" data-g="xtrdos" data-id="${esc(G.dos)}" title="Transmettre tout ce dossier (sous-dossiers compris) à un ou plusieurs collègues">${gTrIco.send}<span>Transmettre le dossier</span></button>`:""}`}
  <span style="flex:1"></span>${G.vue!=="corbeille"&&G.F.some(f=>f.courant&&f.statut!=="corbeille")?'<button class="sm" data-g="zip">Tout télécharger (ZIP)</button>':""}${gM()?`<button class="sm" data-g="vue">${G.vue==="corbeille"?"← Retour aux documents":"Corbeille ("+nt+")"}</button>`:""}<button class="sm" data-g="refresh">Actualiser</button></div>
  <div id="glist" class="${gW()?"gdrop":""}">${gedList()}</div><div id="gcont">${gContHTML()}</div><div id="gother">${gOtherHTML()}</div></div></div>`;
}
function gedView(){
  if(!gsb())return '<div class="card"><b>GED</b><div class="mu">La GED est disponible dans la version en ligne de l’application.</div></div>';
  if(!G.ready){gedLoad();return '<div class="sk" style="height:52px;margin-bottom:12px"></div><div class="kpis"><div class="sk" style="height:84px"></div><div class="sk" style="height:84px"></div><div class="sk" style="height:84px"></div><div class="sk" style="height:84px"></div></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div>'}
  if(Date.now()-G.t>180000&&!G.busy){G.t=Date.now();gedBoot().then(()=>{if(tab==="ged"&&G.view==="docs"&&!$("#dlg").open&&document.activeElement.id!=="gq")render()},()=>{})}
  gR2Pre();gPdfPrechauffe();if(!G.seen){G.seen=true;G.prevVu=gVu();gVuSet();window.GNEW=0;const nb=document.querySelector('nav button[data-v="ged"]');if(nb&&window.navH){nb.innerHTML=navH(nb,0);nb._h=nb.innerHTML}}
  if(G.view==="acces"&&!P.admin)G.view="docs";if(G.view==="journal"&&!gJ())G.view="docs";
  const tb=(v,l)=>`<button class="gtab ${G.view===v?"on":""}" data-g="view" data-id="${esc(v)}">${l}</button>`;
  /* 5.23 : même bandeau que les autres pages (Inventaire, Prêts…) */
  /* 5.25 : flèche de repli de la barre des espaces (ordinateur) */
  const gnc=document.documentElement.classList.contains("gncol"),gnl=gnc?"Afficher les espaces":"Replier les espaces";
  const gnb=G.view==="docs"?`<button type="button" class="gnavtgl" aria-expanded="${gnc?"false":"true"}" aria-label="${gnl}" title="${gnl}"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span class="gnavtl">Espaces</span></button>`:"";
  const head=(typeof phd==="function"&&PH.ged?phd("ged"):`<h2 class="ptit">GED</h2>`)+`<div class="ghd"><div class="gtabs">${tb("docs","Documents")}${tb("recent","Récents")}${gJ()?tb("journal","Journal et rapports"):""}${tb("echanges","Échanges"+(gTrNb()?`<span class="gx-n">${gTrNb()}</span>`:""))}${P.admin?tb("acces","Gestion des accès"):""}</div>${gnb}</div>`;if(!GT.L&&G.view!=="echanges")gTrLoad();
  if(G.err)return head+`<div class="card late"><b>La GED n’a pas pu être chargée.</b><div class="mu">${esc(G.err)}</div><div class="acts"><button class="sm pri" data-g="refresh">Réessayer</button></div></div>`;
  return head+(G.view==="echanges"?gTrView():G.view==="acces"?gedAccView():G.view==="journal"?gedJrnView():G.view==="recent"?gedRecView():gedDocs());
}

/* ---- Épinglés (favoris personnels), nouveautés depuis la dernière visite, recherche dans tous les espaces ---- */
const GCOLS="id,service_id,dossier,nom,mime,taille,sha256,chemin,version,lignee,courant,description,annee,cat,confidentiel,statut,gel,cree_par,cree_nom,cree_le,modifie_le,modifie_nom,stockage,ancien_format,sha_verifie";
const gStar=f=>{const on=G.FAV.has(f.lignee);return `<button class="sm gstar ${on?"on":""}" data-g="fav" data-id="${esc(f.id)}" aria-pressed="${on}" title="${on?"Retirer des épinglés":"Épingler ce document"}">${on?"★ Épinglé":"☆ Épingler"}</button>`};
async function gedFav(id){
  const f=gfile(id);if(!f)return;const sb=gsb(),on=G.FAV.has(f.lignee);
  if(on){await gq(sb.from("ged_favoris").delete().eq("lignee",f.lignee));G.FAV.delete(f.lignee);toast("Retiré des épinglés.")}
  else{await gq(sb.from("ged_favoris").insert({lignee:f.lignee}));G.FAV.add(f.lignee);toast("Épinglé : retrouvez-le dans l’onglet Récents.")}
  G.FV=null;const y=window.scrollY;render();window.scrollTo(0,y);
}
const gVuK=()=>"ged_vu_"+(P.id||"");
const gVu=()=>{try{return localStorage.getItem(gVuK())||""}catch(e){return ""}};
const gVuSet=()=>{try{localStorage.setItem(gVuK(),new Date().toISOString())}catch(e){}};
async function gedNews(){
  const sb=gsb();if(!sb||!P.id||G.seen)return;
  const since=gVu()||new Date(Date.now()-7*864e5).toISOString();
  try{const r=await gq(sb.from("ged_fichiers").select("id").eq("courant",true).neq("statut","corbeille").neq("cree_par",P.id).gt("cree_le",since).limit(99));
    if(G.seen)return;window.GNEW=r.length;const nb=document.querySelector('nav button[data-v="ged"]');if(nb&&window.navH){nb.innerHTML=navH(nb,r.length);nb._h=nb.innerHTML}}catch(e){}
}
const gClean=t=>String(t||"").replace(/[,()*%\\:"'.]+/g," ").trim();
async function gSearchAll(text){
  const sb=gsb(),ws=gClean(text).split(/\s+/).filter(w=>w.length>=2);if(!sb||!ws.length)return [];
  const w=ws.sort((a,b)=>b.length-a.length)[0];
  const r=await gq(sb.from("ged_fichiers").select(GCOLS).eq("courant",true).neq("statut","corbeille").or("nom.ilike.%"+w+"%,description.ilike.%"+w+"%").order("cree_le",{ascending:false}).limit(60));
  const nw=norm(text).split(" ").filter(Boolean),out=r.filter(f=>{const k=norm([f.nom,f.description,f.cat,f.annee,f.cree_nom].join(" "));return nw.every(x=>k.includes(x))}).slice(0,25);
  const m=new Map((G.SR||[]).map(x=>[x.id,x]));out.forEach(x=>m.set(x.id,x));G.SR=[...m.values()].slice(-300);return out;
}
async function gedOther(){
  const qv=G.q.trim();if(qv.length<2){G.OT=null;const e=$("#gother");if(e)e.innerHTML="";return}
  try{const r=await gSearchAll(qv);if(G.q.trim()!==qv)return;G.OT={q:qv,L:r.filter(f=>f.service_id!==G.srv)}}catch(e){G.OT={q:qv,L:[],err:e.message||String(e)}}
  const e=$("#gother");if(e)e.innerHTML=gOtherHTML();
}
function gOtherHTML(){
  const o=G.OT;if(!o||o.q!==G.q.trim())return "";
  if(o.err)return `<p class="mu">Recherche dans les autres espaces impossible : ${esc(o.err)}</p>`;
  if(!o.L.length)return `<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun résultat pour « ${esc(o.q)} » dans les autres espaces.</div></div></div>`;
  return `<h3>Dans les autres espaces (${o.L.length})</h3>`+o.L.map(gMini).join("");
}
function gMini(f){const k=gkind(f),s=gsrv(f.service_id),nv=f.modifie_le&&f.modifie_le>f.cree_le,nouv=G.prevVu&&f.cree_le>G.prevVu&&f.cree_par!==P.id;
  return `<div class="card gfile"><span class="gk gk-${k}">${k}</span><div class="gmain"><div><b>${esc(f.nom)}</b>${f.ancien_format?' <span class="b wa" title="Ancien format Office : n’activez jamais les macros à l’ouverture">Ancien format</span>':""} ${nouv?'<span class="b ok">Nouveau</span>':""}${f.version>1?`<span class="b">v${f.version}</span>`:""}${f.confidentiel?'<span class="b er">Confidentiel</span>':""}${gAvB(f)}</div>
  <div class="mu">${esc(s.nom)}${s.direction?" · "+esc(s.direction):""}</div>
  <div class="mu">${nv?"Modifié le "+gdt(f.modifie_le)+(f.modifie_nom?" par <b>"+esc(f.modifie_nom)+"</b>":""):(f.version>1?"Nouvelle version":"Déposé")+" le "+gdt(f.cree_le)+(f.cree_nom?" par <b>"+esc(f.cree_nom)+"</b>":"")} · ${gsz(f.taille)}</div></div>
  <div class="acts"><button class="sm pri" data-g="open" data-id="${esc(f.id)}">Ouvrir</button><button class="sm" data-g="dl" data-id="${esc(f.id)}">Télécharger</button><button class="sm" data-g="goto" data-id="${esc(f.id)}">Voir le dossier</button>${gTrBtn(f,true)}${gStar(f)}</div></div>`}
/* ===== Recherche dans le contenu des documents (texte des PDF, Word, Excel ; lecture des scans par reconnaissance de caractères) ===== */
const OCRF={lib:["https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js","sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM"],
  worker:["https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js","sha384-iUyp1FxLBc4DYaSwxT1/G6elMdSh3vvQffNSmMiySoXDpk2XfS9ZcM4RjPSiqiw3"],
  simd:["https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/tesseract-core-simd-lstm.wasm.js","sha384-1PHRxr8cs/w6IDh6HZYHEHS+Li9cfjahWYKnioD1xvjs7wZD20qpwhD2+ZvhDmHU"],
  base:["https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/tesseract-core-lstm.wasm.js","sha384-ljppwjVnA7rpAU/v9enQiR6pXDStaEAYw9I+7ddiEynJcmDNnjHCmcvizBeO3cSA"],
  fra:["https://cdn.jsdelivr.net/npm/@tesseract.js-data/fra@1.0.0/4.0.0_best_int/fra.traineddata.gz","sha384-17mFcIab6O9tDbGEStxwnT8sNuUpPvMJ4a3PAfC3QNRobMzxAsQECc4h+tHWGcFK"]};
let _ocr=null;
const simdOK=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch(e){return false}};
/* le module de lecture (≈ 5 Mo, une seule fois) est vérifié par empreinte puis exécuté dans un processus séparé */
function ocrGet(){if(_ocr)return _ocr;_ocr=(async()=>{
  if(typeof WebAssembly==="undefined")throw new Error("ce navigateur ne permet pas la lecture des scans");
  if(!window.Tesseract&&!await _lib(OCRF.lib[0],OCRF.lib[1]))throw new Error("module de lecture des scans indisponible : vérifiez la connexion");
  const get=async x=>{const r=await fetch(x[0],{integrity:x[1],mode:"cors",credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("module de lecture indisponible ("+r.status+")");return r};
  const [w,c,d]=await Promise.all([get(OCRF.worker),get(simdOK()?OCRF.simd:OCRF.base),get(OCRF.fra)]);
  const wu=URL.createObjectURL(new Blob([await w.text()],{type:"text/javascript"})),cu=URL.createObjectURL(new Blob([await c.text()],{type:"text/javascript"}))+"#core.js";
  await d.arrayBuffer();                                   // données vérifiées par empreinte ; le processus de lecture les relit depuis le cache du navigateur
  return await Tesseract.createWorker("fra",1,{workerPath:wu,corePath:cu,langPath:OCRF.fra[0].replace(/\/fra\.traineddata\.gz$/,""),workerBlobURL:false,cacheMethod:"none"});
})();_ocr.catch(()=>{_ocr=null});return _ocr}
const ixPropre=t=>String(t||"").replace(/\u0000/g,"").replace(/[ \t\f\v]+/g," ").replace(/\s*\n\s*/g,"\n").trim().slice(0,60000);
const ixXml=x=>String(x||"").replace(/<\/w:p>|<\/a:p>|<w:br\/>|<w:tab\/>/g,"\n").replace(/<[^>]+>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&");
const ixPages=t=>{t=ixPropre(t);const o=[];for(let i=0;i<t.length&&o.length<400;i+=50000)o.push(t.slice(i,i+50000));return o};
const IX={run:false,stop:false,msg:"",etat:null,t:0,err:0};
async function ixEtat(force){if(!gsb()||(!force&&Date.now()-IX.t<30000))return IX.etat;IX.t=Date.now();try{const {data}=await gsb().rpc("ged_index_etat");IX.etat=data}catch(e){}return IX.etat}
async function ixSave(f,rows,maj){const sb=gsb();
  if(rows.length){const r=await sb.from("ged_textes").upsert(rows,{onConflict:"fichier_id,page"});if(r.error)throw new Error(r.error.message)}
  const r2=await sb.from("ged_index").upsert({fichier_id:f.id,...maj,maj_le:new Date().toISOString()},{onConflict:"fichier_id"});if(r2.error)throw new Error(r2.error.message)}
async function ixOcrImage(src){const w=await ocrGet();const {data}=await w.recognize(src);return data&&data.text||""}
/* un fichier : texte de chaque page ; reprise à la dernière page enregistrée */
async function ixFichier(f,deja){
  const k=gkind(f),say=t=>{IX.msg=f.nom+" — "+t;ixPaint()};
  if(k==="PDF"){
    const L=await gPdfLib();let doc;
    if(f.stockage==="r2"){const d=await gR2("lien",{chemin:f.chemin,lecture:true,usage:"index"});doc=await gRangeDoc(L,f,d.url,null,"index",d.entetes)}
    else doc=await L.getDocument({data:new Uint8Array(await (await gblob(f,null,null,"index")).arrayBuffer()),worker:gPdfWk(L),isEvalSupported:false,enableXfa:false,standardFontDataUrl:PJ+"standard_fonts/",cMapUrl:PJ+"cmaps/",cMapPacked:true,wasmUrl:PJ+"wasm/",iccUrl:PJ+"iccs/"}).promise;
    try{const N=doc.numPages;let meth=(deja&&deja.methode)||"texte",lot=[],plein=!!(deja&&deja.etat==="en_cours"&&deja.pages_faites>0);
      await ixSave(f,[],{pages_total:N,pages_faites:(deja&&deja.pages_faites)||0,etat:"en_cours",methode:meth});
      for(let p=((deja&&deja.pages_faites)||0)+1;p<=N;p++){
        if(IX.stop)break;say(`page ${p} / ${N}`+(meth==="ocr"?" (lecture du scan)":""));
        const pg=await doc.getPage(p);let t="";
        try{const tc=await pg.getTextContent();t=tc.items.map(i=>(i.str||"")+(i.hasEOL?"\n":" ")).join("")}catch(e){}
        if(t.replace(/\s/g,"").length<25){                  // page scannée : rendu de l'image puis lecture
          const v0=pg.getViewport({scale:1}),sc=Math.min(3,Math.max(1,2200/Math.max(v0.width,v0.height))),v=pg.getViewport({scale:sc}),c=document.createElement("canvas");
          c.width=Math.floor(v.width);c.height=Math.floor(v.height);await pg.render({canvasContext:c.getContext("2d",{alpha:false}),viewport:v}).promise;
          t=await ixOcrImage(c);c.width=c.height=0;meth="ocr"}
        pg.cleanup();t=ixPropre(t);if(t){lot.push({fichier_id:f.id,page:p,texte:t});plein=true}
        if(lot.length>=5||p===N){await ixSave(f,lot,{pages_faites:p,methode:meth});lot=[]}
        else if(p%5===0)await ixSave(f,[],{pages_faites:p,methode:meth});
        await new Promise(z=>setTimeout(z,0));
      }
      if(!IX.stop)await ixSave(f,[],{pages_total:N,pages_faites:N,etat:plein?"fini":"vide",methode:meth});
    }finally{try{doc.destroy()}catch(e){}}
    return;
  }
  say("lecture du contenu");
  let pages=[],meth="texte";
  if(k==="IMG"){pages=[await ixOcrImage(await createImageBitmap(await gblob(f,null,null,"index")))];meth="ocr"}
  else{const b=await gblob(f,null,null,"index"),buf=await b.arrayBuffer(),e=gext(f.nom);
    if(e==="docx"){const z=await gUnzip(buf,n=>n==="word/document.xml");pages=ixPages(ixXml(z["word/document.xml"]))}
    else if(e==="pptx"){const z=await gUnzip(buf,n=>/^ppt\/slides\/slide\d+\.xml$/.test(n));pages=Object.keys(z).sort((a,b)=>parseInt(a.replace(/\D/g,""))-parseInt(b.replace(/\D/g,""))).map(n=>ixXml(z[n]))}
    else if(e==="xlsx"||e==="xls"){const o=await xlsxSafe(buf);pages=ixPages(o.SheetNames.map(n=>n+"\n"+o.Sheets[n].map(r=>r.join(" ")).join("\n")).join("\n\n"))}
    else if(["txt","csv","md","json","xml","html","htm"].includes(e)){pages=ixPages(new TextDecoder().decode(buf).replace(/<[^>]+>/g," "))}
  }
  const rows=pages.map((t,i)=>({fichier_id:f.id,page:i+1,texte:ixPropre(t)})).filter(r=>r.texte);
  await ixSave(f,rows,{pages_total:pages.length,pages_faites:pages.length,etat:rows.length?"fini":"vide",methode:meth});
}
/* file d'attente : tous les documents visibles non encore indexés, les plus petits d'abord */
async function ixLancer(auto){
  if(IX.run||!gsb())return;IX.run=true;IX.stop=false;IX.err=0;IX.msg="Recherche des documents à indexer…";ixPaint();
  try{const sb=gsb();
    const fs=await gAll("ged_fichiers","id,service_id,nom,mime,taille,chemin,stockage,courant,statut",q=>q.eq("courant",true).neq("statut","corbeille"));
    const ix=await gAll("ged_index","fichier_id,etat,pages_faites,pages_total,methode",q=>q);const m=new Map(ix.map(x=>[x.fichier_id,x]));
    const todo=fs.filter(f=>{const x=m.get(f.id);return (!x||x.etat==="en_cours"||(!auto&&x.etat==="erreur"))&&["PDF","IMG","DOC","XLS","PPT","TXT"].includes(gkind(f))&&["admin","archiviste","responsable","contributeur","deposant"].includes(gniv(f.service_id))})
      .sort((a,b)=>(+a.taille||0)-(+b.taille||0));
    for(let i=0;i<todo.length&&!IX.stop;i++){const f=todo[i];IX.msg=`${i+1} / ${todo.length} · ${f.nom}`;ixPaint();
      try{await ixFichier(f,m.get(f.id))}catch(e){IX.err++;try{await ixSave(f,[],{etat:"erreur",erreur:String(e.message||e).slice(0,300)})}catch(x){}}}
    IX.msg=IX.stop?"Indexation mise en pause : elle reprendra où elle s’est arrêtée.":todo.length?"Indexation terminée"+(IX.err?" ("+IX.err+" document(s) en erreur)":"")+".":"Tous les documents sont déjà indexés.";
  }catch(e){IX.msg="Indexation impossible : "+(e.message||e)}
  IX.run=false;await ixEtat(true);ixPaint()}
function ixHTML(){
  if(!P.admin&&!P.arch)return "";
  const e=IX.etat;if(!e&&!IX.t)ixEtat().then(()=>ixPaint());
  return `<div class="gquota" id="gix"><div class="mu">Recherche dans le contenu</div>${e?`<b>${(+e.finis).toLocaleString("fr-FR")} / ${(+e.fichiers).toLocaleString("fr-FR")}</b> <span class="mu">document(s) indexé(s) · ${(+e.pages).toLocaleString("fr-FR")} page(s)</span>`:'<span class="mu">…</span>'}
  ${IX.msg?`<div class="mu" style="font-size:12px;margin-top:4px">${esc(IX.msg)}</div>`:""}
  <div class="acts" style="margin-top:6px">${IX.run?'<button class="sm" data-g="ixstop">Mettre en pause</button>':'<button class="sm" data-g="ixgo">Indexer les documents</button>'}</div>
  <div class="mu" style="font-size:11px;margin-top:4px">Sur ordinateur, gardez la page ouverte : les scans sont lus page par page (quelques secondes par page) et l’indexation reprend où elle s’est arrêtée.</div></div>`}
function ixPaint(){const e=$("#gix");if(e)e.outerHTML=ixHTML()}
/* recherche : résultats regroupés par document, meilleure page en premier */
const CT={q:"",L:null,err:"",t:0};
async function gedContenu(){
  const qv=G.q.trim();if(qv.length<3){CT.q="";CT.L=null;const e=$("#gcont");if(e)e.innerHTML="";return}
  try{const {data,error}=await gsb().rpc("ged_recherche",{q:qv,lim:60});if(error)throw error;if(G.q.trim()!==qv)return;
    const by=new Map();(data||[]).forEach(r=>{const o=by.get(r.fichier_id)||{id:r.fichier_id,nom:r.nom,service_id:r.service_id,pages:[]};o.pages.push(r);by.set(r.fichier_id,o)});
    const L=[...by.values()].slice(0,20),ids=L.map(o=>o.id).filter(id=>!gfile(id));
    if(ids.length){const fs=await gq(gsb().from("ged_fichiers").select(GCOLS).in("id",ids));const m=new Map((G.SR||[]).map(x=>[x.id,x]));fs.forEach(x=>m.set(x.id,x));G.SR=[...m.values()].slice(-300)}
    CT.q=qv;CT.L=L;CT.err=""}catch(e){CT.q=qv;CT.L=[];CT.err=e.message||String(e)}
  const e=$("#gcont");if(e)e.innerHTML=gContHTML();
}
function gHl(s,q){let h=esc(s).replace(/\[\[/g,"<mark>").replace(/\]\]/g,"</mark>");
  const ws=norm(q).split(" ").filter(w=>w.length>=3);if(!ws.length)return h;
  const dia=w=>w.replace(/[aàâä]/g,"[aàâä]").replace(/[eéèêë]/g,"[eéèêë]").replace(/[iîï]/g,"[iîï]").replace(/[oôö]/g,"[oôö]").replace(/[uùûü]/g,"[uùûü]").replace(/c/g,"[cç]");
  try{const re=new RegExp("(?<![\\p{L}])("+ws.map(w=>dia(w.replace(/[.*+?^${}()|[\]\\]/g,""))).join("|")+")","giu");h=h.replace(/(<[^>]+>)|([^<]+)/g,(m,tag,txt)=>tag?tag:txt.split(/(&[#a-z0-9]+;)/i).map((p,i)=>i%2?p:p.replace(re,"<mark>$1</mark>")).join(""))}catch(e){}   /* 4.96 : les entités (&amp; …) ne sont plus coupées */
  return h}
function gContHTML(){
  if(!CT.L||CT.q!==G.q.trim())return "";
  if(CT.err)return `<p class="mu">Recherche dans le contenu impossible : ${esc(CT.err)}</p>`;
  if(!CT.L.length)return `<p class="mu" style="margin-top:12px">Aucun document ne contient « ${esc(CT.q)} »${IX.etat&&+IX.etat.finis<+IX.etat.fichiers?" (indexation en cours : "+IX.etat.finis+" / "+IX.etat.fichiers+" documents)":""}.</p>`;
  return `<h3>Dans le contenu des documents (${CT.L.length})</h3>`+CT.L.map(o=>{const f=gfile(o.id)||o,s=gsrv(o.service_id),b=o.pages[0],k=gkind(f);
    return `<div class="card gfile"><span class="gk gk-${k}">${k}</span><div class="gmain"><div><b>${esc(o.nom)}</b> ${b.page&&k==="PDF"?`<span class="b">page ${b.page}</span>`:""}</div>
    <div class="mu">${esc(s.nom||"")}${s.direction?" · "+esc(s.direction):""}${o.pages.length>1?` · aussi page${o.pages.length>2?"s":""} ${o.pages.slice(1,6).map(x=>x.page).join(", ")}${o.pages.length>6?"…":""}`:""}</div>
    <div class="gext">… ${gHl(b.extrait||"",CT.q)} …</div></div>
    <div class="acts"><button class="sm pri" data-g="open" data-id="${esc(o.id)}">Ouvrir</button><button class="sm" data-g="goto" data-id="${esc(o.id)}">Voir le dossier</button></div></div>`}).join("")}

/* ===== Dossier synchronisé (ordinateur, Chrome ou Edge) : les nouveaux fichiers d'un dossier du PC sont versés dans l'espace GED ===== */
const SY={idb:null,st:{},run:false,msg:"",auto:new Set(),mem:{}};
const syOK=()=>typeof window.showDirectoryPicker==="function"&&!gTel();
function syDb(){if(SY.idb)return SY.idb;SY.idb=new Promise((ok,ko)=>{const r=indexedDB.open("nita_synchro",1);r.onupgradeneeded=()=>{r.result.createObjectStore("dossiers");r.result.createObjectStore("etat")};r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});return SY.idb}
async function syGet(st,k){const db=await syDb();return new Promise(ok=>{const q=db.transaction(st).objectStore(st).get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(undefined)})}
async function sySet(st,k,v){const db=await syDb();return new Promise(ok=>{const t=db.transaction(st,"readwrite");try{v===undefined?t.objectStore(st).delete(k):t.objectStore(st).put(v,k)}catch(e){                                  // accès au dossier non mémorisable sur ce navigateur : gardé pour la session
    if(v&&v.h){SY.mem[k]=v.h;try{t.objectStore(st).put({...v,h:null},k)}catch(x){}}}t.oncomplete=()=>ok();t.onerror=()=>ok();t.onabort=()=>ok()})}
const syKey=()=>(P.id||"")+"|"+G.srv;
async function syInfo(){const k=syKey();if(!(k in SY.st)){SY.st[k]=null;const c=await syGet("dossiers",k);if(c&&!c.h)c.h=SY.mem[k]||null;SY.st[k]=c&&c.h?c:false;if(tab==="ged")syPaint()}return SY.st[k]}
async function syChoisir(){
  if(!syOK())return toast("Le dossier synchronisé fonctionne sur ordinateur, avec Chrome ou Edge.");
  let h;try{h=await window.showDirectoryPicker({id:"nita-ged",mode:"read"})}catch(e){return}
  const cfg={h,nom:h.name,dossier:G.dos||null,dossierNom:G.dos?(gpath(G.dos).map(d=>d.nom).join(" › ")):"",le:new Date().toISOString(),derniere:null,verses:0};
  await sySet("dossiers",syKey(),cfg);await sySet("etat",syKey(),{});SY.st[syKey()]=cfg;syPaint();
  toast("Dossier « "+h.name+" » relié à cet espace : première synchronisation…");await sySync(true)}
async function syRetirer(){if(!await ask("Ne plus synchroniser ce dossier ? Les documents déjà versés restent dans la GED.","Retirer"))return;await sySet("dossiers",syKey(),undefined);await sySet("etat",syKey(),undefined);SY.st[syKey()]=false;SY.msg="";syPaint()}
/* parcours du dossier (sous-dossiers compris), fichiers système ignorés */
async function syLire(h,rel,out){for await(const [n,e] of h.entries()){if(out.length>=2000)return;if(n.startsWith(".")||n.startsWith("~$")||/^(thumbs\.db|desktop\.ini)$/i.test(n))continue;
  if(e.kind==="file")out.push({e,rel,chemin:[...rel,n].join("/")});else if(e.kind==="directory")await syLire(e,[...rel,n],out)}}
async function sySync(geste){
  const cfg=await syInfo();if(!cfg||SY.run||!gW())return;
  let perm="prompt";try{perm=await cfg.h.queryPermission({mode:"read"})}catch(e){}
  if(perm!=="granted"){if(!geste){SY.msg="Autorisez l’accès au dossier pour synchroniser.";SY.perm=true;return syPaint()}
    try{perm=await cfg.h.requestPermission({mode:"read"})}catch(e){}if(perm!=="granted"){SY.msg="Accès au dossier refusé.";return syPaint()}}
  SY.perm=false;SY.run=true;SY.msg="Lecture du dossier « "+cfg.nom+" »…";syPaint();
  const srv=G.srv,k=syKey();let verses=0,maj=0,refus=0;
  try{const L=[];await syLire(cfg.h,[],L);const etat=(await syGet("etat",k))||{},vus={};
    for(let i=0;i<L.length;i++){if(G.srv!==srv)break;const x=L[i];let f;try{f=await x.e.getFile()}catch(e){continue}
      const sig=f.size+":"+f.lastModified,av=etat[x.chemin];vus[x.chemin]=1;if(av&&av.sig===sig)continue;
      SY.msg=`${i+1} / ${L.length} · ${x.chemin}`;syPaint();
      // fichier modifié déjà versé : nouvelle version du même document
      const prev=av&&av.id?G.F.filter(d=>d.lignee===av.lignee&&d.courant&&d.statut!=="corbeille").sort((a,b)=>(b.version||0)-(a.version||0))[0]:null;
      const base=cfg.dossier&&G.D.some(d=>d.id===cfg.dossier)?cfg.dossier:null,dos0=G.dos;G.dos=base;
      let r;try{r=await gedUpload([{f,rel:prev?[]:x.rel}],{description:"",annee:null,cat:"",confidentiel:false},prev)}finally{G.dos=dos0}
      /* 4.96 : le document versé est repéré par l’identifiant renvoyé à l’enregistrement (plus par son nom), sans recharger l’espace à chaque fichier */
      if(r.ok){const d=(r.rows||[])[0];if(prev)prev.courant=false;etat[x.chemin]={sig,id:d&&d.id,lignee:d&&d.lignee};prev?maj++:verses++}
      else{etat[x.chemin]={sig,refus:(r.errs[0]||"").slice(0,200)};if(!/identique déjà présent/.test(r.errs[0]||""))refus++}
      await sySet("etat",k,etat)}
    if(verses||maj){try{await gedSrvLoad(srv);gUse()}catch(e){}}
    cfg.derniere=new Date().toISOString();cfg.verses=(cfg.verses||0)+verses+maj;await sySet("dossiers",k,cfg);
    SY.msg=(verses||maj||refus)?`Synchronisé : ${verses} nouveau(x) document(s), ${maj} mise(s) à jour`+(refus?`, ${refus} refusé(s) (format ou sécurité)`:"")+".":"Synchronisé : aucun changement.";
    if(verses||maj){await gAfter();if(typeof ixLancer==="function")setTimeout(()=>ixLancer(true),1500)}
  }catch(e){SY.msg="Synchronisation impossible : "+(e.message||e)}
  SY.run=false;syPaint()}
function syHTML(){
  if(!gW()||G.vue==="corbeille")return "";const k=syKey();
  if(!(k in SY.st)){syInfo();return '<div id="gsync"></div>'}
  const c=SY.st[k];if(!c)return '<div id="gsync"></div>';
  if(!SY.auto.has(k)&&syOK()){SY.auto.add(k);setTimeout(()=>sySync(false),800)}
  return `<div class="card" id="gsync" style="padding:10px 14px"><div class="top stk"><span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:4px"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4"/></svg><b>Dossier synchronisé</b> : « ${esc(c.nom)} » → ${c.dossierNom?esc(c.dossierNom):"racine de l’espace"}</span>
  <span class="acts" style="margin:0">${SY.perm?'<button class="sm pri" data-g="syok">Autoriser l’accès</button>':`<button class="sm" data-g="sygo"${SY.run?" disabled":""}>${SY.run?"Synchronisation…":"Synchroniser"}</button>`}<button class="sm" data-g="sydel">Retirer</button></span></div>
  <div class="mu" style="font-size:12px">${esc(SY.msg||(c.derniere?"Dernière synchronisation : "+gdt(c.derniere):""))}${c.verses?" · "+c.verses+" document(s) versé(s) depuis ce dossier":""}</div>
  <div class="mu" style="font-size:11px">Les fichiers ajoutés ou modifiés dans ce dossier de l’ordinateur sont versés dans la GED à chaque ouverture de cet espace (application ouverte, Chrome ou Edge).</div></div>`}
function syPaint(){const e=$("#gsync");if(e)e.outerHTML=syHTML()}

async function gedFavLoad(){
  const sb=gsb(),L=[...G.FAV];if(!L.length){G.FV=[];return}
  try{G.FV=await gq(sb.from("ged_fichiers").select(GCOLS).in("lignee",L).eq("courant",true).neq("statut","corbeille"));G.FV.sort((a,b)=>ocmp(a.nom,b.nom))}catch(e){G.FV=[]}
}
/* ---- Récents : derniers documents déposés ou modifiés dans les espaces accessibles ---- */
async function gedRecLoad(){
  const sb=gsb(),c="id,service_id,dossier,nom,mime,taille,sha256,chemin,version,lignee,courant,description,annee,cat,confidentiel,statut,gel,cree_par,cree_nom,cree_le,modifie_le,modifie_nom,stockage,ancien_format,sha_verifie";
  try{const [a,b]=await Promise.all([gq(sb.from("ged_fichiers").select(c).eq("courant",true).neq("statut","corbeille").order("cree_le",{ascending:false}).limit(40)),gq(sb.from("ged_fichiers").select(c).eq("courant",true).neq("statut","corbeille").not("modifie_le","is",null).order("modifie_le",{ascending:false}).limit(40))]);
    const m=new Map();[...a,...b].forEach(f=>m.set(f.id,f));G.RC=[...m.values()].map(f=>({...f,_t:f.modifie_le&&f.modifie_le>f.cree_le?f.modifie_le:f.cree_le})).sort((x,y)=>x._t<y._t?1:-1).slice(0,40)}
  catch(e){G.RC=[];toast("Récents indisponibles : "+(e.message||e))}
  if(tab==="ged"&&G.view==="recent")render();
}
function gedRecView(){
  if(!G.RC||!G.FV){if(!G.RC)gedRecLoad();if(!G.FV)gedFavLoad().then(()=>{if(tab==="ged"&&G.view==="recent")render()});return '<div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div>'}
  const fav=G.FV.length?`<h3>Épinglés (${G.FV.length})</h3>`+G.FV.map(gMini).join(""):`<div class="card gempty" style="margin-bottom:6px"><b>Aucun document épinglé</b><div class="mu">Touchez « ☆ Épingler » sur un document pour le retrouver ici en un geste. Vos épinglés ne sont visibles que par vous.</div></div>`;
  if(!G.RC.length)return fav+'<div class="card gempty"><b>Aucun document récent</b><div class="mu">Les derniers documents déposés ou modifiés dans les espaces auxquels vous avez accès apparaîtront ici.</div></div>';
  const jr=t=>{const d=new Date(t),n=new Date(),k=Math.floor((new Date(n.toDateString())-new Date(d.toDateString()))/864e5);return k<=0?"Aujourd’hui":k===1?"Hier":k<7?"Cette semaine":k<31?"Ce mois-ci":"Plus ancien"};
  const nn=G.prevVu?G.RC.filter(f=>f.cree_le>G.prevVu&&f.cree_par!==P.id).length:0;let last="";
  return fav+`<div class="mu" style="margin:14px 0 4px">Les 40 derniers documents déposés ou modifiés dans les espaces auxquels vous avez accès${nn?` · <b>${nn} nouveau(x)</b> depuis votre dernière visite`:""}.</div>`+G.RC.map(f=>{const g=jr(f._t),h=g!==last?`<h3>${g}</h3>`:"";last=g;return h+gMini(f)}).join("")+`<div class="acts"><button class="sm" data-g="view" data-id="recent">Actualiser</button></div>`;
}
/* ---- Téléchargement d'un dossier entier au format ZIP (structure des sous-dossiers conservée) ---- */
const GCRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function gcrc(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=GCRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function gZipBuild(items){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const dos=t=>{const d=new Date(t||Date.now());return {tm:(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dt:((Math.max(1980,d.getFullYear())-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()}};
  for(const it of items){
    const nm=enc.encode(it.path),u=it.data,crc=gcrc(u),{tm,dt}=dos(it.t),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,crc,true);h.setUint32(18,u.length,true);h.setUint32(22,u.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
    parts.push(h.buffer,nm,u);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,tm,true);c.setUint16(14,dt,true);c.setUint32(16,crc,true);c.setUint32(20,u.length,true);c.setUint32(24,u.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
    cen.push(c.buffer,nm);off+=30+nm.length+u.length;
  }
  const cs=cen.reduce((n,x)=>n+(x.byteLength||x.length),0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,items.length,true);e.setUint16(10,items.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type:"application/zip"});
}
async function gedZip(){
  const cs=gsrv(G.srv),root=G.dos,ids=new Set([root||null]);let ch=true;
  while(ch){ch=false;G.D.forEach(d=>{if(ids.has(d.parent||null)&&!ids.has(d.id)){ids.add(d.id);ch=true}})}
  const fs=G.F.filter(f=>f.courant&&f.statut!=="corbeille"&&ids.has(f.dossier||null)),tot=fs.reduce((n,f)=>n+(+f.taille||0),0);
  if(!fs.length)return toast("Aucun document à télécharger dans ce dossier.");
  if(tot>300*1048576)return toast("Ce dossier fait "+gsz(tot)+" : le ZIP est limité à 300 Mo. Ouvrez un sous-dossier et téléchargez-le séparément.");
  const base=root?(G.D.find(d=>d.id===root)||{}).nom:cs.nom;
  if(!await ask("Télécharger "+fs.length+" document(s) ("+gsz(tot)+") de « "+base+" » dans un fichier ZIP ? Chaque téléchargement sera inscrit au journal de la GED.","Télécharger"))return;
  const rel=id=>{const o=[];let d=G.D.find(x=>x.id===id),n=0;while(d&&d.id!==root&&n++<30){o.unshift(d.nom);d=G.D.find(x=>x.id===d.parent)}return o};
  const clean=x=>String(x||"").replace(/[\\/:*?"<>|]+/g,"_").trim()||"sans nom",seen=new Set(),items=[];let i=0;
  try{for(const f of fs){i++;toast("Préparation du ZIP : "+i+" / "+fs.length+"…");
    const b=await gblob(f,null,null,"telechargement"),dir=rel(f.dossier).map(clean);let nm=clean(f.nom),p=[...dir,nm].join("/"),k=2;
    while(seen.has(p.toLowerCase())){const m=nm.match(/^(.*?)(\.[^.]*)?$/);p=[...dir,m[1]+" ("+k+++")"+(m[2]||"")].join("/")}
    seen.add(p.toLowerCase());items.push({path:p,data:new Uint8Array(await b.arrayBuffer()),t:f.cree_le})}}
  catch(x){const pc=gPc(i-1,fs.length);try{await gsb().from("ged_journal").insert(fs.map(f=>({action:"telechargement",service_id:f.service_id,fichier:f.id,detail:String(f.nom).slice(0,200)+" (ZIP) · interrompu à "+pc+" % du dossier"+gDlMotif(x)})))}catch(e){}throw x}
  const z=gZipBuild(items);
  try{await gsb().from("ged_journal").insert(fs.map(f=>({action:"telechargement",service_id:f.service_id,fichier:f.id,detail:String(f.nom).slice(0,200)+" (ZIP) · terminé (100 %)"})))}catch(e){}
  return gOffer(z,clean(base)+".zip","Télécharger le dossier");
}
/* ---- gestion des accès (administrateur) ---- */
const gun=u=>[u.prenom,u.nom].filter(Boolean).join(" ")||u.email||"Compte";
async function gedAnLoad(){try{G.an=await user.annuaire()}catch(e){G.an=[]}if(tab==="ged")render()}
function gedAccView(){
  if(!G.an){gedAnLoad();return '<div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div>'}
  const us=G.an.filter(u=>u.role&&u.actif!==false).sort((a,b)=>ocmp(gun(a),gun(b))),ws=norm(G.aq).split(" ").filter(Boolean),lst=us.filter(u=>{const k=norm(gun(u)+" "+(u.email||""));return ws.every(w=>k.includes(w))});
  const nb=u=>G.acc.filter(a=>a.user_id===u.user_id).length+G.accd.filter(a=>a.user_id===u.user_id).length,all=u=>u.role==="admin"||u.role==="archiviste",u=us.find(x=>x.user_id===G.au);
  const opt=v=>`<option value="">Aucun accès</option><option value="deposant" ${v==="deposant"?"selected":""}>Déposant (ses dépôts seulement)</option><option value="lecteur" ${v==="lecteur"?"selected":""}>Lecture seule</option><option value="contributeur" ${v==="contributeur"?"selected":""}>Lecture et dépôt</option><option value="responsable" ${v==="responsable"?"selected":""}>Lecture, dépôt et modification</option>`;
  const SL={deposant:"déposant",lecteur:"lecture seule",contributeur:"lecture et dépôt",responsable:"lecture, dépôt et modification"};
  let right;
  if(!u)right='<div class="card gempty"><b>Choisissez un utilisateur</b><div class="mu">Vous définissez ensuite, direction par direction et service par service, ce qu’il peut faire dans la GED.</div></div>';
  else if(all(u))right=`<div class="card"><h3 style="margin:0">${esc(gun(u))}</h3><div class="mu">${esc(u.email||"")} · ${esc(GROLE[u.role]||u.role)}</div><p>Ce compte voit et gère <b>tous les espaces</b> de la GED du fait de sa fonction. ${u.role==="admin"?"L’administrateur peut tout faire, y compris gérer les accès et supprimer définitivement.":"L’archiviste peut déposer, modifier, classer comme archive et geler dans tous les espaces."}</p><div class="mu">Pour limiter ce compte, changez d’abord sa fonction dans « Équipe ».</div></div>`;
  else{
    const dirs=[...refDir].sort((a,b)=>ocmp(a.nom,b.nom));
    right=`<div class="card"><div class="top"><div><h3 style="margin:0">${esc(gun(u))}</h3><div class="mu">${esc(u.email||"")} · fonction : ${esc(GROLE[u.role]||u.role)}</div></div>${nb(u)?`<button class="sm" data-g="acc-clear" data-id="${esc(u.user_id)}">Retirer tous ses accès</button>`:""}</div>
    <div class="mu" style="margin-top:6px"><b>Déposant</b> : déposer des fichiers et des dossiers, et ne voir que ses propres dépôts · <b>Lecture seule</b> : consulter et télécharger tous les documents de l’espace · <b>Lecture et dépôt</b> : + déposer des fichiers et créer des dossiers · <b>Lecture, dépôt et modification</b> : + nouvelle version, renommer, déplacer, corbeille, documents confidentiels, journal.</div>
    <div class="mu">Un accès donné sur une <b>direction</b> vaut pour tous ses services, y compris ceux créés plus tard. Si un service a aussi son propre réglage, le plus élevé des deux s’applique (déposant, puis lecture, puis lecture et dépôt, puis modification). Le choix est enregistré dès que vous le modifiez.</div></div>
    ${dirs.map(d=>{const dv=(G.accd.find(a=>a.user_id===u.user_id&&a.direction_id===d.id)||{}).niveau||"",ss=refSrv.filter(s=>s.direction===d.nom).sort((a,b)=>ocmp(a.nom,b.nom));
      return `<div class="gad"><div class="gar"><span>${esc(d.nom)}<br><span class="mu" style="font-weight:400">Toute la direction</span></span><select data-gc="dir" data-id="${esc(d.id)}" aria-label="Accès à la direction ${esc(d.nom)}">${opt(dv)}</select></div>
      ${ss.map(s=>{const sv=(G.acc.find(a=>a.user_id===u.user_id&&a.service_id===s.id)||{}).niveau||"",ef=gnivU(u.user_id,s.id,G.acc,G.accd);return `<div class="gar"><span>${esc(s.nom)}${dv&&(GR[dv]||0)>=(GR[sv]||0)?`<br><span class="mu">hérite de la direction : ${SL[dv]}</span>`:ef&&sv?`<br><span class="mu">accès effectif : ${SL[ef]}</span>`:""}</span><select data-gc="srv" data-id="${esc(s.id)}" aria-label="Accès au service ${esc(s.nom)}">${opt(sv)}</select></div>`}).join("")||'<div class="gar"><span class="mu">Aucun service dans cette direction.</span></div>'}</div>`}).join("")}`;
  }
  return `<div class="card" style="margin-bottom:10px"><b>Gestion des accès à la GED</b> <span class="b">Réservé à l’administrateur</span><div class="mu">Choisissez un utilisateur, puis les directions et services qu’il peut voir et ce qu’il peut y faire. Seuls les comptes ayant une fonction dans « Équipe » apparaissent ici.</div>
  <div class="acts"><button class="sm" data-g="acc-pdf">Tableau des accès (PDF)</button></div></div>
  <div class="gacc"><div><input id="gaq" type="search" placeholder="Rechercher un utilisateur" value="${esc(G.aq)}"><div class="gul" id="gul">${gedUsers(lst,nb,all)}</div></div><div>${right}</div></div>`;
}
function gedUsers(lst,nb,all){return lst.map(u=>`<button class="gu ${u.user_id===G.au?"on":""}" data-g="au" data-id="${esc(u.user_id)}"><b>${esc(gun(u))}</b><br><span class="mu">${esc(u.email||"")}</span><br><span class="b">${esc(GROLE[u.role]||u.role)}</span><span class="b ${all(u)||nb(u)?"ok":""}">${all(u)?"Tous les espaces":nb(u)?nb(u)+" accès":"Aucun accès"}</span></button>`).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun compte ne correspond.</div></div></div>'}
async function gedAccSet(kind,id,val){
  const sb=gsb(),t=kind==="dir"?"ged_acces_dir":"ged_acces",col=kind==="dir"?"direction_id":"service_id",u=G.au;if(!u)return;
  /* 4.96 : remplacement en une seule écriture (l’ancien accès n’est plus perdu si l’enregistrement échoue) */
  if(val)await gq(sb.from(t).upsert({user_id:u,[col]:id,niveau:val},{onConflict:"user_id,"+col}));
  else await gq(sb.from(t).delete().eq("user_id",u).eq(col,id));
  const L=kind==="dir"?G.accd:G.acc,i=L.findIndex(a=>a.user_id===u&&a[col]===id);if(i>=0)L.splice(i,1);if(val)L.push({user_id:u,[col]:id,niveau:val});
  toast(val?"Accès enregistré.":"Accès retiré.");const y=window.scrollY;render();window.scrollTo(0,y);
}
function gedAccPdf(){
  const us=(G.an||[]).filter(u=>u.role&&u.actif!==false).sort((a,b)=>ocmp(gun(a),gun(b))),rows=[];
  us.forEach(u=>{rows.push({band:gun(u)+" · "+(u.email||"")+" · "+(GROLE[u.role]||u.role)});
    if(u.role==="admin"||u.role==="archiviste")return rows.push(["Toutes les directions","Tous les services",u.role==="admin"?"Tous les droits":"Tous les espaces (archiviste)"]);
    const a=[];G.accd.filter(x=>x.user_id===u.user_id).forEach(x=>{const d=refDir.find(y=>y.id===x.direction_id);a.push([d?d.nom:"Direction supprimée","Tous les services",GNIV[x.niveau]||x.niveau])});
    G.acc.filter(x=>x.user_id===u.user_id).forEach(x=>{const s=gsrv(x.service_id);a.push([s.direction||"–",s.nom,GNIV[x.niveau]||x.niveau])});
    a.sort((p,q)=>ocmp(p[0],q[0])||ocmp(p[1],q[1])).forEach(r=>rows.push(r));if(!a.length)rows.push(["–","–","Aucun accès à la GED"])});
  const d=new Date().toISOString().slice(0,10),blob=pdfBuild({titre:"GED – TABLEAU DES ACCÈS",ref:"GED-ACCES-"+d,logo:pdfLogo(),types:[],items:[],recapType:"",meta:[["Comptes",String(us.length)],["Établi par",P.name||"–"]],
    sections:[{titre:"Accès par utilisateur",cols:[{w:190},{w:170},{w:155.28}],head:["Direction","Service","Niveau d’accès"],rows}],sign:["Administrateur de la GED","Chef du Service Archivage"]});
  pdfDialog("Tableau des accès à la GED","GED_acces_"+d+".pdf",blob,"GED – tableau des accès","Tableau des accès à la GED au "+fmtR(d)+".");
}
/* ---- journal et rapports ---- */
const gp2=n=>String(n).padStart(2,"0");
function gPeriod(){
  const R=G.R,now=new Date(),y0=now.getFullYear();let a,b,label,ref;
  if(R.per==="mois"){const m=/^\d{4}-\d{2}$/.test(R.mois)?R.mois:y0+"-"+gp2(now.getMonth()+1),[y,mo]=m.split("-").map(Number);a=new Date(y,mo-1,1);b=new Date(y,mo,1);label=a.toLocaleDateString("fr-FR",{month:"long",year:"numeric"});ref=m}
  else if(R.per==="trimestre"){const y=+R.an||y0,q=+R.tri||Math.floor(now.getMonth()/3)+1;a=new Date(y,(q-1)*3,1);b=new Date(y,q*3,1);label=(q===1?"1er":q+"e")+" trimestre "+y;ref=y+"-T"+q}
  else if(R.per==="annee"){const y=+R.an||y0;a=new Date(y,0,1);b=new Date(y+1,0,1);label="Année "+y;ref=String(y)}
  else{const d1=R.d1||now.toISOString().slice(0,10),d2=R.d2&&R.d2>=d1?R.d2:d1,[y1,m1,j1]=d1.split("-").map(Number),[y2,m2,j2]=d2.split("-").map(Number);a=new Date(y1,m1-1,j1);b=new Date(y2,m2-1,j2+1);label=d1===d2?"Journée du "+fmtR(d1):"Du "+fmtR(d1)+" au "+fmtR(d2);ref=d1===d2?d1:d1+"_"+d2}
  return {a:a.toISOString(),b:b.toISOString(),label,ref};
}
const gRepScope=()=>gmine().filter(s=>["admin","archiviste","responsable"].includes(gniv(s.id))&&(!G.R.dir||s.direction===G.R.dir)&&(!G.R.srv||s.id===G.R.srv));
async function gRepLoad(){
  const sb=gsb(),R=G.R,per=gPeriod(),sc=gRepScope(),ids=sc.map(s=>s.id);
  if(!ids.length){R.data={per,sc,files:[],jr:[]};return}
  const [files,jr]=await Promise.all([gAll("ged_fichiers","*",q=>q.in("service_id",ids).order("cree_le",{ascending:false}).order("id")),gAll("ged_journal","*",q=>q.in("service_id",ids).gte("t",per.a).lt("t",per.b).order("t",{ascending:false}).order("id"))]);
  R.data={per,sc,files,jr:gjFusion(jr)};
}
/* 4.91 : filtre du journal par type d'action */
const GACTF=[["","Toutes les actions"],["cdd","Consultations, téléchargements et dépôts"],["consultation","Consultations seulement"],["telechargement","Téléchargements seulement"],["depot","Dépôts seulement"],["modif","Modifications seulement"]];
function gActFiltre(L,a){if(!a)return L;if(a==="cdd")return L.filter(j=>j.action==="consultation"||j.action==="telechargement"||j.action==="depot");if(a==="modif")return L.filter(j=>!GCONS.includes(j.action)&&j.action!=="depot");return L.filter(j=>j.action===a)}
function gRepCalc(){
  const D=G.R.data,{per,sc,files}=D,inP=t=>t&&t>=per.a&&t<per.b,jr=gActFiltre(G.R.act?D.jr:G.R.cons?D.jr:D.jr.filter(j=>!GCONS.includes(j.action)),G.R.act);
  const cur=files.filter(f=>f.courant&&f.statut!=="corbeille"),byId=new Map(files.map(f=>[f.id,f])),lastAct={};
  D.jr.forEach(j=>{if(GCONS.includes(j.action)||j.action==="depot")return;const f=byId.get(j.fichier);if(f&&!lastAct[f.lignee])lastAct[f.lignee]=j});
  const docs=cur.map(f=>{const i=ginfo(f,files),dep=inP(i.dep.t),mod=!!(i.mod&&inP(i.mod.t));return {f,i,dep,mod,la:lastAct[f.lignee]}});
  const syn=sc.map(s=>{const d=docs.filter(x=>x.f.service_id===s.id);return {s,n:d.length,dep:d.filter(x=>x.dep).length,mod:d.filter(x=>x.mod).length,sz:files.filter(f=>f.service_id===s.id).reduce((n,f)=>n+(+f.taille||0),0)}});
  const list=(G.R.tous?docs:docs.filter(x=>x.dep||x.mod)).sort((a,b)=>ocmp(gsrv(a.f.service_id).direction||"",gsrv(b.f.service_id).direction||"")||ocmp(gsrv(a.f.service_id).nom,gsrv(b.f.service_id).nom)||NCOL.compare(a.f.nom,b.f.nom));
  return {per,sc,jr,docs,syn,list,byId};
}
const gModTxt=x=>x.i.mod?gdt(x.i.mod.t)+(x.i.mod.nom?" · "+x.i.mod.nom:"")+" · "+(x.la&&x.la.t>=x.i.mod.t.slice(0,16)?GACT[x.la.action]||x.la.action:x.i.mod.a==="nouvelle_version"?"Nouvelle version":"Modification"):"Aucune";
function gedJrnView(){
  const R=G.R,now=new Date(),y0=now.getFullYear(),all=gmine().filter(s=>["admin","archiviste","responsable"].includes(gniv(s.id))),dirs=[...new Set(all.map(s=>s.direction||""))].filter(Boolean).sort(ocmp),ss=all.filter(s=>!R.dir||s.direction===R.dir);
  const yrs=[];for(let y=y0;y>=y0-6;y--)yrs.push(y);
  const perIn=R.per==="mois"?`<div><label for="gr_mois">Mois</label><input id="gr_mois" type="month" data-gr="mois" value="${esc(R.mois||y0+"-"+gp2(now.getMonth()+1))}"></div>`
    :R.per==="trimestre"?`<div><label for="gr_tri">Trimestre</label><select id="gr_tri" data-gr="tri">${[1,2,3,4].map(q=>`<option value="${esc(q)}" ${(+R.tri||Math.floor(now.getMonth()/3)+1)===q?"selected":""}>${q===1?"1er":q+"e"} trimestre</option>`).join("")}</select></div><div><label for="gr_an">Année</label><select id="gr_an" data-gr="an">${yrs.map(y=>`<option ${(+R.an||y0)===y?"selected":""}>${y}</option>`).join("")}</select></div>`
    :R.per==="annee"?`<div><label for="gr_an">Année</label><select id="gr_an" data-gr="an">${yrs.map(y=>`<option ${(+R.an||y0)===y?"selected":""}>${y}</option>`).join("")}</select></div>`
    :`<div><label for="gr_d1">Date (ou début)</label><input id="gr_d1" type="date" data-gr="d1" value="${esc(R.d1||now.toISOString().slice(0,10))}"></div><div><label for="gr_d2">Fin (facultatif)</label><input id="gr_d2" type="date" data-gr="d2" value="${esc(R.d2||"")}"></div>`;
  let res='<div class="card gempty"><b>Choisissez la période et les filtres, puis « Afficher ».</b><div class="mu">Le rapport PDF reprend les mêmes réglages.</div></div>';
  if(R.busy)res='<p class="mu">Préparation du rapport…</p>';
  else if(R.data){const C=gRepCalc(),JA=G.R.data.jr,nd=JA.filter(j=>j.action==="depot").length,nc=JA.filter(j=>GCONS.includes(j.action)).length,nm=JA.filter(j=>!GCONS.includes(j.action)&&j.action!=="depot").length,ja=R.act?(GACTF.find(o=>o[0]===R.act)||["",""])[1]:"";
    res=`<h3 style="margin:14px 0 6px">${esc(C.per.label)}</h3><div class="kpis"><div class="kpi"><b>${C.docs.length}</b><span class="mu">Documents</span></div><div class="kpi"><b>${nd}</b><span class="mu">Dépôts</span></div><div class="kpi"><b>${nm}</b><span class="mu">Modifications</span></div><div class="kpi"><b>${nc}</b><span class="mu">Consultations</span></div></div>
    ${R.act?"":`<div class="card" style="overflow:auto"><b>Synthèse par direction et service</b><table class="gtb"><tr><th>Direction › Service</th><th>Documents</th><th>Déposés</th><th>Modifiés</th><th>Volume</th></tr>${C.syn.filter(x=>x.n||x.dep||x.mod||C.sc.length<=12).map(x=>`<tr><td>${esc((x.s.direction||"–")+" › "+x.s.nom)}</td><td>${x.n}</td><td>${x.dep}</td><td>${x.mod}</td><td>${gsz(x.sz)}</td></tr>`).join("")||'<tr><td colspan="5" class="mu">Aucun espace.</td></tr>'}</table></div>
    <div class="card" style="overflow:auto"><b>Documents ${R.tous?"":"déposés ou modifiés pendant la période "}(${C.list.length})</b><table class="gtb"><tr><th>Document</th><th>Service</th><th>Déposé</th><th>Dernière modification</th></tr>${C.list.slice(0,200).map(x=>`<tr><td>${esc(x.f.nom)}${x.f.version>1?" · v"+x.f.version:""}</td><td>${esc(gsrv(x.f.service_id).nom)}</td><td>${gdt(x.i.dep.t)}<br><span class="mu">${esc(x.i.dep.nom||"")}</span></td><td>${esc(gModTxt(x))}</td></tr>`).join("")||'<tr><td colspan="4" class="mu">Aucun document sur cette période.</td></tr>'}</table>${C.list.length>200?'<div class="mu">Les 200 premiers sont affichés ; le PDF contient la liste complète.</div>':""}</div>`}
    <div class="card" style="overflow:auto"><b>Journal de la période${ja?" – "+esc(ja.toLowerCase()):""} (${C.jr.length} action(s))</b><table class="gtb"><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Document</th></tr>${C.jr.slice(0,200).map(j=>`<tr><td style="white-space:nowrap">${gdt(j.t)}</td><td>${esc(j.nom||"–")}</td><td>${esc(gLib(j))}</td><td>${esc(j.detail||"")}<br><span class="mu">${esc(gsrv(j.service_id).nom)}</span></td></tr>`).join("")||'<tr><td colspan="4" class="mu">Aucune action sur cette période.</td></tr>'}</table>${C.jr.length>200?'<div class="mu">Les 200 dernières actions sont affichées ; le PDF contient tout.</div>':""}</div>`}
  return `<div class="card"><b>Journal et rapports de la GED</b><div class="mu">Rapport des documents par direction et service, avec le déposant, la dernière modification de chaque fichier et son auteur. Le journal ne peut être ni modifié ni effacé.</div>
  <div class="gflt"><div><label for="gr_dir">Direction</label><select id="gr_dir" data-gr="dir"><option value="">Toutes les directions</option>${dirs.map(d=>`<option ${R.dir===d?"selected":""}>${esc(d)}</option>`).join("")}</select></div>
  <div><label for="gr_srv">Service</label><select id="gr_srv" data-gr="srv"><option value="">Tous les services</option>${ss.map(s=>`<option value="${esc(s.id)}" ${R.srv===s.id?"selected":""}>${esc(s.nom)}</option>`).join("")}</select></div>
  <div><label for="gr_per">Période</label><select id="gr_per" data-gr="per">${[["mois","Mensuel"],["trimestre","Trimestriel"],["annee","Annuel"],["dates","Date ou intervalle"]].map(o=>`<option value="${esc(o[0])}" ${R.per===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select></div>${perIn}</div>
  <div class="gflt" style="margin-top:8px"><div><label for="gr_act">Type d’action dans le journal</label><select id="gr_act" data-gr="act">${GACTF.map(o=>`<option value="${o[0]}" ${R.act===o[0]?"selected":""}>${o[1]}</option>`).join("")}</select></div></div>
  ${R.act?"":`<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-gr="cons" style="width:auto" ${R.cons?"checked":""}> Inclure les consultations et téléchargements dans le journal</label>`}
  <label style="display:flex;gap:8px;align-items:center;margin-top:4px"><input type="checkbox" data-gr="tous" style="width:auto" ${R.tous?"checked":""}> Lister tous les documents, pas seulement ceux déposés ou modifiés pendant la période</label>
  <div class="acts"><button class="pri" data-g="rep-show">Afficher</button><button data-g="rep-pdf">Télécharger le rapport PDF</button></div></div>${res}`;
}
function gedRepPdf(){
  const C=gRepCalc(),R=G.R,sv=R.srv?gsrv(R.srv).nom:"Tous ("+C.sc.length+")",rows=[];let k="",n=0;
  C.list.forEach(x=>{const s=gsrv(x.f.service_id),b=(s.direction||"–")+"  ›  "+s.nom;if(b!==k){rows.push({band:b});k=b}n++;
    rows.push([String(n),x.f.nom+(x.f.version>1?" (v"+x.f.version+")":""),gdt(x.i.dep.t)+(x.i.dep.nom?" · "+x.i.dep.nom:""),gModTxt(x),x.f.gel?"Gelé":x.f.statut==="archive"?"Archive":x.f.confidentiel?"Actif · confidentiel":"Actif"])});
  const JA=G.R.data.jr,ja=R.act?(GACTF.find(o=>o[0]===R.act)||["",""])[1]:"";
  const secJ={titre:"Journal de la période ("+C.jr.length+" action(s)"+(ja?", "+ja.toLowerCase():R.cons?"":", hors consultations")+")",cols:[{w:78},{w:105},{w:95},{w:237.28}],head:["Date","Utilisateur","Action","Document · service"],rows:C.jr.map(j=>[gdt(j.t),j.nom||"–",gLib(j),(j.detail||"")+" · "+gsrv(j.service_id).nom])};
  if(R.act){   // 4.91 : rapport réduit au journal filtré
    const bj=pdfBuild({titre:"GED – EXTRAIT DU JOURNAL",ref:"GED-JOURNAL-"+C.per.ref,logo:pdfLogo(),types:[],items:[],recapType:"",
      meta:[["Période",C.per.label],["Direction",R.dir||"Toutes"],["Service",sv],["Type d’action",ja],["Actions retenues",String(C.jr.length)],["Utilisateurs distincts",String(new Set(C.jr.map(j=>j.nom||"")).size)],["Documents concernés",String(new Set(C.jr.map(j=>j.fichier)).size)],["Établi par",P.name||"–"]],
      sections:[secJ],note:"Extrait filtré du journal de la GED (« "+ja+" »), tenu par le serveur et non modifiable. Les autres actions de la période ne figurent pas dans ce document.",sign:["Établi par","Chef du Service Archivage"]});
    return pdfDialog("Journal de la GED","GED_journal_"+R.act+"_"+C.per.ref+".pdf",bj,"GED – journal "+C.per.label,"Journal de la GED ("+ja+") : "+C.per.label+".");
  }
  const blob=pdfBuild({titre:"GED – RAPPORT D’ACTIVITÉ",ref:"GED-RAPPORT-"+C.per.ref,logo:pdfLogo(),types:[],items:[],recapType:"",
    meta:[["Période",C.per.label],["Direction",R.dir||"Toutes"],["Service",sv],["Documents",String(C.docs.length)],["Dépôts sur la période",String(JA.filter(j=>j.action==="depot").length)],["Modifications sur la période",String(JA.filter(j=>!GCONS.includes(j.action)&&j.action!=="depot").length)],["Consultations et téléchargements",String(JA.filter(j=>GCONS.includes(j.action)).length)],["Établi par",P.name||"–"]],
    sections:[{titre:"Synthèse par direction et service",cols:[{w:235.28},{w:60,al:"r"},{w:70,al:"r"},{w:70,al:"r"},{w:80,al:"r"}],head:["Direction › Service","Documents","Déposés","Modifiés","Volume"],rows:C.syn.map(x=>[(x.s.direction||"–")+" › "+x.s.nom,String(x.n),String(x.dep),String(x.mod),gsz(x.sz)])},
      {titre:(R.tous?"Tous les documents":"Documents déposés ou modifiés pendant la période")+" ("+C.list.length+")",cols:[{w:22,al:"r"},{w:150},{w:110},{w:150},{w:83.28}],head:["N°","Document","Déposé (date · par)","Dernière modification (date · par · action)","État"],rows},
      secJ],
    note:"Rapport établi à partir du journal de la GED, tenu par le serveur et non modifiable. Les consultations et téléchargements sont enregistrés par le serveur au moment où il délivre le document.",sign:["Établi par","Chef du Service Archivage"]});
  pdfDialog("Rapport de la GED","GED_rapport_"+C.per.ref+".pdf",blob,"GED – rapport "+C.per.label,"Rapport d’activité de la GED : "+C.per.label+".");
}
/* ---- dialogues ---- */
function gDlg(html,wide){const L=$("#dlg");L.classList.toggle("wide",!!wide);L.innerHTML=html;if(!L.open)L.showModal()}
/* ---- Protection de l'affichage des documents de la GED ----
   Une page web ne peut pas interdire la capture d'écran au système (iPhone, Android, Windows, Mac) : l'application
   1) imprime en filigrane le nom, l'e-mail, la date et l'heure du lecteur sur le document affiché (toute capture désigne son auteur) ;
   2) masque le document dès que l'application n'est plus au premier plan (sélecteur d'applications, autre fenêtre, outil de capture) ;
   3) sur ordinateur, détecte les touches de capture (Impr. écran, Windows + Maj + S, Cmd + Maj + 3/4/5), masque le document,
      vide le presse-papiers et consigne la tentative dans le journal de la GED ; 4) bloque clic droit, glisser, copier et impression. */
let GPROT=null;
function gProteger(f){
  const L=$("#dlg");if(!L||!L.open)return;GPROT=f||null;document.body.classList.add("gprot");
  const me=(window.SBME&&window.SBME())||{},nom=((me.prenom||"")+" "+(me.nom||"")).trim()||me.email||"",quand=new Date().toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"});
  const txt=esc([nom,me.email||"",quand,"CONFIDENTIEL – NITA SA"].filter(Boolean).join(" · "));
  L.querySelectorAll("iframe,#gpvw,#cvw,img,pre").forEach(el=>{
    if(el.closest(".gwrap")||el.closest(".gwm"))return;
    const w=document.createElement("div");w.className="gwrap";el.parentNode.insertBefore(w,el);w.appendChild(el);
    const m=document.createElement("div");m.className="gwm";m.setAttribute("aria-hidden","true");m.innerHTML=`<div class="gwmi">${Array(80).fill(`<span>${txt}</span>`).join("")}</div>`;w.appendChild(m);
    const v=document.createElement("div");v.className="gvoile";v.setAttribute("aria-hidden","true");v.textContent="Document masqué : revenez sur l’application pour continuer la lecture.";w.appendChild(v)});
  L.addEventListener("close",()=>{document.body.classList.remove("gprot","gcache");GPROT=null},{once:true});
}
function gCacher(ms){if(!document.body.classList.contains("gprot"))return;document.body.classList.add("gcache");clearTimeout(gCacher.t);if(ms)gCacher.t=setTimeout(gMontrer,ms)}
function gMontrer(){if(document.visibilityState==="visible"&&(document.hasFocus()||gDansCadre()))document.body.classList.remove("gcache")}
const gDansCadre=()=>{const a=document.activeElement;return !!(a&&a.tagName==="IFRAME"&&a.closest("#dlg"))};
function gCapture(){if(!document.body.classList.contains("gprot"))return;gCacher(4000);
  try{navigator.clipboard&&navigator.clipboard.writeText("Capture d’écran interdite – Archives NITA").catch(()=>{})}catch(e){}
  toast("Les captures d’écran des documents de la GED sont interdites. Cette tentative est enregistrée.");
  if(GPROT&&!gCapture.t){gj("capture",GPROT,"Tentative de capture d’écran : "+(GPROT.nom||""));gCapture.t=setTimeout(()=>{gCapture.t=0},10000)}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState!=="visible")gCacher();else setTimeout(gMontrer,250)});
window.addEventListener("blur",()=>setTimeout(()=>{if(!gDansCadre())gCacher()},0));
window.addEventListener("focus",()=>setTimeout(gMontrer,250));
document.addEventListener("keydown",e=>{if(!document.body.classList.contains("gprot"))return;
  if(e.key==="PrintScreen"||(e.metaKey&&e.shiftKey)||(e.shiftKey&&e.key==="Meta")||(e.metaKey&&e.key==="Shift")){if(e.key==="PrintScreen"||/^[345sS]$/.test(e.key))gCapture();else gCacher(2500)}
  if((e.ctrlKey||e.metaKey)&&/^[psc]$/i.test(e.key)&&!e.shiftKey){e.preventDefault();toast("Impression, enregistrement et copie des documents de la GED désactivés.")}},true);
document.addEventListener("keyup",e=>{if(e.key==="PrintScreen")gCapture()},true);
["contextmenu","dragstart","selectstart","copy"].forEach(ev=>document.addEventListener(ev,e=>{if(document.body.classList.contains("gprot")&&e.target.closest&&e.target.closest("#dlg .gwrap"))e.preventDefault()},true));
function gClose(){const L=$("#dlg");if(L.open)L.close();L.classList.remove("wide")}
const gCatSel=v=>`<label for="g_cat">Catégorie de conservation</label><select id="g_cat"><option value="">Non classé</option>${CAL.map(c=>`<option value="${esc(c[0])}" ${c[0]===v?"selected":""}>${esc(c[0]+" – "+c[1])} (${c[2]?c[2]+" ans":"sans limite"})</option>`).join("")}</select>`;
/* 5.11 : numérisation au téléphone directement dans la GED – plusieurs photos → un seul PDF, recadrage automatique
   (le papier est détecté sur le fond), lisibilité améliorée, ordre et rotation des pages ; le PDF suit ensuite le dépôt
   habituel (contrôle de sécurité, chiffrement, journal) et son texte est lu par l'indexation (reconnaissance du texte des scans). */
const GSC={pages:[],auto:true,nb:true};
function gScanHTML(){const d=new Date(),nom="Numérisation du "+String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+d.getFullYear()+" "+String(d.getHours()).padStart(2,"0")+"h"+String(d.getMinutes()).padStart(2,"0");
  return `<div class="gscan" style="margin-top:8px"><button type="button" class="w" data-g="scan-add">📷 Numériser avec l’appareil photo</button><input id="g_scan" type="file" accept="image/*" capture="environment" multiple hidden>
  <div id="g_scanv" hidden><div id="g_scanp" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px"></div>
  <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input id="g_sc_auto" type="checkbox" style="width:auto" ${GSC.auto?"checked":""}> Recadrage automatique sur la feuille</label>
  <label style="display:flex;gap:8px;align-items:center"><input id="g_sc_nb" type="checkbox" style="width:auto" ${GSC.nb?"checked":""}> Améliorer la lisibilité (noir et blanc)</label>
  <label for="g_sc_nom">Nom du document numérisé</label><input id="g_sc_nom" maxlength="120" value="${esc(nom)}">
  <div class="mu" style="font-size:12px">Photographiez chaque page bien à plat, sur un fond sombre de préférence. Ajoutez d’autres photos pour un document de plusieurs pages ; elles forment un seul PDF.</div></div></div>`}
/* cadre de la feuille : seuil d'Otsu, puis plus longue bande de lignes et de colonnes « papier » ; rien si le cadre est douteux */
function gScanCadre(c){try{const k=Math.min(1,360/Math.max(c.width,c.height)),w=Math.max(8,Math.round(c.width*k)),h=Math.max(8,Math.round(c.height*k)),t=document.createElement("canvas");t.width=w;t.height=h;const x=t.getContext("2d",{willReadFrequently:true});x.drawImage(c,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,g=new Uint8Array(w*h),hs=new Float64Array(256);for(let i=0,j=0;i<d.length;i+=4,j++){g[j]=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000|0;hs[g[j]]++}
  let tot=w*h,sum=0;for(let i=0;i<256;i++)sum+=i*hs[i];let sB=0,wB=0,best=0,th=128;for(let i=0;i<256;i++){wB+=hs[i];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=i*hs[i];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;th=i}}
  let bord=0,nb=0;for(let X=0;X<w;X++){bord+=g[X]+g[(h-1)*w+X];nb+=2}for(let Y=0;Y<h;Y++){bord+=g[Y*w]+g[Y*w+w-1];nb+=2}const clair=bord/nb<th;   // fond plus sombre que la feuille
  const m=i=>clair?g[i]>th:g[i]<=th,run=(n,f)=>{const v=[];for(let i=0;i<n;i++)v.push(f(i)>0.3);const tol=Math.max(2,Math.round(n*0.05));let a=-1,b=-1,s0=-1,trou=0;   // bandes « papier », trous courts tolérés (lignes de texte)
    for(let i=0;i<=n;i++){const on=i<n&&v[i];if(on){if(s0<0)s0=i;trou=0}else if(s0>=0){trou++;if(trou>tol||i===n){const e=i-trou+1;if(e-s0>b-a){a=s0;b=e}s0=-1;trou=0}}}return [a,b]};
  const [y0,y1]=run(h,Y=>{let n=0;for(let X=0;X<w;X++)if(m(Y*w+X))n++;return n/w}),[x0,x1]=run(w,X=>{let n=0;for(let Y=0;Y<h;Y++)if(m(Y*w+X))n++;return n/h});
  if(y0<0||x0<0)return null;const ar=(x1-x0)*(y1-y0)/(w*h);if(ar<0.2||ar>0.96)return null;const mx=Math.round(w*0.01),my=Math.round(h*0.01);
  return {x:Math.max(0,(x0-mx)/k),y:Math.max(0,(y0-my)/k),w:Math.min(c.width,(x1-x0+2*mx)/k),h:Math.min(c.height,(y1-y0+2*my)/k)}}catch(e){return null}}
function gScanRendu(p,auto,nb){let c=p.c;if(auto&&p.cadre){const r=p.cadre,o=document.createElement("canvas");o.width=Math.max(1,Math.round(Math.min(r.w,c.width-r.x)));o.height=Math.max(1,Math.round(Math.min(r.h,c.height-r.y)));o.getContext("2d").drawImage(c,r.x,r.y,o.width,o.height,0,0,o.width,o.height);c=o}
  return csRendu({c,rot:p.rot},nb)}
async function gScanAjout(files){for(const f of [...files||[]]){try{const bm=await createImageBitmap(f,{imageOrientation:"from-image"}),k=Math.min(1,2000/Math.max(bm.width,bm.height)),c=document.createElement("canvas");c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();GSC.pages.push({c,rot:0,cadre:gScanCadre(c)})}catch(e){toast("Photo illisible : "+(f&&f.name||""))}}gScanPaint()}
function gScanPaint(){const v=$("#g_scanv"),o=$("#g_scanp");if(!v||!o)return;v.hidden=!GSC.pages.length;o.innerHTML="";const au=!!($("#g_sc_auto")||{}).checked;
  GSC.pages.forEach((p,i)=>{const c=gScanRendu(p,au,false),k=Math.min(1,110/Math.max(c.width,c.height)),m=document.createElement("canvas");m.width=Math.max(1,Math.round(c.width*k));m.height=Math.max(1,Math.round(c.height*k));m.getContext("2d").drawImage(c,0,0,m.width,m.height);
    const t=document.createElement("div");t.className="cspg";t.appendChild(m);const b=document.createElement("div");b.className="cspgb";b.innerHTML=`<span>p. ${i+1}</span>${i?`<button type="button" class="sm" data-g="scan-g" data-id="${i}" aria-label="Avancer la page ${i+1}">◀</button>`:""}<button type="button" class="sm" data-g="scan-rot" data-id="${i}" aria-label="Tourner la page ${i+1}">↻</button><button type="button" class="sm" data-g="scan-del" data-id="${i}" aria-label="Retirer la page ${i+1}">✕</button>`;t.appendChild(b);o.appendChild(t)});
  const b=document.querySelector('[data-g="scan-add"]');if(b)b.textContent=GSC.pages.length?"📷 Ajouter une page ("+GSC.pages.length+" page"+(GSC.pages.length>1?"s":"")+")":"📷 Numériser avec l’appareil photo"}
async function gScanPdf(){const PL=await gPdfLibW(),{PDFDocument}=PL,doc=await PDFDocument.create(),au=!!($("#g_sc_auto")||{}).checked,nb=!!($("#g_sc_nb")||{}).checked;GSC.auto=au;GSC.nb=nb;
  doc.setTitle(String(($("#g_sc_nom")||{}).value||"Numérisation"));doc.setCreator("Archives NITA – GED (numérisation au téléphone)");doc.setProducer("Archives NITA");
  for(const p of GSC.pages){const c=gScanRendu(p,au,nb),bl=await new Promise(r=>c.toBlob(r,"image/jpeg",nb?.7:.8)),j=await doc.embedJpg(new Uint8Array(await bl.arrayBuffer())),land=j.width>j.height,W=land?841.89:595.28,H=land?595.28:841.89,m=14,k=Math.min((W-2*m)/j.width,(H-2*m)/j.height),pg=doc.addPage([W,H]);
    pg.drawImage(j,{x:(W-j.width*k)/2,y:(H-j.height*k)/2,width:j.width*k,height:j.height*k})}
  const nom=(String(($("#g_sc_nom")||{}).value||"").trim()||"Numérisation").replace(/[\\/:*?"<>|]+/g,"-").slice(0,110)+".pdf";
  return new File([await doc.save()],nom,{type:"application/pdf"})}
document.addEventListener("change",e=>{const t=e.target;if(!t)return;if(t.id==="g_scan"){gScanAjout(t.files).then(()=>{t.value=""})}else if(t.id==="g_sc_auto")gScanPaint()});
function gedDepotDlg(prev,dir,drop){
  G.drop=drop||null;GSC.pages=[];const nd=drop?new Set(drop.map(x=>x.rel.join("/")).filter(Boolean)).size:0;
  gDlg(`<h2>${prev?"Nouvelle version":dir||drop?"Déposer un dossier entier":"Déposer des documents"}</h2><div class="mu">${prev?"Remplace « "+esc(prev.nom)+" » (v"+prev.version+"). L’ancienne version reste consultable dans l’historique.":"Espace : "+esc(gsrv(G.srv).nom)+(G.dos?" › "+esc(gpath(G.dos).map(d=>d.nom).join(" › ")):"")}</div>
  ${drop?`<p><b>${drop.length}</b> fichier(s) dans <b>${nd}</b> dossier(s) prêts à être déposés. Les dossiers et sous-dossiers seront recréés à l’identique.</p>`:dir?`<label for="g_files">Dossier à déposer</label><input id="g_files" type="file" webkitdirectory multiple><div class="mu">Choisissez un dossier : tous ses fichiers sont déposés, et ses sous-dossiers sont recréés à l’identique dans la GED.</div>`:`<label for="g_files">${prev?"Fichier":"Fichiers (plusieurs possibles)"}</label><input id="g_files" type="file" ${prev?"":"multiple"} accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx">${prev?"":gScanHTML()}`}
<div id="g_res"></div>
  <div class="mu">PDF, images, Word, Excel, PowerPoint, texte · jusqu’à 1 Go par fichier sur ordinateur (200 Mo sur téléphone), jusqu’à 20 000 fichiers pour un dossier entier (envoyés par lots de 500). Le PDF est recommandé pour les documents à conserver longtemps.</div>
  ${prev?"":`<label for="g_desc">Description (facultatif)</label><input id="g_desc" maxlength="300"><label for="g_an">Année du document (facultatif)</label><input id="g_an" type="number" min="1900" max="2100" value="${esc(new Date().getFullYear())}">${gCatSel("")}
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input id="g_conf" type="checkbox" style="width:auto"> Confidentiel (visible seulement du déposant, des personnes ayant le niveau « modification » et du Service Archives)</label>`}
  <div id="g_prog" class="mu" style="margin-top:8px" aria-live="polite"></div>
  <div class="acts"><button class="pri" data-g="${esc(prev?"ver-go":"depot-go")}" data-id="${esc(prev?prev.id:"")}">Déposer</button><button data-g="depot-stop" hidden>Interrompre après les fichiers en cours</button><button data-a="close">Annuler</button></div>`);
  if(drop)gAnalyseMaj();
}
async function gFolder(parent,nom){
  const sb=gsb(),ex=G.D.find(d=>(d.parent||null)===(parent||null)&&d.nom.toLowerCase()===nom.toLowerCase());if(ex)return ex.id;
  for(let k=1;k<10;k++){const n=k===1?nom:nom+" ("+k+")",r=await sb.from("ged_dossiers").insert({service_id:G.srv,parent:parent||null,nom:n}).select();
    if(!r.error){const d=(r.data||[])[0];if(!d||!d.id)throw new Error("dossier non créé");G.D.push(d);return d.id}
    if(!/duplicate|unique/i.test(r.error.message||""))throw new Error(r.error.message||"dossier refusé")}
  throw new Error("nom de dossier déjà utilisé");
}
/* ---- Contrôle de sécurité des fichiers avant dépôt : le contenu doit correspondre au type annoncé, sans code actif ---- */
const GBIDI=/[\u0000-\u001f\u007f‎‏‪-‮⁦-⁩]/;
/* ===== Contrôle des PDF : lecture de la structure =====
   Le code actif (JavaScript, lancement de programme, fichier caché…) se déclare dans les dictionnaires du PDF.
   Le contenu des « flux » (images scannées, texte compressé) est sauté : ce sont des données binaires où « /JS » apparaît
   par pur hasard (environ une fois tous les 20 Mo), ce qui faisait refuser à tort les scans volumineux.
   Les flux d'objets compressés (/ObjStm, où un dictionnaire peut se cacher) sont décompressés et contrôlés.
   read(a,b) renvoie les octets de a à b ; la lecture est séquentielle, chaque octet n'est lu qu'une fois. */
const PDF_RE=/\/(JavaScript|JS|Launch|EmbeddedFiles?|RichMedia|ImportData)(?![A-Za-z0-9])/;
const pdfNorm=t=>t.replace(/\/[A-Za-z0-9#]+/g,m=>m.indexOf("#")<0?m:m.replace(/#([0-9A-Fa-f]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16))));
const pdfLat=u=>{let t="";for(let i=0;i<u.length;i+=65536)t+=String.fromCharCode.apply(null,u.subarray(i,Math.min(u.length,i+65536)));return t};
async function pdfInflate(t){t=t.replace(/[\r\n]+$/,"");const parts=[];let n=0;
  try{const u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);
    const r=new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
    for(;;){const {done,value}=await r.read();if(done)break;parts.push(value);n+=value.length;if(n>256<<20){try{r.cancel()}catch(e){}break}}
  }catch(e){/* données en trop après la fin du flux compressé : on garde ce qui a été décompressé */}
  try{return parts.length?pdfLat(parts.length===1?parts[0]:new Uint8Array(await new Blob(parts).arrayBuffer())):""}catch(e){return ""}}
async function pdfActif(read,size,W){
  W=W||(8<<20);const RS=/(?<!end)stream(?:\r\n|\r|\n)/g,LIM=32<<20,OSM=64<<20;
  let pos=0,buf="",off=0,inS=false,osm=false,col=[],colN=0;
  const feed=async()=>{if(pos>=size)return false;const b=Math.min(size,pos+W),u=await read(pos,b);pos=b;buf=buf.slice(off)+pdfLat(u);off=0;return true};
  const chk=t=>{const m=pdfNorm(t).match(PDF_RE);return m?m[1]:null};
  const fin=async()=>{if(osm&&colN){const k=chk(await pdfInflate(col.join("")));if(k)return k}col=[];colN=0;osm=false;return null};
  for(;;){
    if(!inS){
      RS.lastIndex=off;const m=RS.exec(buf);
      if(m){const seg=buf.slice(off,m.index),k=chk(seg);if(k)return k;
        const d=seg.slice(-4096);osm=/\/Type\s*\/ObjStm/.test(d)&&/\/FlateDecode/.test(d)&&!/\/DecodeParms/.test(d);
        off=m.index+m[0].length;inS=true;continue}
      if(buf.length-off>LIM){const k=chk(buf.slice(off,buf.length-4096));if(k)return k;off=buf.length-4096}
      if(!(await feed()))return chk(buf.slice(off));
    }else{
      const j=buf.indexOf("endstream",off);
      if(j>=0){if(osm&&colN+(j-off)<=OSM){col.push(buf.slice(off,j));colN+=j-off}else if(osm)osm=false;off=j+9;inS=false;const k=await fin();if(k)return k;continue}
      const keep=Math.max(off,buf.length-16);if(osm){if(colN+(keep-off)<=OSM){col.push(buf.slice(off,keep));colN+=keep-off}else osm=false}off=keep;
      if(!(await feed()))return null;
    }
  }
}
const PDF_MSG=k=>"le PDF contient du code actif ou un fichier caché ("+({JavaScript:"JavaScript",JS:"JavaScript",Launch:"lancement de programme",EmbeddedFile:"fichier joint caché",EmbeddedFiles:"fichiers joints cachés",RichMedia:"contenu multimédia actif",ImportData:"import de données"}[k])+"). Réimprimez-le en PDF ou rescannez le document papier";
async function gScan(name,buf){
  const u=new Uint8Array(buf),e=gext(name),hx=(o,a)=>a.every((b,i)=>u[o+i]===b),asc=(o,t)=>[...t].every((c,i)=>u[o+i]===c.charCodeAt(0));
  if(GBIDI.test(name))return "le nom contient des caractères invisibles ou d’inversion d’écriture (technique utilisée pour déguiser un programme)";
  if(/\.(exe|dll|scr|bat|cmd|com|ps1|vbs|vbe|js|jse|wsf|hta|msi|lnk|jar|apk|sh|html?|svg|xml|zip|rar|7z|iso)\.[a-z0-9]+$/i.test(name))return "double extension suspecte dans le nom du fichier";
  if(hx(0,[0x4D,0x5A])||hx(0,[0x7F,0x45,0x4C,0x46])||asc(0,"#!"))return "le fichier est en réalité un programme exécutable";
  const lat=(a,b)=>{let t="";const n=Math.min(u.length,b);for(let i=a;i<n;i+=65536)t+=String.fromCharCode.apply(null,u.subarray(i,Math.min(n,i+65536)));return t};
  if(e==="pdf"){
    if(!lat(0,1024).includes("%PDF-"))return "ce n’est pas un vrai PDF (contenu d’un autre type)";
    const k=await pdfActif((a,b)=>Promise.resolve(u.subarray(a,b)),u.length);
    if(k)return PDF_MSG(k);
    return "";
  }
  if(e==="png")return hx(0,[0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A])?"":"ce n’est pas une vraie image PNG";
  if(e==="jpg"||e==="jpeg")return hx(0,[0xFF,0xD8,0xFF])?"":"ce n’est pas une vraie image JPEG";
  if(e==="webp")return asc(0,"RIFF")&&asc(8,"WEBP")?"":"ce n’est pas une vraie image WEBP";
  if(e==="txt"||e==="csv"){
    const head=u.subarray(0,Math.min(u.length,1048576));if(head.indexOf(0)>=0)return "le fichier texte contient des données binaires";
    if(hx(0,[0x50,0x4B,0x03,0x04])||asc(0,"%PDF"))return "le contenu ne correspond pas à un fichier texte";
    if(e==="csv"){const t=new TextDecoder().decode(head);if(/(^|[\n\r,;\t])\s*"?[=+\-@][^\n\r]*?(\||\bcmd\b|dde\s*\(|hyperlink\s*\(|webservice\s*\(|importxml\s*\(|msexcel|powershell)/i.test(t))return "le CSV contient des formules dangereuses (exécution de commandes à l’ouverture dans Excel)"}
    return "";
  }
  if(e==="docx"||e==="xlsx"||e==="pptx"){
    if(!hx(0,[0x50,0x4B,0x03,0x04]))return "ce n’est pas un vrai fichier "+e.toUpperCase();
    const names=[];let rels={};
    try{rels=await gUnzip(buf,n=>{names.push(n);return /\.rels$/i.test(n)&&names.length<5000})}catch(x){return "fichier Office illisible ou endommagé"}
    const dir={docx:"word/",xlsx:"xl/",pptx:"ppt/"}[e];
    if(!names.includes("[Content_Types].xml")||!names.some(n=>n.startsWith(dir)))return "le contenu ne correspond pas à un fichier "+e.toUpperCase();
    if(names.some(n=>/vbaProject\.bin$|vbaData\.xml$/i.test(n)))return "le document contient des macros (code VBA). Enregistrez-le sans macros ou en PDF";
    if(names.some(n=>/(^|\/)activeX\//i.test(n)))return "le document contient des contrôles ActiveX";
    if(names.some(n=>/oleObject\d*\.bin$|\.(exe|dll|scr|bat|cmd|com|ps1|vbs|vbe|js|jse|wsf|hta|msi|lnk|jar)$/i.test(n)))return "le document contient un objet ou un programme incorporé. Enregistrez-le en PDF";
    for(const [n,x] of Object.entries(rels)){if(/TargetMode\s*=\s*"External"/i.test(x)&&/Type\s*=\s*"[^"]*\/(attachedTemplate|oleObject|frame|subDocument|externalLinkPath)"/i.test(x))return "le document charge un modèle ou un objet depuis l’extérieur (technique d’attaque connue)"}
    return "";
  }
  if(e==="doc"||e==="xls"||e==="ppt"){
    if(!hx(0,[0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1]))return "ce n’est pas un vrai fichier "+e.toUpperCase()+" (ancien format Office)";
    const w=s=>[...s].map(c=>c+"\u0000").join(""),W=8<<20,has=x=>{for(let a=0;a<u.length;a+=W){if(lat(Math.max(0,a-256),a+W).includes(x))return true}return false},t={includes:has,slice:(a,b)=>lat(a,b)};
    if(t.includes(w("_VBA_PROJECT")))return "le document contient des macros (code VBA). Enregistrez-le au format récent (.docx, .xlsx, .pptx) sans macros, ou en PDF";
    if(t.includes(w("\u0001Ole10Native")))return "le document contient un objet incorporé (paquet OLE). Enregistrez-le en PDF";
    if(e==="xls"&&/\x85\x00[\x08-\x3f]\x00[\s\S]{4}[\x00-\x02]\x01/.test(t.slice(0,4e6)))return "le classeur contient une feuille de macros Excel 4.0";
    return "";
  }
  return "type de fichier non accepté";
}
async function gedUpload(items,meta,prev,opt){
  window.__envoi=true;try{return await gedUpload0(items,meta,prev,opt||{})}finally{window.__envoi=false}}
/* ===== 5.02 – Dépôt rapide : analyse avant l'envoi, 3 à 4 fichiers à la fois, lots de 500, reprise d'un dossier interrompu ===== */
const GLOT=500,GDEPMAX=20000,GSYS=/^(thumbs\.db|desktop\.ini|\.ds_store)$/i;
const gSysF=(n,rel)=>rel.length&&(n.startsWith(".")||n.startsWith("~$")||GSYS.test(n));
const gSeg=s=>String(s).replace(GBIDI,"").trim().slice(0,120);
/* dossier de destination déjà présent dans la GED (sans le créer) : null s'il n'existe pas encore */
function gDosTrouve(base,rel){let dos=base||null;for(const seg of rel){const nm=gSeg(seg);if(!nm)continue;const d=G.D.find(x=>(x.parent||null)===dos&&x.nom.toLowerCase()===nm.toLowerCase());if(!d)return undefined;dos=d.id}return dos}
/* Analyse avant l'envoi : rien n'est lu ni envoyé, seuls le nom, le type et la taille sont contrôlés */
function gAnalyse(items,prev){
  const A={ok:[],refus:[],deja:[],doub:[],sys:0,octets:0,n:items.length},vus=new Map(),max=gMaxF();
  for(const x of items){const f=x.f,rel=x.rel||[],lab=(rel.length?rel.join("/")+"/":"")+f.name;
    if(!prev&&gSysF(f.name,rel)){A.sys++;continue}
    const mime=GEXT[gext(f.name)];
    if(!mime){A.refus.push({lab,why:"type de fichier non accepté (."+(gext(f.name)||"sans extension")+")"});continue}
    if(!f.size){A.refus.push({lab,why:"fichier vide"});continue}
    if(f.size>max){A.refus.push({lab,why:Math.round(f.size/1048576)+" Mo, au-delà de la limite "+(gTel()?"sur téléphone (200 Mo) : déposez-le depuis un ordinateur":"de 1 Go")});continue}
    if(GBIDI.test(f.name)){A.refus.push({lab,why:"nom contenant des caractères invisibles ou d’inversion d’écriture"});continue}
    if(!prev){
      const dos=gDosTrouve(G.dos,rel);
      if(dos!==undefined&&G.F.some(y=>(y.dossier||null)===dos&&y.courant&&y.statut!=="corbeille"&&y.nom===f.name&&+y.taille===f.size)){A.deja.push(lab);continue}
      const cle=f.name.toLowerCase()+"|"+f.size;
      if(vus.has(cle)){A.doub.push({lab,av:vus.get(cle)})}else vus.set(cle,lab);
      const ail=G.F.find(y=>y.courant&&y.statut!=="corbeille"&&y.nom===f.name&&+y.taille===f.size);
      if(ail&&!A.doub.some(d=>d.lab===lab))A.doub.push({lab,av:"déjà dans la GED : "+(gpath(ail.dossier).map(d=>d.nom).concat(ail.nom).join(" › "))});
    }
    A.ok.push(x);A.octets+=f.size}
  return A}
function gAnalyseHTML(A){
  const lots=Math.ceil(A.ok.length/GLOT),li=(L,f)=>L.slice(0,25).map(f).join("")+(L.length>25?`<li class="mu">… et ${L.length-25} autre(s)</li>`:"");
  return `<div class="gres" role="status"><div class="gres-k"><span><b>${A.ok.length}</b> à envoyer</span><span><b>${gsz(A.octets)}</b></span>${A.deja.length?`<span class="ok"><b>${A.deja.length}</b> déjà déposé(s)</span>`:""}${A.refus.length?`<span class="er"><b>${A.refus.length}</b> refusé(s)</span>`:""}${A.doub.length?`<span class="wa"><b>${A.doub.length}</b> doublon(s) possible(s)</span>`:""}</div>
  ${A.deja.length?`<div class="mu">Reprise : ${A.deja.length} fichier(s) sont déjà dans la GED au même endroit (même nom, même taille), par exemple lors d’un envoi interrompu : ils ne seront pas renvoyés.</div>`:""}
  ${lots>1?`<div class="mu">Envoi découpé automatiquement en ${lots} lots de ${GLOT} fichiers au plus.</div>`:""}
  ${A.sys?`<div class="mu">${A.sys} fichier(s) système ignoré(s) (Thumbs.db, fichiers temporaires…).</div>`:""}
  ${A.refus.length?`<details class="gres-d"><summary>Fichiers refusés et pourquoi (${A.refus.length})</summary><ul>${li(A.refus,r=>`<li><b>${esc(r.lab)}</b> : ${esc(r.why)}</li>`)}</ul></details>`:""}
  ${A.doub.length?`<details class="gres-d"><summary>Doublons possibles (${A.doub.length})</summary><div class="mu">Même nom et même taille. L’empreinte est vérifiée à l’envoi : un fichier strictement identique n’est jamais déposé deux fois.</div><ul>${li(A.doub,d=>`<li><b>${esc(d.lab)}</b> · ${esc(d.av)}</li>`)}</ul></details>`:""}
  ${A.n&&!A.ok.length?`<div class="mu" style="color:var(--er)"><b>Aucun fichier à envoyer.</b></div>`:""}</div>`}
/* affichage de l'analyse dans la fenêtre de dépôt */
function gAnalyseMaj(){const out=$("#g_res");if(!out)return;const inp=$("#g_files"),fs=G.drop||[...((inp&&inp.files)||[])].map(x=>({f:x,rel:(x.webkitRelativePath||"").split("/").slice(0,-1)}));
  const prev=$("[data-g='ver-go']")?gfile(($("[data-g='ver-go']").dataset.id)):null;
  if(!fs.length){out.innerHTML="";G.ana=null;return}
  if(fs.length>GDEPMAX){out.innerHTML=`<div class="gres"><b style="color:var(--er)">${fs.length} fichiers : c’est au-delà de ${GDEPMAX.toLocaleString("fr-FR")} fichiers par dépôt.</b><div class="mu">Déposez les sous-dossiers un par un.</div></div>`;G.ana=null;return}
  G.ana=gAnalyse(fs,prev);out.innerHTML=gAnalyseHTML(G.ana);
  const b=$("[data-g='depot-go'],[data-g='ver-go']");if(b){b.textContent=G.ana.ok.length?"Déposer "+(G.ana.ok.length>1?G.ana.ok.length+" fichiers":"le fichier"):"Déposer";b.disabled=!G.ana.ok.length}}
/* progression : une ligne lisible et une barre */
function gProg(S){const out=$("#g_prog");if(!out)return;const fait=S.ok+S.err+S.dup,pc=S.tot?Math.floor((fait+S.part)/S.tot*100):0;
  let reste="";if(fait>=3&&S.t0){const v=(Date.now()-S.t0)/Math.max(1,fait+S.part),r=Math.round(v*(S.tot-fait-S.part)/60000);reste=r<1?" · moins d’une minute restante":" · environ "+r+" min restante(s)"}
  out.innerHTML=`<progress max="100" value="${pc}" style="width:100%" aria-label="Progression du dépôt"></progress><div><b>${fait} / ${S.tot}</b> traité(s)${S.lots>1?" · lot "+S.lot+" / "+S.lots:""}${S.enc?" · "+S.enc+" en cours":""}${S.err?" · "+S.err+" refusé(s)":""}${reste}</div>${S.msg?`<div class="mu gprog-l">${esc(S.msg)}</div>`:""}`}
async function gedUpload0(items,meta,prev,opt){
  const sb=gsb(),errs=[],dirs={},rows=[],shas=new Set();let skip=0,anc=0,deja=0;
  /* analyse : fichiers système, type, taille, et (dépôt de dossier) fichiers déjà présents au même endroit */
  const A=gAnalyse(items,prev);skip=A.sys;A.refus.forEach(r=>errs.push(r.lab+" : "+r.why));if(opt.reprise){deja=A.deja.length}else A.deja.forEach(l=>{const x=items.find(y=>((y.rel||[]).length?y.rel.join("/")+"/":"")+y.f.name===l);if(x)A.ok.push(x)});
  const L=A.ok,pf=gProfilEnvoi(),PAR=pf.lent?3:4,S={ok:0,err:0,dup:0,part:0,enc:0,tot:L.length,lot:1,lots:Math.max(1,Math.ceil(L.length/GLOT)),t0:Date.now(),msg:""};
  const say=t=>{S.msg=t;gProg(S)};if(L.length>1)gProg(S);
  /* dossiers créés une seule fois, même quand plusieurs fichiers du même dossier partent en même temps */
  const dossier=async rel=>{let dos=prev?prev.dossier:G.dos,key="";for(const seg of rel){const nm=gSeg(seg);if(!nm)continue;key+="/"+nm.toLowerCase();const par=dos;if(!dirs[key])dirs[key]=gFolder(par,nm);dos=await dirs[key]}return dos};
  const ligne=(f,mime,sha,path,dos)=>{const row={stockage:"r2",service_id:G.srv,dossier:dos||null,nom:f.name,mime,taille:f.size,sha256:sha,chemin:path,description:meta.description||"",annee:meta.annee||null,cat:meta.cat||"",confidentiel:!!meta.confidentiel};
    if(prev){row.lignee=prev.lignee;row.description=prev.description||"";row.annee=prev.annee||null;row.cat=prev.cat||"";row.confidentiel=!!prev.confidentiel}return row};
  const enregistrer=async(row,path)=>{const ins=await sb.from("ged_fichiers").insert(row).select(GCOLS);
    if(ins.error){try{await gR2("annuler",{chemin:path})}catch(e){}throw new Error(ins.error.message||"enregistrement refusé")}
    const nv=(ins.data||[])[0];if(nv){G.F.push(nv);rows.push(nv)}};
  const doublon=(sha,lab)=>{if(!sha)return false;const du=G.F.find(x=>x.sha256===sha&&x.statut!=="corbeille"&&x.courant);if(du){errs.push(lab+" : fichier identique déjà présent (« "+du.nom+" »)");return true}
    if(shas.has(sha)){errs.push(lab+" : fichier identique à un autre fichier de cet envoi");return true}shas.add(sha);return false};
  /* un petit fichier : lecture, contrôle, empreinte, envoi, contrôle serveur, enregistrement */
  const petit=async x=>{const f=x.f,rel=x.rel||[],mime=GEXT[gext(f.name)],lab=(rel.length?rel.join("/")+"/":"")+f.name;
    const buf=await f.arrayBuffer();if(L.length===1)say("Contrôle de sécurité : "+lab+"…");
    const bad=await gScan(f.name,buf);if(bad){errs.push(lab+" : refusé pour votre sécurité — "+bad+".");gj0("refus_securite",lab+" : "+bad);return 0}
    const sha=await gsha(buf);if(doublon(sha,lab))return 2;
    const dos=await dossier(rel);
    const dep=await gR2("depot",{service_id:G.srv,mime,taille:buf.byteLength}),path=dep.chemin;
    const up=await gPut(dep.url,new Blob([buf],{type:mime}),mime,pc=>{if(L.length===1)say("Envoi : "+lab+" — "+pc+" %")},t=>say(t||"Connexion perdue : l’envoi reprendra automatiquement dès son retour"),dep.entetes);
    if(!up.ok)throw new Error("envoi refusé par le stockage ("+up.status+")");
    const vr=await gR2("verifier",{chemin:path,mime,taille:f.size,nom:f.name,sha256:sha||""});if(vr&&vr.ancien)anc++;
    await enregistrer(ligne(f,mime,sha,path,dos),path);return 1};
  /* un gros fichier : lecture par tranches et envoi en morceaux (déjà parallèle) */
  const gros=async x=>{const f=x.f,rel=x.rel||[],mime=GEXT[gext(f.name)],lab=(rel.length?rel.join("/")+"/":"")+f.name,dit=t=>say(lab+" — "+t);
    const {bad,sha}=await gScanGros(f,pc=>dit("Contrôle et empreinte ("+pc+" %)"));
    if(bad){errs.push(lab+" : refusé pour votre sécurité — "+bad+".");gj0("refus_securite",lab+" : "+bad);return 0}
    if(doublon(sha,lab))return 2;const dos=await dossier(rel);
    const path=await gEnvoiMorceaux(f,mime,G.srv,(pc,mo)=>{S.part=pc/100;dit(`Envoi (${pc} %, ${mo} / ${Math.round(f.size/1048576)} Mo) — gardez ${gTel()?"l’application ouverte":"cet onglet ouvert"}`)},dit);S.part=0;
    dit("Contrôle de sécurité par le serveur…");const vr=await gR2("verifier",{chemin:path,mime,taille:f.size,nom:f.name,sha256:sha});if(vr&&vr.ancien)anc++;
    await enregistrer(ligne(f,mime,sha,path,dos),path);return 1};
  const fin=(r,lab)=>{if(r===1)S.ok++;else if(r===2)S.dup++;else S.err++;gProg(S)};
  const PETIT=Math.min(pf.seuil,16*1048576),garde=e=>{e.preventDefault();e.returnValue=""};
  if(L.length>1)addEventListener("beforeunload",garde);const wl=L.length>1?await gEveil():null;G.stop=false;
  try{
    for(let a=0;a<L.length&&!G.stop;a+=GLOT){S.lot=a/GLOT+1;const lot=L.slice(a,a+GLOT),pt=lot.filter(x=>x.f.size<=PETIT),gr=lot.filter(x=>x.f.size>PETIT);
      /* petits fichiers : 3 à 4 en même temps (selon la connexion) */
      let k=0;const ouvrier=async()=>{while(k<pt.length&&!G.stop){const x=pt[k++],lab=((x.rel||[]).length?x.rel.join("/")+"/":"")+x.f.name;S.enc++;if(L.length>1)say(lab);
          let r=0;try{r=await petit(x)}catch(e){errs.push(lab+" : "+(e.message||e))}S.enc--;fin(r,lab)}};
      await Promise.all(Array.from({length:Math.min(PAR,pt.length)},ouvrier));
      /* fichiers plus lourds : un à la fois (chacun part déjà en plusieurs morceaux simultanés) */
      for(const x of gr){if(G.stop)break;const lab=((x.rel||[]).length?x.rel.join("/")+"/":"")+x.f.name;S.enc=1;let r=0;
        try{r=x.f.size>pf.seuil?await gros(x):await petit(x)}catch(e){errs.push(lab+" : "+(e.message||e))}S.enc=0;fin(r,lab)}}
  }finally{if(L.length>1)removeEventListener("beforeunload",garde);try{wl&&wl.release()}catch(x){}}
  const arret=G.stop?L.length-(S.ok+S.err+S.dup):0;G.stop=false;
  return {ok:S.ok,errs,skip,anc,deja,arret,nd:Object.keys(dirs).length,rows};
}
/* lecture d'un dossier glissé sur la page (avec ses sous-dossiers) */
async function gWalk(en,rel,out){
  if(out.length>GDEPMAX)return;
  if(en.isFile){const f=await new Promise((r,j)=>en.file(r,j));out.push({f,rel});return}
  if(en.isDirectory){const rd=en.createReader(),sub=[...rel,en.name];for(;;){const b=await new Promise((r,j)=>rd.readEntries(r,j));if(!b.length)break;for(const c of b)await gWalk(c,sub,out)}}
}
/* ===== Gros fichiers (ordinateur, jusqu'à 1 Go) ===== */
/* SHA-256 calculé par tranches : la mémoire utilisée reste faible, quelle que soit la taille du fichier */
function Sha256(){const H=this.h=new Int32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);this.b=new Uint8Array(64);this.n=0;this.len=0;this.w=new Int32Array(64)}
Sha256.K=new Int32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
Sha256.prototype.blk=function(d,o){const w=this.w,K=Sha256.K,H=this.h;for(let i=0;i<16;i++,o+=4)w[i]=(d[o]<<24)|(d[o+1]<<16)|(d[o+2]<<8)|d[o+3];
  for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3))+w[i-7]+(((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10))+w[i-16]|0}
  let a=H[0],b=H[1],c=H[2],e=H[3],f=H[4],g=H[5],h=H[6],k=H[7];
  for(let i=0;i<64;i++){const t1=k+(((f>>>6)|(f<<26))^((f>>>11)|(f<<21))^((f>>>25)|(f<<7)))+((f&g)^(~f&h))+K[i]+w[i]|0,t2=(((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10)))+((a&b)^(a&c)^(b&c))|0;k=h;h=g;g=f;f=e+t1|0;e=c;c=b;b=a;a=t1+t2|0}
  H[0]=H[0]+a|0;H[1]=H[1]+b|0;H[2]=H[2]+c|0;H[3]=H[3]+e|0;H[4]=H[4]+f|0;H[5]=H[5]+g|0;H[6]=H[6]+h|0;H[7]=H[7]+k|0};
Sha256.prototype.update=function(d){let i=0;this.len+=d.length;if(this.n){while(this.n<64&&i<d.length)this.b[this.n++]=d[i++];if(this.n<64)return this;this.blk(this.b,0);this.n=0}
  for(;i+64<=d.length;i+=64)this.blk(d,i);while(i<d.length)this.b[this.n++]=d[i++];return this};
Sha256.prototype.hex=function(){const L=this.len*8,p=new Uint8Array(((this.n<56)?64:128)-this.n);p[0]=0x80;const hi=Math.floor(L/4294967296),lo=L>>>0,q=p.length;
  p[q-8]=hi>>>24;p[q-7]=hi>>>16;p[q-6]=hi>>>8;p[q-5]=hi;p[q-4]=lo>>>24;p[q-3]=lo>>>16;p[q-2]=lo>>>8;p[q-1]=lo;this.update(p);
  return Array.from(this.h,x=>(x>>>0).toString(16).padStart(8,"0")).join("")};
/* Contrôle de sécurité + empreinte en un seul passage, par tranches de 8 Mo */
async function gScanGros(f,onp){
  const e=gext(f.name),T=8<<20,sh=new Sha256(),head=await f.slice(0,1<<20).arrayBuffer();
  if(e!=="pdf"){const bad=await gScan(f.name,head);if(bad)return {bad};
    if(/^(docx|xlsx|pptx|doc|xls|ppt)$/.test(e)){const buf=await f.arrayBuffer(),b2=await gScan(f.name,buf);if(b2)return {bad:b2};return {sha:await gsha(buf)||new Sha256().update(new Uint8Array(buf)).hex()}}}
  else{const bad=await gScan(f.name,head);if(bad)return {bad}}   /* premier Mo : contrôle habituel (en-tête, nom, code actif) ; la suite est lue par tranches ci-dessous */
  if(e==="pdf"){let last=-1;
    const k=await pdfActif(async(a,b)=>{const u=new Uint8Array(await f.slice(a,b).arrayBuffer());sh.update(u);const pc=Math.floor(b/f.size*100);if(pc!==last){last=pc;onp&&onp(pc)}await new Promise(r=>setTimeout(r,0));return u},f.size,T);
    if(k)return {bad:PDF_MSG(k)};
    return {bad:"",sha:sh.hex()}}
  let last=-1;
  for(let a=0;a<f.size;a+=T){sh.update(new Uint8Array(await f.slice(a,Math.min(f.size,a+T)).arrayBuffer()));const pc=Math.floor(Math.min(f.size,a+T)/f.size*100);if(pc!==last){last=pc;onp&&onp(pc)}await new Promise(r=>setTimeout(r,0))}
  return {bad:"",sha:sh.hex()};
}
/* Envoi en morceaux (4.72) : 5 Mo et 2 à la fois sur téléphone ou connexion lente, 16 Mo et 3 à la fois sinon ;
   un morceau figé 45 s est relancé, chaque morceau est réessayé jusqu'à 6 fois, l'envoi attend le retour du réseau ;
   seul le morceau en cours est renvoyé après une coupure (les autres sont déjà dans le stockage). */
async function gEnvoiMorceaux(f,mime,srv,onp,info){
  const pf=gProfilEnvoi(),wl=await gEveil();
  const dep=await gR2("depot_mp",{service_id:srv,mime,taille:f.size,part_mo:pf.mo}),P=dep.part,n=dep.urls.length,charge=new Array(n).fill(0);
  let fini=0,erreur=null,suiv=0,last=-1;
  const maj=()=>{const t=charge.reduce((a,b)=>a+b,0),pc=Math.min(100,Math.floor(t/f.size*100));if(pc!==last){last=pc;onp&&onp(pc,Math.round(t/1048576))}};
  const garde=e=>{e.preventDefault();e.returnValue=""};addEventListener("beforeunload",garde);
  const un=async i=>{const b=f.slice(i*P,Math.min(f.size,(i+1)*P));
    for(let essai=1;essai<=6;essai++){await gAttendreReseau(info&&(()=>info("Connexion perdue : l’envoi reprendra automatiquement dès son retour")));
      const r=await gPut1(dep.urls[i],b,"",(pc,lu)=>{charge[i]=lu||0;maj()},dep.entetes);
      if(r.ok){charge[i]=b.size;maj();return}charge[i]=0;maj();
      if(!r.reseau&&r.status!==500&&r.status!==503)throw new Error("le stockage a refusé le morceau "+(i+1)+" / "+n+" ("+r.status+")");
      if(essai<6){if(info)info("Connexion instable : nouvel essai du morceau "+(i+1)+" / "+n+"…");await new Promise(z=>setTimeout(z,[0,2000,5000,10000,20000,30000][essai]))}}
    throw new Error("le morceau "+(i+1)+" / "+n+" n’a pas pu être envoyé après 6 essais (connexion trop instable : réessayez avec une meilleure connexion)")};
  const ouvrier=async()=>{while(!erreur&&suiv<n){const i=suiv++;try{await un(i);fini++}catch(e){erreur=e}}};
  try{
    await Promise.all(Array.from({length:Math.min(pf.par,n)},ouvrier));
    if(erreur)throw erreur;
    await gR2("fin_mp",{chemin:dep.chemin,uploadId:dep.uploadId,taille:f.size,part_mo:P/1048576});
    return dep.chemin;
  }catch(e){try{await gR2("annuler_mp",{chemin:dep.chemin,uploadId:dep.uploadId})}catch(x){}throw e}
  finally{removeEventListener("beforeunload",garde);try{wl&&wl.release()}catch(x){}}
}
const GLOURD=200*1024*1024,gLourd=f=>(+f.taille||0)>GLOURD;
/* 5.03 : les fichiers chiffrés ne s'ouvrent qu'avec leur clé, envoyée dans les en-têtes : plus de lien direct ouvert par le navigateur.
   Gros fichiers (> 200 Mo) : lecture en flux, écrite directement sur le disque quand le navigateur le permet (Chrome, Edge),
   sinon rassemblée en mémoire puis proposée à l'enregistrement. */
async function gLienDirect(f,usage){const d=await gR2("lien",{chemin:f.chemin,usage:usage||"consultation"});return {url:d.url,h:d.entetes||{}}}
async function gedOuvrirLourd(f){
  gDlg(`<h2>${esc(f.nom)}</h2><p>Fichier volumineux (${gsz(+f.taille||0)}) : il ne peut pas être affiché dans l’application. Téléchargez-le pour l’ouvrir avec le logiciel adapté.</p><div class="acts"><button class="pri" data-g="dl" data-id="${esc(f.id)}">Télécharger</button><button data-a="close">Fermer</button></div>`)}
async function gedTelechargerLourd(f){
  const T=+f.taille||0;let fh=null;
  if(window.showSaveFilePicker&&!gTel()){try{fh=await window.showSaveFilePicker({suggestedName:f.nom})}catch(e){if(e&&e.name==="AbortError")return;fh=null}}
  toast("Préparation du téléchargement…");const jd=await gDlDebut(f," (gros fichier)");
  try{await gedTelechargerLourdFlux(f,T,fh,jd);gDlFin(jd,"terminé (100 %)")}catch(e){gDlFin(jd,"interrompu à "+jd.pc+" %"+gDlMotif(e));throw e}}
async function gedTelechargerLourdFlux(f,T,fh,jd){const {url,h}=await gLienDirect(f,"telechargement");
  const r=await fetch(url,{headers:h,cache:"no-store"});if(!r.ok||!r.body)throw new Error("fichier introuvable ("+r.status+")");
  let last=-1;const pr=n=>{jd.pc=gPc(n,T);const pc=T?Math.min(99,Math.floor(n/T*100)):-1;if(pc!==last&&pc%5===0){last=pc;toast("Téléchargement… "+pc+" % ("+gsz(n)+" / "+gsz(T)+") — gardez la page ouverte")}};
  if(fh){const w=await fh.createWritable();try{const rd=r.body.getReader();let n=0;for(;;){const {done,value}=await rd.read();if(done)break;await w.write(value);n+=value.length;pr(n)}
      if(T&&n!==T)throw new Error("téléchargement incomplet");await w.close();toast("Fichier enregistré ("+gsz(n)+").")}catch(e){try{await w.abort()}catch(x){}throw e}return}
  const b=await gLire(r,T,(pc,n)=>pr(n),f.mime);if(T&&b.size!==T)throw new Error("téléchargement incomplet");return gOffer(b,f.nom,"Téléchargement")}
/* Envoi direct vers le stockage avec suivi de la progression (les gros fichiers prennent plusieurs minutes en 4G) */
/* 4.72 – réseau : profil d'envoi selon l'appareil et la connexion (téléphone, 2G/3G, économiseur de données : petits morceaux, 2 à la fois) */
function gProfilEnvoi(){const c=navigator.connection||{},lent=gTel()||!!c.saveData||/(^|-)2g|3g/.test(c.effectiveType||"")||(c.downlink>0&&c.downlink<0.7);
  return lent?{mo:5,par:2,seuil:16*1048576,lent:true}:{mo:16,par:3,seuil:GBIG,lent:false}}
/* attente du retour de la connexion (10 minutes au plus) avant de réessayer un envoi */
function gAttendreReseau(info){if(navigator.onLine!==false)return Promise.resolve();if(info)info();
  return new Promise(r=>{const f=()=>{removeEventListener("online",f);clearTimeout(t);setTimeout(r,1500)},t=setTimeout(f,600000);addEventListener("online",f)})}
/* écran maintenu allumé pendant un envoi (un téléphone en veille coupe le réseau de la page) */
async function gEveil(){try{if(navigator.wakeLock&&document.visibilityState==="visible")return await navigator.wakeLock.request("screen")}catch(e){}return null}
/* un PUT vers le stockage, interrompu s'il ne progresse plus pendant 45 s (connexion figée) */
function gPut1(url,blob,mime,onp,h){return new Promise(res=>{const x=new XMLHttpRequest();let last=-1,vu=Date.now(),fige=false;x.open("PUT",url);if(mime)x.setRequestHeader("content-type",mime);if(h)for(const k in h)x.setRequestHeader(k,h[k]);
  const w=setInterval(()=>{if(Date.now()-vu>45000){fige=true;x.abort()}},5000),fin=v=>{clearInterval(w);res(v)};
  x.upload.onprogress=e=>{vu=Date.now();if(!e.lengthComputable||!onp)return;const p=Math.floor(e.loaded/e.total*100);if(p!==last){last=p;onp(p,e.loaded)}};
  x.onload=()=>fin({ok:x.status>=200&&x.status<300,status:x.status,reseau:false});x.onerror=()=>fin({ok:false,status:"réseau interrompu",reseau:true});
  x.onabort=()=>fin({ok:false,status:fige?"connexion figée":"envoi interrompu",reseau:true});x.ontimeout=()=>fin({ok:false,status:"délai dépassé",reseau:true});x.send(blob)})}
/* envoi simple avec reprise : jusqu'à 4 essais en cas de coupure réseau (le lien signé reste valable 1 h) */
async function gPut(url,blob,mime,onp,info,h){let r;for(let essai=1;essai<=4;essai++){await gAttendreReseau(info);r=await gPut1(url,blob,mime,onp,h);
  if(r.ok||!r.reseau)return r;if(essai<4){if(info)info("Connexion instable : nouvel essai ("+(essai+1)+" / 4)…");await new Promise(z=>setTimeout(z,[0,2000,6000,15000][essai]))}}return r}
/* 5.07 : lien de lecture d'un document gardé 4 minutes en mémoire (jamais sur l'appareil) : rouvrir le même document est immédiat.
   Le serveur n'inscrit de toute façon qu'une consultation par document et par période de 10 minutes. */
const GLIENS=new Map(),gLienCle=(a,o)=>a==="lien"&&o&&o.chemin&&!o.telecharger&&(!o.usage||o.usage==="consultation")?o.chemin+"|"+(o.lecture?1:0):"";
const gLienOubli=ch=>{for(const k of [...GLIENS.keys()])if(k.startsWith(ch+"|"))GLIENS.delete(k)};
let gR2pc=0;function gR2Pre(){if(gR2pc++)return;try{const l=document.createElement("link");l.rel="preconnect";l.href="https://f92edec61ff92d382d5b06cca034e830.r2.cloudflarestorage.com";l.crossOrigin="anonymous";document.head.appendChild(l)}catch(e){}}
async function gR2(action,o){const kL=gLienCle(action,o),mL=kL&&GLIENS.get(kL);if(mL&&Date.now()-mL.t<240000)return mL.d;if(kL)GLIENS.delete(kL);const d=await gR2Brut(action,o);if(kL&&d&&d.url){GLIENS.set(kL,{t:Date.now(),d});if(GLIENS.size>40)GLIENS.delete(GLIENS.keys().next().value)}return d}
async function gR2Brut(action,o){if(action==="lien"&&o&&G.AV&&(G.F||[]).some(x=>x.chemin===o.chemin&&gAvBloque(x)))throw new Error("ce fichier a été bloqué par l’antivirus (virus détecté). Seul un administrateur peut le supprimer.");const {data,error}=await gsb().functions.invoke("ged-r2",{body:Object.assign({action,ssec:1},o)});
  if(error){let m=error.message||"service indisponible";try{const j=await error.context.json();if(j&&j.erreur)m=j.erreur}catch(e){}throw new Error(m)}
  if(data&&data.erreur)throw new Error(data.erreur);return data}
/* lecture d'une réponse avec pourcentage (onp(pc,octets,total)) */
async function gLire(r,T,onp,mime){if(!onp||!r.body)return await r.blob();T=+r.headers.get("content-length")||T||0;
  const rd=r.body.getReader(),parts=[];let n=0,last=-1;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;const pc=T?Math.min(99,Math.floor(n/T*100)):-1;if(pc!==last){last=pc;onp(pc,n,T)}}
  return new Blob(parts,{type:mime||r.headers.get("content-type")||""})}
async function gblob(f,onp,sig,usage){
  if(f.stockage!=="supabase"){try{const d=await gR2("lien",{chemin:f.chemin,usage:usage||"consultation"});const r=await fetch(d.url,{cache:"no-store",signal:sig,headers:d.entetes||{}});if(r.ok)return await gLire(r,+f.taille,onp);if(f.stockage==="r2")throw new Error("fichier introuvable ("+r.status+")")}catch(e){if(f.stockage==="r2")throw e}}
  const {data,error}=await gsb().storage.from("ged").download(f.chemin);if(error||!data)throw new Error((error&&error.message)||"fichier introuvable");return data}
function gj0(action,detail){try{console.warn("GED – dépôt refusé :",detail)}catch(e){}}
/* 4.96 : pour les fichiers du stockage R2, consultations et téléchargements sont inscrits par le serveur au moment où il délivre le lien */
/* 5.03c : une vérification d'intégrité laisse deux lignes au journal : la lecture, inscrite par le serveur (ged-r2, impossible à contourner),
   puis le résultat (« · conforme » ou « · NON CONFORME »), inscrit par la page. Le journal garde les deux ; l'affichage n'en montre qu'une,
   celle du résultat, quand elle suit la lecture du même fichier par la même personne dans les 2 minutes. */
const GVRES=/ · (conforme|NON CONFORME)$/;
/* 5.05 : un téléchargement laisse aussi deux lignes : la remise du lien (serveur) puis son issue (page) : « · terminé (100 %) »,
   « · annulé à 45 % » ou « · interrompu à 62 % (motif) ». L'affichage ne garde que la ligne de l'issue quand elle suit la remise
   du lien du même fichier à la même personne (2 minutes pour une vérification, 3 heures pour un téléchargement). */
const GDRES=/ · (terminé|annulé|interrompu)(?=[ (]|$)[^·]*$/;
const GRES={verification:[GVRES,120000],telechargement:[GDRES,3*3600000]};
const gEstRes=j=>!!(GRES[j.action]&&GRES[j.action][0].test(j.detail||""));
function gLib(j){const m=j&&j.action==="telechargement"&&String(j.detail||"").match(GDRES);return m?"Téléchargement "+m[1]:(GACT[j.action]||j.action)}
function gjFusion(L){if(!Array.isArray(L)||!L.length)return L||[];
  const res=L.filter(gEstRes);if(!res.length)return L;
  const cache=new Set(),serv=L.filter(j=>GRES[j.action]&&!gEstRes(j));
  res.slice().sort((x,y)=>Date.parse(x.t)-Date.parse(y.t)).forEach(r=>{const tr=Date.parse(r.t),max=GRES[r.action][1];let best=null,bt=-Infinity;
    serv.forEach(j=>{if(cache.has(j)||j.action!==r.action||j.fichier!==r.fichier||j.user_id!==r.user_id)return;const t=Date.parse(j.t);if(t<=tr&&tr-t<=max&&t>bt){best=j;bt=t}});
    if(best)cache.add(best)});
  return L.filter(j=>!cache.has(j))}
/* 5.05 : issue de chaque téléchargement inscrite au journal. Si la page est fermée en cours de route, l'issue « interrompu (page fermée) »
   est envoyée au moment de la fermeture (requête « keepalive »). */
let gDlEnCours=null;
const gPc=(n,T)=>T>0?Math.max(0,Math.min(100,Math.floor(n/T*100))):0;
async function gDlDebut(f,extra){let tok="";try{const r=await gsb().auth.getSession();tok=(r&&r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){}
  const d={f,extra:extra||"",pc:0,tok,fini:false};gDlEnCours=d;return d}
const gDlDetail=(d,etat)=>String(d.f.nom+(d.extra||"")).slice(0,220)+" · "+etat;
function gDlFin(d,etat){if(!d||d.fini)return;d.fini=true;if(gDlEnCours===d)gDlEnCours=null;
  try{gsb().from("ged_journal").insert({action:"telechargement",service_id:d.f.service_id,fichier:d.f.id,detail:gDlDetail(d,etat)}).then(()=>{},()=>{})}catch(e){}}
const gDlMotif=x=>{const m=String((x&&x.message)||x||"").replace(/\s+/g," ").trim();return m?" ("+m.slice(0,60)+")":""};
addEventListener("pagehide",()=>{const d=gDlEnCours;if(!d||d.fini||!d.tok)return;d.fini=true;gDlEnCours=null;
  try{const c=window.SB_CONFIG||{},h={apikey:c.key,authorization:"Bearer "+d.tok,"content-type":"application/json",prefer:"return=minimal"};
    try{if(typeof devId==="function")h["x-client-info"]="nita-archives/"+devId()}catch(e){}
    fetch(c.url+"/rest/v1/ged_journal",{method:"POST",keepalive:true,headers:h,body:JSON.stringify({action:"telechargement",service_id:d.f.service_id,fichier:d.f.id,detail:gDlDetail(d,"interrompu à "+d.pc+" % (page fermée)")})})}catch(e){}});
function gj(action,f,detail){if((action==="consultation"||action==="telechargement")&&f&&f.stockage!=="supabase")return;try{gsb().from("ged_journal").insert({action,service_id:f.service_id,fichier:f.id,detail:detail||f.nom}).then(()=>{},()=>{})}catch(e){}}
/* ---- conversion en PDF ---- */
async function gUnzip(buf,want){
  const u=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder(),out={};let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("fichier illisible");
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);
  for(let i=0;i<n&&p+46<=u.length;i++){if(dv.getUint32(p,true)!==0x02014b50)break;
    const m=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=td.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(!want(name))continue;const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u.subarray(ds,ds+cs);
    if(m===0)out[name]=td.decode(raw);
    else if(m===8){if(!window.DecompressionStream)throw new Error("ce navigateur est trop ancien pour convertir ce format");out[name]=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()}}
  return out;
}
const gxml=s=>s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,"&");
const gParas=(x,p,t)=>(x.match(new RegExp("<"+p+"[ >][\\s\\S]*?</"+p+">","g"))||[]).map(s=>{let o="";s.replace(new RegExp("<"+t+"(?: [^>]*)?>([\\s\\S]*?)</"+t+">|<w:tab/>|<(?:w|a):br[^>]*/>","g"),(m,c)=>{o+=c!==undefined?gxml(c):m.indexOf("tab")>0?"    ":"\n";return ""});return o}).filter(s=>s.trim());
async function gImgPdf(b){
  const u=URL.createObjectURL(b),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=()=>j(new Error("image illisible"));im.src=u});
  const k=Math.min(1,2200/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*k)),h=Math.max(1,Math.round(im.naturalHeight*k)),c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);URL.revokeObjectURL(u);
  const d=atob(c.toDataURL("image/jpeg",0.9).split(",")[1]),land=w>h,PW=land?841.89:595.28,PH=land?595.28:841.89,M=28,s=Math.min((PW-2*M)/w,(PH-2*M)/h),dw=w*s,dh=h*s,cs=`q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${((PW-dw)/2).toFixed(2)} ${((PH-dh)/2).toFixed(2)} cm /Im1 Do Q`;
  const out=[],off=[];let len=0;const push=t=>{out.push(t);len+=t.length},obj=(i,t)=>{off[i]=len;push(i+" 0 obj\n"+t+"\nendobj\n")};
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4,`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${d.length} >>\nstream\n${d}\nendstream`);
  obj(5,`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  const xr=len;push("xref\n0 6\n0000000000 65535 f \n");for(let i=1;i<6;i++)push(String(off[i]).padStart(10,"0")+" 00000 n \n");push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
  const s3=out.join(""),u8=new Uint8Array(s3.length);for(let i=0;i<s3.length;i++)u8[i]=s3.charCodeAt(i)&255;return new Blob([u8],{type:"application/pdf"});
}
async function gPdfOf(f,b,usage){
  b=b||await gblob(f,null,null,usage||"consultation");const k=gkind(f),e=gext(f.nom),fn=f.nom.replace(/\.[a-z0-9]+$/i,"")+".pdf";
  if(k==="PDF")return {blob:new Blob([b],{type:"application/pdf"}),fn:f.nom,same:true};
  if(k==="IMG")return {blob:await gImgPdf(b),fn};
  let note="";const sections=[];
  if(e==="txt"||e==="csv")note=(await b.text()).slice(0,400000);
  else if(e==="xlsx"||e==="xls"){
    if(!await libX()||!window.XLSX)throw new Error("le module Excel n’a pas pu être chargé : vérifiez la connexion");
    const wb=await xlsxSafe(await b.arrayBuffer(),false);
    wb.SheetNames.forEach(nm=>{const rows=wb.Sheets[nm].filter(r=>r.some(c=>String(c).trim())),nc=Math.min(8,Math.max(0,...rows.map(r=>r.length)));
      if(!nc)return sections.push({titre:"Feuille « "+nm+" »",cols:[],head:[],rows:[]});
      const line=r=>{const o=[];for(let i=0;i<nc;i++)o.push(String(r[i]==null?"":r[i]).slice(0,300));return o};
      sections.push({titre:"Feuille « "+nm+" »"+(rows.some(r=>r.length>8)?" (8 premières colonnes)":""),cols:Array.from({length:nc},()=>({w:515.28/nc})),head:line(rows[0]),rows:rows.slice(1,3000).map(line)})});
  }
  else if(e==="docx"){const z=await gUnzip(await b.arrayBuffer(),n=>n==="word/document.xml");if(!z["word/document.xml"])throw new Error("document Word illisible");note=gParas(z["word/document.xml"],"w:p","w:t").join("\n")}
  else if(e==="pptx"){const z=await gUnzip(await b.arrayBuffer(),n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)),ks=Object.keys(z).sort((p,q)=>+p.match(/\d+/)[0]-+q.match(/\d+/)[0]);if(!ks.length)throw new Error("présentation illisible");note=ks.map((n,i)=>"— Diapositive "+(i+1)+" —\n"+gParas(z[n],"a:p","a:t").join("\n")).join("\n\n")}
  else throw new Error("l’ancien format ."+e+" ne peut pas être converti. Téléchargez l’original, ou déposez-le en ."+e+"x ou en PDF");
  const i=ginfo(f),blob=pdfBuild({titre:f.nom,ref:"Copie PDF générée par la GED",logo:pdfLogo(),types:[],items:[],recapType:"",
    meta:[["Espace",gsrv(f.service_id).nom],["Version","v"+f.version],["Déposé",gdt(i.dep.t)+(i.dep.nom?" par "+i.dep.nom:"")],["Dernière modification",i.mod?gdt(i.mod.t)+(i.mod.nom?" par "+i.mod.nom:""):"Aucune"]],
    sections,note:(note?note+"\n\n":"")+"Copie de consultation : contenu du fichier d’origine sans sa mise en page. L’original reste dans la GED"+(f.sha256?" (SHA-256 "+f.sha256+").":"."),sign:[]});
  return {blob,fn};
}
const gTel=()=>/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
async function gSave(blob,fn){
  if(gTel()&&navigator.canShare){const fl=new File([blob],fn,{type:blob.type||"application/octet-stream"});
    if(navigator.canShare({files:[fl]})){try{await navigator.share({files:[fl]});toast("Choisissez « Enregistrer dans Fichiers » / « Enregistrer sur l’appareil ».");return}catch(e){if(e&&e.name==="AbortError")return}}}
  const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}
/* 4.91 : préparation d'un téléchargement avec barre de progression (étapes et pourcentage) ; « Annuler » interrompt la lecture */
async function gPrepDl(f){
  const ac=new AbortController();
  gDlg(`<h2>${esc(f.nom)}</h2><div id="g_ld" style="padding:14px 4px" role="status" aria-live="polite"><div class="mu" id="g_ldt">Préparation du téléchargement…</div><progress id="g_ldp" max="100" style="width:100%;margin-top:8px"></progress><p class="mu" style="font-size:12px;margin-top:8px">${f.taille?"Taille : "+gsz(+f.taille)+". ":""}Le fichier est d’abord récupéré en entier, puis vous choisirez où l’enregistrer.</p></div><div class="acts"><button data-a="close">Annuler</button></div>`);
  const dl=$("#dlg"),onC=()=>{if(dl.open)return;ac.abort();dl.removeEventListener("close",onC)};dl.addEventListener("close",onC);
  const jd=await gDlDebut(f);
  try{const b=await gblob(f,(pc,n,T)=>{if(pc>=0)jd.pc=pc;else if(T)jd.pc=gPc(n,T);const t=$("#g_ldt"),p=$("#g_ldp");if(t)t.textContent=pc>=0?`Téléchargement… ${pc} % (${gsz(n)} / ${gsz(T)})`:`Téléchargement… ${gsz(n)}`;if(p&&pc>=0)p.value=pc},ac.signal,"telechargement");
    if(ac.signal.aborted||!dl.open||!$("#g_ld")){gDlFin(jd,"annulé à "+jd.pc+" %");return null}const p=$("#g_ldp");if(p)p.value=100;gDlFin(jd,"terminé (100 %)");return b}
  catch(x){if(ac.signal.aborted){gDlFin(jd,"annulé à "+jd.pc+" %");return null}gDlFin(jd,"interrompu à "+jd.pc+" %"+gDlMotif(x));const t=$("#g_ldt");if(t){t.textContent="Téléchargement impossible : "+(x.message||x);t.classList.remove("mu")}const p=$("#g_ldp");if(p)p.remove();return null}
}
/* 4.92 : vérification d'intégrité dans une fenêtre : lecture en continu (aucune limite de taille), empreinte SHA-256 calculée au fil de la lecture, progression, annulation, résultat affiché */
async function gVerifDlg(f){
  if(!f.sha256)return toast("Aucune empreinte enregistrée pour ce fichier.");
  const ac=new AbortController();
  gDlg(`<h2>Vérifier l’intégrité</h2><p class="mu" style="margin:0 0 6px">${esc(f.nom)}${f.taille?" · "+gsz(+f.taille):""}</p><div id="g_vf" role="status" aria-live="polite" style="padding:8px 4px"><div class="mu" id="g_vft">Préparation…</div><progress id="g_vfp" max="100" style="width:100%;margin-top:8px"></progress><p class="mu" style="font-size:12px;margin-top:8px">Le fichier est relu en entier et comparé à l’empreinte enregistrée au dépôt. En 4G, comptez environ une minute pour 20 Mo.</p></div><div class="acts"><button data-a="close" id="g_vfx">Annuler</button></div>`);
  const dl=$("#dlg"),onC=()=>{if(dl.open)return;ac.abort();dl.removeEventListener("close",onC)};dl.addEventListener("close",onC);
  const maj=(pc,n,T)=>{const t=$("#g_vft"),p=$("#g_vfp");if(t)t.textContent=pc>=0?`Lecture… ${pc} % (${gsz(n)} / ${gsz(T)})`:`Lecture… ${gsz(n)}`;if(p&&pc>=0)p.value=pc};
  let h="";
  try{
    if(f.stockage!=="supabase"){const d=await gR2("lien",{chemin:f.chemin,usage:"verification"}),r=await fetch(d.url,{cache:"no-store",signal:ac.signal,headers:d.entetes||{}});if(!r.ok||!r.body)throw new Error("fichier introuvable ("+r.status+")");
      const rd=r.body.getReader(),sh=new Sha256(),T=+f.taille||0;let n=0;for(;;){const {done,value}=await rd.read();if(done)break;sh.update(value);n+=value.length;maj(T?Math.min(99,Math.floor(n/T*100)):-1,n,T)}h=sh.hex()}
    else{const b=await gblob(f,maj,ac.signal,"verification");h=await gsha(await b.arrayBuffer())}
  }catch(x){if(ac.signal.aborted)return;const t=$("#g_vft");if(t){t.textContent="Vérification impossible : "+(x.message||x);t.classList.remove("mu")}const p=$("#g_vfp");if(p)p.remove();const c=$("#g_vfx");if(c)c.textContent="Fermer";return}
  if(ac.signal.aborted||!dl.open||!$("#g_vf"))return;
  const ok=h===f.sha256;gj("verification",f,f.nom+" · "+(ok?"conforme":"NON CONFORME"));
  $("#g_vf").innerHTML=ok?`<p style="font-size:16px;margin:4px 0"><b style="color:var(--ok,#1a7f37)">✓ Fichier intègre</b></p><p>Identique au fichier déposé le ${esc(gdt(f.cree_le))}. La vérification est inscrite au journal.</p>`
    :`<p style="font-size:16px;margin:4px 0"><b style="color:var(--bad,#b42318)">✗ Empreinte différente</b></p><p>Le fichier ne correspond plus à l’empreinte enregistrée au dépôt. Ne l’utilisez pas et prévenez le Service Archives.</p>`;
  const c=$("#g_vfx");if(c)c.textContent="Fermer";
}
/* sur téléphone, l'enregistrement doit suivre un appui : le fichier est préparé puis proposé */
function gOffer(blob,fn,titre){
  if(!gTel())return gSave(blob,fn);
  G.pend={blob,fn};gDlg(`<h2>${esc(titre)}</h2><p>Le fichier est prêt : <b>${esc(fn)}</b> (${gsz(blob.size)}).</p><div class="acts"><button class="pri" data-g="save-go">Enregistrer ou partager</button><button data-a="close">Fermer</button></div><p class="mu" style="font-size:12px">Un menu s’ouvre : choisissez « Enregistrer dans Fichiers », ou une application (WhatsApp, e-mail…).</p>`);
}
/* ---- Lecteur PDF intégré (téléphones et tablettes) : pdf.js vérifié par empreinte, rendu page par page ----
   4.79 : pdf.js 4.10.38 (version « legacy », compatible avec les anciens téléphones) ; faille CVE-2024-4367 corrigée à la source.
   4.97 : pdf.js 6.5.438 (dernière version, toujours « legacy ») ; décodeurs d'images JPEG 2000 / JBIG2 et profils de couleur
   chargés depuis le même dossier vérifié (wasmUrl, iccUrl). */
const PJ="https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/",PJS="sha384-8Nzt4NtLKsO5Ksqwrdc+JzLh0297H8590bi0lcBPKcMRxReio/DNZsRsiBMZydqe",PJW="sha384-h2OX4gf3I6e1sZFfB/7wpAKzqaygzUba1e7GWT5x1gZqWrNDRIrSERQHlEFPSfu+";let _pj=null;
const gMob=()=>matchMedia("(pointer:coarse)").matches||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
/* 5.08 : un seul moteur de lecture PDF (« worker ») pour toute la session, préparé dès l'affichage de la GED :
   les ouvertures suivantes n'ont plus à relire les 1,3 Mo du moteur. Il n'est pas détruit à la fermeture d'un document. */
let _pw=null;function gPdfWk(L){try{if(!_pw||_pw.destroyed)_pw=new L.PDFWorker({name:"nita-pdf"})}catch(e){_pw=null}return _pw||undefined}
const gEco=()=>{const c=navigator.connection||{};return !!c.saveData||/(^|-)2g/.test(c.effectiveType||"")};
let _pwPre=0;function gPdfPrechauffe(){if(_pwPre++||gEco())return;const go=()=>gPdfLib().then(L=>{const w=gPdfWk(L);return w&&w.promise}).catch(()=>{_pwPre=0});(window.requestIdleCallback||(f=>setTimeout(f,1200)))(go,{timeout:4000})}
function gPdfLib(){
  return _pj=_pj||new Promise((ok,ko)=>{if(window.pdfjsLib)return ok(window.pdfjsLib);const s=document.createElement("script");s.type="module";s.src=PJ+"legacy/build/pdf.min.mjs";s.integrity=PJS;s.crossOrigin="anonymous";s.referrerPolicy="no-referrer";s.onload=()=>window.pdfjsLib?ok(window.pdfjsLib):ko(new Error("lecteur PDF indisponible"));s.onerror=()=>ko(new Error("lecteur PDF indisponible : vérifiez la connexion"));document.head.appendChild(s)})
  .then(async L=>{if(!L.GlobalWorkerOptions.workerSrc){const r=await fetch(PJ+"legacy/build/pdf.worker.min.mjs",{integrity:PJW,mode:"cors",credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("lecteur PDF indisponible");L.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([await r.text()],{type:"text/javascript"}))}return L})
  .catch(e=>{_pj=null;throw e});
}
/* Lecture page par page : seuls les morceaux nécessaires à la page affichée sont téléchargés (Range HTTP).
   La première page s'affiche sans attendre le fichier entier, même pour plusieurs centaines de Mo. */
async function gRangeDoc(L,f,url,onp,usage,h,ctl){h=h||{};
  const T=+f.taille,C=65536,NC=Math.ceil(T/C),M=new Map(),TK=new Map();let lu=0,neuf=false,act=0;const Q=[];
  // un seul téléchargement à la fois par morceau, 6 lectures simultanées au plus.
  // 5.06 : priorités. Les morceaux demandés par le lecteur (page affichée) passent avant l'anticipation et le remplissage
  // en arrière-plan, qui n'occupent jamais plus de 4 lectures : une place reste libre pour la page demandée.
  const pump=()=>{for(;;){let i=Q.findIndex(t=>t.hi);if(i>=0&&act<6){const t=Q.splice(i,1)[0];act++;t.go();continue}
      i=Q.findIndex(t=>!t.hi);if(i>=0&&act<4){const t=Q.splice(i,1)[0];act++;t.go();continue}break}};
  const slot=t=>new Promise(z=>{t.go=z;Q.push(t);pump()}),libre=()=>{act--;pump()};
  const fetchR=async(a,b,tk)=>{await slot(tk||{hi:true});try{if(mort)throw new Error("fermé");for(let i=0;;i++){try{const r=await fetch(url,{headers:Object.assign({Range:`bytes=${a}-${b-1}`},h),cache:"no-store"});
      if(r.status===206)return new Uint8Array(await r.arrayBuffer());
      if(r.status===200)return new Uint8Array(await r.arrayBuffer()).subarray(a,b);
      if((r.status===403||r.status===400)&&!neuf){neuf=true;gLienOubli(f.chemin);const d=await gR2("lien",{chemin:f.chemin,lecture:true,usage:usage||"consultation"});url=d.url;h=d.entetes||{};continue}
      throw new Error("lecture refusée ("+r.status+")")}catch(e){if(i>=3)throw e;await new Promise(z=>setTimeout(z,600*(i+1)))}}}finally{libre()}};
  const tr=new L.PDFDataRangeTransport(T,null);
  // morceaux c0..c1-1 lus en une requête et transmis au lecteur
  const run=(c0,c1,hi)=>{const tk={hi:!!hi};for(let c=c0;c<c1;c++)TK.set(c,tk);const pr=fetchR(c0*C,Math.min(T,c1*C),tk).then(d=>{lu+=d.length;if(onp)onp(Math.min(100,Math.floor(lu/T*100)),lu,T);return d});
    for(let c=c0;c<c1;c++){const k=c,q=pr.then(d=>d.subarray((k-c0)*C,(k-c0+1)*C));q.catch(()=>{});M.set(k,q)}   /* 5.30 : lecture abandonnée (aperçu fermé) sans erreur signalée */pr.catch(e=>{for(let c=c0;c<c1;c++)M.delete(c);if(onp)onp(-1,0,T,e)});return pr};
  const want=(a,b,hi)=>{const c0=Math.floor(a/C),c1=Math.min(NC,Math.ceil(b/C));let s=-1,up=false;for(let c=c0;c<=c1;c++){if(c<c1&&!M.has(c)){if(s<0)s=c}else{if(s>=0){run(s,c,hi);s=-1}if(hi&&c<c1){const t=TK.get(c);if(t&&!t.hi){t.hi=true;up=true}}}}if(up)pump();
    const ps=[];for(let c=c0;c<c1;c++)ps.push(M.get(c));return Promise.all(ps)};
  // chaque demande du lecteur reçoit ses morceaux (même déjà lus par anticipation)
  const bytes=async(a,b,hi)=>{a=Math.max(0,a);b=Math.min(T,b);const d=await want(a,b,hi),c0=Math.floor(a/C),u=new Uint8Array(d.reduce((n,x)=>n+x.length,0));let o=0;for(const x of d){u.set(x,o);o+=x.length}return u.subarray(a-c0*C,b-c0*C)};
  let mort=false;tr.abort=()=>{mort=true};
  /* 5.06 : lecture du reste du fichier en arrière-plan (2 requêtes de 1 Mo à la fois, sans gêner les pages demandées),
     pour que le pourcentage atteigne 100 % et que le défilement soit fluide ; puis fichier complet pour le lecteur du navigateur */
  if(ctl){ctl.T=T;ctl.lu=()=>lu;ctl.stop=()=>{mort=true};
    ctl.remplir=async()=>{const G=16;let c=0;const un=async()=>{while(!mort&&c<NC){const a=c;let b=Math.min(NC,a+G);c=b;let s0=-1;
        for(let k=a;k<=b;k++){if(k<b&&!M.has(k)){if(s0<0)s0=k}else if(s0>=0){try{await run(s0,k,false)}catch(e){return}s0=-1}}}};
      await Promise.all([un(),un()]);return !mort&&lu>=T};
    ctl.tout=async()=>{const d=await want(0,T,true),u=new Uint8Array(T);let o=0;for(const x of d){u.set(x.subarray(0,Math.min(x.length,T-o)),o);o+=x.length}return u}}
  tr.requestDataRange=(a,b)=>{if(mort)return;bytes(a,b,true).then(d=>{if(!mort)try{tr.onDataRange(a,d)}catch(e){}},()=>{})};
  // anticipation : les pages d'un PDF « à plat » sont lues une par une par le lecteur (une attente réseau par page).
  // On lit la table des objets et l'arbre des pages, puis on demande en parallèle les morceaux qui contiennent les pages.
  (async()=>{try{
    const lat=u=>pdfLat(u);
    const tail=lat(await bytes(T-2048,T)),sx=tail.match(/startxref\s+(\d+)\s*%%EOF\s*$/);if(!sx)return;
    const off={};let xo=+sx[1],root=0,n=0;
    while(xo>=0&&xo<T&&n++<6){let t=lat(await bytes(xo,xo+C));if(!/^\s*xref/.test(t))return; // table compressée : pas d'anticipation
      let e=t.indexOf("trailer");for(let k=0;e<0&&k<16;k++){t+=lat(await bytes(xo+t.length,xo+t.length+C));e=t.indexOf("trailer")}if(e<0)return;
      const re=/(\d+)\s+(\d+)\s*[\r\n]+((?:\d{10} \d{5} [nf]\s*[\r\n]*)+)/g;let m;while(m=re.exec(t.slice(0,e))){const b0=+m[1];(m[3].match(/\d{10} \d{5} [nf]/g)||[]).forEach((l,i)=>{const id=b0+i;if(!(id in off)&&l.endsWith("n"))off[id]=+l.slice(0,10)})}
      const tr2=t.slice(e,e+4096);if(!root){const r=tr2.match(/\/Root\s+(\d+)\s+\d+\s+R/);if(r)root=+r[1]}const pv=tr2.match(/\/Prev\s+(\d+)/);xo=pv?+pv[1]:-1}
    const obj=async id=>{const o=off[id];if(o===undefined)return "";const t=lat(await bytes(o,o+4096));const k=t.indexOf("endobj");return k>0?t.slice(0,k):t};
    const pg=(await obj(root)).match(/\/Pages\s+(\d+)\s+\d+\s+R/);if(!pg)return;
    let kids=[],po=off[+pg[1]];if(po===undefined)return;let t=lat(await bytes(po,po+C)),km=t.match(/\/Kids\s*\[([^\]]*)\]/);if(!km)return;
    kids=[...km[1].matchAll(/(\d+)\s+\d+\s+R/g)].map(x=>off[+x[1]]).filter(x=>x!==undefined).slice(0,5000);
    for(const o of kids)want(o,Math.min(T,o+2048)).catch(()=>{});
  }catch(e){}})();
  return L.getDocument({range:tr,length:T,rangeChunkSize:C,disableAutoFetch:true,disableStream:true,worker:gPdfWk(L),isEvalSupported:false,enableXfa:false,standardFontDataUrl:PJ+"standard_fonts/",cMapUrl:PJ+"cmaps/",cMapPacked:true,wasmUrl:PJ+"wasm/",iccUrl:PJ+"iccs/"}).promise;
}
async function gPdfView(el,src){
  if(!el)return;const en=!(src instanceof Blob);
  /* 5.06 : la fenêtre s'ouvre aussitôt avec une barre de progression ; les premières pages s'affichent dès qu'elles arrivent,
     le reste du fichier se charge en arrière-plan (sauf très gros fichier sur connexion lente : pages lues à la demande) */
  if(!el.querySelector("#gpv_p"))el.innerHTML=gPdfAttente();
  const majP=(pc,n,T,txt)=>{const p=el.querySelector("#gpv_p"),t=el.querySelector("#gpv_net");if(p&&pc>=0)p.value=pc;if(t)t.textContent=txt||(pc>=0?`Ouverture… ${pc} % (${gsz(n)} / ${gsz(T)})`:"Ouverture…")};
  try{
    const L=await gPdfLib(),ctl={};let pret=false,fini=false;
    const lent=en&&(()=>{try{return gProfilEnvoi().lent}catch(e){return false}})(),aLaDemande=en&&+src.f.taille>(lent?20:300)*1048576;
    const onp=(pc,n,T,e)=>{if(fini)return;if(e){majP(-1,0,T,"Connexion interrompue : faites défiler pour réessayer");return}
      if(pc>=100){fini=true;majP(100,n,T,"Document entièrement chargé ("+gsz(T)+")");const p=el.querySelector("#gpv_p");if(p)setTimeout(()=>{p.hidden=true},1500);const nb=el.querySelector("#gpv_nav");if(nb)nb.hidden=false;return}
      majP(pc,n,T,aLaDemande&&pret?`Pages chargées à la demande · ${gsz(n)} lus sur ${gsz(T)}`:null)};
    if(en)majP(0,0,+src.f.taille||0);
    const doc=en?await gRangeDoc(L,src.f,src.url,onp,undefined,src.h,ctl):await L.getDocument({data:new Uint8Array(await src.arrayBuffer()),worker:gPdfWk(L),isEvalSupported:false,enableXfa:false,standardFontDataUrl:PJ+"standard_fonts/",cMapUrl:PJ+"cmaps/",cMapPacked:true,wasmUrl:PJ+"wasm/",iccUrl:PJ+"iccs/"}).promise;
    const dl=el.closest("dialog");if(dl)dl.addEventListener("close",()=>{try{ctl.stop&&ctl.stop()}catch(e){}try{doc.destroy()}catch(e){}},{once:true});
    const bar=el.querySelector(".gpvb"),nbp=el.querySelector("#gpv_nb");if(nbp)nbp.textContent=doc.numPages+" page"+(doc.numPages>1?"s":"");
    if(!en){const p=el.querySelector("#gpv_p"),t=el.querySelector("#gpv_net");if(p)p.hidden=true;if(t)t.textContent=""}
    const box=el.querySelector(".gpv");box.innerHTML="";let z=1,io=null;
    const draw=async()=>{if(io)io.disconnect();box.innerHTML="";const W=Math.max(240,box.clientWidth-12),dpr=Math.min(devicePixelRatio||1,2);
      const p1=await doc.getPage(1),r1=p1.getViewport({scale:1});
      io=new IntersectionObserver(es=>es.forEach(async en=>{const d=en.target;if(!en.isIntersecting||d.dataset.ok)return;d.dataset.ok=1;io.unobserve(d);
        try{const pg=await doc.getPage(+d.dataset.p),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:W*z/v0.width*dpr}),c=document.createElement("canvas");
          c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=Math.floor(v.width/dpr)+"px";c.style.height=Math.floor(v.height/dpr)+"px";d.style.height="";d.style.width="";d.textContent="";d.appendChild(c);
          await pg.render({canvasContext:c.getContext("2d",{alpha:false}),viewport:v}).promise}catch(x){d.textContent="Page "+d.dataset.p+" illisible"}}),{root:box,rootMargin:"800px 0px"});
      for(let i=1;i<=doc.numPages;i++){const d=document.createElement("div");d.className="gpp";d.dataset.p=i;d.style.width=Math.floor(W*z)+"px";d.style.height=Math.floor(W*z*r1.height/r1.width)+"px";
        d.innerHTML='<span class="mu" style="display:block;padding:14px;font-size:12px">Page '+i+'…</span>';box.appendChild(d);io.observe(d)}};
    bar.querySelectorAll("[data-z]").forEach(b=>{b.hidden=false;b.onclick=e=>{e.stopPropagation();const nz=Math.max(1,Math.min(3,z+(b.dataset.z==="+"?.5:-.5)));if(nz!==z){z=nz;draw()}}});
    await draw();pret=true;
    if(en&&ctl.remplir){
      // ordinateur : à 100 %, le document peut être ouvert dans le lecteur du navigateur (recherche dans le texte)
      const nb=el.querySelector("#gpv_nav");if(nb&&!gMob())nb.onclick=async e=>{e.stopPropagation();nb.disabled=true;try{const u=URL.createObjectURL(new Blob([await ctl.tout()],{type:"application/pdf"}));
          box.outerHTML=`<iframe title="Aperçu" src="${u}#toolbar=0&navpanes=0" style="width:100%;height:68vh;border:0;border-radius:10px;background:#fff"></iframe>`;nb.remove();bar.querySelectorAll("[data-z]").forEach(b=>b.hidden=true);
          if(dl)dl.addEventListener("close",()=>URL.revokeObjectURL(u),{once:true})}catch(x){nb.disabled=false;toast("Lecteur du navigateur indisponible : "+(x.message||x))}};
      else if(nb)nb.remove();
      if(aLaDemande)onp(Math.min(99,Math.floor(ctl.lu()/ctl.T*100)),ctl.lu(),ctl.T);else ctl.remplir().catch(()=>{});
    }
  }catch(x){el.innerHTML=`<p class="mu">Aperçu impossible sur cet appareil (${esc(x.message||x)}). Utilisez « Télécharger ».</p>`}
}
/* squelette de la visionneuse affiché tout de suite (avant même le lien du fichier) */
function gPdfAttente(){return `<div class="gpvb"><span class="mu" id="gpv_nb"></span><span class="mu" id="gpv_net" style="font-size:12px;margin-left:6px" role="status" aria-live="polite">Ouverture…</span><span style="flex:1"></span><button class="sm" type="button" id="gpv_nav" hidden>Lecteur du navigateur</button><button class="sm" type="button" data-z="-" aria-label="Réduire" hidden>−</button><button class="sm" type="button" data-z="+" aria-label="Agrandir" hidden>+</button></div><progress id="gpv_p" max="100" value="0" style="width:100%;margin:0 0 6px"></progress><div class="gpv" tabindex="0"><div class="mu" style="padding:14px">Les premières pages s’affichent dès qu’elles arrivent…</div></div>`}
/* ---- Copie de conservation PDF/A-2b (ISO 19005-2) : rendu fidèle de chaque page, profil sRGB, métadonnées XMP ---- */
const PLU="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js",PLSRI="sha384-weMABwrltA6jWR8DDe9Jp5blk+tZQh7ugpCsF3JwSA53WZM9/14PjS5LAJNHNjAI";let _pl=null;
const GICC="AAAMxGFyZ2wCIAAAbW50clJHQiBYWVogB+AACQAJAAcAEQAbYWNzcE1TRlQAAAAASUVDIHNSR0IAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1hcmdsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASZGVzYwAAAVwAAACZY3BydAAAAfgAAABnZG1uZAAAAmAAAABwZG1kZAAAAtAAAACIdGVjaAAAA1gAAAAMdnVlZAAAA2QAAABndmlldwAAA8wAAAAkbHVtaQAAA/AAAAAUbWVhcwAABAQAAAAkd3RwdAAABCgAAAAUYmtwdAAABDwAAAAUclhZWgAABFAAAAAUZ1hZWgAABGQAAAAUYlhZWgAABHgAAAAUclRSQwAABIwAAAgMZ1RSQwAABIwAAAgMYlRSQwAABIwAAAgMYXJ0cwAADJgAAAAsZGVzYwAAAAAAAAA/c1JHQiBJRUM2MTk2Ni0yLjEgKEVxdWl2YWxlbnQgdG8gd3d3LnNyZ2IuY29tIDE5OTggSFAgcHJvZmlsZSkAAAAAAAAAAAAAAD9zUkdCIElFQzYxOTY2LTIuMSAoRXF1aXZhbGVudCB0byB3d3cuc3JnYi5jb20gMTk5OCBIUCBwcm9maWxlKQAAAAAAAAAAdGV4dAAAAABDcmVhdGVkIGJ5IEdyYWVtZSBXLiBHaWxsLiBSZWxlYXNlZCBpbnRvIHRoZSBwdWJsaWMgZG9tYWluLiBObyBXYXJyYW50eSwgVXNlIGF0IHlvdXIgb3duIHJpc2suAABkZXNjAAAAAAAAABZJRUMgaHR0cDovL3d3dy5pZWMuY2gAAAAAAAAAAAAAABZJRUMgaHR0cDovL3d3dy5pZWMuY2gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZGVzYwAAAAAAAAAuSUVDIDYxOTY2LTIuMSBEZWZhdWx0IFJHQiBjb2xvdXIgc3BhY2UgLSBzUkdCAAAAAAAAAAAAAAAuSUVDIDYxOTY2LTIuMSBEZWZhdWx0IFJHQiBjb2xvdXIgc3BhY2UgLSBzUkdCAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHNpZyAAAAAAQ1JUIGRlc2MAAAAAAAAADUlFQzYxOTY2LTIuMQAAAAAAAAAAAAAADUlFQzYxOTY2LTIuMQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAdmlldwAAAAAAE6SAABRfMAAQzgoAA+2zAAQTCgADXGgAAAABWFlaIAAAAAAATApAAFAAAABXHtBtZWFzAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAACjwAAAAJYWVogAAAAAAAA81EAAQAAAAEWzFhZWiAAAAAAAAAAAAAAAAAAAAAAWFlaIAAAAAAAAG+gAAA49QAAA5BYWVogAAAAAAAAYpcAALeHAAAY2VhZWiAAAAAAAAAknwAAD4QAALbEY3VydgAAAAAAAAQAAAAABQAKAA8AFAAZAB4AIwAoAC0AMgA3ADsAQABFAEoATwBUAFkAXgBjAGgAbQByAHcAfACBAIYAiwCQAJUAmgCfAKQAqQCuALIAtwC8AMEAxgDLANAA1QDbAOAA5QDrAPAA9gD7AQEBBwENARMBGQEfASUBKwEyATgBPgFFAUwBUgFZAWABZwFuAXUBfAGDAYsBkgGaAaEBqQGxAbkBwQHJAdEB2QHhAekB8gH6AgMCDAIUAh0CJgIvAjgCQQJLAlQCXQJnAnECegKEAo4CmAKiAqwCtgLBAssC1QLgAusC9QMAAwsDFgMhAy0DOANDA08DWgNmA3IDfgOKA5YDogOuA7oDxwPTA+AD7AP5BAYEEwQgBC0EOwRIBFUEYwRxBH4EjASaBKgEtgTEBNME4QTwBP4FDQUcBSsFOgVJBVgFZwV3BYYFlgWmBbUFxQXVBeUF9gYGBhYGJwY3BkgGWQZqBnsGjAadBq8GwAbRBuMG9QcHBxkHKwc9B08HYQd0B4YHmQesB78H0gflB/gICwgfCDIIRghaCG4IggiWCKoIvgjSCOcI+wkQCSUJOglPCWQJeQmPCaQJugnPCeUJ+woRCicKPQpUCmoKgQqYCq4KxQrcCvMLCwsiCzkLUQtpC4ALmAuwC8gL4Qv5DBIMKgxDDFwMdQyODKcMwAzZDPMNDQ0mDUANWg10DY4NqQ3DDd4N+A4TDi4OSQ5kDn8Omw62DtIO7g8JDyUPQQ9eD3oPlg+zD88P7BAJECYQQxBhEH4QmxC5ENcQ9RETETERTxFtEYwRqhHJEegSBxImEkUSZBKEEqMSwxLjEwMTIxNDE2MTgxOkE8UT5RQGFCcUSRRqFIsUrRTOFPAVEhU0FVYVeBWbFb0V4BYDFiYWSRZsFo8WshbWFvoXHRdBF2UXiReuF9IX9xgbGEAYZRiKGK8Y1Rj6GSAZRRlrGZEZtxndGgQaKhpRGncanhrFGuwbFBs7G2MbihuyG9ocAhwqHFIcexyjHMwc9R0eHUcdcB2ZHcMd7B4WHkAeah6UHr4e6R8THz4faR+UH78f6iAVIEEgbCCYIMQg8CEcIUghdSGhIc4h+yInIlUigiKvIt0jCiM4I2YjlCPCI/AkHyRNJHwkqyTaJQklOCVoJZclxyX3JicmVyaHJrcm6CcYJ0kneierJ9woDSg/KHEooijUKQYpOClrKZ0p0CoCKjUqaCqbKs8rAis2K2krnSvRLAUsOSxuLKIs1y0MLUEtdi2rLeEuFi5MLoIuty7uLyQvWi+RL8cv/jA1MGwwpDDbMRIxSjGCMbox8jIqMmMymzLUMw0zRjN/M7gz8TQrNGU0njTYNRM1TTWHNcI1/TY3NnI2rjbpNyQ3YDecN9c4FDhQOIw4yDkFOUI5fzm8Ofk6Njp0OrI67zstO2s7qjvoPCc8ZTykPOM9Ij1hPaE94D4gPmA+oD7gPyE/YT+iP+JAI0BkQKZA50EpQWpBrEHuQjBCckK1QvdDOkN9Q8BEA0RHRIpEzkUSRVVFmkXeRiJGZ0arRvBHNUd7R8BIBUhLSJFI10kdSWNJqUnwSjdKfUrESwxLU0uaS+JMKkxyTLpNAk1KTZNN3E4lTm5Ot08AT0lPk0/dUCdQcVC7UQZRUFGbUeZSMVJ8UsdTE1NfU6pT9lRCVI9U21UoVXVVwlYPVlxWqVb3V0RXklfgWC9YfVjLWRpZaVm4WgdaVlqmWvVbRVuVW+VcNVyGXNZdJ114XcleGl5sXr1fD19hX7NgBWBXYKpg/GFPYaJh9WJJYpxi8GNDY5dj62RAZJRk6WU9ZZJl52Y9ZpJm6Gc9Z5Nn6Wg/aJZo7GlDaZpp8WpIap9q92tPa6dr/2xXbK9tCG1gbbluEm5rbsRvHm94b9FwK3CGcOBxOnGVcfByS3KmcwFzXXO4dBR0cHTMdSh1hXXhdj52m3b4d1Z3s3gReG54zHkqeYl553pGeqV7BHtje8J8IXyBfOF9QX2hfgF+Yn7CfyN/hH/lgEeAqIEKgWuBzYIwgpKC9INXg7qEHYSAhOOFR4Wrhg6GcobXhzuHn4gEiGmIzokziZmJ/opkisqLMIuWi/yMY4zKjTGNmI3/jmaOzo82j56QBpBukNaRP5GokhGSepLjk02TtpQglIqU9JVflcmWNJaflwqXdZfgmEyYuJkkmZCZ/JpomtWbQpuvnByciZz3nWSd0p5Anq6fHZ+Ln/qgaaDYoUehtqImopajBqN2o+akVqTHpTilqaYapoum/adup+CoUqjEqTepqaocqo+rAqt1q+msXKzQrUStuK4trqGvFq+LsACwdbDqsWCx1rJLssKzOLOutCW0nLUTtYq2AbZ5tvC3aLfguFm40blKucK6O7q1uy67p7whvJu9Fb2Pvgq+hL7/v3q/9cBwwOzBZ8Hjwl/C28NYw9TEUcTOxUvFyMZGxsPHQce/yD3IvMk6ybnKOMq3yzbLtsw1zLXNNc21zjbOts83z7jQOdC60TzRvtI/0sHTRNPG1EnUy9VO1dHWVdbY11zX4Nhk2OjZbNnx2nba+9uA3AXcit0Q3ZbeHN6i3ynfr+A24L3hROHM4lPi2+Nj4+vkc+T85YTmDeaW5x/nqegy6LzpRunQ6lvq5etw6/vshu0R7ZzuKO6070DvzPBY8OXxcvH/8ozzGfOn9DT0wvVQ9d72bfb794r4Gfio+Tj5x/pX+uf7d/wH/Jj9Kf26/kv+3P9t//9zZjMyAAAAAAAA5SUAAEQz///Wr///P/QAAbaoAAAJZQAACfX//+54AAEHlA==";
function gPdfLibW(){return _pl=_pl||new Promise((ok,ko)=>{if(window.PDFLib)return ok(window.PDFLib);const s=document.createElement("script");s.src=PLU;s.integrity=PLSRI;s.crossOrigin="anonymous";s.referrerPolicy="no-referrer";s.onload=()=>window.PDFLib?ok(window.PDFLib):ko(new Error("module PDF/A indisponible"));s.onerror=()=>{_pl=null;ko(new Error("module PDF/A indisponible : vérifiez la connexion"))};document.head.appendChild(s)})}
const gxA=t=>String(t||"").replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"}[c]));
const gcv2jpg=c=>new Promise((ok,ko)=>c.toBlob(b=>b?b.arrayBuffer().then(x=>ok(new Uint8Array(x))):ko(new Error("rendu impossible")),"image/jpeg",.88));
async function gPdfABuild(f,prog){
  if(gLourd(f))throw new Error("copie PDF/A non créée au-delà de 200 Mo : l’original est conservé tel quel");
  const k=gkind(f);if(k!=="PDF"&&k!=="IMG")throw new Error("Copie PDF/A possible pour les PDF et les images. Pour un fichier Word, Excel ou PowerPoint, déposez-en une version PDF.");
  const blob=await gblob(f),PL=await gPdfLibW(),{PDFDocument,PDFName,PDFString,PDFHexString,PDFArray,PDFNumber}=PL;
  const out=await PDFDocument.create({updateMetadata:false});
  const add=async(jpg,w,h)=>{const im=await out.embedJpg(jpg);const pg=out.addPage([w,h]);pg.drawImage(im,{x:0,y:0,width:w,height:h})};
  if(k==="IMG"){
    const bm=await createImageBitmap(blob),c=document.createElement("canvas");c.width=bm.width;c.height=bm.height;const x=c.getContext("2d",{alpha:false});x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0);
    const sc=Math.min(595.28/c.width,841.89/c.height,72/150);await add(await gcv2jpg(c),c.width*sc,c.height*sc);
  }else{
    const L=await gPdfLib(),doc=await L.getDocument({data:new Uint8Array(await blob.arrayBuffer()),worker:gPdfWk(L),isEvalSupported:false,enableXfa:false,standardFontDataUrl:PJ+"standard_fonts/",cMapUrl:PJ+"cmaps/",cMapPacked:true,wasmUrl:PJ+"wasm/",iccUrl:PJ+"iccs/"}).promise;
    if(doc.numPages>500)throw new Error("Document trop long pour une conversion sur l’appareil (500 pages maximum).");
    for(let i=1;i<=doc.numPages;i++){if(prog)prog(i,doc.numPages);const pg=await doc.getPage(i),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:200/72}),c=document.createElement("canvas");
      c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);const x=c.getContext("2d",{alpha:false});x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
      await pg.render({canvasContext:x,viewport:v,intent:"print"}).promise;await add(await gcv2jpg(c),v0.width,v0.height);c.width=c.height=0;pg.cleanup()}
    try{await doc.destroy()}catch(e){}
  }
  const now=new Date(),iso=now.toISOString().replace(/\.\d+Z$/,"Z"),titre=f.nom.replace(/\.[^.]+$/,""),auteur="NITA SA – "+((gsrv(f.service_id)||{}).nom||"GED");
  out.setTitle(titre);out.setAuthor(auteur);out.setSubject("Copie de conservation PDF/A-2b");out.setCreator("Archives – NITA SA");out.setProducer("Archives – NITA SA (pdf-lib)");out.setCreationDate(now);out.setModificationDate(now);out.setKeywords(["PDF/A-2b","SHA-256 original "+(f.sha256||"")]);
  const xmp=`<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${gxA(titre)}</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>${gxA(auteur)}</rdf:li></rdf:Seq></dc:creator><dc:description><rdf:Alt><rdf:li xml:lang="x-default">Copie de conservation PDF/A-2b</rdf:li></rdf:Alt></dc:description><xmp:CreateDate>${iso}</xmp:CreateDate><xmp:ModifyDate>${iso}</xmp:ModifyDate><xmp:MetadataDate>${iso}</xmp:MetadataDate><xmp:CreatorTool>Archives – NITA SA</xmp:CreatorTool><pdf:Producer>Archives – NITA SA (pdf-lib)</pdf:Producer><pdf:Keywords>${gxA("PDF/A-2b, SHA-256 original "+(f.sha256||""))}</pdf:Keywords><pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  const ctx=out.context,meta=ctx.stream(new TextEncoder().encode(xmp),{Type:"Metadata",Subtype:"XML"}),cat=out.catalog;cat.set(PDFName.of("Metadata"),ctx.register(meta));
  const iccB=Uint8Array.from(atob(GICC),c=>c.charCodeAt(0)),icc=ctx.register(ctx.stream(iccB,{N:3}));
  const oi=ctx.obj({Type:"OutputIntent",S:"GTS_PDFA1",OutputConditionIdentifier:PDFString.of("sRGB IEC61966-2.1"),Info:PDFString.of("sRGB IEC61966-2.1"),DestOutputProfile:icc});cat.set(PDFName.of("OutputIntents"),ctx.obj([oi]));
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");ctx.trailerInfo.ID=ctx.obj([PDFHexString.of(id),PDFHexString.of(id)]);
  return await out.save({useObjectStreams:false,addDefaultPage:false});
}
async function gPdfAMake(f,silencieux){
  try{
    if(!silencieux)toast("Création de la copie PDF/A…");
    const bytes=await gPdfABuild(f,(i,n)=>{if(!silencieux&&(i===1||i%5===0))toast("Copie PDF/A : page "+i+" / "+n+"…")}),sha=await gsha(bytes.buffer);
    const dep=await gR2("depot_pdfa",{fichier_id:f.id,taille:bytes.byteLength});
    const up=await fetch(dep.url,{method:"PUT",body:new Blob([bytes],{type:"application/pdf"}),headers:Object.assign({"content-type":"application/pdf"},dep.entetes||{})});if(!up.ok)throw new Error("envoi refusé par le stockage ("+up.status+")");
    await gR2("valider_pdfa",{fichier_id:f.id,chemin:dep.chemin,sha256:sha});
    toast("Copie de conservation PDF/A créée et vérifiée.");return true;
  }catch(e){if(!silencieux)toast("Copie PDF/A : "+(e.message||e));else console.warn("PDF/A",e);return false}
}
async function gPdfAInfo(f){
  const el=document.getElementById("g_pdfa");if(!el)return;
  try{const {data}=await gsb().from("ged_pdfa").select("cree_le,cree_nom,taille,sha256").eq("fichier_id",f.id).maybeSingle();
    const peut=gM()&&f.courant&&f.statut!=="corbeille",k=gkind(f);
    el.innerHTML=data?`<div class="card top" style="margin:8px 0"><div><b>Copie de conservation PDF/A-2b</b><div class="mu">Créée ${gdt(data.cree_le)}${data.cree_nom?" par "+esc(data.cree_nom):""} · ${gsz(data.taille)}</div></div><div><button class="sm" data-g="pdfa_dl" data-id="${esc(f.id)}">Télécharger</button>${peut?`<button class="sm" data-g="pdfa_mk" data-id="${esc(f.id)}">Recréer</button>`:""}</div></div>`
      :(peut&&(k==="PDF"||k==="IMG")?`<div class="card top" style="margin:8px 0"><div><b>Copie de conservation PDF/A</b><div class="mu">Pas encore créée. Recommandée pour les documents à conserver longtemps.</div></div><div><button class="sm" data-g="pdfa_mk" data-id="${esc(f.id)}">Créer</button></div></div>`:"");
  }catch(e){el.innerHTML=""}
}
const GVUE=24*1048576;
async function gedOpen(f){
  const k=gkind(f),e=gext(f.nom),acts=gTrLS(f)?`<div class="acts"><span class="gx-ls">${gTrIco.lock}Lecture seule · document confidentiel transmis</span><button data-a="close">Fermer</button></div>`:`<div class="acts"><button class="pri" data-g="dl" data-id="${esc(f.id)}">Télécharger</button>${k==="PDF"?"":`<button data-g="pdf" data-id="${esc(f.id)}">Télécharger en PDF</button>`}${gTrBtn(f)}<button data-g="det" data-id="${esc(f.id)}">Détails</button><button data-a="close">Fermer</button></div>`;
  if(k==="PDF"&&f.stockage==="r2"&&+f.taille>0)pdfr:{
    // PDF du stockage : affichage progressif (le navigateur ou la visionneuse ne lit que les pages consultées)
    // 5.06 : la fenêtre s'ouvre tout de suite, avec la progression ; le lien est demandé ensuite
    gDlg(`<h2>${esc(f.nom)}</h2><div id="gpvw">${gPdfAttente()}</div>${acts}`,true);gProteger(f);
    let d;try{d=await gR2("lien",{chemin:f.chemin,lecture:true})}catch(x){const w=document.getElementById("gpvw");if(w)w.innerHTML=`<p class="mu">Ouverture impossible : ${esc(x.message||x)}</p>`;throw x}
    const url=d.url,h=d.entetes||{},chf=Object.keys(h).length>0;gj("consultation",f);
    if(!document.getElementById("gpvw"))return;   // fenêtre fermée entre-temps
    // fichier chiffré (cas général depuis la 5.03) : visionneuse page par page, avec progression
    // fichier non chiffré sur ordinateur (anciens dépôts) : lecteur du navigateur
    if(!gMob()&&+f.taille<=GVUE&&!chf){gDlg(`<h2>${esc(f.nom)}</h2><iframe title="Aperçu" src="${esc(url)}#toolbar=0&navpanes=0" referrerpolicy="no-referrer" style="width:100%;height:68vh;border:0;border-radius:10px;background:#fff"></iframe>${acts}`,true);gProteger(f);return}
    return gPdfView(document.getElementById("gpvw"),{f,url,h});
  }
  const ac=new AbortController(),T=+f.taille||0;
  gDlg(`<h2>${esc(f.nom)}</h2><div id="g_ld" style="padding:18px 4px"><div class="mu" id="g_ldt">Ouverture…</div><progress id="g_ldp" max="100" style="width:100%;margin-top:8px"></progress></div>${acts}`,true);
  const dl=$("#dlg"),onC=()=>{if(dl.open)return;ac.abort();dl.removeEventListener("close",onC)};dl.addEventListener("close",onC);
  let b;try{b=await gblob(f,(pc,n,TT)=>{const t=$("#g_ldt"),p=$("#g_ldp");if(t)t.textContent=pc>=0?`Ouverture… ${pc} % (${gsz(n)} / ${gsz(TT)})`:`Ouverture… ${gsz(n)}`;if(p&&pc>=0)p.value=pc},ac.signal)}
  catch(x){if(ac.signal.aborted)return;const t=$("#g_ldt");if(t){t.textContent="Ouverture impossible : "+(x.message||x);t.classList.remove("mu")}const p=$("#g_ldp");if(p)p.remove();throw x}
  if(ac.signal.aborted||!dl.open||!$("#g_ld"))return;
  gj("consultation",f);let body;
  let pv=null;const urls=[],ou=bl=>{const u=URL.createObjectURL(bl);urls.push(u);return u};const fr=bl=>{if(gMob()){pv=bl;return '<div id="gpvw"></div>'}return `<iframe title="Aperçu" src="${ou(bl)}#toolbar=0&navpanes=0" style="width:100%;height:68vh;border:0;border-radius:10px;background:#fff"></iframe>`};
  if(k==="PDF")body=fr(new Blob([b],{type:"application/pdf"}));
  else if(k==="IMG")body=`<img alt="" src="${ou(b)}" style="max-width:100%;border-radius:10px">`;
  else if(e==="txt"||e==="csv")body=`<pre style="white-space:pre-wrap;max-height:60vh;overflow:auto;background:var(--cd);padding:10px;border-radius:10px">${esc((await b.text()).slice(0,200000))}</pre>`;
  else{try{const r=await gPdfOf(f,b);body='<div class="mu" style="margin-bottom:6px">Aperçu du contenu, sans la mise en page d’origine. Téléchargez le fichier pour l’ouvrir dans Word, Excel ou PowerPoint.</div>'+fr(r.blob)}catch(x){body=`<p class="mu">Aperçu non disponible (${esc(x.message||x)}). Téléchargez le fichier pour l’ouvrir.</p>`}}
  gDlg(`<h2>${esc(f.nom)}</h2>${body}${acts}`,true);gProteger(f);
  if(urls.length)$("#dlg").addEventListener("close",()=>urls.forEach(u=>URL.revokeObjectURL(u)),{once:true});   /* 4.96 : mémoire libérée à la fermeture */
  if(pv)gPdfView(document.getElementById("gpvw"),pv);
}
function gedDet(f){
  const vs=G.F.filter(x=>x.lignee===f.lignee).sort((a,b)=>b.version-a.version),c=cal(f.cat),fn=gfin(f),lock=gLock(f),ed=gM()&&!lock&&f.courant&&f.statut!=="corbeille",i=ginfo(f);
  const r=(k,v)=>v?`<tr><td class="mu" style="padding:3px 8px 3px 0;vertical-align:top;white-space:nowrap">${k}</td><td style="word-break:break-word">${v}</td></tr>`:"";
  gDlg(`<h2>${esc(f.nom)}</h2><div>${f.statut==="archive"?'<span class="b ok">Archive</span>':'<span class="b">Document actif</span>'}${f.confidentiel?'<span class="b er">Confidentiel</span>':""}${gAvB(f)}${f.gel?'<span class="b wa">Gelé (litige ou audit)</span>':""}</div>
  ${f.ancien_format?'<div class="mu" style="margin-top:8px;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,#c2410c 10%,transparent)"><b>Ancien format Office (.doc, .xls, .ppt).</b> Ce type de fichier peut cacher des macros : à l’ouverture dans Word, Excel ou PowerPoint, <b>n’activez jamais les macros ni le « contenu »</b>. Si possible, enregistrez-le au format récent (.docx, .xlsx, .pptx) ou en PDF.</div>':""}<table style="margin-top:8px;width:100%">${r("Espace",esc(gsrv(f.service_id).nom))}${r("Dossier",esc(gpath(f.dossier).map(d=>d.nom).join(" › ")||"Racine"))}${r("Description",esc(f.description))}${r("Année",f.annee||"")}
  ${r("Conservation",c?esc(c[0]+" – "+c[1])+" · "+(c[2]?c[2]+" ans":"sans limite")+" · "+esc(SORT[c[3]]||"")+(fn?" · fin "+fn:""):"Non classé")}
  ${r("Déposé",gdt(i.dep.t)+(i.dep.nom?" par <b>"+esc(i.dep.nom)+"</b>":""))}${r("Dernière modification",i.mod?gdt(i.mod.t)+(i.mod.nom?" par <b>"+esc(i.mod.nom)+"</b>":"")+(i.mod.a==="nouvelle_version"?" (nouvelle version)":""):"Aucune depuis le dépôt")}
  ${r("Version","v"+f.version+(f.courant?" (en cours)":" (ancienne)"))}${r("Taille",gsz(f.taille))}
  ${r("Empreinte SHA-256",f.sha256?`<code style="font-size:11px">${esc(f.sha256)}</code><br><span class="mu" style="font-size:12px">${f.sha_verifie?"Recalculée par le serveur au dépôt.":"Calculée par l’appareil du déposant"+(+f.taille>67108864?" (fichier de plus de 64 Mo).":" (dépôt antérieur au contrôle du serveur).")}</span>`:"Non calculée")}</table>
  ${vs.length>1?`<h3 style="margin-top:10px">Versions (${vs.length})</h3>${vs.map(v=>`<div class="card top" style="margin:4px 0"><div><b>v${v.version}</b> <span class="mu">${gdt(v.cree_le)}${v.cree_nom?" · "+esc(v.cree_nom):""} · ${gsz(v.taille)}</span></div><div><button class="sm" data-g="open" data-id="${esc(v.id)}">Ouvrir</button></div></div>`).join("")}`:""}
  <div id="g_pdfa"></div><div id="g_hist"></div>
  <div class="acts"><button class="pri" data-g="open" data-id="${esc(f.id)}">Ouvrir</button><button data-g="dl" data-id="${esc(f.id)}">Télécharger</button>${gkind(f)==="PDF"?"":`<button data-g="pdf" data-id="${esc(f.id)}">Télécharger en PDF</button>`}<button data-g="verif" data-id="${esc(f.id)}">Vérifier l’intégrité</button>
  ${ed?`<button data-g="ver" data-id="${esc(f.id)}">Nouvelle version</button><button data-g="edit" data-id="${esc(f.id)}">Modifier la fiche</button><button data-g="trash" data-id="${esc(f.id)}">Corbeille</button>`:""}
  ${gA()&&f.courant&&f.statut!=="corbeille"?`<button data-g="${esc(f.statut==="archive"?"unarch":"arch")}" data-id="${esc(f.id)}">${f.statut==="archive"?"Retirer des archives":"Classer comme archive"}</button><button data-g="gel" data-id="${esc(f.id)}">${f.gel?"Lever le gel":"Geler (litige, audit)"}</button>`:""}
  ${gM()?`<button data-g="hist" data-id="${esc(f.id)}">Historique</button>`:""}<button data-a="close">Fermer</button></div>
  ${lock?'<div class="mu">Document archivé ou gelé : seule l’équipe des archives peut le modifier.</div>':""}`);
  gPdfAInfo(f);
}
function gedEditDlg(f){
  const opts=[["","Racine de l’espace"],...G.D.map(d=>[d.id,gpath(d.id).map(x=>x.nom).join(" › ")]).sort((a,b)=>NCOL.compare(a[1],b[1]))];
  gDlg(`<h2>Modifier la fiche</h2><label for="g_nom">Nom du document</label><input id="g_nom" maxlength="200" value="${esc(f.nom)}"><label for="g_desc">Description</label><input id="g_desc" maxlength="300" value="${esc(f.description)}">
  <label for="g_an">Année du document</label><input id="g_an" type="number" min="1900" max="2100" value="${esc(f.annee||"")}">${gCatSel(f.cat)}
  <label for="g_dos">Dossier</label><select id="g_dos">${opts.map(o=>`<option value="${esc(o[0])}" ${(f.dossier||"")===o[0]?"selected":""}>${esc(o[1])}</option>`).join("")}</select>
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input id="g_conf" type="checkbox" style="width:auto" ${f.confidentiel?"checked":""}> Confidentiel</label>
  <div class="acts"><button class="pri" data-g="edit-go" data-id="${esc(f.id)}">Enregistrer</button><button data-a="close">Annuler</button></div>`);
}
async function gedHist(fid){
  const z=$("#g_hist");if(z){z.innerHTML='<p class="mu" style="margin-top:10px">Chargement de l’historique…</p>';z.scrollIntoView({behavior:"smooth",block:"start"})}
  /* 5.03b : espace et versions du document lui-même (et non de l'espace affiché), pour un document ouvert depuis Récents, Favoris ou la recherche */
  const f=gfile(fid);let rows=[];
  try{if(f){const sb=gsb(),L=await gq(sb.from("ged_fichiers").select("id").eq("lignee",f.lignee)),ids=[...new Set([f.id,...(L||[]).map(x=>x.id)])];
    rows=gjFusion(await gq(sb.from("ged_journal").select("*").eq("service_id",f.service_id).in("fichier",ids).order("t",{ascending:false}).range(0,299)))}}
  catch(e){if($("#g_hist"))$("#g_hist").innerHTML='<p class="mu" style="margin-top:10px">Historique indisponible pour le moment. Réessayez.</p>';return}
  const h=(rows||[]).map(j=>`<tr><td class="mu" style="white-space:nowrap;padding:3px 8px 3px 0;vertical-align:top">${gdt(j.t)}</td><td style="padding:3px 8px 3px 0;vertical-align:top"><b>${esc(gLib(j))}</b><br><span class="mu">${esc(j.nom||"–")}</span></td><td class="mu" style="word-break:break-word">${esc(j.detail)}</td></tr>`).join("")||'<tr><td class="mu">Aucune action enregistrée.</td></tr>';
  if($("#g_hist")){$("#g_hist").innerHTML=`<h3 style="margin-top:10px">Historique du document</h3><table style="width:100%">${h}</table>`;$("#g_hist").scrollIntoView({behavior:"smooth",block:"start"})}
}
async function gedAct(g,id){
  const sb=gsb(),f=id?gfile(id):null,upd=async(p,msg,ann)=>{const r=await gq(sb.from("ged_fichiers").update(p).eq("id",id).select(GCOLS));(r||[]).forEach(gRemplace);gClose();if(ann)toastAct(msg,"Annuler",()=>gedAct(ann,id).catch(e=>toast("Annulation impossible : "+(e.message||e))));else toast(msg);if(navigator.vibrate&&gTel())try{navigator.vibrate(12)}catch(e){}return gAfterVite()};
  /* 5.29 : transmission à un collègue ; lecture seule d’un document confidentiel transmis */
  if(g.startsWith("xtr"))return gTrAct(g,id);
  if((g==="dl"||g==="pdf")&&f&&gTrLS(f))return toast("Document confidentiel transmis en lecture seule : le téléchargement n’est pas permis.");
  if(g==="view"){G.view=id;if(id==="recent"){G.RC=null;G.FV=null}const ae=document.activeElement;if(ae&&ae.blur&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName))ae.blur();return render()}
  if(g==="goto"){const f=gfile(id);if(!f)return;G.view="docs";await gedAct("srv",f.service_id);G.dos=f.dossier||null;return render()}
  if(g==="zip")return gedZip();
  if(g==="fav")return gedFav(id);
  if(g==="srv"){if(id===G.srv&&G.view==="docs")return;{const ae=document.activeElement;if(ae&&ae.id==="gq")ae.blur()}G.srv=id;G.dos=null;G.q="";G.typ="";G.vue="actif";G.lim=150;G.view="docs";const c=G.cache[id];
    if(c){gUse();renderNow();gGlisse("f");if(Date.now()-c.t>60000)gedSrvLoad(id).then(()=>{if(G.srv===id&&tab==="ged"&&!$("#dlg").open){gUse();render()}},()=>{});return}
    G.sload=true;render();try{await gedSrvLoad(id)}finally{G.sload=false}gUse();return render()}
  if(g==="dos"){const av=G.dos,dn=id?G.D.find(x=>x.id===id):null,sens=dn&&dn.parent===(av||null)?"f":"b";G.dos=id||null;G.q="";G.typ="";G.lim=150;renderNow();return gGlisse(sens)}
  if(g==="more"){G.lim+=300;return render()}
  if(g==="vue"){G.vue=G.vue==="corbeille"?"actif":"corbeille";G.lim=150;return render()}
  if(g==="refresh"){G.ready=false;G.cache={};G.an=null;G.R.data=null;return render()}
  if(g==="newdos"){const n=(await askText("Nom du nouveau dossier","")||"").trim();if(!n)return;const r=await gq(sb.from("ged_dossiers").insert({service_id:G.srv,parent:G.dos,nom:n}).select());if(r&&r[0]&&!G.D.some(x=>x.id===r[0].id)){G.D.push(r[0]);G.D.sort((a,b)=>ocmp(a.nom,b.nom))}toast("Dossier créé.");return gAfterVite()}
  if(g==="rendos"){const d=G.D.find(x=>x.id===G.dos);if(!d)return;const n=(await askText("Nouveau nom du dossier",d.nom)||"").trim();if(!n||n===d.nom)return;await gq(sb.from("ged_dossiers").update({nom:n}).eq("id",d.id));d.nom=n;G.D.sort((a,b)=>ocmp(a.nom,b.nom));toast("Dossier renommé.");return gAfterVite()}
  if(g==="deldos"){const d=G.D.find(x=>x.id===G.dos);if(!d)return;if(G.D.some(x=>x.parent===d.id)||G.F.some(x=>x.dossier===d.id))return toast("Suppression impossible : le dossier contient encore des documents (y compris en corbeille ou en anciennes versions) ou des sous-dossiers.");
    if(!await ask("Supprimer le dossier « "+d.nom+" » ?","Supprimer"))return;await gq(sb.from("ged_dossiers").delete().eq("id",d.id));{const c=G.cache[G.srv];if(c)c.D=c.D.filter(x=>x.id!==d.id)}G.dos=d.parent||null;toast("Dossier supprimé.");return gAfterVite()}
  if(g==="depot")return gedDepotDlg(null);
  if(g==="depotdir")return gedDepotDlg(null,true);
  if(g==="ver"&&f)return gedDepotDlg(f);
  if(g==="scan-add"){const i=$("#g_scan");if(i)i.click();return}
  if(g==="scan-rot"){const p=GSC.pages[+id];if(p){p.rot=(p.rot+90)%360;gScanPaint()}return}
  if(g==="scan-del"){GSC.pages.splice(+id,1);gScanPaint();return}
  if(g==="scan-g"){const i=+id;if(i>0){const t=GSC.pages[i];GSC.pages[i]=GSC.pages[i-1];GSC.pages[i-1]=t;gScanPaint()}return}
  if(g==="depot-go"||g==="ver-go"){
    const inp=$("#g_files"),files=G.drop&&g==="depot-go"?G.drop:[...((inp&&inp.files)||[])].map(x=>({f:x,rel:(x.webkitRelativePath||"").split("/").slice(0,-1)}));
    if(g==="depot-go"&&!G.drop&&GSC.pages.length){const pg=$("#g_prog");if(pg)pg.textContent="Préparation du PDF numérisé ("+GSC.pages.length+" page(s))…";try{files.push({f:await gScanPdf(),rel:[]})}catch(e){return toast("Numérisation impossible : "+((e&&e.message)||e))}}
    if(!files.length)return toast("Choisissez au moins un fichier.");
    if(files.length>GDEPMAX)return toast("Trop de fichiers à la fois ("+files.length+") : au-delà de "+GDEPMAX.toLocaleString("fr-FR")+", déposez les sous-dossiers un par un.");
    const an=$("#g_an")?+$("#g_an").value||null:null;if(an&&(an<1900||an>2100))return toast("Année invalide.");
    const A=gAnalyse(files,g==="ver-go"?f:null);if(!A.ok.length){gAnalyseMaj();return toast(A.deja.length?"Tous ces fichiers sont déjà dans la GED : rien à envoyer.":"Aucun fichier à envoyer : voyez le résumé.")}
    const go=$("[data-g='depot-go'],[data-g='ver-go']"),st=$("[data-g='depot-stop']"),cl=$("#dlg [data-a='close']");if(go)go.disabled=true;if(st&&A.ok.length>1)st.hidden=false;if(cl)cl.hidden=true;
    document.querySelectorAll("#dlg input,#dlg select").forEach(x=>x.disabled=true);
    let r;try{r=await gedUpload(files,{description:($("#g_desc")||{}).value||"",annee:an,cat:($("#g_cat")||{}).value||"",confidentiel:!!($("#g_conf")&&$("#g_conf").checked)},g==="ver-go"?f:null,{reprise:g==="depot-go"})}
    finally{G.drop=null;G.ana=null}
    await gAfter();if(r.ok&&!gTel())setTimeout(()=>ixLancer(true),1500);const plus=(r.deja?" · "+r.deja+" déjà déposé(s), non renvoyé(s)":"")+(r.nd?" · "+r.nd+" dossier(s) créé(s)":"")+(r.skip?" · "+r.skip+" fichier(s) système ignoré(s)":"")+(r.anc?" · "+r.anc+" fichier(s) en ancien format Office : n’activez jamais les macros à l’ouverture":"");
    const arr=r.arret?`<p class="mu"><b>Dépôt interrompu : ${r.arret} fichier(s) non envoyé(s).</b> Pour reprendre, déposez à nouveau le même dossier au même endroit : les fichiers déjà déposés ne seront pas renvoyés.</p>`:"";
    if(r.errs.length||r.arret)gDlg(`<h2>${r.arret?"Dépôt interrompu":"Dépôt terminé"}</h2><p><b>${r.ok}</b> document(s) déposé(s), <b>${r.errs.length}</b> refusé(s)${esc(plus)}.</p>${arr}${r.errs.slice(0,200).map(x=>`<div class="mu">• ${esc(x)}</div>`).join("")}${r.errs.length>200?`<div class="mu">… et ${r.errs.length-200} autre(s)</div>`:""}<div class="acts"><button class="pri" data-a="close">Fermer</button></div>`);
    else{gClose();toast(r.ok+" document(s) déposé(s)"+plus+".")}
    return;
  }
  if(g==="depot-stop"){G.stop=true;const b=$("[data-g='depot-stop']");if(b){b.disabled=true;b.textContent="Arrêt après les fichiers en cours…"}return}
  if(g==="save-go"){if(G.pend)await gSave(G.pend.blob,G.pend.fn);return}
  if(g==="ixgo"){ixLancer(false);return}
  if(g==="sydir"){syChoisir();return}
  if(g==="sygo"||g==="syok"){sySync(true);return}
  if(g==="sydel"){syRetirer();return}
  if(g==="ixstop"){IX.stop=true;IX.msg="Mise en pause après la page en cours…";ixPaint();return}
  if(g==="au"){G.au=id;const y=window.scrollY;render();return window.scrollTo(0,y)}
  if(g==="acc-clear"){if(!await ask("Retirer tous les accès de cet utilisateur à la GED ?","Retirer"))return;await gq(sb.from("ged_acces").delete().eq("user_id",id));await gq(sb.from("ged_acces_dir").delete().eq("user_id",id));G.acc=G.acc.filter(a=>a.user_id!==id);G.accd=G.accd.filter(a=>a.user_id!==id);toast("Accès retirés.");return render()}
  if(g==="acc-pdf")return gedAccPdf();
  if(g==="rep-show"||g==="rep-pdf"){G.R.busy=true;if(g==="rep-show")render();try{await gRepLoad()}finally{G.R.busy=false}if(g==="rep-pdf"){render();return gedRepPdf()}return render()}
  if(!f)return toast("Document introuvable : actualisez la page.");
  if((g==="open"||g==="dl")&&f.ancien_format)toast("Ancien format Office : à l’ouverture, n’activez jamais les macros ni le « contenu ».");
  if(g==="open")return gLourd(f)&&!(gkind(f)==="PDF"&&f.stockage==="r2")?gedOuvrirLourd(f).catch(x=>toast("Ouverture impossible : "+(x.message||x))):gedOpen(f);
  if(g==="dl"&&gLourd(f))return gedTelechargerLourd(f).catch(x=>toast("Téléchargement impossible : "+(x.message||x)));
  if(g==="pdf"&&gLourd(f))return toast("Copie PDF non proposée au-delà de 200 Mo : utilisez « Télécharger ».");
  
  if(g==="dl"){const b=await gPrepDl(f);if(!b)return;if(!gTel()){const d=$("#dlg");if(d&&d.open)d.close()}return gOffer(new Blob([b],{type:f.mime||b.type}),f.nom,"Télécharger le document")}
  if(g==="pdf"){toast("Préparation du PDF…");const jd=await gDlDebut(f," (copie PDF)");let r;try{r=await gPdfOf(f,null,"telechargement")}catch(x){gDlFin(jd,"interrompu"+gDlMotif(x));return toast("PDF impossible : "+(x.message||x))}gDlFin(jd,"terminé (100 %)");return pdfDialog("PDF du document",r.fn,r.blob,f.nom,"Document issu de la GED : "+f.nom)}
  if(g==="det")return gedDet(f);
  if(g==="hist")return gedHist(id);
  if(g==="edit")return gedEditDlg(f);
  if(g==="edit-go"){const nom=$("#g_nom").value.replace(GBIDI,"").replace(/[\/\\]+/g,"-").trim(),an=+$("#g_an").value||null;if(!nom)return toast("Le nom est obligatoire.");if(an&&(an<1900||an>2100))return toast("Année invalide.");
    if(gext(nom)!==gext(f.nom))return toast("L’extension du fichier ne peut pas changer (."+gext(f.nom)+").");
    return upd({nom,description:$("#g_desc").value.trim(),annee:an,cat:$("#g_cat").value,dossier:$("#g_dos").value||null,confidentiel:$("#g_conf").checked},"Fiche enregistrée.")}
  if(g==="trash"){if(!await ask("Mettre « "+f.nom+" » à la corbeille ? Il pourra être restauré.","Corbeille"))return;return upd({statut:"corbeille"},"Document mis à la corbeille.","restore")}
  if(g==="restore")return upd({statut:"actif"},"Document restauré.",f&&f.statut==="corbeille"?"trash-ok":null);
  if(g==="trash-ok")return upd({statut:"corbeille"},"Document remis à la corbeille.");
  if(g==="arch"){if(!f.cat)return toast("Indiquez d’abord la catégorie de conservation (Modifier la fiche).");if(!await ask("Classer « "+f.nom+" » comme archive ? Le service ne pourra plus le modifier ni le supprimer.","Archiver"))return;await upd({statut:"archive"},"Document classé comme archive.");const k=gkind(f);if(k==="PDF"||k==="IMG")gPdfAMake(f,true).then(ok=>{if(ok)toast("Copie de conservation PDF/A créée.")});return}
  if(g==="unarch"){if(!await ask("Retirer « "+f.nom+" » des archives ?","Confirmer"))return;return upd({statut:"actif"},"Document retiré des archives.")}
  if(g==="gel")return upd({gel:!f.gel},f.gel?"Gel levé.":"Document gelé : aucune suppression possible.");
  if(g==="purge"){if(!await ask("Supprimer définitivement « "+f.nom+" » (v"+f.version+") ? Cette action est irréversible et reste inscrite au journal.","Supprimer définitivement"))return;
    /* 4.96 : suppression faite par le serveur (fiche, fichier du stockage et copie de secours, avec reprise) ; un reste éventuel est signalé */
    if(f)gLienOubli(f.chemin);const r=await gR2("purger",{fichier_id:id});toast(r&&r.stockage===false?"Document supprimé de la GED. Le fichier sera effacé du stockage lors du nettoyage de cette nuit.":"Document supprimé définitivement.");return gAfter()}
  if(g==="pdfa_mk"){if(!f)return;const ok=await gPdfAMake(f);if(ok)gPdfAInfo(f);return}
  if(g==="pdfa_dl"){if(!f)return;try{toast("Préparation…");const d=await gR2("lien_pdfa",{fichier_id:f.id});const r=await fetch(d.url,{cache:"no-store",headers:d.entetes||{}});if(!r.ok)throw new Error("copie introuvable");return gOffer(new Blob([await r.blob()],{type:"application/pdf"}),f.nom.replace(/\.[^.]+$/,"")+" (PDF-A).pdf")}catch(e){return toast(e.message||String(e))}}
  if(g==="verif")return gVerifDlg(f);
}
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-g]");if(!b)return;const lg=b.dataset.g==="verif"||b.dataset.g==="dl"||b.dataset.g==="depot-stop";if(G.act&&!lg)return;if(!lg)G.act=true;try{await gedAct(b.dataset.g,b.dataset.id||"")}catch(x){toast("Erreur : "+((x&&x.message)||x))}if(!lg)G.act=false});
document.addEventListener("input",e=>{const t=e.target;
  if(t.id==="gq"){G.q=t.value;G.lim=150;const l=$("#glist");if(l)l.innerHTML=gedList();clearTimeout(G.otT);G.otT=setTimeout(()=>{gedOther();gedContenu()},350)}
  if(t.id==="gaq"){G.aq=t.value;const l=$("#gul");if(l&&G.an){const ws=norm(G.aq).split(" ").filter(Boolean),us=G.an.filter(u=>u.role&&u.actif!==false).sort((a,b)=>ocmp(gun(a),gun(b))).filter(u=>{const k=norm(gun(u)+" "+(u.email||""));return ws.every(w=>k.includes(w))});
    l.innerHTML=gedUsers(us,u=>G.acc.filter(a=>a.user_id===u.user_id).length+G.accd.filter(a=>a.user_id===u.user_id).length,u=>u.role==="admin"||u.role==="archiviste")}}});
document.addEventListener("change",async e=>{const t=e.target;if(tab!=="ged")return;
  if(t.id==="gsel"){G.act=true;try{await gedAct("srv",t.value)}catch(x){toast("Erreur : "+(x.message||x))}G.act=false;return}
  if(t.id==="gtyp"||t.id==="gtri"){if(t.id==="gtyp")G.typ=t.value;else G.tri=t.value;G.lim=150;const l=$("#glist");if(l)l.innerHTML=gedList();return}
  if(t.dataset&&t.dataset.gc){t.disabled=true;try{await gedAccSet(t.dataset.gc,t.dataset.id,t.value)}catch(x){toast("Erreur : "+(x.message||x));render()}return}
  if(t.dataset&&t.dataset.gr){const k=t.dataset.gr;G.R[k]=t.type==="checkbox"?t.checked:t.value;if(k==="dir")G.R.srv="";if(k==="cons"||k==="tous"||k==="act"){render();return}G.R.data=null;render()}});
document.addEventListener("toggle",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.gd!==undefined)G.open[t.dataset.gd]=t.open},true);
["dragover","drop"].forEach(ev=>document.addEventListener(ev,e=>{if(tab!=="ged"||G.view!=="docs"||!gsb()||!G.srv||!gW()||!e.dataTransfer||![...(e.dataTransfer.types||[])].includes("Files"))return;e.preventDefault();
  if(ev!=="drop"||G.vue==="corbeille")return;
  const ens=[...(e.dataTransfer.items||[])].map(i=>i.webkitGetAsEntry?i.webkitGetAsEntry():null).filter(Boolean);
  if(ens.some(x=>x.isDirectory)){const out=[];toast("Lecture du dossier…");(async()=>{for(const en of ens)await gWalk(en,[],out)})().then(()=>{if(out.length)gedDepotDlg(null,true,out);else toast("Le dossier est vide.")},x=>toast("Lecture du dossier impossible : "+((x&&x.message)||x)));return}
  if(e.dataTransfer.files.length){gedDepotDlg(null);try{$("#g_files").files=e.dataTransfer.files;gAnalyseMaj()}catch(x){}}}));
document.addEventListener("change",e=>{const t=e.target;if(t.id==="g_files"&&$("#g_res")){G.drop=null;if(t.webkitdirectory&&$("#g_prog")){const fs=[...t.files],nd=new Set(fs.map(x=>(x.webkitRelativePath||"").split("/").slice(0,-1).join("/")).filter(Boolean)).size;$("#g_prog").textContent=fs.length?fs.length+" fichier(s) dans "+nd+" dossier(s).":"Ce dossier ne contient aucun fichier."}gAnalyseMaj()}});
if(window.PLATFORM_SB){const n=document.getElementById("nged");if(n)n.style.display="";setTimeout(()=>{if(P.id)gedNews()},4000)}

document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-a]");if(!b)return;
  const a=b.dataset.a,v=b.dataset.v;
  if(a==="tab"){const ch=tab!==v;tab=v;renderNow();if(ch){window.scrollTo(0,0);if(!matchMedia("(prefers-reduced-motion: reduce)").matches){const ap=$("#app");ap.classList.remove("fade");void ap.offsetWidth;ap.classList.add("fade")}}}
  else if(a==="more")listMore()
  else if(a==="cmdk"){if(window.cmdOpen)cmdOpen()}
  else if(a==="ivue"){IVUE=v==="cartes"?"cartes":"tab";try{localStorage.setItem("arch_ivue",IVUE)}catch(e){}lim=LIM0;render()}
  else if(a==="freset"){Object.assign(f,{q:"",dir:"",an:"",typ:"",st:""});if("srv" in f)f.srv="";lim=LIM0;render()}
  else if(a==="cpcote"){try{navigator.clipboard.writeText(v).then(()=>toast("Cote copiée : "+v),()=>toast("Copie impossible"))}catch(e){toast("Copie impossible")}}
  else if(a==="ffil"){const d=docs.find(x=>x.id===b.dataset.d);if(d){const k=b.dataset.k;Object.assign(f,{q:"",dir:d.direction,an:k==="an"?String(d.annee):"",typ:"",st:""});f.srv=k==="dir"?"":d.service;lim=LIM0;$("#dlg").close();if(tab==="inv")render();else{const nb=document.querySelector('nav button[data-v="inv"]');if(nb)nb.click()}}}
  else if(a==="new")openDoc();
  else if(a==="cxexp")cxExp();
  else if(a==="edit")openDoc(v);
  else if(a==="lend")openLend(v);
  else if(a==="msfin")msFin(v);else if(a==="msok")msOk();else if(a==="demautre")demMoi(true);
  else if(a==="close")$("#dlg").close();else if(a==="auq"){AU.q=(($("#au_q")||{}).value||"").trim();auLoad(true)}else if(a==="aurev")auRev(v);else if(a==="aurevok")auRevOk(v);else if(a==="pdfvoir"){if(BON)pdfVoir(BON.blob,BON.subject||BON.fn,BON.fn)}else if(a==="voirprint")voirPrint();else if(a==="voirshare")voirShare();
  else if(a==="savedoc")saveDoc(v);
  else if(a==="savelend")saveLend();else if(a==="bon")bonSortie(v);else if(a==="vpdf")versPdf(v);else if(a==="actrap")actRapport();else if(a==="ddet")demDetail(v);else if(a==="dpdf")demPdf(v);else if(a==="dcan")demCancel(v);else if(a==="canpret")cancelPret(v);else if(a==="undo")undoBack(v);else if(a==="undoent")undoEntree(v);else if(a==="psrep")psRapport();else if(a==="psgrp")psRegrouper();else if(a==="psnone"){PS.clear();document.querySelectorAll(".psel").forEach(c=>c.checked=false);psBar()}else if(a==="psall"){prets.filter(p=>p.statut==="en_cours"&&!p.grp).forEach(p=>PS.add(p.id));document.querySelectorAll(".psel").forEach(c=>c.checked=PS.has(c.value));psBar()}else if(a==="entree")openEntree(v);else if(a==="saveentree")saveEntree(v);else if(a==="bone"){if(ENT&&ENT.ref===v)bonEntree(v,ENT.list);else bonEntree(v)}else if(a==="pdfdl")pdfSave();else if(a==="pdfmail")pdfMail();else if(a==="enall"){document.querySelectorAll(".enc").forEach(c=>c.checked=true);enCount()}else if(a==="ennone"){document.querySelectorAll(".enc").forEach(c=>c.checked=false);enCount()}else if(a==="lsall"){(b.dataset.ids||"").split(",").filter(Boolean).forEach(i=>LS.add(i));lsList();lsCount()}else if(a==="lsnone"){LS.clear();lsList();lsCount()}
  else if(a==="back")back(v).then(ok=>{if(ok)toastAct("Retour enregistré.","Annuler",()=>undoBack(v,1))});
  else if(a==="imp")modOutils(()=>openImp());
  else if(a==="doimp")modOutils(()=>doImp());
  else if(a==="lot")modOutils(()=>loadLot(v));
  else if(a==="ligadd")ligAdd(v);else if(a==="ligpaste")ligPaste(v);else if(a==="ligdel"){const r=b.closest(".lig"),k=r&&r.parentElement&&r.parentElement.id.slice(3);if(r)r.remove();if(k)ligCount(k)}else if(a==="nvers")openVers();else if(a==="savevers")saveVers();else if(a==="vdet")vdet(v);else if(a==="vacc")accVers(v);else if(a==="vprop")vpropOpen();else if(a==="vpsend")vpropSend();else if(a==="vpris")vprisOpen(v);else if(a==="vprisok")vprisOk(v);else if(a==="vrenv")vrenv(v);else if(a==="vpann")vpann(v);else if(a==="vsre"){VS.err="";VS.d=null;vsLoad();render()}else if(a==="cmpregl")cmpOpen();else if(a==="cmpsave")cmpSave(true);else if(a==="cmpclose")cmpSave(false);else if(a==="prepel")prepEl();else if(a==="pelgo")pelGo();else if(a==="pelall"||a==="pelnone")$("#dlg").querySelectorAll(".pelx").forEach(x=>{x.checked=a==="pelall"});else if(a==="rpdf")repPdf();else if(a==="vexp")expVers(v);else if(a==="bulkcat")openBulk();else if(a==="dobulk")doBulk();else if(a==="rgen"){if(rp.t==="audit")genAudit();else{rp.rep=RMAKE[rp.t]();render()}}else if(a==="rtype"){if(rp.t!==v){rp.t=v;rp.rep=null;renderNow()}}else if(a==="rexp")expRep();
  else if(a==="nctl")openCtl();else if(a==="savectl")saveCtl();else if(a==="octl"){ctlId=v;ctlFilt="todo";render()}else if(a==="bctl"){ctlId=null;render()}else if(a==="cset")setCtl(v,b.dataset.k,b.dataset.s);else if(a==="cctl")closeCtl(v);else if(a==="xctl")expCtl(v);
  else if(a==="fiche")openFiche(v);else if(a==="flend"){$("#dlg").close();openLend(v)}else if(a==="fedit"){$("#dlg").close();openDoc(v)}else if(a==="lab1"){const d=docs.find(x=>x.id===v);if(d)genLabels([d])}else if(a==="labs")openLabs();else if(a==="dolabs")genLabels(labSel());else if(a==="xpv")expPV(v);else if(a==="xall")expAll();else if(a==="rall")openRest();else if(a==="dorest")doRest();
  else if(a==="invpdf")invPdf();else if(a==="backup")modOutils(()=>backupXls());else if(a==="exp")modOutils(()=>exportXls());else if(a==="bag")modOutils(()=>bagExport());else if(a==="saveagain"){const vals=Object.fromEntries(["direction","service","annee","mois","type","cat","empl","mots"].map(k=>[k,($("#f_"+k)||{}).value]));await saveDoc("");if(!$("#dlg").open){openDoc();for(const k in vals){const e=$("#f_"+k);if(e&&vals[k]!==undefined)e.value=vals[k]}toast("Enregistré. Saisissez l’entrée suivante.")}}
  else if(a==="dup"){const d=docs.find(x=>x.id===v);if(d){openDoc();for(const k of["direction","service","annee","mois","type","cat","empl","mots"]){const e=$("#f_"+k);if(e&&d[k]!==undefined&&d[k]!==null)e.value=d[k]}toast("Entrée copiée : modifiez l’intitulé puis enregistrez.")}}
  else if(a==="rexph")expRepHtml();else if(a==="odir")orgAddDir();else if(a==="osrv")orgAddSrv(v);else if(a==="pvgo"){tab="pret";pv="cours";renderNow();window.scrollTo(0,0)}else if(a==="oloclist")locPdf(v);else if(a==="mloc")openMoveLoc(v);else if(a==="mlocsave")moveLocSave(v);else if(a==="oloc")openCompLoc(v);else if(a==="olocren")locRename(v);
  else if(a==="pvw"){pv=v||"";render()}else if(a==="pvprint")expRepHtml(repPrets());else if(a==="oren")orgRename(v,b.dataset.s);else if(a==="otr")orgTransfer(v,b.dataset.s);else if(a==="otrgo")orgTransferGo(v,b.dataset.s);else if(a==="osdel")orgDel("services",v);else if(a==="oddel")orgDel("directions",v);else if(a==="qdir")qDir();else if(a==="qsrv")qSrv();
  else if(a==="cotes")assignCotes();else if(a==="comp")openComp();else if(a==="compdo")compDo();
  else if(a==="cjpdf")cjPdf();else if(a==="dpadd")dpAdd();else if(a==="cview")copieView(v);else if(a==="copie")openCopie(v);else if(a==="csshare")csShare();else if(a==="csdl")csDl();else if(a==="cslien")csLien();else if(a==="cvdl")cvDl();else if(a==="cjx")cjExport();else if(a==="cjr")cjLoad(true);else if(a==="cdl")copieDl(v);else if(a==="creuse")copieReuseSet(v);else if(a==="csave")saveCopie();else if(a==="ccopy")copyMsg();
  else if(a==="iask")iaAsk();else if(a==="istop"){if(iaCtl)iaCtl.abort()}else if(a==="iclr"){iaTurns=[];iaCur="";iaPaint()}else if(a==="isug")iaSuggest();else if(a==="iapply")iaApply();
  else if(a==="fprint")ficheDoc(v);
  else if(a==="found"){const d=docs.find(x=>x.id===v);if(d&&await ask("Marquer cette entrée comme retrouvée ou en bon état ?"))db.doc("docs/"+v).update({ctl:"",ctlLe:today()}).then(()=>{jr("Entrée marquée retrouvée",d.intitule+" ("+(d.cote||"sans cote")+")");$("#dlg").close()}).catch(fail)}
  else if(a==="rcnew")rcNew();else if(a==="rcvdem"){$("#dlg").close();openDem();setTimeout(()=>{const q=$("#f_dq");if(q)q.focus()},60)}else if(a==="rcdepuis"){const q=(v||(($("#f_dq")||{}).value)||"").trim(),o=(($("#f_objet")||{}).value||"").trim();if($("#dlg").open)$("#dlg").close();rcNew();setTimeout(()=>{const t=$("#rc_t");if(t&&q){t.value=q;t.dispatchEvent(new Event("input"))}const m=$("#rc_m");if(m&&o)m.value=o.slice(0,300)},80)}else if(a==="rcpub")rcPub();else if(a==="rcopen")rcOpen(v);else if(a==="rclist")rcListe();else if(a==="rcrep")rcRep();else if(a==="rcclos")rcClos(v,b.dataset.k);else if(a==="rcaussi")rcAussi(v);
  else if(a==="rcged")rcGed(v,1);else if(a==="rcdl")rcDl(v);else if(a==="rcacc")rcAcc(b.dataset.k,v);else if(a==="accok")accTraiter(v,true);else if(a==="accko")accTraiter(v,false);else if(a==="accret")accRetirer(v);else if(a==="acfil"){AC.fil=v;const o=$("#acbox");if(o)o.innerHTML=acCorps()}else if(a==="rcfiche")rcFiche(v,1);else if(a==="rcdem")rcDem(v);else if(a==="rcpick")rcPick(b.dataset.k,v,b.dataset.n);else if(a==="rclier")rcLier(v);else if(a==="rcunpick"){RC.pick=null;const o=$("#rc_pk");if(o)o.textContent="Aucun document joint."}else if(a==="rcfil"){RC.fil=v;const o=$("#rclist");if(o)o.innerHTML=rcListeCorps()}
  else if(a==="sgopen")openSugg();else if(a==="sgadm")sgAdm();else if(a==="cours"||a==="crsf"||a==="crslu"||a==="crspdf"||a==="crssuivi")coursAct(a,v,b);else if(a==="sgsend")sgSend();else if(a==="sgset")sgSet(v,b.dataset.k);else if(a==="sgfil"){SG.fil=v;const o=$("#sgbox");if(o)o.innerHTML=sgCorps()}
  else if(a==="aide")openAide();else if(a==="mainton")maintRegler(true);else if(a==="maintoff")maintRegler(false);else if(a==="install")instDirect();else if(a==="diag"){if(window.diagOpen)window.diagOpen()}else if(a==="tour"){if(window.tourOpen)window.tourOpen()}else if(a==="chk")chkList(v);else if(a==="yr"){Object.assign(f,{q:"",dir:"",an:String(v),typ:"",s:"",st:""});if("srv" in f)f.srv="";lim=LIM0;tab="inv";render();window.scrollTo(0,0)}
  else if(a==="cltog")clToggle();else if(a==="cptdel")cptDel(v);else if(a==="insok")inscAccepter(v);else if(a==="pushon")pushOn(b);else if(a==="pushoff")pushOff(b);else if(a==="pushtest")pushTest(b);else if(a==="insno")inscRefuser(v);else if(a==="insgo")inscGo(v,b);else if(a==="insnogo")inscNoGo(v,b);else if(a==="sactrl")saCtrl();else if(a==="saveille")saVeille();else if(a==="sabull")saBull();else if(a==="sarest")saRest();else if(a==="cptgo")cptGo(v,b);else if(a==="pvverif")pvVerif();else if(a==="dem")openDem();else if(a==="ctlscan")ctlScan(v);else if(a==="ctlabs")ctlAbsents(v);else if(a==="rmsave")rmSave();else if(a==="rmapercu")rmApercu();else if(a==="prmore"){if(v==="o")PRO+=80;else PRL+=60;const l=$("#plst");if(l){const y=scrollY;l.innerHTML=pbody();scrollTo(0,y)}}else if(a==="demcopie")openDemCopie();else if(a==="savedemcopie")saveDemCopie();else if(a==="fdem"){const d=docs.find(x=>x.id===v);openDem("Prêt interne");if(d){DS.set(d.id,d.intitule+" ("+d.annee+")");dsSel();fillDocs()}}else if(a==="savedem")saveDem();else if(a==="dtr")treatDem(v);else if(a==="dcs")demCancelSortie(v);
  else if(a==="dval"){const x=demandes.find(y=>y.id===v);if(!demCanVal(x))return toast("Cette demande relève d’un autre valideur : "+(DATT[demCirc(x||{})]||"responsable")+".");
    if(demExcReq(x)){const m=((await askText("Validation exceptionnelle par le Service Archivage. Motif obligatoire (ex. responsable absent, demande d’un directeur) :"))||"").trim();if(!m)return;if(m.length<5)return toast("Motif trop court : 5 caractères au moins.");
      db.doc("demandes/"+v).update({statut:"validee",motifException:m}).then(()=>jr("Demande validée par exception",(x&&x.docLabel)+" · motif : "+m)).catch(fail)}
    else db.doc("demandes/"+v).update({statut:"validee"}).then(()=>jr("Demande validée",x&&x.docLabel)).catch(fail)}
  else if(a==="dref"){if(!demCanVal(demandes.find(y=>y.id===v)))return toast("Cette demande relève d’un autre valideur.");const m=await askText("Motif du refus ?");if(m){const x=demandes.find(y=>y.id===v);db.doc("demandes/"+v).update({statut:"refusee",motifRefus:m}).then(()=>jr("Demande refusée",(x&&x.docLabel)+" · "+m)).catch(fail)}}
  else if(a==="dxret")destRetirer(v);else if(a==="cxl")cancelList(v);else if(a==="apv")approve(v,b.dataset.k);else if(a==="sens")toggleSens(v);else if(a==="exec")openExec(v);else if(a==="doexec")doExec(v);
  else if(a==="addm")addMember(v);
  else if(a==="delm"&&await ask("Retirer cette personne de l’équipe ?"))db.doc("membres/"+v).delete().catch(fail);
  else if(a==="cutm"){const m=membres.find(x=>x.uid===v),moi=v===P.id,nm=clNom(m||{uid:v});
    if(!(await ask(moi?"Fermer toutes vos autres sessions (autres téléphones et ordinateurs) ? Cet appareil reste connecté.":"Couper toutes les sessions de « "+nm+" » ? La personne est déconnectée immédiatement sur tous ses appareils et devra se reconnecter. Elle est prévenue par e-mail.",moi?"Fermer":"Couper")))return;
    try{const sb=gsb();if(!sb)return toast("Service indisponible pour le moment.");const {data,error}=await sb.rpc("couper_sessions",{p_uid:v});if(error)throw error;const n=(data&&data.sessions)||0;
      toast(n?n+" session(s) fermée(s)"+(moi?" sur vos autres appareils.":" : "+nm+" est déconnecté(e) partout."):"Aucune autre session ouverte.")}catch(e){fail(e)}}
  else if(a==="actm"){const on=b.dataset.on==="1",m=membres.find(x=>x.uid===v);
    if(on){if(!(await ask("Réactiver ce compte ? La personne pourra de nouveau se connecter et recevra un e-mail pour choisir un nouveau mot de passe.","Réactiver")))return;
      try{const {data,error}=await gsb().rpc("compte_reactiver",{p_uid:v});if(error)throw error;if(m)m.actif=true;jr("Compte réactivé",clNom(m||{uid:v}));
        if(data&&data.email){try{await gsb().auth.resetPasswordForEmail(data.email,{redirectTo:location.origin+location.pathname})}catch(e){}}
        toast("Compte réactivé. Un e-mail a été envoyé à la personne pour choisir un nouveau mot de passe.");render()}
      catch(e){try{await db.doc("membres/"+v).update({actif:true});if(m)m.actif=true;jr("Compte réactivé",clNom(m||{uid:v}));toast("Compte réactivé.");render()}catch(e2){fail(e)}}return}
    if(!(await ask("Désactiver ce compte ? La personne ne pourra plus se connecter (son historique est conservé).","Désactiver")))return;
    db.doc("membres/"+v).update({actif:on}).then(()=>{if(m)m.actif=on;jr(on?"Compte réactivé":"Compte désactivé",clNom(m||{uid:v}));toast(on?"Compte réactivé.":"Compte désactivé.");render()}).catch(fail)}
  else if(a==="deldoc"){if(!(P.admin||P.owner))return toast("Seul l’administrateur peut supprimer une entrée.");const d0=docs.find(x=>x.id===v);if(d0&&(d0.statut==="en_pret"||d0.statut==="detruit"||d0.liste))return toast("Suppression impossible : l’entrée est en sortie, dans une liste de destruction ou déjà détruite.");if(!await ask("Supprimer définitivement « "+(d0?d0.intitule:"cette entrée")+" » ? Cette action est irréversible."))return;try{if(d0&&(d0.statut==="en_pret"||d0.statut==="detruit"||d0.liste))return toast("Suppression impossible : l’entrée est en sortie, dans une liste de destruction ou déjà détruite.");await db.doc("docs/"+v).delete();jr("Suppression d’une entrée",d0?d0.intitule+" ("+(d0.cote||"sans cote")+")":v);$("#dlg").close()}catch(x){fail(x)}}
});
document.addEventListener("click",e=>{const b=e.target.closest("button[data-a]");if(!b)return;const n=Date.now();if(b.dataset.t&&n-b.dataset.t<800){e.stopImmediatePropagation();e.preventDefault();return}b.dataset.t=n},true);
document.addEventListener("input",e=>{if(e.target.id==="iq")iaDraft=e.target.value});
document.addEventListener("change",e=>{if(/^f_(cs|cy|cx|ce2|cl)$/.test(e.target.id))compPrev();if(e.target.id==="f_cdoc")copiePrev()});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="qs"){f={q:e.target.value,dir:"",an:"",typ:"",s:""};lim=LIM0;tab="inv";renderNow();window.scrollTo(0,0)}});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target;if(!t)return;const u=t.closest("[data-cuser]");if(u){cDemPick(u.dataset.cuser);return}const c=t.closest("[data-cdoc]");if(c){cDocPick(c.dataset.cdoc);const p=$("#f_cpiece");if(p&&!p.value)p.focus();return}if(t.closest("[data-cdocx]")){$("#f_cdoc").value="";$("#c_dsel").innerHTML="";const q=$("#f_cq");q.style.display="";q.value="";q.focus();$("#cprev").innerHTML=""}});
document.addEventListener("change",e=>{const t=e.target;if(!t)return;if(t.id==="f_ccan"||t.id==="f_csens")csCheck();if(t.id==="f_ccam"||t.id==="f_cfile"){csAjout(t.files,t.id==="f_ccam");t.value=""}});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target;if(!t)return;const r=t.closest("[data-csr]");if(r){const p=CSC.pages[+r.dataset.csr];if(p){p.rot=(p.rot+90)%360;csPaint()}return}const x=t.closest("[data-csd]");if(x){CSC.pages.splice(+x.dataset.csd,1);csPaint();return}if(t.closest("[data-csx]")){CSC.file=null;csPaint()}});
document.addEventListener("input",e=>{if(e.target.id==="f_direction")srvList(e.target.value);if(/^f_(cs|cy|cx|ce2|cl)$/.test(e.target.id))return compPrev();if(e.target.id==="f_cq")return fillCopieDocs(e.target.value);if(e.target.id==="f_cdem"){delete e.target.dataset.uid;delete e.target.dataset.mail;CSC.u=null;csCheck();return cDemList(e.target.value)}if(e.target.id==="f_cmot"){CSC.mot=e.target.value;return}if(e.target.id==="f_dq")return fillDocs();if(e.target.id==="ps")return searchPeople(e.target.value);if(e.target.id==="pq"){pq=e.target.value;PRL=40;PRO=60;$("#plst").innerHTML=pbody();fillNames();return}if(e.target.id==="q"){f.q=e.target.value;lim=LIM0;clearTimeout(qT);qT=setTimeout(()=>{const l=$("#lst");if(l)l.innerHTML=listHTML()},docs.length>20000?260:docs.length>5000?160:70)}});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-fsec]");if(!t)return;const x=document.getElementById("fsec");if(!x)return;x.hidden=!x.hidden;t.setAttribute("aria-expanded",String(!x.hidden));t.textContent=x.hidden?"Autres actions":"Moins d’actions";if(!x.hidden)try{x.scrollIntoView({block:"nearest",behavior:"smooth"})}catch(err){}});
document.addEventListener("change",e=>{if(e.target.id==="f_ddir"){dsSrv();return fillDocs()}if(e.target.id==="f_dsrv"||e.target.id==="f_dan")return fillDocs();if(e.target.dataset&&e.target.dataset.dd){const id=e.target.dataset.dd,d=docs.find(z=>z.id===id);if(e.target.checked&&d)DS.set(id,d.intitule+" ("+d.annee+")");else DS.delete(id);return dsSel()}if(e.target.id==="xf")return modOutils(()=>readXls(e.target.files[0]));if(e.target.id==="rf")return readRest(e.target.files[0]);if(rptChange(e))return;const m={fs:"s",fd:"dir",fv:"srv",fa:"an",ft:"typ",fe:"st"}[e.target.id];if(m){f[m]=e.target.value;lim=LIM0;if(m==="dir"){f.srv="";render()}else $("#lst").innerHTML=listHTML()}});
init();

/* ===== 5.29 – 5.31 : Transmettre un document de la GED à un ou plusieurs collègues, et suivre chaque envoi =====
   Le collègue reçoit le droit d'ouvrir CE SEUL fichier, pour 1 à 30 jours (7 par défaut), avec son propre compte, où qu'il soit :
   pas de copie, pas d'accès à l'espace, pas de retransmission. Confidentiel : accord du chef de service, puis lecture seule.
   5.30 : suivi de chaque envoi (envoyé, prévenu par e-mail, vu dans l'application, ouvert, téléchargé), accusé de lecture à
   l'expéditeur, relance (manuelle et automatique à 2 jours), prolongation, plusieurs destinataires (10 au plus), regroupement
   par date et recherche, journal complet et exportable pour le Service Archivage, carte du tableau de bord.
   5.31 : transmission d'un dossier entier (sous-dossiers compris, un seul e-mail), discussion par échange (expéditeur et
   destinataire seulement, messages conservés), confirmation de lecture « J'ai pris connaissance » inscrite au journal scellé.
   Tout est vérifié et inscrit au journal par le serveur. */
const GT={dos:null,conf:false,fil:null,L:null,t:0,sous:"",dest:[],jours:7,res:[],qt:0,sel:-1,refus:"",q:"",J:null,jp:"30",js:"",jq:"",jt:0,vus:false};
const GTJ=[1,3,7,14,30],GTMAX=10;
const gTrIco={
  send:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/></svg>',
  lock:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
  clock:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  eye:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  shield:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.6-3.4 8.4-8 9-4.6-.6-8-4.4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  undo:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>',
  bell:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/></svg>',
  plus:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  dl:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>',
  search:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  chat:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>',
  folder:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>',
  sign:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>',
  x:'<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check:'<svg viewBox="0 0 52 52" aria-hidden="true"><circle class="gtr-okc" cx="26" cy="26" r="23"/><path class="gtr-okp" d="M15 27l7 7 15-16"/></svg>'
};
/* un document reçu (sans droit sur l'espace) ne se retransmet pas ; l'observateur consulte seulement */
const gTrPeut=f=>!!f&&!P.obs&&!!gniv(f.service_id)&&f.statut!=="corbeille"&&(gniv(f.service_id)!=="deposant"||f.cree_par===P.id);
/* confidentiel ouvert sans droit sur l'espace (transmission ou accès ponctuel) : lecture seule */
const gTrLS=f=>!!f&&!!f.confidentiel&&!gniv(f.service_id);
const gTrBtn=(f,sm)=>gTrPeut(f)?`<button class="${sm?"sm ":""}gtr-b" data-g="xtr" data-id="${esc(f.id)}" title="Transmettre ce document à un ou plusieurs collègues (accès à ce seul fichier)">${gTrIco.send}<span>Transmettre</span></button>`:"";
const gTrIni=n=>String(n||"?").split(/[\s→]+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase()||"?";
const gTrAv=(n,c)=>`<span class="gtr-av${c?" "+c:""}" aria-hidden="true">${esc(gTrIni(n))}</span>`;
const gTrDate=t=>t?new Date(t).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).replace(" "," à ").replace(":","h"):"";
const gTrCourt=t=>{if(!t)return "";const d=new Date(t),n=new Date(),h=d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}).replace(":","h");
  const k=Math.floor((new Date(n.toDateString())-new Date(d.toDateString()))/864e5);return k<=0?"aujourd’hui à "+h:k===1?"hier à "+h:d.toLocaleDateString("fr-FR",{day:"numeric",month:"short"})+" à "+h};
const gTrFin=j=>gTrDate(Date.now()+j*864e5);
function gTrReste(t){const ms=new Date(t)-Date.now();if(ms<=0)return "expiré";const h=Math.round(ms/36e5);return h<48?`encore ${Math.max(1,h)} h`:`encore ${Math.round(ms/864e5)} jours`}
const gTrFils=(L,f)=>[...new Set(L.filter(f).map(x=>x.fil||x.id))];
const gTrNonLus=L=>{const m=new Map();L.forEach(x=>m.set(x.fil||x.id,+x.msg_non_lus||0));return [...m.values()].reduce((a,b)=>a+b,0)};
const gTrAConf=L=>gTrFils(L,x=>x.sens==="recu"&&x.en_cours&&x.confirmation_requise&&!x.confirme_le).length;
const gTrNb=()=>{const L=GT.L||[];return gTrFils(L,x=>x.sens==="a_valider").length+gTrFils(L,x=>x.sens==="recu"&&x.en_cours&&!x.ouvert_le).length+gTrNonLus(L)};
const gTrJournalOK=()=>!!(P.admin||P.arch||P.obs);

async function gTrLoad(force){
  if(!force&&GT.L&&Date.now()-GT.t<20000)return GT.L;
  if(GT.chg)return GT.chg;GT.t=Date.now();
  GT.chg=(async()=>{try{const {data,error}=await gsb().rpc("ged_echanges_v2");if(error)throw error;GT.L=data||[];GT.err=""}catch(e){GT.L=GT.L||[];GT.err=(e&&e.message)||String(e)}
    GT.chg=null;if(!$("#dlg").open&&(tab==="dash"||(tab==="ged"&&G.view==="echanges")))render();return GT.L})();
  return GT.chg;
}

/* ---- fenêtre « Transmettre » (un ou plusieurs collègues) ---- */
/* fichiers d'un dossier et de ses sous-dossiers (pour l'affichage ; le serveur refait le calcul) */
function gTrArbre(id){const ids=new Set([id]);let n=-1;while(n!==ids.size){n=ids.size;(G.D||[]).forEach(d=>{if(d.parent&&ids.has(d.parent))ids.add(d.id)})}return (G.F||[]).filter(f=>ids.has(f.dossier)&&f.courant&&f.statut!=="corbeille")}
function gTrOuvrir(f,dos){
  if(dos){const fs=gTrArbre(dos.id);if(P.obs||!gniv(G.srv))return toast("Vous ne pouvez transmettre que les dossiers de vos espaces.");if(!fs.length)return toast("Ce dossier ne contient aucun document à transmettre.");
    f={id:"",nom:dos.nom,taille:fs.reduce((a,x)=>a+(+x.taille||0),0),service_id:G.srv,confidentiel:fs.some(x=>x.confidentiel),_dos:dos.id,_n:fs.length}}
  else if(!gTrPeut(f))return toast(P.obs?"Compte Observateur : consultation seulement.":"Ce document vous a été transmis : vous ne pouvez pas le retransmettre.");
  GT.f=f;GT.dos=dos||null;GT.dest=[];GT.jours=7;GT.res=[];GT.sel=-1;GT.conf=false;
  const k=f._dos?"DOS":gkind(f),s=gsrv(f.service_id);
  gDlg(`<div class="gtr" aria-labelledby="gtr_t">
    <div class="gtr-hd"><span class="gtr-ic">${gTrIco.send}</span><div><h2 id="gtr_t">${f._dos?"Transmettre le dossier":"Transmettre à des collègues"}</h2><p class="mu">Ils pourront ouvrir <b>${f._dos?"les documents de ce dossier":"ce seul document"}</b> avec leur compte, où qu’ils soient. Ils n’auront pas accès au reste de votre espace.</p></div></div>
    <div class="gtr-doc"><span class="gk gk-${k}">${f._dos?gTrIco.folder:k}</span><div class="gtr-docm"><b>${esc(f.nom)}</b><div class="mu">${f._dos?`${f._n} document(s), sous-dossiers compris · `:""}${gsz(f.taille)} · ${esc(s.nom||"Espace")}</div></div>${f.confidentiel?`<span class="b er">${f._dos?"Contient du confidentiel":"Confidentiel"}</span>`:""}</div>
    <label for="gtr_q">Destinataires <span class="mu" id="gtr_nb">(${GTMAX} au plus)</span></label>
    <div class="gtr-dest" id="gtr_dest" aria-live="polite"></div>
    <div class="gtr-qw" id="gtr_qw"><span class="gtr-qi">${gTrIco.search}</span><input id="gtr_q" type="search" autocomplete="off" spellcheck="false" placeholder="Nom ou prénom du collègue" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="gtr_res" maxlength="60">
      <ul class="gtr-res" id="gtr_res" role="listbox" aria-label="Collègues trouvés"></ul></div>
    <div class="gtr-lab" id="gtr_jl">Durée de l’accès</div>
    <div class="gtr-seg" role="radiogroup" aria-labelledby="gtr_jl">${GTJ.map(j=>`<button type="button" role="radio" aria-checked="${j===GT.jours}" class="${j===GT.jours?"on":""}" data-g="xtrj" data-id="${j}">${j} ${j>1?"jours":"jour"}</button>`).join("")}</div>
    <label for="gtr_msg">Message <span class="mu">(facultatif)</span></label>
    <textarea id="gtr_msg" rows="2" maxlength="500" placeholder="Ex. : pour la réunion de jeudi"></textarea>
    <label class="gtr-sw"><input type="checkbox" id="gtr_conf" role="switch"><span class="gtr-swt" aria-hidden="true"></span><span><b>Demander une confirmation de lecture</b><small class="mu">Après lecture, le collègue touche « J’ai pris connaissance » ; la date est inscrite au journal scellé.</small></span></label>
    <ul class="gtr-info" id="gtr_info">${gTrInfo(f)}</ul>
    <div class="acts"><button class="pri gtr-go" id="gtr_go" data-g="xtrgo" disabled>${gTrIco.send}<span id="gtr_gol">Transmettre</span></button><button data-a="close">Annuler</button></div>
  </div>`);
  gTrDest();
  const q=$("#gtr_q");if(q){q.addEventListener("input",gTrChercher);q.addEventListener("keydown",gTrClavier);if(!gTel())q.focus()}
}
function gTrInfo(f){
  const chef=["admin","archiviste","responsable"].includes(gniv(f.service_id));
  return `<li>${gTrIco.clock}<span>Accès jusqu’au <b>${esc(gTrFin(GT.jours))}</b>, puis coupé automatiquement ; vous pourrez le prolonger</span></li>`
   +(f.confidentiel?`<li class="gtr-wa">${gTrIco.lock}<span>${chef?"Confidentiel : ":"Confidentiel : <b>accord du chef de service</b> avant l’envoi, puis "}lecture seule, nom du lecteur en filigrane, sans téléchargement</span></li>`:"")
   +`<li>${gTrIco.eye}<span>Vous suivez chaque envoi (prévenu, vu, ouvert) et êtes averti à la première ouverture ; rappel automatique s’il n’est pas ouvert sous 2 jours</span></li>`
   +`<li>${gTrIco.shield}<span>Aucune copie envoyée ; chaque étape est inscrite au journal scellé (ISO 15489, ISO/IEC 27001)</span></li>`;
}
function gTrDest(){
  const w=$("#gtr_dest"),qw=$("#gtr_qw"),go=$("#gtr_go"),gl=$("#gtr_gol"),nb=$("#gtr_nb");if(!w)return;
  w.innerHTML=GT.dest.map((d,i)=>`<div class="gtr-chip">${gTrAv(d.nom)}<div><b>${esc(d.nom)}</b>${d.detail?`<div class="mu">${esc(d.detail)}</div>`:""}</div><button type="button" class="gtr-chx" data-g="xtrdx" data-id="${i}" aria-label="Retirer ${esc(d.nom)}">${gTrIco.x}</button></div>`).join("");
  if(qw)qw.hidden=GT.dest.length>=GTMAX;
  if(nb)nb.textContent=GT.dest.length?`(${GT.dest.length} / ${GTMAX})`:`(${GTMAX} au plus)`;
  if(go)go.disabled=!GT.dest.length;
  if(gl){const att=GT.f&&GT.f.confidentiel&&!GT.f._dos&&!["admin","archiviste","responsable"].includes(gniv(GT.f.service_id));gl.textContent=(att?"Demander l’accord et transmettre":GT.f&&GT.f._dos?"Transmettre le dossier":"Transmettre")+(GT.dest.length>1?` à ${GT.dest.length} collègues`:"")}
}
function gTrChercher(e){
  const v=e.target.value.trim(),ul=$("#gtr_res");clearTimeout(GT.qt);GT.sel=-1;
  if(v.length<2){GT.res=[];if(ul)ul.innerHTML="";e.target.setAttribute("aria-expanded","false");return}
  GT.qt=setTimeout(async()=>{let r=[];try{const {data,error}=await gsb().rpc("collegues_chercher",{q:v});if(error)throw error;r=data||[]}catch(x){r=[];toast("Recherche impossible : "+((x&&x.message)||x))}
    const q=$("#gtr_q");if(!q||q.value.trim()!==v)return;GT.res=r.filter(c=>!GT.dest.some(d=>d.user_id===c.user_id));gTrListe()},220);
}
function gTrListe(){
  const ul=$("#gtr_res"),q=$("#gtr_q");if(!ul)return;
  ul.innerHTML=GT.res.length?GT.res.map((c,i)=>`<li role="option" id="gtr_o${i}" aria-selected="${i===GT.sel}" class="${i===GT.sel?"on":""}" data-g="xtrd" data-id="${i}">${gTrAv(c.nom)}<div><b>${esc(c.nom)}</b>${c.detail?`<div class="mu">${esc(c.detail)}</div>`:""}</div></li>`).join(""):`<li class="gtr-vide" role="presentation">Aucun collègue trouvé. Vérifiez l’orthographe ou demandez-lui de créer son compte.</li>`;
  if(q){q.setAttribute("aria-expanded",GT.res.length?"true":"false");if(GT.sel>=0)q.setAttribute("aria-activedescendant","gtr_o"+GT.sel);else q.removeAttribute("aria-activedescendant")}
}
function gTrClavier(e){
  if(e.key==="Backspace"&&!e.target.value&&GT.dest.length){GT.dest.pop();gTrDest();return}
  if(!GT.res.length)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();GT.sel=(GT.sel+(e.key==="ArrowDown"?1:-1)+GT.res.length)%GT.res.length;gTrListe()}
  else if(e.key==="Enter"){e.preventDefault();gTrChoisir(GT.sel>=0?GT.sel:0)}
  else if(e.key==="Escape"){e.preventDefault();GT.res=[];gTrListe()}
}
function gTrChoisir(i){const c=GT.res[+i];if(!c||GT.dest.length>=GTMAX)return;if(!GT.dest.some(d=>d.user_id===c.user_id))GT.dest.push(c);GT.res=[];const ul=$("#gtr_res");if(ul)ul.innerHTML="";const q=$("#gtr_q");if(q){q.value="";q.setAttribute("aria-expanded","false");if(!gTel()&&GT.dest.length<GTMAX)q.focus()}gTrDest()}
async function gTrEnvoyer(){
  const f=GT.f,go=$("#gtr_go");if(!f||!GT.dest.length)return;
  if(go){go.disabled=true;go.classList.add("busy")}
  const msg=($("#gtr_msg")||{}).value||"",R=[];
  const conf=!!($("#gtr_conf")||{}).checked;
  for(const d of GT.dest){try{const {data,error}=await gsb().rpc("ged_transmettre_v2",{p_fichiers:f._dos?null:[f.id],p_dest:d.user_id,p_jours:GT.jours,p_message:msg,p_confirmation:conf,p_dossier:f._dos||null});if(error)throw error;R.push({d,r:data})}catch(x){R.push({d,err:(x&&x.message)||String(x)})}}
  const ok=R.filter(x=>!x.err),att=ok.filter(x=>x.r&&!x.r.accordes&&x.r.attente),ko=R.filter(x=>x.err);
  if(!ok.length){if(go){go.disabled=false;go.classList.remove("busy")}return toast("Transmission impossible : "+ko[0].err)}
  GT.L=null;gTrLoad(true);
  if(navigator.vibrate&&gTel())try{navigator.vibrate([10,40,14])}catch(e){}
  const tousAtt=att.length===ok.length,fin=ok.find(x=>x.r&&x.r.expire_le);
  gDlg(`<div class="gtr gtr-ok" role="status">
    <div class="gtr-okv${tousAtt?" att":""}">${gTrIco.check}</div>
    <h2>${tousAtt?"Demande envoyée au chef de service":(f._dos?"Dossier transmis":"Document transmis")+(ok.length>1?` à ${ok.length} collègues`:"")}</h2>
    <p>${tousAtt?`<b>${esc(f.nom)}</b> sera transmis dès l’accord du chef de service de l’espace. Vous serez prévenu de sa décision.`
      :`<b>${esc(f.nom)}</b>${fin?` · accès jusqu’au <b>${esc(gTrDate(fin.r.expire_le))}</b>`:""}. Vos collègues sont prévenus par e-mail et sur leur téléphone ; vous serez averti à leur première ouverture.`}</p>
    <ul class="gtr-bilan">${R.map(x=>`<li>${gTrAv(x.d.nom,"sm")}<span><b>${esc(x.d.nom)}</b></span>${x.err?`<span class="gx-pill er" title="${esc(x.err)}">Non transmis</span>`:!x.r.accordes&&x.r.attente?'<span class="gx-pill wa">Attend l’accord</span>':`<span class="gx-pill ok">Transmis${f._dos?` (${x.r.accordes})`:""}</span>${x.r.attente?`<span class="gx-pill wa">${x.r.attente} en attente d’accord</span>`:""}${x.r.ignores?`<span class="gx-pill" title="déjà transmis ou hors de vos droits">${x.r.ignores} non repris</span>`:""}`}</li>`).join("")}</ul>
    ${ko.length?`<p class="mu gtr-ko">${ko.map(x=>`${esc(x.d.nom)} : ${esc(x.err)}`).join("<br>")}</p>`:""}
    <div class="acts"><button class="pri" data-g="xtrvoir" data-id="envoye">Suivre mes envois</button><button data-a="close">Fermer</button></div></div>`);
}

/* ---- suivi d'un envoi : envoyé → prévenu → vu → ouvert → téléchargé ---- */
function gTrSuivi(x,mini){
  if(x.statut==="attente")return `<ol class="gx-st${mini?" mini":""}" aria-label="Suivi"><li class="ok" title="Demande envoyée ${esc(gTrDate(x.cree_le))}"><i></i><span>Demandé</span></li><li class="wa" title="En attente de l’accord du chef de service"><i></i><span>Accord du chef</span></li><li><i></i><span>Prévenu</span></li><li><i></i><span>Ouvert</span></li></ol>`;
  const av=x.avis_etat,et=[
    ["Envoyé",x.cree_le,"ok"],
    ["Prévenu",x.avis_le,av==="envoye"?"ok":av==="echec"?"er":av==="attente"||av==="envoi"?"wa":"",av==="envoye"?"E-mail parti "+gTrDate(x.avis_le):av==="echec"?"E-mail non remis : vérifiez son adresse":av?"E-mail en cours d’envoi":"Pas d’e-mail (notifications du compte désactivées) : il le verra dans l’application"],
    ["Vu",x.vu_le,x.vu_le?"ok":"","Vu dans sa liste « Reçus »"],
    ["Ouvert",x.ouvert_le,x.ouvert_le?"ok":""]];
  if(x.ouv_part)et[3]=["Ouvert "+x.ouv_part,x.ouvert_le,x.ouvert_le?"ok":x.ouv_n?"wa":"","Documents ouverts : "+x.ouv_part];
  if(!x.lecture_seule&&!x.ouv_part)et.push(["Téléchargé",x.telecharge_le,x.telecharge_le?"ok":""]);
  if(x.confirmation_requise)et.push([x.conf_part?"Confirmé "+x.conf_part:"Confirmé",x.confirme_le,x.confirme_le?"ok":x.conf_n?"wa":"","Prise de connaissance confirmée par le destinataire"]);
  return `<ol class="gx-st${mini?" mini":""}" aria-label="Suivi de l’envoi">${et.map(([l,t,c,tt])=>`<li class="${c}" title="${esc(tt||(t?l+" "+gTrDate(t):l+" : pas encore"))}"><i></i><span>${l}${!mini&&t&&c==="ok"?`<small>${esc(gTrCourt(t))}</small>`:""}</span></li>`).join("")}</ol>`;
}
function gTrEtat(x){
  if(x.statut==="attente")return '<span class="gx-pill wa">En attente du chef de service</span>';
  if(x.statut==="refuse")return '<span class="gx-pill er">Refusée</span>';
  if(x.statut==="retire")return '<span class="gx-pill er">Accès retiré</span>';
  if(!x.en_cours)return '<span class="gx-pill">Expiré</span>';
  const bientot=new Date(x.expire_le)-Date.now()<864e5;
  return `<span class="gx-pill ${bientot?"wa":"ok"}"><i class="gx-dot" aria-hidden="true"></i>${bientot?"Expire bientôt":"Actif"} · ${esc(gTrReste(x.expire_le))}</span>`;
}
const gTrGroupe=t=>{const d=new Date(t),n=new Date(),k=Math.floor((new Date(n.toDateString())-new Date(d.toDateString()))/864e5);return k<=0?"Aujourd’hui":k===1?"Hier":k<7?"Cette semaine":k<31?"Ce mois-ci":"Plus ancien"};
const gTrCherche=(x,q)=>!q||norm([x.fichier_nom,x.lot_nom||"",x.de_nom,x.a_nom,x.message||""].join(" ")).includes(norm(q));
/* 5.31 : regroupe les documents d'un même dossier transmis en une seule carte */
function gTrItems(V){const m=new Map(),out=[];for(const x of V){if(x.lot){const k=x.sens+":"+x.lot;let it=m.get(k);if(!it){it={lot:true,x,rows:[]};m.set(k,it);out.push(it)}it.rows.push(x)}else out.push({lot:false,x,rows:[x]})}return out}

/* ---- onglet « Échanges » : reçus, envoyés, à valider, journal (Service Archivage) ---- */
function gTrView(){
  if(!GT.L){gTrLoad();return '<div class="sk" style="height:46px;margin-bottom:10px"></div><div class="sk" style="height:120px"></div><div class="sk" style="height:120px"></div>'}
  const L=GT.L,par={recu:L.filter(x=>x.sens==="recu"),envoye:L.filter(x=>x.sens==="envoye"),a_valider:L.filter(x=>x.sens==="a_valider")};
  if(!GT.sous)GT.sous=par.a_valider.length?"a_valider":par.recu.length||!par.envoye.length?"recu":"envoye";
  if(GT.sous==="journal"&&!gTrJournalOK())GT.sous="recu";
  const sg=[["recu","Reçus",par.recu.filter(x=>x.en_cours&&!x.ouvert_le).length],["envoye","Envoyés",par.envoye.filter(x=>x.en_cours&&!x.ouvert_le).length,"n2"]]
    .concat(par.a_valider.length||GT.sous==="a_valider"?[["a_valider","À valider",par.a_valider.length]]:[]).concat(gTrJournalOK()?[["journal","Journal",0]]:[]);
  const seg=`<div class="gx-bar0"><div class="gx-seg" role="tablist" aria-label="Échanges">${sg.map(([k,l,n,c])=>`<button role="tab" aria-selected="${GT.sous===k}" class="${GT.sous===k?"on":""}" data-g="xtrs" data-id="${k}">${l}${n?`<span class="gx-n${c?" "+c:""}" title="${c?"non ouverts par le destinataire":"à traiter"}">${n}</span>`:""}</button>`).join("")}</div>
    ${GT.sous!=="journal"?`<label class="gx-q"><span class="sr">Rechercher dans les échanges</span>${gTrIco.search}<input id="gx_q" type="search" placeholder="Rechercher un document, un collègue…" value="${esc(GT.q)}" autocomplete="off"></label>`:""}</div>`;
  if(GT.sous==="journal")return `<div class="gx">${seg}${gTrJournal()}</div>`;
  if(GT.sous==="recu"&&!GT.vus&&par.recu.some(x=>x.en_cours&&!x.vu_le)){GT.vus=true;gsb().rpc("ged_echanges_vus").then(()=>{const t=new Date().toISOString();(GT.L||[]).forEach(x=>{if(x.sens==="recu"&&x.en_cours&&!x.vu_le)x.vu_le=t})},()=>{})}
  return `<div class="gx">${seg}<div id="gx_lst">${gTrListeHTML()}</div></div>`;
}
function gTrListeHTML(){
  const L=GT.L||[],V=L.filter(x=>x.sens===GT.sous&&gTrCherche(x,GT.q));
  const intro={recu:"Documents que des collègues vous ont transmis. Vous n’avez accès qu’à ces fichiers, jusqu’à la date indiquée.",
    envoye:"Suivez chaque envoi : prévenu, vu, ouvert. Relancez, prolongez ou retirez l’accès à tout moment.",
    a_valider:"Transmissions de documents confidentiels de vos espaces, en attente de votre accord."}[GT.sous];
  const vide=GT.q?["Aucun résultat","Aucun échange ne correspond à « "+GT.q+" »."]:{recu:["Aucun document reçu","Quand un collègue vous transmet un document de la GED, il apparaît ici, et vous êtes prévenu par e-mail et sur votre téléphone."],
    envoye:["Aucun document transmis","Ouvrez un document de vos espaces puis touchez « Transmettre » pour l’envoyer à un ou plusieurs collègues, même dans une autre région ou un autre pays."],
    a_valider:["Rien à valider","Les demandes de transmission de documents confidentiels de vos espaces apparaîtront ici."]}[GT.sous];
  if(!V.length)return `<p class="mu gx-intro">${intro}</p><div class="card gx-vide"><span class="gtr-ic">${gTrIco.send}</span><b>${esc(vide[0])}</b><div class="mu">${esc(vide[1])}</div></div>`;
  let g="";return `<p class="mu gx-intro">${intro}</p>`+gTrItems(V).map(it=>{const k=gTrGroupe(it.x.cree_le),h=k!==g?`<h4 class="gx-g">${k}</h4>`:"";g=k;return h+(it.lot?gTrCarteLot(it):gTrCarte(it.x))}).join("");
}
function gTrCarte(x){
  const k=gkind({nom:x.fichier_nom,mime:x.mime}),qui=x.sens==="recu"?x.de_nom:x.sens==="envoye"?x.a_nom:x.de_nom+" → "+x.a_nom;
  const tot=(x.duree_jours||7)*864e5,pc=x.en_cours&&x.expire_le?Math.max(2,Math.min(100,Math.round((new Date(x.expire_le)-Date.now())/tot*100))):0;
  const relOK=x.sens==="envoye"&&x.en_cours&&!x.ouvert_le&&(x.relances||0)<5&&(!x.relance_le||Date.now()-new Date(x.relance_le)>12*36e5);
  let acts="";
  if(x.sens==="recu"&&x.en_cours)acts=`<button class="sm pri" data-g="xtro" data-id="${esc(x.fichier_id)}">${gTrIco.eye}<span>Ouvrir</span></button>${x.lecture_seule?`<span class="gx-ls">${gTrIco.lock}Lecture seule</span>`:`<button class="sm" data-g="xtrdl" data-id="${esc(x.fichier_id)}">${gTrIco.dl}<span>Télécharger</span></button>`}${x.confirmation_requise&&!x.confirme_le?`<button class="sm gx-sig" data-g="xtrconf" data-id="${esc(x.fil||x.id)}" title="${x.ouvert_le?"Confirmer avoir lu ce document":"Ouvrez d’abord le document"}">${gTrIco.sign}<span>J’ai pris connaissance</span></button>`:""}`;
  if(x.sens==="envoye"){
    if(relOK)acts+=`<button class="sm" data-g="xtrrel" data-id="${esc(x.id)}" title="Renvoyer un rappel par e-mail et sur le téléphone">${gTrIco.bell}<span>Relancer</span></button>`;
    if(x.statut==="accorde")acts+=`<button class="sm" data-g="xtrpro" data-id="${esc(x.id)}" title="Prolonger l’accès de 7 jours (30 jours au plus)">${gTrIco.plus}<span>Prolonger 7 j</span></button>`;
    if(x.en_cours||x.statut==="attente")acts+=`<button class="sm gx-dan" data-g="xtrret" data-id="${esc(x.id)}">${gTrIco.undo}<span>Retirer l’accès</span></button>`;
  }
  if(x.sens==="a_valider")acts=GT.refus===x.id?`<label class="gx-mot" for="gx_m">Motif du refus</label><input id="gx_m" maxlength="300" placeholder="Ex. : document réservé à la Direction"><button class="sm" data-g="xtrkogo" data-id="${esc(x.id)}">Confirmer le refus</button><button class="sm" data-g="xtrkox" data-id="">Annuler</button>`
    :`<button class="sm pri" data-g="xtrok" data-id="${esc(x.id)}">Accepter</button><button class="sm" data-g="xtrko" data-id="${esc(x.id)}">Refuser</button><button class="sm" data-g="xtro" data-id="${esc(x.fichier_id)}">Voir le document</button>`;
  if(x.sens!=="a_valider")acts+=gTrDiscBtn(x);
  const neuf=x.sens==="recu"&&x.en_cours&&!x.ouvert_le;
  return `<article class="card gx-c${x.en_cours?" on":""}${x.statut==="attente"?" att":""}${neuf?" neuf":""}">
    <div class="gx-top"><span class="gk gk-${k}">${k}</span><div class="gx-m"><b class="gx-nom">${neuf?'<i class="gx-new" aria-label="Nouveau"></i>':""}${esc(x.fichier_nom)}</b>
      <div class="gx-qui">${gTrAv(qui,"sm")}<span>${x.sens==="recu"?"De":x.sens==="envoye"?"À":""} <b>${esc(qui)}</b> · ${esc(gTrCourt(x.cree_le))} · ${gsz(x.taille)}</span></div></div>${gTrEtat(x)}</div>
    ${x.message?`<blockquote class="gx-msg">${esc(x.message)}</blockquote>`:""}
    ${x.sens!=="recu"&&x.statut!=="refuse"?gTrSuivi(x):""}${x.sens==="recu"&&x.confirmation_requise?`<div class="gx-cf${x.confirme_le?" ok":""}">${gTrIco.sign}${x.confirme_le?"Prise de connaissance confirmée "+esc(gTrCourt(x.confirme_le)):"Confirmation de lecture demandée par l’expéditeur"}</div>`:""}
    ${x.en_cours?`<div class="gx-bar" role="img" aria-label="Temps d’accès restant : ${pc} %"><i style="width:${pc}%"></i></div>`:""}
    <div class="gx-meta">${x.sens==="recu"&&x.ouvert_le?`<span class="gx-vu ok">${gTrIco.eye}Ouvert ${esc(gTrCourt(x.ouvert_le))}</span>`:""}${x.confidentiel?`<span class="b er">Confidentiel</span>`:""}${x.relances?`<span class="mu">${x.relances} rappel(s) envoyé(s)</span>`:""}${x.statut==="refuse"&&x.motif?`<span class="mu">Motif : ${esc(x.motif)}</span>`:""}${x.retire_nom?`<span class="mu">Retiré par ${esc(x.retire_nom)}</span>`:""}${x.sens!=="a_valider"&&x.traite_nom&&x.confidentiel&&x.statut!=="attente"?`<span class="mu">Accord : ${esc(x.traite_nom)}</span>`:""}</div>
    ${acts?`<div class="acts gx-acts">${acts}</div>`:""}
  </article>`;
}

/* ---- journal de tous les échanges (Service Archivage, administrateur, observateur) ---- */
async function gTrJLoad(){
  const p=GT.jp,du=p==="tout"?null:new Date(Date.now()-(+p)*864e5).toISOString().slice(0,10);
  GT.J=null;const t=++GT.jt;
  try{const {data,error}=await gsb().rpc("ged_echanges_journal_v2",{p_du:du,p_au:null});if(error)throw error;if(t!==GT.jt)return;GT.J=data||[]}catch(e){if(t!==GT.jt)return;GT.J=[];toast("Journal indisponible : "+((e&&e.message)||e))}
  if(tab==="ged"&&G.view==="echanges"&&GT.sous==="journal"&&!$("#dlg").open)render();
}
const gTrJEtat=x=>x.statut==="attente"?"attente":x.statut==="refuse"?"refuse":x.statut==="retire"?"retire":!x.en_cours?"expire":x.ouvert_le?"ouvert":"non_ouvert";
const GTJE={ouvert:"Ouvert",non_ouvert:"Pas encore ouvert",attente:"En attente d’accord",retire:"Accès retiré",refuse:"Refusé",expire:"Expiré"};
function gTrJournal(){
  if(!GT.J){if(!GT.jt||GT.J===null)gTrJLoad();return '<div class="kpis gx-k">'+'<div class="kpi sk" style="height:84px"></div>'.repeat(4)+'</div><div class="sk" style="height:200px"></div>'}
  const J=GT.J,V=J.filter(x=>(!GT.js||gTrJEtat(x)===GT.js)&&gTrCherche(x,GT.jq));
  const n=J.length,cq=J.filter(x=>x.confirmation_requise).length,cok=J.filter(x=>x.confirme_le).length,ouv=J.filter(x=>x.ouvert_le).length,acc=J.filter(x=>x.statut==="accorde").length,att=J.filter(x=>x.statut==="attente").length,non=J.filter(x=>x.en_cours&&!x.ouvert_le).length,conf=J.filter(x=>x.confidentiel).length;
  const pct=acc?Math.round(ouv/acc*100):0;
  const per=[["7","7 jours"],["30","30 jours"],["365","12 mois"],["tout","Tout"]];
  return `<div class="kpis gx-k">
      <div class="kpi"><b>${n}</b><span class="mu">Documents transmis${cq?` · ${cok}/${cq} lectures confirmées`:""}</span></div>
      <div class="kpi"><b>${pct} %</b><span class="mu">Ouvertes par le destinataire</span><i class="gx-kb" style="--p:${pct}%"></i></div>
      <button class="kpi" data-g="xtrjs" data-id="non_ouvert"><b style="color:${non?"var(--wa)":"inherit"}">${non}</b><span class="mu">En cours, pas encore ouvertes</span></button>
      <button class="kpi" data-g="xtrjs" data-id="attente"><b style="color:${att?"var(--or)":"inherit"}">${att}</b><span class="mu">En attente d’accord${conf?` · ${conf} confidentielle(s)`:""}</span></button></div>
    <div class="gx-jf"><div class="gx-seg sm" role="radiogroup" aria-label="Période">${per.map(([k,l])=>`<button role="radio" aria-checked="${GT.jp===k}" class="${GT.jp===k?"on":""}" data-g="xtrjp" data-id="${k}">${l}</button>`).join("")}</div>
      <select id="gx_js" aria-label="État"><option value="">Tous les états</option>${Object.entries(GTJE).map(([k,l])=>`<option value="${k}" ${GT.js===k?"selected":""}>${l}</option>`).join("")}</select>
      <label class="gx-q"><span class="sr">Rechercher dans le journal</span>${gTrIco.search}<input id="gx_jq" type="search" placeholder="Document, expéditeur, destinataire…" value="${esc(GT.jq)}" autocomplete="off"></label>
      <button class="sm" data-g="xtrcsv" ${V.length?"":"disabled"}>${gTrIco.dl}<span>Exporter (${V.length})</span></button></div>
    <div id="gx_jl">${gTrJListe(V)}</div>`;
}
function gTrJListe(V){
  if(!V.length)return '<div class="card gx-vide"><b>Aucune transmission</b><div class="mu">Aucun échange ne correspond à ces filtres.</div></div>';
  return `<div class="gx-tw"><table class="gx-t"><thead><tr><th scope="col">Date</th><th scope="col">Document</th><th scope="col">De → À</th><th scope="col">Suivi</th><th scope="col">État</th></tr></thead><tbody>${V.slice(0,500).map(x=>`<tr>
    <td data-l="Date">${esc(gTrDate(x.cree_le))}</td>
    <td data-l="Document"><b>${esc(x.fichier_nom)}</b>${x.confidentiel?' <span class="b er">Confidentiel</span>':""}<div class="mu">${x.lot?`${gTrIco.folder} Dossier « ${esc(x.lot_nom||"")} » · `:""}${esc(gsrv(x.service_id).nom||"")}${+x.msg_nb?` · ${x.msg_nb} message(s)`:""}</div></td>
    <td data-l="De → À">${esc(x.de_nom||"")} <span class="mu">→</span> <b>${esc(x.a_nom||"")}</b>${x.message?`<div class="mu">« ${esc(x.message)} »</div>`:""}</td>
    <td data-l="Suivi">${x.statut==="refuse"?`<span class="mu">${esc(x.motif||"")}</span>`:gTrSuivi(Object.assign({},x,{mime:""}),true)}</td>
    <td data-l="État"><span class="gx-pill ${({ouvert:"ok",non_ouvert:"wa",attente:"wa",retire:"er",refuse:"er"})[gTrJEtat(x)]||""}">${GTJE[gTrJEtat(x)]}</span>${x.relances?`<div class="mu">${x.relances} rappel(s)</div>`:""}</td></tr>`).join("")}</tbody></table></div>${V.length>500?`<p class="mu">500 premières lignes affichées ; l’export contient les ${V.length}.</p>`:""}`;
}
function gTrCSV(){
  const V=(GT.J||[]).filter(x=>(!GT.js||gTrJEtat(x)===GT.js)&&gTrCherche(x,GT.jq)),d=t=>t?new Date(t).toLocaleString("fr-FR"):"",c=v=>{v=String(v==null?"":v);if(/^[=+\-@]/.test(v))v="'"+v;return /[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const L=[["Date d’envoi","Document","Dossier transmis","Espace","Confidentiel","Expéditeur","Destinataire","Message","Durée (jours)","État","E-mail parti le","Vu le","Ouvert le","Téléchargé le","Confirmation demandée","Confirmé le","Messages échangés","Rappels","Accès jusqu’au","Accord ou refus par","Retiré par","Motif"]]
    .concat(V.map(x=>[d(x.cree_le),x.fichier_nom,x.lot_nom||"",gsrv(x.service_id).nom||"",x.confidentiel?"oui":"non",x.de_nom,x.a_nom,x.message||"",x.duree_jours||"",GTJE[gTrJEtat(x)],d(x.avis_le),d(x.vu_le),d(x.ouvert_le),d(x.telecharge_le),x.confirmation_requise?"oui":"non",d(x.confirme_le),x.msg_nb||0,x.relances||0,d(x.expire_le),x.traite_nom||"",x.retire_nom||"",x.motif||""]));
  const csv="﻿"+L.map(r=>r.map(c).join(";")).join("\r\n");
  gOffer(new Blob([csv],{type:"text/csv;charset=utf-8"}),"journal-echanges-ged-"+new Date().toISOString().slice(0,10)+".csv","Exporter le journal des échanges");
}

/* ---- carte du tableau de bord : ce qui attend l'utilisateur, et où en sont ses envois ---- */
function gTrDash(){
  if(!GT.L){if(!GT.chg&&Date.now()-GT.t>20000)gTrLoad();return ""}
  const L=GT.L,it=f=>gTrItems(L.filter(f)).map(i=>i.lot?Object.assign(gTrAgrege(i.rows),{_lot:i.rows.length}):i.x);
  const av=it(x=>x.sens==="a_valider"),rn=it(x=>x.sens==="recu"&&x.en_cours&&!x.ouvert_le),env=it(x=>x.sens==="envoye"&&(x.en_cours||x.statut==="attente")),en=env.filter(x=>x.en_cours&&!x.ouvert_le);
  const ac=gTrAConf(L),nl=gTrNonLus(L);
  if(!av.length&&!rn.length&&!env.length&&!ac&&!nl&&!L.some(x=>x.sens==="recu"&&x.en_cours))return "";
  const ligne=(x,act)=>{const k=x._lot?"DOS":gkind({nom:x.fichier_nom,mime:x.mime});return `<div class="gxd-l"><span class="gk gk-${k} sm">${x._lot?gTrIco.folder:k}</span><div class="gxd-m"><b>${x._lot?`Dossier « ${esc(x.lot_nom||"")} » (${x._lot})`:esc(x.fichier_nom)}</b><span class="mu">${x.sens==="recu"?"De "+esc(x.de_nom):x.sens==="envoye"?"À "+esc(x.a_nom):esc(x.de_nom)+" → "+esc(x.a_nom)} · ${esc(gTrCourt(x.cree_le))}</span>${x.sens==="envoye"?gTrSuivi(x,true):""}</div>${act}</div>`};
  const rows=[].concat(av.slice(0,2).map(x=>ligne(x,`<button class="sm pri" data-g="xtrvoir" data-id="a_valider">Valider</button>`)),
    rn.slice(0,3).map(x=>ligne(x,x._lot?`<button class="sm pri" data-g="xtrvoir" data-id="recu">Voir</button>`:`<button class="sm pri" data-g="xtro" data-id="${esc(x.fichier_id)}">Ouvrir</button>`)),
    env.slice(0,Math.max(0,4-Math.min(2,av.length)-Math.min(3,rn.length))).map(x=>ligne(x,x.ouvert_le?`<span class="gx-pill ok">Ouvert</span>`:x.statut==="attente"?`<span class="gx-pill wa">Accord</span>`:`<span class="gx-pill wa">Non ouvert</span>`)));
  return `<section class="card gxd" aria-labelledby="gxd_t">
    <div class="gxd-h"><span class="gtr-ic sm">${gTrIco.send}</span><div><h3 id="gxd_t">Échanges de documents</h3><div class="gxd-c">
      ${rn.length?`<span class="gx-pill or">${rn.length} reçu(s) à ouvrir</span>`:""}${av.length?`<span class="gx-pill wa">${av.length} à valider</span>`:""}${ac?`<span class="gx-pill or">${ac} lecture(s) à confirmer</span>`:""}${nl?`<button class="gx-pill ac" data-g="xtrvoir" data-id="${L.some(x=>x.sens==="recu"&&+x.msg_non_lus)?"recu":"envoye"}">${gTrIco.chat}${nl} message(s) non lu(s)</button>`:""}${env.length?`<span class="gx-pill">${env.length} envoi(s) en cours${en.length?` · ${en.length} non ouvert(s)`:""}</span>`:""}</div></div>
      <button class="sm gxd-all" data-g="xtrvoir" data-id="${av.length?"a_valider":rn.length?"recu":"envoye"}">Tout voir</button></div>
    ${rows.join("")||'<p class="mu">Rien en attente.</p>'}</section>`;
}

async function gTrFichier(id){
  let f=gfile(id);if(f)return f;
  const {data,error}=await gsb().from("ged_fichiers").select(GCOLS).eq("id",id).maybeSingle();if(error)throw error;
  if(!data)throw new Error("Vous n’avez plus accès à ce document (accès expiré ou retiré).");
  const m=new Map((G.SR||[]).map(x=>[x.id,x]));m.set(data.id,data);G.SR=[...m.values()].slice(-300);return data;
}
function gTrMaj(){const l=$("#gx_lst");if(l&&GT.sous!=="journal")l.innerHTML=gTrListeHTML();else render()}
async function gTrAct(g,id){
  if(g==="xtr"){const f=gfile(id);return gTrOuvrir(f)}
  if(g==="xtrdos"){const d=(G.D||[]).find(x=>x.id===id);if(!d)return;return gTrOuvrir(null,{id:d.id,nom:d.nom})}
  if(g==="xtrmsg")return gTrFil(id);
  if(g==="xtrmsgenv"){const t=$("#gfil_t2"),v=((t||{}).value||"").trim();if(!v)return t&&t.focus();const b=document.querySelector(".gfil-env");if(b)b.disabled=true;
    const {error}=await gsb().rpc("ged_echange_ecrire",{p_fil:id,p_texte:v});if(b)b.disabled=false;if(error)return toast("Message non envoyé : "+error.message);if(t){t.value="";t.focus()}await gTrFilCharger(id);return}
  if(g==="xtrconf"){const {data,error}=await gsb().rpc("ged_transmission_confirmer",{p_fil:id});if(error)return toast(error.message);toast("Prise de connaissance confirmée"+(data&&data.restants?` · ${data.restants} document(s) restent à ouvrir puis confirmer`:"")+" : l’expéditeur est prévenu.");return gTrLoad(true)}
  if(g==="xtrlot"){const [a,lot]=id.split("|"),x=(GT.L||[]).find(y=>y.lot===lot);if(!x)return;
    if(a==="retirer"&&!await ask(`Retirer l’accès de ${x.a_nom} à tout le dossier « ${x.lot_nom} » ?\n\nIl ne pourra plus ouvrir aucun de ses documents. L’action est inscrite au journal.`,"Retirer l’accès"))return;
    const {data,error}=await gsb().rpc("ged_lot_agir",{p_lot:lot,p_action:a,p_jours:7});if(error)return toast(error.message);
    toast(a==="retirer"?"Accès au dossier retiré.":a==="prolonger"?"Accès au dossier prolongé de 7 jours : votre collègue est prévenu.":"Rappel envoyé par e-mail et sur son téléphone.");return gTrLoad(true)}
  if(g==="xtrlok"){const {data,error}=await gsb().rpc("ged_transmission_traiter_lot",{p_lot:id,p_accorder:true,p_motif:""});if(error)return toast("Validation impossible : "+error.message);toast(`${(data&&data.traites)||0} document(s) acceptés : le collègue est prévenu.`);return gTrLoad(true)}
  if(g==="xtrlkogo"){const m=(($("#gx_m")||{}).value||"").trim();if(m.length<3)return toast("Indiquez le motif du refus (3 caractères au moins).");
    const {error}=await gsb().rpc("ged_transmission_traiter_lot",{p_lot:id,p_accorder:false,p_motif:m});if(error)return toast("Refus impossible : "+error.message);GT.refus="";toast("Transmission refusée : l’expéditeur est prévenu.");return gTrLoad(true)}
  if(g==="xtrj"){GT.jours=+id||7;document.querySelectorAll(".gtr-seg button").forEach(b=>{const on=+b.dataset.id===GT.jours;b.classList.toggle("on",on);b.setAttribute("aria-checked",on)});const i=$("#gtr_info");if(i&&GT.f)i.innerHTML=gTrInfo(GT.f);return}
  if(g==="xtrd")return gTrChoisir(id);
  if(g==="xtrdx"){GT.dest.splice(+id,1);gTrDest();const q=$("#gtr_q");if(q)q.focus();return}
  if(g==="xtrgo")return gTrEnvoyer();
  if(g==="xtrvoir"){gClose();G.view="echanges";GT.sous=id||"envoye";GT.q="";const ch=tab!=="ged";tab="ged";renderNow();if(ch)window.scrollTo(0,0);return}
  if(g==="xtrs"){GT.sous=id;GT.refus="";if(id==="journal"){GT.J=null;GT.jt=0}else gTrLoad();return render()}
  if(g==="xtrjp"){GT.jp=id;GT.J=null;GT.jt=0;return render()}
  if(g==="xtrjs"){GT.js=GT.js===id?"":id;return render()}
  if(g==="xtrcsv")return gTrCSV();
  if(g==="xtro"||g==="xtrdl"){const f=await gTrFichier(id);return gedAct(g==="xtro"?"open":"dl",f.id).then(()=>gTrLoad(true))}
  if(g==="xtrret"){const x=(GT.L||[]).find(y=>y.id===id);if(!x)return;if(!await ask(`Retirer l’accès de ${x.a_nom} au document « ${x.fichier_nom} » ?\n\nIl ne pourra plus l’ouvrir. L’action est inscrite au journal.`,"Retirer l’accès"))return;
    const {error}=await gsb().rpc("ged_transmission_retirer",{p_id:id});if(error)return toast("Retrait impossible : "+error.message);toast("Accès retiré.");return gTrLoad(true)}
  if(g==="xtrrel"){const {error}=await gsb().rpc("ged_transmission_relancer",{p_id:id});if(error)return toast("Relance impossible : "+error.message);toast("Rappel envoyé par e-mail et sur son téléphone.");return gTrLoad(true)}
  if(g==="xtrpro"){const {data,error}=await gsb().rpc("ged_transmission_prolonger",{p_id:id,p_jours:7});if(error)return toast("Prolongation impossible : "+error.message);toast("Accès prolongé jusqu’au "+gTrDate(data&&data.expire_le)+" : votre collègue est prévenu.");return gTrLoad(true)}
  if(g==="xtrok"){const {error}=await gsb().rpc("ged_transmission_traiter",{p_id:id,p_accorder:true,p_motif:""});if(error)return toast("Validation impossible : "+error.message);toast("Transmission acceptée : le collègue est prévenu.");return gTrLoad(true)}
  if(g==="xtrko"){GT.refus=id;gTrMaj();const m=$("#gx_m");if(m)m.focus();return}
  if(g==="xtrkox"){GT.refus="";return gTrMaj()}
  if(g==="xtrkogo"){const m=(($("#gx_m")||{}).value||"").trim();if(m.length<3)return toast("Indiquez le motif du refus (3 caractères au moins).");
    const {error}=await gsb().rpc("ged_transmission_traiter",{p_id:id,p_accorder:false,p_motif:m});if(error)return toast("Refus impossible : "+error.message);GT.refus="";toast("Transmission refusée : l’expéditeur est prévenu.");return gTrLoad(true)}
}
document.addEventListener("input",e=>{const t=e.target;
  if(t.id==="gx_q"){GT.q=t.value;const l=$("#gx_lst");if(l)l.innerHTML=gTrListeHTML()}
  else if(t.id==="gx_jq"){GT.jq=t.value;const l=$("#gx_jl");if(l)l.innerHTML=gTrJListe((GT.J||[]).filter(x=>(!GT.js||gTrJEtat(x)===GT.js)&&gTrCherche(x,GT.jq)))}});
document.addEventListener("change",e=>{if(e.target.id==="gx_js"){GT.js=e.target.value;render()}});

/* ---- 5.31 : carte d'un dossier transmis ---- */
const gTrDiscBtn=x=>`<button class="sm gx-dis" data-g="xtrmsg" data-id="${esc(x.fil||x.id)}" title="Discuter avec ${esc(x.sens==="recu"?x.de_nom:x.a_nom)} au sujet de cet échange">${gTrIco.chat}<span>Discussion${+x.msg_nb?` (${x.msg_nb})`:""}</span>${+x.msg_non_lus?`<i class="gx-nl" aria-label="${x.msg_non_lus} non lu(s)">${x.msg_non_lus}</i>`:""}</button>`;
function gTrAgrege(R){const x=R[0],n=R.length,ouv=R.filter(r=>r.ouvert_le),cq=R.filter(r=>r.confirmation_requise),cok=cq.filter(r=>r.confirme_le),enc=R.filter(r=>r.en_cours),att=R.filter(r=>r.statut==="attente");
  const mn=a=>a.length?a.reduce((m,v)=>v<m?v:m):null,mx=a=>a.length?a.reduce((m,v)=>v>m?v:m):null;
  return Object.assign({},x,{statut:enc.length?"accorde":att.length?"attente":x.statut,en_cours:enc.length>0,expire_le:mx(R.map(r=>r.expire_le).filter(Boolean))||x.expire_le,
    vu_le:mn(R.map(r=>r.vu_le).filter(Boolean)),ouvert_le:ouv.length===n?mx(ouv.map(r=>r.ouvert_le)):null,ouv_part:ouv.length+"/"+n,ouv_n:ouv.length,lecture_seule:true,
    confirmation_requise:cq.length>0,confirme_le:cq.length&&cok.length===cq.length?mx(cok.map(r=>r.confirme_le)):null,conf_part:cq.length?cok.length+"/"+cq.length:"",conf_n:cok.length,
    relances:Math.max(...R.map(r=>+r.relances||0)),relance_le:mx(R.map(r=>r.relance_le).filter(Boolean)),taille:R.reduce((a,r)=>a+(+r.taille||0),0),confidentiel:R.some(r=>r.confidentiel),msg_nb:x.msg_nb,msg_non_lus:x.msg_non_lus})}
function gTrCarteLot(it){
  const R=it.rows,a=gTrAgrege(R),n=R.length,qui=a.sens==="recu"?a.de_nom:a.sens==="envoye"?a.a_nom:a.de_nom+" → "+a.a_nom;
  const tot=(a.duree_jours||7)*864e5,pc=a.en_cours&&a.expire_le?Math.max(2,Math.min(100,Math.round((new Date(a.expire_le)-Date.now())/tot*100))):0,lid=a.lot;
  const nonOuv=R.filter(r=>r.en_cours&&!r.ouvert_le).length,relOK=a.sens==="envoye"&&a.en_cours&&nonOuv&&a.relances<5&&(!a.relance_le||Date.now()-new Date(a.relance_le)>12*36e5);
  const etat=r=>r.statut==="attente"?'<span class="gx-pill wa">Attend l’accord</span>':r.statut==="refuse"?'<span class="gx-pill er">Refusé</span>':r.statut==="retire"?'<span class="gx-pill er">Retiré</span>':!r.en_cours?'<span class="gx-pill">Expiré</span>'
    :r.confirme_le?'<span class="gx-pill ok">Confirmé</span>':r.ouvert_le?`<span class="gx-pill ok" title="${esc(gTrDate(r.ouvert_le))}">Ouvert</span>`:'<span class="gx-pill wa">Non ouvert</span>';
  const liste=R.map(r=>{const k=gkind({nom:r.fichier_nom,mime:r.mime});return `<li><span class="gk gk-${k} sm">${k}</span><span class="gx-lf">${esc(r.fichier_nom)}<small class="mu">${gsz(r.taille)}${r.confidentiel?" · confidentiel":""}</small></span>${etat(r)}${a.sens==="recu"&&r.en_cours?`<button class="sm" data-g="xtro" data-id="${esc(r.fichier_id)}" aria-label="Ouvrir ${esc(r.fichier_nom)}">Ouvrir</button>`:a.sens==="a_valider"?`<button class="sm" data-g="xtro" data-id="${esc(r.fichier_id)}">Voir</button>`:""}</li>`}).join("");
  let acts="";
  if(a.sens==="recu"&&a.en_cours&&a.confirmation_requise&&!a.confirme_le)acts+=`<button class="sm pri gx-sig" data-g="xtrconf" data-id="${esc(lid)}">${gTrIco.sign}<span>J’ai pris connaissance des documents ouverts</span></button>`;
  if(a.sens==="envoye"){
    if(relOK)acts+=`<button class="sm" data-g="xtrlot" data-id="relancer|${esc(lid)}">${gTrIco.bell}<span>Relancer</span></button>`;
    if(a.en_cours)acts+=`<button class="sm" data-g="xtrlot" data-id="prolonger|${esc(lid)}">${gTrIco.plus}<span>Prolonger 7 j</span></button>`;
    if(a.en_cours||a.statut==="attente")acts+=`<button class="sm gx-dan" data-g="xtrlot" data-id="retirer|${esc(lid)}">${gTrIco.undo}<span>Retirer l’accès</span></button>`;
  }
  if(a.sens==="a_valider")acts=GT.refus===lid?`<label class="gx-mot" for="gx_m">Motif du refus</label><input id="gx_m" maxlength="300" placeholder="Ex. : documents réservés à la Direction"><button class="sm" data-g="xtrlkogo" data-id="${esc(lid)}">Confirmer le refus</button><button class="sm" data-g="xtrkox" data-id="">Annuler</button>`
    :`<button class="sm pri" data-g="xtrlok" data-id="${esc(lid)}">Accepter (${n})</button><button class="sm" data-g="xtrko" data-id="${esc(lid)}">Refuser</button>`;
  if(a.sens!=="a_valider")acts+=gTrDiscBtn(a);
  const neuf=a.sens==="recu"&&a.en_cours&&nonOuv;
  return `<article class="card gx-c gx-lot${a.en_cours?" on":""}${a.statut==="attente"?" att":""}${neuf?" neuf":""}">
    <div class="gx-top"><span class="gk gk-DOS">${gTrIco.folder}</span><div class="gx-m"><b class="gx-nom">${neuf?'<i class="gx-new" aria-label="Nouveau"></i>':""}Dossier « ${esc(a.lot_nom||"")} »</b>
      <div class="gx-qui">${gTrAv(qui,"sm")}<span>${a.sens==="recu"?"De":a.sens==="envoye"?"À":""} <b>${esc(qui)}</b> · ${n} document(s) · ${esc(gTrCourt(a.cree_le))} · ${gsz(a.taille)}</span></div></div>${gTrEtat(a)}</div>
    ${a.message?`<blockquote class="gx-msg">${esc(a.message)}</blockquote>`:""}
    ${a.sens!=="recu"&&a.statut!=="refuse"?gTrSuivi(a):""}
    ${a.en_cours?`<div class="gx-bar" role="img" aria-label="Temps d’accès restant : ${pc} %"><i style="width:${pc}%"></i></div>`:""}
    <details class="gx-ld"${a.sens==="recu"&&neuf?" open":""}><summary>${n} document(s) du dossier · ${R.filter(r=>r.ouvert_le).length} ouvert(s)${a.confirmation_requise?` · ${R.filter(r=>r.confirme_le).length} confirmé(s)`:""}</summary><ul>${liste}</ul></details>
    <div class="gx-meta">${a.confidentiel?`<span class="b er">Contient du confidentiel</span>`:""}${a.relances?`<span class="mu">${a.relances} rappel(s) envoyé(s)</span>`:""}</div>
    ${acts?`<div class="acts gx-acts">${acts}</div>`:""}
  </article>`;
}

/* ---- 5.31 : discussion d'un échange (expéditeur et destinataire seulement ; messages conservés) ---- */
async function gTrFil(fil){
  const x=(GT.L||[]).find(y=>(y.fil||y.id)===fil);if(!x)return;
  const titre=x.lot?"le dossier « "+x.lot_nom+" »":"« "+x.fichier_nom+" »",avec=x.sens==="recu"?x.de_nom:x.a_nom;GT.fil=fil;
  gDlg(`<div class="gtr gfil" aria-labelledby="gfil_t">
    <div class="gtr-hd"><span class="gtr-ic">${gTrIco.chat}</span><div><h2 id="gfil_t">Discussion avec ${esc(avec)}</h2><p class="mu">Au sujet de <b>${esc(titre)}</b>. Seuls vous deux voyez ces messages ; ils sont conservés avec l’échange.</p></div></div>
    <div class="gfil-l" id="gfil_l" role="log" aria-live="polite" aria-label="Messages"><div class="sk" style="height:48px"></div><div class="sk" style="height:48px;margin-left:30%"></div></div>
    <div class="gfil-w"><label class="sr" for="gfil_t2">Votre message</label><textarea id="gfil_t2" rows="2" maxlength="1000" placeholder="Votre message… (Ctrl + Entrée pour envoyer)"></textarea><button class="pri gfil-env" data-g="xtrmsgenv" data-id="${esc(fil)}" aria-label="Envoyer">${gTrIco.send}</button></div>
    <div class="acts"><button data-a="close">Fermer</button></div></div>`,true);
  const t=$("#gfil_t2");if(t){t.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();gTrAct("xtrmsgenv",fil)}});if(!gTel())t.focus()}
  await gTrFilCharger(fil);
}
async function gTrFilCharger(fil){
  let M=[];try{const {data,error}=await gsb().rpc("ged_echange_messages",{p_fil:fil});if(error)throw error;M=data||[]}catch(e){const l=$("#gfil_l");if(l)l.innerHTML=`<p class="mu">Messages indisponibles : ${esc((e&&e.message)||e)}</p>`;return}
  (GT.L||[]).forEach(y=>{if((y.fil||y.id)===fil){y.msg_non_lus=0;y.msg_nb=M.length}});
  const l=$("#gfil_l");if(!l)return;let j="";
  l.innerHTML=M.length?M.map(m=>{const d=gTrGroupe(m.cree_le),h=d!==j?`<div class="gfil-j"><span>${d}</span></div>`:"";j=d;
    return h+`<div class="gfil-m${m.moi?" moi":""}"><div class="gfil-b">${esc(m.texte).replace(/\n/g,"<br>")}</div><span class="gfil-h">${m.moi?"Vous":esc(m.auteur_nom)} · ${esc(gTrCourt(m.cree_le))}</span></div>`}).join("")
    :`<div class="gfil-v">${gTrIco.chat}<b>Aucun message pour l’instant</b><span class="mu">Posez une question, précisez une page, ou confirmez la bonne réception.</span></div>`;
  l.scrollTop=l.scrollHeight;
}
