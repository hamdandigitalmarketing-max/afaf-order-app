/* Add-ons: Dashboard, Walk-in sales, Full backup, Google Drive backup. Uses the app's own functions. */
(()=>{
const day=d=>{const x=new Date(d);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const isToday=d=>!!d&&day(d)===day(Date.now());
const isDone=o=>o.status==="done",isPend=o=>!isDone(o)&&o.status!=="cancelled";
const main=document.querySelector("main"),nav=document.querySelector("nav");
function addTab(id,label,html){
 const b=document.createElement("button");b.dataset.t=id;b.textContent=label;nav.insertBefore(b,nav.querySelector('[data-t="stock"]'));
 const s=document.createElement("section");s.id=id;s.innerHTML=html;main.appendChild(s);
 b.onclick=()=>{document.querySelectorAll("nav button,main>section").forEach(e=>e.classList.remove("on"));b.classList.add("on");s.classList.add("on");window.scrollTo(0,0);id==="dash"?renderDash():renderWalk()}}

/* ----- Dashboard ----- */
addTab("dash","📊 Dashboard",'<h2>📊 Dashboard</h2><div id="dBody"></div>');
const line=o=>`<div class="order"><b>${esc(o.customer||"-")}</b> • ${esc(o.phone||"-")}<div class="muted">${new Date(o.date).toLocaleString()} • ${esc(itemsTxt(o))} • ${esc(money(o.total,o.currency||""))} • ${esc(stHtml(o))}</div></div>`;
const boxes=l=>{const p=l.filter(isPend);return`<div class="stats"><div><b>${p.filter(o=>isToday(o.date)).length}</b>Today pending</div><div><b>${p.length}</b>All pending</div><div><b>${l.filter(o=>isDone(o)&&o.method!=="walkin").length}</b>Delivered / collected</div><div><b>${l.filter(o=>o.method==="walkin"&&isDone(o)&&isToday(o.date)).length}</b>Walk-in today</div></div>`};
const det=(k,title,l)=>`<details data-k="${esc(k)}"><summary>${title} (${l.length})</summary>${l.map(line).join("")||'<p class="muted">None.</p>'}</details>`;
const stockBox=(title,v)=>`<div class="muted" style="margin-top:8px"><b>${esc(title)}</b></div><div class="stats">${PRODUCTS.map(x=>`<div><b>${v[x.k]}</b>${esc(x.name)}</div>`).join("")}</div>`;
const stockSum=names=>Object.fromEntries(PRODUCTS.map(x=>[x.k,names.reduce((a,n)=>a+st(n)[x.k],0)]));
/* sales = every order that is not cancelled, counted on its order date */
const soldBox=(title,l)=>`<div class="muted" style="margin-top:8px"><b>${esc(title)}</b></div><div class="stats">${PRODUCTS.map(x=>`<div><b>${qty(l,x.k)}</b>${esc(x.name)}</div>`).join("")}</div>`;
function dayRecords(n,m){
 const days={};m.filter(o=>o.status!=="cancelled").forEach(o=>(days[day(o.date)]||(days[day(o.date)]=[])).push(o));
 const rows=Object.keys(days).sort().reverse().map(d=>{const l=days[d],money_={};l.forEach(o=>{const c=o.currency||"";money_[c]=(money_[c]||0)+(+o.total||0)});
  return`<details data-k="${esc(n+d)}"><summary>${new Date(d+"T00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})} — ${PRODUCTS.map(x=>esc(x.name)+": "+qty(l,x.k)).join(" • ")}</summary><p class="muted">Orders: ${l.length} • Delivered: ${l.filter(isDone).length} • Pending: ${l.filter(isPend).length} • Recorded amount: ${Object.entries(money_).map(([c,v])=>esc(money(String(v),c))).join(", ")}</p>${l.map(line).join("")}</details>`}).join("");
 return`<details data-k="${esc(n)}days"><summary>🧾 Daily sales records</summary>${rows||'<p class="muted">No sales yet.</p>'}</details>`}
/* admin only: walk-in cash orders and online (not walk-in) orders, per branch, for the chosen date */
let cDay="";
function counters(names,orders){
 const d=cDay||day(Date.now()),m=orders.filter(o=>o.status!=="cancelled"&&day(o.date)===d);
 const box=(title,l)=>`<div class="muted" style="margin-top:6px">${title}</div><div class="stats"><div><b>${l.length}</b>Orders</div>${PRODUCTS.map(x=>`<div><b>${qty(l,x.k)}</b>${esc(x.name)}</div>`).join("")}</div>`;
 const pair=(n,l)=>`<h3 style="margin:14px 0 0">${esc(n)}</h3>${box("💵 Walk-in cash orders",l.filter(o=>o.method==="walkin"&&o.payment==="Cash"))}${box("🌐 Online orders",l.filter(o=>o.method!=="walkin"))}`;
 return`<b>Daily order counters</b> <input type="date" id="cDay" value="${d}">${names.map(n=>pair(n,m.filter(o=>o.branch===n))).join("")}${pair("All branches",m)}<hr>`}
async function renderDash(){
 let l;try{l=await loadOrders()}catch(e){return toast("Could not load records. Check the internet.")}
 sales=l;renderCharts();
 const open=new Set([...document.querySelectorAll("#dBody details[open]")].map(d=>d.dataset.k));
 const names=[...new Set([...visible().map(b=>b.name),...l.map(o=>o.branch)])];
 const own=visible().map(b=>b.name);
 $("dBody").innerHTML=(isAdmin()?counters(own,l)+stockBox("📦 Total stock, all branches",stockSum(own))+soldBox("🛒 Sold today, all branches",l.filter(o=>o.status!=="cancelled"&&isToday(o.date)))+"<b>All branches</b>"+boxes(l):"")+names.map(n=>{const m=l.filter(o=>o.branch===n),p=m.filter(isPend),s=st(n);
  return`<div class="branchbox"><b>🏪 ${esc(n)}</b>${stockBox("📦 Stock in "+n,s)}${soldBox("🛒 Sold today",m.filter(o=>o.status!=="cancelled"&&isToday(o.date)))}${dayRecords(n,m)}${boxes(m)}${det(n+"t","Today pending orders",p.filter(o=>isToday(o.date)))}${det(n+"a","All pending orders",p)}${det(n+"d","Delivered orders",m.filter(isDone))}</div>`}).join("");
 document.querySelectorAll("#dBody details").forEach(d=>d.open=open.has(d.dataset.k));
 const c=$("cDay");if(c)c.onchange=()=>{cDay=c.value;renderDash()}}

/* ----- Logo watermark: sits on top but ignores taps and clicks ----- */
const css=document.createElement("style");
css.textContent='body::after{content:"";position:fixed;inset:0;z-index:55;pointer-events:none;background:url(logo.png) center/min(72vw,460px) no-repeat;opacity:.08}@media print{body::after{display:none}}.bar{display:grid;grid-template-columns:minmax(64px,30%) 1fr 48px;gap:8px;align-items:center;font-size:13px;margin:4px 0}.bar i{display:block;height:12px;border-radius:4px;background:var(--green)}.bar.p20 i{background:var(--gold)}';
document.head.appendChild(css);

/* ----- Sales charts (cancelled orders are not counted) ----- */
const ch=document.createElement("div");
ch.innerHTML='<h2>📈 Sales trends</h2><div class="row"><div><label>Period</label><select id="tPer"><option value="d">Daily (last 14 days)</option><option value="m">Monthly (last 12 months)</option><option value="y">Yearly (last 5 years)</option></select></div><div><label>Branch</label><select id="tBr"></select></div></div><div id="tOut"></div>';
$("dash").appendChild(ch);
let sales=[];
const keyOf=(d,p)=>day(d).slice(0,p==="d"?10:p==="m"?7:4);
function buckets(p){const n=p==="d"?14:p==="m"?12:5,now=new Date();return Array.from({length:n},(_,i)=>{const b=n-1-i,d=p==="d"?new Date(now.getFullYear(),now.getMonth(),now.getDate()-b):p==="m"?new Date(now.getFullYear(),now.getMonth()-b,1):new Date(now.getFullYear()-b,0,1);
 return{k:keyOf(d,p),label:d.toLocaleDateString("en-GB",p==="d"?{day:"numeric",month:"short"}:p==="m"?{month:"short",year:"2-digit"}:{year:"numeric"})}})}
const qty=(l,k)=>l.reduce((s,o)=>s+(o.items||[]).filter(i=>i.k===k).reduce((a,i)=>a+(+i.qty||0),0),0);
const bar=(label,v,max,c="")=>`<div class="bar ${c}"><span>${esc(label)}</span><span><i style="width:${max?v/max*100:0}%"></i></span><b>${v}</b></div>`;
function renderCharts(){
 const own=visible().map(b=>b.name),cur=$("tBr").value,p=$("tPer").value;
 $("tBr").innerHTML=(isAdmin()?'<option value="">All branches</option>':"")+own.map(n=>`<option>${esc(n)}</option>`).join("");
 if(own.includes(cur))$("tBr").value=cur;
 const br=$("tBr").value,l=sales.filter(o=>o.status!=="cancelled"&&(!br||o.branch===br)),bs=buckets(p),word={d:"today",m:"this month",y:"this year"}[p];
 const now=l.filter(o=>keyOf(o.date,p)===bs.at(-1).k),before=l.filter(o=>keyOf(o.date,p)===bs.at(-2).k);
 const rank=PRODUCTS.map(x=>({...x,n:qty(now,x.k),was:qty(before,x.k)})).sort((a,b)=>b.n-a.n);
 const tie=rank[0].n===rank[1]?.n;
 let h=`<div class="branchbox"><b>🔥 Trending ${word}: ${!rank[0].n?"no sales yet":tie?"both sizes are level":esc(rank[0].name)}</b>${rank.map(r=>`<div class="muted">${esc(r.name)}: ${r.n} sold (previous ${p==="d"?"day":p==="m"?"month":"year"}: ${r.was}) ${r.n>r.was?"▲":r.n<r.was?"▼":""}</div>`).join("")}</div>`;
 PRODUCTS.forEach(x=>{const v=bs.map(b=>qty(l.filter(o=>keyOf(o.date,p)===b.k),x.k)),max=Math.max(...v);
  h+=`<h2 style="margin-top:16px">🛢️ ${esc(x.name)}</h2>`+bs.map((b,i)=>bar(b.label,v[i],max,"p"+x.k)).join("")});
 if(isAdmin()&&!br){h+=`<h2 style="margin-top:16px">🏪 Branches ${word}</h2>`;
  PRODUCTS.forEach(x=>{const v=own.map(n=>qty(now.filter(o=>o.branch===n),x.k)),max=Math.max(0,...v);h+=`<label>${esc(x.name)}</label>`+own.map((n,i)=>bar(n,v[i],max,"p"+x.k)).join("")})}
 $("tOut").innerHTML=h}
$("tPer").onchange=$("tBr").onchange=renderCharts;

/* ----- Background video: muted, behind everything, works offline ----- */
const vid=document.createElement("video");
vid.muted=vid.defaultMuted=vid.autoplay=vid.loop=vid.playsInline=true;vid.setAttribute("muted","");vid.setAttribute("playsinline","");vid.setAttribute("aria-hidden","true");
vid.style.cssText="position:fixed;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:30% center;z-index:-1;pointer-events:none";
document.body.prepend(vid);
const glass=document.createElement("style");glass.textContent="section,.authbox{background:color-mix(in srgb,var(--card) 88%,transparent)}#auth{background:transparent}";document.head.appendChild(glass);
const play=()=>vid.play().catch(()=>{});
fetch("intro.mp4").then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>{vid.src=URL.createObjectURL(b);play()}).catch(()=>{});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)play()});addEventListener("pointerdown",play,{once:true});

