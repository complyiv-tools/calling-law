/* Page renderers for everything except the planner */
(function(){
"use strict";
const {D,S,BY,$,esc,isRule,link,GROUPS,TOPICS,TBY,statusOf,ST_LABEL,MAPS,COUNT,textOn,USMap,auth,fedAuth}=window.CIV;
const page=document.body.dataset.page;
const fmtDate=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const I=p=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;

/* ================= OVERVIEW ================= */
function overview(){
  const nStr=S.filter(s=>TOPICS.some(t=>statusOf(s,t.id)==="str")).length;
  const cites=new Set();S.forEach(s=>TOPICS.forEach(t=>{const v=s.l3[t.id];if(isRule(v)&&v.u)cites.add(v.u);}));
  const next=D.upcoming.filter(u=>u.date).sort((a,b)=>a.date.localeCompare(b.date)).concat(D.upcoming.filter(u=>!u.date)).slice(0,4);
  $("main").innerHTML=`
  <div class="ohero"><div><div class="ey">Comply iV · Calling and texting law</div><h1>Plan a compliant campaign in four steps.</h1><p>Tell us what the campaign is for, how you'll reach people and where they are. Get the calling windows, call limits, consent, lists and registrations that apply, each tied to its source.</p><a class="btn gold" href="planner.html">Start the campaign planner →</a></div>
   <div class="qstart"><b>Start from a common campaign</b><div class="qp">
    <a href="planner.html#p=telemarketing&c=live,text&s=all&k=written">Sales calls and texts, nationwide</a>
    <a href="planner.html#p=telemarketing&c=auto,prerec&s=all&k=written">Dialer and AI-voice sales</a>
    <a href="planner.html#p=debt3p&c=live,auto,text&s=all&k=oral">Agency debt collection</a>
    <a href="planner.html#p=debt1p&c=live,text&s=all&k=oral">Creditor payment reminders</a>
    <a href="planner.html#p=info&c=prerec,text&s=all&k=oral">Appointment and account alerts</a></div></div></div>
  <div class="kband"><div><b>51</b><span>Jurisdictions (50 states + DC)</span></div><div><b>${nStr}</b><span>Go beyond federal law on at least one topic</span></div><div><b>${TOPICS.length}</b><span>State topics, from calling hours to debt collection</span></div><div><b>${cites.size}</b><span>Statute pages linked as proof</span></div><div><b>${D.upcoming.length}</b><span>Upcoming changes tracked</span></div></div>
  <div class="sech"><h2>Find what you need</h2></div>
  <div class="mods">
   ${[["planner.html","M12 2l2.4 6.9H22l-6 4.4 2.3 7-6.3-4.5-6.3 4.5 2.3-7-6-4.4h7.6z","Campaign planner","Calling windows, limits, consent, lists and registrations for your exact campaign.","Plan a campaign"],
      ["states.html","M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15","State requirements","Seven topics on a US map, each state tied to its statute.","Open the map"],
      ["exceptions.html","M4 6h16M4 12h10M4 18h6","Rules by call type","Pick a call type (debt, healthcare, political…) and see which rules apply.","Choose a call type"],
      ["federal.html","M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6","Federal rules","The 12 rules every campaign must meet, plus the laws behind them.","Read the rules"],
      ["courts.html","M12 3v18M5 7h14M7 7l-3 7h6zM17 7l-3 7h6z","Courts","Supreme Court rulings, circuit splits and open questions.","See the courts"],
      ["upcoming.html","M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0","Upcoming changes","Proposed rules, signed laws not yet in force, and bills.","See what's coming"]]
    .map(m=>`<a class="mod" href="${m[0]}"><span class="mi">${I(m[1])}</span><b>${m[2]}</b><span>${m[3]}</span><em>${m[4]} →</em></a>`).join("")}
  </div>
  <div class="grid2" style="margin-top:8px">
   <div><div class="sech"><h2>Coming up</h2><a href="upcoming.html">All changes →</a></div><div class="card"><ul class="ulist">${next.map(u=>`<li><span class="when">${esc(u.dateLabel)}</span><a class="ttl" style="color:var(--ink);text-decoration:none" href="upcoming.html#${u.id}">${esc(u.title)}<small>${esc(u.where)}</small></a><span class="stag ${u.date?"g":""}">${esc(u.status)}</span></li>`).join("")}</ul></div></div>
   <div><div class="sech"><h2>Recent changes</h2><a href="upcoming.html#recent">Timeline →</a></div><div class="card"><ul class="ulist">${D.changes.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4).map(c=>`<li><span class="when">${fmtDate(c.date)}</span><span class="ttl">${esc(c.what)}<small>${esc(c.where)}</small></span><span></span></li>`).join("")}</ul></div></div>
  </div>`;
}

/* ================= STATES ================= */
function states(){
  let topic="hours",selected=null;
  const parse=()=>{const h=new URLSearchParams(location.hash.slice(1).replace(/^([A-Z]{2})$/,"s=$1"));if(h.get("topic")&&TBY[h.get("topic")])topic=h.get("topic");if(h.get("s")&&BY[h.get("s")])selected=h.get("s");};
  parse();
  const SP={str:"Stricter",same:"Same as federal",none:"No state rule",unv:"Pending"};
  const pill=(st,g)=>`<span class="spill ${st}" data-g="${g}">${SP[st]}</span>`;
  const info=I("M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18");
  $("main").innerHTML=`
   <div class="phead"><div><h1>State requirements</h1><p>Where states go beyond federal law. Pick a topic, then click a state. Every claim links to the statute; anything we could not confirm is marked as pending.</p></div><div class="acts"><a class="btn" href="jurisdictions.html">All 51 in one table</a><a class="btn pri" href="planner.html">Plan a campaign</a></div></div>
   <div class="tsel" id="tnav" role="group" aria-label="Topics"></div>
   <div id="pg" class="stpg">
    <div class="tin" id="tintro"></div>
    <div class="mapgrid2"><div>
      <div class="card"><div class="chead"><h3 id="maptitle"></h3><div class="mstats" id="mapcount"></div></div><div id="map"></div><div class="lgd" id="legend"></div></div>
      <div class="card" style="margin-top:16px"><div class="chead"><h3 id="ltitle"></h3><input id="lq" type="search" placeholder="Filter states" aria-label="Filter states" style="height:34px;border:1px solid var(--line);border-radius:8px;padding:0 10px;background:var(--surface)"></div><ul class="rlist stl" id="tlist"></ul></div>
    </div><div class="card sdet" id="detail"></div></div>
   </div>`;
  const map=USMap($("map"),{label:"US map",onClick:c=>{selected=c;sync();draw();if(innerWidth<1000)$("detail").scrollIntoView({behavior:"smooth",block:"start"});},
    tip:s=>{const st=statusOf(s,topic),v=MAPS[topic].val(s);return `<b>${esc(s.name)}</b><span>${ST_LABEL[st]}${v?" · "+esc(v):""}</span>`;}});
  function sync(){const q=new URLSearchParams();if(topic!=="hours")q.set("topic",topic);if(selected)q.set("s",selected);history.replaceState(null,"",q.toString()?"#"+q.toString():location.pathname);}
  function draw(){
    const T=TBY[topic],g=T.g;
    $("tnav").innerHTML=GROUPS.map(G=>`<div class="tcol" data-g="${G.id}"><div class="tgl"><i></i>${esc(G.short)}</div>${TOPICS.filter(t=>t.g===G.id).map(t=>`<button type="button" class="tbtn" data-t="${t.id}" aria-pressed="${t.id===topic}"><span>${esc(t.label)}</span><span class="n" title="States stricter than federal">${COUNT[t.id]}</span></button>`).join("")}</div>`).join("");
    $("pg").dataset.g=g;
    $("tintro").innerHTML=`<div><div class="fl">${esc(GROUPS.find(x=>x.id===g).label)}</div><h2>${esc(T.label)}</h2><p>${esc(T.what)}</p><div class="howto">${info}<span>${esc(T.read)}</span></div></div>
      <div class="fedbox"><div class="fl">Federal baseline · applies in every state</div>${topic==="debt"?D.fedDebt.map((f,i)=>`<p${i?' style="margin-top:10px"':""}>${esc(f.t)}</p><div class="auth"><span class="cit">${esc(f.c)}</span>${link(f.u,"Source ↗")}</div>`).join(""):`<p>${esc(T.fed)}</p>${fedAuth(T)}`}</div>`;
    const M=MAPS[topic];
    map.paint(M.color,s=>textOn(M.color(s)),topic==="hours"?s=>isRule(s.l3.cap):null,c=>c===selected);
    const cnt={str:0,same:0,none:0,unv:0};S.forEach(s=>cnt[statusOf(s,topic)]++);
    $("maptitle").textContent=T.label;
    $("mapcount").innerHTML=["str","same","none","unv"].filter(k=>cnt[k]).map(k=>`<span class="mstat ${k}"><i></i>${cnt[k]} ${({str:"stricter",same:"same",none:"no rule",unv:"pending"})[k]}</span>`).join("");
    $("legend").innerHTML=M.legend.map(l=>`<span><i style="background:var(${l[0]});border:1px solid var(--line)"></i>${esc(l[1])}</span>`).join("")+(topic==="hours"?`<span><i style="background:var(--ink);border-radius:50%;width:10px;height:10px"></i>Daily call cap</span>`:"")+`<span><i style="background:repeating-linear-gradient(45deg,var(--surface) 0 3px,var(--line) 3px 6px);border:1px solid var(--line)"></i>Pending verification</span>`;
    drawList();drawDetail();
  }
  function drawList(){
    const T=TBY[topic],q=($("lq").value||"").trim().toLowerCase();
    $("ltitle").textContent=`Every state with a rule on ${T.label.toLowerCase()}`;
    const rows=S.filter(s=>isRule(s.l3[topic])&&!(topic==="suit"&&s.l3[topic].l==="none")).filter(s=>!q||s.name.toLowerCase().includes(q)||s.code.toLowerCase()===q);
    const extra=topic==="hours"?S.filter(s=>!isRule(s.l3.hours)&&isRule(s.l3.cap)&&(!q||s.name.toLowerCase().includes(q))):[];
    const tag=s=>{const v=MAPS[topic].val(s);const bg=MAPS[topic].color(s);return v?`<span class="vp spill" style="background:${bg};color:${textOn(bg)};border:1px solid var(--line)">${esc(v)}</span>`:"";};
    $("tlist").innerHTML=rows.map(s=>{const v=s.l3[topic];return `<li><div class="who"><a href="#s=${s.code}${topic!=="hours"?"&topic="+topic:""}" data-pick="${s.code}" style="color:var(--ink);text-decoration:none">${esc(s.name)}</a><br>${tag(s)}</div><div class="what">${esc(v.t)}${auth(v)}</div></li>`;}).join("")+extra.map(s=>`<li><div class="who"><a href="#s=${s.code}" data-pick="${s.code}" style="color:var(--ink);text-decoration:none">${esc(s.name)}</a><br><span class="vp spill" style="background:var(--sev1);border:1px solid var(--line)">Call cap</span></div><div class="what">${esc(s.l3.cap.t)}${auth(s.l3.cap)}</div></li>`).join("")||`<li><div class="what muted">No states match.</div></li>`;
  }
  function drawDetail(){
    const el=$("detail");
    const opts=`<select id="ssel" aria-label="Choose a state"><option value="">Choose a state…</option>${S.map(s=>`<option value="${s.code}"${s.code===selected?" selected":""}>${esc(s.name)}</option>`).join("")}</select>`;
    if(!selected){el.innerHTML=`<div class="dh"><h3>State profile</h3>${opts}</div><div class="empty">Click a state on the map, or choose one above, to see every rule for that state with its source.</div>`;return;}
    const s=BY[selected];
    const nstr=TOPICS.filter(t=>statusOf(s,t.id)==="str").length;
    const rowFor=t=>{const v=s.l3[t.id],st=statusOf(s,t.id);
      let body;
      if(v==="unv")body=`<div class="sv muted">Not yet confirmed against the statute. Treat as unknown.</div>`;
      else if(!isRule(v)){body=t.id==="hours"&&isRule(s.l3.cap)?`<div class="sv">Federal window applies. ${esc(s.l3.cap.t)}</div>${auth(s.l3.cap)}`:`<div class="sv muted">${st==="none"?"No state rule found. The federal rule applies.":"Same as the federal rule."}</div>`;}
      else body=`<div class="sv">${esc(v.t)}</div>${auth(v)}${t.id==="hours"&&isRule(s.l3.cap)?`<div class="sv" style="margin-top:8px"><b>Call cap.</b> ${esc(s.l3.cap.t)}</div>${auth(s.l3.cap)}`:""}`;
      return `<div class="srow${t.id===topic?" cur":""}"><div class="sk">${esc(t.label)}${pill(st,t.g)}</div>${body}</div>`;};
    el.innerHTML=`<div class="dh"><div><h3>${esc(s.name)}</h3><div class="small muted">Stricter than federal on ${nstr} of ${TOPICS.length} topics · ${s.circuit==="DC"?"D.C.":esc(s.circuit)+(s.circuit==="1"?"st":s.circuit==="2"?"nd":s.circuit==="3"?"rd":"th")} Circuit</div></div>${opts}</div>
     <div class="fprint" aria-label="Status by topic">${TOPICS.map(t=>`<div data-t="${t.id}" data-g="${t.g}" class="${t.id===topic?"cur":""}" title="${esc(t.label)}: ${ST_LABEL[statusOf(s,t.id)]}"><b class="${statusOf(s,t.id)}"></b>${esc(t.tab.replace("Robocalls & autodialers","Robocalls").replace("Debt collection","Debt").replace("Consumer lawsuits","Lawsuits").replace("Text messages","Texts").replace("State DNC lists","DNC lists"))}</div>`).join("")}</div>
     ${GROUPS.map(g=>`<div class="sgroup" data-g="${g.id}"><h5><i></i>${esc(g.label)}</h5>${TOPICS.filter(t=>t.g===g.id).map(rowFor).join("")}</div>`).join("")}
     <div class="cpad" style="border-top:1px solid var(--line)"><a class="btn pri" href="planner.html#p=telemarketing&c=live&s=${s.code}&k=written">Plan a campaign in ${esc(s.name)}</a></div>`;
  }
  $("tnav").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(b){topic=b.dataset.t;sync();draw();}});
  $("detail").addEventListener("click",e=>{const b=e.target.closest(".fprint [data-t]");if(b){topic=b.dataset.t;sync();draw();}});
  $("detail").addEventListener("change",e=>{if(e.target.id==="ssel"){selected=e.target.value||null;sync();draw();}});
  $("tlist").addEventListener("click",e=>{const a=e.target.closest("[data-pick]");if(a){e.preventDefault();selected=a.dataset.pick;sync();draw();window.scrollTo({top:$("detail").getBoundingClientRect().top+scrollY-80,behavior:"smooth"});}});
  $("lq").addEventListener("input",drawList);
  window.addEventListener("hashchange",()=>{parse();draw();});
  draw();
}

