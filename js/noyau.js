/* Archives – inventaire et suivi · © 2026 NITA SA – Service Archivage. Tous droits réservés.
   Noyau : configuration, connexion Supabase, plateforme commune, outils, inventaire – fichier issu du découpage de index.html (4.93). Ne pas modifier sans relancer tests/csp.js. */
/* ---- ancien script intégré n°5 ---- */
try{window.SB_CONFIG={url:"https://yyuvzfibbpexundcxsrb.supabase.co",key:"sb_publishable_XcqSdZAAmZ5Xc0tAAgWJAg_oikbFALx"};
}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°6 ---- */
try{
/* ===== Connexion Supabase : remplace les services de la plateforme Claude =====
   Fournit window.PLATFORM = {db, user, downloads, assets, sample} utilisé par le reste de l'application.
   Seules la clé PUBLIQUE (publishable) et l'adresse du projet sont ici : elles ne donnent aucun droit par elles-mêmes,
   tout est contrôlé côté serveur (RLS). Ne mettez JAMAIS la clé « service_role » dans cette page. */
(function(){
  /* Protection contre l'intégration dans un autre site (clics piégés) : GitHub Pages ne permet pas l'en-tête frame-ancestors */
  if(window.self!==window.top){document.documentElement.style.display="none";return}
  const CFG=window.SB_CONFIG||{};
  window.PLATFORM_SB=true;
  const ROLE_FN={admin:"Administrateur",archiviste:"Archiviste",responsable:"Responsable de service",demandeur:"Demandeur",lecteur:"Lecteur",observateur:"Observateur"};
  const FN_ROLE=Object.fromEntries(Object.entries(ROLE_FN).map(([k,v])=>[v,k]));
  const WRITERS=["admin","archiviste","responsable","demandeur"];
  const IDLE_MS=30*60*1000,WARN_MS=30*1000,IDLE_KEY="nitaLastActivity";
  let sb=null,ME=null,DB=null,readyRes,readyP=new Promise(r=>readyRes=r);
  const $$=s=>document.querySelector(s);
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const newId=()=>{const a=new Uint8Array(15);crypto.getRandomValues(a);return Array.from(a,b=>"abcdefghijklmnopqrstuvwxyz0123456789"[b%36]).join("")};
  const mkErr=e=>{const m=(e&&e.message)||"Erreur";const x=new Error(/row-level security|permission denied|droit insuffisant/i.test(m)||(e&&e.code==="42501")?"Droit insuffisant pour cette action.":m);x.code=(e&&(e.code==="42501"||/row-level security|permission denied/i.test(m)))?"not_granted":(e&&e.code)||"erreur";return x};
  const fr=m=>/banned/i.test(m)?"Votre demande d’accès est en attente de validation par le Service Archivage (ou votre compte est suspendu). Vous recevrez un e-mail dès qu’elle sera traitée.":/Invalid login credentials/i.test(m)?"E-mail ou mot de passe incorrect.":/rate limit|too many/i.test(m)?"Trop de tentatives : patientez quelques minutes.":/Email not confirmed/i.test(m)?"Compte non confirmé : contactez l'administrateur.":/network|fetch/i.test(m)?"Connexion au serveur impossible : vérifiez votre accès internet.":m;

  /* Face ID / empreinte (passkey, vérifiée par le serveur) */
  const PK_OK=()=>!!(window.PublicKeyCredential&&navigator.credentials&&window.isSecureContext);
  const pkErr=e=>{const c=(e&&(e.code||e.error_code))||"",m=(e&&e.message)||String(e||"");
    if(/passkey_disabled/i.test(c+m))return "La connexion par Face ID / empreinte n’est pas encore activée par l’administrateur.";
    if(/NotAllowed|abort|cancel|ERROR_CEREMONY_ABORTED|timed out/i.test(c+m+(e&&e.name||"")))return "Vérification annulée ou expirée. Réessayez.";
    if(/credential_not_found/i.test(c+m))return "Aucune empreinte / Face ID enregistrée pour ce compte sur cet appareil. Connectez-vous avec le mot de passe puis activez-la dans « Mon compte ».";
    if(/credential_exists/i.test(c+m))return "Cet appareil est déjà enregistré pour votre compte.";
    if(/not support/i.test(m))return "Ce navigateur ne permet pas Face ID / empreinte.";
    return fr(m)};
  window.SBPK={ok:PK_OK,err:pkErr};

  /* Mots de passe connus des pirates (NIST SP 800-63B-4 : liste de refus obligatoire).
     Méthode « k-anonymat » : seuls les 5 premiers caractères de l'empreinte SHA-1 sont envoyés, jamais le mot de passe.
     Renvoie le nombre de fuites connues (0 = inconnu des fuites), ou -1 si le service ne répond pas. */
  async function pwned(pw){
    try{
      const h=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1",new TextEncoder().encode(String(pw)))),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase();
      const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),6000);
      const r=await fetch("https://api.pwnedpasswords.com/range/"+h.slice(0,5),{headers:{"Add-Padding":"true"},credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",signal:ctl.signal}).finally(()=>clearTimeout(t));
      if(!r.ok)return -1;
      const suf=h.slice(5);for(const l of (await r.text()).split("\n")){const i=l.indexOf(":");if(i>0&&l.slice(0,i).trim()===suf)return +l.slice(i+1)||0}
      return 0;
    }catch(e){return -1}
  }
  const PWNED_MSG=n=>"Ce mot de passe figure dans des fuites de données publiées sur internet"+(n>1?" ("+n.toLocaleString("fr-FR")+" fois)":"")+" : les pirates l’essaient en premier. Choisissez-en un autre.";
  window.SBPWNED={check:pwned,msg:PWNED_MSG};

  /* Double vérification (code à 6 chiffres d'une application d'authentification), obligatoire pour les administrateurs.
     Le serveur l'impose aussi : un administrateur qui l'a activée n'a aucun droit sans le code (fonction mon_role). */
  const MFA={
    async factors(){try{const {data,error}=await sb.auth.mfa.listFactors();if(error)return [];return (data&&data.totp||[]).filter(f=>f.status==="verified")}catch(e){return []}},
    async level(){try{const {data}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();return (data&&data.currentLevel)||"aal1"}catch(e){return "aal1"}},
    async needed(){return (await MFA.factors()).length>0},
    async verify(code,connus){
      code=String(code||"").replace(/\D/g,"");if(code.length!==6)throw new Error("Le code comporte 6 chiffres.");
      const fs=connus&&connus.length?connus:await MFA.factors();   // 5.34 : facteurs déjà connus → une requête de moinsif(!fs.length)throw new Error("Aucune application d’authentification n’est configurée sur ce compte.");
      let last=null;for(const f of fs){const {error}=await sb.auth.mfa.challengeAndVerify({factorId:f.id,code});if(!error)return true;last=error}
      const m=(last&&last.message)||"";throw new Error(/invalid|expired|incorrect/i.test(m)?"Code incorrect ou expiré : saisissez le code affiché en ce moment dans l’application.":/rate|too many/i.test(m)?"Trop d’essais : patientez quelques minutes.":fr(m||"Vérification impossible"));
    }
  };
  window.SBMFA=MFA;
  const codeInput=id=>`<input id="${id}" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="7" placeholder="123456" style="font-size:24px;letter-spacing:.3em;text-align:center">`;
  const AIDE_PERTE="Téléphone perdu ou changé ? Le propriétaire du projet Supabase peut retirer le code : Authentication → Users → votre compte → supprimer le facteur « TOTP ». Vous en activerez alors un nouveau à la connexion suivante.";
  function mfaChallengeView(connus){
    return new Promise(res=>{
      const o=overlay(`<p style="margin:0 0 8px"><b>Double vérification</b> : ouvrez votre application d’authentification (Google Authenticator, Microsoft Authenticator…) et saisissez le code « Archives NITA ».</p><label for="sb_code">Code à 6 chiffres</label>${codeInput("sb_code")}<div id="sb_msg" class="mu" style="color:var(--er,#b3261e);min-height:20px;margin:8px 0"></div><div class="acts"><button class="pri" id="sb_cok">Valider</button><button id="sb_cout">Se déconnecter</button></div><p class="mu" style="font-size:12.5px;margin:12px 0 0">${esc(AIDE_PERTE)}</p>`);
      const m=o.querySelector("#sb_msg"),b=o.querySelector("#sb_cok"),inp=o.querySelector("#sb_code");
      let enCours=false;   // 5.34 : un seul envoi à la fois (code rempli automatiquement + touche Entrée = 2 vérifications en parallèle)
      const go=async()=>{if(enCours)return;enCours=true;b.disabled=true;m.style.color="var(--mu,#5f6580)";m.textContent="Vérification…";
        try{await MFA.verify(inp.value,connus);res()}catch(e){b.disabled=false;m.style.color="var(--er,#b3261e)";m.textContent=e.message;inp.select()}finally{enCours=false}};
      b.onclick=go;inp.addEventListener("keydown",e=>{if(e.key==="Enter")go()});inp.addEventListener("input",()=>{if(inp.value.replace(/\D/g,"").length===6)go()});
      o.querySelector("#sb_cout").onclick=()=>fastOut("local");
      setTimeout(()=>inp.focus(),50);
    });
  }
  function qrSrc(q){q=String(q||"");if(/^data:/.test(q)){if(/;base64,/.test(q))return q;const i=q.indexOf(",");let svg=q.slice(i+1);try{svg=decodeURIComponent(svg)}catch(e){}return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)}return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(q)}
  function mfaEnrollView(){
    return new Promise(res=>{
      const o=overlay(`<p style="margin:0 0 6px"><b>Double vérification obligatoire pour les administrateurs.</b> Elle protège l’application même si votre mot de passe est découvert. À faire une seule fois (2 minutes).</p><div id="sb_mfa" class="mu">Préparation…</div>`);
      const box=o.querySelector("#sb_mfa");
      const start=async()=>{
        try{
          const {data:l}=await sb.auth.mfa.listFactors();for(const f of ((l&&l.all)||[]).filter(f=>f.factor_type==="totp"&&f.status!=="verified")){try{await sb.auth.mfa.unenroll({factorId:f.id})}catch(e){}}
          const {data,error}=await sb.auth.mfa.enroll({factorType:"totp",issuer:"Archives NITA",friendlyName:"Téléphone "+new Date().toLocaleDateString("fr-FR")+" "+Math.random().toString(36).slice(2,6)});
          if(error)throw error;
          box.innerHTML=`<ol style="padding-left:20px;margin:6px 0 10px;line-height:1.5"><li>Installez sur votre téléphone une application d’authentification : <b>Google Authenticator</b> ou <b>Microsoft Authenticator</b> (gratuites).</li><li>Dans l’application, touchez <b>+</b> puis <b>Scanner un code QR</b> et visez ce code :</li></ol>
            <div style="text-align:center;margin:6px 0"><img alt="Code QR à scanner" src="${esc(qrSrc(data.totp.qr_code))}" style="width:200px;height:200px;background:#fff;border-radius:12px;padding:8px"></div>
            <details style="margin:4px 0 10px"><summary>Impossible de scanner ? Saisir la clé à la main</summary><code style="display:block;word-break:break-all;user-select:all;padding:8px;background:var(--as,#eef);border-radius:8px;margin-top:6px">${esc(data.totp.secret)}</code></details>
            <p style="margin:0 0 6px"><b>Conseil de secours :</b> scannez aussi ce même code avec un deuxième téléphone ou une tablette. Si vous perdez le premier, le second donnera les mêmes codes.</p>
            <label for="sb_code">3. Saisissez le code à 6 chiffres affiché par l’application</label>${codeInput("sb_code")}
            <div id="sb_msg" class="mu" style="color:var(--er,#b3261e);min-height:20px;margin:8px 0"></div><div class="acts"><button class="pri" id="sb_cok">Activer</button><button id="sb_cout">Se déconnecter</button></div>`;
          const m=box.querySelector("#sb_msg"),b=box.querySelector("#sb_cok"),inp=box.querySelector("#sb_code");
          const go=async()=>{const code=inp.value.replace(/\D/g,"");if(code.length!==6){m.textContent="Le code comporte 6 chiffres.";return}
            b.disabled=true;m.style.color="var(--mu,#5f6580)";m.textContent="Vérification…";
            const {error:e2}=await sb.auth.mfa.challengeAndVerify({factorId:data.id,code});
            if(e2){b.disabled=false;m.style.color="var(--er,#b3261e)";m.textContent=/invalid|expired/i.test(e2.message||"")?"Code incorrect : vérifiez l’heure du téléphone (réglage automatique) et saisissez le code affiché maintenant.":fr(e2.message);inp.select();return}
            try{await sb.from("documents").insert({collection:"journal",id:newId(),data:{t:new Date().toISOString(),par:ME.id,nom:ME.name||"",act:"Double vérification activée",label:"Compte "+(ME.email||"")}})}catch(x){}
            res()};
          b.onclick=go;inp.addEventListener("keydown",e=>{if(e.key==="Enter")go()});
          box.querySelector("#sb_cout").onclick=()=>fastOut("local");
          setTimeout(()=>inp.focus(),50);
        }catch(e){box.innerHTML=`<p style="color:var(--er,#b3261e)">Activation impossible : ${esc(fr((e&&e.message)||String(e)))}</p><div class="acts"><button class="pri" id="sb_retry">Réessayer</button><button id="sb_cout">Se déconnecter</button></div>`;
          box.querySelector("#sb_retry").onclick=start;box.querySelector("#sb_cout").onclick=()=>fastOut("local")}
      };
      start();
    });
  }
  /* Renvoie true si une vérification a eu lieu (les données préchargées avec l'ancienne session sont alors à recharger) */
  async function mfaGate(){
    if(!ME||!["admin","archiviste"].includes(ME.role))return false;
    if(await MFA.level()==="aal2")return false;
    const fs=await MFA.factors();if(fs.length)await mfaChallengeView(fs);else await mfaEnrollView();
    return true;
  }

  /* ---------- Écran de connexion ---------- */
  function overlay(html){
    let o=$$("#sbauth");
    if(!o){o=document.createElement("div");o.id="sbauth";o.style.cssText="position:fixed;inset:0;z-index:100;background:var(--bg,#f3f4f9);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";document.body.appendChild(o)}
    const kept={};o.querySelectorAll("input[id]").forEach(i=>{if(i.value)kept[i.id]=i.value});const fid=document.activeElement&&o.contains(document.activeElement)?document.activeElement.id:"";
    o.innerHTML=`<div style="width:min(420px,100%);background:var(--cd,#fff);color:var(--tx,#1b1f33);border-radius:18px;box-shadow:0 10px 40px rgba(20,25,60,.18);padding:24px;border-top:5px solid var(--or,#E8561A)">${(()=>{const i=document.querySelector(".hd img");return i&&i.src?`<img class="sblogo" alt="" src="${i.src}">`:""})()}<h1 style="margin:0 0 4px;font-size:22px">Archives – NITA SA</h1><div class="mu" style="margin-bottom:14px">Service Archivage · accès réservé</div>${html}</div>`;
    for(const k in kept){const i=o.querySelector("#"+CSS.escape(k));if(i&&!i.value)i.value=kept[k]}if(fid){const f=o.querySelector("#"+CSS.escape(fid));if(f)try{f.focus()}catch(e){}}
    addEye(o);
    return o;
  }
  function addEye(root){return window.addEye&&window.addEye(root)}
  const hideOverlay=()=>{const o=$$("#sbauth");if(o)o.remove()};
  /* Déconnexion rapide : l'écran de connexion s'affiche tout de suite, la fermeture de session côté serveur se fait en parallèle (1,5 s au plus) */
  let sortie=false;
  async function fastOut(scope){
    if(sortie)return;sortie=true;
    try{overlay(`<p class="mu" style="margin:0 0 10px">Déconnexion…</p><label for="sb_em">Adresse e-mail</label><input id="sb_em" type="email" autocomplete="username" inputmode="email"><label for="sb_pw">Mot de passe</label><input id="sb_pw" type="password" autocomplete="current-password"><div class="acts" style="margin-top:12px"><button class="pri" disabled>Se connecter</button></div>`)}catch(e){}
    const att=ms=>new Promise(r=>setTimeout(r,ms));
    await Promise.race([sb?sb.auth.signOut({scope:scope||"local"}).catch(()=>{}):0,att(1500)]);
    try{const k=(sb&&sb.auth&&sb.auth.storageKey)||"sb-yyuvzfibbpexundcxsrb-auth-token";localStorage.removeItem(k);localStorage.removeItem(IDLE_KEY)}catch(e){}
    if(window.localWipe)try{await Promise.race([window.localWipe(),att(800)])}catch(e){}
    location.reload();
  }
  window.fastOut=fastOut;
  /* 5.11 : écran « Vérifier un document » (QR code des documents imprimés) ; accessible sans compte */
  function verifView(code0){
    return new Promise(res=>{
      const o=overlay(`<h2 style="margin:4px 0 6px;color:var(--pr,#2B3A8C)">Vérifier un document</h2><p class="mu" style="margin:0 0 10px">Contrôle de l’authenticité d’un document imprimé ou d’un PDF émis par le Service Archivage de NITA SA.</p>
        <label for="vf_code">Code d’authenticité</label><input id="vf_code" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX" value="${esc2(code0)}">
        <label for="vf_pdf">Comparer avec le fichier PDF (facultatif)</label><input id="vf_pdf" type="file" accept="application/pdf,.pdf">
        <div class="acts"><button class="pri" id="vf_go">Vérifier</button></div><div id="vf_res" aria-live="polite" style="margin-top:8px"></div>
        <div class="acts"><button id="vf_app">Continuer vers l’application</button></div>`);
      const R=o.querySelector("#vf_res"),fin=()=>{try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}const x=$$("#sbauth");if(x)x.remove();res()};
      const go=async()=>{const c=(o.querySelector("#vf_code").value||"").trim(),fi=(o.querySelector("#vf_pdf").files||[])[0];if(!c){R.innerHTML='<div class="mu">Saisissez le code imprimé sous le QR code.</div>';return}
        R.innerHTML='<div class="mu">Vérification…</div>';let sha=null;
        try{if(fi)sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await fi.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("");
          const {data:d,error}=await sb.rpc("verifier_document",{p_code:c,p_sha256:sha});if(error)throw error;
          if(d&&d.erreur){R.innerHTML=`<div class="em-note">${esc2(d.erreur)}</div>`;return}
          if(!d||!d.trouve){R.innerHTML='<div style="border-left:4px solid #b3261e;padding:8px 10px;background:rgba(179,38,30,.08)"><b style="color:#b3261e">✗ Code inconnu</b><div class="mu">Aucun document n’a été émis avec ce code. Vérifiez la saisie ; si le code est correct, le document n’est pas authentique.</div></div>';return}
          const ok=!d.revoque&&d.fichier_identique!==false,col=ok?"#1e7a3c":"#b3261e",kv=Object.entries(d.resume||{}).map(([k,v])=>`<div><span class="mu">${esc2(k)} :</span> ${esc2(v)}</div>`).join("");
          R.innerHTML=`<div style="border-left:4px solid ${col};padding:8px 10px;background:${ok?"rgba(30,122,60,.08)":"rgba(179,38,30,.08)"}"><b style="color:${col}">${d.revoque?"✗ Document annulé":d.fichier_identique===false?"✗ Le fichier ne correspond pas":"✓ Document authentique"}</b>
            ${d.revoque?`<div>Annulé le ${esc2(d.revoque_le||"")}${d.revoque_motif?" : "+esc2(d.revoque_motif):""}.</div>`:""}
            ${d.fichier_identique===true?"<div>Le fichier PDF fourni est identique, à l’octet près, à celui émis.</div>":d.fichier_identique===false?"<div>Le fichier PDF fourni a été modifié ou n’est pas celui émis avec ce code.</div>":""}
            <div style="margin-top:6px"><b>${esc2(d.titre)}</b>${d.ref?" · "+esc2(d.ref):""}</div><div class="mu">${esc2(d.type)} · émis le ${esc2(d.emis_le)} par ${esc2(d.emis_par)}${d.pages?" · "+d.pages+accNb(d.pages," page(s)"):""}</div>${kv?`<div style="margin-top:6px;font-size:13px">${kv}</div>`:""}
            <div class="mu" style="margin-top:6px;font-size:12px">Comparez ces informations avec le document en votre possession. Code ${esc2(d.code)}.</div></div>`}
        catch(e){R.innerHTML=`<div class="em-note">Vérification impossible pour le moment : ${esc2((e&&e.message)||String(e))}</div>`}};
      o.querySelector("#vf_go").onclick=go;o.querySelector("#vf_app").onclick=fin;o.querySelector("#vf_code").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
      if(code0)go();
    });
  }
  function loginView(msg){
    return new Promise(res=>{
      const o=overlay(`<label for="sb_em">Adresse e-mail</label><input id="sb_em" type="email" autocomplete="username" inputmode="email"><label for="sb_pw">Mot de passe</label><input id="sb_pw" type="password" autocomplete="current-password"><div id="sb_msg" class="mu" style="color:var(--er,#b3261e);min-height:20px;margin:8px 0">${esc(msg||"")}</div><div class="acts"><button class="pri" id="sb_go">Se connecter</button></div>${PK_OK()?`<div class="pkor"><span>ou</span></div><button id="sb_pk" class="pkb" type="button"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M12 11v3m-4.5-5.5A6 6 0 0 1 18 12c0 2.5-.4 4.6-1.2 6.4M6 12a6 6 0 0 0 .2 1.6M9 12a3 3 0 0 1 6 0c0 3-.6 5.6-1.8 7.8M9 14.8c-.2 1.9-.8 3.6-1.8 5M4.8 7.8A9 9 0 0 1 21 12"/></svg> Face ID / empreinte</button>`:""}<p style="margin:14px 0 0"><a href="#" id="sb_forgot" style="color:var(--ac,#25348A)">Mot de passe oublié ?</a></p>${typeof appInstallee==="function"&&appInstallee()?"":`<p style="margin:10px 0 0"><a href="#" id="sb_inst" class="sbinst"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:6px"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 18h.01M12 7v6m-2.5-2.5L12 13l2.5-2.5"/></svg>Télécharger l’application</a></p>`}<p style="margin:10px 0 0;padding-top:10px;border-top:1px solid var(--bd,#e3e6f0)">Pas encore de compte ? <a href="#" id="sb_insc" style="color:var(--ac,#25348A);font-weight:600">Demander un accès</a></p>`);
      const msgEl=o.querySelector("#sb_msg");
      try{const v=document.createElement("div");v.style.cssText="text-align:center;margin-top:14px;font-size:13px";v.innerHTML='<a href="./?verifier=" style="color:var(--mu,#5b6178)">Vérifier l’authenticité d’un document</a>';(o.firstElementChild||o).appendChild(v)}catch(x){}
      try{sb.rpc("maintenance_etat").then(({data:e})=>{if(!e||!e.actif)return;const d=document.createElement("div");d.className="em-note";d.style.margin="0 0 12px";d.innerHTML="<b>Maintenance en cours</b>"+(e.fin?" jusqu’à "+esc2(maintFin(e)):"")+" : seuls les administrateurs peuvent se connecter."+(e.message?"<br>"+esc2(e.message):"");const f=o.querySelector('label[for="sb_em"]');if(f)f.parentNode.insertBefore(d,f)},()=>{})}catch(x){}
      const go=async()=>{
        const email=o.querySelector("#sb_em").value.trim(),password=o.querySelector("#sb_pw").value;
        if(!email||!password){msgEl.textContent="Saisissez votre e-mail et votre mot de passe.";return}
        let bq=0;try{bq=+localStorage.getItem("arch_bloque")||0}catch(e){}
        if(bq>Date.now()){msgEl.style.color="var(--er,#b3261e)";msgEl.textContent="Compte bloqué après 5 erreurs : patientez "+Math.ceil((bq-Date.now())/60000)+" minute(s), ou touchez « Mot de passe oublié » pour choisir un nouveau mot de passe.";return}
        let F={n:0,t:0};try{F=JSON.parse(sessionStorage.getItem("arch_echecs")||'{"n":0,"t":0}')}catch(e){}const wait=F.n>=3?Math.min(60,5*2**(F.n-3))*1000-(Date.now()-F.t):0;
        if(wait>0){msgEl.style.color="var(--er,#b3261e)";msgEl.textContent="Trop d’essais incorrects : patientez "+Math.ceil(wait/1000)+" s avant de réessayer.";return}
        const b=o.querySelector("#sb_go");b.disabled=true;msgEl.textContent="Connexion…";msgEl.style.color="var(--mu,#5f6580)";
        const {error}=await sb.auth.signInWithPassword({email,password});
        if(error){F.n++;F.t=Date.now();try{sessionStorage.setItem("arch_echecs",JSON.stringify(F))}catch(e){}b.disabled=false;msgEl.style.color="var(--er,#b3261e)";
          let suite=fr(error.message)+(F.n>=3?" Par sécurité, chaque nouvel essai demandera un délai.":"");
          if(/Invalid login credentials/i.test(error.message||"")){try{const {data:bl}=await sb.rpc("connexion_echec",{p_email:email});
            if(bl&&bl.bloque){const mn=bl.minutes||15;try{localStorage.setItem("arch_bloque",String(Date.now()+mn*60000))}catch(e){}
              suite=bl.adresse?"Trop d’essais incorrects depuis cette connexion internet : patientez "+mn+" minute"+(mn>1?"s":"")+". Les administrateurs ont été prévenus."
                :"Trop d’erreurs : ce compte est bloqué pendant "+mn+" minute"+(mn>1?"s":"")+" sur cette connexion. Les administrateurs ont été prévenus. Patientez, ou touchez « Mot de passe oublié » pour choisir un nouveau mot de passe.";}
            else if(bl&&typeof bl.reste==="number")suite=fr(error.message)+" Il reste "+bl.reste+" essai"+(bl.reste>1?"s":"")+" avant le blocage du compte (15 minutes).";
          }catch(e){}}
          msgEl.textContent=suite;return}
        try{sessionStorage.removeItem("arch_echecs");localStorage.removeItem("arch_bloque")}catch(e){}
        try{sb.rpc("connexion_reussie").then(()=>{},()=>{})}catch(e){}
        res();
      };
      o.querySelector("#sb_go").onclick=go;
      const pk=o.querySelector("#sb_pk");if(pk)pk.onclick=async()=>{pk.disabled=true;msgEl.style.color="var(--mu,#5f6580)";msgEl.textContent="Vérification Face ID / empreinte…";
        try{const {error}=await sb.auth.signInWithPasskey();if(error)throw error;try{sessionStorage.removeItem("arch_echecs");localStorage.removeItem("arch_bloque")}catch(e){}res()}
        catch(e){pk.disabled=false;msgEl.style.color="var(--er,#b3261e)";msgEl.textContent=pkErr(e)}};
      o.querySelector("#sb_pw").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
      {const si=o.querySelector("#sb_inst");if(si)si.onclick=e=>{e.preventDefault();if(typeof instDirect==="function")instDirect();else if(typeof openInstall==="function")openInstall()}}
      o.querySelector("#sb_forgot").onclick=async e=>{e.preventDefault();const email=o.querySelector("#sb_em").value.trim();
        if(!email){msgEl.style.color="var(--er,#b3261e)";msgEl.textContent="Saisissez d'abord votre e-mail ci-dessus.";return}
        const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
        msgEl.style.color=error?"var(--er,#b3261e)":"var(--ok,#1b7a4a)";msgEl.textContent=error?fr(error.message):"Si ce compte existe, un e-mail de réinitialisation vient d'être envoyé."};
      o.querySelector("#sb_insc").onclick=e=>{e.preventDefault();inscView(o.querySelector("#sb_em").value.trim())};
      setTimeout(()=>o.querySelector("#sb_em").focus(),50);
    });
  }
  /* ---- Demande d'accès (sans compte) : envoyée aux administrateurs, qui créent le compte et choisissent le rôle ---- */
  async function inscView(email0){
    let o=document.getElementById("sbinsc");if(o)o.remove();
    o=document.createElement("div");o.id="sbinsc";o.setAttribute("role","dialog");o.setAttribute("aria-label","Demander un accès");
    o.style.cssText="position:fixed;inset:0;z-index:101;background:var(--bg,#f3f4f9);display:flex;justify-content:center;padding:16px;overflow:auto";
    const SITES=["Direction Niamey","Cellule Agadez","Cellule Dosso","Cellule Konni","Cellule Maradi","Cellule Tahoua","Cellule Tillabéry","Cellule Zinder"];
    const card="width:min(480px,100%);margin:auto;background:var(--cd,#fff);color:var(--tx,#1b1f33);border-radius:18px;box-shadow:0 10px 40px rgba(20,25,60,.18);padding:24px;border-top:5px solid var(--or,#E8561A);position:relative";
    o.innerHTML=`<form id="in_f" novalidate style="${card}"><h1 style="margin:0 0 4px;font-size:22px">Demander un accès</h1><div class="mu" style="margin-bottom:12px">Votre demande est envoyée aux administrateurs du Service Archivage. Choisissez dès maintenant votre mot de passe : vous pourrez vous connecter dès que votre demande sera acceptée. En cas de refus, le compte est supprimé.</div>
      <label for="in_nom">Nom</label><input id="in_nom" autocomplete="family-name" maxlength="60">
      <label for="in_pre">Prénom</label><input id="in_pre" autocomplete="given-name" maxlength="60">
      <label for="in_tel">Numéro de téléphone</label><input id="in_tel" type="tel" inputmode="tel" autocomplete="tel" maxlength="22" placeholder="+227 90 00 00 00">
      <label for="in_em">Adresse e-mail</label><input id="in_em" type="email" inputmode="email" autocomplete="email" maxlength="120">
      <label for="in_site">Direction Niamey ou cellule régionale</label><select id="in_site"><option value="">Choisir…</option>${SITES.map(x=>`<option>${x}</option>`).join("")}</select>
      <div id="in_suite"></div>
      <label for="in_pw">Mot de passe (il servira dès que votre demande sera acceptée)</label><input id="in_pw" type="password" autocomplete="new-password" maxlength="72">
      <div class="mu" id="in_pwf" style="font-size:13px;margin-top:4px">8 caractères minimum, avec une majuscule, une minuscule et un chiffre.</div>
      <label for="in_pw2">Confirmer le mot de passe</label><input id="in_pw2" type="password" autocomplete="new-password" maxlength="72">
      <div style="position:absolute;left:-5000px;top:0" aria-hidden="true"><label for="in_web">Site web</label><input id="in_web" tabindex="-1" autocomplete="off"></div>
      <div id="in_msg" class="mu" role="status" style="min-height:20px;margin:10px 0"></div>
      <div class="acts"><button type="submit" class="pri" id="in_go">Envoyer la demande</button><button type="button" id="in_back">Retour à la connexion</button></div></form>`;
    document.body.appendChild(o);try{window.addEye&&window.addEye(o)}catch(e){}
    const t0=Date.now();
    const $i=id=>o.querySelector("#"+id),msg=$i("in_msg"),E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    if(email0)$i("in_em").value=email0;
    $i("in_back").onclick=()=>o.remove();
    let ORG=null;try{const {data}=await sb.rpc("inscription_orga");ORG=data||null}catch(e){}
    const champ=(id,lab,list,ph)=>`<label for="${id}">${lab}</label>`+(list&&list.length?`<select id="${id}"><option value="">Choisir…</option>${list.map(x=>`<option>${E(x)}</option>`).join("")}</select>`:`<input id="${id}" maxlength="100"${ph?` placeholder="${E(ph)}"`:""}>`);
    const cle=t=>String(t).replace(/^Cellule\s+/,"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().slice(0,5);
    const srvNiamey=()=>{const d=(ORG&&ORG.niamey||[]).find(x=>x.d===$i("in_dir").value);$i("in_srvw").innerHTML=champ("in_srv","Service",d?d.s:[],"Votre service")};
    const suite=()=>{const v=$i("in_site").value,w=$i("in_suite");
      if(!v){w.innerHTML="";return}
      if(v==="Direction Niamey"){const D=(ORG&&ORG.niamey||[]).map(x=>x.d);
        w.innerHTML=champ("in_dir","Direction",D,"Votre direction")+`<div id="in_srvw"></div><label for="in_pos">Poste</label><input id="in_pos" maxlength="80" placeholder="Ex. : Chargé de clientèle">`;
        if(D.length){$i("in_dir").onchange=srvNiamey}srvNiamey()}
      else{const c=ORG&&ORG.cellules&&ORG.cellules[cle(v)];
        w.innerHTML=`<label for="in_coo">Coordination</label><input id="in_coo" maxlength="80" placeholder="Votre coordination">`+champ("in_srv","Service",c?c.s:[],"Ex. : Agence, Caisse…")+`<label for="in_pos">Poste</label><input id="in_pos" maxlength="80" placeholder="Ex. : Caissier">`}};
    $i("in_site").onchange=suite;
    $i("in_f").onsubmit=async ev=>{ev.preventDefault();
      const g=id=>{const x=$i(id);return x?x.value.trim():""};
      const d={nom:g("in_nom"),prenom:g("in_pre"),telephone:g("in_tel"),email:g("in_em"),site:g("in_site"),direction:g("in_dir"),service:g("in_srv"),coordination:g("in_coo"),poste:g("in_pos"),site_web:g("in_web"),duree:Date.now()-t0};
      const manque=[["nom","le nom"],["prenom","le prénom"],["telephone","le téléphone"],["email","l’e-mail"],["site","la Direction Niamey ou votre cellule"]].concat(d.site==="Direction Niamey"?[["direction","la direction"]]:[]).concat(d.site&&d.site!=="Direction Niamey"?[["coordination","la coordination"]]:[]).concat(d.site?[["service","le service"]]:[]).concat(d.site?[["poste","le poste"]]:[]).filter(([k])=>!d[k]);
      msg.style.color="var(--er,#b3261e)";
      if(manque.length){msg.textContent="Complétez : "+manque.map(x=>x[1]).join(", ")+".";return}
      if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(d.email)){msg.textContent="Adresse e-mail invalide.";return}
      const pw=$i("in_pw").value,pw2=$i("in_pw2").value,loc=d.email.split("@")[0].toLowerCase(),low=pw.toLowerCase();
      const pwErr=!pw?"Choisissez votre mot de passe.":pw.length<8?"Mot de passe : 8 caractères minimum.":!/[A-Z]/.test(pw)||!/[a-z]/.test(pw)||!/[0-9]/.test(pw)?"Mot de passe : au moins une majuscule, une minuscule et un chiffre.":/(password|motdepasse|azerty|qwerty|123456|nita|archives)/.test(low)||(loc.length>=3&&low.includes(loc))?"Mot de passe trop facile à deviner (mot courant, nom ou adresse e-mail).":/(.)\1{3,}/.test(pw)?"Mot de passe : évitez les répétitions (aaaa, 1111…).":pw!==pw2?"Les deux mots de passe ne sont pas identiques.":"";
      if(pwErr){msg.textContent=pwErr;return}
      d.password=pw;
      const b=$i("in_go");b.disabled=true;msg.style.color="var(--mu,#5f6580)";msg.textContent="Envoi…";
      try{const {data:rj,error}=await sb.functions.invoke("inscription",{body:d});
        if(error){let e2=error.message||"Envoi impossible";try{const j=await error.context.json();if(j&&j.erreur)e2=j.erreur}catch(x){}throw new Error(e2)}
        if(rj&&rj.erreur)throw new Error(rj.erreur);
        o.querySelector("form").innerHTML=`<h1 style="margin:0 0 8px;font-size:22px">Demande envoyée</h1><p>Merci ${E(d.prenom)}. Votre demande a été transmise au Service Archivage.</p><p>Dès qu’un administrateur l’aura acceptée, vous pourrez vous connecter avec l’adresse <b>${E(d.email)}</b> et <b>le mot de passe que vous venez de choisir</b>. Vous serez prévenu par e-mail.</p><p class="mu">Si l’e-mail n’arrive pas, pensez à regarder dans les courriers indésirables.</p><div class="acts"><button type="button" class="pri" id="in_back2">Retour à la connexion</button></div>`;
        o.querySelector("#in_back2").onclick=()=>o.remove()}
      catch(e){b.disabled=false;msg.style.color="var(--er,#b3261e)";msg.textContent=(e&&e.message&&!/fetch|network|Failed to send/i.test(e.message))?e.message:"Envoi impossible : vérifiez la connexion Internet et réessayez."}};
    setTimeout(()=>$i(email0?"in_nom":"in_nom").focus(),50);
  }
  function newPwdView(){
    const o=overlay(`<p>Choisissez un nouveau mot de passe (8 caractères minimum, avec au moins une majuscule, une minuscule et un chiffre).</p><label for="sb_n1">Nouveau mot de passe</label><input id="sb_n1" type="password" autocomplete="new-password"><label for="sb_n2">Confirmez</label><input id="sb_n2" type="password" autocomplete="new-password"><div id="sb_msg" class="mu" style="color:var(--er,#b3261e);min-height:20px;margin:8px 0"></div><div class="acts"><button class="pri" id="sb_ok">Enregistrer</button></div>`);
    o.querySelector("#sb_ok").onclick=async()=>{
      const a=o.querySelector("#sb_n1").value,b=o.querySelector("#sb_n2").value,m=o.querySelector("#sb_msg");
      if(a.length<8||!/[a-z]/.test(a)||!/[A-Z]/.test(a)||!/[0-9]/.test(a)){m.textContent="8 caractères minimum, avec au moins une majuscule, une minuscule et un chiffre.";return}
      if(a!==b){m.textContent="Les deux mots de passe sont différents.";return}
      m.style.color="var(--mu,#5f6580)";m.textContent="Vérification…";
      const n=await pwned(a);m.style.color="var(--er,#b3261e)";if(n>0){m.textContent=PWNED_MSG(n);return}
      if(await MFA.needed()&&await MFA.level()!=="aal2"){const c=o.querySelector("#sb_rc");if(!c){m.insertAdjacentHTML("beforebegin",'<label for="sb_rc">Code de double vérification (6 chiffres)</label>'+codeInput("sb_rc"));m.textContent="Saisissez le code de votre application d’authentification, puis validez à nouveau.";return}
        try{await MFA.verify(c.value)}catch(e){m.textContent=e.message;return}}
      const {error}=await sb.auth.updateUser({password:a});
      if(error){m.textContent=fr(error.message);return}
      try{await sb.auth.signOut({scope:"others"})}catch(e){}   /* 4.88 : nouveau mot de passe = tous les autres appareils déconnectés */
      location.href=location.origin+location.pathname;
    };
  }
  function blockedView(text){
    const o=overlay(`<p>${esc(text)}</p><div class="acts"><button id="sb_out">Se déconnecter</button></div>`);
    o.querySelector("#sb_out").onclick=()=>fastOut("local");
  }

  /* ---------- Base de données (même interface que la plateforme Claude) ---------- */
  const regs={};                                   // collection -> ensemble d'écouteurs (pour les écritures locales)
  const applyLocal=(c,id,data)=>{(regs[c]||[]).forEach(r=>r.apply(id,data))};
  const localOf=(c,id)=>{for(const r of (regs[c]||[])){const v=r.get&&r.get(id);if(v!==undefined)return JSON.parse(JSON.stringify(v))}return undefined};
  function docsCollection(c){
    const ref=id=>docRef(c,id||newId());
    return {
      doc:ref,
      get:async()=>{const rows=await fetchAll(c);return {docs:rows.map(r=>({id:r.id,data:()=>r.data}))}},
      onSnapshot(cb,errcb){
        const cache=new Map();let timer=0,dead=false,ch=null;
        const emit=()=>{if(dead||timer)return;timer=setTimeout(()=>{timer=0;if(!dead)cb({docs:[...cache.entries()].map(([id,d])=>({id,data:()=>JSON.parse(JSON.stringify(d))}))})},30)};
        const reg={get(id){return cache.get(id)},apply(id,data){if(data===null)cache.delete(id);else cache.set(id,data);emit()},merge(id,patch){if(!cache.has(id))return false;cache.set(id,{...cache.get(id),...patch});emit();return true}};
        (regs[c]=regs[c]||new Set()).add(reg);
        // repère serveur : date de la dernière modification connue (sert à ne recharger que les changements)
        let mark=null;
        const top=()=>topOf(c);
        const load=async()=>{try{const pf=takePref(c);let m,rows;if(pf){try{[m,rows]=await Promise.all([pf.m.catch(()=>null),pf.p])}catch(x){rows=null}}if(!rows)[m,rows]=await Promise.all([top().catch(()=>null),fetchAll(c)]);cache.clear();rows.forEach(r=>cache.set(r.id,r.data));mark=m;emit()}catch(e){if(errcb)errcb(mkErr(e))}};   // repère et données en parallèle
        // synchronisation légère : seulement les lignes modifiées depuis le repère (marge de 30 s) + la liste des identifiants (suppressions)
        const sync=async()=>{
          if(!mark||cache.size<=300)return load();          // petite collection : un seul rechargement suffit
          try{
            const m=await top();
            const since=new Date(Date.parse(mark)-30000).toISOString();
            const [chg,ids]=await Promise.all([pages(c,"id,data",since),pages(c,"id",null)]);
            chg.forEach(r=>cache.set(r.id,r.data));
            const keep=new Set(ids.map(r=>r.id));let del=0;
            for(const k of [...cache.keys()])if(!keep.has(k)){cache.delete(k);del++}
            if(m)mark=m;window.__sync=(window.__sync||0)+1;
            if(chg.length||del)emit();
          }catch(e){load()}
        };
        load();
        if(c!=="fichiers_data"){
          try{
            ch=sb.channel("rt-"+c+"-"+newId()).on("postgres_changes",{event:"*",schema:"public",table:"documents",filter:"collection=eq."+c},p=>{
              if(p.eventType==="DELETE"){cache.delete(p.old&&p.old.id);emit()}else if(p.new&&p.new.id){cache.set(p.new.id,p.new.data);emit()}
            }).subscribe(st=>{if(st==="CHANNEL_ERROR"||st==="TIMED_OUT")setTimeout(sync,4000)});
          }catch(e){}
        }
        let hid=0;const vis=()=>{if(document.visibilityState==="hidden"){hid=Date.now();return}if(Date.now()-hid>60000)sync()};document.addEventListener("visibilitychange",vis);
        return ()=>{dead=true;regs[c].delete(reg);document.removeEventListener("visibilitychange",vis);try{ch&&sb.removeChannel(ch)}catch(e){}};
      }
    };
  }
  /* 5.43 : cote, numéro de pièce ou numéro de carton déjà attribué (index uniques du serveur) */
  const estDouble=e=>!!e&&e.code==="23505"&&/_unique/.test(e.message||"");
  const errDouble=e=>Object.assign(new Error(/cote/.test(e.message)?"cette cote est déjà utilisée par une autre entrée.":/carton/.test(e.message)?"ce numéro de carton vient d’être pris par un autre poste.":"ce numéro est déjà utilisé."),{code:"23505"});
  // lecture paginée générique (colonnes choisies, éventuellement depuis une date)
  async function pages(c,cols,since){
    const out=[];for(let from=0;;from+=1000){
      let q=sb.from("documents").select(cols).eq("collection",c);if(since)q=q.gte("updated_at",since);
      const {data,error}=await q.order("id").range(from,from+999);
      if(error)throw error;out.push(...data);if(data.length<1000)break;
    }
    return out;
  }
  async function topOf(c){const {data,error}=await sb.from("documents").select("updated_at").eq("collection",c).order("updated_at",{ascending:false}).limit(1);if(error)throw error;return data&&data[0]?data[0].updated_at:null}
  // préchargement : l'inventaire et les prêts partent en même temps que la lecture du rôle (les droits restent appliqués par le serveur)
  const PREF={},PREF_ALL=["docs","prets","demandes","destructions","controles","versements","directions","services","copies","journal","isad","lots","connexions"];   // 5.34 : + connexions (administrateur ; les autres ne reçoivent que leur ligne)
  /* 5.34 : démarrage plus rapide. Les petites collections et tous les repères de mise à jour arrivent en UNE requête (demarrage_lot,
     règles d'accès du serveur appliquées) au lieu d'environ 25 lancées ensemble, qui faisaient la queue au serveur (1 sur 10 dépassait 2 s).
     L'inventaire (docs) garde sa lecture par pages en parallèle. Si la fonction manque ou répond mal, chaque collection est relue comme avant. */
  const LOT_MAX=5000;let LOT_OK=true;
  function prefetch(cs){
    const petits=cs.filter(c=>c!=="docs");
    const lot=LOT_OK?sb.rpc("demarrage_lot",{p_lire:petits,p_reperes:cs}).then(r=>{if(r.error)throw r.error;const d=r.data;if(!d||typeof d!=="object"||!d.lignes||!d.reperes)throw new Error("lot incomplet");return d})
      .catch(e=>{if(e&&/PGRST202|not find|does not exist|404/i.test(String(e.code||"")+" "+String(e.message||"")))LOT_OK=false;throw e}):Promise.reject(new Error("lot indisponible"));
    lot.catch(()=>{});
    cs.forEach(c=>{
      const p=c==="docs"?fetchAll(c):lot.then(d=>{const v=d.lignes[c];if(!Array.isArray(v)||v.length>LOT_MAX)throw new Error("relire");return v}).catch(()=>fetchAll(c));
      const m=lot.then(d=>{if(!Object.prototype.hasOwnProperty.call(d.reperes,c))throw new Error("relire");return d.reperes[c]}).catch(()=>topOf(c));
      p.catch(()=>{});m.catch(()=>{});PREF[c]={t:Date.now(),p,m}});
  }
  function takePref(c){const x=PREF[c];delete PREF[c];return x&&Date.now()-x.t<30000?x:null}
  async function fetchAll(c){
    const pg=from=>sb.from("documents").select("id,data").eq("collection",c).order("id").range(from,from+999);
    if(c==="docs"){
      // nombre d'entrées retenu de la dernière ouverture (un simple chiffre, pas de données) : toutes les pages partent ensemble
      let hint=0;try{hint=+localStorage.getItem("nita_nb_docs")||0}catch(e){}
      const note=n=>{try{localStorage.setItem("nita_nb_docs",String(n))}catch(e){}};
      if(hint>1000){
        const offs=[];for(let o=0;o<hint+50;o+=1000)offs.push(o);
        const pages=[];let i=0;const run=async()=>{while(i<offs.length){const k=i++,r=await pg(offs[k]);if(r.error)throw r.error;pages[k]=r.data}};
        await Promise.all(Array.from({length:Math.min(8,offs.length)},run));
        let from=offs.length*1000,last=pages[pages.length-1].length;
        while(last===1000){const r=await pg(from);if(r.error)throw r.error;pages.push(r.data);last=r.data.length;from+=1000}
        const seen=new Set(),u=[];for(const x of pages.flat())if(!seen.has(x.id)){seen.add(x.id);u.push(x)}
        note(u.length);return u;
      }
      // première ouverture : nombre total d'abord, puis 6 pages à la fois
      const a=await sb.from("documents").select("id,data",{count:"exact"}).eq("collection",c).order("id").range(0,999);
      if(a.error)throw a.error;const tot=a.count==null?-1:a.count,pages=[a.data];if(tot>=0)note(tot);if(a.data.length<1000)return a.data;
      if(tot<0){for(let from=1000;;from+=1000){const r=await pg(from);if(r.error)throw r.error;pages.push(r.data);if(r.data.length<1000)break}return pages.flat()}
      const offs=[];for(let o=1000;o<tot;o+=1000)offs.push(o);
      let i=0;const run=async()=>{while(i<offs.length){const k=i++,r=await pg(offs[k]);if(r.error)throw r.error;pages[k+1]=r.data}};
      await Promise.all(Array.from({length:Math.min(6,offs.length)},run));
      const out=pages.flat();
      if(out.length===tot)return out;                 // sinon (ajouts pendant la lecture) : relecture simple
      const seen=new Set(),u=[];for(const x of out)if(!seen.has(x.id)){seen.add(x.id);u.push(x)}
      for(let from=Math.max(0,offs.length*1000);;from+=1000){const r=await pg(from);if(r.error)throw r.error;for(const x of r.data)if(!seen.has(x.id)){seen.add(x.id);u.push(x)}if(r.data.length<1000)break}
      return u;
    }
    const out=[];for(let from=0;;from+=1000){
      const {data,error}=await pg(from);
      if(error)throw error;out.push(...data);if(data.length<1000)break;
    }
    return out;
  }
  function docRef(c,id){
    return {
      id,
      async set(o,opt){
        const data=JSON.parse(JSON.stringify(o)),prev=localOf(c,id);
        applyLocal(c,id,data);                                  // affichage immédiat
        try{
        let error=null;
        if((prev!==undefined&&prev!==null)||(opt&&opt.existe)){  // fiche connue (ou lue juste avant, 5.32) : mise à jour directe (une seule requête)
          const r=await sb.from("documents").update({data}).eq("collection",c).eq("id",id).select("id");
          if(r.error)throw mkErr(r.error);
          if(r.data&&r.data.length){return}
        }
        ({error}=await sb.from("documents").insert({collection:c,id,data}));
        if(estDouble(error))throw errDouble(error);            // 5.43 : cote ou numéro déjà pris (deux postes en même temps)
        if(error&&error.code==="23505"){                       // existe déjà : remplacement (comme sur la plateforme Claude)
          const r=await sb.from("documents").update({data}).eq("collection",c).eq("id",id).select("id");
          if(r.error)throw mkErr(r.error);if(!r.data||!r.data.length)throw mkErr({code:"42501"});error=null;
        }
        if(error)throw mkErr(error);
        }catch(e){applyLocal(c,id,prev===undefined?null:prev);throw e}   // refus : retour à l'état précédent
      },
      async update(patch){
        const p=JSON.parse(JSON.stringify(patch)),prev=localOf(c,id);
        // mise à jour locale immédiate (fusion superficielle, comme « data || patch » côté serveur) ; le serveur confirme ensuite
        let done=false;(regs[c]||[]).forEach(r=>{if(r.merge&&r.merge(id,p))done=true});
        const {data,error}=await sb.rpc("merge_doc",{p_collection:c,p_id:id,p_patch:p});
        const ko=estDouble(error)?errDouble(error):error?mkErr(error):!data?mkErr({code:"42501",message:"Document introuvable ou droit insuffisant."}):null;
        if(ko){if(prev!==undefined)applyLocal(c,id,prev);throw ko}
        if(!done){const g=await sb.from("documents").select("data").eq("collection",c).eq("id",id).maybeSingle();if(g.data)applyLocal(c,id,g.data.data)}
      },
      async delete(){
        const prev=localOf(c,id);applyLocal(c,id,null);
        const {data,error}=await sb.from("documents").delete().eq("collection",c).eq("id",id).select("id");
        const ko=error?mkErr(error):(!data||!data.length)?mkErr({code:"42501",message:"Suppression refusée."}):null;
        if(ko){if(prev!==undefined)applyLocal(c,id,prev);throw ko}
      },
      async get(){
        const {data,error}=await sb.from("documents").select("data").eq("collection",c).eq("id",id).maybeSingle();
        if(error)throw mkErr(error);
        return {exists:!!data,data:()=>data?data.data:undefined};
      }
    };
  }
  /* « membres » = table members (comptes et rôles) */
  const mrow=r=>({uid:r.user_id,fonction:ROLE_FN[r.role]||r.role,nom:r.nom||"",prenom:r.prenom||"",actif:r.actif!==false,perimDir:r.perim_dir||"",perimSrv:r.perim_srv||""});
  function membersCollection(){
    return {
      doc:id=>memberRef(id),
      onSnapshot(cb,errcb){
        let dead=false;
        const load=async()=>{
          const {data,error}=await sb.from("members").select("user_id,role,nom,prenom,actif,perim_dir,perim_srv");
          if(dead)return;if(error){if(errcb)errcb(mkErr(error));return}
          cb({docs:data.map(r=>({id:r.user_id,data:()=>mrow(r)}))});
        };
        load();const reg={apply(){load()}};(regs.membres=regs.membres||new Set()).add(reg);
        let hid=0;const vis=()=>{if(document.visibilityState==="hidden"){hid=Date.now();return}if(Date.now()-hid>60000)load()};document.addEventListener("visibilitychange",vis);
        return ()=>{dead=true;regs.membres.delete(reg);document.removeEventListener("visibilitychange",vis)};
      }
    };
  }
  function memberRef(id){
    const done=()=>(regs.membres||[]).forEach(r=>r.apply());
    return {
      id,
      async set(o){
        const role=FN_ROLE[o.fonction]||"lecteur",uid=o.uid||id;
        const {error}=await sb.from("members").upsert({user_id:uid,role,nom:o.nom||"",prenom:o.prenom||"",actif:o.actif!==false},{onConflict:"user_id"});
        if(error)throw mkErr(error);done();
      },
      async update(p){
        const u={};if(p.fonction)u.role=FN_ROLE[p.fonction]||"lecteur";if("actif" in p)u.actif=!!p.actif;if("nom" in p)u.nom=p.nom;if("perimDir" in p)u.perim_dir=p.perimDir||null;if("perimSrv" in p)u.perim_srv=p.perimSrv||null;if("prenom" in p)u.prenom=p.prenom;
        const {data,error}=await sb.from("members").update(u).eq("user_id",id).select("user_id");
        if(error)throw mkErr(error);if(!data||!data.length)throw mkErr({code:"42501"});done();
      },
      async delete(){
        const {data,error}=await sb.from("members").delete().eq("user_id",id).select("user_id");
        if(error)throw mkErr(error);if(!data||!data.length)throw mkErr({code:"42501"});done();
      },
      async get(){const {data}=await sb.from("members").select("user_id,role,nom,prenom,actif,perim_dir,perim_srv").eq("user_id",id).maybeSingle();return {exists:!!data,data:()=>data?mrow(data):undefined}}
    };
  }
  function makeDB(){
    return {
      collection:c=>c==="membres"?membersCollection():docsCollection(c),
      doc(path){const p=String(path).split("/");if(p.length!==2)throw new Error("chemin non pris en charge : "+path);return p[0]==="membres"?memberRef(p[1]):docRef(p[0],p[1])},
      /* 4.96 : écritures groupées « tout ou rien » (fonction serveur lot_ecrire, droits de l'utilisateur appliqués).
         ops : {k:"u"|"s"|"i"|"d",p:"collection/id",o} · {k:"cle",p,a,b,v} (une seule clé d'un objet) · {k:"m",p:"membres/uid",o} · {k:"gsrv"|"gdir",de,vers} */
      async lot(ops){
        if(!ops||!ops.length)return 0;
        const out=ops.map(x=>{const q=String(x.p||"/").split("/"),r={k:x.k==="m"?"m":x.k,c:q[0],id:q[1]};
          if(x.o!==undefined)r.o=JSON.parse(JSON.stringify(x.o));if(x.k==="cle"){r.a=x.a;r.b=x.b;r.v=x.v===undefined?null:x.v}if(x.de!==undefined){r.de=x.de;r.vers=x.vers}return r});
        const {data,error}=await sb.rpc("lot_ecrire",{p_ops:out});if(error)throw mkErr(error);
        let mb=false;
        out.forEach(x=>{if(x.k==="m"){mb=true;return}if(x.k==="gsrv"||x.k==="gdir")return;
          if(x.k==="d")applyLocal(x.c,x.id,null);
          else if(x.k==="s"||x.k==="i")applyLocal(x.c,x.id,x.o);
          else{const prev=localOf(x.c,x.id);if(prev===undefined)return;
            if(x.k==="u")applyLocal(x.c,x.id,Object.assign(prev,x.o));
            else{const sub=prev[x.a]&&typeof prev[x.a]==="object"?prev[x.a]:{};sub[x.b]=x.v;prev[x.a]=sub;applyLocal(x.c,x.id,prev)}}});
        if(mb)(regs.membres||[]).forEach(r=>r.apply());
        return data;
      }
    };
  }

  /* ---------- Utilisateur ---------- */
  let annuaireCache=null,annuaireT=0,annuaireEnCours=null,demCache=null,demT=0;
  async function annuaire(){
    if(!ME||ME.role!=="admin")return [];
    if(annuaireCache&&Date.now()-annuaireT<30000)return annuaireCache;
    if(annuaireEnCours)return annuaireEnCours;
    annuaireEnCours=(async()=>{try{const {data,error}=await sb.rpc("annuaire");if(error)return annuaireCache||[];
      annuaireCache=data||[];annuaireT=Date.now();return annuaireCache}finally{annuaireEnCours=null}})();
    return annuaireEnCours;
  }
  const dispName=r=>((r.prenom||"")+" "+(r.nom||"")).trim()||r.email||"";
  function makeUser(){
    return {
      me:async()=>({id:ME.id,name:ME.name,email:ME.email,fonction:ROLE_FN[ME.role]||""}),
      id:async()=>ME.id,
      isOwner:async()=>ME.role==="admin",
      canEdit:async()=>ME.role==="admin",
      can:async n=>n==="data.write"?WRITERS.includes(ME.role):true,
      profiles:async ids=>{
        const out={};ids.forEach(i=>out[i]={name:""});out[ME.id]={name:ME.name};
        if(ME.role==="admin"){(await annuaire()).forEach(r=>{if(out[r.user_id])out[r.user_id]={name:dispName(r)}})}
        return out;
      },
      search:async q=>{
        q=String(q||"").trim().toLowerCase();if(ME.role!=="admin"||q.length<2)return [];
        annuaireT=0;
        return (await annuaire()).filter(r=>!r.role&&((r.email||"").toLowerCase().includes(q)||dispName(r).toLowerCase().includes(q))).map(r=>({id:r.user_id,name:r.email||dispName(r)}));
      },
      annuaire,
      demandeurs:async()=>{if(demCache&&Date.now()-demT<60000)return demCache;const {data,error}=await sb.rpc("annuaire_demandeurs");if(error)return demCache||[];demCache=data||[];demT=Date.now();return demCache},
      annuaireFrais:()=>{annuaireT=0;annuaireCache=null;demCache=null}
    };
  }

  /* ---------- Téléchargements ---------- */
  const MIME={xml:"application/xml;charset=utf-8",csv:"text/csv;charset=utf-8",json:"application/json",txt:"text/plain;charset=utf-8",html:"text/html;charset=utf-8",pdf:"application/pdf",png:"image/png",jpg:"image/jpeg",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",zip:"application/zip"};
  const downloads={save:async({filename,data})=>{
    if(!filename||data==null||data==="")throw {code:"bad_request",message:"fichier vide"};
    const ext=String(filename).split(".").pop().toLowerCase();
    const blob=data instanceof Blob?data:new Blob([data],{type:MIME[ext]||"application/octet-stream"});
    const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=String(filename).replace(/[\\/:*?"<>|]+/g,"_");document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
    return {status:"saved"};
  }};

  /* ---------- Fichiers (stockage privé Supabase) ---------- */
  const assets={
    async upload(file,opts){
      const bucket=opts&&opts.type?"fichiers":"scans",safe=String(file.name||"fichier").replace(/[^A-Za-z0-9._-]+/g,"_").slice(-80),path=newId()+"-"+safe;
      const ct=file.type||(opts&&opts.type)||"application/octet-stream";
      const {error}=await sb.storage.from(bucket).upload(path,file,{contentType:ct,upsert:false});
      if(error)throw mkErr(error);
      return {id:bucket+"/"+path,sizeBytes:file.size,contentType:ct};
    },
    async delete(id){const i=String(id).indexOf("/"),{error}=await sb.storage.from(String(id).slice(0,i)).remove([String(id).slice(i+1)]);if(error)throw mkErr(error)},
    async blob(id){const i=String(id).indexOf("/"),{data,error}=await sb.storage.from(String(id).slice(0,i)).download(String(id).slice(i+1));if(error)throw mkErr(error);return data}
  };

  /* ---------- Démarrage ---------- */
  const DEV_OK="nita_dev_ok";   // 5.39 : appareil déjà accepté pour ce compte ; 5.40 : valeur = empreinte SHA-256 (compte + appareil), rien de lisible
  /* 5.40 : empreinte du couple compte + appareil (aucun identifiant en clair sur l'appareil) */
  async function cleDev(uid){try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("nita-dev|"+uid+"|"+devId()));return [...new Uint8Array(b)].slice(0,16).map(x=>x.toString(16).padStart(2,"0")).join("")}catch(e){return null}}
  /* 5.40 : la session attend-elle encore le code de double vérification ? (lu sur l'appareil, sans requête) */
  async function codeAttendu(){try{const {data}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();return !!(data&&data.currentLevel==="aal1"&&data.nextLevel==="aal2")}catch(e){return false}}
  const lireMoi=u=>sb.from("members").select("role,nom,prenom,actif").eq("user_id",u.id).maybeSingle();
  async function loadMe(session,dejaLancee,dejaPref){
    if(!dejaPref)prefetch(PREF_ALL);
    const u=session.user,{data,error}=await (dejaLancee||lireMoi(u));
    if(error)throw error;
    if(!data||data.actif===false)return null;
    ME={id:u.id,email:u.email||"",role:data.role,nom:data.nom||"",prenom:data.prenom||""};
    ME.name=dispName({prenom:ME.prenom,nom:ME.nom,email:ME.email});
    return ME;
  }
  async function logConnexion(){
    try{
      if(sessionStorage.getItem("arch_conn")==="1")return;
      const r=DB.doc("connexions/"+ME.id),s=await r.get(),o=s.exists?s.data():{};
      await r.set({nom:ME.nom||ME.email,prenom:ME.prenom||"",compte:ME.email,premiere:o.premiere||new Date().toISOString(),t:new Date().toISOString(),n:(+o.n||0)+1},{existe:s.exists});
      sessionStorage.setItem("arch_conn","1");
    }catch(e){}
  }
  function addLogout(){
    const h=document.querySelector(".hd");if(!h||$$("#sbout"))return;
    const b=document.createElement("button");b.id="sbout";b.className="thm out";b.type="button";b.innerHTML=(typeof navIco==="function"?navIco("out"):"")+'<span class="tl">Déconnexion</span>';b.title="Se déconnecter ("+ME.email+")";b.setAttribute("aria-label","Se déconnecter");
    b.onclick=()=>fastOut("local");h.appendChild(b);
  }
  function idleGuard(){
    let last=Date.now(),bar=null,dead=false,wr=0;
    const stored=()=>{try{return +localStorage.getItem(IDLE_KEY)||0}catch(e){return 0}};
    const save=()=>{try{localStorage.setItem(IDLE_KEY,String(last))}catch(e){}};
    const act=()=>{if(Date.now()-Math.max(last,stored())>=IDLE_MS)return out();last=Date.now();if(bar){bar.remove();bar=null}if(last-wr>5000){wr=last;save()}};
    save();
    ["click","keydown","touchstart","touchmove","touchend","pointerdown","mousedown","scroll","wheel","mousemove"].forEach(ev=>document.addEventListener(ev,act,{passive:true,capture:true}));
    const out=()=>{if(dead)return;dead=true;fastOut("local")};
    const tick=()=>{
      const idle=Date.now()-Math.max(last,stored());
      if(idle>=IDLE_MS)return out();
      if(idle>=IDLE_MS-WARN_MS){
        const s=Math.ceil((IDLE_MS-idle)/1000);
        if(!bar){bar=document.createElement("div");bar.setAttribute("role","alert");bar.setAttribute("style","position:fixed;left:50%;transform:translateX(-50%);top:12px;z-index:99999;background:#7a1f1f;color:#fff;padding:10px 16px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);font:14px system-ui,sans-serif;max-width:92vw;text-align:center");document.body.appendChild(bar)}
        bar.textContent="Inactivité : déconnexion dans "+s+" s. Bougez la souris ou touchez l’écran pour rester connecté.";
      }
    };
    setInterval(tick,1000);["visibilitychange","focus","pageshow","resume"].forEach(ev=>(ev==="visibilitychange"?document:window).addEventListener(ev,tick));
  }
  function identityView(){
    return new Promise(res=>{
      const o=overlay(`<p style="margin:0 0 6px">Bienvenue. Pour que vos actions (demandes, dépôts dans la GED, journal) portent votre nom, indiquez votre nom et votre prénom. Cette étape n'est demandée qu'une fois.</p><label for="sb_inom">Nom</label><input id="sb_inom" maxlength="40" autocomplete="family-name"><label for="sb_ipre">Prénom</label><input id="sb_ipre" maxlength="40" autocomplete="given-name"><div id="sb_msg" class="mu" style="color:var(--er,#b3261e);min-height:20px;margin:8px 0"></div><div class="acts"><button class="pri" id="sb_iok">Enregistrer et continuer</button></div>`);
      const m=o.querySelector("#sb_msg"),b=o.querySelector("#sb_iok");
      const go=async()=>{
        const n=o.querySelector("#sb_inom").value.trim(),p=o.querySelector("#sb_ipre").value.trim();
        if(n.length<2||p.length<2){m.textContent="Indiquez votre nom et votre prénom (2 caractères minimum).";return}
        if(/[<>"&]/.test(n+p)){m.textContent="Évitez les caractères < > \" &.";return}
        b.disabled=true;m.style.color="var(--mu,#5f6580)";m.textContent="Enregistrement…";
        const {error}=await sb.rpc("maj_mon_identite",{p_nom:n,p_prenom:p});
        if(error&&!/déjà renseignée/.test(error.message||"")){b.disabled=false;m.style.color="var(--er,#b3261e)";m.textContent="Enregistrement impossible : "+(error.message||error);return}
        if(!error){ME.nom=n;ME.prenom=p;ME.name=dispName({prenom:p,nom:n,email:ME.email})}
        res();
      };
      b.onclick=go;o.querySelector("#sb_ipre").addEventListener("keydown",e=>{if(e.key==="Enter")go()});
      setTimeout(()=>o.querySelector("#sb_inom").focus(),50);
    });
  }
  /* ---- Connexion par VPN, proxy ou Tor : accès refusé (adresse vérifiée par le serveur, qui bloque aussi l'accès aux données) ---- */
  let vpnT=0;
  async function vpnTest(){try{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),6000);
    const r=await fetch(CFG.url+"/functions/v1/reseau",{method:"POST",headers:{"content-type":"application/json",apikey:CFG.key},body:"{}",signal:ac.signal});clearTimeout(t);
    const j=await r.json();vpnT=Date.now();return j&&j.vpn===true?(j.motif||"vpn"):null}catch(e){return null}}
  function vpnEcran(motif){return new Promise(res=>{
    let o=document.getElementById("vpnbloc");if(!o){o=document.createElement("div");o.id="vpnbloc";document.body.appendChild(o)}
    o.setAttribute("role","alertdialog");o.setAttribute("aria-label","VPN détecté");
    o.style.cssText="position:fixed;inset:0;z-index:300;background:var(--bg,#f3f4f9);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";
    const ios=/iPhone|iPad/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1),nomv=motif==="tor"?"le réseau Tor":motif==="proxy"?"un proxy":"un VPN";
    o.innerHTML=`<div style="width:min(460px,100%);background:var(--cd,#fff);color:var(--tx,#1b1f33);border-radius:18px;box-shadow:0 10px 40px rgba(20,25,60,.18);padding:24px;border-top:5px solid var(--or,#E8561A)">
      <h1 style="font-size:21px;margin:0 0 10px">Désactivez votre VPN</h1>
      <p>Votre connexion passe par ${nomv}. Pour protéger les archives de NITA, l’application n’est pas accessible de cette façon.</p>
      <p><b>Désactivez votre VPN</b> (dans l’application VPN, ou Réglages › VPN), puis touchez « Réessayer ».</p>
      ${ios?'<p class="mu">Sur iPhone et iPad, le « Relais privé iCloud » peut aussi être en cause : Réglages › votre nom › iCloud › Relais privé.</p>':""}
      <p class="mu">Vous n’utilisez aucun VPN ? Contactez le Service Archivage.</p>
      <div class="acts" style="position:static;border:0;padding:0;margin:12px 0 0"><button class="pri" id="vpn_re" type="button">Réessayer</button></div>
      <div id="vpn_m" class="mu" role="status" style="min-height:18px;margin-top:8px"></div></div>`;
    o.querySelector("#vpn_re").onclick=async()=>{const m=o.querySelector("#vpn_m");m.textContent="Vérification…";const v=await vpnTest();
      if(v){m.textContent="La connexion passe toujours par "+nomv+". Désactivez-le puis réessayez.";return}
      o.remove();res();try{if(window.verMaj)location.reload()}catch(e){}}})}
  async function vpnGate(){const v=await vpnTest();if(v)await vpnEcran(v)}
  window.vpnGate=vpnGate;window.vpnEcran=vpnEcran;
  /* ---- 4.74 : pages d'erreur et mode maintenance ---- */
  const esc2=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const ICO_NUAGE='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 7.97"/><path d="m3 3 18 18"/></svg>';
  const ICO_OUTIL='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.6-.6-.6-2.6z"/></svg>';
  /* service indisponible : 3 échecs du serveur en 2 minutes (panne, pause du projet, coupure) → écran clair et nouvel essai automatique */
  let srvKo=0,srvT0=0,srvEcran=null,srvTimer=0;
  const srvSonde=async()=>{try{const r=await fetch(CFG.url+"/auth/v1/health",{headers:{apikey:CFG.key},cache:"no-store",signal:AbortSignal.timeout?AbortSignal.timeout(8000):undefined});return r.ok}catch(e){return false}};
  function srvEchec(){if(navigator.onLine===false)return;const t=Date.now();if(t-srvT0>120000){srvKo=0;srvT0=t}if(++srvKo>=3)srvAfficher()}
  function srvAfficher(){if(srvEcran||navigator.onLine===false)return;srvEcran=document.createElement("div");srvEcran.id="srvko";srvEcran.className="ecran-plein";srvEcran.setAttribute("role","alertdialog");srvEcran.setAttribute("aria-label","Service indisponible");
    srvEcran.innerHTML=`<div class="ecran-msg"><div class="em-ico" aria-hidden="true">${ICO_NUAGE}</div><h1>Service momentanément indisponible</h1><p>Le serveur de l’application ne répond pas pour le moment. Vos données sont en sécurité : rien n’est perdu.</p><p class="mu" id="srv_t" role="status">Nouvel essai automatique dans 20 s…</p><div class="acts"><button class="pri" id="srv_re" type="button">Réessayer maintenant</button></div><p class="mu em-pied">Si le problème dure plus de quelques minutes, prévenez le Service Archivage.</p></div>`;
    document.body.appendChild(srvEcran);let n=20;
    let garde=0;const tick=async()=>{const t=srvEcran&&srvEcran.querySelector("#srv_t");if(!t)return;if(--n>0){if(Date.now()>garde)t.textContent="Nouvel essai automatique dans "+n+" s…";return}t.textContent="Vérification…";if(await srvSonde())return srvRetour();n=30};
    srvTimer=setInterval(tick,1000);
    srvEcran.querySelector("#srv_re").onclick=async()=>{const t=srvEcran.querySelector("#srv_t");t.textContent="Vérification…";if(await srvSonde())srvRetour();else{n=30;garde=Date.now()+5000;t.textContent="Le serveur ne répond toujours pas. Nouvel essai dans 30 s…"}}}
  function srvRetour(){clearInterval(srvTimer);srvKo=0;if(!srvEcran)return;srvEcran.querySelector(".ecran-msg").innerHTML="<h1>Service rétabli</h1><p>Rechargement de l’application…</p>";setTimeout(()=>location.reload(),700)}
  window.srvAfficher=srvAfficher;
  /* mode maintenance : seuls les administrateurs travaillent ; les autres voient un écran d'attente qui se rouvre tout seul */
  let maintEtat=null;
  const maintFin=e=>e&&e.fin?new Date(e.fin).toLocaleString("fr-FR",{weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}):"";
  async function maintLire(){try{const {data,error}=await sb.rpc("maintenance_etat");return error?null:data}catch(e){return null}}
  async function maintVerif(){if(!sb||!ME)return;const e=await maintLire();if(!e)return;maintEtat=e;window.MAINT=e;
    if(e.actif&&ME.role!=="admin")return maintEcran(e);
    const o=document.getElementById("maintbloc");if(o){o.remove();location.reload();return}
    maintBandeau(e.actif?e:null)}
  function maintEcran(e){let o=document.getElementById("maintbloc");if(!o){o=document.createElement("div");o.id="maintbloc";o.className="ecran-plein";o.setAttribute("role","alertdialog");o.setAttribute("aria-label","Application en maintenance");document.body.appendChild(o)}
    o.innerHTML=`<div class="ecran-msg"><div class="em-ico" aria-hidden="true">${ICO_OUTIL}</div><h1>Application en maintenance</h1><p>L’application Archives est momentanément fermée pour une opération technique${e.fin?", jusqu’à <b>"+esc2(maintFin(e))+"</b>":""}.</p>${e.message?`<p class="em-note">${esc2(e.message)}</p>`:""}<p class="mu">Vos données sont en sécurité. Cette page se rouvrira d’elle-même dès la fin de la maintenance.</p><div class="acts"><button class="pri" type="button" id="mt_re">Vérifier maintenant</button><button type="button" id="mt_out">Se déconnecter</button></div></div>`;
    o.querySelector("#mt_re").onclick=()=>maintVerif();o.querySelector("#mt_out").onclick=async()=>{try{await sb.auth.signOut()}catch(x){}location.reload()}}
  function maintBandeau(e){let b=document.getElementById("maintbar");document.body.classList.toggle("maint-on",!!e);if(!e){if(b)b.remove();return}
    if(!b){b=document.createElement("div");b.id="maintbar";b.setAttribute("role","status");document.body.appendChild(b)}
    b.innerHTML=`<span><b>Mode maintenance actif</b>${e.fin?" jusqu’à "+esc2(maintFin(e)):""} : les autres utilisateurs n’ont pas accès.</span><button type="button" class="sm" data-a="maintoff">Terminer</button>`}
  window.maintVerif=maintVerif;window.maintFin=maintFin;
  setInterval(()=>{if(document.visibilityState==="visible")maintVerif()},60000);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")maintVerif()});
  /* 4.70 : un refus « VPN » renvoyé par une fonction du serveur (GED, copies, comptes, demande d'accès) affiche aussitôt l'écran VPN */
  try{const _f=window.fetch.bind(window);window.fetch=async function(i,o){const u0=typeof i==="string"?i:(i&&i.url)||"",sup=!!CFG.url&&u0.indexOf(CFG.url)===0&&/\/(rest|auth)\/v1\//.test(u0)&&u0.indexOf("/auth/v1/health")<0;let r;
    try{r=await _f(i,o)}catch(x){if(sup&&!(x&&x.name==="AbortError"))srvEchec();throw x}
    try{if(sup){if(r.status>=500&&r.status!==501)srvEchec();else srvKo=0}}catch(x){}
    try{if(r.status===403){const u=u0;if(u.indexOf("/functions/v1/")>=0)r.clone().json().then(j=>{if(j&&j.code==="vpn"&&!document.getElementById("vpnbloc"))vpnEcran(j.motif||"vpn")}).catch(()=>{})}}catch(e){}
    return r}}catch(e){}
  /* contrôle renouvelé toutes les 10 minutes quand l'application est affichée (le serveur vérifie aussi les sessions chaque minute) */
  setInterval(()=>{if(document.visibilityState==="visible"&&!document.getElementById("vpnbloc"))vpnTest().then(v=>{if(v)vpnEcran(v)})},600000);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Date.now()-vpnT>120000&&!document.getElementById("vpnbloc"))vpnTest().then(v=>{if(v)vpnEcran(v)})});
  /* 5.00 : si jsDelivr est inaccessible (réseau d’entreprise, pare-feu, DNS), la bibliothèque de connexion est chargée depuis le site lui-même (même fichier, même empreinte SRI) */
  const SB_LOCAL=["js/lib/supabase-2.120.1.js","sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7"];
  const sbLocal=()=>new Promise(r=>{try{const s=document.createElement("script");s.src=SB_LOCAL[0];s.integrity=SB_LOCAL[1];s.crossOrigin="anonymous";s.onload=()=>r(!!window.supabase);s.onerror=()=>r(false);document.head.appendChild(s);setTimeout(()=>r(!!window.supabase),20000)}catch(e){r(false)}});
  async function boot(){
    if(!window.supabase){try{window.__sbSecours=await sbLocal()}catch(e){}}
    /* 5.01 : navigateur trop ancien → message clair (préparé par js/navigateur.js) au lieu de « Impossible de charger le service de connexion » */
    if(window.__navAncien&&window.__navMessage){overlay(window.__navMessage());readyRes(null);return}
    if(!window.supabase||!CFG.url||!CFG.key){overlay('<p>Impossible de charger le service de connexion. Vérifiez votre accès internet puis actualisez la page.</p>');readyRes(null);return}
    sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,experimental:{passkey:true}},
      /* 4.72 – réseau : une lecture qui ne répond pas en 25 s (connexion mobile figée) est abandonnée puis relancée automatiquement sur une nouvelle connexion (3 fois au plus), au lieu d’attendre sans fin.
         Les écritures ne sont jamais interrompues (une écriture coupée pourrait avoir été enregistrée). */
      global:{fetch:(u,o)=>{o=o||{};const url=String(u&&u.url||u),m=String(o.method||"GET").toUpperCase();
        if(url.indexOf("/rest/v1/")>0){try{const h=new Headers(o.headers||{});h.set("x-client-info","nita-archives/"+devId());o=Object.assign({},o,{headers:h})}catch(e){}}
        if(m==="GET"&&url.indexOf("/rest/v1/")>0&&typeof AbortSignal!=="undefined"&&AbortSignal.timeout){const t=AbortSignal.timeout(25000);
          o=Object.assign({},o,{signal:o.signal&&AbortSignal.any?AbortSignal.any([o.signal,t]):(o.signal||t)})}
        return fetch(u,o)}}});
    vpnGate();
    window.GEDSB=()=>sb;window.SBME=()=>ME;
    sb.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_IN")try{sessionStorage.removeItem("nita_exp")}catch(e){}if(ev==="SIGNED_IN"&&window.verMaj)window.verMaj("connexion");if(ev==="PASSWORD_RECOVERY")newPwdView();if(ev==="SIGNED_OUT"&&ME)location.reload()});
    if(window.__nitaExp&&window.localWipe)try{window.localWipe()}catch(e){}
    /* 5.11 : vérification publique d'un document imprimé (QR code), avant toute connexion */
    try{const vq=new URLSearchParams(location.search);if(vq.has("verifier"))await verifView(vq.get("verifier")||"")}catch(e){}
    let {data:{session}}=await sb.auth.getSession();
    if(location.hash.includes("type=recovery")){return}   // l'écran de nouveau mot de passe est géré par l'évènement ci-dessus
    if(session){let t=0;try{t=+localStorage.getItem(IDLE_KEY)||0}catch(e){}
      if(!t||Date.now()-t>=IDLE_MS){try{await Promise.race([sb.auth.signOut({scope:"local"}),new Promise(r=>setTimeout(r,1500))])}catch(e){}try{localStorage.removeItem(sb.auth.storageKey)}catch(e){}try{localStorage.removeItem(IDLE_KEY)}catch(e){}if(window.localWipe)try{await window.localWipe()}catch(e){}session=null}}
    if(!session){await loginView((window.__nitaExp||(()=>{try{return sessionStorage.getItem("nita_exp")}catch(e){}})())?"Session expirée après 30 minutes d’inactivité. Reconnectez-vous.":"");({data:{session}}=await sb.auth.getSession())}
    /* 5.34 : la lecture de son propre compte part en même temps que l'enregistrement de l'appareil (elle n'en dépend pas) ;
       le préchargement des données, lui, attend l'appareil quand celui-ci est nouveau (verrou d'appareil de l'observateur ; voir 5.39) */
    let moiP=null;if(session){moiP=Promise.resolve(lireMoi(session.user));moiP.catch(()=>{})}   // Promise.resolve : la requête ne part qu'une fois
    /* 5.39 : sur un appareil déjà accepté pour ce compte (repère local nita_dev_ok), le préchargement part en même temps que
       l'enregistrement de l'appareil au lieu de l'attendre (droits inchangés : le serveur reconnaît déjà l'appareil).
       Appareil nouveau ou refusé : le préchargement attend appareil_vu ; appareil refusé : repère effacé.
       5.40 : repère = empreinte (compte + appareil), gardé à la déconnexion ; si la session attend encore le code de double
       vérification (administrateur, archiviste), rien n'est envoyé avant le code (le serveur le refuserait) : l'appareil est
       enregistré et le repère posé juste après le code. */
    const devKey=session?await cleDev(session.user.id):null;
    let devOk=false;if(devKey){try{devOk=localStorage.getItem(DEV_OK)===devKey}catch(e){}}
    const attendCode=!!(window.PLATFORM_SB&&session&&await codeAttendu());
    const enregistrer=async()=>{   // renvoie false si l'appareil est refusé (écran de blocage affiché)
      try{
        const _av=await sb.rpc("appareil_vu",{p_appareil:devId(),p_libelle:devLib()});
        if(!_av.error){try{sessionStorage.setItem("nita_dev","1")}catch(e){}
          if(_av.data&&_av.data.autorise===false){try{localStorage.removeItem(DEV_OK)}catch(e){}for(const k in PREF)delete PREF[k];blockedView("Cet appareil n’est pas autorisé pour ce compte. Pour l’utiliser, demandez à l’administrateur de l’ajouter aux appareils autorisés (écran Équipe).");readyRes(null);return false}
          if(devKey)try{localStorage.setItem(DEV_OK,devKey)}catch(e){}}
      }catch(e){}
      return true};
    const prefTot=!!(window.PLATFORM_SB&&session&&devOk&&!attendCode);if(prefTot)prefetch(PREF_ALL);
    if(window.PLATFORM_SB&&session&&!attendCode){if(!(await enregistrer()))return}
    try{
      if(!(await loadMe(session,moiP,prefTot||attendCode))){blockedView("Votre compte existe mais n'a pas encore de rôle ou a été désactivé. Contactez l'administrateur.");readyRes(null);return}
    }catch(e){blockedView("Impossible de vérifier votre compte : "+(e&&e.message||e));readyRes(null);return}
    let codeFait=false;
    try{codeFait=await mfaGate()}
    catch(e){blockedView("Double vérification impossible : "+(e&&e.message||e));readyRes(null);return}
    if(attendCode){   // 5.40 : après le code, mêmes règles qu'à l'ouverture
      for(const k in PREF)delete PREF[k];
      if(devOk)prefetch(PREF_ALL);
      if(!(await enregistrer()))return;
      if(!devOk)prefetch(PREF_ALL);
    }else if(codeFait){for(const k in PREF)delete PREF[k];prefetch(PREF_ALL)}
    if(!ME.nom||!ME.prenom){try{await identityView()}catch(e){}}
    DB=makeDB();hideOverlay();addLogout();idleGuard();readyRes(true);setTimeout(()=>maintVerif(),1200);logConnexion();setTimeout(()=>{try{window.dispatchEvent(new Event("nita-pret"))}catch(e){}},0);
  }
  window.PLATFORM={
    db:async()=>(await readyP)?DB:null,
    user:async()=>(await readyP)?makeUser():null,
    downloads:async()=>downloads,
    assets:async()=>(await readyP)?assets:null,
    sample:async()=>null
  };
  const start=()=>boot().catch(async e=>{readyRes(null);if(navigator.onLine!==false&&!(await srvSonde())){hideOverlay();srvAfficher();return}const o=overlay("<h2 style=\"margin:0 0 6px\">L’application n’a pas pu s’ouvrir</h2><p>"+esc(e&&e.message||e)+"</p><p class=\"mu\">Vérifiez votre connexion, puis réessayez. Si le problème continue, prévenez le Service Archivage.</p><div class=\"acts\" style=\"position:static;border:0;padding:0\"><button class=\"pri\" id=\"boot_re\" type=\"button\">Réessayer</button></div>");try{const b=(o&&o.querySelector?o:document).querySelector("#boot_re");if(b)b.onclick=()=>location.reload()}catch(x){}});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();


}catch(e){setTimeout(()=>{throw e})}
/* ---- ancien script intégré n°7 (1/4) ---- */

