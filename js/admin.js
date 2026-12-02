/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   Versements, équipe et accès, administration, export et import Excel – fichier issu du découpage de index.html (4.93). Ne pas modifier sans relancer tests/csp.js. */
/* ---- ancien script intégré n°7 (3/4) ---- */
/* ---- Versements ---- */
const VSTAT={propose:"Proposé par le service",a_controler:"Pris en charge – à contrôler",accepte:"Accepté",renvoye:"Renvoyé au service",annule:"Annulé"};
/* ---- 4.77 – Suivi des versements par direction : campagne annuelle, propositions des services, prise en charge ---- */
const VSB={propose:"wa",a_controler:"wa",accepte:"ok",renvoye:"er",annule:""};
const CST={verse:["Versé","ok"],en_cours:["Pris en charge","wa"],propose:["Proposé","wa"],attendu:["Attendu",""],retard:["En retard","er"],exclu:["Non concerné",""]};
let VS={d:null,t:0,busy:false,err:"",sig:null,f:"tous"};
const estResp=()=>!P.arch&&P.fn==="Responsable de service";
async function vsLoad(){const sb=gsb();if(!sb||VS.busy||!(P.arch||estResp()))return;VS.busy=true;
  try{const {data,error}=await sb.rpc("versements_suivi");if(error)throw error;VS.d=data||{};VS.err=""}catch(e){VS.err=(e&&e.message)||"Suivi indisponible"}
  finally{VS.busy=false;VS.t=Date.now();if(tab==="vers")render()}}
