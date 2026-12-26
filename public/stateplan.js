// Turns the state table (states.js) into plain-language lines for one family.
(function(root){
'use strict';
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
function info(st){return (root.LL_STATE_INFO||{})[st]||null}
// 529 line for a state
function line529(st){const s=info(st);if(!s)return null;const x=s.s529||{};
 if(x.k==='notax')return st+' has no state income tax on wages, so there is no state tax break for 529 deposits. Any state\'s 529 plan is open to you, so compare fees.';
 if(x.k==='none')return st+' gives no state tax break for 529 deposits, so pick a 529 from any state on fees and investment choices.';
 const where=x.any?' It counts for deposits into any state\'s 529 plan.':' Only '+st+'\'s own 529 plan qualifies.';
 if(x.k==='credit')return st+' gives a state tax credit for 529 deposits. '+(x.x||'')+where;
 const amt=x.s==='full'?'the full amount you put in':'up to '+money(x.s)+(x.j!==x.s?' a year ('+money(x.j)+' if married filing jointly)':' a year')+(x.pb?', per child':'');
 return st+' lets you deduct '+amt+' of 529 deposits from state income tax.'+where+(x.x?' '+x.x:'');
}
// value of the 529 break at a given state tax rate (rough, for the planner)
function cap529(st,joint){const x=(info(st)||{}).s529||{};if(x.k!=='ded')return null;if(x.s==='full')return Infinity;return joint?x.j:x.s}
function lines(st,a){a=a||{};const s=info(st);if(!s)return[];const out=[];
 if(s.pfl)out.push({h:'Paid leave',t:st+' pays you during leave to bond with your baby through '+s.pfl.name+'. '+s.pfl.tip+' Apply before or as your leave starts.',url:s.pfl.url,lab:s.pfl.name});
 else if(s.pflSoon)out.push({h:'Paid leave',t:s.pflSoon.name+': '+s.pflSoon.tip+' Until then, leave pay depends on your employer; federal FMLA protects your job for up to 12 weeks, unpaid.',url:s.pflSoon.url,lab:s.pflSoon.url?s.pflSoon.name:''});
 else out.push({h:'Paid leave',t:st+' has no state paid family leave program right now, so leave pay depends on your employer (ask HR about short-term disability and parental leave). Federal FMLA protects your job for up to 12 weeks, unpaid, if you qualify.'});
 if(s.ctc)out.push({h:'State child tax credit',t:s.ctc+' Claim it on your '+st+' tax return.'});
 const l=line529(st);if(l)out.push({h:'State 529 tax break',t:l});
 out.push({h:'Birth certificate',t:'Order certified copies from '+st+'\'s vital records office. You\'ll need them for the passport, insurance and school.',url:s.vital,lab:'How to order in '+st+' (CDC)'});
 if(a.ins==='medicaid'||a.ins==='none')out.push({h:'Medicaid and CHIP',t:'Find '+st+'\'s Medicaid and CHIP program and apply for your baby. You can apply any time of year.',url:'https://www.insurekidsnow.gov/coverage',lab:'InsureKidsNow.gov'});
 return out}
root.LLState={info,lines,line529,cap529};
})(typeof window!=='undefined'?window:globalThis);
