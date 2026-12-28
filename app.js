/* © 2026 AHBA Development — Proprietary & confidential. Unauthorized copying, reuse, or distribution is prohibited. */
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const money = n => `₱${Number(n).toLocaleString('en-PH')}`;
// HTML-escape values interpolated into innerHTML — stops markup-break / stored XSS from field-entered data.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// On-demand loaders for heavy libraries (xlsx ≈ 900KB, jszip) so they stay OFF the initial render path.
function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src; s.async=true; s.onload=res; s.onerror=()=>rej(new Error('load failed: '+src)); document.head.appendChild(s); }); }
let _xlsxP, _jszipP;
function ensureXLSX(){ return window.XLSX ? Promise.resolve() : (_xlsxP||(_xlsxP=loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'))); }
// Styled build (xlsx-js-style = SheetJS 0.18.5 + cell styles; same API kaya ligtas
// i-overwrite ang global XLSX) — kailangan ng Analyze export (yellow header/borders/fills).
let _xlsxStyleP=null;
function ensureXLSXStyle(){ return (window.XLSX&&window.XLSX.__styled)?Promise.resolve():(_xlsxStyleP||(_xlsxStyleP=loadScript('https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js').then(()=>{ window.XLSX.__styled=true; }))); }
function ensureJSZip(){ return window.JSZip ? Promise.resolve() : (_jszipP||(_jszipP=loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'))); }

const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  route:'<circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M6 16V9a4 4 0 0 1 4-4h5"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  clipboard:'<path d="M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h6"/>',wallet:'<path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v12H5a3 3 0 0 1-3-3V6"/><path d="M16 13h4"/>',chevron:'<path d="m9 18 6-6-6-6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m20 6-11 11-5-5"/>',truck:'<path d="M10 17h4V5H2v12h3M14 9h4l4 4v4h-3M8 17a3 3 0 1 1-6 0M22 17a3 3 0 1 1-6 0"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',expand:'<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',close:'<path d="m18 6-12 12M6 6l12 12"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',spark:'<path d="m12 3-1.5 4.5L6 9l4.5 1.5L12 15l1.5-4.5L18 9l-4.5-1.5L12 3ZM5 16l-.8 2.2L2 19l2.2.8L5 22l.8-2.2L8 19l-2.2-.8L5 16Z"/>',pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/>',wrench:'<path d="M14.7 6.3a4 4 0 0 0-5-5L7 4l3 3 2.7-2.7a4 4 0 0 0 2 5L5 19l-2 2 2 2 2-2 9.7-9.7a4 4 0 0 0 5-5L19 9l-3-3 2.7-2.7Z"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
};
function injectIcons(){ $$('[data-icon]').forEach(el=>{const name=el.dataset.icon;el.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]||icons.info}</svg>`}) }

const names=Array.from({length:20},(_,i)=>`AHBA_SLI${String(i+1).padStart(3,'0')}`);
const areas=['Quezon City','Manila','Makati','Pasig','Taguig','Caloocan','Parañaque','Mandaluyong','San Juan','Marikina'];
const statuses=['on-site','en-route','on-site','available','en-route','on-site','en-route','available','on-site','en-route','on-site','offline','en-route','on-site','available','en-route','on-site','offline','available','en-route'];
const colors=['#1a9d79','#4086e8','#9a6edb','#ee8564','#16a0ad','#e3a23c'];
// Teams are loaded PURELY from the DB (org-scoped by RLS) via syncTeamsFromDb — no hardcoded seed,
// so each org sees only its own field teams (subcon never sees GC's teams, and vice-versa).
let teams=[];

// Supabase (read-only here) for the Accounts panel
const SUPA_URL='https://avjzkfxgzeyxtihkofed.supabase.co';
const SUPA_KEY='sb_publishable_2JM51zp2r5GUICznc6Nz4Q_B4UFS1da';
// Authorization token for REST calls: logged-in dashboard user's JWT (falls back to public key pre-login).
// Once RLS is locked to authenticated-only, all data calls must carry this user token.
window.__ahbaTok = window.__ahbaTok || null;
function dashTok(){ return window.__ahbaTok || SUPA_KEY; }
// WRITE INTEGRITY (owner 2026-10-04, Phase 2B): ang raw fetch ay HINDI nag-eerror sa HTTP
// 4xx/5xx, kaya dati ang palyadong PATCH (expired session, RLS, conflict) ay nagpapakita pa
// rin ng success toast at nag-a-update ng screen. Bawat kritikal na write ay dumadaan na
// dito: kapag hindi OK ang sagot ng server, mag-th-throw para ang catch ng tumawag ang
// magpakita ng malinaw na error at HINDI ituloy ang local/UI success path.
async function reqOk(r,what){
  if(r && r.ok) return r;
  let d=''; try{ d=(await r.text()).slice(0,140); }catch(e){}
  const msg=(what||'Write')+' was NOT saved — HTTP '+(r?r.status:'network')+(d?' · '+d:'');
  console.error('[AHBA write-check] '+msg);
  throw new Error(msg);
}
// ---- App version stamp + auto "new version" nudge (kills stale-cache confusion after deploy) ----
const APP_VERSION='2026-12-28.3';
function _stampVersion(){ try{ const el=document.getElementById('appVerStamp'); if(el) el.textContent='v'+APP_VERSION; }catch(e){} }
function _showVerNudge(){
  if(document.getElementById('verNudge')) return;
  const b=document.createElement('div');
  b.id='verNudge';
  b.textContent='🔄 New console version — tap to refresh';
  b.style.cssText='position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:99999;background:#0d3b34;color:#fff;font:600 12px Manrope,sans-serif;padding:9px 16px;border-radius:0 0 12px 12px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.28)';
  b.onclick=()=>location.reload();
  document.body.appendChild(b);
}
// True only if `dep` is a STRICTLY NEWER version than `cur` (YYYY-MM-DD.N).
// Guards against a stale/CDN-cached version.json (older value) causing a false "new version" nudge.
function _verNewer(dep,cur){
  if(!dep||!cur) return false;
  const a=String(dep).split('.'), b=String(cur).split('.');
  if(a[0]!==b[0]) return a[0]>b[0];                         // date part — lexicographic is correct
  return (parseInt(a[1]||'0',10) > parseInt(b[1]||'0',10)); // numeric suffix (.3 vs .10 handled)
}
async function checkAppVersion(){
  try{
    const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});
    if(!r.ok) return;
    const j=await r.json();
    const dep=j&&j.version;
    if(dep && _verNewer(dep,APP_VERSION)) _showVerNudge();   // only when deployed is genuinely newer
  }catch(e){}
}
// ---- Reliability & Scale: superadmin health widget (read-only) ----
const HEALTH_THRESHOLDS = {
  dbAmber: 0.70, dbRed: 0.90,      // fraction of db_size_cap_bytes
  connAmber: 0.80, connRed: 0.95,  // fraction of max_connections
  longAmber: 1, longRed: 3         // long-running query count
};
let _healthTimer = null;
async function fetchSystemHealth(){
  try{
    const r = await fetch(`${SUPA_URL}/rest/v1/rpc/system_health`, {
      method:'POST',
      headers:{ apikey:SUPA_KEY, Authorization:'Bearer '+dashTok(), 'Content-Type':'application/json' },
      body:'{}'
    });
    if(!r.ok) return null;
    return await r.json();
  }catch(e){ return null; }
}
function _healthStatus(h){
  // returns {level:'green'|'amber'|'red', msgs:[...]}
  const msgs=[]; let level='green';
  const bump=l=>{ if(l==='red') level='red'; else if(l==='amber'&&level!=='red') level='amber'; };
  const cap=Number(h.db_size_cap_bytes)||8589934592;
  const dbFrac=Number(h.db_size_bytes)/cap;
  if(dbFrac>=HEALTH_THRESHOLDS.dbRed){ bump('red'); msgs.push('Database is near its size limit.'); }
  else if(dbFrac>=HEALTH_THRESHOLDS.dbAmber){ bump('amber'); msgs.push('Database size is growing — monitor capacity.'); }
  const maxc=Number(h.max_connections)||0, conn=Number(h.connections)||0;
  const cFrac=maxc? conn/maxc : 0;
  if(cFrac>=HEALTH_THRESHOLDS.connRed){ bump('red'); msgs.push('Connections near the limit.'); }
  else if(cFrac>=HEALTH_THRESHOLDS.connAmber){ bump('amber'); msgs.push('Connection usage is high.'); }
  const lr=Number(h.long_running)||0;
  if(lr>=HEALTH_THRESHOLDS.longRed){ bump('red'); msgs.push(lr+' slow queries running (>30s).'); }
  else if(lr>=HEALTH_THRESHOLDS.longAmber){ bump('amber'); msgs.push(lr+' slow query running (>30s).'); }
  return {level, msgs};
}
async function renderHealthWidget(){
  const box=document.getElementById('healthWidget');
  if(!box) return;
  const u=window.dashUser;
  if(!(u&&u.is_super)){ box.style.display='none'; return; }
  box.style.display='';
  const dot=document.getElementById('healthDot');
  const sum=document.getElementById('healthSummary');
  const ban=document.getElementById('healthBanner');
  const h=await fetchSystemHealth();
  if(!h || h.ok===false){
    if(dot) dot.style.background='#9aa6a2';
    if(sum) sum.textContent='health unavailable';
    if(ban) ban.style.display='none';
    return;
  }
  const st=_healthStatus(h);
  const colors={green:'#11825f',amber:'#c98a00',red:'#c0392b'};
  if(dot) dot.style.background=colors[st.level];
  const dbGB=(Number(h.db_size_bytes)/1073741824).toFixed(2);
  const capGB=(Number(h.db_size_cap_bytes)/1073741824).toFixed(0);
  if(sum) sum.textContent=`DB ${dbGB}/${capGB} GB · ${h.connections}/${h.max_connections} conn · ${h.long_running} slow`;
  if(ban){
    if(st.level==='green'||!st.msgs.length){ ban.style.display='none'; }
    else{
      ban.style.display='';
      ban.textContent=st.msgs.join(' ');
      ban.style.background = st.level==='red' ? '#fdecea' : '#fff6e0';
      ban.style.color = colors[st.level];
    }
  }
}
function startHealthWidget(){
  if(_healthTimer){ clearInterval(_healthTimer); _healthTimer=null; }
  const u=window.dashUser; const isSuper=!!(u&&u.is_super);
  // OPTION C: EVERY console user gets the 🩺 Check system button. Superadmin additionally
  // sees the live DB summary + Refresh; regular users get the button only, at ang check
  // card mismo ay nagtatago ng DB internals para sa kanila (see opsSystemCheck).
  const box=document.getElementById('healthWidget'); if(box) box.style.display='';
  const ob=document.getElementById('opsCheckBtn'); if(ob) ob.onclick=opsSystemCheck;
  const rb=document.getElementById('healthRefresh');
  if(!isSuper){
    const sum=document.getElementById('healthSummary'); if(sum) sum.textContent='';
    if(rb) rb.style.display='none';
    return;
  }
  if(rb){ rb.style.display=''; rb.onclick=renderHealthWidget; }
  renderHealthWidget();
  _healthTimer=setInterval(()=>{ if(document.getElementById('overviewPage')?.classList.contains('active')) renderHealthWidget(); }, 60000);
}
// ---- 🩺 One-click system check (LAHAT ng console user — Option C) ----
// Measures the app + database + internet in one go, gives a plain-English verdict, and
// refreshes the JO data. Regular users see a simplified card (no DB internals); superadmin
// sees the full detail. Read-only + refresh lang — walang binubura o binabago kailanman.
async function opsSystemCheck(){
  const isSuper=!!(window.dashUser&&window.dashUser.is_super);
  let ov=document.getElementById('opsCheckOverlay');
  if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='opsCheckOverlay';
  ov.style.cssText='position:fixed;inset:0;z-index:10000;background:rgba(8,44,40,.45);display:flex;align-items:center;justify-content:center;padding:20px';
  ov.innerHTML='<div id="opsCheckCard" style="background:#fff;border-radius:16px;max-width:530px;width:100%;padding:22px;font:500 13px system-ui;color:#2a3a36;box-shadow:0 24px 60px rgba(0,0,0,.35)"></div>';
  ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
  document.body.appendChild(ov);
  const card=ov.querySelector('#opsCheckCard');
  card.innerHTML='<b style="font:800 15px Manrope">🩺 Check system</b><div style="margin-top:10px;color:#6b7772">Measuring the app, database, and internet… (~10 seconds)</div>';
  const t=async(url,opts)=>{ const s=performance.now(); try{ const r=await fetch(url,opts); await r.text(); return {ms:Math.round(performance.now()-s),http:r.status}; }catch(e){ return {ms:Math.round(performance.now()-s),http:0}; } };
  const tokenOk=await ensureFreshTok();
  const H={apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()};
  const api=[]; for(let i=0;i<3;i++) api.push(await t(`${SUPA_URL}/rest/v1/jobs?select=id&limit=1`,{headers:H}));
  const st=[]; for(let i=0;i<2;i++) st.push(await t('version.json?cb='+Date.now(),{cache:'no-store'}));
  const avg=a=>Math.round(a.reduce((x,y)=>x+y.ms,0)/a.length);
  const apiAvg=avg(api), stAvg=avg(st), api401=api.some(x=>x.http===401);
  // DB internals: superadmin lang ang kumukuha at nakakakita
  let h=null; if(isSuper){ try{ h=await fetch(`${SUPA_URL}/rest/v1/rpc/system_health`,{method:'POST',headers:{...H,'Content-Type':'application/json'},body:'{}'}).then(r=>r.ok?r.json():null); }catch(e){} }
  let jobsN='—', jobsMs=0;
  try{ const s=performance.now(); const rows=await AHBACloud.getJobs(); jobsMs=Math.round(performance.now()-s); jobsN=rows.length; jobs=rows; renderJobs(); }catch(e){}
  const dbBad=h && (h.connections>=h.max_connections*0.8 || h.long_running>0);
  let verdict, tone;
  if(api401){ verdict='⚠ Your session has expired — press HARD RELOAD below to log in again. Nothing is lost.'; tone='#c2503a'; }
  else if(dbBad){ verdict=`⚠ The database is under pressure right now (${h.connections}/${h.max_connections} connections · ${h.long_running} slow queries) — keep an eye on it; report it if it persists.`; tone='#b8860b'; }
  else if(apiAvg>500 && stAvg>400){ verdict=`🌐 The system is HEALTHY — your INTERNET CONNECTION is slow right now (${apiAvg}ms per call; normal ~180ms). Nothing to fix in the app; it will recover when the connection improves.`; tone='#b8860b'; }
  else if(apiAvg>500){ verdict=`⚠ The route to the server is slow right now (${apiAvg}ms) but other sites are fast — a temporary network issue in between. The system itself is healthy; try again later.`; tone='#b8860b'; }
  else { verdict='✅ ALL HEALTHY — the app, server, and connection are fast.'; tone='#0e7a55'; }
  const row=(l,v)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #f0f3f1"><span style="color:#6b7772">${l}</span><b style="text-align:right">${v}</b></div>`;
  card.innerHTML='<b style="font:800 15px Manrope">🩺 Check system</b>'
    +`<div style="margin:12px 0;padding:11px 13px;border-radius:10px;background:${tone==='#0e7a55'?'#e9f6f0':'#fff6e0'};color:${tone};font-weight:700">${verdict}</div>`
    +row('Session', tokenOk&&!api401?'✅ OK':'⚠ log in again')
    +row('Server speed (3 calls)', apiAvg+'ms '+(apiAvg<=350?'✅':'🐌'))
    +row('Site / internet speed', stAvg+'ms '+(stAvg<=400?'✅':'🐌'))
    +(isSuper?row('Database', h?`${h.connections}/${h.max_connections} conn · ${h.long_running} slow · ${(h.db_size_bytes/1073741824).toFixed(2)} GB`:'—'):'')
    +row('JO data', jobsN+' rows · '+jobsMs+'ms · refreshed ✅')
    +'<div style="font-size:10.5px;color:#9aa6a2;margin-top:8px">Hard reload = a fresh page load. No data is ever deleted — only unsaved typing in an open form is lost.</div>'
    +'<div style="display:flex;gap:8px;margin-top:12px"><button onclick="location.reload()" style="flex:1;border:0;background:#082c28;color:#fff;border-radius:10px;padding:11px;font:700 12px system-ui;cursor:pointer">🔄 Hard reload</button><button onclick="document.getElementById(&quot;opsCheckOverlay&quot;).remove()" style="flex:1;border:1px solid #dfe5df;background:#fff;border-radius:10px;padding:11px;font:700 12px system-ui;cursor:pointer">Close</button></div>';
}

// Data comes PURELY from the DB (org-scoped by RLS) — no hardcoded/demo seed and no cross-user
// localStorage cache, so a subcontractor never sees GC (or any other org's) jobs/expenses/activity.
let jobs=[];
let expenses=[];
const activity=[];

// UI state
let mapFilter='all';
let notifReadAt=Number(localStorage.getItem('ahba_notif_read')||0);

// 4C F3 (owner 2026-10-07): ang fieldflow_jobs/fieldflow_expenses localStorage cache ay
// DEAD — walang kahit isang bumabasa nito kahit saan. Ang dating body ng save() ay
// nagse-serialize ng BUONG jobs array bawat mutation (at quota-full na device ay
// nag-th-throw dito, naputputol ang render chain). Mananatili ang save() bilang no-op
// para sa mga caller; ang lumang naipon na cache ay nililinis nang isang beses.
function save(){}
try{ localStorage.removeItem('fieldflow_jobs'); localStorage.removeItem('fieldflow_expenses'); }catch(e){}
function statusLabel(s){ if(!s)return '—'; if(s==='negative')return 'Incomplete'; return s.split('-').map(x=>x?(x[0].toUpperCase()+x.slice(1)):'').join(' ')}
function todayTotal(){return expenses.reduce((a,b)=>a+Number(b.amount),0)}
function showToast(msg){$('#toast span').textContent=msg;$('#toast').classList.add('show');clearTimeout(showToast._t);showToast._t=setTimeout(()=>$('#toast').classList.remove('show'),2600)}
// Fire a phone push (Web Push) to a team or audience via the send-push Edge Function
function pushNotify(payload){ try{ fetch(`${SUPA_URL}/functions/v1/send-push`,{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()},body:JSON.stringify(payload)}).catch(()=>{}); }catch(e){} }

function dayStr(d){return new Date(d).toLocaleDateString('en-CA',{timeZone:TZ});}
// Canonical Manila calendar-day a job was FINISHED. Uses the authoritative completion/negative
// timestamp, falling back to updated_at only for older rows that predate those columns.
// All "completed/cancelled/negative today" buckets must go through this — never raw updated_at.
function finishedDay(j){ return dayStr(j.status==='completed' ? (j.completed_at||j.updatedAt) : j.status==='negative' ? (j.negative_at||j.updatedAt) : j.updatedAt); }
function timeAgo(ts){ if(!ts)return''; const s=(Date.now()-new Date(ts))/1000; if(s<60)return Math.max(1,Math.round(s))+'s'; if(s<3600)return Math.round(s/60)+'m'; if(s<86400)return Math.round(s/3600)+'h'; return Math.round(s/86400)+'d'; }
function renderLiveActivity(){
  const el=$('#activityList'); if(!el)return;
  const map={completed:['check','','Job completed'],'en-route':['truck','blue','Team en route'],'on-site':['pin','','Arrived on site'],'in-progress':['wrench','blue','Work in progress'],negative:['info','coral','Marked negative'],assigned:['truck','blue','Dispatched'],cancelled:['info','coral','Cancelled'],for_validation:['clipboard','','For validation'],pending:['info','','For dispatch'],rejected:['info','coral','Rejected']};
  const items=jobs.filter(j=>j.updatedAt).slice().sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,8);
  if(!items.length){ el.innerHTML='<div style="padding:24px;text-align:center;color:#9aa6a2;font-size:11px">No field activity yet.</div>'; return; }
  el.innerHTML=items.map(j=>{ const m=map[j.status]||['info','','Updated']; const who=j.team?`<b>${j.team}</b> · `:''; return `<div class="activity-item" data-detail="${j.id}" style="cursor:pointer"><span class="activity-icon ${m[1]}" data-icon="${m[0]}"></span><div class="activity-copy"><strong>${m[2]}</strong><p>${who}${j.subscriber||j.id}</p></div><time>${timeAgo(j.updatedAt)}</time></div>`; }).join('');
  injectIcons();
  $$('#activityList [data-detail]').forEach(r=>r.onclick=()=>openJobDetail(r.dataset.detail));
}
function renderOverview(){
  const today=manilaToday();
  const isToday=d=>d && dayStr(d)===today;
  const loadToday=d=>!d||String(d).slice(0,10)===today;
  // Jobs completed today (resets to 0 each new day).
  //   Numerator  = completed by the WHOLE org today (GC + Subcon — `jobs` is already
  //                cross-org for a GC user, own-org for a subcon).
  //   Denominator= job orders actually DISPATCHED for the day (sent to a team), NOT the
  //                whole For-Dispatch pool. A JO counts as dispatched if it has a team,
  //                has been dispatched at least once, or already reached a post-dispatch
  //                status (assigned … completed / incomplete / cancelled).
  const doneJobs=jobs.filter(j=>j.status==='completed' && finishedDay(j)===today);
  const todaySet=jobs.filter(j=> (['completed','cancelled'].includes(j.status)? finishedDay(j)===today : loadToday(j.load_date)) );
  const POST_DISPATCH=['assigned','en-route','on-site','in-progress','completed','negative','cancelled'];
  const wasDispatched=j=> (Number(j.dispatch_count)||0)>0 || !!j.team || POST_DISPATCH.includes(j.status);
  const dispatchedToday=todaySet.filter(wasDispatched);
  if($('#completedCount')) $('#completedCount').textContent=doneJobs.length;
  if($('#completedTarget')) $('#completedTarget').textContent=Math.max(dispatchedToday.length,doneJobs.length);
  if($('#completedFoot')) $('#completedFoot').textContent=`${doneJobs.length} done`;
  // Teams on the road = online (timed-in) teams only
  const online=Object.entries(shiftByTeam).filter(([k,s])=>s.online);
  if($('#activeTeamCount')) $('#activeTeamCount').textContent=online.length;
  if($('#availableTeamText')) $('#availableTeamText').textContent=`${online.length} online now`;
  if($('#teamAvatars')) $('#teamAvatars').innerHTML=online.slice(0,6).map(([k])=>{const t=teams.find(x=>x.code===k);return `<span style="background:#18a57b">${t?t.short:k.slice(-3)}</span>`}).join('');
  // Avg completion time today (encode → completion, same-day)
  // Avg completion time per JO = dispatch (scheduled_at) → completed_at, for field-team completions today.
  // (created_at is the sales-encode time — often days earlier — so it's a fallback only.)
  const mins=[]; doneJobs.forEach(j=>{ if(!j.team) return; const start=j.scheduled_at||j.created_at, done=j.completed_at||j.updatedAt; if(start&&done){ const d=(new Date(done)-new Date(start))/60000; if(d>0&&d<24*60) mins.push(d); } });
  if(mins.length){ const avg=Math.round(mins.reduce((a,b)=>a+b,0)/mins.length); if($('#avgTime'))$('#avgTime').textContent=`${Math.floor(avg/60)}h ${String(avg%60).padStart(2,'0')}m`; if($('#avgSub'))$('#avgSub').textContent=`avg per JO · ${mins.length} completed today`; }
  else { if($('#avgTime'))$('#avgTime').textContent='—'; if($('#avgSub'))$('#avgSub').textContent='no completed jobs yet today'; }
  // 7-day completed mini-bars (real)
  const bars=[]; for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const ds=dayStr(d); bars.push(jobs.filter(j=>j.status==='completed'&&finishedDay(j)===ds).length); }
  const mx=Math.max(...bars,1); if($('#completionBars')) $('#completionBars').innerHTML=bars.map(n=>`<span style="height:${6+Math.round(n/mx*34)}px"></span>`).join('');
  renderTeamLocations();
  renderLiveActivity();
  renderNotifPop();
  injectIcons();
  renderExpenses();renderJobs();
}
// ---------- Live GPS map (Leaflet) ----------
const AREA_COORDS={'Quezon City':[14.676,121.043],'Manila':[14.599,120.984],'Makati':[14.554,121.024],'Pasig':[14.576,121.085],'Taguig':[14.520,121.053],'Caloocan':[14.651,120.972],'Parañaque':[14.479,121.019],'Mandaluyong':[14.577,121.037],'San Juan':[14.601,121.030],'Marikina':[14.650,121.102]};
function areaCoord(a){if(!a)return null;if(AREA_COORDS[a])return AREA_COORDS[a];const k=Object.keys(AREA_COORDS).find(x=>x.toLowerCase()===String(a).toLowerCase());return k?AREA_COORDS[k]:null;}
const SUB_FIELDS=['dispatch_status','driver','tech1','mapping_team','mapping_remarks','dispatched_remarks','ibass_acct_no','job_order_no','vas_no','play_type','special_note','ref_no','new_ref','primary_no','other_contact_no','first_name','middle_name','last_name','house_no','street_name','village','district','brgy','city','in_charge','source_of_sales','referral_name','deleted_at','deleted_by','load_type','current_plan','ticket_no'];
const safeName=s=>(s||'subscriber').replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,' ').trim()||'subscriber';
// ---------- 🖼 In-page photo lightbox (owner 2026-12-22) ----------
// Lahat ng picture sa console ay bumubukas DITO, hindi na sa bagong browser tab:
// Esc / ✕ / click sa dilim = balik sa main window · ←/→ = lipat ng photo ·
// click sa photo = zoom · ⬇ Download = ISANG photo, filename kapareho ng bulk
// export ("SUBSCRIBER - LABEL.ext"). Native <dialog>.showModal ang gamit para
// laging NASA IBABAW ito ng kahit anong modal/dialog (browser top layer).
const LB_MIME_EXT={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','image/heic':'heic','image/heif':'heif','image/tiff':'tif','image/bmp':'bmp','image/svg+xml':'svg'};
const lbFileName=(name,label,ext)=>safeName(name)+' - '+safeName(label||'Photo')+'.'+(ext||'jpg');
(function(){
  let dlg,img,capEl,cntEl,prevB,nextB,list=[],idx=0;
  function build(){
    const st=document.createElement('style');
    st.textContent='#ahbaLB{border:0;padding:0;background:transparent;max-width:100vw;max-height:100vh;width:100vw;height:100vh;outline:none}'
      +'#ahbaLB::backdrop{background:rgba(5,20,17,.92)}'
      +'#ahbaLB .lbWrap{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}'
      +'#ahbaLB .lbStage{flex:1;display:flex;align-items:center;justify-content:center;width:100%;min-height:0;overflow:auto;padding:14px}'
      +'#ahbaLB img{max-width:min(94vw,1400px);max-height:82vh;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.5);cursor:zoom-in}'
      +'#ahbaLB.zoom img{max-width:none;max-height:none;cursor:zoom-out}'
      +'#ahbaLB .lbBar{flex:none;display:flex;align-items:center;gap:14px;padding:10px 16px 16px;color:#d7e8e0;font-size:12px}'
      +'#ahbaLB .lbCap{font-weight:700;max-width:60vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      +'#ahbaLB .lbCnt{color:#8fb7a8;font-size:11px}'
      +'#ahbaLB button{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:999px;width:38px;height:38px;font-size:16px;cursor:pointer;line-height:1}'
      +'#ahbaLB button:hover{background:rgba(255,255,255,.24)}'
      +'#ahbaLB .lbX{position:fixed;top:14px;right:16px}'
      +'#ahbaLB .lbDl{position:fixed;top:14px;right:66px;width:auto;padding:0 14px;font-size:12px;font-weight:700;display:flex;align-items:center;gap:6px}'
      +'#ahbaLB .lbPrev{position:fixed;left:14px;top:50%;transform:translateY(-50%)}'
      +'#ahbaLB .lbNext{position:fixed;right:14px;top:50%;transform:translateY(-50%)}'
      +'#ahbaLB .lbHint{position:fixed;top:20px;left:18px;font-size:10px;color:#8fb7a8}';
    document.head.appendChild(st);
    dlg=document.createElement('dialog'); dlg.id='ahbaLB';
    dlg.innerHTML='<div class="lbWrap"><span class="lbHint">Esc to go back</span>'
      +'<button type="button" class="lbDl" title="Download this photo">⬇ Download</button>'
      +'<button type="button" class="lbX" title="Close (Esc)">✕</button>'
      +'<button type="button" class="lbPrev" title="Previous (←)">‹</button><button type="button" class="lbNext" title="Next (→)">›</button>'
      +'<div class="lbStage"><img alt=""></div>'
      +'<div class="lbBar"><span class="lbCap"></span><span class="lbCnt"></span></div></div>';
    document.body.appendChild(dlg);
    img=dlg.querySelector('img'); capEl=dlg.querySelector('.lbCap'); cntEl=dlg.querySelector('.lbCnt');
    prevB=dlg.querySelector('.lbPrev'); nextB=dlg.querySelector('.lbNext');
    dlg.querySelector('.lbX').onclick=closeLb;
    dlg.querySelector('.lbDl').onclick=e=>{e.stopPropagation();lbDownload();};
    prevB.onclick=e=>{e.stopPropagation();go(-1);};
    nextB.onclick=e=>{e.stopPropagation();go(1);};
    img.onclick=e=>{e.stopPropagation();dlg.classList.toggle('zoom');};
    dlg.onclick=e=>{ if(e.target===dlg||e.target.classList.contains('lbWrap')||e.target.classList.contains('lbStage')) closeLb(); };
    dlg.addEventListener('cancel',e=>{e.preventDefault();closeLb();});   // Esc = balik sa main window
    dlg.addEventListener('keydown',e=>{ if(e.key==='ArrowLeft')go(-1); else if(e.key==='ArrowRight')go(1); });
  }
  function paint(){
    const p=list[idx]||{};
    img.src=p.url; img.alt=p.label||'';
    capEl.textContent=p.label||'';
    cntEl.textContent=list.length>1?(idx+1)+' / '+list.length:'';
    prevB.style.display=nextB.style.display=list.length>1?'':'none';
    dlg.classList.remove('zoom');
  }
  function go(d){ if(list.length<2)return; idx=(idx+d+list.length)%list.length; paint(); }
  function closeLb(){ try{dlg.close();}catch(_e){} img.src=''; }
  async function lbDownload(){
    const p=list[idx]||{};
    try{
      const blob=await (await fetch(p.url)).blob();
      const mime=String(blob.type||'').split(';')[0].toLowerCase();
      const pathExt=(String(p.url).split('?')[0].match(/\.([a-z0-9]{2,5})$/i)||[])[1];
      const ext=LB_MIME_EXT[mime]||(pathExt?pathExt.toLowerCase():'')||'jpg';
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
      a.download=lbFileName(p.name,p.label,ext);
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
    }catch(e){ showToast('Photo download failed: '+((e&&e.message)||e)); }
  }
  window.openLightbox=function(items,i){
    if(!dlg) build();
    list=(items||[]).map(x=>typeof x==='string'?{url:x}:x).filter(x=>x&&x.url);
    if(!list.length) return;
    idx=Math.min(Math.max((+i)||0,0),list.length-1);
    paint();
    if(!dlg.open){ try{dlg.showModal();}catch(_e){ dlg.show(); } }
  };
})();
let leafMap=null, teamMarkers={}, techIndex={}, trackLayer=null;
function haversineKm(a,b,c,d){const R=6371,toR=x=>x*Math.PI/180;const dLat=toR(c-a),dLng=toR(d-b);const s=Math.sin(dLat/2)**2+Math.cos(toR(a))*Math.cos(toR(c))*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
function isOnline(loc){return loc && loc.location_at && (Date.now()-new Date(loc.location_at))<15*60*1000}

// ---- Live team shifts (account + crew) read from today's attendance ----
let shiftByTeam={};   // { AHBA_SLI001: {account,driver,tech1,tech2,online,time_in} }
async function loadTeamShifts(){
  // Auth guard (owner 2026-10-03): anon read dito = RLS 200 [] → mukhang "walang shift"
  // nang walang error. Hintayin ang token; authReadyRefetch() ang unang tatawag ulit.
  if(!window.__ahbaTok){ console.info('[AHBA auth] shifts fetch skipped at '+Math.round(performance.now())+'ms — auth not ready yet'); return; }
  const today=manilaToday();
  const yd=new Date(); yd.setDate(yd.getDate()-1); const yest=yd.toLocaleDateString('en-CA',{timeZone:TZ});
  try{
    // Include yesterday too, so a team that timed in before midnight (and is still open) stays ONLINE.
    const r=await fetch(`${SUPA_URL}/rest/v1/attendance?select=username,work_date,time_in,time_out,work_account,crew_driver,crew_tech1,crew_tech2,deployed_verified,verified_by,verified_at&or=(work_date.eq.${today},work_date.eq.${yest})&order=time_in.desc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[];
    const m={};
    // Rows are newest-first. A team is ONLINE if ANY of its rows is still open (time_in && no time_out),
    // not just the latest — avoids showing an actually-logged-in team as offline.
    rows.forEach(a=>{
      const open=!!(a.time_in&&!a.time_out);
      const cur=m[a.username];
      if(!cur){
        m[a.username]={account:a.work_account||'',driver:a.crew_driver||'',tech1:a.crew_tech1||'',tech2:a.crew_tech2||'',online:open,time_in:a.time_in,verified:a.deployed_verified===true,verified_by:a.verified_by||'',verified_at:a.verified_at||''};
      } else if(open && !cur.online){
        // Found an open shift on an older row → upgrade to ONLINE, prefer its account/crew.
        cur.online=true; cur.time_in=a.time_in;
        cur.account=a.work_account||cur.account; cur.driver=a.crew_driver||cur.driver; cur.tech1=a.crew_tech1||cur.tech1; cur.tech2=a.crew_tech2||cur.tech2;
        if(a.deployed_verified===true){ cur.verified=true; cur.verified_by=a.verified_by||cur.verified_by; cur.verified_at=a.verified_at||cur.verified_at; }
      }
    });
    shiftByTeam=m;
  }catch(e){}
}
function teamCrew(code){const s=shiftByTeam[code]||{};return [s.driver,s.tech1,s.tech2].filter(Boolean).join(', ');}
// A team "moved" a load today → real deployment (not just a login test)
function teamHasActivity(code){
  const today=manilaToday();
  return jobs.some(j=>{
    if(j.team!==code) return false;
    if(!['en-route','on-site','in-progress','completed','negative'].includes(j.status)) return false;
    const d=j.load_date?String(j.load_date).slice(0,10):(j.updatedAt?new Date(j.updatedAt).toLocaleDateString('en-CA',{timeZone:TZ}):'');
    return !d || d===today;
  });
}
function teamCounted(code){const s=shiftByTeam[code]||{};return s.verified===true||teamHasActivity(code);}
// Dispatcher confirms (or unconfirms) that a signed-in team is really deployed
async function verifyTeamDeployed(code,val){
  const date=manilaToday();
  const who=currentOperator(), now=new Date().toISOString();
  const payload=val?{deployed_verified:true,verified_by:who,verified_at:now}:{deployed_verified:false,verified_by:null,verified_at:null};
  try{
    const _r=await fetch(`${SUPA_URL}/rest/v1/attendance?username=eq.${code}&work_date=eq.${date}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(payload)});
    await reqOk(_r,'Deployment verification');
    await loadTeamShifts();
    renderTeams($('#teamSearch')?.value||'');
    if($('#expensesPage')?.classList.contains('active')) renderExpenses();
    if($('#teamDetailModal')?.open) openTeamDetail(code);
    showToast(val?`${code} verified as deployed`:`${code} verification removed`);
  }catch(e){ showToast('❌ Verification did not save — '+e.message); }
}

// ---- Live real-time clock (Manila / Philippine Standard Time) ----
function updateShiftClock(){
  const now=new Date();
  const t=$('#clockTime'); if(t)t.textContent=now.toLocaleTimeString('en-PH',{timeZone:TZ,hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true});
  const d=$('#clockDate'); if(d)d.textContent=now.toLocaleDateString('en-PH',{timeZone:TZ,weekday:'long',month:'short',day:'numeric'})+' · PHT';
}
function initMap(){
  if(leafMap||typeof L==='undefined'||!document.getElementById('leafletMap'))return;
  leafMap=L.map('leafletMap',{zoomControl:true,attributionControl:false}).setView([14.5995,120.9842],11);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(leafMap);
  leafMap.on('click',()=>clearTeamTrack());   // tap empty map to clear a shown route
  setTimeout(()=>leafMap.invalidateSize(),200);
}
async function fetchTechLocations(){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/technicians?select=username,area,lat,lng,location_at`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[];
    techIndex={}; rows.forEach(t=>{techIndex[t.username]=t}); return rows;
  }catch(e){return Object.values(techIndex)}
}
async function renderTeamLocations(){
  initMap(); if(!leafMap)return;
  const rows=await fetchTechLocations();
  const today=manilaToday();
  const seen={};
  rows.forEach(t=>{
    if(t.lat==null||t.lng==null)return;
    // map shows TODAY's positions only — auto-clears at the start of each new day
    if(!t.location_at || new Date(t.location_at).toLocaleDateString('en-CA',{timeZone:TZ})!==today) return;
    if(!isOnline(t)) return;                       // STANDBY: show ONLINE (green) pins only
    seen[t.username]=1;
    const color='#18a57b';
    const popup=`<b>${t.username}</b><br>${t.area||''}<br>${t.location_at?'Updated '+fmtWhen(t.location_at):'—'}<br><span style="color:#178262;font-weight:700">Tap pin → show route history</span>`;
    if(teamMarkers[t.username]){
      teamMarkers[t.username].setLatLng([t.lat,t.lng]).setStyle({fillColor:color,color:color}).bindPopup(popup);
    }else{
      teamMarkers[t.username]=L.circleMarker([t.lat,t.lng],{radius:9,weight:2,color,fillColor:color,fillOpacity:.9}).addTo(leafMap).bindPopup(popup);
    }
    teamMarkers[t.username].off('click').on('click',e=>{ if(window.L&&L.DomEvent)L.DomEvent.stopPropagation(e); showTeamTrackOnMap(t.username); });
  });
  // remove markers no longer shown
  Object.keys(teamMarkers).forEach(u=>{if(!seen[u]){leafMap.removeLayer(teamMarkers[u]);delete teamMarkers[u]}});
  const withGps=rows.filter(t=>t.lat!=null).length;
  const onlineN=rows.filter(isOnline).length;
  const at=$('#availableTeamText'); if(at) at.textContent=`${onlineN} online · tap a pin for route`;
  populateMapHistTeams();   // keep the team-history dropdown in sync with the map
}
// Remove any route currently drawn on the map.
function clearTeamTrack(){ if(trackLayer&&leafMap){ try{ leafMap.removeLayer(trackLayer); }catch(e){} } trackLayer=null; }
// Populate the map's route-history team dropdown from all field accounts.
function populateMapHistTeams(){
  const sel=$('#mapHistTeam'); if(!sel) return;
  const cur=sel.value;
  // Build from the field-team list already loaded on the map (reliable — no separate fetch/lock).
  let list=(teams||[]).filter(t=>t&&t.code).map(t=>({code:t.code,name:t.name||t.code,area:t.area}));
  if(!list.length) list=Object.values(techIndex||{}).map(t=>({code:t.username,name:t.username,area:t.area}));
  // de-dup + sort by code
  const seen={}; list=list.filter(t=>t.code&&!seen[t.code]&&(seen[t.code]=1));
  list.sort((a,b)=>String(a.code).localeCompare(String(b.code)));
  const opts=list.map(t=>`<option value="${t.code}">${t.name}${t.area?(' · '+t.area):''}</option>`).join('');
  sel.innerHTML='<option value="">🧭 Select a team — travel history…</option>'+opts;
  if(cur) sel.value=cur;
  const d=$('#mapHistDate'); if(d&&!d.value) d.value=manilaToday();
}
// Snap a raw GPS trace to the actual road network (OSRM map-matching).
// Returns [[lat,lng],...] following the real roads, or null if unavailable
// (caller falls back to a direct line). Free public service, best-effort.
async function roadSnap(latlngs){
  try{
    if(!latlngs || latlngs.length<2) return null;
    let pts=latlngs;
    if(pts.length>95){ const step=Math.ceil(pts.length/95); pts=pts.filter((_,i)=>i%step===0 || i===latlngs.length-1); }
    if(pts.length<2) return null;
    const coords=pts.map(p=>`${(+p[1]).toFixed(6)},${(+p[0]).toFixed(6)}`).join(';');
    const url=`https://router.project-osrm.org/match/v1/driving/${coords}?overview=full&geometries=geojson&tidy=true&gaps=ignore`;
    const ctrl=new AbortController(); const to=setTimeout(()=>ctrl.abort(),8000);
    const r=await fetch(url,{signal:ctrl.signal}); clearTimeout(to);
    if(!r.ok) return null;
    const j=await r.json();
    if(j.code!=='Ok' || !Array.isArray(j.matchings) || !j.matchings.length) return null;
    const out=[];
    j.matchings.forEach(m=>{ const g=m&&m.geometry&&m.geometry.coordinates; if(Array.isArray(g)) g.forEach(c=>out.push([c[1],c[0]])); });
    return out.length>1?out:null;
  }catch(e){ return null; }
}
// Draw a team's location trail for a given date as a road-following line + numbered stops.
// Works for ANY team and ANY date (including offline teams / past days).
async function showTeamTrackOnMap(code, date){
  if(!leafMap) return;
  clearTeamTrack();
  date = date || manilaToday();
  let pts=[];
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/location_history?select=lat,lng,area,reason,created_at&username=eq.${encodeURIComponent(code)}&work_date=eq.${date}&order=created_at.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    pts=(r.ok?await r.json():[]).filter(p=>p.lat!=null&&p.lng!=null);
  }catch(e){}
  // append the latest known position as the "NOW" stop — only when viewing TODAY
  const cur=techIndex[code];
  if(date===manilaToday() && cur&&cur.lat!=null&&cur.lng!=null){
    const last=pts[pts.length-1];
    if(!last || Math.abs(+last.lat-+cur.lat)>1e-6 || Math.abs(+last.lng-+cur.lng)>1e-6)
      pts.push({lat:cur.lat,lng:cur.lng,area:cur.area,reason:'current',created_at:cur.location_at});
  }
  if(!pts.length){ showToast(`No location history for ${code} on ${date}`); return; }
  const isToday=date===manilaToday();
  const latlngs=pts.map(p=>[+p.lat,+p.lng]);
  const grp=L.layerGroup();
  let drawn=latlngs, snapped=false;
  if(latlngs.length>1){
    const road=await roadSnap(latlngs);
    if(road && road.length>1){                                                         // real roads travelled
      drawn=road; snapped=true;
      L.polyline(road,{color:'#0e6b50',weight:5,opacity:.9}).addTo(grp);
      L.polyline(road,{color:'#7fe0b8',weight:2,opacity:.9}).addTo(grp);                // subtle inner highlight
    } else {
      L.polyline(latlngs,{color:'#0e6b50',weight:3,opacity:.7,dashArray:'6,7'}).addTo(grp);  // fallback: direct line
    }
  }
  pts.forEach((p,i)=>{
    const isLast=i===pts.length-1;
    const label=(isLast&&isToday)?'NOW':String(i+1);
    const fill=(isLast&&isToday)?'#18a57b':'#f5c518', txt=(isLast&&isToday)?'#fff':'#3a2c08';
    const icon=L.divIcon({className:'trk-pin',html:`<div style="background:${fill};color:${txt};border:2px solid #fff;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center;font:800 9px Manrope;box-shadow:0 2px 6px rgba(0,0,0,.35)">${label}</div>`,iconSize:[22,22],iconAnchor:[11,11]});
    const time=p.created_at?fmtTime(p.created_at):'—';
    const place=p.area||`${(+p.lat).toFixed(4)}, ${(+p.lng).toFixed(4)}`;
    const why=(p.reason&&p.reason!=='current'&&p.reason!=='auto')?(' · '+p.reason):'';
    L.marker([+p.lat,+p.lng],{icon}).bindPopup(`<b>${code}</b> · stop ${label}<br>${place}<br>${time}${why}`).addTo(grp);
  });
  grp.addTo(leafMap); trackLayer=grp;
  try{ leafMap.fitBounds(L.latLngBounds(drawn).pad(0.25)); }catch(e){}
  showToast(`Route: ${code} · ${date} — ${pts.length} stop${pts.length===1?'':'s'}${snapped?' · snapped to roads':' · direct line'} (tap empty map to clear)`);
}
function renderJobs(){
  // Load the set of JOs with internal remarks once (GC console) → paints 📝 badges on re-render.
  if(isGcConsole() && !gcNotesLoaded){ gcNotesLoaded=true; loadGcNoteIds().then(()=>{ if($('#dispatchBoard')) renderJobs(); if($('#timelinePage')&&$('#timelinePage').classList.contains('active')) renderTimeline(); }); }
  const hist=!!dashHist, SRC=hist?dashHist:jobs;
  const today=hist?dashViewDate:manilaToday();
  const isToday=d=>d && new Date(d).toLocaleDateString('en-CA',{timeZone:TZ})===today;
  const loadToday=d=>!d || String(d).slice(0,10)===today;   // working set for the day
  if(!hist){
    maybePromptRollover();
    const pending=jobs.filter(j=>j.status==='pending');
    const _td=manilaToday();
    if($('#pendingBadge')) $('#pendingBadge').textContent=pending.filter(j=>!j.load_date||String(j.load_date).slice(0,10)===_td).length;
    // Advance-scheduled chip: mga assigned na load sa hinaharap (wala sa today's board)
    const _ac=$('#advSchedChip');
    if(_ac){ const _n=jobs.filter(x=>x.team&&x.status==='assigned'&&x.load_date&&String(x.load_date).slice(0,10)>_td).length;
      _ac.style.display=_n?'':'none'; _ac.textContent='📅 Advance-scheduled: '+_n+(_n===1?' load':' loads')+' → see Timeline'; }
    if($('#queueBody')) $('#queueBody').innerHTML=pending.slice(0,4).map(j=>`<tr><td><strong>${j.id}</strong><span>${j.priority}</span></td><td><strong>${esc(j.subscriber)}</strong></td><td>${j.type}</td><td>${esc(j.area)}</td><td><span class="status pending">${j.wait}</span></td><td><button class="assign-btn" data-assign="${j.id}">Assign</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty-cell">No jobs waiting for dispatch.</td></tr>';
    if($('#workOrderBody')) $('#workOrderBody').innerHTML=jobs.map(j=>`<tr data-jobid="${j.id}" data-date="${woRowDate(j)}" data-type="${(j.type||'').toLowerCase()}" data-status="${j.status}" data-text="${(j.id+' '+j.subscriber+' '+j.area).toLowerCase().replace(/"/g,'')}"><td><strong>${j.id}</strong><span>${j.priority}</span></td><td><strong>${esc(j.subscriber)}</strong><span>${esc(j.plan)}</span></td><td>${j.type}</td><td>${esc(j.area)}</td><td>${j.team||'—'}</td><td><span class="status ${j.status}">${statusLabel(j.status)}</span></td><td>${j.schedule}</td></tr>`).join('');
  }
  const stages=[['pending','For Dispatch'],['assigned','Acknowledged'],['en-route','Travel'],['on-site,in-progress','On Site'],['negative','Incomplete'],['completed','Completed'],['cancelled','Cancelled']];
  $('#dispatchBoard').innerHTML=stages.map(([keys,label])=>{
    let list;
    if(hist){ list=SRC.filter(j=>keys.split(',').includes(j.status)); }              // snapshot = that day's EOD set
    else if(keys==='negative'){ list=jobs.filter(j=>j.status==='negative'); }
    else if(keys==='completed'||keys==='cancelled'){ list=jobs.filter(j=>keys.split(',').includes(j.status)&&finishedDay(j)===today); }
    else { list=jobs.filter(j=>keys.split(',').includes(j.status)&&loadToday(j.load_date)); }
    list=list.filter(tlPassOrg);   // org scope applies to the loads board too
    if(keys==='pending'){ list=list.slice().sort((a,b)=>(b.dispatch_count||0)-(a.dispatch_count||0)); }
    // In a PREVIOUS-DATE view, allow carrying that day's Incomplete loads to today's For Dispatch.
    const carryBtn=(hist && keys==='negative' && list.length)?`<button class="assign-btn" data-carryneg="1" style="width:100%;margin:0 0 8px;background:#fff4e1;border-color:#f0d9a8;color:#a4690f">↩ Carry all to For Dispatch (today)</button>`:'';
    return `<div class="board-column" data-drop="${keys}"><div class="column-head"><strong>${label}</strong><span>${list.length}</span></div>${carryBtn}${list.map(jobCard).join('')||'<div class="job-card empty"><p>No jobs in this stage.</p></div>'}</div>`;
  }).join('');
  const encDate=j=> j.created_at ? new Date(j.created_at).toLocaleDateString('en-CA',{timeZone:TZ}) : '';
  const todayLoads=(hist ? [...new Map(SRC.map(j=>[j.id,j])).values()]
                         : [...new Map(jobs.filter(j=>encDate(j)===today).map(j=>[j.id,j])).values()]).filter(tlPassOrg);
  const cntBy=s=>todayLoads.filter(j=>j.status===s).length;
  const stats=[
    ['Total Turn-Ins', todayLoads.length, '#4285f4'],
    ['Incomplete',     cntBy('negative'),  '#c2503a'],
    ['Cancelled',      cntBy('cancelled'), '#7a8088'],
    ['Completed',      cntBy('completed'), '#11825f']
  ];
  $('#dispatchStats').innerHTML=stats.map(([l,n,c])=>`<div class="small-stat" style="border-left:4px solid ${c}"><span>${l}</span><strong style="color:${c}">${n}</strong></div>`).join('');
  if(!hist){ bindAssignButtons(); wireDispatchDnD(); applyJobTableFilter(); maybeCaptureSnapshot();
    if(!renderJobs._backfilled && window.dashUser && jobs.length){ renderJobs._backfilled=true; backfillSnapshots('2026-06-22'); } }
  else { $$('#dispatchBoard .job-card[data-detail]').forEach(c=>c.onclick=e=>{ if(e.target.closest('button'))return; openJobDetail(c.dataset.detail); });
    $$('#dispatchBoard [data-carryneg]').forEach(b=>b.onclick=()=>carryNegativesToDispatch((dashHist||[]).filter(j=>j.status==='negative').map(j=>j.id))); }
  applyDispatchSearch();
}
// Carry a previous day's Incomplete (negative) loads into TODAY's For Dispatch. They keep their
// original created_at, so they are NOT counted as new Turn-Ins (turn-ins = encoded today).
async function carryNegativesToDispatch(ids){
  ids=(ids||[]).filter(Boolean);
  if(!ids.length){ showToast('No incomplete loads to carry.'); return; }
  if(!confirm(`Carry ${ids.length} incomplete load(s) to today's For Dispatch?\n\nThey will go to the current For Dispatch (1st Load) but will NOT be counted as new Turn-ins.`)) return;
  const today=manilaToday(); let n=0;
  for(const id of ids){
    const j=jobs.find(x=>x.id===id);
    if(!j || j.status!=='negative') continue;     // only still-incomplete loads
    j.status='pending'; j.team=null; j.scheduled_at=null; j.load_date=today; j.priority='1st Load';
    histLog(j.id, `Carried to For Dispatch from ${dashViewDate||'previous day'} (not a new turn-in)`);
    if(window.AHBASyncFields) AHBASyncFields(j,{status:'pending',team:null,scheduled_at:null,load_date:today,priority:'1st Load'});   // 4B-1: owned fields lang
    else if(window.AHBASync) window.AHBASync(j);
    n++;
  }
  // Jump back to today's live view so the carried loads are visible in For Dispatch.
  const dEl=$('#tlDate'); if(dEl) dEl.value=today; dashHist=null; dashViewDate=null;
  const note=$('#dashHistNote'); if(note) note.style.display='none';
  save(); renderJobs(); if($('#timelinePage')?.classList.contains('active')) renderTimeline();
  showToast(`${n} incomplete load(s) carried to For Dispatch (not counted as turn-in)`);
}
function applyDispatchSearch(){
  const q=($('#dispatchSearch')?.value||'').toLowerCase().trim();
  $$('#dispatchBoard .board-column').forEach(col=>{
    let shown=0;
    col.querySelectorAll('.job-card[data-detail]').forEach(c=>{ const hit=!q||(c.dataset.name||'').includes(q); c.style.display=hit?'':'none'; if(hit)shown++; });
    const empty=col.querySelector('.job-card.empty'); if(empty) empty.style.display=q?'none':'';
    // show a "no match" hint when searching and nothing matched in this column
    let hint=col.querySelector('.search-empty');
    if(q && !shown){ if(!hint){ hint=document.createElement('div'); hint.className='job-card empty search-empty'; hint.innerHTML='<p>No match</p>'; col.appendChild(hint); } hint.style.display=''; }
    else if(hint){ hint.style.display='none'; }
  });
}
function appendHistory(h,line){const t=new Date().toLocaleString('en-PH',{timeZone:TZ,month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});return ((h||'')+`\n[${t}] ${line}`).trim();}
// Record ONE history line on the server. The client never sends the accumulated text,
// so it can never overwrite what is already stored — the DB appends atomically and a
// trigger rejects any write that would shorten history. Fire-and-forget on purpose:
// a missing log line must never block or fail the actual field update.
function histLog(id,line){
  try{ if(id&&line&&window.AHBACloud&&window.AHBACloud.appendJobHistory) window.AHBACloud.appendJobHistory(id,line); }
  catch(e){ console.warn('history:',e&&e.message); }
}
// A negative job is released back to dispatch at 5:00 AM (Manila) the NEXT day.
function negReleased(negAt){
  if(!negAt) return false;
  const md=new Date(negAt).toLocaleDateString('en-CA',{timeZone:TZ});
  const release=new Date(`${md}T05:00:00+08:00`); release.setDate(release.getDate()+1);
  return Date.now()>=release.getTime();
}
// Any dispatcher (dispatch-board access OR superadmin) is asked whether to return
// yesterday's leftover Incomplete loads to "For Dispatch".
function hasDispatchAccess(u){ return !!(u && (u.is_super || (Array.isArray(u.allowed_pages)&&u.allowed_pages.includes('dispatch')))); }
let rolloverChecking=false;
// Automatic rollover of Incomplete loads to For Dispatch has been DISABLED by request.
// Leftover/Incomplete loads stay where they are; dispatchers can still return a load
// to For Dispatch manually (unassign / ↩ For Dispatch).
const ROLLOVER_ENABLED=false;
// End-of-day rollover: auto-detect leftover loads, then PROMPT the dispatcher for confirmation.
function maybePromptRollover(){
  if(!ROLLOVER_ENABLED) return;
  const u=window.dashUser; if(!u || rolloverChecking) return;
  if(!hasDispatchAccess(u)) return;
  const today=manilaToday();
  const key='ahba_rollover_'+u.username;
  if(localStorage.getItem(key)===today) return;            // already decided today
  const cands=jobs.filter(j=> (j.status==='negative' && negReleased(j.negative_at)) ||
                              (j.status==='pending' && j.load_date && String(j.load_date).slice(0,10)<today));
  if(!cands.length) return;                                 // nothing to ask yet
  rolloverChecking=true;
  const incs=cands.filter(j=>j.status==='negative').length;
  const ok=confirm(`${cands.length} leftover loads from the previous day (${incs} Incomplete).\n\nReturn these to "For Dispatch" (1st Load priority)?\n\nOK = Return   ·   Cancel = Leave for now`);
  localStorage.setItem(key,today);                          // asked once today
  rolloverChecking=false;
  if(!ok){ showToast('Left the incomplete loads for now.'); return; }
  cands.forEach(j=>{
    let _rf;   // 4B-1: owned fields lang ng branch na tinahak
    if(j.status==='negative'){ j.status='pending'; j.team=null; j.priority='1st Load'; j.load_date=today; _rf={status:'pending',team:null,priority:'1st Load',load_date:today}; histLog(j.id,`Returned to For Dispatch (1st Load) by ${u.display_name||u.username}`); }
    else { j.priority='1st Load'; j.load_date=today; _rf={priority:'1st Load',load_date:today}; histLog(j.id,`Carried to For Dispatch (1st Load) by ${u.display_name||u.username}`); }
    if(window.AHBASyncFields) AHBASyncFields(j,_rf);
    else if(window.AHBASync) window.AHBASync(j);
  });
  showToast(`${cands.length} load(s) returned to For Dispatch.`);
  if(typeof renderOverview==='function') renderOverview();
}
function unassignJob(jobId){
  const j=jobs.find(x=>x.id===jobId); if(!j||!['assigned','en-route','negative'].includes(j.status))return;
  const wasNeg=j.status==='negative';
  j.status='pending'; j.team=null; j.scheduled_at=null; j.load_date=manilaToday(); if(wasNeg) j.priority='1st Load';
  histLog(j.id, wasNeg?'Manually returned → For Dispatch (1st Load)':'Moved back to For Dispatch');
  save(); showToast(`${jobId} → For Dispatch${wasNeg?' (High priority)':''}`);
  if(window.AHBASyncFields){ const _f={status:'pending',team:null,scheduled_at:null,load_date:manilaToday()}; if(wasNeg)_f.priority='1st Load'; AHBASyncFields(j,_f); }   // 4B-1
  else if(window.AHBASync) window.AHBASync(j);
  if(dashHist){ exitHistToToday(); } else { renderJobs(); if($('#timelinePage')?.classList.contains('active'))renderTimeline(); }
}
// WIMS materials sa anyo ng PAPEL na SAR form (owner 2026-10-13): Unit | Qty | Material
// Description sa eksaktong form order; ONU/IPTV serials sa taas; FOC Start/End/Reel sa
// ibaba; photos/report-id bilang maliit na meta. Ang mga field na WALA sa form (hal.
// bagong WIMS keys balang araw) ay idinidikit sa dulo ng table para walang nawawala.
function wimsMaterialsHTML(rows){
  const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const nice=k=>k.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const has=v=>!(v==null||v===''||v===0||v==='0');
  const FORM=[
    ['foc_m','Meters','Fiber Optic Cable ( FOC )'],
    ['kit_connector','Pcs.','APC Connector'],
    ['kit_patchcord','Pc.','APC/APC Patch Cord'],
    ['kit_terminalbox','Pc.','Terminal Box NIU'],
    ['f17_clamp_pc','Pcs.','F17 ( S-Clamp )'],
    ['f19_bracket_pc','Pc.','F19 ( House Bracket )'],
    ['f20_hook_pc','Pc.','F20 ( Mid S-Clamp )'],
    ['clip_5mm','Pcs.','Cable Clip'],
    ['cable_tie','Pcs.','Cable Tie'],
    ['dsided_tape_in','Inch','Double Sided Tape'],
    ['etape_in','Inch','Electrical Tape'],
    ['kit_saf','Pc.','SAF ( Kit )'],
    ['kit_sar','Pc.','SAR ( Kit )']
  ];
  const SKIP=['completed_at','team','technician','work_account','jo_number','subscriber','account_no','photos','iptv_count'];
  const META=['id','modem_serial','kit_remarks','photos_count','foc_start_m','foc_end_m','foc_reel_no','foc2_reel_no','foc2_end_m'];
  const KNOWN=new Set(FORM.map(f=>f[0]).concat(SKIP,META,['iptv_1','iptv_2','iptv_3','iptv_4']));
  return rows.map(row=>{
    let h='';
    const ser=[];
    if(row.modem_serial) ser.push(`<div><b>📶 ONU / Modem Serial</b>${esc(row.modem_serial)}</div>`);
    ['iptv_1','iptv_2','iptv_3','iptv_4'].forEach((k,i)=>{ if(row[k]) ser.push(`<div><b>📺 IPTV ${i+1} Serial</b>${esc(row[k])}</div>`); });   // hanggang 4 (Migration, owner 2026-10-24); iptv_4 ay lalabas kapag na-run na ang wims-IPTV4 SQL
    if(ser.length) h+=`<div class="info-grid">${ser.join('')}</div>`;
    const tr=[];
    FORM.forEach(([k,unit,desc])=>{ if(has(row[k])) tr.push(`<tr><td style="color:#8a9894">${unit}</td><td style="font-weight:800">${esc(row[k])}</td><td>${desc}</td></tr>`); });
    Object.keys(row).forEach(k=>{ if(KNOWN.has(k)||!has(row[k])) return; tr.push(`<tr><td style="color:#8a9894">Pcs.</td><td style="font-weight:800">${esc(row[k])}</td><td>${esc(nice(k))}</td></tr>`); });
    h+=tr.length
      ? `<div class="table-wrap" style="margin-top:8px"><table><thead><tr><th style="width:64px">Unit</th><th style="width:48px">Qty</th><th>Material Description</th></tr></thead><tbody>${tr.join('')}</tbody></table></div>`
      : '<div class="none" style="padding:10px;color:#8a9894">Report filed — no materials declared.</div>';
    const foc=[];
    if(has(row.foc_start_m)||row.foc_start_m===0) foc.push(`FOC Start: <b>${esc(row.foc_start_m)}m</b>`);
    if(has(row.foc_end_m)||row.foc_end_m===0) foc.push(`FOC End: <b>${esc(row.foc_end_m)}m</b>`);
    if(row.foc_reel_no) foc.push(`Reel No. <b>${esc(row.foc_reel_no)}</b>`);
    if(row.foc2_reel_no) foc.push(`Reel 2: <b>${esc(row.foc2_reel_no)}</b>${has(row.foc2_end_m)?' (end '+esc(row.foc2_end_m)+'m)':''}`);
    if(foc.length) h+=`<div style="padding:8px 2px 0;font-size:12px;color:#3a4a44">${foc.join(' &nbsp;·&nbsp; ')}</div>`;
    if(row.kit_remarks) h+=`<div style="padding:6px 2px 0;font-size:12px;color:#a4690f;font-weight:600">⚠ Kit remarks: ${esc(row.kit_remarks)}</div>`;
    const meta=[];
    if(has(row.photos_count)) meta.push(esc(row.photos_count)+' photo(s)');
    if(row.id) meta.push('report '+esc(String(row.id)));
    if(meta.length) h+=`<div style="padding:6px 2px 0;font-size:10px;color:#9aa6a2">${meta.join(' · ')}</div>`;
    // ✏️ EDIT DECLARED MATERIALS (owner 2026-10-14): bukas sa lahat ng WIMS
    // console user — server (edit_install_report) ang gate + balance compensation
    if(row.id) h+=`<div style="padding:8px 2px 0;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="assign-btn" data-wimsdecl-edit="${esc(String(row.id))}">✏️ Edit declared materials</button><button type="button" class="assign-btn" data-wimsdecl-history="${esc(String(row.id))}">History</button></div>`;
    return h;
  }).join('<hr style="border:0;border-top:1px dashed #d8e4de;margin:10px 0">');
}
// ---- WIMS · edit declared materials + history (kagaya ng QA photo replace) ----
const WIMS_KIT_LABELS={conn:'Fast Connector (kit)',patch:'Patch Cord (kit)',tbox:'Terminal Box (kit)',sar:'SAR form (kit)',saf:'SAF form (kit)'};
const wimsHdr=extra=>Object.assign({apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},extra||{});
async function wimsDeclOpen(installId,btn){
  let row,cat;
  try{
    row=(await (await fetch(`${SUPA_URL}/rest/v1/installs?select=id,jo_number,team_id,materials_used,kit_used,foc_reel_no,foc_start_m,foc_end_m,foc2_reel_no,foc2_end_m&id=eq.${installId}`,{headers:wimsHdr({'Accept-Profile':'wims'})})).json())[0];
    cat=await (await fetch(`${SUPA_URL}/rest/v1/materials?select=key,name,consume_unit&order=sort`,{headers:wimsHdr({'Accept-Profile':'wims'})})).json();
    if(!row||!Array.isArray(cat)) throw new Error('WIMS console access is required to edit declarations');
  }catch(e){ showToast(e.message||'WIMS access required'); return; }
  let dlg=document.getElementById('wimsDeclModal');
  if(!dlg){dlg=document.createElement('dialog');dlg.id='wimsDeclModal';dlg.className='modal';document.body.appendChild(dlg);}
  const esc=x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const mu=row.materials_used||{},ku=row.kit_used||{};
  const matRows=cat.filter(m=>m.key!=='foc').map(m=>`<label class="field" style="margin:0"><span style="font-size:10px">${esc(m.name)} (${esc(m.consume_unit||'')})</span><input type="number" min="0" step="any" data-declmat="${esc(m.key)}" value="${esc(mu[m.key]!=null?mu[m.key]:'')}" placeholder="0"></label>`).join('');
  const kitRows=Object.keys(WIMS_KIT_LABELS).map(k=>`<label class="field" style="margin:0"><span style="font-size:10px">${WIMS_KIT_LABELS[k]}</span><input type="number" min="0" step="1" data-declkit="${k}" value="${esc(ku[k]!=null?ku[k]:'')}" placeholder="0"></label>`).join('');
  dlg.innerHTML=`<div class="modal-head"><div><span class="eyebrow">WIMS · DECLARED MATERIALS</span><h2>Edit declared materials</h2><p>JO ${esc(row.jo_number)} · report ${esc(row.id)}</p></div></div>
  <div style="max-height:52vh;overflow:auto;padding:4px 2px">
    <div style="font-weight:700;font-size:11px;margin:4px 0">📏 FOC readings <span style="color:#8a9894;font-weight:600">· usage = |END − START| (+ reel 2) · blangko pareho = walang FOC</span></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
      <label class="field" style="margin:0"><span style="font-size:10px">Reel #</span><input id="declFocReel" value="${esc(row.foc_reel_no)}"></label>
      <label class="field" style="margin:0"><span style="font-size:10px">START m</span><input id="declFocStart" type="number" step="any" value="${esc(row.foc_start_m)}"></label>
      <label class="field" style="margin:0"><span style="font-size:10px">END m</span><input id="declFocEnd" type="number" step="any" value="${esc(row.foc_end_m)}"></label>
      <label class="field" style="margin:0"><span style="font-size:10px">Reel 2 #</span><input id="declFoc2Reel" value="${esc(row.foc2_reel_no)}"></label>
      <label class="field" style="margin:0"><span style="font-size:10px">Reel 2 END m</span><input id="declFoc2End" type="number" step="any" value="${esc(row.foc2_end_m)}"></label>
    </div>
    <div style="font-weight:700;font-size:11px;margin:10px 0 4px">🧰 Kit <span style="color:#8a9894;font-weight:600">· record lang, walang balance effect</span></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${kitRows}</div>
    <div style="font-weight:700;font-size:11px;margin:10px 0 4px">🧱 Drop materials <span style="color:#8a9894;font-weight:600">· awtomatikong ibabalik/babawasan ang team balance sa pagkakaiba</span></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${matRows}</div>
    <label class="field" style="margin-top:10px"><span>Reason for edit (REQUIRED — makikita sa history at ledger)</span><textarea id="declReason" rows="2" maxlength="2000"></textarea></label>
    <p id="declErr" role="alert" style="color:#8a2013;font-weight:600;font-size:12px"></p>
  </div>
  <div class="modal-actions"><button type="button" class="secondary-btn" id="declCancel">Cancel</button><button type="button" class="primary-btn" id="declSave">Save changes</button></div>`;
  const err=dlg.querySelector('#declErr');
  dlg.querySelector('#declCancel').onclick=()=>dlg.close();
  dlg.querySelector('#declSave').onclick=async()=>{
    const mats={};
    dlg.querySelectorAll('[data-declmat]').forEach(i=>{const v=parseFloat(i.value);if(!isNaN(v)&&v>0)mats[i.getAttribute('data-declmat')]=v;});
    const kit={};
    dlg.querySelectorAll('[data-declkit]').forEach(i=>{const v=parseFloat(i.value);kit[i.getAttribute('data-declkit')]=(!isNaN(v)&&v>0)?v:0;});
    const num=id=>{const t=dlg.querySelector(id).value.trim();return t===''?null:parseFloat(t);};
    const body={p_install_id:installId,p_materials:mats,p_kit:kit,
      p_foc_reel:dlg.querySelector('#declFocReel').value.trim()||null,
      p_foc_start:num('#declFocStart'),p_foc_end:num('#declFocEnd'),
      p_foc2_reel:dlg.querySelector('#declFoc2Reel').value.trim()||null,p_foc2_end:num('#declFoc2End'),
      p_note:dlg.querySelector('#declReason').value.trim()||null};
    if(!body.p_note){err.textContent='Reason is required.';return;}
    const sv=dlg.querySelector('#declSave');sv.disabled=true;sv.textContent='Saving…';
    try{
      const r=await fetch(`${SUPA_URL}/rest/v1/rpc/edit_install_report`,{method:'POST',headers:wimsHdr({'Content-Profile':'wims'}),body:JSON.stringify(body)});
      const d=await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.message||('HTTP '+r.status));
      dlg.close(); showToast('✔ Declared materials updated — team balances adjusted');
      if(btn){const tag=document.createElement('div');tag.style.cssText='font-size:11px;color:#0e6f52;font-weight:700;padding:4px 2px';tag.textContent='✔ Na-edit — buksan ulit ang JO/attachment para makita ang updated na deklarasyon';btn.parentElement.after(tag);}
    }catch(e2){err.textContent=e2.message||'Failed';}
    sv.disabled=false;sv.textContent='Save changes';
  };
  dlg.showModal();
}
async function wimsDeclHistory(installId){
  let rows=[];
  try{rows=await (await fetch(`${SUPA_URL}/rest/v1/install_edits?select=edited_at,editor_name,note,old_data,new_data&install_id=eq.${installId}&order=edited_at.desc`,{headers:wimsHdr({'Accept-Profile':'wims'})})).json();}catch(e){}
  let dlg=document.getElementById('wimsDeclHist');
  if(!dlg){dlg=document.createElement('dialog');dlg.id='wimsDeclHist';dlg.className='modal';document.body.appendChild(dlg);}
  const esc=x=>String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const diff=(o,n)=>{const a=(o&&o.materials_used)||{},b=(n&&n.materials_used)||{};const ks=[...new Set([...Object.keys(a),...Object.keys(b)])];
    const ch=ks.filter(k=>String(a[k]??'')!==String(b[k]??'')).map(k=>`${k}: ${a[k]??0} → ${b[k]??0}`);
    ['foc_reel_no','foc_start_m','foc_end_m','foc2_reel_no','foc2_end_m'].forEach(k=>{if(String((o||{})[k]??'')!==String((n||{})[k]??''))ch.push(`${k}: ${(o||{})[k]??'—'} → ${(n||{})[k]??'—'}`);});
    return ch.join(' · ')||'(walang field diff)';};
  dlg.innerHTML=`<div class="modal-head"><div><span class="eyebrow">WIMS · DECLARED MATERIALS</span><h2>Edit history</h2></div></div>
  <div style="max-height:50vh;overflow:auto">${(Array.isArray(rows)&&rows.length)?rows.map(r=>`<div style="border-bottom:1px solid #eef1ed;padding:8px 2px"><div style="font-weight:700;font-size:12px">${new Date(r.edited_at).toLocaleString()} · ${esc(r.editor_name||'—')}</div><div style="font-size:11px;color:#3a4a44">${esc(diff(r.old_data,r.new_data))}</div><div style="font-size:11px;color:#a4690f">Reason: ${esc(r.note||'—')}</div></div>`).join(''):'<div class="none" style="padding:14px">Walang edit history — orihinal na deklarasyon ng team.</div>'}</div>
  <div class="modal-actions"><button type="button" class="secondary-btn" id="declHistClose">Close</button></div>`;
  dlg.querySelector('#declHistClose').onclick=()=>dlg.close();
  dlg.showModal();
}
document.addEventListener('click',e=>{
  const ed=e.target.closest&&e.target.closest('[data-wimsdecl-edit]');
  if(ed){wimsDeclOpen(ed.getAttribute('data-wimsdecl-edit'),ed);return;}
  const hi=e.target.closest&&e.target.closest('[data-wimsdecl-history]');
  if(hi){wimsDeclHistory(hi.getAttribute('data-wimsdecl-history'));}
});
// I-save ang inline-edited na order info mula sa JO detail. Barangay ay dumadaan sa
// parehong resolver ng encode (typo-autocorrect + auto district). Blangko = buburahin.
async function jdInfoSave(jobId){
  const btn=$('#jdInfoSave'), msg=$('#jdInfoMsg'); if(msg) msg.textContent='';
  const err=m=>{ if(msg) msg.textContent=m; };
  const get=c=>{ const el=document.querySelector('#jdInfo [data-jf="'+c+'"]'); return el?el.value:null; };
  const patch={updated_at:new Date().toISOString()};
  const cols=['dwelling_type','primary_no','other_contact_no','email','birth_date','plan','play_type','address','district','brgy','city','source_of_sales','referral_name','install_fee_type','amount_to_collect','schedule','special_note'];
  for(const c of cols){ let v=get(c); if(v==null) continue;
    v=String(v).trim();
    if(c==='email') v=v.toLowerCase();
    else if(!['birth_date','schedule','amount_to_collect','install_fee_type','source_of_sales','play_type','dwelling_type'].includes(c)) v=v.toUpperCase();
    patch[c]=(v===''?null:v);
  }
  if(patch.primary_no&&!/^\d{11}$/.test(patch.primary_no)){ err('Primary no. must be exactly 11 digits.'); return; }
  if(patch.other_contact_no&&!/^\d{11}$/.test(patch.other_contact_no)){ err('Other contact must be exactly 11 digits.'); return; }
  if(patch.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patch.email)){ err('Enter a valid email address.'); return; }
  if(patch.amount_to_collect!=null){ const n=Number(patch.amount_to_collect); if(!isFinite(n)){ err('Amount must be a number.'); return; } patch.amount_to_collect=n; }
  if(patch.brgy){ const canon=ordBrgyResolve(patch.brgy); if(!canon){ err('Barangay not recognized — check the spelling.'); return; } patch.brgy=canon; patch.district=ORD_BRGY_DISTRICT[canon]||patch.district; }
  const client=sbc(); if(!client){ err('Cloud client still loading — try again in a moment.'); return; }
  if(btn){ btn.disabled=true; btn.textContent='Saving…'; }
  try{
    const {error}=await client.from('jobs').update(patch).eq('id',jobId); if(error) throw error;
    const u=window.dashUser||{}; histLog(jobId,'Order info edited by '+(u.display_name||u.username||'Console')+' (console)');
    const jl=findJob(jobId); if(jl) Object.assign(jl,patch);
    showToast('Order info saved');
    if(window.AHBACloud&&AHBACloud.getJobs){ try{ jobs=await AHBACloud.getJobs(); }catch(e){} }
    if($('#dispatchBoard')) renderJobs(); if($('#timelinePage')&&$('#timelinePage').classList.contains('active')) renderTimeline();
    openJobDetail(jobId);
  }catch(e){ err('Save failed: '+(e.message||e)); }
  finally{ const b2=$('#jdInfoSave'); if(b2){ b2.disabled=false; b2.textContent='\ud83d\udcbe Save order info'; } }
}
function openJobDetail(jobId){
  const j=findJob(jobId)||{};
  $('#jdTitle').textContent=`${j.id} · ${j.subscriber||''}`;
  $('#jdSub').textContent=`${statusLabel(j.status||'—')}${j.team?' · '+j.team:''}${j.dispatch_count?' · ⟳ ×'+j.dispatch_count:''}`;
  if(j.qa_status){ $('#jdSub').textContent+=' · QA: '+j.qa_status+(j.qa_assessment?' · '+j.qa_assessment:''); }   // mirror ng qa.audits (sync_job)
  const F=(l,v)=>`<div><b>${l}</b>${v||'—'}</div>`;
  // INLINE INFO EDIT (owner 2026-11-25): dispatchers/validators/superadmin ay diretso nang
  // nag-e-edit/nag-e-encode sa mismong detail view — walang hiwalay na form o button.
  // Lifecycle fields (status/team/load/JO/IBAS/payment/crew) ay nananatiling read-only.
  const canEditInfo=!!(window.dashUser&&(dashUser.is_super||dashCanEdit('dispatch')||dashCanEdit('validation'))&&j.status!=='rejected');
  const escA=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const EIN='style="width:100%;box-sizing:border-box;border:1px solid #dfe5df;border-radius:8px;padding:6px 8px;font:600 12px system-ui;color:#1b2b27;background:#fbfdfb;margin-top:2px"';
  const E=(l,col,val,kind,opts)=>{
    if(!canEditInfo) return F(l,val);
    if(kind==='select') return `<div><b>${l}</b><select data-jf="${col}" ${EIN}>${(opts||[]).map(o=>`<option value="${escA(o)}" ${String(val==null?'':val)===o?'selected':''}>${o||'—'}</option>`).join('')}</select></div>`;
    return `<div><b>${l}</b><input data-jf="${col}" type="${kind||'text'}" value="${escA(val)}" ${EIN}></div>`;
  };
  $('#jdInfo').innerHTML=[
    F('Load type',j.load_type||'SLI'),F('Sales Agent',j.created_by?(/^(CONSOLE|IMPORT)$/i.test(j.created_by)&&j.encoded_by?(j.created_by.toUpperCase()+' · '+j.encoded_by):agentLabel(j.created_by)):'—'),
    E('Connection type','dwelling_type',j.dwelling_type||'','select',['','SDU','MDU','MDU DOCSIS']),
    F('Subscriber',j.subscriber),E('Primary no.','primary_no',j.primary_no),E('Other contact','other_contact_no',j.other_contact_no),E('Email','email',j.email),
    E('Birth date','birth_date',j.birth_date,'date'),
    F('J.O. Number',j.job_order_no),F('IBASS acct',j.ibass_acct_no),E('Plan','plan',j.plan),E('1P / 2P','play_type',j.play_type||'','select',['','1-PLAY','2-PLAY']),
    F('Current plan',j.current_plan),F('Ticket No.',j.ticket_no),
    E('Address','address',j.address),E('District','district',String(j.district||''),'select',['','1','2','3','4','5','6']),E('Barangay','brgy',j.brgy),E('City','city',j.city||j.area),
    F('New address (transfer)',j.new_address),F('CPE (transfer)',j.cpe_option),
    F('Team',j.team),F('Status',statusLabel(j.status||'')),F('Priority',j.priority),
    E('Source of sales','source_of_sales',j.source_of_sales||'','select',['','Referral','Organic','Technician']),E('Referral agent','referral_name',j.referral_name),
    E('Installation fee','install_fee_type',j.install_fee_type||'','select',['','One Time Payment','Installment']),E('Amount to collect','amount_to_collect',j.amount_to_collect,'number'),
    F('Account',j.work_account||(j.team&&shiftByTeam[j.team]?shiftByTeam[j.team].account:'')),
    F('Crew (Driver / T1 / T2)',[j.crew_driver||(j.team&&shiftByTeam[j.team]?shiftByTeam[j.team].driver:''),j.crew_tech1||(j.team&&shiftByTeam[j.team]?shiftByTeam[j.team].tech1:''),j.crew_tech2||(j.team&&shiftByTeam[j.team]?shiftByTeam[j.team].tech2:'')].filter(Boolean).join(' · ')),
    F('Payment',[j.payment_mode, j.payment_amount!=null?('₱'+j.payment_amount):null, j.ar_no?('AR '+j.ar_no):null].filter(Boolean).join(' · ')),
    E('Preferred install / schedule','schedule',j.schedule,(/^\d{4}-\d{2}-\d{2}$/.test(String(j.schedule||''))||!j.schedule)?'date':'text'),
    E('Special note','special_note',j.special_note),F('Negative remark',j.negative_remark),
    (j.status==='rejected'?F('Rejection reason',rejectionReason(j)):'')
  ].join('');
  // ↩ Returned-by-QA (qa.return_job_for_photos): who/when/why + resolved once the team re-completes.
  if(j.qa_returned_at){
    const _rq=document.createElement('div'); _rq.style.gridColumn='1/-1';
    _rq.innerHTML=`<b>↩ QA return</b><span style="color:${j.qa_return_resolved_at?'#586965':'#c2503a'};font-weight:600">↩ Returned to team ${esc(fmtWhen(j.qa_returned_at))} by ${esc(j.qa_returned_by||'—')}: ${esc(j.qa_return_remarks||'')}</span>`+(j.qa_return_resolved_at?` <span style="color:#0e7a59;font-weight:700">(resolved ${esc(fmtWhen(j.qa_return_resolved_at))})</span>`:'');
    $('#jdInfo').appendChild(_rq);
  }
  // 🔌 Port availability upon completion (owner 2026-12-22, ports-01): idineklara ng
  // technician ang NAP stencil sa close-out; bawat NP = 8 ports, per-NP ang P1–P8.
  {
    const _pr=document.createElement('div'); _pr.style.gridColumn='1/-1'; _pr.id='jdPorts';
    _pr.innerHTML='<b>🔌 Port availability</b><span style="color:#8a9894">Loading…</span>';
    $('#jdInfo').appendChild(_pr);
    const _pid=j.id;
    fetch(`${SUPA_URL}/rest/v1/job_port_readings?select=stencil,np_count,total_ports,vacant_count,ports,updated_at&job_id=eq.${encodeURIComponent(_pid)}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}})
      .then(r=>r.ok?r.json():[])
      .then(rows=>{
        const box=$('#jdPorts'); if(!box||!$('#jdTitle').textContent.startsWith(_pid)) return;
        const p=rows&&rows[0];
        if(!p){ box.innerHTML='<b>🔌 Port availability</b><span style="color:#8a9894">— no reading yet</span>'; return; }
        const byNp={}; (p.ports||[]).forEach(x=>{ (byNp[x.np]=byNp[x.np]||[]).push(x); });
        // real NP numbers from the stencil + the port assigned to the subscriber (owner 2026-12-28); old readings: the "P#" typed in the stencil, if any
        const labs=portNpLabelsC(p.stencil), npName=np=>esc(labs[np-1]||np);
        const pa=(window.QaValidationReport&&QaValidationReport.portAssignedOf)?QaValidationReport.portAssignedOf(p.stencil,p.ports):'';
        const npHtml=Object.keys(byNp).sort((a,b)=>a-b).map(np=>{
          const cells=byNp[np].sort((a,b)=>a.port-b.port).map(x=>
            x.assigned===true
              ?`<span title="NP${npName(np)} P${x.port} — PORT ASSIGNED to this subscriber" style="display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:22px;border-radius:5px;font:800 10px system-ui;margin:1px;background:#1d4f91;color:#fff;border:1px solid #173f73">★P${x.port}</span>`
              :`<span title="NP${npName(np)} P${x.port} — ${x.status}" style="display:inline-flex;align-items:center;justify-content:center;width:26px;height:22px;border-radius:5px;font:800 10px system-ui;margin:1px;background:${x.status==='vacant'?'#e7f7ef':'#fbe9e7'};color:${x.status==='vacant'?'#0b5e44':'#b3402c'};border:1px solid ${x.status==='vacant'?'#9fe1cb':'#f0b9ae'}">P${x.port}</span>`).join('');
          const v=byNp[np].filter(x=>x.status==='vacant').length;
          return `<div style="margin-top:4px"><span style="font:800 10px system-ui;color:#56655f;margin-right:6px">NP${npName(np)} · ${v}/8 vacant</span>${cells}</div>`;
        }).join('');
        box.innerHTML=`<b>🔌 Port availability upon completion</b>`
          +`<span style="font-weight:800;color:#0b5e44">${p.vacant_count} / ${p.total_ports} vacant</span>`
          +` <span style="color:#56655f">· NAP ${esc(p.stencil)} · ${p.np_count} NP box${p.np_count>1?'es':''}</span>`
          +` <span id="jdPortAsg" style="font-weight:800;color:${pa?'#1d4f91':'#8a9894'}">· Port assigned: ${pa?esc(pa):'not recorded'}</span>`
          +`<div>${npHtml}</div><div style="font-size:10px;color:#8a9894;margin-top:3px">Green = vacant (available) · Red = occupied (not available) · Blue ★ = port assigned to this subscriber</div>`;
      })
      .catch(()=>{ const box=$('#jdPorts'); if(box) box.innerHTML='<b>🔌 Port availability</b><span style="color:#8a9894">— could not load</span>'; });
  }
  // ↩ Return a COMPLETED JO to its team so they replace a photo and re-complete it.
  // gate = GC console / super (same as qa.is_head() on the server: GC console token or platform admin), or QA-audit editors
  if(j.status==='completed' && j.team && (isGcConsole()||dashCanEdit('qaaudit'))){
    const _rb=document.createElement('div'); _rb.style.gridColumn='1/-1';
    _rb.innerHTML='<b>QA</b><button type="button" class="assign-btn" id="jdReturnTeam" style="color:#c2503a">↩ Return to team (replace photo)</button>';
    $('#jdInfo').appendChild(_rb);
    const _bt=$('#jdReturnTeam'); if(_bt) _bt.onclick=()=>jdReturnToTeam(j.id);
  }
  // 🔓 Allow re-encode (owner 2026-10-03): dispatcher/validator/superadmin — exempt THIS JO
  // from the duplicate check upon the sales agent's request; logged in this JO's history.
  if(window.dashUser&&(dashUser.is_super||dashCanEdit('validation')||hasDispatchAccess(dashUser))){
    const _dx=document.createElement('div');
    _dx.innerHTML=j.dup_exempt
      ? '<b>Duplicate check</b>🔓 Exempted — re-encode of this subscriber is allowed'
      : '<b>Duplicate check</b><button type="button" class="assign-btn" id="jdDupEx" style="color:#c2503a">🔓 Allow re-encode</button>';
    $('#jdInfo').appendChild(_dx);
    const _bx=$('#jdDupEx'); if(_bx) _bx.onclick=()=>jdDupExempt(j.id);
  }
  if(canEditInfo){
    const _sv=document.createElement('div'); _sv.style.gridColumn='1/-1';
    _sv.innerHTML='<button type="button" class="assign-btn" id="jdInfoSave" style="font-weight:800">\ud83d\udcbe Save order info</button><span id="jdInfoMsg" style="margin-left:10px;font-size:11px;color:#c2503a"></span>';
    $('#jdInfo').appendChild(_sv);
    const _b=$('#jdInfoSave'); if(_b) _b.onclick=()=>jdInfoSave(j.id);
  }
  // History is no longer carried in the live dashboard payload (it was ~half of it).
  // Rows that still carry it — e.g. the Validation tab, which keeps its own select=* —
  // render instantly; everything else pulls just this one job's history on demand.
  if(j.history!=null && j.history!==''){ $('#jdHistory').textContent=j.history; }
  else {
    $('#jdHistory').textContent='Loading history…';
    const _hid=j.id;
    (window.AHBACloud&&window.AHBACloud.getJobHistory ? window.AHBACloud.getJobHistory(_hid) : Promise.resolve(''))
      .then(h=>{ if($('#jdTitle').textContent.startsWith(_hid)) $('#jdHistory').textContent=h||'No history yet.'; })
      .catch(()=>{ $('#jdHistory').textContent='Could not load history — reopen to retry.'; });
  }
  // Technician uploaded photos — para ma-validate kung tama ang status na in-update
  const pg=$('#jdPhotos');
  if(pg){
    pg.innerHTML='<div class="none" style="padding:18px">Loading photos…</div>';
    fetchPhotosFor([jobId]).then(m=>{
      const list=m[jobId]||[];
      renderQaPhotoTiles(pg,j,list);
    }).catch(()=>{ pg.innerHTML='<div class="none" style="padding:18px;color:#c2503a">Could not load photos.</div>'; });
  }
  // WIMS materials used sa JO na ito (wims.jo_materials RPC — read-only, any console user)
  // Owner 2026-10-13: ang viewing ay sumusunod na sa mismong papel na SAR materials form —
  // serials sa taas (ONU/IPTV), tapos Unit | Qty | Material Description table sa EKSAKTONG
  // pagkakasunod-sunod ng form, tapos FOC Start/End/Reel sa ibaba (dating alpabetong
  // key-value dump na mahirap i-cross-check sa papel).
  const wg=$('#jdWims');
  if(wg){
    const _wjo=(j.job_order_no||'').trim();
    if(!_wjo){ wg.innerHTML='<div class="none" style="padding:10px;color:#8a9894">No J.O. number yet — WIMS materials appear once the JO is validated.</div>'; }
    else{
      wg.innerHTML='<div class="none" style="padding:10px">Loading materials…</div>';
      fetch(`${SUPA_URL}/rest/v1/rpc/jo_materials`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Profile':'wims','Content-Type':'application/json'},body:JSON.stringify({p_jo:_wjo})})
        .then(r=>r.ok?r.json():Promise.reject(r.status))
        .then(rows=>{
          if(!$('#jdTitle').textContent.startsWith(j.id)) return;   // ibang JO na ang bukas
          if(!rows||!rows.length){ wg.innerHTML='<div class="none" style="padding:10px;color:#8a9894">No WIMS material report was filed for this JO.</div>'; return; }
          wg.innerHTML=wimsMaterialsHTML(rows);
        })
        .catch(()=>{ wg.innerHTML='<div class="none" style="padding:10px;color:#c2503a">Could not load WIMS materials — run wims-JO-materials.sql first.</div>'; });
    }
  }
  if($('#jdPriority')){ $('#jdPriority').value=j.priority||'Normal'; $('#jdPriority').onchange=()=>updatePriority(jobId,$('#jdPriority').value); }
  // GC approver remark (GC console only) — view + edit later; hidden entirely for non-GC (RLS also blocks).
  const _jgw=$('#jdGcNoteWrap'), _jgn=$('#jdGcNote'), _jgs=$('#jdGcNoteSave'), _jgm=$('#jdGcNoteMeta');
  if(_jgw&&_jgn){
    if(isGcConsole()){
      _jgw.style.display=''; _jgn.value=''; if(_jgm) _jgm.textContent='';
      const _id=jobId;
      getApproverNote(_id).then(n=>{ if(!$('#jdTitle').textContent.startsWith(_id)) return; if(n){ _jgn.value=n.note||''; if(_jgm) _jgm.textContent=[n.updated_by,n.updated_at?fmtWhen(n.updated_at):''].filter(Boolean).join(' · '); } });
      if(_jgs) _jgs.onclick=async()=>{ _jgs.disabled=true; const _old=_jgs.textContent; _jgs.textContent='Saving…'; const _v=_jgn.value.trim(); try{ await saveApproverNote(_id,_v); if(_v) gcNoteIds.add(_id); else gcNoteIds.delete(_id); if($('#dispatchBoard')) renderJobs(); if($('#timelinePage')&&$('#timelinePage').classList.contains('active')) renderTimeline(); if(_jgm) _jgm.textContent='saved · '+fmtWhen(new Date().toISOString()); showToast('Remark saved'); }catch(e){ showToast('Save failed: '+e.message); } finally{ _jgs.disabled=false; _jgs.textContent=_old; } };
    } else { _jgw.style.display='none'; }
  }
  $('#jdStatus').value='';
  // Ang pag-cancel mula sa console ay dating walang hinihinging dahilan, kaya walang
  // maipakita sa Billing Validation. Kailangan na ito ngayon — gaya ng sa mobile,
  // at pareho ang listahan ng dahilan para magkatugma ang datos.
  const cw=$('#jdCancelWrap'), cr=$('#jdCancelReason'), co=$('#jdCancelOther'), cow=$('#jdCancelOtherWrap'), ce=$('#jdCancelErr');
  const resetCancelUI=()=>{ if(!cw)return; cw.style.display='none'; if(cr)cr.value=''; if(co)co.value=''; if(cow)cow.style.display='none'; if(ce)ce.textContent=''; };
  resetCancelUI();
  $('#jdStatus').onchange=()=>{ if(!cw)return;
    const isCancel=$('#jdStatus').value==='cancelled';
    cw.style.display=isCancel?'':'none'; if(!isCancel) resetCancelUI();
  };
  if(cr) cr.onchange=()=>{ if(cow) cow.style.display=(cr.value==='OTHERS')?'':'none'; if(ce) ce.textContent=''; };
  $('#jdApply').onclick=()=>{
    const c=$('#jdStatus').value; if(!c){showToast('Select a status to apply');return;}
    if(c==='completed'){ resetCancelUI(); jobCompleteWithPhotos(jobId); return; }   // SLI: required photos first (owner 2026-12-22)
    let reason='';
    if(c==='cancelled'){
      const sel=cr?cr.value:'', other=co?co.value.trim():'';
      if(!sel){ if(ce)ce.textContent='Select a cancellation reason first.'; return; }
      if(sel==='OTHERS' && !other){ if(ce)ce.textContent='Please specify the reason.'; return; }
      reason=(sel==='OTHERS'?('OTHERS: '+other):sel).toUpperCase();
    }
    applyStatusUpdate(jobId,c,reason);
    resetCancelUI();
  };
  if($('#jdDelete')) $('#jdDelete').onclick=()=>deleteJobOrder(jobId);
  // Dispatcher bypass of the technician's serial lock — lets the tech open/start THIS job order
  // even while another load is still active. Toggle (unlock ⇄ re-lock).
  if($('#jdDelete') && $('#jdDelete').parentNode){
    const host=$('#jdDelete').parentNode;
    let ub=$('#jdUnlock');
    if(!ub){ ub=document.createElement('button'); ub.id='jdUnlock'; ub.className='assign-btn'; host.insertBefore(ub,$('#jdDelete')); }
    const on=!!j.lock_bypass;
    ub.textContent = on ? '🔓 Unlocked — tap to re-lock' : '🔓 Unlock for technician';
    ub.style.cssText = on ? 'color:#0e7a59;border-color:#9fd9c4;font-weight:700' : '';
    // GC dispatchers use 'dispatch'; subcontractor consoles use 'timeline' (with edit) — both may
    // unlock their OWN org's job orders (RLS keeps each org to its own).
    ub.style.display = (hasDispatchAccess(window.dashUser) || dashCanEdit('timeline')) ? '' : 'none';
    ub.onclick=()=>toggleJobLockBypass(jobId,!on);
  }
  openModal($('#jobDetailModal'));
}
// ↩ Return a completed JO to its team (replace a photo, then re-complete). Server: qa.return_job_for_photos
// sets status in-progress + the qa_return_* columns; a trigger resolves it when the team completes again.
// Return a completed JO to its team (qa-05h RPC: head / inspector only, remarks required). Shared by the Dispatch JO detail
// ("replace photo") and the QA Validation modal ("Return JO (backjob)", owner 2026-10-22). Returns true when the JO was returned.
async function returnJobToTeam(jobId,o){
  o=o||{};
  const j=findJob(jobId)||(typeof compJobs!=='undefined'&&compJobs.find(x=>x.id===jobId))||(typeof ncView!=='undefined'&&ncView.full[jobId])||null;
  if(!j){ showToast('JO was not found — reload the day'); return false; }   // no team (closed from the console) is fine: it goes back to the contractor's console (owner 2026-12-22)
  const raw=prompt(o.prompt||'Which photo must the team replace? (required — the team sees this)');
  if(raw===null) return false;
  const remarks=String(raw).trim();
  if(!remarks){ showToast('Remarks are required — the JO was not returned'); return false; }
  if(!window.dashAuthClient){ showToast('Not signed in — reload the page'); return false; }
  const btn=o.button||null; if(btn){ btn.disabled=true; btn.textContent='Returning…'; }
  try{
    const {data,error}=await window.dashAuthClient.schema('qa').rpc('return_job_for_photos',{p_job_id:jobId,p_remarks:remarks});
    if(error) throw error;
    const row=(Array.isArray(data)?data[0]:data)||{};
    const team=j.team, u=window.dashUser||{}, now=new Date().toISOString();
    // completed_at is KEPT (owner decision: the team only replaces a photo) — not part of the local patch
    const upd={status:'in-progress',qa_return_remarks:remarks,qa_returned_at:now,qa_returned_by:u.display_name||u.username||'',qa_return_resolved_at:null,qa_status:'RETURNED TO TEAM'};
    Object.keys(upd).forEach(k=>{ if(row[k]!==undefined) upd[k]=row[k]; });
    if(row.history!=null) upd.history=row.history;
    upd.updatedAt=row.updated_at||now; upd.updated_at=row.updated_at||now;
    const live=jobs.find(x=>x.id===jobId), comp=(typeof compJobs!=='undefined')?compJobs.find(x=>x.id===jobId):null;
    [j,live,comp].forEach(x=>{ if(x) Object.assign(x,upd); });
    showToast(team?`JO returned to ${team}`:'JO returned to the contractor — no team, their console user will see it under Non Compliance');
    if(team) pushNotify({team,title:'↩ JO returned by QA',body:remarks.slice(0,120),url:'mobile.html'});
    renderJobs(); if($('#timelinePage')?.classList.contains('active')) renderTimeline();
    if($('#jdTitle')&&$('#jdTitle').textContent.startsWith(jobId)) openJobDetail(jobId);
    return true;
  }catch(e){
    showToast('Return failed: '+(e&&e.message||e));
    if(btn){ btn.disabled=false; btn.textContent=o.buttonLabel||'↩ Return to team (replace photo)'; }
    return false;
  }
}
async function jdReturnToTeam(jobId){ return returnJobToTeam(jobId,{button:$('#jdReturnTeam')}); }
// Let the technician see/start this job order even while another load is active (serial-lock bypass).
async function toggleJobLockBypass(jobId,on){
  const u=window.dashUser||{}; const who=u.display_name||u.username||'Console';
  const j=findJob(jobId)||{};
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({lock_bypass:on,updated_at:new Date().toISOString()})});
    if(!r.ok) throw new Error('HTTP '+r.status);
    histLog(jobId, (on?'🔓 Unlocked for technician (serial-lock bypass) by ':'🔒 Re-locked (serial lock) by ')+who);
    if(j&&j.id){ j.lock_bypass=on; }
    showToast(on?'Unlocked — the technician can now open this job order':'Re-locked');
    closeModals();
  }catch(e){ showToast('Failed: '+(e.message||e)); }
}
// Soft-delete a job order: hide it from all views but keep the record (with a history entry)
// for audit. Console users only.
function deleteJobOrder(jobId){
  const j=findJob(jobId); if(!j) return;
  const u=window.dashUser||{}; const who=u.display_name||u.username||'Console';
  if(!confirm(`Delete job order ${jobId} (${j.subscriber||''})?\n\nIt will be hidden from the Dispatch Board and Timeline. The history stays in the records.\n\nOK = Delete   ·   Cancel = Keep`)) return;
  histLog(j.id,`🗑 Deleted by ${who} (status was: ${statusLabel(j.status||'')})`);
  j.deleted_at=new Date().toISOString(); j.deleted_by=who;
  if(window.AHBASyncFields) AHBASyncFields(j,{deleted_at:j.deleted_at,deleted_by:j.deleted_by});   // 4B-1: persist the soft-delete lang
  else if(window.AHBASync) window.AHBASync(j);
  jobs=jobs.filter(x=>x.id!==jobId);                  // remove from the in-memory working set now
  save(); closeModals();
  renderJobs(); if($('#timelinePage')?.classList.contains('active')) renderTimeline(); renderOverview();
  if($('#validationPage')?.classList.contains('active')) renderValidation&&renderValidation();
  showToast(`${jobId} deleted (recorded in history)`);
}
function updatePriority(jobId,p){
  const j=findJob(jobId); if(!j||!p||j.priority===p)return;
  j.priority=p; histLog(j.id,`Priority → ${p} (by Dispatcher)`);
  save(); renderJobs(); if($('#historyPage')?.classList.contains('active'))renderHistory(); showToast(`${jobId} priority → ${p}`);
  if(window.AHBASyncFields) AHBASyncFields(j,{priority:p});   // 4B-1: priority LANG ang ipinapadala
  else if(window.AHBASync) window.AHBASync(j);
}
// A REJECTED order never passed validation, so it must never be pushed straight into
// For Dispatch — it has to be corrected and sent back to the Validator first.
// This is exactly how WO-2026-445057 reached the Dispatch Board on 2026-07-20 while
// still carrying "REJECTED: EMCP CONTACT ALREADY USED". Two routes allowed it:
// applyStatusUpdate (Re-dispatch) and tlReturnToDispatch (Dashboard). Both call this.
function blockRejectedToDispatch(j){
  if(j && j.status==='rejected'){
    showToast('Rejected order — correct it and resubmit to the Validator first. It cannot go straight to For Dispatch.');
    return true;
  }
  return false;
}
// ---------- Required photos on a console close-out (owner 2026-12-22) ----------
// "Lagyan mo ng rule sa pag-close/complete ng JO (SLI) kahit console ang gumawa — requirement parin ang mga photo." The phone already
// refuses to complete a load with a missing photo; the console now asks the same list (console-job-photos.js) before it writes Completed,
// and gives the place to attach them. If the photo list cannot be read the JO is NOT completed.
function jobPhotosInit(){
  if(window.JobPhotos) return window.JobPhotos;
  if(typeof ConsoleJobPhotos==='undefined') return null;
  window.JobPhotos=ConsoleJobPhotos.create({esc, photoUrl:p=>photoBase(p), when:fmtWhen, lightbox:(items,i)=>openLightbox(items,i),
    fetchPhotos:async id=>(await fetchPhotosFor([id]))[id]||[], upload:jobPhotoUpload, remove:jobPhotoRemove, complete:jobPhotoComplete});
  return window.JobPhotos;
}
function jobPhotoWho(){ const u=window.dashUser||{}; return u.display_name||u.username||'Console'; }
async function jobPhotoUpload(job,label,file){
  const client=window.dashAuthClient; if(!client) throw new Error('Not signed in — reload the page');
  if(!file||!(file.type||'').startsWith('image/')) throw new Error('Choose a picture file');
  const blob=await compressImage(file);
  const safe=String(label||'photo').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'').slice(0,40);
  const path=`${job.id}/${safe}_${Date.now()}_${Math.random().toString(36).slice(2,7)}.jpg`;
  const up=await client.storage.from('job-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false}); if(up.error) throw up.error;
  // The photo row carries the org of the JO's contractor, like a photo from that contractor's phone — otherwise the contractor could not see it.
  // RLS only lets a user write a row of their own org (or a platform admin, any org): a GC user on a subcon's JO is refused here, on purpose.
  const row={job_id:job.id,team:job.team||null,path,label}, org=job.assigned_org_id||job.org_id; if(org) row.org_id=org;
  const ins=await client.from('job_photos').insert(row).select('id::text,path,label,created_at').single();
  if(ins.error){   // the file stays in storage without a row: it is simply not counted, and the user attaches again
    if(/row-level security/i.test(ins.error.message||'')) throw new Error('Not saved — only the console user of this JO’s contractor (or a superadmin) can attach its photos');
    throw ins.error;
  }
  histLog(job.id,`📷 Photo attached via console by ${jobPhotoWho()}: ${label}`);
  return {id:String(ins.data.id),path:ins.data.path,label:ins.data.label||label,created_at:ins.data.created_at};
}
// Replace: the old photo row comes out only after the new one is saved. The file itself stays in storage (only Clear photos takes files out).
async function jobPhotoRemove(job,photo){
  const client=window.dashAuthClient; if(!client) throw new Error('Not signed in — reload the page');
  const r=await client.from('job_photos').delete().eq('job_id',job.id).eq('path',photo.path); if(r.error) throw r.error;
  histLog(job.id,`📷 Photo replaced via console by ${jobPhotoWho()}: ${photo.label||''}`);
}
async function jobPhotoComplete(job,mode){
  if(mode!=='resubmit'){ if(await portReadingEnsure(job)) applyStatusUpdate(job.id,'completed',''); else throw new Error('Port reading is required — the JO was NOT completed'); return; }
  // A JO QA returned: back to Completed = "Re-submitted" for QA. completed_at is left alone (the first completion is the date of completion).
  if(!window.AHBASyncFields) throw new Error('Not connected — reload the page');
  const r=await window.AHBASyncFields(job,{status:'completed'},{ifStatus:'in-progress'});
  if(!r||!r.ok) throw new Error('The JO was not re-submitted — reload and check its status');
  histLog(job.id,`Re-submitted to QA via console by ${jobPhotoWho()}`);
  const local=findJob(job.id); if(local) local.status='completed';
}
// ---------- 🔌 Port requirement on a console close-out (owner 2026-12-22) ----------
// Kapareho ng mobile (ports-01): bago maisulat ang Completed mula sa console, kailangan may
// port reading ang JO. Kung mayroon na (galing sa phone), tuloy agad; kung wala, ang console
// user mismo ang magta-type ng NAP stencil, magmamarka ng Vacant/Occupied at pipili ng PORT ASSIGNED
// (ang port na ikinabit sa subscriber — owner 2026-12-28; nasa ports[] bilang assigned:true, walang bagong column).
// Saklaw: lahat ng SLI types; exempt ang SLR-TICKET at MDU DOCSIS (walang NAP).
// Ang QA "Re-submitted" na light path ay HINDI naka-gate (unang completion lang), kagaya sa mobile.
const portNpCountC = v => { const m=String(v||'').toUpperCase().match(/NP\s*(\d+(?:\s*-\s*\d+)*)/); return m?m[1].split('-').length:0; };
// the REAL number of each NP box in the stencil ("NP6-7-8" → ['6','7','8']) — shown on the tabs and in Port assigned
const portNpLabelsC = v => { const m=String(v||'').toUpperCase().match(/NP\s*(\d+(?:\s*-\s*\d+)*)/); return m?m[1].split('-').map(x=>x.trim()):[]; };
const portAppliesC = j => !!j && (j.load_type||'SLI')!=='SLR-TICKET' && !/DOCSIS/i.test(j.dwelling_type||'');
async function portReadingEnsure(j){
  if(!portAppliesC(j)) return true;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/job_port_readings?select=job_id&job_id=eq.${encodeURIComponent(j.id)}&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error('HTTP '+r.status);
    if((await r.json()).length) return true;   // may reading na mula sa phone
  }catch(e){ showToast('❌ Could not check the port reading — the JO was NOT completed. '+(e.message||e)); return false; }
  return portReadingDialog(j);
}
function portReadingDialog(j){
  return new Promise(resolve=>{
    const old=document.getElementById('cpDlg'); if(old) old.remove();
    const dlg=document.createElement('dialog'); dlg.id='cpDlg';
    dlg.style.cssText='border:0;border-radius:14px;padding:0;max-width:470px;width:94vw;box-shadow:0 18px 60px rgba(0,0,0,.35)';
    document.body.appendChild(dlg);
    // asg = PORT ASSIGNED (owner 2026-12-28): the one port the subscriber was connected to — same global index as marks (box*8 + port)
    const st={stencil:'',cur:0,marks:[],asg:null};
    const asgOk=N=>Number.isInteger(st.asg)&&st.asg<N&&st.marks[st.asg]==='occupied';
    function paint(){
      const n=portNpCountC(st.stencil), N=n*8, labs=portNpLabelsC(st.stencil); if(st.cur>=n) st.cur=0;
      const marked=n>0 && st.marks.slice(0,N).filter(Boolean).length===N, done=marked&&asgOk(N);
      let h='<div style="padding:16px 16px 14px;font:13px system-ui;color:#1b2b27">'
        +'<div style="font-weight:800;font-size:14px">🔌 Port availability upon completion <span style="color:#c2503a">· REQUIRED</span></div>'
        +'<div style="font-size:11px;color:#56655f;margin-top:3px">'+esc(j.id)+' · '+esc(j.subscriber||'')+' — walang reading mula sa phone; i-type ang NAP stencil, markahan ang bawat port at piliin ang <b>port na ikinabit sa subscriber</b>.</div>'
        +'<div style="font-size:11px;font-weight:700;color:#4a5c56;margin-top:10px">NAP Stencil</div>'
        +'<input id="cpSten" value="'+esc(st.stencil)+'" autocapitalize="characters" spellcheck="false" placeholder="e.g. QCY03 LP114 NP1-2" style="width:100%;box-sizing:border-box;border:1px solid #dfe5df;border-radius:9px;padding:9px;font-family:monospace;font-size:13px;text-transform:uppercase;margin-top:3px">';
      if(!n){ h+='<div style="font-size:10.5px;font-weight:700;color:#c2503a;margin-top:5px">I-type ang stencil na may NP number — bawat NP = 8 ports (NP1 → 8 · NP1-2 → 16 · NP1-2-3 → 24)</div>'; }
      else{
        h+='<div style="font-size:10.5px;font-weight:700;color:#0e6f52;margin-top:5px">✓ '+n+' NP box'+(n>1?'es':'')+' = '+N+' ports</div>';
        if(n>1){ h+='<div style="display:flex;gap:6px;margin-top:7px">'+Array.from({length:n}).map((_,b)=>{
          const mk=st.marks.slice(b*8,b*8+8).filter(Boolean).length, star=asgOk(N)&&Math.floor(st.asg/8)===b?' ★':'';
          return '<button type="button" data-cpnp="'+b+'" style="flex:1;border:1px solid '+(b===st.cur?'#107b5e':'#dfe5df')+';background:'+(b===st.cur?'#107b5e':'#fff')+';color:'+(b===st.cur?'#fff':'#56655f')+';border-radius:8px;padding:6px 4px;font-weight:800;font-size:11px;cursor:pointer">NP'+esc(labs[b])+star+(mk===8?' ✓':' · '+mk+'/8')+'</button>';
        }).join('')+'</div>'; }
        h+='<div style="display:grid;grid-template-columns:34px 1fr 1fr 1fr;margin-top:8px;border:1px solid #e3e8e2;border-radius:9px;overflow:hidden">'
          +'<div style="background:#0e3531;padding:6px 4px"></div>'
          +'<div style="background:#0e3531;color:#eaf5f1;font-weight:800;font-size:10px;padding:6px 4px;text-align:center">VACANT<br><small style="font-weight:600;font-size:8px">(available)</small></div>'
          +'<div style="background:#5c1f18;color:#fbe9e7;font-weight:800;font-size:10px;padding:6px 4px;text-align:center">OCCUPIED<br><small style="font-weight:600;font-size:8px">(not available)</small></div>'
          +'<div style="background:#173f73;color:#e8f0fb;font-weight:800;font-size:10px;padding:6px 4px;text-align:center">PORT ASSIGNED<br><small style="font-weight:600;font-size:8px">(sa subscriber)</small></div>';
        for(let p=0;p<8;p++){ const i=st.cur*8+p, mine=st.asg===i, bg=mine?'background:#eaf2fd;':'';
          h+='<div style="font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;background:'+(mine?'#d6e6fb':'#f4f8f5')+';border-top:1px solid #e9eeeb">P'+(p+1)+'</div>';
          [['vacant','#18a57b'],['occupied','#c2503a']].forEach(pv=>{
            h+='<label style="'+bg+'display:flex;justify-content:center;align-items:center;padding:7px 0;border-top:1px solid #e9eeeb;cursor:pointer"><input type="radio" name="cp_'+i+'" data-cpm="'+i+'" data-cpv="'+pv[0]+'" '+(st.marks[i]===pv[0]?'checked':'')+' style="width:16px;height:16px;accent-color:'+pv[1]+'"></label>';
          });
          h+='<label style="'+bg+'display:flex;justify-content:center;align-items:center;padding:7px 0;border-top:1px solid #e9eeeb;border-left:1px solid #e9eeeb;cursor:pointer"><input type="radio" name="cp_asg" data-cpa="'+i+'" '+(mine?'checked':'')+' style="width:16px;height:16px;accent-color:#1d4f91"></label>';
        }
        const vac=st.marks.slice(0,N).filter(v=>v==='vacant').length;
        const per=n>1?' ('+Array.from({length:n}).map((_,b)=>'NP'+labs[b]+': '+st.marks.slice(b*8,b*8+8).filter(v=>v==='vacant').length).join(' · ')+')':'';
        h+='</div><div style="margin-top:7px;font-weight:800;font-size:12px;color:#0b5e44">Vacant: '+vac+' / '+N+esc(per)+'</div>'
          +(asgOk(N)?'<div id="cpAsgLine" style="margin-top:3px;font-weight:800;font-size:12px;color:#1d4f91">Port assigned: NP'+esc(labs[Math.floor(st.asg/8)])+' P'+(st.asg%8+1)+'</div>'
                    :'<div id="cpAsgLine" style="margin-top:3px;font-weight:700;font-size:11px;color:#c2503a">Piliin ang PORT ASSIGNED — ang port na ikinabit sa subscriber.</div>');
      }
      h+='<div id="cpErr" style="font-size:11px;font-weight:700;color:#c2503a;margin-top:6px"></div>'
        +'<div style="display:flex;gap:8px;margin-top:12px">'
        +'<button type="button" id="cpCancel" style="flex:1;border:1px solid #dfe5df;background:#fff;border-radius:9px;padding:9px;font-weight:800;font-size:12px;color:#56655f;cursor:pointer">Cancel — NOT completed</button>'
        +'<button type="button" id="cpSave" '+(done?'':'disabled')+' style="flex:1;border:0;background:'+(done?'#107b5e':'#b9cfc6')+';border-radius:9px;padding:9px;font-weight:800;font-size:12px;color:#fff;cursor:'+(done?'pointer':'default')+'">Save ports & complete</button>'
        +'</div></div>';
      dlg.innerHTML=h;
      const inp=dlg.querySelector('#cpSten');
      // a different NP count = a different set of ports → start over; the same count with another NP number only relabels
      inp.oninput=()=>{ const was=portNpLabelsC(st.stencil).join('-'), wasN=portNpCountC(st.stencil); st.stencil=inp.value;
        if(portNpLabelsC(st.stencil).join('-')!==was){ if(portNpCountC(st.stencil)!==wasN){ st.marks=[]; st.cur=0; st.asg=null; st.asgWas=undefined; }
          const k=inp.selectionStart; paint(); const i2=dlg.querySelector('#cpSten'); i2.focus(); try{ i2.setSelectionRange(k,k); }catch(_e){} } };
      dlg.querySelectorAll('[data-cpnp]').forEach(b=>b.onclick=()=>{ st.cur=+b.dataset.cpnp; paint(); });
      // the assigned port is in use by this subscriber → it is Occupied; marking it Vacant takes the assignment back
      dlg.querySelectorAll('[data-cpm]').forEach(r2=>r2.onchange=()=>{ const i=+r2.dataset.cpm; st.marks[i]=r2.dataset.cpv; if(st.asg===i&&r2.dataset.cpv!=='occupied') st.asg=null; paint(); });
      dlg.querySelectorAll('[data-cpa]').forEach(r2=>r2.onchange=()=>{ const i=+r2.dataset.cpa;
        if(Number.isInteger(st.asg)&&st.asg!==i) st.marks[st.asg]=st.asgWas;   // a wrong pick moved → the earlier port gets its own mark back
        if(st.asg!==i) st.asgWas=st.marks[i]; st.asg=i; st.marks[i]='occupied'; paint(); });
      dlg.querySelector('#cpCancel').onclick=()=>{ try{dlg.close();}catch(_e){} };
      dlg.querySelector('#cpSave').onclick=async()=>{
        const n2=portNpCountC(st.stencil), N2=n2*8, labs2=portNpLabelsC(st.stencil);
        if(!n2||st.marks.slice(0,N2).filter(Boolean).length!==N2||!asgOk(N2)) return;
        const sv=dlg.querySelector('#cpSave'); sv.disabled=true; sv.textContent='Saving…';
        const ports=[]; let vac=0;
        for(let i=0;i<N2;i++){ const v=st.marks[i]; if(v==='vacant')vac++; const row={np:Math.floor(i/8)+1,port:(i%8)+1,status:v}; if(i===st.asg) row.assigned=true; ports.push(row); }
        try{
          const client=window.dashAuthClient; if(!client) throw new Error('Not signed in — reload the page');
          const {error}=await client.from('job_port_readings').upsert(
            {job_id:j.id,team:j.team||'CONSOLE',stencil:st.stencil.trim().toUpperCase(),np_count:n2,total_ports:N2,vacant_count:vac,ports},{onConflict:'job_id'});
          if(error) throw error;
          histLog(j.id,`🔌 Port reading filed via console by ${jobPhotoWho()}: ${st.stencil.trim().toUpperCase()} — ${vac}/${N2} vacant · port assigned NP${labs2[Math.floor(st.asg/8)]} P${st.asg%8+1}`);
          dlg.dataset.saved='1'; try{dlg.close();}catch(_e){}
        }catch(e){ sv.disabled=false; sv.textContent='Save ports & complete'; const er=dlg.querySelector('#cpErr'); if(er) er.textContent='Not saved: '+(e.message||e); }
      };
    }
    dlg.addEventListener('close',()=>{ const ok=dlg.dataset.saved==='1'; dlg.remove(); resolve(ok); });
    paint(); dlg.showModal();
  });
}
async function jobCompleteWithPhotos(jobId){
  const j=findJob(jobId); if(!j) return;
  const JP=jobPhotosInit();
  if(!JP||!ConsoleJobPhotos.applies(j)){ if(await portReadingEnsure(j)) applyStatusUpdate(jobId,'completed',''); return; }
  const btn=$('#jdApply'), old=btn?btn.textContent:''; if(btn){ btn.disabled=true; btn.textContent='Checking photos…'; }
  try{
    const r=await JP.check(j);
    if(r.ok){ if(await portReadingEnsure(j)) applyStatusUpdate(jobId,'completed',''); }
    else JP.open(j,{mode:'complete',photos:r.photos});
  }catch(e){ showToast('❌ The photos could not be checked — the JO was NOT completed. '+(e.message||e)); }
  finally{ if(btn){ btn.disabled=false; btn.textContent=old; } }
}
function applyStatusUpdate(jobId,choice,reason){
  const j=findJob(jobId); if(!j)return;
  // anything that is not completed/cancelled/incomplete is the re-dispatch branch below
  if(!['completed','cancelled','incomplete'].includes(choice) && blockRejectedToDispatch(j)) return;
  let _sf;   // 4B-1: owned fields lang ng piniling status change
  if(choice==='completed'){ j.status='completed'; j.completed_at=new Date().toISOString(); _sf={status:'completed',completed_at:j.completed_at}; }
  else if(choice==='cancelled'){ j.status='cancelled'; if(reason) j.cancel_remark=reason; _sf={status:'cancelled'}; if(reason)_sf.cancel_remark=reason; }
  else if(choice==='incomplete'){ j.status='negative'; j.negative_at=new Date().toISOString(); _sf={status:'negative',negative_at:j.negative_at}; }  // stays in the Incomplete bar (keeps its team)
  else { j.status='pending'; j.team=null; j.scheduled_at=null; j.load_date=manilaToday(); _sf={status:'pending',team:null,scheduled_at:null,load_date:j.load_date}; }  // re-dispatch → CURRENT For Dispatch (today)
  const label={completed:'Completed',incomplete:'Incomplete',redispatch:'Re-dispatch → For Dispatch',cancelled:'Cancelled'}[choice];
  histLog(j.id, `Status → ${label}${(choice==='cancelled'&&reason)?': '+reason:''} (by Dispatcher)`);
  // Phone push: encoder sa bawat pagtatapos ng JO + technician team kapag kinansela ang naka-assign na load.
  if(j.created_by){
    if(choice==='completed') pushNotify({team:j.created_by,title:'✔ JO completed',body:(j.subscriber||jobId)});
    else if(choice==='incomplete') pushNotify({team:j.created_by,title:'⚠ JO incomplete',body:(j.subscriber||jobId)});
    else if(choice==='cancelled') pushNotify({team:j.created_by,title:'🚫 JO cancelled',body:(j.subscriber||jobId)+(reason?' — '+reason:'')});
  }
  if(choice==='cancelled' && j.team) pushNotify({team:j.team,title:'🚫 Load cancelled',body:(j.subscriber||jobId)});
  j.updatedAt=new Date().toISOString();
  save(); closeModals(); if($('#historyPage')?.classList.contains('active'))renderHistory(); showToast(`${jobId}: ${label}`);
  if(window.AHBASyncFields) AHBASyncFields(j,_sf);   // 4B-1
  else if(window.AHBASync) window.AHBASync(j);
  // If moved to For Dispatch while viewing a PAST date, jump to today's live view so it shows up.
  if(choice!=='completed'&&choice!=='incomplete'&&choice!=='cancelled'&&dashHist){ exitHistToToday(); } else { renderJobs(); if($('#timelinePage')?.classList.contains('active'))renderTimeline(); }
}
// Leave the previous-date (read-only) view and return to today's live Dashboard.
function exitHistToToday(){
  dashHist=null; dashViewDate=null;
  const dEl=$('#tlDate'); if(dEl) dEl.value=manilaToday();
  const note=$('#dashHistNote'); if(note) note.style.display='none';
  renderJobs(); if($('#timelinePage')?.classList.contains('active')) renderTimeline();
}
function wireDispatchDnD(){
  $$('#dispatchBoard .job-card[data-detail]').forEach(c=>c.onclick=e=>{ if(e.target.closest('button'))return; openJobDetail(c.dataset.detail); });
  $$('#dispatchBoard [data-unassign]').forEach(b=>b.onclick=()=>unassignJob(b.dataset.unassign));
  $$('#dispatchBoard [data-jobid]').forEach(card=>{
    card.ondragstart=e=>{e.dataTransfer.setData('text/plain',card.dataset.jobid);e.dataTransfer.effectAllowed='move';card.style.opacity='.45'};
    card.ondragend=()=>{card.style.opacity=''};
  });
  $$('#dispatchBoard [data-drop="pending"]').forEach(col=>{
    col.ondragover=e=>{e.preventDefault();col.classList.add('drop-hover')};
    col.ondragleave=()=>col.classList.remove('drop-hover');
    col.ondrop=e=>{e.preventDefault();col.classList.remove('drop-hover');const id=e.dataTransfer.getData('text/plain');if(id)unassignJob(id)};
  });
}
function jobCard(j){
  const canBounce=['assigned','en-route','negative'].includes(j.status);
  const drag=canBounce?` draggable="true" data-jobid="${j.id}"`:'';
  const prio=j.priority?`<span class="priority" style="${j.priority!=='1st Load'?'color:#687974;background:#f1f3f1':''}">${j.priority}</span>`:'';
  const dc=j.dispatch_count||0;
  const dcBadge=dc>0?`<span class="redispatch dc${Math.min(dc,5)}" title="Dispatched ${dc}x">⟳ ×${dc}</span>`:'';
  const noteBadge=(isGcConsole()&&gcNoteIds.has(j.id))?`<span title="May Validator/Dispatcher internal remark" style="cursor:help">📝</span>`:'';
  const enc=j.created_at?fmtWhen(j.created_at):(j.load_date?String(j.load_date).slice(0,10):'—');
  const action=j.status==='pending'
    ? `<button class="assign-btn" data-assign="${j.id}" style="margin-top:8px;width:100%">Assign team</button>`
    : canBounce
      ? `<button class="assign-btn" data-unassign="${j.id}" title="Return to For Dispatch" style="margin-top:8px;width:100%">${j.status==='negative'?'↩ For Dispatch (1st Load)':'↩ For Dispatch'}</button>`
      : '';
  const s=j.team?(shiftByTeam[j.team]||{}):{};
  const acct=j.work_account||s.account;
  const crew=[j.crew_driver||s.driver, j.crew_tech1||s.tech1, j.crew_tech2||s.tech2].filter(Boolean).join(', ');
  const acctLine=acct?`<span>🚐 ${acct}</span>`:'';
  const crewLine=crew?`<span>👤 ${crew}</span>`:'';
  return `<article class="job-card compact" data-detail="${j.id}" data-name="${(j.subscriber||'').toLowerCase().replace(/"/g,'')}"${drag}>
    <div class="job-top"><span class="job-id">${j.id}</span><span style="display:flex;gap:5px;align-items:center">${noteBadge}${dcBadge}${prio}</span></div>
    <h3>${esc(j.subscriber||'—')}</h3>
    <div class="jc-meta">
      <span><span class="status ${j.status}">${statusLabel(j.status)}</span></span>
      <span>👥 ${j.team||'Unassigned'}</span>
      ${acctLine}${crewLine}
      <span>🕒 ${enc}</span>
    </div>${action}</article>`;
}
// 📅 Date picker sa Field teams (owner 2026-11-14): kapag IBANG petsa ang pinili,
// hinihila ang loads ng araw na iyon mula sa server at IYON ang binibilang ng cards;
// kapag TODAY (default), eksaktong dating live na bilang (jobs global) — walang fetch.
// Ang team detail modal ay nananatiling live/ngayon (gate log, chat, atbp.).
let teamsDateSel='', teamsDateJobs=null;   // ''=today(live) · [..]=loads ng piniling araw · null habang naglo-load
async function teamsSetDate(d){
  const today=manilaToday();
  if(!d||d===today){ teamsDateSel=''; teamsDateJobs=null; renderTeams($('#teamSearch')?.value||''); return; }
  teamsDateSel=d; teamsDateJobs=null;
  renderTeams($('#teamSearch')?.value||'');   // '…' muna habang hinihila
  const seq=(teamsSetDate._seq=(teamsSetDate._seq||0)+1);
  const fs=(d+'T00:00:00+08:00').replace('+','%2B'), es=(d+'T23:59:59.999+08:00').replace('+','%2B');
  const q=`or=(and(load_date.gte.${d},load_date.lte.${d}),and(load_date.is.null,updated_at.gte.${fs},updated_at.lte.${es}))`;
  let all=[];
  try{
    for(let offset=0; offset<10000; offset+=1000){
      const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id,team,status,load_date,updated_at,deleted_at&${q}&limit=1000&offset=${offset}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
      if(!r.ok) throw new Error('HTTP '+r.status);
      const page=await r.json();
      all=all.concat(page);
      if(page.length<1000) break;
    }
  }catch(e){
    if(seq!==teamsSetDate._seq) return;
    showToast('Could not load '+d+' — '+(e.message||e));
    teamsDateSel=''; teamsDateJobs=null; const _te=$('#teamsDate'); if(_te) _te.value=today;
    renderTeams($('#teamSearch')?.value||''); return;
  }
  if(seq!==teamsSetDate._seq) return;   // mas bago nang petsa ang pinili habang hinihila ito
  const dayOf=j=> j.load_date?String(j.load_date).slice(0,10) : (j.updated_at?new Date(j.updated_at).toLocaleDateString('en-CA',{timeZone:TZ}):'');
  teamsDateJobs=all.filter(j=>!j.deleted_at && j.team && dayOf(j)===d);
  renderTeams($('#teamSearch')?.value||'');
}
function renderTeams(filter=''){
  const sel=teamsDateSel;
  const src=sel?teamsDateJobs:jobs;   // null habang naglo-load ang ibang petsa
  const loadLabel=sel?(sel+' load'):'Today’s load';
  $('#teamGrid').innerHTML=teams.filter(t=>(t.name+t.area+t.code).toLowerCase().includes(filter.toLowerCase())).map(t=>{
    const s=shiftByTeam[t.code]||{};
    const online=!!s.online;
    const crew=teamCrew(t.code);
    const todayJobs=src?src.filter(j=>j.team===t.code).length:null;
    const cardStyle=online?'style="cursor:pointer;background:#e9f9f0;border:1px solid #a8e6c9"':'style="cursor:pointer"';
    const vchip=teamCounted(t.code)?' <span class="status completed">✓ Deployed</span>':(online?' <span class="status pending">Pending</span>':'');
    const badge=(online?'<span class="status en-route">● Online</span>':'<span class="status offline">Offline</span>')+vchip;
    const acctLine=online&&s.account?`<div class="team-info"><span>Account<strong>${s.account}</strong></span><span>Crew<strong>${crew||'—'}</strong></span></div>`:'';
    return `<article class="team-card" data-team="${t.code}" ${cardStyle}><div class="team-card-head"><span class="team-avatar" style="background:${online?'#18a57b':t.color}">${t.short}</span><div><h3>${t.name}</h3><p>${online?'On shift':'Not signed in'} · ${t.area}</p></div></div>${badge}<div class="load-row"><span>${loadLabel}</span><b>${todayJobs==null?'…':todayJobs+' jobs'}</b></div><div class="load-bar"><span style="width:${todayJobs==null?0:Math.min(todayJobs/5*100,100)}%"></span></div>${acctLine}</article>`;
  }).join('')||'<div class="empty-row">No teams match your search.</div>';
  $$('#teamGrid [data-team]').forEach(c=>c.onclick=()=>openTeamDetail(c.dataset.team));
}
function openTeamDetail(code){
  const t=teams.find(x=>x.code===code)||{code}; const s=shiftByTeam[code]||{};
  const online=!!s.online;
  const teamJobs=jobs.filter(j=>j.team===code);
  const F=(l,v)=>`<div><b>${l}</b>${v||'—'}</div>`;
  $('#tdTitle').textContent=code;
  $('#tdSub').textContent=online?('On shift since '+(s.time_in?fmtWhen(s.time_in):'—')):'Not signed in today';
  $('#tdInfo').innerHTML=[
    F('Status',online?'Online (on shift)':'Offline'),
    F('Account in use',s.account),
    F('Driver',s.driver),
    F('Technician 1',s.tech1),
    F('Technician 2',s.tech2),
    F('Jobs today',teamJobs.length+''),
    F('Active now',teamJobs.filter(j=>['assigned','en-route','on-site','in-progress'].includes(j.status)).map(j=>j.id).join(', ')),
    F('Completed today',teamJobs.filter(j=>j.status==='completed').length+''),
    F('Load activity',teamHasActivity(code)?'Has updated a load ✓':'No load update yet'),
    F('Dispatcher verification',s.verified?'Verified deployed ✓':'Not verified'),
    F('Verified by',s.verified?(s.verified_by||'—'):'—'),
    F('Verified at',s.verified&&s.verified_at?fmtWhen(s.verified_at):'—'),
    F('Counted in expenses',teamCounted(code)?'Yes':'Not yet')
  ].join('');
  const vb=$('#tdVerify');
  if(vb){
    const signedIn=!!shiftByTeam[code];
    vb.style.display=signedIn?'':'none';
    vb.textContent=s.verified?'✓ Verified — tap to remove':'Verify as deployed';
    vb.onclick=()=>verifyTeamDeployed(code,!s.verified);
  }
  const locEl=$('#tdLocEdit');
  if(locEl){
    const dOpt=cur=>[1,2,3,4,5,6].map(d=>`<option value="${d}" ${String(cur)===String(d)?'selected':''}>District ${d}</option>`).join('');
    const pick=(cur,arr)=>arr.map(x=>`<option ${cur===x?'selected':''}>${x}</option>`).join('');
    const fld=(id,label,opts)=>`<label class="field" style="margin:0"><span>${label}</span><select id="${id}">${opts}</select></label>`;
    locEl.innerHTML=`<div class="form-grid" style="padding:0;grid-template-columns:1fr 1fr;gap:10px">
      ${fld('tdLocCity','City','<option selected>Quezon City</option>')}
      ${fld('tdLocDistrict','District','<option value="">—</option>'+dOpt(t.loc_district))}
      ${fld('tdLocTeam','Team','<option value="">—</option>'+pick(t.loc_team,['SLI','SLR','OSP']))}
      ${fld('tdLocUnit','Type','<option value="">—</option>'+pick(t.loc_unit,['SDU','MDU']))}
    </div><button type="button" class="primary-btn" id="tdLocSave" style="width:auto;padding:0 18px;margin-top:8px;height:36px">Save location</button>`;
    const cityEl=$('#tdLocCity'); if(cityEl) cityEl.disabled=true;   // Quezon City only
    const sv=$('#tdLocSave'); if(sv) sv.onclick=()=>saveTeamLocation(code);
  }
  loadTeamTrack(code); loadTeamChat(code); loadTeamGate(code);
  const sb=$('#tdChatSend'), inp=$('#tdChatInput');
  if(sb){ sb.onclick=()=>sendTeamChat(code); }
  if(inp){ inp.value=''; inp.onkeydown=e=>{ if(e.key==='Enter') sendTeamChat(code); }; }
  openModal($('#teamDetailModal'));
}
async function loadTeamGate(code){
  const el=$('#tdGate'); if(!el)return; el.innerHTML='Loading…';
  const date=manilaToday();
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/gate_logs?select=*&team=eq.${encodeURIComponent(code)}&work_date=eq.${date}&order=checked_at.desc&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const g=(r.ok?await r.json():[])[0];
    if(!g){ el.innerHTML='<span style="color:#b97a16">⏳ Not yet validated by Security today.</span>'; return; }
    const crew=[g.crew_driver,g.crew_tech1,g.crew_tech2].filter(Boolean).join(', ');
    el.innerHTML=`<div style="display:grid;gap:3px">
      <div><b style="color:#11825f">✓ Gate-out validated</b> · ${fmtWhen(g.checked_at)}</div>
      <div>🚐 Plate: <b>${g.plate_no||'—'}</b> · Odometer: <b>${g.odometer!=null?g.odometer+' km':'—'}</b></div>
      <div>👤 Crew: ${crew||'—'} ${g.crew_ok?'<span class="status completed" style="font-size:7px">crew OK</span>':'<span class="status pending" style="font-size:7px">discrepancy</span>'}</div>
      ${g.crew_remarks?`<div style="color:#c2503a">Remarks: ${g.crew_remarks}</div>`:''}
      <div style="color:#9aa6a2">Validated by ${g.security_user||'Security'}</div>
    </div>`;
  }catch(e){ el.innerHTML='<span style="color:#c2503a">Could not load gate-out.</span>'; }
}
async function loadTeamTrack(code){
  const el=$('#tdTrack'); if(!el)return; el.innerHTML='Loading…';
  const date=manilaToday();
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/location_history?select=lat,lng,area,reason,created_at&username=eq.${encodeURIComponent(code)}&work_date=eq.${date}&order=created_at.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[];
    if(!rows.length){ el.innerHTML='<span style="color:#9aa6a2">No location trail recorded today.</span>'; return; }
    el.innerHTML=rows.map(p=>{
      const t=fmtTime(p.created_at); const place=p.area||(p.lat!=null?`${(+p.lat).toFixed(4)}, ${(+p.lng).toFixed(4)}`:'—');
      const r2=(p.reason||'auto').replace('status:','• ');
      const maps=p.lat!=null?` · <a href="https://maps.google.com/?q=${p.lat},${p.lng}" target="_blank" rel="noopener" style="color:#178262">map</a>`:'';
      return `<div style="border-bottom:1px dashed #eef1ed;padding:5px 0"><b>${t}</b> — ${place} <span style="color:#9aa6a2">${r2}</span>${maps}</div>`;
    }).join('');
  }catch(e){ el.innerHTML='<span style="color:#c2503a">Could not load travel history.</span>'; }
}
async function loadTeamChat(code){
  const el=$('#tdChat'); if(!el)return; el.innerHTML='Loading…';
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/team_messages?select=*&team=eq.${encodeURIComponent(code)}&order=created_at.asc&limit=200`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[];
    el.innerHTML=rows.length?rows.map(m=>{
      const disp=m.role==='dispatch';
      return `<div style="align-self:${disp?'flex-end':'flex-start'};max-width:82%"><div style="background:${disp?'#18a57b':'#fff'};color:${disp?'#fff':'#26352f'};border:1px solid ${disp?'#18a57b':'#e3e8e2'};padding:7px 10px;border-radius:11px;font-size:12px">${(m.body||'').replace(/</g,'&lt;')}</div><div style="font-size:8px;color:#9aa6a2;margin-top:2px;text-align:${disp?'right':'left'}">${disp?(m.sender||'Dispatcher'):(m.sender||code)} · ${fmtWhen(m.created_at)}</div></div>`;
    }).join(''):'<span style="color:#9aa6a2;font-size:11px">No messages yet. Send an instruction to this team.</span>';
    el.scrollTop=el.scrollHeight;
  }catch(e){ el.innerHTML='<span style="color:#c2503a">Could not load messages.</span>'; }
}
async function sendTeamChat(code){
  // 4C F2 (owner 2026-10-07): HINDI nililinis ang input bago kumpirmahin ng server —
  // dating nabubura ang na-type na mensahe sa palyadong send (at walang toast sa 4xx),
  // tapos pinapadalhan pa ng push ang team para sa mensaheng hindi naman nai-save.
  const inp=$('#tdChatInput'); const v=(inp.value||'').trim(); if(!v)return;
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Dispatcher';
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/team_messages`,{method:'POST',headers:DH(),body:JSON.stringify({team:code,sender:who,role:'dispatch',body:v})});
    await reqOk(r,'Chat message');
    inp.value='';                                   // kumpirmado nang nai-save — saka lang lilinisin
    pushNotify({team:code,title:'Message from Dispatch',body:v});
    loadTeamChat(code);
  }catch(e){ showToast('❌ Message NOT sent — '+e.message+' — your message is still in the box; try again.'); }
}
const PER_HEAD=955;       // bawat driver / technician na naka-declare sa Start shift
const GAS_PER_TEAM=400;   // gasolina kada na-deploy na team
const CONSOLE_COST=1415;  // per dashboard user who logged in today
async function renderExpenses(){
  const dEl=$('#expDate'); if(dEl&&!dEl.value){dEl.value=manilaToday();dEl.onchange=renderExpenses;}
  const date=dEl&&dEl.value?dEl.value:manilaToday(), H={apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()};
  let cloudExp=[], att=[];
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/expenses?select=*&work_date=eq.${date}&order=created_at.desc`,{headers:H}); cloudExp=r.ok?await r.json():[]; }catch(e){}
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/attendance?select=username,crew_driver,crew_tech1,crew_tech2,time_in&work_date=eq.${date}&order=time_in.desc`,{headers:H}); att=r.ok?await r.json():[]; }catch(e){}
  // Dashboard (console) users who logged in today × ₱1,415
  let dashUsers=[]; try{ const r=await fetch(`${SUPA_URL}/rest/v1/dashboard_users?select=username,last_login`,{headers:H}); dashUsers=r.ok?await r.json():[]; }catch(e){}
  const consoleUsers=dashUsers.filter(u=>u.last_login && new Date(u.last_login).toLocaleDateString('en-CA',{timeZone:TZ})===date).length;
  const consoleCost=consoleUsers*CONSOLE_COST;
  // one shift row per team; cost from the crew they declared at Start shift
  const byTeam={}; att.forEach(a=>{ if(/^AHBA_SLI/i.test(a.username)&&!byTeam[a.username]) byTeam[a.username]=a; });
  let heads=0, deployedTeams=0, loggedInTeams=0, pendingTeams=0;
  Object.values(byTeam).forEach(a=>{
    loggedInTeams++;
    const c=[a.crew_driver,a.crew_tech1,a.crew_tech2].filter(Boolean).length;
    const counted = (a.deployed_verified===true) || teamHasActivity(a.username);   // moved a load OR dispatcher-verified
    if(counted && c>0){ heads+=c; deployedTeams++; } else { pendingTeams++; }
  });
  const manpowerCost=heads*PER_HEAD;
  const gasCost=deployedTeams*GAS_PER_TEAM;
  const deployCost=manpowerCost+gasCost;
  const submitted=cloudExp.reduce((a,b)=>a+Number(b.amount||0),0);
  const total=deployCost+consoleCost+submitted, BUDGET=50000, pct=Math.round(total/BUDGET*100);
  const set=(id,v)=>{const el=$(id);if(el)el.textContent=v};
  set('#todayExpense',money(total)); set('#budgetPercent',`${pct}% of ${money(BUDGET)}`); set('#donutTotal',`₱${(total/1000).toFixed(1)}k`);
  if($('#budgetBar'))$('#budgetBar').style.width=`${Math.min(pct,100)}%`;

  const cats=['Deployment','Console','Permit','Gas','Parking','Violation','Vehicle','Other'];
  const cols=['#082c28','#6a5acd','#18a57b','#ff765f','#e9a93d','#4285f4','#0d7c9a','#b0bab7'];
  const values=cats.map(c=> c==='Deployment'? deployCost : c==='Console'? consoleCost : cloudExp.filter(e=>e.category===c).reduce((a,b)=>a+Number(b.amount||0),0));
  const sum=values.reduce((a,b)=>a+b,0)||1; let acc=0;
  const stops=values.map((v,i)=>{const s=acc;acc+=v/sum*100;return `${cols[i]} ${s}% ${acc}%`}).join(',');
  if($('#expenseDonut'))$('#expenseDonut').style.background=`conic-gradient(${stops})`;
  if($('#expenseLegend'))$('#expenseLegend').innerHTML=cats.map((c,i)=>`<div class="legend-row"><i style="background:${cols[i]}"></i><span>${c}</span><b>${money(values[i])}</b></div>`).join('');
  if($('#categoryList'))$('#categoryList').innerHTML=cats.map((c,i)=>`<div class="category-row"><div class="category-top"><span>${c}</span><b>${money(values[i])}</b></div><div class="category-bar"><span style="width:${values[i]/Math.max(...values,1)*100}%;background:${cols[i]}"></span></div></div>`).join('');
  if($('#expenseBody')){
    const manpowerRow=`<tr><td>—</td><td><strong>${deployedTeams} teams · ${heads} crew</strong></td><td>Deployment</td><td>Manpower — ${heads} declared crew × ₱${PER_HEAD.toLocaleString('en-PH')} (driver/technician)</td><td>—</td><td><strong>${money(manpowerCost)}</strong></td><td><span class="status completed">Auto</span></td></tr>`;
    const gasRow=`<tr><td>—</td><td><strong>${deployedTeams} teams deployed</strong></td><td>Gas</td><td>Gasoline — ${deployedTeams} deployed teams × ₱${GAS_PER_TEAM.toLocaleString('en-PH')}</td><td>—</td><td><strong>${money(gasCost)}</strong></td><td><span class="status completed">Auto</span></td></tr>`;
    const consoleRow=`<tr><td>—</td><td><strong>${consoleUsers} console login(s)</strong></td><td>Console</td><td>Dashboard access — ${consoleUsers} user(s) logged in today × ₱${CONSOLE_COST.toLocaleString('en-PH')}</td><td>—</td><td><strong>${money(consoleCost)}</strong></td><td><span class="status completed">Auto</span></td></tr>`;
    const pendingRow=pendingTeams?`<tr style="opacity:.7"><td>—</td><td><strong>${pendingTeams} team(s)</strong></td><td>Deployment</td><td>Logged in but not yet counted — no load activity / awaiting dispatcher verification</td><td>—</td><td><strong>${money(0)}</strong></td><td><span class="status pending">Pending</span></td></tr>`:'';
    const expRows=cloudExp.map(e=>`<tr><td>${e.created_at?fmtTime(e.created_at):''}</td><td><strong>${esc(e.team||'—')}</strong></td><td>${esc(e.category||'')}${e.source==='fms'?' <span class="status assigned" title="Recorded in Fleet — edit it there">FMS</span>':''}</td><td>${esc(e.description||'')}</td><td>${e.job_id||'—'}</td><td><strong>${money(e.amount)}</strong></td><td><span class="status ${e.status==='Approved'?'completed':'pending'}">${e.status||'Pending'}</span></td></tr>`).join('');
    $('#expenseBody').innerHTML=manpowerRow+gasRow+consoleRow+pendingRow+expRows;
  }
  if($('#expenseSummary'))$('#expenseSummary').innerHTML=[
    ['Today’s total',money(total)],['Manpower (crew × ₱955)',money(manpowerCost)],['Gasoline (teams × ₱400)',money(gasCost)],['Console (users × ₱1,415)',money(consoleCost)]
  ].map(([l,v])=>`<div class="small-stat"><span>${l}</span><strong>${v}</strong></div>`).join('');
  const week=[14200,19800,17650,22100,15800,20400,total],days=['Thu','Fri','Sat','Sun','Mon','Tue','Today'];
  if($('#weeklyChart'))$('#weeklyChart').innerHTML=week.map((v,i)=>`<div class="bar-col ${i===6?'today':''}"><span style="height:${v/Math.max(...week,1)*100}%" title="${money(v)}"></span><b>${days[i]}</b></div>`).join('');
}
function bindAssignButtons(){$$('[data-assign]').forEach(b=>b.onclick=()=>openAssign(b.dataset.assign))}

// Work-order table filtering (search text + active chip combined)
// Petsa ng isang work-order row para sa date filter: ang load_date nito, o kung
// wala pa (hindi pa nalo-load), ang araw (Manila) na na-encode ito.
const woRowDate=j=> j.load_date ? String(j.load_date).slice(0,10)
  : (j.created_at ? new Date(j.created_at).toLocaleDateString('en-CA',{timeZone:TZ}) : '');
function applyJobTableFilter(){
  const chip=$('#jobFilters .active'), f=chip?chip.dataset.filter:'all';
  const q=($('#jobSearch')?.value||'').toLowerCase().trim();
  const dfrom=$('#woFrom')?.value||'', dto=$('#woTo')?.value||'';
  let shown=0;
  $$('#workOrderBody tr').forEach(r=>{
    const matchesChip = f==='all' || (f==='pending'?r.dataset.status==='pending':r.dataset.type===f);
    const matchesText = !q || r.dataset.text.includes(q);
    const matchesDate = (!dfrom&&!dto) || (r.dataset.date && (!dfrom||r.dataset.date>=dfrom) && (!dto||r.dataset.date<=dto));
    const show=matchesChip&&matchesText&&matchesDate;
    r.style.display=show?'':'none';
    if(show) shown++;
  });
  const empty=$('#workOrderEmpty'); if(empty) empty.hidden=shown!==0;
}
// ───────────────── Work Orders · Extract (raw data + buong JO history) ─────────────────
// Walang petsa: ang kasalukuyang nakikita sa table (chips + search ang sinusunod),
// history ay kinukuha nang batch. May petsa: server fetch ng BUONG araw na iyon
// (select=* + history) — gumagana kahit lumang petsa na wala na sa live window.
const WO_EXTRACT_LEAD=['id','status','priority','load_type','load_date','schedule','scheduled_at','team','created_by','work_account','crew_driver','crew_tech1','crew_tech2','subscriber','plan','type','area','address','district','city','brgy','village','street_name','house_no','ibass_acct_no','job_order_no','vas_no','ref_no','new_ref','primary_no','other_contact_no','email','created_at','validated','validated_at','validated_by','dispatch_status','dispatch_count','completed_at','negative_at','negative_remark','cancel_remark','qa_status','qa_assessment','qa_inspected_at','payment_mode','payment_amount','ar_no','amount_to_collect','remittance_received','remittance_received_by','remittance_received_at','updated_at'];
async function extractWorkOrders(){
  const btn=$('#woExtract'); if(btn&&btn.disabled) return;
  const f=$('#woFrom')?.value||'', tto=$('#woTo')?.value||'';
  const prev=btn?btn.innerHTML:''; if(btn){ btn.disabled=true; btn.textContent='Extracting…'; }
  try{
    if(!(window.FieldSalesOps&&FieldSalesOps.buildWorkbook)){ showToast('Pivot writer not loaded — hard reload the console'); return; }
    try{ await ensureJSZip(); }catch(_){ showToast('Excel library failed to load'); return; }
    let list;
    if(f||tto){
      list=await AHBACloud.getJobsRawByDate(f||tto, tto||f);
    }else{
      const vis=new Set($$('#workOrderBody tr').filter(r=>r.style.display!=='none').map(r=>r.dataset.jobid));
      list=jobs.filter(j=>vis.has(j.id));
      const hist=await AHBACloud.getHistories(list.map(j=>j.id));
      list=list.map(j=>Object.assign({},j,{history:hist[j.id]||j.history||''}));
    }
    if(!list.length){ showToast('Nothing to extract — adjust the date or filters'); return; }
    // ── Encoder PIVOT workbook (owner 2026-11-25): totoong Excel PivotTables sa ibabaw ng
    // isang detail cache — double-click sa kahit anong bilang = drill-through sa mga ticket.
    // Blank values → explicit token (Excel drops a pivot field na may blangkong shared item).
    const or_=(v,alt)=>{ const t2=(v==null?'':String(v)).trim(); return t2||alt; };
    const encDay=j=>j.created_at?new Date(j.created_at).toLocaleDateString('en-CA',{timeZone:TZ}):'(no date)';
    const DETAIL={name:'Encoders detail',headers:['TYPE','ENCODED BY','AREA','REFERRAL','SOURCE OF SALES','DATE ENCODED (DAY)','STATUS','SUBSCRIBER','ID','JO / TICKET NO','TEAM','TICKET COUNT','WITH REFERRAL','COMPLETED COUNT'],
      rows:list.map(j=>{
        const acct=or_(j.created_by,'(unknown)'), nm=(j.encoded_by||'').trim();
        return [ j.load_type==='SLR-TICKET'?'SLR':'SLI',
          nm?acct+' · '+nm:acct,
          or_([j.area||j.brgy,j.district,j.city].filter(Boolean).join(' · ')||j.address,'(no area)'),
          or_(j.referral_name,'(no referral)'),
          or_(j.source_of_sales,'(not set)'),
          encDay(j), or_(j.status,'(none)'), j.subscriber||'', j.id, j.job_order_no||j.ticket_no||'', j.team||'',
          1, j.referral_name?1:0, String(j.status||'').toLowerCase()==='completed'?1:0 ];
      })};
    // plain sheets: ang dating raw dump + buong JO history
    const extra=[...new Set(list.flatMap(j=>Object.keys(j)))].filter(k=>!WO_EXTRACT_LEAD.includes(k)&&k!=='history').sort();
    const cols=[...WO_EXTRACT_LEAD.filter(k=>list.some(j=>j[k]!=null&&j[k]!=='')),...extra,'history'];
    const RAW={name:'Work Orders (raw)',headers:cols.map(c2=>c2.toUpperCase()),
      rows:list.map(j=>cols.map(c2=>{const v=j[c2];return v==null?'':(typeof v==='object'?JSON.stringify(v):v);}))};
    const HIST={name:'JO History (per move)',headers:['WORK ORDER','SUBSCRIBER','TEAM','CURRENT STATUS','#','HISTORY ENTRY'],rows:[]};
    list.forEach(j=>String(j.history||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
      .forEach((line,i2)=>HIST.rows.push([j.id,j.subscriber||'',j.team||'',j.status||'',i2+1,line])));
    const VALS=[{field:'TICKET COUNT',name:'Tickets encoded'},
                {field:'WITH REFERRAL',name:'With referral'},
                {field:'COMPLETED COUNT',name:'Completed'},
                {field:'Completion %',name:'Completion %',numFmt:10}];
    const parts=FieldSalesOps.buildWorkbook({
      source:DETAIL, sheets:[RAW,HIST],
      calc:[{name:'Completion %',formula:"IF('TICKET COUNT'=0,0,'COMPLETED COUNT'/'TICKET COUNT')"}],
      pivots:[
        {name:'Pivot — Encoders',  rowFields:['TYPE','ENCODED BY'], subtotal:[0], data:VALS},
        {name:'Pivot — Areas',     rowFields:['TYPE','ENCODED BY','AREA'], subtotal:[0,1], data:[{field:'TICKET COUNT',name:'Tickets encoded'}]},
        {name:'Pivot — Referrals', rowFields:['TYPE','REFERRAL','ENCODED BY'], subtotal:[0,1], data:[{field:'TICKET COUNT',name:'Tickets encoded'},{field:'COMPLETED COUNT',name:'Completed'}]}
      ]});
    const zip=new JSZip();
    Object.keys(parts).forEach(k=>zip.file(k,parts[k]));
    const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',
      mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
    a.download=`AHBA_WorkOrders_Encoders_${(f||tto)?(f||tto)+'_to_'+(tto||f):manilaToday()}.xlsx`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),9000);
    showToast(`${list.length} ticket${list.length===1?'':'s'} extracted — may 3 PivotTables (double-click para sa drill-through)`);
  }catch(e){ showToast('Extract failed: '+(e&&e.message||e)); }
  finally{ if(btn){ btn.disabled=false; btn.innerHTML=prev; } }
}

// ---------- Dispatch Timeline (Gantt: teams × hours, drag-to-schedule, live status) ----------
const TL_START=8, TL_END=21;                 // 8 AM – 9 PM
const TL_HOURS=TL_END-TL_START;              // 13 hourly columns
const TL_DEFMIN=90;                          // default Job Order duration: 1 hr 30 mins
const tlDayStr=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:TZ});
// Historical End-of-Day view: when a PAST date is picked on the Dashboard, both the Teams
// timeline and the Dispatch Board render from that day's saved snapshot (read-only).
let dashHist=null;       // null = live (today); else = array of snapshot job objects
let dashViewDate=null;   // the selected past date string (YYYY-MM-DD)
async function onDashDateChange(){
  const dEl=$('#tlDate'); const date=dEl?dEl.value:manilaToday();
  if(!date||date===manilaToday()){ dashHist=null; dashViewDate=null; }
  else {
    try{ const r=await fetch(`${SUPA_URL}/rest/v1/daily_snapshots?work_date=eq.${encodeURIComponent(date)}&select=*`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
      const rows=r.ok?await r.json():[]; const snap=rows[0];
      dashHist=(snap&&snap.data&&Array.isArray(snap.data.jobs))?snap.data.jobs:[]; dashViewDate=date;
    }catch(e){ dashHist=[]; dashViewDate=date; }
  }
  const note=$('#dashHistNote');
  if(note){ if(dashHist){ note.style.display=''; note.textContent=`📅 Viewing END-OF-DAY snapshot for ${dashViewDate} (read-only). Select today for the live view.`; } else note.style.display='none'; }
  renderTimeline(); renderJobs();
}
function tlStatusColor(s){
  const m={pending:['#fff','#56655f','#d4dcd5'],assigned:['#eaf1ff','#0c447c','#b5d4f4'],acknowledged:['#eaf1ff','#0c447c','#b5d4f4'],
    'en-route':['#f0ebff','#5b3aa6','#cecbf6'],travel:['#f0ebff','#5b3aa6','#cecbf6'],'on-site':['#fff4cf','#7a5e0c','#fac775'],
    'in-progress':['#fff4cf','#7a5e0c','#fac775'],completed:['#e7f7ef','#0b5e44','#9fe1cb'],negative:['#fdecea','#a32d2d','#f7c1c1'],
    incomplete:['#fdecea','#a32d2d','#f7c1c1'],cancelled:['#f2f2f2','#6b6f6d','#d3d1c7']}[s]||['#eef1ed','#444','#ddd'];
  return {bg:m[0],fg:m[1],bd:m[2]};
}
function tlFmtHour(h){ const hh=Math.floor(h),mm=Math.round((h-hh)*60); const ap=hh<12?'AM':'PM'; const h12=((hh+11)%12)+1; return `${h12}:${String(mm).padStart(2,'0')} ${ap}`; }
// Dashboard sub-view: 'teams' = team timeline (monitor teams + their loads); 'loads' = dispatch board (monitor loads).
function setDashView(view){
  const teams=$('#dashTeamsView'), loads=$('#dashLoadsView');
  const showLoads=view==='loads';
  if(teams) teams.hidden=showLoads; if(loads) loads.hidden=!showLoads;
  $$('#dashViewTabs [data-dashview]').forEach(b=>b.classList.toggle('active',b.dataset.dashview===view));
  if(showLoads) renderJobs(); else renderTimeline();
}
// Status-bar filter: click a status chip to show ONLY that status on the Gantt; '' = Total (show all).
let tlStatusFilter='';
function setTlStatusFilter(b){ tlStatusFilter=(tlStatusFilter===b)?'':b; renderTimeline(); }
// Dashboard filters (For Dispatch + Teams Timeline): Load Type · District · Barangay.
// Org scope (who ENCODED the load, via org_id). Reused by every Dashboard surface so the
// picker scopes the whole view, not just the For-Dispatch backlog.
//   ""            → AHBA + MSA-SLI (all)
//   gcOrgId       → AHBA (GC only)
//   "__subcons__" → all subcontractor-encoded loads
//   <orgId>       → one subcontractor
function tlPassOrg(j){
  const og=($('#tlfOrg')&&$('#tlfOrg').value)||'';
  if(!og) return true;
  if(og==='__subcons__') return !!(j.org_id && j.org_id!==gcOrgId);
  return String(j.org_id||'')===og;
}
function tlPassFilter(j){
  if(!tlPassOrg(j)) return false;   // org scope (backlog also honors Type/District/Brgy below)
  const ty=($('#tlfType')&&$('#tlfType').value)||'';
  const di=($('#tlfDistrict')&&$('#tlfDistrict').value)||'';
  const br=($('#tlfBrgy')&&$('#tlfBrgy').value)||'';
  if(ty && (j.load_type||'SLI')!==ty) return false;
  if(di && String(j.district||'')!==di) return false;
  if(br && (j.brgy||'')!==br) return false;
  return true;
}
// Org directory + which one is the GC. Loaded once after login; RLS returns only the orgs the user sees.
let orgById={}, gcOrgId='';
async function loadOrgMap(){
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/orgs?select=id,code,name,active&order=code.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    // Retired/suspended subcons (owner 2026-11-20): nananatili sa orgById para BUO ang
    // history labels, pero ang mga PICKER/FILTER ay active orgs lang (orgActiveIds).
    (r.ok?await r.json():[]).forEach(o=>{ orgById[o.id]={code:o.code,name:o.name,active:o.active!==false}; if(o.code==='AHBA') gcOrgId=o.id; });
  }catch(e){}
  try{ tlBuildOrgFilter(); }catch(e){}
  try{ napViewNav(); }catch(e){}   // NAP VIEW needs gcOrgId (GC check)
  try{ loadSecReq(); }catch(e){}   // Secondary-contact requirement ng sariling org
}
// Owner 2026-11-05: Secondary contact no. ay MANDATORY sa encoding — laging
// required sa GC (AHBA / superadmin), at per-contractor via orgs flag (RPC).
// secReqMine: null = hindi pa alam (RPC hindi pa tumakbo o wala pa ang SQL) —
// sa gayon GC pa rin ang naka-enforce via secReqLocalGc() (effective agad).
let secReqMine=null;
function secReqLocalGc(){ const u=window.dashUser; return !!(u && (u.is_super || (gcOrgId && u.org_id && u.org_id===gcOrgId))); }
function secReqNow(){ return (secReqMine===true) || secReqLocalGc(); }
async function loadSecReq(){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/rpc/my_secondary_contact_required`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:'{}'});
    if(r.ok){ secReqMine=((await r.json())===true); }
  }catch(e){}
  const lb=$('#ordOcnLabel'); if(lb) lb.innerHTML='Secondary contact no. '+(secReqNow()?'* ':'')+'(11 digits)';
}
// GC-only "For Dispatch" org picker — shown ONLY when the user can SEE >1 org (i.e. the GC dispatcher).
// Options: "AHBA + MSA-SLI" (all) · "AHBA" (GC only) · "MSA - SLI" (all subcons only) · each subcon by name.
function orgActiveIds(){ return Object.keys(orgById).filter(id=>orgById[id].active!==false); }
function tlBuildOrgFilter(){
  const sel=$('#tlfOrg'); if(!sel) return;
  const ids=orgActiveIds();   // retired subcons ay wala na sa filter (owner 2026-11-20)
  if(ids.length<2){ sel.style.display='none'; sel.value=''; return; }
  const cur=sel.value;
  const subs=ids.filter(id=>id!==gcOrgId).sort((a,b)=>String(orgById[a].name||'').localeCompare(String(orgById[b].name||'')));
  let opts='<option value="">AHBA + MSA-SLI</option>';
  if(gcOrgId) opts+=`<option value="${gcOrgId}">AHBA</option>`;
  if(subs.length) opts+='<option value="__subcons__">MSA - SLI</option>';
  opts+=subs.map(id=>`<option value="${id}">${esc(orgById[id].name||orgById[id].code)}</option>`).join('');
  sel.innerHTML=opts;
  // GC Dashboard defaults to AHBA-only loads on every login/refresh. This picker is built
  // ONCE per session by loadOrgMap() (not on re-renders), so a manual switch afterwards persists.
  sel.value = gcOrgId || '';
  sel.style.display='';
  // FIX 2026-10-03: re-render LANG kapag bukas talaga ang Dashboard — ito dati ang
  // walang-guard na entry point na nagpapaandar ng render loop kahit nasa Overview.
  try{ if($('#timelinePage')?.classList.contains('active')) renderTimeline(); }catch(_){}
}
function tlBuildFilterOptions(pool){
  const dsel=$('#tlfDistrict'), bsel=$('#tlfBrgy');
  if(dsel){ const cur=dsel.value; const ds=[...new Set(pool.map(j=>String(j.district||'')).filter(Boolean))].sort();
    dsel.innerHTML='<option value="">All districts</option>'+ds.map(d=>`<option ${d===cur?'selected':''}>${d}</option>`).join(''); if(!ds.includes(cur)) dsel.value=''; }
  if(bsel){ const cur=bsel.value; const di=dsel?dsel.value:''; const bs=[...new Set(pool.filter(j=>!di||String(j.district||'')===di).map(j=>(j.brgy||'')).filter(Boolean))].sort();
    bsel.innerHTML='<option value="">All barangays</option>'+bs.map(b=>`<option ${b===cur?'selected':''}>${(b||'').replace(/</g,'&lt;')}</option>`).join(''); if(!bs.includes(cur)) bsel.value=''; }
}
// ---- QA loads on the Dashboard (qa-08, owner 2026-12-22). GC console only; the module is console-qa-dispatch.js. ----
function qaDispJobRows(id){
  const j=jobs.find(x=>x.id===id)||(dashHist||[]).find(x=>x.id===id); if(!j) return null;
  const rows=[], add=(k,v)=>{ if(v!=null&&String(v).trim()!=='') rows.push([k,String(v)]); };
  add('Subscriber',j.subscriber); add('Address',j.address); add('Barangay',j.brgy); add('District',j.district?'District '+j.district:''); add('Contact',j.primary_no);
  add('JO no.',j.job_order_no); add('Account no.',j.ibass_acct_no); add('Load type',j.load_type||'SLI'); add('Service',[j.service_type,j.plan].filter(Boolean).join(' · '));
  add('Status',statusLabel(j.status)); add('Team',j.team); add('Schedule',j.schedule); add('Priority',j.priority); add('Dispatched',(Number(j.dispatch_count)||0)+'x'); add('Dispatcher remarks',j.dispatched_remarks);
  return {title:(j.load_type||'SLI')+' · '+j.id, rows};
}
function qaDispInit(){
  if(window.QaDisp||!window.ConsoleQaDispatch||!window.QaTeamDispatch||!window.QaApi||!window.dashAuthClient||!isGcConsole()) return;
  const api=QaApi.create(window.dashAuthClient,{username:(window.dashUser||{}).username||'',supaUrl:SUPA_URL,anonKey:SUPA_KEY});
  window.QaDisp=ConsoleQaDispatch.create({api, teams:()=>teams, today:manilaToday, canEdit:()=>dashCanEdit('timeline')&&!dashHist, toast:showToast,
    axis:{start:TL_START,hours:TL_HOURS}, jobRows:qaDispJobRows,
    rerender:()=>{ if($('#timelinePage')?.classList.contains('active')) renderTimeline(); },
    push:(team,n,date)=>pushNotify({team,title:'New QA load',body:`${n} QA inspection${n>1?'s':''} for ${date}`,url:'mobile.html'})});
}
function renderTimeline(){
  const dEl=$('#tlDate'); if(dEl){ if(!dEl.value) dEl.value=manilaToday(); dEl.onchange=onDashDateChange; }
  const date=dEl?dEl.value:manilaToday();
  qaDispInit(); if(window.QaDisp) QaDisp.sync(date);   // QA loads (qa-08): fetches in the background, re-renders only on a change
  const hist=!!dashHist, SRC=hist?dashHist:jobs;
  // Same dynamics as the Dispatch Board: For Dispatch = today's WORKING SET (load_date today
  // or none). Leftover loads from previous days only appear here AFTER the dispatcher/superadmin
  // confirms the end-of-day rollover — which we prompt for here too.
  if(!hist) maybePromptRollover();
  const loadToday=d=>!d || String(d).slice(0,10)===(hist?date:manilaToday());
  // Pull online status + newly-created technicians, then re-render (live only).
  // FIX 2026-10-03: self-rerender LANG kapag may TUNAY na nagbago (ayos na ang bilang ng
  // syncTeamsFromDb) AT kitang-kita ang Dashboard — kaya hinding-hindi na ito iikot nang
  // walang hanggan sa background. Ang sig ay ina-update pa rin para tama ang paghahambing.
  if(!hist) Promise.all([loadTeamShifts().catch(()=>{}),syncTeamsFromDb().catch(()=>0),loadAgentNames().catch(()=>{})]).then(([,added])=>{ const sig=JSON.stringify(shiftByTeam)+JSON.stringify(agentNames); if(added||sig!==renderTimeline._sig){ renderTimeline._sig=sig; if($('#timelinePage')?.classList.contains('active')) renderTimeline(); } });
  // Build filter dropdowns (Load Type · District · Brgy) from the day's loads, then filter the view.
  const tlDayStr2=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:TZ});
  const inDayPool=SRC.filter(j=>{ const st=(j.status||'').toLowerCase();
    if(st==='pending'&&!j.scheduled_at) return loadToday(j.load_date);
    if(j.team){ if(hist) return true; if(j.scheduled_at&&tlDayStr2(j.scheduled_at)===date) return true; if(date!==manilaToday()) return false; if(st==='completed'||st==='cancelled') return finishedDay(j)===manilaToday(); return loadToday(j.load_date); }
    return false; });
  tlBuildFilterOptions(inDayPool);
  // NOTE: the org picker is built ONCE by loadOrgMap() after login — NOT on every render.
  // Rebuilding it here clobbered the user's selection (it snapped back to "AHBA + MSA-SLI"
  // whenever the 15s auto-refresh re-rendered the timeline mid-interaction).
  // Backlog: ALL for-dispatch loads in the day's working set, not yet placed on the timeline —
  // PRIORITIZED by how many times dispatched (most-redispatched first), then High priority, then JO id.
  const prio=p=>p==='High'?0:p==='Low'?2:1;
  const backlog=SRC.filter(j=>j.status==='pending' && !j.scheduled_at && loadToday(j.load_date) && tlPassFilter(j))
    .sort((a,b)=>(b.dispatch_count||0)-(a.dispatch_count||0)||prio(a.priority)-prio(b.priority)||String(a.id).localeCompare(String(b.id)));
  const bl=$('#tlBacklog');
  // Status-bar filter: when a non-"For Dispatch" status is selected, hide the backlog (it IS For Dispatch).
  const showBacklog = !tlStatusFilter || tlStatusFilter==='fordispatch';
  if(bl){
    bl.innerHTML=(showBacklog&&backlog.length)?backlog.map(j=>{const dc=Number(j.dispatch_count)||0;const note=(isGcConsole()&&gcNoteIds.has(j.id))?'<span title="May internal remark">📝</span>':'';const dcb=`<span class="redispatch dc${dc===0?'0':Math.min(dc,5)}" style="font-size:8px;padding:1px 5px;flex:none" title="${dc===0?'Not yet dispatched':'Dispatched '+dc+'x'}">⟳${dc}x</span>`;const sub=(j.subscriber||'(no name)').replace(/</g,'&lt;').slice(0,22);const jo=(j.job_order_no||'No J.O. #').replace(/</g,'&lt;').slice(0,18);const by=tlBy(j).replace(/</g,'&lt;').slice(0,34);return `<span class="tl-chip" draggable="true" data-tljob="${j.id}" data-qdjo="${j.id}" data-tlsearch="${tlSearchText(j)}"><div class="tl-chip-body"><b class="tl-chip-sub">${sub}</b><span class="tl-chip-jo">J.O. ${jo}</span><span class="tl-chip-by">Agent: ${by}</span></div>${note}${dcb}</span>`;}).join(''):`<span style="color:#9aa6a2;font-size:11px">${showBacklog?'No waiting unscheduled load.':'(For Dispatch hidden — '+tlStatusFilter+' selected)'}</span>`;
  }
  // Clicksoft-style status history feed
  renderTimelineHistory();
  // Daily productivity snapshot panel (only refresh when viewing today, to avoid re-fetching past days)
  if(!$('#tlProdDate')||!$('#tlProdDate').value||$('#tlProdDate').value===manilaToday()) renderProductivityHistory();
  // Collect EXACTLY the loads shown on the timeline so the status banner always matches
  // what's displayed (backlog + every team's blocks, incl. completed-today by the team).
  const shownJobs=backlog.slice();
  const hourHdr=Array.from({length:TL_HOURS}).map((_,i)=>{ const h=TL_START+i; const ap=h<12?'AM':'PM'; const h12=((h+11)%12)+1; return `<div class="tl-h">${h12} ${ap}</div>`; }).join('');
  let html=`<div class="tl-headrow"><div class="tl-team-h">Team</div><div class="tl-axis">${hourHdr}</div></div>`;
  teams.forEach(t=>{
    const s=shiftByTeam[t.code]||{};
    const dot=s.online?'#18a57b':'#b0bab7';
    // Full daily view per team — ALL statuses (Acknowledged, Travel, On-Site, Incomplete,
    // Completed, Cancelled), so the Timeline mirrors the Dispatch Board exactly and can replace it.
    const isTodayUpd=d=>d && tlDayStr(d)===manilaToday();
    const dayJobs=SRC.filter(j=>{
      if(j.team!==t.code) return false;
      // NOTE: the Load Type / District / Brgy filter applies to the For Dispatch backlog ONLY —
      // the team Gantt rows always show the full assigned set (they don't move when filtering).
      if(hist) return true;                                                     // snapshot = that day's EOD set
      const st=(j.status||'').toLowerCase();
      if(j.scheduled_at && tlDayStr(j.scheduled_at)===date) return true;        // scheduled for this day
      if(date!==manilaToday()) return false;                                    // past/future days: scheduled only
      if(st==='completed'||st==='cancelled') return finishedDay(j)===manilaToday();    // finished today
      return loadToday(j.load_date);                                            // active / incomplete working set
    }).filter(tlPassOrg);   // org scope applies to team rows too (org only — not Type/District/Brgy)
    // When a specific org is selected, hide team rows that have no matching load (clean scoped view).
    const ogActive=!!(($('#tlfOrg')||{}).value);
    if(ogActive && !dayJobs.length) return;
    shownJobs.push(...dayJobs);   // full set for the status-bar counts
    // Status-bar filter: 'fordispatch' shows no team blocks; another status shows only that bucket.
    const drawJobs = !tlStatusFilter ? dayJobs : (tlStatusFilter==='fordispatch' ? [] : dayJobs.filter(j=>tlBucket(j.status)===tlStatusFilter));
    const laid=tlLayoutTeamJobs(drawJobs,date);
    const blocks=laid.map(({j,startMin,durMin,bumped})=>{
      const hh=startMin/60; const endMin=startMin+durMin;
      let left=((hh-TL_START)/TL_HOURS)*100; let w=((durMin/60)/TL_HOURS)*100;
      if(left+w<=0||left>=100) return '';
      if(left<0){ w+=left; left=0; } if(left+w>100) w=100-left; if(w<3.2) w=3.2;
      const c=tlStatusColor(j.status);
      const win=`${tlFmtHour(startMin/60)}–${tlFmtHour(endMin/60)}`;
      const mark=bumped?'↪ ':'';
      const note=(isGcConsole()&&gcNoteIds.has(j.id))?'📝':'';
      return `<div class="tl-block${bumped?' tl-bumped':''}" draggable="true" data-tlblock="${j.id}" data-qdjo="${j.id}" data-tlsearch="${tlSearchText(j)}" style="left:${left}%;width:${w}%;background:${c.bg};color:${c.fg};border:1px solid ${c.bd}" title="${note?'📝 May internal remark · ':''}${mark}${j.id} · ${(j.subscriber||'').replace(/"/g,'&quot;')} · ${statusLabel(j.status)} · ${win} · Agent: ${tlBy(j).replace(/"/g,'&quot;')}${bumped?' (auto-moved after previous job ran long)':''}">${note}${mark}${String(j.id).replace('WO-','')}<small>${(j.subscriber||'').replace(/</g,'&lt;').slice(0,16)}</small></div>`;
    }).join('');
    // Assigned account + designated driver / technician for this team's current shift
    const acct=s.account||t.account||'';
    const drv=s.driver||'', t1=s.tech1||'', t2=s.tech2||'';
    const esc=v=>String(v).replace(/</g,'&lt;');
    const acctLine=acct?`<span class="tl-acct">${esc(acct)}</span>`:'';
    const crew=[drv?`D: ${esc(drv)}`:'',[t1,t2].filter(Boolean).map(esc).join(', ')?`T: ${[t1,t2].filter(Boolean).map(esc).join(', ')}`:''].filter(Boolean).join(' · ');
    const crewLine=crew?`<span class="tl-crew">${crew}</span>`:(acct?'':'<span class="tl-crew" style="color:#b6c0bc">— not signed in —</span>');
    const loadCount=(tlStatusFilter?drawJobs.length:dayJobs.length);
    const cntBadge=loadCount?`<span class="tl-team-cnt" title="${loadCount} load(s) for this team">${loadCount}</span>`:'';
    const qx=window.QaDisp?QaDisp.trackExtra(t.code):{html:'',height:0};   // QA loads of this team: a second band under the JO blocks
    html+=`<div class="tl-row"><div class="tl-team"><div class="tl-team-name"><span style="width:7px;height:7px;border-radius:50%;background:${dot};display:inline-block;margin-right:6px;flex:none"></span>${t.code}${cntBadge}</div>${acctLine}${crewLine}</div><div class="tl-track" data-tlteam="${t.code}"${qx.height?` style="height:${qx.height}px"`:''}>${blocks}${qx.html}</div></div>`;
  });
  const g=$('#tlGrid'); if(g){ g.innerHTML=html; injectIcons(); if(hist){ $$('#tlGrid [data-tlblock]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); openJobDetail(b.dataset.tlblock); }); } else { wireTimelineDnD(date); } if(window.QaDisp) QaDisp.wire(); }
  // Status tally banner — full day's counts (stable), clickable to filter the Gantt by status.
  renderTimelineCounts(inDayPool.filter(tlPassOrg));   // counts + Excel export follow the org scope
  // Search box: highlight matching job orders (backlog + scheduled blocks)
  const sb=$('#tlSearch'); if(sb && !sb._wired){ sb._wired=true; sb.oninput=tlApplySearch; }
  tlApplySearch();
}
// Per-hour cascade layout for one team's jobs on a day. A Job Order eats time based on
// the team's actual update (start → completion / "now" if still running). If a JO runs
// long, the queued ones after it auto-move later so they never overlap.
// Default planned duration = 1 hr 30 mins (TL_DEFMIN).
function tlMinOfDay(ts){ if(!ts) return null; const d=new Date(ts); if(isNaN(d)) return null; return d.getHours()*60+d.getMinutes(); }
function tlLayoutTeamJobs(dayJobs,date){
  const isToday=date===manilaToday();
  const now=new Date(); const nowMin=now.getHours()*60+now.getMinutes();
  const keyOf=j=> j.scheduled_at?new Date(j.scheduled_at).getTime() : (j.updatedAt?new Date(j.updatedAt).getTime():0);
  const sorted=dayJobs.slice().sort((a,b)=>keyOf(a)-keyOf(b));
  const out=[]; let prevEnd=null;
  sorted.forEach(j=>{
    const planned=tlMinOfDay(j.scheduled_at);
    const stx=(j.status||'').toLowerCase();
    // Anchor: scheduled time if set; else finished loads sit at their update/completion time;
    // active loads with no preferred time start near "now" then queue up.
    let anchor=planned;
    if(anchor==null && (stx==='completed'||stx==='cancelled'||stx==='negative')){
      anchor=tlMinOfDay(j.completed_at); if(anchor==null && tlDayStr(j.updatedAt)===date) anchor=tlMinOfDay(j.updatedAt);
    }
    let startMin=anchor!=null?anchor:(isToday?Math.min(Math.max(nowMin,TL_START*60),(TL_END-1)*60):TL_START*60);
    let bumped=false;
    if(prevEnd!=null && startMin<prevEnd){ startMin=prevEnd; bumped=true; } // cascade after previous
    const st=(j.status||'').toLowerCase();
    // Work duration = the planned/estimated time per Job Order (default 1h30m). Kept UNIFORM and
    // capped so blocks stay clean and the per-team count is easy to read (no day-spanning bars).
    let dur=Number(j.est_minutes)||TL_DEFMIN;
    // For a COMPLETED load with a recorded completion time, use the real work time IF reasonable.
    if(st==='completed' && j.completed_at){
      const cm=tlMinOfDay(j.completed_at);
      if(cm!=null && cm>startMin) dur=cm-startMin;
    }
    dur=Math.max(30, Math.min(dur, 180));                    // 30 min floor · 3 h cap → clean layout
    out.push({j,startMin,durMin:dur,bumped});
    prevEnd=startMin+dur;
  });
  return out;
}
// Status tally banner — counts every load into the 7 dispatch buckets, colour-coded.
function tlBucket(s){
  s=(s||'').toLowerCase();
  if(s==='pending'||s==='unassigned'||s==='') return 'fordispatch';
  if(s==='assigned'||s==='acknowledged') return 'acknowledged';
  if(s==='en-route'||s==='travel') return 'travel';
  if(s==='on-site'||s==='in-progress') return 'onsite';
  if(s==='negative'||s==='incomplete') return 'incomplete';
  if(s==='completed') return 'completed';
  if(s==='offline'||s==='cancelled') return 'cancelled';
  return 'fordispatch';
}
function renderTimelineCounts(list){
  const el=$('#tlCounts'); if(!el) return;
  const defs=[
    ['fordispatch','For Dispatch','#fff','#56655f','#d4dcd5'],
    ['acknowledged','Acknowledged','#eaf1ff','#3473d8','#cfe0ff'],
    ['travel','Travel','#f0ebff','#7959c7','#ddd2f7'],
    ['onsite','On-site','#fff4cf','#9a7b12','#f0e2a6'],
    ['incomplete','Incomplete','#fdecea','#c2503a','#f6cfc8'],
    ['completed','Completed','#e7f7ef','#11825f','#c4ecd9'],
    ['cancelled','Cancelled','#f2f2f2','#87928f','#dcdfdd']
  ];
  // Count EXACTLY the loads currently shown on the timeline (passed in), de-duped by id —
  // so the banner always matches the teams' actual statuses (incl. completed-today).
  const todayLoads=[...new Map((list||[]).map(j=>[j.id,j])).values()];
  tlCountLoads=todayLoads;   // stored for the Excel export button (respects the active org/type/district filters)
  const cnt={}; defs.forEach(d=>cnt[d[0]]=0);
  todayLoads.forEach(j=>{ cnt[tlBucket(j.status)]++; });
  const total=todayLoads.length;
  el.innerHTML=defs.map(([k,label,bg,fg,bd])=>
    `<span class="tl-count${tlStatusFilter===k?' tl-count-on':''}" data-tlstatus="${k}" style="background:${bg};color:${fg};border:1px solid ${bd};cursor:pointer"><b>${cnt[k]}</b>${label}</span>`
  ).join('')+`<span class="tl-count tl-count-total${tlStatusFilter===''?' tl-count-on':''}" data-tlstatus="" style="cursor:pointer"><b>${total}</b>Total</span>`;
  $$('#tlCounts [data-tlstatus]').forEach(c=>c.onclick=()=>setTlStatusFilter(c.dataset.tlstatus));
}
// Export the loads reflected in the status counts (all statuses, respecting org/type/district filters) to Excel.
let tlCountLoads=[];
async function exportDispatchXlsx(){
  const rows=tlCountLoads||[];
  if(!rows.length){ showToast('No loads to export'); return; }
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  const stLabel={fordispatch:'For Dispatch',acknowledged:'Acknowledged',travel:'Travel',onsite:'On-site',incomplete:'Incomplete',completed:'Completed',cancelled:'Cancelled'};
  const orgName=id=>{ const o=orgById[id]; return o?(o.code==='AHBA'?'AHBA (GC)':o.code):''; };
  const out=rows.map(j=>({
    'JO NUMBER': j.job_order_no||'',
    'SUBSCRIBER': j.subscriber||'',
    'STATUS': stLabel[tlBucket(j.status)]||j.status||'',
    'TECH REMARKS': j.negative_remark||'',
    'TEAM': j.team||'',
    'AGENT': tlBy(j)||'',
    'ORG': orgName(j.org_id),
    'DISTRICT': j.district?('District '+j.district):'',
    'BARANGAY': j.brgy||'',
    'PRIORITY': j.priority||'',
    'PLAN': j.plan||'',
    'ADDRESS': j.address||j.area||'',
    'AMOUNT TO COLLECT': (j.amount_to_collect!=null?j.amount_to_collect:''),
    'JO DATE': j.load_date||'',
    'WO ID': j.id
  }));
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(out), 'Dispatch');
  const date=($('#tlDate')&&$('#tlDate').value)||manilaToday();
  XLSX.writeFile(wb, `AHBA_dispatch_${date}.xlsx`);
  showToast(`Exported ${out.length} load(s) to Excel`);
}
// This feed is the ONLY place that shows history for many jobs at once. The live
// dashboard payload no longer carries history (it was ~half of it), so we pull just
// today's loads and cache per updated_at — a refresh re-fetches only rows that changed.
let tlHistCache={};
async function tlFillHistory(loads){
  const need=loads.filter(j=>{ const c=tlHistCache[j.id]; return !c || c.upd!==(j.updatedAt||''); });
  if(!need.length) return false;
  const ids=need.slice(0,300).map(j=>'"'+String(j.id).replace(/"/g,'')+'"').join(',');
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id,history,updated_at&id=in.(${encodeURIComponent(ids)})`,
      {headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) return false;
    (await r.json()).forEach(row=>{ tlHistCache[row.id]={upd:row.updated_at||'',history:row.history||''}; });
    return true;
  }catch(e){ return false; }
}
// Clicksoft-style monitoring: a feed of today's loads with their full status progression.
function renderTimelineHistory(){
  const el=$('#tlHistory'); if(!el) return;
  const today=manilaToday();
  const encToday=j=>{ const t=j.created_at?new Date(j.created_at).toLocaleDateString('en-CA',{timeZone:TZ}):''; return t===today; };
  const loads=jobs.filter(encToday)
    .sort((a,b)=>new Date(b.updatedAt||b.created_at||0)-new Date(a.updatedAt||a.created_at||0));
  if(!loads.length){ el.innerHTML='<div class="empty-row">No loads encoded today yet.</div>'; return; }
  // Re-render once the fetched history lands; the cache check then short-circuits, so
  // this settles after exactly one extra pass and never loops.
  tlFillHistory(loads).then(changed=>{ if(changed) renderTimelineHistory(); });
  el.innerHTML=loads.map(j=>{
    const cls=(j.status||'pending'); const lbl=statusLabel(j.status||'pending');
    const hist=(tlHistCache[j.id]&&tlHistCache[j.id].history)||j.history||'';
    const lines=hist.split('\n').map(s=>s.trim()).filter(Boolean);
    const log=lines.length?lines.map(l=>{ const m=l.match(/^\[(.+?)\]\s*(.*)$/);
      return m?`<div class="tl-hist-line"><span class="tl-hist-time">${m[1].replace(/</g,'&lt;')}</span><span>${m[2].replace(/</g,'&lt;')}</span></div>`
              :`<div class="tl-hist-line"><span class="tl-hist-time"></span><span>${l.replace(/</g,'&lt;')}</span></div>`;
    }).join(''):'<div class="tl-hist-line"><span class="tl-hist-time"></span><span style="color:#9aa6a2">No status updates yet.</span></div>';
    const jo=(j.job_order_no||'—').replace(/</g,'&lt;'); const sub=(j.subscriber||'(no name)').replace(/</g,'&lt;');
    const dc=Number(j.dispatch_count)||0;
    return `<div class="tl-hist-item" data-tlhist="${j.id}" data-tlsearch="${tlSearchText(j)}">`
      +`<div class="tl-hist-head"><b>${sub}</b><span class="tl-hist-jo">J.O. ${jo}</span><span class="status ${cls}">${lbl}</span>${j.team?`<span class="tl-hist-team">${j.team.replace(/</g,'&lt;')}</span>`:''}${dc>0?`<span class="redispatch dc${Math.min(dc,5)}" style="font-size:8px;padding:1px 5px">⟳${dc}</span>`:''}</div>`
      +`<div class="tl-chip-by" style="margin:3px 0 0">Agent: ${tlBy(j).replace(/</g,'&lt;')}</div>`
      +`<div class="tl-hist-log">${log}</div></div>`;
  }).join('');
  $$('#tlHistory [data-tlhist]').forEach(it=>it.onclick=()=>openJobDetail(it.dataset.tlhist));
  const tg=$('#tlHistToggle'); if(tg&&!tg._wired){ tg._wired=true; tg.onclick=()=>{ const h=$('#tlHistory'); const hidden=h.style.display==='none'; h.style.display=hidden?'':'none'; tg.textContent=hidden?'Hide':'Show'; }; }
}
// ---------- Daily productivity snapshots (capture today, backtrack past days) ----------
function buildDailyMetrics(dateArg){
  const today=dateArg||manilaToday();
  const enc=j=> j.created_at?new Date(j.created_at).toLocaleDateString('en-CA',{timeZone:TZ}):'';
  const loadToday=d=>!d||String(d).slice(0,10)===today;
  const isTodayUpd=d=>d&&new Date(d).toLocaleDateString('en-CA',{timeZone:TZ})===today;
  const set=jobs.filter(j=>{ const st=(j.status||'').toLowerCase();
    if(st==='completed'||st==='cancelled') return finishedDay(j)===today;
    if(st==='negative') return loadToday(j.load_date)||finishedDay(j)===today;
    return loadToday(j.load_date); });
  const counts={fordispatch:0,acknowledged:0,travel:0,onsite:0,incomplete:0,completed:0,cancelled:0};
  set.forEach(j=>{ counts[tlBucket(j.status)]++; });
  const turnins=[...new Set(jobs.filter(j=>enc(j)===today).map(j=>j.id))].length;
  const tm={};
  set.forEach(j=>{ if(!j.team) return; const t=tm[j.team]=tm[j.team]||{code:j.team,total:0,completed:0,incomplete:0}; t.total++; const b=tlBucket(j.status); if(b==='completed')t.completed++; if(b==='incomplete')t.incomplete++; });
  const teamsArr=Object.values(tm).sort((a,b)=>b.completed-a.completed||a.code.localeCompare(b.code));
  // Store FULL job objects (minus heavy history) so the End-of-Day state can re-render BOTH
  // the Teams timeline and the Dispatch Board for any past date.
  const list=set.map(j=>{ const c=Object.assign({},j); delete c.history; return c; });
  return {counts,turnins,teams:teamsArr,jobs:list};
}
let _lastSnap=0;
function maybeCaptureSnapshot(){ if(!window.dashUser) return; const now=Date.now(); if(now-_lastSnap<180000) return; _lastSnap=now; captureDailySnapshot(); }
async function captureDailySnapshot(){
  if(!window.dashUser) return;
  try{
    const body={work_date:manilaToday(),captured_at:new Date().toISOString(),data:buildDailyMetrics()};
    await fetch(`${SUPA_URL}/rest/v1/daily_snapshots?on_conflict=work_date`,{method:'POST',headers:{...DH(),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(body)});
  }catch(e){}
}
// Best-effort BACKFILL of past daily snapshots from current jobs (for days not captured live,
// e.g. before this feature was deployed). Reconstructed from current statuses — terminal loads
// (Completed/Cancelled) are accurate; loads changed since are approximate. Flagged reconstructed.
async function backfillSnapshots(fromDate){
  if(!window.dashUser || !jobs.length) return;
  const today=manilaToday();
  let have=new Set();
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/daily_snapshots?select=work_date`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); if(r.ok)(await r.json()).forEach(x=>have.add(String(x.work_date).slice(0,10))); }catch(e){}
  const dts=[]; let d=new Date(fromDate+'T00:00:00+08:00'); const end=new Date(today+'T00:00:00+08:00');
  while(d<end){ dts.push(d.toLocaleDateString('en-CA',{timeZone:TZ})); d.setDate(d.getDate()+1); }
  for(const ds of dts){
    if(have.has(ds)) continue;
    const data=buildDailyMetrics(ds); if(!data.jobs.length) continue;
    data.reconstructed=true;
    try{ await fetch(`${SUPA_URL}/rest/v1/daily_snapshots?on_conflict=work_date`,{method:'POST',headers:{...DH(),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({work_date:ds,captured_at:new Date().toISOString(),data})}); }catch(e){}
  }
}
async function renderProductivityHistory(){
  const panel=$('#tlProd'); if(!panel) return;
  const dEl=$('#tlProdDate'); if(dEl&&!dEl.value){ dEl.value=manilaToday(); }
  if(dEl&&!dEl._wired){ dEl._wired=true; dEl.onchange=renderProductivityHistory; }
  const date=dEl?dEl.value:manilaToday();
  panel.innerHTML='<div class="empty-row">Loading…</div>';
  let snap=null, live=(date===manilaToday());
  if(live){ snap={captured_at:new Date().toISOString(),data:buildDailyMetrics()}; maybeCaptureSnapshot(); }   // FIX 2026-10-03: dumaan sa 3-min throttle — dati ay direktang POST sa BAWAT timeline render (503 storms)
  else { try{ const r=await fetch(`${SUPA_URL}/rest/v1/daily_snapshots?work_date=eq.${date}&select=*`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); const rows=r.ok?await r.json():[]; snap=rows[0]||null; }catch(e){} }
  if(!snap){ panel.innerHTML=`<div class="empty-row">No saved productivity for ${date}. (Saving starts from this day onward.)</div>`; return; }
  const d=snap.data||{};
  // Owner 2026-10-13: ang Daily Productivity ay sumusunod na sa Dashboard ORG filter
  // (hal. AHBA) para TUGMA sa timeline/board counts — dati, company-wide na raw totals
  // ito kaya hindi nagta-tally sa filtered na board. Kapag may org na pili at may stored
  // job list ang snapshot, muling binibilang mula sa mismong jobs ng snapshot.
  let c=d.counts||{}, turnins=d.turnins||0, teamsArr=d.teams||[], scopeNote='';
  const _og=($('#tlfOrg')&&$('#tlfOrg').value)||'';
  if(_og && Array.isArray(d.jobs)){
    const scoped=d.jobs.filter(tlPassOrg);
    c={fordispatch:0,acknowledged:0,travel:0,onsite:0,incomplete:0,completed:0,cancelled:0};
    scoped.forEach(j=>{ c[tlBucket(j.status)]++; });
    const _enc=j=> j.created_at?new Date(j.created_at).toLocaleDateString('en-CA',{timeZone:TZ}):'';
    turnins=[...new Set(scoped.filter(j=>_enc(j)===date).map(j=>j.id))].length;
    const tm={};
    scoped.forEach(j=>{ if(!j.team) return; const t=tm[j.team]=tm[j.team]||{code:j.team,total:0,completed:0,incomplete:0}; t.total++; const b=tlBucket(j.status); if(b==='completed')t.completed++; if(b==='incomplete')t.incomplete++; });
    teamsArr=Object.values(tm).sort((a,b)=>b.completed-a.completed||a.code.localeCompare(b.code));
    const _ogSel=$('#tlfOrg'); scopeNote=' · filtered: '+(((_ogSel&&_ogSel.selectedOptions&&_ogSel.selectedOptions[0])||{}).textContent||'selected org');
  } else if(_og){
    scopeNote=' · ⚠ this older snapshot has no per-org detail — showing company-wide totals';
  }
  // Mas malinaw na labels (owner 2026-10-13): ang Turn-Ins ay ENCODED sa araw na iyon
  // (hindi board total), at ang For Dispatch ay ang BUONG backlog sa araw na iyon
  // (kasama ang naipon mula sa mga naunang araw) — hindi lang ang araw na iyon.
  const defs=[['Total Turn-Ins (encoded this day)',turnins||0,'#102925','#fff'],['For Dispatch (total backlog that day)',c.fordispatch||0,'#fff','#56655f'],['Acknowledged',c.acknowledged||0,'#eaf1ff','#3473d8'],['Travel',c.travel||0,'#f0ebff','#7959c7'],['On-site',c.onsite||0,'#fff4cf','#9a7b12'],['Incomplete',c.incomplete||0,'#fdecea','#c2503a'],['Completed',c.completed||0,'#e7f7ef','#11825f'],['Cancelled',c.cancelled||0,'#f2f2f2','#87928f']];
  const chips=defs.map(([l,n,bg,fg])=>`<span class="tl-count" style="background:${bg};color:${fg};border:1px solid rgba(0,0,0,.08)"><b>${n}</b>${l}</span>`).join('');
  const teamRows=(teamsArr||[]).map(t=>`<tr><td><strong>${(t.code||'').replace(/</g,'&lt;')}</strong></td><td>${t.total||0}</td><td style="color:#11825f;font-weight:700">${t.completed||0}</td><td style="color:#c2503a;font-weight:700">${t.incomplete||0}</td></tr>`).join('')||'<tr><td colspan="4" class="empty-cell">No team activity recorded.</td></tr>';
  panel.innerHTML=`<div class="tl-counts" style="border:0;background:transparent;padding:0 0 10px">${chips}</div>`
    +`<div style="font-size:9px;color:#9aa6a2;margin:0 0 8px">${live?'Live (today, auto-saving)':'Saved snapshot'} · captured ${snap.captured_at?fmtWhen(snap.captured_at):'—'}${scopeNote}</div>`
    +`<div class="table-wrap"><table><thead><tr><th>Team</th><th>Total loads</th><th>Completed</th><th>Incomplete</th></tr></thead><tbody>${teamRows}</tbody></table></div>`;
  injectIcons();
}
// Build a lowercase searchable string per job (JO #, subscriber, team, area, address, JO number)
function tlSearchText(j){
  return [j.id,j.subscriber,j.team,j.area,j.city,j.address,j.job_order_no,j.primary_no,j.created_by,j.source_of_sales,j.referral_name]
    .filter(Boolean).join(' ').toLowerCase().replace(/"/g,'&quot;');
}
// "By:" = the Sales Agent (account · agent name), same as the Validation page. (No source of sales.)
function tlBy(j){ return agentLabel(j.created_by)||'—'; }
// Highlight matches and dim the rest; clears when the box is empty
function tlApplySearch(){
  const sb=$('#tlSearch'); const q=(sb?sb.value:'').trim().toLowerCase();
  const all=$$('#tlBacklog [data-tlsearch], #tlGrid [data-tlsearch], #tlHistory [data-tlsearch]');
  let firstHit=null;
  all.forEach(el=>{
    el.classList.remove('tl-hit','tl-dim');
    if(!q) return;
    const hit=(el.dataset.tlsearch||'').includes(q);
    el.classList.add(hit?'tl-hit':'tl-dim');
    if(hit&&!firstHit) firstHit=el;
  });
  if(q&&firstHit){ try{ firstHit.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'}); }catch(_){} }
  tlSearchOtherDays(q,!!firstHit);
}
// ---- Cross-date JO search --------------------------------------------------
// The Dashboard only renders the selected day, so the search box also scans the
// FULL jobs list; matches that live on a different working day are offered in a
// dropdown — click one to jump the Dashboard to that date and open the JO.
function tlJobDay(j){
  const day=d=>{ try{ return new Date(d).toLocaleDateString('en-CA',{timeZone:TZ}); }catch(_){ return ''; } };
  if(j.scheduled_at) return day(j.scheduled_at);
  if(j.load_date) return String(j.load_date).slice(0,10);
  if(j.updatedAt) return day(j.updatedAt);
  if(j.created_at) return day(j.created_at);
  return '';
}
function tlSearchOtherDays(q,hasLocalHit){
  const sb=$('#tlSearch'); if(!sb) return;
  const box=sb.closest('.search-box')||sb.parentElement;
  let drop=box.querySelector('.tl-search-drop');
  if(!q||q.length<2){ if(drop) drop.remove(); return; }
  // Close when clicking anywhere outside the search box (wired once).
  if(!tlSearchOtherDays._wired){ tlSearchOtherDays._wired=true;
    document.addEventListener('click',e=>{ if(!e.target.closest('.search-box')) $$('.tl-search-drop').forEach(d=>d.remove()); });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') $$('.tl-search-drop').forEach(d=>d.remove()); });
  }
  const sel=($('#tlDate')&&$('#tlDate').value)||manilaToday();
  const hits=jobs.filter(j=>tlSearchText(j).includes(q)&&tlJobDay(j)!==sel)
    .sort((a,b)=>tlJobDay(b).localeCompare(tlJobDay(a)));           // nearest day first
  if(!hits.length){ if(drop) drop.remove();
    if(!hasLocalHit){ if(!drop){ drop=document.createElement('div'); drop.className='tl-search-drop'; box.appendChild(drop); }
      drop.innerHTML='<div class="tl-sd-empty">No match on this or any other day.</div>'; }
    return; }
  if(!drop){ drop=document.createElement('div'); drop.className='tl-search-drop'; box.appendChild(drop); }
  const esc=v=>String(v==null?'':v).replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const fmtD=d=>{ try{ return new Date(d+'T00:00:00').toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}); }catch(_){ return d; } };
  drop.innerHTML=`<div class="tl-sd-head">${hits.length>8?'8 of '+hits.length:hits.length} found on other days · click to view</div>`
    +hits.slice(0,8).map(j=>{ const d=tlJobDay(j);
      return `<button type="button" class="tl-sd-item" data-sdjob="${esc(j.id)}" data-sdday="${esc(d)}">`
        +`<b>${esc((j.subscriber||'(no name)').slice(0,28))}</b>`
        +`<span>J.O. ${esc(j.job_order_no||'—')} · ${esc(statusLabel(j.status||'pending'))}${j.team?' · '+esc(j.team):''}</span>`
        +`<small>📅 ${esc(fmtD(d))}</small></button>`; }).join('');
  drop.querySelectorAll('[data-sdjob]').forEach(b=>{
    b.onclick=async()=>{
      const id=b.dataset.sdjob, day=b.dataset.sdday;
      const dEl=$('#tlDate'); if(dEl&&day&&dEl.value!==day){ dEl.value=day; try{ await onDashDateChange(); }catch(_){} }
      const d2=box.querySelector('.tl-search-drop'); if(d2) d2.remove();
      openJobDetail(id);
    };
  });
}
// Return a scheduled load to For Dispatch (unassign) — mirrors the Dispatch Board's
// ↩ For Dispatch bounce. Negative/incomplete loads come back as 1st Load priority.
function tlReturnToDispatch(jobId){
  const j=jobs.find(x=>x.id===jobId); if(!j) return;
  if(blockRejectedToDispatch(j)) return;
  if(j.status==='pending' && !j.scheduled_at) return;      // already in For Dispatch
  const wasNeg=j.status==='negative';
  j.status='pending'; j.team=null; j.scheduled_at=null; j.load_date=manilaToday(); if(wasNeg) j.priority='1st Load';
  histLog(j.id, wasNeg?'Returned → For Dispatch (1st Load)':'Returned → For Dispatch');
  save();
  if(window.AHBASyncFields){ const _f={status:'pending',team:null,scheduled_at:null,load_date:j.load_date}; if(wasNeg)_f.priority='1st Load'; AHBASyncFields(j,_f); }   // 4B-1
  else if(window.AHBASync) window.AHBASync(j);
  renderTimeline(); renderJobs();
  showToast(`${jobId} → For Dispatch${wasNeg?' (1st Load)':''}`);
}
let tlDragId=null;
function wireTimelineDnD(date){
  $$('#tlBacklog [data-tljob]').forEach(c=>{ c.ondragstart=e=>{ tlDragId=c.dataset.tljob; try{e.dataTransfer.setData('text/plain',tlDragId);}catch(_){} }; c.onclick=()=>openJobDetail(c.dataset.tljob); c.title='Drag to a team to schedule · click for full details'; });
  $$('#tlGrid [data-tlblock]').forEach(b=>{
    b.ondragstart=e=>{ tlDragId=b.dataset.tlblock; e.stopPropagation(); try{e.dataTransfer.setData('text/plain',tlDragId);}catch(_){} };
    b.onclick=e=>{ e.stopPropagation(); openJobDetail(b.dataset.tlblock); };
  });
  $$('#tlGrid .tl-track').forEach(tr=>{
    tr.ondragover=e=>{ e.preventDefault(); tr.classList.add('tl-over'); };
    tr.ondragleave=()=>tr.classList.remove('tl-over');
    tr.ondrop=e=>{ e.preventDefault(); tr.classList.remove('tl-over'); const team=tr.dataset.tlteam; const r=tr.getBoundingClientRect(); const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); let hour=TL_START+x*TL_HOURS; hour=Math.round(hour*2)/2; const id=tlDragId||(e.dataTransfer&&e.dataTransfer.getData('text/plain')); tlDragId=null; if(id) tlPickTime(id,team,date,hour); };
  });
  // Drag a scheduled block back onto the For Dispatch area to UNASSIGN (↩ return to dispatch),
  // same as dragging a card to the For Dispatch column on the Dispatch Board.
  const bl=$('#tlBacklog');
  if(bl){
    bl.ondragover=e=>{ e.preventDefault(); bl.classList.add('tl-over'); };
    bl.ondragleave=()=>bl.classList.remove('tl-over');
    bl.ondrop=e=>{ e.preventDefault(); bl.classList.remove('tl-over'); const id=tlDragId||(e.dataTransfer&&e.dataTransfer.getData('text/plain')); tlDragId=null; if(id) tlReturnToDispatch(id); };
  }
}
// Let the dispatcher choose the PREFERRED arrival time (+ duration) when dropping a load
// onto a technician, instead of snapping to wherever the mouse landed.
function tlPickTime(jobId, team, date, defHour){
  const j=jobs.find(x=>x.id===jobId); if(!j) return;
  let m=document.getElementById('tlTimeModal');
  if(!m){
    m=document.createElement('dialog'); m.id='tlTimeModal'; m.className='modal small-modal';
    m.innerHTML='<div class="modal-head"><div><h2>Set preferred schedule</h2><p id="tlTimeSub"></p></div><button class="icon-btn" data-x>✕</button></div>'
      +'<div class="form-grid"><label class="field full"><span>Preferred time (technician arrival)</span><input type="time" id="tlTimeInput" step="900" min="08:00" max="21:00"></label>'
      +'<label class="field full"><span>Estimated duration</span><select id="tlTimeDur"><option value="30">30 minutes</option><option value="60">1 hour</option><option value="90" selected>1.5 hours</option><option value="120">2 hours</option><option value="180">3 hours</option><option value="240">4 hours</option></select></label></div>'
      +'<div class="modal-actions"><button class="secondary-btn" data-x>Cancel</button><button class="primary-btn" id="tlTimeOk">Schedule</button></div>';
    document.body.appendChild(m);
    m.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>closeModals());
  }
  const hh=Math.max(TL_START,Math.min(TL_END-0.5,defHour||TL_START));
  const H=Math.floor(hh), M=Math.round((hh-H)*60/15)*15;
  m.querySelector('#tlTimeInput').value=String(H).padStart(2,'0')+':'+String(M%60).padStart(2,'0');
  m.querySelector('#tlTimeDur').value=String(j.est_minutes||TL_DEFMIN);
  m.querySelector('#tlTimeSub').textContent=jobId+' · '+(j.subscriber||'').slice(0,28)+' → '+team;
  m.querySelector('#tlTimeOk').onclick=()=>{
    const v=m.querySelector('#tlTimeInput').value; if(!v){ showToast('Select a time'); return; }
    const p=v.split(':').map(Number); const hour=p[0]+(p[1]||0)/60;
    const est=parseInt(m.querySelector('#tlTimeDur').value,10)||60;
    closeModals(); tlSchedule(jobId,team,date,hour,est);
  };
  openModal(m);
}
async function tlSchedule(jobId, team, date, hour, est){
  const j=jobs.find(x=>x.id===jobId); if(!j) return;
  if(blockRejectedToDispatch(j)) return;
  const hh=Math.floor(hour), mm=Math.round((hour-hh)*60);
  const iso=new Date(`${date}T${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:00+08:00`).toISOString();
  // 4B-1: owned fields lang + precondition sa pending→assigned; ang history/push/toast ay
  // pagkatapos LANG ng kumpirmadong save (walang pekeng tagumpay sa conflict/failure).
  const wasPending=j.status==='pending';
  let _tf={}, _after=null;
  if(j.team!==team){
    // Assigning to a (new) team needs a unique J.O. Number, same rule as the dispatch board.
    let jo=j.job_order_no; const _joNew=!jo;
    if(!jo){ jo=normJO(prompt(`J.O. Number for ${jobId} (required to dispatch):`,'')||''); if(!jo){ showToast('JO Number required to assign'); return; } if(await joTaken(jo,jobId)){ showToast('JO Number already used by another job order'); return; } j.job_order_no=jo; }   // JO-NORM
    // Ang tinitingnang araw sa Timeline ang nagiging load date (dati'y pilit na today,
    // kahit sa ibang araw ka nag-i-schedule — advance dispatch na ngayon).
    const _adv=date>manilaToday();
    j.team=team; if(wasPending) j.status='assigned'; j.load_date=date; j.dispatch_count=(j.dispatch_count||0)+1;
    _tf={team:team, load_date:date, dispatch_count:j.dispatch_count};
    if(wasPending)_tf.status='assigned'; if(_joNew)_tf.job_order_no=jo;
    _after=()=>{
      histLog(j.id,`Scheduled to ${team}${_adv?' for '+date:''} @ ${tlFmtHour(hour)} (#${j.dispatch_count})`);
      pushNotify&&pushNotify({team,title:_adv?('📅 New load for '+date):'New load assigned',body:(j.subscriber||jobId)});
      if(j.created_by) pushNotify({team:j.created_by,title:'🚚 JO dispatched',body:(j.subscriber||jobId)+' → '+team+(_adv?' · for '+date:'')+' @ '+tlFmtHour(hour)});
    };
  } else {
    _after=()=>{
      histLog(j.id,`Rescheduled @ ${tlFmtHour(hour)}`);
      // Sabihan ang technician team na lumipat ang oras ng load nila.
      pushNotify&&pushNotify({team,title:'🕐 Load rescheduled',body:(j.subscriber||jobId)+' @ '+tlFmtHour(hour)});
    };
  }
  j.scheduled_at=iso; j.est_minutes=est||j.est_minutes||TL_DEFMIN;
  _tf.scheduled_at=iso; _tf.est_minutes=j.est_minutes;
  save();
  if(window.AHBASyncFields){
    const _res=await AHBASyncFields(j,_tf,(j.team===team&&wasPending&&_tf.status==='assigned')?{ifStatus:'pending'}:undefined);
    if(_res&&_res.ok){ _after(); showToast(`${jobId} → ${team} @ ${tlFmtHour(hour)}`); }
    // conflict/failure: ang helper na ang nag-toast + refreshNow (maitatama ang lokal na kopya)
  } else { if(window.AHBASync) window.AHBASync(j); _after(); showToast(`${jobId} → ${team} @ ${tlFmtHour(hour)}`); }
  renderTimeline(); renderJobs();
}
// Merge technician accounts from the DB into the team list so NEWLY-created technicians
// (made in Access Control) appear everywhere: dispatch assign, Field Teams, dropdowns, monitoring.
async function syncTeamsFromDb(){
  // Auth guard (owner 2026-10-03): see loadTeamShifts — same startup race, same skip.
  if(!window.__ahbaTok){ console.info('[AHBA auth] teams fetch skipped at '+Math.round(performance.now())+'ms — auth not ready yet'); return 0; }
  let rows=[]; try{ rows=await fetchTechnicians(); }catch(e){}
  if(!rows||!rows.length) return 0;
  const byCode=new Map(teams.map(t=>[String(t.code).toUpperCase(),t]));
  let changed=0;
  rows.forEach(r=>{
    if((r.role||'technician')!=='technician') return;      // field technicians only (Sales/Security excluded here)
    const code=String(r.username||'').toUpperCase(); if(!code) return;
    const loc={loc_city:r.loc_city||'',loc_district:r.loc_district||'',loc_team:r.loc_team||'',loc_unit:r.loc_unit||''};
    const existing=byCode.get(code);
    if(existing){
      // FIX 2026-10-03 (infinite Dashboard loop): dati ay changed++ sa BAWAT merge kahit
      // walang tunay na pagbabago → laging ~47 ang balik → walang-hanggang self-rerender
      // ng renderTimeline. Ngayon ay bumibilang LANG kapag may aktwal na nagbago.
      let ch=false;
      for(const k in loc){ if((existing[k]||'')!==loc[k]){ existing[k]=loc[k]; ch=true; } }
      if(r.area && existing.area!==r.area){ existing.area=r.area; ch=true; }
      if(ch) changed++;
      return;
    }
    const i=teams.length;
    const nt={id:i+1,name:code,code,short:((code.replace(/[^0-9]/g,'').slice(-3))||String(i+1)).padStart(3,'0'),
      status:'offline',area:r.area||'',jobs:0,completed:0,rating:'—',
      x:8+((i*37)%84),y:12+((i*29)%72),color:colors[i%colors.length],members:2};
    Object.assign(nt,loc);
    teams.push(nt); byCode.set(code,nt); changed++;
  });
  if(changed) buildTeamDropdowns();
  return changed;
}
function buildTeamDropdowns(){
  if($('#expenseTeam')) $('#expenseTeam').innerHTML=teams.map(t=>`<option>${t.name}</option>`).join('');
  if($('#orderTeam')) $('#orderTeam').innerHTML='<option value="">— Unassigned —</option>'+teams.map(t=>`<option>${t.name}</option>`).join('');
}
async function openAssign(jobId){
  const job=jobs.find(j=>j.id===jobId); if(!job){showToast('Job no longer available');return;} $('#assignJobLabel').textContent=`${job.id} · ${job.subscriber} · ${job.area}`;$('#assignModal').dataset.job=jobId;
  const joEl=$('#assignJONum'); if(joEl){ joEl.value=job.job_order_no||''; joEl.readOnly=!!job.job_order_no; joEl.style.background=job.job_order_no?'#f1f3f1':''; if($('#joLock'))$('#joLock').textContent=job.job_order_no?'(locked)':''; }
  const remEl=$('#assignRemarks'); if(remEl) remEl.value=job.dispatched_remarks||'';
  // Advance dispatch: default today, bawal ang nakaraan; kung may future load_date na, panatilihin
  const ldEl=$('#assignLoadDate'); if(ldEl){ ldEl.min=manilaToday(); ldEl.value=(job.load_date&&String(job.load_date).slice(0,10)>manilaToday())?String(job.load_date).slice(0,10):manilaToday(); }
  openModal($('#assignModal'));
  $('#assignmentList').innerHTML='<div class="empty-row">Loading online teams…</div>';
  await Promise.all([fetchTechLocations(), loadTeamShifts(), syncTeamsFromDb()]);
  const dest=areaCoord(job.area);
  const enrich=t=>{ const loc=techIndex[t.code]; let dist=null; if(loc&&loc.lat!=null&&loc.lng!=null&&dest)dist=haversineKm(loc.lat,loc.lng,dest[0],dest[1]); const s=shiftByTeam[t.code]||{}; return {t,loc,dist,online:!!s.online,shift:s}; };
  const all=teams.map(enrich);
  const online=all.filter(e=>e.online).sort((a,b)=>(a.dist==null?1e9:a.dist)-(b.dist==null?1e9:b.dist));
  const offline=all.filter(e=>!e.online);
  const item=(e,best)=>{ const t=e.t,s=e.shift; const crew=[s.driver,s.tech1,s.tech2].filter(Boolean).join(', '); const acct=s.account?` · ${s.account}`:''; const distTxt=e.dist!=null?`${e.dist.toFixed(1)} km away`:(e.loc&&e.loc.area?e.loc.area:'no GPS'); const sub=e.online?`Online${acct}${crew?' · '+crew:''} · ${distTxt}`:`Offline · last seen ${e.loc&&e.loc.location_at?fmtWhen(e.loc.location_at):'—'}`; return `<div class="assignment-item ${best?'recommended':''}"><span class="team-avatar" style="background:${e.online?'#18a57b':t.color}">${t.short}</span><div><strong>${t.name}${best?'<span class="recommend">NEAREST</span>':e.online?'<span class="recommend">ONLINE</span>':''}</strong><p>${sub}</p></div><button class="assign-btn" data-team="${t.code}">Assign</button></div>`; };
  let html='';
  if(online.length){ html+=`<div class="form-sec" style="margin:4px 0 6px">Online now · ${online.length} team(s)</div>`+online.map((e,i)=>item(e,i===0&&e.dist!=null)).join(''); }
  else { html+='<div class="empty-row">No online (timed-in) team right now. You can still assign from the list below.</div>'; }
  if(offline.length){ html+=`<div class="form-sec" style="margin:14px 0 6px;color:#8a9894">Offline / not signed in</div>`+offline.map(e=>item(e,false)).join(''); }
  $('#assignmentList').innerHTML=html;
  $$('#assignmentList [data-team]').forEach(b=>b.onclick=()=>assignTeam(jobId,b.dataset.team));
}
// JO-NORM (owner 2026-10-06): IISANG canonical na anyo ng bawat J.O. Number sa buong
// FieldOps — trim + UPPERCASE (" r123 " → "R123"). Ginagamit ito PAREHO sa availability
// check (joTaken) at sa mismong isusulat sa server, para hindi na makalusot ang
// case-only na magkapareho (tulad ng legacy na MDU/mdu).
function normJO(v){ return String(v==null?'':v).trim().toUpperCase(); }
// Job Order numbers must be unique — checks the WHOLE jobs table (incl. completed/history)
async function joTaken(jo,exceptId){
  jo=normJO(jo); if(!jo) return false;
  try{
    // Soft-deleted job orders DON'T reserve the J.O. Number — a new one can reuse it.
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id&deleted_at=is.null&job_order_no=eq.${encodeURIComponent(jo)}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) return false;
    const rows=await r.json();
    return rows.some(x=>String(x.id)!==String(exceptId));
  }catch(e){ return false; }
}
async function assignTeam(jobId,team){
  // F7 (owner 2026-10-08): same-browser in-flight lock — ang double-tap sa team row habang
  // tumatakbo ang joTaken/dup check ay gumagawa dati ng DOBLENG assign (dobleng
  // dispatch_count, dobleng history, 4 pushes) dahil stale na ang wasPending sa
  // pangalawang click. Ang lock ay naka-set BAGO ang unang await; laging nire-release
  // sa finally (success/failure/conflict/throw) para ligtas ang retry.
  if(assignTeam._busy) return;
  assignTeam._busy=true;
  try{
  const j=jobs.find(x=>x.id===jobId); if(!j){showToast('Job no longer available');return;}
  if(blockRejectedToDispatch(j))return;
  const joVal=normJO(($('#assignJONum')&&$('#assignJONum').value)||'');   // JO-NORM
  const joFinal=j.job_order_no||joVal;
  if(!joFinal){showToast('Enter the J.O. Number first');$('#assignJONum')&&$('#assignJONum').focus();return;}
  if(!j.job_order_no&&joVal&&await joTaken(joVal,jobId)){showToast('JO Number already used by another job order');$('#assignJONum')&&$('#assignJONum').focus();return;}
  const _joNew=!j.job_order_no; if(_joNew)j.job_order_no=joVal;
  const rem=(($('#assignRemarks')&&$('#assignRemarks').value)||'').trim(); if(rem)j.dispatched_remarks=rem;
  const _ld=(($('#assignLoadDate')&&$('#assignLoadDate').value)||manilaToday());
  if(_ld<manilaToday()){showToast('Load date cannot be in the past');return;}
  const _adv=_ld>manilaToday();
  // 4B-1: tandaan ang dating status — precondition sa pending→assigned (dobleng-assign guard)
  const wasPending=j.status==='pending';
  j.team=team;j.status='assigned';j.load_date=_ld;j.dispatch_count=(j.dispatch_count||0)+1;
  let _schedSet=false;
  if(!j.scheduled_at||_adv){let h=_adv?TL_START:new Date().getHours();if(h<TL_START)h=TL_START;if(h>TL_END-1)h=TL_END-1;j.scheduled_at=new Date(`${_ld}T${String(h).padStart(2,'0')}:00:00+08:00`).toISOString();j.est_minutes=j.est_minutes||TL_DEFMIN;_schedSet=true;}
  save();closeModals();renderJobs();if($('#timelinePage')?.classList.contains('active'))renderTimeline();
  // 4B-1: owned fields LANG ang ipinapadala; history/toast/push pagkatapos LANG ng kumpirmadong save
  const _af={team:team,status:'assigned',load_date:_ld,dispatch_count:j.dispatch_count};
  if(_joNew)_af.job_order_no=j.job_order_no; if(rem)_af.dispatched_remarks=j.dispatched_remarks;
  if(_schedSet){_af.scheduled_at=j.scheduled_at;_af.est_minutes=j.est_minutes;}
  const _done=()=>{
    histLog(j.id,`Dispatched to ${team}${_adv?' for '+_ld:''} (#${j.dispatch_count})${j.job_order_no?' · JO '+j.job_order_no:''}`);
    showToast(`${team} assigned to ${jobId}`);
    pushNotify({team,title:_adv?('📅 New load for '+_ld):'New load assigned',body:(j.subscriber||jobId)});
    if(j.created_by)pushNotify({team:j.created_by,title:'🚚 JO dispatched',body:(j.subscriber||jobId)+' → '+team+(_adv?' · for '+_ld:'')});
  };
  if(window.AHBASyncFields){
    const _res=await AHBASyncFields(j,_af,wasPending?{ifStatus:'pending'}:undefined);
    if(_res&&_res.ok)_done();
    // conflict (nauna na ang ibang dispatcher) o failure: ang helper na ang nag-toast + refreshNow
  } else { if(window.AHBASync)window.AHBASync(j); _done(); }
  } finally { assignTeam._busy=false; }   // F7: laging bitawan ang lock
}
function openModal(modal){$('#modalBackdrop').classList.add('show');modal.showModal()}
function closeModals(){$$('dialog[open]').forEach(d=>d.close());$('#modalBackdrop').classList.remove('show')}

// Sidebar (mobile)
function openSidebar(){$('#sidebar').classList.add('open');const s=$('#sidebarScrim');if(s)s.hidden=false}
function closeSidebar(){$('#sidebar').classList.remove('open');const s=$('#sidebarScrim');if(s)s.hidden=true}

// Popovers
function closePopovers(){
  const np=$('#notifPop'); if(np){np.hidden=true;$('#notifBtn').setAttribute('aria-expanded','false')}
  const rm=$('#roleMenu'); if(rm){rm.hidden=true;$('#roleSwitcher').setAttribute('aria-expanded','false')}
}
function toggleNotif(){
  const np=$('#notifPop'),btn=$('#notifBtn');const open=np.hidden;
  closePopovers();
  if(open){np.hidden=false;btn.setAttribute('aria-expanded','true')}
}
// Build LIVE notifications from real data: urgent alerts (travel>45m, idle>30m) first,
// then recent job-status events. Times are accurate (relative to now).
function buildNotifs(){
  const out=[], now=Date.now();
  try{ jobs.forEach(j=>{ if(j.status==='en-route'&&j.updatedAt){ const mins=(now-new Date(j.updatedAt).getTime())/60000; if(mins>=45) out.push({icon:'truck',tone:'coral',title:'⏱️ Travel over 45 min',text:`${j.team?'<b>'+j.team+'</b> · ':''}${j.subscriber||j.id} — on the road for ${Math.floor(mins)} min`,ts:j.updatedAt,pri:0}); } }); }catch(e){}
  try{ Object.entries(shiftByTeam).forEach(([code,s])=>{ if(!/^AHBA_SLI/i.test(code))return; if(!s.online||teamHasActiveLoad(code))return; if(!teamHadLoadToday(code))return; let last=s.time_in?new Date(s.time_in).getTime():0; jobs.forEach(j=>{ if(j.team===code&&j.updatedAt){const t=new Date(j.updatedAt).getTime(); if(t>last)last=t;} }); if(last){ const mins=(now-last)/60000; if(mins>=30) out.push({icon:'info',tone:'coral',title:'🚨 Idle team — needs a new load',text:`<b>${code}</b> has been idle for ${Math.floor(mins)} min since its last load today`,ts:new Date(last).toISOString(),pri:0}); } }); }catch(e){}
  const map={completed:['check','','Job completed'],'en-route':['truck','blue','Team en route'],'on-site':['pin','','Arrived on site'],'in-progress':['wrench','blue','Work in progress'],negative:['info','coral','Marked incomplete'],assigned:['truck','blue','Dispatched'],cancelled:['info','coral','Job cancelled'],for_validation:['clipboard','','New order for validation'],pending:['info','','For dispatch'],rejected:['info','coral','Order rejected']};
  jobs.filter(j=>j.updatedAt).slice().sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).slice(0,12).forEach(j=>{ const m=map[j.status]||['info','','Updated']; out.push({icon:m[0],tone:m[1],title:m[2],text:`${j.team?'<b>'+j.team+'</b> · ':''}${j.subscriber||j.id}`,ts:j.updatedAt,pri:1}); });
  out.sort((a,b)=>(a.pri-b.pri)||(new Date(b.ts)-new Date(a.ts)));
  return out.slice(0,16);
}
function renderNotifPop(){
  const el=$('#notifPopList'); if(!el) return;
  const list=buildNotifs();
  el.innerHTML=list.length?list.map(a=>`<div class="notif-item"><span class="activity-icon ${a.tone}" data-icon="${a.icon}"></span><div><strong>${a.title}</strong><p>${a.text}</p></div><time>${timeAgo(a.ts)}</time></div>`).join(''):'<div style="padding:20px;text-align:center;color:#9aa6a2;font-size:11px">No notifications yet.</div>';
  injectIcons();
  // red dot lights up when there's anything newer than the last "mark all read"
  const newest=list.reduce((mx,a)=>Math.max(mx,new Date(a.ts).getTime()||0),0);
  const dot=$('#notifDot'); if(dot) dot.style.display=(list.length && newest>notifReadAt)?'':'none';
}

// HR tab (owner 2026-10-14): pinagsama ang Attendance at Payroll sa iisang "HR" na sidebar
// tab. Ang 'hr' ay alias — bumubukas sa huling piniling sub-tab (default Attendance); ang
// mismong access ay per-page pa rin (attendance/payroll grants, hindi ginalaw ang gating).
let _hrLast='attendance';
function hrSubTabs(page){
  const u=window.dashUser||{};
  const canPay=!!(window.FieldOpsHR&&FieldOpsHR.canOpen(u));   // parehong gate ng dating Payroll nav
  const canAtt=!!(u.is_super||(Array.isArray(u.allowed_pages)&&u.allowed_pages.includes('attendance')));
  const btn=(k,icon,label)=>`<button type="button" class="secondary-btn" data-hrsub="${k}" style="${page===k?'background:#102925;color:#fff;border-color:#102925':''}">${icon} ${label}</button>`;
  const html=`<div style="display:flex;gap:8px;margin:0 0 12px">${canAtt?btn('attendance','🕐','Attendance'):''}${canPay?btn('payroll','💰','Payroll'):''}</div>`;
  ['hrTabsAttendance','hrTabsPayroll'].forEach(id=>{ const el=document.getElementById(id); if(!el) return; el.innerHTML=html; el.querySelectorAll('[data-hrsub]').forEach(b=>b.onclick=()=>switchPage(b.dataset.hrsub)); });
}
function switchPage(page){if(page==='hr'){const _u=window.dashUser||{};const _ca=!!(_u.is_super||(Array.isArray(_u.allowed_pages)&&_u.allowed_pages.includes('attendance')));const _cp=!!(window.FieldOpsHR&&FieldOpsHR.canOpen(_u));page=((_hrLast==='payroll'&&_cp)||!_ca)?'payroll':'attendance';}if(page==='attendance'||page==='payroll')_hrLast=page;$$('.page').forEach(p=>p.classList.remove('active'));$(`#${page}Page`).classList.add('active');$$('.nav-item').forEach(n=>{const on=n.dataset.page===page||(n.dataset.page==='hr'&&(page==='attendance'||page==='payroll'));n.classList.toggle('active',on);on?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current')});const _agw=document.querySelector('.nav-item.active')?.closest('.nav-group');if(_agw&&_agw.classList.contains('collapsed'))navGrpSet(_agw.dataset.grpbody,true,false);const labels={overview:'Good morning, Allec',dispatch:'Dispatch operations',teams:'Field team monitoring',workorders:'Subscriber work orders',expenses:'Expense monitoring',attendance:'HR · Attendance · Time records',payroll:'HR · Payroll · AHBA GC',completed:'QA Validation',validation:'Validator · New job orders',history:'Billing Validation',remittance:'Remittance · Daily collection',access:'Access Control',subcon:'Subcontractors',timeline:'Dashboard',wims:'WIMS · Warehouse Inventory',slrtickets:'SLR Tickets · Technician repairs',qaaudit:'QA Audit · Field inspections',qafindings:'QA Findings · Rectifications',fms:'Fleet · Vehicle 201 files',fieldsales:'FieldSales Ops · QC port saturation'};$('#pageTitle').textContent=labels[page]||'';if(page==='overview'){const u=window.dashUser;const nm=u?String(u.display_name||u.username).split(/\s+/)[0]:'there';$('#pageTitle').textContent='Good Day, '+nm;}if(page==='timeline'){renderTimeline();renderJobs();}if(page==='attendance')renderAttendance();if(page==='payroll')initHR();if(page==='attendance'||page==='payroll')hrSubTabs(page);if(page==='completed')renderCompleted();if(page==='validation')renderValidation();if(page==='history')renderHistory();if(page==='remittance')renderRemittance();if(page==='access')renderAccess();if(page==='subcon')renderSubcon();if(page==='wims')initWims();if(page==='qaaudit')initQA();if(page==='qafindings')initQAFindings();if(page==='fms')initFMS();if(page==='fieldsales'&&window.initFieldSales)initFieldSales();if(page==='slrtickets')renderSlrTickets(true);if(page==='teams')renderTeams($('#teamSearch')?.value||'');applyViewOnlyLock(page);if(window.dashUser&&!window.dashUser.is_super&&Array.isArray(window.dashUser.allowed_pages)&&window.dashUser.allowed_pages.includes(page)&&!dashCanEdit(page)){const _t=$('#pageTitle');if(_t)_t.textContent+=' · 👁 View only';}closeSidebar();scrollTo(0,0)}

// ---------- WIMS (embedded warehouse inventory; isolated in an iframe) ----------
// Lazy-load the WIMS admin only when its tab is first opened.
function initWims(){ const f=document.getElementById('wimsFrame'); if(f && !f.getAttribute('src')){ f.setAttribute('src','wims-admin-live.html?v='+APP_VERSION); } }
// HR keeps the same authenticated client and retains unsaved work when navigating away.
let _hrController=null;
function initHR(){
  const el=document.getElementById('hrRoot');if(!el)return;
  if(!window.FieldOpsHR){el.textContent='Payroll module could not load. Please reload.';return;}
  if(!_hrController)_hrController=FieldOpsHR.create({api:window.HrApi,console:window.ConsoleHR});
  return _hrController.open(el,{client:window.dashAuthClient,user:window.dashUser,toast:showToast,ensureXLSX,ensureXLSXStyle});
}
function resetHR(){if(_hrController)_hrController.reset();}
// ===== QA AUDIT (field inspections) — module in console-qa.js; mounted lazily when the page opens =====
let _qaMount=null;
function initQA(){
  const rootEl=document.getElementById('qaRoot'); if(!rootEl||_qaMount) return;
  if(!window.dashAuthClient||!window.QaApi||!window.ConsoleQA){ rootEl.innerHTML='<div class="empty-cell">QA module not loaded — reload the page.</div>'; return; }
  const api=QaApi.create(window.dashAuthClient,{username:(window.dashUser||{}).username||'',supaUrl:SUPA_URL,anonKey:SUPA_KEY});
  _qaMount=ConsoleQA.mount(rootEl,{api,user:window.dashUser||{},deps:{toast:showToast,canEdit:dashCanEdit('qaaudit'),L:window.L,ensureXLSX:(typeof ensureXLSX==='function'?ensureXLSX:null)},
    onBadge:n=>{const b=document.getElementById('qaBadge'); if(b){ b.textContent=n; b.style.display=n?'':'none'; }},
    onAssigned:({inspector,date,count})=>{ // push sa inspector (existing send-push Edge Function; team = inspector username)
      try{ fetch(`${SUPA_URL}/functions/v1/send-push`,{method:'POST',headers:DH(),body:JSON.stringify({team:inspector,title:'New QA assignment',body:`${count} inspection(s) for ${date}`,url:'mobile.html'})}).catch(()=>{}); }catch(e){}
    },
    onJobReturned:({job,team,remarks})=>{ try{ pushNotify({team, title:'↩ JO returned by QA', body:String(remarks||'').slice(0,120), url:'mobile.html'}); }catch(e){} }});
}
let _qaFindMount=null;
function initQAFindings(){
  const rootEl=document.getElementById('qaFindRoot'); if(!rootEl) return;
  if(_qaFindMount){ _qaFindMount.refresh(); return; }
  if(!window.dashAuthClient||!window.QaApi||!window.ConsoleQAFindings){ rootEl.innerHTML='<div class="empty-cell">QA module not loaded — reload the page.</div>'; return; }
  const api=QaApi.create(window.dashAuthClient,{username:(window.dashUser||{}).username||'',supaUrl:SUPA_URL,anonKey:SUPA_KEY});
  _qaFindMount=ConsoleQAFindings.mount(rootEl,{api,user:window.dashUser||{},org:(window.dashUser||{}).org_id||null,deps:{toast:showToast,isVisible:()=>{const s=document.getElementById('qafindingsPage'); return !!(s&&s.classList.contains('active'));}},
    onBadge:n=>{const b=document.getElementById('qaFindBadge'); if(b){ b.textContent=n; b.style.display=n?'':'none'; }}});
}
// ===== FLEET (FMS) — module in console-fms.js; mounted lazily when the page opens. Rules + pushes live in the fms schema (SQL). =====
let _fmsMount=null;
function initFMS(){
  const rootEl=document.getElementById('fmsRoot'); if(!rootEl) return;
  if(_fmsMount){ _fmsMount.refresh(); return; }
  if(!window.dashAuthClient||!window.FmsApi||!window.ConsoleFMS){ rootEl.innerHTML='<div class="empty-cell">Fleet module not loaded — reload the page.</div>'; return; }
  const api=FmsApi.create(window.dashAuthClient,{username:(window.dashUser||{}).username||'',supaUrl:SUPA_URL});
  _fmsMount=ConsoleFMS.mount(rootEl,{api,user:window.dashUser||{},deps:{toast:showToast,canEdit:dashCanEdit('fms'),ensureXLSX:(typeof ensureXLSX==='function'?ensureXLSX:null),compressImage:(typeof compressImage==='function'?compressImage:null)},
    onBadge:n=>{const b=document.getElementById('fmsBadge'); if(b){ b.textContent=n; b.style.display=n?'':'none'; }}});
}
// Hand the embedded WIMS admin our live Supabase session so it reuses this login
// (no separate sign-in). We only ever answer OUR own iframe's request.
window.addEventListener('message', function(e){
  if(!e.data || e.data.type!=='wims-ready') return;
  const f=document.getElementById('wimsFrame');
  if(!f || e.source!==f.contentWindow) return;
  f.contentWindow.postMessage({
    type:'wims-auth', url:SUPA_URL, key:SUPA_KEY, token:dashTok(),
    role:(window.dashUser&&window.dashUser.is_super)?'admin':'warehouse',
    name:(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||''
  }, '*');
});

// ---------- Validator (sales-agent job orders awaiting approval) ----------
let valJobs=[], valDocs={}, valRejected=[];
async function refreshValBadge(){
  // 4C F5 (owner 2026-10-07): HEAD + Prefer:count=exact — eksaktong bilang mula sa
  // Content-Range nang WALANG rows na dine-download (dating lahat ng id bawat 30s).
  // Parehong 4A filters (for_validation + hindi soft-deleted). Kapag pumalya ang count
  // request, HINDI ginagalaw ang badge — dating nagre-reset ito sa 0 nang mali.
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id&status=eq.for_validation&deleted_at=is.null`,{method:'HEAD',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),Prefer:'count=exact'}});
    if(!r.ok) return;
    const n=parseInt(String(r.headers.get('content-range')||'').split('/')[1],10);
    if(!Number.isFinite(n)) return;
    const b=$('#valBadge');
    if(b){ b.textContent=n; b.style.display=n?'':'none'; }
  }catch(e){}
}
async function renderValidation(){
  const body=$('#validationBody'); if(!body)return;
  body.innerHTML=`<tr><td colspan="8" class="empty-cell">Loading…</td></tr>`;
  await ensureFreshTok();   // buhayin ang token bago mag-fetch — dito pinaka-ramdam ang dead-JWT hang
  // The rejected list is independent of the for-validation queue — render it right away so it
  // ALWAYS shows (even when nothing is awaiting validation, which is the normal case for a subcon).
  renderValRejected();
  // These three fetches are independent of one another — the for-validation queue, the agent
  // names, and today's approved/rejected counters. They used to run one-after-another (~1.1s
  // total on the Validator tab); firing them together cuts the wait to the slowest single call.
  const H={apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()};
  const today=manilaToday();
  const ds=(today+'T00:00:00+08:00').replace('+','%2B'), de=(today+'T23:59:59.999+08:00').replace('+','%2B');
  // F6 (owner 2026-10-08): ang dalawang "today" counter ay exact HEAD counts na —
  // Prefer:count=exact + Content-Range total: ZERO row download at WALA nang 2000 cap
  // (dating GET ng hanggang 2000 rows × 3 cols na binibilang pa sa client). EKSAKTONG
  // parehong Manila-day bounds at status/deleted_at semantics — transport lang ang nagbago.
  const cntHead=q=>fetch(`${SUPA_URL}/rest/v1/jobs?${q}`,{method:'HEAD',headers:{...H,Prefer:'count=exact'}})
    .then(r=>{ if(!r.ok) return null; const n=parseInt(String(r.headers.get('content-range')||'').split('/')[1],10); return Number.isFinite(n)?n:null; })
    .catch(()=>null);
  // Failure honesty: kapag WALA PANG matagumpay na bilang (first load) at pumalya ang
  // count, '—' ang ipapakita (ang "0" sa markup ay hindi dapat magmukhang totoo);
  // pagkatapos ng tagumpay, ang palyadong refresh ay nagpapanatili ng huling totoong bilang.
  const _setCnt=(sel,n)=>{ const el=$(sel); if(!el) return; if(n!=null){ el.textContent=n; el.dataset.known='1'; } else if(!el.dataset.known){ el.textContent='—'; } };
  // LITE columns lang para sa listahan (dating select=* kasama history — mabigat).
  // Ang BUONG record ay kinukuha on-demand (fetchFullJob) pagbukas ng Review/Edit modal.
  const [valRes, , apN, rjN] = await Promise.all([
    fetch(`${SUPA_URL}/rest/v1/jobs?status=eq.for_validation&deleted_at=is.null&select=id,ref_no,created_by,encoded_by,org_id,subscriber,primary_no,area,city,district,brgy,schedule,created_at,updated_at,status,validated_by&order=created_at.asc`,{headers:H}).then(r=>r.ok?r.json():[]).catch(()=>[]),   // 4A: ang soft-deleted ay hindi na lalabas sa queue (dating kita — zombie approvals)
    loadAgentNames(),
    cntHead(`select=id&status=eq.pending&validated_at=gte.${ds}&validated_at=lte.${de}&deleted_at=is.null`),
    cntHead(`select=id&status=eq.rejected&updated_at=gte.${ds}&updated_at=lte.${de}&deleted_at=is.null`)
  ]);
  valJobs=Array.isArray(valRes)?valRes:[];
  valDocs=await fetchDocsFor(valJobs.map(j=>j.id));   // depends on valJobs, so it follows
  $('#valPending').textContent=valJobs.length;
  $('#valAgents').textContent=new Set(valJobs.map(j=>j.created_by).filter(Boolean)).size||'—';
  _setCnt('#valApproved',apN);
  _setCnt('#valRejected',rjN);
  // SEPARATE TABS: bagong encode vs FSOI (dating na-reject, in-edit at ni-resubmit).
  // Ang FSOI ay may validated_by na (ang unang nag-check); ang tunay na bago ay wala pa.
  valNewJ=valJobs.filter(j=>!j.validated_by); valFsoiJ=valJobs.filter(j=>!!j.validated_by);
  const nc=$('#valNewCount'); if(nc) nc.textContent=`(${valNewJ.length})`;
  const fc=$('#valFsoiCount'); if(fc) fc.textContent=`(${valFsoiJ.length})`;
  const tabs=$('#valQueueTabs');
  if(tabs&&!tabs._wired){ tabs._wired=true; tabs.querySelectorAll('[data-vq]').forEach(b=>b.onclick=()=>{ valQueueView=b.dataset.vq; tabs.querySelectorAll('[data-vq]').forEach(x=>x.classList.toggle('active',x===b)); if(valQueueView==='dupreg'){ dupRegVisible(true); renderDupRegistry(); } else { dupRegVisible(false); paintValQueue(); } }); }
  // 🗂 Duplicate registry tab — GC console lang ang nakakakita (owner 2026-11-12)
  const _drt=$('#valDupRegTab'); if(_drt) _drt.style.display=isGcConsole()?'':'none';
  if(valQueueView!=='dupreg') paintValQueue();
  refreshValBadge();
}
let valQueueView='new', valNewJ=[], valFsoiJ=[];
// ---------- 🗂 DUPLICATE REGISTRY (owner 2026-11-12) — GC console only ----------
// Bawat submitted JO na may posibleng duplicate ay tahimik na nakatala sa
// jo_dup_flags (log_dup_flags, pagkatapos ng submit sa console/mobile). Dito
// binabasa ng GC ang buong history: sino ang nag-encode, anong address/subscriber
// ang paulit-ulit, at alin ang na-dispatch/na-reject sa huli.
let dupRegRows=null, dupRegView='rows', dupRegDaysSel=30, dupRegBusy=false;
function dupRegVisible(on){
  // Owner 2026-11-20 fix: HUWAG itago ang buong queue panel — nasa loob nito ang
  // mismong tabs row (NEW encoded / FSOI / Duplicate registry), kaya nawawala ang
  // mga chip at hindi na makabalik ang user. Ang unang filter-row (tabs) ay laging
  // kita; ang district/barangay filters at ang table lang ang itinatago.
  const q=$('#valQueuePanel'), d=$('#dupRegPanel');
  if(q) Array.prototype.forEach.call(q.children,(ch,i)=>{ if(i>0) ch.style.display=on?'none':''; });
  if(d) d.style.display=on?'':'none';
}
function dupRegWire(){
  const v=$('#dupRegViews');
  if(v&&!v._wired){ v._wired=true; v.querySelectorAll('[data-dv]').forEach(b=>b.onclick=()=>{ dupRegView=b.dataset.dv; v.querySelectorAll('[data-dv]').forEach(x=>x.classList.toggle('active',x===b)); dupRegPaint(); }); }
  const d=$('#dupRegDaysChips');
  if(d&&!d._wired){ d._wired=true; d.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{ dupRegDaysSel=Number(b.dataset.dd)||0; d.querySelectorAll('[data-dd]').forEach(x=>x.classList.toggle('active',x===b)); dupRegRows=null; renderDupRegistry(); }); }
  const s=$('#dupRegSearch');
  if(s&&!s._wired){ s._wired=true; s.oninput=()=>dupRegPaint(); }
}
async function renderDupRegistry(){
  const body=$('#dupRegBody'); if(!body) return;
  dupRegWire();
  if(dupRegRows===null){
    if(dupRegBusy) return;
    dupRegBusy=true;
    body.innerHTML='<div class="empty-cell" style="padding:18px">Loading…</div>';
    try{
      const r=await fetch(`${SUPA_URL}/rest/v1/rpc/get_dup_registry`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:JSON.stringify({p_days:dupRegDaysSel})});
      if(!r.ok){
        body.innerHTML='<div style="margin:14px 20px;padding:11px 13px;border:1px solid #e3b23a;background:#fdf6e3;border-radius:8px;font-size:12px">⚠ <b>Backend not ready</b> — run <code>supabase-dup-registry.sql</code> in the Supabase SQL Editor to activate the Duplicate registry. (HTTP '+r.status+')</div>';
        dupRegBusy=false; return;
      }
      const rows=await r.json();
      dupRegRows=Array.isArray(rows)?rows:[];
    }catch(e){
      body.innerHTML='<div class="empty-cell" style="padding:18px">Could not load the registry — '+esc((e&&e.message)||String(e))+'</div>';
      dupRegBusy=false; return;
    }
    dupRegBusy=false;
  }
  dupRegPaint();
}
function dupRegFiltered(){
  const q=String((($('#dupRegSearch')||{}).value)||'').trim().toLowerCase();
  const rows=dupRegRows||[];
  if(!q) return rows;
  return rows.filter(r=>[r.job_id,r.matched_jo,r.subscriber,r.matched_subscriber,r.address,r.matched_address,r.encoded_by,r.source]
    .some(x=>String(x||'').toLowerCase().includes(q)));
}
function dupRegPaint(){
  const body=$('#dupRegBody'); if(!body||dupRegRows===null) return;
  const rows=dupRegFiltered();
  const st=r=>{ const s=String(r||'').replace(/_/g,' ').toUpperCase(); return s||'—'; };
  const lvl=r=>r.level==='block'?'<span class="vbadge ret">BLOCK-level</span>':'<span class="vbadge no">warn</span>';
  if(dupRegView==='rows'){
    body.innerHTML=`<div class="table-wrap"><table><thead><tr><th>Flagged</th><th>Work order</th><th>Subscriber / address</th><th>Encoder</th><th>Source</th><th>Matched with</th><th>%</th><th>Level</th></tr></thead><tbody>${
      rows.length?rows.map(r=>`<tr>
        <td style="white-space:nowrap">${esc(r.flagged_at||'')}</td>
        <td><strong>${esc(r.job_id)}</strong><div style="font-size:9px;color:#8a9894">${st(r.job_status)}${r.job_validated?' · VALIDATED':''}${r.job_team?(' · '+esc(r.job_team)):''}</div></td>
        <td><strong>${esc(r.subscriber||'—')}</strong><div style="font-size:9px;color:#8a9894">${esc(r.address||'')}</div></td>
        <td>${esc(r.encoded_by||'—')}</td>
        <td>${esc(r.source||'')}</td>
        <td><strong>${esc(r.matched_jo)}</strong><div style="font-size:9px;color:#8a9894">${esc(r.matched_subscriber||'—')} · ${st(r.matched_status)}${r.matched_validated?' · VALIDATED':''}</div></td>
        <td><b>${Number(r.pct)||0}%</b><div style="font-size:9px;color:#8a9894">name ${r.name_pct==null?'—':r.name_pct+'%'} · addr ${r.addr_pct==null?'—':r.addr_pct+'%'}</div></td>
        <td>${lvl(r)}</td>
      </tr>`).join(''):'<tr><td colspan="8" class="empty-cell">No flagged submissions in this period.</td></tr>'
    }</tbody></table></div>`;
    return;
  }
  const label=dupRegView==='addr'?'Address':dupRegView==='subs'?'Subscriber':'Encoder';
  const keyOf=r=>dupRegView==='addr'?(r.address||''):dupRegView==='subs'?(r.subscriber||''):(r.encoded_by||'');
  const g=new Map();
  rows.forEach(r=>{
    const raw=String(keyOf(r)).trim(); const k=(raw||'—').toUpperCase();
    let v=g.get(k);
    if(!v){ v={key:raw||'—',n:0,jos:new Set(),encs:new Set(),maxPct:0,blocks:0,last:''}; g.set(k,v); }
    v.n++; v.jos.add(r.job_id); v.jos.add(r.matched_jo); v.encs.add(r.encoded_by||'—');
    v.maxPct=Math.max(v.maxPct,Number(r.pct)||0);
    if(r.level==='block') v.blocks++;
    if(!v.last) v.last=r.flagged_at||'';   // rows ay naka-sort desc by date — unang tama = pinakabago
  });
  const list=[...g.values()].sort((a,b)=>b.n-a.n||b.maxPct-a.maxPct);
  const encCol=dupRegView!=='enc';
  body.innerHTML=`<div class="table-wrap"><table><thead><tr><th>${label}</th><th>Flags</th><th>JOs involved</th>${encCol?'<th>Encoders</th>':''}<th>Max %</th><th>🚨 Block-level</th><th>Latest</th></tr></thead><tbody>${
    list.length?list.map(v=>{
      const jos=[...v.jos]; const encs=[...v.encs];
      return `<tr>
        <td><strong${v.n>=2?' style="color:#c2503a"':''}>${esc(v.key)}</strong></td>
        <td><b${v.n>=2?' style="color:#c2503a"':''}>${v.n}</b></td>
        <td>${jos.length}<div style="font-size:9px;color:#8a9894">${jos.slice(0,3).map(esc).join(', ')}${jos.length>3?' +'+(jos.length-3)+' more':''}</div></td>
        ${encCol?`<td>${encs.slice(0,3).map(esc).join(', ')}${encs.length>3?' +'+(encs.length-3):''}</td>`:''}
        <td><b>${v.maxPct}%</b></td>
        <td>${v.blocks||'—'}</td>
        <td style="white-space:nowrap">${esc(v.last)}</td>
      </tr>`;
    }).join(''):`<tr><td colspan="${encCol?7:6}" class="empty-cell">No flagged submissions in this period.</td></tr>`
  }</tbody></table></div>`;
}
// District/Barangay viewing filters (owner 2026-09-23): para agad makita ng validator
// at dispatcher kung saang lugar ang mga JO na pinapasok ng sales.
let valDist='', valBrgy='';
function paintValGeoFilters(){
  const base=valQueueView==='fsoi'?valFsoiJ:valNewJ;
  const dc=$('#valDistChips'); if(!dc) return;
  const dCounts={}; base.forEach(j=>{ const d=String(j.district||'').trim(); if(d) dCounts[d]=(dCounts[d]||0)+1; });
  const dists=Object.keys(dCounts).sort((a,b)=>(+a)-(+b));
  dc.innerHTML=[`<button type="button" class="${valDist===''?'active':''}" data-vd="">All districts (${base.length})</button>`]
    .concat(dists.map(d=>`<button type="button" class="${valDist===d?'active':''}" data-vd="${esc(d)}">District ${esc(d)} (${dCounts[d]})</button>`)).join('');
  dc.querySelectorAll('[data-vd]').forEach(b=>b.onclick=()=>{ valDist=b.dataset.vd; valBrgy=''; paintValQueue(); });
  const bc=$('#valBrgyChips');
  if(bc){
    const pool=base.filter(j=>!valDist||String(j.district||'').trim()===valDist);
    const bCounts={}; pool.forEach(j=>{ const b0=String(j.brgy||'').trim().toUpperCase(); if(b0) bCounts[b0]=(bCounts[b0]||0)+1; });
    const brgys=Object.keys(bCounts).sort();
    bc.innerHTML=[`<button type="button" class="${valBrgy===''?'active':''}" data-vb="">All barangays (${pool.length})</button>`]
      .concat(brgys.map(b0=>`<button type="button" class="${valBrgy===b0?'active':''}" data-vb="${esc(b0)}">${esc(b0)} (${bCounts[b0]})</button>`)).join('');
    bc.querySelectorAll('[data-vb]').forEach(b=>b.onclick=()=>{ valBrgy=b.dataset.vb; paintValQueue(); });
  }
}
function paintValQueue(){
  const body=$('#validationBody'); if(!body) return;
  // Preferred install (owner 2026-11-25): mula sa GC Sales short form (jobs.schedule, date lang).
  // Bold-green kapag TODAY o lampas na — agad makikita ni validator ang nagmamadali.
  const prefCell=j=>{
    const d=String(j.schedule||'').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '—';
    const lbl=new Date(d+'T00:00:00+08:00').toLocaleDateString('en-PH',{timeZone:TZ,month:'short',day:'numeric'});
    return d<=manilaToday()?('<b style="color:#c2503a">'+lbl+'</b>'):('<b style="color:#11825f">'+lbl+'</b>');
  };
  paintValGeoFilters();
  const list=(valQueueView==='fsoi'?valFsoiJ:valNewJ).filter(j=>
    (!valDist||String(j.district||'').trim()===valDist) &&
    (!valBrgy||String(j.brgy||'').trim().toUpperCase()===valBrgy));
  const hint=$('#valQueueHint');
  if(hint) hint.textContent=valQueueView==='fsoi'
    ? 'Dating na-reject at in-edit na ng encoder — buksan para makita kung sino ang unang nag-check at ang remarks.'
    : 'Unang beses pa lang na-submit — check the ID, Proof of Billing, and Premise photos before approving.';
  body.innerHTML=list.length?list.map(j=>{
    const docs=valDocs[j.id]||[];
    return `<tr><td><strong>${j.id}</strong>${j.ref_no?`<span style="font-size:8px;color:#9aa6a2">Ref: ${esc(j.ref_no)}</span>`:''}</td><td>${esc(encoderLabel(j))}</td><td><strong>${esc(j.subscriber||'—')}</strong></td><td>${esc(j.primary_no||'—')}</td><td>${j.district?('District '+esc(j.district)):'—'}</td><td>${esc(String(j.brgy||'—').toUpperCase())}</td><td>${prefCell(j)}</td><td>${fmtWhen(j.created_at||j.updated_at)}</td><td><button class="assign-btn" data-review="${j.id}">Review (${docs.length} docs)</button></td></tr>`;
  }).join(''):`<tr><td colspan="9" class="empty-cell">${(valDist||valBrgy)?'No JOs match the district/barangay filter — clear it to see everything.':(valQueueView==='fsoi'?'No edited/resubmitted (FSOI) orders right now.':'No NEW job orders awaiting validation.')}</td></tr>`;
  $$('#validationBody [data-review]').forEach(b=>b.onclick=()=>openValidate(b.dataset.review));
}
// Rejected orders the viewer can see (subcon = own via RLS, GC = all). Shows the rejection
// reason + an "Edit & resubmit" action so the owner can fix and send it back for validation.
let rejFilter='';                 // search text sa Rejected panel (uppercased)
const rejSelected=new Set();      // mga naka-check para sa bulk delete
function rejMatches(j){
  if(!rejFilter) return true;
  return [j.id,j.subscriber,rejectionReason(j),j.validated_by,j.created_by,j.ref_no]
    .some(v=>String(v||'').toUpperCase().includes(rejFilter));
}
async function renderValRejected(){
  const rb=$('#valRejectedBody'); if(!rb) return;
  try{
    // Bound to the recent window — this used to pull every rejected order ever (all orgs).
    // LITE columns lang (dating select=* = ~227 KB / 1.1s; ngayon ~33 KB / 0.2s).
    const rjCut=new Date(Date.now()-60*24*3600*1000).toISOString();
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?status=eq.rejected&deleted_at=is.null&updated_at=gte.${rjCut}&select=id,ref_no,created_by,subscriber,special_note,validated_by,updated_at,status&order=updated_at.desc&limit=200`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    valRejected=r.ok?await r.json():[];
  }catch(e){ valRejected=[]; }
  rejSelected.clear();
  // I-wire ang search + bulk controls nang isang beses lang.
  const inp=$('#rejSearch');
  if(inp&&!inp._wired){ inp._wired=true; inp.oninput=()=>{ rejFilter=(inp.value||'').trim().toUpperCase(); paintValRejected(); }; }
  const bd=$('#rejBulkDel'); if(bd&&!bd._wired){ bd._wired=true; bd.onclick=bulkDeleteRejected; }
  paintValRejected();
}
function paintValRejected(){
  const panel=$('#valRejectedPanel'), rb=$('#valRejectedBody'); if(!rb) return;
  if(!valRejected.length){ if(panel) panel.style.display='none'; rb.innerHTML=''; return; }
  if(panel) panel.style.display='';
  // Only the GC Validator (edit access on Validation) — and superadmin — may delete a
  // rejected order. Subcons can VIEW Validation but have no edit access, so they only get
  // Edit & resubmit; they can never delete.
  const canDelRej=dashCanEdit('validation');
  const shown=valRejected.filter(rejMatches);
  const selAll=$('#rejSelAll'); if(selAll){ selAll.parentElement.style.display=canDelRej?'':'none'; selAll.checked=!!shown.length&&shown.every(j=>rejSelected.has(j.id)); }
  rb.innerHTML=shown.length?shown.map(j=>{
    const reason=rejectionReason(j);
    const by=j.validated_by?`<div style="font-size:8px;color:#9aa6a2;margin-top:2px">Rejected by ${esc(j.validated_by)}</div>`:'';
    const delBtn=canDelRej?` <button class="assign-btn" data-delrej="${j.id}" style="color:#c2503a;border-color:#f0c3ba" title="Soft-delete this rejected order (kept in records)">🗑 Delete</button>`:'';
    const chk=canDelRej?`<td><input type="checkbox" data-rjsel="${j.id}" ${rejSelected.has(j.id)?'checked':''}></td>`:'<td></td>';
    return `<tr>${chk}<td><strong>${j.id}</strong>${j.ref_no?`<span style="font-size:8px;color:#9aa6a2">Ref: ${esc(j.ref_no)}</span>`:''}</td><td>${esc(encoderLabel(j))}</td><td><strong>${esc(j.subscriber||'—')}</strong></td><td style="color:#c2503a;font-weight:600">${esc(reason||'—')}${by}</td><td>${fmtWhen(j.updated_at)}</td><td><button class="assign-btn" data-editrej="${j.id}">✏️ Edit &amp; resubmit</button>${delBtn}</td></tr>`;
  }).join(''):`<tr><td colspan="7" class="empty-cell">Walang tugma sa "${esc(rejFilter)}"</td></tr>`;
  rb.querySelectorAll('[data-editrej]').forEach(b=>b.onclick=()=>editRejectedOrder(b.dataset.editrej));
  rb.querySelectorAll('[data-delrej]').forEach(b=>b.onclick=()=>softDeleteRejectedOrder(b.dataset.delrej));
  rb.querySelectorAll('[data-rjsel]').forEach(c=>c.onchange=()=>{ c.checked?rejSelected.add(c.dataset.rjsel):rejSelected.delete(c.dataset.rjsel); updateRejBulkBar(); });
  const sa=$('#rejSelAll');
  if(sa) sa.onchange=()=>{ const s=valRejected.filter(rejMatches); s.forEach(j=>sa.checked?rejSelected.add(j.id):rejSelected.delete(j.id)); paintValRejected(); updateRejBulkBar(); };
  updateRejBulkBar();
}
function updateRejBulkBar(){
  const bd=$('#rejBulkDel'); if(!bd) return;
  const n=rejSelected.size;
  bd.style.display=(n>0&&dashCanEdit('validation'))?'':'none';
  const ns=$('#rejSelN'); if(ns) ns.textContent=n;
}
// Bulk SOFT delete ng mga naka-check na rejected order — GC Validator lang. Ang mga record
// at history ay NANANATILI (deleted_at/deleted_by lang ang nase-set) — hindi kailanman hard delete.
async function bulkDeleteRejected(){
  if(!dashCanEdit('validation')){ showToast('Only the GC Validator can delete rejected orders'); return; }
  const ids=[...rejSelected]; if(!ids.length) return;
  const u=window.dashUser||{}; const who=u.display_name||u.username||'GC Validator';
  if(!confirm(`Delete ${ids.length} rejected order(s)?\n\nThey will disappear from every list and query. The records and their history are KEPT (soft delete).\n\nOK = Delete   ·   Cancel = Keep`)) return;
  try{
    const now=new Date().toISOString();
    // status=eq.rejected guard: kahit magkamali ng id, rejected lang ang maaapektuhan.
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=in.(${ids.map(encodeURIComponent).join(',')})&status=eq.rejected`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({deleted_at:now,deleted_by:who,updated_at:now})});
    if(!r.ok) throw new Error('HTTP '+r.status);
    ids.forEach(id=>histLog(id,`🗑 Rejected order deleted by ${who} (GC Validator) — bulk soft delete, record kept`));
    valRejected=valRejected.filter(x=>!rejSelected.has(x.id));
    jobs=jobs.filter(x=>!rejSelected.has(x.id));
    rejSelected.clear(); paintValRejected();
    showToast(`${ids.length} deleted (kept in records)`);
  }catch(e){ showToast('Bulk delete failed: '+(e.message||e)); }
}
// GC Validator (or superadmin) soft-deletes a rejected order that will never be resubmitted
// (e.g. a true duplicate / cancelled account). SOFT delete only — sets deleted_at/deleted_by,
// the row and its full history stay in the records. Never a hard delete.
async function softDeleteRejectedOrder(jobId){
  if(!dashCanEdit('validation')){ showToast('Only the GC Validator can delete rejected orders'); return; }
  const j=(valRejected||[]).find(x=>x.id===jobId)||findJob(jobId)||{id:jobId};
  const u=window.dashUser||{}; const who=u.display_name||u.username||'GC Validator';
  if(!confirm(`Delete rejected order ${jobId} (${j.subscriber||''})?\n\nIt will be removed from the Rejected list. The record and its history are KEPT.\n\nOK = Delete   ·   Cancel = Keep`)) return;
  try{
    const now=new Date().toISOString();
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({deleted_at:now,deleted_by:who,updated_at:now})});
    if(!r.ok) throw new Error('HTTP '+r.status);
    histLog(jobId,`🗑 Rejected order deleted by ${who} (GC Validator) — soft delete, record kept`);
    valRejected=(valRejected||[]).filter(x=>x.id!==jobId);
    jobs=jobs.filter(x=>x.id!==jobId);
    renderValRejected();
    showToast(`${jobId} deleted (kept in records)`);
  }catch(e){ showToast('Delete failed: '+(e.message||e)); }
}
// Kunin ang BUONG record ng isang JO on demand — ang mga listahan ng Validation tab ay
// LITE columns na lang, kaya ang mga modal (Review / Edit & resubmit) ang kumukuha nito.
async function fetchFullJob(jobId){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}&select=*&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[]; return rows[0]||null;
  }catch(e){ return null; }
}
async function fetchDocsFor(ids){
  if(!ids.length)return{};
  try{
    const q=ids.map(encodeURIComponent).join(',');
    const r=await fetch(`${SUPA_URL}/rest/v1/job_docs?select=job_id,category,path&job_id=in.(${q})`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[]; const m={}; rows.forEach(x=>{(m[x.job_id]=m[x.job_id]||[]).push(x)}); return m;
  }catch(e){return{}}
}
let valOpenId=null;
let valDupTop=null;   // 'pending' | null | {blocked,maxPct,id} — approve gate ng bukás na JO
// Validator view of the duplicate check: read-only (no "Proceed anyway"); shows the same % match + per-field chips as the encoder saw.
function valDupRender(dup,state){
  const p=$('#valDupPanel'); if(!p) return;
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const box=(border,bg,html)=>`<div style="border:1px solid ${border};background:${bg};color:#3a3a3a;border-radius:8px;padding:10px 12px;font-size:12px">${html}</div>`;
  p.style.display='';
  if(state==='loading'){ p.innerHTML=box('#dfe5df','#f7f9f7','Checking for duplicate subscriber…'); return; }
  if(!dup){ p.innerHTML=box('#dfe5df','#f7f9f7','Duplicate check unavailable right now.'); return; }
  const ms=(dup.matches||[]);
  if(!ms.length){ p.innerHTML=box('#bfe3cf','#eef8f1','✅ <b>No similar subscriber found</b> — all-time check on name, birthday, contact, email and address.'); return; }
  const chip=(ok,label)=>`<span style="margin-right:10px;white-space:nowrap">${ok===null?'– ':(ok?'✓ ':'✗ ')}${label}</span>`;
  const row=m=>`<div style="margin-top:7px;padding-top:7px;border-top:1px solid rgba(0,0,0,.08)">
      <b>${m.pct}% match</b> — ${esc(m.id)} · ${esc(String(m.status||'').toUpperCase())} · encoded ${esc(m.encoded_on)} by ${esc(m.encoded_by)}<br>
      ${esc(m.name)} — ${esc(m.address)}<br>
      <span style="font-size:11px">${chip(m.same_name,'name '+m.name_pct+'%')}${chip(m.bday,'birthday')}${chip(m.contact,'contact')}${chip(m.email,'email')}${chip(m.same_address,'address '+m.addr_pct+'%')}</span>
    </div>`;
  const strong=!!dup.blocked;
  // 100% duplicate (owner 2026-09-26): malakas na paalala + SUPERADMIN LANG ang makaka-approve.
  const _blocks=ms.filter(m=>m.level==='block');
  const _maxPct=_blocks.length?Math.max(..._blocks.map(m=>+m.pct||0)):0;
  const is100=strong&&_maxPct>=100;
  const head=is100?'🚨 <b>100% DUPLICATE</b> — exact match of an existing subscriber. <b>Only the Superadmin can approve this order.</b> Reject it unless the Superadmin decides otherwise.'
            :strong?'🚫 <b>Strong duplicate match</b> — this subscriber appears to exist already. Check carefully before validating.'
                   :'⚠️ <b>Possible duplicate</b> — compare with the JO(s) below before validating.';
  p.innerHTML=box(strong?'#c2503a':'#b8860b', strong?'#fdf0ee':'#fdf6e3', head+ms.slice(0,3).map(row).join(''));
}
// ---- GC approver remarks (GC console only) ----
// Hard-isolated via the RLS table public.jo_approver_notes: mobile never fetches it,
// subcon console tokens are denied by RLS. This client gate just hides the UI for non-GC.
function isGcConsole(){ const u=window.dashUser; return !!(u && (u.is_super || (gcOrgId && u.org_id===gcOrgId))); }
async function getApproverNote(id){
  if(!isGcConsole()) return null;
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/jo_approver_notes?select=note,updated_by,updated_at&job_id=eq.${encodeURIComponent(id)}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); const rows=r.ok?await r.json():[]; return rows[0]||null; }catch(e){ return null; }
}
async function saveApproverNote(id,note){
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'GC';
  const body={job_id:id, note:note||'', updated_by:who, updated_at:new Date().toISOString()};
  const r=await fetch(`${SUPA_URL}/rest/v1/jo_approver_notes?on_conflict=job_id`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(body)});
  if(!r.ok) throw new Error('HTTP '+r.status);
}
// Which JOs have an internal remark → 📝 badge on the JO card (GC console only).
let gcNoteIds=new Set(), gcNotesLoaded=false;
async function loadGcNoteIds(){
  if(!isGcConsole()){ gcNoteIds=new Set(); gcNotesLoaded=true; return; }
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/jo_approver_notes?select=job_id,note`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); const rows=r.ok?await r.json():[]; gcNoteIds=new Set(rows.filter(x=>x.note&&x.note.trim()).map(x=>x.job_id)); }catch(e){}
  gcNotesLoaded=true;
}
async function openValidate(jobId){
  const j=valJobs.find(x=>x.id===jobId)||{}; const docs=valDocs[jobId]||[];
  // Lite na ang listahan — kunin ang buong record (lahat ng field + history para sa banner).
  // Object.assign sa mismong valJobs item para gumana rin ang decideValidation pagkatapos.
  const _full=await fetchFullJob(jobId); if(_full) Object.assign(j,_full);
  $('#valTitle').textContent=`${jobId} · ${j.subscriber||''}`;
  $('#valSub').textContent=`Submitted by ${encoderLabel(j)} · ${fmtWhen(j.created_at||j.updated_at)}`
    +(/^\d{4}-\d{2}-\d{2}$/.test(String(j.schedule||''))?` · 📅 Preferred install: ${new Date(j.schedule+'T00:00:00+08:00').toLocaleDateString('en-PH',{timeZone:TZ,month:'short',day:'numeric'})}`:'');
  // Resubmitted order? Ipakita sa validator kung sino ang UNANG nag-check at ang remarks noon.
  const vpc=$('#valPrevCheck'); if(vpc) vpc.innerHTML=valCheckBanner(j,'Resubmitted order — previously checked');
  // Duplicate-subscriber check (same RPC + % scoring the sales app shows on encode) — the validator sees it too.
  valOpenId=jobId; valDupRender(null,'loading');
  valDupTop='pending';   // gate ng approve habang tumatakbo pa ang check
  dupCheckJO({first:j.first_name,middle:j.middle_name,last:j.last_name,birth:j.birth_date,primary:j.primary_no,ocn:j.other_contact_no,email:j.email,
    house:j.house_no,street:j.street_name,village:j.village,brgy:j.brgy,district:j.district,orderType:j.order_type||'SLI'},window.dashAuthClient,jobId)
    .then(d=>{ if(valOpenId!==jobId) return; valDupRender(d);
      // Itala para sa approve gate: pinakamataas na BLOCK-level match ng bukás na JO.
      if(!d||!d.matches||!d.matches.length){ valDupTop=null; return; }
      const _b=(d.matches||[]).filter(m=>m.level==='block');
      valDupTop=_b.length?{blocked:true,maxPct:Math.max(..._b.map(m=>+m.pct||0)),id:(_b.sort((a,b)=>(+b.pct||0)-(+a.pct||0))[0]||{}).id}:null;
    });
  const F=(label,val)=>`<div><b>${label}</b>${val||'—'}</div>`;
  $('#valInfo').innerHTML=[
    F('Subscriber',j.subscriber),F('Primary no.',j.primary_no),F('Other contact',j.other_contact_no),F('Email',j.email),
    F('Plan',j.plan),F('Add-on',j.add_on),F('Reference no.',j.ref_no),F('1P/2P',j.play_type),F('Add-ons (2P)',j.addon_count),F('VAS no.',j.vas_no),
    F('Unit type',j.dwelling_type),F('Installation fee',j.install_fee_type),F('Amount to collect',j.amount_to_collect!=null?money(j.amount_to_collect):''),
    F('Source of sales',j.source_of_sales),F('Referral',j.referral_name),F('Address',j.address),
    F('District',j.district?('District '+j.district):''),F('Barangay',j.brgy),F('City',j.city||j.area),F('Special note',j.special_note)
  ].join('');
  $('#valJONum').value=j.job_order_no||''; $('#valIbas').value=j.ibass_acct_no||'';
  // 2-PLAY: show one VAS Number field per add-on (required to validate)
  const is2P=(j.play_type==='2-PLAY'); const vcnt=is2P?(Number(j.addon_count)||1):0;
  const vw=$('#valVasWrap'); if(vw) vw.style.display=is2P?'':'none';
  const ex=String(j.vas_no||'').split(',').map(s=>s.trim());
  if($('#valVasInputs')) $('#valVasInputs').innerHTML=is2P?Array.from({length:vcnt}).map((_,i)=>`<label class="field"><span>VAS Number ${i+1} *</span><input class="valVas" value="${(ex[i]||'').replace(/"/g,'&quot;')}"></label>`).join(''):'';
  const cats=[['id','Valid ID'],['billing','Proof of Billing'],['premise','Subscriber Premise']];
  $('#valDocs').innerHTML=cats.map(([c,label])=>{
    const list=docs.filter(d=>d.category===c);
    const imgs=list.length?`<div class="photo-grid" style="max-height:none;padding:0">${list.map(d=>`<a class="ph" href="${photoBase(d.path)}" target="_blank" rel="noopener"><img src="${photoBase(d.path)}" alt="${label}" loading="lazy"></a>`).join('')}</div>`:'<div class="none" style="padding:12px;color:#c2503a;font-size:12px">⚠ No photo submitted</div>';
    return `<div class="doc-sec"><h4>${label} (${list.length})</h4>${imgs}</div>`;
  }).join('');
  const valLbItems=cats.flatMap(([c,label])=>docs.filter(d=>d.category===c).map((d,i,arr)=>({url:photoBase(d.path),label:label+(arr.length>1?' '+(i+1):''),name:j.subscriber})));
  $$('#valDocs .ph').forEach((a,i)=>a.onclick=e=>{e.preventDefault();openLightbox(valLbItems,i);});
  $('#valReason').value='';
  // GC approver remark (GC console only) — load existing note into the field
  const _vgw=$('#valGcNoteWrap'), _vgn=$('#valGcNote');
  if(_vgw&&_vgn){ if(isGcConsole()){ _vgw.style.display=''; _vgn.value=''; getApproverNote(jobId).then(n=>{ if(valOpenId===jobId&&n&&_vgn) _vgn.value=n.note||''; }); } else { _vgw.style.display='none'; } }
  $('#valApprove').onclick=()=>decideValidation(jobId,true);
  $('#valReject').onclick=()=>decideValidation(jobId,false);
  // View-only (subcontractor): show the JO detail + status, but hide the validate/reject controls.
  const canVal=dashCanEdit('validation');
  ['#valApprove','#valReject'].forEach(s=>{ const b=$(s); if(b) b.style.display=canVal?'':'none'; });
  ['#valJONum','#valIbas','#valReason'].forEach(s=>{ const e=$(s); if(e) e.readOnly=!canVal; });
  $$('#valVasInputs .valVas').forEach(e=>e.readOnly=!canVal);
  openModal($('#valModal'));
}
// 4A (owner 2026-10-04): in-flight lock — sa sandaling pindutin ang Approve O Reject,
// parehong button ay naka-disable hanggang matapos ang request; ang double-click ay
// hindi na makagagawa ng pangalawang epektibong desisyon. Sa failure, bumabalik ang
// mga button (buo ang modal/data — Phase 2B behavior) para ligtas ang retry.
async function decideValidation(jobId,approve){
  const _bA=$('#valApprove'), _bR=$('#valReject');
  if(_bA&&_bA.disabled) return;   // may tumatakbo nang desisyon — balewalain ang sunod na click
  if(_bA)_bA.disabled=true; if(_bR)_bR.disabled=true;
  try{ await decideValidationInner(jobId,approve); }
  finally{ if(_bA)_bA.disabled=false; if(_bR)_bR.disabled=false; }
}
async function decideValidationInner(jobId,approve){
  if(!dashCanEdit('validation')){ showToast('Validation is GC-only'); return; }
  const j=valJobs.find(x=>x.id===jobId)||{};
  const u=window.dashUser||{}; const who=u.display_name||u.username||'Validator';   // sino ang nag-desisyon
  let body, rejReason='';
  if(approve){
    // 🚨 100% DUPLICATE (owner 2026-09-26): superadmin lang ang makaka-approve.
    if(valDupTop==='pending'){ showToast('Duplicate check still running — wait a second and try again'); return; }
    if(valDupTop && valDupTop.blocked && valDupTop.maxPct>=100){
      if(!u.is_super){ showToast('🚨 100% duplicate of '+valDupTop.id+' — only the SUPERADMIN can approve this order'); return; }
      if(!confirm(`🚨 This order is a 100% DUPLICATE of ${valDupTop.id}.\n\nApprove anyway as Superadmin?`)) return;
      // Itatala LANG pagkatapos kumpirmahin ng server ang approve (Phase 2B) — dati ay
      // naisusulat ito kahit pumalya ang mismong PATCH.
      var superDupNote=`Approved despite 100% duplicate of ${valDupTop.id} by ${who} (Superadmin)`;
    }
    const jo=normJO($('#valJONum').value), ibas=($('#valIbas').value||'').trim();   // JO-NORM: canonical bago ang check AT ang write
    if(!jo){ showToast('Enter the JO Number before validating'); $('#valJONum').focus(); return; }
    if(!ibas){ showToast('Enter the IBAS Number before validating'); $('#valIbas').focus(); return; }
    if(await joTaken(jo,jobId)){ showToast('JO Number already used by another job order'); $('#valJONum').focus(); return; }
    // Intake approval assigns JO/IBAS + records approval time, but does NOT mark QA-validated.
    // QA validation (proof-photo review on the QA Validation page) is a separate, manual step.
    // validated_by records WHO approved this at intake (was previously left blank here).
    body={status:'pending', validated_at:new Date().toISOString(), updated_at:new Date().toISOString(), load_date:manilaToday(), job_order_no:jo, ibass_acct_no:ibas, validated_by:who};
    if(j.play_type==='2-PLAY'){
      const vs=$$('.valVas').map(i=>i.value.trim());
      if(!vs.length||vs.some(x=>!x)){ showToast('Enter all VAS Number(s) — required for 2-PLAY'); return; }
      body.vas_no=vs.join(', ');
    }
  } else {
    rejReason=($('#valReason').value||'').trim();
    // validated_by here = who handled this order in validation (the rejecter); shown in the Rejected panel.
    body={status:'rejected', updated_at:new Date().toISOString(), validated_by:who, special_note:(rejReason?('REJECTED: '+rejReason):'REJECTED')};
  }
  try{
    // 4B-2 (owner 2026-10-05): cross-user concurrency — ang desisyon ay tatanggapin LANG
    // kung ang JO ay nasa for_validation PA RIN at hindi soft-deleted, kaya hindi na
    // mapapatungan ng stale na Validator session ang desisyon ng iba (o maibabalik sa
    // pending ang na-assign nang JO). return=representation + select=id ang TOTOONG
    // patunay ng bilang ng na-update na row: ang dating return=minimal ay 204 kahit
    // ZERO rows ang na-match, kaya mukhang success ang talo sa karera.
    const _r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}&status=eq.for_validation&deleted_at=is.null&select=id`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify(body)});
    await reqOk(_r, approve?'Approve':'Reject');
    const _rows=await _r.json().catch(()=>null);
    if(!Array.isArray(_rows)) throw new Error('server did not return a confirmation — refusing to treat as success');
    if(_rows.length===0){
      // CONFLICT — ibang validator/proseso na ang nauna, o wala na sa for_validation ang JO.
      // WALANG success history/push/toast/superDupNote; isara ang stale modal at mag-reconcile.
      showToast('⚠ '+jobId+' was already changed by another validator — refreshing the queue.');
      closeModals(); renderValidation();
      try{ refreshValBadge(); }catch(_e){}
      try{ if(window.AHBACloud&&window.AHBACloud.refreshNow) window.AHBACloud.refreshNow(); }catch(_e){}
      return;
    }
    if(_rows.length!==1) throw new Error('server reported '+_rows.length+' rows changed for one JO — refusing to treat as success');
    if(typeof superDupNote!=='undefined' && superDupNote) histLog(jobId,superDupNote);
    // GC approver remark (GC console only) — save if the validator typed one on approve. Non-fatal.
    if(approve && isGcConsole()){ const _gnv=(($('#valGcNote')&&$('#valGcNote').value)||'').trim(); if(_gnv){ try{ await saveApproverNote(jobId,_gnv); gcNoteIds.add(jobId); }catch(_e){} } }
    // Append-only audit line so the JO Detail history shows WHO approved/rejected and when.
    histLog(jobId, approve
      ? `Approved at intake by ${who} (JO ${body.job_order_no} · IBAS ${body.ibass_acct_no})`
      : `Rejected by ${who}${rejReason?': '+rejReason:''}`);
    // Phone push sa encoder (sales agent) — lalabas kahit sarado ang app; console-encoded
    // JOs have no phone subscription so the send is a harmless no-op.
    if(j.created_by) pushNotify(approve
      ? {team:j.created_by, title:'✅ JO approved', body:`${j.subscriber||jobId} · JO ${body.job_order_no}`}
      : {team:j.created_by, title:'❌ JO rejected', body:`${j.subscriber||jobId}${rejReason?' — '+rejReason:''}`});
    closeModals(); showToast(approve?`${jobId} approved → sent to dispatch`:`${jobId} rejected`); renderValidation();
  }catch(e){
    // JO-NORM: ang unique-index rejection (23505/409 duplicate key) ay HINDI ipinapakita
    // bilang raw database error — malinaw na mensahe, buo ang modal at data, ligtas ang retry.
    if(approve && /duplicate key|jobs_job_order_no_uniq|23505/i.test(e.message||'')){
      var _dj=normJO(($('#valJONum')||{}).value);
      showToast('JO Number '+_dj+' is already being used by another job order. Please enter a different JO Number.');
      try{ $('#valJONum').focus(); }catch(_e){}
      return;
    }
    showToast('❌ '+(approve?'APPROVE':'REJECT')+' did not save — '+e.message+' — nothing was changed; try again.');
  }
}

// ---------- Accounts (technician login accounts) ----------
async function fetchTechnicians(){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/technicians?select=*&order=username.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    return r.ok?await r.json():[];
  }catch(e){return[]}
}
let agentNames={};
// Only username + display_name are needed for the agent label — pull just those (≈4 KB)
// instead of the full technicians row (≈35 KB). fetchTechnicians() stays select=* for its
// other callers; this path no longer drags the whole record on every Validator render.
async function loadAgentNames(){ try{ const r=await fetch(`${SUPA_URL}/rest/v1/technicians?select=username,display_name&order=username.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); const ts=r.ok?await r.json():[]; agentNames={}; ts.forEach(t=>agentNames[t.username]=t.display_name||''); }catch(e){} return agentNames; }
const agentLabel=u=>u?(u+(agentNames[u]?(' · '+agentNames[u]):'')):'—';
// Who submitted this order: for a SUBCON-encoded load show the subcontractor (🏢 name);
// for AHBA/GC loads keep the sales agent. Falls back to the sales agent if the org isn't resolved.
function encoderLabel(j){
  const oid=j&&j.org_id;
  if(oid && gcOrgId && oid!==gcOrgId && orgById[oid]){ const o=orgById[oid]; return '🏢 '+(o.name||o.code||'Subcon'); }
  // Console/Import encodes: ipakita ang MISMONG console user na nag-encode (encoded_by,
  // owner 2026-09-24) para ma-monitor kung kanino galing ang JO — hindi na "CONSOLE" lang.
  if(j && /^(CONSOLE|IMPORT)$/i.test(String(j.created_by||'')) && j.encoded_by)
    return '🖥 '+String(j.created_by).toUpperCase()+' · '+j.encoded_by;
  return agentLabel(j&&j.created_by);
}
// The GC Validator stores the rejection reason in special_note as "REJECTED: <reason>".
function rejectionReason(j){ const s=((j&&j.special_note)||'').trim(); if(/^REJECTED/i.test(s)) return s.replace(/^REJECTED:?\s*/i,'').trim()||'No reason given'; return s; }
// Every validation decision leaves a history line: "[Aug 5, 2:14 PM] Rejected by X: reason"
// or "[Aug 5, 2:14 PM] Approved at intake by X (JO ... · IBAS ...)". Parse them all so we
// can show WHO FIRST checked a JO and what their remarks were (plus the latest, if different).
function valChecks(j){
  const out=[];
  String((j&&j.history)||'').split('\n').forEach(ln=>{
    const m=ln.match(/^\[([^\]]+)\]\s+(Rejected by|Approved at intake by)\s+(.+)$/i);
    if(!m) return;
    const rej=/^Rejected/i.test(m[2]); let who=m[3].trim(), remarks='';
    if(rej){ const i=who.indexOf(':'); if(i>=0){ remarks=who.slice(i+1).trim(); who=who.slice(0,i).trim(); } remarks=remarks||'No reason given'; }
    else { who=who.replace(/\s*\(JO .*$/i,'').trim(); remarks='APPROVED → sent to dispatch'; }
    out.push({when:m[1], who, remarks});
  });
  // Old records from before the audit line existed: fall back to validated_by + special_note.
  if(!out.length && j && j.validated_by) out.push({when:(j.validated_at?fmtWhen(j.validated_at):''), who:j.validated_by, remarks:rejectionReason(j)||'—'});
  return out;
}
// Banner HTML for the Edit&resubmit form and the Validator review modal (GC and Subcon alike).
function valCheckBanner(j,title){
  const cs=valChecks(j); if(!cs.length) return '';
  const f=cs[0], l=cs[cs.length-1];
  let h=`<div class="vfc-t">🔎 ${title}</div>`
    +`<div class="vfc-row"><b>First checked for validation by:</b> ${esc(f.who)}${f.when?` <span class="vfc-when">· ${esc(f.when)}</span>`:''}</div>`
    +`<div class="vfc-row"><b>JO remarks:</b> ${esc(f.remarks)}</div>`;
  if(cs.length>1) h+=`<div class="vfc-row vfc-sep"><b>Latest check by:</b> ${esc(l.who)}${l.when?` <span class="vfc-when">· ${esc(l.when)}</span>`:''}</div>`
    +`<div class="vfc-row"><b>Latest remarks:</b> ${esc(l.remarks)}</div>`;
  return `<div class="val-first-check">${h}</div>`;
}
// Current user's own org (from the JWT app_metadata) — used to scope own-org-only views (e.g. Remittance).
function myOrgId(){ try{ return (JSON.parse(atob(dashTok().split('.')[1])).app_metadata||{}).org_id||''; }catch(_){ return ''; } }
const TZ='Asia/Manila';
const manilaToday=()=>new Date().toLocaleDateString('en-CA',{timeZone:TZ});
function fmtWhen(s){if(!s)return'—';return new Date(s).toLocaleString('en-PH',{timeZone:TZ,month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function fmtTime(s){if(!s)return'—';return new Date(s).toLocaleTimeString('en-PH',{timeZone:TZ,hour:'numeric',minute:'2-digit'})}
function fmtDur(inTs,outTs){if(!inTs)return'—';const end=outTs?new Date(outTs):new Date();let mins=Math.max(0,Math.round((end-new Date(inTs))/60000));const h=Math.floor(mins/60),m=mins%60;return `${h}h ${String(m).padStart(2,'0')}m`}
async function renderAccounts(){
  const body=$('#accountsBody'); if(!body)return;
  body.innerHTML=`<tr><td colspan="6" class="empty-cell">Loading accounts…</td></tr>`;
  let rows=await fetchTechnicians();
  if(!rows.length){
    // fall back to the 20 known accounts if the table isn't set up yet
    rows=teams.map(t=>({username:t.name,email:`${t.name.toLowerCase()}@ahbafield.app`,area:t.area,must_change:true,last_login:null,password_changed_at:null,role:'technician'}));
  }
  const lim=accessIsDispatcherOnly();
  // dispatchers: technician role lang (dating gawi); ang 'techreset' grant = LAHAT ng
  // FieldOps/mobile accounts (tech, sales, security, QA inspector) — console users ay
  // hinding-hindi lalabas dito (dashboard_users ang mga iyon, hindi technicians).
  if(lim && !hasTechResetGrant(window.dashUser)) rows=rows.filter(r=>(r.role||'technician')==='technician');
  $('#accountTotal').textContent=rows.length;
  $('#accountActive').textContent=rows.filter(r=>!r.must_change).length;
  $('#accountPending').textContent=rows.filter(r=>r.must_change).length;
  $('#accountSignedIn').textContent=rows.filter(r=>r.last_login).length;
  body.innerHTML=rows.map(r=>{
    const status=r.must_change?'<span class="status pending">Needs setup</span>':'<span class="status completed">Active</span>';
    const acts=lim
      ? `<div class="row-actions"><button class="assign-btn" data-reset="${r.username}" data-email="${r.email||''}">Reset PW</button></div>`
      : `<div class="row-actions"><button class="assign-btn" data-reset="${r.username}" data-email="${r.email||''}">Reset PW</button><button class="assign-btn" data-areatech="${r.username}" data-area="${(r.area||'').replace(/"/g,'&quot;')}">Area</button><button class="assign-btn" data-renametech="${r.username}">Rename</button><button class="assign-btn" style="color:#c2503a;border-color:#f0c3ba" data-deltech="${r.username}">Delete</button></div>`;
    return `<tr><td><strong>${esc(r.username)}</strong></td><td>${esc(r.email||'—')}</td><td>${esc(r.area||'—')}</td><td>${status}</td><td>${fmtWhen(r.last_login)}</td><td>${r.must_change?'<span style="color:#9aa6a2">default</span>':fmtWhen(r.password_changed_at)}</td><td>${acts}</td></tr>`;
  }).join('');
  $$('#accountsBody [data-reset]').forEach(b=>b.onclick=()=>openReset(b.dataset.reset,b.dataset.email));
  $$('#accountsBody [data-renametech]').forEach(b=>b.onclick=()=>renameTechUser(b.dataset.renametech));
  $$('#accountsBody [data-deltech]').forEach(b=>b.onclick=()=>deleteTechUser(b.dataset.deltech));
  $$('#accountsBody [data-areatech]').forEach(b=>b.onclick=()=>editTechArea(b.dataset.areatech, b.dataset.area));
}
// Edit the area of a MOBILE/field account (technicians.area) — allowed for console users via RLS.
// Field team location — structured edit (City QC only · District 1-6 · Team SLI/SLR/OSP · Type SDU/MDU). Any console user.
async function saveTeamLocation(code){
  const city='Quezon City';
  const district=$('#tdLocDistrict')?.value||'';
  const team=$('#tdLocTeam')?.value||'';
  const unit=$('#tdLocUnit')?.value||'';
  const area=[city, district?('District '+district):'', team, unit].filter(Boolean).join(' · ');
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/technicians?username=eq.${encodeURIComponent(code)}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({loc_city:city,loc_district:district||null,loc_team:team||null,loc_unit:unit||null,area,updated_at:new Date().toISOString()})});
    if(!r.ok){ let d=''; try{d=(await r.text()).slice(0,140);}catch(e){} throw new Error('HTTP '+r.status+(d?' — '+d:'')); }
    const t=teams.find(x=>x.code===code); if(t){ t.loc_city=city; t.loc_district=district; t.loc_team=team; t.loc_unit=unit; t.area=area; }
    showToast(code+' location updated');
    renderTeams($('#teamSearch')?.value||'');
    openTeamDetail(code);   // refresh the modal with saved values
  }catch(e){ showToast('Location update failed: '+e.message); }
}
async function editTechArea(username, current){
  const a=prompt(`Area for ${username}:`, current||'');
  if(a===null) return;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/technicians?username=eq.${encodeURIComponent(username)}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({area:a.trim(),updated_at:new Date().toISOString()})});
    if(!r.ok){ let d=''; try{d=(await r.text()).slice(0,120);}catch(e){} throw new Error('HTTP '+r.status+(d?' — '+d:'')); }
    showToast(`${username} area updated`);
    renderAccounts();
  }catch(e){ showToast('Area update failed: '+e.message); }
}
// Superadmin: rename a MOBILE/field account (username == team code; cascades to records).
async function renameTechUser(username){
  let nu=(prompt(`New username for mobile account "${username}" (e.g. AHBA_SLI021):`,username)||'').trim().toUpperCase();
  if(!nu||nu===username) return;
  if(!/^[A-Z0-9._-]{3,}$/.test(nu)){ showToast('Username: 3+ chars, letters/numbers/._- only (no spaces).'); return; }
  if(!confirm(`Rename "${username}" → "${nu}"?\nNew login: ${nu.toLowerCase()}@ahbafield.app\nRecords (jobs, attendance, expenses, etc.) will follow the new code.`)) return;
  if(!await confirmActorPassword()) return;
  try{
    await callAdminFn({action:'rename',target:'tech',username,new_username:nu});
    showToast(`${username} → ${nu}. New login: ${nu.toLowerCase()}@ahbafield.app`);
    renderAccounts();
  }catch(e){ showToast('Rename failed: '+e.message); }
}
// Superadmin: permanently delete a MOBILE/field account (login + profile).
async function deleteTechUser(username){
  if(!confirm(`Permanently DELETE mobile account "${username}"?\nTheir login and profile will be removed. Old records will remain in history. This cannot be undone.`)) return;
  if(!await confirmActorPassword()) return;
  try{
    await callAdminFn({action:'delete',target:'tech',username});
    showToast(`${username} deleted.`);
    renderAccounts();
  }catch(e){ showToast('Delete failed: '+e.message); }
}
function openReset(username,email){
  $('#resetUser').textContent=username;
  $('#resetEmail').textContent=email||`${username.toLowerCase()}@ahbafield.app`;
  if($('#resetNewPw'))$('#resetNewPw').value='';
  openModal($('#resetModal'));
}
async function resetNow(){
  const username=$('#resetUser').textContent.trim();
  const np=($('#resetNewPw').value||'').trim();
  if(np.length<8){showToast('Temporary password must be at least 8 characters');return}
  if(!await confirmActorPassword()) return;
  const btn=$('#resetNow'); btn.disabled=true; btn.textContent='Resetting…';
  try{
    await callAdminFn({action:'reset',target:'tech',username,new_password:np});
    closeModals(); showToast(`${username} reset (by you). They must set a new password on next login.`);
    if($('#accessPage')?.classList.contains('active')) renderAccounts();
  }catch(e){
    const m=/Failed to fetch|NetworkError/i.test(e.message)?'Reset service not reachable — is the admin-reset function deployed?':e.message;
    showToast('Reset failed: '+m);
  }
  btn.disabled=false; btn.textContent='Reset now';
}

// ---------- Attendance (time-in / time-out) ----------
async function fetchAttendance(from,to){
  if(to==null) to=from;   // back-compat: single-date callers
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/attendance?select=*&work_date=gte.${from}&work_date=lte.${to}&order=work_date.desc,time_in.desc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    return r.ok?await r.json():[];
  }catch(e){return[]}
}
async function renderAttendance(){
  const body=$('#attendanceBody'); if(!body)return;
  // Date RANGE: #attDate = From, #attDateTo = To. Both default to today (single-day view).
  // (Re)wire onchange on every render so BOTH the daily log and the security gate-out log
  // follow the selected range even after a refresh, when the fields already have a value.
  const fromEl=$('#attDate'), toEl=$('#attDateTo');
  if(fromEl){ if(!fromEl.value) fromEl.value=manilaToday(); fromEl.onchange=renderAttendance; }
  if(toEl){ if(!toEl.value) toEl.value=(fromEl?fromEl.value:manilaToday()); toEl.onchange=renderAttendance; }
  let from=fromEl?fromEl.value:manilaToday(), to=toEl?toEl.value:from;
  if(from&&to&&to<from){ const t=from; from=to; to=t; }   // tolerate reversed range
  body.innerHTML=`<tr><td colspan="6" class="empty-cell">Loading…</td></tr>`;
  const rows=await fetchAttendance(from,to);
  const open=rows.filter(r=>!r.time_out).length, closed=rows.filter(r=>r.time_out).length;
  let totalMin=0; rows.forEach(r=>{if(r.time_in){const end=r.time_out?new Date(r.time_out):new Date();totalMin+=Math.max(0,(end-new Date(r.time_in))/60000)}});
  $('#attIn').textContent=open; $('#attOut').textContent=closed; $('#attTotal').textContent=rows.length;
  $('#attHours').textContent=`${Math.floor(totalMin/60)}h ${String(Math.round(totalMin%60)).padStart(2,'0')}m`;
  if(!rows.length){body.innerHTML=`<tr><td colspan="6" class="empty-cell">No time records for the selected range.</td></tr>`;return}
  body.innerHTML=rows.map(r=>{
    const status=r.time_out?'<span class="status completed">Timed out</span>':'<span class="status en-route">Timed in</span>';
    const acctFree=(!r.time_out && r.work_account)
      ? ` <span style="color:#647571">· ${r.work_account}</span> <button class="assign-btn" data-freeacct="${(r.work_account||'').replace(/"/g,'&quot;')}" style="margin-left:6px;color:#a4690f;border-color:#f0d9a8">Free account</button>`
      : '';
    const signOff=(!r.time_out && window.dashUser && window.dashUser.is_super)
      ? ` <button class="assign-btn" data-signoff="${(r.username||'').replace(/"/g,'&quot;')}" style="margin-left:6px;color:#c2503a;border-color:#f0c4b9">Sign off</button>`
      : '';
    return `<tr><td><strong>${esc(r.username)}</strong></td><td>${r.work_date}</td><td>${fmtTime(r.time_in)}</td><td>${r.time_out?fmtTime(r.time_out):'—'}</td><td>${fmtDur(r.time_in,r.time_out)}</td><td>${status}${acctFree}${signOff}</td></tr>`;
  }).join('');
  $$('#attendanceBody [data-freeacct]').forEach(b=>b.onclick=()=>freeWorkAccount(b.dataset.freeacct));
  $$('#attendanceBody [data-signoff]').forEach(b=>b.onclick=()=>forceSignOff(b.dataset.signoff));
  // Locked work accounts panel — all accounts currently held by a timed-in team
  const locked=[...new Set(rows.filter(r=>!r.time_out && r.work_account).map(r=>r.work_account))];
  const lp=$('#lockedAcctsPanel'), lc=$('#lockedAccts');
  if(lp&&lc){
    if(locked.length){
      lp.style.display='';
      lc.innerHTML=locked.map(acc=>{ const who=rows.find(r=>!r.time_out&&r.work_account===acc); return `<span style="display:inline-flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:10px;padding:7px 10px;font-size:11px"><b>${acc}</b><span style="color:#8a9894">${who?who.username:''}</span><button class="assign-btn" data-freeacct="${acc.replace(/"/g,'&quot;')}" style="color:#a4690f;border-color:#f0d9a8">Free</button></span>`; }).join('');
      $$('#lockedAccts [data-freeacct]').forEach(b=>b.onclick=()=>freeWorkAccount(b.dataset.freeacct));
    } else { lp.style.display='none'; lc.innerHTML=''; }
  }
  attRows=rows;            // keep for export
  renderGateLog(from,to);
}
// Release a locked work account (clear it from all open attendance rows today) so another team can use it.
async function freeWorkAccount(account){
  if(!account) return;
  if(!confirm(`Free work account "${account}"?\nIt will be released for another team to use. The current user is NOT timed out — only their account selection is cleared.`)) return;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/attendance?work_account=eq.${encodeURIComponent(account)}&time_out=is.null`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({work_account:null})});
    if(!r.ok){ let d=''; try{d=(await r.text()).slice(0,120);}catch(e){} throw new Error('HTTP '+r.status+(d?' — '+d:'')); }
    showToast(`Account "${account}" freed — now available for another team.`);
    renderAttendance();
  }catch(e){ showToast('Free failed: '+e.message); }
}
// Superadmin: force sign-off a technician who is still timed in (e.g. forgot to sign off).
// Sets time-out NOW and frees their work account; the day's attendance record is closed.
async function forceSignOff(username){
  if(!(window.dashUser&&window.dashUser.is_super)){ showToast('Superadmin only'); return; }
  if(!username) return;
  if(!confirm(`Force sign-off ${username}?\n\nThis will time them out NOW and free their work account. Use this if the technician forgot to sign off.`)) return;
  if(!await confirmActorPassword()) return;
  try{
    const now=new Date().toISOString();
    const r=await fetch(`${SUPA_URL}/rest/v1/attendance?username=eq.${encodeURIComponent(username)}&time_out=is.null`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({time_out:now, work_account:null})});
    if(!r.ok){ let d=''; try{d=(await r.text()).slice(0,120);}catch(e){} throw new Error('HTTP '+r.status+(d?' — '+d:'')); }
    showToast(`${username} signed off (by Superadmin) — account freed.`);
    renderAttendance();
  }catch(e){ showToast('Sign-off failed: '+e.message); }
}
// ---- Security gate-out / vehicle log (on the Attendance page) ----
let attRows=[], gateRows=[];
async function renderGateLog(from,to){
  if(to==null) to=from;   // back-compat: single-date callers
  const body=$('#gateBody'); if(!body)return;
  body.innerHTML=`<tr><td colspan="9" class="empty-cell">Loading…</td></tr>`;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/gate_logs?select=*&work_date=gte.${from}&work_date=lte.${to}&order=work_date.asc,checked_at.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    gateRows=r.ok?await r.json():[];
  }catch(e){ gateRows=[]; }
  const ok=gateRows.filter(g=>g.crew_ok).length, disc=gateRows.length-ok;
  const set=(id,v)=>{const el=$(id);if(el)el.textContent=v};
  set('#gateCount',gateRows.length); set('#gateOk',ok); set('#gateDisc',disc);
  set('#gateFirst', gateRows.length?fmtTime(gateRows[0].checked_at):'—');
  if(!gateRows.length){ body.innerHTML=`<tr><td colspan="9" class="empty-cell">No gate-out records for the selected range.</td></tr>`; return; }
  body.innerHTML=gateRows.map(g=>{
    const crew=[g.crew_tech1,g.crew_tech2].filter(Boolean).join(', ');
    const isIn=(g.gate_type==='incoming');
    const typeBadge=isIn?'<span class="status assigned">IN</span>':'<span class="status completed">OUT</span>';
    const okb=isIn?'—':(g.crew_ok?'<span class="status completed">OK</span>':`<span class="status pending">Diff</span>`);
    const rem=isIn?(g.vehicle_remarks||''):(g.crew_remarks||'');
    const odoFuel=`${g.odometer!=null?g.odometer:'—'}${g.fuel_level?(' · '+g.fuel_level):''}`;
    return `<tr><td><strong>${fmtTime(g.checked_at)}</strong> ${typeBadge}</td><td><strong>${g.team||'—'}</strong></td><td>${esc(g.account||'—')}</td><td><strong>${esc(g.plate_no||'—')}</strong></td><td>${odoFuel}</td><td>${esc(g.crew_driver||'—')}</td><td>${esc(crew||'—')}</td><td>${okb}${rem?` <span style="color:#c2503a;font-size:9px">${esc(rem)}</span>`:''}</td><td>${esc(g.security_user||'—')}</td></tr>`;
  }).join('');
}
// All exported VALUES are forced UPPERCASE (keys/headers unchanged); numbers/blanks untouched.
function upperRows(rows){ return (rows||[]).map(r=>{ const o={}; for(const k in r){ const v=r[k]; o[k]=(typeof v==='string')?v.toUpperCase():v; } return o; }); }
async function exportAttendance(){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  if(!attRows.length){showToast('Nothing to export');return}
  const from=$('#attDate')?.value||manilaToday(), to=$('#attDateTo')?.value||from;
  const label=(from===to)?from:`${from}_to_${to}`;
  const rows=attRows.map(r=>({'TECHNICIAN':r.username,'DATE':r.work_date,'TIME IN':r.time_in?fmtWhen(r.time_in):'','TIME OUT':r.time_out?fmtWhen(r.time_out):'','HOURS':fmtDur(r.time_in,r.time_out),'STATUS':r.time_out?'Timed out':'Timed in','ACCOUNT':r.work_account||'','DRIVER':r.crew_driver||'','TECH 1':r.crew_tech1||'','TECH 2':r.crew_tech2||''}));
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(upperRows(rows)),'Attendance');
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'}); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'})); a.download=`AHBA_attendance_${label}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
  showToast('Attendance exported');
}
async function exportGateLog(){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  if(!gateRows.length){showToast('No vehicle log to export');return}
  const date=$('#attDate')?.value||manilaToday(), to=$('#attDateTo')?.value||date;
  const label=(date===to)?date:`${date}_to_${to}`;
  const rows=gateRows.map(g=>({'TIME':fmtWhen(g.checked_at),'TYPE':(g.gate_type==='incoming'?'INCOMING':'OUTGOING'),'TEAM':g.team||'','ACCOUNT':g.account||'','PLATE NO.':g.plate_no||'','ODOMETER (KM)':(g.odometer!=null?g.odometer:''),'FUEL':g.fuel_level||'','DRIVER':g.crew_driver||'','TECH 1':g.crew_tech1||'','TECH 2':g.crew_tech2||'','CREW OK':(g.gate_type==='incoming'?'':(g.crew_ok?'YES':'NO')),'CREW REMARKS':g.crew_remarks||'','VEHICLE REMARKS':g.vehicle_remarks||'','VALIDATED BY':g.security_user||'','DATE':g.work_date||date}));
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(upperRows(rows)),'Vehicle log');
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'}); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'})); a.download=`AHBA_vehicle_log_${label}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
  showToast('Vehicle log exported');
}

// ---------- Completed jobs · proof photos · validation · export ----------
const photoBase = p => `${SUPA_URL}/storage/v1/object/public/job-photos/${p}`;
let compJobs=[], compPhotos={};
// QA Validation list (owner 2026-10-22): completed THAT DAY, or returned to the team (backjob, qa-05h) and not yet re-completed.
// The day is filtered on the SERVER (Manila range) so we never hit the 1000-row cap; completed_at is KEPT on a return, so a returned
// JO stays on its day; older rows without completed_at fall back to updated_at.
function completedQuery(date){
  const s=(date+'T00:00:00+08:00').replace('+','%2B'), e=(date+'T23:59:59.999+08:00').replace('+','%2B');
  const day=`or(and(completed_at.gte.${s},completed_at.lte.${e}),and(completed_at.is.null,updated_at.gte.${s},updated_at.lte.${e}))`;
  const state=`or(status.eq.completed,and(status.eq.in-progress,qa_returned_at.not.is.null,qa_return_resolved_at.is.null))`;
  return `and=(${day},${state})&select=*&order=updated_at.desc&limit=2000`;
}
async function fetchCompleted(date){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?${completedQuery(date)}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok){ try{ fetchCompleted._err='HTTP '+r.status+' — '+(await r.text()).slice(0,140); }catch(_){ fetchCompleted._err='HTTP '+r.status; } return []; }
    fetchCompleted._err=''; return await r.json();
  }catch(e2){ fetchCompleted._err=String(e2&&e2.message||e2); return[]; }
}
async function fetchPhotosFor(ids){
  const m={}; if(!ids.length)return m;
  const unique=[...new Set(ids.map(String))];
  unique.forEach(id=>{m[id]=[];});
  for(let start=0;start<unique.length;start+=100){
    const q=unique.slice(start,start+100).map(encodeURIComponent).join(',');
    for(let offset=0;;offset+=1000){
      const r=await fetch(`${SUPA_URL}/rest/v1/job_photos?select=id::text,job_id,path,label,created_at,team,org_id&job_id=in.(${q})&order=id.asc&limit=1000&offset=${offset}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
      await reqOk(r,'Load JO photos'); const rows=await r.json();
      if(!Array.isArray(rows))throw new Error('Photo list was unreadable');
      rows.forEach(x=>{(m[x.job_id]=m[x.job_id]||[]).push({id:String(x.id),path:x.path,label:x.label||'',created_at:x.created_at,team:x.team,org_id:x.org_id});});
      if(rows.length<1000)break;
    }
  }
  return m;
}
function qaPhotoText(value){ return String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function qaCorrectionClient(){ return QaPhotoCorrections.createClient({url:SUPA_URL,key:SUPA_KEY,token:dashTok}); }
function renderQaPhotoTiles(container,job,photos){
  if(!container)return;
  const gcOnly=(typeof isGcConsole==='function')&&isGcConsole();   // owner 2026-10-13: GC organization only (other orgs pending)
  const mayCorrect=gcOnly&&!!(window.QaPhotoCorrections&&QaPhotoCorrections.canReplace(window.dashUser));
  const mayReadHistory=gcOnly&&!!(window.QaPhotoCorrections&&QaPhotoCorrections.canViewHistory?.(window.dashUser));
  container.innerHTML=photos.length?photos.map((p,i)=>{
    const label=qaPhotoText(p.label||('Photo '+(i+1))), url=qaPhotoText(photoBase(p.path));
    return `<div class="qa-proof-tile"><a class="ph" href="${url}" target="_blank" rel="noopener" title="${label}"><img src="${url}" alt="${label}" loading="lazy"><span class="qa-proof-label">${label}</span></a>${(mayCorrect||mayReadHistory)&&p.id?`<div class="qa-proof-actions">${mayCorrect?`<button type="button" class="assign-btn" data-qa-replace="${i}">Replace this photo</button>`:''}${mayReadHistory?`<button type="button" class="assign-btn" data-qa-history="${i}">History</button>`:''}</div>`:''}</div>`;
  }).join(''):'<div class="none">No photos uploaded for this job.</div>';
  container.querySelectorAll('[data-qa-replace]').forEach(b=>b.onclick=()=>openQaPhotoReplacement(job,photos[Number(b.dataset.qaReplace)]));
  container.querySelectorAll('[data-qa-history]').forEach(b=>b.onclick=()=>openQaPhotoHistory(job,photos[Number(b.dataset.qaHistory)]));
  const tileLbItems=photos.map((p,i)=>({url:photoBase(p.path),label:p.label||('Photo '+(i+1)),name:job&&job.subscriber}));
  container.querySelectorAll('.ph').forEach((a,i)=>a.onclick=e=>{e.preventDefault();openLightbox(tileLbItems,i);});
}
async function openQaPhotoReplacement(job,photo){
  if(!isGcConsole()||!window.QaPhotoCorrections||!QaPhotoCorrections.canReplace(window.dashUser)){showToast('"QA Photo Fix" Edit access (GC console) is required');return;}
  if(!photo||!photo.id){showToast('Reload the selected photo first');return;}
  let current;
  try{ current=await fetchFullJob(job.id); if(!current)throw new Error('JO could not be loaded'); }catch(e){showToast(e.message);return;}
  let dlg=document.getElementById('qaCorrectionModal');
  if(!dlg){dlg=document.createElement('dialog');dlg.id='qaCorrectionModal';dlg.className='modal';document.body.appendChild(dlg);}
  dlg.innerHTML='<div class="modal-head"><div><span class="eyebrow">QA · PHOTO CORRECTION</span><h2>Replace this photo</h2><p id="qaCorrectionTarget"></p></div></div><div class="qa-correction-body"><div class="qa-correction-preview"><div><strong>Current photo</strong><img id="qaCorrectionOld" alt="Current selected proof"></div><div><strong>Replacement preview</strong><img id="qaCorrectionNew" alt="Replacement preview" hidden></div></div><label class="field"><span>Replacement image (JPG, PNG or WebP; up to 10 MB)</span><input id="qaCorrectionFile" type="file" accept="image/jpeg,image/png,image/webp"></label><label class="field"><span>Reason for correction</span><textarea id="qaCorrectionReason" rows="3" maxlength="2000" required></textarea></label><p>Original and replacement history are kept. This JO will require QA review.</p><p id="qaCorrectionError" role="alert" class="qa-correction-error"></p></div><div class="modal-actions"><button type="button" class="secondary-btn" id="qaCorrectionCancel">Cancel</button><button type="button" class="primary-btn" id="qaCorrectionSave">Save replacement</button></div>';
  dlg.querySelector('#qaCorrectionTarget').textContent=current.id+' · '+(photo.label||'Selected photo');
  dlg.querySelector('#qaCorrectionOld').src=photoBase(photo.path);
  const fileInput=dlg.querySelector('#qaCorrectionFile'), reason=dlg.querySelector('#qaCorrectionReason'), error=dlg.querySelector('#qaCorrectionError'), save=dlg.querySelector('#qaCorrectionSave'), cancel=dlg.querySelector('#qaCorrectionCancel');
  let previewUrl='', operation=null, busy=false;
  const releasePreview=()=>{if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl='';}};
  fileInput.onchange=()=>{releasePreview();const file=fileInput.files[0], image=dlg.querySelector('#qaCorrectionNew');image.hidden=!file;if(file){previewUrl=URL.createObjectURL(file);image.src=previewUrl;}error.textContent='';};
  cancel.onclick=()=>{if(!busy)dlg.close();};
  dlg.oncancel=e=>{if(busy)e.preventDefault();};dlg.onclose=releasePreview;
  save.onclick=async()=>{
    if(busy)return;error.textContent='';
    try{
      operation=QaPhotoCorrections.prepareOperation({jobId:current.id,photoId:photo.id,expectedPath:photo.path,expectedReturnedAt:current.qa_returned_at||'',reason:reason.value,file:fileInput.files[0]},operation);
      busy=true;save.disabled=true;cancel.disabled=true;fileInput.disabled=true;reason.disabled=true;save.textContent='Saving…';
      const result=await qaCorrectionClient().submit(operation);
      const updated=result.job||{validated:false,validated_at:null,validated_by:null,qa_returned_at:result.returned_at};
      Object.assign(job,updated);const local=findJob(current.id);if(local)Object.assign(local,updated);const completed=compJobs.find(x=>x.id===current.id);if(completed)Object.assign(completed,updated);
      dlg.close();showToast('Photo replaced — Pending QA review');
      try{
        const list=(await fetchPhotosFor([current.id]))[current.id]||[];compPhotos[current.id]=list;
        const full=await fetchFullJob(current.id);if(full){Object.assign(job,full);if(completed)Object.assign(completed,full);}
        if($('#photoModal')&&$('#photoModal').open&&$('#photoTitle').textContent.startsWith(current.id+' ·'))openGallery(current.id);
        if($('#jdPhotos')&&$('#jdTitle')&&$('#jdTitle').textContent.startsWith(current.id))renderQaPhotoTiles($('#jdPhotos'),job,list);
        if($('#completedPage')&&$('#completedPage').classList.contains('active'))renderCompleted();
      }catch(e){
        delete compPhotos[current.id];
        if($('#photoModal')&&$('#photoModal').open&&$('#photoTitle').textContent.startsWith(current.id+' ·'))openGallery(current.id);
        if($('#jdPhotos')&&$('#jdTitle')&&$('#jdTitle').textContent.startsWith(current.id))$('#jdPhotos').innerHTML='<div class="none">Replacement saved. Reopen this JO to load its current photos.</div>';
        showToast('Replacement saved. Reopen this JO to load its updated photos.');
      }
    }catch(e){error.textContent=e.message||'Photo replacement could not be saved. Your chosen image and reason are kept for retry.';}
    finally{busy=false;save.disabled=false;cancel.disabled=false;fileInput.disabled=false;reason.disabled=false;save.textContent='Save replacement';}
  };
  dlg.showModal();
}
async function openQaPhotoHistory(job,photo){
  let result;try{result=await qaCorrectionClient().history({jobId:job.id,photoId:photo.id});}catch(e){showToast('Photo history: '+e.message);return;}
  let dlg=document.getElementById('qaPhotoHistoryModal');if(!dlg){dlg=document.createElement('dialog');dlg.id='qaPhotoHistoryModal';dlg.className='modal';document.body.appendChild(dlg);}
  dlg.innerHTML='<div class="modal-head"><div><span class="eyebrow">QA · PHOTO HISTORY</span><h2>Photo corrections</h2><p id="qaHistoryTarget"></p></div></div><div class="qa-correction-body" id="qaHistoryRows"></div><div class="modal-actions"><button type="button" class="secondary-btn" id="qaHistoryClose">Close</button></div>';
  dlg.querySelector('#qaHistoryTarget').textContent=job.id+' · '+(photo.label||'Selected photo');
  const rows=Array.isArray(result.revisions)?result.revisions:[];
  dlg.querySelector('#qaHistoryRows').innerHTML=rows.length?rows.map(r=>`<section class="qa-history-item"><strong>${qaPhotoText(r.actor_label||r.actor_id||'Dispatcher')}</strong><span> · ${qaPhotoText(fmtWhen(r.corrected_at))}</span><p>${qaPhotoText(r.reason)}</p><div class="qa-correction-preview">${[['Original',r.old_url],['Replacement',r.new_url]].map(([label,url])=>url?`<a href="${qaPhotoText(url)}" target="_blank" rel="noopener"><strong>${label}</strong><img src="${qaPhotoText(url)}" alt="${label} photo"></a>`:'').join('')}</div></section>`).join(''):'<p>No dispatcher corrections recorded for this photo.</p>';
  dlg.querySelectorAll('.qa-correction-preview').forEach(sec=>{
    const as=[...sec.querySelectorAll('a')];
    const items=as.map(a2=>({url:a2.href,label:(photo.label||'Photo')+' — '+((a2.querySelector('strong')||{}).textContent||''),name:(job&&job.subscriber)||(job&&job.id)}));
    as.forEach((a2,i)=>a2.onclick=e=>{e.preventDefault();openLightbox(items,i);});
  });
  dlg.querySelector('#qaHistoryClose').onclick=()=>dlg.close();dlg.showModal();
}
// Validation cell of the Completed (QA Validation) table — three states (owner 2026-10-22): Pending (+ Validate for editors),
// Returned to team (remarks · by · when; no Validate while the team works on it), Validated. A re-completed return shows a re-submitted note.
function completedValidationCell(j,canEdit){
  const st=(typeof QaSubscriberInfo!=='undefined')?QaSubscriberInfo.returnState(j):'none';
  // ⓘ quick view of why QA returned the JO (owner 2026-12-28) — hover or click; own class so a view-only account can use it too
  const why=(label,soft)=>j.qa_returned_at?`<button type="button" class="wr-link${soft?' soft':''}" data-whyret="${esc(j.id)}">ⓘ ${label}</button>`:'';
  if(j.validated) return `<span class="vbadge yes">Validated</span><div style="font-size:8px;color:#8a9894;margin-top:2px">${j.validated_by?('by '+esc(j.validated_by)):''}${j.validated_at?((j.validated_by?' · ':'')+fmtWhen(j.validated_at)):''}</div>${why('Was returned — why',true)}${canEdit?` <button class="assign-btn" data-unvalidate="${esc(j.id)}" style="margin-top:4px;background:#fff;color:#8a6100;border-color:#ecd9a6" title="Napindot nang hindi sinasadya? Ibalik ang JO sa Pending (kailangan ng dahilan; nakatala sa history ng JO)">↶ Undo validation</button>`:''}`;
  if(st==='returned') return `<span class="vbadge ret" data-whyret="${esc(j.id)}" style="cursor:help">Returned to team</span><div style="font-size:8px;color:#c2503a;margin-top:2px">${esc(j.qa_return_remarks||'')}</div><div style="font-size:8px;color:#8a9894">${j.qa_returned_by?('by '+esc(j.qa_returned_by)):''}${j.qa_returned_at?((j.qa_returned_by?' · ':'')+fmtWhen(j.qa_returned_at)):''}</div>${why('Why returned · missing photos')}`;
  return `<span class="vbadge no">Pending</span>${st==='resubmitted'?`<div style="font-size:8px;color:#1d4f8a;margin-top:2px">re-submitted ${fmtWhen(j.qa_return_resolved_at)}</div>${why('Why it was returned',true)}`:''}${canEdit?` <button class="assign-btn" data-validate="${j.id}" title="Mark this JO compliant (QA validate)">Compliance</button> <button class="assign-btn" data-return="${j.id}" style="background:#fde8e4;color:#c2503a" title="Non-compliant — return this JO to the team (backjob: missing details / photos)">↩ Non Compliance</button>`:''}`;
}
// "Uploaded" mark of the Daily log (owner 2026-12-28): a checkbox the QA Validator ticks once the JO has been uploaded to the client's
// system — a marker only, the console uploads nothing. Only on a Validated JO; rules and the write live in qa-upload-mark.js.
function upMarkOk(){ return typeof QaUploadMark!=='undefined'; }
function upMarkCan(){ return upMarkOk()&&QaUploadMark.canMark(window.dashUser,dashCanEdit('completed')); }
function completedUploadCell(j,canMark){
  if(!QaUploadMark.canShow(j)) return `<td><span class="qum-na" title="Available once the JO is Validated">—</span></td>`;
  const on=QaUploadMark.isOn(j);
  return `<td><label class="qum${on?' on':''}${canMark?'':' ro'}" title="${canMark?(on?'Untick if this JO is not uploaded yet':'Tick once this JO has been uploaded'):'Only a QA Validator can change this mark'}"><input type="checkbox" data-upmark="${esc(j.id)}"${on?' checked':''}${canMark?'':' disabled'}><span>${on?'Uploaded':'Not yet uploaded'}</span></label>${on?`<div class="qum-by">${j.qa_uploaded_by?'by '+esc(j.qa_uploaded_by)+' · ':''}${fmtWhen(j.qa_uploaded_at)}</div>`:''}</td>`;
}
const _upMarkBusy=new Set();
async function setUploadMark(jobId,on,box){
  const U=QaUploadMark, j=compJobs.find(x=>x.id===jobId), back=()=>{ if(box) box.checked=!on; };
  if(!upMarkCan()){ back(); showToast('Only a QA Validator can change the Uploaded mark'); return; }
  if(!j||!U.canShow(j)){ back(); showToast('Only a Validated JO can be marked as uploaded'); return; }
  if(_upMarkBusy.has(jobId)){ back(); return; }
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Console';
  const H={apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'}, id=encodeURIComponent(jobId);
  const fail=async(r)=>{ let t=''; try{ t=(await r.text()).slice(0,140); }catch(_){} return new Error('HTTP '+r.status+(t?' · '+t:'')); };
  _upMarkBusy.add(jobId); if(box) box.disabled=true;
  try{
    await ensureFreshTok(); H.Authorization='Bearer '+dashTok();
    const fr=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id,validated,qa_uploaded_at,qa_uploaded_by,history&id=eq.${id}&limit=1`,{headers:H});
    if(!fr.ok) throw await fail(fr);
    const cur=(await fr.json())[0];
    if(!cur) throw new Error('JO could not be loaded');
    if(!cur.validated){ showToast(`${jobId} is no longer Validated — list reloaded`); renderCompleted(); return; }
    if(!!cur.qa_uploaded_at===on){   // someone else already did the same
      Object.assign(j,{qa_uploaded_at:cur.qa_uploaded_at,qa_uploaded_by:cur.qa_uploaded_by}); paintCompleted();
      showToast(on?`${jobId} was already marked as uploaded${cur.qa_uploaded_by?' by '+cur.qa_uploaded_by:''}`:`${jobId} — the Uploaded mark was already removed`); return;
    }
    const c=U.change(jobId,on,who,new Date().toISOString(),cur.qa_uploaded_by), body={...c.body,history:appendHistory(cur.history,c.history)};
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?${c.filter}&select=id,qa_uploaded_at`,{method:'PATCH',headers:{...H,Prefer:'return=representation'},body:JSON.stringify(body)});
    if(!r.ok) throw await fail(r);
    const rows=await r.json();
    if(!Array.isArray(rows)||rows.length!==1) throw new Error('the JO was not changed (0 rows) — reload and check it');
    Object.assign(j,body); const live=findJob(jobId); if(live) Object.assign(live,{history:body.history});
    showToast(on?`${jobId} marked as UPLOADED (by ${who})`:`${jobId} — Uploaded mark removed`);
    paintCompleted();
  }catch(e){ back(); if(box) box.disabled=false; showToast('❌ The Uploaded mark did not save — '+(e.message||e)); }
  finally{ _upMarkBusy.delete(jobId); }
}
// ⓘ "Why returned" quick view (owner 2026-12-28: "quickview kung bakit rejected ang JO — kung ano ang mali at mga kulang na photo").
// Hover = pop-up beside the row, click = the same card pinned in a dialog (with View photos). Reads only what the page already loaded.
const whyTip={el:null,t:null,wired:false};
function whyDetails(jobId){
  const j=compJobs.find(x=>x.id===jobId); if(!j||typeof QaNonCompliance==='undefined') return null;
  const ph=compPhotos[jobId];
  return QaNonCompliance.whyOf(j,Array.isArray(ph)?ph.map(p=>p.label):null,{orgs:orgById,now:Date.now()});
}
function whyHtml(w){
  return `<div class="wr-h wr-${w.state}">${esc(w.title)}</div><table>${w.rows.map(r=>`<tr><th>${esc(r[0])}</th><td${r[0]==='What is wrong'?' class="wr-bad"':''}>${esc(r[1])}</td></tr>`).join('')}</table>`
    +(w.missing&&w.missing.length?`<div class="wr-miss"><b>Missing photos (${w.missing.length})</b>${w.missing.map(l=>`<span class="wr-chip">${esc(l)}</span>`).join('')}</div>`:'')
    +(w.note?`<div class="wr-note">${esc(w.note)}</div>`:'');
}
function whyHide(){ clearTimeout(whyTip.t); if(whyTip.el) whyTip.el.style.display='none'; }
function whyShow(el){
  const w=whyDetails(el.dataset.whyret); if(!w) return;
  if(!whyTip.el){ whyTip.el=document.createElement('div'); whyTip.el.className='wr-tip'; document.body.appendChild(whyTip.el); }
  const t=whyTip.el; t.innerHTML=whyHtml(w); t.style.display='block';
  const r=el.getBoundingClientRect(), tw=t.offsetWidth, th=t.offsetHeight, vw=window.innerWidth, vh=window.innerHeight;
  let left=Math.max(8,r.left-tw-10), top=Math.max(8,Math.min(vh-th-8,r.top-20));   // left of the Validation column, so the row stays readable
  if(r.left-tw-10<8){ left=Math.max(8,Math.min(vw-tw-8,r.left)); top=r.bottom+8; if(top+th>vh-8) top=Math.max(8,r.top-th-8); }
  t.style.left=left+'px'; t.style.top=top+'px';
}
function whyPin(jobId){
  const w=whyDetails(jobId); if(!w) return; whyHide();
  const dlg=document.createElement('dialog'); dlg.className='wr-dlg';
  dlg.innerHTML=whyHtml(w)+'<div class="wr-foot"><button type="button" class="wr-btn" data-wrphotos>View photos</button><button type="button" class="wr-btn go" data-wrclose>Close</button></div>';
  document.body.appendChild(dlg);
  dlg.querySelector('[data-wrclose]').onclick=()=>dlg.close();
  dlg.querySelector('[data-wrphotos]').onclick=()=>{ dlg.close(); openGallery(jobId); };
  dlg.onclose=()=>dlg.remove(); dlg.showModal();
}
function whyInit(){
  if(whyTip.wired) return; whyTip.wired=true;
  const hit=e=>e.target&&e.target.closest?e.target.closest('#completedBody [data-whyret]'):null;
  document.addEventListener('mouseover',e=>{ const el=hit(e); if(!el) return; clearTimeout(whyTip.t); whyTip.t=setTimeout(()=>{ if(document.body.contains(el)) whyShow(el); },180); });
  document.addEventListener('mouseout',e=>{ const el=hit(e); if(el&&!(e.relatedTarget&&el.contains(e.relatedTarget))) whyHide(); });
  document.addEventListener('scroll',whyHide,true);
  document.addEventListener('click',e=>{ const el=hit(e); if(el){ e.preventDefault(); whyPin(el.dataset.whyret); } });
}
async function renderCompleted(){
  ncInit(); if(ncView.on){ loadNonCompliance(); return; }   // Non Compliance view (all dates) takes the page; the day list loads when its tab is opened
  refreshNcBadge();
  const dEl=$('#compDate'); if(dEl&&!dEl.value){dEl.value=manilaToday();dEl.onchange=renderCompleted;}
  const sEl=$('#compSearch'); if(sEl&&!sEl._wired){sEl._wired=true;sEl.oninput=paintCompleted;}   // search filters the loaded day as you type
  whyInit();
  const _cb=$('#clearBtn'); if(_cb) _cb.style.display=dashCanEdit('completed')?'':'none';   // Clear photos = GC-only
  const date=dEl?dEl.value:manilaToday();
  const body=$('#completedBody'); if(!body)return;
  body.innerHTML=`<tr><td colspan="8" class="empty-cell">Loading…</td></tr>`;
  if(!Object.keys(orgById||{}).length){ try{ await loadOrgMap(); }catch(_){} }   // contractor names for the Contractor select
  compJobs=await fetchCompleted(date);
  compPhotos={};
  try{ compPhotos=await fetchPhotosFor(compJobs.map(j=>j.id)); }catch(e){ body.innerHTML='<tr><td colspan="8" class="empty-cell">Photos could not be loaded — retry this day.</td></tr>'; showToast('❌ '+e.message); return; }
  paintCompOrgs();
  paintCompStats();
  paintCompleted();
}
// SLI / SLR select of the QA Validation page (owner 2026-12-21: "i-filter mo na lang kung SLI or SLR — hindi masyado kailangan QA Validate
// ang SLR"). SLR = a repair JO (load_type SLR-TICKET or SLR); SLI = every other JO. It narrows what is SHOWN and counted on both tabs; Download ZIP,
// Clear photos and Extract report are untouched and still cover the whole day / range.
function compType(){ const el=$('#compType'); return el?el.value:''; }
function compTypeOk(j){ return typeof QaNonCompliance==='undefined'||QaNonCompliance.typeOk(j&&j.load_type,compType()); }
// Contractor select of the Daily log (owner 2026-12-22: "lagyan mo ng filtering kung sinong contractor ang gumawa"). Contractor = the org of
// the JO (GC or a subcon). Like JO Type it narrows what is SHOWN and counted; Download ZIP, Clear photos and Extract report still cover the whole day.
function compOrg(){ const el=$('#compOrg'); return el?el.value:''; }
function compOrgOk(j){ const k=compOrg(); return !k||typeof QaNonCompliance==='undefined'||QaNonCompliance.contractorKey(j,orgById)===k; }
function paintCompOrgs(){
  const sel=$('#compOrg'); if(!sel||typeof QaNonCompliance==='undefined') return;
  const keep=sel.value, list=QaNonCompliance.contractorsOf(compJobs.filter(compTypeOk),orgById);   // counted for the chosen JO Type
  sel.innerHTML='<option value="">All contractors</option>'+list.map(c=>`<option value="${esc(c.key)}">${esc(c.name)} (${c.count})</option>`).join('');
  sel.value=list.some(c=>c.key===keep)?keep:''; sel.style.display=list.length>1?'':'none';   // one contractor only (a subcon console) → nothing to choose
  if(!sel._wired){ sel._wired=true; sel.onchange=()=>{ paintCompStats(); paintCompleted(); }; }
}
function paintCompStats(){
  const list=compJobs.filter(compTypeOk).filter(compOrgOk);
  const val=list.filter(j=>j.validated).length;
  const ret=list.filter(j=>!j.validated&&typeof QaSubscriberInfo!=='undefined'&&QaSubscriberInfo.returnState(j)==='returned').length;
  $('#compTotal').textContent=list.filter(j=>j.status==='completed').length;
  $('#compValidated').textContent=val;
  $('#compPending').textContent=list.length-val-ret;
  const _cr=$('#compReturned'); if(_cr) _cr.textContent=ret;
  $('#compPhotos').textContent=list.reduce((a,j)=>a+(compPhotos[j.id]||[]).length,0);
}
// QA Validation search (owner 2026-11-24): every word typed must appear somewhere in the row's searchable text — subscriber (and its
// name parts), work order id, JO no., ticket no., IBASS account, team, area, contact no. Case-insensitive; extra spaces ignored.
function completedMatches(j,q){
  const words=String(q||'').toLowerCase().split(/\s+/).filter(Boolean);
  if(!words.length) return true;
  const hay=[j.id,j.subscriber,j.first_name,j.middle_name,j.last_name,j.job_order_no,j.ticket_no,j.ibass_acct_no,j.team,j.area,j.primary_no,j.other_contact_no].filter(v=>v!=null&&v!=='').join(' ').toLowerCase();
  return words.every(w=>hay.includes(w));
}
// Paints the Daily completed log from compJobs (already loaded for the day), narrowed by the search box. No refetch: typing only filters.
function paintCompleted(){
  const body=$('#completedBody'); if(!body) return;
  const sEl=$('#compSearch'), q=(sEl&&sEl.value)||'';
  const typed=compJobs.filter(compTypeOk), tLabel=(typeof QaNonCompliance!=='undefined'&&compType())?QaNonCompliance.TYPE_LABEL[compType()]:'';
  const ofOrg=typed.filter(compOrgOk), rows=ofOrg.filter(j=>completedMatches(j,q));
  const cnt=$('#compSearchCount'); if(cnt) cnt.textContent=(q.trim()||compOrg())?`${rows.length} of ${typed.length}`:(tLabel&&typed.length!==compJobs.length?`${typed.length} ${tLabel} · ${compJobs.length-typed.length} more in other JO types`:'');
  // "Uploaded" column: only once the database has the column (qa-10) — before that the table is exactly as it was
  const upCol=upMarkOk()&&compJobs.some(QaUploadMark.supported), upCan=upCol&&upMarkCan();
  const upTh=$('#compUpTh'); if(upTh) upTh.style.display=upCol?'':'none';
  if(!compJobs.length){body.innerHTML=`<tr><td colspan="8" class="empty-cell">No completed jobs for this day.</td></tr>`;return}
  if(!typed.length){body.innerHTML=`<tr><td colspan="8" class="empty-cell">No ${esc(tLabel)} JOs on this day — ${compJobs.length} under another JO type (change “JO Type”).</td></tr>`;return}
  if(!rows.length){body.innerHTML=`<tr><td colspan="8" class="empty-cell">${q.trim()?`No match for “${esc(q.trim())}” on this day${compOrg()?' for this contractor':''}.`:'No JOs for this contractor on this day.'}</td></tr>`;return}
  body.innerHTML=rows.map(j=>{
    const n=(compPhotos[j.id]||[]).length;
    // First column = the JO number (R…), not the work order id (owner 2026-12-28: "palitan mo yung work order ng JO Number") — the number
    // the validator looks the JO up by. A JO without one (an SLR ticket, an old load) shows its ticket / work order id instead, marked as such;
    // the work order id stays in the tooltip and the search box still finds either.
    const jo=String(j.job_order_no||'').trim(), alt=String(j.ticket_no||'').trim()||j.id;
    return `<tr><td title="Work order ${esc(j.id)}">${jo?`<strong>${esc(jo)}</strong>`:`<strong>${esc(alt)}</strong><div class="comp-jo">no JO number</div>`}</td><td>${j.team||'—'}</td><td><strong>${esc(j.subscriber||'—')}</strong></td><td>${esc(j.area||'—')}</td><td>${fmtWhen(j.completed_at||j.updated_at)}</td><td><button class="assign-btn" data-gallery="${j.id}">${n} photo${n===1?'':'s'} · View</button></td><td>${completedValidationCell(j,dashCanEdit('completed'))}</td>${upCol?completedUploadCell(j,upCan):''}</tr>`;
  }).join('');
  $$('#completedBody [data-upmark]').forEach(b=>b.onchange=()=>setUploadMark(b.dataset.upmark,b.checked,b));
  $$('#completedBody [data-gallery]').forEach(b=>b.onclick=()=>openGallery(b.dataset.gallery));
  $$('#completedBody [data-validate]').forEach(b=>b.onclick=()=>validateJob(b.dataset.validate));
  $$('#completedBody [data-unvalidate]').forEach(b=>b.onclick=()=>undoQaValidation(b.dataset.unvalidate,b));
  $$('#completedBody [data-return]').forEach(b=>b.onclick=async()=>{ const ok=await returnJobToTeam(b.dataset.return,{prompt:'Ano ang kulang? (details / photos — the team sees this)',button:b,buttonLabel:'↩ Non Compliance'}); if(ok) renderCompleted(); });   // owner 2026-10-22 buttons; renamed Compliance / Non Compliance (owner 2026-11-12)
}
// ---------- QA Validation · Non Compliance list (owner 2026-12-21) ----------
// "Mas importante na makita ito ng mga console user": every JO that QA returned to the team, whatever its completion day, for every
// console account that can open QA Validation. A subcontractor console user only gets their own org's JOs (jobs RLS) and opens the
// page on this view; nothing here writes — the photo viewer's Compliance / Non Compliance buttons stay GC-only as before.
const ncView={on:false,rep:null,full:{},open:{},seq:0,wired:false,photosOk:true};
function ncCanSee(){ const u=window.dashUser; return !!(u&&(u.is_super||(Array.isArray(u.allowed_pages)&&u.allowed_pages.includes('completed')))); }
function ncSetBadge(n){ ['qaNcBadge','ncTabCount'].forEach(id=>{ const b=document.getElementById(id); if(b){ b.textContent=n; b.style.display=n?'':'none'; } }); }
// One HEAD count (zero rows) on sign-in and whenever the page reloads — never polled.
async function refreshNcBadge(){
  if(!ncCanSee()||typeof QaNonCompliance==='undefined') return;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?${QaNonCompliance.openCountQuery(compType())}`,{method:'HEAD',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),Prefer:'count=exact'}});
    const m=/\/(\d+)$/.exec(r.headers.get('content-range')||''); if(r.ok&&m) ncSetBadge(Number(m[1]));
  }catch(_){}
}
function ncSetView(v){
  ncView.on=(v==='nc');
  const d=$('#compDailyWrap'), n=$('#compNcWrap'), t=$('#completedPage .toolbar-actions');
  if(d) d.style.display=ncView.on?'none':''; if(n) n.style.display=ncView.on?'':'none'; if(t) t.style.display=ncView.on?'none':'';
  $$('#compViewTabs [data-ncview]').forEach(b=>b.classList.toggle('on',(b.dataset.ncview==='nc')===ncView.on));
}
function ncInit(){
  if(ncView.wired||!$('#compViewTabs')||typeof QaNonCompliance==='undefined') return;
  ncView.wired=true;
  $$('#compViewTabs [data-ncview]').forEach(b=>b.onclick=()=>{ ncSetView(b.dataset.ncview); renderCompleted(); });
  $('#ncState').onchange=paintNonCompliance; $('#ncOrg').onchange=paintNonCompliance; $('#ncSearch').oninput=paintNonCompliance;
  $('#ncRefresh').onclick=loadNonCompliance; $('#ncExcel').onclick=exportNonCompliance;
  const ty=$('#compType'); if(ty) ty.onchange=()=>{ if(ncView.on) paintNonCompliance(); else { paintCompOrgs(); paintCompStats(); paintCompleted(); refreshNcBadge(); } };
  const u=window.dashUser||{};
  if(!u.is_super&&!dashCanEdit('completed')) ncSetView('nc');   // a view-only account (subcontractor console) opens on what its teams must fix
}
async function ncFetchJobs(){
  const rows=[];
  for(let offset=0;;offset+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?${QaNonCompliance.query()}&limit=1000&offset=${offset}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error(await qaReportHttpError(r,'Non Compliance list'));
    const page=await r.json(); if(!Array.isArray(page)) throw new Error('Non Compliance list was unreadable');
    rows.push(...page); if(page.length<1000) break;
  }
  return rows;
}
async function loadNonCompliance(){
  const body=$('#ncBody'); if(!body||typeof QaNonCompliance==='undefined') return;
  const seq=++ncView.seq;
  body.innerHTML='<tr><td colspan="8" class="empty-cell">Loading…</td></tr>';
  try{
    try{ await ensureFreshTok(); }catch(_){}
    if(!Object.keys(orgById||{}).length){ try{ await loadOrgMap(); }catch(_){} }
    const jobsNc=await ncFetchJobs(); if(seq!==ncView.seq) return;
    // photo labels only for the JOs still in play (with the team, or waiting for QA) — a validated JO needs no missing-photo list
    let photos={}; ncView.photosOk=true;
    try{ photos=await qaReportFetchLabels(jobsNc.filter(j=>QaNonCompliance.stateOf(j)!=='compliance').map(j=>j.id)); }catch(e){ ncView.photosOk=false; photos={}; }
    if(seq!==ncView.seq) return;
    ncView.rep=QaNonCompliance.build({jobs:jobsNc,photos,orgs:orgById,now:Date.now()});
    paintNonCompliance();
    if(!ncView.photosOk) showToast('Hindi na-load ang listahan ng photo — makikita pa rin ang mga JO at ang sinabi ng QA.');
  }catch(e){
    if(seq!==ncView.seq) return;
    ncView.rep=null; body.innerHTML=`<tr><td colspan="8" class="empty-cell">Hindi na-load ang listahan — pindutin ang Refresh.</td></tr>`;
    ['ncOpen','ncResub','ncDone','ncAged'].forEach(id=>{ const el=document.getElementById(id); if(el) el.textContent='—'; }); $('#ncCount').textContent='';
    showToast('❌ '+(e.message||e));
  }
}
function ncFilters(){ return {state:$('#ncState').value,org:$('#ncOrg').value,q:$('#ncSearch').value,type:compType()}; }
function paintNonCompliance(){
  const body=$('#ncBody'), rep=ncView.rep; if(!body||!rep) return;
  const N=QaNonCompliance, sel=$('#ncOrg'), keep=sel.value, ofType=N.filter(rep.rows,{type:compType()});
  // contractor list and badge are counted for the chosen SLI / SLR type
  sel.innerHTML='<option value="">All contractors</option>'+rep.contractors.map(c=>`<option value="${esc(c.key)}">${esc(c.name)} (${ofType.filter(r=>r.org===c.key&&r.state==='open').length})</option>`).join('');
  sel.value=rep.contractors.some(c=>c.key===keep)?keep:''; sel.style.display=rep.contractors.length>1?'':'none';
  ncSetBadge(N.summarize(ofType).open);
  const f=ncFilters(), rows=N.filter(rep.rows,f), sum=N.summarize(N.filter(rep.rows,{org:f.org,type:f.type}));
  $('#ncOpen').textContent=sum.open; $('#ncResub').textContent=sum.resubmitted; $('#ncDone').textContent=sum.compliance; $('#ncAged').textContent=sum.aged;
  const many=rep.contractors.length>1; $('#ncOrgTh').style.display=many?'':'none';
  $('#ncCount').textContent=`${rows.length} JO`;
  if(!rows.length){
    const tl=f.type?N.TYPE_LABEL[f.type]+' na ':'';
    const none=!rep.rows.length?'Walang JO na ibinalik ng QA.':(f.state==='open'&&!f.q.trim()&&!f.org?`Walang ${tl}Non Compliance na kailangang ayusin ngayon.`:'Walang tumugma sa napili.');
    body.innerHTML=`<tr><td colspan="8" class="empty-cell">${none}</td></tr>`; return;
  }
  const pill={open:'ret',resubmitted:'no',compliance:'yes'};
  body.innerHTML=rows.map(r=>{
    const under=r.state==='open'?`<div style="font-size:8px;font-weight:700;color:${r.days>=N.AGED_DAYS?'#c2503a':'#8a9894'};margin-top:2px">${r.days?r.days+' araw nang open':'ngayong araw'}</div>`
      :r.state==='resubmitted'?`<div style="font-size:8px;color:#1d4f8a;margin-top:2px">re-submitted ${fmtWhen(r.resubmittedAt)}</div>`
      :`<div style="font-size:8px;color:#11825f;margin-top:2px">compliance ${r.compliedAt?fmtWhen(r.compliedAt):''}</div>`;
    const ph=r.missing==null?'—':`${r.uploaded} / ${r.required}${r.missing.length?`<div style="font-size:8px;font-weight:700;color:#c2503a;margin-top:2px">${r.missing.length} ang wala</div>`:''}`;
    let more='';
    if(ncView.open[r.id]){
      const list=r.missing==null?`<span style="font-size:10px;color:#8a9894">${r.state==='compliance'?'Na-validate na ang JO na ito.':'Hindi na-load ang listahan ng photo.'}</span>`
        :r.missing.length?`<div style="font-size:10px;color:#586965;margin-bottom:2px">Photo checklist — ${r.uploaded} sa ${r.required} ang may photo. Walang photo ang:</div>${r.missing.map(l=>`<span class="ncv-chip">${esc(l)}</span>`).join('')}`
        :`<span style="font-size:10px;color:#586965">May photo ang lahat ng ${r.required} sa checklist — ang kailangang palitan ay ang nasa sinabi ng QA.</span>`;
      more=`<tr class="ncv-more"><td colspan="8">${list}<div style="margin-top:8px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><button type="button" class="ncv-link" data-ncgallery="${esc(r.id)}">View photos</button>${r.state==='open'&&ncCanFix()?`<button type="button" class="ncv-fix" data-ncfix="${esc(r.id)}">Attach photos · Re-submit to QA</button>`:''}</div></td></tr>`;
    }
    return `<tr class="ncv-row" data-ncrow="${esc(r.id)}"><td title="Work order ${esc(r.id)}"><strong>${esc(r.jo||r.id)}</strong><div style="font-size:10px;margin-top:2px">${esc(r.name||'—')}</div><div style="font-size:8px;color:#8a9894">${r.acct?'Acct '+esc(r.acct):''}</div></td>`
      +`<td style="${many?'':'display:none'}">${esc(r.contractor)}</td><td>${esc(r.team||'—')}</td><td>${fmtWhen(r.completedAt)}</td><td>${fmtWhen(r.returnedAt)}${under}</td>`
      +`<td><div style="font-size:10px;color:#c2503a;max-width:260px">${esc(r.remarks||'—')}</div><div style="font-size:8px;color:#8a9894">${r.by?'by '+esc(r.by):''}</div></td><td>${ph}</td>`
      +`<td><span class="vbadge ${pill[r.state]}" style="white-space:nowrap">${esc(r.label)}</span></td></tr>${more}`;
  }).join('');
  $$('#ncBody [data-ncrow]').forEach(tr=>tr.onclick=()=>{ const id=tr.dataset.ncrow; if(ncView.open[id]) delete ncView.open[id]; else ncView.open[id]=true; paintNonCompliance(); });
  $$('#ncBody [data-ncgallery]').forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); ncOpenGallery(b.dataset.ncgallery,b); });
  $$('#ncBody [data-ncfix]').forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); ncFix(b.dataset.ncfix,b); });
}
// Owner 2026-12-22: a JO tagged Non Compliance comes back to the contractor's console user too — the same people who may update a JO's
// status on the Dashboard (their own org only, by RLS) can attach / replace its photos here and send it back to QA.
function ncCanFix(){ return typeof ConsoleJobPhotos!=='undefined'&&(hasDispatchAccess(window.dashUser)||dashCanEdit('timeline')); }
async function ncFix(jobId,btn){
  const JP=jobPhotosInit(); if(!JP) return;
  if(btn) btn.disabled=true;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=*&id=eq.${encodeURIComponent(jobId)}&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error(await qaReportHttpError(r,'JO'));
    const row=(await r.json())[0]; if(!row) throw new Error('JO was not found');
    if(!(row.status==='in-progress'&&row.qa_returned_at&&!row.qa_return_resolved_at)){ showToast('This JO is no longer waiting for a fix — the list was refreshed'); loadNonCompliance(); return; }
    ncView.full[jobId]=row;
    JP.open(row,{mode:'resubmit',onDone:()=>{ showToast(`${jobId}: re-submitted to QA`); loadNonCompliance(); }});
  }catch(e){ showToast('❌ '+(e.message||e)); }
  finally{ if(btn) btn.disabled=false; }
}
// The photo viewer needs the whole JO row (subscriber info); the list only carries a few columns, so the row is read when asked for.
async function ncOpenGallery(jobId,btn){
  if(btn){ btn.disabled=true; }
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=*&id=eq.${encodeURIComponent(jobId)}&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error(await qaReportHttpError(r,'JO'));
    const row=(await r.json())[0]; if(!row) throw new Error('JO was not found');
    ncView.full[jobId]=row; openGallery(jobId);
  }catch(e){ showToast('❌ '+(e.message||e)); }
  finally{ if(btn) btn.disabled=false; }
}
async function exportNonCompliance(){
  const rep=ncView.rep; if(!rep){ showToast('Hintaying ma-load ang listahan.'); return; }
  const N=QaNonCompliance, f=ncFilters(), rows=N.filter(rep.rows,f);
  if(!rows.length){ showToast('Walang JO sa napili — walang na-download.'); return; }
  const btn=$('#ncExcel'); if(btn) btn.disabled=true;
  try{
    try{ await ensureXLSXStyle(); }catch(_){ throw new Error('Excel library failed to load'); }
    const c=rep.contractors.find(x=>x.key===f.org), scope=c?c.name:(rep.contractors.length===1?rep.contractors[0].name:'Lahat ng contractor');
    const wb=QaValidationReport.toWorkbook(N.toSheets(rep,{rows,scope:scope+' · '+N.TYPE_LABEL[f.type||'']+(f.state?' · '+N.LABEL[f.state]:''),asOf:N.when(Date.now())}));
    const out=XLSX.write(wb,{type:'array',bookType:'xlsx',compression:true});
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    a.download=N.fileName(manilaToday()); document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
    showToast(`Non Compliance list downloaded — ${rows.length} JO`);
  }catch(e){ showToast('❌ Non Compliance Excel: '+(e.message||e)); }
  finally{ if(btn) btn.disabled=false; }
}
async function openGallery(jobId){
  const seq=(openGallery._seq||0)+1;openGallery._seq=seq;
  const j=compJobs.find(x=>x.id===jobId)||ncView.full[jobId]||{};
  $('#photoTitle').textContent=`${jobId} · ${j.subscriber||''}`;
  $('#photoSub').textContent='Loading current photos…';$('#photoGrid').innerHTML='<div class="none">Loading current photos…</div>';
  const _SI=(typeof QaSubscriberInfo!=='undefined')?QaSubscriberInfo:null;
  const _si=$('#photoSubInfo'); if(_si) _si.innerHTML=(_SI&&j.id)?_SI.render(j):'';   // full subscriber info (owner 2026-10-22) — the row is already in memory
  // 📦 WIMS quick view (owner 2026-11-12): makita agad ng validator ang kabuuang
  // gamit ng team sa JO — parehong renderer ng JO modal (may Edit/History na rin)
  const _wg=$('#photoWims');
  if(_wg){
    _wg.innerHTML='<div class="none" style="padding:8px">Loading WIMS declaration…</div>';
    const _wjo=(j.job_order_no||j.ticket_no||j.id||'').trim();
    fetch(`${SUPA_URL}/rest/v1/rpc/jo_materials`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Profile':'wims','Content-Type':'application/json'},body:JSON.stringify({p_jo:_wjo})})
      .then(r=>r.ok?r.json():Promise.reject(new Error('HTTP '+r.status)))
      .then(rows=>{ if(seq!==openGallery._seq)return; _wg.innerHTML=(rows&&rows.length)?wimsMaterialsHTML(rows):'<div class="none" style="padding:8px;color:#8a9894">No WIMS material report was filed for this JO.</div>'; })
      .catch(()=>{ if(seq===openGallery._seq) _wg.innerHTML='<div class="none" style="padding:8px;color:#8a9894">WIMS report could not be loaded.</div>'; });
  }
  const vb=$('#validateBtn');vb.style.display='none';vb.onclick=null;
  const rb=$('#returnBtn'); if(rb){ rb.style.display='none'; rb.onclick=null; }
  openModal($('#photoModal'));
  try{
    const paths=(await fetchPhotosFor([jobId]))[jobId]||[];if(seq!==openGallery._seq)return;
    compPhotos[jobId]=paths;
    $('#photoSub').textContent=`${j.team||''} · ${j.area||''}${j.primary_no?' · '+j.primary_no:''}${j.job_order_no?' · JO '+j.job_order_no:''} · ${paths.length} photo${paths.length===1?'':'s'}`;
    renderQaPhotoTiles($('#photoGrid'),j,paths);
    const st=_SI?_SI.returnState(j):'none';
    const actionable=!j.validated&&st!=='returned'&&dashCanEdit('completed');
    vb.style.display=actionable?'':'none';vb.onclick=()=>{validateJob(jobId);closeModals();};
    if(rb){ rb.style.display=actionable?'':'none'; rb.onclick=async()=>{ closeModals(); const ok=await returnJobToTeam(jobId,{prompt:'Ano ang kulang? (details / photos — the team sees this)'}); if(ok) renderCompleted(); }; }
  }catch(e){
    if(seq!==openGallery._seq)return;delete compPhotos[jobId];
    $('#photoSub').textContent='Current photos could not be loaded';$('#photoGrid').innerHTML='<div class="none">Reopen this JO to retry loading its current photos before QA validation.</div>';
    showToast('Photos could not be loaded: '+e.message);
  }
}
async function validateJob(jobId){
  if(!dashCanEdit('completed')){ showToast('QA validation is GC-only'); return; }
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Console';
  const now=new Date().toISOString();
  try{
    const snapshot=(compPhotos[jobId]||[]).map(p=>({id:p.id,path:p.path}));
    const _r=await fetch(`${SUPA_URL}/rest/v1/rpc/validate_photo_evidence`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json','Content-Profile':'qa',Prefer:'return=representation'},body:JSON.stringify({p_job_id:jobId,p_expected_photos:snapshot})});
    await reqOk(_r,'QA validate current photos');
    const cj=compJobs.find(x=>x.id===jobId); if(cj){ cj.validated=true; cj.validated_at=now; cj.validated_by=who; }
    showToast(`${jobId} validated (by ${who})`); renderCompleted();
  }catch(e){showToast('❌ QA validation did not save — '+e.message+' — try again.')}
}
// ↶ Undo validation (owner 2026-12-21): a validator pressed Compliance on a JO by mistake. Puts the JO back to Pending (the
// Compliance / Non Compliance buttons return). A reason is required and is written to the JO history with who undid it and who
// had validated it. Changes nothing else: completion date, return fields and photos stay as they are.
const _undoValBusy=new Set();
async function undoQaValidation(jobId,btn){
  if(!dashCanEdit('completed')){ showToast('QA validation is GC-only'); return; }
  const j=compJobs.find(x=>x.id===jobId);
  if(!j||!j.validated){ showToast('This JO is not validated'); return; }
  if(_undoValBusy.has(jobId)) return;
  const raw=prompt(`I-undo ang validation ng ${jobId}?\n\nBabalik ito sa Pending. Bakit ia-undo? (required — nakatala sa history ng JO)`);
  if(raw===null) return;
  const reason=String(raw).trim();
  if(!reason){ showToast('Kailangan ng dahilan — walang binago'); return; }
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Console';
  const H={apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'}, id=encodeURIComponent(jobId);
  _undoValBusy.add(jobId); const label=btn?btn.textContent:''; if(btn){ btn.disabled=true; btn.textContent='Undoing…'; }
  try{
    await ensureFreshTok(); H.Authorization='Bearer '+dashTok();
    const fr=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id,validated,validated_by,history&id=eq.${id}&limit=1`,{headers:H});
    if(!fr.ok) throw new Error('HTTP '+fr.status);
    const cur=(await fr.json())[0];
    if(!cur) throw new Error('JO could not be loaded');
    if(!cur.validated){ showToast(`${jobId} is already not validated — list reloaded`); renderCompleted(); return; }
    const now=new Date().toISOString();
    const unmark=upMarkOk()?QaUploadMark.clearOnUndo(j):{};   // a JO that is no longer validated cannot stay marked as uploaded
    const history=appendHistory(cur.history,`↶ QA validation undone by ${who} (was validated by ${cur.validated_by||'—'})${Object.keys(unmark).length?' · Uploaded mark removed':''} — ${reason}`);
    // validated=is.true in the filter: if someone else already undid it, 0 rows change and nothing is overwritten
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${id}&validated=is.true&select=id,validated`,{method:'PATCH',headers:{...H,Prefer:'return=representation'},body:JSON.stringify({validated:false,validated_at:null,validated_by:null,...unmark,history,updated_at:now})});
    if(!r.ok){ let t=''; try{ t=(await r.text()).slice(0,140); }catch(_){} throw new Error('HTTP '+r.status+(t?' · '+t:'')); }
    const rows=await r.json();
    if(!Array.isArray(rows)||rows.length!==1||rows[0].validated!==false) throw new Error('the JO was not changed (0 rows) — reload and check its status');
    const upd={validated:false,validated_at:null,validated_by:null,...unmark,history,updated_at:now};
    Object.assign(j,upd); const live=findJob(jobId); if(live) Object.assign(live,upd,{updatedAt:now});
    showToast(`${jobId} — validation undone, back to Pending`);
    renderCompleted();
  }catch(e){ showToast('❌ Undo validation did not save — '+(e.message||e)); if(btn){ btn.disabled=false; btn.textContent=label; } }
  finally{ _undoValBusy.delete(jobId); }
}
let qaArchiveBusy=false;
function qaArchiveJobType(job){
  const id=String(job.id||'').trim();
  if(/^WO-/i.test(id))return {rank:0,label:'New Install'};
  if(/^SLRT(?:-|$)/i.test(id))return {rank:1,label:'Service Repair'};
  return {rank:2,label:'Unclassified'};
}
function qaArchiveSubscriber(job){
  const last=String(job.last_name||'').trim();
  const given=[job.first_name,job.middle_name].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
  const full=String(job.subscriber||'').replace(/\s+/g,' ').trim();
  if(last)return {last,name:given?`${last}, ${given}`:full||last};
  // Older records can have only a display name. Preserve it rather than guessing its spelling.
  const fallback=full||given||'subscriber';
  const sortLast=fallback.includes(',')?fallback.split(',')[0].trim():fallback.replace(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/i,'').split(' ').pop();
  return {last:sortLast,name:fallback};
}
function compareQaArchiveJobs(a,b){
  const left=qaArchiveSubscriber(a),right=qaArchiveSubscriber(b);
  const compare=(x,y)=>String(x).localeCompare(String(y),'en',{sensitivity:'base',numeric:true});
  return qaArchiveJobType(a).rank-qaArchiveJobType(b).rank || compare(left.last,right.last) || compare(left.name,right.name) || compare(a.id,b.id);
}
async function downloadQaArchivePhotos(entries,onProgress){
  const controller=new AbortController();let next=0,completed=0,firstError=null;
  const worker=async()=>{
    while(!firstError && next<entries.length){
      const entry=entries[next++];
      try{
        const response=await fetch(photoBase(entry.photo.path),{signal:controller.signal});
        await reqOk(response,'Load QA archive photo');const blob=await response.blob();
        if(firstError)return;
        const mime=String(blob.type||'').split(';')[0].toLowerCase();
        const mimeExt={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','image/heic':'heic','image/heif':'heif','image/tiff':'tif','image/bmp':'bmp','image/svg+xml':'svg'};
        const pathExt=String(entry.photo.path).match(/\.([a-z0-9]{2,5})$/i)?.[1].toLowerCase();
        const ext=mimeExt[mime]||(!mime||mime==='application/octet-stream'?pathExt||'jpg':'');
        if(!ext||!blob.size)throw new Error('Photo was empty or its image format could not be verified');
        entry.blob=blob;entry.ext=ext;completed++;
        onProgress(completed,entries.length);
      }catch(error){
        if(!firstError){firstError=new Error('photo '+(entry.photo.label||entry.photo.id||entry.jobId)+' could not be downloaded — '+error.message);controller.abort();}
      }
    }
  };
  await Promise.all(Array.from({length:Math.min(6,entries.length)},worker));
  if(firstError)throw firstError;
  // ZIP entry order follows the sorted plan, even when later photos finish downloading first.
  for(const entry of entries){entry.folder.file(entry.filename+'.'+entry.ext,entry.blob);delete entry.blob;}
}
// ---------- QA Validation report (owner 2026-12-21): Excel, one sheet per contractor, photo checklist per JO ----------
// Reads ONLY what the report needs (the job columns in QaValidationReport.COLUMNS + job_id/label of the photos + the WIMS
// declaration and NAP stencil of each JO) for a From–To range of at most 31 days; the
// rules and the sheets are in qa-validation-report.js. Read-only: nothing is written anywhere.
let qaReportBusy=false;
async function qaReportHttpError(r,what){ let d=''; try{ d=(await r.text()).slice(0,140); }catch(e){} return what+' could not be read — HTTP '+r.status+(d?' · '+d:''); }
async function qaReportFetchJobs(from,to){
  const rows=[], q=QaValidationReport.rangeQuery(from,to);
  for(let offset=0;;offset+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?${q}&limit=1000&offset=${offset}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok)throw new Error(await qaReportHttpError(r,'JO list')); const page=await r.json();
    if(!Array.isArray(page))throw new Error('JO list was unreadable');
    rows.push(...page); if(page.length<1000)break;
  }
  return rows;
}
async function qaReportFetchLabels(ids,onProgress){
  const m={}, unique=[...new Set(ids.map(String))];
  unique.forEach(id=>{m[id]=[];});
  for(let start=0;start<unique.length;start+=100){
    const q=unique.slice(start,start+100).map(encodeURIComponent).join(',');
    for(let offset=0;;offset+=1000){
      const r=await fetch(`${SUPA_URL}/rest/v1/job_photos?select=job_id,label&job_id=in.(${q})&order=id.asc&limit=1000&offset=${offset}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
      if(!r.ok)throw new Error(await qaReportHttpError(r,'Photo list')); const page=await r.json();
      if(!Array.isArray(page))throw new Error('Photo list was unreadable');
      page.forEach(x=>{(m[x.job_id]=m[x.job_id]||[]).push(x.label||'');});
      if(page.length<1000)break;
    }
    if(onProgress)onProgress(Math.min(start+100,unique.length),unique.length);
  }
  return m;
}
// JO info columns of the report (owner 2026-12-28). Both are read-only and optional: when one cannot be read the report is still
// made, its cells say NOT LOADED and the dialog names what is missing.
//   WIMS  = the team's filed material declaration (modem serial, FOC reel) — the same qa.validation_wims_export the ZIP sheet uses
//   ports = the NAP stencil typed in the port reading at close-out (public.job_port_readings, live since 2026-12-22)
//           + the PORT ASSIGNED the team picked there (ports[].assigned, required at close-out since v2026-12-28.3)
async function qaReportFetchWims(jobsInRange,onProgress){
  if(!window.QaWimsExport) throw new Error('WIMS export module is unavailable');
  const map={};
  for(let start=0;start<jobsInRange.length;start+=100){
    Object.assign(map,await QaWimsExport.load(jobsInRange.slice(start,start+100),{url:SUPA_URL,key:SUPA_KEY,token:dashTok()}));
    if(onProgress)onProgress(Math.min(start+100,jobsInRange.length),jobsInRange.length);
  }
  return map;
}
async function qaReportFetchPorts(ids){
  const m={}, unique=[...new Set(ids.map(String))];
  for(let start=0;start<unique.length;start+=100){
    const q=unique.slice(start,start+100).map(encodeURIComponent).join(',');
    const r=await fetch(`${SUPA_URL}/rest/v1/job_port_readings?select=job_id,stencil,ports&job_id=in.(${q})&limit=1000`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok)throw new Error(await qaReportHttpError(r,'NAP / port readings')); const page=await r.json();
    if(!Array.isArray(page))throw new Error('NAP / port readings were unreadable');
    page.forEach(x=>{m[x.job_id]={stencil:x.stencil||'',assigned:QaValidationReport.portAssignedOf(x.stencil,x.ports)};});   // keep the answer, not the 8–48 port rows
  }
  return m;
}
function openQaReport(){
  if(typeof QaValidationReport==='undefined'){showToast('Report module failed to load — refresh the page');return;}
  let dlg=document.getElementById('qaReportModal');
  if(!dlg){
    dlg=document.createElement('dialog');dlg.id='qaReportModal';dlg.className='modal small-modal';document.body.appendChild(dlg);
    // data-noconfirm: the range is only a parameter of the download ("Download Excel" is the confirmation) — no "Change date to…?" per pick
    dlg.innerHTML='<div class="modal-head"><div><span class="eyebrow">QA VALIDATION · REPORT</span><h2>Extract report</h2><p>Excel — isang sheet bawat contractor (GC at bawat subcon), may checklist ng photo attachment ng bawat JO.</p></div></div>'
      +'<div class="form-grid"><label class="field"><span>From (date completed)</span><input id="qaReportFrom" type="date" data-noconfirm="1"></label><label class="field"><span>To (date completed)</span><input id="qaReportTo" type="date" data-noconfirm="1"></label>'
      +'<div class="field full"><div class="filter-chips" id="qaReportQuick"><button type="button" data-q="day">Napiling araw</button><button type="button" data-q="7">Huling 7 araw</button><button type="button" data-q="month">Buong buwan</button></div></div>'
      +'<p class="field full" id="qaReportMsg" role="status" style="font-size:10px;color:#7c8a87;margin:0;min-height:14px"></p></div>'
      +'<div class="modal-actions"><button type="button" class="secondary-btn" id="qaReportCancel">Close</button><button type="button" class="primary-btn" id="qaReportGo">Download Excel</button></div>';
    const from=dlg.querySelector('#qaReportFrom'), to=dlg.querySelector('#qaReportTo'), msg=dlg.querySelector('#qaReportMsg');
    const check=()=>{ const e=QaValidationReport.rangeError(from.value,to.value); msg.style.color=e?'#c2503a':'#7c8a87'; msg.textContent=e||`Hanggang ${QaValidationReport.MAX_DAYS} araw ang isang extraction.`; return !e; };
    from.onchange=()=>{ if(from.value&&(!to.value||to.value<from.value))to.value=from.value; check(); };
    to.onchange=()=>{ if(to.value&&(!from.value||from.value>to.value))from.value=to.value; check(); };
    dlg.querySelectorAll('#qaReportQuick [data-q]').forEach(b=>b.onclick=()=>{
      const base=($('#compDate')&&$('#compDate').value)||manilaToday(), k=b.dataset.q, d=new Date(base+'T00:00:00Z'), iso=x=>x.toISOString().slice(0,10);
      if(k==='day'){from.value=base;to.value=base;}
      else if(k==='7'){to.value=base;d.setUTCDate(d.getUTCDate()-6);from.value=iso(d);}
      else{from.value=base.slice(0,8)+'01';to.value=iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)));}
      check();
    });
    dlg.querySelector('#qaReportCancel').onclick=()=>{ if(!qaReportBusy)dlg.close(); };
    dlg.oncancel=e=>{ if(qaReportBusy)e.preventDefault(); };
    dlg.querySelector('#qaReportGo').onclick=()=>{ if(check())runQaReport(dlg); };
    dlg._check=check;
  }
  const day=($('#compDate')&&$('#compDate').value)||manilaToday();
  dlg.querySelector('#qaReportFrom').value=day; dlg.querySelector('#qaReportTo').value=day; dlg._check();
  dlg.showModal();
}
async function runQaReport(dlg){
  if(qaReportBusy)return;
  const from=dlg.querySelector('#qaReportFrom').value, to=dlg.querySelector('#qaReportTo').value;
  const go=dlg.querySelector('#qaReportGo'), cancel=dlg.querySelector('#qaReportCancel'), msg=dlg.querySelector('#qaReportMsg');
  const say=(t,bad)=>{ msg.style.color=bad?'#c2503a':'#7c8a87'; msg.textContent=t; };
  qaReportBusy=true; go.disabled=true; cancel.disabled=true; go.textContent='Preparing…';
  try{
    say('Loading the Excel library…');
    try{ await ensureXLSXStyle(); }catch(_){ throw new Error('Excel library failed to load'); }
    await ensureFreshTok();
    say('Loading finished JOs…');
    const jobsInRange=await qaReportFetchJobs(from,to);
    if(!jobsInRange.length){ say('Walang finished JO sa petsang ito — walang na-download.',true); return; }
    const labels=await qaReportFetchLabels(jobsInRange.map(j=>j.id),(n,t)=>say(`Loading photo checklist… ${n} / ${t} JO`));
    let wims=null, ports=null; const lacking=[];
    try{ wims=await qaReportFetchWims(jobsInRange,(n,t)=>say(`Loading modem serial and reel (WIMS)… ${n} / ${t} JO`)); }catch(e){ lacking.push('modem serial / reel (WIMS)'); console.warn('QA report · WIMS:',e); }
    say('Loading NAP codes…');
    try{ ports=await qaReportFetchPorts(jobsInRange.map(j=>j.id)); }catch(e){ lacking.push('NAP code / port assigned'); console.warn('QA report · ports:',e); }
    const rep=QaValidationReport.build({jobs:jobsInRange,photos:labels,orgs:orgById,from,to,wims,ports});
    const wb=QaValidationReport.toWorkbook(QaValidationReport.toSheets(rep));
    const out=XLSX.write(wb,{type:'array',bookType:'xlsx',compression:true});
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    a.download=QaValidationReport.fileName(from,to); document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
    const txt=`${rep.jobs} JO · ${rep.contractors.length} contractor${rep.contractors.length===1?'':'s'} — ${rep.installs} new install, ${rep.slr} SLR ticket, ${rep.other} Transfer / IPTV`;
    const miss=lacking.length?` · HINDI nabasa ang ${lacking.join(' at ')} — "NOT LOADED" ang nakalagay sa mga column na iyon; subukan ulit mamaya.`:'';
    say('Na-download: '+txt+miss,!!lacking.length); showToast((lacking.length?'⚠ ':'')+'QA Validation report downloaded — '+txt+(lacking.length?' · may hindi nabasa: '+lacking.join(', '):''));
  }catch(e){ say('Hindi natuloy: '+(e.message||e)+' — walang na-download.',true); showToast('❌ QA Validation report: '+(e.message||e)); }
  finally{ qaReportBusy=false; go.disabled=false; cancel.disabled=false; go.textContent='Download Excel'; }
}
async function exportZip(){
  if(qaArchiveBusy){showToast('A ZIP download is already being prepared.');return;}
  if(!compJobs.length){showToast('Nothing to export for this day');return;}
  if(compJobs.some(j=>!Object.prototype.hasOwnProperty.call(compPhotos,j.id))){showToast('Reload the QA day or reopen this JO to load current photos before exporting.');return;}
  const date=$('#compDate').value||manilaToday();
  const exportJobs=compJobs.map(j=>({...j})).sort(compareQaArchiveJobs);
  const exportPhotos=Object.fromEntries(exportJobs.map(j=>[j.id,(compPhotos[j.id]||[]).map(p=>({...p}))]));
  const exportButton=$('#exportBtn'),originalButtonHtml=exportButton?.innerHTML;
  qaArchiveBusy=true;if(exportButton)exportButton.disabled=true;
  try{
  showToast('Preparing Excel and photo archive…');
  try{await Promise.all([ensureXLSXStyle(),ensureJSZip()]);}catch(_){showToast('Export libraries failed to load');return;}
  let wims, wimsColumns={};
  try{
    if(!window.QaWimsExport)throw new Error('WIMS export module is unavailable');
    [wims]=await Promise.all([QaWimsExport.load(exportJobs,{url:SUPA_URL,key:SUPA_KEY,token:dashTok()}),loadAgentNames()]);
    exportJobs.forEach(j=>{wimsColumns[j.id]=QaWimsExport.usageColumnsFor(j.id,wims);});
  }catch(e){ showToast('❌ QA export stopped: '+e.message+' — no incomplete WIMS archive was downloaded.'); return; }
  const zip=new JSZip();

  // --- Excel with all subscriber info (matches the NEW LOADS layout) ---
  const rows=exportJobs.map(j=>({
    'DATE': j.load_date||(j.updated_at?dayStr(j.updated_at):''),
    'DISPATCH STATUS': j.dispatch_status||'',
    'TEAM ASSIGNED': QaWimsExport.officialTeamCode(j.team),
    'DRIVER': j.driver||'',
    'TECH1': j.tech1||'',
    'MAPPING TEAM': j.mapping_team||'',
    'MAPPING REMARKS': j.mapping_remarks||'',
    'DISPATCHED REMARKS': j.dispatched_remarks||'',
    'IBASS ACCT NO.': j.ibass_acct_no||'',
    'JOB ORDER NO.': j.job_order_no||'',
    'VAS NO': j.vas_no||'',
    '1P OR 2P': j.play_type||'',
    'SPECIAL NOTE': j.special_note||'',
    'REF NO.': j.ref_no||'',
    'NEW REF #': j.new_ref||'',
    'PRIMARY NO.': j.primary_no||'',
    'OTHER CONTACT NO.': j.other_contact_no||'',
    'FIRST NAME': j.first_name||'',
    'MIDDLE NAME': j.middle_name||'',
    'LAST NAME': j.last_name||'',
    'HOUSE NO.': j.house_no||'',
    'STREET NAME': j.street_name||'',
    'VILLAGE / SUBDIVISION': j.village||'',
    'BRGY': j.brgy||'',
    'CITY': j.city||j.area||'',
    'SALES AGENT': agentLabel(j.created_by),
    'IN-CHARGE': j.in_charge||'',
    'SOURCE OF SALES': j.source_of_sales||'',
    'REFERRAL NAME': j.referral_name||'',
    'PLAN': j.plan||'',
    'PRIORITY': j.priority||'',
    'ACCOUNT': j.work_account||'',
    'DRIVER (CREW)': j.crew_driver||'',
    'TECH 1 (CREW)': j.crew_tech1||'',
    'TECH 2 (CREW)': j.crew_tech2||'',
    'MODE OF PAYMENT': j.payment_mode||'',
    'AMOUNT': (j.payment_amount!=null?j.payment_amount:''),
    'AR NO.': j.ar_no||'',
    'COMPLETED AT': j.updated_at?fmtWhen(j.updated_at):'',
    'VALIDATED': j.validated?'YES':'NO',
    'PHOTOS': (exportPhotos[j.id]||[]).length,
    'WO ID': j.id
  }));
  const wb=XLSX.utils.book_new();
  // Keep the complete original subscriber/JO columns first, followed by WIMS usage.
  // Preserve CPE/reel case exactly rather than uppercasing identifiers.
  const sheetRows=rows.map(row=>{
    const core=upperRows([row])[0];
    return {...core,...wimsColumns[row['WO ID']]};
  });
  const usageHeaders=Object.keys(wimsColumns[exportJobs[0].id]);
  const headers=[...new Set(sheetRows.flatMap(row=>Object.keys(row)))];
  // Move audit metadata after all visible columns, regardless of the first JO's data.
  const orderedHeaders=headers.filter(k=>!QaWimsExport.isAuditColumn(k)).concat(usageHeaders.filter(QaWimsExport.isAuditColumn));
  const ws=XLSX.utils.json_to_sheet(sheetRows,{header:orderedHeaders});
  const layout=QaWimsExport.worksheetLayout(sheetRows);
  const byHeader=Object.fromEntries(headers.map((name,i)=>[name,layout.columns[i]]));
  ws['!cols']=orderedHeaders.map(name=>byHeader[name]);
  ws['!autofilter']={ref:ws['!ref']};
  QaWimsExport.styleWorksheet(ws,sheetRows,orderedHeaders);
  XLSX.utils.book_append_sheet(wb, ws, 'Completed');
  zip.file(`AHBA_completed_${date}.xlsx`, XLSX.write(wb,{type:'array',bookType:'xlsx'}));

  // Assign every filename before concurrent downloads, so duplicate labels stay deterministic.
  const photosRoot=zip.folder('photos'),usedFolders=new Set(),entries=[];
  for(const j of exportJobs){
    const paths=exportPhotos[j.id]||[];if(!paths.length)continue;
    const name=safeName(qaArchiveSubscriber(j).name),type=qaArchiveJobType(j);
    const base=`${type.label}/${name} (${type.label})`;
    let folderName=base,number=2;
    while(usedFolders.has(folderName.toLowerCase()))folderName=`${base} (${number++})`;
    usedFolders.add(folderName.toLowerCase());
    const folder=photosRoot.folder(folderName),labels=Object.create(null),filenames=new Set();
    paths.forEach((photo,i)=>{
      const label=safeName(photo.label||('Photo '+(i+1)));let number=(labels[label]||0)+1,filename;
      do{filename=`${name} - ${label}${number>1?' ('+number+')':''}`;number++;}while(filenames.has(filename));
      labels[label]=number-1;filenames.add(filename);
      entries.push({folder,photo,jobId:j.id,filename});
    });
  }
  if(exportButton)exportButton.textContent=`Photos 0 / ${entries.length}`;
  showToast(`Downloading photos 0 / ${entries.length}…`);
  await downloadQaArchivePhotos(entries,(done,total)=>{
    if(exportButton)exportButton.textContent=`Photos ${done} / ${total}`;
    if(done===total || done%6===0)showToast(`Downloading photos ${done} / ${total}…`);
  });
  if(exportButton)exportButton.textContent='Creating ZIP…';
  showToast('Creating ZIP…');
  // Keep original image bytes; streaming avoids building each whole entry again in memory.
  const out=await zip.generateAsync({type:'blob',streamFiles:true,compression:'STORE'},metadata=>{
    if(exportButton)exportButton.textContent=`Creating ZIP ${Math.floor(metadata.percent)}%`;
  });
  const a=document.createElement('a'); a.href=URL.createObjectURL(out); a.download=`AHBA_completed_${date}.zip`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),15000);
  showToast('Archive downloaded (Excel + photos)');
  }catch(error){showToast('❌ QA archive stopped: '+error.message+' — retry the export; no partial ZIP was downloaded.');}
  finally{qaArchiveBusy=false;if(exportButton){exportButton.disabled=false;exportButton.innerHTML=originalButtonHtml||'Download ZIP';}}

}
async function clearCloud(){
  if(qaArchiveBusy){showToast('Wait for the ZIP download to finish before clearing photos.');return;}
  if(!dashCanEdit('completed')){ showToast('Clearing QA photos is GC-only'); return; }
  const date=$('#compDate').value||manilaToday();
  if(!compJobs.length){showToast('Nothing to clear for this day');return;}
  const snapshot=compJobs.flatMap(j=>(compPhotos[j.id]||[]).map(p=>({...p,job_id:j.id})));
  const retained=snapshot.filter(p=>String(p.path).startsWith('qa-corrections/')).length;
  const selected=snapshot.filter(p=>!String(p.path).startsWith('qa-corrections/'));
  if(!selected.length){showToast(retained?'Corrected photos and their history are retained.':'No photos to clear');return;}
  if(selected.some(p=>!/^\d+$/.test(String(p.id)))){showToast('Reload the current photos before clearing them.');return;}
  const allPaths=[...new Set(selected.map(p=>p.path))];
  if(!confirm(`Delete ${allPaths.length} ordinary photo(s) from the cloud for ${date}?\n\nDownload the ZIP archive FIRST. ${retained} corrected photo(s) and their history will be retained. Job records are kept. Ordinary image removal cannot be undone.`))return;
  showToast('Clearing ordinary photos from cloud…');
  try{
    for(let i=0;i<allPaths.length;i+=100){
      const r=await fetch(`${SUPA_URL}/storage/v1/object/job-photos`,{method:'DELETE',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:JSON.stringify({prefixes:allPaths.slice(i,i+100)})});
      await reqOk(r,'Photo clear (batch '+(Math.floor(i/100)+1)+')');
    }
    const quote=value=>'"'+String(value).replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"';
    for(let i=0;i<selected.length;i+=25){
      const filters=selected.slice(i,i+25).map(p=>`and(job_id.eq.${quote(p.job_id)},id.eq.${p.id},path.eq.${quote(p.path)})`);
      const r=await fetch(`${SUPA_URL}/rest/v1/job_photos?or=${encodeURIComponent('('+filters.join(',')+')')}`,{method:'DELETE',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),Prefer:'return=minimal'}});
      await reqOk(r,'Selected photo-record clear');
    }
    showToast('Ordinary cloud photos cleared; corrected photos and history retained.');renderCompleted();
  }catch(e){showToast('Clear failed: '+e.message);}
}

// ---------- Load History (weekly archive of all loads) ----------
// Ang remarks ng team sa isang HANAY, anuman ang kinahinatnan ng load:
//   Completed  → "COMPLETED"
//   Incomplete → ang dahilang pinili ng team (negative_remark)
//   Cancelled  → ang dahilang pinili ng team (cancel_remark)
// Ang mga cancelled BAGO idagdag ang cancel_remark ay may dahilan lang sa history,
// kaya binabawi natin ito roon: "[petsa] Cancelled: <dahilan> (2 photos) (by ...)".
function teamRemarks(j){
  const st=(j.status||'').toLowerCase();
  if(st==='completed') return 'COMPLETED';
  if(st==='negative')  return j.negative_remark||'';
  if(st==='cancelled'){
    if(j.cancel_remark) return j.cancel_remark;
    const h=j.history||'';
    // 1) dahilang ibinigay mismo sa pag-cancel (bagong format)
    let m=h.match(/\]\s*Cancelled:\s*([\s\S]*?)\s*\(\d+\s*photos?\)/i);
    if(m) return m[1].trim();
    // 1b) mas lumang format: "Cancelled (by AHBA_SLI009): change plan"
    m=h.match(/\]\s*Cancelled\s*\(by [^)]*\):\s*([^\n]+)/i);
    if(m) return m[1].trim();
    // 2) marami ang na-Incomplete muna bago na-cancel — ang huling paliwanag ng team
    //    ay nasa Negative na linya. Iyon pa rin ang remarks ng team.
    if(j.negative_remark) return j.negative_remark;
    const negs=h.match(/\]\s*Negative:\s*([\s\S]*?)\s*\(\d+\s*photos?\)/gi);
    if(negs&&negs.length){
      const last=negs[negs.length-1].match(/\]\s*Negative:\s*([\s\S]*?)\s*\(\d+\s*photos?\)/i);
      if(last) return last[1].trim();
    }
    // 3) kinancel ng dispatcher sa console — walang hinihinging dahilan doon
    if(/Status → Cancelled \(by Dispatcher\)/i.test(h)) return 'CANCELLED BY DISPATCHER (NO REASON RECORDED)';
    return '';
  }
  return '';
}
function jobToRow(j,nPhotos){
  return {
    'DATE': j.load_date||(j.updated_at?dayStr(j.updated_at):''),
    'DISPATCH STATUS': j.dispatch_status||'',
    'STATUS': statusLabel(j.status||''),
    'TEAM ASSIGNED': j.team||'',
    'DRIVER': j.driver||'', 'TECH1': j.tech1||'', 'MAPPING TEAM': j.mapping_team||'',
    'MAPPING REMARKS': j.mapping_remarks||'', 'DISPATCHED REMARKS': j.dispatched_remarks||'',
    'IBASS ACCT NO.': j.ibass_acct_no||'', 'JOB ORDER NO.': j.job_order_no||'', 'VAS NO': j.vas_no||'',
    '1P OR 2P': j.play_type||'', 'SPECIAL NOTE': j.special_note||'', 'REF NO.': j.ref_no||'', 'NEW REF #': j.new_ref||'',
    'PRIMARY NO.': j.primary_no||'', 'OTHER CONTACT NO.': j.other_contact_no||'', 'EMAIL': j.email||'',
    'FIRST NAME': j.first_name||'', 'MIDDLE NAME': j.middle_name||'', 'LAST NAME': j.last_name||'',
    'HOUSE NO.': j.house_no||'', 'STREET NAME': j.street_name||'', 'VILLAGE / SUBDIVISION': j.village||'',
    'BRGY': j.brgy||'', 'CITY': j.city||j.area||'',
    'SALES AGENT': agentLabel(j.created_by), 'IN-CHARGE': j.in_charge||'', 'SOURCE OF SALES': j.source_of_sales||'', 'REFERRAL NAME': j.referral_name||'',
    'PLAN': j.plan||'', 'PRIORITY': j.priority||'', 'DISPATCH COUNT': j.dispatch_count||0,
    'ACCOUNT': j.work_account||'', 'DRIVER (CREW)': j.crew_driver||'', 'TECH 1 (CREW)': j.crew_tech1||'', 'TECH 2 (CREW)': j.crew_tech2||'',
    'MODE OF PAYMENT': j.payment_mode||'', 'AMOUNT': (j.payment_amount!=null?j.payment_amount:''), 'AR NO.': j.ar_no||'',
    'NEGATIVE REMARK': j.negative_remark||'', 'TEAM REMARKS': teamRemarks(j),
    'LAST UPDATE': j.updated_at?fmtWhen(j.updated_at):'',
    'VALIDATED': j.validated?'YES':'NO', 'WO ID': j.id
  };
}
function findJob(id){ return jobs.find(x=>x.id===id)||histJobs.find(x=>x.id===id)||(Array.isArray(histDeleted)?histDeleted.find(x=>x.id===id):null)||compJobs.find(x=>x.id===id)||valJobs.find(x=>x.id===id)||(Array.isArray(dashHist)?dashHist.find(x=>x.id===id):null)||null; }
let histJobs=[], histDeleted=[];
async function renderHistory(){
  const fromEl=$('#histFrom'), toEl=$('#histTo'), body=$('#historyBody'); if(!body)return;
  if(toEl&&!toEl.value) toEl.value=manilaToday();
  if(fromEl&&!fromEl.value){ const d=new Date(); d.setDate(d.getDate()-6); fromEl.value=d.toLocaleDateString('en-CA',{timeZone:TZ}); }
  if(fromEl)fromEl.onchange=renderHistory; if(toEl)toEl.onchange=renderHistory;
  const from=fromEl.value, to=toEl.value;
  body.innerHTML=`<tr><td colspan="8" class="empty-cell">Loading…</td></tr>`;
  await loadAgentNames();
  // Scope the fetch to the selected date range ON THE SERVER (load_date, or updated_at
  // for rows with no load_date) instead of pulling every job and filtering in the browser.
  // Same rows as before, but only the chosen week — fast even as history grows / GC sees all orgs.
  const fs=(from+'T00:00:00+08:00').replace('+','%2B'), es=(to+'T23:59:59.999+08:00').replace('+','%2B');
  const rangeQ=`or=(and(load_date.gte.${from},load_date.lte.${to}),and(load_date.is.null,updated_at.gte.${fs},updated_at.lte.${es}))`;
  // PostgREST caps EVERY response at 1000 rows no matter the requested limit, so a wide range
  // (or a busy week) silently dropped the OLDEST days of the export — the reported "hindi
  // nakukuha yung buong selected date." Page through 1000 at a time until the whole range is
  // drained, so every load in the period is included in the table, the stats, and the export.
  let all=[];
  try{
    for(let offset=0; offset<50000; offset+=1000){
      const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=*&${rangeQ}&order=updated_at.desc&limit=1000&offset=${offset}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
      if(!r.ok) break;
      const page=await r.json();
      all=all.concat(page);
      if(page.length<1000) break;   // huling page — wala nang natira
    }
  }catch(e){}
  const dayOf=j=> j.load_date?String(j.load_date).slice(0,10) : (j.updated_at?new Date(j.updated_at).toLocaleDateString('en-CA',{timeZone:TZ}):'');
  const isSuper=!!(window.dashUser&&window.dashUser.is_super);
  const inRange=all.filter(j=>{const d=dayOf(j);return d&&d>=from&&d<=to;});
  histJobs=inRange.filter(j=>!j.deleted_at);                  // live set → stats, export, normal table
  histDeleted=isSuper ? inRange.filter(j=>j.deleted_at) : []; // soft-deleted set → Superadmin only
  $('#histTotal').textContent=histJobs.length;
  $('#histCompleted').textContent=histJobs.filter(j=>j.status==='completed').length;
  $('#histNegative').textContent=histJobs.filter(j=>j.negative_remark).length;
  $('#histCancelled').textContent=histJobs.filter(j=>j.status==='cancelled').length;
  // Team filter from the loads in range (preserve current pick).
  const teamSel=$('#histfTeam');
  if(teamSel){ const cur=teamSel.value; const teams=[...new Set(histJobs.concat(histDeleted).map(j=>j.team).filter(Boolean))].sort();
    teamSel.innerHTML='<option value="">All teams</option>'+teams.map(t=>`<option value="${t}">${t}</option>`).join('');
    if(teams.includes(cur)) teamSel.value=cur; }
  // Superadmin-only "🗑 Deleted" status option (soft-deleted loads still viewable here).
  const stSel=$('#histfStatus');
  if(stSel){
    let delOpt=stSel.querySelector('option[value="deleted"]');
    if(isSuper){ if(!delOpt){ delOpt=document.createElement('option'); delOpt.value='deleted'; stSel.appendChild(delOpt); } delOpt.textContent=`🗑 Deleted (${histDeleted.length})`; }
    else if(delOpt){ if(stSel.value==='deleted') stSel.value=''; delOpt.remove(); }
    if(!stSel.dataset.wired){ stSel.dataset.wired='1'; stSel.onchange=renderHistoryRows; if(teamSel) teamSel.onchange=renderHistoryRows; const tySel=$('#histfType'); if(tySel) tySel.onchange=renderHistoryRows; }
  }
  renderHistoryRows();
}
// JO type ng isang load para sa Billing filter (owner 2026-11-14): console encodes
// carry load_type (SLI/Migration/SLR/Transfer/IPTV); mobile sales encodes have no
// load_type → service_type 'Installation' = SLI; technician repair tickets are
// SLRT-* ids with service_type 'SLR'.
function histJoType(j){
  const lt=String((j&&j.load_type)||'').trim().toUpperCase();
  if(lt) return lt;
  if(String((j&&j.id)||'').toUpperCase().startsWith('SLRT-')) return 'SLR';
  const svc=String((j&&j.service_type)||'').trim().toUpperCase();
  if(svc.includes('SLR')) return 'SLR';
  if(svc.includes('INSTALL')) return 'SLI';
  if(svc.includes('MIGRA')) return 'MIGRATION';
  if(svc.includes('TRANSFER')) return 'TRANSFER';
  if(svc.includes('IPTV')) return 'IPTV';
  return '';
}
// Render the weekly-load-log table from histJobs, applying the JO-type + Status + Team filters.
function renderHistoryRows(){
  const body=$('#historyBody'); if(!body) return;
  const st=($('#histfStatus')&&$('#histfStatus').value)||'', tm=($('#histfTeam')&&$('#histfTeam').value)||'';
  const ty=($('#histfType')&&$('#histfType').value)||'';
  const dayOf=j=> j.load_date?String(j.load_date).slice(0,10) : (j.updated_at?new Date(j.updated_at).toLocaleDateString('en-CA',{timeZone:TZ}):'');
  let rows;
  if(st==='deleted'){ rows=(histDeleted||[]); }                 // Superadmin: the soft-deleted loads
  else { rows=(histJobs||[]); if(st) rows=rows.filter(j=>(j.status||'')===st); }
  if(ty) rows=rows.filter(j=>histJoType(j)===ty);               // SLI only / SLR only (blank = both/all)
  if(tm) rows=rows.filter(j=>(j.team||'')===tm);
  if(!rows.length){ body.innerHTML=`<tr><td colspan="8" class="empty-cell">No loads match the filter.</td></tr>`; return; }
  body.innerHTML=rows.map(j=>{
    const del=!!j.deleted_at;
    const stCell=del?`<span class="status cancelled" title="Deleted by ${esc(j.deleted_by||'—')}">🗑 Deleted</span>`:`<span class="status ${j.status}">${statusLabel(j.status||'')}</span>`;
    return `<tr data-detail="${j.id}" style="cursor:pointer${del?';opacity:.65':''}"><td>${dayOf(j)}</td><td><strong>${j.id}</strong></td><td>${j.job_order_no||'—'}</td><td><strong>${esc(j.subscriber||'—')}</strong></td><td>${j.team||'—'}</td><td>${stCell}</td><td>⟳ ${j.dispatch_count||0}</td><td>${esc(j.area||j.city||'—')}</td></tr>`;
  }).join('');
  $$('#historyBody [data-detail]').forEach(r=>r.onclick=()=>openJobDetail(r.dataset.detail));
}
async function exportHistoryExcel(){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  if(!histJobs.length){showToast('Nothing to export for this range');return}
  await loadAgentNames();
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(upperRows(histJobs.map(j=>jobToRow(j)))), 'Load History');
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'})); a.download=`AHBA_load_history_${$('#histFrom').value}_to_${$('#histTo').value}.xlsx`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  showToast('Load history exported (Excel)');
}

// ---------- Remittance (daily team collections) ----------
let remJobs=[];
function currentOperator(){ const u=window.dashUser; const nm=u?(u.display_name||u.username):'Allec Zandre A. Halili'; const rl=u?(u.is_super?'Superadmin':(u.role_label||'')):''; return nm+(rl?(' ('+rl+')'):''); }
async function renderRemittance(){
  const dEl=$('#remDate'); if(dEl&&!dEl.value){dEl.value=manilaToday();dEl.onchange=renderRemittance;}
  const date=dEl?dEl.value:manilaToday();
  const body=$('#remittanceBody'); if(!body)return;
  body.innerHTML=`<tr><td colspan="9" class="empty-cell">Loading…</td></tr>`;
  const all=await fetchCompleted(date);
  // Remittance is per-org (collections follow the owner org). Show only YOUR OWN org's loads —
  // AHBA sees AHBA only; each subcon sees its own (RLS already scopes subcons, this scopes the GC's cross-org view).
  const myOrg=myOrgId();
  remJobs=all.filter(j=>(j.payment_amount!=null&&Number(j.payment_amount)>0)||j.payment_mode)
             .filter(j=> !myOrg || String(j.org_id||'')===myOrg );
  const sb=$('#remSearch'); if(sb&&!sb._wired){ sb._wired=true; sb.oninput=remDraw; }
  remRefresh();
}
function remRefresh(){
  const sum=k=>remJobs.reduce((a,b)=>a+(k(b)||0),0);
  const totalCol=sum(j=>Number(j.payment_amount)||0);
  const recAmt=sum(j=>j.remittance_received?(Number(j.payment_amount)||0):0);
  const gcash=sum(j=>j.payment_mode==='Gcash'?(Number(j.payment_amount)||0):0);
  const cash=sum(j=>j.payment_mode==='Cash Remittance'?(Number(j.payment_amount)||0):0);
  const set=(id,v)=>{const el=$(id);if(el)el.textContent=v};
  set('#remTotal',money(totalCol)); set('#remReceived',money(recAmt)); set('#remPending',money(totalCol-recAmt)); set('#remCount',remJobs.length+'');
  set('#remGcash',money(gcash)); set('#remCash',money(cash));
  remDraw();
}
function remDraw(){
  const body=$('#remittanceBody'); if(!body)return;
  const q=($('#remSearch')?.value||'').toLowerCase().trim();
  const list=remJobs.filter(j=>!q || (j.subscriber||'').toLowerCase().includes(q) || String(j.job_order_no||'').toLowerCase().includes(q) || String(j.id||'').toLowerCase().includes(q));
  if(!list.length){const err=fetchCompleted._err?` · ⚠ ${fetchCompleted._err}`:'';body.innerHTML=`<tr><td colspan="9" class="empty-cell">${remJobs.length?'No match for "'+q+'".':'No collections declared for this day.'+err}</td></tr>`;return}
  body.innerHTML=list.map(j=>{
    const amt=j.payment_amount!=null?money(j.payment_amount):'—';
    const recd=j.remittance_received
      ? `<span class="status completed">✓ Received</span><div style="font-size:8px;color:#8a9894;margin-top:2px">${j.remittance_received_by||''}${j.remittance_received_at?' · '+fmtWhen(j.remittance_received_at):''}</div>`
      : `<button class="assign-btn" data-received="${j.id}">Mark received</button>`;
    // Editable mode of payment (corrects technician mistakes; logged in history)
    const modeSel=`<select class="rem-mode" data-mode="${j.id}" style="font-size:9px;padding:3px 5px;border:1px solid #dfe5df;border-radius:7px"><option ${j.payment_mode==='Gcash'?'selected':''}>Gcash</option><option ${j.payment_mode==='Cash Remittance'?'selected':''}>Cash Remittance</option></select>`;
    return `<tr><td><strong>${j.id}</strong></td><td>${j.job_order_no||'—'}</td><td><strong>${j.team||'—'}</strong></td><td>${esc(j.work_account||'—')}</td><td>${esc(j.subscriber||'—')}</td><td>${modeSel}</td><td><strong>${amt}</strong></td><td>${esc(j.ar_no||'—')}</td><td>${recd}</td></tr>`;
  }).join('');
  $$('#remittanceBody [data-received]').forEach(b=>b.onclick=()=>markReceived(b.dataset.received));
  $$('#remittanceBody [data-mode]').forEach(s=>s.onchange=()=>editPaymentMode(s.dataset.mode, s.value));
}
async function editPaymentMode(jobId, mode){
  const j=remJobs.find(x=>x.id===jobId); if(!j||j.payment_mode===mode) return;
  const who=currentOperator(), now=new Date().toISOString(), prev=j.payment_mode||'—';
  try{
    const _r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({payment_mode:mode,updated_at:now})});
    await reqOk(_r,'Payment-mode edit');
    histLog(jobId, `Mode of payment corrected: ${prev} → ${mode} (by ${who})`);
    j.payment_mode=mode; remRefresh(); showToast(`${jobId}: mode → ${mode}`);
  }catch(e){ showToast('Update failed: '+(e.message||e)); }
}
async function markReceived(jobId){
  const j=remJobs.find(x=>x.id===jobId); if(!j)return;
  const who=currentOperator(), now=new Date().toISOString();
  try{
    const _r=await fetch(`${SUPA_URL}/rest/v1/jobs?id=eq.${encodeURIComponent(jobId)}`,{method:'PATCH',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({remittance_received:true,remittance_received_by:who,remittance_received_at:now,updated_at:now})});
    await reqOk(_r,'Remittance received');
    histLog(jobId, `Remittance received (${j.payment_mode||''} ${j.payment_amount!=null?money(j.payment_amount):''}${j.ar_no?' · AR '+j.ar_no:''}) by ${who}`);
    j.remittance_received=true; j.remittance_received_by=who; j.remittance_received_at=now;
    renderRemittance(); showToast(`${jobId}: remittance received`);
  }catch(e){ showToast('❌ Remittance NOT marked received — '+e.message); }
}
async function exportRemittance(){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  if(!remJobs.length){showToast('Nothing to export for this day');return}
  const rows=remJobs.map(j=>({
    'DATE': $('#remDate').value, 'WO ID': j.id, 'JOB ORDER NO.': j.job_order_no||'', 'TEAM': j.team||'',
    'ACCOUNT': j.work_account||'', 'DRIVER': j.crew_driver||'', 'SUBSCRIBER': j.subscriber||'',
    'MODE OF PAYMENT': j.payment_mode||'', 'AMOUNT': (j.payment_amount!=null?j.payment_amount:''), 'AR NO.': j.ar_no||'',
    'RECEIVED': j.remittance_received?'YES':'NO', 'RECEIVED BY': j.remittance_received_by||'', 'RECEIVED AT': j.remittance_received_at?fmtWhen(j.remittance_received_at):''
  }));
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(upperRows(rows)), 'Remittance');
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'})); a.download=`AHBA_remittance_${$('#remDate').value}.xlsx`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  showToast('Remittance exported (Excel)');
}

// ---------- Add Job Order (console intake → Validator, mirrors sales agent) ----------
let ordDocs={id:[],billing:[],premise:[]};
// Render the file-count + thumbnail strip for each document category, and wire the
// per-thumb ✕ remove buttons. Mirrors the mobile sales form's saRenderDocs().
function ordRenderDocs(){
  ['id','billing','premise'].forEach(cat=>{
    const arr=ordDocs[cat]||[];
    const b=$(`#orderModal [data-cnt="${cat}"]`); if(b) b.textContent=`${arr.length} file(s)`;
    const t=$(`#orderModal [data-thumbs="${cat}"]`);
    if(t){
      t.innerHTML=arr.map((f,i)=>`<span class="ord-thumb"><img src="${f._url||(f._url=URL.createObjectURL(f))}" alt=""><button type="button" data-remdoc="${cat}" data-remi="${i}" title="Remove">✕</button></span>`).join('');
      t.querySelectorAll('[data-remdoc]').forEach(btn=>btn.onclick=()=>{
        const c=btn.dataset.remdoc, idx=Number(btn.dataset.remi);
        const f=(ordDocs[c]||[])[idx]; if(f && f._url) URL.revokeObjectURL(f._url);
        ordDocs[c].splice(idx,1); ordRenderDocs();
      });
    }
  });
}
// Revoke any preview URLs and reset ordDocs + counts + thumbs back to empty.
function ordClearDocs(){
  ['id','billing','premise'].forEach(cat=>(ordDocs[cat]||[]).forEach(f=>{ if(f._url) URL.revokeObjectURL(f._url); }));
  ordDocs={id:[],billing:[],premise:[]};
  ordRenderDocs();
}
// Plan dropdowns for the console New work order form (match the mobile sales app)
const ORD_PLANS_SDU=['PLAN 999 - 100MBPS','PLAN 1500 - 300MBPS','PLAN 1699 - 600MBPS / 400MBPS (VICE VERSA)','PLAN 2000 - 500MBPS','PLAN 2500 - 2500MBPS','PLAN 3000 - 700MBPS / 1GBPS (VICE VERSA)','PLAN 3500 - 1GBPS'];
const ORD_PLANS_MDU=['PLAN 999 - 100MBPS','PLAN 1399 - 200MBPS','PLAN 1500 - 300MBPS','PLAN 2000 - 500MBPS'];
const ORD_PLANS_MDU_DOCSIS=['SKY FIBER 999 - 100MBPS','SKY FIBER 1399 - 200MBPS','SKY FIBER 1500 - 300MBPS','SKY FIBER 2000 - 500MBPS'];
const ORD_ADDONS=['SKY TV 99','SKY TV 299','SKY TV 499'];
// Quezon City barangays grouped by legislative district (1–6). Source: PSA / Wikipedia.
const QC_BRGYS={
"1":["Alicia","Bagong Pag-asa","Bahay Toro","Balingasa","Bungad","Damar","Damayan","Del Monte","Katipunan","Lourdes","Maharlika","Manresa","Mariblo","Masambong","N.S. Amoranto","Nayong Kanluran","Paang Bundok","Pag-ibig sa Nayon","Paltok","Paraiso","Phil-Am","Project 6","Ramon Magsaysay","Saint Peter","Salvacion","San Antonio","San Isidro Labrador","San Jose","Santa Cruz","Santa Teresita","Sto. Cristo","Santo Domingo","Siena","Talayan","Vasra","Veterans Village","West Triangle"],
"2":["Bagong Silangan","Batasan Hills","Commonwealth","Holy Spirit","Payatas"],
"3":["Amihan","Bagumbayan","Bagumbuhay","Bayanihan","Blue Ridge A","Blue Ridge B","Camp Aguinaldo","Claro (Quirino 3-B)","Dioquino Zobel","Duyan-duyan","E. Rodriguez","East Kamias","Escopa I","Escopa II","Escopa III","Escopa IV","Libis","Loyola Heights","Mangga","Marilag","Masagana","Matandang Balara","Milagrosa","Pansol","Quirino 2-A","Quirino 2-B","Quirino 2-C","Quirino 3-A","St. Ignatius","San Roque","Silangan","Socorro","Tagumpay","Ugong Norte","Villa Maria Clara","West Kamias","White Plains"],
"4":["Bagong Lipunan ng Crame","Botocan","Central","Damayang Lagi","Don Manuel","Doña Aurora","Doña Imelda","Doña Josefa","Horseshoe","Immaculate Concepcion","Kalusugan","Kamuning","Kaunlaran","Kristong Hari","Krus na Ligas","Laging Handa","Malaya","Mariana","Obrero","Old Capitol Site","Paligsahan","Pinagkaisahan","Pinyahan","Roxas","Sacred Heart","San Isidro Galas","San Martin de Porres","San Vicente","Santol","Sikatuna Village","South Triangle","Santo Niño","Tatalon","Teacher's Village East","Teacher's Village West","U.P. Campus","U.P. Village","Valencia"],
"5":["Bagbag","Capri","Fairview","Gulod","Greater Lagro","Kaligayahan","Nagkaisang Nayon","North Fairview","Novaliches Proper","Pasong Putik Proper","San Agustin","San Bartolome","Sta. Lucia","Sta. Monica"],
"6":["Apolonio Samson","Baesa","Balon Bato","Culiat","New Era","Pasong Tamo","Sangandaan","Sauyo","Talipapa","Tandang Sora","Unang Sigaw"]
};
function populateOrdBrgys(dist){
  const sel=$('#ord_brgy'); if(!sel) return; const cur=sel.value;
  // Ang mga pangalan ng barangay ay nakasulat na Title Case ("Bagong Pag-asa"), pero
  // ALL CAPS na ang sinasave ng form. Kung hindi pareho, hindi na mapipili ang naka-save
  // na barangay kapag nag-Edit & resubmit — mababakante ito at babagsak ang validation.
  // Kaya ALL CAPS na rin ang mga option, at case-insensitive ang paghahanap.
  const list=(QC_BRGYS[String(dist)]||[]).map(b=>String(b).toUpperCase());
  sel.innerHTML=list.length?'<option value="">— Select barangay —</option>'+list.map(b=>`<option>${b}</option>`).join(''):'<option value="">— Select district first —</option>';
  const want=String(cur||'').toUpperCase();
  if(list.includes(want)) sel.value=want;
}
function ordPopulatePlans(){
  const dw=($('#ord_dwelling')&&$('#ord_dwelling').value)||'SDU';
  const list=dw==='MDU DOCSIS'?ORD_PLANS_MDU_DOCSIS:(dw==='MDU'?ORD_PLANS_MDU:ORD_PLANS_SDU);
  const sel=$('#ord_plan'); if(sel){ const cur=sel.value; sel.innerHTML='<option value="">— Select plan —</option>'+list.map(p=>`<option>${p}</option>`).join(''); sel.value=list.includes(cur)?cur:''; }
  const ad=$('#ord_addon'); if(ad && !ad.options.length){ ad.innerHTML='<option value="">— None —</option>'+ORD_ADDONS.map(a=>`<option>${a}</option>`).join(''); }
}
function ordToggleAddonCount(){ const on=($('#ord_play')&&$('#ord_play').value)==='2-PLAY'; const w=$('#ord_addon_count_wrap'); if(w) w.style.display=on?'':'none'; if(!on&&$('#ord_addon_count')) $('#ord_addon_count').value=''; }
// Migration mirrors the SLI 1P/2P input, but a migration load may carry at most
// TWO CPE — the dropdown offers 1 and 2 only, where SLI allows 3.
function ordToggleMigCpe(){ const on=($('#ord_mig_play')&&$('#ord_mig_play').value)==='2-PLAY'; const w=$('#ord_mig_cpe_wrap'); if(w) w.style.display=on?'':'none'; if(!on&&$('#ord_mig_cpe')) $('#ord_mig_cpe').value=''; }
// IPTV Only: isang VAS Number input bawat piniling count (2 VAS = 2 espasyo).
function iptvRenderVas(){
  const n=Number(($('#iptv_vas_count')||{}).value)||0;
  const w=$('#iptvVasWrap'), box=$('#iptvVasInputs'); if(!w||!box) return;
  w.style.display=n?'':'none';
  const keep=[...box.querySelectorAll('.iptvVas')].map(i=>i.value);   // huwag mawala ang na-type na
  box.innerHTML=Array.from({length:n}).map((_,i)=>`<label class="field"><span>VAS Number ${i+1} *</span><input class="iptvVas" autocapitalize="characters" value="${(keep[i]||'').replace(/"/g,'&quot;')}"></label>`).join('');
}
// New Job Order has 3 types: SLI (full + docs), Migration (current/new plan, amount, ref · no docs),
// SLR (ticket no. only · no service, no docs). Subscriber + Address are shared by all.
// ── Console SHORT-FORM encode (owner 2026-11-25): parehong proseso ng mobile GC Sales —
// SDU/MDU FTTH = pinaikling required; MDU DOCSIS = buong dating form. Barangay type-ahead
// na may typo-autocorrect; District awtomatikong hinahango. Console = GC lagi.
const ORD_BRGY_DISTRICT=(()=>{ const m={}; Object.keys(QC_BRGYS).forEach(d=>QC_BRGYS[d].forEach(b=>{ m[String(b).toUpperCase()]=String(d); })); return m; })();
function ordLev(a2,b2){ a2=String(a2);b2=String(b2); if(Math.abs(a2.length-b2.length)>3) return 9;
  let prev=Array.from({length:b2.length+1},(_,i)=>i);
  for(let i=1;i<=a2.length;i++){ const cur=[i];
    for(let j=1;j<=b2.length;j++) cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a2[i-1]===b2[j-1]?0:1));
    prev=cur; }
  return prev[b2.length]; }
function ordBrgySuggest(q,limit){
  q=String(q||'').toUpperCase().trim(); if(!q) return [];
  const all=Object.keys(ORD_BRGY_DISTRICT);
  const out=all.filter(b=>b.startsWith(q));
  all.forEach(b=>{ if(!b.startsWith(q)&&b.includes(q)) out.push(b); });
  if(!out.length) all.map(b=>[ordLev(q,b),b]).filter(x=>x[0]<=3).sort((x,y)=>x[0]-y[0]).forEach(x=>out.push(x[1]));
  return out.slice(0,limit||6); }
function ordBrgyResolve(q){
  const Q=String(q||'').toUpperCase().trim(); if(!Q) return null;
  if(ORD_BRGY_DISTRICT[Q]) return Q;
  const s2=ordBrgySuggest(Q,2);
  if(s2.length===1) return s2[0];
  if(s2.length&&ordLev(Q,s2[0])<=2) return s2[0];
  return null; }
function ordShortMode(){
  const form=$('#orderForm'); if(!form) return false;
  if((form.dataset.ordtype||'SLI')!=='SLI') return false;
  const dw=($('#ord_dwelling')&&$('#ord_dwelling').value)||'SDU';
  return dw!=='MDU DOCSIS'; }
function ordApplyMode(){
  const form=$('#orderForm'); if(!form) return;
  const short=ordShortMode();
  form.classList.toggle('ord-short',short);
  // hidden na required selects ay haharang sa native validation — i-JS-gate sa short
  if($('#ord_district')) $('#ord_district').required=!short;
  if($('#ord_brgy')) $('#ord_brgy').required=!short;
  const pd=$('#ord_pref_date'); if(pd){ if(!pd.value) pd.value=manilaToday(); pd.min=manilaToday(); }
}
function ordBrgyPick(b){
  const inp=$('#ord_brgy_type'); if(inp) inp.value=b;
  const d=$('#ord_district_auto'); if(d) d.value=ORD_BRGY_DISTRICT[b]?('District '+ORD_BRGY_DISTRICT[b]):'';
  const sug=$('#ord_brgy_sug'); if(sug) sug.innerHTML='';
}
function ordBrgyWire(){
  const inp=$('#ord_brgy_type'); if(!inp||inp._wired) return; inp._wired=true;
  inp.addEventListener('input',()=>{
    const canon=ORD_BRGY_DISTRICT[inp.value.toUpperCase().trim()];
    const d=$('#ord_district_auto'); if(d) d.value=canon?('District '+canon):'';
    const sug=$('#ord_brgy_sug'); if(!sug) return;
    const list=canon?[]:ordBrgySuggest(inp.value,6);
    sug.innerHTML=list.map(b=>'<button type="button" class="obrgy-chip" data-obrgy="'+b+'">'+b+'</button>').join('');
    sug.querySelectorAll('[data-obrgy]').forEach(x=>x.onclick=()=>ordBrgyPick(x.dataset.obrgy));
  });
}
function setOrderType(t){
  t=t||'SLI';
  const form=$('#orderForm'); if(form) form.dataset.ordtype=t;
  $$('#ordTypeTabs [data-ordtype]').forEach(b=>b.classList.toggle('active',b.dataset.ordtype===t));
  const show=(id,on)=>{const el=$('#'+id); if(el) el.style.display=on?'':'none';};
  show('ordSecConn', t==='SLI');
  show('ordSecService', t==='SLI');
  ordApplyMode();
  show('ordSecMigration', t==='Migration');
  show('ordSecSlr', t==='SLR');
  show('ordSecTransfer', t==='Transfer');
  show('ordSecIptv', t==='IPTV');
  show('ordSecDocs', t==='SLI');
  const btn=$('#orderSubmit'); if(btn) btn.textContent=(t==='SLI')?'Submit for validation':'Dispatch Load';
}
let _sbc=null;
function sbc(){ if(typeof dashAuth!=='undefined' && dashAuth) return dashAuth; /* authenticated client */ if(!_sbc && window.supabase?.createClient) _sbc=window.supabase.createClient(SUPA_URL,SUPA_KEY); return _sbc; }
function compressImage(file,maxDim=1000,targetKB=90){
  return new Promise(resolve=>{
    if(!file || !(file.type||'').startsWith('image/')){ resolve(file); return; }
    const img=new Image(); const url=URL.createObjectURL(file);
    img.onload=async()=>{
      let w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
      let scale=Math.min(1,maxDim/Math.max(w,h)); w=Math.round(w*scale); h=Math.round(h*scale);
      const draw=(ww,hh)=>{const c=document.createElement('canvas');c.width=ww;c.height=hh;c.getContext('2d').drawImage(img,0,0,ww,hh);return c;};
      let cv=draw(w,h);
      const toBlob=(c,q)=>new Promise(r=>c.toBlob(b=>r(b),'image/jpeg',q));
      let q=0.5, blob=await toBlob(cv,q);
      while(blob && blob.size>targetKB*1024 && q>0.3){ q=Math.round((q-0.05)*100)/100; blob=await toBlob(cv,q); }
      if(blob && blob.size>targetKB*1024 && Math.max(w,h)>720){ w=Math.round(w*0.75); h=Math.round(h*0.75); cv=draw(w,h); blob=await toBlob(cv,0.4); }
      URL.revokeObjectURL(url); resolve(blob||file);
    };
    img.onerror=()=>{ URL.revokeObjectURL(url); resolve(file); };
    img.src=url;
  });
}
let ordEditId=null;   // when set, submitOrder UPDATES this rejected order (resubmit) instead of inserting a new one
let ordInfoEdit=false; // INFO-ONLY console edit (owner 2026-11-25): parehong form, pero hindi ginagalaw ang status/team/load
// Open the New Work Order form PRE-FILLED from a rejected order, in resubmit mode.
async function editRejectedOrder(jobId){
  ordInfoEdit=false;
  let j=(valRejected||[]).find(x=>x.id===jobId)||findJob(jobId);
  // Lite na ang Rejected list — kunin ang buong record para kumpleto ang form pre-fill + banner.
  const _full=await fetchFullJob(jobId);
  if(_full){ if(j) Object.assign(j,_full); else j=_full; }
  if(!j){ showToast('Order not found — refresh and try again'); return; }
  ordEditId=jobId; ordClearDocs();
  openModal($('#orderModal'));
  // Ipakita sa encoder (GC o Subcon) kung SINO ang unang nag-check for validation at ANO ang remarks.
  const ovb=$('#ordValBanner');
  if(ovb){ const h=valCheckBanner(j,'Validation check — this order was reviewed'); ovb.innerHTML=h; ovb.style.display=h?'':'none'; }
  const type=j.load_type||'SLI'; setOrderType(type);
  const hd=$('#orderModal .modal-head h2'); if(hd) hd.textContent='Edit & resubmit order';
  const btn=$('#orderSubmit'); if(btn) btn.textContent='Resubmit for validation';
  const setv=(name,val)=>{ const el=$(`#orderForm [name="${name}"]`); if(el) el.value=(val==null?'':val); };
  ['first_name','middle_name','last_name','birth_date','primary_no','other_contact_no','email','house_no','street_name','village'].forEach(k=>setv(k,j[k]));
  ordDupClear();
  if($('#ord_city')) $('#ord_city').value=j.city||'QUEZON CITY';
  if($('#ord_district')) $('#ord_district').value=j.district||''; populateOrdBrgys(j.district||'');
  // ALL CAPS ang options ngayon — itugma anuman ang pagkakasulat ng lumang record
  if($('#ord_brgy')) $('#ord_brgy').value=String(j.brgy||'').toUpperCase();
  const note=/^REJECTED/i.test((j.special_note||''))?'':(j.special_note||'');   // drop the rejection text from the editable note
  if(type==='SLI'){
    if($('#ord_dwelling')) $('#ord_dwelling').value=j.dwelling_type||'SDU'; ordPopulatePlans();
    if($('#ord_brgy_type')) ordBrgyPick(String(j.brgy||'').toUpperCase());
    if($('#ord_pref_date')) $('#ord_pref_date').value=(/^\d{4}-\d{2}-\d{2}$/.test(String(j.schedule||''))?j.schedule:manilaToday());
    ordApplyMode();
    if($('#ord_plan')) $('#ord_plan').value=j.plan||''; if($('#ord_addon')) $('#ord_addon').value=j.add_on||'';
    setv('ref_no',j.ref_no); if($('#ord_play')) $('#ord_play').value=j.play_type||'1-PLAY'; ordToggleAddonCount();
    if($('#ord_addon_count')) $('#ord_addon_count').value=j.addon_count||'';
    setv('install_fee_type',j.install_fee_type); setv('amount_to_collect',j.amount_to_collect!=null?j.amount_to_collect:'');
    setv('source_of_sales',j.source_of_sales); setv('referral_name',j.referral_name); setv('special_note',note);
  } else if(type==='Migration'){
    setv('current_plan',j.current_plan); setv('mig_plan',j.plan); setv('mig_amount',j.amount_to_collect!=null?j.amount_to_collect:''); setv('mig_ref',j.ref_no); setv('mig_note',note);
    if($('#ord_mig_play')) $('#ord_mig_play').value=j.play_type||'1-PLAY'; ordToggleMigCpe();
    if($('#ord_mig_cpe')) $('#ord_mig_cpe').value=j.addon_count||'';
  } else { setv('ticket_no',j.ticket_no); setv('slr_note',note); }
  $$('#orderModal [data-cnt]').forEach(b=>b.textContent='keeping existing');
}
// ---------- Duplicate check (2026-09-05; policy rework 2026-11-12) ----------
// Server-side RPC scans ALL JOs all-time (any status, soft-deleted excluded) —
// one logic shared with mobile, no client row caps. Fails OPEN if the RPC is
// missing/unreachable (the insert itself would fail too if the API were down).
// Owner 2026-11-12: the ENCODER no longer sees any duplicate % and is never
// blocked — every encode pushes through. The check now runs SILENTLY AFTER a
// successful submit (dupLogFlags → jo_dup_flags table, GC-only). The VALIDATOR
// keeps the live % in openValidate, including the 100%-superadmin approve gate.
async function dupCheckJO(p,client,excludeId){
  try{
    const {data,error}=await client.rpc('check_duplicate_jo',{
      p_first:p.first,p_middle:p.middle||'',p_last:p.last,p_birth:p.birth||null,
      p_primary:p.primary||'',p_ocn:p.ocn||'',p_email:p.email||'',
      p_house:p.house||'',p_street:p.street||'',p_village:p.village||'',
      p_brgy:p.brgy||'',p_district:p.district||'',p_order_type:p.orderType||'SLI',p_exclude_id:excludeId||null});
    if(error){ console.warn('duplicate check unavailable:',error.message); return null; }
    return data;
  }catch(err){ console.warn('duplicate check unavailable:',err); return null; }
}
function ordDupClear(){ const p=$('#ordDupPanel'); if(p){p.style.display='none';p.innerHTML='';} }
// 🗂 Tahimik na duplicate logging (owner 2026-11-12) — tumatakbo PAGKATAPOS ng
// matagumpay na submit, fire-and-forget: hindi hinihintay, walang UI, walang
// history line (para hindi makita ng encoder ang %). Ang GC-only na Duplicate
// registry tab (Validation page) ang nagbabasa ng jo_dup_flags.
async function dupLogFlags(jobId,p,client,source){
  try{
    const dup=await dupCheckJO(p,client,jobId);
    if(!dup||!dup.matches||!dup.matches.length) return;
    const {error}=await client.rpc('log_dup_flags',{p_job_id:jobId,p_matches:dup.matches,p_source:source||'console'});
    if(error) console.warn('dup registry log unavailable:',error.message);
  }catch(e){ console.warn('dup registry log unavailable:',e); }
}
// Override: i-exempt ang lumang JO sa duplicate check, itala sa history nito.
// (Ginagamit pa rin sa JO detail — jdDupExempt; nililinis nito ang VALIDATOR view.)
async function dupExemptCore(oldId){
  if(!confirm(`Allow re-encode?\n\nThe old JO ${oldId} will be EXEMPTED from the duplicate check. It stays visible everywhere in the system — only the duplicate check will skip it.\n\nYour name will be logged in this JO's history as the one who allowed it.`)) return false;
  const client=sbc(); if(!client){ showToast('Cloud client still loading — try again'); return false; }
  try{
    const {error}=await client.from('jobs').update({dup_exempt:true,updated_at:new Date().toISOString()}).eq('id',oldId);
    if(error) throw error;
    const _u=window.dashUser||{};
    const _who=(_u.display_name||_u.username||'Console')+(_u.is_super?' (Superadmin)':(_u.role_label?` (${_u.role_label})`:''));
    histLog(oldId,`Duplicate-check override by ${_who} — re-encode of this subscriber allowed (requested by the sales agent)`);
    const _j=findJob(oldId); if(_j) _j.dup_exempt=true;
    return true;
  }catch(e){ showToast('Override failed: '+(e.message||e)); return false; }
}
// 🔓 From the JO DETAIL modal (owner 2026-10-03): dispatcher/validator exempts the old JO
// na sinabi ng sales agent, nang hindi na kailangang i-type ulit ang buong encode form.
async function jdDupExempt(oldId){
  if(!(await dupExemptCore(oldId))) return;
  showToast('Re-encode allowed — the sales agent can now submit this subscriber.');
  const bx=$('#jdDupEx');
  if(bx){ const d=bx.parentElement; if(d) d.innerHTML='<b>Duplicate check</b>🔓 Exempted — re-encode of this subscriber is allowed'; }
}
let ordSubmitBusy=false;   // in-flight guard — one click = one JO (owner 2026-10-01: twin-JO bug)
// Console info-edit (owner 2026-11-25): buksan ang BUONG order form para sa isang
// validated/pending na JO — lahat ng field na inalis sa GC Sales short form ay dito
// pinupunan/ine-edit ng console user; ang status/team/load ay hindi ginagalaw.
async function editOrderInfo(jobId){
  await editRejectedOrder(jobId);
  if(ordEditId!==jobId) return;   // nabigo ang prefill — huwag i-arm ang info mode
  ordInfoEdit=true;
  const hd=$('#orderModal .modal-head h2'); if(hd) hd.textContent='Edit order info';
  const btn=$('#orderSubmit'); if(btn) btn.textContent='Save changes';
}
async function submitOrder(e){
  e.preventDefault();
  if(ordSubmitBusy) return;
  ordSubmitBusy=true;
  try{ await submitOrderInner(e); } finally { ordSubmitBusy=false; }
}
async function submitOrderInner(e){
  const f=Object.fromEntries(new FormData($('#orderForm')));
  const err=m=>{const el=$('#orderErr'); if(el)el.textContent=m||'';};
  err('');
  // Lahat ng ini-encode ay ALL CAPS — pantay ang hitsura ng datos sa buong sistema
  // at sa extraction. Ang mga numero ay hindi naaapektuhan ng pagpapalaki ng letra.
  const t=v=>(v||'').trim().toUpperCase();
  const ordType=($('#orderForm').dataset.ordtype)||'SLI';   // SLI · Migration · SLR
  const fn=t(f.first_name), ln=t(f.last_name), dist=t(f.district), brgy=t(f.brgy), city=t(f.city)||'QUEZON CITY', pno=t(f.primary_no), ono=t(f.other_contact_no);
  // Email is NOT uppercased (emails are case-sensitive in the local part) — read raw, lowercased.
  const email=(f.email||'').trim().toLowerCase();
  // SHORT FORM (console, SLI FTTH — owner 2026-11-25): sundan ang mobile GC Sales process.
  const shortMode=ordShortMode();
  let shortBrgy='', shortDist='', shortPref='';
  if(shortMode){
    shortPref=($('#ord_pref_date')?$('#ord_pref_date').value:'')||manilaToday();
    const canon=ordBrgyResolve($('#ord_brgy_type')?$('#ord_brgy_type').value:'');
    if(!fn||!ln){ err('Please fill: first & last name.'); return; }
    if(!t(f.street_name)){ err('Street name is required.'); return; }
    if(!canon){ err('Barangay not recognized — type it and pick from the suggestions.'); return; }
    shortBrgy=canon; shortDist=ORD_BRGY_DISTRICT[canon]||'';
    if(shortPref<manilaToday()){ err('Preferred installation date cannot be in the past.'); return; }
  }
  if(!shortMode && (!fn||!ln||!pno||!dist||!brgy)){ err('Please fill: first & last name, primary no., district, and barangay.'); return; }
  // Transfer/IPTV = existing subscriber na — optional ang email doon; required pa rin sa iba.
  const emailOptional=(ordType==='Transfer'||ordType==='IPTV');
  if(!email && !emailOptional){ err('Email address is required.'); return; }
  if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ err('Enter a valid email address (name@email.com).'); return; }
  if(!/^\d{11}$/.test(pno)){ err('Primary no. must be exactly 11 digits (numbers only).'); return; }
  // Owner 2026-11-05: Secondary contact no. ay REQUIRED sa BAGONG encode kapag GC
  // (laging on) o naka-ON ang contractor flag. Edit/resubmit ng lumang JO = hindi
  // hinaharang (parehong patakaran ng birth_date — nauna ang mga record sa field).
  if(secReqMine===null){ try{ await loadSecReq(); }catch(_e){} }
  if(!ordEditId && !shortMode && secReqNow() && !ono){ err('Secondary contact no. is required (11 digits).'); return; }
  if(ono && !/^\d{11}$/.test(ono)){ err('Secondary contact no. must be 11 digits (numbers only).'); return; }
  // Date of birth: required on NEW encodes; optional on edit/resubmit (old JOs predate the field).
  const bday=(f.birth_date||'').trim();
  if(!ordEditId && !shortMode && !bday){ err('Date of birth is required.'); return; }
  if(bday && bday>manilaToday()){ err('Date of birth cannot be in the future.'); return; }
  if(ordType==='SLI'){
    if(!shortMode && f.play_type==='2-PLAY' && !t(f.addon_count)){ err('For 2-PLAY, select how many add-ons are included.'); return; }
    if(!ordEditId && !ordDocs.id.length){ err('A Valid ID photo is required.'); return; }
  }
  if(ordType==='Migration'){
    if(f.mig_play_type==='2-PLAY' && !t(f.mig_cpe_count)){ err('For a 2-PLAY migration, select how many CPE are included (maximum 4).'); return; }
  }
  if(ordType==='SLR' && !t(f.ticket_no)){ err('Ticket No. is required for SLR Loads.'); return; }
  if(ordType==='Transfer'){
    if(!t(f.trf_ibas)){ err('IBAS Number is required for Transfer SDU–MDU.'); return; }
    if(!t(f.trf_jo)){ err('JO Number is required for Transfer SDU–MDU.'); return; }
    if(!t(f.trf_new_address)){ err('New Address is required for Transfer SDU–MDU.'); return; }
    if(!f.trf_cpe){ err('Select CPE — Same or New.'); return; }
    if(await joTaken(t(f.trf_jo),null)){ err('JO Number already used by another job order.'); return; }
  }
  if(ordType==='IPTV'){
    if(!t(f.iptv_plan)){ err('Plan is required for IPTV Only.'); return; }
    if(!f.iptv_vas_count){ err('Select the Count of VAS.'); return; }
    const vasVals=$$('.iptvVas').map(i=>i.value.trim().toUpperCase());
    if(!vasVals.length||vasVals.some(v=>!v)){ err('Enter all VAS Number(s) — one per VAS.'); return; }
  }
  const client=sbc(); if(!client){ err('Cloud client still loading — try again in a moment.'); return; }
  const btn=$('#orderSubmit'); btn.disabled=true; btn.textContent='Submitting…';
  const restoreBtn=()=>{ btn.disabled=false; btn.textContent=(ordType==='SLI'?'Submit for validation':'Dispatch Load'); };
  // Owner 2026-11-12: WALANG duplicate gate sa encoder — lahat ng encode ay tuloy.
  // Ang check ay tahimik na tatakbo PAGKATAPOS ng matagumpay na submit (dupLogFlags)
  // at mapupunta sa GC-only Duplicate registry; ang VALIDATOR pa rin ang live na
  // nakakakita ng % at nagdedesisyon bago ang dispatch.
  const dupPayload={first:fn,middle:t(f.middle_name),last:ln,birth:bday,primary:pno,ocn:ono,email:email,
    house:t(f.house_no),street:t(f.street_name),village:t(f.village),brgy:(shortMode?shortBrgy:brgy),district:(shortMode?shortDist:dist),orderType:ordType};
  const full=[fn,t(f.middle_name),ln].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
  const addr=[t(f.house_no),t(f.street_name),t(f.village),(shortMode?shortBrgy:brgy),'District '+(shortMode?shortDist:dist),city].filter(Boolean).join(', ');
  const jobId='WO-'+new Date().getFullYear()+'-'+Date.now().toString().slice(-6);
  const svcType={SLI:'Installation',Migration:'Migration',SLR:'SLR',Transfer:'Transfer SDU-MDU',IPTV:'IPTV Only'}[ordType];
  // SLI goes to the Validator first; Migration, SLR, Transfer & IPTV go straight to For
  // Dispatch — ang mga Dispatcher mismo ang nagsisilbing validator ng mga ito.
  const toValidate=(ordType==='SLI');
  const job={id:jobId,subscriber:full,service_type:svcType,area:city,address:addr,status:(toValidate?'for_validation':'pending'),wait_time:'Just now',priority:'Normal',schedule:manilaToday()+', 9:00 AM',team:null,created_by:'CONSOLE',encoded_by:((window.dashUser&&(dashUser.username||dashUser.display_name))||null),load_type:ordType,load_date:(toValidate?null:manilaToday()),
    first_name:fn,middle_name:t(f.middle_name),last_name:ln,birth_date:(bday||null),primary_no:pno,other_contact_no:ono,email:email,
    house_no:t(f.house_no),street_name:t(f.street_name),village:t(f.village),district:(shortMode?shortDist:dist),brgy:(shortMode?shortBrgy:brgy),city:city,
    updated_at:new Date().toISOString()};
  if(ordType==='SLI'){
    Object.assign(job,{plan:t(f.plan),ref_no:t(f.ref_no),play_type:f.play_type,source_of_sales:f.source_of_sales,referral_name:t(f.referral_name),
      dwelling_type:f.dwelling_type,install_fee_type:f.install_fee_type,
      amount_to_collect:(t(f.amount_to_collect)!==''?Number(t(f.amount_to_collect)):null),
      add_on:t(f.add_on),addon_count:(f.play_type==='2-PLAY'&&t(f.addon_count)!==''?Number(t(f.addon_count)):null),
      special_note:t(f.special_note)});
    if(shortMode){ Object.assign(job,{play_type:'',source_of_sales:'',install_fee_type:'',
      amount_to_collect:null,add_on:'',addon_count:null,other_contact_no:'',schedule:shortPref}); }
  } else if(ordType==='Migration'){
    Object.assign(job,{current_plan:t(f.current_plan),plan:t(f.mig_plan),ref_no:t(f.mig_ref),
      amount_to_collect:(t(f.mig_amount)!==''?Number(t(f.mig_amount)):null),
      play_type:f.mig_play_type||'1-PLAY',
      addon_count:(f.mig_play_type==='2-PLAY'&&t(f.mig_cpe_count)!==''?Number(t(f.mig_cpe_count)):null),
      special_note:t(f.mig_note)});
  } else if(ordType==='Transfer'){
    // TRANSFER TO sa special_note para agad kitang-kita ng Dispatcher at ng technician
    // sa mga umiiral na card/detail view — ang malinis na value ay nasa new_address column.
    const newAddr=t(f.trf_new_address);
    Object.assign(job,{ibass_acct_no:t(f.trf_ibas),job_order_no:t(f.trf_jo),new_address:newAddr,
      cpe_option:f.trf_cpe,special_note:('TRANSFER TO: '+newAddr+(t(f.trf_note)?' — '+t(f.trf_note):''))});
  } else if(ordType==='IPTV'){
    Object.assign(job,{plan:t(f.iptv_plan),addon_count:Number(f.iptv_vas_count),
      vas_no:$$('.iptvVas').map(i=>i.value.trim().toUpperCase()).filter(Boolean).join(', '),
      special_note:t(f.iptv_note)});
  } else { // SLR
    Object.assign(job,{ticket_no:t(f.ticket_no),special_note:t(f.slr_note)});
  }
  try{
    const targetId = ordEditId || jobId;
    if(ordEditId){
      // Resubmit an edited REJECTED order — UPDATE (keep id/created_by/org), back to for_validation.
      const u=window.dashUser||{}; const who=u.display_name||u.username||'Console';
      const patch={...job}; delete patch.id; delete patch.created_by; delete patch.wait_time; delete patch.history;
      delete patch.encoded_by;   // resubmit: panatilihin ang ORIHINAL na encoder (may sariling history line ang resubmit)
      if(!bday) delete patch.birth_date;   // blank on edit = keep whatever the record already has
      if(ordInfoEdit){
        // INFO-ONLY: status/team/load_date ay nananatili — puro order info ang sine-save.
        patch.updated_at=new Date().toISOString();
        const {error}=await client.from('jobs').update(patch).eq('id',ordEditId); if(error) throw error;
        histLog(ordEditId, `Order info edited by ${who} (console)`);
      } else {
        patch.status='for_validation'; patch.team=null; patch.load_date=null; patch.updated_at=new Date().toISOString();
        const {error}=await client.from('jobs').update(patch).eq('id',ordEditId); if(error) throw error;
        histLog(ordEditId, `Edited & resubmitted for validation by ${who}`);
      }
    } else {
      const {error}=await client.from('jobs').insert(job); if(error) throw error;
      // Bakas sa history kung SINO ang console user na nag-encode (monitoring, owner 2026-09-24).
      { const _u=window.dashUser||{}; histLog(jobId,`Encoded via console by ${_u.display_name||_u.username||'Console'}`); }
    }
    // 🗂 Duplicate registry (owner 2026-11-12): tahimik, fire-and-forget — hindi
    // naaantala ang submit at hindi nakikita ng encoder ang resulta.
    try{ dupLogFlags(targetId, dupPayload, client, ordEditId?'console-edit':'console'); }catch(_de){}
    if(ordType==='SLI') for(const cat of ['id','billing','premise']){
      for(let i=0;i<ordDocs[cat].length;i++){
        const blob=await compressImage(ordDocs[cat][i]);
        const path=`${targetId}/docs/${cat}_${Date.now()}_${i}.jpg`;
        const {error:e2}=await client.storage.from('job-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false}); if(e2) throw e2;
        await client.from('job_docs').insert({job_id:targetId,category:cat,path});
      }
    }
    const wasEdit=!!ordEditId, wasInfo=ordInfoEdit; ordEditId=null; ordInfoEdit=false;
    ordDupClear();
    ordClearDocs();
    const hd=$('#orderModal .modal-head h2'); if(hd) hd.textContent='Add job order';
    const ovb2=$('#ordValBanner'); if(ovb2){ovb2.style.display='none';ovb2.innerHTML='';}
    $('#orderForm').reset(); $$('#orderModal [data-cnt]').forEach(b=>b.textContent='0 file(s)'); populateOrdBrgys(''); if($('#ord_city')) $('#ord_city').value='QUEZON CITY'; setOrderType('SLI');
    closeModals(); showToast(wasInfo?'Order info saved':(wasEdit?'Order resubmitted to the Validator':(toValidate?'Job order submitted to the Validator':`${ordType} load dispatched → For Dispatch`)));
    refreshValBadge(); if($('#validationPage')?.classList.contains('active')) renderValidation();
    if(wasInfo || (!toValidate && !wasEdit)){ if(window.AHBACloud&&AHBACloud.getJobs){ try{ jobs=await AHBACloud.getJobs(); }catch(e){} } renderJobs(); if($('#timelinePage')?.classList.contains('active'))renderTimeline(); }
  }catch(e2){
    const _m2=String(e2.message||e2);
    // JO-NORM: duplicate JO Number (unique index) → malinaw na mensahe, buo ang form/data.
    if(/duplicate key|jobs_job_order_no_uniq|23505/i.test(_m2)) err('JO Number '+normJO(f&&f.trf_jo)+' is already being used by another job order. Please enter a different JO Number.');
    else err('Submit failed: '+_m2);
  }
  btn.disabled=false; btn.textContent=(($('#orderForm').dataset.ordtype)==='SLI'?'Submit for validation':'Dispatch Load');
}

// ---------- Collapsible sidebar nav groups (owner 2026-09-22) ----------
// Default: NAKASARA ang bawat category — click sa header para lumabas ang sub-tabs.
// Naaalala per user (localStorage). Habang nakasara, ang header ay nagpapakita ng
// kabuuang badge ng mga sub-tab sa loob (hal. SLR Tickets count sa Daily Operations).
function navGrpSet(g,open,save){
  const head=document.querySelector(`.nav-group-head[data-grp="${g}"]`);
  const body=document.querySelector(`.nav-group[data-grpbody="${g}"]`);
  if(!head||!body) return;
  head.setAttribute('aria-expanded', open?'true':'false');
  body.classList.toggle('collapsed', !open);
  if(save!==false){ try{ localStorage.setItem('navgrp_'+g, open?'1':'0'); }catch(e){} }
  navGrpBadges();
}
function navGrpBadges(){
  document.querySelectorAll('.nav-group-head').forEach(head=>{
    const body=document.querySelector(`.nav-group[data-grpbody="${head.dataset.grp}"]`); if(!body) return;
    let sum=0;
    body.querySelectorAll('.nav-item').forEach(n=>{ if(n.style.display==='none') return;
      const b=n.querySelector('b'); if(b&&b.style.display!=='none') sum+=(+b.textContent||0); });
    const gb=head.querySelector('.grp-badge');
    if(gb){ gb.textContent=sum; gb.style.display=(head.getAttribute('aria-expanded')!=='true'&&sum>0)?'':'none'; }
  });
}
function initNavGroups(){
  document.querySelectorAll('.nav-group-head').forEach(head=>{
    const g=head.dataset.grp;
    head.onclick=()=>navGrpSet(g, head.getAttribute('aria-expanded')!=='true');
    let open=false;
    try{ if(localStorage.getItem('navgrp_'+g)==='1') open=true; }catch(e){}
    navGrpSet(g,open,false);
  });
  // Kapag nag-iba ang badge sa loob (SLR/QA pollers), i-refresh ang header aggregate.
  // (navGrpBadges writes only to the HEADS — outside the observed group bodies — no loop.)
  document.querySelectorAll('.nav-group').forEach(body=>{
    try{ new MutationObserver(navGrpBadges).observe(body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['style']}); }catch(e){}
  });
}

// ---------- 📊 Monthly Team Performance (Analyze — SUPERADMIN only) ----------
// Isang server-side RPC (team_month_performance) ang nagbubuod per team para sa
// piniling buwan — installs, dispatched, attendance hours, efficiency, areas.
let taRows=[], taFrom='', taTo='';   // flat rows: {month, group, ...metrics}
let taRunId=0;   // guard: huling Analyze/picker run lang ang pwedeng mag-paint (iwas halo ng SLI at SLR rows)
let taKind='sli';   // 'sli' (New Install) | 'slr' (Repair tickets) — picker sa Analyze overlay
let taCache={};   // month 'YYYY-MM' -> raw RPC rows (iwas ulit-ulit na fetch; ang export ay YTD)
async function taFetchMonth(m){
  if(taCache[m]) return taCache[m];
  const r=await fetch(`${SUPA_URL}/rest/v1/rpc/team_month_performance`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:JSON.stringify({p_month:m})});
  if(!r.ok) throw new Error('HTTP '+r.status+' — '+(await r.text()).slice(0,200));
  taCache[m]=(await r.json())||[];
  return taCache[m];
}
// Crew names (owner 2026-09-28): DRIVER · INSTALLER 1 · INSTALLER 2 katabi ng Team —
// ang PINAKA-MADALAS na pangalan sa attendance ng buwan (TOTAL sheet = buong YTD).
let taCrewCache={};
async function taFetchCrew(m){
  if(taCrewCache[m]) return taCrewCache[m];
  const start=m+'-01';
  const nd=new Date(m+'-15T00:00:00'); nd.setMonth(nd.getMonth()+1);
  const end=nd.toISOString().slice(0,7)+'-01';
  const rows=[];
  for(let off=0;off<10000;off+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/attendance?select=username,crew_driver,crew_tech1,crew_tech2&work_date=gte.${start}&work_date=lt.${end}&limit=1000&offset=${off}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) break;
    const page=await r.json(); rows.push(...page);
    if(page.length<1000) break;
  }
  taCrewCache[m]=rows; return rows;
}
function taMode(rows,team,field){
  const c={};
  rows.forEach(r=>{ if(r.username!==team) return; const v=String(r[field]||'').trim().toUpperCase(); if(!v) return; c[v]=(c[v]||0)+1; });
  let best='',bn=0; for(const k in c){ if(c[k]>bn){ best=k; bn=c[k]; } }
  return best||'—';
}
// 👥 Most-used crew ng isang team sa buwan (owner 2026-11-20): top driver + top 2
// technicians (tech1+tech2 pinagsama) mula sa Start-shift declarations, may bilang
// kung ilang araw ginamit. HTML-escaped dito mismo — diretso sa cell ang output.
// NAME MERGING (owner 2026-11-20 fix): ang mga variant ng IISANG tao ay pinagsasama
// — parehong APELYIDO (huling salita) + parehong unang 3 letra ng FIRST name (hal.
// "RANDY SAHAM" = "RANDY JULBASARI SAHAM"; "LEEJHON" = "LEE JOHN BARADILLO") —
// pero ang magkaibang tao na magkapareho ng apelyido ay HINDI (ELIJAH vs ELJERALF
// EMILIA). Display = canonical na pangalan mula sa crew_roster kung may tumugma;
// kung wala, ang pinakamadalas na variant.
function taCrewKey(name){
  const w=String(name||'').trim().toUpperCase().replace(/[^A-ZÑ ]+/g,' ').replace(/ +/g,' ').trim().split(' ');
  if(!w.length||!w[0]) return '';
  return w[w.length-1]+'|'+w[0].slice(0,3);
}
function taCrewLine(rows,team,rosterNames){
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const roster=rosterNames||[];
  const cnt=fields=>{
    const g={};   // key -> {n, variants:{name:count}}
    rows.forEach(r=>{ if(r.username!==team) return;
      fields.forEach(f=>{ const v=String(r[f]||'').trim().toUpperCase().replace(/ +/g,' '); if(!v) return;
        const k=taCrewKey(v); if(!k) return;
        const e=g[k]||(g[k]={n:0,variants:{}}); e.n++; e.variants[v]=(e.variants[v]||0)+1; }); });
    return g;
  };
  const disp=e=>{
    const vars=Object.keys(e.variants);
    const canon=roster.find(rn=>vars.includes(String(rn).trim().toUpperCase().replace(/ +/g,' ')));
    if(canon) return String(canon).trim().toUpperCase();
    return vars.sort((a,b)=>e.variants[b]-e.variants[a]||b.length-a.length)[0];
  };
  const top=(g,n)=>Object.values(g).sort((a,b)=>b.n-a.n).slice(0,n).map(e=>esc(disp(e))+' <span style="color:#8a9894">('+e.n+'×)</span>');
  const d=top(cnt(['crew_driver']),1), t=top(cnt(['crew_tech1','crew_tech2']),2);
  if(!d.length && !t.length) return '—';
  const parts=[];
  if(d.length) parts.push('🚗 '+d.join(', '));
  if(t.length) parts.push('🔧 '+t.join('<br>&nbsp;&nbsp;&nbsp;'));
  return parts.join('<br>');
}
// Canonical roster names para sa display (cached; fail-open sa [])
let taRosterCache=null;
async function taFetchRoster(){
  if(taRosterCache) return taRosterCache;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/crew_roster?select=name&active=eq.true`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    taRosterCache=r.ok?(await r.json()).map(x=>x.name).filter(Boolean):[];
  }catch(e){ taRosterCache=[]; }
  return taRosterCache;
}
const taMonthList=(from,to)=>{ const out=[]; let [y,m]=from.split('-').map(Number); const [ty,tm]=to.split('-').map(Number);
  while(y<ty||(y===ty&&m<=tm)){ out.push(y+'-'+String(m).padStart(2,'0')); m++; if(m>12){m=1;y++;} if(out.length>=12) break; } return out; };
const taMonthLabel=ym=>{ const [y,m]=ym.split('-'); return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m-1]+' '+y; };
const taIsAhba=t=>/^AHBA/i.test(String(t||''));
function teamAnalyzeOpen(){
  let ov=document.getElementById('taOv'); if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='taOv';
  ov.style.cssText='position:fixed;inset:0;background:rgba(8,30,26,.55);z-index:999;display:flex;align-items:center;justify-content:center;padding:16px';
  const mNow=manilaToday().slice(0,7);
  const d=new Date(mNow+'-15T00:00:00'); d.setMonth(d.getMonth()-2);
  const mFrom=d.toISOString().slice(0,7);
  ov.innerHTML=`<div style="background:#fff;border-radius:16px;max-width:1120px;width:100%;max-height:90vh;overflow:auto;padding:20px 22px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div><h3 style="margin:0;font-size:16px">📊 Monthly Team Performance</h3><p style="margin:3px 0 0;font-size:10px;color:#8a9894">Superadmin evaluation — monthly breakdown per team · AHBA and Subcontractors separated</p></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <label style="font-size:10px;color:#8a9894">From <input type="month" id="taFrom" value="${mFrom}" max="${mNow}" style="border:1px solid #dfe5df;border-radius:9px;padding:8px 10px;font-size:12px"></label>
        <label style="font-size:10px;color:#8a9894">To <input type="month" id="taTo" value="${mNow}" max="${mNow}" style="border:1px solid #dfe5df;border-radius:9px;padding:8px 10px;font-size:12px"></label>
        <label style="font-size:10px;color:#8a9894">Report <select id="taKind" style="border:1px solid #dfe5df;border-radius:9px;padding:8px 10px;font-size:12px;font-weight:700"><option value="sli" ${taKind==='sli'?'selected':''}>SLI (New Install)</option><option value="slr" ${taKind==='slr'?'selected':''}>SLR (Repair tickets)</option></select></label>
        <button class="primary-btn" id="taRun" style="height:36px">Analyze</button>
        <button class="secondary-btn" id="taExport" style="height:36px">Export Excel</button>
        <button class="secondary-btn" id="taClose" style="height:36px">✕ Close</button>
      </div>
    </div>
    <div id="taBody" style="margin-top:14px;font-size:12px;color:#5a6a66">Pick the month range, then press Analyze.</div>
  </div>`;
  document.body.appendChild(ov);
  ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
  document.getElementById('taClose').onclick=()=>ov.remove();
  document.getElementById('taRun').onclick=teamAnalyzeRun;
  document.getElementById('taExport').onclick=()=>taKind==='slr'?teamAnalyzeExportSlr():teamAnalyzeExport();
  document.getElementById('taKind').onchange=e=>{ taKind=e.target.value; taSortKey=taKind==='slr'?'tickets':'installs'; taSortDir=-1; taQuery=''; teamAnalyzeRun(); };
  teamAnalyzeRun();
}
async function teamAnalyzeRun(){
  const body=document.getElementById('taBody'); if(!body) return;
  const mNow=manilaToday().slice(0,7);
  taFrom=((document.getElementById('taFrom')||{}).value)||mNow;
  taTo=((document.getElementById('taTo')||{}).value)||mNow;
  if(taFrom>taTo){ const t=taFrom; taFrom=taTo; taTo=t; }
  const months=taMonthList(taFrom,taTo);
  const my=++taRunId, acc=[];
  if(taKind==='slr'){
    try{
      await ensureFreshTok();
      for(let i=0;i<months.length;i++){
        body.innerHTML=`Crunching SLR tickets — ${taMonthLabel(months[i])}… (${i+1}/${months.length})`;
        const part=taSlrAgg(months[i],await taSlrFetchMonth(months[i])); if(my!==taRunId) return; part.forEach(t=>acc.push(t));
      }
    }catch(e){ if(my!==taRunId) return; body.innerHTML='<span style="color:#c2503a">Could not analyze: '+String(e.message||e).replace(/</g,'&lt;')+'</span>'; return; }
    if(my!==taRunId) return; taRows=acc;
    if(!taRows.length){ body.innerHTML='No SLR tickets found for '+taFrom+' → '+taTo+'.'; return; }
    taPaintSlr(); return;
  }
  try{
    await ensureFreshTok();
    for(let i=0;i<months.length;i++){
      body.innerHTML=`Crunching ${taMonthLabel(months[i])}… (${i+1}/${months.length})`;
      // 👥 Crew names (owner 2026-11-20): most-used Driver/Technicians per team-month
      // mula sa Start-shift declarations (attendance) — kapareho ng Excel export.
      const _cw=await taFetchCrew(months[i]).catch(()=>[]);
      const _ros=await taFetchRoster();
      const _fm=await taFetchMonth(months[i]); if(my!==taRunId) return;
      _fm.forEach(t=>acc.push({...t, month:months[i], group:taIsAhba(t.team)?'AHBA':'SUBCON', crewHtml:taCrewLine(_cw,t.team,_ros)}));
    }
  }catch(e){ if(my!==taRunId) return; body.innerHTML='<span style="color:#c2503a">Could not analyze: '+String(e.message||e).replace(/</g,'&lt;')+'</span>'; return; }
  if(my!==taRunId) return; taRows=acc;
  if(!taRows.length){ body.innerHTML='No team activity found for '+taFrom+' → '+taTo+'.'; return; }
  taPaint();
}
// 🔀 Sort + filter per section (owner 2026-11-20): ang team ordering sa loob ng
// bawat section ay sumusunod sa piniling metric (aggregate sa buong piniling
// range), may ↑/↓ toggle at team-name filter. Re-render lang mula sa cached
// taRows — walang muling fetch.
let taSortKey='installs', taSortDir=-1, taQuery='';
const TA_SORTS={
  installs:{label:'Installs (completed)',dir:-1},
  dispatched:{label:'Loads dispatched',dir:-1},
  rate:{label:'Completion rate',dir:-1},
  att_hours:{label:'Total hours logged',dir:-1},
  avg_daily:{label:'Avg daily hours',dir:-1},
  hpi:{label:'Hours per install',dir:1},
  awh:{label:'Avg work hrs per JO',dir:1},
  name:{label:'Team name',dir:1},
};
function taAgg(rows){
  const s=f=>rows.reduce((a,r)=>a+(+r[f]||0),0);
  const inst=s('installs'), disp=s('dispatched'), hrs=s('att_hours'), days=s('att_days');
  const w=rows.map(r=>+r.avg_work_hours).filter(v=>Number.isFinite(v)&&v>0);
  return {
    installs:inst, dispatched:disp,
    rate:disp>0?inst/disp:-1,
    att_hours:hrs,
    avg_daily:days>0?hrs/days:-1,
    hpi:(inst>0&&hrs>0)?hrs/inst:Infinity,
    awh:w.length?w.reduce((a,b)=>a+b,0)/w.length:Infinity,
  };
}
function taPaint(){
  if(taKind==='slr') return taPaintSlr();
  const body=document.getElementById('taBody'); if(!body||!taRows.length) return;
  const esc=v=>String(v==null?'':v).replace(/</g,'&lt;');
  const num=v=>(v==null?'—':v);
  const q=taQuery.trim().toUpperCase();
  // Monthly breakdown per team: team section row, tapos isang hilera bawat buwan (pinakabago muna).
  const section=(label,icon,rows)=>{
    const allTeams=[...new Set(rows.map(r=>r.team))];
    const teams=allTeams.filter(t=>!q||String(t).toUpperCase().includes(q)).sort((a,b)=>{
      if(taSortKey==='name') return taSortDir*a.localeCompare(b);
      const va=taAgg(rows.filter(r=>r.team===a))[taSortKey];
      const vb=taAgg(rows.filter(r=>r.team===b))[taSortKey];
      const cmp=va<vb?-1:(va>vb?1:0);
      return (cmp*taSortDir) || a.localeCompare(b);   // dir -1 = highest first · +1 = lowest first
    });
    if(!allTeams.length) return '';
    const crv=t=>((+t.dispatched||0)>0?(Math.round(((+t.installs||0)/(+t.dispatched))*1000)/10)+'%':'—');
    return `<tr><td colspan="11" style="background:#092c29;color:#c9f36a;font-weight:800;font-size:11px;letter-spacing:.08em">${icon} ${label} · ${teams.length}${q?' / '+allTeams.length:''} team${teams.length===1?'':'s'}</td></tr>`
      + (teams.length?'':`<tr><td colspan="11" class="empty-cell">No team matches the filter.</td></tr>`)
      + teams.map(tm=>{
          const mr=rows.filter(r=>r.team===tm).sort((a,b)=>b.month.localeCompare(a.month));
          return `<tr><td colspan="11" style="background:#f4f8f5;font-weight:800">${esc(tm)}</td></tr>`
            + mr.map(t=>`<tr>
              <td style="padding-left:26px;color:#52635f">${taMonthLabel(t.month)}</td>
              <td style="white-space:normal;min-width:180px;font-size:11px;line-height:1.5">${t.crewHtml||'—'}</td>
              <td><b>${num(t.installs)}</b></td><td><b>${crv(t)}</b></td><td>${num(t.dispatched)}</td>
              <td>${num(t.att_days)}</td><td>${num(t.att_hours)}</td><td>${num(t.avg_daily_hours)}</td>
              <td>${num(t.hours_per_install)}</td><td>${num(t.avg_work_hours)}</td>
              <td style="max-width:280px;white-space:normal">${(t.areas&&t.areas.length)?`<details><summary style="cursor:pointer;color:#11825f;font-weight:700;font-size:11px;white-space:nowrap">📍 ${t.areas.length} area${t.areas.length===1?'':'s'} — view</summary><div style="margin-top:5px;font-size:11px;color:#5a6a66;line-height:1.5">${esc(t.areas.join(', '))}</div></details>`:'—'}</td></tr>`).join('');
        }).join('');
  };
  const sortOpts=Object.keys(TA_SORTS).map(k=>`<option value="${k}" ${k===taSortKey?'selected':''}>${TA_SORTS[k].label}</option>`).join('');
  body.innerHTML=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
      <span style="font:800 9px 'DM Sans',sans-serif;letter-spacing:.08em;color:#8a9894">SORT TEAMS BY</span>
      <select id="taSortSel" style="height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font-size:11px;background:#fff">${sortOpts}</select>
      <button type="button" id="taSortDirBtn" class="secondary-btn" style="height:32px;padding:0 10px;font-size:11px">${taSortDir===-1?'↓ Highest first':'↑ Lowest first'}</button>
      <input id="taTeamQ" placeholder="Filter team name…" value="${esc(taQuery)}" style="height:32px;border:1px solid var(--line);border-radius:8px;padding:0 10px;font-size:11px;min-width:170px">
    </div>
    <div class="table-wrap"><table><thead><tr>
      <th>Team · Month</th><th>Crew<br>(most used)</th><th>Installs<br>(completed)</th><th>Completion<br>rate</th><th>Loads<br>dispatched</th><th title="Natatanging araw na may attendance log O nabigyan ng load — anuman ang completion">Days<br>dispatched</th><th>Total hours<br>logged</th><th>Avg daily<br>hours</th><th>Hours per<br>install</th><th>Avg work hrs<br>per JO</th><th>Areas covered</th>
    </tr></thead><tbody>
      ${section('AHBA TEAMS','🏢',taRows.filter(r=>r.group==='AHBA'))}
      ${section('SUBCONTRACTORS','🤝',taRows.filter(r=>r.group==='SUBCON'))}
    </tbody></table></div>
    <div style="font-size:10px;color:#8a9894;margin-top:8px">Installs & dispatched exclude SLR tickets · Crew = most-used names from Start-shift declarations (🚗 driver · 🔧 technicians, bilang = days used sa buwan) · Hours per install = total logged hours ÷ completed installs · Avg work hrs per JO = start-of-work → completed (from JO history, same-day; outliers over 12h excluded) · Areas = distinct barangays of completed JOs · All times Manila.</div>`;
  const ss=document.getElementById('taSortSel');
  if(ss) ss.onchange=()=>{ taSortKey=ss.value; taSortDir=TA_SORTS[taSortKey].dir; taPaint(); };
  const db=document.getElementById('taSortDirBtn');
  if(db) db.onclick=()=>{ taSortDir=-taSortDir; taPaint(); };
  const tq=document.getElementById('taTeamQ');
  if(tq){ tq.oninput=()=>{ taQuery=tq.value; const v=tq.value; taPaint(); const t2=document.getElementById('taTeamQ'); if(t2){ t2.focus(); t2.value=v; try{ t2.setSelectionRange(v.length,v.length); }catch(_e){} } }; }
}
// EXPORT = laging YTD (Enero → kasalukuyang buwan): isang sheet BAWAT BUWAN + TOTAL sheet.
// ── Loads-per-day PIVOT (owner 2026-12-02): kasabay ng Analyze Export, pangalawang
// workbook na totoong Excel PivotTables sa ibabaw ng full-detail cache — double-click
// sa bilang ng kahit anong araw = lalabas ang buong detalye ng mga load na iyon.
async function taFetchLoadDetail(startDate,endDate){
  const rows=[];
  const sel='id,job_order_no,team,subscriber,brgy,area,city,district,status,load_date,completed_at,plan,created_by,encoded_by';
  for(let off=0;off<30000;off+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=${sel}&team=not.is.null&deleted_at=is.null&or=(load_type.is.null,load_type.neq.SLR-TICKET)&load_date=gte.${startDate}&load_date=lt.${endDate}&order=load_date.asc&limit=1000&offset=${off}`,
      {headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error('HTTP '+r.status);
    const page=await r.json(); rows.push(...page);
    if(page.length<1000) break;
  }
  return rows.filter(j=>taIsAhba(j.team)&&j.team!=='AHBA_TEST');
}
// PURE spec builder — testable: detail rows → buildSalesWorkbook spec.
function taLoadPivotSpec(jobsArr){
  const or_=(v,alt)=>{ const t=(v==null?'':String(v)).trim(); return t||alt; };
  const DETAIL={name:'Loads detail',
    headers:['LOAD DATE','MONTH','DAY','TEAM','WO ID','JO NO.','SUBSCRIBER','BARANGAY','AREA','DISTRICT','STATUS','PLAN','ENCODED BY','COMPLETED AT','LOAD COUNT','COMPLETED COUNT'],
    rows:jobsArr.map(j=>{
      const d=String(j.load_date||'').slice(0,10);
      return [d, d.slice(0,7), d.slice(8,10), j.team,
        j.id, j.job_order_no||'', j.subscriber||'',
        or_(j.brgy,'(no barangay)'), j.area||'', j.district?('District '+j.district):'(no district)',
        or_(String(j.status||'').toUpperCase(),'(none)'), j.plan||'',
        or_(j.encoded_by||j.created_by,'(unknown)'),
        j.completed_at?String(j.completed_at).slice(0,10):'',
        1, String(j.status||'').toLowerCase()==='completed'?1:0];
    })};
  const VALS=[{field:'LOAD COUNT',name:'Loads dispatched'},
              {field:'COMPLETED COUNT',name:'Completed'},
              {field:'Completion %',name:'Completion %',numFmt:10}];
  return {
    source:DETAIL, sheets:[],
    calc:[{name:'Completion %',formula:"IF('LOAD COUNT'=0,0,'COMPLETED COUNT'/'LOAD COUNT')"}],
    pivots:[
      // Hagdan (owner 2026-12-02): piliin/palawakin ang BUWAN → lalabas ang per-ARAW
      // sa ibaba → sa loob ng araw ang per-TEAM. Double-click sa kahit anong bilang =
      // buong detalye ng mga load (Excel drill-through sa cache).
      {name:'Team × day',             rowFields:['MONTH','TEAM'], colField:'DAY',
        data:[{field:'LOAD COUNT',name:'Loads dispatched'}]},
      {name:'Per month · day · team', rowFields:['MONTH','LOAD DATE','TEAM'], subtotal:[0,1], data:VALS},
      {name:'Per team · day',         rowFields:['TEAM','LOAD DATE'], subtotal:[0], data:VALS}
    ]};
}
async function taExportLoadPivot(startDate,endDate,fname){
  if(!(window.FieldSalesOps&&FieldSalesOps.buildWorkbook)){ showToast('Pivot writer not loaded — hard reload the console'); return; }
  try{ await ensureJSZip(); }catch(_){ showToast('Excel library failed to load'); return; }
  const det=await taFetchLoadDetail(startDate,endDate);
  if(!det.length){ showToast('No loads in the range for the per-day pivot'); return; }
  const parts=FieldSalesOps.buildWorkbook(taLoadPivotSpec(det));
  const zip=new JSZip();
  Object.keys(parts).forEach(k=>zip.file(k,parts[k]));
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',
    mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download=fname; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
// NILINIS na export (owner 2026-12-15): TOTAL YTD matrix + isang MAIKLING sheet bawat
// buwan (9 columns, may kulay na REMARKS) + ISANG 'Team × day' pivot na may drill-through;
// ang raw na 'Loads detail' cache ay nasa PINAKADULO. Tanggal: Quarters & Ranking,
// 2 extra pivots, TEAM×DAY matrix sa month sheets, at ang mga hidden hours columns.
async function teamAnalyzeExport(){
  const btn=document.getElementById('taExport');
  const mNow=manilaToday().slice(0,7), year=mNow.slice(0,4);
  const months=taMonthList(year+'-01', mNow);
  try{
    await ensureFreshTok();
    const per={};   // month -> rows (AHBA lang, installs desc)
    const crew={};  // month -> attendance crew rows
    for(let i=0;i<months.length;i++){
      if(btn) btn.textContent=`Fetching ${i+1}/${months.length}…`;
      // AHBA teams LANG sa extraction (owner 2026-09-28) — ang subcon ay sa screen view lang.
      // AHBA_TEST ay test account — hindi kasama sa evaluation report.
      const rows=(await taFetchMonth(months[i])).filter(t=>taIsAhba(t.team)&&t.team!=='AHBA_TEST')
        .sort((a,b)=>((+b.installs||0)-(+a.installs||0))||a.team.localeCompare(b.team));
      per[months[i]]=rows;
      crew[months[i]]=await taFetchCrew(months[i]);
    }
    const allCrew=[].concat(...months.map(m=>crew[m]));
    const cr=(inst,disp)=>((+disp||0)>0?Math.round(((+inst||0)/(+disp))*1000)/10:null);   // Completion Rate %
    // Monthly marker (owner 2026-12-15): 51+ PERFORMER · 40–50 PASSED · 30–39 EVALUATION · <30 FAILED
    // — bumaba ang passing sa 40 (dating 50); ang PERFORMER bar ay nananatili sa 51+.
    const mark=inst=>{ const n=+inst||0; return n>50?'PERFORMER':(n>=40?'PASSED':(n>=30?'EVALUATION':'FAILED')); };
    const MK_HEADERS=['GROUP','TEAM','DRIVER','INSTALLER 1','INSTALLER 2','LOADS DISPATCHED','INSTALLS (COMPLETED)','COMPLETION RATE (%)','REMARKS'];
    const mkRow=(t,cw)=>{ const c=cr(t.installs,t.dispatched);
      return ['AHBA',t.team,taMode(cw,t.team,'crew_driver'),taMode(cw,t.team,'crew_tech1'),taMode(cw,t.team,'crew_tech2'),+t.dispatched||0,+t.installs||0,c==null?'':c,mark(t.installs)]; };
    // TOTAL YTD sheet (owner mock 2026-12-02): GROUP | TEAM | DRIVER | INSTALLER 1 |
    // INSTALLER 2 | January…  — bawat month cell = TOTAL COMPLETED ng buwan.
    const instBy={}; months.forEach(m=>per[m].forEach(t=>{ (instBy[t.team]=instBy[t.team]||{})[m]=+t.installs||0; }));
    const fullMonths=['January','February','March','April','May','June','July','August','September','October','November','December'].slice(0,+months[months.length-1].slice(5,7));
    const matAoa=[], matHdr=new Set(), matLbl=new Set();
    matLbl.add(matAoa.length); matAoa.push([`TOTAL YTD ${year}`]);
    const compRow=new Array(5+months.length).fill(''); compRow[5+Math.floor((months.length-1)/2)]='Completed';
    matLbl.add(matAoa.length); matAoa.push(compRow);
    matHdr.add(matAoa.length); matAoa.push(['GROUP','TEAM','DRIVER','INSTALLER 1','INSTALLER 2',...fullMonths]);
    Object.keys(instBy).map(team=>{
      const rowVals=months.map(m=>(instBy[team]||{})[m]||0);
      return {team,rowVals,tot:rowVals.reduce((a,b)=>a+b,0)};
    }).sort((a,b)=>(b.tot-a.tot)||a.team.localeCompare(b.team))
      .forEach(r=>matAoa.push(['AHBA',r.team,taMode(allCrew,r.team,'crew_driver'),taMode(allCrew,r.team,'crew_tech1'),taMode(allCrew,r.team,'crew_tech2'),...r.rowVals]));
    const PLAIN=[];
    PLAIN.push({name:`TOTAL YTD ${year}`,aoa:true,rows:matAoa,hdrRows:[...matHdr],lblRows:[...matLbl],
      cols:[8,14,20,22,22,...months.map(()=>10)]});
    // Month sheets: MAIKLING team table lang — walang day matrix, walang hidden columns.
    months.forEach(m=>{
      const aoa=[MK_HEADERS.slice()];
      per[m].forEach(t=>aoa.push(mkRow(t,crew[m])));
      PLAIN.push({name:taMonthLabel(m),aoa:true,rows:aoa,hdrRows:[0],lblRows:[],remCol:8,
        cols:[8,14,20,22,22,17,19,19,14]});
    });
    // ISANG pivot lang ('Team × day', may drill-through) sa ibabaw ng full-detail cache.
    if(btn) btn.textContent='Fetching load details…';
    let DET=[]; try{
      const _de=new Date(manilaToday().slice(0,7)+'-15T00:00:00'); _de.setMonth(_de.getMonth()+1);
      DET=await taFetchLoadDetail(year+'-01-01', _de.toISOString().slice(0,7)+'-01');
    }catch(e){ DET=[]; }
    if(btn) btn.textContent='Building the workbook…';
    if(!(window.FieldSalesOps&&FieldSalesOps.buildWorkbook)){ showToast('Pivot writer not loaded — hard reload the console'); return; }
    try{ await ensureJSZip(); }catch(_){ showToast('Excel library failed to load'); return; }
    const spec=taLoadPivotSpec(DET);
    spec.pivots=spec.pivots.slice(0,1);   // 'Team × day' lang — tanggal ang 2 extra pivots
    spec.sheets=PLAIN;
    spec.plainFirst=true;                 // TOTAL + month sheets muna; pivot at detail sa dulo
    const parts=FieldSalesOps.buildWorkbook(spec);
    const zip=new JSZip();
    Object.keys(parts).forEach(k=>zip.file(k,parts[k]));
    const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',
      mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`AHBA_team_performance_YTD_${year}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
    showToast(`YTD ${year} exported — TOTAL + ${months.length} month sheets + Team × day pivot`);
  }catch(e){ showToast('Export failed: '+(e.message||e)); }
  if(btn) btn.textContent='Export Excel';
}

// ---------- 🛠 SLR analysis (Analyze → Report = SLR) ----------
// Per team per buwan, base sa SLR tickets (jobs, load_type=SLR-TICKET) ayon sa petsa ng pagkakagawa (Manila).
let taSlrCache={};
async function taSlrFetchMonth(m){
  if(taSlrCache[m]) return taSlrCache[m];
  const nd=new Date(m+'-15T00:00:00'); nd.setMonth(nd.getMonth()+1);
  const next=nd.toISOString().slice(0,7)+'-01';
  const gte=(m+'-01T00:00:00+08:00').replace('+','%2B'), lt=(next+'T00:00:00+08:00').replace('+','%2B');
  const rows=[];
  for(let off=0;off<30000;off+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id,team,status,created_at,completed_at&load_type=eq.SLR-TICKET&deleted_at=is.null&created_at=gte.${gte}&created_at=lt.${lt}&order=id.asc&limit=1000&offset=${off}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error('HTTP '+r.status+' — '+(await r.text()).slice(0,160));
    const page=await r.json(); rows.push(...page);
    if(page.length<1000) break;
  }
  taSlrCache[m]=rows; return rows;
}
function taSlrAgg(m,tickets){
  const by={};
  tickets.forEach(t=>{
    if(!t.team) return;
    const o=by[t.team]||(by[t.team]={team:t.team,month:m,group:taIsAhba(t.team)?'AHBA':'SUBCON',tickets:0,completed:0,open:0,closed:0,resSum:0,resN:0,days:new Set()});
    o.tickets++;
    if(t.status==='completed') o.completed++; else if(SLR_OPEN.includes(t.status)) o.open++; else o.closed++;
    if(t.created_at) o.days.add(new Date(t.created_at).toLocaleDateString('en-CA',{timeZone:'Asia/Manila'}));
    if(t.status==='completed'&&t.created_at&&t.completed_at){ const h=(new Date(t.completed_at)-new Date(t.created_at))/3.6e6; if(h>=0){ o.resSum+=h; o.resN++; } }
  });
  return Object.values(by).map(o=>({team:o.team,month:o.month,group:o.group,tickets:o.tickets,completed:o.completed,open:o.open,closed:o.closed,
    days:o.days.size,res_hours:o.resN?o.resSum/o.resN:null,res_sum:o.resSum,res_n:o.resN}));
}
const TA_SORTS_SLR={
  tickets:{label:'Tickets',dir:-1}, completed:{label:'Completed',dir:-1}, rate:{label:'Completion rate',dir:-1},
  perday:{label:'Tickets per active day',dir:-1}, res:{label:'Avg resolution time',dir:1}, name:{label:'Team name',dir:1},
};
function taAggSlr(rows){
  const s=f=>rows.reduce((a,r)=>a+(+r[f]||0),0);
  const tk=s('tickets'), cp=s('completed'), days=s('days'), rn=s('res_n'), rs=s('res_sum');
  return {tickets:tk,completed:cp,rate:tk>0?cp/tk:-1,perday:days>0?tk/days:-1,res:rn>0?rs/rn:Infinity};
}
function taPaintSlr(){
  const body=document.getElementById('taBody'); if(!body||!taRows.length) return;
  const esc=v=>String(v==null?'':v).replace(/</g,'&lt;');
  const q=taQuery.trim().toUpperCase();
  if(!TA_SORTS_SLR[taSortKey]){ taSortKey='tickets'; taSortDir=-1; }
  const pct=(c,t)=>t>0?(Math.round(c/t*1000)/10)+'%':'—';
  const hrs=v=>v==null?'—':(Math.round(v*10)/10)+' h';
  const section=(label,icon,rows)=>{
    const allTeams=[...new Set(rows.map(r=>r.team))];
    const teams=allTeams.filter(t=>!q||String(t).toUpperCase().includes(q)).sort((a,b)=>{
      if(taSortKey==='name') return taSortDir*a.localeCompare(b);
      const va=taAggSlr(rows.filter(r=>r.team===a))[taSortKey], vb=taAggSlr(rows.filter(r=>r.team===b))[taSortKey];
      const cmp=va<vb?-1:(va>vb?1:0); return (cmp*taSortDir)||a.localeCompare(b);
    });
    if(!allTeams.length) return '';
    return `<tr><td colspan="9" style="background:#092c29;color:#c9f36a;font-weight:800;font-size:11px;letter-spacing:.08em">${icon} ${label} · ${teams.length}${q?' / '+allTeams.length:''} team${teams.length===1?'':'s'}</td></tr>`
      + (teams.length?'':`<tr><td colspan="9" class="empty-cell">No team matches the filter.</td></tr>`)
      + teams.map(tm=>{
          const mr=rows.filter(r=>r.team===tm).sort((a,b)=>b.month.localeCompare(a.month));
          return `<tr><td colspan="9" style="background:#f4f8f5;font-weight:800">${esc(tm)}</td></tr>`
            + mr.map(t=>`<tr><td style="padding-left:26px;color:#52635f">${taMonthLabel(t.month)}</td>
              <td><b>${t.tickets}</b></td><td><b>${t.completed}</b></td><td><b>${pct(t.completed,t.tickets)}</b></td>
              <td>${t.open}</td><td>${t.closed}</td><td>${t.days}</td><td>${t.days>0?Math.round(t.tickets/t.days*10)/10:'—'}</td><td>${hrs(t.res_hours)}</td></tr>`).join('');
        }).join('');
  };
  const sortOpts=Object.keys(TA_SORTS_SLR).map(k=>`<option value="${k}" ${k===taSortKey?'selected':''}>${TA_SORTS_SLR[k].label}</option>`).join('');
  body.innerHTML=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
      <span style="font:800 9px 'DM Sans',sans-serif;letter-spacing:.08em;color:#8a9894">SORT TEAMS BY</span>
      <select id="taSortSel" style="height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font-size:11px;background:#fff">${sortOpts}</select>
      <button type="button" id="taSortDirBtn" class="secondary-btn" style="height:32px;padding:0 10px;font-size:11px">${taSortDir===-1?'↓ Highest first':'↑ Lowest first'}</button>
      <input id="taTeamQ" placeholder="Filter team name…" value="${esc(taQuery)}" style="height:32px;border:1px solid var(--line);border-radius:8px;padding:0 10px;font-size:11px;min-width:170px">
    </div>
    <div class="table-wrap"><table><thead><tr>
      <th>Team · Month</th><th>Tickets<br>(created)</th><th>Completed</th><th>Completion<br>rate</th><th>Still<br>open</th><th>Cancelled /<br>Incomplete</th><th>Active<br>days</th><th>Tickets per<br>active day</th><th>Avg resolution<br>time</th>
    </tr></thead><tbody>
      ${section('AHBA SLR TEAMS','🛠',taRows.filter(r=>r.group==='AHBA'))}
      ${section('SUBCONTRACTORS','🤝',taRows.filter(r=>r.group==='SUBCON'))}
    </tbody></table></div>
    <div style="font-size:10px;color:#8a9894;margin-top:8px">SLR repair tickets (not New Install) · counted by the day the ticket was created (Philippine time) · Avg resolution = created → completed, completed tickets only · Active days = days the team created at least one ticket.</div>`;
  const ss=document.getElementById('taSortSel'); if(ss) ss.onchange=()=>{ taSortKey=ss.value; taSortDir=TA_SORTS_SLR[taSortKey].dir; taPaintSlr(); };
  const db=document.getElementById('taSortDirBtn'); if(db) db.onclick=()=>{ taSortDir=-taSortDir; taPaintSlr(); };
  const tq=document.getElementById('taTeamQ');
  if(tq){ tq.oninput=()=>{ taQuery=tq.value; const v=tq.value; taPaintSlr(); const t2=document.getElementById('taTeamQ'); if(t2){ t2.focus(); t2.value=v; try{ t2.setSelectionRange(v.length,v.length); }catch(_e){} } }; }
}
// EXPORT (SLR) — YTD gaya ng SLI: TOTAL sheet + isang sheet bawat buwan na may tickets. AHBA teams lang.
async function teamAnalyzeExportSlr(){
  try{ await ensureXLSXStyle(); }catch(_){ showToast('Excel library failed to load'); return; }
  const btn=document.getElementById('taExport');
  const mNow=manilaToday().slice(0,7), year=mNow.slice(0,4);
  const months=taMonthList(year+'-01', mNow);
  const r1=v=>v==null?null:Math.round(v*10)/10;
  try{
    await ensureFreshTok();
    const per={};
    for(let i=0;i<months.length;i++){
      if(btn) btn.textContent=`Fetching ${i+1}/${months.length}…`;
      per[months[i]]=taSlrAgg(months[i],await taSlrFetchMonth(months[i])).filter(t=>taIsAhba(t.team)&&t.team!=='AHBA_TEST')
        .sort((a,b)=>(b.tickets-a.tickets)||a.team.localeCompare(b.team));
    }
    const HDR=['GROUP','TEAM','TICKETS (CREATED)','COMPLETED','COMPLETION RATE (%)','STILL OPEN','CANCELLED / INCOMPLETE','ACTIVE DAYS','TICKETS PER ACTIVE DAY','AVG RESOLUTION (HRS)'];
    const line=t=>['AHBA',t.team,t.tickets,t.completed,t.tickets>0?r1(t.completed/t.tickets*100):null,t.open,t.closed,t.days,t.days>0?r1(t.tickets/t.days):null,r1(t.res_hours!=null?t.res_hours:(t.res_n>0?t.res_sum/t.res_n:null))];
    const aggMonths=mos=>{
      const tot={};
      mos.forEach(m=>per[m].forEach(t=>{ const o=tot[t.team]||(tot[t.team]={team:t.team,tickets:0,completed:0,open:0,closed:0,days:0,res_sum:0,res_n:0});
        o.tickets+=t.tickets; o.completed+=t.completed; o.open+=t.open; o.closed+=t.closed; o.days+=t.days; o.res_sum+=t.res_sum; o.res_n+=t.res_n; }));
      return Object.values(tot).map(o=>({...o,res_hours:o.res_n>0?o.res_sum/o.res_n:null})).sort((a,b)=>(b.tickets-a.tickets)||a.team.localeCompare(b.team));
    };
    const B={top:{style:'thin'},bottom:{style:'thin'},left:{style:'thin'},right:{style:'thin'}};
    const style=(ws,lblRows)=>{ const rg=XLSX.utils.decode_range(ws['!ref']||'A1');
      for(let R=rg.s.r;R<=rg.e.r;R++)for(let C=rg.s.c;C<=rg.e.c;C++){ const c=ws[XLSX.utils.encode_cell({r:R,c:C})]; if(!c) continue;
        c.s=(lblRows&&lblRows.has(R))?{font:{bold:true,sz:12},fill:{patternType:'solid',fgColor:{rgb:'D9D9D9'}},border:B,alignment:{horizontal:'left',vertical:'center'}}
          :(R===(lblRows?1:0))?{font:{bold:true},fill:{patternType:'solid',fgColor:{rgb:'FFFF00'}},border:B,alignment:{horizontal:'left',vertical:'center'}}
          :{border:B,alignment:{horizontal:'center',vertical:'center'}}; }
      ws['!cols']=HDR.map((h,i)=>({wch:i===1?16:(i===0?9:16)})); return ws; };
    const wb=XLSX.utils.book_new();
    const withData=months.filter(m=>per[m].length);
    if(!withData.length){ showToast('No SLR tickets for '+year); if(btn) btn.textContent='Export Excel'; return; }
    const totAoa=[[`TOTAL YTD ${year} — SLR`],HDR,...aggMonths(withData).map(line)];
    XLSX.utils.book_append_sheet(wb,style(XLSX.utils.aoa_to_sheet(totAoa),new Set([0])),`TOTAL YTD ${year}`);
    withData.forEach(m=>{ XLSX.utils.book_append_sheet(wb,style(XLSX.utils.aoa_to_sheet([HDR,...per[m].map(line)])),taMonthLabel(m)); });
    const out=XLSX.write(wb,{type:'array',bookType:'xlsx'}); const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'})); a.download=`AHBA_SLR_team_performance_YTD_${year}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),9000);
    showToast(`SLR YTD ${year} exported — AHBA teams only · ${withData.length} month sheet${withData.length===1?'':'s'} + TOTAL`);
  }catch(e){ showToast('Export failed: '+(e.message||e)); }
  if(btn) btn.textContent='Export Excel';
}

// ---------- 🎫 SLR Tickets (tech-created repairs) — SEPARATE monitoring ----------
// Ang tickets ay nasa jobs table (load_type='SLR-TICKET') pero HINDI kasama sa jobs
// array (sinasala sa getJobs) — ang page na ito ang tanging tanaw ng console sa kanila.
// FIX 2026-09-19: default view = ALL. Dating 'open' ang default kaya 3 tickets lang
// ang kita ng dispatcher gayong 80+ na ang nasa system (halos lahat completed) —
// mukha tuloy "nawawala" ang mga tickets. May bilang na rin ang bawat chip.
let slrRows=[], slrSt='all', slrTeam='all', slrLoaded=false;
const SLR_OPEN=['assigned','pending','en-route','on-site','in-progress'];
const slrStatusOf=t=>SLR_OPEN.includes(t.status)?'open':(t.status==='completed'?'completed':'closed');
const slrFmt=ts=>ts?new Date(ts).toLocaleString('en-PH',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'—';
async function slrFetch(){
  const rows=[];
  for(let off=0; off<10000; off+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=*&load_type=eq.SLR-TICKET&deleted_at=is.null&order=created_at.desc&limit=1000&offset=${off}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error('HTTP '+r.status);
    const page=await r.json();
    rows.push(...page);
    if(page.length<1000) break;
  }
  slrRows=rows; slrLoaded=true;
}
// Faceted counting (owner 2026-11-24): i-apply ang date range + team/tech + search,
// at mula DOON kukunin ang Open/Completed/Cancelled/All na bilang ng chips — kaya kapag
// nilipat ang petsa, nag-a-update ang mga numero. Ang status chip ay hindi kasama sa
// pagbilang ng kapwa chips (standard faceting).
// Excel-style AutoFilter (owner 2026-11-24). PURE helpers:
// slrXVal = ang "cell value" ng row para sa column (day para sa Received, bucket para
// sa Aging, label para sa Source, '—' para sa blangko). slrXPass = pumapasa ba ang row
// sa LAHAT ng aktibong column filter (maliban sa skip — ginagamit sa CASCADING options:
// ang choices ng isang column ay galing sa data na na-filter na ng IBANG columns).
function slrXVal(u,key){
  switch(key){
    case 'received': return slrSfDay(u.received)||'—';
    case 'aging': { const a=u.aging; return a==null?'—':(a<1?'<1d':(a<3?'1–3d':(a<7?'3–7d':'7d+'))); }
    case 'source': return u.source==='sf'?'SalesForce':(u.source==='both'?'📦 Both':'FieldOps');
    case 'visits': return String(u.visits);
    default: { const v=u[key]; return v==null||v===''?'—':String(v); }
  }
}
function slrXPass(u,xf,skip){
  for(const k in (xf||{})){
    if(k===skip) continue;
    const sel=xf[k];
    if(sel&&sel.length&&!sel.includes(slrXVal(u,k))) return false;
  }
  return true;
}
// Header-click sorting (owner 2026-11-24): bawat column ay naso-sort pataas/pababa.
// PURE: numeric ang visits/aging, string (case-insensitive) ang iba; blangko/null sa dulo.
function slrUniSort(list,key,dir){
  if(!key) return list;
  const numeric=key==='visits'||key==='aging';
  return list.slice().sort((a,b)=>{
    let r;
    if(numeric){ const av=a[key]==null?-Infinity:+a[key], bv=b[key]==null?-Infinity:+b[key]; r=av-bv; }
    else { const av=String(a[key]==null?'':a[key]), bv=String(b[key]==null?'':b[key]);
      if(!av&&bv) return 1; if(av&&!bv) return -1;
      r=av.localeCompare(bv,undefined,{sensitivity:'base'}); }
    return (r*dir) || String(a.id).localeCompare(String(b.id));
  });
}
function slrUniFacet(uni,q,who,f,t,xf){
  let base=uni;
  if(f||t) base=base.filter(u=>slrDaysInRange(u.days,f,t));
  if(who) base=base.filter(u=>u.tech===who||u.fo.some(x=>x.team===who));
  if(q){ const Q=q.toUpperCase(); base=base.filter(u=>[u.id,u.sub,u.acct,u.area,u.tech,u.status,u.fo.map(x=>(x.ticket_no||'')+' '+x.id).join(' ')].join(' ').toUpperCase().includes(Q)); }
  if(xf) base=base.filter(u=>slrXPass(u,xf));
  const cnt={open:0,completed:0,cancelled:0}; base.forEach(u=>cnt[u.state]=(cnt[u.state]||0)+1);
  return {base,cnt};
}
// UNIFIED list (owner 2026-11-21): SalesForce official + FieldOps tickets sa IISANG table.
// Links: SA-no. digits sa FieldOps ticket_no ↔ SF appointment_no; fallback account_no ↔ IBAS.
async function renderSlrTickets(force){
  const w=$('#slrUniWrap'); if(!w) return;
  if(force){ slrLoaded=false; slrSfLoaded=false; }
  let sfErr='';
  if(!slrLoaded||!slrSfLoaded){
    w.innerHTML='<div style="padding:16px;color:#8a9894;font-size:12px">Loading tickets…</div>';
    try{
      if(typeof ensureFreshTok==='function') await ensureFreshTok();
      if(!slrLoaded) await slrFetch();
      // Fail-soft ang SalesForce side: kapag hindi pa na-run ang SQL o pumalya ang fetch,
      // tuloy pa rin ang FieldOps tickets na may babala — hindi nawawalan ng monitoring.
      if(!slrSfLoaded){ try{ await slrSfFetch(); }catch(e){ slrSfRows=[]; slrSfLoaded=true; sfErr=String(e.message||e); } }
    }catch(e){ w.innerHTML='<div style="padding:16px;color:#c2503a;font-size:12px">Could not load tickets: '+String(e.message||e).replace(/</g,'&lt;')+'</div>'; return; }
  }
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const uni=slrUniBuild(slrSfRows,slrRows);
  const {base,cnt}=slrUniFacet(uni,slrSfQ,slrUniWho,slrSfFrom,slrSfTo,slrXF);
  let list=base;
  if(slrSfSt!=='all') list=list.filter(u=>u.state===slrSfSt);
  if(slrSort.key) list=slrUniSort(list,slrSort.key,slrSort.dir);
  else list.sort((a,b)=>(a.state==='open'?0:1)-(b.state==='open'?0:1)||String(b.received||'').localeCompare(String(a.received||'')));
  const asOf=slrSfRows.map(r=>r.as_of).filter(Boolean).sort().pop();
  const lastAct=slrSfRows.reduce((m,r)=>{ const d=slrSfDay(r.dispatched_at)||slrSfDay(r.opened_at); return d>m?d:m; },'');
  const who=[...new Set([].concat(slrRows.map(t=>t.team),uni.map(u=>u.sf&&u.sf.last.technician)).filter(Boolean))].sort();
  const stLbl={open:'Open',completed:'Completed',cancelled:'Cancelled / Negative',all:'All'};
  const stCls={open:'pending',completed:'completed',cancelled:'cancelled'};
  const srcTag={sf:'<span style="font-size:10px;font-weight:700;color:#1a56ab;background:#e8f0fe;border-radius:8px;padding:2px 7px">SalesForce</span>',
    fieldops:'<span style="font-size:10px;font-weight:700;color:#11825f;background:#e4f4ee;border-radius:8px;padding:2px 7px">FieldOps</span>',
    both:'<span style="font-size:10px;font-weight:700;color:#7a4b00;background:#fff2d9;border-radius:8px;padding:2px 7px">📦 Both</span>'};
  w.innerHTML=`
    <div class="filter-row">
      <div class="search-box"><i data-icon="search"></i><input id="slrUniSearch" placeholder="Search case/ticket no., subscriber, account, area, team, technician" value="${esc(slrSfQ)}"></div>
      <div class="filter-chips" id="slrUniStChips">${['open','completed','cancelled','all'].map(k=>`<button class="${slrSfSt===k?'active':''}" data-unist="${k}">${stLbl[k]} (${k==='all'?base.length:(cnt[k]||0)})</button>`).join('')}</div>
    </div>
    <div class="filter-row" style="align-items:center">
      <select id="slrUniWho" style="height:38px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font-size:12px;color:#52635f;background:#fff;max-width:230px"><option value="">All teams / technicians</option>${who.map(n=>`<option ${slrUniWho===n?'selected':''}>${esc(n)}</option>`).join('')}</select>
      <label style="display:inline-flex;align-items:center;gap:7px;height:38px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:#fff;font-size:12px;color:#8a9894;white-space:nowrap" title="Shows cases RECEIVED or DISPATCHED within the range — set From only, To only, or both">From <input type="date" id="slrSfFrom" value="${esc(slrSfFrom)}" style="border:none;outline:none;font-size:12.5px;color:#1b2b27;background:transparent;font-family:inherit"></label>
      <label style="display:inline-flex;align-items:center;gap:7px;height:38px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:#fff;font-size:12px;color:#8a9894;white-space:nowrap">To <input type="date" id="slrSfTo" value="${esc(slrSfTo)}" style="border:none;outline:none;font-size:12.5px;color:#1b2b27;background:transparent;font-family:inherit"></label>
      <button class="secondary-btn" id="slrSfSync" title="Re-fetch the latest SalesForce + FieldOps data" style="height:38px">⟳ Sync</button>
      ${Object.keys(slrXF).some(k=>slrXF[k]&&slrXF[k].length)?`<button id="slrXFClearAll" class="assign-btn" title="Clear all column filters" style="background:#fff2d9;border-color:#eedca8;color:#7a4b00">⏷ Filters on — clear</button>`:''}
      <span style="font-size:10px;color:#8a9894">${asOf?'SalesForce file as of '+new Date(asOf).toLocaleString('en-PH',{timeZone:TZ,month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'No SalesForce upload yet'}${sfErr?' · <b style="color:#c2503a">SalesForce load failed — FieldOps tickets lang ang ipinapakita</b>':''}</span>
    </div>
    <div class="table-wrap"><table><thead><tr><th style="width:40px">#</th>${[['id','Case / Ticket'],['sub','Subscriber'],['area','Area'],['received','Received'],['visits','Visits'],['status','Latest status'],['tech','Team / Technician'],['aging','Aging'],['source','Source']].map(([k,l])=>`<th data-usort="${k}" style="cursor:pointer;user-select:none;white-space:nowrap" title="Click to sort">${l}${slrSort.key===k?(slrSort.dir===1?' ▲':' ▼'):''} <span data-xfbtn="${k}" title="Filter (like Excel)" style="cursor:pointer;padding:1px 4px;border-radius:5px;${(slrXF[k]&&slrXF[k].length)?'background:#0d3b34;color:#fff':'color:#9db3ab'}">⏷</span></th>`).join('')}<th></th></tr></thead><tbody>
    ${list.map((u,i)=>`<tr>
      <td style="color:#8a9894;font-weight:700">${i+1}</td>
      <td><strong>${esc(u.id)}</strong>${u.fo.length&&u.sf?`<span>${esc(u.fo.map(t=>t.ticket_no||t.id).join(', '))}</span>`:''}</td>
      <td><strong>${esc(u.sub||'—')}</strong><span>${esc(u.acct||'')}</span></td>
      <td>${esc(u.area||'—')}</td>
      <td>${slrFmt(u.received)}</td>
      <td style="text-align:center">${u.visits}${u.visits>1?' ⚠':''}</td>
      <td>${esc(u.status||'—')}</td>
      <td>${esc(u.tech||'—')}</td>
      <td><span class="status ${stCls[u.state]||''}">${u.aging!=null?u.aging.toFixed(1)+'d':'—'}</span></td>
      <td>${srcTag[u.source]||''}</td>
      <td><button class="assign-btn" data-uniview="${i}">View</button></td></tr>`).join('')
      ||`<tr><td colspan="11" style="padding:14px;color:#8a9894">No tickets match — status <b>${stLbl[slrSfSt]}</b>${(slrSfFrom||slrSfTo)?` · range <b>${slrSfFrom||'…'} → ${slrSfTo||'…'}</b>`:''}. ${lastAct?`Latest SalesForce activity on record: <b>${lastAct}</b> — the uploaded file has nothing after that date; upload a newer extract to see recent dispatches. `:''}Try the <b>All</b> chip or widen the range.</td></tr>`}
    </tbody></table></div>`;
  renderSlrTickets._list=list;
  const si=$('#slrUniSearch'); if(si) si.oninput=()=>{ slrSfQ=si.value.trim(); clearTimeout(renderSlrTickets._t);
    renderSlrTickets._t=setTimeout(()=>{ renderSlrTickets().then(()=>{ const n=$('#slrUniSearch'); if(n){ n.focus(); try{ n.setSelectionRange(n.value.length,n.value.length); }catch(e){} } }); },300); };
  $$('#slrUniStChips [data-unist]').forEach(b=>b.onclick=()=>{ slrSfSt=b.dataset.unist; renderSlrTickets(); });
  const ws=$('#slrUniWho'); if(ws) ws.onchange=()=>{ slrUniWho=ws.value; renderSlrTickets(); };
  const df=$('#slrSfFrom'); if(df) df.onchange=()=>{ slrSfFrom=df.value; renderSlrTickets(); };
  const dt=$('#slrSfTo'); if(dt) dt.onchange=()=>{ slrSfTo=dt.value; renderSlrTickets(); };
  const sy=$('#slrSfSync'); if(sy) sy.onclick=()=>renderSlrTickets(true);
  w.querySelectorAll('th[data-usort]').forEach(h=>{ h.onclick=()=>{ const k=h.dataset.usort;
    if(slrSort.key===k) slrSort.dir=-slrSort.dir; else slrSort={key:k,dir:1};
    renderSlrTickets(); }; });
  w.querySelectorAll('[data-xfbtn]').forEach(b=>{ b.onclick=e=>{ e.stopPropagation(); slrXFOpen(b.dataset.xfbtn,b); }; });
  const xfc=$('#slrXFClearAll'); if(xfc) xfc.onclick=()=>{ slrXF={}; renderSlrTickets(); };
  renderSlrTickets._uni=uni;
  w.querySelectorAll('[data-uniview]').forEach(b=>b.onclick=()=>{ const u=renderSlrTickets._list[+b.dataset.uniview]; if(!u) return; if(u.fo.length) openSlrDetail(u.fo[0].id); else slrSfCaseDetail(u.sf); });
  slrBadgePaint();
}
// On-demand extraction: ang kasalukuyang naka-filter na UNIFIED list (dalawang source).
async function exportSlrTickets(){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  if(!renderSlrTickets._list) await renderSlrTickets();
  const list=renderSlrTickets._list||[];
  if(!list.length){ showToast('Nothing to export — adjust the filters'); return; }
  const rows=list.map(u=>({'SOURCE':u.source==='both'?'SalesForce + FieldOps':(u.source==='sf'?'SalesForce':'FieldOps'),
    'CASE / TICKET':u.id,'FIELDOPS TICKET(S)':u.fo.map(t=>t.ticket_no||t.id).join(', '),
    'SUBSCRIBER':u.sub||'','ACCOUNT / IBAS':u.acct||'','AREA / ADDRESS':u.area||'',
    'RECEIVED':u.received?slrFmt(u.received):'','VISITS':u.visits,'LATEST STATUS':u.status||'',
    'TEAM / TECHNICIAN':u.tech||'','STATE':u.state,'AGING (DAYS)':u.aging!=null?+u.aging.toFixed(1):''}));
  const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'SLR Unified');
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'}); const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'}));
  a.download=`AHBA_SLR_unified_${manilaToday()}.xlsx`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),9000);
  showToast(`${rows.length} row${rows.length===1?'':'s'} exported`);
}
// ═════════ SLR · SalesForce unified monitoring (owner-approved design 2026-11-21) ═════════
// docs/superpowers/specs/2026-11-21-slr-unified-monitoring-design.md
let slrSfRows=[], slrSfLoaded=false, slrSfSt='open', slrSfQ='', slrSfFrom='', slrSfTo='', slrUniWho='';
let slrSort={key:'',dir:1};   // header-click sorting (owner 2026-11-24); blangko = default order
let slrXF={};   // Excel-style column filters (owner 2026-11-24): key → array ng pinapayagang values; wala = lahat
// '10/1/2026, 12:07 AM' → ISO pinned sa Manila (+08:00). Tumatanggap din ng Excel date serial.
function slrSfDateIso(v){
  if(v==null||v==='') return null;
  if(typeof v==='number'&&isFinite(v)) return new Date(Math.round((v-25569)*86400000)-8*3600000).toISOString();
  const m=String(v).match(/(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)/i);
  if(!m) return null;
  let h=(+m[4])%12; if(/pm/i.test(m[7])) h+=12;
  const p=n=>String(n).padStart(2,'0');
  return `${m[3]}-${p(m[1])}-${p(m[2])}T${p(h)}:${m[5]}:${m[6]||'00'}+08:00`;
}
const slrSfDay=iso=>iso?new Date(iso).toLocaleDateString('en-CA',{timeZone:TZ}):'';
// From/To range (owner 2026-11-21): tumutugma ang row kapag may ACTIVITY sa saklaw —
// na-RECEIVE o na-DISPATCH sa loob ng range (ang aging file ay puno ng lumang received
// dates, pero ang hanap ng owner ay "ano ang na-dispatch sa araw na ito at status nito").
const slrDaysInRange=(days,f,t)=>{ if(!f&&!t) return true; return (days||[]).some(d=>d&&(!f||d>=f)&&(!t||d<=t)); };
// I-parse ang aging export (array-of-arrays): hanapin ang header row by COLUMN NAMES
// (hindi position — lumilipat ang layout ng SalesForce reports), laktawan ang Total row.
function slrSfParse(aoa){
  let hi=-1;
  for(let i=0;i<Math.min(aoa.length,40);i++){ const r=aoa[i]||[]; if(r.includes('Case Number')&&r.includes('Appointment Number')){hi=i;break;} }
  if(hi<0) throw new Error('Header row not found — is this the SalesForce aging-tickets export?');
  const hdr=aoa[hi], col={};
  hdr.forEach((h,i)=>{ if(h!=null&&col[h]===undefined) col[h]=i; });
  const statusIdx=hdr.map((h,i)=>h==='Status'?i:-1).filter(i=>i>=0);   // [case, appointment]
  const asOfLine=aoa.slice(0,hi).flat().filter(Boolean).map(String).find(s=>/As of\s/i.test(s))||'';
  const asOfM=asOfLine.match(/As of\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})/i);
  const g=(r,n)=>{const i=col[n];if(i==null)return null;const v=r[i];return v==null?null:(String(v).trim()||null);};
  const rows=[];
  for(const r of aoa.slice(hi+1)){
    const ca=g(r,'Case Number'), ap=g(r,'Appointment Number');
    if(!ca||!ap) continue;                                    // Total row, blanks, atbp.
    const terr=g(r,'Service Territory: Name')||'', cm=terr.match(/Cluster\s*(\d+)/i);
    rows.push({
      appointment_no:ap, case_no:ca, wo_no:g(r,'Work Order Number'),
      account_no:g(r,'Service Account Number'), account_name:g(r,'Account Name: Account Name'),
      territory:terr||null, cluster:cm?('Cluster '+cm[1]):null,
      barangay:g(r,'Barangay'), nap_code:g(r,'NAP_Code'),
      opened_at:slrSfDateIso(g(r,'Date/Time Opened')),
      earliest_start_at:slrSfDateIso(g(r,'Earliest Start Permitted')),
      dispatched_at:slrSfDateIso(g(r,'Dispatched DateTime')),
      completed_at:slrSfDateIso(g(r,'Completed DateTime')),
      incomplete_at:slrSfDateIso(g(r,'Incomplete DateTime')),
      case_status:statusIdx.length?(r[statusIdx[0]]==null?null:String(r[statusIdx[0]]).trim()||null):null,
      sfs_field_status:g(r,'SFS Field Status'), field_status:g(r,'Field Status'),
      appt_status:statusIdx.length>1?(r[statusIdx[1]]==null?null:String(r[statusIdx[1]]).trim()||null):null,
      technician:g(r,'Assigned Technician: Name'), remarks:g(r,'Technician Remarks'),
      aging_minutes:(v=>v!=null&&isFinite(+v)?+v:null)(g(r,'Duration Since Creation'))
    });
  }
  return { asOf: asOfM ? (asOfM[1]+'T'+asOfM[2]+'+08:00') : null, rows };
}
async function slrSfUpload(file){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  let parsed;
  try{
    const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
    const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:null});
    parsed=slrSfParse(aoa);
  }catch(e){ showToast('Could not read the file: '+(e.message||e)); return; }
  if(!parsed.rows.length){ showToast('No appointment rows found in the file'); return; }
  const map=new Map(); parsed.rows.forEach(r=>map.set(r.appointment_no,r));      // in-file dedup, keep last
  const rows=[...map.values()];
  if(!confirm(`Upload ${rows.length} SalesForce appointment rows`+(parsed.asOf?` (as of ${parsed.asOf.slice(0,16).replace('T',' ')})`:'')+`?\n\nExisting appointments are UPDATED, new ones are added. Safe to re-upload.`)) return;
  const meta={as_of:parsed.asOf, source_file:file.name, uploaded_by:(window.dashUser&&dashUser.username)||null};
  try{
    await ensureFreshTok();
    for(let i=0;i<rows.length;i+=500){
      const res=await fetch(`${SUPA_URL}/rest/v1/slr_sf_appointments?on_conflict=appointment_no`,{
        method:'POST',
        headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},
        body:JSON.stringify(rows.slice(i,i+500).map(r=>({...r,...meta})))});
      if(!res.ok) throw new Error('HTTP '+res.status+' — '+(await res.text()).slice(0,200));
    }
    showToast(`✅ ${rows.length} SalesForce rows uploaded — syncing view…`);
    renderSlrTickets(true);
  }catch(e){ showToast('Upload failed: '+(e.message||e)); }
}
async function slrSfFetch(){
  const rows=[];
  for(let off=0; off<50000; off+=1000){
    const r=await fetch(`${SUPA_URL}/rest/v1/slr_sf_appointments?select=*&order=opened_at.desc&limit=1000&offset=${off}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) throw new Error('HTTP '+r.status);
    const page=await r.json(); rows.push(...page);
    if(page.length<1000) break;
  }
  slrSfRows=rows; slrSfLoaded=true;
}
// Appointments → per-CASE view. Open = walang Completed/Cancelled na appointment pa.
function slrSfCases(rows,nowMs){
  nowMs=nowMs||Date.now();
  const by={}; rows.forEach(r=>(by[r.case_no]=by[r.case_no]||[]).push(r));
  return Object.values(by).map(list=>{
    list.sort((a,b)=>String(a.dispatched_at||a.opened_at||'').localeCompare(String(b.dispatched_at||b.opened_at||'')));
    const last=list[list.length-1];
    const done=list.find(r=>r.appt_status==='Completed');
    const state=done?'completed':(list.some(r=>r.appt_status==='Cancelled')?'cancelled':'open');
    const opened=list.map(r=>r.opened_at).filter(Boolean).sort()[0]||null;
    const endMs=done&&done.completed_at?new Date(done.completed_at).getTime():nowMs;
    const aging=opened?Math.max(0,(endMs-new Date(opened).getTime())/86400000):null;
    return {case_no:last.case_no, account_no:last.account_no, account_name:last.account_name,
      cluster:last.cluster, barangay:last.barangay, nap_code:last.nap_code,
      visits:list.length, last, state, opened, aging, done:done||null, appts:list};
  });
}
// Pinag-isang rows (PURE, testable): SF cases + FieldOps tickets. Unang match = SA-no.
// digits sa ticket_no ↔ appointment_no; fallback = account_no ↔ ibass_acct_no (pinakamalapit
// ang received date). Hindi na-match na FieldOps = sariling row (direct CSR).
function slrNormSA(v){ const d=String(v==null?'':v).replace(/\D/g,''); return d.length>=6?d:''; }
function slrUniBuild(sfRows, foRows, nowMs){
  nowMs=nowMs||Date.now();
  const cases=slrSfCases(sfRows||[],nowMs);
  const byAppt={}, byAcct={};
  cases.forEach(c=>{
    (c.appts||[]).forEach(a=>{ const k=slrNormSA(a.appointment_no); if(k) byAppt[k]=c; });
    const ak=String(c.account_no||'').trim(); if(ak)(byAcct[ak]=byAcct[ak]||[]).push(c);
  });
  const uni=cases.map(c=>({sf:c, fo:[]}));
  const bySf=new Map(); uni.forEach(u=>bySf.set(u.sf,u));
  (foRows||[]).forEach(t=>{
    let c=byAppt[slrNormSA(t.ticket_no)]||null;
    if(!c){ const cl=byAcct[String(t.ibass_acct_no||'').trim()];
      if(cl&&cl.length){ const tm=new Date(t.created_at||0).getTime();
        c=cl.slice().sort((a,b)=>Math.abs(new Date(a.opened||0).getTime()-tm)-Math.abs(new Date(b.opened||0).getTime()-tm))[0]; } }
    if(c) bySf.get(c).fo.push(t); else uni.push({sf:null, fo:[t]});
  });
  return uni.map(u=>{
    const c=u.sf, t=u.fo[0]||null;
    const foSt=t?slrStatusOf(t):null;
    const state=c?c.state:(foSt==='closed'?'cancelled':foSt);
    const received=c?c.opened:(t?t.created_at:null);
    let aging=c?c.aging:null;
    if(!c&&t&&t.created_at){ const end=(foSt==='completed'&&t.completed_at)?new Date(t.completed_at).getTime():nowMs;
      aging=Math.max(0,(end-new Date(t.created_at).getTime())/86400000); }
    const days=c?[...new Set([slrSfDay(c.opened)].concat((c.appts||[]).map(a=>slrSfDay(a.dispatched_at))).filter(Boolean))]
               :[slrSfDay(t&&t.created_at)].filter(Boolean);
    return { sf:c, fo:u.fo, state, received, aging, days,
      source:c?(u.fo.length?'both':'sf'):'fieldops',
      id:c?c.case_no:(t.ticket_no||t.id),
      sub:c?(c.account_name||''):(t.subscriber||''),
      acct:c?(c.account_no||''):(t.ibass_acct_no||''),
      area:c?[c.barangay,c.cluster].filter(Boolean).join(' · '):(t.address||''),
      tech:c?(c.last.technician||'—'):(t.team||'—'),
      visits:c?c.visits:1,
      status:c?(c.last.field_status||c.last.sfs_field_status||'—'):(typeof statusLabel==='function'?statusLabel(t.status):String(t.status||'')) };
  });
}
// Excel-like filter panel ng isang column. CASCADING: ang listahan ng values ay mula sa
// data na dumaan na sa date range/search/team at sa IBANG column filters (hindi sa sarili).
function slrXFOpen(key,btn){
  const old=document.getElementById('slrXFPanel'); if(old) old.remove();
  const uni=renderSlrTickets._uni||[];
  const {base}=slrUniFacet(uni,slrSfQ,slrUniWho,slrSfFrom,slrSfTo);   // walang xf
  let pool=base.filter(u=>slrXPass(u,slrXF,key));                      // cascade: ibang columns lang
  if(slrSfSt!=='all') pool=pool.filter(u=>u.state===slrSfSt);
  const counts={}; pool.forEach(u=>{ const v=slrXVal(u,key); counts[v]=(counts[v]||0)+1; });
  const vals=Object.keys(counts).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'}));
  const sel=new Set((slrXF[key]&&slrXF[key].length)?slrXF[key]:vals);
  const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const p=document.createElement('div'); p.id='slrXFPanel';
  const r=btn.getBoundingClientRect();
  p.style.cssText=`position:fixed;top:${Math.min(r.bottom+6,window.innerHeight-380)}px;left:${Math.min(r.left-120,window.innerWidth-290)}px;z-index:999;background:#fff;border:1px solid #dfe5df;border-radius:12px;box-shadow:0 14px 40px rgba(8,30,26,.22);width:270px;padding:10px;font:500 12px system-ui;color:#2a3a36`;
  p.innerHTML=`
    <input id="xfSearch" placeholder="Search values…" style="width:100%;box-sizing:border-box;border:1px solid #e3e9e4;border-radius:8px;padding:6px 8px;font-size:11.5px;margin-bottom:7px">
    <label style="display:flex;gap:7px;align-items:center;padding:3px 2px;border-bottom:1px solid #eef1ed;margin-bottom:4px"><input type="checkbox" id="xfAll" ${sel.size===vals.length?'checked':''}><b>(Select all)</b><span style="margin-left:auto;color:#8a9894">${vals.length}</span></label>
    <div id="xfList" style="max-height:230px;overflow:auto">
      ${vals.slice(0,500).map(v=>`<label data-xfrow style="display:flex;gap:7px;align-items:center;padding:3px 2px"><input type="checkbox" data-xfval="${esc(v)}" ${sel.has(v)?'checked':''}><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(v)}</span><span style="margin-left:auto;color:#8a9894;font-size:10px">${counts[v]}</span></label>`).join('')}
      ${vals.length>500?`<div style="padding:4px;color:#8a9894;font-size:10px">… ${vals.length-500} pang values — gamitin ang search</div>`:''}
    </div>
    <div style="display:flex;gap:7px;margin-top:8px">
      <button id="xfOk" class="primary-btn" style="flex:1;height:32px;font-size:12px">OK</button>
      <button id="xfClear" class="secondary-btn" style="height:32px;font-size:12px">Clear</button>
    </div>`;
  document.body.appendChild(p);
  const boxes=()=>[...p.querySelectorAll('[data-xfval]')];
  p.querySelector('#xfSearch').oninput=e=>{ const q=e.target.value.trim().toUpperCase();
    p.querySelectorAll('[data-xfrow]').forEach(row=>{ row.style.display=!q||row.textContent.toUpperCase().includes(q)?'flex':'none'; }); };
  p.querySelector('#xfAll').onchange=e=>{ boxes().forEach(c=>{ if(c.closest('[data-xfrow]').style.display!=='none') c.checked=e.target.checked; }); };
  p.querySelector('#xfOk').onclick=()=>{ const on=boxes().filter(c=>c.checked).map(c=>c.dataset.xfval);
    if(on.length===vals.length||!on.length) delete slrXF[key]; else slrXF[key]=on;
    p.remove(); renderSlrTickets(); };
  p.querySelector('#xfClear').onclick=()=>{ delete slrXF[key]; p.remove(); renderSlrTickets(); };
  setTimeout(()=>{ const close=e=>{ if(!p.contains(e.target)){ p.remove(); document.removeEventListener('mousedown',close); } };
    document.addEventListener('mousedown',close); },0);
}
// Detail overlay para sa SalesForce-only case: bawat visit/appointment ng case.
function slrSfCaseDetail(c){
  if(!c) return;
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  let ov=document.getElementById('slrSfDetOv'); if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='slrSfDetOv';
  ov.style.cssText='position:fixed;inset:0;background:rgba(8,30,26,.55);z-index:999;display:flex;align-items:center;justify-content:center;padding:18px';
  ov.innerHTML=`<div style="background:#fff;border-radius:16px;max-width:720px;width:100%;max-height:88vh;overflow:auto;padding:20px 22px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><h3 style="margin:0;font-size:16px">🛰 ${esc(c.case_no)} · ${esc(c.account_name||'')}</h3><button id="slrSfDetClose" class="secondary-btn">✕ Close</button></div>
    <p style="margin:0 0 10px;font-size:11px;color:#8a9894">${esc(c.account_no||'')} · ${esc([c.barangay,c.cluster].filter(Boolean).join(' · '))} · NAP ${esc(c.nap_code||'—')} · received ${slrFmt(c.opened)}</p>
    ${(c.appts||[]).map((a,i)=>`<div style="border:1px solid #e7ece8;border-radius:12px;padding:10px 12px;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;font-size:12px"><b>Visit ${i+1} · ${esc(a.appointment_no)}</b><span class="status ${a.appt_status==='Completed'?'completed':(a.appt_status==='Cancelled'?'cancelled':'pending')}">${esc(a.appt_status||'—')}</span></div>
      <div style="font-size:11px;color:#5a6a66;margin-top:4px">Dispatched ${slrFmt(a.dispatched_at)} · ${esc(a.field_status||a.sfs_field_status||'—')} · ${esc(a.technician||'—')}</div>
      ${a.remarks?`<div style="font-size:11px;color:#8a9894;margin-top:4px">📝 ${esc(a.remarks)}</div>`:''}</div>`).join('')}
  </div>`;
  document.body.appendChild(ov);
  ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
  document.getElementById('slrSfDetClose').onclick=()=>ov.remove();
}
// ---------- Analyze: aging + dispatch lag · per-technician · repeat/chronic (PURE core) ----------
function slrAnMedian(a){ if(!a.length) return null; const s=[...a].sort((x,y)=>x-y), m=s.length>>1; return s.length%2?s[m]:(s[m-1]+s[m])/2; }
// TALLY RULE (owner 2026-11-24): ang Analyze ay gumagamit ng PAREHONG engine ng listahan —
// parehong population (SalesForce cases + FieldOps tickets) at parehong ACTIVITY range
// (received O dispatched sa saklaw) — kaya ang headline totals ay eksaktong tumutugma sa
// Open/Completed/Cancelled/All chips. Ang SalesForce detail sections ay binibilang din
// sa saklaw: appointments na NA-DISPATCH sa range, cases na NA-COMPLETE sa range.
function slrAnCompute(sfRows, foRows, from, to, nowMs){
  nowMs=nowMs||Date.now();
  const inR=d=>!!d&&(!from||d>=from)&&(!to||d<=to);
  const uni=slrUniBuild(sfRows||[], foRows||[], nowMs);
  const base=slrUniFacet(uni,'','',from,to).base;                    // = ang listahan mismo
  const totals={all:base.length,open:0,completed:0,cancelled:0};
  base.forEach(u=>totals[u.state]=(totals[u.state]||0)+1);
  const sfPop=base.filter(u=>u.sf).map(u=>u.sf);                     // SF cases sa population
  const foOnly=base.filter(u=>!u.sf).length;
  const rows=(sfRows||[]).filter(r=>inR(slrSfDay(r.dispatched_at))); // trabahong NA-DISPATCH sa range
  const lagH=rows.filter(r=>r.earliest_start_at&&r.dispatched_at)
    .map(r=>Math.max(0,(new Date(r.dispatched_at)-new Date(r.earliest_start_at))/3600000));
  const doneInR=sfPop.filter(c=>c.done&&c.done.completed_at&&inR(slrSfDay(c.done.completed_at)));
  const repD=doneInR.filter(c=>c.opened)
    .map(c=>Math.max(0,(new Date(c.done.completed_at)-new Date(c.opened))/86400000));
  const open=sfPop.filter(c=>c.state==='open');
  const notDisp=open.filter(c=>!(c.appts||[]).some(a=>inR(slrSfDay(a.dispatched_at)))).length;
  const buckets=[['0–2 days',0,3],['3–7 days',3,8],['8–15 days',8,16],['15+ days',16,1e9]]
    .map(([label,lo,hi])=>({label,n:open.filter(c=>c.aging>=lo&&c.aging<hi).length}));
  const tech={};
  rows.forEach(r=>{
    const k=(r.technician||'(unassigned)').trim()||'(unassigned)';
    const t=tech[k]=tech[k]||{tech:k,appts:0,completed:0,incomplete:0,cancelled:0,fixed:0,ntf:0,resched:0,napfix:0};
    t.appts++;
    if(r.appt_status==='Completed')t.completed++;
    else if(r.appt_status==='Incomplete')t.incomplete++;
    else if(r.appt_status==='Cancelled')t.cancelled++;
    const f=r.field_status||'';
    if(/^Repair Fixed/.test(f))t.fixed++;
    if(/No Trouble/i.test(f))t.ntf++;
    if(f==='Requires Reschedule')t.resched++;
    if(f==='NAP Fix Required')t.napfix++;
  });
  const techRows=Object.values(tech).map(t=>({...t,rate:t.appts?t.completed/t.appts:0}))
    .sort((a,b)=>b.completed-a.completed||b.appts-a.appts);
  const acct={};
  sfPop.forEach(c=>{ const k=String(c.account_no||'').trim(); if(!k) return;
    const a=acct[k]=acct[k]||{account_no:k,name:c.account_name,barangay:c.barangay,cases:0,open:0,lastStatus:''};
    a.cases++; if(c.state==='open')a.open++; a.lastStatus=c.last.field_status||a.lastStatus; a.name=a.name||c.account_name; });
  const repeats=Object.values(acct).filter(a=>a.cases>=2).sort((a,b)=>b.cases-a.cases);
  const brgy={};
  sfPop.forEach(c=>{ const k=c.barangay||'(no barangay)'; const b=brgy[k]=brgy[k]||{barangay:k,cases:0,open:0}; b.cases++; if(c.state==='open')b.open++; });
  const brgyRows=Object.values(brgy).sort((a,b)=>b.cases-a.cases);
  const nap={};
  rows.forEach(r=>{ if(r.field_status==='NAP Fix Required'&&r.nap_code&&r.nap_code!=='no_nap_code'){ nap[r.nap_code]=(nap[r.nap_code]||0)+1; } });
  const napRows=Object.entries(nap).map(([nap_code,n])=>({nap_code,n})).sort((a,b)=>b.n-a.n);
  return {
    rows, cases:sfPop, techRows, repeats, brgyRows, napRows, buckets, totals,
    summary:{
      all:totals.all, open:totals.open, completedU:totals.completed, cancelledU:totals.cancelled,
      rate:totals.all?totals.completed/totals.all:0,
      sfCases:sfPop.length, foOnly,
      appts:rows.length, completed:doneInR.length, sfOpen:open.length, notDisp,
      medLagH:slrAnMedian(lagH), avgLagH:lagH.length?lagH.reduce((a,b)=>a+b,0)/lagH.length:null,
      medRepD:slrAnMedian(repD), avgRepD:repD.length?repD.reduce((a,b)=>a+b,0)/repD.length:null,
      repeatAccts:repeats.length
    }
  };
}
let slrAnLast=null, slrAnFrom='', slrAnTo='';
function slrAnalyzeOpen(){
  let ov=document.getElementById('slrAnOv'); if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='slrAnOv';
  ov.style.cssText='position:fixed;inset:0;background:rgba(8,30,26,.55);z-index:999;display:flex;align-items:center;justify-content:center;padding:16px';
  const today=manilaToday(); const d=new Date(today+'T00:00:00+08:00'); d.setDate(d.getDate()-29);
  const from=d.toISOString().slice(0,10);
  ov.innerHTML=`<div style="background:#fff;border-radius:16px;max-width:1120px;width:100%;max-height:90vh;overflow:auto;padding:20px 22px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div><h3 style="margin:0;font-size:16px">📊 SLR Analysis — SalesForce official</h3><p style="margin:3px 0 0;font-size:10px;color:#8a9894">Aging + dispatch lag · per-technician · repeat/chronic — parehong range at bilang ng SLR list (received O dispatched sa saklaw)</p></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <label style="font-size:10px;color:#8a9894">From <input type="date" id="slrAnFrom" value="${from}" max="${today}" style="border:1px solid #dfe5df;border-radius:9px;padding:8px 10px;font-size:12px"></label>
        <label style="font-size:10px;color:#8a9894">To <input type="date" id="slrAnTo" value="${today}" max="${today}" style="border:1px solid #dfe5df;border-radius:9px;padding:8px 10px;font-size:12px"></label>
        <button class="primary-btn" id="slrAnRun" style="height:36px">Analyze</button>
        <button class="secondary-btn" id="slrAnExport" style="height:36px">Export Excel</button>
        <button class="secondary-btn" id="slrAnClose" style="height:36px">✕ Close</button>
      </div>
    </div>
    <div id="slrAnBody" style="margin-top:14px;font-size:12px;color:#5a6a66">Pick the date range, then press Analyze.</div>
  </div>`;
  document.body.appendChild(ov);
  ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
  document.getElementById('slrAnClose').onclick=()=>ov.remove();
  document.getElementById('slrAnRun').onclick=slrAnalyzeRun;
  document.getElementById('slrAnExport').onclick=slrAnalyzeExport;
  slrAnalyzeRun();
}
async function slrAnalyzeRun(){
  const body=document.getElementById('slrAnBody'); if(!body) return;
  slrAnFrom=(document.getElementById('slrAnFrom')||{}).value||manilaToday();
  slrAnTo=(document.getElementById('slrAnTo')||{}).value||manilaToday();
  if(slrAnFrom>slrAnTo){ const t=slrAnFrom; slrAnFrom=slrAnTo; slrAnTo=t; }
  body.innerHTML='Crunching…';
  try{ await ensureFreshTok(); if(!slrSfLoaded) await slrSfFetch(); if(!slrLoaded) await slrFetch(); }
  catch(e){ body.innerHTML='<span style="color:#c2503a">Could not load SalesForce data: '+String(e.message||e).replace(/</g,'&lt;')+'. Na-run na ba ang supabase-slr-salesforce.sql?</span>'; return; }
  const an=slrAnLast=slrAnCompute(slrSfRows,slrRows,slrAnFrom,slrAnTo);
  if(!an.totals.all){ body.innerHTML='No tickets (SalesForce or FieldOps) with activity between '+slrAnFrom+' and '+slrAnTo+'. Upload the latest extract or widen the range.'; return; }
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const s=an.summary, pc=v=>(v*100).toFixed(1)+'%', f1=v=>v==null?'—':(+v).toFixed(1);
  const kpi=(l,v,c)=>`<div class="small-stat" style="border-left:4px solid ${c||'#4285f4'}"><span>${l}</span><strong style="color:${c||'#1b2b27'}">${v}</strong></div>`;
  const th='padding:7px 9px;text-align:left;font-size:10px;color:#8a9894;border-bottom:1px solid #e7ece8;white-space:nowrap';
  const td='padding:7px 9px;border-bottom:1px solid #f0f3f0;font-size:12px';
  body.innerHTML=`
    <p style="margin:0 0 6px;font-size:10px;color:#8a9894">Unang hilera = eksaktong tugma sa list chips (SalesForce + FieldOps, parehong range)</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
      ${kpi('All tickets',s.all)}${kpi('Open',s.open,'#b7791f')}${kpi('Completed',s.completedU,'#11825f')}
      ${kpi('Cancelled / Negative',s.cancelledU,'#7a8088')}${kpi('Completion rate',pc(s.rate),s.rate>=.8?'#11825f':'#c2503a')}
      ${kpi('Repeat accounts',s.repeatAccts,'#c2503a')}
    </div>
    <p style="margin:10px 0 6px;font-size:10px;color:#8a9894">SalesForce official sa loob ng range — ${s.sfCases} case${s.sfCases===1?'':'s'} (FieldOps-only: ${s.foOnly})</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
      ${kpi('Appointments dispatched',s.appts,'#4285f4')}${kpi('Completed in range',s.completed,'#11825f')}
      ${kpi('Open SF cases',s.sfOpen,'#b7791f')}${kpi('Not yet dispatched',s.notDisp,'#c2503a')}
      ${kpi('Dispatch lag (med)',f1(s.medLagH)+' h','#4285f4')}${kpi('Repair time (med)',f1(s.medRepD)+' d','#4285f4')}
    </div>
    <h4 style="margin:16px 0 6px;font-size:13px">⏱ Aging ng open cases <span style="font-weight:400;color:#8a9894">(mula received date hanggang ngayon)</span></h4>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px">
      ${an.buckets.map((b,i)=>kpi(b.label,b.n,['#11825f','#b7791f','#d97706','#c2503a'][i])).join('')}
    </div>
    <h4 style="margin:16px 0 6px;font-size:13px">👷 Per technician <span style="font-weight:400;color:#8a9894">(appointments sa range · dispatch lag I→J ay sa summary sa taas)</span></h4>
    <div class="table-wrap"><table style="width:100%;border-collapse:collapse"><thead><tr>
      <th style="${th}">Technician</th><th style="${th}">Appts</th><th style="${th}">Completed</th><th style="${th}">Repair Fixed</th><th style="${th}">NTF</th><th style="${th}">Resched</th><th style="${th}">Cancelled</th><th style="${th}">Completion</th></tr></thead><tbody>
      ${an.techRows.map(t=>`<tr><td style="${td}"><strong>${esc(t.tech)}</strong></td><td style="${td}"><b>${t.appts}</b></td><td style="${td};color:#11825f"><b>${t.completed}</b></td><td style="${td}">${t.fixed}</td><td style="${td}">${t.ntf}</td><td style="${td};color:#b7791f">${t.resched}</td><td style="${td}">${t.cancelled}</td><td style="${td}"><b>${pc(t.rate)}</b></td></tr>`).join('')}
    </tbody></table></div>
    <h4 style="margin:16px 0 6px;font-size:13px">🔁 Repeat / chronic accounts <span style="font-weight:400;color:#8a9894">(≥2 cases sa range — ${an.repeats.length} accounts)</span></h4>
    ${an.repeats.length?`<details ${an.repeats.length<=10?'open':''}><summary style="cursor:pointer;font-size:11px;color:#4285f4">View list (${an.repeats.length})</summary>
    <div class="table-wrap"><table style="width:100%;border-collapse:collapse"><thead><tr><th style="${th}">Account</th><th style="${th}">Subscriber</th><th style="${th}">Barangay</th><th style="${th}">Cases</th><th style="${th}">Open now</th><th style="${th}">Last field status</th></tr></thead><tbody>
      ${an.repeats.slice(0,100).map(a=>`<tr><td style="${td}">${esc(a.account_no)}</td><td style="${td}"><strong>${esc(a.name||'—')}</strong></td><td style="${td}">${esc(a.barangay||'—')}</td><td style="${td}"><b style="color:#c2503a">${a.cases}</b></td><td style="${td}">${a.open||''}</td><td style="${td}">${esc(a.lastStatus||'—')}</td></tr>`).join('')}
    </tbody></table></div></details>`:'<p style="font-size:11px;color:#8a9894">Walang repeat account sa range.</p>'}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px">
      <div><h4 style="margin:0 0 6px;font-size:13px">📍 Barangay hotspots</h4>
        ${an.brgyRows.slice(0,10).map(b=>`<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid #f0f3f0"><span>${esc(b.barangay)}</span><span><b>${b.cases}</b> cases${b.open?` · <span style="color:#b7791f">${b.open} open</span>`:''}</span></div>`).join('')||'<span style="font-size:11px;color:#8a9894">—</span>'}</div>
      <div><h4 style="margin:0 0 6px;font-size:13px">🔧 NAP Fix Required per NAP</h4>
        ${an.napRows.slice(0,10).map(n=>`<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid #f0f3f0"><span>${esc(n.nap_code)}</span><b>${n.n}</b></div>`).join('')||'<span style="font-size:11px;color:#8a9894">Walang NAP Fix Required sa range.</span>'}</div>
    </div>`;
}
async function slrAnalyzeExport(){
  if(!slrAnLast||!slrAnLast.totals.all){ showToast('Run Analyze first'); return; }
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  const an=slrAnLast, s=an.summary, f1=v=>v==null?'':+(+v).toFixed(2);
  const wb=XLSX.utils.book_new(), sh=(n,aoa)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),n);
  sh('Summary',[['SLR ANALYSIS — UNIFIED (tugma sa SLR list)'],['Range (activity: received o dispatched)',slrAnFrom+' → '+slrAnTo],[],
    ['UNIFIED TOTALS (SalesForce + FieldOps — pareho ng list chips)'],
    ['All tickets',s.all],['Open',s.open],['Completed',s.completedU],['Cancelled / Negative',s.cancelledU],
    ['Completion rate',(s.rate*100).toFixed(1)+'%'],['Repeat accounts (≥2 cases)',s.repeatAccts],[],
    ['SALESFORCE OFFICIAL SA RANGE'],
    ['SalesForce cases',s.sfCases],['FieldOps-only tickets',s.foOnly],
    ['Appointments dispatched in range',s.appts],['Cases completed in range',s.completed],
    ['Open SF cases',s.sfOpen],['Open na HINDI pa na-dispatch sa range',s.notDisp],
    ['Dispatch lag I→J median (hours)',f1(s.medLagH)],['Dispatch lag I→J average (hours)',f1(s.avgLagH)],
    ['Repair time E→completed median (days)',f1(s.medRepD)],['Repair time average (days)',f1(s.avgRepD)],[],
    ['AGING OF OPEN SF CASES'],...an.buckets.map(b=>[b.label,b.n])]);
  sh('Per Technician',[['TECHNICIAN','APPOINTMENTS','COMPLETED','REPAIR FIXED','NTF','REQUIRES RESCHEDULE','NAP FIX REQ','CANCELLED','COMPLETION RATE'],
    ...an.techRows.map(t=>[t.tech,t.appts,t.completed,t.fixed,t.ntf,t.resched,t.napfix,t.cancelled,(t.rate*100).toFixed(1)+'%'])]);
  sh('Aging (open cases)',[['CASE','ACCOUNT','SUBSCRIBER','BARANGAY','RECEIVED','VISITS','LAST FIELD STATUS','TECHNICIAN','AGING (DAYS)'],
    ...an.cases.filter(c=>c.state==='open').sort((a,b)=>(b.aging||0)-(a.aging||0))
      .map(c=>[c.case_no,c.account_no||'',c.account_name||'',c.barangay||'',slrSfDay(c.opened),c.visits,c.last.field_status||'',c.last.technician||'',f1(c.aging)])]);
  sh('Repeat Accounts',[['ACCOUNT','SUBSCRIBER','BARANGAY','CASES','OPEN NOW','LAST FIELD STATUS'],
    ...an.repeats.map(a=>[a.account_no,a.name||'',a.barangay||'',a.cases,a.open,a.lastStatus||''])]);
  sh('Barangay + NAP',[['BARANGAY','CASES','OPEN'],...an.brgyRows.map(b=>[b.barangay,b.cases,b.open]),[],
    ['NAP CODE','NAP FIX REQUIRED COUNT'],...an.napRows.map(n=>[n.nap_code,n.n])]);
  sh('Raw appointments',[['APPOINTMENT','CASE','WO','ACCOUNT','SUBSCRIBER','TERRITORY','BARANGAY','NAP','RECEIVED','EARLIEST START','DISPATCHED','COMPLETED','INCOMPLETE','CASE STATUS','SFS FIELD STATUS','FIELD STATUS','APPT STATUS','TECHNICIAN','REMARKS'],
    ...an.rows.map(r=>[r.appointment_no,r.case_no,r.wo_no||'',r.account_no||'',r.account_name||'',r.territory||'',r.barangay||'',r.nap_code||'',r.opened_at||'',r.earliest_start_at||'',r.dispatched_at||'',r.completed_at||'',r.incomplete_at||'',r.case_status||'',r.sfs_field_status||'',r.field_status||'',r.appt_status||'',r.technician||'',r.remarks||''])]);
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'}));
  a.download=`AHBA_SLR_Analysis_${slrAnFrom}_to_${slrAnTo}.xlsx`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),9000);
  showToast('SLR analysis exported');
}
function slrBadgePaint(){
  const b=$('#slrBadge'); if(!b) return;
  const n=slrRows.filter(t=>SLR_OPEN.includes(t.status)).length;
  b.textContent=n; b.style.display=n?'':'none';
}
async function openSlrDetail(id){
  let t=slrRows.find(x=>x.id===id); if(!t) t=await fetchFullJob(id);
  if(!t){ showToast('Ticket not found — refresh and try again'); return; }
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  let ov=document.getElementById('slrDetailOv'); if(ov) ov.remove();
  ov=document.createElement('div'); ov.id='slrDetailOv';
  ov.style.cssText='position:fixed;inset:0;background:rgba(8,30,26,.55);z-index:999;display:flex;align-items:center;justify-content:center;padding:18px';
  const row=(l,v)=>v?`<div style="display:flex;justify-content:space-between;gap:14px;padding:5px 0;border-bottom:1px solid #eef1ed;font-size:12.5px"><span style="color:#8a9894;white-space:nowrap">${l}</span><span style="text-align:right;font-weight:600">${esc(v)}</span></div>`:'';
  ov.innerHTML=`<div style="background:#fff;border-radius:16px;max-width:640px;width:100%;max-height:88vh;overflow:auto;padding:20px 22px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0;font-size:16px">🎫 Ticket ${esc(t.ticket_no||t.id)}</h3><button id="slrDetClose" class="secondary-btn">✕ Close</button></div>
    ${row('Ticket ID',t.id)}${row('Status',t.status)}${row('Team',t.team)}${row('Subscriber',t.subscriber)}${row('IBAS Account',t.ibass_acct_no)}${row('Contact',t.primary_no)}${row('Address',t.address)}${row('Created',slrFmt(t.created_at))}${row('Completed',t.completed_at?slrFmt(t.completed_at):'')}${row('Service done',t.service_remarks)}
    <div style="font-weight:800;font-size:12px;margin-top:14px">📦 WIMS materials used</div><div id="slrWims" style="font-size:12px;color:#5a6a66;margin-top:4px">Loading…</div>
    <div style="font-weight:800;font-size:12px;margin-top:14px">📷 Photos</div><div id="slrPhotos" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:12px;color:#8a9894">Loading…</div>
    <div style="font-weight:800;font-size:12px;margin-top:14px">🕓 History</div><pre style="white-space:pre-wrap;font-size:11px;background:#f6f8f6;border-radius:10px;padding:10px;margin-top:6px">${esc(t.history||'—')}</pre>
  </div>`;
  document.body.appendChild(ov);
  document.getElementById('slrDetClose').onclick=()=>ov.remove();
  ov.onclick=e=>{ if(e.target===ov) ov.remove(); };
  fetch(`${SUPA_URL}/rest/v1/job_photos?select=path,label&job_id=eq.${encodeURIComponent(id)}&order=created_at.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}})
    .then(r=>r.ok?r.json():[])
    .then(ph=>{ const pw=document.getElementById('slrPhotos'); if(!pw) return;
      pw.innerHTML=ph.length?ph.map(p=>`<a href="${SUPA_URL}/storage/v1/object/public/job-photos/${p.path}" target="_blank" rel="noopener"><img src="${SUPA_URL}/storage/v1/object/public/job-photos/${p.path}" style="width:86px;height:86px;object-fit:cover;border-radius:9px;border:1px solid #e3e8e2" alt="${esc(p.label||'')}" title="${esc(p.label||'')}"></a>`).join('')
        :'<span style="color:#8a9894">No photos yet.</span>';
      const slrLbItems=ph.map((p,i)=>({url:`${SUPA_URL}/storage/v1/object/public/job-photos/${p.path}`,label:p.label||('Photo '+(i+1)),name:t.subscriber}));
      pw.querySelectorAll('a').forEach((a,i)=>a.onclick=e=>{e.preventDefault();openLightbox(slrLbItems,i);}); })
    .catch(()=>{});
  fetch(`${SUPA_URL}/rest/v1/rpc/jo_materials`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Profile':'wims','Content-Type':'application/json'},body:JSON.stringify({p_jo:id})})
    .then(r=>r.ok?r.json():[])
    .then(rows=>{ const wv=document.getElementById('slrWims'); if(!wv) return;
      if(!rows||!rows.length){ wv.innerHTML='<span style="color:#8a9894">No WIMS usage report yet — appears once the ticket is closed with declared materials.</span>'; return; }
      // Owner 2026-11-20: parehong renderer na ng JO/QA modals (wimsMaterialsHTML) —
      // kasama na ang "✏️ Edit declared materials" + History buttons. Ang tunay na
      // gate ay ang server (edit_install_report + WIMS-schema RLS): tanging mga
      // console user na may WIMS access (warehouse team / superadmin) ang makakapag-save;
      // ang iba ay makakakita ng "WIMS console access is required" na toast.
      wv.innerHTML=wimsMaterialsHTML(rows); })
    .catch(()=>{ const wv=document.getElementById('slrWims'); if(wv) wv.textContent='Could not load materials.'; });
}
// Dispatcher notification: badge + toast — bawat 2 minuto habang bukas ang console.
async function slrBadgeTick(){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?select=id,team,ticket_no,status&load_type=eq.SLR-TICKET&deleted_at=is.null&order=created_at.desc&limit=1000`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) return;
    const rows=await r.json();
    const total=rows.length;
    const last=+(localStorage.getItem('slr_seen_count')||0);
    if(last>0 && total>last){
      const t0=rows[0];
      showToast(`🎫 New SLR ticket${(total-last)>1?'s':''}${t0?(' — '+(t0.ticket_no||t0.id)+' from '+(t0.team||'?')):''}`);
      if($('#slrticketsPage')?.classList.contains('active')) renderSlrTickets(true);
    }
    localStorage.setItem('slr_seen_count', String(total));
    const open=rows.filter(t=>SLR_OPEN.includes(t.status)).length;
    const b=$('#slrBadge'); if(b){ b.textContent=open; b.style.display=open?'':'none'; }
  }catch(e){}
}
let slrTickTimer=null;
function startSlrTicker(){
  if(slrTickTimer) return;
  slrBadgeTick();
  slrTickTimer=setInterval(slrBadgeTick, 120000);
}

// ---------- Dashboard login + role-based access ----------
// 'photofix' = "QA Photo Fix" (owner 2026-10-13): not a page — an Access Control entry. Edit = may replace a JO proof photo (and open
// its history); View = history only. Enforced server-side by qa.photo_actor_authority (qa-07d); GC organization only for now.
// 'napboard' = "NAP Board" (owner 2026-10-15): not a page — an Access Control entry. View or Edit = VIEW-ONLY access to the standalone
// NAP Dashboard (/nap-dashboard.html, Board tab only). Enforced server-side by nap.is_viewer() (nap-14); GC organization only.
// NAP VIEW (owner 2026-10-15): sidebar link (NOT a page) that opens the NAP Dashboard in a NEW browser tab. Shown only when
// napViewVisible(): superadmin, or a GC console user (org = AHBA, same rule as isGcConsole / nap.is_viewer) with 'napboard' in
// allowed_pages. Only a convenience: the dashboard enforces the real access (nap.is_viewer() / my_role). It is a real <a target=_blank>
// (window.open with 'noopener' always returns null, so a blocked popup cannot be detected; a user-clicked anchor is never blocked and
// also works in installed PWAs). The dashboard keeps its OWN Supabase session (storageKey 'ahba-nap-dashboard'), so the first time
// the user signs in there with the same console account: one hint toast per user per browser session.
const NAP_BOARD_URL='https://console.ahbadevt.com/nap-dashboard.html';
function napViewVisible(u,gcId){ return !!(u&&(u.is_super||(gcId&&u.org_id===gcId&&Array.isArray(u.allowed_pages)&&u.allowed_pages.includes('napboard')))); }
function napViewNav(){ const a=document.getElementById('napViewNav'); if(!a) return; const on=napViewVisible(window.dashUser,gcOrgId);
  a.style.display=on?'':'none'; if(on) a.href=NAP_BOARD_URL; else a.removeAttribute('href');
  if(!a._napWired){ a._napWired=1; a.addEventListener('click',()=>{ const u=window.dashUser; let k='napview_hint_'+((u&&u.username)||''), seen=false;
    try{ seen=sessionStorage.getItem(k)==='1'; sessionStorage.setItem(k,'1'); }catch(e){ seen=!!napViewNav._hinted; } napViewNav._hinted=1;
    if(!seen) showToast('Sign in with your console account (username@ahbadash.app)'); try{ closeSidebar(); }catch(e){} }); } }
const PAGE_KEYS=[['overview','Overview'],['validation','Validator'],['timeline','Dashboard'],['teams','Field Teams'],['workorders','Work Orders'],['slrtickets','SLR Tickets'],['wims','WIMS'],['expenses','Expenses'],['attendance','Attendance'],['completed','Completed'],['remittance','Remittance'],['history','Load History'],['qaaudit','QA Audit'],['qafindings','QA Findings'],['fms','Fleet'],['payroll','Payroll'],['hrvalidate','HR Validation'],['photofix','QA Photo Fix'],['techreset','FieldOps PW Reset'],['napboard','NAP Board']];
let dashAuth=null; window.dashUser=null;
const dashEmailFor=u=>u.trim().toLowerCase()+'@ahbadash.app';
const DH=()=>({apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'});
function dgErr(id,msg){const e=$(id); if(!e)return; e.textContent=msg||''; e.classList.toggle('show',!!msg);}
// AUTH-READY REFETCH (owner 2026-10-03, startup race): the startup data fetches are
// SKIPPED while the Supabase session is still initializing (auth guards sa
// AHBACloud.refresh / loadTeamShifts / syncTeamsFromDb — anon reads lang sana ang mga
// iyon: RLS answers 200 [] na walang error, blankong dashboard ang resulta). Pagdating
// ng token, isang agarang refetch ng jobs + teams + shifts. Deduped by token value para
// ang sunud-sunod na auth events (INITIAL_SESSION, SIGNED_IN, TOKEN_REFRESHED) ay hindi
// makapagpaputok ng doble; ang jobs side ay coalesced pa sa AHBACloud (10s window).
let _authRefTok=null;
function authReadyRefetch(tok){
  if(!tok || tok===_authRefTok) return;
  _authRefTok=tok;
  console.info('[AHBA auth] token ready at '+Math.round(performance.now())+'ms — triggering jobs/teams/shifts refetch');
  try{ if(window.AHBACloud&&AHBACloud.refreshNow) AHBACloud.refreshNow(); }catch(e){}
  try{ if(window.__refreshShiftsNow) window.__refreshShiftsNow(); }catch(e){}
}
function startDashAuth(){
  if(!window.supabase?.createClient){ console.warn('supabase-js not loaded'); return; }
  dashAuth=window.supabase.createClient(SUPA_URL,SUPA_KEY);
  window.dashAuthClient=dashAuth;   // QA Audit module (console-qa.js) reuses the same authenticated client
  // keep the REST token + realtime auth in sync with the session (handles token refresh)
  dashAuth.auth.onAuthStateChange((_e,session)=>{ if(_e==='SIGNED_OUT')resetHR(); window.__ahbaTok = session?.access_token || null; setRealtimeAuth(window.__ahbaTok); authReadyRefetch(window.__ahbaTok); });
  dashAuth.auth.getSession().then(({data})=>{
    window.__ahbaTok = data.session?.access_token || null;
    const _last=Number(localStorage.getItem('ahba_dash_active')||0);
    const _idle=_last>0 && (Date.now()-_last > 48*3600*1000);   // auto-logout after 48h of NOT opening the console
    if(data.session&&data.session.user&&!_idle){ _dashTouch(); onDashLogin(data.session.user.email); }
    else { if(data.session&&_idle){ try{ dashAuth.auth.signOut(); }catch(_){} } showDashGate('#dashGate'); }
  });
}
// Keep the console "last opened" timestamp fresh (auto-logout counts 48h of not opening; refresh/reopen stays logged in).
function _dashTouch(){ try{ localStorage.setItem('ahba_dash_active', String(Date.now())); }catch(_){} }
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) _dashTouch(); });
setInterval(_dashTouch, 5*60*1000);
// ---- Session revival ----
// supabase-js refreshes the JWT on an internal TIMER, which browsers throttle/kill in
// long-idle background tabs. When that happens every fetch silently 401s ("JWT expired")
// and the page hangs on "Loading…" — the recurring "sobrang bagal ang Validation tab"
// report. getSession() refreshes via the refresh token on demand, so we revive the token
// whenever the tab wakes up, every 10 minutes, and right before the Validation render.
async function ensureFreshTok(){
  try{
    if(!dashAuth) return false;
    const {data:s}=await dashAuth.auth.getSession();
    const tok=s&&s.session?s.session.access_token:null;
    if(tok && tok!==window.__ahbaTok){ window.__ahbaTok=tok; setRealtimeAuth(tok); authReadyRefetch(tok); }
    if(!tok && window.dashUser) sessionDeadNudge();   // refresh token din ay patay na — kailangang mag-login muli
    return !!tok;
  }catch(e){ return false; }
}
// Malinaw na paalala sa halip na walang-hanggang "Loading…" kapag tuluyang patay ang session.
function sessionDeadNudge(){
  if(document.getElementById('sessDeadBar')) return;
  const b=document.createElement('div'); b.id='sessDeadBar';
  b.style.cssText='position:fixed;left:0;right:0;top:0;z-index:9999;background:#c2503a;color:#fff;padding:12px 16px;font:700 13px system-ui;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.25)';
  b.innerHTML='⚠ Session expired — the page can no longer load data. <button onclick="location.reload()" style="margin-left:10px;border:0;background:#fff;color:#c2503a;border-radius:8px;padding:7px 14px;font:800 12px system-ui;cursor:pointer">Reload &amp; log in</button>';
  document.body.appendChild(b);
}
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) ensureFreshTok(); });
setInterval(ensureFreshTok, 10*60*1000);
// ---- Ops health surface ----
// Ang pg_cron daily check (supabase-ops-health.sql) ay nagsusulat sa ops_health_log at
// nagpu-push ng alert kapag may sira. Backup channel ito: kapag ang superadmin ay nag-login
// at ang HULING run ay may pumalya, ipakita ang amber banner (kahit di dumating ang push).
async function opsHealthBanner(){
  try{
    const u=window.dashUser; if(!u||!u.is_super) return;
    const r=await fetch(`${SUPA_URL}/rest/v1/ops_health_log?select=run_at,ok,issues&order=run_at.desc&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(!r.ok) return;   // wala pa ang table — hindi pa na-install ang health SQL
    const rows=await r.json(); const h=rows[0];
    if(!h||h.ok) return;
    if(Date.now()-new Date(h.run_at).getTime()>48*3600*1000) return;   // luma na — huwag nang i-banner
    if(document.getElementById('opsHealthBar')) return;
    const b=document.createElement('div'); b.id='opsHealthBar';
    b.style.cssText='position:fixed;left:12px;right:12px;bottom:14px;z-index:9998;background:#7a4a00;color:#ffe9c7;padding:12px 44px 12px 16px;border-radius:12px;font:600 12px system-ui;box-shadow:0 10px 26px rgba(0,0,0,.3)';
    const list=(Array.isArray(h.issues)?h.issues:[]).map(x=>esc(String(x))).join(' · ')||'may pumalyang check';
    b.innerHTML=`🩺 Daily health check (${esc(fmtWhen(h.run_at))}): ${list} <button onclick="this.parentElement.remove()" style="position:absolute;right:10px;top:10px;border:0;background:transparent;color:#ffe9c7;font-weight:800;cursor:pointer">✕</button>`;
    document.body.appendChild(b);
  }catch(e){}
}
// Apply the user token to realtime clients so live updates work under authenticated-only RLS
function setRealtimeAuth(tok){
  try{ if(window.AHBACloud&&AHBACloud.realtime) AHBACloud.realtime.realtime.setAuth(tok||SUPA_KEY); }catch(e){}
  try{ if(window.__cwClient) window.__cwClient.realtime.setAuth(tok||SUPA_KEY); }catch(e){}
}
function showDashGate(which){ ['#dashGate','#dashPwGate'].forEach(g=>{const el=$(g); if(el)el.style.display=(g===which)?'flex':'none';}); }
function hideDashGates(){ ['#dashGate','#dashPwGate'].forEach(g=>{const el=$(g); if(el)el.style.display='none';}); }
async function fetchDashUser(email){
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/dashboard_users?email=eq.${encodeURIComponent(email)}&select=*`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); const rows=r.ok?await r.json():[]; return rows[0]||null; }catch(e){ return null; }
}
async function onDashLogin(email){
  try{ const {data:s}=await dashAuth.auth.getSession(); window.__ahbaTok=s.session?.access_token||null; setRealtimeAuth(window.__ahbaTok); }catch(e){}
  const u=await fetchDashUser(email);
  if(!u){ dgErr('#dlErr','This account is not registered as a dashboard user.'); try{await dashAuth.auth.signOut();}catch(e){} showDashGate('#dashGate'); return; }
  window.dashUser=u;
  fetch(`${SUPA_URL}/rest/v1/dashboard_users?username=eq.${encodeURIComponent(u.username)}`,{method:'PATCH',headers:DH(),body:JSON.stringify({last_login:new Date().toISOString()})}).catch(()=>{});
  if(u.must_change){ showDashGate('#dashPwGate'); return; }
  hideDashGates(); applyAccess(u); loadOrgMap();   // load orgs AFTER auth so the GC org filter can populate
  refreshNcBadge();   // QA Validation nav badge: JOs that QA returned and are still with the team (own org only for a subcontractor)
  opsHealthBanner();   // superadmin: ipakita kung may pumalyang daily ops health check
}
// Can the logged-in user EDIT this page? Superadmin = always; others need the page in edit_pages.
function dashCanEdit(page){ const u=window.dashUser; if(!u) return false; if(u.is_super) return true; return Array.isArray(u.edit_pages)&&u.edit_pages.includes(page); }
// View-only lock: if the user can view but not edit the active page, disable its action controls.
function applyViewOnlyLock(page){
  const u=window.dashUser; const sec=$(`#${page}Page`); if(!sec) return;
  const viewOnly = !!(u && !u.is_super && Array.isArray(u.allowed_pages) && u.allowed_pages.includes(page) && !dashCanEdit(page));
  sec.classList.toggle('view-only', viewOnly);
}
function applyAccess(u){
  let allowed = u.is_super ? PAGE_KEYS.map(p=>p[0]) : (Array.isArray(u.allowed_pages)?u.allowed_pages.slice():[]);
  // Dispatch Board is now inside the Dashboard — old 'dispatch' access grants the Dashboard.
  if(window.FieldOpsHR&&FieldOpsHR.canOpen(u)&&!allowed.includes('payroll'))allowed.push('payroll');
  allowed=allowed.filter(p=>p!=='hrvalidate'&&(p!=='payroll'||(window.FieldOpsHR&&FieldOpsHR.canOpen(u))));
  if(allowed.includes('dispatch') && !allowed.includes('timeline')) allowed.push('timeline');
  // Access Control: Superadmin sees the full panel; dispatchers see a limited view (reset technician PW only).
  $$('.nav-item').forEach(n=>{ if(n.id==='napViewNav') return; const pg=n.dataset.page; if(pg==='access'){ n.style.display=(u.is_super||hasDispatchAccess(u)||allowed.includes('techreset'))?'':'none'; } else if(pg==='subcon'){ n.style.display=u.is_super?'':'none'; } else if(pg==='fieldsales'){ n.style.display=u.is_super?'':'none'; } else if(pg==='hr'){ n.style.display=(u.is_super||allowed.includes('attendance')||allowed.includes('payroll'))?'':'none'; } else if(pg==='slrtickets'){ n.style.display=(u.is_super||allowed.includes('slrtickets')||allowed.includes('timeline'))?'':'none'; } else { n.style.display=allowed.includes(pg)?'':'none'; } });
  // Nav groups: itago ang header + wrapper kapag WALANG kahit isang kita na sub-tab
  // (hal. dispatcher na walang QA access, o subcon console na walang Field Ops Access).
  $$('.nav-group').forEach(g=>{ const any=[...g.querySelectorAll('.nav-item')].some(n=>n.style.display!=='none');
    g.style.display=any?'':'none';
    const h=document.querySelector(`.nav-group-head[data-grp="${g.dataset.grpbody}"]`); if(h) h.style.display=any?'':'none'; });
  napViewNav();   // NAP VIEW link (GC check completes after loadOrgMap, which calls it again)
  navGrpBadges();
  $$('[data-action="new-order"]').forEach(b=>b.style.display=(u.is_super||allowed.includes('workorders'))?'':'none');
  const _tanb=$('#teamAnalyzeBtn'); if(_tanb) _tanb.style.display=u.is_super?'':'none';   // 📊 superadmin only
  const _sfub=$('#slrSfUploadBtn'); if(_sfub) _sfub.style.display=(u.is_super||dashCanEdit('slrtickets'))?'':'none';   // ⬆ super + SLR editors
  const _sanb=$('#slrAnalyzeBtn'); if(_sanb) _sanb.style.display=u.is_super?'':'none';   // 📊 superadmin only
  const _trb=$('#teamReportsBtn'); if(_trb) _trb.style.display=u.is_super?'':'none';   // 📑 GC SLI reports — superadmin only (Load History has subscriber details)
  // Hide the Overview expenses widgets from users without Expenses access (e.g. subcontractor console).
  const canExp=(u.is_super||allowed.includes('expenses'));
  $$('[data-go="expenses"], .expense-panel').forEach(el=>{ if(el) el.style.display=canExp?'':'none'; });
  const nameEl=$('.user-card strong'); if(nameEl) nameEl.textContent=u.display_name||u.username;
  const rl=$('#roleLabel'); if(rl) rl.textContent=u.is_super?'Superadmin':(u.role_label||'Dashboard user');
  const av=$('.user-card .avatar'); if(av) av.textContent=(u.display_name||u.username).split(/\s+/).map(s=>s[0]).slice(0,2).join('').toUpperCase();
  const clr=$('#clearLoadsBtn'); if(clr) clr.style.display = hasDispatchAccess(u) ? 'inline-flex' : 'none';
  let first=(allowed.filter(p=>p!=='photofix'&&p!=='techreset'&&p!=='napboard')[0]||(allowed.includes('techreset')?'access':'overview')); if(first==='dispatch')first='timeline';   // photofix/techreset/napboard are entries, not pages; techreset-only users land on the Access (reset) view
  switchPage(first);
  renderAnnounceBar();
  startHealthWidget();
  startSlrTicker();   // 🎫 dispatcher notification: SLR ticket badge + toast poll
}
// Any dispatcher (dispatch access OR superadmin): wipe ALL loads/job orders from the board.
async function deleteAllLoads(){
  const u=window.dashUser;
  if(!hasDispatchAccess(u)){ showToast('No access to clear loads'); return; }
  if(!confirm('⚠️ This will clear ALL active loads/job orders from the dispatch board.\n\nThey are SOFT-deleted — hidden from everyone, but kept in the records and still viewable by the Superadmin (Billing Validation → 🗑 Deleted). Continue?')) return;
  const t=(prompt('To confirm, type: DELETE ALL')||'').trim();
  if(t!=='DELETE ALL'){ showToast('Cancelled — the confirmation did not match.'); return; }
  if(!await confirmActorPassword()) return;   // extra safety vs. accidental clears
  showToast('Clearing all loads…');
  try{
    const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Console';
    const H={apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'};
    // Soft-delete the active loads only. Photos + docs are kept (the rows remain, so nothing orphans).
    const r=await fetch(`${SUPA_URL}/rest/v1/jobs?deleted_at=is.null`,{method:'PATCH',headers:H,body:JSON.stringify({deleted_at:new Date().toISOString(), deleted_by:who})});
    if(!r.ok){ throw new Error('HTTP '+r.status+' '+(await r.text()).slice(0,120)); }
    jobs=[];
    renderJobs(); renderOverview(); showToast('✓ All loads cleared (kept for Superadmin).');
  }catch(e){ showToast('Clear failed: '+e.message); }
}
function dashLogout(){ resetHR(); if(dashAuth) dashAuth.auth.signOut().catch(()=>{}); window.dashUser=null; try{ napViewNav(); }catch(e){} closePopovers&&closePopovers(); showDashGate('#dashGate'); }
// Access Control page (superadmin)
let accessUsers=[];
// Dispatchers (non-super with dispatch access) get a limited Access Control: reset technician PW only.
// 'techreset' grant (owner 2026-10-14): hiwalay na Access Control entry — "FieldOps PW
// Reset". Ang may hawak (hal. AHBA_QASHEAD) ay nakakakita ng LIMITED Access view na
// nagre-reset ng password ng LAHAT ng FieldOps/mobile accounts (technicians table —
// tech/sales/security/QA inspector), HINDI KAILANMAN ng console users. Ang server
// (admin-reset Edge Function) ay matagal nang super-only ang dash-user reset, kaya
// kahit pilitin ang UI ay 403 ang console-reset ng hindi-super.
function hasTechResetGrant(u){ return !!(u && Array.isArray(u.allowed_pages) && u.allowed_pages.includes('techreset')); }
function accessIsDispatcherOnly(){ const u=window.dashUser; return !!(u && !u.is_super && (hasDispatchAccess(u)||hasTechResetGrant(u))); }

// ================= SUBCONTRACTORS · multi-tenant provisioning (superadmin) =================
// Subcon console users get all operational pages EXCEPT Validator (QA is GC-only) + Access/Subcon.
const SUBCON_CONSOLE_PAGES=['overview','validation','timeline','teams','workorders','attendance','completed','remittance','history','qafindings'];
// Editable pages for a subcontractor console user. Validator ('validation') + QA Validation ('completed')
// are VIEW-ONLY — subcon can see the status of their JOs, but only GC validates/approves/rejects.
const SUBCON_CONSOLE_EDIT=SUBCON_CONSOLE_PAGES.filter(p=>p!=='completed'&&p!=='validation'&&p!=='qafindings');
let subOrgs=[], subSelId=null, subSelCode='', subSelName='';
async function scFetch(path){ try{ const r=await fetch(`${SUPA_URL}/rest/v1/${path}`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); return r.ok?await r.json():[]; }catch(e){ return []; } }
function scWrite(path,method,body){ return fetch(`${SUPA_URL}/rest/v1/${path}`,{method,headers:DH(),body:body?JSON.stringify(body):undefined}); }

async function renderSubcon(){
  const body=$('#scOrgBody'); if(!body) return;
  if(!(window.dashUser&&window.dashUser.is_super)){ body.innerHTML='<tr><td colspan="6" class="empty-row">Superadmin only.</td></tr>'; return; }
  const [orgs,dash,techs]=await Promise.all([
    scFetch('orgs?select=*&order=code.asc'),
    scFetch('dashboard_users?select=username,org_id'),
    scFetch('technicians?select=username,org_id')
  ]);
  subOrgs=orgs;
  const cnt=(arr,id)=>arr.filter(x=>x.org_id===id).length;
  body.innerHTML=orgs.map(o=>{
    const isGC=o.code==='AHBA';
    const status=o.active?'<span class="status en-route">● Active</span>':'<span class="status offline">Suspended</span>';
    const acts=isGC?'<span style="color:#8a9894">Your org</span>'
      :`<button class="assign-btn" data-scmanage="${o.id}">Manage</button> <button class="assign-btn" data-sctoggle="${o.id}">${o.active?'Suspend':'Activate'}</button>`;
    return `<tr data-scrow="${o.id}"${isGC?'':' style="cursor:pointer"'}><td><strong>${esc(o.code)}</strong></td><td>${esc(o.name)}${isGC?' <span style="color:#11825f">(GC)</span>':''}</td><td>${status}</td><td>${cnt(dash,o.id)}</td><td>${cnt(techs,o.id)}</td><td><div class="row-actions">${acts}</div></td></tr>`;
  }).join('')||'<tr><td colspan="6" class="empty-row">No subcontractors yet. Add one above.</td></tr>';
  $$('#scOrgBody [data-scmanage]').forEach(b=>b.onclick=e=>{e.stopPropagation();selectSubOrg(b.dataset.scmanage);});
  $$('#scOrgBody [data-sctoggle]').forEach(b=>b.onclick=e=>{e.stopPropagation();toggleOrgActive(b.dataset.sctoggle);});
  $$('#scOrgBody [data-scrow]').forEach(r=>r.onclick=()=>{ const o=subOrgs.find(x=>x.id===r.dataset.scrow); if(o&&o.code!=='AHBA') selectSubOrg(r.dataset.scrow); });
  injectIcons();
  if(subSelId && subOrgs.some(o=>o.id===subSelId)) renderSubAccounts();
}

async function createOrg(){
  const code=($('#scCode').value||'').trim().toUpperCase(), name=($('#scName').value||'').trim();
  if(!/^[A-Z0-9_-]{2,16}$/.test(code)){ showToast('Code: 2–16 chars, letters/numbers/_- only'); return; }
  if(!name){ showToast('Enter a name'); return; }
  if(code==='AHBA'){ showToast('AHBA is reserved for your GC org'); return; }
  const btn=$('#scAddOrg'); btn.disabled=true; btn.textContent='Adding…';
  try{
    const r=await scWrite('orgs','POST',{code,name});
    if(!r.ok){ let d=''; try{d=(await r.text()).slice(0,140);}catch(e){} throw new Error(String(d).includes('duplicate')?'code already exists':(d||('HTTP '+r.status))); }
    $('#scCode').value=''; $('#scName').value='';
    showToast(`Subcontractor ${code} added`);
    renderSubcon();
  }catch(e){ showToast('Add failed: '+e.message); }
  finally{ btn.disabled=false; btn.textContent='Add subcontractor'; }
}

async function toggleOrgActive(id){
  const o=subOrgs.find(x=>x.id===id); if(!o) return;
  if(!confirm(`${o.active?'Suspend':'Activate'} ${o.code}?`)) return;
  try{ const r=await scWrite(`orgs?id=eq.${id}`,'PATCH',{active:!o.active}); if(!r.ok) throw new Error('HTTP '+r.status); renderSubcon(); }
  catch(e){ showToast('Update failed: '+e.message); }
}

function selectSubOrg(id){
  const o=subOrgs.find(x=>x.id===id); if(!o) return;
  subSelId=id; subSelCode=o.code; subSelName=o.name;
  $('#scSelName').textContent=`${o.code} · ${o.name}`;
  $('#scManage').style.display='';
  renderSubAccounts();
  $('#scManage').scrollIntoView({behavior:'smooth',block:'start'});
}

async function renderSubAccounts(){
  if(!subSelId) return;
  const [dash,techs,was]=await Promise.all([
    scFetch(`dashboard_users?select=*&org_id=eq.${subSelId}&order=username.asc`),
    scFetch(`technicians?select=*&org_id=eq.${subSelId}&order=username.asc`),
    scFetch(`work_accounts?select=*&org_id=eq.${subSelId}&order=name.asc`)
  ]);
  const roleLbl={technician:'Technician',sales_agent:'Sales agent',security:'Security',qa_inspector:'QA inspector'};
  const rows=[
    ...dash.map(u=>({u:u.username,type:'Console',role:(u.is_super?'Superadmin':(u.role_label||'Console user')),status:u.must_change?'Needs PW setup':'Active',target:'dash'})),
    ...techs.map(t=>({u:t.username,type:'Mobile',role:(roleLbl[t.role]||t.role||'Technician')+(t.area?(' · '+t.area):''),status:t.must_change?'Needs PW setup':'Active',target:'tech'}))
  ];
  const ab=$('#scAcctBody');
  ab.innerHTML=rows.length?rows.map(r=>`<tr><td><strong>${esc(r.u)}</strong></td><td>${r.type}</td><td>${esc(r.role)}</td><td>${esc(r.status)}</td><td><div class="row-actions"><button class="assign-btn" data-screset="${esc(r.u)}" data-sctarget="${r.target}">Reset PW</button><button class="assign-btn" data-scdel="${esc(r.u)}" data-sctarget="${r.target}">Remove</button></div></td></tr>`).join(''):'<tr><td colspan="5" class="empty-row">No accounts yet.</td></tr>';
  $$('#scAcctBody [data-screset]').forEach(b=>b.onclick=()=>scResetAccount(b.dataset.screset,b.dataset.sctarget));
  $$('#scAcctBody [data-scdel]').forEach(b=>b.onclick=()=>scDeleteAccount(b.dataset.scdel,b.dataset.sctarget));
  const wb=$('#scWaBody');
  wb.innerHTML=was.length?was.map(w=>{
    const on=!!w.shared;
    const shareBtn=`<button class="assign-btn" data-scwashare="${w.id}" data-scwaval="${on?'0':'1'}" style="${on?'background:#e7f7ef;border-color:#c4ecd9;color:#11825f':''}">${on?'✓ Shared':'Make shared'}</button>`;
    return `<tr><td><strong>${esc(w.name)}</strong></td><td>${w.active?'Active':'Off'}</td><td>${on?'<span style="color:#11825f;font-weight:700">Multi-device</span>':'<span style="color:#8a9894">Exclusive</span>'}</td><td><div class="row-actions">${shareBtn}<button class="assign-btn" data-scwadel="${w.id}">Remove</button></div></td></tr>`;
  }).join(''):'<tr><td colspan="4" class="empty-row">No work accounts yet.</td></tr>';
  $$('#scWaBody [data-scwadel]').forEach(b=>b.onclick=()=>removeWorkAccount(b.dataset.scwadel));
  $$('#scWaBody [data-scwashare]').forEach(b=>b.onclick=()=>toggleWorkAccountShared(b.dataset.scwashare, b.dataset.scwaval==='1'));
}
// Toggle whether a work account can be used by multiple devices at once (shared) or stays exclusive.
async function toggleWorkAccountShared(id, val){
  try{ const r=await scWrite(`work_accounts?id=eq.${id}`,'PATCH',{shared:val}); if(!r.ok) throw new Error('HTTP '+r.status);
    showToast(val?'Work account is now shared (multi-device)':'Work account set to exclusive'); renderSubAccounts();
  }catch(e){ showToast('Could not update sharing'); }
}

async function scCreateConsole(){
  if(!subSelId){ showToast('Select a subcontractor first'); return; }
  const u=($('#scCuUser').value||'').trim().toUpperCase(), nm=($('#scCuName').value||'').trim(), pw=($('#scCuPass').value||'').trim();
  if(!u){ showToast('Enter a username'); return; }
  if(pw.length<8){ showToast('Temp password must be at least 8 characters'); return; }
  if(!await confirmActorPassword()) return;
  const btn=$('#scCuCreate'); btn.disabled=true; btn.textContent='Creating…';
  try{
    await callAdminFn({action:'create',target:'dash',username:u,new_password:pw,display_name:nm||u,role_label:'Subcontractor console',is_super:false,allowed_pages:SUBCON_CONSOLE_PAGES,edit_pages:SUBCON_CONSOLE_EDIT,org_id:subSelId});
    ['#scCuUser','#scCuName','#scCuPass'].forEach(id=>{const e=$(id);if(e)e.value='';});
    showToast(`${u} created for ${subSelCode}. Temp password must be changed on first login.`);
    renderSubAccounts(); renderSubcon();
  }catch(e){ showToast('Create failed: '+e.message); }
  finally{ btn.disabled=false; btn.textContent='Create console user'; }
}

async function scCreateMobile(){
  if(!subSelId){ showToast('Select a subcontractor first'); return; }
  const u=($('#scCfUser').value||'').trim().toUpperCase(), role=$('#scCfRole').value, area=($('#scCfArea').value||'').trim(), pw=($('#scCfPass').value||'').trim();
  if(!u){ showToast('Enter a username'); return; }
  if(pw.length<8){ showToast('Temp password must be at least 8 characters'); return; }
  if(!await confirmActorPassword()) return;
  const btn=$('#scCfCreate'); btn.disabled=true; btn.textContent='Creating…';
  try{
    await callAdminFn({action:'create',target:'tech',username:u,new_password:pw,role,area,org_id:subSelId});
    ['#scCfUser','#scCfArea','#scCfPass'].forEach(id=>{const e=$(id);if(e)e.value='';});
    showToast(`${u} (${role}) created for ${subSelCode}.`);
    renderSubAccounts(); renderSubcon();
  }catch(e){ showToast('Create failed: '+e.message); }
  finally{ btn.disabled=false; btn.textContent='Create mobile account'; }
}

async function scResetAccount(username,target){
  const np=prompt(`New temp password for ${username} (min 8):`,''); if(np===null) return;
  if(String(np).length<8){ showToast('Min 8 characters'); return; }
  if(!await confirmActorPassword()) return;
  try{ await callAdminFn({action:'reset',target,username,new_password:np}); showToast(`${username} password reset`); }
  catch(e){ showToast('Reset failed: '+e.message); }
}

async function scDeleteAccount(username,target){
  if(!confirm(`Remove account ${username}? This deletes their login.`)) return;
  if(!await confirmActorPassword()) return;
  try{ await callAdminFn({action:'delete',target,username}); showToast(`${username} removed`); renderSubAccounts(); renderSubcon(); }
  catch(e){ showToast('Remove failed: '+e.message); }
}

async function addWorkAccount(){
  if(!subSelId){ showToast('Select a subcontractor first'); return; }
  const name=($('#scWaName').value||'').trim().toLowerCase();
  if(!name){ showToast('Enter a work account name'); return; }
  try{
    const r=await scWrite('work_accounts','POST',{org_id:subSelId,name});
    if(!r.ok){ let d=''; try{d=(await r.text()).slice(0,120);}catch(e){} throw new Error(String(d).includes('duplicate')?'already exists':(d||('HTTP '+r.status))); }
    $('#scWaName').value=''; renderSubAccounts();
  }catch(e){ showToast('Add failed: '+e.message); }
}

async function removeWorkAccount(id){
  if(!confirm('Remove this work account?')) return;
  try{ const r=await scWrite(`work_accounts?id=eq.${id}`,'DELETE'); if(!r.ok) throw new Error('HTTP '+r.status); renderSubAccounts(); }
  catch(e){ showToast('Remove failed: '+e.message); }
}
function applyAccessScope(){
  const lim=accessIsDispatcherOnly();
  ['acCreateDash','acCreateField','acDashUsers'].forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display=lim?'none':''; });
  const isSuper=!!(window.dashUser&&window.dashUser.is_super);
  const al=document.getElementById('acAuditLog'); if(al) al.style.display=isSuper?'':'none';   // reset history: superadmin only
  const sub=document.querySelector('#accessPage .page-toolbar p');
  if(sub) sub.textContent=lim?'Reset FieldOps (mobile) account passwords only. Other account-management functions are available to Superadmin.':'Create users, assign roles/access, and reset passwords. Only Superadmin can access this.';
}
async function renderAccess(){
  applyAccessScope();
  // Dispatcher view: skip the dashboard-user matrix; show technicians (reset PW only).
  if(accessIsDispatcherOnly()){ renderAccounts(); return; }
  const wrap=$('#accessWrap'); if(!wrap)return;
  wrap.innerHTML='Loading…';
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/dashboard_users?select=*&order=is_super.desc,username.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); accessUsers=r.ok?await r.json():[]; }catch(e){accessUsers=[];}
  const head=`<tr><th>User</th><th>Role</th>${PAGE_KEYS.map(p=>`<th class="perm">${p[1]}</th>`).join('')}<th>Actions</th></tr>`;
  const rows=accessUsers.map(u=>{
    if(u.is_super) return `<tr><td><strong>${u.display_name||u.username}</strong><span>${u.username}</span></td><td>Superadmin</td><td colspan="${PAGE_KEYS.length}" style="text-align:center;color:#11825f">Full access (all sections)</td><td><div class="row-actions"><button class="assign-btn" data-renamedash="${u.username}">Rename</button><button class="assign-btn" data-resetdash="${u.username}">Reset PW</button></div></td></tr>`;
    const allowed=Array.isArray(u.allowed_pages)?u.allowed_pages:[];
    const editp=Array.isArray(u.edit_pages)?u.edit_pages:[];
    const cells=PAGE_KEYS.map(p=>{const k=p[0];const lvl=editp.includes(k)?'edit':(allowed.includes(k)?'view':'');
      return `<td class="perm"><select class="perm-sel" data-u="${u.username}" data-pg="${k}"><option value=""${lvl===''?' selected':''}>—</option><option value="view"${lvl==='view'?' selected':''}>View</option><option value="edit"${lvl==='edit'?' selected':''}>Edit</option></select></td>`;}).join('');
    const canDel = (window.dashUser&&window.dashUser.is_super) && u.username!==(window.dashUser&&window.dashUser.username);
    const delBtn = canDel ? `<button class="assign-btn" style="color:#c2503a;border-color:#f0c3ba" data-deldash="${u.username}">Delete</button>` : '';
    // Cross-org dashboard toggle — GC (AHBA) accounts only. Grants superadmin-like SEE+EDIT of ALL orgs' loads on the Dashboard.
    const isGc = !!(gcOrgId && u.org_id && u.org_id===gcOrgId);
    const xoOn = !!u.gc_all_loads;
    const xoBtn = isGc ? `<button class="assign-btn" data-xorg="${u.username}" data-xon="${xoOn?1:0}" title="Cross-org Dashboard: see & edit every subcontractor's loads" style="${xoOn?'color:#11825f;border-color:#9fd9c4;font-weight:700':''}">🌐 Cross-org: ${xoOn?'ON':'OFF'}</button>` : '';
    return `<tr><td><strong>${u.display_name||u.username}</strong><span>${u.username}</span></td><td>${u.role_label||''}</td>${cells}<td><div class="row-actions"><button class="assign-btn" data-saveaccess="${u.username}">Save</button>${xoBtn}<button class="assign-btn" data-renamedash="${u.username}">Rename</button><button class="assign-btn" data-resetdash="${u.username}">Reset PW</button>${delBtn}</div></td></tr>`;
  }).join('');
  wrap.innerHTML=`<table><thead>${head}</thead><tbody>${rows}</tbody></table>`;
  $$('#accessWrap [data-saveaccess]').forEach(b=>b.onclick=()=>saveAccess(b.dataset.saveaccess));
  $$('#accessWrap [data-resetdash]').forEach(b=>b.onclick=()=>resetDashUser(b.dataset.resetdash));
  $$('#accessWrap [data-renamedash]').forEach(b=>b.onclick=()=>renameDashUser(b.dataset.renamedash));
  $$('#accessWrap [data-deldash]').forEach(b=>b.onclick=()=>deleteDashUser(b.dataset.deldash));
  $$('#accessWrap [data-xorg]').forEach(b=>b.onclick=()=>toggleCrossOrg(b.dataset.xorg, b.dataset.xon!=='1'));
  renderAccounts();   // field/mobile accounts list now lives inside Access Control
  renderGcWorkAccounts();   // GC's own work-account pool manager (superadmin only)
  renderWaLocks();   // 🔒 auto-assigned work account per user (superadmin only, owner 2026-11-20)
  renderSecReqCard();   // Secondary-contact requirement per contractor (superadmin only)
  if(window.dashUser&&window.dashUser.is_super){ const ar=$('#auditRefresh'); if(ar) ar.onclick=renderAuditLog; renderAuditLog(); }
}
// Secondary contact requirement card — superadmin picks WHICH contractors must
// supply a Secondary contact no. at encode time. AHBA (GC) is shown locked:
// always required, hindi configurable (server-side din itong tinatanggihan).
async function renderSecReqCard(){
  const card=$('#acSecReq'), body=$('#secReqBody'); if(!card||!body) return;
  const isSuper=!!(window.dashUser&&window.dashUser.is_super);
  card.style.display=isSuper?'':'none';
  if(!isSuper) return;
  body.innerHTML='Loading…';
  let flagged=null;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/rpc/get_secondary_contact_orgs`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:'{}'});
    if(r.ok) flagged=new Set(await r.json());
  }catch(e){}
  if(flagged===null){
    body.innerHTML='<span style="color:#c2503a;font-size:11px">⚠ Backend not ready — run <b>supabase-secondary-contact.sql</b> in the SQL editor first. (GC encodes already require the secondary contact regardless.)</span>';
    return;
  }
  const ids=orgActiveIds();   // retired subcons wala na sa secondary-contact card (owner 2026-11-20)
  const subs=ids.filter(id=>id!==gcOrgId).sort((a,b)=>String(orgById[a].name||'').localeCompare(String(orgById[b].name||'')));
  const esc=s=>String(s||'').replace(/</g,'&lt;');
  const rows=[];
  if(gcOrgId&&orgById[gcOrgId]) rows.push(`<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #eef2f0"><b style="font-size:12px;min-width:220px">${esc(orgById[gcOrgId].name||'AHBA')} <span style="color:#8a9894;font-weight:400">(GC)</span></b><span style="font-size:11px;color:#11825f;font-weight:700">✓ Always required</span></div>`);
  subs.forEach(id=>{
    const on=flagged.has(id);
    rows.push(`<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #eef2f0"><b style="font-size:12px;min-width:220px">${esc(orgById[id].name||orgById[id].code)}</b><button class="assign-btn" data-secreq="${id}" data-secon="${on?1:0}" style="${on?'color:#11825f;border-color:#9fd9c4;font-weight:700':''}">${on?'Required: ON':'Required: OFF'}</button></div>`);
  });
  body.innerHTML=rows.join('')||'<span style="color:#8a9894;font-size:11px">No organizations loaded.</span>';
  $$('#secReqBody [data-secreq]').forEach(b=>b.onclick=async()=>{
    const on=b.dataset.secon!=='1';
    try{
      const r=await fetch(`${SUPA_URL}/rest/v1/rpc/set_secondary_contact_requirement`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:JSON.stringify({p_org:b.dataset.secreq,p_on:on})});
      if(!r.ok){ let m='HTTP '+r.status; try{ const j=await r.json(); m=j.message||j.error||m; }catch(_){ } throw new Error(m); }
      let msg=''; try{ msg=await r.json(); }catch(_){ }
      showToast(typeof msg==='string'&&msg?msg:(on?'Requirement enabled':'Requirement disabled'));
    }catch(e){ showToast('Failed: '+(e.message||e)); }
    renderSecReqCard();
  });
}
// Grant/revoke SUPERADMIN-like cross-org Dashboard access for a GC dispatcher account.
// Backed by the superadmin-guarded set_gc_all_loads() RPC (refuses non-GC accounts — no leak).
async function toggleCrossOrg(username, on){
  if(!(window.dashUser&&window.dashUser.is_super)){ showToast('Superadmin only'); return; }
  if(on && !confirm(`Give "${username}" SUPERADMIN-like access on the Dashboard?\n\nThey will be able to SEE and EDIT every subcontractor's loads (and teams) on the Dashboard.\nOnly do this for a GC dispatcher you trust.`)) return;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/rpc/set_gc_all_loads`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:JSON.stringify({p_username:username,p_on:on})});
    if(!r.ok){ let m='HTTP '+r.status; try{ const j=await r.json(); m=j.message||j.error||m; }catch(_){}
      throw new Error(m); }
    let msg=''; try{ msg=await r.json(); }catch(_){}
    showToast(typeof msg==='string'&&msg?msg:(on?'Cross-org enabled':'Cross-org disabled'));
    renderAccess();
  }catch(e){ showToast('Failed: '+(e.message||e)); }
}
// ---- Work-account manager (Access Control tab) — ALL orgs; superadmin assigns each account to GC or a subcon. ----
async function renderGcWorkAccounts(){
  const panel=$('#acGcWa'), body=$('#gcWaBody');
  if(!panel||!body) return;
  const isSuper=!!(window.dashUser&&window.dashUser.is_super);
  panel.style.display=isSuper?'':'none';
  if(!isSuper) return;
  if(!gcOrgId || !Object.keys(orgById).length){ body.innerHTML='<tr><td colspan="5" class="empty-row">Loading organizations…</td></tr>'; return; }
  // Superadmin (platform admin) sees every org's work accounts — assign each to GC or a specific subcon.
  const was=await scFetch(`work_accounts?select=*&order=name.asc`);
  // Org dropdown options: GC first, then subcons A→Z.
  const oids=orgActiveIds().sort((a,b)=> a===gcOrgId?-1 : b===gcOrgId?1 : String(orgById[a].name||orgById[a].code||'').localeCompare(String(orgById[b].name||orgById[b].code||'')));   // retired subcons hindi na mapagpipilian (owner 2026-11-20)
  const orgLabel=oid=>{ const o=orgById[oid]||{}; return oid===gcOrgId?'AHBA (GC)':(o.name||o.code||oid); };
  body.innerHTML=was.length?was.map(w=>{
    const active=w.active!==false, shared=!!w.shared;
    // Kung naka-assign sa RETIRED org ang account, ipakita pa rin ito sa dropdown (may label) para hindi mawala ang current value
    const _wOids=oids.includes(String(w.org_id))||!orgById[w.org_id]?oids:[String(w.org_id)].concat(oids);
    const orgOpts=_wOids.map(oid=>`<option value="${oid}" ${String(w.org_id)===String(oid)?'selected':''}>${esc(orgLabel(oid))}${orgById[oid]&&orgById[oid].active===false?' (retired)':''}</option>`).join('');
    const orgSel=`<select class="perm-sel" data-gcwaorg="${w.id}" style="padding:5px 8px;max-width:180px">${orgOpts}</select>`;
    const actBtn=`<button class="assign-btn" data-gcwaact="${w.id}" data-gcwaval="${active?'0':'1'}" style="${active?'background:#e7f7ef;border-color:#c4ecd9;color:#11825f':'color:#a4690f;border-color:#f0d9a8'}">${active?'Active':'Off'}</button>`;
    const shareBtn=`<button class="assign-btn" data-gcwashare="${w.id}" data-gcwaval="${shared?'0':'1'}" style="${shared?'background:#e7f7ef;border-color:#c4ecd9;color:#11825f':''}">${shared?'✓ Shared':'Make shared'}</button>`;
    const shareTag=shared?' <span style="color:#11825f;font-weight:700;font-size:10px">Multi-device</span>':'';
    return `<tr><td><strong>${esc(w.name)}</strong></td><td>${orgSel}</td><td>${actBtn}</td><td>${shareBtn}${shareTag}</td><td><div class="row-actions"><button class="assign-btn" data-gcwaren="${w.id}" data-gcwaname="${esc(w.name)}">Rename</button><button class="assign-btn" style="color:#c2503a;border-color:#f0c3ba" data-gcwadel="${w.id}">Remove</button></div></td></tr>`;
  }).join(''):'<tr><td colspan="5" class="empty-row">No work accounts yet. Add one below.</td></tr>';
  $$('#gcWaBody [data-gcwaorg]').forEach(s=>s.onchange=()=>gcSetWorkAccount(s.dataset.gcwaorg,{org_id:s.value}));
  $$('#gcWaBody [data-gcwaact]').forEach(b=>b.onclick=()=>gcSetWorkAccount(b.dataset.gcwaact,{active:b.dataset.gcwaval==='1'}));
  $$('#gcWaBody [data-gcwashare]').forEach(b=>b.onclick=()=>gcSetWorkAccount(b.dataset.gcwashare,{shared:b.dataset.gcwaval==='1'}));
  $$('#gcWaBody [data-gcwaren]').forEach(b=>b.onclick=()=>gcRenameWorkAccount(b.dataset.gcwaren,b.dataset.gcwaname));
  $$('#gcWaBody [data-gcwadel]').forEach(b=>b.onclick=()=>gcRemoveWorkAccount(b.dataset.gcwadel));
}
// 🔒 AUTO-ASSIGNED WORK ACCOUNT PER USER (owner 2026-11-20) — superadmin only.
// Isang row bawat field user sa public.work_account_locks: sa bawat log-in,
// awtomatikong napipili ang account sa Start-shift; Locked = hindi mapapalitan.
// Writes ay dumadaan sa set_work_account_lock RPC (superadmin-gated sa server).
async function renderWaLocks(){
  const panel=$('#acWaLock'), body=$('#waLockBody');
  if(!panel||!body) return;
  const isSuper=!!(window.dashUser&&window.dashUser.is_super);
  panel.style.display=isSuper?'':'none';
  if(!isSuper) return;
  let locks=null;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/work_account_locks?select=*&order=username.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    if(r.ok) locks=await r.json();
  }catch(e){}
  const [accts,techs]=await Promise.all([
    scFetch('work_accounts?select=name,active&order=name.asc'),
    scFetch('technicians?select=username,role,org_id&order=username.asc')
  ]);
  // Retired orgs' users ay wala na sa picker (owner 2026-11-20) — history untouched
  const users=(techs||[]).filter(t=>t.username&&String(t.role||'technician')!=='sales_agent'&&!(t.org_id&&orgById[t.org_id]&&orgById[t.org_id].active===false)).map(t=>t.username);
  const us=$('#waLockUser'); if(us) us.innerHTML='<option value="">— Select user —</option>'+users.map(u=>`<option>${esc(u)}</option>`).join('');
  const act=(accts||[]).filter(a=>a.active!==false&&a.name).map(a=>a.name);
  const as=$('#waLockAcct'); if(as) as.innerHTML='<option value="">— Select work account —</option>'+act.map(a=>`<option>${esc(a)}</option>`).join('');
  if(locks===null){
    body.innerHTML='<tr><td colspan="5" class="empty-row">⚠ Backend not ready — run <b>supabase-work-account-locks.sql</b> in the Supabase SQL Editor to enable auto-assignment.</td></tr>';
  } else {
    body.innerHTML=locks.length?locks.map(l=>`<tr>
      <td><strong>${esc(l.username)}</strong></td>
      <td>${esc(l.account)}</td>
      <td>${l.locked?'<span class="status completed">🔒 Locked</span>':'<span class="status pending">Default only</span>'}</td>
      <td style="font-size:10px;color:#8a9894">${esc(l.updated_by||'—')}${l.updated_at?(' · '+fmtWhen(l.updated_at)):''}</td>
      <td><div class="row-actions"><button class="assign-btn" data-walockt="${esc(l.username)}" data-walocka="${esc(l.account)}" data-walockv="${l.locked?'0':'1'}">${l.locked?'Unlock':'Lock'}</button><button class="assign-btn" style="color:#c2503a;border-color:#f0c3ba" data-walockdel="${esc(l.username)}">Remove</button></div></td>
    </tr>`).join(''):'<tr><td colspan="5" class="empty-row">No assignments yet — pick a user and a work account above.</td></tr>';
  }
  $$('#waLockBody [data-walockt]').forEach(b=>b.onclick=()=>waLockSet(b.dataset.walockt,b.dataset.walocka,b.dataset.walockv==='1'));
  $$('#waLockBody [data-walockdel]').forEach(b=>b.onclick=()=>{ if(confirm('Remove the auto-assignment for '+b.dataset.walockdel+'?\n\nBabalik sila sa libreng pagpili ng work account sa log-in.')) waLockSet(b.dataset.walockdel,'',true); });
  const sv=$('#waLockSave');
  if(sv&&!sv._wired){ sv._wired=true; sv.onclick=()=>{
    const u=(($('#waLockUser')||{}).value)||'', a=(($('#waLockAcct')||{}).value)||'', lk=!!(($('#waLockLocked')||{}).checked);
    if(!u||!a){ showToast('Piliin muna ang field user at work account'); return; }
    waLockSet(u,a,lk);
  }; }
}
async function waLockSet(username,account,locked){
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/rpc/set_work_account_lock`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json'},body:JSON.stringify({p_username:username,p_account:account,p_locked:locked})});
    const d=await r.json().catch(()=>null);
    if(!r.ok) throw new Error((d&&(d.message||d.hint))||('HTTP '+r.status));
    showToast(typeof d==='string'?d:'Saved');
    renderWaLocks();
  }catch(e){ showToast('❌ '+(e.message||e)); }
}
async function gcAddWorkAccount(){
  if(!(window.dashUser&&window.dashUser.is_super)){ showToast('Superadmin only'); return; }
  if(!gcOrgId){ showToast('Organization not loaded yet — try again in a moment'); return; }
  const el=$('#gcWaName'), name=((el&&el.value)||'').trim();
  if(!name){ showToast('Enter a work account name'); return; }
  try{ const r=await scWrite('work_accounts','POST',{org_id:gcOrgId,name,active:true,shared:false}); if(!r.ok) throw new Error('HTTP '+r.status);
    if(el) el.value=''; showToast('Work account added'); renderGcWorkAccounts();
  }catch(e){ showToast('Could not add work account'); }
}
async function gcSetWorkAccount(id,patch){
  try{ const r=await scWrite(`work_accounts?id=eq.${id}`,'PATCH',patch); if(!r.ok) throw new Error('HTTP '+r.status);
    showToast('Work account updated'); renderGcWorkAccounts();
  }catch(e){ showToast('Update failed'); }
}
function gcRenameWorkAccount(id,cur){
  const name=((prompt('Rename work account:',cur||'')||'').trim());
  if(!name || name===cur) return;
  gcSetWorkAccount(id,{name});
}
async function gcRemoveWorkAccount(id){
  if(!confirm('Remove this work account from the GC pool?\n\nIt disappears from the mobile shift picker. Attendance history is KEPT (it stores the account name as text — nothing is lost).')) return;
  try{ const r=await scWrite(`work_accounts?id=eq.${id}`,'DELETE'); if(!r.ok) throw new Error('HTTP '+r.status); showToast('Work account removed'); renderGcWorkAccounts(); }
  catch(e){ showToast('Remove failed'); }
}
// Superadmin-only: account-action history (reset / create / rename / delete) from audit_log, for monitoring.
async function renderAuditLog(){
  const body=$('#auditBody'); if(!body)return;
  body.innerHTML=`<tr><td colspan="5" class="empty-cell">Loading…</td></tr>`;
  let rows=[];
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/audit_log?select=*&order=at.desc&limit=200`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); rows=r.ok?await r.json():[]; }catch(e){}
  const acct=rows.filter(x=>['technicians','dashboard_users'].includes(x.table_name));
  if(!acct.length){ body.innerHTML=`<tr><td colspan="5" class="empty-cell">No account actions logged yet.</td></tr>`; return; }
  const typeLabel=t=> t==='technicians'?'Mobile / Field':(t==='dashboard_users'?'Console':t);
  const actBadge=a=>{ const c=a==='delete'?'negative':(a==='reset'?'assigned':'completed'); return `<span class="status ${c}">${esc(String(a||'').toUpperCase())}</span>`; };
  body.innerHTML=acct.map(x=>`<tr><td>${fmtWhen(x.at)}</td><td><strong>${esc(x.actor||'—')}</strong></td><td>${actBadge(x.action)}</td><td>${esc(x.row_id||'—')}</td><td>${typeLabel(x.table_name)}</td></tr>`).join('');
}
async function saveAccess(username){
  const sels=$$(`#accessWrap select[data-u="${username}"]`);
  const pages=[], editPages=[];
  sels.forEach(s=>{ const v=s.value; if(v==='view'||v==='edit') pages.push(s.dataset.pg); if(v==='edit') editPages.push(s.dataset.pg); });
  try{
    // 4C F1 (owner 2026-10-07): ang access-control save ay dating "updated" kahit 4xx —
    // kumpirmadong OK muna ang server bago ang success toast (2B pattern).
    const r=await fetch(`${SUPA_URL}/rest/v1/dashboard_users?username=eq.${encodeURIComponent(username)}`,{method:'PATCH',headers:DH(),body:JSON.stringify({allowed_pages:pages,edit_pages:editPages,updated_at:new Date().toISOString()})});
    await reqOk(r,'Access change');
    showToast(`${username}: access updated (View/Edit saved)`);
  }catch(e){ showToast('❌ '+username+': access was NOT saved — '+e.message+' — nothing was changed; try again.'); }
}
// ---- Secure admin actions via the admin-reset Edge Function ----
// Re-confirm the acting user's OWN password before a sensitive action (replaces the shared admin secret).
async function confirmActorPassword(){
  const u=window.dashUser; if(!u||typeof dashAuth==='undefined'||!dashAuth){ showToast('Not signed in'); return false; }
  const p=prompt('Enter YOUR password to confirm this action:'); if(p===null) return false;
  if(!p){ showToast('Password required'); return false; }
  try{ const {error}=await dashAuth.auth.signInWithPassword({email:dashEmailFor(u.username),password:p}); if(error){ showToast('Wrong password — cancelled'); return false; } return true; }
  catch(e){ showToast('Could not verify password'); return false; }
}
async function callAdminFn(payload){
  const r=await fetch(`${SUPA_URL}/functions/v1/admin-reset`,{method:'POST',headers:{'Content-Type':'application/json',apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()},body:JSON.stringify(payload)});
  let out={}; try{out=await r.json()}catch(e){}
  if(!r.ok||out.error) throw new Error(out.error||('HTTP '+r.status));
  return out;
}
async function createDashUser(){
  const u=($('#cuUser').value||'').trim().toUpperCase(), nm=($('#cuName').value||'').trim(), rl=($('#cuRole').value||'').trim(), pw=($('#cuPass').value||'').trim(), sup=$('#cuSuper').checked;
  if(!u){ showToast('Enter a username'); return; }
  if(pw.length<8){ showToast('Temp password must be at least 8 characters'); return; }
  if(!await confirmActorPassword()) return;
  const btn=$('#cuCreate'); btn.disabled=true; btn.textContent='Creating…';
  try{
    await callAdminFn({action:'create',target:'dash',username:u,new_password:pw,display_name:nm||u,role_label:rl||'Dashboard user',is_super:sup,allowed_pages:sup?PAGE_KEYS.map(p=>p[0]):['overview']});
    showToast(`${u} created. They must change the temp password on first login.`);
    ['#cuUser','#cuName','#cuRole','#cuPass'].forEach(id=>{const e=$(id);if(e)e.value='';}); $('#cuSuper').checked=false;
    renderAccess();
  }catch(e){ showToast('Create failed: '+e.message); }
  btn.disabled=false; btn.textContent='Create user';
}
// Superadmin: create a MOBILE/field account (technician / sales agent / security)
async function createFieldUser(){
  const u=($('#cfUser').value||'').trim().toUpperCase(), role=($('#cfRole').value||'technician'), area=($('#cfArea').value||'').trim(), pw=($('#cfPass').value||'').trim();
  if(!u){ showToast('Enter a username'); return; }
  if(pw.length<8){ showToast('Temp password must be at least 8 characters'); return; }
  if(!await confirmActorPassword()) return;
  const btn=$('#cfCreate'); btn.disabled=true; btn.textContent='Creating…';
  try{
    await callAdminFn({action:'create',target:'tech',username:u,new_password:pw,role,area});
    showToast(`${u} (${role}) created. Login: ${u.toLowerCase()}@ahbafield.app — must change temp password on first login.`);
    ['#cfUser','#cfArea','#cfPass'].forEach(id=>{const e=$(id);if(e)e.value='';});
  }catch(e){ showToast('Create failed: '+e.message); }
  btn.disabled=false; btn.textContent='Create field account';
}
async function resetDashUser(username){
  const pw=(prompt(`New temporary password for ${username} (min 8 chars):`,'Ahba@2026')||'').trim();
  if(pw.length<8){ showToast('Password must be at least 8 characters'); return; }
  if(!await confirmActorPassword()) return;
  try{
    await callAdminFn({action:'reset',target:'dash',username,new_password:pw});
    showToast(`${username} password reset (by you). They must change it on next login.`);
  }catch(e){ showToast('Reset failed: '+e.message); }
}
async function renameDashUser(username){
  let nu=(prompt(`New username for ${username} (letters/numbers, no spaces):`,username)||'').trim().toUpperCase();
  if(!nu||nu===username) return;
  if(!/^[A-Z0-9._-]{3,}$/.test(nu)){ showToast('Username: 3+ chars, letters/numbers/._- only (no spaces).'); return; }
  if(!await confirmActorPassword()) return;
  try{
    await callAdminFn({action:'rename',target:'dash',username,new_username:nu});
    showToast(`${username} → ${nu}. New login email: ${nu.toLowerCase()}@ahbadash.app`);
    renderAccess();
  }catch(e){ showToast('Rename failed: '+e.message); }
}
async function changeMyDisplayName(){
  const u=window.dashUser; if(!u){ return; }
  const nm=(prompt('Your display name:', u.display_name||u.username)||'').trim();
  if(!nm||nm===u.display_name) return;
  try{
    await fetch(`${SUPA_URL}/rest/v1/dashboard_users?username=eq.${encodeURIComponent(u.username)}`,{method:'PATCH',headers:DH(),body:JSON.stringify({display_name:nm,updated_at:new Date().toISOString()})});
    u.display_name=nm;
    const nameEl=$('.user-card strong'); if(nameEl) nameEl.textContent=nm;
    const av=$('.user-card .avatar'); if(av) av.textContent=nm.split(/\s+/).map(s=>s[0]).slice(0,2).join('').toUpperCase();
    showToast('Display name updated');
  }catch(e){ showToast('Could not update display name'); }
}
// Self-service: a console user changes THEIR OWN username (no admin secret;
// authorized by their session token in the Edge Function).
async function changeMyUsername(){
  const u=window.dashUser; if(!u){ return; }
  let nu=(prompt('Your NEW username (3+ chars, letters/numbers/._- , no spaces):', u.username)||'').trim().toUpperCase();
  if(!nu||nu===u.username) return;
  if(!/^[A-Z0-9._-]{3,}$/.test(nu)){ showToast('Username: 3+ chars, letters/numbers/._- only (no spaces).'); return; }
  if(!confirm(`Change your username to "${nu}"?\nFrom now on you'll sign in with "${nu}". You'll be signed out to log in again.`)) return;
  try{
    await callAdminFn({action:'rename_self',target:'dash',new_username:nu});
    showToast(`Username changed to ${nu}. Please sign in again.`);
    setTimeout(()=>{ try{ dashAuth&&dashAuth.auth.signOut(); }catch(e){} location.reload(); }, 1600);
  }catch(e){ showToast('Change failed: '+e.message); }
}
// Superadmin: permanently delete a dashboard user (login + profile).
async function deleteDashUser(username){
  if(username===(window.dashUser&&window.dashUser.username)){ showToast('You cannot delete your own account.'); return; }
  if(!confirm(`Permanently DELETE user "${username}"?\nThis removes their login and dashboard access. This cannot be undone.`)) return;
  if(!await confirmActorPassword()) return;
  try{
    await callAdminFn({action:'delete',target:'dash',username});
    showToast(`${username} deleted.`);
    renderAccess();
  }catch(e){ showToast('Delete failed: '+e.message); }
}
// (Superadmin self-recovery removed — superadmin password is renewed in Supabase.)

// ---------- Messenger-style team chat widget + global notifications ----------
// cwCur: {kind:'team',code} for a broadcast team thread | {kind:'dm',a,b,team} for a private DM
let cwCur=null, cwUnread={}, cwChan=null;
function myCwCode(){ return 'C:'+((window.dashUser&&window.dashUser.username)||''); }
function codeDisplay(code){ if(!code) return ''; if(code.startsWith('T:')) return 'Team '+code.slice(2); if(code.startsWith('C:')) return code.slice(2); return code; }
function msgThreadKey(m){ return m.dm_a ? ('dm:'+m.dm_a+'|'+m.dm_b) : ('team:'+m.team); }
function curThreadKeyDash(){ if(!cwCur) return ''; return cwCur.kind==='dm' ? ('dm:'+cwCur.a+'|'+cwCur.b) : ('team:'+cwCur.code); }
function setDcInputEnabled(on){ const i=$('#dcInput'),s=$('#dcSend'),p=$('#dcPhotoBtn'); if(i){ i.disabled=!on; i.placeholder=on?'Type a message…':'Monitoring only — read-only'; } if(s) s.disabled=!on; if(p) p.disabled=!on; }
let cwPhotoFile=null;   // pending chat image (console)
function setCwPhoto(file){ cwPhotoFile=file||null; const n=$('#dcPhotoName'); if(n) n.textContent=cwPhotoFile?('📎 '+(cwPhotoFile.name||'photo')):''; }
function playBeepDash(){ try{ const C=window.AudioContext||window.webkitAudioContext; if(!C)return; const ctx=playBeepDash._c||(playBeepDash._c=new C()); if(ctx.state==='suspended')ctx.resume(); const o=ctx.createOscillator(),g=ctx.createGain(); o.type='sine'; o.frequency.setValueAtTime(880,ctx.currentTime); o.frequency.setValueAtTime(1170,ctx.currentTime+0.12); o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.0001,ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.3,ctx.currentTime+0.02); g.gain.exponentialRampToValueAtTime(0.0001,ctx.currentTime+0.35); o.start(); o.stop(ctx.currentTime+0.36);}catch(e){} }
// ---- Team-monitoring alert sounds (travel overdue / idle team) ----
function dashCtx(){ const C=window.AudioContext||window.webkitAudioContext; if(!C)return null; const ctx=dashCtx._c||(dashCtx._c=new C()); if(ctx.state==='suspended')ctx.resume(); return ctx; }
function dashTone(freq,start,dur,gain,type){ const ctx=dashCtx(); if(!ctx)return; const o=ctx.createOscillator(),g=ctx.createGain(); o.type=type||'sine'; o.frequency.value=freq; o.connect(g); g.connect(ctx.destination); const t=ctx.currentTime+start; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(gain||0.35,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.start(t); o.stop(t+dur+0.02); }
// Travel over 45 min: urgent repeating two-tone
function playAlertTravel(){ [0,0.42].forEach(off=>{ dashTone(988,off,0.18,0.4,'square'); dashTone(1319,off+0.18,0.22,0.42,'square'); }); }
// Idle team 30 min, no load: LOUD but SHORT single sharp beep
function playAlertIdle(){ dashTone(1175,0,0.22,0.6,'square'); }
// Monitor online teams and alert all console users when thresholds are crossed.
let alertTravel={}, alertIdle={};
const ALERT_RE=10*60*1000;   // re-remind every 10 min while still overdue
function teamHasActiveLoad(code){ return jobs.some(j=>j.team===code && ['assigned','en-route','on-site','in-progress'].includes(j.status)); }
// Owner 2026-12-23: ang time monitoring ay para LANG sa mga team na may load sa dashboard
// ngayong araw — may active na load, o may load na ginalaw ngayong araw (hal. natapos kanina).
// Ang team na hindi dinispatchan ngayong araw ay hindi ina-alerto.
function teamHadLoadToday(code){ const today=manilaToday(); return jobs.some(j=>j.team===code && (['assigned','en-route','on-site','in-progress'].includes(j.status) || (j.updatedAt && new Date(j.updatedAt).toLocaleDateString('en-CA',{timeZone:TZ})===today))); }
async function monitorTeams(){
  try{
    if(!window.dashUser) return;
    await loadTeamShifts();
    const now=Date.now(); const travelMsgs=[], idleMsgs=[];
    // 1) A job stuck in travel (en-route) for 45+ min
    jobs.forEach(j=>{
      if(j.status!=='en-route'||!j.updatedAt){ if(j&&j.id) delete alertTravel[j.id]; return; }
      const mins=(now-new Date(j.updatedAt).getTime())/60000;
      if(mins>=45){ if(now-(alertTravel[j.id]||0)>ALERT_RE){ alertTravel[j.id]=now; travelMsgs.push((j.team||'Team')+' · '+(j.subscriber||j.id)+' — on the road for '+Math.floor(mins)+' min'); } }
      else delete alertTravel[j.id];
    });
    // 2) An online team idle 30+ min with no current load
    Object.entries(shiftByTeam).forEach(([code,s])=>{
      if(!/^AHBA_SLI/i.test(code)){ delete alertIdle[code]; return; }   // field technician teams only (skip Sales/Security)
      if(!s.online || teamHasActiveLoad(code)){ delete alertIdle[code]; return; }
      if(!teamHadLoadToday(code)){ delete alertIdle[code]; return; }   // walang load sa dashboard ngayong araw → hindi mino-monitor
      let lastAct = s.time_in ? new Date(s.time_in).getTime() : 0;
      jobs.forEach(j=>{ if(j.team===code && j.updatedAt){ const t=new Date(j.updatedAt).getTime(); if(t>lastAct) lastAct=t; } });
      if(!lastAct) return;
      const mins=(now-lastAct)/60000;
      if(mins>=30){ if(now-(alertIdle[code]||0)>ALERT_RE){ alertIdle[code]=now; idleMsgs.push(code+' — idle '+Math.floor(mins)+' min since its last load'); } }
      else delete alertIdle[code];
    });
    if(travelMsgs.length){ playAlertTravel(); showToast('⏱️ Still traveling after 45 min: '+travelMsgs.join(' · ')); try{ if('Notification'in window&&Notification.permission==='granted') new Notification('⏱️ Still traveling after 45 min',{body:travelMsgs.join('\n'),icon:'favicon.png'}); }catch(e){} }
    if(idleMsgs.length){ playAlertIdle(); showToast('🚨 Idle team — had a load today but none right now: '+idleMsgs.join(' · ')); try{ if('Notification'in window&&Notification.permission==='granted') new Notification('🚨 Idle team — needs a new load',{body:idleMsgs.join('\n'),icon:'favicon.png'}); }catch(e){} }
  }catch(e){}
}
function dcTotalUnread(){ return Object.values(cwUnread).reduce((a,b)=>a+(b||0),0); }
function updateDcBadge(){ const t=dcTotalUnread(); const b=$('#dashChatBadge'); if(b){ b.textContent=t; b.classList.toggle('hidden',t<=0); } }
function chatWidgetOpen(){ const w=$('#dashChatWidget'); return w && w.style.display!=='none'; }
function openChatWidget(){ try{ if('Notification'in window&&Notification.permission==='default')Notification.requestPermission(); }catch(e){} const w=$('#dashChatWidget'); w.classList.remove('min'); w.style.display='flex'; positionChatToFab(); showCwTeams(); }
// Open the chat panel anchored to the (draggable) chat icon's current position.
function positionChatToFab(){
  const fab=$('#dashChatFab'), w=$('#dashChatWidget'); if(!fab||!w) return;
  const ww=w.offsetWidth||330, wh=w.offsetHeight||460, m=8, gap=12, r=fab.getBoundingClientRect();
  let left=Math.max(m, Math.min(window.innerWidth-ww-m, r.right-ww));   // align widget's right edge to the icon
  let top=r.top-wh-gap;                                                  // prefer opening ABOVE the icon
  if(top<m) top=r.bottom+gap;                                            // not enough room above → open below
  top=Math.max(m, Math.min(window.innerHeight-wh-m, top));
  w.style.left=left+'px'; w.style.top=top+'px'; w.style.right='auto'; w.style.bottom='auto';
}
function closeChatWidget(){ const w=$('#dashChatWidget'); w.style.display='none'; w.classList.remove('min'); }
function minimizeChat(){ $('#dashChatWidget').classList.add('min'); }
// Make the floating chat icon draggable so it never blocks on-screen info (position is saved).
function enableFabDrag(){
  const fab=$('#dashChatFab'); if(!fab) return;
  function clamp(){ const m=6,w=fab.offsetWidth,h=fab.offsetHeight; const r=fab.getBoundingClientRect(); let nx=Math.max(m,Math.min(window.innerWidth-w-m,r.left)), ny=Math.max(m,Math.min(window.innerHeight-h-m,r.top)); fab.style.left=nx+'px'; fab.style.top=ny+'px'; fab.style.right='auto'; fab.style.bottom='auto'; }
  try{ const p=JSON.parse(localStorage.getItem('ahba_fab_pos')||'null'); if(p&&p.left!=null){ fab.style.left=p.left+'px'; fab.style.top=p.top+'px'; fab.style.right='auto'; fab.style.bottom='auto'; clamp(); } }catch(e){}
  let dragging=false,moved=false,sx=0,sy=0,ox=0,oy=0;
  fab.addEventListener('pointerdown',e=>{ dragging=true; moved=false; sx=e.clientX; sy=e.clientY; const r=fab.getBoundingClientRect(); ox=r.left; oy=r.top; try{fab.setPointerCapture(e.pointerId);}catch(_){} });
  fab.addEventListener('pointermove',e=>{ if(!dragging)return; const dx=e.clientX-sx,dy=e.clientY-sy; if(Math.abs(dx)+Math.abs(dy)>4) moved=true; const m=6,w=fab.offsetWidth,h=fab.offsetHeight; let nx=Math.max(m,Math.min(window.innerWidth-w-m,ox+dx)), ny=Math.max(m,Math.min(window.innerHeight-h-m,oy+dy)); fab.style.left=nx+'px'; fab.style.top=ny+'px'; fab.style.right='auto'; fab.style.bottom='auto'; });
  fab.addEventListener('pointerup',e=>{ if(!dragging)return; dragging=false; if(moved){ fab._dragged=true; setTimeout(()=>{fab._dragged=false;},60); const r=fab.getBoundingClientRect(); localStorage.setItem('ahba_fab_pos',JSON.stringify({left:Math.round(r.left),top:Math.round(r.top)})); } });
  window.addEventListener('resize',clamp);
}
// Superadmin (GC): start a brand-new DM with a chosen console or field/mobile user.
async function cwNewMessage(){
  const el=$('#dcTeams'); if(!el) return;
  $('#dcThread').classList.add('hidden'); $('#dcTeams').classList.remove('hidden'); $('#dcBack').classList.add('hidden');
  const nb=$('#dcNewBtn'); if(nb) nb.style.display='none';
  $('#dcTitle').textContent='New message'; if($('#dcHeadAv'))$('#dcHeadAv').textContent='✏️'; if($('#dcSub'))$('#dcSub').textContent='Pick a person to message';
  el.innerHTML='<div style="padding:20px;text-align:center;color:#9aa6a2;font-size:12px">Loading…</div>';
  const me=(window.dashUser&&window.dashUser.username)||'';
  const org=gcOrgId?`&org_id=eq.${gcOrgId}`:'';   // GC only
  let cons=[], techs=[];
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/dashboard_users?select=username,display_name,role_label,is_super${org}&order=username.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); cons=r.ok?await r.json():[]; }catch(e){}
  try{ const r=await fetch(`${SUPA_URL}/rest/v1/technicians?select=username,area,role${org}&order=username.asc`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}); techs=r.ok?await r.json():[]; }catch(e){}
  cons=cons.filter(u=>u.username!==me);
  const secH=t=>`<div style="padding:10px 14px 4px;font:800 9px Manrope;letter-spacing:.06em;text-transform:uppercase;color:#8a9894">${t}</div>`;
  const rowC=u=>`<div class="dc-team" data-newcode="C:${esc(u.username)}" data-newteam=""><div class="dc-av">${esc(String(u.display_name||u.username).slice(0,2).toUpperCase())}</div><div class="dc-tmeta"><strong>${esc(u.display_name||u.username)}</strong><p>${esc(u.is_super?'Superadmin':(u.role_label||'Console user'))}</p></div></div>`;
  const rowT=t=>`<div class="dc-team" data-newcode="T:${esc(t.username)}" data-newteam="${esc(t.username)}"><div class="dc-av">${esc(String(t.username).slice(-3))}</div><div class="dc-tmeta"><strong>${esc(t.username)}</strong><p>${esc(String((t.role||'Technician'))+(t.area?(' · '+t.area):''))}</p></div></div>`;
  let html=`<div class="dc-team" data-newback="1" style="color:#107b5e"><div class="dc-av">←</div><div class="dc-tmeta"><strong>Back to conversations</strong></div></div>`;
  html+=secH('Console users')+(cons.length?cons.map(rowC).join(''):'<div style="padding:8px 14px;color:#9aa6a2;font-size:11px">No console users.</div>');
  html+=secH('Field / mobile users')+(techs.length?techs.map(rowT).join(''):'<div style="padding:8px 14px;color:#9aa6a2;font-size:11px">No field accounts.</div>');
  el.innerHTML=html;
  $$('#dcTeams [data-newback]').forEach(d=>d.onclick=()=>showCwTeams());
  $$('#dcTeams [data-newcode]').forEach(d=>d.onclick=()=>cwStartDm(d.dataset.newcode, d.dataset.newteam));
}
function cwStartDm(code, team){
  if(!code) return;
  const me=myCwCode(); const [a,b]=[me,code].sort();   // sorted pair — matches mobile dmPair() so threads line up
  openCwDm(a,b,team||'');
}
async function showCwTeams(){
  cwCur=null; $('#dcThread').classList.add('hidden'); $('#dcTeams').classList.remove('hidden'); $('#dcBack').classList.add('hidden');
  const nb=$('#dcNewBtn'); if(nb) nb.style.display=(window.dashUser&&window.dashUser.is_super)?'':'none';   // superadmin-only "New message"
  $('#dcTitle').textContent='Messages'; if($('#dcHeadAv'))$('#dcHeadAv').textContent='💬'; if($('#dcSub'))$('#dcSub').textContent='Team threads + direct messages';
  const el=$('#dcTeams'); el.innerHTML='<div style="padding:20px;text-align:center;color:#9aa6a2;font-size:12px">Loading…</div>';
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/team_messages?select=team,sender,body,role,dm_a,dm_b,created_at&order=created_at.desc&limit=600`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[];
    const last={}; const order=[];
    rows.forEach(m=>{ const k=msgThreadKey(m); if(!last[k]){ last[k]=m; order.push(k); } });
    showCwTeams._last=last;
    if(!order.length){ el.innerHTML='<div style="padding:24px;text-align:center;color:#9aa6a2;font-size:12px">No conversations yet.<br>Open a team in Field Teams to start, or assign a load.</div>'; return; }
    const me=myCwCode();
    el.innerHTML=order.map(k=>{
      const m=last[k]; const u=cwUnread[k]||0; const isDm=!!m.dm_a;
      let title, av, lock='';
      if(isDm){
        lock='🔒 '; av='🔒';
        const peer=(m.dm_a===me)?m.dm_b:(m.dm_b===me?m.dm_a:null);
        const mobileName=(m.role==='team'&&m.sender)?m.sender:null;
        title = peer ? (peer.startsWith('T:')?(mobileName||codeDisplay(peer)):codeDisplay(peer))
                     : (codeDisplay(m.dm_a)+' ↔ '+codeDisplay(m.dm_b));
      } else {
        av=(m.team||'').slice(-3);
        title=(m.role==='team'&&m.sender)?m.sender:(teamCrew(m.team)||m.team);
      }
      const sub=(m.role==='dispatch'?( (m.sender||'You')+': '):((m.sender? m.sender+': ':'')))+(m.body||(m.image_path?'📷 Photo':''));
      return `<div class="dc-team" data-k="${k}"><div class="dc-av">${av}</div><div class="dc-tmeta"><strong>${lock}${(title||'').replace(/</g,'&lt;')}${u?`<span class="dc-ucount">${u}</span>`:''}</strong><p>${(sub||'').replace(/</g,'&lt;').slice(0,46)}</p></div><time>${timeAgo(m.created_at)}</time></div>`;
    }).join('');
    $$('#dcTeams [data-k]').forEach(d=>d.onclick=()=>openCwByKey(d.dataset.k));
  }catch(e){ el.innerHTML='<div style="padding:20px;color:#c2503a;font-size:12px">Could not load.</div>'; }
}
function openCwByKey(k){
  const m=(showCwTeams._last||{})[k]||{};
  if(k.indexOf('team:')===0) return openCwThread(k.slice(5));
  const [a,b]=k.slice(3).split('|');
  openCwDm(a,b,m.team||'');
}
function dcThreadShell(title,av,sub){
  const nb=$('#dcNewBtn'); if(nb) nb.style.display='none';
  $('#dcTeams').classList.add('hidden'); $('#dcThread').classList.remove('hidden'); $('#dcBack').classList.remove('hidden');
  $('#dcTitle').textContent=title; if($('#dcHeadAv'))$('#dcHeadAv').textContent=av; if($('#dcSub'))$('#dcSub').textContent=sub;
  $('#dcMsgs').innerHTML='<div style="color:#9aa6a2;font-size:11px;text-align:center;padding:14px">Loading…</div>';
}
async function openCwThread(code){
  cwCur={kind:'team',code}; cwUnread['team:'+code]=0; updateDcBadge();
  dcThreadShell(code, code.slice(-3), (teamCrew(code)||'Field team')); setDcInputEnabled(true);
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/team_messages?select=*&team=eq.${encodeURIComponent(code)}&dm_a=is.null&order=created_at.asc&limit=200`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    renderCwMsgs(r.ok?await r.json():[]);
  }catch(e){ $('#dcMsgs').innerHTML='<div style="color:#c2503a;font-size:11px;padding:14px">Could not load.</div>'; }
}
async function openCwDm(a,b,team){
  cwCur={kind:'dm',a,b,team}; cwUnread['dm:'+a+'|'+b]=0; updateDcBadge();
  const me=myCwCode(); const peer=(a===me)?b:(b===me?a:null); const iAmPart=(a===me||b===me);
  const title='🔒 '+(peer?codeDisplay(peer):(codeDisplay(a)+' ↔ '+codeDisplay(b)));
  dcThreadShell(title, '🔒', iAmPart?'Private direct message':'Monitoring (read-only)'); setDcInputEnabled(iAmPart);
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/team_messages?select=*&dm_a=eq.${encodeURIComponent(a)}&dm_b=eq.${encodeURIComponent(b)}&order=created_at.asc&limit=200`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    renderCwMsgs(r.ok?await r.json():[]);
  }catch(e){ $('#dcMsgs').innerHTML='<div style="color:#c2503a;font-size:11px;padding:14px">Could not load.</div>'; }
}
function renderCwMsgs(rows){
  const el=$('#dcMsgs'); el.innerHTML=rows.length?rows.map(m=>{const d=m.role==='dispatch'; const who=(m.sender||(d?'Console':(m.team||''))); const roleTag=(d&&m.sender_role)?` · ${String(m.sender_role).replace(/</g,'&lt;')}`:''; const img=m.image_path?`<a class="dc-ph" href="${photoBase(m.image_path)}" data-lbn="${String(who||'Chat').replace(/"/g,'&quot;').replace(/</g,'&lt;')}" rel="noopener"><img src="${photoBase(m.image_path)}" alt="photo" style="max-width:200px;max-height:200px;border-radius:9px;display:block;margin:2px 0"></a>`:''; const txt=(m.body||'').trim()?`<div>${(m.body||'').replace(/</g,'&lt;')}</div>`:''; return `<div class="dc-msg ${d?'me':'them'}">${img}${txt}<span>${who.replace(/</g,'&lt;')}${roleTag} · ${fmtWhen(m.created_at)}</span></div>`;}).join(''):'<div style="color:#9aa6a2;font-size:11px;text-align:center;padding:14px">No messages yet.</div>'; el.scrollTop=el.scrollHeight;
  el.querySelectorAll('a.dc-ph').forEach(a=>a.onclick=e=>{e.preventDefault();openLightbox([{url:a.href,label:'Chat photo',name:a.dataset.lbn||'Chat'}],0);});
}
async function sendCw(){
  const inp=$('#dcInput'); const v=(inp.value||'').trim(); if((!v && !cwPhotoFile)||!cwCur)return;
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Dispatcher';
  const myRoleLabel=(window.dashUser&&window.dashUser.is_super)?'Superadmin':((window.dashUser&&window.dashUser.role_label)||'Console');
  const row={sender:who, sender_role:myRoleLabel, role:'dispatch', body:v};
  if(cwCur.kind==='dm'){
    const me=myCwCode(); if(cwCur.a!==me && cwCur.b!==me){ showToast('Monitoring only — you are not part of this DM.'); return; }
    row.dm_a=cwCur.a; row.dm_b=cwCur.b;
    row.team=cwCur.team||(cwCur.a.startsWith('T:')?cwCur.a.slice(2):(cwCur.b.startsWith('T:')?cwCur.b.slice(2):cwCur.a));
  } else { row.team=cwCur.code; }
  // Upload the attached photo (if any) to the public job-photos bucket under chat/.
  if(cwPhotoFile){
    const btn=$('#dcSend'); if(btn){ btn.disabled=true; btn.textContent='…'; }
    try{ const blob=await compressImage(cwPhotoFile,1200,140); const client=sbc();
      const path=`chat/${Date.now()}_${Math.random().toString(36).slice(2,7)}.jpg`;
      const {error:e2}=await client.storage.from('job-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false});
      if(!e2) row.image_path=path; else showToast('Photo upload failed');
    }catch(e){ showToast('Photo upload failed'); }
    if(btn){ btn.disabled=false; btn.textContent='Send'; }
  }
  inp.value=''; setCwPhoto(null); const pf=$('#dcPhoto'); if(pf) pf.value='';
  try{ await fetch(`${SUPA_URL}/rest/v1/team_messages`,{method:'POST',headers:DH(),body:JSON.stringify(row)}); pushNotify({team:row.team,title:'Message from '+who,body:(v||'📷 Photo')}); if(cwCur.kind==='dm') openCwDm(cwCur.a,cwCur.b,cwCur.team); else openCwThread(cwCur.code); }catch(e){ showToast('Send failed'); }
}
function startDashChat(){
  if(cwChan||!window.supabase?.createClient) return;
  const cl=window.supabase.createClient(SUPA_URL,SUPA_KEY);
  window.__cwClient=cl; try{ cl.realtime.setAuth(window.__ahbaTok||SUPA_KEY); }catch(e){}
  // RLS delivers only messages this console user may read (all broadcasts + their
  // DMs; superadmin gets everything). Route each to the right thread.
  cwChan=cl.channel('dash-team-chat').on('postgres_changes',{event:'INSERT',schema:'public',table:'team_messages'},p=>{
    const m=p.new; if(!m) return;
    const k=msgThreadKey(m);
    const widgetOpen=chatWidgetOpen();
    const onThis = widgetOpen && curThreadKeyDash()===k;
    if(onThis){ if(cwCur.kind==='dm') openCwDm(cwCur.a,cwCur.b,cwCur.team); else openCwThread(cwCur.code); }
    if(m.role==='team'){   // incoming from a mobile user (field/sales) -> notify
      playBeepDash();
      if(!onThis){ cwUnread[k]=(cwUnread[k]||0)+1; updateDcBadge(); if(widgetOpen) showCwTeams(); }
      const nm=(m.sender||m.team||'Message')+(m.dm_a?' (DM)':'');
      const prev=(m.body||(m.image_path?'📷 Photo':''));
      showToast('💬 '+nm+': '+prev.slice(0,40));
      try{ if('Notification'in window&&Notification.permission==='granted') new Notification('💬 '+nm,{body:prev,icon:'favicon.png'}); }catch(e){}
    } else if(!onThis && widgetOpen){ showCwTeams(); }
  }).subscribe();
}

// ---------- Announcements (broadcast to mobile) ----------
function openAnnounce(){
  loadAnnRecent();
  const sup=!!(window.dashUser&&window.dashUser.is_super);
  const pw=$('#annPhotoWrap'); if(pw) pw.style.display=sup?'':'none';   // recognition photo: superadmin only
  const cw=$('#annCaptionWrap'); if(cw) cw.style.display=sup?'':'none';
  if($('#annPhoto')) $('#annPhoto').value=''; if($('#annCaption')) $('#annCaption').value='';
  openModal($('#announceModal'));
}
async function loadAnnRecent(){
  const el=$('#annRecent'); if(!el)return; el.innerHTML='Loading…';
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/announcements?select=*&order=created_at.desc&limit=20`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const rows=r.ok?await r.json():[];
    el.innerHTML=rows.length?rows.map(a=>`<div style="border-bottom:1px dashed #eef1ed;padding:6px 0"><b>${(a.title||'Announcement')}</b> <span class="status ${a.audience==='sales'?'assigned':a.audience==='technician'?'en-route':'completed'}" style="font-size:7px">${a.audience||'all'}</span><div style="color:#586965;margin:2px 0;white-space:pre-wrap">${(a.body||'').replace(/</g,'&lt;')}</div><div style="color:#9aa6a2;font-size:9px">${fmtWhen(a.created_at)}${a.created_super?' · 🛡️ Superadmin':''} ${canRemoveAnn(a)?`<button class="assign-btn" data-delann="${a.id}" style="margin-left:6px">Delete</button>`:''}</div></div>`).join(''):'<span style="color:#9aa6a2">No announcements yet.</span>';
    $$('#annRecent [data-delann]').forEach(b=>b.onclick=()=>delAnnounce(b.dataset.delann));
  }catch(e){ el.innerHTML='<span style="color:#c2503a">Could not load.</span>'; }
}
async function postAnnounce(){
  const audience=$('#annAudience').value, title=($('#annTitle').value||'').trim(), body=($('#annBody').value||'').trim();
  if(!body){ showToast('Type a message'); return; }
  const who=(window.dashUser&&(window.dashUser.display_name||window.dashUser.username))||'Dispatcher';
  const btn=$('#annPost'); btn.disabled=true; btn.textContent='Posting…';
  try{
    let photo_path=null;
    const pf=$('#annPhoto'); const file=pf&&pf.files&&pf.files[0];
    if(file && window.dashUser&&window.dashUser.is_super){
      try{ const blob=await compressImage(file,1200,140); const client=sbc(); const path=`announce/${Date.now()}_${Math.random().toString(36).slice(2,7)}.jpg`;
        const {error:e2}=await client.storage.from('job-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false}); if(!e2) photo_path=path; }catch(e){}
    }
    const created_super=!!(window.dashUser&&window.dashUser.is_super);
    const photo_caption=photo_path?(($('#annCaption')&&$('#annCaption').value||'').trim()||null):null;
    await fetch(`${SUPA_URL}/rest/v1/announcements`,{method:'POST',headers:DH(),body:JSON.stringify({audience,title,body,created_by:who,photo_path,photo_caption,created_super})});
    if(audience==='ahba'){
      // AHBA only: ang send-push ay walang org filter, kaya per-team fan-out sa lahat ng
      // AHBA_* na may push subscription — hindi maaabot (at hindi makikita) ng subcon.
      try{
        const subs=await fetch(`${SUPA_URL}/rest/v1/push_subscriptions?select=team`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}}).then(r=>r.ok?r.json():[]);
        const teams=[...new Set(subs.map(x=>x.team))].filter(t=>/^AHBA_/i.test(t));
        await Promise.all(teams.map(team=>fetch(`${SUPA_URL}/functions/v1/send-push`,{method:'POST',headers:DH(),body:JSON.stringify({team,title:'📢 '+(title||'Announcement'),body})}).catch(()=>{})));
      }catch(e){}
    } else pushNotify({audience,title:'📢 '+(title||'Announcement'),body});
    $('#annTitle').value=''; $('#annBody').value=''; if($('#annPhoto'))$('#annPhoto').value=''; if($('#annCaption'))$('#annCaption').value=''; showToast('Announcement posted'); loadAnnRecent(); renderAnnounceBar();
  }catch(e){ showToast('Post failed'); }
  btn.disabled=false; btn.textContent='Post announcement';
}
async function delAnnounce(id){
  if(!confirm('Delete this announcement?'))return;
  try{ await fetch(`${SUPA_URL}/rest/v1/announcements?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:DH()}); loadAnnRecent(); renderAnnounceBar(); }catch(e){ showToast('Delete failed'); }
}
// Who may remove an announcement: superadmin (any) · Admin (only non-superadmin posts)
function canRemoveAnn(a){
  const u=window.dashUser; if(!u) return false;
  if(u.is_super) return true;
  const role=String(u.role_label||'').toLowerCase();
  if(role.includes('admin') && !a.created_super) return true;
  // Anyone (incl. a subcontractor console user) may remove an announcement THEY posted.
  const me=String(u.display_name||u.username||'').toLowerCase();
  if(me && String(a.created_by||'').toLowerCase()===me && !a.created_super) return true;
  return false;
}
// Fixed announcement bar on the console (mirrors the mobile bar). Stays until removed.
async function renderAnnounceBar(){
  const bar=$('#annBar'); if(!bar) return;
  try{
    const r=await fetch(`${SUPA_URL}/rest/v1/announcements?select=*&order=created_at.desc&limit=1`,{headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok()}});
    const a=(r.ok?await r.json():[])[0];
    if(!a){ bar.classList.add('hidden'); bar.innerHTML=''; return; }
    // AHBA-only announcements: itago sa mga subcon console user (org check vs GC org)
    if(a.audience==='ahba'){
      const u=window.dashUser||{};
      const isAhba=!!(u.is_super || (typeof gcOrgId!=='undefined' && gcOrgId && u.org_id===gcOrgId));
      if(!isAhba){ bar.classList.add('hidden'); bar.innerHTML=''; return; }
    }
    const esc=s=>(s||'').replace(/</g,'&lt;'); const rec=!!a.photo_path;
    // Owner 2026-11-04: clickable na ang announcement photo — bubukas nang buong laki
    // sa bagong tab para makita ng console users ang recognition poster.
    const img=rec?`<img id="annBarImg" src="${photoBase(a.photo_path)}" alt="" title="View full photo" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:2px solid #fff;flex:none;cursor:pointer">`:'';
    const rm=canRemoveAnn(a)?`<button id="annBarRm" data-id="${a.id}" style="flex:none;border:0;background:rgba(255,255,255,.2);color:inherit;border-radius:8px;padding:6px 11px;font-weight:700;font-size:11px;cursor:pointer">✕ Remove</button>`:'';
    bar.style.cssText='display:flex;gap:13px;align-items:center;padding:10px 30px;'+(rec?'background:linear-gradient(135deg,#f6c453,#e9952f);color:#3a2600':'background:#0e3531;color:#eaf5f1');
    bar.innerHTML=`${img}<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:9px;letter-spacing:.06em;opacity:.85">${rec?'🏆 RECOGNITION':'📢 ANNOUNCEMENT'} · ${esc(a.audience||'all').toUpperCase()}</div><div style="font-weight:800;font-size:13px">${esc(a.title||'Announcement')}</div><div style="font-size:11px;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.body||'')}</div></div>${rm}`;
    bar.classList.remove('hidden');
    const b=$('#annBarRm'); if(b) b.onclick=()=>removeAnnounce(b.dataset.id);
    const im=$('#annBarImg'); if(im) im.onclick=()=>openLightbox([{url:photoBase(a.photo_path),label:a.title||'Announcement',name:'AHBA announcement'}],0);
  }catch(e){ bar.classList.add('hidden'); }
}
async function removeAnnounce(id){
  if(!confirm('Remove this announcement? It will disappear from everyone’s bar. This is permanent.')) return;
  try{ await fetch(`${SUPA_URL}/rest/v1/announcements?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:DH()}); showToast('Announcement removed'); renderAnnounceBar(); }
  catch(e){ showToast('Remove failed'); }
}

// ---------- Import work orders from Excel → For Dispatch ----------
const IMPORT_HMAP={};
[['firstname','first_name'],['middlename','middle_name'],['lastname','last_name'],
 ['subscriber','subscriber'],['pangalan','subscriber'],['name','subscriber'],['subscribername','subscriber'],['fullname','subscriber'],
 ['primaryno','primary_no'],['primarycontactno','primary_no'],['contactno','primary_no'],['contactnumber','primary_no'],['contact','primary_no'],['mobile','primary_no'],['mobileno','primary_no'],['cellno','primary_no'],
 ['othercontactno','other_contact_no'],['othercontact','other_contact_no'],['secondaryno','other_contact_no'],['alternateno','other_contact_no'],
 ['houseno','house_no'],['housenumber','house_no'],
 ['streetname','street_name'],['street','street_name'],
 ['villagesubdivision','village'],['village','village'],['subdivision','village'],
 ['brgy','brgy'],['barangay','brgy'],
 ['city','city'],['citymunicipality','city'],['municipality','city'],
 ['ibassacctno','ibass_acct_no'],['ibasacctno','ibass_acct_no'],['ibassaccount','ibass_acct_no'],['ibasaccount','ibass_acct_no'],['ibassaccountno','ibass_acct_no'],['ibasaccountno','ibass_acct_no'],['ibasacct','ibass_acct_no'],['ibassacct','ibass_acct_no'],['acctno','ibass_acct_no'],['accountno','ibass_acct_no'],['account','ibass_acct_no'],
 ['joborderno','job_order_no'],['jobordernumber','job_order_no'],['jono','job_order_no'],['jonumber','job_order_no'],['jo','job_order_no'],
 ['vasno','vas_no'],['vas','vas_no'],
 ['1por2p','play_type'],['playtype','play_type'],['play','play_type'],['1p2p','play_type'],
 ['plan','plan'],['planrefno','plan'],['planreference','plan'],
 ['refno','ref_no'],['reference','ref_no'],['referenceno','ref_no'],
 ['newref','new_ref'],['newreference','new_ref'],['newrefno','new_ref'],
 ['servicetype','type'],['service','type'],['type','type'],
 ['priority','priority'],['loadpriority','priority'],
 ['dispatchstatus','dispatch_status'],
 ['driver','driver'],
 ['tech1','tech1'],['technician1','tech1'],['technician','tech1'],
 ['mappingteam','mapping_team'],['mappingremarks','mapping_remarks'],
 ['dispatchedremarks','dispatched_remarks'],['dispatchremarks','dispatched_remarks'],
 ['incharge','in_charge'],
 ['sourceofsales','source_of_sales'],['source','source_of_sales'],
 ['referralname','referral_name'],['referral','referral_name'],
 ['specialnote','special_note'],['note','special_note'],['remarks','special_note'],
 ['teamassigned','team'],['team','team'],
 ['date','load_date'],['preferreddate','load_date'],['loaddate','load_date']
].forEach(([k,v])=>IMPORT_HMAP[k]=v);
const normHdr=h=>String(h||'').toLowerCase().replace(/[^a-z0-9]/g,'');
async function downloadImportTemplate(){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  const headers=['Date','IBAS ACCT NO','1P or 2P','REF NO','PLAN','PRIMARY NO','SECONDARY NO','FIRST NAME','MIDDLE NAME','LAST NAME','HOUSE NO','STREET NAME','VILLAGE/SUBDIVISION','BARANGAY','CITY','SOURCE OF SALES','REFERRAL NAME'];
  const ws=XLSX.utils.aoa_to_sheet([headers]); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'NEW LOADS');
  const out=XLSX.write(wb,{type:'array',bookType:'xlsx'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([out],{type:'application/octet-stream'})); a.download='AHBA_import_template.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),8000);
  showToast('Template downloaded — fill it in, then Import Excel');
}
// Finds the sheet + header row that best matches our known columns (handles title rows / extra sheets)
function parseWorkbook(wb){
  let best={score:-1};
  wb.SheetNames.forEach(sn=>{
    const aoa=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:''});
    for(let h=0;h<Math.min(aoa.length,15);h++){
      const hdr=aoa[h]||[]; let score=0; hdr.forEach(c=>{ if(IMPORT_HMAP[normHdr(c)]) score++; });
      if(score>best.score) best={score,sheet:sn,headerRow:h,aoa};
    }
  });
  if(!best.aoa||best.score<2) return {rows:[],headers:(best.aoa&&best.aoa[0])||[],score:best.score};
  const hdr=best.aoa[best.headerRow]; const rows=[];
  for(let i=best.headerRow+1;i<best.aoa.length;i++){
    const r=best.aoa[i]; if(!r||!r.some(c=>String(c).trim()!=='')) continue;
    const obj={}; hdr.forEach((h,ci)=>{ obj[h]= r[ci]!==undefined? r[ci] : ''; });
    rows.push(obj);
  }
  return {rows,headers:hdr,score:best.score,sheet:best.sheet};
}
async function handleImportFile(file){
  try{ await ensureXLSX(); }catch(_){ showToast('Excel library failed to load'); return; }
  const reader=new FileReader();
  reader.onload=e=>{
    let parsed;
    try{ const wb=XLSX.read(e.target.result,{type:'array'}); parsed=parseWorkbook(wb); }
    catch(err){ showToast('Could not read file: '+err.message); return; }
    if(!parsed.rows.length){
      const seen=(parsed.headers||[]).filter(Boolean).join(', ').slice(0,300);
      alert('No matching column found.\n\nHeaders detected: '+(seen||'(none)')+'\n\nUse the "Template" button for the correct format, or make sure there is a column like FIRST NAME / SUBSCRIBER / PRIMARY NO. / JOB ORDER NO.');
      return;
    }
    if(!confirm(`Sheet "${parsed.sheet}" · ${parsed.rows.length} row(s) detected.\n\nImport as new job orders straight to For Dispatch?`)) return;
    importJobsFromRows(parsed.rows);
  };
  reader.readAsArrayBuffer(file);
}
async function importJobsFromRows(rows){
  const today=manilaToday(), now=new Date().toISOString();
  const out=[];
  rows.forEach((row,idx)=>{
    const g={}; Object.keys(row).forEach(k=>{ const f=IMPORT_HMAP[normHdr(k)]; if(f && row[k]!==''&&row[k]!=null) g[f]=String(row[k]).trim(); });
    const full=g.subscriber||[g.first_name,g.middle_name,g.last_name].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
    if(!full && !g.primary_no && !g.job_order_no) return; // skip blank lines
    const addr=[g.house_no,g.street_name,g.village,g.brgy,g.city].filter(Boolean).join(', ');
    const id='WO-'+new Date().getFullYear()+'-'+String(Date.now()).slice(-6)+String(idx);
    const o={ id, subscriber:full||'Subscriber', service_type:g.type||'Installation', plan:g.plan||'', area:g.city||g.brgy||'', address:addr,
      status:'pending', wait_time:'Imported', priority:g.priority||'1st Load', schedule:'Today', team:g.team||null, load_date:today, created_by:'IMPORT', encoded_by:((window.dashUser&&(dashUser.username||dashUser.display_name))||null), created_at:now, updated_at:now,
      first_name:g.first_name,middle_name:g.middle_name,last_name:g.last_name,primary_no:g.primary_no,other_contact_no:g.other_contact_no,
      house_no:g.house_no,street_name:g.street_name,village:g.village,brgy:g.brgy,city:g.city,
      ibass_acct_no:g.ibass_acct_no,job_order_no:normJO(g.job_order_no),vas_no:g.vas_no,play_type:g.play_type,ref_no:g.ref_no,new_ref:g.new_ref,   // JO-NORM: pati import, canonical
      dispatch_status:g.dispatch_status,driver:g.driver,tech1:g.tech1,mapping_team:g.mapping_team,mapping_remarks:g.mapping_remarks,dispatched_remarks:g.dispatched_remarks,
      in_charge:g.in_charge,source_of_sales:g.source_of_sales,referral_name:g.referral_name,special_note:g.special_note };
    // keep identical keys across all rows (PostgREST bulk insert requires it); blanks → null
    Object.keys(o).forEach(k=>{ if(o[k]===undefined||o[k]==='') o[k]=null; });
    out.push(o);
  });
  const skipped=rows.length-out.length;
  if(!out.length){ alert('No valid rows were imported.\n\nMake sure FIRST NAME/SUBSCRIBER, PRIMARY NO., or JOB ORDER NO. is filled in for each row.'); return; }
  showToast(`Importing ${out.length} job order(s)…`);
  try{
    for(let i=0;i<out.length;i+=100){
      const r=await fetch(`${SUPA_URL}/rest/v1/jobs`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(out.slice(i,i+100))});
      if(!r.ok){ const t=await r.text(); throw new Error(t.slice(0,200)); }
    }
    // refresh from cloud so the new jobs appear on the board
    if(window.AHBACloud&&AHBACloud.getJobs){ try{ jobs=await AHBACloud.getJobs(); }catch(e){} }
    switchPage('timeline'); renderOverview();
    alert(`✅ Imported ${out.length} job order(s) → For Dispatch.`+(skipped?`\n${skipped} blank/invalid row(s) skipped.`:''));
  }catch(e){ alert('Import failed: '+(e.message||e)); }
}

function init(){
  _stampVersion(); checkAppVersion(); setInterval(checkAppVersion, 5*60*1000);   // version stamp + auto refresh-nudge
  injectIcons();const d=new Date();$('#todayLabel').textContent=d.toLocaleDateString('en-PH',{timeZone:TZ,weekday:'short',month:'short',day:'numeric'});$$('input[type=date]').forEach(i=>i.value=manilaToday());
  buildTeamDropdowns();
  renderOverview();renderTeams();renderNotifPop();
  // Pull newly-created technician accounts into the team list (assign, Field Teams, dropdowns)
  // FIX 2026-09-28 (blank Field Teams): laging mag-re-render pagkatapos ng sync (dating
  // if(changed) lang — kapag 0/401 sa unang subok, nananatiling blangko ang grid), at may
  // catch para hindi maputol ang chain.
  syncTeamsFromDb().then(()=>{ renderTeams($('#teamSearch')?.value||''); }).catch(()=>{});

  // Live team shifts (account + crew, online status) — load now, then refresh every 20s
  const refreshShifts=()=>Promise.all([loadTeamShifts(), syncTeamsFromDb()]).then(()=>{ renderTeams($('#teamSearch')?.value||''); if($('#timelinePage')?.classList.contains('active')){ renderTimeline(); renderJobs(); } if($('#overviewPage')?.classList.contains('active')) renderOverview(); }).catch(()=>{ try{ renderTeams($('#teamSearch')?.value||''); }catch(e){} });
  window.__refreshShiftsNow=refreshShifts;   // auth-ready hook (authReadyRefetch) fires this right after login
  refreshShifts(); setInterval(refreshShifts, 40000);   // was 20000 — lighter DB load; shifts change slowly

  // Metric cards → clickable shortcuts
  $$('[data-go]').forEach(b=>b.onclick=()=>switchPage(b.dataset.go));
  $('#dispatchSearch')?.addEventListener('input',applyDispatchSearch);

  // Live shift clock (updates every second)
  updateShiftClock(); setInterval(updateShiftClock, 1000);

  $$('.nav-item').forEach(b=>{ if(b.id==='napViewNav') return; b.onclick=()=>switchPage(b.dataset.page); });   // NAP VIEW is a link, not a page
  initNavGroups();
  $$('[data-page-link]').forEach(b=>b.onclick=()=>switchPage(b.dataset.pageLink));
  // Dashboard sub-view toggle: Teams (timeline) | Loads (dispatch board)
  $$('#dashViewTabs [data-dashview]').forEach(b=>b.onclick=()=>setDashView(b.dataset.dashview));
  // Dashboard filters (Load Type · District · Brgy) → re-render the timeline
  // Org/type filter change → re-render; pati ang Daily Productivity panel kapag PAST date
  // ang pinapanood (sa "today" ay sakop na ito ng renderTimeline mismo — iwas dobleng tawag).
  const _prodFollow=()=>{ try{ const d=$('#tlProdDate'); if(d&&d.value&&d.value!==manilaToday()) renderProductivityHistory(); }catch(e){} };
  $$('#tlFilters select').forEach(s=>s.onchange=()=>{ renderTimeline(); _prodFollow(); });
  $('#tlfClear')?.addEventListener('click',()=>{ ['tlfOrg','tlfType','tlfDistrict','tlfBrgy'].forEach(id=>{const e=$('#'+id); if(e)e.value='';}); renderTimeline(); _prodFollow(); });
  $('#tlExportBtn')?.addEventListener('click',exportDispatchXlsx);
  loadOrgMap();
  $$('[data-action="new-order"]').forEach(b=>b.onclick=()=>{ ordEditId=null; ordInfoEdit=false; ordDupClear(); const hd=$('#orderModal .modal-head h2'); if(hd) hd.textContent='Add job order'; const ovb=$('#ordValBanner'); if(ovb){ovb.style.display='none';ovb.innerHTML='';} $('#orderForm').reset(); ordClearDocs(); openModal($('#orderModal')); setOrderType('SLI'); ordPopulatePlans(); ordToggleAddonCount(); ordToggleMigCpe(); iptvRenderVas(); populateOrdBrgys(($('#ord_district')||{}).value||''); });
  $$('#ordTypeTabs [data-ordtype]').forEach(b=>b.onclick=()=>setOrderType(b.dataset.ordtype));
  $('#ord_dwelling')?.addEventListener('change',()=>{ ordPopulatePlans(); ordApplyMode(); }); ordBrgyWire();
  $('#ord_district')?.addEventListener('change',e=>populateOrdBrgys(e.target.value));
  $('#ord_play')?.addEventListener('change',ordToggleAddonCount);
  $('#ord_mig_play')?.addEventListener('change',ordToggleMigCpe);
  $('#iptv_vas_count')?.addEventListener('change',iptvRenderVas);
  $$('[data-action="add-expense"]').forEach(b=>b.onclick=()=>openModal($('#expenseModal')));
  $$('.close-modal').forEach(b=>b.onclick=closeModals);
  $('#modalBackdrop').onclick=closeModals;

  // Sidebar (mobile)
  $('#menuBtn').onclick=openSidebar;
  $('#sidebarCloseBtn')?.addEventListener('click',closeSidebar);
  $('#sidebarScrim')?.addEventListener('click',closeSidebar);

  // Notification popover
  $('#notifBtn').onclick=e=>{e.stopPropagation();toggleNotif()};
  $('#notifPop').onclick=e=>e.stopPropagation();
  $('#notifClear').onclick=()=>{notifReadAt=Date.now();localStorage.setItem('ahba_notif_read',String(notifReadAt));renderNotifPop();closePopovers();showToast('All notifications marked as read')};

  // Role switcher
  $('#roleSwitcher').onclick=e=>{e.stopPropagation();const rm=$('#roleMenu'),open=rm.hidden;closePopovers();if(open){rm.hidden=false;$('#roleSwitcher').setAttribute('aria-expanded','true')}};
  $('#roleMenu').onclick=e=>e.stopPropagation();
  $$('#roleMenu [data-role]').forEach(b=>b.onclick=()=>{$('#roleLabel').textContent=b.dataset.role;closePopovers();showToast(`Viewing as ${b.dataset.role}`)});

  // Dismiss popovers on outside click / Escape
  document.addEventListener('click',closePopovers);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closePopovers();closeSidebar()}});

  // Map controls
  $$('.map-actions [data-seg]').forEach(b=>b.onclick=()=>{$$('.map-actions [data-seg]').forEach(x=>x.classList.remove('active'));b.classList.add('active');mapFilter=b.dataset.seg;renderTeamLocations()});
  $('#mapExpandBtn')?.addEventListener('click',()=>{$('.map-panel').classList.toggle('expanded');setTimeout(()=>{if(leafMap)leafMap.invalidateSize()},250)});
  // Route history: pick any team + date (works for offline teams / past days)
  populateMapHistTeams();
  const mapHist=()=>{ const c=$('#mapHistTeam')?.value; const d=$('#mapHistDate')?.value||manilaToday(); if(c) showTeamTrackOnMap(c,d); else clearTeamTrack(); };
  $('#mapHistTeam')?.addEventListener('focus',()=>{ if(($('#mapHistTeam')?.options.length||0)<=1) populateMapHistTeams(); });
  $('#mapHistTeam')?.addEventListener('change',mapHist);
  $('#mapHistDate')?.addEventListener('change',()=>{ if($('#mapHistTeam')?.value) mapHist(); });
  $('#mapHistClear')?.addEventListener('click',()=>{ clearTeamTrack(); const s=$('#mapHistTeam'); if(s)s.value=''; });
  setInterval(()=>{ if($('#overviewPage')?.classList.contains('active')) renderTeamLocations(); }, 30000);
  // Proactive team-monitoring alerts (travel >45m, idle >30m) for ALL console users
  setTimeout(monitorTeams, 9000); setInterval(monitorTeams, 60000);
  setInterval(renderAnnounceBar, 60000);
  $('#clearLoadsBtn')?.addEventListener('click',deleteAllLoads);

  // Forms
  $('#orderForm').onsubmit=submitOrder;
  // Any edit to the form invalidates a pending "Proceed anyway" acknowledgement.
  $('#orderForm').addEventListener('input',ordDupClear);
  // 🎫 SLR Tickets page controls
  const _ss=$('#slrSearch'); if(_ss) _ss.oninput=()=>renderSlrTickets();
  $$('#slrStatusChips button').forEach(b=>b.onclick=()=>{ slrSt=b.dataset.slrst; renderSlrTickets(); });
  const _sr=$('#slrRefresh'); if(_sr) _sr.onclick=()=>renderSlrTickets(true);
  const _se=$('#slrExport'); if(_se) _se.onclick=exportSlrTickets;
  const _sfu=$('#slrSfUploadBtn'); if(_sfu) _sfu.onclick=()=>{ const f=$('#slrSfFile'); if(f) f.click(); };
  const _sff=$('#slrSfFile'); if(_sff) _sff.onchange=e=>{ const f=e.target.files&&e.target.files[0]; e.target.value=''; if(f) slrSfUpload(f); };
  const _sab=$('#slrAnalyzeBtn'); if(_sab) _sab.onclick=slrAnalyzeOpen;
  const _tan=$('#teamAnalyzeBtn'); if(_tan) _tan.onclick=teamAnalyzeOpen;
  const _trp=$('#teamReportsBtn'); if(_trp) _trp.onclick=()=>{ if(!window.SliReports){ showToast('Reports module failed to load — refresh the page'); return; } SliReports.open({url:SUPA_URL,key:SUPA_KEY,token:dashTok,manilaToday,ensureJSZip,loadAgentNames,upperRows,jobToRow,showToast,statusLabel,slrFmt}); };
  $$('#orderModal [data-doc]').forEach(inp=>inp.onchange=()=>{ const cat=inp.dataset.doc; ordDocs[cat]=[...(ordDocs[cat]||[]), ...inp.files]; inp.value=''; ordRenderDocs(); });
  $$('#orderModal input[inputmode="numeric"]').forEach(el=>el.oninput=()=>{el.value=el.value.replace(/\D/g,'').slice(0,11)});
  // Phase 2B: ang expense ay "recorded" na LANG kapag kumpirmado ng server; kapag pumalya,
  // nananatiling bukas ang form na buo ang laman para maisubmit ulit.
  $('#expenseForm').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
    const btn=e.target.querySelector('button[type="submit"],button:not([type])'); if(btn){btn.disabled=true;}
    try{
      const r=await fetch(`${SUPA_URL}/rest/v1/expenses`,{method:'POST',headers:{apikey:SUPA_KEY,Authorization:'Bearer '+dashTok(),'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({team:f.team,category:f.category,description:f.description,amount:Number(f.amount),job_id:f.workOrder||null,status:'Pending',work_date:manilaToday()})});
      await reqOk(r,'Expense');
      e.target.reset();closeModals();showToast('Expense recorded for approval');setTimeout(renderExpenses,400);
    }catch(err){ showToast('❌ Expense NOT recorded — '+err.message+' — your entries are still in the form; try again.'); }
    finally{ if(btn){btn.disabled=false;} }};

  // Search + filters
  $('#teamSearch').oninput=e=>renderTeams(e.target.value);
  { const _te=$('#teamsDate'); if(_te){ _te.value=manilaToday(); _te.max=manilaToday(); _te.onchange=e=>teamsSetDate(e.target.value); } }
  $('#jobSearch').oninput=applyJobTableFilter;
  $$('#jobFilters button').forEach(b=>b.onclick=()=>{$$('#jobFilters button').forEach(x=>x.classList.remove('active'));b.classList.add('active');applyJobTableFilter()});
  const _wf=$('#woFrom'); if(_wf) _wf.onchange=applyJobTableFilter;
  const _wt=$('#woTo'); if(_wt) _wt.onchange=applyJobTableFilter;
  const _wx=$('#woExtract'); if(_wx) _wx.onclick=extractWorkOrders;

  $('#autoAssignBtn').onclick=()=>{const pending=jobs.find(j=>j.status==='pending');pending?openAssign(pending.id):showToast('No unassigned jobs in the queue')};
  $('#announceBtn')?.addEventListener('click',openAnnounce);
  $('#annPost')?.addEventListener('click',postAnnounce);
  $('#dashChatFab')?.addEventListener('click',()=>{ const f=$('#dashChatFab'); if(f&&f._dragged) return; chatWidgetOpen()?closeChatWidget():openChatWidget(); });
  $('#dcNewBtn')?.addEventListener('click',cwNewMessage);
  enableFabDrag();
  window.addEventListener('resize',()=>{ if(chatWidgetOpen()) positionChatToFab(); });
  document.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{ const inp=$('#'+b.dataset.eye); if(!inp)return; const reveal=inp.type==='password'; inp.type=reveal?'text':'password'; b.textContent=reveal?'Hide':'Show'; });
  $('#dcClose')?.addEventListener('click',e=>{e.stopPropagation();closeChatWidget();});
  $('#dcMin')?.addEventListener('click',e=>{e.stopPropagation();minimizeChat();});
  $('#dcBack')?.addEventListener('click',e=>{e.stopPropagation();showCwTeams();});
  $('#dcHead')?.addEventListener('click',()=>{ const w=$('#dashChatWidget'); if(w.classList.contains('min')) w.classList.remove('min'); });
  $('#dcSend')?.addEventListener('click',sendCw);
  $('#dcInput')?.addEventListener('keydown',e=>{ if(e.key==='Enter') sendCw(); });
  $('#dcPhotoBtn')?.addEventListener('click',()=>$('#dcPhoto')?.click());
  $('#dcPhoto')?.addEventListener('change',e=>{ setCwPhoto(e.target.files&&e.target.files[0]); });
  startDashChat();
  $('#importTemplateBtn')?.addEventListener('click',downloadImportTemplate);
  $('#importXlsxBtn')?.addEventListener('click',()=>$('#importXlsxInput').click());
  $('#importXlsxInput')?.addEventListener('change',e=>{ if(e.target.files[0]) handleImportFile(e.target.files[0]); e.target.value=''; });

  // Completed view: export + clear
  $('#exportBtn')?.addEventListener('click',exportZip);
  $('#qaReportBtn')?.addEventListener('click',openQaReport);
  $('#clearBtn')?.addEventListener('click',clearCloud);
  $('#histExport')?.addEventListener('click',exportHistoryExcel);
  $('#remExport')?.addEventListener('click',exportRemittance);
  $('#attExport')?.addEventListener('click',exportAttendance);
  $('#gateExport')?.addEventListener('click',exportGateLog);

  // Validator badge (count of pending sales-agent submissions)
  refreshValBadge(); setInterval(refreshValBadge,30000);

  // Superadmin password reset
  $('#resetNow')?.addEventListener('click',resetNow);

  // ---- Dashboard login + access wiring ----
  $('#dashLoginForm')?.addEventListener('submit',async e=>{
    e.preventDefault(); dgErr('#dlErr','');
    const u=$('#dlUser').value.trim(), p=$('#dlPass').value; if(!u||!p)return;
    const btn=$('#dlBtn'); btn.disabled=true; btn.textContent='Signing in…';
    const {data,error}=await dashAuth.auth.signInWithPassword({email:dashEmailFor(u),password:p});
    btn.disabled=false; btn.textContent='Sign in';
    if(error){ dgErr('#dlErr',/invalid/i.test(error.message||'')?'Wrong username or password.':(error.message||'Sign-in failed.')); return; }
    _dashTouch();
    onDashLogin(data.user.email);
  });
  $('#dashPwForm')?.addEventListener('submit',async e=>{
    e.preventDefault(); dgErr('#dpwErr','');
    const a=$('#dpw1').value, b=$('#dpw2').value;
    if(a.length<8){ dgErr('#dpwErr','Password must be at least 8 characters.'); return; }
    if(a!==b){ dgErr('#dpwErr','Passwords do not match.'); return; }
    const btn=$('#dpwBtn'); btn.disabled=true; btn.textContent='Saving…';
    const {error}=await dashAuth.auth.updateUser({password:a});
    btn.disabled=false; btn.textContent='Save password';
    if(error){ dgErr('#dpwErr',error.message); return; }
    if(window.dashUser){ fetch(`${SUPA_URL}/rest/v1/dashboard_users?username=eq.${encodeURIComponent(window.dashUser.username)}`,{method:'PATCH',headers:DH(),body:JSON.stringify({must_change:false,password_changed_at:new Date().toISOString()})}).catch(()=>{}); window.dashUser.must_change=false; hideDashGates(); applyAccess(window.dashUser); }
  });
  $('#dashLogoutBtn')?.addEventListener('click',dashLogout);
  $('#dashChangePw')?.addEventListener('click',()=>{ closePopovers&&closePopovers(); showDashGate('#dashPwGate'); });
  $('#dashChangeName')?.addEventListener('click',()=>{ closePopovers&&closePopovers(); changeMyDisplayName(); });
  $('#dashChangeUser')?.addEventListener('click',()=>{ closePopovers&&closePopovers(); changeMyUsername(); });
  $('#cuCreate')?.addEventListener('click',createDashUser);
  $('#cfCreate')?.addEventListener('click',createFieldUser);
  // Subcontractors panel
  $('#scAddOrg')?.addEventListener('click',createOrg);
  $('#scRefresh')?.addEventListener('click',renderSubcon);
  $('#scCuCreate')?.addEventListener('click',scCreateConsole);
  $('#scCfCreate')?.addEventListener('click',scCreateMobile);
  $('#scWaAdd')?.addEventListener('click',addWorkAccount);
  $('#gcWaAdd')?.addEventListener('click',gcAddWorkAccount);
  startDashAuth();
}
// One confirm for ALL date pickers — changing any date asks to confirm; on confirm it switches, on cancel it reverts.
document.addEventListener('focus', function(e){ const el=e.target; if(el&&el.tagName==='INPUT'&&el.type==='date'&&!el.dataset.noconfirm) el.dataset.cur=el.value||''; }, true);
document.addEventListener('change', function(e){
  const el=e.target;
  if(!el || el.tagName!=='INPUT' || el.type!=='date' || el.dataset.noconfirm) return;
  if(el.dataset.skipconfirm==='1'){ el.dataset.skipconfirm=''; return; }
  const cur=el.dataset.cur||'', picked=el.value||'';
  if(picked===cur) return;
  e.stopImmediatePropagation();
  if(confirm('Change date to '+(picked||'—')+'?')){ el.dataset.cur=picked; el.dataset.skipconfirm='1'; el.dispatchEvent(new Event('change',{bubbles:true})); }
  else { el.value=cur; }
}, true);
document.addEventListener('DOMContentLoaded',init);