/* ----- Walk-in sales ----- */
addTab("walk","🛒 Walk-in",`<h2>🛒 Walk-in sale (in store)</h2><label>Branch</label><select id="wBr"></select>
<div class="row"><div><label>Customer name (optional)</label><input id="wName"></div><div><label>Phone (optional)</label><input id="wPhone" type="tel"></div></div>
${PRODUCTS.map(p=>`<div class="row"><div><label>${p.name}: quantity</label><input type="number" min="0" inputmode="numeric" id="wq${p.k}"></div><div><label>${p.name}: rate</label><input type="number" min="0" step="any" inputmode="decimal" id="wr${p.k}"></div></div>`).join("")}
<label>Payment</label><select id="wPay"><option>Cash</option><option>Bank Transfer / Cheque</option><option>JazzCash / Easypaisa</option><option>Credit (Udhaar)</option></select>
<label>Total</label><div class="total" id="wTot">0</div>
<div class="btns"><button type="button" class="btn" id="wSave">Save sale</button><button type="button" class="btn wa" id="wPrint">🧾 Save &amp; print receipt</button></div>`);
const wItems=()=>PRODUCTS.map(p=>({k:p.k,name:p.name,qty:Math.max(0,parseInt($("wq"+p.k).value)||0),rate:Math.max(0,parseFloat($("wr"+p.k).value)||0)})).filter(i=>i.qty);
const wSum=()=>wItems().reduce((s,i)=>s+i.qty*i.rate,0);
$("walk").oninput=()=>$("wTot").textContent=money(wSum());
function renderWalk(){const cur=$("wBr").value;$("wBr").innerHTML=visible().map(b=>`<option>${esc(b.name)}</option>`).join("");if(cur)$("wBr").value=cur;$("wTot").textContent=money(wSum());$("wSave").disabled=$("wPrint").disabled=!can("orders")}
let busy=false;
async function sell(print){
 if(busy||!can("orders"))return;const br=$("wBr").value,it=wItems(),s=st(br);
 if(!br||!it.length)return toast("Choose a branch and enter a quantity");
 if(it.some(i=>i.qty>s[i.k])&&!confirm("This is more than the recorded stock. Save anyway?"))return;
 const pw=print?window.open("","_blank"):null,now=new Date().toISOString(),name=$("wName").value.trim()||"Walk-in customer";
 const o={date:now,doneDate:now,customer:name,receivedBy:name,phone:$("wPhone").value.trim(),type:"Consumer",address:"In store",area:"",items:it,total:wSum(),currency,payment:$("wPay").value,notes:"",branch:br,method:"walkin",status:"done",sent:false};
 o.ticket=`🛒 WALK-IN SALE\n🏪 Branch: ${br}\n👤 Customer: ${name}\n${it.map(i=>`• ${i.name} × ${i.qty} @ ${money(i.rate)}`).join("\n")}\n💰 Total: ${money(o.total)}\n💳 Payment: ${o.payment}`;
 busy=true;
 try{o.id=await addOrder(o)}catch(e){if(pw)pw.close();busy=false;return toast(errMsg(e))}
 busy=false;
 ["wName","wPhone",...PRODUCTS.flatMap(p=>["wq"+p.k,"wr"+p.k])].forEach(i=>$(i).value="");
 $("wTot").textContent=money(0);toast("Walk-in sale saved ✓");
 if(print)printReceipt(o,pw);
 try{await pullStock();renderStock();await renderOrders()}catch(e){}}