/* Couche plateforme : un seul point d'entrée vers la base, les utilisateurs, les téléchargements, les fichiers et l'IA.
   Sur Claude : services de la plateforme. Ailleurs (Supabase) : window.PLATFORM = {db,user,downloads,assets,sample} fournis par un module de connexion. */
const PF={use:async k=>{try{if(window.claude&&window.claude.use)return await window.claude.use(k);const f=(window.PLATFORM||{})[k];return f?await f():null}catch(e){return null}}};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* 4.81 – Gabarit HTML sûr par construction : gabarit`<b>${valeur}</b>` échappe toute valeur ; brut(x) marque un fragment déjà sûr.
   À utiliser pour tout nouveau code d'affichage (évite l'oubli d'un esc()). */
const BRUT=Symbol("brut"),brut=x=>({[BRUT]:String(x??"")});
const gabarit=(t,...v)=>t.reduce((o,p,i)=>{const x=v[i-1];return o+(x==null||x===false?"":Array.isArray(x)?x.map(y=>y&&y[BRUT]!=null?y[BRUT]:esc(y)).join(""):x[BRUT]!=null?x[BRUT]:esc(x))+p});
/* 4.81 – Filet d'accessibilité : tout champ sans étiquette reçoit un nom lisible par les lecteurs d'écran (WCAG 4.1.2). */
const A11Y_DEF={checkbox:"Sélectionner",radio:"Choisir",month:"Mois",date:"Date",time:"Heure",number:"Nombre",search:"Rechercher",email:"Adresse e-mail",password:"Mot de passe",file:"Choisir un fichier",color:"Couleur"};
function a11yFix(){try{document.querySelectorAll("select:not([aria-label]):not([aria-labelledby]),textarea:not([aria-label]):not([aria-labelledby]),input:not([type=hidden]):not([aria-label]):not([aria-labelledby])").forEach(e=>{
  if(e.labels&&e.labels.length&&e.labels[0].textContent.trim())return;if(e.title){e.setAttribute("aria-label",e.title);return}
  let n=e.getAttribute("placeholder")||"";if(!n&&e.tagName==="SELECT"){const o=e.options[0];n=o&&!o.value?o.textContent.trim():""}
  if(!n){const p=e.previousElementSibling;if(p&&/^(LABEL|SPAN|B)$/.test(p.tagName))n=p.textContent.trim()}
  if(!n&&e.closest("tr")){const c=e.closest("tr").querySelector("td:not(:has(input)),th");n=c?c.textContent.trim().slice(0,60):""}
  e.setAttribute("aria-label",n||A11Y_DEF[e.type]||"Champ de saisie")})}catch(x){}}
{let a11yT=0;new MutationObserver(()=>{if(!a11yT)a11yT=requestAnimationFrame(()=>{a11yT=0;a11yFix()})}).observe(document.documentElement,{childList:true,subtree:true})}