const vDate=v=>v.proposeLe||v.creeLe||v.date||"";
function vCard(v){
  const n=(v.lignes||[]).length,moi=!!(v.proposePar&&v.proposePar===P.id);
  const etat=v.statut==="propose"?"proposé le "+fmt(v.proposeLe)+(v.proposeNom?" par "+esc(v.proposeNom):"")+(v.souhait?" · remise souhaitée le "+fmt(v.souhait):"")
    :v.statut==="renvoye"?"renvoyé au service"+(v.motifRenvoi?" : "+esc(v.motifRenvoi):"")
    :v.statut==="annule"?"proposition annulée":v.date?"pris en charge le "+fmt(v.date):"régularisation historique";
  return `<div class="card"><div class="top"><b>${esc(v.num)}</b><span class="b ${VSB[v.statut]??"wa"}">${esc(VSTAT[v.statut]||v.statut||"")}</span></div>
  <div class="mu">${esc(v.direction)} › ${esc(v.service)} · ${esc(v.type)} · ${esc(v.periode||v.annee||"")}</div>
  <div class="mu">${n} dossier(s) · ${etat}${nAnom(v)?` · <span style="color:var(--er)">${nAnom(v)} anomalie(s)</span>`:""}</div>
  <div class="acts"><button class="sm" data-a="vdet" data-v="${esc(v.id)}">Voir le bordereau</button>${v.statut==="propose"&&P.arch?`<button class="sm pri w" data-a="vpris" data-v="${esc(v.id)}">Prendre en charge</button><button class="sm w" data-a="vrenv" data-v="${esc(v.id)}">Renvoyer</button>`:""}${v.statut==="propose"&&moi&&!P.arch?`<button class="sm" data-a="vpann" data-v="${esc(v.id)}">Annuler la proposition</button>`:""}</div></div>`;
}
function campHTML(){
  const d=VS.d,resp=estResp();
  if(!d)return VS.err?`<div class="card late"><b>Suivi des versements indisponible</b><div class="mu">${esc(VS.err)}</div><div class="acts"><button class="sm" data-a="vsre">Réessayer</button></div></div>`:(P.arch||resp)?'<div class="card"><div class="mu">Chargement du suivi des versements…</div></div>':"";
  if(resp&&d.sans_perimetre)return `<div class="card late"><b>Votre compte n’est rattaché à aucun service</b><div class="mu">Demandez au Service Archivage de compléter votre rattachement pour suivre et proposer les versements de votre service.</div></div>`;
  const c=d.campagne,S=d.services||[];
  if(!c)return P.admin?`<details class="card cmpd"><summary><b>Campagne annuelle de versement</b> <span class="mu">(facultatif)</span></summary><div class="mu">Ouvrez une campagne annuelle : chaque service voit ce qui est attendu, reçoit des rappels automatiques et propose son versement depuis l’application.</div><div class="acts"><button class="sm" data-a="cmpregl">Ouvrir une campagne</button></div></details>`
    :resp?`<div class="card"><b>Versements de votre service</b><div class="mu">Pour remettre des dossiers au Service Archivage, touchez « Proposer un versement » : saisissez la liste des dossiers, le Service Archivage planifie ensuite la prise en charge. Vous êtes prévenu à chaque étape.</div></div>`:"";
  const cnt=k=>S.filter(s=>s.statut===k).length,conc=S.filter(s=>s.statut!=="exclu"),ok=cnt("verse"),jr=+d.jours_restants;
  const pc=conc.length?Math.round(ok*100/conc.length):0;
  const delai=jr>0?`dans ${jr} jour${jr>1?"s":""}`:jr===0?"aujourd’hui":`dépassée de ${-jr} jour${jr<-1?"s":""}`;
  const head=`<div class="top"><b>Campagne de versement ${esc(c.annee)}</b>${P.admin?`<button class="sm" data-a="cmpregl">Régler la campagne</button>`:""}</div>
   <div class="mu">Dossiers attendus : exercice ${esc(c.exercice||"")} et antérieurs · date limite <b>${fmt(c.echeance)}</b> (${delai})</div>${c.message?`<div class="mu" style="margin-top:4px">${esc(c.message)}</div>`:""}`;
  if(resp)return `<div class="card cmp">${head}${S.map(s=>`<div class="cmpl"><span><b>${esc(s.service)}</b></span><span class="b ${CST[s.statut][1]}">${CST[s.statut][0]}</span></div><div class="mu">${s.statut==="verse"?"Versement accepté"+(s.dernier&&s.dernier.num?" ("+esc(s.dernier.num)+")":"")+". Merci.":s.statut==="en_cours"?"Le Service Archivage contrôle vos dossiers.":s.statut==="propose"?"Votre proposition attend sa prise en charge par le Service Archivage.":s.statut==="exclu"?"Service non concerné par cette campagne.":s.statut==="retard"?"La date limite est dépassée : proposez votre versement dès que possible.":"Aucun versement proposé pour l’instant."}</div>`).join("")||'<div class="mu">Aucun service trouvé pour votre rattachement.</div>'}</div>`;
  const F=[["tous","Tous les services"],["relance","À relancer (attendus et en retard)"],["cours","Proposés ou pris en charge"],["verse","Versés"],["exclu","Non concernés"]];
  const flt=s=>VS.f==="relance"?["attendu","retard"].includes(s.statut):VS.f==="cours"?["propose","en_cours"].includes(s.statut):VS.f==="tous"?true:s.statut===VS.f;
  const L=S.filter(flt);
  return `<div class="card cmp">${head}
   <div class="cmpbar" role="img" aria-label="${ok} services sur ${conc.length} ont versé"><i style="width:${pc}%"></i></div>
   <div class="mu"><b>${ok}</b> service(s) sur ${conc.length} ont versé (${pc} %)</div>
   <div class="cmpk">${["verse","en_cours","propose","attendu","retard","exclu"].map(k=>`<span class="b ${CST[k][1]}">${CST[k][0]} : ${cnt(k)}</span>`).join("")}</div>
   <div class="row" style="margin-top:10px;align-items:center"><label for="vs_f" style="margin:0">Afficher</label><select id="vs_f">${F.map(x=>`<option value="${x[0]}"${x[0]===VS.f?" selected":""}>${x[1]}</option>`).join("")}</select></div>
   ${L.length?pgRend("cs",L,s=>`<div class="cmpl"><span>${esc(s.service)}<br><span class="mu">${esc(s.direction)}</span></span><span class="b ${CST[s.statut][1]}">${CST[s.statut][0]}${s.statut==="verse"&&s.dossiers?" · "+s.dossiers+" dossier(s)":""}</span></div>`,25):vide("Aucun service dans ce filtre.")}
  </div>`;
}
function cmpOpen(){
  const c=(VS.d&&VS.d.campagne)||null,y=new Date().getFullYear(),ex=new Set(((c&&c.exclus)||[]).map(e=>e.direction+"|"+e.service)),G={};
  refSrv.filter(s=>s.nom&&s.direction).forEach(s=>(G[s.direction]=G[s.direction]||[]).push(s.nom));
  $("#dlg").innerHTML=`<h2>${c?"Campagne de versement "+esc(c.annee):"Ouvrir une campagne de versement"}</h2>
  <p class="mu">Pendant la campagne, chaque service voit ce qui est attendu et propose son versement depuis l’onglet « Versements ». À partir de 30 jours avant la date limite, les responsables des services qui n’ont pas versé reçoivent un rappel chaque lundi ; le Service Archivage reçoit la liste des retards.</p>
  ${inp("cy","Année de la campagne",c?c.annee:y,'type="number" inputmode="numeric"')}
  ${inp("cd","Début de la campagne",c?c.debut:y+"-01-01",'type="date"')}${inp("ce","Date limite des versements",c?c.echeance:y+"-03-31",'type="date"')}
  ${inp("cx","Exercice(s) attendu(s)",c?c.exercice:String(y-1))}
  ${inp("cm","Message aux services (facultatif)",c?c.message||"":"")}
  <details class="vh" style="margin-top:10px"><summary>Services non concernés (<span id="cmp_nx">${ex.size}</span>)</summary>${Object.keys(G).sort(ocmp).map(d=>`<div class="mu" style="margin-top:8px"><b>${esc(d)}</b></div>${G[d].sort(ocmp).map(n=>`<label class="pel"><input type="checkbox" class="cmpx" data-d="${esc(d)}" data-s="${esc(n)}"${ex.has(d+"|"+n)?" checked":""}><span>${esc(n)}</span></label>`).join("")}`).join("")}</details>
  <label class="pel"><input type="checkbox" id="f_cp"${c?"":" checked"}><span>Prévenir maintenant par e-mail les responsables des services qui n’ont pas encore versé</span></label>
  <div class="acts"><button class="pri" data-a="cmpsave">Enregistrer</button>${c?`<button data-a="cmpclose">Clore la campagne</button>`:""}<button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
  $("#dlg").querySelectorAll(".cmpx").forEach(x=>x.addEventListener("change",()=>{const n=$("#cmp_nx");if(n)n.textContent=$("#dlg").querySelectorAll(".cmpx:checked").length}));
}
async function cmpSave(actif){
  const g=k=>($("#f_"+k)||{value:""}).value.trim();
  const p=actif?{actif:true,annee:+g("cy"),debut:g("cd"),echeance:g("ce"),exercice:g("cx"),message:g("cm"),prevenir:!!($("#f_cp")||{}).checked,exclus:[...$("#dlg").querySelectorAll(".cmpx:checked")].map(x=>({direction:x.dataset.d,service:x.dataset.s}))}:{actif:false};
  if(actif&&(!p.annee||!p.debut||!p.echeance))return toast("L’année, le début et la date limite sont obligatoires.");
  if(actif&&p.echeance<p.debut)return toast("La date limite doit suivre le début de la campagne.");
  if(!actif&&!await ask("Clore la campagne de versement ? Les rappels automatiques s’arrêtent."))return;
  try{const {data,error}=await gsb().rpc("campagne_regler",{p});if(error)throw error;if($("#dlg").open)$("#dlg").close();
    toast(actif?(data&&data.prevenus?"Campagne enregistrée : "+data.prevenus+" responsable(s) prévenu(s).":"Campagne enregistrée."):"Campagne close.");VS.d=null;vsLoad()}
  catch(e){toast("Enregistrement impossible : "+((e&&e.message)||e))}
}
function vpropOpen(){
  const d=VS.d||{},resp=estResp(),pd=resp?d.perim_dir||"":"",ps=resp?d.perim_srv||"":"";
  if(resp&&!pd)return toast("Votre compte n’est rattaché à aucune direction : contactez le Service Archivage.");
  const srvs=refSrv.filter(s=>s.nom&&s.direction===pd).map(s=>s.nom).sort(ocmp);
  $("#dlg").innerHTML=`<h2>Proposer un versement</h2>
  <p class="mu">Listez les dossiers que votre service remet au Service Archivage. Après l’envoi, le Service Archivage planifie la prise en charge, contrôle les dossiers puis les enregistre à l’inventaire. Vous êtes prévenu à chaque étape.</p>
  ${resp?`<div class="mu"><b>Direction :</b> ${esc(pd)}</div>`:inp("pdir","Direction","",'list="dl_dir"')}
  ${resp&&ps?`<div class="mu"><b>Service :</b> ${esc(ps)}</div>`:resp?`<label for="f_psrv">Service</label><select id="f_psrv">${srvs.map(n=>`<option>${esc(n)}</option>`).join("")}</select>`:inp("psrv","Service","",'list="dl_srv"')}
  <label for="f_ptype">Support</label><select id="f_ptype">${TYPES.map(t=>`<option>${t}</option>`).join("")}</select>
  ${inp("pan","Année (exercice) des dossiers",new Date().getFullYear()-1,'type="number" inputmode="numeric"')}${inp("pper","Période couverte (facultatif)","",'placeholder="ex. janvier à décembre 2025"')}
  ${inp("psou","Date de remise souhaitée (facultatif)","",'type="date"')}${inp("pcon","Personne à contacter (facultatif)","",'placeholder="Nom et téléphone"')}
  ${ligEd("p","Documents à verser")}
  ${inp("pobs","Observations (facultatif)")}
  <div class="acts"><button class="pri" data-a="vpsend">Envoyer la proposition</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
  ligBind("p");
}
async function vpropSend(){
  const g=k=>($("#f_"+k)||{value:""}).value.trim(),d=VS.d||{},resp=estResp();
  const er=ligErreur("p");if(er)return toast(er);
  const lignes=ligDefaut(ligRead("p"),g("pan"));
  if(!lignes.length)return toast("Indiquez au moins un document (intitulé).");
  const p={direction:resp?d.perim_dir:g("pdir"),service:resp&&d.perim_srv?d.perim_srv:g("psrv"),type:g("ptype"),annee:g("pan"),periode:g("pper"),souhait:g("psou"),contact:g("pcon"),obs:g("pobs"),lignes};
  if(!p.direction||!p.service)return toast("La direction et le service sont obligatoires.");
  const b=$('#dlg [data-a="vpsend"]');if(b)b.disabled=true;
  try{const {data,error}=await gsb().rpc("versement_proposer",{p});if(error)throw error;$("#dlg").close();toast("Proposition "+((data&&data.num)||"")+" envoyée au Service Archivage.");vsLoad()}
  catch(e){if(b)b.disabled=false;toast("Envoi impossible : "+((e&&e.message)||e))}
}
function vprisOpen(id){
  const v=versements.find(x=>x.id===id);if(!v)return;
  $("#dlg").innerHTML=`<h2>Prendre en charge ${esc(v.num)}</h2><div class="mu">${esc(v.direction)} › ${esc(v.service)} · ${(v.lignes||[]).length} dossier(s) · ${esc(v.type)}${v.souhait?" · remise souhaitée le "+fmt(v.souhait):""}${v.contact?"<br>Contact : "+esc(v.contact):""}</div>
  ${inp("vdate","Date de prise en charge",v.souhait||today(),'type="date"')}${inp("vrdv","Précisions pour le service (heure, lieu…)","",'placeholder="ex. 10 h, bureau du Service Archivage"')}
  ${inp("vempl","Emplacement de stockage","",'list="dl_emp"')}
  <label for="f_vcat">Catégorie de conservation</label><select id="f_vcat"><option value="">À définir</option>${CAL.map(c=>`<option value="${esc(c[0])}">${esc(c[1])} (${c[2]?c[2]+" ans":"permanent"})</option>`).join("")}</select>
  <p class="mu">Le versement reçoit un numéro VERS et le service est prévenu. Vous contrôlez ensuite les dossiers avant de les accepter.</p>
  <div class="acts"><button class="pri" data-a="vprisok" data-v="${esc(id)}">Confirmer la prise en charge</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
}
async function vprisOk(id){
  const v=versements.find(x=>x.id===id);if(!v||v.statut!=="propose")return;const g=k=>($("#f_"+k)||{value:""}).value.trim();
  if(!g("vdate"))return toast("Indiquez la date de prise en charge.");
  let num;try{num=await freeNum("versements","VERS",versements)}catch(e){return fail(e)}
  try{await db.doc("versements/"+id).update({statut:"a_controler",num,propNum:v.propNum||v.num,date:g("vdate"),rdv:g("vrdv"),empl:g("vempl"),cat:g("vcat"),prisPar:P.id||"x",prisLe:today()});
    jr("Versement pris en charge",num+" (proposition "+(v.propNum||v.num)+") · "+v.service);$("#dlg").close();toast("Pris en charge : "+num+". Le service est prévenu.")}catch(e){fail(e)}
}
async function vrenv(id){
  const v=versements.find(x=>x.id===id);if(!v||v.statut!=="propose")return;
  const m=await askText("Motif du renvoi (il sera communiqué au service) :","");if(m===null)return;if(!m.trim())return toast("Indiquez le motif du renvoi.");
  try{await db.doc("versements/"+id).update({statut:"renvoye",motifRenvoi:m.trim().slice(0,400),renvoyePar:P.id||"x",renvoyeLe:today()});jr("Proposition de versement renvoyée",v.num+" · "+m.trim().slice(0,120));if($("#dlg").open)$("#dlg").close();toast("Proposition renvoyée : le service est prévenu.")}catch(e){fail(e)}
}
async function vpann(id){if(!await ask("Annuler cette proposition de versement ?"))return;
  try{const {error}=await gsb().rpc("versement_proposition_annuler",{p_id:id});if(error)throw error;if($("#dlg").open)$("#dlg").close();toast("Proposition annulée.");vsLoad()}catch(e){toast("Annulation impossible : "+((e&&e.message)||e))}}
const nAnom=v=>v.lignes.filter(l=>l[2]).length;
function vers(){
  const resp=estResp(),sig=versements.map(v=>v.id+":"+v.statut).join("|");
  if((P.arch||resp)&&VS.sig!==sig){VS.sig=sig;setTimeout(vsLoad,0)}
  const a=[...versements].sort((x,y)=>(/HIST/.test(x.num)-/HIST/.test(y.num))||cmp(vDate(y),vDate(x))||cmp(y.num,x.num));
  const prop=P.arch?a.filter(v=>v.statut==="propose"):[],reg=P.arch?a.filter(v=>v.statut!=="propose"):a;
  return `${campHTML()}
  <div class="row">${P.arch?`<button class="pri w" data-a="nvers">+ Nouveau versement</button>`:""}${resp?`<button class="pri" data-a="vprop">Proposer un versement</button>`:""}</div>
  ${prop.length?`<h2>Propositions à prendre en charge (${prop.length})</h2>${prop.map(vCard).join("")}`:""}
  <h2>${resp?"Versements de votre service":"Registre des versements"} (${reg.length})</h2>
  ${reg.length?pgRend("vers",reg,vCard,25):resp?vide("Aucun versement pour votre service pour l’instant.",'<button class="pri" data-a="vprop">Proposer un versement</button>'):empty("vers","Aucun versement pour l’instant","Quand un service vous remet des dossiers, enregistrez le versement : vous le contrôlez, puis son acceptation ajoute les dossiers à l’inventaire.","")}`;
}
/* 4.98 : saisie des dossiers d’un versement ligne par ligne : intitulé ; nombre ; date du document (+ remarque facultative).
   Ligne enregistrée : [intitulé, nombre, remarque/anomalie, support, date AAAA-MM-JJ] (compatible avec les versements existants). */
/* 4.99 : période du document = « AAAA-MM » (mois et année) ou « AAAA » (année seule) ; c’est elle qui fixe l’année de départ de la DUA */
const LIG_AN=()=>new Date().getFullYear();
const ligPer=(y,mo)=>{y=+y;mo=+mo||0;if(!(y>=1900&&y<=LIG_AN())||(mo&&!(mo>=1&&mo<=12)))return "";return mo>=1&&mo<=12?y+"-"+String(mo).padStart(2,"0"):String(y)};
const ligMoisNum=t=>{const k=norm(String(t||"")).replace(/\./g,"");if(!k)return 0;const i=MOIS12.findIndex(m=>norm(m)===k||(k.length>=3&&norm(m).startsWith(k)));return i+1};
const ligDate=x=>{x=String(x||"").trim();if(!x)return "";let m;
  if(m=x.match(/^(\d{4})$/))return ligPer(m[1]);
  if(m=x.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/))return ligPer(m[1],m[2]);
  if(m=x.match(/^(?:\d{1,2}[\/.\-])?(\d{1,2})[\/.\-](\d{4})$/))return ligPer(m[2],m[1]);
  if(m=x.match(/^(?:\d{1,2}(?:er)?\s+)?([A-Za-zÀ-ÿ.]{3,10})\s+(\d{4})$/)){const n=ligMoisNum(m[1]);return n?ligPer(m[2],n):""}
  return ""};
const perDoc=p=>{p=String(p||"");if(!p)return "";const y=p.slice(0,4),mo=+p.slice(5,7);return mo>=1&&mo<=12?MOIS12[mo-1]+" "+y:y};
const ligRow=r=>{const p=String(r[4]||""),mo=+p.slice(5,7)||0;return `<div class="lig" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#e5e7eb)">
  <input class="lg_t" aria-label="Intitulé du document" placeholder="Intitulé du document" value="${esc(r[0]||"")}" style="flex:1 1 240px;min-width:0;margin:0">
  <input class="lg_n" type="number" min="1" max="9999" inputmode="numeric" aria-label="Nombre" title="Nombre" placeholder="Nb" value="${esc(r[1]||1)}" style="flex:0 0 70px;margin:0">
  <button type="button" class="sm" data-a="ligdel" aria-label="Supprimer cette ligne" title="Supprimer cette ligne" style="flex:0 0 auto;margin:0">✕</button>
  <select class="lg_m" aria-label="Mois du document (facultatif)" title="Mois du document (facultatif)" style="flex:1 1 112px;max-width:140px;margin:0"><option value="">Mois –</option>${MOIS12.map((m,i)=>`<option value="${i+1}" ${mo===i+1?"selected":""}>${m}</option>`).join("")}</select>
  <input class="lg_a" type="number" min="1900" max="${LIG_AN()}" inputmode="numeric" aria-label="Année du document" title="Année du document (départ de la DUA)" placeholder="Année" value="${esc(p.slice(0,4))}" style="flex:0 0 86px;margin:0">
  <input class="lg_r" aria-label="Remarque ou anomalie (facultatif)" placeholder="Remarque" value="${esc(r[2]||"")}" style="flex:2 1 90px;min-width:0;margin:0">
</div>`};
const ligEd=(k,titre)=>`<div style="margin-top:10px"><b>${esc(titre)}</b><div class="mu">Une ligne par document : <b>intitulé</b> ; <b>nombre</b> ; <b>date du document</b> = mois et année, ou année seule. La durée de conservation (DUA) court à partir de cette année ; si elle est vide, l’année de l’exercice est retenue. La remarque est facultative.</div></div>
  <div id="lg_${k}" class="ligs">${[0,1,2].map(()=>ligRow(["",1,"","",""])).join("")}</div>
  <div class="row" style="margin-top:6px"><button type="button" class="sm" data-a="ligadd" data-v="${k}">+ Ajouter une ligne</button><span class="mu" id="lgn_${k}" aria-live="polite"></span></div>
  <details style="margin:6px 0"><summary class="mu">Coller une liste (depuis Excel ou un texte)</summary>
  <textarea id="lgp_${k}" rows="5" placeholder="Intitulé ; nombre ; mois et année (MM/AAAA) ou année (AAAA) ; remarque&#10;Factures fournisseurs ; 1 ; 01/2025&#10;Bilan annuel ; 2 ; 2024"></textarea>
  <button type="button" class="sm" data-a="ligpaste" data-v="${k}">Ajouter ces lignes</button></details>`;
function ligCount(k){const b=$("#lg_"+k),n=$("#lgn_"+k);if(!b||!n)return;const a=ligRead(k);n.textContent=a.length?" "+a.length+" document(s) · "+a.reduce((t,l)=>t+l[1],0)+" unité(s)":""}
function ligAdd(k,r){const b=$("#lg_"+k);if(!b)return;b.insertAdjacentHTML("beforeend",ligRow(r||["",1,"","",""]));if(!r){const t=b.lastElementChild.querySelector(".lg_t");if(t)t.focus()}ligCount(k)}
function ligPaste(k){
  const t=$("#lgp_"+k);if(!t)return;const L=t.value.split("\n").map(l=>l.split(/;|\t/).map(x=>x.trim())).filter(x=>x[0]);if(!L.length)return toast("Collez au moins une ligne.");
  const b=$("#lg_"+k);[...b.querySelectorAll(".lig")].forEach(r=>{if(!r.querySelector(".lg_t").value.trim())r.remove()});
  L.forEach(x=>{const d=ligDate(x[2]);ligAdd(k,[x[0],Math.max(1,parseInt(x[1])||1),d||!x[2]?(x[3]||""):[x[2],x[3]].filter(Boolean).join(" · "),"",d])});
  t.value="";toast(L.length+" ligne(s) ajoutée(s) : vérifiez les mois et années.")}
function ligRead(k){return [...document.querySelectorAll("#lg_"+k+" .lig")].map(r=>{const v=c=>(r.querySelector(c)||{value:""}).value.trim();return [v(".lg_t").slice(0,300),Math.min(9999,Math.max(1,parseInt(v(".lg_n"))||1)),v(".lg_r").slice(0,300),"",ligPer(v(".lg_a"),v(".lg_m"))]}).filter(l=>l[0])}
/* lignes à corriger : année hors limites, ou mois choisi sans année ; renvoie le message ou "" */
function ligErreur(k){const e=[];[...document.querySelectorAll("#lg_"+k+" .lig")].forEach((r,i)=>{const t=r.querySelector(".lg_t").value.trim(),a=r.querySelector(".lg_a").value.trim(),m=r.querySelector(".lg_m").value;if(!t)return;
  if(a&&!ligPer(a))e.push("ligne "+(i+1)+" : année "+a+" invalide (1900 à "+LIG_AN()+")");else if(m&&!a)e.push("ligne "+(i+1)+" : indiquez l’année du mois choisi")});return e.length?"À corriger – "+e.slice(0,3).join(" ; ")+(e.length>3?"…":""):""}
/* année vide : l’année de l’exercice du versement est retenue */
const ligDefaut=(L,an)=>L.map(l=>l[4]||!ligPer(an)?l:[l[0],l[1],l[2],l[3],String(an)]);
function ligBind(k){const b=$("#lg_"+k);if(b)b.addEventListener("input",()=>ligCount(k))}
function openVers(){
  $("#dlg").innerHTML=`<h2>Nouveau versement</h2>
  ${inp("direction","Direction versante","",'list="dl_dir"')}${inp("service","Service versant","",'list="dl_srv"')}<div class="row adm"><button type="button" class="sm" data-a="qdir">+ Nouvelle direction</button><button type="button" class="sm" data-a="qsrv">+ Nouveau service</button></div>
  <label for="f_type">Support</label><select id="f_type">${TYPES.map(t=>`<option>${t}</option>`).join("")}</select>
  ${inp("annee","Année (exercice)",new Date().getFullYear()-1,'type="number" inputmode="numeric"')}${inp("periode","Période couverte")}
  ${inp("date","Date de prise en charge",today(),'type="date"')}${inp("empl","Emplacement de stockage","",'list="dl_emp"')}
  <label for="f_cat">Catégorie de conservation</label><select id="f_cat"><option value="">À définir</option>${CAL.map(c=>`<option value="${esc(c[0])}">${esc(c[1])} (${c[2]?c[2]+" ans":"permanent"})</option>`).join("")}</select>
  ${ligEd("v","Documents reçus")}
  ${inp("obs","Observations et recommandations")}
  <div class="acts"><button class="pri" data-a="savevers">Enregistrer</button><button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();ligBind("v");
}
async function saveVers(){
  const g=k=>$("#f_"+k).value.trim();
  const er=ligErreur("v");if(er)return toast(er);
  const lignes=ligDefaut(ligRead("v"),g("annee"));
  if(!g("direction")||!g("service")||!g("annee")||!lignes.length)return toast("Direction, service, année et au moins un document (intitulé) sont obligatoires.");
  let num;try{num=await freeNum("versements","VERS",versements)}catch(e){return fail(e)}
  try{await db.doc("versements/"+hid(num)).set({num,statut:"a_controler",direction:g("direction"),service:g("service"),type:g("type"),annee:+g("annee"),periode:g("periode")||g("annee"),date:g("date"),empl:g("empl"),cat:g("cat"),lignes,obs:g("obs"),par:P.id||"x",creeLe:today()});jr("Versement enregistré",num+" · "+g("direction")+" › "+g("service"));$("#dlg").close()}catch(e){fail(e)}
}
const NCOL=new Intl.Collator('fr',{numeric:true,sensitivity:'base'}),MOISN=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],MRX=/(?:^|[^a-zà-ÿ0-9])(?:(\d{1,2})(?:er)?\s+)?(janv(?:ier)?|f[ée]vr?(?:ier)?|mars|avr(?:il)?|mai|juin|juil(?:let)?|ao[uû]t|sept(?:embre)?|oct(?:obre)?|nov(?:embre)?|d[ée]c(?:embre)?)\.?(?![a-zà-ÿ])/,mNum=w=>{w=String(w).normalize('NFD').replace(/[\u0300-\u036f]/g,'');return w.startsWith('janv')?1:w.startsWith('f')?2:w==='mars'?3:w.startsWith('avr')?4:w==='mai'?5:w==='juin'?6:w.startsWith('juil')?7:w.startsWith('ao')?8:w.startsWith('sept')?9:w.startsWith('oct')?10:w.startsWith('nov')?11:12},dParts=t=>{const s=String(t||'').toLowerCase(),m=s.match(MRX);if(m)return [mNum(m[2]),+m[1]||0];const n=s.match(/[^0-9](\d{1,2})\/\d{4}/);return n&&+n[1]>=1&&+n[1]<=12?[+n[1],0]:[0,0]},dKey=t=>{const s=String(t||''),y=(s.match(/(?:19|20)\d{2}/)||[])[0],[mo,dy]=dParts(s);return mo&&y?+y*10000+mo*100+dy:0},TKC=new WeakMap(),tkOf=d=>{let v=TKC.get(d);if(v!==undefined)return v;const [mo,dy]=dParts(d.intitule),mm=mo||(MOISN.indexOf(String(d.mois||'').toLowerCase())+1)||(MOIS.map(z=>z.toLowerCase()).indexOf(String(d.mois||'').toLowerCase())+1);v=(+d.annee||0)*10000+mm*100+dy;TKC.set(d,v);return v},tcmp=(x,y)=>{const a=tkOf(x),b=tkOf(y);return (a!==b?a-b:0)||NCOL.compare(String(x.intitule),String(y.intitule))},lignesAZ=v=>{const sp=lineSup(v),r=t=>{const i=TYPES.indexOf(t);return i<0?99:i};return [...v.lignes].sort((a,b)=>{const ka=dKey(a[0]),kb=dKey(b[0]);return r(sp(a))-r(sp(b))||(ka&&kb&&ka!==kb?ka-kb:NCOL.compare(String(a[0]),String(b[0])))})};
const lineSup=v=>{const m=new Map();docs.forEach(d=>{if(d.service===v.service&&d.direction===v.direction&&!m.has(d.intitule))m.set(d.intitule,d.type)});const pure=TYPES.includes(v.type)?v.type:"";return l=>l[3]||m.get(l[0])||pure||""};
function invPdf(){
  const a=filtered().sort((x,y)=>ocmp(x.direction,y.direction)||ocmp(x.service,y.service)||x.annee-y.annee||tcmp(x,y));
  if(!a.length)return toast("Aucun document à exporter avec ces filtres.");
  const act={};prets.forEach(p=>{if(p.statut==="en_cours"&&p.docId)act[p.docId]=p});
  const etat=d=>{if(d.statut==="detruit")return "Détruit";if(d.statut!=="en_pret")return "Disponible";const p=act[d.id];return p?"Sorti — emprunté par "+(p.demandeur||"–")+(p.service?" ("+p.service+")":"")+(p.sortie?", le "+fmtR(p.sortie):"")+(p.ref?" · "+p.ref:""):"Sorti"};
  const rows=[];let k1="",k2="",n=0,u=0,dispo=0,sorti=0;
  a.forEach(d=>{if(d.direction!==k1||d.service!==k2){rows.push({band:(d.direction||"–")+"  ›  "+(d.service||"–")});k1=d.direction;k2=d.service}
    n++;u+=+d.nb||1;if(d.statut==="en_pret")sorti++;else if(d.statut!=="detruit")dispo++;
    rows.push([String(n),d.intitule+(d.mois?" ("+d.mois+")":""),String(d.annee||""),d.type||"",String(d.nb||1),etat(d)])});
  const dirs=[...new Set(a.map(d=>d.direction))],srvs=[...new Set(a.map(d=>d.service))];
  const blob=pdfBuild({titre:"LISTE DES DOCUMENTS ARCHIVÉS",ref:"Inventaire du "+fmtR(new Date().toISOString().slice(0,10)),logo:pdfLogo(),types:TYPES,items:[],recapType:"",
    meta:[["Direction",f.dir||(dirs.length===1?dirs[0]:"Toutes ("+dirs.length+")")],["Service",f.srv||(srvs.length===1?srvs[0]:"Tous ("+srvs.length+")")],["Année",f.an||"Toutes"],["Support",f.typ||"Tous"],["Recherche",f.q||"–"],["Documents",a.length+" ("+u+" unité(s))"],["Disponibles",String(dispo)],["En sortie",String(sorti)],["Établi par",P.name||"–"]],
    sections:[{titre:"Liste des documents ("+a.length+")",cols:[{w:24,al:"r"},{w:170},{w:40},{w:54},{w:24,al:"r"},{w:203.28}],head:["N°","Document","Année","Support","Nb","État"],rows}],
    sign:["Archiviste","Chef du Service Archivage"]});
  const nom=[f.dir,f.srv].filter(Boolean).join("-")||"inventaire";
  pdfDialog("Liste des documents","liste-documents-"+nom.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w]+/g,"_").slice(0,50)+".pdf",blob,"Liste des documents – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver la liste des documents (${a.length} entrée(s), ${sorti} en sortie).\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
