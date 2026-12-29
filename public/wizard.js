// Little Ledger plan questions, one at a time. Shows a single question with a progress bar,
// moves on by itself after a tap, and keeps the existing "Show my plan" button and checks.
// It only changes what is visible: answers are still stored by app.js.
(function(){
'use strict';
var card=document.getElementById('qcard');if(!card)return;
var qs=Array.prototype.slice.call(card.querySelectorAll(':scope > .q'));
var row=document.getElementById('makeplan')&&document.getElementById('makeplan').parentElement;
if(!qs.length||!row)return;
var n=qs.length,i=0,seen={};
card.classList.add('wiz');
var bar=document.createElement('div');bar.className='wizbar';
bar.innerHTML='<div class="wiztop"><button type="button" class="wizback" aria-label="Previous question">\u2039 Back</button><span class="wizcount"></span></div><div class="wiztrack"><div class="wizfill"></div></div>';
card.insertBefore(bar,card.firstChild);
var back=bar.querySelector('.wizback'),count=bar.querySelector('.wizcount'),fill=bar.querySelector('.wizfill');
// "Next" for the date question, "Skip" for the optional last question
qs.forEach(function(q){
 var input=q.querySelector('input[type="date"]');
 if(input){var nb=document.createElement('button');nb.type='button';nb.className='btn wiznext';nb.textContent='Next';nb.disabled=!input.value;
  input.addEventListener('input',function(){nb.disabled=!input.value});input.addEventListener('change',function(){nb.disabled=!input.value});
  nb.addEventListener('click',function(){if(input.value)show(i+1)});q.appendChild(nb)}
 var sel=q.querySelector('select');
 if(sel)sel.addEventListener('change',function(){if(sel.value)setTimeout(function(){show(i+1)},200)});
});
function key(q){var c=q.querySelector('.chips');return c?c.dataset.q:(q.querySelector('input,select')||{}).id||''}
function show(k){
 i=Math.max(0,Math.min(k,n-1));
 qs.forEach(function(q,j){q.classList.toggle('wizon',j===i)});
 var last=i===n-1;row.classList.toggle('wizon',last);
 count.textContent='Question '+(i+1)+' of '+n;
 fill.style.width=Math.round((i+1)/n*100)+'%';
 back.style.visibility=i===0?'hidden':'visible';
 var id='q'+(i+1)+'-'+key(qs[i]);
 if(!seen[id]){seen[id]=1;window.llTrack&&window.llTrack('view',id.slice(0,40))}
 var f=qs[i].querySelector('select,input');if(f&&f.type!=='date'){try{f.focus({preventScroll:true})}catch(e){}}
}
back.addEventListener('click',function(){show(i-1)});
card.addEventListener('click',function(e){
 var c=e.target.closest&&e.target.closest('.chip');if(!c||!qs[i].contains(c))return;
 if(i<n-1)setTimeout(function(){show(i+1)},220);
});
// app.js shows "Answer every question first (N left)": jump to the first unanswered one
var msg=document.getElementById('qmsg');
if(msg&&window.MutationObserver)new MutationObserver(function(){if(!/left/.test(msg.textContent))return;
 for(var j=0;j<n;j++){var q=qs[j],ch=q.querySelector('.chips'),f=q.querySelector('input,select');
  var done=ch?!!ch.querySelector('.chip.on'):(f?!!f.value:true);if(!done&&!/optional/.test(q.textContent)){show(j);break}}}).observe(msg,{childList:true,characterData:true,subtree:true});
show(0);
})();