/* 4.82 – inventaire : vue Tableau (ordinateur) ou Cartes, mémorisée pour chaque utilisateur */
let IVUE=(()=>{try{return localStorage.getItem("arch_ivue")||"tab"}catch(e){return "tab"}})(),LMORE="";
const invTab=()=>IVUE==="tab"&&matchMedia("(min-width:900px)").matches;
function invRow(d,out,pr,flat){const st=d.statut==="detruit"?["er","Détruit"]:out?["wa","En sortie"]:["ok","Disponible"],c=cb(d);
  return `<tr class="ir" data-id="${esc(d.id)}"><td class="it"><button type="button" class="lnk itl" data-a="fiche" data-v="${esc(d.id)}">${esc(d.intitule)}</button>${flat?`<small>${esc(d.direction)} › ${esc(d.service)} · ${esc(d.annee)}</small>`:""}${pr?`<small class="iw">Emprunté par ${esc(pr.demandeur||"–")}${pr.sortie?" depuis le "+fmt(pr.sortie):""}</small>`:""}</td><td class="icote">${esc(d.cote||"–")}</td><td class="inw">${d.mois?esc(d.mois)+" ":""}${esc(d.annee)}</td><td class="inw">${esc(d.type)} · ${esc(d.nb)}</td><td>${esc(d.empl||"–")}</td><td class="ist"><span class="b ${st[0]}">${st[1]}</span>${/b (er|wa)/.test(c)?" "+c:""}</td><td class="ia">${!P.arch&&d.statut==="disponible"?`<button class="sm pri rq" data-a="fdem" data-v="${esc(d.id)}" title="Demander ce document en prêt (date de retour à indiquer)">Prêt</button>`:""}${d.statut==="disponible"?`<button class="sm pri w" data-a="lend" data-v="${esc(d.id)}" title="Prêter / consulter">Prêter</button>`:""}<button class="sm w" data-a="edit" data-v="${esc(d.id)}">Modifier</button></td></tr>`}
