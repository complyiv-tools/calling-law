/* Campaign planner: purpose → channels → states → setup → campaign brief */
(function(){
"use strict";
const {D,S,BY,$,esc,toM,fmt12,isRule,link,ECFR,USC227,L,USMap,textOn,MAPS}=window.CIV;
const EX=Object.fromEntries(D.exceptions.map(e=>[e.id,e]));
const FED=Object.fromEntries(D.federal.map(f=>[f.id,f]));

const PURPOSES=[
 {id:"telemarketing",t:"Sales and telemarketing",d:"Selling a product or service: prospecting, lead follow-up, offers, renewals that include an upsell."},
 {id:"debt3p",t:"Debt collection for others",d:"A collection agency or law firm collecting debts owed to someone else."},
 {id:"debt1p",t:"Collecting your own customers' debts",d:"The original creditor or loan servicer: past-due reminders and payment calls."},
 {id:"info",t:"Account and service messages",d:"Appointment reminders, deliveries, fraud alerts, account notices. No sales pitch."},
 {id:"health",t:"Healthcare messages",d:"Calls by a HIPAA covered entity or business associate: reminders, refills, care follow-up."},
 {id:"nonprofit",t:"Nonprofit fundraising",d:"A tax-exempt nonprofit calling or texting on its own behalf."},
 {id:"political",t:"Political calls, polls and surveys",d:"Campaigns, get-out-the-vote, opinion polls and research surveys."}
];
const PBY=Object.fromEntries(PURPOSES.map(p=>[p.id,p]));
const CHANNELS=[
 {id:"live",t:"Live calls, dialed by hand",d:"An agent dials each call (including click-to-call)."},
 {id:"auto",t:"Dialer software",d:"Predictive, power or auto dialers that place calls for agents."},
 {id:"prerec",t:"Prerecorded or AI voice",d:"Recorded messages, voice broadcasts and AI voice agents."},
 {id:"rvm",t:"Ringless voicemail",d:"Messages dropped straight into voicemail."},
 {id:"text",t:"Text messages",d:"SMS or MMS sent from a texting platform."}
];
const CBY=Object.fromEntries(CHANNELS.map(c=>[c.id,c]));
const TZS=[["America/New_York","Eastern (New York)"],["America/Chicago","Central (Chicago)"],["America/Denver","Mountain (Denver)"],["America/Phoenix","Arizona (no DST)"],["America/Los_Angeles","Pacific (Los Angeles)"],["America/Anchorage","Alaska"],["Pacific/Honolulu","Hawaii"],["Asia/Dhaka","Bangladesh (Dhaka)"],["Asia/Manila","Philippines (Manila)"],["Asia/Kolkata","India (Kolkata)"],["Asia/Ho_Chi_Minh","Vietnam"],["Europe/London","UK (London)"]];
const DAYS=[["wk","Mon–Fri"],["sat","Saturday"],["sun","Sunday"],["hol","Holiday"]];
const AUTOM=c=>c==="auto"||c==="prerec"||c==="rvm"||c==="text";
const RECORDED=c=>c==="prerec"||c==="rvm";
const isTele=p=>p==="telemarketing";
const isDebt=p=>p==="debt3p"||p==="debt1p";
const FDCPA_U="https://www.law.cornell.edu/uscode/text/15/1692c", REGF_U="https://www.law.cornell.edu/cfr/text/12/1006.14";

/* state debt-collection rules: hours windows and who each one reaches (from the verified statute text) */
const DEBT_H={
 DC:{w:["08:00","21:00"],zone:"America/New_York",who:"any"},
 MA:{w:["08:00","21:00"],zone:"America/New_York",who:"creditor",note:"if the debtor's waking hours are unknown"},
 WA:{w:["07:30","21:00"],who:"agency",note:"calls to the residence"},
 FL:{w:["08:00","21:00"],who:"any"},
 MI:{w:["08:00","21:00"],who:"creditor"}
};
const DEBT_WHO={DC:"Collectors and creditors",MA:"Creditors (940 CMR 7.00)",WA:"Licensed collection agencies",FL:"Anyone collecting a consumer debt",MI:"Regulated persons under MCL 445.251 (not licensed agencies)",CA:"Collectors, including creditors",NC:"Anyone collecting a debt",WI:"Anyone collecting, including creditors",OR:"Collectors, including creditors",NH:"Debt collectors (RSA 358-C:1)"};
const debtApplies=(code,p)=>{const w=(DEBT_H[code]||{}).who;if(!w)return true;if(w==="any")return true;return p==="debt3p"?w==="agency":w==="creditor";};
/* robocall hour rules quoted in the verified state text */
const ROBO_H=new Set(["CA","IN","ME","WV","IL","SC"]);

/* ---------- state ---------- */
let P={step:1,purpose:null,ch:new Set(),states:new Set(),consent:"written",aud:"new",tz:"America/New_York",date:new Date().toISOString().slice(0,10),day:"wk",tab:"when"};
try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(TZS.some(x=>x[0]===t))P.tz=t;}catch(e){}
function readHash(){
  const h=new URLSearchParams(location.hash.slice(1));
  if(h.get("p")&&PBY[h.get("p")])P.purpose=h.get("p");
  if(h.get("c"))P.ch=new Set(h.get("c").split(",").filter(c=>CBY[c]));
  if(h.get("s"))P.states=new Set(h.get("s")==="all"?S.map(s=>s.code):h.get("s").split(",").filter(c=>BY[c]));
  if(h.get("k"))P.consent=h.get("k");if(["new","existing","mixed"].includes(h.get("a")))P.aud=h.get("a");
  if(P.purpose&&P.ch.size&&P.states.size)P.step=5;else if(P.purpose&&P.ch.size)P.step=3;else if(P.purpose)P.step=2;
}
function writeHash(){
  if(!P.purpose){history.replaceState(null,"",location.pathname);return;}
  const q=new URLSearchParams();q.set("p",P.purpose);if(P.ch.size)q.set("c",[...P.ch].join(","));if(P.states.size)q.set("s",P.states.size===S.length?"all":[...P.states].join(","));q.set("k",P.consent);if(P.aud!=="new")q.set("a",P.aud);
  history.replaceState(null,"","#"+q.toString());
}

/* ---------- time helpers ---------- */
function offsetMin(zone,ms){const f=new Intl.DateTimeFormat("en-US",{timeZone:zone,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});const p=Object.fromEntries(f.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));return Math.round((Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)-ms)/60000);}
function localToUTC(dateStr,mins,zone){const [y,m,d]=dateStr.split("-").map(Number);const guess=Date.UTC(y,m-1,d,0,mins);const o=offsetMin(zone,guess);let t=guess-o*60000;const o2=offsetMin(zone,t);if(o2!==o)t=guess-o2*60000;return t;}
const inter=(a,b)=>{if(!a||!b)return null;const s=Math.max(a[0],b[0]),e=Math.min(a[1],b[1]);return e>s?[s,e]:null;};
const dayWin=(h,day)=>day==="hol"?(h.hol==="banned"?null:h.wk):h[day];
const isFedH=h=>!h||(JSON.stringify(h.wk)==='["08:00","21:00"]'&&JSON.stringify(h.sat)==='["08:00","21:00"]'&&JSON.stringify(h.sun)==='["08:00","21:00"]'&&h.hol!=="banned");
const zoneOf=(h,z)=>/STANDARD Time/.test(h.basis||"")?"Etc/GMT+6":/California time/.test(h.basis||"")?"America/Los_Angeles":z;

