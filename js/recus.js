/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   5.13 – Gestion des reçus de caisse (5.16 : collectes regroupées, modifiables, dates corrigeables) : cartons archivés, collecte des sacs par zone, zones et chefs d'agence, rapports.
   Module chargé à la demande (onglet « Reçus »), réservé aux administrateurs et archivistes ; lecture seule pour l'observateur.
   Les droits sont appliqués par le serveur (règles rc_* de la table documents). Ne pas modifier sans relancer tests/csp.js. */
(function(){
"use strict";
const RPL=500,LPC=6,DUA=10,MAXF=50;
const ML=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const TY=["Envoi","Retrait","Mise à disposition","Calcul solde journalier agent (CSJA)","Reçu MyNITA","Facture Nigelec (PFN)","Facture Nigelec Postpayé","Facture Nigelec Prépayé","Facture SEEN (PFS)","Facture NDE","Versement école","Recharge crédit","Recharge Carte Visa","Reçu Carte d’Identité","Compte clôture solde (CCS)"];
const RGRP=["Niamey","Régions","International"],MD={collective:"collecte collective",directe:"dépôt direct",stock:"stock existant"};
const Y=new Date().getFullYear(),M0=new Date().getMonth()+1;
const RCU={on:false,got:{},cartons:[],sacs:[],zones:[],v:"acc",F:{a:"",m:"",z:"",t:"",q:""},shown:60,add:false,edit:null,
  D:{annee:Y,m:M0,zone:"",type:"Envoi",qty:1,empl:""},CF:{mode:"collective",date:today(),zone:"",n:1,note:"",Q:{},tz:"",tn:1,tdate:today()},hs:30,
  R:{k:"cartons",base:"saisie",mode:"mois",annee:Y,m:M0,trim:Math.ceil(M0/3),sem:M0<7?1:2,date:"",zone:""},ZE:null,ZN:false,busy:false,CE:null,OP:{}};
const ar=()=>!!P.arch,ad=()=>!!(P.admin||P.owner);
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const nf=n=>Number(n||0).toLocaleString("fr-FR");
const pl=(n,s,p)=>nf(n)+" "+(n>1?p:s);
const zBy=id=>RCU.zones.find(z=>z.id===id);
const zNum=z=>parseInt((z&&z.num)||"999",10);
const zl=id=>{const z=zBy(id);return z?z.num+" · "+z.nom:id||"–"};
const zSorted=()=>RCU.zones.slice().sort((a,b)=>RGRP.indexOf(a.groupe)-RGRP.indexOf(b.groupe)||zNum(a)-zNum(b));
const zNiamey=()=>zSorted().filter(z=>z.groupe==="Niamey"&&z.actif!==false);
const rr=()=>{if(tab==="recus")render()},rrF=()=>{if(tab==="recus")renderFond()}; /* 5.45 : rrF = données reçues en arrière-plan */
const ready=()=>RCU.got.z&&RCU.got.c&&RCU.got.s;
function start(){
  if(RCU.on)return;RCU.on=true;
  const sub=(c,k,fn)=>db.collection(c).onSnapshot(s=>{RCU[k]=s.docs.map(d=>fn({id:d.id,...d.data()}));RCU.got[k[0]]=1;rrF()},e=>{RCU.got[k[0]]=1;RCU.err=1;rr();fail(e)});
  sub("rc_zones","zones",z=>z);sub("rc_cartons","cartons",c=>Object.assign(c,{annee:+c.annee,m:+c.m,lot:+c.lot||1}));sub("rc_sacs","sacs",s=>Object.assign(s,{n:+s.n||0}));
}
/* ---------- calculs ---------- */
const stock=()=>{const m={};RCU.sacs.forEach(x=>{m[x.zone]=(m[x.zone]||0)+(x.kind==="collecte"?x.n:-x.n)});return m};
const gk=x=>x.lot||("m_"+x.id);
/* 5.16 : une « collecte » = toutes les lignes d'un même enregistrement (repère lot) ; les anciens mouvements sans repère restent isolés */
const groupes=()=>{const m=new Map();RCU.sacs.forEach(x=>{const k=gk(x);if(!m.has(k))m.set(k,{k,lot:x.lot||"",date:x.date,kind:x.kind,mode:x.mode,note:x.note||"",rows:[],n:0});const g=m.get(k);g.rows.push(x);g.n+=x.n;if(String(x.date)>String(g.date))g.date=x.date;if(!g.note&&x.note)g.note=x.note});
  return [...m.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.k).localeCompare(String(a.k)))};
const gLab=g=>g.kind==="collecte"?(g.mode==="collective"?"Collecte collective":g.mode==="directe"?"Dépôt direct":"Stock existant"):"Traitement";
const enAttente=()=>Object.values(stock()).reduce((a,b)=>a+Math.max(0,b),0);
const nextLot=d=>1+Math.max(0,...RCU.cartons.filter(c=>c.annee===+d.annee&&c.m===+d.m&&c.zone===d.zone&&c.type===d.type&&c.id!==RCU.edit).map(c=>c.lot));
const grp=(rows,f)=>{const m=new Map();rows.forEach(r=>{const k=f(r);m.set(k,(m.get(k)||0)+1)});return [...m.entries()]};
const filt=()=>{const F=RCU.F,q=(F.q||"").toLowerCase();return RCU.cartons.filter(c=>(!F.a||c.annee===+F.a)&&(!F.m||c.m===+F.m)&&(!F.z||c.zone===F.z)&&(!F.t||c.type===F.t)&&(!q||(c.annee+" "+ML[c.m-1]+" "+zl(c.zone)+" "+c.type+" carton "+c.lot+" "+(c.empl||"")).toLowerCase().includes(q)))};
const sortC=a=>a.slice().sort((x,y)=>zNum(zBy(x.zone))-zNum(zBy(y.zone))||x.annee-y.annee||x.m-y.m||TY.indexOf(x.type)-TY.indexOf(y.type)||x.type.localeCompare(y.type)||x.lot-y.lot);
/* ---------- éléments d'interface ---------- */
const opt=(v,l,s)=>`<option value="${esc(v)}"${String(v)===String(s)?" selected":""}>${esc(l)}</option>`;
const sel=(f,list,val,all,lab)=>`<select data-rcf="${f}" aria-label="${esc(lab||f)}">${all?opt("",all,val):""}${list.map(x=>Array.isArray(x)?opt(x[0],x[1],val):opt(x,x,val)).join("")}</select>`;
const zsel=(f,val,all,onlyAct,lab)=>`<select data-rcf="${f}" aria-label="${esc(lab||"Zone")}">${all?opt("",all,val):""}${RGRP.map(g=>{const L=zSorted().filter(z=>z.groupe===g&&(!onlyAct||z.actif!==false||z.id===val));return L.length?`<optgroup label="${esc(g==="Régions"?"Autres régions du Niger":g)}">${L.map(z=>opt(z.id,z.num+" · "+z.nom+(z.actif===false?" (inactive)":""),val)).join("")}</optgroup>`:""}).join("")}</select>`;
const years=()=>{const s=new Set(RCU.cartons.map(c=>c.annee));for(let y=Y+1;y>=2010;y--)s.add(y);return [...s].sort((a,b)=>b-a)};
const fld=(lab,html,w)=>`<label class="rcl${w?" rcw":""}"><span>${esc(lab)}</span>${html}</label>`;
const bars=(e,num)=>{e=num?e.sort((a,b)=>a[0]-b[0]):e.sort((a,b)=>b[1]-a[1]);const mx=Math.max(1,...e.map(x=>x[1]));return e.length?e.map(([k,n])=>`<div class="rcbar"><span>${esc(k)}</span><i><b style="width:${(n/mx*100).toFixed(1)}%"></b></i><em>${nf(n)}</em></div>`).join(""):'<div class="mu">Aucune donnée.</div>'};
const kpi=(n,l,ok)=>`<div class="kpi"><b${ok===false?' style="color:var(--er)"':""}>${typeof n==="number"?nf(n):esc(n)}</b><span class="mu">${esc(l)}</span></div>`;
/* 5.20 : bandeau d'accueil et navigation modernisés */
const VL={acc:"Centre des reçus",reg:"Cartons archivés",col:"Collecte des sacs",zon:"Zones de collecte",rap:"Rapports"};
const RIC={acc:'<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>',reg:'<path d="M3 8h18v12H3z"/><path d="M3 8l2.5-4h13L21 8"/><path d="M10 12.5h4"/>',col:'<path d="M6 8h12l1.2 12H4.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',zon:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',rap:'<path d="M5 20V11M11 20V5M17 20v-6M3 20h18"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${RIC[k]}</svg>`;
function hero(){const big=RCU.v==="acc";
  if(!ready())return `<section class="rchero${big?"":" mini"}" aria-busy="true"><div class="rchh"><div><div class="rcey">Reçus des clients</div><div class="rcht" role="heading" aria-level="2">${VL[RCU.v]||""}</div><p>Chargement…</p></div></div>${big?'<div class="rckp"><div class="sk rck"></div><div class="sk rck"></div><div class="sk rck"></div><div class="sk rck"></div></div>':""}</section>`;
  const C=RCU.cartons,n=C.length,att=enAttente(),g=groupes().find(x=>x.kind==="collecte");
  const col=RCU.sacs.filter(x=>x.kind==="collecte"&&x.mode!=="stock").reduce((a,x)=>a+(+x.n||0),0),tr=RCU.sacs.filter(x=>x.kind==="traitement").reduce((a,x)=>a+(+x.n||0),0),pc=col?Math.min(100,Math.round(tr/col*100)):0;
  return `<section class="rchero${big?"":" mini"}" aria-label="Reçus des clients"><div class="rchh"><div><div class="rcey">Reçus des clients · catégorie RC1 · ${DUA} ans</div><div class="rcht" role="heading" aria-level="2">${esc(VL[RCU.v]||"")}</div>
    <p><span class="rclive" aria-hidden="true"></span>${nf(att)} sac${pls(nf(att))} en attente de traitement${g?" · dernière collecte le "+fmt(g.date):""}${P.obs?" · consultation en lecture seule":""}</p></div>
    ${big?`<div class="rcring" style="--p:${pc}" role="img" aria-label="Sacs traités : ${pc} % des sacs collectés"><b>${pc}<small>%</small></b><span>sacs traités</span></div>`:""}</div>
    ${big?`<div class="rckp">${[[n,"cartons archivés","reg"],[n*LPC*RPL,"reçus estimés","reg"],[att,"sacs en attente","col"],[RCU.zones.filter(z=>z.actif!==false).length,"zones actives","zon"]].map(([v,l,t])=>`<button class="rck" data-rc="v" data-v="${t}"><b>${nf(v)}</b><span>${l}</span></button>`).join("")}</div>`:""}
  </section>`}
function seg(){const V=[["acc","Accueil"],["reg","Cartons"],["col","Collecte des sacs"],["zon","Zones"],["rap","Rapports"]];
  return hero()+`<div class="rcseg rcnav" role="navigation" aria-label="Rubriques des reçus">${V.map(([k,l])=>`<button class="${RCU.v===k?"pri on":""}" aria-pressed="${RCU.v===k}" data-rc="v" data-v="${k}">${ico(k)}<span>${l}</span></button>`).join("")}</div>`}
/* ---------- Accueil ---------- */
function vAcc(){
  const C=RCU.cartons,n=C.length,att=enAttente(),st=stock();
  const el=C.filter(c=>c.annee+DUA<Y).length,soon=C.filter(c=>c.annee+DUA>=Y&&c.annee+DUA<=Y+2).length;
  const ys=[...new Set(C.map(c=>c.annee))].sort(),cov={};C.forEach(c=>{const k=c.annee+"|"+c.m;cov[k]=(cov[k]||0)+1});const mx=Math.max(1,...Object.values(cov));
  const attZ=Object.entries(st).filter(([,v])=>v>0).sort((a,b)=>zNum(zBy(a[0]))-zNum(zBy(b[0])));
  const mxA=Math.max(1,...attZ.map(x=>x[1]));
  return `<div class="card rcpan"><div class="rcph"><div><h3 class="rch">Sacs en attente par zone</h3><div class="mu">${nf(att)} sac${pls(nf(att))} · ${nf(n*LPC)} lots de ${RPL} reçus déjà en cartons${(g=>g?" · dernière collecte : "+fmt(g.date)+" ("+pl(g.n,"sac","sacs")+")":"")(groupes().find(g=>g.kind==="collecte"))}</div></div><button class="sm pri" data-rc="v" data-v="col">Ouvrir la collecte</button></div>${attZ.length?`<div class="rcatt">${attZ.map(([z,v])=>`<div style="--w:${(v/mxA*100).toFixed(1)}%"><span>${esc(zl(z))}</span><b>${nf(v)}</b></div>`).join("")}</div>`:'<div class="mu">Aucun sac en attente.</div>'}</div>
  <div class="card rcpan"><h3 class="rch">Durée d’utilité administrative : ${DUA} ans (catégorie RC1)</h3><div class="rc3"><div class="ok"><b>${nf(n-el-soon)}</b><span class="mu">cartons en conservation obligatoire</span></div><div class="wa"><b>${nf(soon)}</b><span class="mu">arrivent à échéance d’ici 2 ans</span></div><div class="${el?"er":""}"><b>${nf(el)}</b><span class="mu">éligibles à l’élimination</span></div></div><div class="mu">Échéance : 31 décembre de l’année des reçus + ${DUA} ans. Toute élimination suit la procédure de destruction (Manuel, annexe 22) : liste validée, visas, procès-verbal.</div></div>
  <div class="rc2"><div class="card"><h3 class="rch">Cartons par année</h3>${bars(grp(C,c=>c.annee),1)}</div><div class="card"><h3 class="rch">Cartons par type de reçu</h3>${bars(grp(C,c=>c.type))}</div></div>
  <div class="card"><h3 class="rch">Cartons par zone</h3>${bars(grp(C,c=>zl(c.zone)))}</div>
  <div class="card"><h3 class="rch">Couverture par mois</h3>${ys.length?`<div class="rcsc"><table class="rccov"><thead><tr><th aria-label='Actions'></th>${ML.map(m=>`<th>${m.slice(0,3)}</th>`).join("")}</tr></thead><tbody>${ys.map(y=>`<tr><th>${y}</th>${ML.map((_,i)=>{const v=cov[y+"|"+(i+1)]||0;return v?`<td style="background:color-mix(in srgb,var(--or) ${Math.round(25+v/mx*65)}%,transparent)">${v}</td>`:'<td class="e"></td>'}).join("")}</tr>`).join("")}</tbody></table></div><div class="mu" style="margin-top:6px">Nombre de cartons par mois ; une case vide signale un mois sans carton archivé.</div>`:'<div class="mu">Aucune donnée.</div>'}</div>`}
/* ---------- Cartons ---------- */
/* 5.20 : sacs vidés lors de la mise en cartons, déduits du stock de la zone */
const satt=z=>{const n=Math.max(0,stock()[z]||0);return n?"En attente pour cette zone : "+pl(n,"sac","sacs")+". Ils seront déduits du stock.":"Aucun sac en attente pour cette zone."};
function formC(){const D=RCU.D,e=RCU.edit;if(!D.zone){const z=zNiamey()[0];D.zone=z?z.id:""}
  const emp=[...new Set(RCU.cartons.map(c=>c.empl).filter(Boolean))].sort();
  return `<div class="card rcform"><h3 class="rch">${e?"Modifier le carton":"Nouveaux cartons de reçus"}</h3><div class="rcg">
  ${fld("Année des reçus",sel("d_annee",years(),D.annee))}${fld("Mois",sel("d_m",ML.map((m,i)=>[i+1,m]),D.m))}
  ${fld("Zone",zsel("d_zone",D.zone,"",true),1)}${fld("Type de reçu",sel("d_type",TY.includes(D.type)?TY:TY.concat([D.type]),D.type),1)}
  ${fld("N° du carton (automatique)",`<input id="rc_lot" value="${nextLot(D)}" readonly>`)}${e?"":fld("Nombre de cartons",`<input type="number" min="1" max="${MAXF}" data-rcf="d_qty" value="${D.qty}" inputmode="numeric">`)}${e?"":fld("Sacs vidés pour ces cartons",`<input type="number" min="0" data-rcf="d_sacs" value="${D.sacs||""}" placeholder="0" inputmode="numeric" aria-describedby="rc_satt"><small class="mu" id="rc_satt">${satt(D.zone)}</small>`)}
  ${fld("Emplacement (rayonnage, tablette…)",`<input data-rcf="d_empl" maxlength="120" list="rc_empl" value="${esc(D.empl)}" placeholder="Ex. : Rayonnage 3 – Tablette 2">`,1)}</div>
  <datalist id="rc_empl">${emp.map(x=>`<option value="${esc(x)}">`).join("")}</datalist>
  <div class="acts"><button class="pri" data-rc="csave">${e?"Enregistrer les modifications":"Enregistrer"}</button><button data-rc="ccancel">Annuler</button></div></div>`}
function rowsC(){const r=sortC(filt()),p=r.slice(0,RCU.shown);
  return (p.length?`<div class="rcsc"><table class="rctb"><thead><tr><th>Zone</th><th>Année</th><th>Mois</th><th>Type de reçu</th><th>N° carton</th><th>Emplacement</th>${ar()?"<th aria-label='Actions'></th>":""}</tr></thead><tbody>${p.map(c=>`<tr><td>${esc(zl(c.zone))}</td><td>${c.annee}</td><td>${ML[c.m-1]||""}</td><td>${esc(c.type)}</td><td class="n">${c.lot}</td><td>${esc(c.empl||"–")}</td>${ar()?`<td class="ac"><button class="sm" data-rc="cedit" data-v="${esc(c.id)}">Modifier</button><button class="sm" data-rc="cdel" data-v="${esc(c.id)}" aria-label="Supprimer le carton">Supprimer</button></td>`:""}</tr>`).join("")}</tbody></table></div>`:'<div class="mu" style="padding:8px 0">Aucun carton pour ces critères.</div>')
  +`<div class="mu" style="margin-top:6px">${pl(r.length,"carton","cartons")} · ${nf(r.length*LPC*RPL)} reçus estimés${r.length>RCU.shown?` · <button class="lnk" data-rc="more">Afficher plus</button>`:""}</div>`}
function vReg(){const F=RCU.F,n=[F.a,F.m,F.z,F.t].filter(Boolean).length;
  return `${RCU.add||RCU.edit?formC():""}<div class="card"><div class="row" style="align-items:center">${ar()&&!RCU.add&&!RCU.edit?'<button class="pri" data-rc="cnew">Ajouter des cartons</button>':""}<input id="rc_q" data-rcf="q" value="${esc(F.q)}" placeholder="Rechercher…" title="Zone, type, année, emplacement…" style="flex:1;min-width:180px" aria-label="Rechercher un carton"><button class="sm" data-rc="cexp">Excel</button></div>
  <div class="rcg rcfil">${sel("f_a",years(),F.a,"Toutes les années","Année")}${sel("f_m",ML.map((m,i)=>[i+1,m]),F.m,"Tous les mois","Mois")}${zsel("f_z",F.z,"Toutes les zones",false)}${sel("f_t",[...new Set(TY.concat(RCU.cartons.map(c=>c.type)))],F.t,"Tous les types","Type")}${n?'<button class="sm" data-rc="freset">Effacer les filtres</button>':""}</div>
  <div id="rc_list">${rowsC()}</div></div>`}
/* 5.43 : plus grand numéro de carton relu sur le serveur quand deux postes enregistrent en même temps */
async function lotServeur(b){const r=await gsb().from("documents").select("lot:data->lot").eq("collection","rc_cartons").eq("data->>zone",b.zone).eq("data->>type",b.type).eq("data->>annee",String(b.annee)).eq("data->>m",String(b.m)).limit(1000);if(r.error)throw r.error;return 1+Math.max(0,...(r.data||[]).map(x=>+x.lot||0))}
const pris=e=>/duplicate|23505|unique|déjà pris|vient d’être pris/i.test(String((e&&(e.message||e.code))||e||""));
async function cSave(){if(RCU.busy)return;const D=RCU.D;if(!D.zone)return toast("Choisissez une zone.");if(!D.type)return toast("Choisissez le type de reçu.");
  const empl=String(D.empl||"").trim().slice(0,120),base={annee:+D.annee,m:+D.m,zone:D.zone,type:D.type,empl};RCU.busy=true;
  try{
    if(RCU.edit){const o=RCU.cartons.find(c=>c.id===RCU.edit);if(!o)return;const same=o.annee===base.annee&&o.m===base.m&&o.zone===base.zone&&o.type===base.type;
      base.lot=same?o.lot:nextLot(base);for(let k=0;;k++){try{await db.doc("rc_cartons/"+o.id).update(base);break}catch(e){if(same||k>2||!pris(e))throw e;base.lot=await lotServeur(base)}}
      jr("Reçus : carton modifié",zl(base.zone)+" · "+base.type+" · "+ML[base.m-1]+" "+base.annee+" · carton "+base.lot);toast("Carton mis à jour.");RCU.edit=null}
    else{const q=Math.max(1,Math.min(MAXF,+D.qty||1)),sv=Math.max(0,Math.floor(+D.sacs||0)),st=Math.max(0,stock()[base.zone]||0);
      if(sv>st){RCU.busy=false;return toast("Seulement "+pl(st,"sac","sacs")+" en attente pour cette zone : corrigez le nombre de sacs vidés.")}
      let l0=nextLot(base);for(let k=0;;k++){const ops=[];
      for(let i=0;i<q;i++)ops.push({k:"i",p:"rc_cartons/"+nid("c"),o:Object.assign({},base,{lot:l0+i,saisie:today(),cat:"RC1"})});
      if(sv)ops.push({k:"i",p:"rc_sacs/"+nid("s"),o:{date:today(),zone:base.zone,n:sv,kind:"traitement",mode:"collective",note:"Mise en cartons : "+pl(q,"carton","cartons")+" ("+base.type+", "+ML[base.m-1]+" "+base.annee+(q>1?", n° "+l0+" à "+(l0+q-1):", n° "+l0)+")",par:P.id||""}});
      try{await db.lot(ops);break}catch(e){if(k>2||!pris(e))throw e;l0=await lotServeur(base)}}
      jr("Reçus : cartons enregistrés",pl(q,"carton","cartons")+" · "+zl(base.zone)+" · "+base.type+" · "+ML[base.m-1]+" "+base.annee+(q>1?" · cartons "+l0+" à "+(l0+q-1):" · carton "+l0));
      if(sv)jr("Reçus : sacs traités",zl(base.zone)+" · "+pl(sv,"sac","sacs")+(sv>1?" vidés":" vidé")+" pour la mise en cartons");
      toast((q>1?q+" cartons enregistrés (n° "+l0+" à "+(l0+q-1)+")":"Carton n° "+l0+" enregistré")+(sv?" ; "+pl(sv,"sac déduit","sacs déduits")+" du stock.":"."));D.qty=1;D.sacs=0}
  }catch(e){fail(e)}finally{RCU.busy=false;rr()}}
async function cDel(id){const c=RCU.cartons.find(x=>x.id===id);if(!c)return;
  if(!await ask("Supprimer ce carton ?\n"+zl(c.zone)+" · "+c.type+" · "+ML[c.m-1]+" "+c.annee+" · carton n° "+c.lot+"\n\nLes autres cartons gardent leur numéro.","Supprimer"))return;
  try{await db.doc("rc_cartons/"+id).delete();jr("Reçus : carton supprimé",zl(c.zone)+" · "+c.type+" · "+ML[c.m-1]+" "+c.annee+" · carton "+c.lot);toast("Carton supprimé.")}catch(e){fail(e)}}
/* ---------- Collecte des sacs ---------- */
function vCol(){const st=stock(),CF=RCU.CF,att=enAttente(),got=RCU.sacs.filter(x=>x.kind==="collecte"&&x.mode!=="stock").reduce((a,x)=>a+x.n,0),dn=RCU.sacs.filter(x=>x.kind==="traitement").reduce((a,x)=>a+x.n,0);
  const pos=Object.keys(st).filter(z=>st[z]>0).sort((a,b)=>zNum(zBy(a))-zNum(zBy(b)));if(!(st[CF.tz]>0))CF.tz=pos[0]||"";if(!CF.zone){const z=zNiamey()[0];CF.zone=z?z.id:""}
  const pc=got?Math.min(100,Math.round(dn/got*100)):0,tot=zNiamey().reduce((a,z)=>a+(Math.floor(+CF.Q[z.id])||0),0);
  const G=groupes(),ge=RCU.CE&&G.find(g=>g.k===RCU.CE);if(RCU.CE&&!ge)RCU.CE=null;
  return `<div class="kpis">${kpi(att,"sacs en attente de traitement")}${kpi(got,"sacs collectés")}${kpi(dn,"sacs traités")}${kpi(pc+" %","de traitement")}</div>
  ${ge?ceForm(ge):""}
  <div class="card"><h3 class="rch">Sacs en attente au magasin, par zone</h3>${pos.length?`<div class="rcsc"><table class="rctb"><thead><tr><th>Zone</th><th>Chef d’agence</th><th class="n">Sacs en attente</th></tr></thead><tbody>${pos.map(z=>{const o=zBy(z)||{};return `<tr><td>${esc(zl(z))}</td><td class="tel">${esc(o.tel||"–")}</td><td class="n"><b>${nf(st[z])}</b></td></tr>`}).join("")}</tbody></table></div>`:'<div class="mu">Aucun sac en attente.</div>'}</div>
  ${ar()&&!ge?`<div class="card"><h3 class="rch">Enregistrer une collecte</h3><div class="row seg" role="group" aria-label="Mode de collecte">${[["collective","Collecte collective"],["directe","Dépôt direct"],["stock","Stock existant"]].map(([k,l])=>`<button class="${CF.mode===k?"pri":""}" aria-pressed="${CF.mode===k}" data-rc="cmode" data-v="${k}">${l}</button>`).join("")}</div>
  <div class="rcg">${fld("Date de la collecte",`<input type="date" data-rcf="cf_date" value="${esc(CF.date)}" min="2010-01-01" max="${today()}" required>`)}${CF.mode==="collective"?"":fld("Zone",zsel("cf_zone",CF.zone,"",true),1)+fld("Nombre de sacs",`<input type="number" min="1" data-rcf="cf_n" value="${CF.n}" inputmode="numeric">`)}${fld("Note (facultatif)",`<input data-rcf="cf_note" maxlength="200" value="${esc(CF.note)}" placeholder="Ex. : comptés avec la zone voisine">`,1)}</div>
  <div class="mu rcdt">Pour une collecte faite avant l’application, choisissez sa vraie date. Une date se corrige ensuite avec « Modifier », dans la liste des collectes.</div>
  ${CF.mode==="collective"?`<div class="mu" style="margin:4px 0 6px">Saisissez le nombre de sacs de chaque zone de Niamey (laissez vide si aucun sac).</div>${zGrid(zNiamey())}<div style="margin-top:8px"><b>Total : <span id="rc_qt">${nf(tot)}</span> sac${pls(nf(tot))}</b></div>`:""}
  <div class="acts"><button class="pri" data-rc="colsave">Enregistrer la collecte</button></div></div>
  <div class="card"><h3 class="rch">Enregistrer des sacs traités</h3>${pos.length?`<div class="rcg">${fld("Zone",`<select data-rcf="cf_tz" aria-label="Zone">${pos.map(z=>opt(z,zl(z)+" · "+st[z]+" en attente",CF.tz)).join("")}</select>`,1)}${fld("Sacs traités",`<input type="number" min="1" data-rcf="cf_tn" value="${CF.tn}" inputmode="numeric">`)}${fld("Date du traitement",`<input type="date" data-rcf="cf_tdate" value="${esc(CF.tdate)}" min="2010-01-01" max="${today()}">`)}</div><div class="acts"><button class="pri" data-rc="trtsave">Marquer comme traités</button></div>`:'<div class="mu">Aucun sac en attente de traitement.</div>'}</div>`:""}
  <div class="card"><h3 class="rch">Collectes et traitements enregistrés</h3>${G.length?`<div class="rcgl">${G.slice(0,RCU.hs).map(g=>{const op=RCU.OP[g.k],z=g.rows.length>1?pl(g.rows.length,"zone","zones"):esc(zl(g.rows[0].zone));
    return `<div class="rcgi${g.k===RCU.CE?" rcsel":""}"><div class="rcgh"><span><b>${fmt(g.date)}</b> · ${gLab(g)}<small>${z}${g.note?" · "+esc(g.note):""}</small></span><em>${nf(g.n)}<small>${g.n>1?"sacs":"sac"}</small></em></div>
      ${op?`<div class="rcdet">${g.rows.slice().sort((a,b)=>zNum(zBy(a.zone))-zNum(zBy(b.zone))).map(r=>`<span>${esc(zl(r.zone))} : <b>${nf(r.n)}</b></span>`).join("")}</div>`:""}
      <div class="rcga">${g.rows.length>1?`<button class="sm" data-rc="gdet" data-v="${esc(g.k)}" aria-expanded="${!!op}">${op?"Masquer le détail":"Détail par zone"}</button>`:""}${ar()?`<button class="sm" data-rc="gedit" data-v="${esc(g.k)}">Modifier</button><button class="sm lnk dg" data-rc="gdel" data-v="${esc(g.k)}">Supprimer</button>`:""}</div></div>`}).join("")}</div>${G.length>RCU.hs?`<button class="lnk" data-rc="hmore">Afficher plus</button>`:""}`:'<div class="mu">Aucun mouvement enregistré.</div>'}</div>`}
/* 5.16 : grille de saisie par zone (nouvelle collecte et modification) */
function zGrid(L){return `<div class="rczg">${L.map(z=>`<label class="rcz"><span>${esc(z.num+" · "+z.nom)}</span><input type="number" min="0" inputmode="numeric" placeholder="0" data-rcq="${esc(z.id)}" value="${RCU.CF.Q[z.id]||""}" aria-label="Sacs de ${esc(z.nom)}"></label>`).join("")}</div>`}
function ceZones(g){const ids=new Set(g.rows.map(r=>r.zone));return zSorted().filter(z=>(z.groupe==="Niamey"&&z.actif!==false)||ids.has(z.id))}
function ceForm(g){const CF=RCU.CF,col=g.kind==="collecte"&&g.mode==="collective",t=ceZones(g).reduce((a,z)=>a+(Math.floor(+CF.Q[z.id])||0),0);
  return `<div class="card rcedit" id="rc_ce"><h3 class="rch">Modifier : ${gLab(g).toLowerCase()} du ${fmt(g.date)}</h3>
  <div class="rcg">${fld(g.kind==="collecte"?"Date de la collecte":"Date du traitement",`<input type="date" data-rcf="cf_edate" value="${esc(CF.edate)}" min="2010-01-01" max="${today()}" required>`)}${col?"":fld("Zone",zsel("cf_ezone",CF.ezone,"",false),1)+fld("Nombre de sacs",`<input type="number" min="1" data-rcf="cf_en" value="${esc(CF.en)}" inputmode="numeric">`)}${fld("Note (facultatif)",`<input data-rcf="cf_enote" maxlength="200" value="${esc(CF.enote)}">`,1)}</div>
  ${col?`<div class="mu" style="margin:4px 0 6px">Corrigez le nombre de sacs de chaque zone (videz une case pour retirer la zone de cette collecte).</div>${zGrid(ceZones(g))}<div style="margin-top:8px"><b>Total : <span id="rc_qt">${nf(t)}</span> sac${pls(nf(t))}</b></div>`:""}
  <div class="acts"><button class="pri" data-rc="cesave">Enregistrer les modifications</button><button data-rc="cecancel">Annuler</button></div></div>`}
async function ceSave(){if(RCU.busy)return;const CF=RCU.CF,g=groupes().find(x=>x.k===RCU.CE);if(!g)return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(CF.edate)||CF.edate>today()||CF.edate<"2010-01-01")return toast("Date invalide.");
  const col=g.kind==="collecte"&&g.mode==="collective",nv={};
  if(col)ceZones(g).forEach(z=>{const n=Math.floor(+CF.Q[z.id]||0);if(n>0)nv[z.id]=n});else{const n=Math.floor(+CF.en||0);if(!CF.ezone||n<1)return toast("Indiquez la zone et le nombre de sacs.");nv[CF.ezone]=n}
  const old=new Map(g.rows.map(r=>[r.zone,r])),st=stock(),note=String(CF.enote||"").trim().slice(0,200),zs=new Set([...old.keys(),...Object.keys(nv)]);
  for(const z of zs){const o=old.get(z),on=o?o.n:0,nn=nv[z]||0,reste=g.kind==="collecte"?(st[z]||0)-on+nn:(st[z]||0)+on-nn;
    if(reste<0)return toast(g.kind==="collecte"?zl(z)+" : des sacs de cette collecte ont déjà été traités ("+pl(on-((st[z]||0)),"sac","sacs")+" au plus peuvent être retirés). Corrigez d’abord le traitement.":zl(z)+" : seulement "+pl((st[z]||0)+on,"sac","sacs")+" en attente.")}
  if(!Object.keys(nv).length){if(!await ask("Aucun sac n’est indiqué : supprimer entièrement ce mouvement ?","Supprimer"))return}
  const lot=g.lot||(g.rows.length>1?nid("c"):""),del=[],put=[];let ch=0;
  zs.forEach(z=>{const o=old.get(z),nn=nv[z]||0;
    if(o&&!nn){del.push({k:"d",p:"rc_sacs/"+o.id});ch++}
    else if(o){if(o.n!==nn||o.date!==CF.edate||(o.note||"")!==note||(lot&&o.lot!==lot)){put.push({k:"u",p:"rc_sacs/"+o.id,o:Object.assign({date:CF.edate,n:nn,note},lot?{lot}:{})});ch++}}
    else if(nn){put.push({k:"i",p:"rc_sacs/"+nid("s"),o:Object.assign({date:CF.edate,zone:z,n:nn,kind:g.kind,mode:g.mode,note,par:P.id||""},lot?{lot}:{})});ch++}});
  if(!ch){RCU.CE=null;render();return toast("Aucune modification.")}
  RCU.busy=true;try{await db.lot(g.kind==="traitement"?del.concat(put):put.concat(del));
    jr("Reçus : mouvement modifié",gLab(g)+" du "+fmt(g.date)+(CF.edate!==g.date?" → "+fmt(CF.edate):"")+" · "+pl(Object.values(nv).reduce((a,b)=>a+b,0),"sac","sacs"));
    RCU.CE=null;CF.Q={};toast("Modifications enregistrées.")}catch(e){fail(e)}finally{RCU.busy=false;rr()}}
function ceStart(k){const g=groupes().find(x=>x.k===k);if(!g)return;const CF=RCU.CF;RCU.CE=k;CF.edate=g.date;CF.enote=g.note||"";CF.Q={};
  g.rows.forEach(r=>{CF.Q[r.zone]=String(r.n)});CF.ezone=g.rows[0].zone;CF.en=String(g.rows[0].n);(typeof renderNow==="function"?renderNow:render)();requestAnimationFrame(()=>{const e=$("#rc_ce");if(!e)return;e.scrollIntoView({block:"start"});const d=e.querySelector("[data-rcf=cf_edate]");if(d)d.focus({preventScroll:true})})}
async function gDel(k){const g=groupes().find(x=>x.k===k);if(!g)return;const st=stock();
  if(g.kind==="collecte"){const z=g.rows.find(r=>(st[r.zone]||0)-r.n<0);if(z)return toast("Impossible : des sacs de "+zl(z.zone)+" ont déjà été marqués traités. Corrigez d’abord le traitement.")}
  if(!await ask("Supprimer ce mouvement ?\n"+gLab(g)+" du "+fmt(g.date).replace(/&#39;/g,"’")+" · "+pl(g.n,"sac","sacs")+(g.rows.length>1?" · "+pl(g.rows.length,"zone","zones"):""),"Supprimer"))return;
  try{await db.lot(g.rows.map(r=>({k:"d",p:"rc_sacs/"+r.id})));jr("Reçus : mouvement supprimé",gLab(g)+" du "+fmt(g.date)+" · "+pl(g.n,"sac","sacs"));if(RCU.CE===k)RCU.CE=null;toast("Mouvement supprimé.")}catch(e){fail(e)}}
async function colSave(){if(RCU.busy)return;const CF=RCU.CF;if(!/^\d{4}-\d{2}-\d{2}$/.test(CF.date)||CF.date>today()||CF.date<"2010-01-01")return toast("Date de collecte invalide.");
  const add=[];if(CF.mode==="collective")zNiamey().forEach(z=>{const n=Math.floor(+CF.Q[z.id]||0);if(n>0)add.push([z.id,n])});else{const n=Math.floor(+CF.n||0);if(CF.zone&&n>0)add.push([CF.zone,n])}
  if(!add.length)return toast("Indiquez au moins un sac.");const note=String(CF.note||"").trim().slice(0,200),t=add.reduce((a,x)=>a+x[1],0);RCU.busy=true;
  const lot=nid("c");try{await db.lot(add.map(([z,n])=>({k:"i",p:"rc_sacs/"+nid("s"),o:{date:CF.date,zone:z,n,kind:"collecte",mode:CF.mode,note,par:P.id||"",lot}})));
    jr("Reçus : collecte enregistrée",fmt(CF.date)+" · "+MD[CF.mode]+" · "+pl(t,"sac","sacs")+" · "+pl(add.length,"zone","zones"));CF.Q={};CF.n=1;CF.note="";toast(pl(t,"sac enregistré","sacs enregistrés")+".")}
  catch(e){fail(e)}finally{RCU.busy=false;rr()}}
async function trtSave(){if(RCU.busy)return;const CF=RCU.CF,st=stock()[CF.tz]||0,n=Math.floor(+CF.tn||0);if(!CF.tz||n<1)return toast("Indiquez le nombre de sacs traités.");
  if(n>st)return toast("Seulement "+pl(st,"sac","sacs")+" en attente pour cette zone.");if(!/^\d{4}-\d{2}-\d{2}$/.test(CF.tdate)||CF.tdate>today())return toast("Date invalide.");RCU.busy=true;
  try{await db.lot([{k:"i",p:"rc_sacs/"+nid("s"),o:{date:CF.tdate,zone:CF.tz,n,kind:"traitement",mode:"collective",note:"",par:P.id||""}}]);jr("Reçus : sacs traités",zl(CF.tz)+" · "+pl(n,"sac","sacs"));CF.tn=1;toast(pl(n,"sac marqué traité","sacs marqués traités")+".")}
  catch(e){fail(e)}finally{RCU.busy=false;rr()}}
async function sDel(id){const x=RCU.sacs.find(s=>s.id===id);if(!x)return;
  if(x.kind==="collecte"){const st=stock()[x.zone]||0;if(st-x.n<0)return toast("Impossible : des sacs de cette collecte ont déjà été marqués traités. Supprimez d’abord le traitement.")}
  if(!await ask("Supprimer ce mouvement ?\n"+fmt(x.date).replace(/&#39;/g,"’")+" · "+zl(x.zone)+" · "+(x.kind==="collecte"?"collecte":"traitement")+" de "+pl(x.n,"sac","sacs"),"Supprimer"))return;
  try{await db.doc("rc_sacs/"+id).delete();jr("Reçus : mouvement supprimé",zl(x.zone)+" · "+x.kind+" · "+pl(x.n,"sac","sacs"));toast("Mouvement supprimé.")}catch(e){fail(e)}}
/* ---------- Zones ---------- */
function zForm(z){const o=z||{num:String(Math.max(0,...RCU.zones.map(x=>zNum(x)).filter(n=>n<900))+1).padStart(2,"0"),nom:"",groupe:"Niamey",tel:"+227 ",note:"",actif:true};
  return `<div class="card rcform"><h3 class="rch">${z?"Modifier la zone "+esc(z.num+" · "+z.nom):"Ajouter une zone"}</h3><div class="rcg">
  ${fld("Numéro",`<input id="rz_num" value="${esc(o.num)}" maxlength="3" inputmode="numeric">`)}${fld("Nom de la zone",`<input id="rz_nom" value="${esc(o.nom)}" maxlength="60">`,1)}
  ${fld("Groupe",`<select id="rz_gr">${RGRP.map(g=>opt(g,g==="Régions"?"Autres régions du Niger":g,o.groupe)).join("")}</select>`)}${fld("Téléphone du chef d’agence",`<input id="rz_tel" value="${esc(o.tel||"")}" maxlength="30" inputmode="tel" placeholder="+227 90 00 00 00">`)}
  ${fld("Note",`<input id="rz_note" value="${esc(o.note||"")}" maxlength="200" placeholder="Ex. : appelée aussi…">`,1)}${z?fld("Statut",`<select id="rz_act">${opt("1","Active",o.actif!==false?"1":"0")}${opt("0","Inactive (n’apparaît plus dans la collecte)",o.actif!==false?"1":"0")}</select>`):""}</div>
  <div class="acts"><button class="pri" data-rc="zsave" data-v="${z?esc(z.id):""}">Enregistrer</button><button data-rc="zcancel">Annuler</button>${z&&ad()?`<button data-rc="zdel" data-v="${esc(z.id)}" style="color:var(--er)">Supprimer la zone</button>`:""}</div></div>`}
function vZon(){const used=new Set(RCU.cartons.map(c=>c.zone).concat(RCU.sacs.map(s=>s.zone)));
  return `${RCU.ZN?zForm(null):RCU.ZE?zForm(zBy(RCU.ZE)):""}<div class="card"><div class="row" style="align-items:center">${ar()&&!RCU.ZN&&!RCU.ZE?'<button class="pri" data-rc="znew">Ajouter une zone</button>':""}<button class="sm" data-rc="fiche">Fiche de collecte vierge (PDF)</button></div>
  ${RGRP.map(g=>{const L=zSorted().filter(z=>z.groupe===g);return L.length?`<h3 class="rch" style="margin-top:12px">${esc(g==="Régions"?"Autres régions du Niger":g)} (${L.length})</h3><div class="rcsc"><table class="rctb"><thead><tr><th>N°</th><th>Zone</th><th>Chef d’agence (téléphone)</th><th>Note</th><th>Statut</th>${ar()?"<th aria-label='Actions'></th>":""}</tr></thead><tbody>${L.map(z=>`<tr${z.actif===false?' class="rcoff"':""}><td>${esc(z.num)}</td><td>${esc(z.nom)}</td><td class="tel">${z.tel?`<a href="tel:${esc(String(z.tel).replace(/[^+0-9]/g,""))}">${esc(z.tel)}</a>`:"–"}</td><td>${esc(z.note||"")}</td><td>${z.actif===false?"Inactive":"Active"}${used.has(z.id)?"":' <span class="mu">· sans données</span>'}</td>${ar()?`<td class="ac"><button class="sm" data-rc="zedit" data-v="${esc(z.id)}">Modifier</button></td>`:""}</tr>`).join("")}</tbody></table></div>`:""}).join("")}
  <div class="mu" style="margin-top:8px">Les numéros de téléphone ne sont visibles que par le Service Archivage (archivistes, administrateurs) et l’observateur.</div></div>`}
async function zSave(id){const g=k=>{const e=$("#rz_"+k);return e?e.value.trim():""};const num=g("num").padStart(2,"0"),nom=g("nom"),tel=g("tel").replace(/^\+227\s*$/,""),note=g("note"),groupe=g("gr");
  if(!/^\d{2,3}$/.test(num))return toast("Numéro de zone : 2 ou 3 chiffres.");if(!nom)return toast("Indiquez le nom de la zone.");if(!/^[+0-9 ().-]{0,30}$/.test(tel))return toast("Téléphone : chiffres, espaces et « + » seulement.");
  if(RCU.zones.some(z=>z.id!==id&&(z.num===num||z.nom.toLowerCase()===nom.toLowerCase())))return toast("Une zone porte déjà ce numéro ou ce nom.");
  const o={num,nom,groupe,tel,note};if(id)o.actif=g("act")!=="0";else o.actif=true;
  try{if(id){const z0=zBy(id);await db.doc("rc_zones/"+id).update(o);jr("Reçus : zone modifiée",num+" · "+nom+(z0&&z0.tel!==tel?" · téléphone du chef d’agence changé":""))}
    else{let nid2="z"+num;if(zBy(nid2))nid2=nid("z");await db.lot([{k:"i",p:"rc_zones/"+nid2,o}]);jr("Reçus : zone ajoutée",num+" · "+nom+" ("+groupe+")")}
    RCU.ZE=null;RCU.ZN=false;toast("Zone enregistrée.");rr()}catch(e){fail(e)}}
async function zDel(id){const z=zBy(id);if(!z)return;if(RCU.cartons.some(c=>c.zone===id)||RCU.sacs.some(s=>s.zone===id))return toast("Cette zone a des cartons ou des collectes : rendez-la inactive au lieu de la supprimer.");
  if(!await ask("Supprimer la zone "+z.num+" · "+z.nom+" ?","Supprimer"))return;try{await db.doc("rc_zones/"+id).delete();jr("Reçus : zone supprimée",z.num+" · "+z.nom);RCU.ZE=null;toast("Zone supprimée.");rr()}catch(e){fail(e)}}
function fiche(){const L=zNiamey();
  const r={titre:"Fiche de collecte collective des reçus",ref:"FCR-"+today().replace(/-/g,""),meta:[["Date de la collecte","____ / ____ / ________"],["Collecteur","______________________________"],["Zones",L.length+" zones de Niamey"]],
    sections:[{titre:"Collecte par zone",head:["Zone","Chef d’agence","Nombre de sacs collectés","Observations"],w:[0.32,0.22,0.18,0.28],rows:L.map(z=>[z.num+" · "+z.nom,z.tel||"",""," "]).concat([["TOTAL","","",""]])}]};
  pdfVoir(pdfBuild(repOpts(r,["Le collecteur","Le Chef du Service Archivage"])),r.titre,"fiche-collecte-recus.pdf")}
/* ---------- Rapports ---------- */
function rData(){const R=RCU.R,lab0=R.zone?zl(R.zone):"toutes les zones";
  if(R.k==="cartons"){let rows=RCU.cartons.filter(c=>!R.zone||c.zone===R.zone),lab="";
    const sa=R.base==="saisie",ya=c=>sa?+String(c.saisie||"").slice(0,4):c.annee,ma=c=>sa?+String(c.saisie||"").slice(5,7):c.m;if(sa){rows=rows.filter(c=>/^\d{4}-\d{2}/.test(c.saisie||""));if(R.mode==="tout")R.mode="mois"}
    if(R.mode!=="tout"){rows=rows.filter(c=>ya(c)===+R.annee);if(R.mode==="mois"){rows=rows.filter(c=>ma(c)===+R.m);lab=ML[R.m-1]+" "+R.annee}else if(R.mode==="trim"){rows=rows.filter(c=>Math.ceil(ma(c)/3)===+R.trim);lab=R.trim+(R.trim==1?"er":"e")+" trimestre "+R.annee}else if(R.mode==="sem"){rows=rows.filter(c=>Math.ceil(ma(c)/6)===+R.sem);lab=R.sem+(R.sem==1?"er":"e")+" semestre "+R.annee}else lab="Année "+R.annee}else lab="Toutes les années";
    return {rows:sortC(rows),lab,zl:lab0}}
  let rows=RCU.sacs.filter(x=>(!R.zone||x.zone===R.zone)&&x.mode!=="stock"),lab="";const yr=x=>+String(x.date).slice(0,4),mo=x=>+String(x.date).slice(5,7);
  if(R.mode==="last"){const d=rows.filter(x=>x.kind==="collecte").map(x=>x.date).sort().pop();rows=d?rows.filter(x=>x.date===d):[];lab="Dernière collecte"+(d?" ("+fmt(d)+")":"")}
  else if(R.mode==="date"){rows=rows.filter(x=>x.date===R.date);lab="Collecte du "+fmt(R.date)}
  else{rows=rows.filter(x=>yr(x)===+R.annee);if(R.mode==="mois"){rows=rows.filter(x=>mo(x)===+R.m);lab=ML[R.m-1]+" "+R.annee}else if(R.mode==="trim"){rows=rows.filter(x=>Math.ceil(mo(x)/3)===+R.trim);lab=R.trim+(R.trim==1?"er":"e")+" trimestre "+R.annee}else if(R.mode==="sem"){rows=rows.filter(x=>Math.ceil(mo(x)/6)===+R.sem);lab=R.sem+(R.sem==1?"er":"e")+" semestre "+R.annee}else lab="Année "+R.annee}
  return {rows:rows.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))||zNum(zBy(a.zone))-zNum(zBy(b.zone))),lab:lab.replace(/&#39;/g,"’"),zl:lab0}}
function rMake(){const R=RCU.R,{rows,lab,zl:zlab}=rData();
  if(R.k==="cartons"){const n=rows.length,m=new Map();rows.forEach(c=>{const k=c.zone+"|"+c.type;m.set(k,(m.get(k)||0)+1)});
    const rec=[...m.entries()].map(([k,c])=>{const [z,t]=k.split("|");return [zl(z),t,c,c*LPC,c*LPC*RPL]}).sort((a,b)=>String(a[0]).localeCompare(String(b[0]),"fr",{numeric:true}));
    const sec=[{titre:"Synthèse",head:["Indicateur","Valeur"],rows:[["Cartons archivés",nf(n)],["Lots de "+RPL+" reçus ("+LPC+" par carton)",nf(n*LPC)],["Reçus estimés",nf(n*LPC*RPL)],["Zones concernées",new Set(rows.map(c=>c.zone)).size],["Échéance de conservation (RC1)",n?"de "+(Math.min(...rows.map(c=>c.annee))+DUA)+" à "+(Math.max(...rows.map(c=>c.annee))+DUA):"–"]]},
      {titre:"Récapitulatif par zone et type de reçu",head:["Zone","Type de reçu","Cartons","Lots","Reçus estimés"],w:[0.24,0.38,0.12,0.11,0.15],rows:rec.map(r=>[r[0],r[1],nf(r[2]),nf(r[3]),nf(r[4])]).concat([["Total","",nf(n),nf(n*LPC),nf(n*LPC*RPL)]])}];
    if(n&&n<=600)sec.push({titre:"Détail des cartons ("+n+")",head:["Zone","Année","Mois","Type de reçu","N° carton","Emplacement"],w:[0.2,0.09,0.13,0.3,0.1,0.18],rows:rows.map(c=>[zl(c.zone),c.annee,ML[c.m-1],c.type,c.lot,c.empl||""])});
    else if(n)sec.push({titre:"Détail des cartons",text:"Le détail dépasse 600 cartons : utilisez l’export Excel pour la liste complète."});
    const sa=R.base==="saisie";
    return {titre:sa?(R.mode==="mois"?"Rapport mensuel du traitement des reçus":"Rapport du traitement des reçus"):"Rapport d’archivage des reçus",ref:(sa?"RTR-":"RAR-")+(R.mode==="tout"?"TOUT":R.annee+(R.mode==="mois"?"-"+String(R.m).padStart(2,"0"):R.mode==="trim"?"-T"+R.trim:R.mode==="sem"?"-S"+R.sem:""))+(R.zone?"-"+(zBy(R.zone)||{}).num:""),
      meta:[[sa?"Période de traitement":"Période des reçus",lab],["Critère",sa?"cartons enregistrés pendant la période":"cartons selon le mois et l’année des reçus"],["Zone",zlab],["Service","Service Archivage – NITA SA"],["Établi par",P.name||""],["Date d’établissement",fmt(today()).replace(/&#39;/g,"’")]],sections:sec,n,lab}}
  const cl=rows.filter(x=>x.kind==="collecte").reduce((a,x)=>a+x.n,0),tr=rows.filter(x=>x.kind==="traitement").reduce((a,x)=>a+x.n,0),m=new Map();
  rows.forEach(x=>{const a=m.get(x.zone)||{c:0,t:0};if(x.kind==="collecte")a.c+=x.n;else a.t+=x.n;m.set(x.zone,a)});
  const rec=[...m.entries()].sort((a,b)=>zNum(zBy(a[0]))-zNum(zBy(b[0]))),pct=c=>cl?(c/cl*100).toFixed(1).replace(".",",")+" %":"",att=R.zone?Math.max(0,stock()[R.zone]||0):enAttente();
  const sec=[{titre:"Synthèse",head:["Indicateur","Valeur"],rows:[["Sacs collectés",nf(cl)],["Sacs traités",nf(tr)],["Sacs en attente au magasin (à ce jour)",nf(att)],["Points de collecte",new Set(rows.filter(x=>x.kind==="collecte").map(x=>x.zone)).size]]},
    {titre:"Récapitulatif par zone",head:["Zone","Chef d’agence","Sacs collectés","Part","Sacs traités"],w:[0.3,0.22,0.16,0.14,0.18],rows:rec.map(([z,a])=>[zl(z),(zBy(z)||{}).tel||"",nf(a.c),pct(a.c),nf(a.t)]).concat([["Total","",nf(cl),cl?"100 %":"",nf(tr)]])},
    {titre:"Détail des mouvements ("+rows.length+")",head:["Date","Zone","Mouvement","Sacs","Note"],w:[0.13,0.25,0.22,0.1,0.3],rows:rows.map(x=>[fmt(x.date).replace(/&#39;/g,"’"),zl(x.zone),x.kind==="collecte"?"Collecte ("+(MD[x.mode]||x.mode)+")":"Traitement",nf(x.n),x.note||""])}];
  return {titre:"Rapport de collecte des reçus",ref:"RCR-"+(R.mode==="date"||R.mode==="last"?(rows[0]?String(rows[0].date).replace(/-/g,""):"0"):R.annee+(R.mode==="mois"?"-"+String(R.m).padStart(2,"0"):R.mode==="trim"?"-T"+R.trim:R.mode==="sem"?"-S"+R.sem:""))+(R.zone?"-"+(zBy(R.zone)||{}).num:""),
    meta:[["Période",lab],["Zone",zlab],["Service","Service Archivage – NITA SA"],["Établi par",P.name||""],["Date d’établissement",fmt(today()).replace(/&#39;/g,"’")]],sections:sec,n:rows.length,lab,cl,tr,att}}
function vRap(){const R=RCU.R;if(!R.init){R.init=1;R.base="saisie";R.mode="mois";R.annee=Y;R.m=M0}if(!R.date){const d=RCU.sacs.filter(x=>x.kind==="collecte").map(x=>x.date).sort().pop();R.date=d||today()}
  const modes=R.k==="cartons"?[["mois","Mensuel"],["trim","Trimestriel"],["sem","Semestriel"],["an","Annuel"]].concat(R.base==="saisie"?[]:[["tout","Toutes les années"]]):[["last","Dernière collecte"],["date","Date de collecte"],["mois","Mensuel"],["trim","Trimestriel"],["sem","Semestriel"],["an","Annuel"]];
  if(!modes.some(m=>m[0]===R.mode))R.mode=modes[0][0];const r=rMake();
  const ys=R.k==="cartons"?(R.base==="saisie"?[...new Set(RCU.cartons.map(c=>+String(c.saisie||"").slice(0,4)).filter(Boolean).concat([Y]))].sort((a,b)=>b-a):years()):[...new Set(RCU.sacs.map(x=>+String(x.date).slice(0,4)).concat([Y]))].sort((a,b)=>b-a);
  const per=R.mode==="date"?fld("Date de collecte",sel("r_date",[...new Set(RCU.sacs.filter(x=>x.kind==="collecte").map(x=>x.date))].sort().reverse().map(d=>[d,fmt(d).replace(/&#39;/g,"’")]),R.date)):R.mode==="last"||R.mode==="tout"?"":fld("Année",sel("r_annee",ys,R.annee))+(R.mode==="mois"?fld("Mois",sel("r_m",ML.map((m,i)=>[i+1,m]),R.m)):R.mode==="trim"?fld("Trimestre",sel("r_trim",[[1,"1er trimestre"],[2,"2e trimestre"],[3,"3e trimestre"],[4,"4e trimestre"]],R.trim)):R.mode==="sem"?fld("Semestre",sel("r_sem",[[1,"1er semestre"],[2,"2e semestre"]],R.sem)):"");
  const s1=r.sections[1];
  return `<div class="card"><div class="row seg" role="group" aria-label="Type de rapport"><button class="${R.k==="cartons"?"pri":""}" aria-pressed="${R.k==="cartons"}" data-rc="rk" data-v="cartons">Archivage des reçus (cartons)</button><button class="${R.k==="sacs"?"pri":""}" aria-pressed="${R.k==="sacs"}" data-rc="rk" data-v="sacs">Collecte des sacs</button></div>
  <div class="rcg">${R.k==="cartons"?fld("Critère",sel("r_base",[["saisie","Traitement (date d’enregistrement des cartons)"],["recus","Période des reçus (mois et année des reçus)"]],R.base),1):""}${fld("Période",sel("r_mode",modes,R.mode))}${per}${fld("Zone",zsel("r_zone",R.zone,"Toutes les zones",false),1)}</div>
  <div class="acts"><button class="pri" data-rc="rpdf"${r.n?"":" disabled"}>PDF avec code d’authenticité</button><button data-rc="rxls"${r.n?"":" disabled"}>Excel</button></div></div>
  <div class="card"><h3 class="rch">${esc(r.titre)} · ${esc(r.lab)} · ${esc(rData().zl)}</h3>
  ${R.k==="cartons"?`<div class="kpis">${kpi(r.n,"cartons")}${kpi(r.n*LPC,"lots")}${kpi(r.n*LPC*RPL,"reçus estimés")}${kpi(new Set(rData().rows.map(c=>c.zone)).size,"zone(s)")}</div>`:`<div class="kpis">${kpi(r.cl,"sacs collectés")}${kpi(r.tr,"sacs traités")}${kpi(r.att,"en attente au magasin")}${kpi(new Set(rData().rows.filter(x=>x.kind==="collecte").map(x=>x.zone)).size,"point(s) de collecte")}</div>`}
  ${r.n?`<div class="rcsc"><table class="rctb"><thead><tr>${s1.head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${s1.rows.map((l,i)=>`<tr${i===s1.rows.length-1?' class="rctot"':""}>${l.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:'<div class="mu">Aucune donnée pour cette sélection.</div>'}</div>`}
async function rPdf(){const r=rMake();if(!r.n)return toast("Aucune donnée pour cette sélection.");
  try{const blob=await pdfAuth(repOpts(r,["Établi par","Le Chef du Service Archivage"]),"Rapport des reçus");jr("Reçus : rapport PDF",r.titre+" · "+r.lab);
    pdfDialog(r.titre,r.ref.replace(/[^\w-]+/g,"_")+".pdf",blob,r.titre+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver ci-joint le document « ${r.titre} » (${r.lab}, réf. ${r.ref}).\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`)}catch(e){fail(e)}}
