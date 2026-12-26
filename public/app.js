// Little Ledger app. Runs entirely in the browser: answers, plan and unlock state stay on the device.
(function(){
'use strict';
const F=window.LL_FACTS,G=window.LL_GUIDES,K=window.LLCalc;const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(n<0?'-':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const A={},C={},T={};let current=null,isUnlocked=false,R={};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const PREVIEW=3;

// navigation (hash based, so the back button works)
const PAGES=['home','plan','check','guides','numbers','invest','unlock','groups','about'];
function go(id,push){if(!PAGES.includes(id))id='home';document.querySelectorAll('main>section').forEach(s=>s.classList.toggle('on',s.id===id));document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===id));const nb=document.querySelector('#nav button[data-go="'+id+'"]');try{nb&&nb.scrollIntoView({inline:'center',block:'nearest'})}catch(e){}window.scrollTo(0,0);if(push!==false&&location.hash!=='#'+id)history.pushState(null,'','#'+id);window.llTrack&&window.llTrack('view',id)}
function route(){const h=(location.hash||'#home').slice(1).split('?')[0];if(h==='thanks'){$('thanks').style.display='';go('unlock',false)}else go(h,false)}
window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){go(g.dataset.go);return}
 const c=e.target.closest('.chip');if(c){const box=c.parentElement,sc=box.dataset.scope,st=sc==='c'?C:sc==='t'?T:A;box.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===c));st[box.dataset.q]=c.dataset.v;if(box.dataset.q==='stage'||box.dataset.q==='join')setDateLabel();return}
 const gd=e.target.closest('[data-guide]');if(gd){openGuide(gd.dataset.guide);return}});
function setDateLabel(){$('datelabel').textContent=A.stage==='born'?(A.join==='adoption'?'Placement date':'Birth date'):(A.join==='adoption'?'Expected placement date':'Due date')}
['state','tstate'].forEach(id=>{$(id).innerHTML='<option value="">Choose…</option>'+window.LL_STATES.map(s=>'<option>'+esc(s)+'</option>').join('')});