/* 4.82 – retard en jours, mois en français, message avec bouton « Annuler » */
const jRet=p=>{const t=new Date(today()+"T12:00:00"),d=new Date((p.prevu||today())+"T12:00:00");return Math.max(1,Math.round((t-d)/864e5))};
const MOIS12=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const moisSel=ym=>{const [y,m]=String(ym||"").split("-"),Y=new Date().getFullYear();return `<select id="rym_m" aria-label="Mois">${MOIS12.map((n,i)=>{const v=String(i+1).padStart(2,"0");return `<option value="${v}"${v===m?" selected":""}>${n}</option>`}).join("")}</select><select id="rym_y" aria-label="Année">${Array.from({length:15},(_,i)=>Y-i).map(v=>`<option${String(v)===y?" selected":""}>${v}</option>`).join("")}</select>`};
function toastAct(t,lab,fn){toast(t);const e=$("#toast");if(!e)return;const b=document.createElement("button");b.type="button";b.className="tact";b.textContent=lab;b.onclick=()=>{e.style.display="none";fn()};e.appendChild(b);clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display="none",8000)}
const COL=new Intl.Collator("fr"),cmp=(a,b)=>COL.compare(String(a),String(b)),OCOL=new Intl.Collator("fr",{ignorePunctuation:true}),ocmp=(a,b)=>OCOL.compare(String(a),String(b));
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>ymd(new Date());
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
/* 5.32 : numéro VERS, PV ou CTRL attribué par le serveur (numero_suivant), jamais deux fois le même même si deux postes enregistrent en même temps */
async function freeNum(c,p,a){const sb=window.GEDSB&&window.GEDSB();if(!sb)throw new Error("Connexion au serveur indisponible : réessayez.");const {data,error}=await sb.rpc("numero_suivant",{p_prefixe:p});if(error)throw error;if(typeof data!=="string"||!data.startsWith(p+"-"))throw new Error("Numéro non attribué par le serveur : réessayez.");return data}
const fmt=d=>d?esc(String(d).split("-").reverse().join("/")):"–";
const TYPES=["Chrono","Carton","Chemise","Volume relié"],MODES=["Consultation sur place","Prêt interne","Remise au service"];
/* 5.41 : accords en nombre (« 1 document », « 3 documents » au lieu de « document(s) »). Un nombre inconnu garde la forme « (s) ». */
function nbDe(v){if(typeof v==="number")return v;const t=String(v??"").replace(/<[^>]*>/g,"").replace(/[\s\u00a0\u202f]/g,"");return /^\d+$/.test(t)?+t:NaN}
function pls(v){const n=nbDe(v);return isNaN(n)?"(s)":Math.abs(n)>1?"s":""}
function accNb(v,t){const n=nbDe(v);if(isNaN(n))return t;t=t.replace(/\(s\)/g,Math.abs(n)>1?"s":"").replace(/\(nt\)/g,Math.abs(n)>1?"nt":"");
  return Math.abs(n)>1?t:t.replace(" ne sont plus disponibles"," n’est plus disponible").replace(" seront mises à jour"," sera mise à jour").replace(" sont exclus : confidentiels"," est exclu : confidentiel").replace(/ sont /g," est ").replace(/ arrivent /g," arrive ").replace(/ restent /g," reste ")}