async function xls(nom,aoa){if(!await libX())return toast("La bibliothèque Excel n’a pas pu se charger. Rechargez la page.");let dl=null;try{dl=await PF.use("downloads")}catch(e){}
  if(!dl)return toast("Le téléchargement n’est pas disponible dans cette vue.");const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),"Reçus");
  try{await dl.save({filename:nom,data:XLSX.write(wb,{bookType:"xlsx",type:"array"})})}catch(e){if(!e||e.code!=="declined")toast("Export impossible.")}}
function rXls(){const r=rMake(),aoa=[["NITA SA – Service Archivage"],[r.titre],["Réf. "+r.ref],...r.meta,[]];r.sections.forEach(s=>{aoa.push([s.titre]);if(s.text)aoa.push([s.text]);if(s.head)aoa.push(s.head,...s.rows);aoa.push([])});
  if(RCU.R.k==="cartons"&&r.n>600){const{rows}=rData();aoa.push(["Détail des cartons ("+rows.length+")"],["Zone","Année","Mois","Type de reçu","N° carton","Emplacement"],...rows.map(c=>[zl(c.zone),c.annee,ML[c.m-1],c.type,c.lot,c.empl||""]))}
  xls(r.ref+".xlsx",aoa)}
function cXls(){const r=sortC(filt());xls("cartons-recus-"+today()+".xlsx",[["Zone","Année","Mois","Type de reçu","N° carton","Emplacement","Lots","Reçus estimés","Fin de conservation (RC1)"],...r.map(c=>[zl(c.zone),c.annee,ML[c.m-1],c.type,c.lot,c.empl||"",LPC,LPC*RPL,c.annee+DUA])])}
/* ---------- vue principale ---------- */
window.recusView=function(){start();return `<div class="rcx">${recusCorps()}</div>`};
function recusCorps(){
  if(!ready())return seg()+'<div class="kpis"><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div></div><div class="sk" style="height:180px"></div>';
  return seg()+(RCU.v==="reg"?vReg():RCU.v==="col"?vCol():RCU.v==="zon"?vZon():RCU.v==="rap"?vRap():vAcc())}
