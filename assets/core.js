/* Comply iV · State Law — shared core: data, helpers, app shell, search, US map */
(function(){
"use strict";
const D = window.CIV_DATA;
const S = D.states, BY = Object.fromEntries(S.map(s=>[s.code,s]));
const $ = id => document.getElementById(id);
const esc = s => String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const toM = t => {const [h,m]=t.split(":").map(Number);return h*60+m;};
const fmt12 = m => {m=((m%1440)+1440)%1440;let h=Math.floor(m/60),mm=m%60;const ap=h>=12?" p.m.":" a.m.";h=h%12||12;return h+(mm?":"+String(mm).padStart(2,"0"):"")+ap;};
const short = w => {if(!w)return "none";const f=x=>{const h=Math.floor(x/60)%12||12;return h+(x%60?":"+String(x%60).padStart(2,"0"):"");};return f(toM(w[0]))+"–"+f(toM(w[1]));};
const isRule = v => v && typeof v === "object";
const link = (u,txt,cls) => u ? `<a href="${esc(u)}"${/^https?:/.test(u)?' target="_blank" rel="noopener noreferrer"':''}${cls?` class="${cls}"`:""}>${txt}</a>` : "";
const ECFR="https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200";
const USC227="https://www.law.cornell.edu/uscode/text/47/227";
const TSR8="https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-310/section-310.8";

/* ---------- state topics (shared by States, Planner, All states) ---------- */
const GROUPS=[
  {id:"contact",label:"When and how you may contact people",short:"Contact rules"},
  {id:"who",label:"Who you may not contact",short:"Do Not Call"},
  {id:"setup",label:"Before you start",short:"Setup"},
  {id:"risk",label:"If a rule is broken",short:"Exposure"},
  {id:"debtg",label:"Debt collection",short:"Debt collection"}
];
const TOPICS=[
  {id:"hours",g:"contact",label:"Calling hours",tab:"Calling hours",
   what:"The times of day, and days of the week, when sales calls are allowed. Some states also cap how many sales calls one person can receive in a day.",
   fed:"8:00 a.m.–9:00 p.m. at the called person's location, every day. No federal Sunday or holiday rule.",fc:"47 CFR 64.1200(c)(1)",fu:ECFR,
   read:"Gray = federal window. Green to gold to red = progressively fewer allowed hours. A dark dot = the state caps calls per day."},
  {id:"robo",g:"contact",label:"Robocalls and autodialers",tab:"Robocalls & autodialers",
   what:"Calls made with automatic dialing equipment, prerecorded messages or AI voices. States may ban them, require consent first, or require a permit and disclosures.",
   fed:"Prior express written consent for telemarketing robocalls and robotexts to mobile numbers, and for prerecorded telemarketing to home phones.",fc:"47 CFR 64.1200(a)(2)-(3)",fu:ECFR,
   read:"Red = banned for sales. Gold = consent or a live operator first. Green = allowed with conditions such as a permit or disclosures. Gray = no state rule."},
  {id:"texts",g:"contact",label:"Text messages",tab:"Text messages",
   what:"Whether the state's telemarketing law names text messages, so its hours, lists and consent rules cover texts as well as calls.",
   fed:"The FCC treats texts as calls for consent and Do Not Call purposes. Courts are divided on texts in Do Not Call lawsuits (see Courts).",fc:"47 CFR 64.1200(e)",fu:ECFR,
   read:"Red = state law expressly covers texts. Gray = no state rule."},
  {id:"dnc",g:"who",label:"State Do Not Call lists",tab:"State DNC lists",
   what:"Lists of numbers that must not receive sales calls. Some states keep their own list, separate from the national registry, that callers must also check.",
   fed:"National Do Not Call Registry: no sales calls to listed numbers; check the registry at least every 31 days.",fc:"47 CFR 64.1200(c)(2)",fu:ECFR,
   read:"Red = a separate state list you must also check. Green = state law adopts the national list. Gray = no state list."},
  {id:"reg",g:"setup",label:"Registration and bonding",tab:"Registration",
   what:"Licenses, registrations or bonds a seller must file with the state before making sales calls into it.",
   fed:"No federal registration. Sellers pay for access to the National Do Not Call Registry.",fc:"16 CFR 310.8",fu:TSR8,
   read:"Red = every telephone seller registers. Gold = only users of autodialers or recorded messages. Gray = no registration."},
  {id:"suit",g:"risk",label:"Consumer lawsuits",tab:"Consumer lawsuits",
   what:"Whether a consumer can sue under state law, and for how much. This is in addition to federal lawsuits.",
   fed:"Federal TCPA: $500 per violation, up to $1,500 if willful or knowing.",fc:"47 U.S.C. 227(b)(3), (c)(5)",fu:USC227,
   read:"Red = set dollar damages per violation. Gold = limited (actual loss, buyers only). Gray = no state lawsuit right."},
  {id:"debt",g:"debtg",label:"Debt-collection contact limits",tab:"Debt collection",
   what:"State limits on how often, and when, collectors (and in some states, original creditors) may call or text about a debt. These apply even though debt calls are exempt from Do Not Call rules.",
   fed:"FDCPA: calls 8 a.m.–9 p.m.; Regulation F presumes harassment above 7 calls in 7 days. Both cover third-party collectors, not original creditors.",fc:"15 U.S.C. 1692c; 12 CFR 1006.14(b)(2)",fu:"https://www.law.cornell.edu/cfr/text/12/1006.14",
   read:"Red = a numeric call limit stricter than federal. Gold = state rules also bind original creditors. Green = a state hours rule. Gray = none found."}
];
const TBY=Object.fromEntries(TOPICS.map(t=>[t.id,t]));
const L=(s,t)=>s.l3[t];
const hoursLost=h=>{let t=0;["wk","wk","wk","wk","wk","sat","sun"].forEach(d=>{const w=h[d];if(w)t+=(toM(w[1])-toM(w[0]))/60;});return 91-t+(h.hol?2:0);};
function statusOf(s,t){
  const v=L(s,t);
  if(v==="unv") return "unv";
  if(!isRule(v)) return (t==="hours"&&isRule(s.l3.cap))?"str":"none";
  if(t==="hours"&&v.same&&!isRule(s.l3.cap)) return "same";
  if(t==="dnc"&&v.l==="national") return "same";
  if(t==="suit"&&v.l==="none") return "none";
  return "str";
}
const ST_LABEL={str:"Stricter than federal",same:"Same as federal",none:"No state rule",unv:"Pending verification"};
const C=v=>`var(${v})`;
const HATCH="url(#hatch)";
const MAPS={
  hours:{val:s=>{const v=L(s,"hours");if(!isRule(v))return "";if(v.same)return "8–9";let x=short([v.wk[0],v.wk[1]]);if(!v.sun)x+=", no Sun.";return x;},
    color:s=>{const v=L(s,"hours");if(v==="unv")return HATCH;if(!isRule(v)||v.same)return isRule(s.l3.cap)?C("--s2"):C("--s1");const lost=hoursLost(v);return lost>=24?C("--s6"):lost>=13?C("--s5"):lost>=7?C("--s4"):C("--s3");},
    legend:[["--s1","Federal window"],["--s2","Federal window + call cap"],["--s3","Up to 6 hrs/week shorter"],["--s4","7–12 hrs shorter"],["--s5","13–23 hrs shorter"],["--s6","24+ hrs shorter or Sunday ban"]]},
  robo:{val:s=>{const v=L(s,"robo");return !isRule(v)?"":({ban:"Banned",consent:"Consent first",rules:"Conditions"})[v.l];},
    color:s=>{const v=L(s,"robo");return v==="unv"?HATCH:!isRule(v)?C("--s1"):({ban:C("--s6"),consent:C("--s4"),rules:C("--s2")})[v.l];},
    legend:[["--s6","Banned for sales (narrow exceptions)"],["--s4","Consent or live operator first"],["--s2","Allowed with conditions"],["--s1","No state rule"]]},
  texts:{val:s=>isRule(L(s,"texts"))?"Covered":"",color:s=>{const v=L(s,"texts");return v==="unv"?HATCH:isRule(v)?C("--s5"):C("--s1");},
    legend:[["--s5","State law covers texts"],["--s1","No state rule"]]},
  dnc:{val:s=>{const v=L(s,"dnc");return !isRule(v)?"":v.l==="own"?"State list":"National";},color:s=>{const v=L(s,"dnc");return v==="unv"?HATCH:!isRule(v)?C("--s1"):v.l==="own"?C("--s5"):C("--s2");},
    legend:[["--s5","Separate state list"],["--s2","Adopts national list"],["--s1","No state list"]]},
  reg:{val:s=>{const v=L(s,"reg");return !isRule(v)?"":v.l==="all"?"All sellers":"Dialer users";},color:s=>{const v=L(s,"reg");return v==="unv"?HATCH:!isRule(v)?C("--s1"):v.l==="all"?C("--s5"):C("--s4");},
    legend:[["--s5","All telephone sellers"],["--s4","Autodialer users only"],["--s1","No registration"]]},
  suit:{val:s=>{const v=L(s,"suit");return !isRule(v)||v.l==="none"?"":v.l==="yes"?"Set damages":"Limited";},color:s=>{const v=L(s,"suit");return v==="unv"?HATCH:!isRule(v)||v.l==="none"?C("--s1"):v.l==="yes"?C("--s5"):C("--s4");},
    legend:[["--s5","Set damages per violation"],["--s4","Limited"],["--s1","No state lawsuit right"]]},
  debt:{val:s=>{const v=L(s,"debt");return !isRule(v)?"":({cap:"Call limit",reach:"Covers creditors",rules:"Hours rule"})[v.l];},color:s=>{const v=L(s,"debt");return v==="unv"?HATCH:!isRule(v)?C("--s1"):({cap:C("--s6"),reach:C("--s4"),rules:C("--s2")})[v.l];},
    legend:[["--s6","Numeric call limit"],["--s4","Also binds original creditors"],["--s2","State hours rule"],["--s1","No stricter state limit found"]]}
};
const COUNT=Object.fromEntries(TOPICS.map(t=>[t.id,S.filter(s=>statusOf(s,t.id)==="str").length]));
const textOn=bg=>["var(--s5)","var(--s6)"].includes(bg)?"#fff":"var(--ink)";

/* ---------- US map component ---------- */
const SMALL=["VT","NH","MA","RI","CT","NJ","DE","MD","DC"];
const LBL={FL:[16,16],LA:[-10,0],MI:[14,22],ID:[0,18],CA:[-8,8],KY:[4,2],WV:[-3,4],VA:[6,2],MN:[-4,10],OK:[8,0],TX:[6,8],NV:[0,-8]};
function USMap(el,opt){
  const G=D.geo.states;
  let h=`<svg viewBox="0 0 1052 610" class="usvg" role="img" aria-label="${esc(opt.label||"United States map")}"><defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--surface)"/><line x1="0" y1="0" x2="0" y2="7" stroke="var(--line)" stroke-width="3"/></pattern></defs><g class="shapes">`;
  for(const code in G) h+=`<path class="sp" data-s="${code}" d="${G[code].d}"><title>${esc(BY[code].name)}</title></path>`;
  h+=`</g><g aria-hidden="true">`;
  for(const code in G){if(SMALL.includes(code))continue;const g=G[code],o=LBL[code]||[0,0];h+=`<text class="sl" data-l="${code}" x="${g.c[0]+o[0]}" y="${g.c[1]+o[1]+6}">${code}</text><circle class="capdot" data-cap="${code}" cx="${g.c[0]+o[0]+22}" cy="${g.c[1]+o[1]-9}" r="6"/>`;}
  h+=`</g><g>`;
  SMALL.forEach((code,i)=>{const y=150+i*42,g=G[code];h+=`<line x1="${g.c[0]}" y1="${g.c[1]}" x2="986" y2="${y+15}" class="lead"/><rect class="sp sq" data-s="${code}" x="986" y="${y}" width="58" height="30" rx="5"><title>${esc(BY[code].name)}</title></rect><text class="sl sql" data-l="${code}" x="1015" y="${y+21}">${code}</text><circle class="capdot" data-cap="${code}" cx="1044" cy="${y}" r="6"/>`;});
  h+=`</g></svg><div class="mtip" hidden></div>`;
  el.classList.add("usmap"); el.innerHTML=h;
  const svg=el.querySelector("svg"), tip=el.querySelector(".mtip");
  svg.addEventListener("click",e=>{const p=e.target.closest("[data-s]");if(p&&opt.onClick)opt.onClick(p.dataset.s);});
  svg.addEventListener("mousemove",e=>{const p=e.target.closest("[data-s]");if(!p||!opt.tip){tip.hidden=true;return;}tip.innerHTML=opt.tip(BY[p.dataset.s]);const r=el.getBoundingClientRect();let x=e.clientX-r.left+14;if(x>r.width-230)x=e.clientX-r.left-240;tip.style.left=x+"px";tip.style.top=(e.clientY-r.top+14)+"px";tip.hidden=false;});
  svg.addEventListener("mouseleave",()=>{tip.hidden=true;});
  return {
    paint(fill,labelFill,cap,selected){
      el.querySelectorAll("[data-s]").forEach(n=>{const s=BY[n.dataset.s];const f=fill(s);n.style.fill=f;const sel=selected&&selected(s.code);n.classList.toggle("sel",!!sel);});
      el.querySelectorAll("[data-l]").forEach(n=>{n.style.fill=labelFill(BY[n.dataset.l]);});
      el.querySelectorAll("[data-cap]").forEach(n=>{n.style.display=cap&&cap(BY[n.dataset.cap])?"":"none";});
      const sh=el.querySelector(".shapes");el.querySelectorAll(".shapes .sel").forEach(n=>sh.appendChild(n));
    }
  };
}

/* ---------- app shell ---------- */
const I=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const PAGES=[
  {g:"Workspace",id:"index",href:"index.html",label:"Overview",icon:"M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z"},
  {g:"Workspace",id:"planner",href:"planner.html",label:"Campaign planner",icon:"M12 2l2.4 6.9H22l-6 4.4 2.3 7-6.3-4.5-6.3 4.5 2.3-7-6-4.4h7.6z",badge:"Start"},
  {g:"Law library",id:"federal",href:"federal.html",label:"Federal rules",icon:"M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"},
  {g:"Law library",id:"exceptions",href:"exceptions.html",label:"Rules by call type",icon:"M4 6h16M4 12h10M4 18h6"},
  {g:"Law library",id:"states",href:"states.html",label:"State requirements",icon:"M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"},
  {g:"Law library",id:"courts",href:"courts.html",label:"Courts",icon:"M12 3v18M5 7h14M7 7l-3 7h6zM17 7l-3 7h6z"},
  {g:"Tracking",id:"upcoming",href:"upcoming.html",label:"Upcoming changes",icon:"M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0"},
  {g:"Tracking",id:"jurisdictions",href:"jurisdictions.html",label:"All 51 jurisdictions",icon:"M3 4h18v16H3zM3 10h18M9 4v16"},
  {g:"Reference",id:"method",href:"method.html",label:"Method and sources",icon:"M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"}
];
function shell(){
  const cur=document.body.dataset.page;
  let nav="",g="";
  PAGES.forEach(p=>{if(p.g!==g){g=p.g;nav+=`<div class="ng">${g}</div>`;}nav+=`<a href="${p.href}"${p.id===cur?' class="on" aria-current="page"':""}>${I(p.icon)}<span>${p.label}</span>${p.id==="upcoming"?`<span class="ct">${D.upcoming.length}</span>`:p.badge&&p.id!==cur?`<span class="bdg">${p.badge}</span>`:""}</a>`;});
  $("side").innerHTML=`<a class="brand" href="index.html"><i>iV</i><span>Comply iV<small>Calling &amp; Texting Law</small></span></a><nav aria-label="Main">${nav}</nav><div class="sfoot"><span class="dot"></span>State statutes reviewed Dec 21, 2026<br>Federal and court layers as of Nov 20, 2026</div>`;
  const page=PAGES.find(p=>p.id===cur);
  $("topbar").innerHTML=`<div class="crumb">${page&&page.id!=="index"?`<a href="index.html">Overview</a><span>/</span>`:""}<b>${page?page.label:""}</b></div><button type="button" class="search-btn" id="openSearch">${I("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4")}<span>Search states, rules, laws…</span><kbd>⌘K</kbd></button>`;
  $("openSearch").addEventListener("click",openPalette);
  document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();openPalette();}if(e.key==="/"&&!/input|textarea|select/i.test(document.activeElement.tagName)){e.preventDefault();openPalette();}});
}