function nbAcc(v,t){return v+accNb(v,t)}
const APP_VER="28 déc. 2026 – Saisie jamais interrompue, affichage plus fluide, messages toujours visibles 5.45";
document.addEventListener("wheel",e=>{const n=e.target.closest&&e.target.closest(".secnav,.gtabs,.rcnav");if(!n||n.scrollWidth<=n.clientWidth+1||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;n.scrollLeft+=e.deltaY;e.preventDefault()},{passive:false});
let db=null,docs=[],prets=[],membres=[],destr=[],demandes=[],lots=[],versements=[],controles=[],user=null,P={id:null,name:"",email:"",owner:false,admin:false,write:true},tab="dash",f={q:"",dir:"",an:"",typ:"",s:"",st:""};
try{const o=new URLSearchParams(location.search).get("ouvrir");if(["dash","team","adm","pret","inv","ged","recherche"].includes(o)){if(o==="recherche"){window.__rechOuv=1;tab="dash"}else tab=o;if(o==="ged")try{sessionStorage.setItem("nita_gedvue","echanges")}catch(e){}history.replaceState(null,"",location.pathname+location.hash)}}catch(e){}
const LIM0=40,LIMP=80;let lim=LIM0,ready=false;
const GOT=new Set(),T_OUV=Date.now();
const dashPret=()=>ready&&(["prets","demandes","destructions","controles","versements"].every(k=>GOT.has(k))||Date.now()-T_OUV>5000);
setTimeout(()=>{if(tab==="dash")renderFond()},5100);

const NUM=v=>Number.isFinite(+v)?+v:0,ID=v=>String(v??"").replace(/[<>"'&`\\\s]/g,"");
const fixDoc=o=>{o.annee=NUM(o.annee);o.nb=NUM(o.nb);if(o.moves)o.moves=Array.isArray(o.moves)?o.moves.slice(-50).map(m=>({t:String(m&&m.t||'').slice(0,25),de:String(m&&m.de||'').slice(0,120),vers:String(m&&m.vers||'').slice(0,120),nom:String(m&&m.nom||'').slice(0,80)})):[];return o};
const fixPret=o=>{o.par=ID(o.par);o.valideUid=ID(o.valideUid);return o};
const fixDem=o=>{o.par=ID(o.par);o.valPar=ID(o.valPar);return o};
const fixDestr=o=>{o.par=ID(o.par);const a={};for(const k in (o.ap||{}))a[k]=ID(o.ap[k]);o.ap=a;o.items=(o.items||[]).map(i=>({...i,nb:NUM(i.nb),fin:NUM(i.fin)}));return o};
const fixCtl=o=>{o.items=(o.items||[]).map(i=>[ID(i[0]),i[1],i[2]]);const r={};for(const k in (o.res||{})){if(CS[o.res[k]])r[k]=o.res[k]}o.res=r;return o};
const fixVers=o=>{o.lignes=(o.lignes||[]).map(l=>[l[0],NUM(l[1]),l[2],l[3]||"",String(l[4]||"").slice(0,7)]);return o};   /* 4.98 : support (3) et date du document (4) conservés ; 4.99 : « AAAA-MM » ou « AAAA » */
let journal=[];
async function jr(act,label){try{await db.collection("journal").doc().set({t:new Date().toISOString(),par:P.id||"",nom:P.name||"",act,label:String(label||"").slice(0,200)})}catch(e){}}
/* 5.45 : message au-dessus de la fenêtre ouverte (il restait caché derrière sur téléphone) et lu par les lecteurs d’écran */
function toastHaut(e){try{if(!e.showPopover)return;if(!e.popover)e.popover="manual";if(e.matches(":popover-open"))e.hidePopover();e.showPopover()}catch(x){}}
function toastLu(t){const d=$("#dlg");if(!d||!d.open)return;let s=d.querySelector(":scope>.tlu");if(!s){s=document.createElement("span");s.className="tlu";s.setAttribute("role","status");d.append(s)}setTimeout(()=>{s.textContent=t},60)}
function toast(t){const e=$("#toast");e.style.display="block";toastHaut(e);e.textContent=t;toastLu(String(t));e.classList.toggle("err",/erreur|impossible|non autoris|obligatoire|invalide|refus|indiquez|introuvable|déjà|ne peut/i.test(String(t)));e.classList.remove("in");void e.offsetWidth;e.classList.add("in");clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display="none",Math.min(12000,Math.max(4000,String(t).length*60)))}
function fail(e){toast(e&&e.code==="not_granted"?"Modification non autorisée : demandez le droit de contributeur au propriétaire.":"Erreur : "+(e&&e.message||e))}

const ADM=c=>(window.PLATFORM_SB||P.admin||P.owner)?db.collection(c):{onSnapshot(){}};
async function init(){
  try{db=await PF.use("db")}catch(e){db=null}
  if(!db){$("#app").innerHTML='<div class="card">Connexion impossible : actualisez la page ou contactez l’administrateur.</div>';return}
  await initUser();
  if(window.PLATFORM_SB)connSub();
  else if(!(P.admin||P.owner))await visitorGate();
  else connSub();
db.collection('directions').onSnapshot(s=>{refDir=s.docs.map(d=>({id:d.id,...d.data()}));if(tab==='team')renderFond()},fail);db.collection('services').onSnapshot(s=>{refSrv=s.docs.map(d=>({id:d.id,...d.data()}));if(tab==='team')renderFond()},fail);
ADM("copies").onSnapshot(s=>{copies=s.docs.map(d=>({id:d.id,...d.data()}));if(tab==="pret"||tab==="dash")renderFond()},fail);ADM("journal").onSnapshot(s=>{journal=s.docs.map(d=>({id:d.id,...d.data()}));if(tab==="adm")renderFond()},fail);ADM("membres").onSnapshot(s=>{membres=s.docs.map(d=>({id:d.id,...d.data()}));renderFond()},fail);
  ADM("destructions").onSnapshot(s=>{GOT.add("destructions");destr=s.docs.map(d=>fixDestr({id:d.id,...d.data()}));renderFond()},fail);
  ADM("demandes").onSnapshot(s=>{GOT.add("demandes");demandes=s.docs.map(d=>fixDem({id:d.id,...d.data()}));renderFond()},fail);
  ADM("controles").onSnapshot(s=>{GOT.add("controles");controles=s.docs.map(d=>fixCtl({id:d.id,...d.data()}));renderFond()},fail);
  db.collection("versements").onSnapshot(s=>{GOT.add("versements");versements=s.docs.map(d=>fixVers({id:d.id,...d.data()}));renderFond()},fail);
  db.collection("isad").onSnapshot(s=>{isad=s.docs.map(d=>({id:d.id,...d.data()}));if(tab==="isad")renderFond()},()=>{});
  db.collection("lots").onSnapshot(s=>{lots=s.docs.map(d=>({id:d.id,...d.data()}))},fail);
  db.collection("docs").onSnapshot(s=>{ready=true;docs=s.docs.map(d=>fixDoc({id:d.id,...d.data()}));renderFond()},fail);
  ADM("prets").onSnapshot(s=>{GOT.add("prets");prets=s.docs.map(d=>fixPret({id:d.id,...d.data()}));renderFond()},fail);
}

function late(p){return p.statut==="en_cours"&&p.prevu&&p.prevu<today()}
function stats(){
  const units=docs.reduce((n,d)=>n+(+d.nb||0),0),open=prets.filter(p=>p.statut==="en_cours"),nd=docs.filter(d=>d.statut!=="detruit").length;
  return{units,nd,open,late:open.filter(late)};
}

/* 5.14 : portée du chiffre « Documents archivés », demandes à traiter, dernières demandes de l’utilisateur */
function kpiPortee(){if(P.arch||P.obs||P.admin||P.owner)return "tous services confondus";const m=membres.find(x=>x.uid===P.id)||{};return m.perimDir&&!m.perimSrv?"de votre direction":"de votre service"}
function nDemTraiter(){if(P.obs)return demandes.filter(x=>x.statut==="a_valider"||x.statut==="validee").length;
  const v=demandes.filter(demCanVal).length;return v+(P.arch?demandes.filter(x=>x.statut==="validee").length:0)}
/* 5.16 : documents sortis au nom de l'agent ; bouton « J'ai terminé » qui prévient le Service Archivage (e-mail + notification) */
let MS=null,MSt=0,MSb=false;
async function msLoad(force){if(MSb||(!force&&MS&&Date.now()-MSt<60000))return;MSb=true;MSt=Date.now();try{const {data,error}=await gsb().rpc("mes_sorties");if(!error){MS=data||[];if(tab==="pret"||tab==="dash")renderFond()}}catch(e){}finally{MSb=false}}
function msHTML(){if(!window.PLATFORM_SB||P.arch||P.obs)return "";if(!MS){msLoad();return ""}if(!MS.length)return "";const a=MS.filter(x=>!x.fin_le),f=MS.filter(x=>x.fin_le);
  return `<div class="card mspos"><div class="top"><b>Documents en ma possession (${MS.length})</b>${a.length>1?`<button class="sm pri" data-a="msfin" data-v="*">J’ai terminé avec tout</button>`:""}</div>${MS.map(x=>`<div class="mdl"><span class="mdt"><b>${esc(x.doc_label||"Document")}</b><small>${esc(x.mode||"")} · sorti le ${fmt(x.sortie)}${x.prevu?" · retour prévu le "+fmt(x.prevu):""}</small></span>${x.fin_le?'<span class="b ok">Signalé</span>':`<button class="sm" data-a="msfin" data-v="${esc(x.id)}">J’ai terminé</button>`}</div>`).join("")}<div class="mu" style="font-size:12px;margin-top:6px">${f.length?"Le Service Archivage a été prévenu et passera récupérer les documents signalés. ":""}Quand vous avez fini, touchez « J’ai terminé » : le Service Archivage reçoit un e-mail et une notification pour venir les récupérer.</div></div>`}
async function msFin(v){if(!MS)return;const L=(v==="*"?MS.filter(x=>!x.fin_le):MS.filter(x=>x.id===v&&!x.fin_le));if(!L.length)return;
  $("#dlg").innerHTML=`<h2>J’ai terminé</h2><div class="mu">Le Service Archivage sera prévenu (e-mail et notification) pour venir récupérer :</div><ul style="margin:6px 0 8px 18px">${L.map(x=>`<li>${esc(x.doc_label||"Document")}</li>`).join("")}</ul><label for="f_msn">Où récupérer les documents ? (facultatif)</label><input id="f_msn" maxlength="300" placeholder="Ex. : bureau 12, 2e étage ; ou à mon poste jusqu’à 16 h">
  <div class="acts"><button class="pri" data-a="msok">Prévenir le Service Archivage</button><button data-a="close">Annuler</button></div>`;$("#dlg").showModal();MS.sel=L.map(x=>x.id)}
async function msOk(){const ids=(MS&&MS.sel)||[];if(!ids.length)return;const b=$("#dlg .pri");if(b)b.disabled=true;
  try{const {data,error}=await gsb().rpc("signaler_fin_utilisation",{p_ids:ids,p_note:String(($("#f_msn")||{}).value||"").trim().slice(0,300)});if(error)throw new Error(error.message||"Erreur");
    $("#dlg").close();toast(data?"Le Service Archivage est prévenu : il passera récupérer "+(data>1?"les documents":"le document")+".":"Déjà signalé.");await msLoad(true)}
  catch(e){if(b)b.disabled=false;fail(e)}}
function mesDem(){if(P.arch||P.obs)return "";const L=demandes.filter(x=>x.par===P.id).sort((a,b)=>(b.creeLe||"").localeCompare(a.creeLe||"")||String(b.id).localeCompare(String(a.id)));if(!L.length)return "";
  const st=x=>x.statut==="refusee"||x.statut==="annulee"?"er":x.statut==="validee"||x.statut==="traitee"?"ok":"wa";
  return `<div class="card mdem"><div class="top"><b>Mes dernières demandes</b><span class="mu">${L.length} au total</span></div>${L.slice(0,3).map(x=>`<div class="mdl"><span class="mdt"><b>${esc(dItems(x).length>1?dItems(x).length+" documents":x.docLabel||"Document")}</b><small>${x.mode==="Copie scannée"?"Reproduction":"Consultation"} · demandée le ${fmt(x.creeLe)}</small></span><span class="b ${st(x)}">${x.statut==="traitee"?(x.mode==="Copie scannée"?"Délivrée":"Traitée"):DST[x.statut]||esc(x.statut)}</span></div>`).join("")}<div class="acts"><button class="sm pri" data-a="tab" data-v="pret">Voir l’historique</button></div></div>`}
function salut(){
  if(!P.name&&!P.email)return "";const h=new Date().getHours(),g=(h>=6&&h<15)?"Bonjour":"Bonsoir",nm=P.name&&P.name!==P.email?P.name:"";
  const dt=new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  return `<div class="sal hx"><div><div class="hxe">Tableau de bord · ${esc(P.fn||"")}</div><div class="g">${g}${nm?` <b>${esc(nm)}</b>`:""}</div></div><div class="dt"><span class="rclive" aria-hidden="true"></span>${esc(dt)}</div></div>`;
}
function qui(s){
  if(!s.open.length)return "";
  const g=new Map();s.open.forEach(p=>{const k=(p.demandeur||"–")+"|"+(p.service||"");const o=g.get(k)||{n:p.demandeur||"–",sv:p.service||"",c:0,d:"",late:0};o.c++;if(!o.d||(p.sortie||"")<o.d)o.d=p.sortie||"";if(late(p))o.late++;g.set(k,o)});
  const L=[...g.values()].sort((a,b)=>b.c-a.c);
  return `<div class="card"><b>Documents actuellement en sortie</b><div class="mu">${s.open.length} document${pls(s.open.length)} chez ${L.length} personne${pls(L.length)}</div><div class="qrl">${L.slice(0,8).map(o=>`<div class="qr"><span class="av sf" aria-hidden="true">${esc(String(o.n).trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase()||"–")}</span><span class="qn"><b>${esc(o.n)}</b><small>${[o.sv?esc(o.sv):"",o.d?"depuis le "+fmt(o.d):""].filter(Boolean).join(" · ")}</small></span><span class="qc"><span><b>${o.c}</b> doc.</span>${o.late?`<span class="b er">${o.late} en retard</span>`:""}</span></div>`).join("")}</div>${L.length>8?`<div class="mu">… et ${nbAcc(L.length-8," autre(s)")}</div>`:""}<div class="acts"><button class="sm pri" data-a="pvgo">Voir les sorties</button></div></div>`;
}
function yearChart(){
  const by={};docs.forEach(d=>{if(d.statut!=="detruit"&&d.annee)by[d.annee]=(by[d.annee]||0)+1});
  const ys=Object.keys(by).map(Number).sort((a,b)=>a-b);if(ys.length<2)return "";
  let a=ys[0];const z=ys[ys.length-1],SPAN=innerWidth<420?8:innerWidth<520?11:24;if(z-a>SPAN)a=z-SPAN;const L=[];for(let y=a;y<=z;y++)L.push([y,by[y]||0]);
  const mx=Math.max(1,...L.map(x=>x[1])),step=L.length>16?5:L.length>8?2:1,top=L.reduce((m,x)=>x[1]>m[1]?x:m,L[0]),old=ys.filter(y=>y<a).reduce((n,y)=>n+by[y],0);
  return `<h2>Entrées par année</h2><div class="card ych"><div class="mu" style="margin-bottom:8px">Nombre d’entrées d’inventaire selon l’année du document${old?` (${old} entrée${pls(old)} antérieure${pls(old)} à ${a} non affichée${pls(a)})`:""}. Touchez une année pour voir ses documents.</div><div class="ycw">${L.map(([y,n])=>`<button class="ycb${y===top[0]?" ymx":""}" data-a="yr" data-v="${esc(y)}" aria-label="${y} : ${n} entrée${pls(n)}" data-t="${y} · ${n} entrée${n>1?"s":""}"><span class="ycv">${y===top[0]?n:""}</span><span class="ycp"><i style="height:${n?Math.max(2,n/mx*100):0}%"></i></span><span class="ycl">${(z-y)%step===0?(L.length>12||innerWidth<380?"’"+String(y).slice(2):y):""}</span></button>`).join("")}</div></div>`;
}
function countUp(){
  const el0=document.querySelectorAll(".kpis .kpi b");if(!el0.length)return;
  const anim=!matchMedia("(prefers-reduced-motion: reduce)").matches && countUp._last!=="dash";
  countUp._last="dash";
  el0.forEach(el=>{
    const raw=el.getAttribute("data-raw")||el.textContent.trim();el.setAttribute("data-raw",raw);
    const t=parseInt(String(raw).replace(/[^0-9]/g,""),10);
    if(!isFinite(t))return;
    const fin=t.toLocaleString("fr-FR");
    if(!anim||t<=0){el.textContent=fin;return}
    const d=680,s=performance.now();
    (function tick(n){const p=Math.min(1,(n-s)/d),e=1-Math.pow(1-p,3);el.textContent=Math.round(t*e).toLocaleString("fr-FR");if(p<1)requestAnimationFrame(tick);else el.textContent=fin})(s);
  });
}
function dash(){
  const s=stats(),by={};
  docs.forEach(d=>by[d.direction]=(by[d.direction]||0)+(+d.nb||0));
  const max=Math.max(1,...Object.values(by));
  clLoad();const me=membres.find(x=>x.uid===P.id),pr=CL.actif&&me&&PERIM_ROLES.includes(me.fonction)?(me.perimDir?"Inventaire de votre périmètre : "+perimTxt(me):"Votre compte n’est rattaché à aucun service : demandez-le au Service Archivage."):"";
  return `${salut()}${pr?`<div class="card" style="padding:10px 14px"><span class="mu">${esc(pr)}</span></div>`:""}<button type="button" class="qsb" data-a="cmdk" aria-label="Rechercher partout"><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="qst">Rechercher un document, une cote, un fichier…</span><span class="kb">Ctrl K</span></button>
  <div class="row qa"><button class="pri w" data-a="new">+ Nouvelle entrée</button><button class="w" data-a="lend" title="Sortie directe : remettre tout de suite un document à un agent présent">Remise directe</button><button class="rq" data-a="dem" title="Demander une consultation">Consultation</button>${P.arch?"":'<button class="rq" data-a="demcopie" title="Demander une reproduction (copie scannée)" aria-label="Demander une reproduction">Reproduction</button>'}<button class="w" data-a="copie" title="Délivrer une copie scannée d’un document">Délivrer une copie</button></div>
  ${rcCarte()}${typeof gTrDash==="function"?gTrDash():""}
  ${!dashPret()?`<div class="skl" aria-busy="true" aria-label="Chargement des données"><div class="kpis">${'<div class="kpi sk" style="height:96px"></div>'.repeat(P.stf?4:2)}</div><div style="min-height:110vh"><div class="sk" style="height:22px;width:40%;margin:20px 0 10px"></div><div class="sk" style="height:52px"></div><div class="sk" style="height:52px"></div><div class="sk" style="height:52px"></div><div class="sk" style="height:140px;margin-top:16px"></div></div></div>`:dashCorps(s,by,max)}`;
}
function dashCorps(s,by,max){return `${ready&&!docs.length?'<div class="card"><b>Pour démarrer</b><div class="mu">1. « + Nouvelle entrée » pour saisir un premier document, ou « Importer » (onglet Inventaire) pour charger un fichier Excel.<br>2. Classez chaque entrée dans une catégorie de conservation.<br>3. « Remise directe » enregistre la remise immédiate d’un document (prêt ou consultation).</div></div>':""}<div class="kpis">
  <button class="kpi" data-a="tab" data-v="inv"><b>${s.nd}</b><span class="mu">Documents archivés<small class="kps">${kpiPortee()}</small></span></button>
  ${P.stf?(n=>`<button class="kpi" data-a="tab" data-v="pret"><b style="color:${n&&!P.obs?"var(--wa,#b26a00)":"inherit"}">${n}</b><span class="mu">${P.obs?"Demandes en cours":"Demandes à traiter"}</span></button>`)(nDemTraiter()):""}
  ${P.stf?`<button class="kpi" data-a="pvgo"><b>${s.open.length}</b><span class="mu">Sorties en cours</span></button>
  <button class="kpi${s.late.length?" kpil":""}" data-a="pvgo"><b style="color:${s.late.length?"var(--er)":"inherit"}">${s.late.length}</b><span class="mu">En retard</span></button>`:P.dem?(n=>`<button class="kpi" data-a="tab" data-v="pret"><b>${n}</b><span class="mu">Mes demandes en cours</span></button>`)(demandes.filter(x=>x.par===P.id&&(x.statut==="a_valider"||x.statut==="validee")).length):""}</div>
  ${P.arch?"":msHTML()}${mesDem()}${todo()}${coursCarte()}${P.stf?qui(s):""}${P.stf&&nEchu()?`<div class="card late"><b>${nbAcc(nEchu()," entrée(s)")} à éliminer</b><div class="mu">Échéance dépassée selon le calendrier de conservation.</div><div class="acts"><button class="sm pri" data-a="tab" data-v="cons">Voir</button></div></div>`:""}${yearChart()}<h2>Unités par direction</h2>`+(Object.keys(by).sort(cmp).map(k=>`<div>${esc(k)} <span class="mu">(${by[k]})</span></div><div class="bar"><i style="width:${by[k]/max*100}%"></i></div>`).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun document encore dans l’inventaire.</div><button class="sm pri w" data-a="new">+ Nouvelle entrée</button></div></div>')
  +(P.stf&&s.late.length?`<h2 style="margin-top:16px">Retours en retard (${s.late.length})</h2>`+s.late.slice(0,5).map(pretCard).join("")+(s.late.length>5?`<div class="acts"><button class="sm pri" data-a="pvgo">Voir les ${s.late.length} retours en retard</button></div>`:""):"")+topStats()+(window.PLATFORM_SB?`<section class="sgl sgx" aria-label="Suggestions"><div class="sgxi" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg></div><div class="sgxt"><b>Une idée ou un problème ?</b><span>Écrivez au Service Archivage : idée d’amélioration, problème rencontré ou question. La réponse vous arrive par e-mail.</span></div><button type="button" class="sgxb" data-a="sgopen">Écrire au Service Archivage</button></section>`:"")+`<p class="mu" style="font-size:12px;text-align:center;margin-top:18px">Archives NITA · version ${APP_VER}<br>© 2026 NITA SA – Service Archivage. Tous droits réservés.</p>`;
}

const SK=new WeakMap();
let skPrep=null;function skPrepare(){if(skPrep===docs||!docs.length)return;skPrep=docs;const a=docs;let i=0;
  const step=dl=>{if(skPrep!==a)return;const t=performance.now();while(i<a.length&&performance.now()-t<12)skey(a[i++]);if(i<a.length)(window.requestIdleCallback||setTimeout)(step,{timeout:500});else sortedDocs()};
  (window.requestIdleCallback||setTimeout)(step,{timeout:1500})}
const skey=d=>{let k=SK.get(d);if(k===undefined){k=" "+norm([d.intitule,d.cote,d.mots,d.direction,d.service,d.empl,d.obs,d.annee,d.mois].join(" "))+" ";SK.set(d,k)}return k};
/* Recherche par mots : sans accents ni majuscules, espaces en trop ignorés, ordre des mots libre, « salaires » trouve aussi « salaire » */
const sword=w=>w.length>3&&w.endsWith("s")?w.slice(0,-1):w;
function filtered(){
  const ws=norm(f.q).split(" ").filter(Boolean).map(sword);
  return docs.filter(d=>(!f.dir||d.direction===f.dir)&&(!f.srv||d.service===f.srv)&&(!f.an||String(d.annee)===f.an)&&(!f.typ||d.type===f.typ)&&(!f.st||(f.st==="sortie"?d.statut==="en_pret":f.st==="detruit"?d.statut==="detruit":d.statut!=="en_pret"&&d.statut!=="detruit"))&&(!ws.length||ws.every(w=>skey(d).includes(w))));
}
/* Inventaire trié une seule fois par jeu de données et par mode de tri : chaque frappe ne fait plus que filtrer. */
let SRT={d:null,s:null,a:null};
function sortedDocs(){
  const m=f.s||"";if(SRT.d===docs&&SRT.s===m)return SRT.a;
  const SORTS={cote:(x,y)=>cmp(x.cote||"",y.cote||""),recent:(x,y)=>y.annee-x.annee||cmp(x.intitule,y.intitule),titre:(x,y)=>cmp(x.intitule,y.intitule)};let a;
  if(SORTS[m])a=[...docs].sort(SORTS[m]);
  else{
    const rank=k=>{const u=[...new Set(docs.map(d=>d[k]))].sort(ocmp),r=new Map();let n=0;u.forEach((v,i)=>{if(i&&ocmp(u[i-1],v)!==0)n++;r.set(v,n)});return r};
    const rd=rank("direction"),rs=rank("service"),K=new Map(),tk=d=>{let v=K.get(d);if(v===undefined){v=tkOf(d);K.set(d,v)}return v};
    a=[...docs].sort((x,y)=>rd.get(x.direction)-rd.get(y.direction)||rs.get(x.service)-rs.get(y.service)||x.annee-y.annee||(tk(x)-tk(y))||NCOL.compare(String(x.intitule),String(y.intitule)));
  }
  SRT={d:docs,s:m,a};return a;
}
let LQ={d:null,sig:"",ws:[],a:[]};
function listHTML(from,rowsOnly){
  from=from||0;const TV=invTab();
  const flat=f.s==="cote"||f.s==="recent"||f.s==="titre";
  const ws=norm(f.q).split(" ").filter(Boolean).map(sword),nf=!(f.dir||f.srv||f.an||f.typ||f.st||ws.length);
  const sig=[f.dir,f.srv,f.an,f.typ,f.st,f.s||""].join("|"),inc=!nf&&LQ.d===docs&&LQ.sig===sig&&LQ.ws.length&&LQ.ws.every(w=>ws.some(x=>x.includes(w)));
  const a=nf?sortedDocs():(inc?LQ.a:sortedDocs()).filter(d=>(!f.dir||d.direction===f.dir)&&(!f.srv||d.service===f.srv)&&(!f.an||String(d.annee)===f.an)&&(!f.typ||d.type===f.typ)&&(!f.st||(f.st==="sortie"?d.statut==="en_pret":f.st==="detruit"?d.statut==="detruit":d.statut!=="en_pret"&&d.statut!=="detruit"))&&(!ws.length||ws.every(w=>skey(d).includes(w))));
  if(!nf)LQ={d:docs,sig,ws,a};
  if(!a.length)return !ready?'<div class="skl" aria-busy="true" aria-label="Chargement des données"><div class="sk" style="height:46px"></div><div class="sk" style="height:46px"></div><div class="sk" style="height:46px"></div><div class="sk" style="height:46px"></div></div>':docs.length?'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun document ne correspond à la recherche.</div></div></div>'+(f.q.trim()&&window.PLATFORM_SB&&!P.lect&&!P.obs?`<div class="card" style="margin-top:6px;border-color:var(--wa)"><b>Vous ne trouvez pas ce document ?</b><div class="mu" style="margin:2px 0 6px">Il est peut-être classé sous un autre intitulé, dans la GED, ou détenu par un autre service. Publiez une recherche : vos collègues et le Service Archivage vous aideront à le localiser.</div><button class="sm pri" data-a="rcdepuis" data-v="${esc(f.q.trim().slice(0,200))}">Publier une recherche « ${esc(f.q.trim().slice(0,60))} »</button></div>`:""):'<p class="mu">L’inventaire est vide. Touchez « + Ajouter » pour saisir une première entrée, ou « Importer » pour charger un fichier Excel.</p>';
  const actPret={};prets.forEach(p=>{if(p.statut==="en_cours"&&p.docId)actPret[p.docId]=p});
  const kk=d=>String(d.annee),pv0=from?a[from-1]:null;
  let hc=!from&&(f.q||f.dir||f.srv||f.an||f.typ||f.st)?`<div class="mu" style="margin:2px 0 4px"><b>${a.length}</b> entrée${pls(a.length)} trouvée${pls(a.length)}</div>`:"",h=TV?"":hc,gch=0,k1=pv0?pv0.direction:"",k2=pv0?pv0.service:"",k3=pv0?kk(pv0):"";
  for(let i=from,n=Math.min(lim,a.length);i<n;i++){const d=a[i];
    if(!flat&&d.direction!==k1){if(TV)gch=1;else h+=`<h3 aria-level="2">${esc(d.direction)}</h3>`;k1=d.direction;k2="";k3=""}
    if(!flat&&d.service!==k2){if(TV)gch=1;else h+=`<h4 aria-level="3">${esc(d.service)}</h4>`;k2=d.service;k3=""}
    const k4=kk(d);if(!flat&&k4!==k3){if(TV)gch=1;else h+=`<h5 aria-level="4">${esc(d.annee)}</h5>`;k3=k4}
    if(TV&&gch){h+=`<tr class="ig"><td colspan="7">${esc(d.direction)} › ${esc(d.service)} · ${esc(d.annee)}</td></tr>`;gch=0}
    const out=d.statut==="en_pret",pr=out?actPret[d.id]:null;
    if(TV){h+=invRow(d,out,pr,flat);continue}
    h+=`<div class="card"><div class="top"><b>${esc(d.intitule)}</b><span class="b ${d.statut==="detruit"?"er":out?"wa":"ok"}">${d.statut==="detruit"?"Détruit":out?"En sortie":"Disponible"}</span></div>
    <div class="mu meta">${flat?`<span class="b">${esc(d.direction)} › ${esc(d.service)} · ${esc(d.annee)}</span>`:""}<span class="b">${esc(d.type)}</span><span>${d.mois?esc(d.mois)+" · ":""}${nbAcc(esc(d.nb)," unité(s)")}</span>${cb(d)}${d.cote?`<span class="mi mc">Cote ${esc(d.cote)}</span>`:""}${d.empl?`<span class="mi me">${esc(d.empl)}</span>`:""}</div>
    ${pr?`<div class="mu" style="color:var(--wa)"><b>Emprunté par ${esc(pr.demandeur||"–")}</b>${pr.service?" ("+esc(pr.service)+")":""}${pr.ref?" · "+esc(pr.ref):""}${pr.sortie?" · sorti le "+fmt(pr.sortie):""}</div>`:""}
    ${d.mots?`<div class="mu">Mots-clés : ${esc(d.mots)}</div>`:""}${d.obs?`<div class="mu">${esc(d.obs)}</div>`:""}
    <div class="acts">${d.statut!=="disponible"?"":`<button class="sm pri w" data-a="lend" data-v="${esc(d.id)}" title="Prêter / consulter"><span class="l1">Prêter / consulter</span><span class="l2">Prêter</span></button>`}<button class="sm" data-a="fiche" data-v="${esc(d.id)}">Fiche</button>${!P.arch&&d.statut==="disponible"?`<button class="sm pri rq" data-a="fdem" data-v="${esc(d.id)}" title="Demander ce document en prêt (date de retour à indiquer)">Prêt</button>`:""}<button class="sm w" data-a="mloc" data-v="${esc(d.id)}" title="Changer l’emplacement"><span class="l1">Emplacement</span><span class="l2">Lieu</span></button><button class="sm w" data-a="edit" data-v="${esc(d.id)}">Modifier</button></div></div>`;
  }
  const more=a.length>lim?`<div class="row" id="lmore"><button data-a="more">Afficher plus (${a.length-lim} restantes)</button></div>`:"";
  if(TV){LMORE=more;if(rowsOnly)return h;return hc+`<table class="itb"><thead><tr><th scope="col">Intitulé</th><th scope="col">Cote</th><th scope="col">Période</th><th scope="col">Support</th><th scope="col">Emplacement</th><th scope="col">Statut</th><th scope="col"><span class="vh0">Actions</span></th></tr></thead><tbody id="itbb">${h}</tbody></table>`+more}
  return h+more;
}
/* Suite de la liste : ajoutée à la fin (sans reconstruire ce qui est déjà affiché), au toucher ou à l’approche du bas de page. */
function listMore(){const l=$("#lst"),m=$("#lmore");if(!l||!m)return;const o=lim;lim+=LIMP;m.remove();const tb=$("#itbb");if(tb&&invTab()){tb.insertAdjacentHTML("beforeend",listHTML(o,1));if(LMORE)l.insertAdjacentHTML("beforeend",LMORE)}else l.insertAdjacentHTML("beforeend",listHTML(o))}
let lmT=0;addEventListener("scroll",()=>{if(lmT||tab!=="inv")return;lmT=requestAnimationFrame(()=>{lmT=0;const m=document.getElementById("lmore");if(m&&m.getBoundingClientRect().top<innerHeight+900)listMore()})},{passive:true});
function inv(){
  const opt=(arr,v,all)=>`<option value="">${all}</option>`+arr.map(x=>`<option ${String(x)===v?"selected":""}>${esc(x)}</option>`).join("");
  const dirs=[...new Set(docs.map(d=>d.direction))].sort(ocmp),srvs=[...new Set(docs.filter(d=>!f.dir||d.direction===f.dir).map(d=>d.service).filter(Boolean))].sort(ocmp),ans=[...new Set(docs.map(d=>String(d.annee)))].sort();
  return `<div class="row"><input id="q" aria-label="Filtrer l’inventaire (intitulé, cote, mot-clé…)" placeholder="${matchMedia("(max-width:599px)").matches?"Intitulé, cote, mot-clé…":"Filtrer l’inventaire : intitulé, cote, mot-clé…"}" value="${esc(f.q)}">${micB("q")}
  <button class="pri w qadd" data-a="new" aria-label="Ajouter une entrée">+<span class="qadd-l"> Ajouter</span></button></div>
  <div class="row tools"><button class="adm" data-a="imp">Importer</button><details class="mnu"><summary>Exporter et imprimer</summary><div class="mnul"><button class="adm" data-a="exp">Inventaire Excel</button><button class="w" data-a="labs">Étiquettes</button><button data-a="invpdf">Liste PDF</button><button class="adm" data-a="backup">Sauvegarde Excel</button><button class="adm" data-a="bag" title="Inventaire complet en Dublin Core et CSV, avec empreintes SHA-256 (BagIt, ISO 14721)">Paquet d’archives (BagIt)</button></div></details><span class="ivs" role="group" aria-label="Affichage de l’inventaire"><button type="button" class="${IVUE==="tab"?"on":""}" data-a="ivue" data-v="tab" aria-pressed="${IVUE==="tab"}">Tableau</button><button type="button" class="${IVUE==="tab"?"":"on"}" data-a="ivue" data-v="cartes" aria-pressed="${IVUE!=="tab"}">Cartes</button></span></div>
  <div class="row filt"><select id="fd" aria-label="Filtrer par direction"${f.dir?' class="on"':""}>${opt(dirs,f.dir,"Directions")}</select><select id="fv" aria-label="Filtrer par service"${f.srv?' class="on"':""}>${opt(srvs,f.srv||"","Services")}</select><select id="fa" aria-label="Filtrer par année"${f.an?' class="on"':""}>${opt(ans,f.an,"Années")}</select><select id="ft" aria-label="Filtrer par support"${f.typ?' class="on"':""}>${opt(TYPES,f.typ,"Supports")}</select><select id="fe" aria-label="Filtrer par statut"${f.st?' class="on"':""}><option value="">Statut : tous</option><option value="dispo" ${f.st==="dispo"?"selected":""}>Disponibles</option><option value="sortie" ${f.st==="sortie"?"selected":""}>En sortie</option><option value="detruit" ${f.st==="detruit"?"selected":""}>Détruits</option></select><select id="fs" aria-label="Ordre de tri"><option value="">Tri : groupé</option><option value="cote" ${f.s==="cote"?"selected":""}>Tri : cote</option><option value="recent" ${f.s==="recent"?"selected":""}>Tri : récent</option><option value="titre" ${f.s==="titre"?"selected":""}>Tri : intitulé</option></select>${(f.q||f.dir||f.srv||f.an||f.typ||f.st)?'<button type="button" class="sm lnk frst" data-a="freset">Réinitialiser les filtres</button>':""}</div>
  <div id="lst"${docs.length>5000?' class="lourd"':""}>${listHTML()}</div>`;
}

function pretCard(p){
  const op=p.statut==="en_cours";
  return `<div class="card ${late(p)?"late":""}"><div class="top"><b>${tab==="pret"?`<input type="checkbox" class="psel" value="${esc(p.id)}" ${PS.has(p.id)?"checked":""} aria-label="Sélectionner cette sortie" style="margin-right:8px;vertical-align:middle">`:""}${esc(p.docLabel)}</b><span class="b ${p.statut==="annule"?"er":op?(late(p)?"er":"wa"):"ok"}">${p.statut==="annule"?"Annulée":op?(late(p)?"En retard · J+"+jRet(p):"En cours"):"Rendu"}</span></div>
  <div class="mu">${esc(p.demandeur)} (${esc(p.service)}) · ${esc(p.mode)}</div>${op&&p.finLe?`<div class="pfin"><b>Terminé : à récupérer</b> · signalé le ${fmt(String(p.finLe).slice(0,10))}${String(p.finLe).length>10?" à "+esc(String(p.finLe).slice(11,16)):""}${p.finNote?" · « "+esc(p.finNote)+" »":""}</div>`:""}
  <div class="mu">Sortie ${fmt(p.sortie)} · retour prévu ${fmt(p.prevu)}${p.retour?" · rendu le "+fmt(p.retour):""}${p.valide?" · validé par "+esc(p.valide):""}${p.valideUid?` · validé par <span data-uid="${esc(p.valideUid)}"></span>`:""}${p.par?` · saisi par <span data-uid="${esc(p.par)}"></span>`:""}</div>
  <div class="acts">${op?`<button class="sm pri w" data-a="back" data-v="${esc(p.id)}">Enregistrer le retour</button>${P.arch?`<button class="sm w" data-rs="${esc(p.grp||p.id)}">Relancer l’emprunteur</button>`:""}<button class="sm w lnk dg" data-a="canpret" data-v="${esc(p.id)}">Annuler la sortie</button>`:p.statut==="annule"?"":`<button class="sm w" data-a="undo" data-v="${esc(p.id)}">Annuler le retour</button>`}${(dm=>dm?`<button class="sm" data-a="ddet" data-v="${esc(dm.id)}">Voir la demande</button>`:"")(demOf(p))}</div></div>`;
}
function grpCard(k,L){
  const o=L.filter(p=>p.statut==="en_cours"),p0=L[0],lt=o.some(late),c={};
  L.forEach(p=>{const t=p.type||"Autre";c[t]=(c[t]||0)+1});
  const bd=o.length?(lt?'<span class="b er">En retard</span>':'<span class="b wa">En cours</span>'):'<span class="b ok">Rendu</span>';
  return `<div class="card ${lt?"late":""}"><div class="top"><b>${esc(p0.ref||"Sortie")} · ${L.length} documents</b>${bd}</div>
  <div class="mu">${esc(p0.demandeur)} (${esc(p0.service)}) · ${esc(p0.mode)} · ${Object.entries(c).map(([t,n])=>n+" "+esc(t)).join(", ")}</div>
  <div class="mu">Sortie ${fmt(p0.sortie)} · retour prévu ${p0.prevu?fmt(p0.prevu):"non précisé"}${p0.valide?" · validé par "+esc(p0.valide):""}${p0.par?` · saisi par <span data-uid="${esc(p0.par)}"></span>`:""}${o.length&&o.length<L.length?` · ${nbAcc(L.length-o.length," déjà rendu(s)")}`:""}</div>
  <details style="margin-top:6px"><summary class="mu" style="cursor:pointer">Voir les ${L.length} documents</summary>${L.map(p=>`<div class="row" style="justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid var(--bd)"><span>${esc(p.titre||p.docLabel)} <span class="mu">${esc(p.type||"")}${p.annee?" · "+esc(p.annee):""}</span></span>${p.statut==="en_cours"?`<button class="sm w" data-a="back" data-v="${esc(p.id)}">Rendre</button>`:`<span class="mu">rendu ${fmt(p.retour)} <button class="sm w" data-a="undo" data-v="${esc(p.id)}">Annuler</button></span>`}</div>`).join("")}</details>
  <div class="acts"><button class="sm pri" data-a="bon" data-v="${esc(k)}">Bon de sortie (PDF)</button>${o.length?`<button class="sm w" data-a="entree" data-v="${esc(k)}">Entrée / retour (${o.length})</button>`:""}${o.length&&P.arch?`<button class="sm w" data-rs="${esc(k)}">Relancer l’emprunteur</button>`:""}${[...new Set(L.map(p=>p.refEntree).filter(Boolean))].map(r=>`<button class="sm" data-a="bone" data-v="${esc(r)}">Bon d’entrée ${esc(r)}</button><button class="sm w" data-a="undoent" data-v="${esc(r)}">Annuler l’entrée ${esc(r)}</button>`).join("")}</div></div>`;
}
function cards(arr,full,lim){
  const seen=new Set(),out=[],G=new Map();prets.forEach(p=>{if(p.grp){const l=G.get(p.grp);l?l.push(p):G.set(p.grp,[p])}});let n=0;
  for(const p of arr){const k=p.grp||p.id;if(seen.has(k))continue;seen.add(k);n++;if(lim&&n>lim)continue;const L=p.grp?(G.get(k)||[p]):[p];out.push(p.grp&&L.length>1?grpCard(k,L):pretCard(p))}
  if(lim&&n>lim)out.push(`<button class="w100" data-a="prmore" data-v="${lim===PRO?"o":"h"}" style="width:100%;margin:6px 0">Afficher plus (${n-lim} de plus)</button>`);
  return out.join("");
}
let PRL=40,PRO=60;
let pq="",pv="";
const pmatch=p=>!pq||norm([p.docLabel,p.demandeur,p.service,p.mode,p.ref].join(" ")).includes(norm(pq));
function pbody(){
  if(!ready&&!prets.length)return '<div class="skl" aria-busy="true" aria-label="Chargement des prêts"><div class="sk" style="height:22px;width:35%;margin:16px 0 10px"></div><div class="sk" style="height:64px"></div><div class="sk" style="height:64px"></div><div class="sk" style="height:64px"></div></div>';
  const a=[...prets].filter(pmatch).sort((x,y)=>(y.sortie||"").localeCompare(x.sortie||"")),o=a.filter(p=>p.statut==="en_cours"),og=new Set(o.map(p=>p.grp).filter(Boolean)),h=a.filter(p=>p.statut!=="en_cours"&&!(p.grp&&og.has(p.grp)));
  if(pv==="cours")return pretTable(o);
  return `<h2>En cours (${o.length})</h2>${cards(o,0,PRO)||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucune sortie en cours : tous les documents sont rangés.</div><button class="sm w" data-a="lend">Enregistrer une sortie directe</button></div></div>'}
  <h2 style="margin-top:16px">Registre (${h.length})</h2>${cards(h,0,PRL)||'<p class="mu">Registre vide.</p>'}${P.arch?cjHTML():""}`;
}
function pret(){
  if(!P.stf)return `<div class="row"><button class="pri rq" data-a="dem">Demander une consultation</button><button class="rq" data-a="demcopie">Demande de reproduction (copie scannée)</button></div>${msHTML()}${mcHTML()}${demSec()}`;
  return `<div class="row"><button class="pri rq" data-a="dem">Demander une consultation</button>${P.arch?"":`<button class="rq" data-a="demcopie">Demande de reproduction (copie scannée)</button>`}<button class="w" data-a="lend">Remise directe d’un document</button></div>${P.arch?"":msHTML()+mcHTML()}${demSec()}
  ${(o=>o.length&&P.arch?(n=>`<div class="card ${n?"late":""}" style="margin:8px 0"><div class="top stk"><span><b>Relance des emprunteurs par e-mail</b><span class="mu" style="display:block">${nbAcc(new Set(o.map(rsCle)).size," emprunteur(s)")} · ${o.length} document${pls(o.length)} en sortie${n?` · <b style="color:var(--er)">${n} en retard</b>`:""}. Écrivez à un seul emprunteur ou à tous en même temps.</span></span><button class="sm pri w" data-rs="">Relancer par e-mail</button></div></div>`)(o.filter(late).length):"")(prets.filter(p=>p.statut==="en_cours"))}
  <div class="row seg" role="group" aria-label="Affichage des prêts"><button class="${pv==="cours"?"pri":""}" aria-pressed="${pv==="cours"}" data-a="pvw" data-v="cours">Documents en prêt (${prets.filter(p=>p.statut==="en_cours").length})</button><button class="${pv===""?"pri":""}" aria-pressed="${pv===""}" data-a="pvw" data-v="">Tout l’historique</button></div>
  <input id="pq" placeholder="Rechercher (demandeur, service, document, mode…)" value="${esc(pq)}" style="margin:8px 0"><div id="psb">${psBarHtml()}</div><div id="plst">${pbody()}</div>`;
}

let rqT=0,qT=0;
let rLast=0,rqF=0;
/* 5.45 – Redessin fluide : ce qui arrive en arrière-plan (changement d’un collègue, chiffre relu) passe par renderFond().
   1. Écran identique : rien n’est redessiné. 2. Quelqu’un saisit : on attend (12 s sans frappe, ou sortie du champ). 3. Sinon on redessine
   en gardant le curseur, le texte pas encore enregistré, les blocs ouverts et la position des tableaux. */
const RD={h:"",t:"",fond:false,att:0,use:-1e6,SAIS:"input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select",
  LIB:/^(ps|pf|au_q|mt_msg|mt_fin|mt_prev|rm_on|rm_em|ra_per|ra_date|rz_\w+)$/}; /* champs lus seulement à l’enregistrement : leur texte n’existe que dans la page */
const rdSaisie=()=>{const a=document.activeElement;return !!(a&&a.matches&&a.matches(RD.SAIS)&&!a.readOnly&&$("#app").contains(a)&&performance.now()-RD.use<12000)};
for(const v of ["focusin","input","keydown","pointerdown"])document.addEventListener(v,e=>{const t=e.target;if(t&&t.matches&&t.matches(RD.SAIS))RD.use=performance.now()},{passive:true,capture:true});
document.addEventListener("focusout",()=>{if(RD.att){clearTimeout(RD.att);RD.att=setTimeout(()=>{RD.att=0;renderFond()},250)}});
/* data-t : heure du dernier appui, posée par la page (js/lancement.js) */
const rdCle=e=>{const c=e.id&&e.id.startsWith("rz_")?e.closest(".rcform"):null,z=c&&c.querySelector('[data-rc="zsave"]');return e.id?"#"+e.id+(z?"/"+z.dataset.v:""):e.tagName+JSON.stringify({...e.dataset,t:0})+(e.placeholder||e.name||"")};
const rdBloc=d=>d.id||((d.querySelector("summary")||d).textContent||"").replace(/\d+/g,"").trim().slice(0,80);
const rdPareil=(o,tag,k)=>[...o.querySelectorAll(tag)].filter(e=>rdCle(e)===k);
function rdPrendre(o){const g={v:{},d:{},x:[],f:null},a=document.activeElement;
  for(const e of o.querySelectorAll("input[id],textarea[id],select[id]"))if(RD.LIB.test(e.id)){const c=e.type==="checkbox",m=c?e.checked!==e.defaultChecked:e.tagName==="SELECT"?[...e.options].some(x=>x.selected!==x.defaultSelected)&&!(e.selectedIndex===0&&![...e.options].some(x=>x.defaultSelected)):e.value!==e.defaultValue;if(m)g.v[rdCle(e)]=c?e.checked:e.value}
  for(const d of o.querySelectorAll("details"))if(d.__o!==undefined&&d.open!==d.__o)g.d[rdBloc(d)]=d.open;
  o.querySelectorAll(".tb,.rcsc").forEach((e,i)=>{if(e.scrollLeft)g.x.push([i,e.scrollLeft])});
  if(a&&a!==o&&o.contains(a)){const k=rdCle(a);g.f={k,tag:a.tagName,i:rdPareil(o,a.tagName,k).indexOf(a),s:null};try{if(a.selectionStart!=null)g.f.s=[a.selectionStart,a.selectionEnd,a.selectionDirection]}catch(e){}if(a.matches(RD.SAIS)&&a.tagName==="INPUT")g.f.n=a}
  return g}
function rdRendre(o,g){
  for(const e of o.querySelectorAll("input[id],textarea[id],select[id]")){const k=rdCle(e);if(k in g.v){if(e.type==="checkbox")e.checked=g.v[k];else e.value=g.v[k]}}
  for(const d of o.querySelectorAll("details")){d.__o=d.open;const k=rdBloc(d);if(k in g.d)d.open=g.d[k]}
  if(g.x.length){const T=o.querySelectorAll(".tb,.rcsc");for(const [i,x] of g.x)if(T[i])T[i].scrollLeft=x}
  if(!g.f)return;let e=rdPareil(o,g.f.tag,g.f.k)[Math.max(0,g.f.i)];if(!e||e.disabled)return;
  /* nombre, date : le navigateur ne permet pas de replacer le curseur ; on remet le champ lui-même (sa position est gardée) */
  const n=g.f.n;if(n&&!g.f.s&&n.type===e.type&&!e.readOnly){if(n.value!==e.value)n.value=e.value;n.defaultValue=e.defaultValue;e.replaceWith(n);e=n}
  e.focus({preventScroll:true});if(g.f.s)try{e.setSelectionRange(...g.f.s)}catch(x){}}
function renderFond(){if(rqT||rqF)return;RD.fond=true;planifier()}
function render(){bkSchedule();RD.fond=false;planifier()}
function planifier(){if(rqT||rqF)return;const go=()=>{rqT=0;rqF=requestAnimationFrame(()=>{rqF=0;rLast=performance.now();render0()})};if(performance.now()-rLast<200)rqT=setTimeout(go,40);else go()}
function renderNow(){bkSchedule();RD.fond=false;if(rqT){clearTimeout(rqT);rqT=0}if(rqF){cancelAnimationFrame(rqF);rqF=0}rLast=performance.now();render0()}
/* En-têtes de page : titre + phrase d'explication courte */
const PH={isad:["Description archivistique","Norme ISAD(G) : du fonds aux dossiers, instrument de recherche et export EAD."],ia:["Assistant IA","Questions sur l’inventaire, les prêts et les échéances ; classement assisté."],ged:["GED","Gestion électronique des documents : dépôt, recherche, consultation et journal."],lettres:["Lettres et fiches","Courrier départ du Service Archivage : modèles, numérotation, PDF avec QR code et registre."],recus:["Gestion des reçus","Cartons de reçus archivés, collecte des sacs par zone, zones et rapports."],vers:["Versements","Dossiers transmis par les services : reçus, contrôlés puis acceptés dans l’inventaire."],pret:["Prêts et consultations","Sorties, retours et demandes de consultation."],cons:["Conservation","Échéances, éliminations et calendrier de conservation."],rap:["Rapports","Rapports à générer, imprimer ou exporter vers Excel."],team:["Équipe","Comptes, rôles et périmètres, demandes d’accès."],adm:["Administration","Santé du système, sauvegardes, journaux, organisation et maintenance des données."],inv:["Inventaire","Toutes les entrées : filtres, prêt, fiche et emplacement."]};
const phd=t=>`<div class="phd hx"><span class="phi" aria-hidden="true">${navIco(t)}</span><div><div class="hxe">Archives NITA · Service Archivage</div><h2>${esc(PH[t][0])}</h2><div class="mu">${esc(PH[t][1])}</div></div></div>`;
/* État vide : icône, phrase, action */
const empty=(ico,titre,txt,btn)=>`<div class="card empty"><span class="phi" aria-hidden="true">${navIco(ico)}</span><b>${esc(titre)}</b><div class="mu">${esc(txt)}</div>${btn||""}</div>`;
/* ---- 4.74 : pages vides, pagination des registres ---- */
const vide=(t,btn)=>`<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>${t}</div>${btn||""}</div></div>`;
/* registres : tout est chargé (par paquets de 1 000), puis affiché page par page – plus aucune liste coupée sans le dire */
async function toutLire(f,max=20000){let out=[];for(let a=0;a<max;a+=1000){const {data,error}=await f().range(a,a+999);if(error)throw error;out=out.concat(data||[]);if(!data||data.length<1000)break}return out}
const PG={},PGR={cj:()=>render(),isad:()=>render(),ctl:()=>render(),empl:()=>chkList("empl"),
  rc:()=>{const o=$("#rclist");if(o)o.innerHTML=rcListeCorps()},sg:()=>{const o=$("#sgbox");if(o)o.innerHTML=sgCorps()},ac:()=>{const o=$("#acbox");if(o)o.innerHTML=acCorps()}};
function pgRend(k,L,fn,n){const s=PG[k]||(PG[k]={p:0,n:n||50}),np=Math.max(1,Math.ceil(L.length/s.n));if(s.p>np-1)s.p=np-1;if(s.p<0)s.p=0;
  const a=s.p*s.n,b=Math.min(L.length,a+s.n),items=L.slice(a,b).map(fn).join("");
  if(L.length<=s.n&&s.n===(n||50))return items;
  const barre=bas=>`<div role="navigation" class="pg${bas?" pg-bas":""}" aria-label="Pagination${bas?" (bas de liste)":""} – ${esc(k)}" data-pgz="${esc(k)}"><span class="pgi">${a+1} à ${b} sur ${L.length}</span><span class="pgb"><button type="button" class="sm" data-pgk="${esc(k)}" data-pgv="prev" ${s.p?"":"disabled"} aria-label="Page précédente">‹ Précédente</button><span class="pgn">${s.p+1} / ${np}</span><button type="button" class="sm" data-pgk="${esc(k)}" data-pgv="next" ${s.p<np-1?"":"disabled"} aria-label="Page suivante">Suivante ›</button></span><select data-pgk="${esc(k)}" aria-label="Nombre de lignes par page">${[...new Set([n||50,25,50,100])].sort((x,y)=>x-y).map(x=>`<option value="${x}"${x===s.n?" selected":""}>${x} par page</option>`).join("")}</select></div>`;
  return barre(0)+items+(b-a>8?barre(1):"")}
function pgMaj(k,haut){const f=PGR[k.split(":")[0]];if(f)f();else render();
  if(haut)requestAnimationFrame(()=>requestAnimationFrame(()=>{const n=document.querySelector(`.pg[data-pgz="${CSS.escape(k)}"]`);if(n)n.scrollIntoView({block:"start",behavior:"smooth"})}))}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button[data-pgk]");if(!b||b.disabled)return;e.preventDefault();const k=b.dataset.pgk,s=PG[k];if(!s)return;s.p+=b.dataset.pgv==="next"?1:-1;pgMaj(k,true)});
document.addEventListener("change",e=>{const t=e.target;if(!t.matches||!t.matches("select[data-pgk]"))return;const k=t.dataset.pgk,s=PG[k];if(!s)return;s.n=+t.value||50;s.p=0;pgMaj(k,true)});
/* ---- 4.74 : erreurs inattendues : message discret, signalement en un geste au Service Archivage ---- */
(function(){let vu=0,env=0,nt=0;const NT={};
  /* 5.10 : chaque erreur inattendue est aussi notée discrètement pour le bulletin technique du lundi (5 fois au plus par message, 20 par session) */
  function noter(msg,pile){try{if(!window.PLATFORM_SB||typeof gsb!=="function"||!gsb()||nt>=20)return;const k=msg.slice(0,120);NT[k]=(NT[k]||0)+1;if(NT[k]>5)return;nt++;
    const ecran=((typeof tab!=="undefined"?tab:"")+" · v"+APP_VER.split(" ").pop()+" · "+((navigator.userAgent.match(/iPhone|iPad|Android|Windows|Mac OS X|Linux/)||[""])[0])).slice(0,80);
    gsb().rpc("erreur_noter",{p_message:msg.slice(0,300),p_pile:(pile||"").slice(0,800),p_ecran:ecran,p_version:APP_VER.split(" ").pop()}).then(()=>{},()=>{})}catch(e){}}
  const IGN=/ResizeObserver|Script error|AbortError|TimeoutError|NetworkError|Failed to fetch|Load failed|cancel|NotAllowedError|play\(\)|JWT|session/i;
  function montrer(msg,pile){noter(msg,pile);const t=Date.now();if(t-vu<60000||document.getElementById("errbx"))return;vu=t;
    const b=document.createElement("div");b.id="errbx";b.setAttribute("role","alert");
    b.innerHTML=`<div><b>Un problème est survenu</b><div class="mu">L’action n’a peut-être pas abouti : vous pouvez réessayer${window.PLATFORM_SB?", et signaler le problème pour qu’il soit corrigé":""}.</div></div><div class="eb-a">${window.PLATFORM_SB?'<button class="sm pri" type="button" data-k="sig">Signaler</button>':""}<button class="sm" type="button" data-k="no">Fermer</button></div>`;
    document.body.appendChild(b);const fermer=()=>b.remove();b.querySelector('[data-k="no"]').onclick=fermer;setTimeout(fermer,20000);
    const s=b.querySelector('[data-k="sig"]');if(s)s.onclick=async()=>{if(env>=3){toast("Déjà signalé : merci.");return fermer()}env++;s.disabled=true;
      try{const ecran=((typeof tab!=="undefined"?tab:"")+" · v"+APP_VER.split(" ").pop()+" · "+((navigator.userAgent.match(/iPhone|iPad|Android|Windows|Mac OS X|Linux/)||[""])[0])).slice(0,80);
        const {error}=await gsb().rpc("suggestion_envoyer",{p_type:"probleme",p_texte:("Erreur détectée automatiquement par l’application : "+msg+(pile?"\n"+pile:"")).slice(0,1900),p_ecran:ecran});if(error)throw error;
        toast("Merci : le problème a été transmis au Service Archivage.")}catch(x){toast("Signalement impossible : "+(x.message||x))}fermer()}}
  addEventListener("error",e=>{const m=String(e.message||"");if(!m||IGN.test(m))return;if(e.filename&&e.filename.indexOf(location.origin)!==0)return;montrer(m,String(e.error&&e.error.stack||"").split("\n").slice(0,4).join("\n"))});
  addEventListener("unhandledrejection",e=>{const r=e.reason,m=String(r&&r.message||r||"");if(!m||IGN.test(m))return;montrer(m,String(r&&r.stack||"").split("\n").slice(0,4).join("\n"))});
})();
/* ---- 4.74 : mode maintenance (réglage par l'administrateur dans Administration) ---- */
function maintHTML(){if(!P.admin||!window.PLATFORM_SB)return "";const e=window.MAINT||{actif:false},f=new Date(Date.now()+3600000),loc=new Date(f.getTime()-f.getTimezoneOffset()*60000).toISOString().slice(0,16);
  return `<h2 style="margin-top:16px">Mode maintenance</h2><div class="card">${e.actif?`<div class="em-note"><b>Maintenance en cours</b>${e.fin?" jusqu’à "+esc(window.maintFin(e)):""}${e.message?"<br>"+esc(e.message):""}</div><div class="mu" style="margin-top:6px">Seuls les administrateurs ont accès à l’application.</div><div class="acts" style="position:static;border:0;padding:0;margin:10px 0 0"><button class="pri" data-a="maintoff">Terminer la maintenance</button></div>`
  :`<div class="mu">Pendant une maintenance (passage à l’offre Pro, changement d’adresse, grosse importation…), seuls les administrateurs accèdent à l’application ; les autres voient l’écran « Application en maintenance », qui se rouvre tout seul à la fin. Le serveur bloque lui-même l’accès aux données. Une maintenance oubliée s’arrête d’elle-même 12 heures après l’heure de fin prévue.</div>
  <label for="mt_msg">Message affiché aux utilisateurs</label><textarea id="mt_msg" rows="2" maxlength="300">Opération technique sur l’application.</textarea>
  <label for="mt_fin">Fin prévue</label><input id="mt_fin" type="datetime-local" value="${loc}">
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-weight:500"><input type="checkbox" id="mt_prev" checked style="width:auto;min-height:0;margin:0"> Prévenir les utilisateurs par e-mail et notification, au début et à la fin</label>
  <div class="acts" style="position:static;border:0;padding:0;margin:10px 0 0"><button class="pri" data-a="mainton">Activer le mode maintenance</button></div>`}</div>`}
async function maintRegler(on){try{let msg="",fin=null,prev=true;const dl=d=>new Date(d).toLocaleString("fr-FR",{dateStyle:"full",timeStyle:"short"});
    if(on){msg=(($("#mt_msg")||{}).value||"").trim();const v=($("#mt_fin")||{}).value;fin=v?new Date(v).toISOString():null;prev=!!(($("#mt_prev")||{}).checked);
      if(fin&&new Date(fin)<new Date()){toast("L’heure de fin doit être dans le futur.");return}
      if(!(await ask("Activer le mode maintenance ?\n\nSeuls les administrateurs pourront utiliser l’application"+(fin?" jusqu’au "+dl(fin):"")+". Les autres utilisateurs verront l’écran « Application en maintenance »"+(prev?" et seront prévenus.":"."),"Activer")))return}
    else if(!(await ask("Terminer la maintenance ?\n\nL’application redeviendra accessible à tous, et les utilisateurs seront prévenus.","Terminer")))return;
    const {data,error}=await gsb().rpc("maintenance_regler",{p_actif:on,p_message:msg,p_fin:fin,p_prevenir:on?prev:true});if(error)throw error;
    const nb=data&&data.prevenus?" · "+data.prevenus+accNb(data.prevenus," utilisateur(s) prévenu(s)"):"";
    toast((on?"Mode maintenance activé":"Maintenance terminée")+nb+".");
    if(window.maintVerif)await window.maintVerif();render()}catch(e){toast("Impossible : "+(e.message||e))}}
/* ---- 5.02 : code chargé à la demande (outils d’administration) : un agent ne lit pas ce code au démarrage ----
   index.html déclare chaque module par <link rel="nita-module" data-mod="…" href="js/….js?v=…" integrity="sha384-…"> :
   le navigateur ne le télécharge pas ; il est ajouté à la page au premier usage, avec son empreinte SRI. */
const MODS={};
/* 5.13 : onglet « Reçus » (module chargé à la demande, réservé au Service Archivage et à l'observateur) */
function recusTab(){if(typeof window.recusView==="function")return window.recusView();
  modCharger("recus").then(()=>{if(tab==="recus")render()}).catch(()=>toast("Le module des reçus n’a pas pu se charger. Rechargez la page."));
  return '<div class="kpis"><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div></div><div class="sk" style="height:160px"></div>'}
/* 5.20 : courriers numérotés depuis plus de 2 jours et pas encore signés (original à joindre), au plus une requête par minute */
let LTN=0,LTNt=0;
async function ltCompte(){if(Date.now()-LTNt<60000)return;LTNt=Date.now();
  try{const {count,error}=await gsb().from("lettres").select("id",{count:"exact",head:true}).eq("statut","numerotee").lt("numerote_le",new Date(Date.now()-2*864e5).toISOString());if(error)throw error;const n=count||0;if(n!==LTN){LTN=n;if(tab==="dash")renderFond()}}catch(e){}}
/* 5.19 : onglet « Lettres et fiches » (module chargé à la demande, Service Archivage et observateur en lecture) */
function lettresTab(){if(typeof window.lettresView==="function")return window.lettresView();
  modCharger("lettres").then(()=>{if(tab==="lettres")render()}).catch(()=>toast("Le module des lettres n’a pas pu se charger. Rechargez la page."));
  return '<div class="sk" style="height:180px"></div>'}
/* 5.18 : « Petits cours d’archivage » (module chargé à la demande, préparé quand le navigateur est libre) */
function coursCarte(){if(!window.PLATFORM_SB)return "";if(typeof window.crsCarteHTML==="function")return `<div id="crswrap">${window.crsCarteHTML()}</div>`;
  (window.requestIdleCallback||setTimeout)(()=>modCharger("cours").then(()=>{const o=document.getElementById("crswrap");if(o&&window.crsCarteHTML)o.innerHTML=window.crsCarteHTML()}).catch(()=>{}),{timeout:2500});
  return '<div id="crswrap"><div class="card crs"><b>Petits cours d’archivage</b><div class="mu">Fiches d’une minute pour bien archiver.</div><div class="acts"><button class="sm pri" data-a="cours">Commencer</button></div></div></div>'}
function coursAct(a,v,b){modCharger("cours").then(()=>window.crsAct(a,v,b)).catch(()=>toast("Les cours n’ont pas pu se charger. Rechargez la page."))}
function modCharger(nom){if(MODS[nom])return MODS[nom];
  const l=document.querySelector('link[rel="nita-module"][data-mod="'+nom+'"]');if(!l)return Promise.reject(new Error("module "+nom+" absent"));
  return MODS[nom]=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=l.getAttribute("href");const ig=l.getAttribute("integrity");if(ig)s.integrity=ig;s.async=false;
    s.onload=()=>ok(true);s.onerror=()=>{delete MODS[nom];s.remove();ko(new Error("chargement du module "+nom+" impossible"))};document.head.appendChild(s)})}
/* 5.35 : GED chargée à la demande (onglet ouvert, bouton touché, ou navigateur libre après le premier écran) */
function gedEstPret(){return typeof gedView==="function"}
function gedPret(){return gedEstPret()?Promise.resolve(true):modCharger("ged")}
function gedTab(){if(gedEstPret())return gedView();
  gedPret().then(()=>{if(tab==="ged")render()}).catch(()=>toast("La GED n’a pas pu se charger. Vérifiez la connexion, puis réessayez."));
  return '<div class="sk" style="height:46px"></div><div class="kpis"><div class="sk" style="height:76px"></div><div class="sk" style="height:76px"></div></div><div class="sk" style="height:220px"></div>'}
async function modOutils(fn){if(typeof doImp!=="function"){toast("Chargement des outils…");try{await modCharger("outils")}catch(e){return toast("Chargement impossible : vérifiez la connexion, puis réessayez.")}}return fn()}
/* onglet actif et pastilles du menu */
function pastilles(){
  const badge=v=>{let n=0;if(v==="ged")n+=window.GNEW||0;if(v==="pret"){if(P.arch)n+=prets.filter(p=>p.statut==="en_cours"&&late(p)).length+demandes.filter(x=>x.statut==="validee").length;if(P.val)n+=demandes.filter(demCanVal).length}else if(P.arch&&v==="cons")n=0;else if(P.arch&&v==="vers")n=versements.filter(x=>x.statut==="a_controler"||x.statut==="propose").length;return n};
  let nTot=0;document.querySelectorAll("nav button[data-v]").forEach(b=>{b.classList.toggle("on",b.dataset.v===tab);if(!b.dataset.l)b.dataset.l=b.textContent;const n=badge(b.dataset.v);nTot+=n;const h=navH(b,n);if(b._h!==h){b.innerHTML=h;b._h=h}});navMore();navSync();requestAnimationFrame(toolsFade);
  /* pastille sur l’icône de l’application installée (iPhone, Android, ordinateur) */
  if(nTot!==window.__nTot){window.__nTot=nTot;try{if(navigator.setAppBadge)nTot?navigator.setAppBadge(nTot):navigator.clearAppBadge()}catch(e){}}
}
function render0(){
  const fond=RD.fond;RD.fond=false;
  if(ready&&docs.length>5000)skPrepare();
  if(tab==="inv"&&document.activeElement&&document.activeElement.id==="q"&&$("#lst")){$("#lst").innerHTML=listHTML();RD.h="";return}
  if(tab==="ged"&&G.view==="docs"&&!G.vchg&&document.activeElement&&document.activeElement.id==="gq"&&$("#glist")){if(gedEstPret()){$("#glist").innerHTML=gedList();RD.h="";return}}
  if(tab==="pret"&&document.activeElement&&document.activeElement.id==="pq"&&$("#plst")){$("#plst").innerHTML=pbody();fillNames();RD.h="";return}
  if(render0.dk!==docs||render0.ok!==orgDirs().length+"|"+orgSrvs().length){render0.dk=docs;render0.ok=orgDirs().length+"|"+orgSrvs().length;
  $("#dl_dir").innerHTML=orgDirs().map(x=>`<option value="${esc(x)}">`).join("");
  $("#dl_srv").innerHTML=orgSrvs().map(x=>`<option value="${esc(x)}">`).join("");
  $("#dl_emp").innerHTML=[...new Set(docs.map(d=>d.empl).filter(Boolean))].sort((a,b)=>cmp(a,b)).map(x=>`<option value="${esc(x)}">`).join("")}
  if(!db)return;
  applyRole();
  if(fond&&RD.t===tab&&rdSaisie()){pastilles();if(!RD.att)RD.att=setTimeout(()=>{RD.att=0;renderFond()},1500);return}
  const app=$("#app"),h=(PH[tab]&&tab!=="recus"&&tab!=="lettres"&&tab!=="ged"?phd(tab):"")+(tab==="dash"?dash():tab==="inv"?inv():tab==="pret"?pret():tab==="cons"?cons():tab==="recus"?recusTab():tab==="lettres"?lettresTab():tab==="vers"?vers():tab==="rap"?rapports():tab==="isad"?isadView():tab==="ia"?iaView():tab==="fic"?(tab="dash",dash()):tab==="ged"?gedTab():tab==="adm"?adminView():team());
  const pareil=fond&&RD.t===tab&&RD.h===h;
  if(!pareil){const g=RD.t===tab?rdPrendre(app):{v:{},d:{},x:[],f:null};app.innerHTML=h;RD.h=h;RD.t=tab;rdRendre(app,g)}
  {const fb=$("#fab");if(fb)fb.style.visibility=tab==="dash"||tab==="inv"?"":"hidden"}
  pastilles();
  if((P.arch||P.obs)&&!render0.mr){render0.mr=1;setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>{modCharger("recus").catch(()=>{});modCharger("lettres").catch(()=>{})},{timeout:6000}),4000)}
  if(window.PLATFORM_SB&&P.id&&!MODS.ged&&!render0.mg){render0.mg=1;setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>gedPret().then(()=>{if(tab==="dash")renderFond()}).catch(()=>{}),{timeout:4000}),/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)?3500:1500)}
  if(P.admin&&!MODS.outils&&!render0.mo){render0.mo=1;setTimeout(()=>(window.requestIdleCallback||setTimeout)(()=>modCharger("outils").catch(()=>{}),{timeout:5000}),6000)}
  if(P.admin&&(!SVG||Date.now()-SVG.t>6e5))svgLoad().then(()=>{if(tab==="dash")renderFond()});
  if(P.admin&&window.PLATFORM_SB&&(!INSC||Date.now()-INSC.t>3e5))inscLoad().then(ch=>{if(ch&&(tab==="dash"||tab==="team"))renderFond()});
  fillNames();if(tab==="dash"&&!pareil)countUp();if(tab==="team")inscRender();if(tab==="adm")bkRender();if(tab==="ia"){iaPaint();iaPaintSug()}
  if(hashId){const d=docs.find(x=>x.id===hashId);if(d){hashId="";openFiche(d.id)}}
}

const inp=(k,l,v="",x="")=>`<label for="f_${k}">${l}</label><input id="f_${k}" value="${esc(v)}" ${x}>`;
function openDoc(id){
  const d=docs.find(x=>x.id===id)||{};
  $("#dlg").innerHTML=`<h2>${id?"Modifier le document":"Nouveau document"}</h2>
  ${inp("direction","Direction (niveau 1)",d.direction,'list="dl_dir"')}${inp("service","Service (niveau 2)",d.service,'list="dl_srv"')}<div class="row adm"><button type="button" class="sm" data-a="qdir">+ Nouvelle direction</button><button type="button" class="sm" data-a="qsrv">+ Nouveau service</button></div>
  ${inp("annee","Année (niveau 3)",d.annee||new Date().getFullYear(),'type="number" inputmode="numeric"')}${inp("mois","Mois (facultatif)",d.mois)}
  <label for="f_cat">Catégorie (calendrier de conservation)</label><select id="f_cat"><option value="">À définir</option>${CAL.map(c=>`<option value="${esc(c[0])}" ${c[0]===d.cat?"selected":""}>${esc(c[1])} (${c[2]?c[2]+" ans":"permanent"})</option>`).join("")}</select><div class="mu">L’année saisie est celle du déclencheur : production, clôture de l’exercice, échéance du contrat…</div>
  <label for="f_gel">Destruction suspendue (litige, audit)</label><select id="f_gel"><option value="">Non</option><option value="1" ${d.gel?"selected":""}>Oui</option></select>${inp("intitule","Intitulé du document (niveau 4, ordre alphabétique)",d.intitule)}
  <label for="f_type">Support (niveau 5)</label><select id="f_type">${TYPES.map(t=>`<option ${t===d.type?"selected":""}>${t}</option>`).join("")}</select>
  ${inp("nb","Nombre d’unités",d.nb||1,'type="number" inputmode="numeric" min="1"')}${inp("cote","Cote du plan de classement (auto si vide)",d.cote)}
  ${inp("empl","Emplacement (armoire, étagère…)",d.empl,'list="dl_emp"')}${inp("mots","Mots-clés (documents stratégiques)",d.mots)}${inp("obs","Observations",d.obs)}
  <div class="acts"><button class="pri" data-a="savedoc" data-v="${esc(id||"")}">Enregistrer</button>${id?"":`<button data-a="saveagain">Enregistrer + suivante</button>`}${id&&(P.admin||P.owner)?`<button style="color:var(--er)" data-a="deldoc" data-v="${esc(id)}">Supprimer cette entrée</button>`:""}<button data-a="close">Annuler</button></div>`;
  $("#dlg").showModal();
}
const ini=s=>s.split(/\s+/).filter(w=>w.length>2).map(w=>w[0]).join("").toUpperCase()||s.slice(0,2).toUpperCase();
/* Cotes : sigles courts (direction-service-année-numéro), mots de liaison ignorés */
const STOPW=new Set(["de","des","du","la","le","les","et","en","au","aux","a"]),sigW=s=>String(s||"").replace(/[\/,.;:()&]/g," ").split(/\s+/).map(w=>w.replace(/^[ldLD][’']/,"")).filter(w=>w&&!STOPW.has(w.toLowerCase()));
const sigDir=s=>{const n=norm(s);if(n.includes("affaires juridiques"))return "DAJR";if(n.includes("clientele"))return "DCL";return sigW(s).map(w=>w[0]).join("").toUpperCase()||"X"};
const sigSrv=s=>{const n=norm(s);if(/(^| )ong( |$)/.test(n))return "ONG";const w=sigW(s).filter((x,i)=>!(i===0&&/^service$/i.test(x)));if(!w.length)return "SRV";return w.length===1?norm(w[0]).replace(/ /g,"").slice(0,3).toUpperCase():w.map(x=>x[0]).join("").toUpperCase()};
/* Règle de cote (14/11/2026) : SIGLE DU SERVICE - ANNÉE - NUMÉRO (3 chiffres, ordre chronologique) */
const SIGCOTE={"service ressources humaines":"RH","service gestion des contrats":"CTR","service recouvrement":"REC","service archives":"ARC","service finance et comptabilite":"FC","service liquidite":"LIQ","service commercial des grandes entreprises":"GE","service gestion des ong":"ONG","service paiement marchand":"PM","services partenaires":"PAR","service pole international":"INT","service reclamation et charge clientele":"CLI","service qualite":"QUA","service communication":"COM","service animation et sponsoring":"ANS","service design graphique":"DSG","service exploitation":"EXP","service travaux":"TRV","service conformite":"CNF","service lutte contre le blanchiment et financement du terrorisme":"LBC","service controle":"CTL","service lutte contre la fraude":"FRD","service audit interne":"AUD","service dg":"DG","service secretariat":"SEC","service attache de direction":"ATD","service dga":"DGA","service achat":"ACH","service logistique":"LOG"};
const sigCote=s=>SIGCOTE[norm(s)]||sigSrv(s);
const cotePre=d=>`${sigCote(d.service)}-${esc(d.annee)}-`;
async function saveDoc(id){
  const g=k=>$("#f_"+k).value.trim();
  const o={direction:g("direction"),service:g("service"),annee:+g("annee"),mois:g("mois"),cat:g("cat"),gel:g("gel")==="1",intitule:g("intitule"),type:g("type"),nb:Math.max(1,+g("nb")||1),cote:g("cote"),empl:g("empl"),mots:g("mots"),obs:g("obs")};
  if(!o.direction||!o.service||!o.intitule||!o.annee)return toast("Direction, service, année et intitulé sont obligatoires.");
  if(o.annee<1900||o.annee>new Date().getFullYear()+1)return toast("Année invalide : saisissez une année entre 1900 et "+(new Date().getFullYear()+1)+".");
  if(!id&&docs.some(d=>norm(d.direction)===norm(o.direction)&&norm(d.service)===norm(o.service)&&+d.annee===o.annee&&norm(d.intitule)===norm(o.intitule))&&!await ask("Une entrée identique existe déjà. L’ajouter quand même ?"))return;
  const cAuto=!o.cote,pre=cAuto?cotePre(o):"",cSuiv=l=>pre+String(1+l.reduce((m,c)=>String(c||"").startsWith(pre)?Math.max(m,+String(c).slice(pre.length)||0):m,0)).padStart(3,"0");
  if(cAuto)o.cote=cSuiv(docs.filter(d=>d.id!==id).map(d=>d.cote));
  // la fenêtre se ferme tout de suite : la liste est déjà à jour, le serveur confirme en arrière-plan
  const ecrire=()=>id?db.doc("docs/"+id).update(o):db.collection("docs").doc().set({...o,statut:"disponible"});let w=ecrire();$("#dlg").close();
  try{/* 5.43 : cote prise au même instant par un autre poste : numéro suivant relu sur le serveur, sans rien ressaisir */
    for(let essai=0;;essai++){try{await w;break}catch(e){if(!cAuto||essai>3||!e||e.code!=="23505"||typeof gsb!=="function"||!gsb())throw e;
      const r=await gsb().from("documents").select("c:data->>cote").eq("collection","docs").like("data->>cote",pre+"%").limit(1000);if(r.error)throw e;o.cote=cSuiv((r.data||[]).map(x=>x.c).concat(o.cote));w=ecrire()}}
    jr(id?"Entrée modifiée":"Entrée créée",`${o.intitule} (${o.annee}, ${o.service})`)}catch(e){toast("Enregistrement annulé : "+(e&&e.code==="not_granted"?"modification non autorisée.":(e&&e.message||e)))}
}
/* ---- Fluidité : clés de recherche et tris mis en cache (recalculés seulement quand l'inventaire change) ---- */
const DKC=new WeakMap();
function srchKey(d){let k=DKC.get(d);if(k===undefined){k=norm([d.intitule,d.cote,d.direction,d.service,d.annee,d.type,d.empl,d.mots,d.mois].join(" "));DKC.set(d,k)}return k}
function memoDocs(fn){let ref=null,val=null;return()=>{if(ref!==docs){ref=docs;val=fn()}return val}}
const lsSorted=memoDocs(()=>{const k=d=>norm((d.direction||"")+" \u0001"+(d.service||"")+" \u0001"+(d.intitule||""));return lsAv().map(d=>[k(d),d]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(x=>x[1])});
const dispSorted=memoDocs(()=>docs.filter(d=>d.statut==="disponible").sort((x,y)=>ocmp(x.direction,y.direction)||ocmp(x.service,y.service)||x.annee-y.annee||tcmp(x,y)));
const LS=new Set();let lsT=0;
/* 5.37 : numéro de bon de sortie (BS) attribué par le serveur, comme VERS, PV et CTRL : jamais deux fois le même */
function lsRef(){return freeNum("prets","BS")}
function lsAv(){return docs.filter(d=>d.statut==="disponible"&&d.ctl!=="absent")}
function lsList(){
  const q=norm(($("#ls_q")||{}).value||""),t=($("#ls_t")||{}).value||"",w=q.split(" ").filter(Boolean);
  const a=lsSorted().filter(d=>(!t||d.type===t)&&(!w.length||(k=>w.every(x=>k.includes(x)))(srchKey(d))));
  const sh=a.slice(0,80);
  $("#ls_lst").innerHTML=sh.map(d=>`<label class="lsr"><input type="checkbox" class="lsc" value="${esc(d.id)}" ${LS.has(d.id)?"checked":""}><span><b>${esc(d.intitule)}</b> <span class="mu">${esc(d.type||"")} · ${esc(d.annee||"")} · ${esc(d.direction||"")} › ${esc(d.service||"")}${d.cote?" · "+esc(d.cote):""}</span></span></label>`).join("")||'<div class="vide"><span class="vdi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg></span><div><div>Aucun document disponible pour ce filtre.</div></div></div>';
  $("#ls_more").textContent=a.length>80?`${a.length} résultats : affinez la recherche (80 affichés).`:`${a.length} résultat${pls(a.length)}.`;
  $("#ls_all").dataset.ids=sh.map(d=>d.id).join(",");
}
function lsCount(){
  const c={};LS.forEach(id=>{const d=docs.find(x=>x.id===id);if(d){const k=d.type||"Autre";c[k]=(c[k]||0)+1}});
  $("#ls_cnt").innerHTML=LS.size?`<b>${LS.size}</b> document${pls(LS.size)} sélectionné${pls(LS.size)} : ${Object.entries(c).map(([k,n])=>n+" "+esc(k)).join(", ")}`:'<span class="mu">Aucun document sélectionné.</span>';
}
function openLend(docId){
  if(!lsAv().length)return toast("Aucun document disponible.");
  LS.clear();if(docId)LS.add(docId);
  $("#dlg").innerHTML=`<h2>Sortie / consultation</h2>
  <label>Documents à sortir (cochez un ou plusieurs)</label>
  <div class="row"><input id="ls_q" placeholder="Rechercher un document…" style="flex:2"><select id="ls_t" style="flex:1"><option value="">Tous types</option>${TYPES.map(t=>`<option>${t}</option>`).join("")}</select></div>
  <div class="acts" style="margin:4px 0"><button class="sm" id="ls_all" data-a="lsall">Tout cocher (affichés)</button><button class="sm" data-a="lsnone">Tout décocher</button></div>
  <div id="ls_lst" style="max-height:200px;overflow:auto;border:1px solid var(--bd);border-radius:8px;background:var(--cd);padding:4px"><div class="sk" style="height:150px"></div></div>
  <div class="mu" id="ls_more" style="font-size:12px"></div><div id="ls_cnt" style="margin:6px 0"></div>
  ${inp("dem","Demandeur")}${inp("srv","Service du demandeur",'','list="dl_srv"')}
  <label for="f_mode">Modalité</label><select id="f_mode">${MODES.map(m=>`<option>${m}</option>`).join("")}</select>
  ${inp("val","Demande validée par (chef de service / directeur)")}
  ${inp("sortie","Date de sortie",today(),'type="date"')}${inp("prevu","Retour prévu",plus(7),'type="date"')}
  <label style="display:flex;gap:8px;align-items:center;color:var(--tx)"><input type="checkbox" id="f_nodate" style="width:auto;min-height:0"> Date de retour non précisée</label>
  <div class="acts"><button class="pri" data-a="savelend">Enregistrer la sortie</button><button data-a="close">Annuler</button></div>`;
  const L=$("#dlg");
  $("#ls_q").addEventListener("input",()=>{clearTimeout(lsT);lsT=setTimeout(lsList,150)});
  $("#ls_t").addEventListener("change",lsList);
  $("#ls_lst").addEventListener("change",e=>{const c=e.target;if(c.classList.contains("lsc")){c.checked?LS.add(c.value):LS.delete(c.value);lsCount()}});
  $("#f_nodate").addEventListener("change",e=>{$("#f_prevu").disabled=e.target.checked;if(e.target.checked)$("#f_prevu").value="";else $("#f_prevu").value=plus(7)});
  L.showModal();lsCount();requestAnimationFrame(()=>requestAnimationFrame(()=>{if($("#ls_lst"))lsList()}));
}
/* 5.16 : compte de l'emprunteur (nom identique à celui d'un compte), pour qu'il puisse signaler la fin d'utilisation */
function empUid(n){const k=String(n||"").trim().toLowerCase().replace(/\s+/g," ");if(!k)return "";const L=membres.filter(m=>String(m.name||"").trim().toLowerCase().replace(/\s+/g," ")===k);return L.length===1?(L[0].uid||""):""}
async function saveLend(){
  const g=k=>$("#f_"+k).value.trim(),sel=[...LS].map(id=>docs.find(x=>x.id===id)).filter(d=>d&&d.statut==="disponible");
  if(!sel.length)return toast("Cochez au moins un document.");
  if(!g("dem")||!g("srv"))return toast("Demandeur et service sont obligatoires.");
  if(g("mode")==="Prêt interne"&&!g("val"))return toast("Un prêt interne doit être validé par le chef de service ou le directeur.");
  const nod=$("#f_nodate").checked,prevu=nod?"":g("prevu");
  if(prevu&&g("sortie")&&prevu<g("sortie"))return toast("Le retour prévu ne peut pas précéder la date de sortie.");
  const btn=$("#dlg .pri");if(btn)btn.disabled=true;let ref;try{ref=await lsRef()}catch(e){if(btn)btn.disabled=false;return fail(e)}const grp=ref;
  try{
    for(let i=0;i<sel.length;i+=20){
      await Promise.all(sel.slice(i,i+20).map(async d=>{
        await db.collection("prets").doc().set({docId:d.id,docLabel:`${d.intitule} (${esc(d.annee)}, ${d.service})`,titre:d.intitule||"",type:d.type||"",cote:d.cote||"",annee:d.annee||"",direction:d.direction||"",dservice:d.service||"",ref,grp,demandeur:g("dem"),emp:empUid(g("dem")),service:g("srv"),mode:g("mode"),valide:g("val"),sortie:g("sortie"),prevu,retour:"",statut:"en_cours",par:P.id||""});
        await db.doc("docs/"+d.id).update({statut:"en_pret"});
      }));
    }
    jr(sel.length>1?"Sortie groupée":"Sortie enregistrée",ref+" · "+sel.length+accNb(sel.length," document(s) · ")+g("dem"));
    $("#dlg").innerHTML=`<h2>Sortie enregistrée</h2><p><b>${esc(ref)}</b> : ${sel.length} document${pls(sel.length)} remis à ${esc(g("dem"))} (${esc(g("srv"))}).</p><p class="mu">Retour prévu : ${prevu?fmt(prevu):"non précisé"}.</p><div class="acts"><button class="pri" data-a="bon" data-v="${esc(grp)}">Bon de sortie (PDF)</button><button data-a="close">Fermer</button></div>`;
  }catch(e){if(btn)btn.disabled=false;fail(e)}
}
const grpOf=k=>prets.filter(p=>(p.grp||p.id)===k);
/* ---- Mini générateur PDF (sans dépendance) ---- */
const fmtR=d=>d?String(d).split("-").reverse().join("/"):"–";
function pdfBuild(o){
  const W=595.28,H=841.89,M=40,CW=W-2*M,pages=[];let cur,y;
  /* 5.11 : QR code d'authenticité en bas de chaque page (place réservée au-dessus du pied de page) */
  const BOT=H-M-14-(o.qr?34:0);
  const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const SPC={"’":0x92,"‘":0x91,"“":0x93,"”":0x94,"–":0x96,"—":0x97,"…":0x85,"œ":0x9C,"›":0x3E,"‹":0x3C,"€":0x80};
  const cw=(c,b)=>{let k=c.charCodeAt(0);if(k<32||k>126){const n=c.normalize("NFD")[0].charCodeAt(0);k=n>=32&&n<=126?n:(c==="’"?39:109)}return HW[k-32]*(b?1.06:1)};
  const tw=(t,sz,b)=>{let w=0;for(const c of t)w+=cw(c,b);return w*sz/1000};
  const enc=t=>{let r="";for(const c of t){let k=c.charCodeAt(0);if(k>255||(k>=128&&k<160))k=SPC[c]||63;if(k<32)k=32;const ch=String.fromCharCode(k);r+=(ch==="\\"||ch==="("||ch===")")?"\\"+ch:ch}return r};
  const col=h=>{h=h.replace("#","");return [0,2,4].map(i=>(parseInt(h.substr(i,2),16)/255).toFixed(3)).join(" ")};
  const np=()=>{cur=[];pages.push(cur);y=M};
  const wrap=(t,w,sz,b)=>{const out=[];String(t==null?"":t).split("\n").forEach(par=>{let l="";par.split(/\s+/).forEach(wd=>{if(!wd)return;while(tw(wd,sz,b)>w&&wd.length>1){let i=wd.length;while(i>1&&tw(wd.slice(0,i),sz,b)>w)i--;if(l){out.push(l);l=""}out.push(wd.slice(0,i));wd=wd.slice(i)}const t2=l?l+" "+wd:wd;if(tw(t2,sz,b)>w&&l){out.push(l);l=wd}else l=t2});out.push(l)});return out};
  const T=(t,x,yy,sz,b,c,al,w)=>{if(!t)return;if(al==="c")x+=(w-tw(t,sz,b))/2;else if(al==="r")x+=w-tw(t,sz,b);cur.push(`BT /${b?"F2":"F1"} ${sz} Tf ${col(c||"#111111")} rg ${x.toFixed(2)} ${(H-yy-sz*0.8).toFixed(2)} Td (${enc(t)}) Tj ET`)};
  const R=(x,yy,w,h,c)=>cur.push(`${col(c)} rg ${x.toFixed(2)} ${(H-yy-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const L=(x1,y1,x2,y2,c,lw)=>cur.push(`${lw||0.5} w ${col(c||"#999999")} RG ${x1.toFixed(2)} ${(H-y1).toFixed(2)} m ${x2.toFixed(2)} ${(H-y2).toFixed(2)} l S`);
  const need=h=>{if(y+h>BOT)np()};
  const par=(t,sz,b,c,gap)=>{const ls=wrap(t,CW,sz,b);ls.forEach(l=>{need(sz*1.3);T(l,M,y,sz,b,c);y+=sz*1.3});y+=gap||0};
  const table=(cols,head,rows)=>{
    const sz=8.5,pd=3,draw=(cells,bold,fill,hdr)=>{const ls=cells.map((c,i)=>wrap(c,cols[i].w-2*pd,sz,bold)),h=Math.max(...ls.map(a=>a.length))*sz*1.25+2*pd;need(h+(hdr?0:0));
      if(fill)R(M,y,CW,h,fill);let x=M;cells.forEach((c,i)=>{ls[i].forEach((l,j)=>T(l,x+pd,y+pd+j*sz*1.25,sz,bold,"#111111",cols[i].al,cols[i].w-2*pd));x+=cols[i].w});
      L(M,y+h,M+CW,y+h,"#999999",0.4);let xx=M;for(let i=0;i<=cols.length;i++){L(xx,y,xx,y+h,"#999999",0.4);xx+=(cols[i]||{}).w||0}L(M,y,M+CW,y,"#999999",0.4);y+=h};
    const hd=()=>draw(head,true,"#E6E9F7");hd();
    rows.forEach(r=>{if(r.band){const h=sz*1.25+2*pd;if(y+h*2>BOT){np();hd()}R(M,y,CW,h,"#F3F4F9");T(r.band,M+pd,y+pd,sz,true,"#2B3A8C");L(M,y+h,M+CW,y+h,"#999999",0.4);L(M,y,M,y+h,"#999999",0.4);L(M+CW,y,M+CW,y+h,"#999999",0.4);y+=h}
      else{const ls=r.map((c,i)=>wrap(c,cols[i].w-2*pd,sz,false)),h=Math.max(...ls.map(a=>a.length))*sz*1.25+2*pd;if(y+h>BOT){np();hd()}draw(r,false)}})};
  np();
  let hx=M;if(o.logo){try{const lh=34,lw=lh*o.logo.w/o.logo.h;cur.push(`q ${lw.toFixed(2)} 0 0 ${lh} ${M} ${(H-y-lh).toFixed(2)} cm /Im1 Do Q`);hx=M+lw+10}catch(e){}}
  T("NITA SA – Service Archivage",hx,y+4,10,true,"#555555");T("Niamey, le "+fmtR(today()),hx,y+18,9,false,"#555555");y+=44;
  par(o.titre,17,true,"#2B3A8C",2);
  T("Référence : "+o.ref,M,y,10,true,"#E8561A");y+=18;L(M,y,M+CW,y,"#E8561A",1);y+=8;
  const half=CW/2;for(let i=0;i<o.meta.length;i+=2){const a=o.meta[i],b2=o.meta[i+1],la=wrap(a[0]+" : "+a[1],half-8,9.5,false),lb=b2?wrap(b2[0]+" : "+b2[1],half-8,9.5,false):[],n=Math.max(la.length,lb.length);need(n*13+4);la.forEach((l,j)=>T(l,M,y+j*13,9.5,false));lb.forEach((l,j)=>T(l,M+half,y+j*13,9.5,false));y+=n*13+3}
  y+=6;if(!o.sections){if(!o.simple)par("Total : "+o.items.length+accNb(o.items.length," document(s) — ")+o.recapType,10.5,true,"#111111",4);
  // regroupement année / type
  const yk=a=>a?String(a):"Sans année",ys=[...new Set(o.items.map(i=>yk(i.annee)))].sort((p,q)=>p==="Sans année"?1:q==="Sans année"?-1:p.localeCompare(q,"fr",{numeric:true}));
  const tk=t=>t||"Autre",tyOrder=t=>{const i=o.types.indexOf(t);return i<0?99:i};
  const recap=[];ys.forEach(yr=>{const its=o.items.filter(i=>yk(i.annee)===yr),ts=[...new Set(its.map(i=>tk(i.type)))].sort((p,q)=>tyOrder(p)-tyOrder(q)||p.localeCompare(q,"fr"));ts.forEach(t=>recap.push([yr,t,String(its.filter(i=>tk(i.type)===t).length)]))});
  if(!o.simple){par("Récapitulatif par année et par type",11,true,"#2B3A8C",2);
  table([{w:CW*0.3},{w:CW*0.45},{w:CW*0.25,al:"r"}],["Année","Type","Nombre"],recap);y+=12}
  need(60);par(o.simple?"Document demandé":"Détail des documents",11,true,"#2B3A8C",2);
  const same=o.items.every(i=>i.loc===o.items[0].loc);if(same&&o.items[0].loc)par("Provenance : "+o.items[0].loc,9.5,false,"#111111",4);
  const rows=[];let n=0;ys.forEach(yr=>{const its=o.items.filter(i=>yk(i.annee)===yr),ts=[...new Set(its.map(i=>tk(i.type)))].sort((p,q)=>tyOrder(p)-tyOrder(q)||p.localeCompare(q,"fr"));ts.forEach(t=>{const g=its.filter(i=>tk(i.type)===t).sort((p,q)=>cmp(p.titre||"",q.titre||""));rows.push({band:"Année "+yr+" · "+t+" — "+g.length+accNb(g.length," document(s)")});g.forEach(i=>{n++;rows.push(same?[String(n),i.titre,i.cote||"–",i.etat||""]:[String(n),i.titre,i.cote||"–",i.loc,i.etat||""])})})});
  table(same?[{w:28,al:"r"},{w:300},{w:80},{w:107.28}]:[{w:24,al:"r"},{w:190},{w:60},{w:181},{w:60}],same?["N°","Intitulé","Cote","État"]:["N°","Intitulé","Cote","Direction > Service","État"],rows);y+=10;}else{o.sections.forEach(sc=>{need(50);par(sc.titre,11,true,"#2B3A8C",2);if(sc.rows.length)table(sc.cols,sc.head,sc.rows);else par("Aucune donnée.",9.5,false,"#555555",4);y+=10})}
  if(o.obs){need(30);par("Observations : "+o.obs,9.5,false,"#111111",6)}
  if(o.note){par(o.note,9.5,false,"#444444",8)}
  need(90);y+=30;const sw=CW/o.sign.length;o.sign.forEach((s2,i)=>{L(M+i*sw+8,y,M+(i+1)*sw-8,y,"#333333",0.7);wrap(s2,sw-16,9,false).forEach((l,j)=>T(l,M+i*sw,y+4+j*11,9,false,"#111111","c",sw))});
  const N=pages.length;o._pages=N;pages.forEach((pg,i)=>{cur=pg;
    if(o.qr){const q=o.qr,S=44,X=W-M-S,Y=H-M-30,u=S/q.n;cur.push("0 0 0 rg");for(let r=0;r<q.n;r++)for(let c=0;c<q.n;c++)if(q.m[r*q.n+c])cur.push(`${(X+c*u).toFixed(2)} ${(H-Y-(r+1)*u).toFixed(2)} ${(u+0.02).toFixed(2)} ${(u+0.02).toFixed(2)} re f`);
      L(M,Y-4,W-M,Y-4,"#DDDDDD",0.4);T("Authenticité de ce document",M,Y+2,8.5,true,"#2B3A8C");T("Scannez le QR code ou saisissez le code sur archives-nita.github.io (« Vérifier un document ») :",M,Y+13,7.5,false,"#555555");T("Code : "+q.code,M,Y+24,9,true,"#111111")}
    T("NITA SA – Service Archivage · "+o.ref+" · Page "+(i+1)+" / "+N,M,H-M+8,8,false,"#777777","c",o.qr?CW-56:CW)});
  // assemblage
  const out=[],off=[];let len=0;const push=t=>{out.push(t);len+=t.length};const obj=(i,t)=>{off[i]=len;push(i+" 0 obj\n"+t+"\nendobj\n")};
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");const hasImg=!!o.logo,base=hasImg?7:6,kids=pages.map((_,i)=>(base+2*i)+" 0 R").join(" ");
  obj(1,"<< /Type /Catalog /Pages 2 0 R >>");obj(2,`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  obj(3,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");obj(4,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");obj(5,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>");
  if(hasImg)obj(6,`<< /Type /XObject /Subtype /Image /Width ${o.logo.w} /Height ${o.logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${o.logo.data.length} >>\nstream\n${o.logo.data}\nendstream`);
  pages.forEach((pg,i)=>{const c=pg.join("\n");obj(base+2*i,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${hasImg?" /XObject << /Im1 6 0 R >>":""} >> /Contents ${base+2*i+1} 0 R >>`);obj(base+2*i+1,`<< /Length ${c.length} >>\nstream\n${c}\nendstream`)});
  const tot=base+2*N,xr=len;push(`xref\n0 ${tot}\n0000000000 65535 f \n`);for(let i=1;i<tot;i++)push(String(off[i]).padStart(10,"0")+" 00000 n \n");push(`trailer\n<< /Size ${tot} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`);
  const s3=out.join(""),u=new Uint8Array(s3.length);for(let i=0;i<s3.length;i++)u[i]=s3.charCodeAt(i)&255;return new Blob([u],{type:"application/pdf"});
}
/* 5.11 : document officiel authentifié – un code unique est enregistré au serveur avec l'empreinte du PDF ;
   le QR imprimé ouvre la vérification (application, sans connexion). En cas d'échec (hors connexion…), le PDF est produit sans QR. */
const AUTH_URL="https://archives-nita.github.io/?verifier=";
/* 5.43 : un double appui (même document demandé deux fois en moins de 4 s) rend le même PDF, avec un seul code */
const PDFC={};
function pdfAuth(o,type){let k="";try{k=String(type||"")+"|"+JSON.stringify(o)}catch(e){return pdfAuth0(o,type)}
  const v=PDFC[k];if(v&&Date.now()-v.t<4000)return v.p;const p=pdfAuth0(o,type),x=PDFC[k]={t:Date.now(),p};p.then(()=>{x.t=Date.now();setTimeout(()=>{if(PDFC[k]===x)delete PDFC[k]},4200)},()=>{delete PDFC[k]});return p}
async function pdfAuth0(o,type){
  try{if(!window.PLATFORM_SB||typeof gsb!=="function"||!gsb())throw 0;await libQ();if(!window.qrcode)throw 0;
    const resume={};(o.meta||[]).slice(0,6).forEach(m=>{const k=String(m[0]||"").slice(0,60),v=String(m[1]==null?"":m[1]).slice(0,160);if(k&&v&&!/^[.…\s]*$/.test(v))resume[k]=v});
    const lignes=o.items&&o.items.length?o.items.length:(o.sections||[]).reduce((n,x)=>n+((x.rows||[]).length),0);if(lignes)resume["Lignes du document"]=String(lignes);
    const {data:code,error}=await gsb().rpc("authentifier_reserver",{p_type:String(type||o.titre||"Document"),p_titre:String(o.titre||"Document"),p_ref:String(o.ref||""),p_resume:resume});
    if(error||!code)throw error||0;
    const q=qrcode(0,"M");q.addData(AUTH_URL+encodeURIComponent(code));q.make();const n=q.getModuleCount(),m=new Uint8Array(n*n);for(let r=0;r<n;r++)for(let c=0;c<n;c++)m[r*n+c]=q.isDark(r,c)?1:0;
    o.qr={code,n,m};const blob=pdfBuild(o);
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("");
    const f=await gsb().rpc("authentifier_finaliser",{p_code:code,p_sha256:sha,p_pages:o._pages||null});if(f.error)console.warn("authentification",f.error.message);
    return blob}
  catch(e){delete o.qr;return pdfBuild(o)}
}
/* 5.11 : aperçu d'un PDF dans l'application (sans téléchargement), avec Imprimer et Partager */
let VOIR=null;
async function pdfVoir(blob,titre,fn){
  VOIR={blob,fn:fn||"document.pdf",titre:titre||"Document"};const L2=$("#dlg");L2.classList.add("wide");
  L2.innerHTML=`<h2>${esc(VOIR.titre)}</h2><div class="acts" style="margin-top:0"><button class="pri" data-a="voirprint">Imprimer</button><button data-a="voirshare">Partager ou enregistrer</button><button data-a="close">Fermer</button></div><div id="voir_p" class="mu" aria-live="polite">Ouverture…</div><div id="voir_pg" style="display:flex;flex-direction:column;gap:10px;align-items:center;margin-top:8px"></div>`;
  if(!L2.open)L2.showModal();L2.addEventListener("close",()=>{L2.classList.remove("wide");VOIR=null},{once:true});
  try{const Lb=await gPdfLib(),doc=await Lb.getDocument({data:new Uint8Array(await blob.arrayBuffer()),worker:gPdfWk(Lb),isEvalSupported:false}).promise,box=$("#voir_pg");if(!box)return;
    const wmax=Math.min(820,(box.clientWidth||600));
    for(let p=1;p<=doc.numPages;p++){if(!$("#voir_pg")||VOIR.blob!==blob)break;const pg=await doc.getPage(p),v1=pg.getViewport({scale:1}),sc=wmax/v1.width,dpr=Math.min(2,window.devicePixelRatio||1),vp=pg.getViewport({scale:sc*dpr}),c=document.createElement("canvas");
      c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);c.style.cssText=`width:${Math.floor(vp.width/dpr)}px;max-width:100%;height:auto;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.25)`;c.setAttribute("aria-label","Page "+p);box.appendChild(c);
      await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;const m=$("#voir_p");if(m)m.textContent=doc.numPages+accNb(doc.numPages," page(s)")}
  }catch(e){const m=$("#voir_p");if(m)m.textContent="Aperçu impossible sur cet appareil : utilisez « Partager ou enregistrer » pour l’ouvrir. ("+((e&&e.message)||e)+")"}
}
async function voirPrint(){if(!VOIR)return;const tel=/iPhone|iPad|Android/i.test(navigator.userAgent),f=new File([VOIR.blob],VOIR.fn,{type:"application/pdf"});
  if(tel&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:VOIR.titre});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{const u=URL.createObjectURL(VOIR.blob),fr=document.createElement("iframe");fr.style.cssText="position:fixed;width:1px;height:1px;opacity:0;border:0;right:0;bottom:0";fr.src=u;
    fr.onload=()=>{try{fr.contentWindow.focus();fr.contentWindow.print()}catch(e){window.open(u,"_blank")}setTimeout(()=>{fr.remove();URL.revokeObjectURL(u)},60000)};document.body.appendChild(fr)}catch(e){toast("Impression impossible : "+((e&&e.message)||e))}}
async function voirShare(){if(!VOIR)return;const f=new File([VOIR.blob],VOIR.fn,{type:"application/pdf"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:VOIR.titre});return}catch(e){if(e&&e.name==="AbortError")return}}
  const u=URL.createObjectURL(VOIR.blob),l=document.createElement("a");l.href=u;l.download=VOIR.fn;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function pdfLogo(){
  try{const im=document.querySelector(".hd img");if(!im||!im.complete||!im.naturalWidth)return null;const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(im,0,0);const d=atob(c.toDataURL("image/jpeg",0.92).split(",")[1]);return {w,h,data:d}}catch(e){return null}
}
let BON=null;
function pdfDialog(titre,fn,blob,subject,body){
  BON={blob,fn,subject,body};let em="";try{em=localStorage.getItem("bonMail")||""}catch(e){}
  $("#dlg").innerHTML=`<h2>${esc(titre)}</h2><p>Le PDF est prêt : <b>${esc(fn)}</b> (${Math.max(1,Math.round(blob.size/1024))} Ko).</p>
  <div class="acts"><button class="pri" data-a="pdfvoir">Ouvrir le PDF</button><button data-a="pdfdl">Télécharger le PDF</button></div>
  <label for="f_mail">Envoyer par e-mail (adresse du destinataire)</label><input id="f_mail" type="email" placeholder="nom@exemple.com" value="${esc(em)}">
  <div class="acts"><button class="w" data-a="pdfmail">Envoyer par e-mail</button><button data-a="close">Fermer</button></div>
  <p class="mu" style="font-size:12px">Sur téléphone, un menu de partage s’ouvre (Gmail, WhatsApp…) avec le PDF en pièce jointe. Sur ordinateur, le PDF est téléchargé puis votre messagerie s’ouvre : joignez le fichier téléchargé.</p>`;
  const L2=$("#dlg");if(!L2.open)L2.showModal();
}
async function pdfSave(){if(!BON)return;
  const tel=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
  if(tel&&navigator.canShare){const f=new File([BON.blob],BON.fn,{type:"application/pdf"});
    if(navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});toast("Choisissez « Enregistrer dans Fichiers » / « Enregistrer sur l’appareil ».");return}catch(e){if(e&&e.name==="AbortError")return}}}
  const u=URL.createObjectURL(BON.blob),a=document.createElement("a");a.href=u;a.download=BON.fn;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
