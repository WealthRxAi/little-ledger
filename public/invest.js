// Little Ledger Invest page: history simulator (open to everyone), account plan, comparison and glide path (full plan).
(function(){
'use strict';
const $=id=>document.getElementById(id);
const F=window.LL_FACTS||{},H=window.LL_HISTORY;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(n<0?'-':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const num=(id,d)=>{const v=parseFloat(($(id)||{}).value);return isFinite(v)&&v>=0?v:d};
const fv=k=>F[k]&&typeof F[k].v==='number'?fmt(F[k].v):'';
const app=()=>window.LLApp||{};

// ---------- history simulator ----------
function runWindow(m,s,years,startIdx,mix){let v=s;
 for(let i=0;i<years;i++){const j=startIdx+i,r=mix===0?H.bill[j]/100:(mix*H.sp[j]+(1-mix)*H.bond[j])/100;
  const mr=Math.pow(1+r,1/12)-1;for(let k=0;k<12;k++)v=v*(1+mr)+m}
 return v}
function simulate(m,s,years,mix){const n=H.sp.length,out=[];for(let i=0;i+years<=n;i++)out.push({y:H.y0+i,v:runWindow(m,s,years,i,mix)});return out}
const median=a=>{const b=a.slice().sort((x,y)=>x-y),k=b.length>>1;return b.length%2?b[k]:(b[k-1]+b[k])/2};
function hist(){const out=$('hv_out');if(!out||!H)return;
 const m=num('hv_m',100),s=num('hv_s',0),years=Math.max(1,Math.min(40,Math.round(num('hv_y',18)))),mix=parseFloat($('hv_mix').value);
 const res=simulate(m,s,years,mix),vals=res.map(r=>r.v);if(!res.length){out.innerHTML='<p class="muted">Pick fewer years.</p>';return}
 const lo=res.reduce((a,b)=>b.v<a.v?b:a),hi=res.reduce((a,b)=>b.v>a.v?b:a),med=median(vals),putIn=s+m*12*years;
 const cash=simulate(m,s,years,0).map(r=>r.v),beat=mix===0?null:vals.filter((v,i)=>v>cash[i]).length;
 const max=Math.max(...vals),bars=res.map(r=>'<span title="Start '+r.y+': '+fmt(r.v)+'" class="'+(r.v<putIn?'lo':'')+'" style="height:'+Math.max(2,Math.round(r.v/max*118))+'px"></span>').join('');
 const label=mix===1?'a US stock index fund':mix===0?'3-month Treasury bills':'60% stocks and 40% Treasury bonds';
 out.innerHTML=`<div class="kv"><div><div class="k">You put in</div><div class="v">${fmt(putIn)}</div></div><div><div class="k">Worst stretch (start ${lo.y})</div><div class="v">${fmt(lo.v)}</div></div><div><div class="k">Typical (middle) result</div><div class="v ok">${fmt(med)}</div></div><div><div class="k">Best stretch (start ${hi.y})</div><div class="v">${fmt(hi.v)}</div></div></div>
 <div class="histbar" aria-label="Result for each starting year">${bars}</div><p class="tiny" style="margin-top:0">Each bar is one ${years}-year stretch, starting ${H.y0} to ${H.y0+res.length-1}. ${vals.some(v=>v<putIn)?'Coral bars ended below what was put in.':''}</p>
 <div class="verdict">In ${res.length} real ${years}-year stretches in ${label}, ${fmt(m)} a month${s?' plus '+fmt(s)+' at the start':''} ended between ${fmt(lo.v)} and ${fmt(hi.v)}, and ${fmt(med)} in the middle case.${beat!==null?' It beat cash in '+beat+' of '+res.length+' stretches.':''}</div>
 <p class="tiny">Real yearly returns with dividends reinvested, from Aswath Damodaran, NYU Stern (data through 2025, updated ${esc(H.updated)}). Not adjusted for inflation, fees or taxes. Past returns don't promise future ones. <a href="${esc(H.src)}" target="_blank" rel="noopener">Source data</a></p>`}

// ---------- account plan ----------
function plan(){const out=$('ip_out');if(!out)return;
 const m=num('ip_m',0),g=num('ip_g',0),goal=$('ip_goal').value,elig=$('ip_elig').value==='yes',st=$('ip_state').value,joint=$('ip_file').value==='joint';
 const year=m*12+g,steps=[];let left=year;
 const limit=F.trump_limit?F.trump_limit.v:5000;
 steps.push(['First: your own safety net','Keep an emergency fund and your own retirement saving going first. College can be borrowed for; retirement can\'t.']);
 if(elig)steps.push(['Claim the Trump Account and the '+fv('trump_seed')+' deposit','The government puts in the money once. Treasury opens most accounts on its own, but you still have to claim and activate the account and elect the deposit. It stays in US stock index funds until 18, then follows IRA rules.']);
 const cap=st&&window.LLState?window.LLState.cap529(st,joint):null,line=st&&window.LLState?window.LLState.line529(st):'';
 let to529=0,toTrump=0,toCust=0;
 if(goal!=='any'){const want=goal==='school'?left:Math.round(left/2);
  to529=cap&&cap!==Infinity&&goal==='both'?Math.min(left,Math.max(want,cap)):want;to529=Math.min(to529,left);left-=to529}
 if(left>0&&elig){toTrump=Math.min(left,limit);left-=toTrump}
 if(left>0){if(goal==='school'){to529+=left}else{toCust=left}left=0}
 if(to529)steps.push(['529 plan: '+fmt(to529)+' a year ('+fmt(to529/12)+' a month)','Grows tax-free for college and up to '+fv('k12_529')+' a year of K-12 costs. Family gifts fit best here through the plan\'s gift link. '+(line||'')+(cap&&cap!==Infinity&&to529>cap?' Your deposits above '+fmt(cap)+' a year still grow tax-free, without the state deduction.':'')]);
 if(toTrump)steps.push(['Trump Account: '+fmt(toTrump)+' a year ('+fmt(toTrump/12)+' a month)','Family and employer money share a '+fmt(limit)+' yearly limit. It stays invested in US stock index funds until 18; after that, IRA rules apply, so it suits long-term money more than college money.']);
 if(toCust)steps.push(['Custodial account (UTMA/UGMA): '+fmt(toCust)+' a year','Use any way that benefits the child, but it legally becomes theirs at 18 or 21 (depending on the state), it counts more on the FAFSA, and investment income above '+fv('kiddie')+' a year is taxed at your rate.']);
 if(!elig&&goal==='any')steps.push(['Why not a Trump Account?','Only children born 2025 through 2028 with an SSN get the government deposit, but any child under 18 with an SSN can have a Trump Account opened. Ask your brokerage.']);
 steps.push(['When your teen earns money','A custodial Roth IRA lets them put in up to what they earned (max '+fv('ira')+' a year). It can grow tax-free for decades.']);
 const h=window.LL_HISTORY?simulate(m,0,yearsLeft(),1).map(r=>r.v):[];
 out.innerHTML='<p class="muted" style="margin-top:0">'+fmt(year)+' a year to place, in this order:</p>'+steps.map((s,i)=>'<div class="card" style="margin:8px 0"><h3>'+(i+1)+'. '+esc(s[0])+'</h3><p class="muted" style="margin:0">'+esc(s[1])+'</p></div>').join('')+
 (h.length?'<p class="tiny">'+fmt(m)+' a month for '+yearsLeft()+' years in a US stock index fund ended at '+fmt(median(h))+' in the middle case of real market history (worst '+fmt(Math.min(...h))+'). Run your own numbers in "What 98 years of markets say" above.</p>':'')+
 '<p class="tiny">Education, not investment advice. Little Ledger doesn\'t pick funds and earns nothing from any account. Choose low-cost index options inside whichever account you use.</p>'}
function yearsLeft(){const c=app().current;if(c&&c.a&&c.a.bdate){const age=(Date.now()-new Date(c.a.bdate+'T12:00:00'))/31557600000;return Math.max(1,Math.min(18,Math.round(18-Math.max(0,age))))}return 18}

// ---------- comparison ----------
function compare(){const el=$('cmp_out');if(!el)return;
 const rows=[['','Trump Account','529 plan','Custodial (UTMA/UGMA)','Custodial Roth IRA','Savings account'],
 ['Best for','The '+fv('trump_seed')+' government deposit and long-term growth','College and K-12 costs','Money for the child to use at 18 or 21','A teen with earned income','Short-term money and emergencies'],
 ['Who can open it','Children born 2025 through 2028 get the deposit; any child under 18 with an SSN can have one','Anyone, for any beneficiary','A parent or relative as custodian','A parent, once the teen has earnings','Anyone'],
 ['Yearly limit',fv('trump_limit')+' from family and employers (the seed doesn\'t count)','No yearly limit; gifts over '+fv('gift')+' need a gift tax return','No limit; gifts over '+fv('gift')+' need a gift tax return','Up to what the teen earned, max '+fv('ira'),'None'],
 ['Tax break','Grows tax-deferred; up to '+fv('trump_employer')+' a year from an employer is tax-free','Tax-free growth and withdrawals for school; many states add a deduction','Small amounts of income taxed at the child\'s rate; above '+fv('kiddie')+' at yours','Tax-free growth and tax-free withdrawals in retirement','Interest is taxed each year'],
 ['Investments','US stock index funds only, until 18','Plan menu, often age-based options','Anything','Anything','Cash'],
 ['At 18','Follows traditional IRA rules','Stays yours as owner; use for school, or roll up to '+fv('roth529')+' into the child\'s Roth IRA','Becomes the child\'s at 18 or 21, by state','The teen\'s retirement account','Yours'],
 ['College aid (FAFSA)','Not settled yet; check studentaid.gov before you file','Parent asset: up to 5.64% counts','Student asset: 20% counts','Not counted as an asset (withdrawals can count as income)','Counted as an asset']];
 el.innerHTML='<table class="cmp"><thead><tr>'+rows[0].map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(1).map(r=>'<tr><th>'+esc(r[0])+'</th>'+r.slice(1).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table><p class="tiny">'+['trump_limit','trump_invest','k12_529','roth529','kiddie','aid_assets'].filter(k=>F[k]).map(k=>esc(F[k].txt)+(F[k].src?' <a href="'+esc(F[k].src)+'" target="_blank" rel="noopener">Source</a>':'')).join(' ')+'</p>'}

// ---------- glide path ----------
function glide(){const el=$('glide_out');if(!el)return;const y=yearsLeft();
 const stages=[[11,'More than 10 years left','Most college money can stay in a stock index fund. There is time to recover from bad years.'],[6,'6 to 10 years left','Start moving a little each year toward bonds or cash. An age-based 529 option does this for you.'],[3,'3 to 5 years left','Shift faster. Aim to have the first year of costs out of stocks by the time your child is 17.'],[0,'Under 3 years left','Keep money for the next 2 to 3 years of tuition in cash or short-term bonds.']];
 const cur=stages.find(s=>y>=s[0])||stages[3];
 let worst=null;if(H){const n=H.sp.length;for(let i=0;i<n;i++){if(worst===null||H.sp[i]<worst.r)worst={r:H.sp[i],y:H.y0+i}}}
 el.innerHTML='<p class="muted" style="margin-top:0">Your child has about <b>'+y+' year'+(y>1?'s':'')+'</b> until 18.</p>'+stages.map(s=>'<div class="card" style="margin:8px 0'+(s===cur?';border:2px solid var(--acc)':'')+'"><h3>'+esc(s[1])+(s===cur?' <span class="pill">You are here</span>':'')+'</h3><p class="muted" style="margin:0">'+esc(s[2])+'</p></div>').join('')+
 (worst?'<p class="tiny">Why it matters: the worst single year since 1928 was '+worst.r.toFixed(1)+'% in '+worst.y+', and 2008 was -36.6%. Money you need within a few years shouldn\'t all be in stocks. The Trump Account must stay in stock index funds until 18, so keep college money for the last years in the 529 or savings.</p>':'')}

// ---------- wiring ----------
function fillStates(){const sel=$('ip_state');if(!sel||sel.options.length>1)return;sel.innerHTML='<option value="">Choose…</option>'+(window.LL_STATES||[]).map(s=>'<option>'+esc(s)+'</option>').join('')}
function prefill(){const c=app().current;if(!c||!c.a)return;const a=c.a;
 if(a.state&&$('ip_state')&&!$('ip_state').value)$('ip_state').value=a.state;
 if(a.filing&&$('ip_file'))$('ip_file').value=a.filing==='joint'?'joint':'single';
 const y=new Date(a.bdate+'T12:00:00').getFullYear();if($('ip_elig'))$('ip_elig').value=(a.join==='birth'&&y>=2025&&y<=2028)?'yes':'no';
 if($('hv_y')&&!$('hv_y').dataset.touched)$('hv_y').value=yearsLeft()}
function refresh(){const u=!!app().unlocked;if($('invLocked'))$('invLocked').style.display=u?'none':'';if($('invOpen'))$('invOpen').style.display=u?'':'none';
 fillStates();prefill();hist();if(u){plan();compare();glide()}}
document.addEventListener('input',e=>{const id=e.target&&e.target.id||'';if(id.startsWith('hv_')){if(id==='hv_y')e.target.dataset.touched='1';hist()}if(id.startsWith('ip_'))plan()});
document.addEventListener('change',e=>{const id=e.target&&e.target.id||'';if(id.startsWith('hv_'))hist();if(id.startsWith('ip_'))plan()});
window.LLInvest={refresh,simulate};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh();
setTimeout(refresh,400);
})();
