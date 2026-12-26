// Little Ledger partner kit: class link, QR code, printable handout, class talk and message templates.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BASE='https://wealthrxai.github.io/little-ledger/';
const STEPS=['Add your baby to your health insurance','Get your baby\'s Social Security number','Claim the $1,000 baby account','Choose the FSA or the child care credit','Get term life insurance and update beneficiaries','Write a will and name a guardian','Start your child\'s savings'];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const val=id=>(($(id)||{}).value||'').trim();
function code(){const c=val('kit_code').toUpperCase();return /^[A-Z0-9-]{4,24}$/.test(c)?c:''}
function link(c){return BASE+'?class='+encodeURIComponent(c)+'&utm_source=partner'}
function qrSvg(text,px){if(typeof window.qrcode!=='function')return'';const q=window.qrcode(0,'M');q.addData(text);q.make();
 const n=q.getModuleCount(),m=4,size=n+m*2;let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+='M'+(c+m)+' '+(r+m)+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+px+'" height="'+px+'" shape-rendering="crispEdges" role="img" aria-label="QR code for your class link"><rect width="'+size+'" height="'+size+'" fill="#fff"/><path d="'+d+'" fill="#1f3d35"/></svg>'}
function texts(c,name,org,mode){const l=link(c),who=name||'your instructor',from=org||name||'your class';
 const offer=mode==='codes'?'Your Setup code is included with this class. Open the link, tap Unlock and type the code from your card.':'The full plan is $39 once, with a 30-day money-back promise. You can see your first tasks before you pay.';
 return {
 talk:'Before we finish, one thing almost every new family misses: the money deadlines. You have 30 days after birth to add your baby to your health insurance at work. Your baby\'s Social Security number unlocks the Child Tax Credit and the $1,000 baby account the government now puts in for US-citizen children born 2025 through 2028. And most of us don\'t have a will that names a guardian.\n\nLittle Ledger turns these into the 7 Little Ledger Steps, with the dates worked out for your own due date or birth date, and your state\'s rules. Scan the code on the handout, answer 12 questions, and you\'ll see your first tasks right away. '+offer,
 email:'Subject: Your baby money plan from '+from+'\n\nHi,\n\nAs promised in class, here is the money side of having a baby, made simple. Little Ledger gives you the 7 Little Ledger Steps with the dates worked out for your family: the 30-day insurance deadline, your baby\'s Social Security number, the $1,000 baby account, the FSA or child care credit, life insurance, a will and your child\'s savings.\n\nStart here: '+l+'\n\n'+offer+'\n\n'+who,
 text:'Hi! Here\'s the baby money plan I mentioned: the 7 Little Ledger Steps with your own dates (30-day insurance deadline, SSN, the $1,000 baby account). '+l+(mode==='codes'?' Your Setup code is on your class card.':' $39 once, 30-day money-back promise.')+' – '+(name||from)
 }}