/* Constraints that limit when this campaign may reach a state, with their sources */
function constraints(s){
  const p=P.purpose,ch=[...P.ch],out=[];let blocked=null,banned=false;const notes=[];
  const l3=s.l3;
  if(isTele(p)){
    out.push({w:["08:00","21:00"],label:"Federal calling hours",c:"47 CFR 64.1200(c)(1)",u:ECFR});
    const hr=l3.hours;
    if(isRule(hr)&&!isFedH(s.hours)){
      const onlyText=ch.every(c=>c==="text");
      const textCovered=isRule(l3.texts);
      if(!onlyText||textCovered) out.push({h:s.hours,label:`${s.name} calling hours`,c:hr.c,u:hr.u});
      else notes.push(`${s.name}'s calling hours are written for calls; its law does not expressly name texts.`);
    }
    if(ch.some(c=>c==="auto"||RECORDED(c))&&ROBO_H.has(s.code)&&s.robo&&s.robo.hours){
      const rr=l3.robo;out.push({h:s.robo.hours,label:`${s.name} automated-call hours`,c:rr.c,u:rr.u});
    }
    if(isRule(l3.robo)&&l3.robo.l==="ban"&&ch.some(RECORDED)){
      if(ch.every(RECORDED)) blocked={r:"Recorded sales messages banned",c:l3.robo.c,u:l3.robo.u,t:l3.robo.t};
      else banned=true;
    }
  }else if(p==="debt3p"){
    out.push({w:["08:00","21:00"],label:"FDCPA convenient-time rule",c:"15 U.S.C. 1692c(a)(1)",u:FDCPA_U});
  }
  if(isDebt(p)&&DEBT_H[s.code]&&debtApplies(s.code,p)&&isRule(l3.debt)){
    const r=DEBT_H[s.code];out.push({w:r.w,zone:r.zone,label:`${s.name} collection hours${r.note?" ("+r.note+")":""}`,c:l3.debt.c,u:l3.debt.u});
  }
  const recommended=!out.length;
  if(recommended) out.push({w:["08:00","21:00"],label:"Recommended practice (no binding hours rule found for this purpose)",c:"",u:"",rec:true});
  return {out,blocked,notes,recommended,banned};
}
function windowUTC(s){
  const k=constraints(s);
  if(k.blocked) return {utc:null,blocked:k.blocked.r,k};
  let w=[-Infinity,Infinity],fedOnly=true;
  for(const z of s.zones){
    for(const c of k.out){
      let win;
      if(c.h){win=dayWin(c.h,P.day);if(!win)return {utc:null,blocked:P.day==="hol"?"No holiday calls":P.day==="sun"?"No Sunday calls":"No calls on this day",k};fedOnly=false;}
      else win=c.w;
      const bz=c.h?zoneOf(c.h,z):(c.zone||z);
      if(!c.h&&!/^Federal|^FDCPA|^Recommended/.test(c.label))fedOnly=false;
      w=inter(w,[localToUTC(P.date,toM(win[0]),bz),localToUTC(P.date,toM(win[1]),bz)]);
      if(!w)return {utc:null,blocked:"No time works in every time zone",k};
    }
  }
  return {utc:w,blocked:null,fedOnly,k};
}
const callerMins=(ms,base)=>Math.round((ms+offsetMin(P.tz,ms)*60000-base)/60000);

