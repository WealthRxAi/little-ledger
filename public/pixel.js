// Little Ledger Meta pixel (id 2608799659611254), for measuring our own Meta ads.
// What it sends, and nothing else:
//   PageView          once when a page opens
//   ViewContent       when a visitor's plan preview is shown (no answers, no dates, no stage)
//   InitiateCheckout  when a $39 or $290 Stripe button is clicked (value + USD)
// Kept out on purpose: plan answers, due or birth dates, expecting/born, state, emails,
// Setup codes and the unlock box. Automatic events and button/form scraping are off
// (autoConfig false), advanced matching is off, and hash navigation does not send extra
// PageViews. Not loaded for bots or when the browser sends Global Privacy Control.
(function(){
'use strict';
var ID='2608799659611254';
var PLAN_LINK=/6oUcN5cKRbJEdIL54j6Ri0b/,PACK_LINK=/5kQ7sL3ah7to203fIX6Ri0c/;
var nav=typeof navigator!=='undefined'?navigator:{};
var bot=/bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly/i.test(nav.userAgent||'');
var optOut=nav.globalPrivacyControl===true;
var on=!bot&&!optOut;

// The only events and fields this file will ever pass to Meta.
var ALLOWED={
 PageView:[],
 ViewContent:['content_name','content_category'],
 InitiateCheckout:['value','currency','content_name','num_items']
};
function clean(name,params){var keys=ALLOWED[name];if(!keys)return null;var out={};
 for(var i=0;i<keys.length;i++){var k=keys[i];if(params&&params[k]!=null)out[k]=params[k]}return out}

// What a buy link is worth: $39 plan or $290 class pack of 10.
function checkoutFor(href){href=String(href||'');
 if(PACK_LINK.test(href))return {value:290,currency:'USD',content_name:'class_pack',num_items:10};
 if(PLAN_LINK.test(href))return {value:39,currency:'USD',content_name:'full_plan',num_items:1};
 return null}

function send(name,params){if(!on||!window.fbq)return false;var p=clean(name,params);if(!p)return false;
 try{window.fbq('trackSingle',ID,name,p)}catch(e){return false}return true}

window.llPixel=send;
window.LLPixel={id:ID,on:on,clean:clean,checkoutFor:checkoutFor};
if(!on||typeof document==='undefined')return;

// Meta's standard base code.
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
 if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
 s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
window.fbq.disablePushState=true;
window.fbq('set','autoConfig',false,ID);
window.fbq('init',ID);
window.fbq('trackSingle',ID,'PageView');

document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href*="buy.stripe.com"]');if(!a)return;
 var c=checkoutFor(a.href);if(c)send('InitiateCheckout',c)},true);
})();
