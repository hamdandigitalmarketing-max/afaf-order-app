/* Offline use: keeps a copy of data on this device, queues new orders and status changes, syncs when online. */
(()=>{
const online=api,uid=()=>(sess&&sess.uid)||"x";
const q=()=>LS.get("q_"+uid())||[];
function setQ(v){try{localStorage.setItem("afaf_q_"+uid(),JSON.stringify(v))}catch(e){throw new Error("Device storage is full. Connect to the internet.")}badge()}
let fast=!!sess,flushing=false;window.lastCached=0;
const chip=document.createElement("button");chip.type="button";chip.className="inst";chip.hidden=true;document.querySelector("header").appendChild(chip);
function badge(){const l=q();chip.hidden=!l.length;chip.textContent=(l.some(x=>x.err)?"⚠️ ":"⏳ ")+l.length+" waiting to sync"}
function overlay(path,rows){
 rows=JSON.parse(JSON.stringify(rows||[]));
 if(path.startsWith("/rest/v1/orders?select=id,data")&&path.endsWith("offset=0"))q().forEach(x=>{
  if(x.t==="add"){if(!rows.some(r=>r.data.uid===x.body.data.uid))rows.unshift({id:x.id,data:x.body.data})}
  else{const r=rows.find(r=>String(r.id)===x.id);if(r)r.data=x.body.data}});
 if(path.startsWith("/rest/v1/stock?select"))q().filter(x=>x.t==="add"&&x.body.status!=="cancelled").forEach(x=>(x.body.data.items||[]).forEach(i=>{const r=rows.find(r=>r.branch===x.body.branch&&r.product===i.k);if(r)r.qty-=i.qty}));
 return rows}
api=async function(path,o={}){
 const method=o.method||"GET",isOrder=path.startsWith("/rest/v1/orders");
 if(method==="GET"&&path.startsWith("/rest/")){
  const key="c_"+uid()+path,hit=LS.get(key);
  if(hit&&(fast||!navigator.onLine)){window.lastCached++;return overlay(path,hit)}
  try{const r=await online(path,o);LS.set(key,r);return overlay(path,r)}
  catch(e){if(e.net&&hit){window.lastCached++;return overlay(path,hit)}throw e}}
 const add=isOrder&&method==="POST"&&o.body&&!Array.isArray(o.body);
 const upd=method==="PATCH"&&path.match(/^\/rest\/v1\/orders\?id=eq\.(\d+)$/);
 if(!add&&!upd)return online(path,o);
 if(add)o.body.data.uid=o.body.data.uid||(Date.now().toString(36)+Math.random().toString(36).slice(2));
 const waiting=upd&&q().find(x=>x.id===upd[1]);
 if(!waiting&&navigator.onLine){try{return await online(path,o)}catch(e){if(!e.net)throw e}}
 const l=q(),id=add?String(Date.now()):upd[1],old=l.find(x=>x.id===id);
 if(add)l.push({t:"add",id,body:o.body});
 else if(old){old.body.data={...o.body.data};if(old.t==="add"){old.body.status=o.body.data.status;old.body.branch=o.body.data.branch}delete old.err}
 else l.push({t:"upd",id,body:o.body});
 setQ(l);toast("Saved on this device. It will sync when online.");return[{id:+id}]};
async function flush(){
 if(flushing||!me||!navigator.onLine||!q().length)return;flushing=true;let sent=0;
 try{for(const item of q()){
  const sig=JSON.stringify(item.body);
  try{
   if(item.t==="add"){const found=await online("/rest/v1/orders?select=id&data->>uid=eq."+encv(item.body.data.uid));
    if(!found.length)mustChange(await online("/rest/v1/orders",{method:"POST",body:item.body,prefer:"return=representation"}))}
   else mustChange(await online("/rest/v1/orders?id=eq."+item.id,{method:"PATCH",body:item.body,prefer:"return=representation"}));
   /* keep it queued if it was changed while being sent */
   setQ(q().filter(x=>!(x.id===item.id&&JSON.stringify(x.body)===sig)));sent++}
  catch(e){if(e.net||e.auth)break;setQ(q().map(x=>x.id===item.id?{...x,err:errMsg(e)}:x))}}}
 finally{flushing=false}
 if(sent){toast("Synced "+sent+" change(s) ✓");autoSync()}}
chip.onclick=()=>{const bad=q().find(x=>x.err);if(bad)toast("Not synced: "+bad.err);else if(!navigator.onLine)toast("Waiting for internet");flush()};
const enterApp=enter;enter=async function(){await enterApp();fast=false;badge();flush().then(autoSync)};
net=function(){$("net").textContent=navigator.onLine?"● Online":"○ Offline – saving on this device"};
addEventListener("online",flush);setInterval(flush,15000);
})();
