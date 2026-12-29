// Little Ledger visit counter. No cookies, no IP, no contact details, no ad trackers.
// Sends a short event (page, where the visitor came from, which button) to our own
// Supabase table, which the public key can add to but never read. The session id is a
// random number kept only in this browser tab and gone when the tab closes.
(function(){
'use strict';
var URL='https://rvlipquyxkehiqhgptai.supabase.co/rest/v1/ll_events',KEY='sb_publishable_QBh_5Ky7gme_YFmQUdRAFg_c7e-QGwV';
var bot=/bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly/i.test(navigator.userAgent||'');
function sid(){try{var s=sessionStorage.getItem('ll_sid');if(!s){s=Math.random().toString(36).slice(2,12);sessionStorage.setItem('ll_sid',s)}return s}catch(e){return null}}
function cut(v,n){return v==null?null:String(v).slice(0,n)}
function src(){try{var h=location.hash.indexOf('?'),q=new URLSearchParams(location.search+(h>=0?'&'+location.hash.slice(h+1):''));return q.get('utm_source')||q.get('ref')||(q.get('class')?'class':null)}catch(e){return null}}
function refHost(){try{if(!document.referrer)return null;var h=new URL(document.referrer).host;return h===location.host?null:h}catch(e){return null}}
function track(kind,detail){if(bot)return;
 var row={kind:kind,sid:sid(),path:cut(location.pathname.replace(/^\/little-ledger/,'')||'/',120),ref:cut(refHost(),120),src:cut(src(),60),detail:cut(detail,40),mobile:/Mobi|Android|iPhone/i.test(navigator.userAgent||'')};
 try{fetch(URL,{method:'POST',keepalive:true,headers:{apikey:KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(row)}).catch(function(){})}catch(e){}}
window.llTrack=track;
try{if(!sessionStorage.getItem('ll_v'+location.pathname)){sessionStorage.setItem('ll_v'+location.pathname,'1');track('visit')}}catch(e){track('visit')}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href*="buy.stripe.com"]');if(!a)return;
 track('buy_click',/5kQ7sL3ah7to203fIX6Ri0c/.test(a.href)?'pack':'plan')},true);
})();