$("wSave").onclick=()=>sell(false);$("wPrint").onclick=()=>sell(true);

/* ----- Full backup + Google Drive (admin only) ----- */
const box=document.createElement("div");box.className="adm";
box.innerHTML=`<h2 style="margin-top:18px">☁️ Full backup &amp; Google Drive</h2><p class="muted">Includes orders (pending and delivered), branches, stock, accounts (without passwords) and settings.</p>
<div class="btns"><button type="button" class="btn" id="fbDl">Download full backup</button></div>
<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="gAuto" style="width:auto"> Remind me to back up every day</label>
<div class="btns"><button type="button" class="btn wa" id="gShare">☁️ Save to Google Drive / WhatsApp</button></div><p class="muted">Tap the button, then choose Drive or WhatsApp. No setup needed.</p><p class="muted" id="gInfo"></p>
<details><summary>Optional: automatic upload (needs a one-time technical setup)</summary><label>Google OAuth Client ID</label><input id="gId" placeholder="xxxx.apps.googleusercontent.com" autocomplete="off"><div class="btns"><button type="button" class="btn ghost" id="gNow">Upload to Google Drive now</button></div></details>`;
$("settings").appendChild(box);
const due=document.createElement("button");due.type="button";due.className="inst";due.hidden=true;due.textContent="☁️ Back up today";document.querySelector("header").appendChild(due);
async function build(){
 if(!isAdmin())throw new Error("Only the admin can back up");
 if(!navigator.onLine)throw new Error("Connect to the internet to back up");const before=window.lastCached;
 await pull();const all=await allOrders();
 if(window.lastCached!==before)throw new Error("Could not reach the server. Try the backup again."); /* fails instead of saving a partial backup */
 return JSON.stringify({app:"afaf",createdAt:new Date().toISOString(),orders:all,pendingOrders:all.filter(isPend),deliveredOrders:all.filter(isDone),branches,stock,currency,countries,country,accounts:users,receipt:{paper:LS.get("paper"),footer:LS.get("rfoot")}},null,1)}