/* ---------- wizard ---------- */
let pickMap=null;
function stepSummary(i){
  if(i===1)return P.purpose?PBY[P.purpose].t:"Choose one";
  if(i===2)return P.ch.size?[...P.ch].map(c=>CBY[c].t.split(",")[0]).join(", "):"Choose one or more";
  if(i===3)return P.states.size?(P.states.size===S.length?"All 51 jurisdictions":P.states.size+" selected"):"Choose states";
  if(i===4)return ({written:"Written consent",oral:"Consent, not written",none:"No consent"})[P.consent];
  return "";
}
function canGo(i){return i<=1||(i===2&&P.purpose)||(i===3&&P.purpose&&P.ch.size)||(i>=4&&P.purpose&&P.ch.size&&P.states.size);}
function drawSteps(){
  const names=["Purpose","Channels","Where","Your setup"];
  $("steps").innerHTML=names.map((n,i)=>{const k=i+1;const done=k<P.step||(P.step===5);return `<button type="button" data-k="${k}" class="${done?"done":""}"${P.step===k?' aria-current="step"':""}${canGo(k)?"":" disabled"}><span class="n">${done&&P.step!==k?"✓":k}</span><span class="t"><b>${n}</b><small>${esc(stepSummary(k))}</small></span></button>`;}).join("");
}
function optHTML(list,isOn,multi){return `<div class="opts">${list.map(o=>`<button type="button" class="opt${multi?" multi":""}" data-v="${o.id}" aria-pressed="${isOn(o.id)}"><b>${esc(o.t)}</b><span>${esc(o.d)}</span></button>`).join("")}</div>`;}
function nav(back,next,label){return `<div class="stepnav">${back?`<button type="button" class="btn" data-go="${back}">← Back</button>`:"<span></span>"}<button type="button" class="btn pri" data-go="${next}"${canGo(next)?"":" disabled"}>${label}</button></div>`;}
function drawStep(){
  drawSteps();
  const b=$("stepbody");
  if(P.step===5){b.parentElement.hidden=true;$("brief").hidden=false;drawBrief();return;}
  b.parentElement.hidden=false;$("brief").hidden=true;
  if(P.step===1){
    b.innerHTML=`<h3>What is the campaign for?</h3><p>The purpose decides which laws apply. A call that includes any sales pitch counts as telemarketing.</p>${optHTML(PURPOSES,v=>P.purpose===v,false)}${nav(0,2,"Next: channels →")}`;
  }else if(P.step===2){
    b.innerHTML=`<h3>How will you reach people?</h3><p>Pick every channel the campaign uses. Consent rules depend on the technology, not just the purpose.</p>${optHTML(CHANNELS,v=>P.ch.has(v),true)}${nav(1,3,"Next: where →")}`;
  }else if(P.step===3){
    b.innerHTML=`<h3>Where are the people you will contact?</h3><p>State law follows the person you call, not your office. Click states on the map or use a shortcut.</p>
    <div class="wherebox"><div class="card" style="padding:4px 0 8px"><div id="pickmap"></div></div><div>
      <div class="presets"><button type="button" data-pre="all">All 51</button><button type="button" data-pre="none">Clear</button><button type="button" data-pre="strict">Stricter calling hours</button><button type="button" data-pre="America/New_York">Eastern</button><button type="button" data-pre="America/Chicago">Central</button><button type="button" data-pre="America/Denver">Mountain</button><button type="button" data-pre="America/Los_Angeles">Pacific</button></div>
      <div class="small muted" style="margin:4px 0 8px"><b id="selcount">${P.states.size}</b> selected</div>
      <div class="selchips" id="selchips">${S.map(s=>`<button type="button" data-s="${s.code}" aria-pressed="${P.states.has(s.code)}" title="${esc(s.name)}">${s.code}</button>`).join("")}</div>
    </div></div>${nav(2,4,"Next: your setup →")}`;
    pickMap=USMap($("pickmap"),{label:"Select states",onClick:c=>{toggle(c);},tip:s=>`<b>${esc(s.name)}</b><span>${P.states.has(s.code)?"Selected · click to remove":"Click to add"}</span>`});
    paintPick();
  }else if(P.step===4){
    b.innerHTML=`<h3>A few details</h3><p>These change what you need and when you can call. You can change them later in the brief.</p>
    <div class="fields">
      <div class="fld"><span class="lab2">Consent you hold</span><div class="seg" id="fcons">${[["written","Written consent"],["oral","Consent, not written"],["none","No consent"]].map(c=>`<button type="button" data-v="${c[0]}" aria-pressed="${P.consent===c[0]}">${c[1]}</button>`).join("")}</div><small>Written consent means a signed agreement (an e-signature or checkbox counts) that names your company and the technology used.</small></div>
      <div class="fld"><span class="lab2">Audience</span><div class="seg" id="faud">${[["new","New prospects"],["existing","Existing customers"],["mixed","Mixed"]].map(c=>`<button type="button" data-v="${c[0]}" aria-pressed="${P.aud===c[0]}">${c[1]}</button>`).join("")}</div><small>Existing customers can matter for Do Not Call lists and some state bans. Mixed means the list includes both.</small></div>
      <div class="fld"><label for="ftz">Your time zone</label><select id="ftz">${TZS.map(t=>`<option value="${t[0]}"${t[0]===P.tz?" selected":""}>${t[1]}</option>`).join("")}</select><small>Calling windows are shown in your local time.</small></div>
      <div class="fld"><label for="fdate">Campaign date</label><input type="date" id="fdate" value="${P.date}"><small>Used for daylight saving time.</small></div>
    </div>${nav(3,5,"Build the campaign brief →")}`;
  }
}
function paintPick(){
  if(!pickMap)return;
  pickMap.paint(s=>P.states.has(s.code)?"var(--s5)":"var(--s1)",s=>P.states.has(s.code)?"#fff":"var(--ink)",null,null);
  const c=$("selcount");if(c)c.textContent=P.states.size;
  document.querySelectorAll("#selchips [data-s]").forEach(b=>b.setAttribute("aria-pressed",P.states.has(b.dataset.s)));
  const nx=document.querySelector('#stepbody [data-go="4"]');if(nx)nx.disabled=!P.states.size;
  drawSteps();
}
function toggle(c){P.states.has(c)?P.states.delete(c):P.states.add(c);paintPick();writeHash();}
$("stepbody").addEventListener("click",e=>{
  const o=e.target.closest(".opt");
  if(o){const v=o.dataset.v;
    if(P.step===1){P.purpose=v;writeHash();drawStep();}
    else if(P.step===2){P.ch.has(v)?P.ch.delete(v):P.ch.add(v);o.setAttribute("aria-pressed",P.ch.has(v));writeHash();drawSteps();const nx=document.querySelector('#stepbody [data-go="3"]');if(nx)nx.disabled=!P.ch.size;}
    return;}
  const g=e.target.closest("[data-go]");if(g&&!g.disabled){P.step=+g.dataset.go||1;writeHash();drawStep();window.scrollTo({top:0,behavior:"smooth"});return;}
  const pre=e.target.closest("[data-pre]");if(pre){const v=pre.dataset.pre;
    if(v==="all")P.states=new Set(S.map(s=>s.code));else if(v==="none")P.states=new Set();
    else if(v==="strict")P.states=new Set(S.filter(s=>(isRule(s.l3.hours)&&!s.l3.hours.same)||isRule(s.l3.cap)).map(s=>s.code));
    else P.states=new Set(S.filter(s=>s.zones.includes(v)).map(s=>s.code));
    paintPick();writeHash();return;}
  const sc=e.target.closest("#selchips [data-s]");if(sc){toggle(sc.dataset.s);return;}
  const sg=e.target.closest(".seg button");if(sg){const box=sg.parentElement.id;
    if(box==="fcons")P.consent=sg.dataset.v;if(box==="faud")P.aud=sg.dataset.v;
    sg.parentElement.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===sg));writeHash();drawSteps();}
});
$("stepbody").addEventListener("change",e=>{if(e.target.id==="ftz")P.tz=e.target.value;if(e.target.id==="fdate"&&e.target.value)P.date=e.target.value;});
$("steps").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(b&&!b.disabled){P.step=+b.dataset.k;drawStep();}});

/* ---------- brief ---------- */
const src=(c,u)=>c?`<span class="auth"><span class="cit">${esc(c)}</span>${u?link(u,"Source ↗"):""}</span>`:"";
const li=(who,sub,what,c,u)=>`<li><div class="who">${who}${sub?`<small>${sub}</small>`:""}</div><div class="what">${what}${src(c,u)}</div></li>`;
const block=(title,hint,body,id)=>`<div class="card blk"${id?` id="${id}"`:""}><div class="chead"><h3>${title}</h3>${hint?`<span class="hint">${hint}</span>`:""}</div>${body}</div>`;
const sel=()=>S.filter(s=>P.states.has(s.code));
/* collapsible groups: [{label,sub,items:[li html],open}] */
const groups=gs=>gs.filter(g=>g.items.length).map(g=>`<details class="grp"${g.open?" open":""}><summary><span class="gl">${esc(g.label)}</span><span class="gc">${g.items.length}</span>${g.sub?`<span class="gs">${esc(g.sub)}</span>`:""}<span class="gcodes">${g.codes.join(" ")}</span></summary><ul class="rlist">${g.items.join("")}</ul></details>`).join("");
const grp=(label,sub,list,fn,open)=>({label,sub,open,items:list.map(fn),codes:list.map(s=>s.code)});
const stName=s=>`${esc(s.name)} <span class="cit">${s.code}</span>`;
const chList=()=>[...P.ch].map(c=>CBY[c].t).join(", ");