/* ================= RULES BY CALL TYPE ================= */
function exceptions(){
  const COLS=[["dnc","National Do Not Call Registry and calling hours","The federal list of numbers that must not get sales calls, and the 8 a.m.–9 p.m. rule."],
   ["internal","Your company's Do Not Call list","Honoring a person's request to stop calling."],
   ["cell","Consent for automated calls and texts to cell phones","Dialer, prerecorded, AI-voice calls and texts."],
   ["landline","Recorded calls to home phones","Prerecorded or AI-voice calls to residential landlines."],
   ["tsr","FTC Telemarketing Sales Rule","Disclosures, caller ID and abandoned-call rules for telemarketing."],
   ["other","Other federal law","Debt-collection, health and other laws that apply instead."],
   ["state","State law","How state laws differ for this type of call."]];
  const GRP=[["Selling",["telemarketing","ebr","insurance","b2b","inbound"]],["Collecting debts",["debt3p","debt1p","govdebt"]],["Notices and alerts",["info","health","emergency"]],["Other callers",["nonprofit","political"]],["Technology",["rvm"]]];
  const EX=Object.fromEntries(D.exceptions.map(e=>[e.id,e]));
  let cur=EX[location.hash.slice(1)]?location.hash.slice(1):"telemarketing";
  const V={A:"Applies",P:"Applies, with limits",N:"Does not apply"};
  $("main").innerHTML=`<div class="phead"><div><h1>Rules by call type</h1><p>Not every rule covers every call. Choose the type of call to see which federal rules apply in full, apply with limits, or do not apply.</p></div><div class="acts"><a class="btn" href="#grid">Compare all types</a></div></div>
   <div class="exwrap"><div><nav class="card exlist" id="exlist" aria-label="Call types"></nav><div class="lgd small" style="padding:10px 4px"><span><i class="vA"></i>Applies</span><span><i class="vP"></i>Limited</span><span><i class="vN"></i>Doesn't apply</span></div></div><div class="card" id="exdet"></div></div>
   <div class="card anchor" id="grid" style="margin-top:20px"><div class="chead"><h3>All call types at a glance</h3><span class="hint">Click a row for details</span></div><div class="lgd"><span><i class="vA"></i>Applies</span><span><i class="vP"></i>Applies, with limits</span><span><i class="vN"></i>Does not apply</span></div><div class="tscroll"><table class="dotgrid"><thead><tr><th>Call type</th>${COLS.map(c=>`<th>${esc(c[1])}</th>`).join("")}</tr></thead><tbody>${D.exceptions.map(e=>`<tr><td><a href="#${e.id}" data-x="${e.id}">${esc(e.name)}</a></td>${COLS.map(c=>`<td title="${esc(V[e[c[0]][0]])}"><span class="dt v${e[c[0]][0]}"></span></td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  function draw(){
    $("exlist").innerHTML=GRP.map(g=>`<div class="eg">${g[0]}</div>`+g[1].map(id=>{const e=EX[id];return `<button type="button" data-x="${id}"${id===cur?' aria-current="true"':""}><span>${esc(e.name.replace(/ \(.*\)$/,""))}</span><span class="exsum">${COLS.slice(0,4).map(c=>`<i class="v${e[c[0]][0]}"></i>`).join("")}</span></button>`;}).join("")).join("");
    const e=EX[cur];
    $("exdet").innerHTML=`<div class="exhead"><h2>${esc(e.name)}</h2>${e.note?`<p>${esc(e.note)}</p>`:""}</div><ul class="exrows">${COLS.map(c=>{const v=e[c[0]];return `<li><div class="rn">${esc(c[1])}<small>${esc(c[2])}</small></div><div><span class="verd ${v[0]}">${V[v[0]]}</span><div class="tx">${esc(v[1])}</div></div></li>`;}).join("")}</ul>
     <div class="cpad" style="border-top:1px solid var(--line);display:flex;gap:8px;flex-wrap:wrap">${["telemarketing","debt3p","debt1p","info","health","nonprofit","political"].includes(cur)?`<a class="btn pri" href="planner.html#p=${cur}">Plan a campaign of this type</a>`:""}<a class="btn" href="federal.html">Federal rules</a></div>`;
  }
  document.addEventListener("click",e=>{const b=e.target.closest("[data-x]");if(b){e.preventDefault();cur=b.dataset.x;history.replaceState(null,"","#"+cur);draw();if(b.closest("#grid"))$("exdet").scrollIntoView({behavior:"smooth",block:"start"});}});
  window.addEventListener("hashchange",()=>{if(EX[location.hash.slice(1)]){cur=location.hash.slice(1);draw();}});
  draw();
}

/* ================= FEDERAL ================= */
function federal(){
  const chName={live:"Live",robo:"Robocall",text:"Text"};
  const LINKS={"47 CFR":"https://www.ecfr.gov/current/title-47/chapter-I/subchapter-B/part-64/subpart-L/section-64.1200","47 U.S.C. 227":"https://www.law.cornell.edu/uscode/text/47/227","16 CFR":"https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-310"};
  const srcLink=c=>{for(const k in LINKS)if(c.startsWith(k))return link(LINKS[k],"Source ↗");return "";};
  $("main").innerHTML=`<div class="phead"><div><h1>Federal rules</h1><p>The floor every campaign must meet in all 51 jurisdictions. States can add to these rules but cannot go below them.</p></div></div>
   <div class="subnav"><a href="#rules">The 12 rules</a><a href="#debt">Debt collection</a><a href="#laws">The laws behind them</a></div>
   <div class="anchor" id="rules"></div>
   <div class="fedgrid" style="display:grid">${D.federal.map((f,i)=>`<article class="card rcard anchor" id="rule-${f.id}"><div class="rhead"><span class="rnum">${i+1}</span><h4>${esc(f.title)}</h4><div class="chs">${f.channels.map(c=>`<span class="ch">${chName[c]}</span>`).join("")}</div></div><p class="rlead">${esc(f.lead)}</p>${f.pts.length?`<ul class="rpts">${f.pts.map(p=>`<li>${esc(p)}</li>`).join("")}</ul>`:""}${f.watch?`<div class="rwatch"><span>Watch</span>${esc(f.watch)}</div>`:""}<div class="rauth"><span>Authority</span><code>${esc(f.cite)}</code>${srcLink(f.cite)}</div></article>`).join("")}</div>
   <div class="sech anchor" id="debt"><h2>Debt collection</h2></div>
   <div class="card"><ul class="rlist">${D.fedDebt.map(f=>`<li><div class="who">${esc(f.c)}</div><div class="what">${esc(f.t)}<div class="auth">${link(f.u,"Source ↗")}</div></div></li>`).join("")}<li><div class="who">State limits</div><div class="what">Ten states add their own collection contact rules. <a href="states.html#topic=debt">See the debt-collection map →</a></div></li></ul></div>
   <div class="sech anchor" id="laws"><h2>The laws behind the rules</h2></div>
   <div class="lawgrid">${D.fedlaws.map((l,i)=>`<article class="card lawc" id="law-${i}"><h3>${esc(l.name)}</h3><div class="cit">${esc(l.cite)}</div><p style="font-size:14px;margin:10px 0 6px">${esc(l.covers.replace(" (see state map)",""))}</p><div class="small"><b>Enforced by:</b> ${esc(l.agency)}</div><div class="small" style="margin-top:4px"><b>Consumer lawsuits:</b> ${esc(l.suit)}</div><details><summary>Key provisions (${l.parts.length})</summary><div class="parts">${l.parts.map(p=>`<div class="pr"><code>${esc(p[0])}</code><span>${esc(p[1])}</span></div>`).join("")}</div></details></article>`).join("")}</div>`;
  if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)setTimeout(()=>t.scrollIntoView(),50);}
}

/* ================= COURTS ================= */
function courts(){
  const C=D.circuits;
  $("main").innerHTML=`<div class="phead"><div><h1>Courts</h1><p>Since 2025, courts read the TCPA for themselves instead of deferring to the FCC, so the answer to some questions depends on which federal circuit you are sued in.</p></div></div>
   <div class="subnav"><a href="#issues">Open questions</a><a href="#circuits">By circuit</a><a href="#scotus">Supreme Court</a></div>
   <div class="sech anchor" id="issues"><h2>Open questions</h2></div>
   <div class="grid2">${D.courtIssues.map((c,i)=>`<div class="card cpad anchor" id="issue-${i}"><span class="stag ${/Split|Open|Emerging/.test(c.status)?"g":"n"}">${esc(c.status)}</span><h3 style="margin:10px 0 6px;font:600 16px var(--display)">${esc(c.issue)}</h3><p style="margin:0;font-size:14px;line-height:1.55">${esc(c.detail)}</p></div>`).join("")}</div>
   <div class="sech anchor" id="circuits"><h2>By federal circuit</h2></div>
   <div class="card"><div class="tscroll"><table class="ctable" style="min-width:820px"><thead><tr><th>Circuit</th><th>States</th><th>Are texts "calls" for Do Not Call suits?</th><th>Other rulings</th></tr></thead><tbody>${Object.keys(C).map(k=>`<tr><td class="big">${k==="DC"?"D.C.":k+(["1"].includes(k)?"st":k==="2"?"nd":k==="3"?"rd":"th")}</td><td>${C[k].states.map(c=>`<a href="states.html#s=${c}">${c}</a>`).join(", ")}</td><td>${esc(C[k].c5)}</td><td class="small">${esc([C[k].b,C[k].extra].filter(Boolean).join(" · "))}</td></tr>`).join("")}</tbody></table></div></div>
   <div class="sech anchor" id="scotus"><h2>Supreme Court</h2></div>
   <div class="card"><ul class="tl">${D.scotus.slice().reverse().map(c=>`<li><span class="d">${c.year}</span><span class="w">${esc(c.case)}</span><span>${esc(c.holding)}</span></li>`).join("")}</ul></div>`;
  if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)setTimeout(()=>t.scrollIntoView(),50);}
}

/* ================= UPCOMING ================= */
function upcoming(){
  let f="all";
  const kind=u=>/^Federal ·/.test(u.where)?"fed":/court/i.test(u.where)?"court":"state";
  $("main").innerHTML=`<div class="phead"><div><h1>Upcoming changes</h1><p>Proposed rules, laws signed but not yet in force, pending petitions and bills. Each item says what to do now.</p></div></div>
   <div class="ufilters" id="uf">${[["all","All"],["fed","Federal"],["state","States"],["court","Courts"]].map(x=>`<button type="button" data-f="${x[0]}" aria-pressed="${x[0]==="all"}">${x[1]} <span class="cit">${x[0]==="all"?D.upcoming.length:D.upcoming.filter(u=>kind(u)===x[0]).length}</span></button>`).join("")}</div>
   <div id="ulist"></div>
   <div class="sech anchor" id="recent"><h2>Recent changes</h2></div>
   <div class="card"><ul class="tl">${D.changes.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(c=>`<li><span class="d">${fmtDate(c.date)}${c.approx?" (approx.)":""}</span><span class="w">${esc(c.where)}</span><span>${esc(c.what)}</span></li>`).join("")}</ul></div>`;
  function draw(){
    const list=D.upcoming.filter(u=>f==="all"||kind(u)===f).sort((a,b)=>(a.date?0:1)-(b.date?0:1)||(a.date||"").localeCompare(b.date||""));
    $("ulist").innerHTML=list.map(u=>`<article class="card ucard" id="${u.id}"><div class="uw"><b>${esc(u.dateLabel)}</b><span class="stag ${u.date?"g":""}">${esc(u.status)}</span><div class="small muted" style="margin-top:8px">${esc(u.where)}</div></div><div class="ub"><h3>${esc(u.title)}</h3><ul>${u.what.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><div class="act"><b>What to do now</b>${esc(u.act)}</div><div class="auth"><span class="cit">${esc(u.c)}</span>${u.u?link(u.u,(/^https?:/.test(u.u)?esc(u.src)+" ↗":esc(u.src)+" →")):""}${u.src==="Law-firm summary"?'<span class="small muted">Secondary source; the petition itself was not available.</span>':""}</div></div></article>`).join("");
  }
  $("uf").addEventListener("click",e=>{const b=e.target.closest("[data-f]");if(b){f=b.dataset.f;$("uf").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));draw();}});
  draw();
  if(location.hash){const t=document.getElementById(location.hash.slice(1));if(t)setTimeout(()=>t.scrollIntoView({block:"start"}),60);}
}

/* ================= ALL JURISDICTIONS ================= */
function jurisdictions(){
  let q="",sortK="name",dir=1;
  const cols=TOPICS.map(t=>t.id);
  const rank={str:0,same:1,none:2,unv:3};
  $("main").innerHTML=`<div class="phead"><div><h1>All 51 jurisdictions</h1><p>Every state on every topic in one table. Click a state for its full profile with sources; click a column to sort.</p></div></div>
   <div class="card"><div class="filterbar"><input id="jq" type="search" placeholder="Filter by state name or code"><span class="lgd" style="padding:0"><span><span class="sdot str"></span>Stricter than federal</span><span><span class="sdot same"></span>Same as federal</span><span><span class="sdot none"></span>No state rule</span><span><span class="sdot unv"></span>Pending verification</span></span></div>
   <div class="tscroll"><table class="ctable jt"><thead><tr><th><button type="button" data-k="name" style="all:unset;cursor:pointer">State ↕</button></th>${TOPICS.map(t=>`<th><button type="button" data-k="${t.id}" style="all:unset;cursor:pointer">${esc(t.tab)} ↕</button></th>`).join("")}</tr></thead><tbody id="jb"></tbody></table></div></div>`;
  function draw(){
    let rows=S.filter(s=>!q||s.name.toLowerCase().includes(q)||s.code.toLowerCase()===q);
    rows.sort((a,b)=>sortK==="name"?a.name.localeCompare(b.name)*dir:(rank[statusOf(a,sortK)]-rank[statusOf(b,sortK)])*dir||a.name.localeCompare(b.name));
    $("jb").innerHTML=rows.map(s=>`<tr><td><a href="states.html#s=${s.code}" style="font-weight:600;color:var(--ink);text-decoration:none">${esc(s.name)}</a> <span class="cit">${s.code}</span></td>${cols.map(t=>{const st=statusOf(s,t);const v=MAPS[t].val(s);return `<td data-g="${TBY[t].g}"><a href="states.html#s=${s.code}&topic=${t}" style="color:var(--ink);text-decoration:none;display:flex;gap:6px;align-items:center"><span class="sdot ${st}"></span><span class="small">${esc(st==="unv"?"Pending":v||(st==="same"?"Federal":"—"))}</span></a></td>`;}).join("")}</tr>`).join("");
  }
  $("jq").addEventListener("input",e=>{q=e.target.value.trim().toLowerCase();draw();});
  document.querySelector(".jt thead").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(b){dir=sortK===b.dataset.k?-dir:1;sortK=b.dataset.k;draw();}});
  draw();
}

/* ================= METHOD ================= */
function method(){
  let n=0,u=new Set(),unv=0;S.forEach(s=>TOPICS.forEach(t=>{const v=s.l3[t.id];if(isRule(v)){n++;if(v.u)u.add(v.u);}if(v==="unv")unv++;}));
  $("main").innerHTML=`<div class="phead"><div><h1>Method and sources</h1><p>How this data is built and checked, what changed, and how to use it.</p></div><div class="acts"><button type="button" class="btn" id="dl">Download the dataset (JSON)</button></div></div>
   <div class="kband"><div><b>${n}</b><span>State rules on file, each with a citation</span></div><div><b>${u.size}</b><span>Official statute pages linked</span></div><div><b>${unv}</b><span>Items still pending verification</span></div><div><b>${D.corrections.length}</b><span>Corrections from the last review</span></div></div>
   <div class="grid2">
    <div class="card cpad"><h3 style="margin:0 0 8px;font:600 16px var(--display)">The proof rule</h3><ul class="rpts"><li>Every state claim links to the statute or regulation it comes from, on an official or primary legal source.</li><li>Where we quote the law, the quote is copied from that page.</li><li>If we could not confirm a rule against its source, it is shown as <b>Pending verification</b>, never filled in.</li><li>Secondary sources (law-firm summaries) are labeled as such.</li></ul></div>
    <div class="card cpad"><h3 style="margin:0 0 8px;font:600 16px var(--display)">What the statuses mean</h3><ul class="rlist" style="margin:-6px -20px"><li><div class="who"><span class="sdot str"></span> Stricter</div><div class="what">The state adds to or narrows the federal rule.</div></li><li><div class="who"><span class="sdot same"></span> Same</div><div class="what">The state has its own law that matches federal law.</div></li><li><div class="who"><span class="sdot none"></span> No state rule</div><div class="what">No state provision found; the federal rule applies.</div></li><li><div class="who"><span class="sdot unv"></span> Pending</div><div class="what">Not yet confirmed against the source.</div></li></ul></div>
   </div>
   <div class="sech"><h2>Corrections from the December review</h2></div>
   <div class="card"><ul class="rlist">${D.corrections.map(c=>`<li><div class="who">${esc(c.st)}</div><div class="what">${esc(c.t)}${c.u?`<div class="auth"><span class="cit">${esc(c.c)}</span>${link(c.u,"Source ↗")}</div>`:""}</div></li>`).join("")}</ul></div>
   <div class="sech"><h2>Coverage and limits</h2></div>
   <div class="card cpad"><ul class="rpts"><li>State statutes reviewed Dec 21, 2026; federal and court data as of Nov 20, 2026.</li><li>Covers state telemarketing and debt-collection contact rules. Call recording, insurance-agent exemptions and state collection-agency licensing are not covered in this version.</li><li>This is a research tool, not legal advice. Laws change; confirm with counsel before launching a campaign.</li></ul></div>`;
  $("dl").addEventListener("click",()=>{const d=Object.assign({},D);delete d.geo;const b=new Blob([JSON.stringify(d,null,1)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="complyiv-calling-law-"+(D.meta.statesChecked||D.meta.asOf)+".json";a.click();});
}

({index:overview,states,exceptions,federal,courts,upcoming,jurisdictions,method})[page]?.();
})();