$("fbDl").onclick=async()=>{try{download(`afaf-full-backup-${day(Date.now())}.json`,await build(),"application/json");toast("Full backup downloaded")}catch(e){toast(errMsg(e))}};
let token="",exp=0,client=null,running=false;
const gis=document.createElement("script");gis.src="https://accounts.google.com/gsi/client";gis.async=true;document.head.appendChild(gis);
function getToken(){return new Promise((res,rej)=>{
 if(token&&Date.now()<exp)return res(token);
 const id=LS.get("gid");if(!id)return rej(new Error("Enter your Google Client ID in Settings first"));
 if(!window.google?.accounts)return rej(new Error("Google is still loading. Try again."));
 client=google.accounts.oauth2.initTokenClient({client_id:id,scope:"https://www.googleapis.com/auth/drive.file",
  callback:r=>{if(!r.access_token)return rej(new Error("Google sign-in failed"));token=r.access_token;exp=Date.now()+(r.expires_in-60)*1000;res(token)},
  error_callback:()=>rej(new Error("Google sign-in was closed or blocked"))});
 client.requestAccessToken({prompt:""})})}
async function upload(){
 if(running)return;running=true;
 try{const t=await getToken(),data=await build(),name=`afaf-full-backup-${day(Date.now())}.json`,auth={Authorization:"Bearer "+t};
  const q=await fetch("https://www.googleapis.com/drive/v3/files?q="+encv(`name='${name}' and trashed=false`),{headers:auth});
  if(!q.ok)throw new Error("Google Drive error "+q.status);
  const old=(await q.json()).files?.[0],form=new FormData();
  form.append("metadata",new Blob([JSON.stringify({name})],{type:"application/json"}));form.append("file",new Blob([data],{type:"application/json"}));
  const r=await fetch("https://www.googleapis.com/upload/drive/v3/files"+(old?"/"+old.id:"")+"?uploadType=multipart",{method:old?"PATCH":"POST",headers:auth,body:form});
  if(!r.ok)throw new Error("Google Drive upload failed ("+r.status+")");
  LS.set("glast",new Date().toISOString());due.hidden=true;info();toast("Backed up to Google Drive ✓")}
 finally{running=false}}