window.RECUS=RCU;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-rc]");if(!b||b.disabled||tab!=="recus")return;e.preventDefault();const a=b.dataset.rc,v=b.dataset.v;
  const W=["cnew","cedit","cdel","csave","colsave","trtsave","sdel","znew","zedit","zsave","zdel","cmode","gedit","gdel","cesave"];if(W.includes(a)&&!ar())return toast("Consultation en lecture seule.");
  switch(a){
    case"v":RCU.v=v;RCU.add=false;RCU.edit=null;RCU.ZE=null;RCU.ZN=false;if(RCU.CE){RCU.CE=null;RCU.CF.Q={}}render();window.scrollTo(0,0);break;
    case"cnew":RCU.add=true;RCU.edit=null;render();break;
    case"cedit":{const c=RCU.cartons.find(x=>x.id===v);if(!c)return;RCU.edit=v;RCU.add=false;Object.assign(RCU.D,{annee:c.annee,m:c.m,zone:c.zone,type:c.type,empl:c.empl||""});render();window.scrollTo(0,0);break}
    case"ccancel":RCU.add=false;RCU.edit=null;render();break;
    case"csave":cSave();break;case"cdel":cDel(v);break;case"cexp":cXls();break;
    case"freset":RCU.F={a:"",m:"",z:"",t:"",q:""};RCU.shown=60;render();break;
    case"more":RCU.shown+=120;{const l=$("#rc_list");if(l)l.innerHTML=rowsC()}break;
    case"cmode":RCU.CF.mode=v;render();break;case"colsave":colSave();break;case"trtsave":trtSave();break;case"sdel":sDel(v);break;case"hmore":RCU.hs+=60;render();break;
    case"gdet":RCU.OP[v]=!RCU.OP[v];render();break;case"gedit":ceStart(v);break;case"gdel":gDel(v);break;case"cesave":ceSave();break;case"cecancel":RCU.CE=null;RCU.CF.Q={};render();break;
    case"znew":RCU.ZN=true;RCU.ZE=null;render();break;case"zedit":RCU.ZE=v;RCU.ZN=false;render();window.scrollTo(0,0);break;case"zcancel":RCU.ZE=null;RCU.ZN=false;render();break;
    case"zsave":zSave(v||null);break;case"zdel":zDel(v);break;case"fiche":fiche();break;
    case"rk":RCU.R.k=v;RCU.R.mode=v==="cartons"?"mois":"last";RCU.R.base="saisie";RCU.R.annee=Y;RCU.R.m=M0;render();break;case"rpdf":rPdf();break;case"rxls":rXls();break;
  }});