function verdictText(v){return v==="A"?"Applies":v==="P"?"Applies, with limits":"Does not apply";}
function consentNeeded(){
  // returns {level,txt}: what the strictest selected channel needs
  const p=P.purpose,ex=EX[p==="telemarketing"?"telemarketing":p];
  const autom=[...P.ch].filter(AUTOM);
  if(!autom.length)return {level:"none"};
  if(isTele(p))return {level:"written"};
  return {level:"oral",ex};
}
function issues(){
  const out=[];const need=consentNeeded();const st=sel();
  if(need.level==="written"&&P.consent!=="written")out.push({k:"bad",t:`<b>Consent gap.</b> Sales calls or texts using ${esc([...P.ch].filter(AUTOM).map(c=>CBY[c].t.toLowerCase()).join(", "))} need prior express written consent under federal law (except in the 5th Circuit: TX, LA, MS). You said you hold ${P.consent==="oral"?"consent that is not written":"no consent"}.`,c:"47 CFR 64.1200(a)(2)-(3)",u:ECFR});
  if(need.level==="oral"&&P.consent==="none")out.push({k:"bad",t:`<b>Consent gap.</b> ${esc([...P.ch].filter(AUTOM).map(c=>CBY[c].t).join(", "))} to cell phones need prior express consent, even for ${esc(PBY[P.purpose].t.toLowerCase())}. Live, hand-dialed calls do not.`,c:"47 U.S.C. 227(b)(1)(A)",u:USC227});
  const ban=isTele(P.purpose)&&[...P.ch].some(RECORDED)?st.filter(s=>isRule(s.l3.robo)&&s.l3.robo.l==="ban"):[];
  const exCust=ban.filter(s=>/existing customers/i.test(s.l3.robo.t));
  if(ban.length)out.push({k:"bad",t:`<b>Banned in ${ban.length} state${ban.length>1?"s":""}.</b> Recorded or automated sales messages are prohibited in ${ban.map(s=>s.name).join(", ")}, with narrow exceptions. See Consent and lists.${P.aud!=="new"&&exCust.length?` ${exCust.map(s=>s.name).join(" and ")} exempt${exCust.length>1?"":"s"} calls to existing customers${P.aud==="mixed"?", so only the prospects on your list are blocked there":""}.`:""}`});
  return out;
}
function drawBrief(){
  const st=sel(),p=P.purpose;
  const rows=st.map(s=>({s,r:windowUTC(s)}));
  const [y,m,d]=P.date.split("-").map(Number);const base=Date.UTC(y,m-1,d);
  let common=[-Infinity,Infinity],open=0;rows.forEach(x=>{if(x.r.utc){open++;common=inter(common,x.r.utc)||[0,0];}});
  const has=open&&common[1]>common[0];const cm=has?[callerMins(common[0],base),callerMins(common[1],base)]:null;
  const blocked=rows.filter(x=>!x.r.utc||x.r.k.banned).length;
  const dncOwn=isTele(p)?st.filter(s=>isRule(s.l3.dnc)&&s.l3.dnc.l==="own").length:0;
  const regs=isTele(p)?st.filter(s=>isRule(s.l3.reg)&&(s.l3.reg.l==="all"||[...P.ch].some(c=>c!=="live"))).length:0;
  const caps=isTele(p)?st.filter(s=>isRule(s.l3.cap)).length:isDebt(p)?st.filter(s=>isRule(s.l3.debt)&&s.l3.debt.l==="cap"&&(s.code!=="MA"||p==="debt1p")&&(s.code!=="WA"||p==="debt3p")).length:0;
  const iss=issues();
  $("bhead").innerHTML=`<div><h2>${esc(PBY[p].t)} · ${st.length===S.length?"all 51 jurisdictions":st.length+" state"+(st.length>1?"s":"")}</h2><p>${esc(chList())} · ${({written:"written consent",oral:"consent, not written",none:"no consent"})[P.consent]}${({new:" · new prospects",existing:" · existing customers",mixed:" · mixed: prospects and existing customers"})[P.aud]}</p></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-edit="1">Edit campaign</button><button type="button" class="btn" id="copylink">Copy link</button><button type="button" class="btn" onclick="window.print()">Print</button></div>`;
  $("bkpi").innerHTML=`<div><b>${has?fmt12(cm[0]).replace(/ (a|p)\.m\./,"$1")+"–"+fmt12(cm[1]).replace(/ (a|p)\.m\./,"$1"):"None"}</b><span>Window that clears every open state (${esc(DAYS.find(x=>x[0]===P.day)[1])}, your time)</span></div>
   <div class="${blocked?"alert":""}"><b>${blocked}</b><span>States closed, or banning part of this campaign</span></div>
   <div><b>${caps}</b><span>States that cap how often you call</span></div>
   <div><b>${isTele(p)?1+dncOwn:"—"}</b><span>${isTele(p)?"Do Not Call lists to check (national + state)":"Do Not Call Registry does not apply"}</span></div>
   <div><b>${isTele(p)?regs:"—"}</b><span>${isTele(p)?"State registrations or permits":"Telemarketing registration does not apply"}</span></div>`;
  $("issues").innerHTML=iss.map(i=>`<div class="callout ${i.k}">${i.t}${i.c?" "+src(i.c,i.u):""}</div>`).join("");
  const TABS=[["when","When you can call",""],["often","How often",caps||""],["consent","Consent and lists",""],["launch","Before you launch",""],["risk","If something goes wrong",""],["watch","Coming changes",watchList().length||""],["check","Checklist",""]];
  $("btabs").innerHTML=TABS.map(t=>`<button type="button" role="tab" class="btab" data-t="${t[0]}" aria-selected="${P.tab===t[0]}">${t[1]}${t[2]!==""?`<span class="n">${t[2]}</span>`:""}</button>`).join("");
  const body={when:()=>tabWhen(rows,base,has,cm),often:tabOften,consent:tabConsent,launch:tabLaunch,risk:tabRisk,watch:tabWatch,check:tabCheck}[P.tab]();
  $("bbody").innerHTML=body;
}
$("brief").addEventListener("click",e=>{
  const t=e.target.closest("[data-t]");if(t){P.tab=t.dataset.t;drawBrief();return;}
  const ed=e.target.closest("[data-edit]");if(ed){P.step=+ed.dataset.edit;drawStep();window.scrollTo({top:0,behavior:"smooth"});return;}
  const dy=e.target.closest("[data-day]");if(dy){P.day=dy.dataset.day;drawBrief();return;}
  if(e.target.id==="copylink"){navigator.clipboard&&navigator.clipboard.writeText(location.href).then(()=>{e.target.textContent="Link copied";setTimeout(()=>e.target.textContent="Copy link",1500);});}
  if(e.target.id==="copychk"){const txt=checklistItems().map(g=>g.h.toUpperCase()+"\n"+g.items.map(i=>"[ ] "+i.t.replace(/<[^>]+>/g,"")+(i.c?" ("+i.c+")":"")).join("\n")).join("\n\n");navigator.clipboard&&navigator.clipboard.writeText(txt).then(()=>{$("copymsg").textContent="Copied";});}
});
$("brief").addEventListener("change",e=>{if(e.target.id==="btz"){P.tz=e.target.value;drawBrief();}if(e.target.id==="bdate"&&e.target.value){P.date=e.target.value;drawBrief();}});