const info=()=>$("gInfo").textContent=LS.get("glast")?"Last backup: "+new Date(LS.get("glast")).toLocaleString():"No backup sent from this device yet.";
$("gId").value=LS.get("gid")||"";$("gAuto").checked=!!LS.get("gauto");info();
$("gId").onchange=()=>{LS.set("gid",$("gId").value.trim());token=""};
$("gAuto").onchange=()=>{LS.set("gauto",$("gAuto").checked);check()};
let ready=null;
const saved=m=>{LS.set("glast",new Date().toISOString());due.hidden=true;info();toast(m)};
async function share(){
 try{
  if(!ready)ready=new File([await build()],`afaf-full-backup-${day(Date.now())}.txt`,{type:"text/plain"});
  if(navigator.canShare?.({files:[ready]})){await navigator.share({files:[ready],title:"Afaf backup"});saved("Backup shared ✓")}
  else{download(ready.name,await ready.text(),"text/plain");saved("Downloaded. Now drag the file into Google Drive.");window.open("https://drive.google.com/drive/my-drive","_blank")}
  ready=null}
 catch(e){if(e.name==="NotAllowedError")return toast("Backup is ready. Tap the button once more.");ready=null;if(e.name!=="AbortError")toast(errMsg(e))}}
$("gShare").onclick=share;
const manual=()=>upload().catch(e=>toast(errMsg(e)));
$("gNow").onclick=manual;due.onclick=()=>LS.get("gid")?manual():share();
let tried="";
function check(){
 if(!isAdmin()||!LS.get("gauto")||isToday(LS.get("glast"))){due.hidden=true;return}
 due.hidden=false; /* one tap if Google blocks the automatic try */
 if(LS.get("gid")&&tried!==day(Date.now())&&window.google?.accounts&&navigator.onLine){tried=day(Date.now());upload().catch(()=>{})}}
setInterval(()=>{if(!me||document.hidden)return;check();if($("dash").classList.contains("on"))renderDash()},30000);
})();