function versPdf(id){
  const v=versements.find(x=>x.id===id);if(!v)return;const an=v.lignes.filter(l=>l[2]),n=v.lignes.reduce((t,l)=>t+(+l[1]||1),0);
  const st=v.statut==="accepte"?"Accepté"+(v.accepteLe?" le "+fmtR(v.accepteLe):""):(VSTAT[v.statut]||"À contrôler");
  const sec=[];
  if(an.length)sec.push({titre:"Anomalies signalées ("+an.length+")",cols:[{w:240},{w:275.28}],head:["Dossier","Anomalie"],rows:an.map(l=>[l[0],l[2]])});
  const sup=lineSup(v);sec.push({titre:"Liste des dossiers ("+v.lignes.length+")",cols:[{w:30,al:"r"},{w:285},{w:70},{w:75},{w:55.28,al:"r"}],head:["N°","Intitulé","Date","Support","Nb"],rows:(()=>{const out=[],A=lignesAZ(v),ts=[...new Set(A.map(sup))];let n=0;ts.forEach(t=>{const g=A.filter(l=>sup(l)===t);if(ts.length>1)out.push({band:(t||"Autre").toUpperCase()+" — "+g.length+" dossier(s)"});g.forEach(l=>{n++;out.push([String(n),l[0],perDoc(l[4]),sup(l),String(l[1]||1)])})});return out})()});
  const blob=pdfBuild({titre:"RAPPORT DE VERSEMENT",ref:v.num,logo:pdfLogo(),types:TYPES,items:[],recapType:"",
    meta:[["Direction",v.direction],["Service",v.service],["Type",v.type],["Période",v.periode||String(v.annee)],["Prise en charge",v.date?fmtR(v.date):"Non renseignée (régularisation historique)"],["Emplacement",v.empl||"–"],["Statut",st],["Dossiers",v.lignes.length+(n!==v.lignes.length?" ("+n+" unités)":"")],["Anomalies",String(an.length)],["Établi par",P.name||"–"]],
    obs:v.obs||"",sections:sec,sign:["Service versant","Archiviste","Chef du Service Archivage"]});
  pdfDialog("Rapport du versement "+v.num,"rapport-versement-"+v.num.replace(/[^\w-]+/g,"_")+".pdf",blob,"Rapport de versement "+v.num+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver le rapport du versement ${v.num} (${v.direction} › ${v.service}) : ${v.lignes.length} dossier(s) ${v.type}, ${an.length} anomalie(s) signalée(s).\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
function vdet(id){
  const v=versements.find(x=>x.id===id);if(!v)return;
  const an=v.lignes.filter(l=>l[2]);
  const moi=!!(v.proposePar&&v.proposePar===P.id);
  $("#dlg").innerHTML=`<h2>${esc(v.num)} <span class="b ${VSB[v.statut]??"wa"}" style="font-size:12px;vertical-align:middle">${esc(VSTAT[v.statut]||"")}</span></h2><div class="mu">${esc(v.direction)} › ${esc(v.service)} · ${esc(v.type)} · ${esc(v.periode)}<br>${v.statut==="propose"?"Proposé le "+fmt(v.proposeLe)+(v.proposeNom?" par "+esc(v.proposeNom):"")+(v.souhait?" · remise souhaitée le "+fmt(v.souhait):"")+(v.contact?" · contact : "+esc(v.contact):""):v.statut==="renvoye"?"Renvoyé au service"+(v.motifRenvoi?" : "+esc(v.motifRenvoi):""):v.statut==="annule"?"Proposition annulée":v.date?"Pris en charge le "+fmt(v.date)+(v.rdv?" ("+esc(v.rdv)+")":""):"Date de prise en charge non renseignée (régularisation historique)"} · ${v.lignes.length} dossiers${v.empl?" · "+esc(v.empl):""}${v.propNum&&v.propNum!==v.num?"<br>Proposition d’origine : "+esc(v.propNum):""}</div>
  ${an.length?`<h2 style="margin-top:12px">Anomalies (${an.length})</h2>${an.map(l=>`<div class="mu">• ${esc(l[0])} : ${esc(l[2])}</div>`).join("")}`:'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune anomalie signalée dans la liste.</div></div></div>'}
  ${v.obs?`<h2 style="margin-top:12px">Observations et recommandations</h2><div class="mu">${esc(v.obs)}</div>`:""}
  <details style="margin-top:8px"><summary class="mu">Liste des dossiers (${v.lignes.length})</summary>${(sp=>lignesAZ(v).map(l=>`<div class="mu">• ${esc(l[0])}${l[4]?" · "+esc(perDoc(l[4])):""}${sp(l)?" · "+esc(sp(l)):""}${l[1]>1?" ("+l[1]+")":""}</div>`).join(""))(lineSup(v))}</details>
  <div class="acts">${v.statut==="a_controler"&&P.arch?`<button class="pri w" data-a="vacc" data-v="${esc(id)}">Accepter et créer les entrées</button>`:""}${v.statut==="propose"&&P.arch?`<button class="pri w" data-a="vpris" data-v="${esc(id)}">Prendre en charge</button><button class="w" data-a="vrenv" data-v="${esc(id)}">Renvoyer au service</button>`:""}${v.statut==="propose"&&moi&&!P.arch?`<button data-a="vpann" data-v="${esc(id)}">Annuler la proposition</button>`:""}<button class="pri" data-a="vpdf" data-v="${esc(id)}">Rapport PDF / e-mail</button><button data-a="vexp" data-v="${esc(id)}">Exporter le bordereau (Excel)</button><button data-a="close">Fermer</button></div>`;
  $("#dlg").showModal();
}
async function accVers(id){
  const v=versements.find(x=>x.id===id);if(!v||v.statut!=="a_controler")return;
  if(!await ask("Accepter ce versement ? Les "+v.lignes.length+" dossiers seront ajoutés à l’inventaire."))return;
  const base="v"+hid(v.num)+"-";
  try{
    for(let i=0;i<v.lignes.length;i+=10)await Promise.all(v.lignes.slice(i,i+10).map((l,j)=>db.doc("docs/"+base+(i+j+1)).set({direction:v.direction,service:v.service,annee:v.annee,mois:"",type:v.type,intitule:l[0],nb:l[1],cote:"",empl:v.empl||"",mots:"versement "+v.num,obs:l[2]||"",statut:"disponible",cat:v.cat||"",gel:false,...(ligPer(l[4].slice(0,4),l[4].slice(5,7))?{ddoc:ligPer(l[4].slice(0,4),l[4].slice(5,7)),annee:+l[4].slice(0,4),mois:+l[4].slice(5,7)?MOIS12[+l[4].slice(5,7)-1]:""}:{})})));
    jr("Versement accepté",v.num+" · "+v.lignes.length+" dossier(s)");await db.doc("versements/"+id).update({statut:"accepte",accepteLe:today(),accepteePar:P.id||"x"});$("#dlg").close();
  }catch(e){fail(e)}
}
async function expVers(id){
  const v=versements.find(x=>x.id===id);if(!v)return;
  if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger. Rechargez la page.");
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");
  const head=[["NITA SA – Service Archivage"],["Bordereau de versement "+v.num],["Service versant",v.direction+" › "+v.service],["Service récepteur","Service Archivage"],["Date de prise en charge",fmt(v.date)],["Type de document",v.type],["Période couverte",v.periode],["Nombre total de dossiers",v.lignes.length],["Observations",v.obs||""],[],["N°","Dossier","Date du document (mois et année ou année)","Support","Quantité"]];
  const ws=XLSX.utils.aoa_to_sheet([...head,...lignesAZ(v).map((l,i)=>[i+1,l[0],perDoc(l[4]),lineSup(v)(l),l[1]]),[],["Le Chef du Service Archivage","","Le service versant"]]),wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,ws,"Bordereau");
  try{await dl.save({filename:v.num+".xlsx",data:XLSX.write(wb,{bookType:"xlsx",type:"array"})})}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}

/* ---- Équipe et accès ---- */
const FONCTIONS=window.PLATFORM_SB?["Lecteur","Demandeur","Observateur","Archiviste","Responsable de service","Administrateur"]:["Archiviste","Responsable de service","Demandeur","Administrateur"];
async function initUser(){
  try{user=await PF.use("user")}catch(e){user=null}
  if(!user){P.admin=false;P.write=false;return}
  try{
    const m=await user.me();P.id=m.id;P.name=m.name;P.email=m.email||"";P.owner=await user.isOwner();P.admin=await user.canEdit();
    P.write=!!(P.admin||P.owner);
    if(window.PLATFORM_SB){P.write=!!(await user.can("data.write"));P.fn=m.fonction||"";P.sb=true}
    document.body.classList.toggle("ro",!P.write);document.body.classList.toggle("adm",P.admin||P.owner);
    document.body.classList.toggle("stf",!!(P.admin||P.owner||(P.sb&&["Archiviste","Responsable de service"].includes(P.fn))));
  }catch(e){P.admin=false;P.write=false}
}
async function fillNames(){
  if(!user)return;
  const els=[...document.querySelectorAll("[data-uid]")].filter(e=>e.dataset.uid);if(!els.length)return;
  try{const ps=await user.profiles([...new Set(els.map(e=>e.dataset.uid))]);els.forEach(e=>e.textContent=(ps[e.dataset.uid]&&ps[e.dataset.uid].name)||"un membre")}catch(e){}
}

/* Identification des visiteurs en lecture seule + journal des connexions */
let connexions=[];
function connSub(){db.collection("connexions").onSnapshot(sn=>{connexions=sn.docs.map(d=>({id:d.id,...d.data()}));if(tab==="team")render()},()=>{})}
async function visitorGate(){
  let nom="",pre="";try{const o=JSON.parse(localStorage.getItem("arch_visiteur")||"{}");nom=String(o.nom||"");pre=String(o.pre||"")}catch(e){}
  if(!nom||!pre){
    await new Promise(res=>{
      const d=$("#dlg");d.innerHTML=`<h2>Bienvenue</h2><p class="mu">Cette application est en consultation seule. Pour accéder à l’inventaire, indiquez votre nom et votre prénom.</p><label for="v_nom">Nom</label><input id="v_nom" maxlength="40" autocomplete="family-name"><label for="v_pre">Prénom</label><input id="v_pre" maxlength="40" autocomplete="given-name"><div class="acts"><button class="pri" id="v_ok">Entrer</button></div>`;
      const nc=e=>e.preventDefault();d.addEventListener("cancel",nc);
      const ok=()=>{const n=$("#v_nom").value.trim().slice(0,40),p=$("#v_pre").value.trim().slice(0,40);if(n.length<2||p.length<2)return toast("Indiquez votre nom et votre prénom.");nom=n;pre=p;try{localStorage.setItem("arch_visiteur",JSON.stringify({nom,pre}))}catch(e){}d.removeEventListener("cancel",nc);d.close();res()};
      $("#v_ok").onclick=ok;d.showModal();setTimeout(()=>$("#v_nom").focus(),50);
    });
  }
  P.vnom=nom;P.vpre=pre;
  let deja=false;try{deja=sessionStorage.getItem("arch_conn")==="1"}catch(e){}
  if(!deja){
    if(P.id){try{const ref=db.doc("connexions/"+P.id),sn=await ref.get(),n=(sn&&sn.exists&&+sn.data().n)||0,pr=(sn&&sn.exists&&sn.data().premiere)||new Date().toISOString();await ref.set({nom,prenom:pre,compte:String(P.name||"").slice(0,80),premiere:pr,t:new Date().toISOString(),n:n+1});try{sessionStorage.setItem("arch_conn","1")}catch(e){}}catch(e){}}
  }
}
/* Identifiant aléatoire de cet appareil (aucune donnée personnelle), conservé à la déconnexion pour reconnaître l'appareil */
function devId(){let v="";try{v=localStorage.getItem("nita_appareil")||""}catch(e){}
  if(!/^[0-9a-f]{32}$/.test(v)){const a=new Uint8Array(16);crypto.getRandomValues(a);v=[...a].map(x=>x.toString(16).padStart(2,"0")).join("");try{localStorage.setItem("nita_appareil",v)}catch(e){}}return v}
function devLib(ua){ua=ua||navigator.userAgent||"";
  const nav=/Edg\//.test(ua)?"Edge":/SamsungBrowser/.test(ua)?"Samsung Internet":/OPR\/|Opera/.test(ua)?"Opera":/Firefox\//.test(ua)?"Firefox":/Chrome\//.test(ua)?"Chrome":/Safari\//.test(ua)?"Safari":"Navigateur";
  const os=/iPhone/.test(ua)?"iPhone":/iPad/.test(ua)?"iPad":/Android/.test(ua)?"Android":/Windows/.test(ua)?"Windows":/Mac OS X|Macintosh/.test(ua)?"Mac":/Linux/.test(ua)?"Linux":"";
  return nav+(os?" sur "+os:"")}
/* Connexion d'un compte : l'appareil est signalé une fois par session (alerte e-mail côté serveur si l'appareil est nouveau) */
window.addEventListener("nita-pret",()=>{let d=false;try{d=sessionStorage.getItem("nita_dev")==="1"}catch(e){}if(d||!window.PLATFORM_SB)return;
  try{gsb().rpc("appareil_vu",{p_appareil:devId(),p_libelle:devLib()}).then(r=>{if(!r.error)try{sessionStorage.setItem("nita_dev","1")}catch(e){}},()=>{})}catch(e){}});
function connHTML(){
  const arr=[...connexions].sort((x,y)=>String(y.t||"").localeCompare(String(x.t||"")));
  const fd=t=>{if(!t)return"–";const d=new Date(t);return isNaN(d)?"–":d.toLocaleDateString("fr-FR")+" "+d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})};
  return `<h2>Connexions (${arr.length} personne${arr.length>1?"s":""})</h2><div class="mu">Nom et prénom saisis par chaque visiteur à sa première ouverture : ils sont déclaratifs, non vérifiés. Le compte est affiché à côté.</div>`+(arr.length?arr.map(x=>`<div class="card"><div class="top"><div><b>${esc(x.nom)} ${esc(x.prenom)}</b><div class="mu">Dernière visite : ${fd(x.t)}${x.compte?" · compte Claude : "+esc(x.compte):""}</div></div><span class="b">${esc(+x.n||1)} visite${(+x.n||1)>1?"s":""}</span></div></div>`).join("")+`<div class="acts"><button data-a="cxexp">Exporter la liste (CSV)</button></div>`:`<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune connexion enregistrée pour l’instant.</div></div></div>`);
}
async function cxExp(){
  let dl=null;try{dl=await PF.use("downloads")}catch(e){}if(!dl)return toast("Téléchargement indisponible.");
  const q=v=>{v=String(v??"");if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const rows=[["Nom","Prénom","Compte Claude","Dernière visite","Visites"],...[...connexions].sort((a,b)=>String(b.t).localeCompare(String(a.t))).map(c=>[c.nom,c.prenom,c.compte,c.t,c.n])];
  try{await dl.save({filename:"connexions.csv",data:"﻿"+rows.map(r=>r.map(q).join(";")).join("\r\n")})}catch(e){if(!e||e.code!=="declined")toast("Export impossible.")}
}
let annu=[],annuT=0;
/* ---- Suppression définitive d'un compte (serveur : administrateur avec double vérification) ---- */
function cptDel(uid){
  const an=(annu||[]).find(x=>x.user_id===uid)||{},m=membres.find(x=>x.uid===uid),em=an.email||"";
  if(!em)return toast("Adresse du compte introuvable : rechargez la page Équipe.");
  gDlg(`<h2>Supprimer définitivement ce compte ?</h2><p><b>${esc(((m&&(m.prenom||m.nom))?(m.prenom+" "+m.nom).trim()+" – ":"")+em)}</b></p>
  <p class="mu">La personne ne pourra plus jamais se connecter avec ce compte ; sa fonction, son rattachement et ses accès GED sont supprimés. <b>Cette action est irréversible.</b> Son historique (journal, visas, versions des fiches) est conservé.</p>
  <p class="mu">Pour désactiver temporairement, utilisez plutôt « Désactiver ».</p>
  <label for="cpt_conf">Pour confirmer, saisissez l’adresse du compte</label><input id="cpt_conf" autocomplete="off" placeholder="${esc(em)}">
  <div id="cpt_msg" class="mu"></div>
  <div class="acts"><button class="pri" style="background:var(--er)" data-a="cptgo" data-v="${esc(uid)}">Supprimer définitivement</button><button data-a="close">Annuler</button></div>`)}
async function cptGo(uid,btn){
  const conf=(($("#cpt_conf")||{}).value||"").trim(),msg=$("#cpt_msg");
  const an=(annu||[]).find(x=>x.user_id===uid)||{};if(conf.toLowerCase()!==String(an.email||"").toLowerCase()){if(msg){msg.style.color="var(--er)";msg.textContent="L’adresse saisie ne correspond pas."}return}
  if(btn)btn.disabled=true;if(msg){msg.style.color="";msg.textContent="Suppression…"}
  try{const {data,error}=await gsb().functions.invoke("comptes",{body:{action:"supprimer",user_id:uid,confirmation:conf}});
    if(error){let e=error.message||"service indisponible";try{const j=await error.context.json();if(j&&j.erreur)e=j.erreur}catch(x){}throw new Error(e)}
    if(data&&data.erreur)throw new Error(data.erreur);
    membres=membres.filter(x=>x.uid!==uid);annu=(annu||[]).filter(x=>x.user_id!==uid);annuT=0;if(user&&user.annuaireFrais)user.annuaireFrais();$("#dlg").close();toast("Compte supprimé définitivement : "+(data&&data.email||""));render();setTimeout(loadAnnu,500)}
  catch(e){if(btn)btn.disabled=false;if(msg){msg.style.color="var(--er)";msg.textContent="Suppression impossible : "+(e.message||e)}}}
/* ---- Appareils autorisés d'un observateur (administrateur) ---- */
async function devListLoad(uid){
  const box=$("#devlist");if(!box)return;
  try{const {data,error}=await gsb().rpc("appareils_membre",{p_user:uid});if(error)throw error;
    const L=data||[];
    box.innerHTML=L.length?L.map(d=>{const dt=d.derniere?new Date(d.derniere).toLocaleString("fr-FR",{dateStyle:"medium",timeStyle:"short"}):"–";
      return `<div class="card top"><div><b>${esc(d.libelle||"Appareil")}</b> ${d.autorise?'<span class="b ok">autorisé</span>':'<span class="b wa">refusé</span>'}<div class="mu">${esc(d.ip||"")}${d.ip?" · ":""}vu le ${esc(dt)} · ${d.nb||1} connexion(s)</div></div><button class="sm${d.autorise?"":" pri"}" data-devset="${esc(d.appareil)}" data-uid="${esc(uid)}" data-on="${d.autorise?0:1}">${d.autorise?"Révoquer":"Autoriser"}</button></div>`}).join(""):'<div class="mu">Aucun appareil enregistré. Son premier appareil (et le deuxième) seront autorisés automatiquement à la connexion.</div>';
  }catch(e){box.innerHTML='<div class="mu">Chargement impossible : '+esc(e.message||e)+'</div>'}}
async function appareilsDlg(uid){
  const m=membres.find(x=>x.uid===uid)||{},nom=((m.prenom||"")+" "+(m.nom||"")).trim();
  gDlg(`<h2>Appareils autorisés</h2><p class="mu">${esc(nom||"Ce compte")} (observateur) ne peut consulter que depuis ses appareils autorisés : les 2 premiers sont autorisés automatiquement, tout autre appareil est refusé. Révoquez un appareil perdu, ou autorisez-en un nouveau (changement de téléphone).</p><div id="devlist" class="mu">Chargement…</div><div class="acts"><button data-a="close">Fermer</button></div>`);
  await devListLoad(uid);}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('[data-a="devm"]');if(b)appareilsDlg(b.dataset.v)});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-devset]");if(!b)return;
  const app=b.dataset.devset,uid=b.dataset.uid,on=b.dataset.on==="1";
  if(!on&&!(await ask("Révoquer cet appareil ? Le directeur ne pourra plus consulter depuis cet appareil tant qu’il ne sera pas réautorisé.","Révoquer")))return;
  b.disabled=true;
  try{const {error}=await gsb().rpc("appareil_definir",{p_user:uid,p_appareil:app,p_autorise:on});if(error)throw error;toast(on?"Appareil autorisé.":"Appareil révoqué.");await devListLoad(uid)}
  catch(x){b.disabled=false;toast("Action impossible : "+(x.message||x))}});