// plan engine
function dayDiff(a,b){return Math.round((b-a)/864e5)}
const STAGE=Object.fromEntries(window.LL_STAGES);
const CTC_BY_YEAR={2025:2200,2026:2200,2027:2300};
const ctcFor=y=>CTC_BY_YEAR[y]||CTC_BY_YEAR[2027];
function fv(k){const f=F[k];if(!f)return'';if(typeof f.v==='number')return(k==='ins_employer'||k==='ins_market')?f.v+' days':fmt(f.v);return f.txt}
function fill(s){return String(s==null?'':s).replace(/\{(\w+)\}/g,(m,k)=>F[k]?fv(k):m)}
function matches(g,a){if(!g.need)return true;return Object.entries(g.need).every(([k,v])=>Array.isArray(v)?v.includes(a[k]):a[k]===v)}
function buildPlan(a){
 const birth=new Date(a.bdate+'T12:00:00'),today=new Date();today.setHours(12,0,0,0);const age=dayDiff(birth,today);
 const tasks=G.filter(g=>{if(g.when===null||!matches(g,a))return false;
  if(g.id==='trump'){const y=birth.getFullYear();if(y<2025||y>2028)return false}
  if(typeof g.expires==='number'&&age>g.expires)return false;
  if(a.stage!=='expecting'&&g.stage==='pregnancy')return age<=30;return true}).map(g=>{
  let due;if(g.when==='tax'){due=new Date(birth.getFullYear()+1,1,1);while(due<today&&dayDiff(due,today)>300)due=new Date(due.getFullYear()+1,1,1)}else due=new Date(birth.getTime()+g.when*864e5);
  if(g.id==='insurance'){const d=a.ins==='market'||a.work==='self'?60:30;due=new Date(birth.getTime()+d*864e5)}
  return {id:g.id,t:fill(g.t),stage:g.stage,due:due.toISOString().slice(0,10),done:false}}).sort((x,y)=>x.due.localeCompare(y.due));
 const firstTY=Math.max(birth.getFullYear(),today.getFullYear()-1);const money=[];
 if(tasks.find(t=>t.id==='trump'))money.push(['Baby account deposit (one time)',F.trump_seed?F.trump_seed.v:1000]);
 money.push(['Child Tax Credit on your '+firstTY+' return',ctcFor(firstTY)]);
 if(a.care==='paid'&&a.work==='employer')money.push(['Tax saved with a dependent care FSA, 22% bracket',Math.round(K.FSA_MAX*(0.22+K.FICA))]);
 if(a.join==='adoption'&&F.adoption)money.push(['Adoption credit (up to)',F.adoption.v]);
 const notes=[];
 if(a.life==='work')notes.push('Work life insurance usually ends when you leave the job. A term policy of your own keeps the family covered.');
 const state=a.state&&window.LLState?window.LLState.lines(a.state,a):[];
 return {a,tasks,money,notes,state,created:Date.now()};
}
function statusOf(t){const today=new Date().toISOString().slice(0,10);if(t.done)return['done','Done'];const d=dayDiff(new Date(today),new Date(t.due));if(d<0)return['due',d<-60?'Catch up':'Overdue '+(-d)+'d'];if(d<=14)return['due','Due in '+d+'d'];return['',new Date(t.due+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})]}
function taskRow(t){const [cls,lab]=statusOf(t);return `<div class="task ${t.done?'done':''}"><input type="checkbox" data-task="${esc(t.id)}" ${t.done?'checked':''} aria-label="Mark done"><div><div class="tt" data-guide="${esc(t.id)}">${esc(t.t)}</div><span class="pill ${cls}">${esc(lab)}</span></div></div>`}
function previewIds(){const ids=new Set(['insurance','ssn','trump']);if(current)current.tasks.filter(t=>!t.done).slice(0,PREVIEW).forEach(t=>ids.add(t.id));return ids}
function renderPlan(p,el){
 const total=p.money.reduce((s,m)=>s+m[1],0),open=p.tasks.filter(t=>!t.done);
 const head=`<div class="card"><span class="pill">Your plan</span><h2 style="margin-top:8px">Money worth claiming in your first year: <span class="ok">${fmt(total)}+</span></h2><div class="muted">${p.money.map(m=>esc(m[0])+': '+fmt(m[1])).join(' · ')}</div><p class="muted" style="margin-bottom:0">${p.tasks.length} tasks from ${p.a.stage==='expecting'?'now':'today'} to age 18. Saved on this device.</p></div>`;
 if(!isUnlocked){
  const first=open.slice(0,PREVIEW),rest=open.slice(PREVIEW);
  el.innerHTML=head+`<div class="card"><h3>Do these first</h3>${first.map(taskRow).join('')}</div>
  <div class="card lockcard"><h3>${rest.length} more dated tasks in your plan</h3><div class="lockrow">${rest.slice(0,4).map(t=>'<div class="task"><input type="checkbox" disabled><div><div class="tt">'+esc(t.t)+'</div></div></div>').join('')}</div>
  <p class="muted">Unlock every task to age 18 with step-by-step guides, a calendar file with every deadline, your family's own numbers and the printable binder.</p><button class="btn coral" data-go="unlock">Unlock for $39</button></div>
  ${stateTeaser(p)}
  <div class="card lockcard"><h3>Year by year to 18</h3><p class="muted" style="margin-top:0">Every birthday from 1 to 18 with what to do that year: kindergarten costs, savings pace, the last child care tax years, a teen's first account, college aid and the adult papers at 18.</p></div>
  <div class="card" id="planmail"></div>
  <div class="row"><button class="btn alt" id="editplan">Change my answers</button></div>`;
  leadForm($('planmail'),'steps');
 }else{
  const soon=open.filter(t=>dayDiff(new Date(),new Date(t.due+'T12:00:00'))<=365);
  const byStage=window.LL_STAGES.map(([k,lab])=>[lab,p.tasks.filter(t=>t.stage===k)]).filter(x=>x[1].length);
  el.innerHTML=head+`<div class="card"><h3>Do these first</h3>${open.slice(0,3).map(taskRow).join('')||'<p class="muted">All done. Nice work.</p>'}</div>
  <div class="card"><div class="row" style="justify-content:space-between"><div><h3>Put every deadline in your calendar</h3><p class="muted" style="margin:0">One file with every open task and a reminder 3 days before each. Works with iPhone, Google and Outlook calendars.</p></div><button class="btn" id="icsbtn">Download calendar</button></div><p class="muted" id="icsmsg" style="margin-bottom:0"></p></div>
  ${soon.length?'<div class="card"><h3>Next 12 months</h3>'+timeline(p,soon)+'</div>':''}
  <div class="card"><h3>Every task, by stage</h3>${byStage.map(([lab,ts])=>'<h3 style="margin-top:16px;font-size:15px;color:var(--acc)">'+esc(lab)+'</h3>'+ts.map(taskRow).join('')).join('')}</div>
  ${stateCard(p)}
  <div class="card"><h3>Year by year to 18</h3><p class="muted" style="margin-top:0">Tap a year. Tasks from your plan plus a short birthday check-up.</p>${yearsView(p)}</div>
  <div class="card"><div class="row" style="justify-content:space-between"><div><h3>Invest for your child</h3><p class="muted" style="margin:0">Which accounts to use, and what 98 years of real market history say about your monthly amount.</p></div><button class="btn" data-go="invest">Open Invest</button></div></div>
  ${p.notes.length?'<div class="card"><h3>For your situation</h3>'+p.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+'</div>':''}
  <div class="card"><h3>Your family's numbers</h3><p class="muted">Work out your tax credits, child care choice, budget and insurance, then download your binder.</p><button class="btn coral" data-go="numbers">Open my numbers</button></div>
  <div class="row"><button class="btn alt" id="editplan">Change my answers</button></div>`;
  $('icsbtn').onclick=()=>saveFile('little-ledger-plan.ics',buildICS(p),'text/calendar',$('icsmsg'));
 }
 el.querySelectorAll('input[data-task]').forEach(cb=>cb.addEventListener('change',()=>{p.tasks.filter(x=>x.id===cb.dataset.task).forEach(t=>t.done=cb.checked);savePlanLocal(p);renderPlan(p,el)}));
 $('editplan').onclick=()=>{$('qcard').style.display='';$('qcard').scrollIntoView({behavior:'smooth'})};
}
function stateLine(l){return '<p><b>'+esc(l.h)+'.</b> '+esc(l.t)+(l.url&&l.lab?' <a href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(l.lab)+'</a>':'')+'</p>'}
function stateCard(p){const L=p.state||(p.a.state&&window.LLState?window.LLState.lines(p.a.state,p.a):[]);if(!L.length)return'';
 return '<div class="card"><h3>Your state: '+esc(p.a.state)+'</h3>'+L.map(stateLine).join('')+'<p class="tiny">State rules checked '+esc((window.LL_STATE_META||{}).checked||'')+'. Amounts are for the 2026 tax year unless noted; confirm on your state\'s site before you file.</p></div>'}
function stateTeaser(p){const L=p.state||(p.a.state&&window.LLState?window.LLState.lines(p.a.state,p.a):[]);if(!L.length)return'';
 return '<div class="card lockcard"><h3>Your state: '+esc(p.a.state)+'</h3>'+stateLine(L[0])+'<p class="muted">'+(L.length-1)+' more '+esc(p.a.state)+' rules in the full plan: '+L.slice(1).map(l=>esc(/^Medicaid/.test(l.h)?l.h:l.h.charAt(0).toLowerCase()+l.h.slice(1))).join(', ')+'.</p><button class="btn coral" data-go="unlock">Unlock for $39</button></div>'}
function yearsView(p){const b=new Date(p.a.bdate+'T12:00:00'),now=new Date(),Y=window.LL_YEARLY||{};
 const ageNow=Math.max(0,Math.floor(dayDiff(b,now)/365.25));let h='';
 for(let y=0;y<=18;y++){const from=new Date(b);from.setFullYear(b.getFullYear()+y);const to=new Date(b);to.setFullYear(b.getFullYear()+y+1);
  const ts=p.tasks.filter(t=>{const d=new Date(t.due+'T12:00:00');return y===0?d<to:y===18?d>=from:(d>=from&&d<to)});
  const items=(Y[y]||[]);if(!ts.length&&!items.length)continue;
  const lab=y===0?(p.a.stage==='expecting'?'Pregnancy and year 1':'Year 1 (birth to 1st birthday)'):'Age '+y+' ('+from.getFullYear()+')';
  h+='<details class="yr"'+(y===ageNow?' open':'')+'><summary>'+esc(lab)+(y===ageNow?' <span class="pill">This year</span>':'')+' <span class="muted">'+(ts.length?ts.length+' task'+(ts.length>1?'s':''):'')+'</span></summary>'+ts.map(taskRow).join('')+(items.length?'<div class="yrcheck"><b>Birthday check-up</b><ul>'+items.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul></div>':'')+'</details>'}
 return h}
function timeline(p,list){
 const now=Date.now(),ds=list.map(t=>new Date(t.due+'T12:00:00').getTime()),min=Math.min(now,...ds),max=Math.max(...ds,now+864e5),span=Math.max(max-min,864e5);
 const W=820,H=40+list.length*26;let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Task timeline"><line x1="20" y1="20" x2="${W-20}" y2="20" stroke="#e9dfd1" stroke-width="2"/>`;
 const mark=(ms,lab,col)=>{if(ms<min||ms>max)return'';const x=20+(ms-min)/span*(W-260);return `<line x1="${x}" y1="10" x2="${x}" y2="${H-6}" stroke="${col}" stroke-dasharray="4 4"/><text x="${x+4}" y="14" font-size="12" fill="${col}">${lab}</text>`};
 s+=mark(new Date(p.a.bdate+'T12:00:00').getTime(),p.a.stage==='expecting'?'Due':'Birth','#e8836b')+mark(now,'Today','#5c6b66');
 list.forEach((t,i)=>{const x=20+(new Date(t.due+'T12:00:00').getTime()-min)/span*(W-260),y=40+i*26;s+=`<circle cx="${x}" cy="${y}" r="6" fill="${t.done?'#bbb':'#2f5d50'}"/><text x="${x+12}" y="${y+4}" font-size="13" fill="#1f3d35">${esc(t.t.length>38?t.t.slice(0,36)+'…':t.t)}</text>`});
 return s+'</svg>'}
function savePlanLocal(p){store.set('ll_plan',{a:p.a,done:p.tasks.filter(t=>t.done).map(t=>t.id),created:p.created})}
function restoreAnswers(a){Object.assign(A,a);document.querySelectorAll('#qcard .chips').forEach(box=>{const v=a[box.dataset.q];box.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c.dataset.v===v))});$('bdate').value=a.bdate||'';$('state').value=a.state||'';setDateLabel()}
$('makeplan').onclick=()=>{
 A.bdate=$('bdate').value;A.state=$('state').value;
 const need=['stage','join','bdate','state','ins','hdhp','work','filing','care','life','will','efund'].filter(k=>!A[k]);
 if(need.length){$('qmsg').textContent='Answer every question first ('+need.length+' left).';return}
 if(A.stage==='born'&&dayDiff(new Date(A.bdate+'T12:00:00'),new Date())>6570){$('qmsg').textContent='Little Ledger plans for children under 18.';return}
 if(A.stage==='expecting'&&dayDiff(new Date(),new Date(A.bdate+'T12:00:00'))>300){$('qmsg').textContent='Check the due date: it is more than 10 months away.';return}
 $('qmsg').textContent='';const prev=store.get('ll_plan');current=buildPlan(Object.assign({},A));
 if(prev&&prev.a&&prev.a.bdate===A.bdate){const d=new Set(prev.done||[]);current.tasks.forEach(t=>{if(d.has(t.id))t.done=true})}
 savePlanLocal(current);window.llTrack&&window.llTrack('plan_made',A.stage||'');$('qcard').style.display='none';renderPlan(current,$('planout'));prefillNumbers();renderGuideList();$('planout').scrollIntoView({behavior:'smooth'})};

// files
function icsEsc(s){return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n')}
function foldICS(l){const out=[];let s=l;while(s.length>73){out.push(s.slice(0,73));s=' '+s.slice(73)}out.push(s);return out.join('\r\n')}
function buildICS(p){const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Little Ledger//Baby money plan//EN','CALSCALE:GREGORIAN','X-WR-CALNAME:Little Ledger baby money plan'];
 p.tasks.filter(t=>!t.done).forEach(t=>{const g=G.find(x=>x.id===t.id)||{},d=t.due.replace(/-/g,''),nd=new Date(new Date(t.due+'T12:00:00').getTime()+864e5).toISOString().slice(0,10).replace(/-/g,'');
  const desc=fill(g.why||'')+'\n\nHow:\n'+(g.steps||[]).map((s,i)=>(i+1)+'. '+fill(s)).join('\n')+(g.watch?'\n\nWatch out: '+fill(g.watch):'')+'\n\nFrom your Little Ledger plan: https://wealthrxai.github.io/little-ledger/ Education, not advice.';
  L.push('BEGIN:VEVENT','UID:'+t.id+'-'+d+'@littleledger.wealthrx.ai','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+nd,'SUMMARY:'+icsEsc('Little Ledger: '+t.t),'DESCRIPTION:'+icsEsc(desc),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(t.t),'TRIGGER:-P3D','END:VALARM','END:VEVENT')});
 L.push('END:VCALENDAR');return L.map(foldICS).join('\r\n')+'\r\n'}
function saveFile(name,data,type,msg){try{const url=URL.createObjectURL(new Blob([data],{type:type+';charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);if(msg)msg.textContent='Downloading '+name+'.'}catch(e){if(msg)msg.textContent='Your browser blocked the download. Try again in Safari or Chrome.'}}

// guides (titles visible; full text in the preview for your first steps and the $1,000 guides)
function whenLabel(g){if(g.when==='tax')return'At tax time';if(g.when===null)return'Any time';return(STAGE[g.stage]||'')}
function guideHTML(g){const facts=(g.facts||[]).map(k=>F[k]?`<p class="fact">${esc(F[k].txt)}${/^https:\/\//.test(F[k].src||'')?' <a href="'+esc(F[k].src)+'" target="_blank" rel="noopener">Source</a>':''} · checked ${esc(F[k].checked||'')}</p>`:'').join('');
 return `<div class="card"><span class="pill">${esc(whenLabel(g))}</span><h2 style="margin-top:8px">${esc(fill(g.t))}</h2><p>${esc(fill(g.why))}</p><h3>How</h3><ol class="steps">${g.steps.map(s=>'<li>'+esc(fill(s))+'</li>').join('')}</ol><div class="watch"><b>Watch out:</b> ${esc(fill(g.watch))}</div>${facts}</div>`}
function canRead(id){return isUnlocked||previewIds().has(id)}
function renderGuideList(){$('glist').innerHTML=window.LL_STAGES.map(([k,lab])=>{const gs=G.filter(g=>g.stage===k);if(!gs.length)return'';return `<h2 style="grid-column:1/-1;margin:14px 0 0">${esc(lab)}</h2>`+gs.map(g=>`<div class="card g" data-guide="${esc(g.id)}"><h3>${canRead(g.id)?'':'🔒 '}${esc(fill(g.t))}</h3><p class="muted">${esc(fill(g.why).split('. ')[0])}.</p></div>`).join('')}).join('')}
function openGuide(id){const g=G.find(x=>x.id===id);if(!g)return;go('guides');
 $('gview').innerHTML=(canRead(id)?guideHTML(g):`<div class="card lockcard"><span class="pill">${esc(whenLabel(g))}</span><h2 style="margin-top:8px">${esc(fill(g.t))}</h2><p>${esc(fill(g.why))}</p><p class="muted">The step-by-step how-to, what to watch out for and the official sources are in the full plan.</p><button class="btn coral" data-go="unlock">Unlock for $39</button></div>`)+'<p><button class="btn alt sm" id="gclose">All guides</button></p>';
 $('gclose').onclick=()=>{$('gview').innerHTML=''};window.scrollTo(0,0)}

// $1,000 checker
$('runcheck').onclick=()=>{const d=$('cdate').value,el=$('cres');window.llTrack&&window.llTrack('check_run');
 if(!d||!C.cit||!C.cssn){el.innerHTML='<div class="card"><p class="muted">Answer all three questions.</p></div>';return}
 const y=+d.slice(0,4),inWin=y>=2025&&y<=2028;let h='';
 if(!inWin&&y<2025){const age=new Date().getFullYear()-y;h=`<div class="card"><p class="big no">Not the $1,000. It's for babies born 2025 through 2028.</p><p>Your child can still have a Trump Account (any child under 18 with an SSN), with up to ${F.trump_limit?fmt(F.trump_limit.v):'$5,000'} a year from family.</p>${age<=10&&F.dell?'<p><b>Possible $250:</b> '+esc(F.dell.txt)+' <a href="'+esc(F.dell.src)+'" target="_blank" rel="noopener">Source</a></p>':''}</div>`}
 else if(!inWin)h='<div class="card"><p class="big no">Not under current law. The $1,000 covers births through December 31, 2028.</p></div>';
 else if(C.cit==='no')h='<div class="card"><p class="big no">The $1,000 requires a US-citizen child.</p><p>The Child Tax Credit may still apply if your child has an SSN.</p></div>';
 else{const ready=C.cssn==='yes';h=`<div class="card"><p class="big ok">${C.cit==='unsure'?'Likely yes, if your baby is a US citizen.':'Yes. Your baby qualifies for the $1,000.'}</p><p>${esc(F.trump_seed.txt)}</p>
  ${ready?'<p><b>You can claim it now.</b> Your baby\'s account is likely already open: claim it, then elect the $1,000.</p>':'<p><b>First step:</b> '+(C.cssn==='soon'?'wait for the Social Security card (usually 2 to 4 weeks), then claim.':'get your baby a Social Security number.')+'</p>'}
  ${guideHTML(G.find(g=>g.id==='trump'))}<a class="btn" href="https://www.irs.gov/TrumpAccounts" target="_blank" rel="noopener">Open the IRS Trump Accounts page</a> ${ready?'':'<button class="btn alt" data-guide="ssn">SSN guide</button>'}</div>
  <div class="card"><h3>What else is on your list?</h3><p class="muted">Most new parents have 25+ money tasks with deadlines in the first years. See yours in 2 minutes.</p><button class="btn coral" data-go="plan">Start my plan</button></div>`}
 el.innerHTML=h+'<div class="card" id="checkmail"></div>';leadForm($('checkmail'),'steps')};

// numbers
const v=id=>{const e=$(id);return e?(e.type==='number'?(+e.value||0):e.value):0};
const SETUP_IDS=['s_status','s_agi','s_earned','s_kids','s_state','s_care','s_carekids','s_fsa','s_take','s_leavepay','s_weeks','s_bills','s_baby','s_sav','s_save','s_inc','s_pct','s_debt','s_col','s_inv','s_have','s_age','pa_n','pa_p','pa_d','pa_o','pa_net','pb_n','pb_p','pb_d','pb_o','pb_net','s_goal','s_start','s_rate','mm','m0','mr'];
function prefillNumbers(){if(!current||store.get('ll_setup'))return;const a=current.a;$('s_status').value={joint:'mfj',single:'hoh'}[a.filing]||'mfj';if(a.care!=='paid')$('s_care').value=0;if(a.work!=='employer')$('s_fsa').value='no';$('s_age').value=Math.max(0,Math.floor(dayDiff(new Date(a.bdate+'T12:00:00'),new Date())/365.25))}
function loadInputs(){const s=store.get('ll_setup');if(!s)return;SETUP_IDS.forEach(id=>{if(s[id]!=null&&$(id))$(id).value=s[id]})}
function saveInputs(){const s={};SETUP_IDS.forEach(id=>{s[id]=$(id).value});store.set('ll_setup',s)}
function runNumbers(){
 const status=v('s_status'),agi=v('s_agi'),earned=v('s_earned'),kids=v('s_kids'),stateRate=v('s_state')/100;
 const care=K.childCare({status,agi,cost:v('s_care'),kids:v('s_carekids'),fsa:v('s_fsa')==='yes',stateRate});
 const useFsa=v('s_care')>0&&care.fsa&&care.best===care.fsa;
 const ctc=K.childTaxCredit({status,agi:useFsa?agi-care.fsa.fsaAmount:agi,earned,kids,otherCredits:v('s_care')>0&&care.best===care.credit?care.credit.save:0});R.ctc=ctc;R.care=care;
 const y27=current&&+current.a.bdate.slice(0,4)>=2027;
 $('o_ctc').innerHTML=kids<1?'<p class="muted">Add at least one child under 17.</p>':`<div class="kv"><div><div class="k">Credit you can use</div><div class="v ok">${fmt(ctc.total)}</div></div><div><div class="k">Lowers your tax by</div><div class="v">${fmt(ctc.nonref)}</div></div><div><div class="k">Comes back as refund</div><div class="v">${fmt(ctc.refund)}</div></div><div><div class="k">Federal tax before credits</div><div class="v">${fmt(ctc.tax)}</div></div></div>
 ${ctc.phaseReduction>0?'<p class="muted">Your income is above the '+fmt(K.CTC.phaseStart[ctc.status])+' limit, which lowers the credit by '+fmt(ctc.phaseReduction)+'.</p>':''}${ctc.lost>0?'<div class="verdict">'+fmt(ctc.lost)+' of the credit is out of reach at this income: the refundable part is capped at '+fmt(K.CTC.refundable)+' per child and at 15% of earnings above $2,500.</div>':'<div class="verdict">You can use the full '+fmt(ctc.allowed)+'. Your baby needs a Social Security number by the tax filing deadline, and at least one parent on the return needs one too.</div>'}
 ${y27?'<p class="muted">Your baby arrives in '+esc(current.a.bdate.slice(0,4))+', so your first return with the credit is for that year. For 2027 the IRS raised the credit to $2,300 per child, with up to $1,800 refundable.</p>':''}<p class="tiny">${esc(ctc.note)} <a href="${K.SOURCES.ctc}" target="_blank" rel="noopener">IRS source</a></p>`;
 $('o_care').innerHTML=v('s_care')<=0?'<p class="muted">No paid child care entered, so neither applies yet. Come back when care starts.</p>':`<div class="kv"><div><div class="k">Child care credit only</div><div class="v">${fmt(care.credit.save)}</div></div>${care.fsa?'<div><div class="k">Dependent care FSA</div><div class="v">'+fmt(care.fsa.save)+'</div></div>':''}<div><div class="k">Your credit rate</div><div class="v">${Math.round(care.rate*100)}%</div></div></div>
 <div class="verdict">${care.fsa?('Better for you: <b>'+esc(care.best.label)+'</b>, by about '+fmt(care.diff)+' a year.'+(care.best===care.fsa?' Elect '+fmt(care.fsa.fsaAmount)+' at work. You usually can\'t also claim the credit on the same dollars.':' Skip the FSA and claim the credit on Form 2441.')):'Your credit: about '+fmt(care.credit.save)+' a year, claimed on Form 2441. If your job adds a dependent care FSA, run this again.'}</div>
 <p class="tiny">Credit: ${Math.round(care.rate*100)}% of ${fmt(care.credit.expense)} in care costs${care.credit.capped?', capped by your federal tax':''}.${care.fsa?' FSA: '+fmt(care.fsa.fsaAmount)+' paid before federal tax, Social Security and Medicare'+(care.fsa.stateRate?' and state tax':'')+'.':''} 2026 rules: the credit covers up to ${fmt(K.CDCC.limitOne)} of care for one child or ${fmt(K.CDCC.limitTwo)} for two or more, at 20% to 50% depending on income, and doesn't come back as a refund. FSA money lowers the credit's limit dollar for dollar. <a href="${K.SOURCES.cdcc}" target="_blank" rel="noopener">IRS source</a></p>`;
 const lb=K.leaveBudget({weeks:v('s_weeks'),bills:v('s_bills'),baby:v('s_baby'),takeHome:v('s_take'),leaveIncome:v('s_leavepay'),savings:v('s_sav'),careAfter:v('s_care')/12});R.leave=lb;
 $('o_leave').innerHTML=`<div class="kv"><div><div class="k">Short each month on leave</div><div class="v">${fmt(lb.monthlyGapOnLeave)}</div></div><div><div class="k">Total leave gap</div><div class="v ${lb.covered?'ok':'no'}">${fmt(lb.gap)}</div></div><div><div class="k">Left each month after leave</div><div class="v ${lb.after<0?'no':''}">${fmt(lb.after)}</div></div></div>
 <div class="verdict">${lb.gap===0?'Your leave pay covers your bills and baby costs.':lb.covered?'Your savings cover the leave gap, with '+fmt(lb.leftAfter)+' left over. Set aside '+fmt(lb.gap)+' now so it isn\'t spent.':'Your savings fall '+fmt(lb.short)+' short of the leave gap. Close it by saving more before the birth, a shorter unpaid stretch, or state paid leave if your state has it.'}${lb.after<0?' After leave you\'d be '+fmt(-lb.after)+' short every month, so trim costs or plan child care carefully.':''}</div>
 <p class="tiny">${lb.months.toFixed(1)} months of leave. Uses take-home pay (after tax). After leave includes child care of ${fmt(lb.careAfter)} a month. Doesn't include one-time birth bills: plan for your health plan's out-of-pocket maximum separately.</p>`;
 const ess=v('s_bills')+v('s_baby')+v('s_care')/12;const ef=K.emergencyFund({monthly:ess,savings:Math.max(0,v('s_sav')-lb.gap),monthlySave:v('s_save')});R.ef=ef;
 const mo=x=>x===0?'Reached':x==null?'Add a monthly amount':x+' months';
 $('o_ef').innerHTML=`<div class="kv"><div><div class="k">3-month target</div><div class="v">${fmt(ef.t3)}</div></div><div><div class="k">6-month target</div><div class="v">${fmt(ef.t6)}</div></div><div><div class="k">Time to 3 months</div><div class="v">${mo(ef.to3)}</div></div><div><div class="k">Time to 6 months</div><div class="v">${mo(ef.to6)}</div></div></div>
 <p class="tiny">Essential spending: ${fmt(ess)} a month (bills, baby costs and child care). Counts savings left after covering the leave gap (${fmt(ef.have)}). Keep it in an FDIC-insured high-yield savings account. Build this before investing for the baby.</p>`;
 const yrs=Math.max(0,18-v('s_age'));const li=K.lifeInsurance({income:v('s_inc'),years:yrs,replacePct:v('s_pct')/100,debts:v('s_debt'),college:v('s_col'),kids:Math.max(1,kids),savings:v('s_inv'),existing:v('s_have')});R.life=li;
 $('o_life').innerHTML=`<div class="kv"><div><div class="k">Total need</div><div class="v">${fmt(li.need)}</div></div><div><div class="k">Already covered</div><div class="v">${fmt(li.have)}</div></div><div><div class="k">Coverage to look at</div><div class="v ok">${li.gap>0?fmt(li.rounded):'None'}</div></div><div><div class="k">Term length</div><div class="v">${li.term} years</div></div></div>
 <div class="verdict">${li.gap>0?'Look at about '+fmt(li.rounded)+' of level term life insurance for '+li.term+' years on this parent, and compare quotes from at least three insurers. Work coverage usually ends when you leave the job.':'Your savings and current coverage meet this estimate. Re-check after a raise, a new home or another child.'}</div>
 <p class="tiny">Need = ${v('s_pct')}% of income × ${yrs} years until the youngest turns 18 (${fmt(li.replace)}) + debts (${fmt(li.debts)}) + college (${fmt(li.college)}) + ${fmt(li.final)} final costs, minus savings and coverage you have. Run it again for the other parent. A stay-at-home parent needs coverage too: use the cost of child care and housework as the income.</p>`;
 const pc=K.planCompare([{name:v('pa_n')||'Plan A',premium:v('pa_p'),deductible:v('pa_d'),oop:v('pa_o'),network:v('pa_net')},{name:v('pb_n')||'Plan B',premium:v('pb_p'),deductible:v('pb_d'),oop:v('pb_o'),network:v('pb_net')}]);R.plan=pc;
 $('o_plan').innerHTML=`<table class="cmp"><tr><th>Yearly cost</th>${pc.plans.map(p=>'<th>'+esc(p.name)+'</th>').join('')}</tr><tr><td>Healthy year (premiums only)</td>${pc.plans.map(p=>'<td>'+fmt(p.low)+'</td>').join('')}</tr><tr><td>Typical first year (premiums + deductible)</td>${pc.plans.map(p=>'<td><b>'+fmt(p.typical)+'</b></td>').join('')}</tr><tr><td>Worst case (premiums + out-of-pocket max)</td>${pc.plans.map(p=>'<td>'+fmt(p.worst)+'</td>').join('')}</tr><tr><td>Pediatrician in network</td>${pc.plans.map(p=>'<td>'+(p.network?'Yes':'<span class="no">No</span>')+'</td>').join('')}</tr></table>
 <div class="verdict">Lower cost for a typical first year: <b>${esc(pc.best.name)}</b>${pc.plans.every(p=>p.network)?'':' (among plans with your pediatrician)'}. Add your baby within 30 days of birth (60 for marketplace plans).</div>
 <p class="tiny">Well-baby visits and vaccines are covered without cost-sharing on most plans, so a healthy year costs only premiums. A parent's own care in the same plan year shares the family deductible.</p>`;
 const sg=K.savingsGoal({target:v('s_goal'),age:v('s_age'),rate:+v('s_rate'),start:v('s_start')});R.goal=sg;
 $('o_goal').innerHTML=`<div class="kv"><div><div class="k">Save each month</div><div class="v ok">${fmt(sg.monthly)}</div></div><div><div class="k">For</div><div class="v">${Math.round(sg.months/12*10)/10} years</div></div><div><div class="k">You put in</div><div class="v">${fmt(sg.putIn)}</div></div></div>
 <p class="tiny">Monthly deposits at a steady ${Math.round(+v('s_rate')*100)}% a year, no fees or taxes. Real returns vary and can be negative. A 529 suits school costs; the Trump Account suits long-term money. Gifts from family lower what you need to save.</p>`;
 const m=v('mm'),p0=v('m0'),r=+v('mr');const at18=K.fv(p0,m,r,216);let age=18,w=at18;while(w<1e6&&age<100){w*=1+r;age++}const at65=at18*Math.pow(1+r,47),real65=at65/Math.pow(1.03,65);
 $('mout').innerHTML=`<div class="kv"><div><div class="k">At 18</div><div class="v">${fmt(at18)}</div></div><div><div class="k">At 65, left alone</div><div class="v ok">${fmt(at65)}</div></div><div><div class="k">At 65, in today's dollars</div><div class="v">${fmt(real65)}</div></div><div><div class="k">Passes $1 million</div><div class="v">${w>=1e6&&age<100?'at age '+age:'not by 100'}</div></div></div><p class="tiny">You put in ${fmt(p0+m*216)} in total. "Today's dollars" assumes 3% yearly inflation. Illustration only: real returns change every year and can be negative, and taxes or withdrawals lower the result. A Trump Account follows IRA rules after 18.</p>`;
 saveInputs();
}
document.addEventListener('input',e=>{if(isUnlocked&&e.target.closest&&e.target.closest('#numOpen'))runNumbers()});
document.addEventListener('change',e=>{if(isUnlocked&&e.target.closest&&e.target.closest('#numOpen'))runNumbers()});
$('runchoose').onclick=()=>{const st=$('tstate').value,out=$('tout');if(!T.goal||!T.elig){out.innerHTML='<p class="muted">Answer both questions.</p>';return}
 const pick=[];if(T.elig==='yes')pick.push(['Trump Account','Claim the $1,000 here first. Money stays in US index funds until 18, then follows IRA rules.']);
 if(T.goal!=='any')pick.push(['529 plan','Grows tax-free for school costs. Best home for college money and grandparent gifts.']);
 if(T.goal==='any')pick.push(['Custodial account (UTMA/UGMA)','Flexible, but it becomes your child\'s money at 18 or 21 and counts more on college aid forms.']);
 if(T.goal==='any'&&T.elig==='yes')pick.push(['Why both?','The Trump Account holds the $1,000 seed. The custodial account holds money you may want them to use before retirement age.']);
 const stn=st&&window.LLState?window.LLState.line529(st)||'':'';
 out.innerHTML='<div style="margin-top:12px">'+pick.map(p=>`<div class="card" style="margin:8px 0"><h3>${esc(p[0])}</h3><p class="muted" style="margin:0">${esc(p[1])}</p></div>`).join('')+(stn?'<p class="muted">'+esc(stn)+'</p>':'')+'<button class="btn alt" data-guide="chooser">Read the full guide</button></div>'};

// binder
function binderHTML(){runNumbers();const p=current,today=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
 const row=(a,b)=>'<tr><td>'+esc(a)+'</td><td><b>'+esc(b)+'</b></td></tr>',lines=n=>Array.from({length:n},()=>'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>').join('');
 const tasks=p?p.tasks.map(t=>'<tr><td>'+(t.done?'☑':'☐')+'</td><td>'+esc(new Date(t.due+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}))+'</td><td>'+esc(t.t)+'</td></tr>').join(''):'<tr><td colspan="3">Make your plan in Little Ledger, then download the binder again to include your dated tasks.</td></tr>';
 const c=R.care,ct=R.ctc,lb=R.leave,ef=R.ef,li=R.life,pc=R.plan,sg=R.goal;
 return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Family Money Binder · Little Ledger</title><style>body{font:14px/1.5 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1f3d35;max-width:760px;margin:24px auto;padding:0 18px}h1{font-size:28px;margin:0}h2{font-size:19px;border-bottom:2px solid #2f5d50;padding-bottom:4px;margin-top:30px;page-break-after:avoid}table{width:100%;border-collapse:collapse;margin:8px 0}td,th{border:1px solid #d9cfc0;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eef5f1}.cover{background:#faf3ea;border-radius:14px;padding:22px;margin-bottom:10px}.muted{color:#5c6b66;font-size:12.5px}.sec{page-break-inside:avoid}.pb{page-break-before:always}button{font:inherit;padding:8px 14px;border-radius:10px;border:0;background:#2f5d50;color:#fff;cursor:pointer}@media print{.noprint{display:none}body{margin:0}}</style></head><body>
 <p class="noprint"><button onclick="window.print()">Print or save as PDF</button></p>
 <div class="cover"><div class="muted">Little Ledger</div><h1>Family Money Binder</h1><p>${p?(p.a.stage==='expecting'?'Baby due ':'Baby born ')+esc(new Date(p.a.bdate+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}))+' · '+esc(p.a.state||''):''}</p><p class="muted">Made ${esc(today)}. Tax figures use 2026 rules. Education, not personal financial, tax or legal advice.</p></div>
 <div class="sec"><h2>Your numbers</h2><table>${row('Child Tax Credit (2026 rules)',fmt(ct.total)+' ('+fmt(ct.refund)+' as refund)')}${v('s_care')>0?row('Child care: better choice',c.best.label+', about '+fmt(c.best.save)+' a year'):''}${row('Leave gap to cover',fmt(lb.gap)+(lb.covered?' (savings cover it)':' ('+fmt(lb.short)+' short)'))}${row('Emergency fund target','3 months '+fmt(ef.t3)+' · 6 months '+fmt(ef.t6))}${row('Term life to look at (this parent)',li.gap>0?fmt(li.rounded)+' for '+li.term+' years':'Covered by current estimate')}${row('Health plan for baby (typical first year)',pc.best.name)}${row('Monthly saving for the '+fmt(sg.target)+' goal',fmt(sg.monthly))}</table><p class="muted">Re-run your numbers at littleledger.wealthrx.ai after a raise, a move or another child.</p></div>
 <div class="sec"><h2>Your dated plan</h2><table><tr><th></th><th>Due</th><th>Task</th></tr>${tasks}</table></div>${(p&&p.a&&p.a.state&&window.LLState)?'<div class="sec"><h2>Your state: '+esc(p.a.state)+'</h2>'+window.LLState.lines(p.a.state,p.a).map(l=>'<p><b>'+esc(l.h)+'.</b> '+esc(l.t)+(l.url?' '+esc(l.url):'')+'</p>').join('')+'</div>':''}
 <div class="sec pb"><h2>Call HR the week your baby is born</h2><p>"Hi, this is ________________. My baby ________________ was born on ____/____/______. I'd like to:</p><ol><li>Add my baby to my health plan, with coverage from the birth date. What documents do you need, and by what date?</li><li>Change my dependent care FSA election to $__________ (a birth is a qualifying life event).</li><li>Update my life insurance beneficiaries.</li><li>Ask whether we offer Trump Account contributions (Section 128) or adoption assistance.</li><li>Confirm my leave dates and what my leave pays."</li></ol><p>Spoke with: ________________ Date: ____/____/______ Reference #: ________________</p></div>
 <div class="sec"><h2>Health plan comparison</h2><table><tr><th></th>${pc.plans.map(x=>'<th>'+esc(x.name)+'</th>').join('')}</tr><tr><td>Premiums for the year</td>${pc.plans.map(x=>'<td>'+fmt(x.prem)+'</td>').join('')}</tr><tr><td>Typical first year</td>${pc.plans.map(x=>'<td>'+fmt(x.typical)+'</td>').join('')}</tr><tr><td>Worst case</td>${pc.plans.map(x=>'<td>'+fmt(x.worst)+'</td>').join('')}</tr><tr><td>Pediatrician in network</td>${pc.plans.map(x=>'<td>'+(x.network?'Yes':'No')+'</td>').join('')}</tr><tr><td>Deadline to add baby</td><td colspan="2">30 days from birth for most work plans, 60 for marketplace plans</td></tr></table></div>
 <div class="sec"><h2>Beneficiary tracker</h2><p class="muted">These forms decide who gets the money, even over a will. Avoid naming a minor directly; ask about naming a trust.</p><table><tr><th>Account (401k, IRA, life insurance, bank)</th><th>Primary</th><th>Contingent</th><th>Updated on</th></tr>${lines(7)}</table></div>
 <div class="sec pb"><h2>Guardian worksheet</h2><table><tr><th></th><th>First choice</th><th>Backup</th></tr><tr><td>Name</td><td></td><td></td></tr><tr><td>Phone</td><td></td><td></td></tr><tr><td>Asked and agreed on</td><td></td><td></td></tr><tr><td>Why them</td><td style="height:60px"></td><td></td></tr></table><p>Will signed on ____/____/______ · Kept at ________________________ · Attorney or service: ________________</p></div>
 <div class="sec"><h2>Documents checklist</h2><table><tr><th></th><th>Document</th><th>Where it's kept</th></tr>${['Birth certificate (2–3 certified copies)','Social Security card','Hospital birth record / discharge papers','Health insurance cards','Life insurance policies','Will and guardian letter','529 / Trump Account login details (not passwords)','Child care provider name, address and tax ID'].map(d=>'<tr><td>☐</td><td>'+esc(d)+'</td><td></td></tr>').join('')}</table></div>
 <div class="sec"><h2>Important contacts</h2><table><tr><th>Who</th><th>Name</th><th>Phone / email</th></tr>${['Pediatrician','HR / benefits','Health insurer','Life insurer','Child care','Tax preparer / CPA','Estate attorney'].map(d=>'<tr><td>'+esc(d)+'</td><td></td><td></td></tr>').join('')}</table></div>
 <p class="muted" style="margin-top:30px">Little Ledger™ by WealthRx AI LLC, Odessa, Florida. Every fact in Little Ledger links its official source and is re-checked weekly. This binder is education, not personal financial, tax or legal advice.</p></body></html>`}
$('binder').onclick=()=>saveFile('little-ledger-family-money-binder.html',binderHTML(),'text/html',$('bmsg'));

// unlock
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,20)}
const norm=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function checkCode(c){const n=norm(c);if(n.length!==14||n.slice(0,2)!=='LL')return false;try{return window.LL_CODE_HASHES.has(await sha(n))}catch(e){return false}}
function applyUnlock(){$('unlockBuy').style.display=isUnlocked?'none':'';$('codecard').style.display=isUnlocked?'none':'';$('unlocked').style.display=isUnlocked?'':'none';$('mycode').textContent=store.get('ll_code')||'';
 $('numLocked').style.display=isUnlocked?'none':'';$('numOpen').style.display=isUnlocked?'':'none';$('navunlock').style.display=isUnlocked?'none':'';
 if(isUnlocked)runNumbers();if(current)renderPlan(current,$('planout'));renderGuideList();markSteps();window.LLInvest&&window.LLInvest.refresh();window.LLKit&&window.LLKit.refresh()}
$('unlockbtn').onclick=async()=>{const c=$('code').value.trim();$('codemsg').textContent='Checking…';if(await checkCode(c)){store.set('ll_code',c.toUpperCase());isUnlocked=true;window.llTrack&&window.llTrack('unlock_ok');$('codemsg').textContent='';applyUnlock();window.scrollTo(0,0)}else $('codemsg').textContent='That code doesn\'t match. Type it as shown in your email, like LL-ABCD-EFGH-JKLM.'};
$('code').addEventListener('keydown',e=>{if(e.key==='Enter')$('unlockbtn').click()});


// sign-ups (Supabase: the public key can only add rows, never read them)
const SB_URL='https://rvlipquyxkehiqhgptai.supabase.co/rest/v1/ll_leads',SB_KEY='sb_publishable_QBh_5Ky7gme_YFmQUdRAFg_c7e-QGwV';
const EMAIL_RE=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function classRef(){const c=store.get('ll_class');return c&&c.code&&(Date.now()-c.at<90*864e5)?c.code:null}
(function(){try{const m=/[?&]class=([A-Za-z0-9-]{4,24})/.exec(location.search);if(m)store.set('ll_class',{code:m[1].toUpperCase(),at:Date.now()})}catch(e){}})();
function withRef(a){const c=classRef();if(!a||!c)return;const u=new URL(a.href);u.searchParams.set('client_reference_id',c);a.href=u.toString()}
const FORMS={
 steps:{title:'Get the 7 Steps by email',sub:'One step a week for 7 weeks, with the deadline and how-to for each. Unsubscribe anytime.',btn:'Send me the steps',fields:'bdate',consent:'Email me the 7 Little Ledger Steps and deadline reminders. I can unsubscribe anytime.',done:'Check your inbox: Step 1 is on its way.'},
 coordinator:{title:'',sub:'',btn:'Apply to lead a class',fields:'name,org,role,size',consent:'Email me my class link, my Setup code and class updates.',done:'Thanks! We\'ll email your class link and your Setup code, usually within an hour.'},
 employer:{title:'',sub:'',btn:'Tell us about your team',fields:'name,org,size,note',consent:'Email me about Little Ledger for my team.',done:'Thanks! We\'ll email you within a day with options for your team.'}};
function leadForm(el,kind){if(!el)return;const f=FORMS[kind],id='lf_'+kind+'_'+Math.random().toString(36).slice(2,7),has=k=>f.fields.split(',').includes(k);
 if(store.get('ll_lead_'+kind)){el.innerHTML='<p class="ok" style="margin:0"><b>'+esc(f.done)+'</b></p>';return}
 el.innerHTML=`<form class="lead" id="${id}" novalidate>${f.title?'<h3 style="margin-top:0">'+esc(f.title)+'</h3><p class="muted">'+esc(f.sub)+'</p>':''}
 ${has('name')?'<div class="two"><div><label>Your name</label><input name="name" autocomplete="name" maxlength="120"></div><div><label>Email</label><input name="email" type="email" autocomplete="email" maxlength="254" required></div></div>':'<label>Email</label><input name="email" type="email" autocomplete="email" maxlength="254" required>'}
 ${has('bdate')?'<label>Due date or birth date (optional, for your deadlines)</label><input name="bdate" type="date">':''}
 ${has('org')?'<label>'+(kind==='employer'?'Company':'Class, group, church or practice')+'</label><input name="org" maxlength="160">':''}
 ${has('role')?'<label>You are a</label><select name="role"><option value="">Choose…</option><option>Childbirth educator</option><option>Doula</option><option>Hospital or clinic parent educator</option><option>Moms\' or parents\' group leader</option><option>Church or ministry leader</option><option>Lactation consultant</option><option>Other</option></select>':''}
 ${has('size')?'<label>'+(kind==='employer'?'Team size':'Families per class or month')+'</label><select name="size"><option value="">Choose…</option>'+(kind==='employer'?['1-49','50-199','200-999','1,000+']:['Under 10','10-25','26-50','50+']).map(x=>'<option>'+x+'</option>').join('')+'</select>':''}
 ${has('note')?'<label>Anything we should know? (optional)</label><textarea name="note" rows="3" maxlength="600"></textarea>':''}
 <label class="cb"><input type="checkbox" name="consent"> <span>${esc(f.consent)} <a href="privacy.html">Privacy</a></span></label>
 <button class="btn" type="submit">${esc(f.btn)}</button> <span class="muted" data-msg></span></form>`;
 const form=$(id);form.addEventListener('submit',async e=>{e.preventDefault();const fd=new FormData(form),msg=form.querySelector('[data-msg]'),email=String(fd.get('email')||'').trim();
  if(!EMAIL_RE.test(email)){msg.textContent='Enter a valid email.';return}
  if(!fd.get('consent')){msg.textContent='Tick the box so we can email you.';return}
  const row={kind,email,consent:true,ref:classRef()};['name','org','role','size','note','bdate'].forEach(k=>{const v=String(fd.get(k)||'').trim();if(v)row[k]=v});
  if(!row.bdate&&kind==='steps'&&current)row.bdate=current.a.bdate;if(current&&kind==='steps')row.state=current.a.state;
  const b=form.querySelector('button');b.disabled=true;msg.textContent='Sending…';
  try{const r=await fetch(SB_URL,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row)});
   if(!r.ok)throw new Error(r.status);window.llTrack&&window.llTrack('lead',kind);store.set('ll_lead_'+kind,{at:Date.now()});leadForm(el,kind)}
  catch(err){b.disabled=false;msg.textContent='That didn\'t go through. Check your connection and try again.'}})}
function markSteps(){document.querySelectorAll('.llsteps li').forEach(li=>li.classList.toggle('lock',!canRead(li.dataset.guide)))}

// facts
function renderFacts(){$('facts').innerHTML=Object.values(F).map(f=>`<p class="fact">${esc(f.txt)}${/^https:\/\//.test(f.src||'')?' <a href="'+esc(f.src)+'" target="_blank" rel="noopener">Source</a>':''} · checked ${esc(f.checked||'')}</p>`).join('');
 const lc=Object.values(F).map(f=>f.checked||'').sort().pop()||'';$('chk').textContent=lc;if(lc)$('homechk').textContent='Facts last checked '+new Date(lc+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});if(F.trump_seed)$('st-seed').textContent=fmt(F.trump_seed.v)}

// install as an app
let deferred=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e});
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
$('installbtn').onclick=async()=>{if(standalone()){showSheet('Little Ledger is already installed on this device.');return}
 if(deferred){deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;return}
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
 showSheet(ios?'In Safari, tap the Share button (the square with an arrow), then "Add to Home Screen", then Add.':'Open your browser menu (⋮) and choose "Install app" or "Add to Home screen".')};
function showSheet(t){$('installtext').textContent=t;$('installsheet').style.display=''}
$('installclose').onclick=()=>{$('installsheet').style.display='none'};
if('serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

// boot
(async()=>{
 renderFacts();
 const saved=store.get('ll_plan');if(saved&&saved.a&&saved.a.bdate){restoreAnswers(saved.a);current=buildPlan(saved.a);const d=new Set(saved.done||[]);current.tasks.forEach(t=>{if(d.has(t.id))t.done=true});current.created=saved.created||Date.now();$('qcard').style.display='none'}
 loadInputs();prefillNumbers();
 const code=store.get('ll_code');isUnlocked=!!(code&&await checkCode(code));
 applyUnlock();
 withRef($('buy'));withRef($('buypack'));leadForm($('stepsmail'),'steps');leadForm($('leaderform'),'coordinator');leadForm($('employerform'),'employer');
 if(location.hash)route();
})();
window.LLApp={buildPlan,buildICS,binderHTML,runNumbers,get current(){return current},get unlocked(){return isUnlocked}};
})();