function handout(c,name,org,mode){const l=link(c),q=qrSvg(l,150),from=org||name;
 const half='<div class="h"><div class="top"><div><div class="k">'+(from?'From '+esc(from):'Little Ledger')+'</div><h1>Your baby money plan</h1><p>The 7 Little Ledger Steps, with the dates worked out for your family and your state.</p></div>'+q+'</div><ol>'+STEPS.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><p class="cta">Scan the code or go to<br><b>'+esc(l.replace('https://',''))+'</b></p><p class="small">'+(mode==='codes'?'Your Setup code: ______________________ (included with this class). Open the link, tap Unlock and type your code.':'Answer 12 questions and see your first tasks before you pay. The full plan is $39 once, with a 30-day money-back promise.')+'</p><p class="small">Little Ledger™ by WealthRx AI LLC. Education, not tax, legal or investment advice. Sells no financial products and earns no commissions.</p></div>';
 return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Little Ledger handout</title><style>@page{size:letter;margin:0.4in}body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1f3d35;margin:0}.h{height:4.9in;box-sizing:border-box;padding:0.25in 0.3in;border-bottom:1px dashed #bbb}.h:last-child{border-bottom:0}.top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}h1{margin:4px 0 6px;font-size:24px}.k{font-size:12px;font-weight:700;color:#e8836b;text-transform:uppercase;letter-spacing:.04em}p{margin:4px 0;font-size:14px}ol{margin:8px 0;padding-left:22px;font-size:15px;line-height:1.5}.cta{font-size:15px;margin-top:8px}.small{font-size:11px;color:#5c6b66}@media screen{body{background:#eee}.sheet{background:#fff;max-width:8.5in;margin:16px auto;box-shadow:0 1px 6px rgba(0,0,0,.15)}.bar{max-width:8.5in;margin:16px auto 0;font-size:14px}}@media print{.bar{display:none}}</style></head><body><div class="bar">Two handouts per page. Print, then cut on the dashed line. <button onclick="window.print()">Print</button></div><div class="sheet">'+half+half+'</div></body></html>'}
function copyBtn(id){return '<button class="btn alt sm" data-copy="'+id+'">Copy</button>'}
function render(){const out=$('kit_out');if(!out)return;const c=code();
 if(!c){out.innerHTML='<p class="muted">'+(val('kit_code')?'Class codes are 4 to 24 letters, numbers or dashes.':'Enter your class code to make your kit.')+'</p>';return}
 const name=val('kit_name'),org=val('kit_org'),mode=val('kit_mode')||'link',t=texts(c,name,org,mode),l=link(c);
 store.set('ll_kit',{code:c,name,org,mode});
 out.innerHTML='<div class="row" style="align-items:center;gap:16px">'+qrSvg(l,132)+'<div><div class="k" style="font-size:13px;color:var(--mut)">Your class link</div><div style="font-weight:700;word-break:break-all">'+esc(l)+'</div><div class="row" style="margin-top:8px">'+copyBtn('kit_link')+'<button class="btn coral sm" id="kit_print">Print handouts</button><a class="btn alt sm" href="7-little-ledger-steps.pdf" target="_blank" rel="noopener">7 Steps PDF</a></div></div></div><textarea id="kit_link" hidden>'+esc(l)+'</textarea>'+
 '<h3 style="margin-top:16px">Two-minute class talk</h3><div class="kitbox" id="kit_talk">'+esc(t.talk)+'</div>'+copyBtn('kit_talk')+
 '<h3 style="margin-top:16px">Follow-up email</h3><div class="kitbox" id="kit_email">'+esc(t.email)+'</div>'+copyBtn('kit_email')+
 '<h3 style="margin-top:16px">Text message</h3><div class="kitbox" id="kit_text">'+esc(t.text)+'</div>'+copyBtn('kit_text')+'<span class="muted" id="kit_msg" style="margin-left:8px"></span>';
 $('kit_print').onclick=()=>{const w=window.open('','_blank');if(w){w.document.write(handout(c,name,org,mode));w.document.close()}else{$('kit_msg').textContent='Allow pop-ups to print the handout.'}};
 window.llTrack&&window.llTrack('view','kit')}
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('[data-copy]');if(!b)return;const el=$(b.dataset.copy);if(!el)return;const txt=el.value!==undefined&&el.tagName==='TEXTAREA'?el.value:el.textContent;
 try{await navigator.clipboard.writeText(txt);b.textContent='Copied'}catch(err){b.textContent='Select and copy'}setTimeout(()=>{b.textContent='Copy'},1800)});
let timer=null;document.addEventListener('input',e=>{if(e.target&&/^kit_/.test(e.target.id||'')){clearTimeout(timer);timer=setTimeout(render,250)}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='kit_mode')render()});
function init(){const s=store.get('ll_kit');if(s&&$('kit_code')&&!$('kit_code').value){$('kit_code').value=s.code||'';$('kit_name').value=s.name||'';$('kit_org').value=s.org||'';$('kit_mode').value=s.mode||'link'}
 else{try{const m=/[?&]kit=([A-Za-z0-9-]{4,24})/.exec(location.search);if(m&&$('kit_code'))$('kit_code').value=m[1].toUpperCase()}catch(e){}}
 render()}
window.LLKit={refresh:()=>{},handout,texts,qrSvg};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