async function pdfMail(){
  if(!BON)return;const to=($("#f_mail").value||"").trim();try{localStorage.setItem("bonMail",to)}catch(e){}
  const f=new File([BON.blob],BON.fn,{type:"application/pdf"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:BON.subject,text:BON.body});return}catch(e){if(e&&e.name==="AbortError")return}}
  pdfSave();toast("PDF téléchargé : joignez-le au message qui s’ouvre.");
  setTimeout(()=>{location.href="mailto:"+encodeURIComponent(to).replace(/%40/g,"@")+"?subject="+encodeURIComponent(BON.subject)+"&body="+encodeURIComponent(BON.body+"\n\n(Le PDF est joint à ce message.)")},600);
}
const bonItems=(L,etat)=>L.map(p=>{const d=docs.find(x=>x.id===p.docId)||{},dir=p.direction||d.direction||"",sv=p.dservice||d.service||"";return {titre:p.titre||d.intitule||p.docLabel,type:p.type||d.type||"",annee:p.annee||d.annee||"",cote:p.cote||d.cote||"",loc:dir+(sv?" > "+sv:""),etat:etat||(p.statut==="rendu"?"Rendu "+fmtR(p.retour):"Sorti")}});
const recapT=its=>{const c={};its.forEach(i=>{const t=i.type||"Autre";c[t]=(c[t]||0)+1});return Object.entries(c).sort((a,b)=>{const i=TYPES.indexOf(a[0]),j=TYPES.indexOf(b[0]);return (i<0?99:i)-(j<0?99:j)}).map(([k,n])=>n+" "+k).join(", ")};
async function bonSortie(k,list){
  const L=list||grpOf(k);if(!L.length)return;const p0=L[0],ref=p0.ref||("BS-"+p0.id.slice(0,6)),items=bonItems(L);
  const blob=await pdfAuth({titre:"BON DE SORTIE DE DOCUMENTS",ref,logo:pdfLogo(),types:TYPES,items,recapType:recapT(items),
    meta:[["Emprunteur",p0.demandeur],["Service",p0.service],["Modalité",p0.mode],["Validée par",p0.valide||"–"],["Date de sortie",fmtR(p0.sortie)],["Retour prévu",p0.prevu?fmtR(p0.prevu):"Non précisé"],["Établi par",P.name||"–"]],
    note:"L’emprunteur s’engage à restituer l’intégralité des documents ci-dessus au Service Archivage en bon état"+(p0.prevu?".":", à une date à convenir avec le Service Archivage."),
    sign:["L’emprunteur\n"+p0.demandeur,"Validation\n"+(p0.valide||"Chef de service"),"Archiviste","Chef du Service Archivage"]});
  pdfDialog("Bon de sortie "+ref,"bon-de-sortie-"+ref.replace(/[^\w-]+/g,"_")+".pdf",blob,"Bon de sortie "+ref+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver le bon de sortie ${ref} : ${items.length} document${pls(items.length)} (${recapT(items)}) remis à ${p0.demandeur} (${p0.service}) le ${fmtR(p0.sortie)}.\nRetour prévu : ${p0.prevu?fmtR(p0.prevu):"non précisé"}.\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
async function bonEntree(ref,list){
  const L=list||prets.filter(p=>p.refEntree===ref);if(!L.length)return;const p0=L[0],items=bonItems(L,"Rentré"),d=p0.retour||today();
  const blob=await pdfAuth({titre:"BON D’ENTRÉE DE DOCUMENTS",ref,logo:pdfLogo(),types:TYPES,items,recapType:recapT(items),
    meta:[["Rendu par",p0.entreeRendu||p0.demandeur],["Service",p0.service],["Date d’entrée",fmtR(d)],["Reçu par",p0.entreeRecu||P.name||"–"],["Sortie d’origine",p0.ref||"–"],["Date de sortie",fmtR(p0.sortie)]],
    obs:p0.entreeObs||"",note:"Le Service Archivage atteste avoir reçu les documents ci-dessus et les a replacés en rayonnage.",
    sign:["Le déposant\n"+(p0.entreeRendu||p0.demandeur),"Archiviste (réception)\n"+(p0.entreeRecu||""),"Chef du Service Archivage"]});
  pdfDialog("Bon d’entrée "+ref,"bon-d-entree-"+ref.replace(/[^\w-]+/g,"_")+".pdf",blob,"Bon d’entrée "+ref+" – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver le bon d’entrée ${ref} : ${items.length} document${pls(items.length)} (${recapT(items)}) restitués par ${p0.entreeRendu||p0.demandeur} (${p0.service}) le ${fmtR(d)}.\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
function enCount(){const n=document.querySelectorAll(".enc:checked").length,t=document.querySelectorAll(".enc").length;$("#en_cnt").innerHTML=`<b>${n}</b> / ${t} document${pls(t)} à faire entrer`}
function openEntree(k){
  const o=grpOf(k).filter(p=>p.statut==="en_cours");if(!o.length)return toast("Aucun document en sortie dans ce lot.");const p0=o[0];
  o.sort((x,y)=>cmp(x.titre||x.docLabel,y.titre||y.docLabel));
  $("#dlg").innerHTML=`<h2>Entrée de documents</h2><p class="mu">${esc(p0.ref||"")} · sortis par ${esc(p0.demandeur)} (${esc(p0.service)})</p>
  <label>Documents rendus (décochez ceux qui ne sont pas encore revenus)</label>
  <div class="acts" style="margin:4px 0"><button class="sm" data-a="enall">Tout cocher</button><button class="sm" data-a="ennone">Tout décocher</button></div>
  <div id="en_lst" style="max-height:220px;overflow:auto;border:1px solid var(--bd);border-radius:8px;background:var(--cd);padding:4px">${o.map(p=>`<label class="lsr"><input type="checkbox" class="enc" value="${esc(p.id)}" checked><span><b>${esc(p.titre||p.docLabel)}</b> <span class="mu">${esc(p.type||"")}${p.annee?" · "+esc(p.annee):""}</span></span></label>`).join("")}</div>
  <div id="en_cnt" style="margin:6px 0"></div>
  ${inp("erp","Rendu par",p0.demandeur)}${inp("erc","Reçu par (archiviste)",P.name||"")}${inp("ed","Date d’entrée",today(),'type="date"')}
  <label for="f_eobs">Observations (état des documents, manquants…)</label><textarea id="f_eobs" rows="2"></textarea>
  <div class="acts"><button class="pri" data-a="saveentree" data-v="${esc(k)}">Enregistrer l’entrée</button><button data-a="close">Annuler</button></div>`;
  $("#en_lst").addEventListener("change",enCount);enCount();$("#dlg").showModal();
}
async function saveEntree(k){
  const ids=[...document.querySelectorAll(".enc:checked")].map(c=>c.value),sel=grpOf(k).filter(p=>ids.includes(p.id)&&p.statut==="en_cours");
  if(!sel.length)return toast("Cochez au moins un document rentré.");
  const g=x=>$("#f_"+x).value.trim(),d=g("ed")||today();
  /* 5.37 : numéro de bon d’entrée (BE) attribué par le serveur */
  const btn=$("#dlg .pri");if(btn)btn.disabled=true;let ref;try{ref=await freeNum("prets","BE")}catch(e){if(btn)btn.disabled=false;return fail(e)}
  const extra={retour:d,statut:"rendu",retourPar:P.id||"",refEntree:ref,entreeRendu:g("erp"),entreeRecu:g("erc"),entreeObs:g("eobs")};
  try{
    for(let i=0;i<sel.length;i+=20)await Promise.all(sel.slice(i,i+20).map(async p=>{await db.doc("prets/"+p.id).update(extra);await db.doc("docs/"+p.docId).update({statut:"disponible"})}));
    jr("Entrée de documents",ref+" · "+sel.length+accNb(sel.length," document(s) · sortie ")+(sel[0].ref||""));
    const rest=grpOf(k).filter(p=>p.statut==="en_cours"&&!ids.includes(p.id)).length;
    $("#dlg").innerHTML=`<h2>Entrée enregistrée</h2><p><b>${esc(ref)}</b> : ${sel.length} document${pls(sel.length)} remis en rayonnage et de nouveau disponibles.${rest?` Il reste <b>${rest}</b> document${pls(rest)} non rendus.`:""}</p><div class="acts"><button class="pri" data-a="bone" data-v="${esc(ref)}" data-k="${esc(k)}">Bon d’entrée (PDF)</button><button data-a="close">Fermer</button></div>`;
    ENT={ref,list:sel.map(p=>({...p,...extra}))};
  }catch(e){if(btn)btn.disabled=false;fail(e)}
}
let ENT=null;
const PS=new Set();
function psBar(){const el=$("#psb");if(el)el.innerHTML=psBarHtml()}
function psBarHtml(){
  const n=PS.size,open=prets.filter(p=>p.statut==="en_cours"&&!p.grp).length;
  return n?`<div class="card" style="border-color:var(--ac)"><b>${n}</b> sortie${pls(n)} sélectionnée${pls(n)}<div class="acts"><button class="sm pri" data-a="psrep">Rapport groupé (PDF)</button><button class="sm w" data-a="psgrp">Regrouper en une seule sortie</button><button class="sm" data-a="psnone">Tout désélectionner</button></div></div>`
  :(open>1?`<div class="acts psh" style="margin:6px 0"><button class="sm" data-a="psall">Sélectionner les ${open} sorties individuelles en cours</button><span class="mu" style="font-size:12px;align-self:center">ou cochez les cases pour faire un rapport groupé</span></div>`:"");
}
function psSel(){return [...PS].map(id=>prets.find(x=>x.id===id)).filter(Boolean)}
async function psRapport(){
  const L=psSel();if(!L.length)return;const u=(f)=>[...new Set(L.map(f).filter(Boolean))],items=bonItems(L),sd=L.map(p=>p.sortie).filter(Boolean).sort(),pv=u(p=>p.prevu?fmtR(p.prevu):""),ou=L.filter(p=>p.statut==="en_cours").length;
  const ref="RG-"+today().replace(/-/g,"")+"-"+String(L.length).padStart(2,"0");
  const blob=await pdfAuth({titre:"RAPPORT GROUPÉ DE SORTIES",ref,logo:pdfLogo(),types:TYPES,items,recapType:recapT(items),
    meta:[["Emprunteur(s)",u(p=>p.demandeur).join(", ")],["Service(s)",u(p=>p.service).join(", ")],["Modalité",u(p=>p.mode).join(", ")],["Validée par",u(p=>p.valide).join(", ")||"–"],["Date(s) de sortie",sd.length?(sd[0]===sd[sd.length-1]?fmtR(sd[0]):fmtR(sd[0])+" au "+fmtR(sd[sd.length-1])):"–"],["Retour prévu",pv.length?pv.join(", "):"Non précisé"],["Situation",ou+" en cours, "+nbAcc(L.length-ou," rendu(s)")+""],["Établi par",P.name||"–"]],
    sign:["L’emprunteur","Validation","Archiviste","Chef du Service Archivage"]});
  pdfDialog("Rapport groupé ("+L.length+" documents)","rapport-groupe-"+today()+"-"+L.length+"-documents.pdf",blob,"Rapport de sorties groupé – NITA SA Archivage",`Bonjour,\n\nVeuillez trouver le rapport groupé de ${L.length} document${pls(L.length)} (${recapT(items)}) sortis par ${u(p=>p.demandeur).join(", ")}.\n\nCordialement,\n${P.name||"Service Archivage"}\nNITA SA – Service Archivage`);
}
async function psRegrouper(){
  const L=psSel().filter(p=>!p.grp);if(L.length<2)return toast("Sélectionnez au moins 2 sorties individuelles.");
  const dem=[...new Set(L.map(p=>p.demandeur))];
  if(!await ask(`Regrouper ces ${L.length} documents en une seule sortie ?${dem.length>1?" Les demandeurs diffèrent : « "+L[0].demandeur+" » sera utilisé pour l’en-tête.":""}`,"Regrouper"))return;
  let ref;try{ref=await lsRef()}catch(e){return fail(e)}const ups=L.map(p=>{const d=docs.find(x=>x.id===p.docId)||{};return {p,u:{ref,grp:ref,titre:p.titre||d.intitule||"",type:p.type||d.type||"",cote:p.cote||d.cote||"",annee:p.annee||d.annee||"",direction:p.direction||d.direction||"",dservice:p.dservice||d.service||"",demandeur:L[0].demandeur,service:L[0].service,mode:L[0].mode,valide:L[0].valide||"",sortie:L.map(x=>x.sortie).filter(Boolean).sort()[0]||L[0].sortie,prevu:L.every(x=>x.prevu)?L.map(x=>x.prevu).sort().pop():""}}});
  try{
    for(let i=0;i<ups.length;i+=20)await Promise.all(ups.slice(i,i+20).map(x=>db.doc("prets/"+x.p.id).update(x.u)));
    jr("Regroupement de sorties",ref+" · "+L.length+accNb(L.length," document(s)"));PS.clear();
    bonSortie(ref,ups.map(x=>({...x.p,...x.u})));
  }catch(e){fail(e)}
}
async function undoBack(id,sansQuestion){
  const p=prets.find(x=>x.id===id);if(!p||p.statut!=="rendu")return;
  const d=docs.find(x=>x.id===p.docId);if(d&&d.statut==="en_pret")return toast("Impossible : ce document est de nouveau en sortie (autre prêt en cours).");
  if(!sansQuestion&&!await ask("Annuler le retour de « "+(p.titre||p.docLabel)+" » ? Le document repasse « en sortie ».","Annuler le retour"))return;
  try{await db.doc("prets/"+id).update({retour:"",statut:"en_cours",retourPar:"",refEntree:"",entreeRendu:"",entreeRecu:"",entreeObs:""});await db.doc("docs/"+p.docId).update({statut:"en_pret"});jr("Annulation de retour",(p.ref||"")+" · "+(p.titre||p.docLabel))}catch(e){fail(e)}
}
async function undoEntree(ref){
  const L=prets.filter(p=>p.refEntree===ref&&p.statut==="rendu");if(!L.length)return;
  const bad=L.filter(p=>{const d=docs.find(x=>x.id===p.docId);return d&&d.statut==="en_pret"});if(bad.length)return toast(bad.length+accNb(bad.length," document(s) sont de nouveau en sortie : annulation impossible."));
  if(!await ask(`Annuler l’entrée ${ref} ? Les ${L.length} document${pls(L.length)} ${L.length>1?"repassent":"repasse"} « en sortie ».`,"Annuler l’entrée"))return;
  try{for(let i=0;i<L.length;i+=20)await Promise.all(L.slice(i,i+20).map(async p=>{await db.doc("prets/"+p.id).update({retour:"",statut:"en_cours",retourPar:"",refEntree:"",entreeRendu:"",entreeRecu:"",entreeObs:""});await db.doc("docs/"+p.docId).update({statut:"en_pret"})}));jr("Annulation d’entrée",ref+" · "+L.length+accNb(L.length," document(s)"))}catch(e){fail(e)}
}
async function back(id){
  const p=prets.find(x=>x.id===id);if(!p)return;
  try{await db.doc("prets/"+id).update({retour:today(),statut:"rendu",retourPar:P.id||""});await db.doc("docs/"+p.docId).update({statut:"disponible"});jr("Retour enregistré",(p.ref||"")+" · "+(p.titre||p.docLabel));return true}catch(e){fail(e);return false}
}
/* 5.37 : le menu « Exporter et imprimer » (et tout menu .mnu) reste entièrement dans l’écran, quelle que soit la largeur */
document.addEventListener("toggle",e=>{const d=e.target;if(!d||!d.classList||!d.classList.contains("mnu")||!d.open)return;const m=d.querySelector(".mnul");if(!m)return;const W=document.documentElement.clientWidth;m.style.left="0px";m.style.maxWidth=(W-16)+"px";const r=m.getBoundingClientRect();if(r.right>W-8)m.style.left=Math.round(Math.max(W-8-r.right,8-r.left))+"px"},true);