/* ---- Notifications sur le téléphone (Web Push) pour les administrateurs ---- */
const PUSH_PUB="BOntMWNVv61eOyvCZ2jAx5mqvnmVg95KX6i1cOB1aNg8wy2BqLiJpDXy61F6Zl8a97PbO2EtF8_nfl-Gf-54qXc";
window.ouvrirOnglet=v=>{if(["dash","team","pret","inv"].includes(v)&&(v!=="team"||P.admin)){tab=v;renderNow();window.scrollTo(0,0)}};
try{if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.t==="ouvrir")window.ouvrirOnglet(e.data.v)})}catch(e){}
const pushIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const pushInstalle=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const pushU8=b=>{b=b.replace(/-/g,"+").replace(/_/g,"/");while(b.length%4)b+="=";const s=atob(b);return Uint8Array.from(s,c=>c.charCodeAt(0))};
async function pushSub(){try{const r=await navigator.serviceWorker.ready;return await r.pushManager.getSubscription()}catch(e){return null}}
async function pushRender(){
  const o=$("#push_box");if(!o)return;
  const iosMsg="Sur iPhone et iPad, les notifications ne fonctionnent que dans l’application installée : dans Safari, touchez Partager puis « Sur l’écran d’accueil », ouvrez Archives NITA depuis son icône, puis revenez ici (Mon compte).";
  if(pushIOS()&&!pushInstalle()){o.innerHTML=esc(iosMsg);return}
  if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){o.innerHTML="Ce navigateur ne permet pas les notifications. Sur Android, utilisez Chrome ; sur ordinateur, Chrome, Edge ou Firefox.";return}
  if(Notification.permission==="denied"){o.innerHTML="Les notifications sont bloquées pour cette application. Autorisez-les dans les réglages du téléphone (Notifications › Archives NITA) ou du navigateur, puis revenez ici.";return}
  const sub=Notification.permission==="granted"?await pushSub():null,role=o.dataset.role||"";
  const liste=role==="admin"?"les demandes d’accès à l’application, les demandes de consultation et de reproduction, les demandes d’accès aux documents, les nouvelles recherches et les alertes de sécurité, ainsi que les réponses à vos propres demandes"
    :role==="archiviste"?"les nouvelles demandes et recherches, les réponses à vos demandes et les alertes de sécurité de votre compte"
    :role==="responsable"?"les demandes à valider, les réponses à vos demandes (validée, refusée, documents prêts), les rappels de retour et les alertes de sécurité de votre compte"
    :"les réponses à vos demandes (validée, refusée, documents prêts), les rappels de retour et les retards, les accès aux documents accordés ou refusés, les réponses à vos recherches et les alertes de sécurité de votre compte";
  o.innerHTML=sub?`<p><span class="b ok">Activées sur cet appareil</span></p><p>Vous recevez ici, comme un message, ${liste}.</p><div class="acts" style="position:static;border:0;padding:0;margin:0;flex-wrap:wrap"><button class="sm" data-a="pushtest">Envoyer une notification d’essai</button><button class="sm" data-a="pushoff">Désactiver sur cet appareil</button></div>`
    :`<p>Recevez sur ce téléphone, comme un message WhatsApp et même application fermée, ${liste}. Les e-mails continuent d’arriver.</p><div class="acts" style="position:static;border:0;padding:0;margin:0"><button class="sm pri" data-a="pushon">Activer les notifications</button></div>`;
}
window.pushRender=pushRender;
async function pushOn(btn){
  if(btn)btn.disabled=true;const o=$("#push_box"),etat=t=>{let m=o&&o.querySelector(".pushetat");if(o&&!m){m=document.createElement("p");m.className="pushetat";m.setAttribute("role","status");o.appendChild(m)}if(m)m.innerHTML='<span class="spin" aria-hidden="true"></span> '+esc(t)};
  try{const permP=Notification.requestPermission();etat("Autorisez les notifications dans la fenêtre du téléphone…");const perm=await permP;if(perm!=="granted")throw new Error("vous n’avez pas autorisé les notifications");
    etat("Activation en cours… (jusqu’à une quinzaine de secondes sur Android)");
    let reg=null;try{reg=await navigator.serviceWorker.getRegistration()}catch(e){}if(!reg){try{reg=await navigator.serviceWorker.register("sw.js")}catch(e){}}
    const r=await Promise.race([navigator.serviceWorker.ready,new Promise((_,rej)=>setTimeout(()=>rej(new Error("le service de notifications du téléphone ne répond pas : réessayez dans un instant")),20000))]);
    let sub=await r.pushManager.getSubscription();
    if(!sub)sub=await Promise.race([r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushU8(PUSH_PUB)}),new Promise((_,rej)=>setTimeout(()=>rej(new Error("Google ne répond pas : vérifiez la connexion Internet et réessayez")),30000))]);
    etat("Enregistrement de l’appareil…");
    const {error}=await gsb().rpc("push_abonner",{p:sub.toJSON(),p_libelle:devLib()});if(error)throw error;
    toast("Notifications activées sur cet appareil.")}
  catch(e){toast("Activation impossible : "+((e&&e.message)||e))}
  pushRender()}
async function pushOff(btn){
  if(btn)btn.disabled=true;
  try{const sub=await pushSub();if(sub){try{await gsb().rpc("push_desabonner",{p_endpoint:sub.endpoint})}catch(e){}await sub.unsubscribe()}toast("Notifications désactivées sur cet appareil.")}
  catch(e){toast("Désactivation impossible : "+((e&&e.message)||e))}
  pushRender()}
async function pushTest(btn){
  if(btn)btn.disabled=true;
  try{const {data,error}=await gsb().rpc("push_test");if(error)throw error;toast(data&&data.attente?"Une notification d’essai vient déjà d’être envoyée : patientez quelques secondes.":data&&data.appareils?"Notification d’essai envoyée à "+data.appareils+" appareil(s) : elle arrive dans quelques secondes.":"Aucun appareil abonné.")}
  catch(e){toast("Essai impossible : "+((e&&e.message)||e))}
  if(btn)setTimeout(()=>{btn.disabled=false},3000)}
/* ---- Demandes d'accès déposées depuis la page de connexion (administrateurs) ---- */
let INSC=null;
async function inscLoad(){
  if(!P.admin||!gsb())return false;const avant=INSC?INSC.n+"|"+INSC.L.length:"";
  try{const {data,error}=await gsb().from("inscriptions").select("id,cree_le,nom,prenom,telephone,email,site,direction,service,coordination,poste,statut,traite_le,motif,role_attribue,perim_dir,perim_srv,user_id").order("cree_le",{ascending:false}).limit(80);
    if(error)throw error;INSC={t:Date.now(),L:data||[],n:(data||[]).filter(x=>x.statut==="attente").length}}catch(e){INSC={t:Date.now(),L:[],n:0,err:1}}
  return (INSC.n+"|"+INSC.L.length)!==avant;
}
function inscCarte(x){const h=d=>d?new Date(d).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"}):"";
  const lieu=x.site==="Direction Niamey"?[x.direction,x.service].filter(Boolean).join(" › "):[x.site,x.coordination,x.service].filter(Boolean).join(" › ");
  return `<div class="card"><div class="top"><div><b>${esc(x.prenom+" "+x.nom)}</b> · ${esc(x.poste||"")}<div class="mu">${esc(lieu)}</div>
    <div class="mu"><a href="tel:${esc(String(x.telephone).replace(/[^+0-9]/g,""))}">${esc(x.telephone)}</a> · ${esc(x.email)}${PERSO.test(x.email)?' <span class="b wa">adresse personnelle</span>':""} · demandé le ${esc(h(x.cree_le))}${x.statut==="attente"&&x.user_id?' <span class="b">mot de passe déjà choisi</span>':""}</div>
    ${x.statut!=="attente"?`<div class="mu">${x.statut==="acceptee"?"Acceptée":"Refusée"} le ${esc(h(x.traite_le))}${x.role_attribue?" · rôle "+esc(x.role_attribue):""}${x.perim_dir?" · "+esc(x.perim_dir)+(x.perim_srv?" › "+esc(x.perim_srv):""):""}${x.motif?" · motif : "+esc(x.motif):""}</div>`:""}</div>
    ${x.statut==="attente"?`<div class="acts"><button class="sm pri" data-a="insok" data-v="${esc(x.id)}">Accepter…</button><button class="sm" data-a="insno" data-v="${esc(x.id)}">Refuser…</button></div>`:`<span class="b ${x.statut==="acceptee"?"ok":"er"}">${x.statut==="acceptee"?"Acceptée":"Refusée"}</span>`}</div></div>`}
async function inscRender(){
  const o=$("#insclist");if(!o)return;if(!INSC)await inscLoad();if(!INSC)return;
  if(INSC.err){o.innerHTML='<p class="mu">Demandes indisponibles pour le moment.</p>';return}
  const A=INSC.L.filter(x=>x.statut==="attente"),T=INSC.L.filter(x=>x.statut!=="attente");
  o.innerHTML=(A.length?A.map(inscCarte).join(""):'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune demande en attente.</div></div></div>')+(T.length?`<details style="margin-top:8px"><summary>Demandes déjà traitées (${T.length})</summary>${T.slice(0,30).map(inscCarte).join("")}</details>`:"");
}
const INS_ROLES=[["demandeur","Demandeur (consulte et demande des documents)"],["lecteur","Lecteur (consultation seule)"],["responsable","Responsable (chef de service ou directeur : valide les demandes)"],["observateur","Observateur (direction : voit tout, ne modifie rien)"],["archiviste","Archiviste (Service Archivage)"],["admin","Administrateur"]];
function inscAccepter(id){
  const x=(INSC&&INSC.L||[]).find(y=>y.id===id);if(!x)return;
  const dirs=orgDirs(),dir0=dirs.includes(x.direction)?x.direction:"";
  const srvOpts=d=>`<option value="">Toute la direction</option>`+orgSrvs(d).map(s=>`<option ${s===x.service?"selected":""}>${esc(s)}</option>`).join("");
  gDlg(`<h2>Accepter la demande de ${esc(x.prenom+" "+x.nom)}</h2>
  <p class="mu">${esc(x.poste||"")} · ${esc(x.site==="Direction Niamey"?[x.direction,x.service].join(" › "):[x.site,"coordination "+(x.coordination||""),x.service].join(" › "))} · ${esc(x.email)}</p>
  <label for="ia_role">Rôle</label><select id="ia_role">${INS_ROLES.map(([k,l])=>`<option value="${k}" ${k==="demandeur"?"selected":""}>${esc(l)}</option>`).join("")}</select>
  <label for="ia_dir">Périmètre : direction ou cellule</label><select id="ia_dir"><option value="">Aucun (archiviste ou administrateur)</option>${dirs.map(d=>`<option ${d===dir0?"selected":""}>${esc(d)}</option>`).join("")}</select>
  <label for="ia_srv">Service</label><select id="ia_srv">${srvOpts(dir0)}</select>
  <p class="mu">${x.user_id?"La personne a choisi son mot de passe en faisant sa demande : son compte est activé tout de suite et elle peut se connecter dès maintenant. Elle est prévenue par e-mail.":"Le compte est créé tout de suite ; la personne reçoit un e-mail avec un lien personnel pour choisir son mot de passe."} Les autres administrateurs sont prévenus.</p>
  <div id="ia_msg" class="mu"></div>
  <div class="acts"><button class="pri" data-a="insgo" data-v="${esc(id)}">${x.user_id?"Accepter et activer le compte":"Créer le compte"}</button><button data-a="close">Annuler</button></div>`);
  const sd=$("#ia_dir");if(sd)sd.onchange=()=>{$("#ia_srv").innerHTML=srvOpts(sd.value)};
}
async function inscGo(id,btn){
  const role=$("#ia_role").value,dir=$("#ia_dir").value,srv=$("#ia_srv").value,msg=$("#ia_msg");
  if(["lecteur","demandeur","responsable"].includes(role)&&!dir){msg.style.color="var(--er)";msg.textContent="Choisissez la direction ou la cellule de la personne.";return}
  btn.disabled=true;msg.style.color="";msg.textContent="Création du compte…";
  try{const {data,error}=await gsb().functions.invoke("comptes",{body:{action:"inscription_accepter",id,role,perim_dir:dir,perim_srv:srv}});
    if(error){let e=error.message||"service indisponible";try{const j=await error.context.json();if(j&&j.erreur)e=j.erreur}catch(x){}throw new Error(e)}
    if(data&&data.erreur)throw new Error(data.erreur);
    const x=INSC.L.find(y=>y.id===id);if(x){x.statut="acceptee";x.traite_le=new Date().toISOString();x.role_attribue=role;x.perim_dir=dir;x.perim_srv=srv;INSC.n=INSC.L.filter(y=>y.statut==="attente").length}
    if(data&&data.user_id&&!membres.some(m=>m.uid===data.user_id))membres.push({uid:data.user_id,fonction:{lecteur:"Lecteur",demandeur:"Demandeur",archiviste:"Archiviste",responsable:"Responsable de service",admin:"Administrateur"}[role],nom:x?x.nom:"",prenom:x?x.prenom:"",actif:true,perimDir:dir,perimSrv:srv});
    annuT=0;$("#dlg").close();toast(data&&data.mot_de_passe_choisi?"Compte activé : "+(data.email||"la personne")+" peut se connecter avec le mot de passe choisi lors de sa demande.":"Compte créé : un e-mail a été envoyé à "+(data&&data.email||"la personne")+" pour choisir son mot de passe.");render();setTimeout(loadAnnu,500)}
  catch(e){btn.disabled=false;msg.style.color="var(--er)";msg.textContent="Création impossible : "+(e.message||e)}}
function inscRefuser(id){
  const x=(INSC&&INSC.L||[]).find(y=>y.id===id);if(!x)return;
  gDlg(`<h2>Refuser la demande de ${esc(x.prenom+" "+x.nom)}</h2><label for="ir_m">Motif (envoyé à la personne)</label><textarea id="ir_m" rows="3" maxlength="300" placeholder="Ex. : personne inconnue du service ; utilisez votre adresse professionnelle…"></textarea><div id="ir_msg" class="mu"></div>
  <div class="acts"><button class="pri" style="background:var(--er)" data-a="insnogo" data-v="${esc(id)}">Refuser la demande</button><button data-a="close">Annuler</button></div>`)}
async function inscNoGo(id,btn){
  const m=($("#ir_m").value||"").trim(),msg=$("#ir_msg");if(m.length<3){msg.style.color="var(--er)";msg.textContent="Indiquez le motif du refus.";return}
  btn.disabled=true;try{const {error}=await gsb().rpc("inscription_refuser",{p_id:id,p_motif:m});if(error)throw error;
    const x=INSC.L.find(y=>y.id===id);if(x){x.statut="refusee";x.traite_le=new Date().toISOString();x.motif=m;INSC.n=INSC.L.filter(y=>y.statut==="attente").length}
    $("#dlg").close();toast("Demande refusée : la personne est prévenue par e-mail.");render()}
  catch(e){btn.disabled=false;msg.style.color="var(--er)";msg.textContent="Refus impossible : "+(e.message||e)}}
/* ---- Cloisonnement de l'inventaire par service (appliqué par le serveur) ---- */
const CL={actif:false,t:0,val:[]};
/* ---- Intégrité du journal : registre de preuves chaîné et scellé chaque jour (vérifié par le serveur) ---- */
const PV={r:null,enc:false};
/* ---- Santé du système : contrôle automatique chaque matin (sauvegarde, restauration, journal, tâches, e-mails, capacité, comptes) ---- */
const SA={r:null,t:0,enc:"",msg:""};
async function saLoad(force){if(!window.PLATFORM_SB||!P.admin||!gsb())return;if(!force&&Date.now()-SA.t<60000)return;SA.t=Date.now();
  try{const {data,error}=await gsb().rpc("sante_etat");if(error)throw error;SA.r=data||{};if(tab==="adm")render()}catch(e){}}