/* ---------- search palette ---------- */
let IDX=null;
function buildIndex(){
  const a=[];
  PAGES.forEach(p=>a.push({k:"Page",t:p.label,s:"",h:p.href}));
  S.forEach(s=>a.push({k:"State",t:s.name,s:s.code+" · "+TOPICS.filter(t=>statusOf(s,t.id)==="str").map(t=>t.label.toLowerCase()).join(", "),h:"states.html#"+s.code,x:s.code}));
  TOPICS.forEach(t=>a.push({k:"State topic",t:t.label,s:t.what,h:"states.html#topic="+t.id}));
  D.federal.forEach(f=>a.push({k:"Federal rule",t:f.title,s:f.cite,h:"federal.html#rule-"+f.id}));
  D.fedlaws.forEach((l,i)=>a.push({k:"Law",t:l.name,s:l.cite,h:"federal.html#law-"+i}));
  D.exceptions.forEach(e=>a.push({k:"Call type",t:e.name,s:"Which rules apply",h:"exceptions.html#"+e.id}));
  D.courtIssues.forEach((c,i)=>a.push({k:"Court issue",t:c.issue,s:c.status,h:"courts.html#issue-"+i}));
  D.scotus.forEach(c=>a.push({k:"Supreme Court",t:c.case,s:String(c.year),h:"courts.html#scotus"}));
  D.upcoming.forEach(u=>a.push({k:"Upcoming",t:u.title,s:u.where+" · "+u.dateLabel,h:"upcoming.html#"+u.id}));
  return a;
}
function openPalette(){
  if(!IDX) IDX=buildIndex();
  let pal=$("palette");
  if(!pal){pal=document.createElement("div");pal.id="palette";pal.innerHTML=`<div class="pal-back" data-close></div><div class="pal" role="dialog" aria-modal="true" aria-label="Search"><div class="pal-in">${I("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4")}<input id="palq" type="search" placeholder="Search a state, rule, law, citation or call type" autocomplete="off"><kbd>Esc</kbd></div><div class="pal-res" id="palres" role="listbox"></div></div>`;document.body.appendChild(pal);
    pal.addEventListener("click",e=>{if(e.target.closest("[data-close]"))closePalette();});
    $("palq").addEventListener("input",runSearch);
    $("palq").addEventListener("keydown",e=>{const items=[...pal.querySelectorAll(".pr-i")];let i=items.findIndex(x=>x.classList.contains("f"));
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(items.length){items.forEach(x=>x.classList.remove("f"));i=e.key==="ArrowDown"?Math.min(items.length-1,i+1):Math.max(0,i-1);items[i].classList.add("f");items[i].scrollIntoView({block:"nearest"});}}
      if(e.key==="Enter"&&items.length){e.preventDefault();(items[i>=0?i:0]).click();}
      if(e.key==="Escape")closePalette();});
  }
  pal.hidden=false;$("palq").value="";runSearch();setTimeout(()=>$("palq").focus(),10);
}
function closePalette(){const p=$("palette");if(p)p.hidden=true;}
function runSearch(){
  const q=$("palq").value.trim().toLowerCase();
  let r;
  if(!q) r=IDX.filter(x=>x.k==="Page");
  else{const terms=q.split(/\s+/);r=IDX.map(x=>{const hay=(x.t+" "+x.s+" "+x.k+" "+(x.x||"")).toLowerCase();if(!terms.every(t=>hay.includes(t)))return null;let sc=0;if(x.t.toLowerCase().startsWith(q))sc+=10;if((x.x||"").toLowerCase()===q)sc+=20;if(x.k==="State")sc+=2;return [sc,x];}).filter(Boolean).sort((a,b)=>b[0]-a[0]).slice(0,30).map(z=>z[1]);}
  $("palres").innerHTML=r.length?r.map((x,i)=>`<a class="pr-i${i===0?" f":""}" role="option" href="${esc(x.h)}"><span class="pk">${esc(x.k)}</span><span class="pt">${esc(x.t)}</span><span class="ps">${esc(x.s)}</span></a>`).join(""):`<div class="pal-empty">No matches. Try a state name, a citation such as "64.1200", or a topic such as "texts".</div>`;
  $("palres").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{closePalette();setTimeout(()=>window.dispatchEvent(new HashChangeEvent("hashchange")),0);}));
}

/* ---------- shared UI bits ---------- */
const auth=v=>`<div class="auth"><span class="cit">${esc(v.c)}</span>${v.u?link(v.u,"Read the law ↗"):""}${v.q?`<details class="quote"><summary>Statutory text</summary><blockquote>“${esc(v.q)}”</blockquote></details>`:""}</div>`;
const fedAuth=t=>`<div class="auth"><span class="cit">Federal · ${esc(t.fc)}</span>${link(t.fu,"Source ↗")}</div>`;

window.CIV={D,S,BY,$,esc,toM,fmt12,short,isRule,link,ECFR,USC227,GROUPS,TOPICS,TBY,L,statusOf,ST_LABEL,MAPS,COUNT,textOn,HATCH,USMap,auth,fedAuth,shell,openPalette};
document.documentElement.classList.add("intro");
document.addEventListener("DOMContentLoaded",()=>{shell();setTimeout(()=>document.documentElement.classList.remove("intro"),1100);});
})();