function tabWhen(rows,base,has,cm){
  const p=P.purpose;
  const mins=rows.filter(x=>x.r.utc).flatMap(x=>[callerMins(x.r.utc[0],base),callerMins(x.r.utc[1],base)]);
  let lo=mins.length?Math.floor(Math.min(...mins)/60)*60:0,hi=mins.length?Math.ceil(Math.max(...mins)/60)*60:1440;
  lo=Math.min(lo,hi-12*60);hi=Math.max(hi,lo+12*60);
  const span=hi-lo,pct=v=>((v-lo)/span*100).toFixed(2)+"%";
  const ticks=[];for(let t=lo;t<=hi;t+=120)ticks.push(`<span style="left:${pct(t)}">${fmt12(t).replace(/:00/,"").replace(/ (a|p)\.m\./,"$1")}</span>`);
  const sorted=rows.slice().sort((a,b)=>(a.r.utc?0:1)-(b.r.utc?0:1)||(a.r.utc&&b.r.utc?(b.r.utc[0]-a.r.utc[0])||(a.r.utc[1]-b.r.utc[1]):0));
  const g=sorted.map(({s,r})=>{
    const why=r.k.out.filter(c=>!/^Federal|^FDCPA|^Recommended/.test(c.label)).map(c=>c.label.replace(s.name+" ",""));
    if(r.k.banned)why.unshift("recorded sales messages banned");
    const nm=`<div class="nm" title="${esc(s.name)}">${esc(s.name)}${why.length?`<small${r.k.banned?' style="color:var(--bad)"':""}>${esc(why.join("; "))}</small>`:""}</div>`;
    if(!r.utc)return `<div class="grow">${nm}<div class="track"></div><div class="blocked">${esc(r.blocked)}</div></div>`;
    const a=callerMins(r.utc[0],base),b=callerMins(r.utc[1],base);
    return `<div class="grow">${nm}<div class="track">${has?`<div class="safeband" style="left:${pct(cm[0])};width:calc(${pct(cm[1])} - ${pct(cm[0])})"></div>`:""}<div class="bar${r.fedOnly?" fed":""}" style="left:${pct(a)};width:calc(${pct(b)} - ${pct(a)})"></div></div><div class="gtime">${fmt12(a)}–${fmt12(b)}</div></div>`;
  }).join("");
  const purposeNote=isTele(p)?"":p==="debt3p"?`<div class="callout">Federal law presumes 8 a.m.–9 p.m. at the consumer's location is convenient for third-party collectors. Telemarketing hours and the Do Not Call Registry do not apply to collection calls. ${src("15 U.S.C. 1692c(a)(1)",FDCPA_U)}</div>`
    :p==="debt1p"?`<div class="callout">The FDCPA time rule binds third-party collectors, not original creditors. The bars use the state collection rules that reach creditors; elsewhere 8 a.m.–9 p.m. is shown as recommended practice, not a legal requirement.</div>`
    :`<div class="callout">No federal calling-hours rule covers ${esc(PBY[p].t.toLowerCase())}; the federal rule covers telephone solicitations. The bars show 8 a.m.–9 p.m. as recommended practice. Adding a sales pitch makes the call telemarketing.</div>`;
  const srcRows=[];const seen=new Set();rows.forEach(({r})=>r.k.out.forEach(c=>{if(c.c&&!seen.has(c.label+c.c)){seen.add(c.label+c.c);srcRows.push(c);}}));
  const notes=rows.flatMap(x=>x.r.k.notes);
  return `${purposeNote}<div class="card blk"><div class="chead"><h3>Calling windows in your time</h3><div class="daytabs">${DAYS.map(d=>`<button type="button" data-day="${d[0]}" aria-pressed="${P.day===d[0]}">${d[1]}</button>`).join("")}</div></div>
   <div class="cpad" style="padding-top:12px">
   <div class="fields" style="margin-bottom:10px"><div class="fld"><label for="btz">Your time zone</label><select id="btz">${TZS.map(t=>`<option value="${t[0]}"${t[0]===P.tz?" selected":""}>${t[1]}</option>`).join("")}</select></div><div class="fld"><label for="bdate">Date</label><input type="date" id="bdate" value="${P.date}"></div></div>
   <div class="lgd" style="padding:0 0 8px"><span><i style="background:var(--s4);border-radius:2px"></i>State rule narrows the window</span><span><i style="background:var(--s2);border-radius:2px"></i>Federal or recommended window</span><span><i style="background:var(--good-soft);border:1px solid var(--good);border-radius:2px"></i>Time that works for every open state</span></div>
   <div class="gantt"><div class="ghead"><div>State</div><div class="axis">${ticks.join("")}</div><div>Your time</div></div>${g}</div>
   ${notes.length?`<div class="callout warn" style="margin-top:12px">${notes.map(esc).join("<br>")}</div>`:""}
   </div></div>
   ${block("Rules behind these windows","Each bar applies every rule below that covers the state",`<table class="ctable"><thead><tr><th>Rule</th><th>Source</th></tr></thead><tbody>${srcRows.map(c=>`<tr><td>${esc(c.label)}${c.h?`<div class="small muted">${esc(hoursText(c.h))}</div>`:c.w?`<div class="small muted">${fmt12(toM(c.w[0]))}–${fmt12(toM(c.w[1]))}${c.zone==="America/New_York"?" Eastern":" local time"}</div>`:""}</td><td>${src(c.c,c.u)}</td></tr>`).join("")}</tbody></table>`)}`;
}
function hoursText(h){const f=w=>w?fmt12(toM(w[0]))+"–"+fmt12(toM(w[1])):"no calls";const parts=[`Mon–Fri ${f(h.wk)}`];if(JSON.stringify(h.sat)!==JSON.stringify(h.wk))parts.push(`Sat ${f(h.sat)}`);if(JSON.stringify(h.sun)!==JSON.stringify(h.wk))parts.push(`Sun ${f(h.sun)}`);if(h.hol==="banned")parts.push("no holidays");if(/STANDARD|California/.test(h.basis||""))parts.push(h.basis.split(",")[0]);return parts.join(" · ");}