async function saCtrl(){if(SA.enc)return;SA.enc="ctrl";SA.msg="";render();
  try{const {error}=await gsb().rpc("sante_controle",{p_notifier:false});if(error)throw error;await saLoad(true);SA.msg="Contrôle effectué."}catch(e){SA.msg="Contrôle impossible : "+((e&&e.message)||e)}SA.enc="";render()}
async function saRest(){if(SA.enc)return;SA.enc="rest";SA.msg="Relecture de la dernière sauvegarde en cours (jusqu’à 2 minutes)…";render();
  try{const {data,error}=await gsb().functions.invoke("r2-sauvegarde",{body:{mode:"verifier"}});
    if(error){let m=error.message||"service indisponible";try{const j=await error.context.json();if(j&&j.erreur)m=j.erreur}catch(x){}throw new Error(m)}
    jr("Test de restauration",(data&&data.ok?"Réussi – ":"Anomalies – ")+((data&&data.detail)||"").slice(0,180));
    await gsb().rpc("sante_controle",{p_notifier:false});await saLoad(true);SA.msg=data&&data.ok?"Test de restauration réussi.":"Le test a relevé des anomalies : voir le détail."}
  catch(e){SA.msg="Test impossible : "+((e&&e.message)||e)}SA.enc="";render()}
/* 4.79 – veille des failles : interroge la base publique OSV pour les versions exactes des bibliothèques publiées */
async function saVeille(){if(SA.enc)return;SA.enc="veille";SA.msg="Vérification des bibliothèques dans la base publique des failles…";render();
  try{const {data,error}=await gsb().functions.invoke("veille",{body:{}});
    if(error){let m=error.message||"service indisponible";try{const j=await error.context.json();if(j&&j.erreur)m=j.message||j.erreur}catch(x){}throw new Error(m)}
    SA.vei=data||null;const F=(data&&data.failles)||[];
    jr("Veille des failles",(data&&data.composants||0)+" bibliothèque(s) vérifiée(s), "+F.length+" faille(s)");
    await gsb().rpc("sante_controle",{p_notifier:false});await saLoad(true);
    SA.msg=F.length?F.length+" faille(s) connue(s) : voir le détail ci-dessous. Elles disparaîtront une fois la version corrigée de l’application publiée.":"Aucune faille connue dans les "+(data&&data.composants||0)+" bibliothèques vérifiées."}
  catch(e){SA.msg="Vérification impossible : "+((e&&e.message)||e)}SA.enc="";render()}
/* ---- « Je cherche un document » : recherches de documents entre collègues (4.50) ---- */
let RC={L:null,t:0,fil:"ouvertes",sel:null,liens:{}};
const RC_S={ouverte:["En cours","wa"],trouvee:["Trouvé","ok"],introuvable:["Introuvable","er"],annulee:["Annulée",""],expiree:["Expirée",""]};
const rcB=x=>{const z=RC_S[x.statut]||[x.statut,""];return `<span class="b ${z[1]}" style="flex:none;width:auto">${esc(z[0])}</span>`};
const rcAge=t=>{const m=Math.round((Date.now()-new Date(t))/60000);return m<60?"il y a "+Math.max(1,m)+" min":m<1440?"il y a "+Math.round(m/60)+" h":"il y a "+Math.round(m/1440)+" j"};
const rcArch=()=>!!(P.admin||P.owner||P.fn==="Archiviste");
async function rcLoad(force){if(!window.PLATFORM_SB||!gsb()||P.lect)return;if(!force&&RC.t&&Date.now()-RC.t<60000)return;RC.t=Date.now();
  try{RC.L=await toutLire(()=>gsb().from("recherches").select("*").order("cree_le",{ascending:false}))}catch(e){RC.L=RC.L||[]}
  const w=$("#rcwrap");if(w)w.innerHTML=rcCarteHTML();const l=$("#rclist");if(l)l.innerHTML=rcListeCorps()}
function rcCarteCorps(){const L=RC.L;if(!L)return '<div class="sk" style="height:46px"></div>';const o=L.filter(x=>x.statut==="ouverte");
  const m=rcMiennes().slice(0,2).map(x=>`<button class="rcl" data-a="rcopen" data-v="${esc(x.id)}"><span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="text-align:left">${esc(x.titre)}</b>${rcB(x)}</span><span class="mu" style="font-size:12px;display:block;text-align:left">Votre recherche · close ${rcAge(x.clos_le)}</span></button>`).join("");
  if(!o.length)return m;
  return m+o.slice(0,3).map(x=>`<button class="rcl" data-a="rcopen" data-v="${esc(x.id)}"><span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="text-align:left">${esc(x.titre)}</b>${x.urgent?'<span class="b er" style="flex:none;width:auto">Urgent</span>':""}</span><span class="mu" style="font-size:12px;display:block;text-align:left">${esc(x.nom)} · ${rcAge(x.cree_le)} · ${x.nb_reponses} réponse(s)${(x.aussi||[]).length?" · "+x.aussi.length+" autre(s) le cherche(nt)":""}</span></button>`).join("")+(o.length>3?`<button class="sm" data-a="rclist">Voir les ${o.length} recherches en cours</button>`:"")}
const rcMiennes=()=>(RC.L||[]).filter(x=>x.user_id===P.id&&x.statut!=="ouverte"&&x.clos_le&&Date.now()-new Date(x.clos_le)<14*86400e3);
function rcCarteHTML(){const n=(RC.L||[]).filter(x=>x.statut==="ouverte").length,m=rcMiennes();if(!n&&!m.length)return "";
  return `<div class="card rcc"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>Recherches de documents${n?` <span class="b wa" style="width:auto">${n} en cours</span>`:""}</b><button class="sm" data-a="rclist">Tout voir</button></div><div class="mu" style="font-size:12px;margin-top:2px">Vous savez où se trouve un de ces documents ? Ouvrez la recherche et répondez.</div><div id="rcbox" style="margin-top:6px">${rcCarteCorps()}</div></div>`}
function rcCarte(){if(!window.PLATFORM_SB||P.lect)return "";setTimeout(()=>rcLoad(),0);return `<div id="rcwrap">${rcCarteHTML()}</div>`}
/* suggestions immédiates : inventaire (déjà en mémoire), texte des fichiers de la GED, recherches semblables */
const rcMots=q=>norm(q).split(/\s+/).filter(w=>w.length>2&&!["les","des","une","pour","dans","avec","sur","aux","du","de","la","le"].includes(w));
function rcInv(q,n){const w=rcMots(q);if(!w.length)return [];const mini=Math.max(1,Math.ceil(w.length/2)),sc=[];
  for(const d of docs){if(d.statut==="detruit")continue;const k=srchKey(d);let c=0;for(const x of w)if(k.includes(x))c++;if(c>=mini)sc.push([c,d])}
  return sc.sort((x,y)=>y[0]-x[0]).slice(0,n).map(x=>x[1])}
let rcT=null,rcSeq=0;
function rcSugg(q,cible,mode){const box=$(cible);if(!box)return;q=(q||"").trim();clearTimeout(rcT);if(q.length<3){box.innerHTML="";return}
  const inv=rcInv(q,mode==="pick"?8:5),w=rcMots(q);
  const sim=mode==="pick"?[]:(RC.L||[]).filter(x=>x.statut==="ouverte"&&x.user_id!==P.id&&(t=>w.filter(m=>t.includes(m)).length>=Math.min(2,w.length))(norm(x.titre+" "+x.details)));
  const invH=inv.map(d=>`<div class="rcs"><div><b>${esc(d.intitule)}</b><div class="mu" style="font-size:12px">${esc(d.cote||"sans cote")} · ${esc(d.service||d.direction||"")} · ${esc(d.annee||"")} · ${d.statut==="en_pret"?"en prêt":"disponible"}</div></div>${mode==="pick"?`<button class="sm pri" data-a="rcpick" data-k="inv" data-v="${esc(d.id)}">Joindre</button>`:`<button class="sm" data-a="rcfiche" data-v="${esc(d.id)}">Voir</button>`}</div>`).join("");
  const simH=sim.slice(0,3).map(x=>`<div class="rcs"><div><b>${esc(x.titre)}</b><div class="mu" style="font-size:12px">${esc(x.nom)} le cherche déjà · ${rcAge(x.cree_le)}</div></div><button class="sm" data-a="rcaussi" data-v="${esc(x.id)}">${(x.aussi||[]).includes(P.id)?"Je suis":"Moi aussi"}</button></div>`).join("");
  const rendu=ged=>{if(!$(cible))return;box.innerHTML=(simH?`<div class="mu rch">Déjà cherché par un collègue</div>${simH}`:"")+(invH?`<div class="mu rch">${mode==="pick"?"Inventaire":"Peut-être déjà dans l’inventaire"}</div>${invH}`:"")+(ged||"")+(!simH&&!invH&&!ged?'<div class="mu" style="font-size:12px">Rien de semblable pour l’instant'+(mode==="pick"?".":" : publiez votre recherche.")+'</div>':"")};
  rendu('<div class="mu rch">Recherche dans le texte des fichiers de la GED…</div>');
  const seq=++rcSeq;rcT=setTimeout(async()=>{let ged="";
    // GED : par le nom du fichier (toujours disponible) et par le texte des pages (quand le fichier est indexé) ; droits appliqués par le serveur
    const brut=q.split(/\s+/).filter(x=>x.length>2).sort((x,y)=>y.length-x.length)[0]||q,nomP=gsb().from("ged_fichiers").select("id,nom,service_id,annee").eq("courant",true).neq("statut","corbeille").ilike("nom","%"+brut.replace(/[%_,()\\]/g," ").trim()+"%").limit(40).then(r=>r.data||[],()=>[]);
    const txtP=gsb().rpc("ged_recherche",{q,lim:12}).then(r=>r.data||[],()=>[]);
    try{const [N,T]=await Promise.all([nomP,txtP]),n=mode==="pick"?6:4,vus=new Set(),L=[];
      N.map(f=>[w.filter(x=>norm(f.nom).includes(x)).length,f]).filter(x=>x[0]>=Math.max(1,Math.ceil(w.length/2))).sort((x,y)=>y[0]-x[0]).forEach(([,f])=>{if(!vus.has(f.id)){vus.add(f.id);L.push({id:f.id,nom:f.nom,txt:"Nom du fichier"+(f.annee?" · "+f.annee:"")})}});
      T.forEach(r=>{if(!vus.has(r.fichier_id)){vus.add(r.fichier_id);L.push({id:r.fichier_id,nom:r.nom,txt:"p. "+esc(r.page)+" : … "+gHl(r.extrait||"",q)+" …",h:1})}});
      if(L.length)ged=`<div class="mu rch">${mode==="pick"?"GED":"Peut-être déjà dans la GED"}</div>`+L.slice(0,n).map(r=>`<div class="rcs"><div><b>${esc(r.nom)}</b><div class="mu gext" style="font-size:12px">${r.h?r.txt:esc(r.txt)}</div></div>${mode==="pick"?`<button class="sm pri" data-a="rcpick" data-k="ged" data-v="${esc(r.id)}" data-n="${esc(r.nom)}">Joindre</button>`:`<button class="sm" data-a="rcged" data-v="${esc(r.id)}">Ouvrir</button>`}</div>`).join("")}catch(e){}
    if(seq===rcSeq)rendu(ged)},450)}
function rcNew(){const d=$("#dlg");
  d.innerHTML=`<h2>Je cherche un document</h2><p class="mu">Décrivez le document : l’application cherche d’abord s’il est déjà dans l’inventaire ou la GED. Sinon, publiez votre recherche : les collègues de votre service et le Service Archivage la verront et vous répondront.</p>
  <label for="rc_t">Document cherché</label><input id="rc_t" maxlength="200" autocomplete="off" placeholder="Ex. : contrat de bail de l’agence de Dosso, 2019">
  <div id="rc_sug" class="rcsug"></div>
  <label for="rc_d">Précisions (facultatif)</label><textarea id="rc_d" rows="2" maxlength="1000" placeholder="Original signé, numéro, période, personne concernée…"></textarea>
  <div class="row" style="gap:8px"><div style="flex:2"><label for="rc_m">Motif (facultatif)</label><input id="rc_m" maxlength="300" placeholder="Renouvellement, contrôle, litige…"></div><div style="flex:1"><label for="rc_e">Pour le (facultatif)</label><input id="rc_e" type="date" min="${today()}"></div></div>
  <label class="lsr"><input type="checkbox" id="rc_u"><span><b>Urgent</b><span class="mu" style="display:block">Prévient aussi par e-mail les collègues de votre service.</span></span></label>
  <div class="acts"><button class="pri" data-a="rcpub">Publier ma recherche</button><button data-a="close">Annuler</button></div>`;
  if(!d.open)d.showModal();const t=$("#rc_t");t.addEventListener("input",()=>rcSugg(t.value,"#rc_sug"));setTimeout(()=>t.focus(),50);rcLoad()}
let rcBusy=false;
async function rcPub(){if(rcBusy)return;const t=(($("#rc_t")||{}).value||"").trim();if(t.length<3)return toast("Décrivez le document cherché (3 caractères au moins).");rcBusy=true;
  try{const {data,error}=await gsb().rpc("recherche_creer",{p_titre:t,p_details:$("#rc_d").value,p_motif:$("#rc_m").value,p_echeance:$("#rc_e").value||null,p_urgent:$("#rc_u").checked});if(error)throw error;
    toast("Recherche publiée : vous serez prévenu par e-mail à chaque réponse.");await rcLoad(true);if(tab==="dash")render();rcOpen(data.id)}catch(e){toast((e&&e.message)||"Publication impossible.")}finally{rcBusy=false}}
const rcLienH=l=>{if(!l)return "";const C=RC.ctx||{},ged=l.type==="ged",acc=ged?!!(C.okG&&C.okG.has(l.id)):!!docs.find(x=>x.id===l.id),dm=C.acc&&C.acc.get(l.type+":"+l.id);
  const tete=`<span><b>${esc(l.label||"Document")}</b><span class="mu" style="font-size:12px;display:block">${ged?"Fichier de la GED":"Fiche d’inventaire"}${l.annee?" · "+esc(l.annee):""}</span></span>`;
  if(acc)return `<div class="rclien">${tete}<span style="display:flex;gap:6px;flex-wrap:wrap">${ged?`<button class="sm pri" data-a="rcged" data-v="${esc(l.id)}">Ouvrir</button><button class="sm" data-a="rcdl" data-v="${esc(l.id)}">Télécharger</button>`:`<button class="sm pri" data-a="rcfiche" data-v="${esc(l.id)}">Voir la fiche</button><button class="sm" data-a="rcdem" data-v="${esc(l.id)}">Demander à le consulter</button>`}</span></div>`;
  const etat=!C.moi?"":dm&&dm.statut==="attente"?`<div class="mu" style="margin-top:6px">Demande d’accès envoyée le ${new Date(dm.cree_le).toLocaleDateString("fr-FR")} : vous serez prévenu par e-mail.</div>`
    :`${dm&&dm.statut==="refuse"?`<div class="mu" style="margin-top:6px">Accès refusé${dm.motif?" : "+esc(dm.motif):""}.</div>`:""}<button class="sm pri" style="margin-top:6px" data-a="rcacc" data-k="${l.type}" data-v="${esc(l.id)}">Demander l’accès</button>`;
  return `<div class="rclien" style="display:block">${tete}<div class="rcnon" style="margin-top:6px;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,#c2410c 10%,transparent)">Ce document se trouve ${ged?"dans la GED":"dans l’inventaire des archives"}, mais vous n’avez pas l’habilitation pour y accéder.${C.moi?" Le Service Archivage peut vous l’accorder.":""}</div>${etat}</div>`};
