// Little Ledger plan engine: the same code builds the plan in the browser and the calendar feed on the server.
(function(root){
'use strict';
const W=root;const F=W.LL_FACTS,G=W.LL_GUIDES,K=W.LLCalc;
const fmt=n=>(n<0?'-':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const window=W;
function dayDiff(a,b){return Math.round((b-a)/864e5)}
const CTC_BY_YEAR={2025:2200,2026:2200,2027:2300};
const ctcFor=y=>CTC_BY_YEAR[y]||CTC_BY_YEAR[2027];
function fv(k){const f=F[k];if(!f)return'';if(typeof f.v==='number')return(k==='ins_employer'||k==='ins_market')?f.v+' days':fmt(f.v);return f.txt}
function fill(s){return String(s==null?'':s).replace(/\{(\w+)\}/g,(m,k)=>F[k]?fv(k):m)}
function matches(g,a){if(!g.need)return true;return Object.entries(g.need).every(([k,v])=>Array.isArray(v)?v.includes(a[k]):a[k]===v)}
function buildPlan(a,now){
 const birth=new Date(a.bdate+'T12:00:00'),today=now?new Date(now):new Date();today.setHours(12,0,0,0);const age=dayDiff(birth,today);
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
function icsEsc(s){return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n')}
function foldICS(l){const out=[];let s=l;while(s.length>73){out.push(s.slice(0,73));s=' '+s.slice(73)}out.push(s);return out.join('\r\n')}
function buildICS(p,o){o=o||{};const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Little Ledger//Baby money plan//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Little Ledger baby money plan','X-WR-TIMEZONE:America/New_York'];
 if(o.feed)L.push('REFRESH-INTERVAL;VALUE=DURATION:P1D','X-PUBLISHED-TTL:P1D','X-WR-CALDESC:'+icsEsc('Your Little Ledger plan. Updates by itself when rules or your plan change.'));
 const cut=o.feed?new Date(Date.now()-30*864e5).toISOString().slice(0,10):'';
 p.tasks.filter(t=>!t.done&&(!cut||t.due>=cut)).forEach(t=>{const g=G.find(x=>x.id===t.id)||{},d=t.due.replace(/-/g,''),nd=new Date(new Date(t.due+'T12:00:00').getTime()+864e5).toISOString().slice(0,10).replace(/-/g,'');
  const desc=fill(g.why||'')+'\n\nHow:\n'+(g.steps||[]).map((s,i)=>(i+1)+'. '+fill(s)).join('\n')+(g.watch?'\n\nWatch out: '+fill(g.watch):'')+'\n\nFrom your Little Ledger plan: https://wealthrxai.github.io/little-ledger/#plan Education, not tax, legal or investment advice.';
  L.push('BEGIN:VEVENT','UID:'+t.id+'-'+d+'@littleledger.wealthrx.ai','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+nd,'SUMMARY:'+icsEsc('Little Ledger: '+t.t),'DESCRIPTION:'+icsEsc(desc),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(t.t),'TRIGGER:-P3D','END:VALARM','END:VEVENT')});
 L.push('END:VCALENDAR');return L.map(foldICS).join('\r\n')+'\r\n'}
root.LLEngine={dayDiff,ctcFor,fv,fill,matches,buildPlan,buildICS,icsEsc,foldICS};
})(typeof window!=='undefined'?window:globalThis);