function tabOften(){
  const p=P.purpose,st=sel(),ch=[...P.ch];let fed=[],state=[];
  if(isTele(p)){
    if(ch.includes("auto"))fed.push(li("Abandoned calls","Dialer campaigns","No more than 3% of live-answered calls abandoned per campaign over 30 days; connect an agent within 2 seconds or play an identifying message.","47 CFR 64.1200(a)(7)",ECFR));
    fed.push(li("Do Not Call lawsuits","All channels","A consumer on the national list can sue after more than one solicitation in 12 months: $500 per call, up to $1,500 if willful.","47 U.S.C. 227(c)(5)",USC227));
    state=st.filter(s=>isRule(s.l3.cap)).map(s=>li(stName(s),"",esc(s.l3.cap.t),s.l3.cap.c,s.l3.cap.u));
  }else if(isDebt(p)){
    if(p==="debt3p")fed.push(li("Call frequency","Third-party collectors","Presumed harassment above 7 calls in 7 days about a debt, or any call within 7 days after a phone conversation about it.","12 CFR 1006.14(b)(2)",REGF_U));
    else fed.push(li("Call frequency","Original creditors","No federal numeric limit: Regulation F binds third-party collectors. State rules below can still apply.","",""));
    if(ch.some(RECORDED))fed.push(li("Prerecorded calls to home phones","Without consent",esc(EX[p].landline[1]),"47 CFR 64.1200(a)(3)",ECFR));
    state=st.filter(s=>isRule(s.l3.debt)).filter(s=>!(p==="debt3p"&&s.code==="MA")&&!(p==="debt1p"&&s.code==="WA")).map(s=>li(stName(s),esc(DEBT_WHO[s.code]||""),esc(s.l3.debt.t),s.l3.debt.c,s.l3.debt.u));
  }else{
    if(ch.some(RECORDED))fed.push(li("Prerecorded calls to home phones","",esc(EX[p].landline[1]),"47 CFR 64.1200(a)(3)",ECFR));
    if(p==="health")fed.push(li("Exempt healthcare calls to cell phones","",esc(EX.health.cell[1]),"47 CFR 64.1200(a)(9)",ECFR));
    if(p==="info")fed.push(li("Exempt alerts to cell phones","",esc(EX.info.cell[1]),"47 CFR 64.1200(a)(9)",ECFR));
    if(!fed.length)fed.push(li("No federal numeric limit","","No federal call-count limit found for this purpose and channel mix.","",""));
  }
  const stateBody=state.length?`<ul class="rlist">${state.join("")}</ul>`:`<div class="empty">None of the selected states sets a ${isDebt(p)?"stricter collection contact":"numeric call"} limit${isTele(p)||isDebt(p)?"":" for this purpose"}.</div>`;
  return block("Federal limits","",`<ul class="rlist">${fed.join("")}</ul>`)+block("State limits",`${st.length} state${st.length>1?"s":""} checked`,stateBody);
}
function tabConsent(){
  const p=P.purpose,st=sel(),ch=[...P.ch],ex=EX[p];let h="";
  const cons=[];
  if(ch.includes("live"))cons.push(li("Live calls, dialed by hand","",isTele(p)?"No consent rule for hand-dialed calls. Do Not Call rules below still apply.":"No consent rule for hand-dialed calls.","",""));
  const cell=ch.filter(c=>c!=="live");
  if(cell.length)cons.push(li(esc(cell.map(c=>CBY[c].t).join(", ")),"To cell phones",`<span class="verd ${ex.cell[0]}">${verdictText(ex.cell[0])}</span><br>${esc(ex.cell[1])}`,"47 U.S.C. 227(b)(1)(A); 47 CFR 64.1200(a)(1)-(2)",ECFR));
  if(ch.some(RECORDED))cons.push(li("Recorded messages","To home phones",`<span class="verd ${ex.landline[0]}">${verdictText(ex.landline[0])}</span><br>${esc(ex.landline[1])}`,"47 U.S.C. 227(b)(1)(B); 47 CFR 64.1200(a)(3)",ECFR));
  if(cell.length&&isTele(p))cons.push(li("5th Circuit (TX, LA, MS)","",esc(FED.atds.watch.split("Private suit")[0]),"Bradford v. Sovereign Pest Control (5th Cir. 2026)",""));
  if(ch.includes("prerec"))cons.push(li("AI voices","","AI-generated voices count as artificial voices, so the same consent rules apply.","FCC 24-17 (Feb. 2024)",""));
  if(ch.includes("rvm"))cons.push(li("Ringless voicemail","",esc(EX.rvm.cell[1]),"FCC declaratory ruling (Nov. 2022)",""));
  h+=block("Federal consent","",`<ul class="rlist">${cons.join("")}</ul>`);
  if(isTele(p)){
    const auto=ch.filter(c=>c!=="live"&&c!=="text");
    if(auto.length){const r=st.filter(s=>isRule(s.l3.robo)).sort((a,b)=>({ban:0,consent:1,rules:2})[a.l3.robo.l]-({ban:0,consent:1,rules:2})[b.l3.robo.l]);
      const f=s=>li(stName(s),"",esc(s.l3.robo.t),s.l3.robo.c,s.l3.robo.u);const by=l=>r.filter(s=>s.l3.robo.l===l);
      h+=block("State rules for automated and recorded calls",`${r.length} of ${st.length} states`,r.length?groups([
        grp("Banned for sales","Recorded or automated sales messages prohibited, narrow exceptions",by("ban"),f,true),
        grp("Consent or a live operator first","Get permission before the message plays",by("consent"),f,false),
        grp("Allowed with conditions","Permits, disclosures, hours or dialing limits",by("rules"),f,false)]):`<div class="empty">No selected state adds rules for automated calls.</div>`);}
    if(ch.includes("text")){const r=st.filter(s=>isRule(s.l3.texts));
      h+=block("States whose telemarketing law names text messages",`${r.length} of ${st.length} states`,r.length?groups([grp("Texts covered by state telemarketing law","Hours, lists and consent rules reach texts too",r,s=>li(stName(s),"",esc(s.l3.texts.t),s.l3.texts.c,s.l3.texts.u),r.length<=6)]):`<div class="empty">None of the selected states expressly names texts.</div>`);}
  }
  // lists
  const lists=[];let stateLists="";
  if(isTele(p)){
    lists.push(li("National Do Not Call Registry","Required",`${esc(FED.dnc.lead)} ${esc(FED.dnc.pts.join(" "))}${P.aud==="existing"?" Existing customers: the relationship exemption above may apply to the national list.":P.aud==="mixed"?" Mixed list: only contacts inside the relationship window can skip the national list; scrub every prospect and every lapsed customer.":""}`,"47 CFR 64.1200(c)(2)",ECFR));
    const dn=st.filter(s=>isRule(s.l3.dnc)),f=s=>li(stName(s),"",esc(s.l3.dnc.t),s.l3.dnc.c,s.l3.dnc.u);
    stateLists=groups([grp("Separate state lists you must also check","Not covered by scrubbing the national registry",dn.filter(s=>s.l3.dnc.l==="own"),f,dn.filter(s=>s.l3.dnc.l==="own").length<=8),grp("States that adopt the national list","Checking the national registry covers these",dn.filter(s=>s.l3.dnc.l!=="own"),f,false)]);
  }else lists.push(li("National Do Not Call Registry",verdictText(ex.dnc[0]),esc(ex.dnc[1]),"47 CFR 64.1200(c)(2)",ECFR));
  lists.push(li("Your internal Do Not Call list",isTele(p)?"Required":verdictText(ex.internal[0]),isTele(p)?esc(FED.internal.lead+" "+FED.internal.pts.join(" ")):esc(ex.internal[1]),"47 CFR 64.1200(d)",ECFR));
  lists.push(li("Opt-outs and revoked consent","All purposes",esc(FED.revoke.lead+" "+FED.revoke.pts.slice(0,2).join(" ")),"47 CFR 64.1200(a)(10)",ECFR));
  if(cell.length)lists.push(li("Reassigned Numbers Database","Recommended",esc(FED.rnd.lead+" "+FED.rnd.pts.join(" ")),"47 CFR 64.1200(m)",ECFR));
  h+=block("Lists to check and opt-outs to honor","",`<ul class="rlist">${lists.join("")}</ul>${stateLists?`<div class="grpwrap">${stateLists}</div>`:""}`);
  return h;
}
function tabLaunch(){
  const p=P.purpose,st=sel(),ch=[...P.ch];let h="";
  if(isTele(p)){
    const r=st.filter(s=>isRule(s.l3.reg)&&(s.l3.reg.l==="all"||ch.some(c=>c!=="live")));
    const f=s=>li(stName(s),"",esc(s.l3.reg.t),s.l3.reg.c,s.l3.reg.u);
    h+=block("State registration, licenses and bonds",`${r.length} of ${st.length} states`,r.length?groups([grp("Every telephone seller registers","File before the first call into the state",r.filter(s=>s.l3.reg.l==="all"),f,r.length<=8),grp("Autodialer users register","Only if you use automated dialing or recorded messages",r.filter(s=>s.l3.reg.l!=="all"),f,false)]):`<div class="empty">No registration found for the selected states and channels.</div>`);
    const unv=st.filter(s=>s.l3.reg==="unv");if(unv.length)h+=`<div class="callout warn">Registration not yet verified for ${unv.map(s=>s.name).join(", ")}. Check before calling there.</div>`;
  }else if(isDebt(p)){
    h+=`<div class="callout">State collection-agency licensing is not covered in this version. ${esc(EX[p].state[1])}</div>`;
  }
  const ops=[li("Caller ID","All calls",esc(FED.callerid.lead+" "+FED.callerid.pts.join(" ")),"16 CFR 310.4(a)(8); 47 U.S.C. 227(e)","")];
  if(ch.some(RECORDED))ops.push(li("Recorded-message disclosures","",esc(FED.prerec.lead+" "+FED.prerec.pts.join(" ")),"47 CFR 64.1200(b)",ECFR));
  if(ch.includes("auto"))ops.push(li("Dialer settings","",esc(FED.abandon.lead+" "+FED.abandon.pts.join(" ")),"47 CFR 64.1200(a)(7)",ECFR));
  if(ch.includes("text")){const cr=D.fedlaws.find(l=>/Carrier/.test(l.name));ops.push(li("Carrier registration","Not law, enforced by blocking",esc(cr.parts.map(x=>x[1]).join(" ")),cr.cite,""));}
  if(isTele(p))ops.push(li("Telemarketing Sales Rule","FTC",esc(EX.telemarketing.tsr[1]),"16 CFR Part 310",""));
  h+=block("Operational requirements","",`<ul class="rlist">${ops.join("")}</ul>`);
  return h;
}
function tabRisk(){
  const p=P.purpose,st=sel();let h="";
  const fed=[li("TCPA lawsuits","Federal","$500 per call or text, up to $1,500 if willful or knowing. Claims can be filed for 4 years.","47 U.S.C. 227(b)(3), (c)(5); 28 U.S.C. 1658",USC227)];
  if(isDebt(p)){const fl=D.fedlaws.find(l=>/FDCPA/.test(l.name));fed.push(li("FDCPA lawsuits",p==="debt3p"?"Third-party collectors":"Does not reach original creditors",esc(fl.suit||""),"15 U.S.C. 1692k",""));}
  h+=block("Federal exposure","",`<ul class="rlist">${fed.join("")}</ul>`);
  if(isTele(p)){
    const r=st.filter(s=>isRule(s.l3.suit)&&s.l3.suit.l!=="none").sort((a,b)=>(a.l3.suit.l==="yes"?0:1)-(b.l3.suit.l==="yes"?0:1));
    const f=s=>li(stName(s),"",esc(s.l3.suit.t),s.l3.suit.c,s.l3.suit.u);
    h+=block("State lawsuit rights",`${r.length} of ${st.length} states`,r.length?groups([grp("Set damages per violation","Consumers can sue for a fixed amount per call or text",r.filter(s=>s.l3.suit.l==="yes"),f,r.length<=8),grp("Limited lawsuit rights","Actual losses, buyers only, or similar limits",r.filter(s=>s.l3.suit.l!=="yes"),f,false)]):`<div class="empty">No selected state gives consumers a set-damages lawsuit right.</div>`);
    const unv=st.filter(s=>s.l3.suit==="unv");if(unv.length)h+=`<div class="callout warn">Lawsuit rights not yet verified for ${unv.length} selected state${unv.length>1?"s":""}: ${unv.map(s=>s.code).join(", ")}.</div>`;
  }
  return h;
}
function watchList(){const p=P.purpose,aff=isTele(p)?"marketing":isDebt(p)?"debt":"info";return D.upcoming.filter(u=>u.affects.includes(aff)&&u.ch.some(c=>[...P.ch].some(x=>x===c||(c==="robo"&&RECORDED(x))||(c==="auto"&&x==="auto")))&&(!/^(Colorado|North Carolina|Illinois)$/.test(u.where)||sel().some(s=>s.name===u.where)));}
function tabWatch(){
  const w=watchList();
  if(!w.length)return `<div class="card empty">No tracked changes affect this campaign. <a href="upcoming.html">See all upcoming changes</a></div>`;
  return w.map(u=>`<div class="card ucard"><div class="uw"><b>${esc(u.dateLabel)}</b><span class="stag ${u.date?"g":""}">${esc(u.status)}</span><div class="small muted" style="margin-top:8px">${esc(u.where)}</div></div><div class="ub"><h3>${esc(u.title)}</h3><ul>${u.what.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><div class="act"><b>What to do</b>${esc(u.act)}</div>${src(u.c,u.u)}</div></div>`).join("");
}
function checklistItems(){
  const p=P.purpose,st=sel(),ch=[...P.ch],G=[];
  const c1=[];
  if(isTele(p)&&ch.some(AUTOM))c1.push({t:"Hold prior express written consent for every number contacted by dialer, recorded voice or text.",c:"47 CFR 64.1200(a)(2)"});
  else if(ch.some(AUTOM))c1.push({t:"Hold prior express consent for cell numbers reached by dialer, recorded voice or text.",c:"47 U.S.C. 227(b)(1)(A)"});
  if(isTele(p)){const ban=ch.some(RECORDED)?st.filter(s=>isRule(s.l3.robo)&&s.l3.robo.l==="ban"):[];if(ban.length)c1.push({t:`Remove ${ban.map(s=>s.code).join(", ")} from recorded-message sales campaigns (state bans).`,c:"State law"});}
  if(c1.length)G.push({h:"Consent",items:c1});
  const c2=[];
  if(isTele(p)){c2.push({t:"Check the National Do Not Call Registry at least every 31 days.",c:"47 CFR 64.1200(c)(2)"});const own=st.filter(s=>isRule(s.l3.dnc)&&s.l3.dnc.l==="own");if(own.length)c2.push({t:`Also check state Do Not Call lists: ${own.map(s=>s.code).join(", ")}.`,c:"State law"});}
  c2.push({t:"Keep an internal Do Not Call list and honor requests within 10 business days.",c:"47 CFR 64.1200(d)"});
  if(ch.some(AUTOM))c2.push({t:"Check the Reassigned Numbers Database before calling or texting consented numbers.",c:"47 CFR 64.1200(m)"});
  G.push({h:"Lists",items:c2});
  const c3=[];const rows=st.map(s=>({s,r:windowUTC(s)}));const narrow=rows.filter(x=>x.r.utc&&!x.r.fedOnly).map(x=>x.s.code);
  c3.push({t:isTele(p)?"Call and text only 8 a.m.–9 p.m. in the recipient's time zone.":p==="debt3p"?"Contact consumers only 8 a.m.–9 p.m. at their location unless you know another time is convenient.":"Keep contact to 8 a.m.–9 p.m. in the recipient's time zone (recommended).",c:isTele(p)?"47 CFR 64.1200(c)(1)":p==="debt3p"?"15 U.S.C. 1692c(a)(1)":""});
  if(narrow.length)c3.push({t:`Apply narrower state windows for: ${narrow.join(", ")}.`,c:"See When you can call"});
  if(isTele(p)){const cp=st.filter(s=>isRule(s.l3.cap));if(cp.length)c3.push({t:`Enforce state call caps for: ${cp.map(s=>s.code).join(", ")}.`,c:"State law"});}
  if(p==="debt3p")c3.push({t:"Limit calls to 7 in 7 days per debt and wait 7 days after a conversation.",c:"12 CFR 1006.14(b)(2)"});
  if(isDebt(p)){const dl=st.filter(s=>isRule(s.l3.debt)&&s.l3.debt.l==="cap"&&!(p==="debt3p"&&s.code==="MA")&&!(p==="debt1p"&&s.code==="WA"));if(dl.length)c3.push({t:`Apply state collection contact limits for: ${dl.map(s=>s.code).join(", ")}.`,c:"State law"});}
  if(ch.includes("auto"))c3.push({t:"Keep abandoned calls at or below 3% per campaign over 30 days.",c:"47 CFR 64.1200(a)(7)"});
  G.push({h:"Timing and frequency",items:c3});
  const c4=[{t:"Send accurate caller ID on every call.",c:"16 CFR 310.4(a)(8)"}];
  if(ch.some(RECORDED))c4.push({t:"Identify the business at the start of recorded messages, give a callback number, and offer a key-press opt-out on sales messages.",c:"47 CFR 64.1200(b)"});
  if(isTele(p)){const rg=st.filter(s=>isRule(s.l3.reg)&&(s.l3.reg.l==="all"||ch.some(c=>c!=="live")));if(rg.length)c4.push({t:`Register, license or bond before calling into: ${rg.map(s=>s.code).join(", ")}.`,c:"State law"});}
  c4.push({t:"Honor opt-outs made by any reasonable means within 10 business days.",c:"47 CFR 64.1200(a)(10)"});
  G.push({h:"Before launch",items:c4});
  return G;
}
function tabCheck(){
  const G=checklistItems();
  return `<div class="card"><div class="chead"><h3>Launch checklist</h3><span><span id="copymsg" class="copied"></span> <button type="button" class="btn" id="copychk">Copy as text</button></span></div><ul class="chk">${G.map(g=>`<h5>${esc(g.h)}</h5>`+g.items.map((i,k)=>`<li><input type="checkbox" id="ck${g.h.length}${k}" aria-label="Done"><label for="ck${g.h.length}${k}">${i.t}${i.c?`<span class="cit">${esc(i.c)}</span>`:""}</label></li>`).join("")).join("")}</ul></div>
  <p class="small muted" style="margin-top:12px">This checklist summarizes the law as cited. It is not legal advice; confirm with counsel before launch.</p>`;
}

/* ---------- start ---------- */
readHash();
if(!P.states.size&&!location.hash)P.states=new Set();
drawStep();
})();