async function rcOpen(id){RC.sel=id;RC.pick=null;let x=(RC.L||[]).find(y=>y.id===id);
  try{if(!x){const {data}=await gsb().from("recherches").select("*").eq("id",id).maybeSingle();x=data}}catch(e){}
  if(!x)return toast("Recherche introuvable.");let R=[];try{const {data}=await gsb().from("recherches_reponses").select("*").eq("recherche_id",id).order("cree_le");R=data||[]}catch(e){}
  const LL=[x.lien,...R.map(r=>r.lien)].filter(Boolean),gi=[...new Set(LL.filter(l=>l.type==="ged").map(l=>l.id))],C={moi:x.user_id===P.id,okG:new Set(),acc:new Map(),att:[]};
  try{if(gi.length){const {data}=await gsb().from("ged_fichiers").select("id").in("id",gi);(data||[]).forEach(f=>C.okG.add(f.id))}}catch(e){}
  try{if(C.moi&&LL.length){const {data}=await gsb().from("acces_accordes").select("*").eq("user_id",P.id).in("cible",[...new Set(LL.map(l=>l.id))]).order("cree_le");(data||[]).forEach(a=>C.acc.set(a.type+":"+a.cible,a))}}catch(e){}
  try{if(rcArch()){const {data}=await gsb().from("acces_accordes").select("*").eq("recherche_id",id).eq("statut","attente").order("cree_le");C.att=data||[]}}catch(e){}
  RC.ctx=C;
  const moi=x.user_id===P.id,arch=rcArch(),dec=moi||(P.fn==="Responsable de service"&&!P.admin&&!P.owner),ouv=x.statut==="ouverte",dernier=[...R].reverse().find(r=>r.lien);RC.liens[id]=dernier?dernier.lien:null;
  const d=$("#dlg");d.innerHTML=`<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><h2 style="margin:0">${esc(x.titre)}</h2>${rcB(x)}</div>
  <div class="mu" style="margin:4px 0 8px">${esc(x.nom)}${x.service||x.direction?" · "+esc(x.service||x.direction):""} · ${new Date(x.cree_le).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})}${x.urgent?' · <b style="color:var(--er)">urgent</b>':""}${x.echeance?" · pour le "+fmt(x.echeance):""}</div>
  ${x.details?`<div style="white-space:pre-wrap">${esc(x.details)}</div>`:""}${x.motif?`<div class="mu">Motif : ${esc(x.motif)}</div>`:""}
  ${(x.aussi||[]).length?`<div class="mu" style="margin-top:6px">${x.aussi.length} autre(s) personne(s) cherche(nt) aussi ce document.</div>`:""}
  ${!ouv?`<div class="card" style="margin-top:8px"><b>${esc((RC_S[x.statut]||[x.statut])[0])}</b>${x.clos_nom?` <span class="mu">par ${esc(x.clos_nom)}, le ${new Date(x.clos_le).toLocaleDateString("fr-FR")}</span>`:""}${x.statut==="introuvable"?'<div style="margin-top:4px"><b>Désolé, ce document ne se trouve pas aux archives.</b></div>':""}${x.conclusion?`<div style="white-space:pre-wrap">${esc(x.conclusion)}</div>`:""}${rcLienH(x.lien)}${x.statut==="trouvee"&&!x.lien&&dec?`<div style="margin-top:8px"><b>Joindre le document trouvé</b><div class="mu" style="font-size:12px">La personne qui le cherche pourra l’ouvrir directement depuis l’e-mail.</div>
    <div id="rc_pk" class="mu" style="margin:4px 0">Aucun document joint.</div><input id="rc_pq" autocomplete="off" placeholder="Tapez le nom du fichier ou l’intitulé du document…"><div id="rc_ps" class="rcsug"></div><div class="acts"><button class="pri" data-a="rclier" data-v="${esc(id)}">Joindre ce document</button></div></div>`:""}</div>`:""}
  ${C.att.length?`<div class="card" style="margin-top:8px;border-color:var(--wa)"><b>Demande(s) d’accès à traiter</b>${C.att.map(a=>`<div style="margin-top:6px"><div><b>${esc(a.nom||"")}</b> demande l’accès à : ${esc(a.label||"")} <span class="mu">(${a.type==="ged"?"GED":"inventaire"}, ${new Date(a.cree_le).toLocaleDateString("fr-FR")})</span></div>${a.motif?`<div class="mu">Motif : ${esc(a.motif)}</div>`:""}<div class="acts" style="margin-top:4px"><button class="sm pri" data-a="accok" data-v="${esc(a.id)}">Accorder (30 jours)</button><button class="sm" data-a="accko" data-v="${esc(a.id)}">Refuser</button></div></div>`).join("")}</div>`:""}
  <h3 style="margin-top:12px">Réponses (${R.length})</h3>${R.length?R.map(r=>`<div class="card" style="margin:6px 0"><div class="mu" style="font-size:12px">${esc(r.nom)} · ${rcAge(r.cree_le)}</div>${r.texte?`<div style="white-space:pre-wrap">${esc(r.texte)}</div>`:""}${rcLienH(r.lien)}</div>`).join(""):'<p class="mu">Pas encore de réponse.</p>'}
  ${ouv&&!P.obs?`<div class="card" style="margin-top:8px"><label for="rc_r">Votre réponse</label><textarea id="rc_r" rows="2" maxlength="1000" placeholder="Où se trouve le document, qui le détient…"></textarea>
    <div id="rc_pk" class="mu" style="margin:4px 0">Aucun document joint.</div><input id="rc_pq" autocomplete="off" placeholder="Joindre un document : tapez son intitulé ou un mot du texte…"><div id="rc_ps" class="rcsug"></div>
    <div class="acts"><button class="pri" data-a="rcrep">Répondre</button></div></div>`:""}
  <div class="acts">${ouv&&!moi?`<button data-a="rcaussi" data-v="${esc(id)}">${(x.aussi||[]).includes(P.id)?"Je ne le cherche plus":"Moi aussi, je le cherche"}</button>`:""}${ouv&&dec?`<button class="pri" data-a="rcclos" data-v="${esc(id)}" data-k="trouvee">Trouvé</button>`:""}${ouv&&arch?`<button data-a="rcclos" data-v="${esc(id)}" data-k="introuvable">Introuvable</button>`:""}${ouv&&(moi||arch)?`<button data-a="rcclos" data-v="${esc(id)}" data-k="annulee">Annuler la recherche</button>`:""}<button data-a="rclist">Toutes les recherches</button><button data-a="close">Fermer</button></div>`;
  if(!d.open)d.showModal();const pq=$("#rc_pq");if(pq)pq.addEventListener("input",()=>rcSugg(pq.value,"#rc_ps","pick"))}
async function rcRep(){if(rcBusy)return;const t=(($("#rc_r")||{}).value||"").trim();if(!t&&!RC.pick)return toast("Écrivez une réponse ou joignez un document.");rcBusy=true;
  try{const {error}=await gsb().rpc("recherche_repondre",{p_id:RC.sel,p_texte:t,p_lien:RC.pick?{type:RC.pick.type,id:RC.pick.id}:null});if(error)throw error;toast("Réponse envoyée : l’auteur est prévenu par e-mail.");await rcLoad(true);rcOpen(RC.sel)}catch(e){toast((e&&e.message)||"Envoi impossible.")}finally{rcBusy=false}}
async function rcClos(id,st){let c="";const l=RC.liens[id]||RC.pick;
  if(st==="trouvee"&&!l){const x=(RC.L||[]).find(y=>y.id===id);if(!x||x.user_id!==P.id){toast("Joignez d’abord le document trouvé : tapez son nom dans « Joindre un document », choisissez-le, puis touchez « Trouvé ».");const q=$("#rc_pq");if(q){q.focus();q.scrollIntoView({block:"center"})}return}}
  if(st==="introuvable"){c=await askText("Pourquoi le document est-il introuvable ? (jamais versé aux archives, détruit selon le calendrier, détenu par un autre service…)","");if(c===null)return}
  else if(st==="trouvee"){c=await askText(l?"Clore la recherche : document trouvé (« "+(l.label||"document joint")+" »). Un mot pour remercier ou préciser (facultatif) :":"Clore la recherche : document trouvé. Où était-il ? (facultatif)","");if(c===null)return}
  else if(!(await ask("Annuler cette recherche ? Elle ne sera plus affichée aux collègues.","Annuler la recherche")))return;
  try{const {error}=await gsb().rpc("recherche_clore",{p_id:id,p_statut:st,p_conclusion:c||"",p_lien:st==="trouvee"&&l?{type:l.type,id:l.id}:null});if(error)throw error;toast(st==="trouvee"?"Recherche close : document trouvé.":st==="introuvable"?"Document déclaré introuvable : l’auteur est prévenu.":"Recherche annulée.");await rcLoad(true);if(tab==="dash")render();rcOpen(id)}catch(e){toast((e&&e.message)||"Action impossible.")}}
async function rcLier(id){if(rcBusy)return;if(!RC.pick)return toast("Choisissez d’abord le document dans la liste.");rcBusy=true;
  try{const {error}=await gsb().rpc("recherche_lier",{p_id:id,p_lien:{type:RC.pick.type,id:RC.pick.id}});if(error)throw error;toast("Document joint : la personne qui le cherche reçoit un e-mail avec le lien.");await rcLoad(true);rcOpen(id)}catch(e){toast((e&&e.message)||"Action impossible.")}finally{rcBusy=false}}
async function rcAussi(id){try{const {data,error}=await gsb().rpc("recherche_aussi",{p_id:id});if(error)throw error;toast(data&&data.aussi?"Noté : vous serez prévenu dès que le document sera trouvé.":"Vous ne suivez plus cette recherche.");await rcLoad(true);
    if($("#rc_sug")){const t=$("#rc_t");if(t)rcSugg(t.value,"#rc_sug")}else if(RC.sel===id&&$("#dlg").open)rcOpen(id)}catch(e){toast((e&&e.message)||"Action impossible.")}}
async function rcAuto(type,id){const x=(RC.L||[]).find(y=>y.id===RC.sel);if(!x||x.user_id!==P.id||x.statut!=="ouverte")return;
  try{const {error}=await gsb().rpc("recherche_clore",{p_id:x.id,p_statut:"trouvee",p_conclusion:"",p_lien:{type,id}});if(!error){x.statut="trouvee";toast("Votre recherche est marquée « Trouvé ».");rcLoad(true)}}catch(e){}}
async function rcDl(id){try{const {data,error}=await gsb().from("ged_fichiers").select(GCOLS).eq("id",id).maybeSingle();if(error)throw error;if(!data)return toast("Vous n’avez pas accès à ce fichier : demandez l’accès au Service Archivage.");
    const m=new Map((G.SR||[]).map(x=>[x.id,x]));m.set(data.id,data);G.SR=[...m.values()].slice(-300);rcAuto("ged",id);await gedAct("dl",id)}catch(e){toast("Téléchargement impossible : "+((e&&e.message)||e))}}
async function rcAcc(type,id){if(rcBusy)return;const m=await askText("Demander l’accès à ce document au Service Archivage. Motif (facultatif) :","");if(m===null)return;rcBusy=true;
  try{const {error}=await gsb().rpc("recherche_demander_acces",{p_id:RC.sel,p_lien:{type,id},p_motif:m||""});if(error)throw error;toast("Demande d’accès envoyée : vous serez prévenu par e-mail.");rcOpen(RC.sel)}catch(e){toast((e&&e.message)||"Envoi impossible.")}finally{rcBusy=false}}
async function accTraiter(aid,ok){let m="";if(!ok){m=await askText("Motif du refus (envoyé au demandeur) :","");if(m===null)return}
  try{const {error}=await gsb().rpc("acces_traiter",{p_id:aid,p_accorder:ok,p_motif:m||""});if(error)throw error;toast(ok?"Accès accordé pour 30 jours : le demandeur est prévenu par e-mail.":"Refus envoyé au demandeur.");if($("#acbox"))await acLoad(true);if($("#dlg").open&&RC.sel)rcOpen(RC.sel)}catch(e){toast((e&&e.message)||"Action impossible.")}}
async function rcGed(id,auto){try{const {data,error}=await gsb().from("ged_fichiers").select(GCOLS).eq("id",id).maybeSingle();if(error)throw error;if(!data)return toast("Vous n’avez pas accès à ce fichier : demandez l’accès à l’espace GED concerné au Service Archivage.");
    const m=new Map((G.SR||[]).map(x=>[x.id,x]));m.set(data.id,data);G.SR=[...m.values()].slice(-300);if(auto)rcAuto("ged",id);if($("#dlg").open)$("#dlg").close();gedOpen(data)}catch(e){toast("Ouverture impossible : "+((e&&e.message)||e))}}
function rcFiche(id,auto){if(!docs.find(x=>x.id===id))return toast("Vous n’avez pas l’habilitation pour voir cette fiche : demandez l’accès au Service Archivage.");if(auto)rcAuto("inv",id);openFiche(id)}
function rcDem(id){const d0=docs.find(x=>x.id===id);if(!d0)return toast("Vous n’avez pas l’habilitation pour ce document : demandez l’accès au Service Archivage.");rcAuto("inv",id);const t=(RC.L||[]).find(x=>x.id===RC.sel);
  openDem();DS.set(id,d0.intitule+" ("+d0.annee+")");dsSel();const o=$("#f_objet");if(o&&t)o.value=(t.motif||t.titre).slice(0,200);requestAnimationFrame(()=>{const c=document.querySelector(`[data-dd="${CSS.escape(id)}"]`);if(c)c.checked=true})}
function rcPick(k,id,nom){if(k==="inv"){const d0=docs.find(x=>x.id===id);RC.pick={type:"inv",id,label:d0?((d0.cote?d0.cote+" – ":"")+d0.intitule):id}}else RC.pick={type:"ged",id,label:nom||"Fichier de la GED"};
  const o=$("#rc_pk");if(o)o.innerHTML=`Document joint : <b>${esc(RC.pick.label)}</b> <button class="sm" data-a="rcunpick">Retirer</button>`;const q=$("#rc_pq");if(q)q.value="";const s2=$("#rc_ps");if(s2)s2.innerHTML=""}
function rcListeCorps(){const L=RC.L;if(!L)return '<div class="sk" style="height:70px"></div>';const f=RC.fil;
  const V=L.filter(x=>f==="ouvertes"?x.statut==="ouverte":f==="miennes"?(x.user_id===P.id||(x.aussi||[]).includes(P.id)):f==="trouvees"?x.statut==="trouvee":(x.statut==="introuvable"||x.statut==="expiree"));
  const n=k=>L.filter(x=>k==="ouvertes"?x.statut==="ouverte":k==="miennes"?(x.user_id===P.id||(x.aussi||[]).includes(P.id)):k==="trouvees"?x.statut==="trouvee":(x.statut==="introuvable"||x.statut==="expiree")).length;
  return `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${[["ouvertes","En cours"],["miennes","Les miennes"],["trouvees","Trouvés"],["introuvables","Introuvables"]].map(([k,l])=>`<button class="sm${f===k?" pri":""}" data-a="rcfil" data-v="${k}">${l} (${n(k)})</button>`).join("")}</div>`+
  (V.length?pgRend("rc:"+f,V,x=>`<button class="rcl" data-a="rcopen" data-v="${esc(x.id)}"><span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="text-align:left">${esc(x.titre)}</b>${rcB(x)}</span><span class="mu" style="font-size:12px;display:block;text-align:left">${esc(x.nom)}${x.service?" · "+esc(x.service):""} · ${rcAge(x.cree_le)} · ${x.nb_reponses} réponse(s)${x.urgent&&x.statut==="ouverte"?" · urgent":""}</span></button>`,50):'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune recherche dans cette catégorie.</div></div></div>')}