const setF=(f,val)=>{const D=RCU.D,CF=RCU.CF,R=RCU.R,F=RCU.F;
  if(f.startsWith("d_")){const k=f.slice(2);D[k]=k==="annee"||k==="m"||k==="qty"||k==="sacs"?+val:val;const l=$("#rc_lot");if(l)l.value=nextLot(D);if(k==="zone"){const a=$("#rc_satt");if(a)a.textContent=satt(val)}return false}
  if(f==="q"){F.q=val;RCU.shown=60;const l=$("#rc_list");if(l)l.innerHTML=rowsC();return false}
  if(f.startsWith("f_")){F[f.slice(2)]=val;RCU.shown=60;return true}
  if(f.startsWith("cf_")){const k=f.slice(3);CF[k]=val;return k==="tz"}
  if(f.startsWith("r_")){const k=f.slice(2);R[k]=k==="zone"||k==="mode"||k==="date"||k==="base"?val:+val;return true}
  return false};
const onF=e=>{const t=e.target;if(tab!=="recus"||!t)return;
  if(t.dataset&&t.dataset.rcq!==undefined){RCU.CF.Q[t.dataset.rcq]=t.value;const q=$("#rc_qt"),g=RCU.CE&&groupes().find(x=>x.k===RCU.CE),L=g?ceZones(g):zNiamey();if(q)q.textContent=nf(L.reduce((a,z)=>a+(Math.floor(+RCU.CF.Q[z.id])||0),0));return}
  const f=t.dataset&&t.dataset.rcf;if(!f)return;if(e.type==="input"&&t.tagName==="SELECT")return;if(setF(f,t.value))render()};
document.addEventListener("input",onF);document.addEventListener("change",e=>{const t=e.target;if(t&&t.tagName==="SELECT"&&t.dataset&&t.dataset.rcf)onF(e)});
})();