function rcListe(){const d=$("#dlg");d.innerHTML=`<h2>Recherches de documents</h2><p class="mu">${rcArch()?"Toutes les recherches publiées dans l’application.":"Les recherches de votre service et les vôtres."}</p><div id="rclist">${rcListeCorps()}</div><div class="mu" style="margin-top:8px;font-size:13px">Pour publier une recherche : « Demander », puis « Vous ne trouvez pas le document ? ».</div><div class="acts"><button class="pri" data-a="rcvdem">Demander un document</button><button data-a="close">Fermer</button></div>`;if(!d.open)d.showModal();rcLoad(true)}
/* ---- Suggestions des utilisateurs (4.48) ---- */
const SG_T={idee:"Idée",probleme:"Problème",question:"Question"},SG_S={nouvelle:["Nouvelle","wa"],en_cours:["En cours","ok"],faite:["Prise en compte","ok"],refusee:["Non retenue",""]};
const sgBadge=x=>{const z=SG_S[x.statut]||[x.statut,""];return `<span class="b ${z[1]}" style="flex:none;width:auto">${esc(z[0])}</span>`};
let SG={mes:null,tous:null,fil:"ouvertes",t:0};
function sgEcran(){const b=document.querySelector(`nav button[data-v="${tab}"]`);return ((b&&(b.dataset.l||b.textContent))||tab||"").trim().slice(0,60)}
function sgLigne(x,adm){return `<div class="card" style="margin:6px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:6px"><b>${esc(SG_T[x.type]||x.type)}</b>${sgBadge(x)}</div>
  <div class="mu" style="font-size:12px">${adm?esc(x.nom)+(x.service?" · "+esc(x.service):"")+" · ":""}${new Date(x.cree_le).toLocaleString("fr-FR",{dateStyle:"short",timeStyle:"short"})}${x.ecran?" · écran « "+esc(x.ecran)+" »":""}</div>
  <div style="white-space:pre-wrap;margin-top:4px">${esc(x.texte)}</div>
  ${x.reponse?`<div style="margin-top:6px;padding:6px 8px;border-left:3px solid var(--ac);background:color-mix(in srgb,var(--ac) 8%,transparent)"><b>Réponse${x.traite_nom?" de "+esc(x.traite_nom):""} :</b> <span style="white-space:pre-wrap">${esc(x.reponse)}</span></div>`:""}
  ${adm?`<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">${x.statut!=="en_cours"?`<button class="sm" data-a="sgset" data-v="${esc(x.id)}" data-k="en_cours">En cours</button>`:""}${x.statut!=="faite"?`<button class="sm pri" data-a="sgset" data-v="${esc(x.id)}" data-k="faite">Prise en compte</button>`:""}${x.statut!=="refusee"?`<button class="sm" data-a="sgset" data-v="${esc(x.id)}" data-k="refusee">Non retenue</button>`:""}</div>`:""}</div>`}
async function sgMes(){try{const {data,error}=await gsb().from("suggestions").select("*").eq("user_id",P.id).order("cree_le",{ascending:false}).limit(10);if(error)throw error;SG.mes=data||[]}catch(e){SG.mes=[]}
  const o=$("#sg_mes");if(o)o.innerHTML=SG.mes.length?SG.mes.map(x=>sgLigne(x,false)).join(""):'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun message envoyé pour l’instant.</div></div></div>'}
function openSugg(){const d=$("#dlg");
  d.innerHTML=`<h2>Suggestion ou problème</h2><p class="mu">Votre message part directement aux administrateurs du Service Archivage. Texte uniquement (pas de pièce jointe) ; 5 messages par jour au plus.</p>
  <label for="sg_type">Type</label><select id="sg_type"><option value="idee">Idée d’amélioration</option><option value="probleme">Problème rencontré</option><option value="question">Question</option></select>
  <label for="sg_txt">Votre message</label><textarea id="sg_txt" rows="6" maxlength="2000" placeholder="Décrivez votre idée ou le problème : ce que vous faisiez, ce qui s’est passé, ce que vous attendiez."></textarea>
  <div class="mu" style="font-size:12px;display:flex;justify-content:space-between"><span>Écran : ${esc(sgEcran()||"–")}</span><span id="sg_n">0 / 2000</span></div>
  <div class="acts"><button class="pri" data-a="sgsend">Envoyer</button><button data-a="aide">Retour à l’aide</button><button data-a="close">Fermer</button></div>
  <h3 style="margin-top:14px">Mes messages</h3><div id="sg_mes"><div class="sk" style="height:60px"></div></div>`;
  if(!d.open)d.showModal();const t=$("#sg_txt");t.addEventListener("input",()=>{$("#sg_n").textContent=t.value.length+" / 2000"});setTimeout(()=>t.focus(),50);sgMes()}
let sgBusy=false;
async function sgSend(){if(sgBusy)return;const t=String(($("#sg_txt")||{}).value||"").trim(),ty=($("#sg_type")||{}).value||"idee";
  if(t.length<3)return toast("Écrivez votre message (3 caractères au moins).");sgBusy=true;const b=document.querySelector('[data-a="sgsend"]');if(b){b.disabled=true;b.textContent="Envoi…"}
  try{const {error}=await gsb().rpc("suggestion_envoyer",{p_type:ty,p_texte:t,p_ecran:sgEcran()});if(error)throw error;
    $("#sg_txt").value="";$("#sg_n").textContent="0 / 2000";toast("Merci ! Votre message a été transmis au Service Archivage. Vous recevrez la réponse par e-mail.");sgMes()}
  catch(e){toast((e&&e.message)||"Envoi impossible pour le moment.")}
  finally{sgBusy=false;if(b){b.disabled=false;b.textContent="Envoyer"}}}
async function sgLoad(force){if(!force&&SG.t&&Date.now()-SG.t<30000)return;SG.t=Date.now();try{SG.tous=await toutLire(()=>gsb().from("suggestions").select("*").order("cree_le",{ascending:false}))}catch(e){SG.tous=SG.tous||[]}const o=$("#sgbox");if(o)o.innerHTML=sgCorps()}
function sgCorps(){const L=SG.tous;if(!L)return '<div class="sk" style="height:70px"></div>';
  const f=SG.fil,V=L.filter(x=>f==="toutes"||(f==="ouvertes"?(x.statut==="nouvelle"||x.statut==="en_cours"):x.statut===f));
  const n=k=>L.filter(x=>k==="ouvertes"?(x.statut==="nouvelle"||x.statut==="en_cours"):k==="toutes"||x.statut===k).length;
  return `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${[["ouvertes","À traiter"],["faite","Prises en compte"],["refusee","Non retenues"],["toutes","Toutes"]].map(([k,l])=>`<button class="sm${f===k?" pri":""}" data-a="sgfil" data-v="${k}">${l} (${n(k)})</button>`).join("")}</div>
  ${V.length?pgRend("sg:"+f,V,x=>sgLigne(x,true),50):'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun message dans cette catégorie.</div></div></div>'}`}
function sgHTML(){if(!P.admin||!window.PLATFORM_SB)return "";setTimeout(sgLoad,0);const nv=(SG.tous||[]).filter(x=>x.statut==="nouvelle").length;
  return `<h2 style="margin-top:16px">Suggestions des utilisateurs${nv?` <span class="b wa">${nv} nouvelle(s)</span>`:""}</h2><div class="card"><div class="mu">Idées, problèmes et questions envoyés depuis « Aide → Suggestion ou problème ». Chaque changement d’état envoie un e-mail à la personne, avec votre réponse.</div><div id="sgbox">${sgCorps()}</div></div>`}
async function sgSet(id,st){const lib={en_cours:"en cours",faite:"prise en compte",refusee:"non retenue"}[st]||st;
  const r=await askText("Réponse à la personne (facultatif) – le message sera marqué « "+lib+" » et la personne prévenue par e-mail :","");if(r===null)return;
  try{const {error}=await gsb().rpc("suggestion_traiter",{p_id:id,p_statut:st,p_reponse:r||""});if(error)throw error;toast("Message marqué « "+lib+" » : la personne est prévenue.");await sgLoad(true);render()}catch(e){fail(e)}}
let AC={L:null,t:0,fil:"attente"};
const acCours=a=>a.statut==="accorde"&&(!a.expire_le||new Date(a.expire_le)>new Date());
async function acLoad(force){if(!force&&AC.t&&Date.now()-AC.t<30000)return;AC.t=Date.now();try{AC.L=await toutLire(()=>gsb().from("acces_accordes").select("*").order("cree_le",{ascending:false}))}catch(e){AC.L=AC.L||[]}const o=$("#acbox");if(o)o.innerHTML=acCorps()}
function acCorps(){const L=AC.L;if(!L)return '<div class="sk" style="height:70px"></div>';
  const F={attente:a=>a.statut==="attente",cours:acCours,fini:a=>a.statut!=="attente"&&!acCours(a)},V=L.filter(F[AC.fil]),d=t=>t?new Date(t).toLocaleDateString("fr-FR"):"";
  const et=a=>a.statut==="attente"?'<span class="b wa">En attente</span>':acCours(a)?`<span class="b ok">Accordé jusqu’au ${d(a.expire_le)}</span>`:a.statut==="refuse"?'<span class="b er">Refusé</span>':a.statut==="retire"?'<span class="b er">Retiré</span>':'<span class="b">Expiré</span>';
  return `<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${[["attente","À traiter"],["cours","En cours"],["fini","Terminés"]].map(([k,l])=>`<button class="sm${AC.fil===k?" pri":""}" data-a="acfil" data-v="${k}">${l} (${L.filter(F[k]).length})</button>`).join("")}</div>
  ${V.length?pgRend("ac:"+AC.fil,V,a=>`<div class="card" style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(a.nom||"")}</b>${et(a)}</div>
    <div>${esc(a.label||"Document")} <span class="mu">(${a.type==="ged"?"GED":"inventaire"})</span></div>
    <div class="mu" style="font-size:12px">Demandé le ${d(a.cree_le)}${a.traite_nom?` · ${a.statut==="refuse"?"refusé":"accordé"} par ${esc(a.traite_nom)} le ${d(a.traite_le)}`:""}${a.retire_nom?` · retiré par ${esc(a.retire_nom)} le ${d(a.retire_le)}`:""}</div>
    ${a.motif?`<div class="mu">${a.statut==="refuse"?"Motif du refus":"Motif"} : ${esc(a.motif)}</div>`:""}${a.retire_motif?`<div class="mu">Motif du retrait : ${esc(a.retire_motif)}</div>`:""}
    <div class="acts" style="margin-top:4px">${a.statut==="attente"?`<button class="sm pri" data-a="accok" data-v="${esc(a.id)}">Accorder (30 jours)</button><button class="sm" data-a="accko" data-v="${esc(a.id)}">Refuser</button>`:""}${acCours(a)?`<button class="sm" data-a="accret" data-v="${esc(a.id)}">Retirer l’accès</button>`:""}${a.recherche_id?`<button class="sm" data-a="rcopen" data-v="${esc(a.recherche_id)}">Voir la recherche</button>`:""}</div></div>`,50):'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun accès dans cette catégorie.</div></div></div>'}`}
function acHTML(){if(!window.PLATFORM_SB||!rcArch())return "";setTimeout(acLoad,0);const n=(AC.L||[]).filter(a=>a.statut==="attente").length;
  return `<h2 style="margin-top:16px">Registre des accès aux documents${n?` <span class="b wa">${n} à traiter</span>`:""}</h2><div class="card"><div class="mu">Accès accordés document par document à la suite d’une recherche (30 jours). Chaque décision et chaque retrait sont tracés et envoyés par e-mail à la personne.</div><div id="acbox">${acCorps()}</div></div>`}
async function accRetirer(aid){const m=await askText("Motif du retrait de l’accès (envoyé à la personne) :","");if(m===null)return;
  try{const {error}=await gsb().rpc("acces_retirer",{p_id:aid,p_motif:m||""});if(error)throw error;toast("Accès retiré : la personne est prévenue par e-mail.");await acLoad(true)}catch(e){toast((e&&e.message)||"Action impossible.")}}
let RM={cfg:null,t:0};
async function rmLoad(){if(RM.t&&Date.now()-RM.t<60000)return;RM.t=Date.now();try{const {data}=await gsb().from("parametres").select("valeur").eq("cle","rapport_mensuel").maybeSingle();RM.cfg=(data&&data.valeur)||{actif:false,emails:[]}}catch(e){RM.cfg={actif:false,emails:[]}}const o=$("#rmbox");if(o)o.innerHTML=rmCorps()}
function rmCorps(){const c=RM.cfg;if(!c)return '<div class="sk" style="height:70px"></div>';
  return `<label class="lsr"><input type="checkbox" id="rm_on" ${c.actif?"checked":""}><span><b>Envoyer automatiquement chaque mois</b><span class="mu" style="display:block">Le 1er de chaque mois à 8 h 07 (heure de Niamey), pour le mois écoulé.</span></span></label>
  <label for="rm_em">Destinataires (adresses e-mail séparées par des virgules)</label><textarea id="rm_em" rows="2" placeholder="direction.generale@nitatransfert.com, dajr@nitatransfert.com">${esc((c.emails||[]).join(", "))}</textarea>
  <div class="row" style="gap:8px;margin-top:6px"><button class="pri" data-a="rmsave">Enregistrer</button><button data-a="rmapercu">M’envoyer un aperçu</button></div>`}
function rmHTML(){if(!P.admin||!window.PLATFORM_SB)return "";setTimeout(rmLoad,0);return `<h2 style="margin-top:16px">Rapport mensuel à la Direction</h2><div class="card"><div class="mu">Un e-mail récapitulatif : inventaire, sorties et retards, demandes de consultation et de reproduction, versements, GED, connexions et santé du système.</div><div id="rmbox">${rmCorps()}</div></div>`}
async function rmSave(){const on=!!($("#rm_on")||{}).checked,L=String(($("#rm_em")||{}).value||"").split(/[,;\s]+/).map(x=>x.trim().toLowerCase()).filter(Boolean),bad=L.filter(x=>!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
  if(bad.length)return toast("Adresse invalide : "+bad[0]);if(on&&!L.length)return toast("Indiquez au moins un destinataire.");
  const v={actif:on,emails:[...new Set(L)]};try{const {error}=await gsb().from("parametres").upsert({cle:"rapport_mensuel",valeur:v,maj_le:new Date().toISOString(),maj_par:P.id||null});if(error)throw error;RM.cfg=v;jr("Rapport mensuel à la Direction",(on?"activé":"désactivé")+" · "+v.emails.length+" destinataire(s)");toast(on?"Rapport mensuel activé : prochain envoi le 1er du mois.":"Rapport mensuel désactivé.")}catch(e){fail(e)}}
async function rmApercu(){const b=$('[data-a="rmapercu"]');if(b){b.disabled=true;b.textContent="Préparation…"}
  try{const {data,error}=await gsb().rpc("rapport_mensuel",{p_mois:today().slice(0,8)+"01",p_apercu:true});if(error||!data||data.erreur)throw error||new Error("refusé");
    $("#dlg").innerHTML=`<h2>Aperçu – ${esc(data.mois)}</h2><div class="mu">Envoyé aussi à votre adresse. Le rapport réel porte sur le mois écoulé.</div><div class="card" style="margin-top:8px;max-height:60vh;overflow:auto" id="rm_prev"></div><div class="acts"><button data-a="close">Fermer</button></div>`;
    $("#rm_prev").innerHTML=String(data.html||"").replace(/<(script|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi,"");if(!$("#dlg").open)$("#dlg").showModal()}catch(e){fail(e)}finally{if(b&&b.isConnected){b.disabled=false;b.textContent="M’envoyer un aperçu"}}}
function saHTML(){
  if(!window.PLATFORM_SB||!P.admin)return "";saLoad();const s=SA.r&&SA.r.sante,pts=(s&&s.points)||[];
  const ic={ok:'<b style="color:var(--ok)">✔</b>',alerte:'<b style="color:var(--er)">⚠</b>',info:'<b style="color:var(--ac,#2e5da8)">ℹ</b>'};
  const tete=!s?`<div class="mu">Le contrôle automatique s’exécute chaque matin à 7 h 43. Lancez-le maintenant pour voir l’état de l’application.</div>`
    :s.alertes?`<div><b style="color:var(--er)">⚠ ${s.alertes} point(s) à vérifier</b> <span class="mu">– contrôle du ${esc(s.le||"")}</span></div>`
    :`<div><b style="color:var(--ok)">✔ Tout fonctionne normalement</b> <span class="mu">– contrôle du ${esc(s.le||"")}</span></div>`;
  return `<h2 style="margin-top:16px">Santé du système</h2><div class="card"><div class="top stk"><span><b>Supervision</b></span><span class="acts" style="margin:0"><button class="sm" data-a="sactrl"${SA.enc?" disabled":""}>${SA.enc==="ctrl"?"Contrôle…":"Contrôler maintenant"}</button><button class="sm" data-a="sarest"${SA.enc?" disabled":""}>${SA.enc==="rest"?"Test en cours…":"Tester la restauration"}</button><button class="sm" data-a="saveille"${SA.enc?" disabled":""}>${SA.enc==="veille"?"Vérification…":"Vérifier les failles"}</button></span></div>${tete}
  ${pts.map(x=>`<div style="margin-top:6px">${ic[x.etat]||""} <b>${esc(x.n)}</b><div class="mu">${esc(x.detail||"")}</div></div>`).join("")}
  ${SA.msg?`<div class="mu" style="margin-top:8px">${esc(SA.msg)}</div>`:""}
  ${SA.vei&&(SA.vei.failles||[]).length?`<div class="tb" style="margin-top:8px"><table><thead><tr><th>Bibliothèque</th><th>Faille</th><th>Gravité</th><th>Corrigée en</th></tr></thead><tbody>${SA.vei.failles.map(f=>`<tr><td>${esc(f.paquet)} ${esc(f.version)}</td><td>${esc(f.cve||f.id)}<div class="mu">${esc(f.resume||"")}</div></td><td>${esc(f.gravite||"–")}</td><td>${esc(f.corrige||"version hors npm")}</td></tr>`).join("")}</tbody></table></div>`:""}
  <div class="mu" style="margin-top:8px">En cas de problème, un e-mail est envoyé chaque matin aux administrateurs. Le test de restauration relit automatiquement la dernière sauvegarde chaque dimanche. Chaque lundi, la veille des failles vérifie les versions des bibliothèques publiées dans la base publique OSV ; une nouvelle faille déclenche un e-mail et une notification. L’application n’est jamais modifiée automatiquement.</div></div>`}
/* hygiène des comptes : indications sur les fiches des membres */
const PERSO=/@(gmail|yahoo|hotmail|outlook|live|icloud)\.[a-z.]+$/i;
function cptAlerte(an){if(!an||!an.email)return "";const t=[];
  if(!an.derniere_connexion)t.push("Jamais connecté");else{const j=Math.floor((Date.now()-new Date(an.derniere_connexion))/864e5);if(j>=60)t.push("Inactif depuis "+j+" jours")}
  if(PERSO.test(an.email))t.push("Adresse e-mail personnelle");
  return t.map(x=>`<span class="b" style="background:#FFF4E8;color:#B45309;margin:4px 4px 0 0;display:inline-block">${esc(x)}</span>`).join("")}
async function pvVerif(){if(!P.admin||!gsb()||PV.enc)return;PV.enc=true;render();
  try{const {data,error}=await gsb().rpc("verifier_preuves");if(error)throw error;PV.r=data;
    jr("Contrôle d’intégrité du journal",data.ok?data.verifiees+" entrées vérifiées, aucune anomalie":(data.anomalies||[]).length+" anomalie(s)")}catch(e){fail(e)}PV.enc=false;render()}
function pvHTML(){
  if(!window.PLATFORM_SB||!P.admin)return "";const r=PV.r;
  const res=!r?`<div class="mu">Chaque entrée de journal (actions, GED, historique des fiches) est chaînée à la précédente par une empreinte SHA-256 : une modification ou une suppression devient détectable. La chaîne est scellée chaque nuit et copiée, datée, dans la sauvegarde externe.</div>`
   :r.ok?`<div><b style="color:var(--ok)">✔ Journal intègre</b> <span class="mu">– ${r.verifiees} entrées vérifiées${r.dernier_scellement?" · dernier scellement : "+esc(r.dernier_scellement):""}</span></div>`
   :`<div><b style="color:var(--er)">⚠ ${(r.anomalies||[]).length} anomalie(s) détectée(s)</b></div><div class="mu">${(r.anomalies||[]).slice(0,10).map(a=>esc(a.type+" – "+(a.source||"")+" n° "+(a.ref||a.n))).join("<br>")}</div><div class="mu" style="margin-top:4px">Une anomalie signifie qu’une entrée a été modifiée ou supprimée en dehors de l’application : conservez ce constat et la sauvegarde du jour.</div>`;
  return `<h2 style="margin-top:16px">Intégrité du journal</h2><div class="card"><div class="top stk"><span><b>Journal scellé</b></span><button class="sm" data-a="pvverif"${PV.enc?" disabled":""}>${PV.enc?"Vérification…":"Vérifier maintenant"}</button></div>${res}</div>`}
const PERIM_ROLES=["Responsable de service","Demandeur","Lecteur"];
async function clLoad(force){if(!window.PLATFORM_SB||!gsb())return;if(!force&&Date.now()-CL.t<60000)return;CL.t=Date.now();
  try{const {data}=await gsb().from("parametres").select("cle,valeur").in("cle",["cloisonnement","destruction_valideurs"]);const g=k=>((data||[]).find(x=>x.cle===k)||{}).valeur;
    const a=g("cloisonnement")===true,v=Array.isArray(g("destruction_valideurs"))?g("destruction_valideurs"):[];if(a!==CL.actif||v.join("|")!==CL.val.join("|")){CL.actif=a;CL.val=v;render()}}catch(e){}}
/* Fonction affichée : chef de service (rattaché à un service) ou directeur (rattaché à toute la direction) */
function fnBadge(m){
  if(!m||m.fonction!=="Responsable de service")return "";
  if(!m.perimDir)return '<span class="b wa">Responsable non rattaché</span>';
  const tr=!m.perimSrv&&CL.val.includes(m.perimDir)?" · vise toutes les listes de destruction":"";
  return m.perimSrv?`<span class="b">Chef de service – ${esc(m.perimSrv)}</span>`:`<span class="b ok">Directeur – ${esc(m.perimDir)}${tr}</span>`;
}
/* Visa d'une étape de liste de destruction : mêmes règles que le serveur */
function visaOk(k,x){
  if(!CL.actif)return P.val;const m=membres.find(y=>y.uid===P.id);if(!m||m.fonction!=="Responsable de service"||!m.perimDir)return false;k=+k;
  if(k===0)return !!m.perimSrv&&m.perimDir===x.direction&&(x.srv||[]).includes(m.perimSrv);
  if(k===1)return !m.perimSrv&&m.perimDir===x.direction;
  return !m.perimSrv&&m.perimDir===CL.val[k-2];
}
const clSans=()=>membres.filter(m=>m.actif!==false&&PERIM_ROLES.includes(m.fonction)&&!m.perimDir);
const clNom=m=>{const an=(annu||[]).find(x=>x.user_id===m.uid)||{};return ((an.prenom||m.prenom||"")+" "+(an.nom||m.nom||"")).trim()||an.email||"compte sans nom"};
const perimTxt=m=>m.perimDir?(m.perimSrv?m.perimSrv+" ("+m.perimDir+")":"toute la "+m.perimDir.replace(/^Direction /,"direction ")):"";
async function clToggle(){
  if(!P.admin)return;const on=!CL.actif,sans=clSans();
  if(on&&sans.length&&!(await ask(sans.length+" compte(s) ne sont rattachés à aucun service et ne verront plus aucune entrée de l’inventaire :\n• "+sans.map(clNom).join("\n• ")+"\n\nActiver quand même ?","Activer")))return;
  if(!on&&!(await ask("Désactiver le cloisonnement ? Tous les comptes verront de nouveau tout l’inventaire.","Désactiver")))return;
  const {error}=await gsb().from("parametres").upsert({cle:"cloisonnement",valeur:on,maj_le:new Date().toISOString(),maj_par:P.id||null});
  if(error)return fail(error);CL.actif=on;CL.t=Date.now();jr(on?"Cloisonnement de l’inventaire activé":"Cloisonnement de l’inventaire désactivé",on?sans.length+" compte(s) non rattaché(s)":"");
  toast(on?"Cloisonnement activé : chaque compte ne voit plus que son service (à sa prochaine ouverture de l’application).":"Cloisonnement désactivé.");render()}
function clHTML(){
  if(!window.PLATFORM_SB||!P.admin)return "";const sans=clSans(),tot=membres.filter(m=>m.actif!==false&&PERIM_ROLES.includes(m.fonction)).length;
  return `<h2>Inventaire par service</h2><div class="card${CL.actif?"":" late"}"><div class="top stk"><span><b>Cloisonnement ${CL.actif?"activé":"désactivé"}</b><span class="mu" style="display:block">${CL.actif?"Responsables, demandeurs et lecteurs ne voient que les entrées de leur service (ou de toute leur direction). Les responsables ne voient et ne valident que les prêts, demandes et listes de destruction de leur périmètre (documents de leur service, demandes de leurs agents). Les directeurs AJ/RH, Normes et Conformité et DGA, rattachés à « Toute la direction », voient toutes les listes de destruction pour leur visa. Administrateurs et archivistes voient tout.":"Tout le monde voit tout l’inventaire. Rattachez chaque compte à son service ci-dessous (Équipe du service) ; les directeurs à « Toute la direction ». Puis activez."}</span></span><button class="sm${CL.actif?"":" pri"}" data-a="cltog">${CL.actif?"Désactiver":"Activer"}</button></div>
  <div class="mu" style="margin-top:6px">${tot-sans.length} / ${tot} compte(s) rattaché(s).${sans.length?` <b style="color:var(--er)">À rattacher : ${sans.map(m=>esc(clNom(m))).join(", ")}</b>`:""}</div></div>`;
}
function perimSel(m){
  if(!window.PLATFORM_SB||!PERIM_ROLES.includes(m.fonction))return "";
  const ds=[...new Set([...orgDirs(),m.perimDir].filter(Boolean))],ss=m.perimDir?[...new Set([...orgSrvs(m.perimDir),m.perimSrv].filter(Boolean))]:[];
  return `<div class="adm" style="display:grid;gap:6px;margin-top:6px"><select data-pdir="${esc(m.uid)}" aria-label="Direction du compte"><option value="">— Direction (non rattaché) —</option>${ds.map(x=>`<option${x===m.perimDir?" selected":""}>${esc(x)}</option>`).join("")}</select>
  ${m.perimDir?`<select data-psrv="${esc(m.uid)}" aria-label="Service du compte"><option value=""${m.perimSrv?"":" selected"}>Toute la direction (directeur)</option>${ss.map(x=>`<option${x===m.perimSrv?" selected":""}>${esc(x)}</option>`).join("")}</select>`:""}</div>`;
}
document.addEventListener("change",async e=>{const d=e.target.closest&&e.target.closest("select[data-pdir],select[data-psrv]");if(!d)return;
  const uid=d.dataset.pdir||d.dataset.psrv,p=d.dataset.pdir?{perimDir:d.value,perimSrv:""}:{perimSrv:d.value};
  try{await db.doc("membres/"+uid).update(p);const m=membres.find(x=>x.uid===uid);if(m)Object.assign(m,p);toast(d.dataset.pdir?(d.value?"Direction enregistrée : choisissez le service.":"Compte non rattaché."):"Périmètre enregistré.");render()}catch(x){fail(x)}});
function loadAnnu(){if(!window.PLATFORM_SB||!P.admin||!user||!user.annuaire||Date.now()-annuT<20000)return;annuT=Date.now();user.annuaire().then(a=>{annu=a||[];if(tab==="team")render()}).catch(()=>{})}
document.addEventListener("change",async e=>{const s=e.target.closest&&e.target.closest("select[data-role]");if(!s)return;try{await db.doc("membres/"+s.dataset.role).update({fonction:s.value});toast("Fonction modifiée.")}catch(x){fail(x)}});
function team(){loadAnnu();clLoad();
  const lvl=window.PLATFORM_SB?(P.fn||"Lecteur"):P.owner?"Propriétaire":P.admin?"Administrateur":P.write?"Archiviste":"Lecteur (consultation seule)";
  const mem=[...membres].sort((a,b)=>cmp(a.fonction,b.fonction));
  return `<div class="card"><div class="mu">Connecté en tant que</div><b>${esc(P.name||"vous")}</b> <span class="b">${lvl}</span> ${fnBadge(membres.find(x=>x.uid===P.id))}</div>
  ${(!window.PLATFORM_SB||P.admin)?connHTML():""}
  ${clHTML()}
  <h2>Niveaux d’accès</h2>
  ${window.PLATFORM_SB?`<div class="card"><b>Lecteur</b> : consulte l’inventaire.<br><b>Demandeur</b> : consulte l’inventaire et fait des demandes de communication.<br><b>Archiviste</b> : saisit et modifie l’inventaire, les prêts, versements et contrôles, gère les copies scannées.<br><b>Responsable de service</b> : <i>chef de service</i> s’il est rattaché à un service, <i>directeur</i> s’il est rattaché à toute la direction. Valide les demandes de son périmètre et vise, sur les listes de destruction, l’étape qui correspond à sa fonction.<br><b>Administrateur</b> : tous les droits, gère les comptes et les fichiers.</div><p class="mu">Ces droits sont appliqués par le serveur : même en modifiant la page, personne ne peut dépasser son niveau. Les comptes se créent en acceptant une « Demande d’accès » déposée depuis la page de connexion (rôle et périmètre choisis à l’acceptation), ou dans le tableau de bord Supabase (Authentication > Users) : ils apparaissent alors ici pour recevoir une fonction.</p>`:`<div class="card"><b>Lecteur</b> : consulte l’inventaire et le registre.<br><b>Archiviste</b> : saisit et modifie l’inventaire, enregistre les sorties et les retours.<br><b>Administrateur</b> : en plus, importe le classeur Excel, supprime des entrées et gère l’équipe.</div>
  <p class="mu">Seuls le propriétaire et les administrateurs (niveau éditeur) peuvent modifier l’application : toute autre personne est en consultation seule, même partagée en contributeur. Partagez en niveau lecteur.</p>`}
  <h2>Équipe du service (${mem.length})</h2>
  ${mem.map(m=>{const an=(annu||[]).find(x=>x.user_id===m.uid)||{};return `<div class="card top"><div><b data-uid="${esc(m.uid)}"></b><div class="mu">${window.PLATFORM_SB?esc(an.email||"")+(an.derniere_connexion?" · dernière connexion "+esc(new Date(an.derniere_connexion).toLocaleDateString("fr-FR")):""):esc(m.fonction)}</div>${window.PLATFORM_SB&&P.admin&&m.actif!==false?cptAlerte(an):""}${window.PLATFORM_SB?`${m.actif===false?'<div style="margin:4px 0"><span class="b wa">Compte désactivé : ne peut pas se connecter</span></div>':""}${fnBadge(m)?`<div style="margin:4px 0">${fnBadge(m)}</div>`:""}<select class="adm" data-role="${esc(m.uid)}" aria-label="Fonction">${FONCTIONS.map(x=>`<option${x===m.fonction?" selected":""}>${x}</option>`).join("")}</select>${perimSel(m)}`:""}</div><div class="row adm" style="gap:6px;flex-direction:column;align-items:stretch">${window.PLATFORM_SB&&m.uid!==P.id?`<button class="sm${m.actif===false?" pri":""}" data-a="actm" data-v="${esc(m.uid)}" data-on="${m.actif===false?1:0}">${m.actif===false?"Réactiver":"Désactiver"}</button>`:""}${window.PLATFORM_SB?`<button class="sm" data-a="cutm" data-v="${esc(m.uid)}" title="Déconnecte immédiatement ce compte sur tous ses appareils (téléphone perdu, mot de passe compromis)">${m.uid===P.id?"Fermer mes autres sessions":"Couper les sessions"}</button>`:""}${window.PLATFORM_SB&&P.admin&&m.fonction==="Observateur"&&m.uid!==P.id?`<button class="sm" data-a="devm" data-v="${esc(m.uid)}" title="Appareils depuis lesquels ce directeur peut consulter">Appareils autorisés</button>`:""}<button class="sm" data-a="delm" data-v="${esc(m.id)}">Retirer</button>${window.PLATFORM_SB&&m.uid!==P.id?`<button class="sm" style="color:var(--er);border-color:var(--er)" data-a="cptdel" data-v="${esc(m.uid)}">Supprimer définitivement</button>`:""}</div></div>`}).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun membre enregistré.</div></div></div>'}
${window.PLATFORM_SB?`<div class="adm"><h2 style="margin-top:16px">Demandes d’accès${INSC&&INSC.n?` <span class="hn">${INSC.n}</span>`:""}</h2><p class="mu">Demandes déposées depuis la page de connexion. Vérifiez l’identité de la personne (par exemple par téléphone), puis acceptez en choisissant son rôle et son périmètre, ou refusez avec un motif. La personne est prévenue par e-mail.</p><div id="insclist"><p class="mu">Chargement…</p></div></div>`:""}<div class="adm"><h2 style="margin-top:16px">Ajouter un membre</h2>
  <label for="pf">Fonction</label><select id="pf">${FONCTIONS.map(x=>`<option>${x}</option>`).join("")}</select>
  <label for="ps">${window.PLATFORM_SB?"Rechercher un compte par e-mail ou nom":"Rechercher une personne par nom"}</label><input id="ps" placeholder="${window.PLATFORM_SB?"E-mail…":"Nom…"}" autocomplete="off"><div id="pres"></div>
  ${window.PLATFORM_SB?`<p class="mu">Seuls les comptes déjà créés et sans fonction apparaissent. Sans fonction, un compte ne voit rien.</p>${(a=>a.length?`<h2 style="margin-top:16px">Comptes sans fonction</h2><p class="mu">Ces comptes peuvent se connecter mais ne voient rien. Ajoutez-les à l’équipe ou supprimez-les.</p>${a.map(x=>`<div class="card top"><div><b>${esc(((x.prenom||"")+" "+(x.nom||"")).trim()||x.email||"compte")}</b><div class="mu">${esc(x.email||"")}${x.derniere_connexion?" · dernière connexion "+esc(new Date(x.derniere_connexion).toLocaleDateString("fr-FR")):" · jamais connecté"}</div></div>${x.user_id!==P.id?`<button class="sm" style="color:var(--er);border-color:var(--er)" data-a="cptdel" data-v="${esc(x.user_id)}">Supprimer définitivement</button>`:""}</div>`).join("")}`:"")((annu||[]).filter(x=>!membres.some(m=>m.uid===x.user_id)))}`:`<p class="mu">La fonction décrit le rôle dans le service. Pour donner l’accès à la page, utilisez aussi le menu Partager.</p>`}</div>`;
}
function adminView(){loadAnnu();
  return `${saHTML()}
  ${maintHTML()}${sgHTML()}${acHTML()}
  ${rmHTML()}
  ${pvHTML()}
  <h2 style="margin-top:16px">Sauvegarde</h2><div class="acts"><button data-a="xall">Sauvegarde complète (JSON)</button><button class="w" data-a="rall">Restaurer une sauvegarde</button></div><p class="mu">La sauvegarde contient l’inventaire, les versements, les prêts, les demandes, les destructions, les contrôles, l’équipe et les lots. À faire régulièrement, et avant tout changement de compte.</p>
  <h2 style="margin-top:16px">Sauvegarde automatique de nuit</h2><p class="mu">Chaque nuit, la base complète et les fichiers de la GED sont copiés sur un stockage séparé, avec contrôle d’intégrité par empreinte SHA-256. Un test de restauration est fait chaque dimanche. Aucune copie de l’inventaire n’est gardée sur les appareils : un téléphone perdu ne contient pas les archives.</p><div id="bklist"></div>
  ${orgHTML()}${locHTML()}
  <div class="adm"><h2 style="margin-top:16px">Maintenance des données</h2><p class="mu">${docs.filter(d=>!d.cote).length} entrée(s) sans cote · ${docs.filter(d=>!d.service||norm(d.service)==="non precise").length} sans service précisé · ${docs.filter(d=>!d.empl).length} sans emplacement.</p><div class="row"><button data-a="cotes">Attribuer les cotes manquantes</button><button data-a="comp">Compléter en masse…</button></div><div id="mmsg" class="mu"></div></div>
  <div class="adm"><h2 style="margin-top:16px">Rapport d’activité (PDF)</h2><p class="mu">Toutes les modifications enregistrées dans le journal sur la période choisie, avec synthèse par utilisateur et par action.</p>
  <div class="row"><select id="ra_per" style="flex:1"><option value="jour">Par jour</option><option value="semaine">Par semaine</option><option value="mois" selected>Par mois</option><option value="annee">Par année</option></select><input id="ra_date" type="date" value="${today()}" style="flex:1"></div>
  <div class="acts"><button class="pri" data-a="actrap">Générer le rapport (PDF)</button></div></div>
  <div class="adm"><h2 style="margin-top:16px">Journal des modifications</h2><p class="mu">Actions sensibles : suppression, destruction, liste de destruction, versement accepté, import, clôture de contrôle.</p>${[...journal].sort((a,b)=>cmp(b.t||"",a.t||"")).slice(0,40).map(j=>`<div class="mu">${esc((j.t||"").slice(0,16).replace("T"," "))} · ${esc(j.nom||"?")}${j.srv_par&&j.srv_par!==j.par?" <i>(restauré)</i>":""} · <b>${esc(j.act)}</b> · ${esc(j.label||"")}</div>`).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune action enregistrée.</div></div></div>'}</div>`;
}

async function searchPeople(q){
  const out=$("#pres");if(!out||!user)return;
  const r=q.trim().length>1?await user.search(q.trim()):[];
  out.innerHTML=r.map(p=>`<div class="card top"><span>${esc(p.name)}</span><button class="sm pri" data-a="addm" data-v="${esc(p.id)}">Ajouter</button></div>`).join("")||(q.trim().length>1?'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun résultat.</div></div></div>':"");
}
async function addMember(uid){
  try{await db.doc("membres/"+hid(uid)).set({uid,fonction:$("#pf").value,par:P.id||""});$("#ps").value="";$("#pres").innerHTML=""}catch(e){fail(e)}
}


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
  try{await dl.save({filename:nom+".zip",data:await gZipBuild(items).arrayBuffer()});toast("Paquet d’archives créé : "+L.length+" entrées, empreintes SHA-256 incluses.")}
  catch(e){if(!e||e.code!=="declined")toast("Export impossible : "+(e&&e.message||e))}
}

/* ---- Import du classeur Excel ---- */
let pend=[];
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const SYN={direction:["direction"],service:["service"],annee:["annee","exercice"],mois:["mois"],type:["type","support","type de support","contenant","type de document"],nb:["nombre","nb","quantite","qte","unites","nombre d unites","nombre de chronos","nb chronos","volume"],cote:["cote","reference","code","code plan","cote plan"],empl:["emplacement","localisation","armoire","rayon","etagere"],mots:["mots cles","mots cle"],obs:["observations","observation","remarques","remarque","commentaire","commentaires","notes"],intitule:["intitule","designation","libelle","titre","nom du document","description","document","contenu","objet"]};
const hid=s=>{let a=5381,b=0;for(const c of s){const k=c.charCodeAt(0);a=((a<<5)+a+k)>>>0;b=(Math.imul(b,31)+k)>>>0}return "i"+a.toString(36)+b.toString(36)};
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
    jr("Import Excel",pend.length+" entrée(s)");out.textContent=`Terminé : ${pend.length} entrées importées.`;pend=[];
  }catch(e){out.textContent="Import interrompu : "+(e&&e.message||e)+". Relancez : les entrées déjà écrites seront ignorées.";$("#go").disabled=false}
}

