// Rules for the customer-run runner path. Nothing here fetches a target: Forge never contacts the customer's site.
export const EXECUTION_MODES=['HOSTED','OWN_RUNNER'];
export const EVIDENCE_POLICIES=['VERDICT_ONLY','REDACTED_LINES','FULL'];
// Any http(s) address the customer vouches for, including internal names, IP addresses and ports.
export function validateOwnTarget(raw){
 const text=String(raw??'').trim();
 if(!text||text.length>300||/[\s\u0000-\u001f\u007f\\]/.test(text))throw Error('Enter the address of your test site, for example https://staging.example.internal/.');
 let u;try{u=new URL(text);}catch{throw Error('Enter the address of your test site, for example https://staging.example.internal/.');}
 if(!['https:','http:'].includes(u.protocol)||!u.hostname)throw Error('The site to check must start with https:// or http://.');
 if(u.username||u.password)throw Error('Leave sign-in details out of the address.');
 if(u.hash||text.includes('#'))throw Error('Leave the # part out of the address.');
 if(u.href.length>300)throw Error('The address is too long.');
 return u.href;
}
export const hostOfTarget=url=>{try{return new URL(url).host;}catch{return '';}};
// What REDACTED_LINES must never carry: email addresses, long digit runs, long token-like strings.
const EMAIL=/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/,DIGITS=/\d{6,}/,TOKEN=/[A-Za-z0-9_\-.]{24,}/;
export const needsMasking=text=>EMAIL.test(text)||DIGITS.test(text)||TOKEN.test(text);
export function maskLine(text){return String(text).replace(new RegExp(EMAIL.source,'g'),'[hidden]').replace(new RegExp(TOKEN.source,'g'),'[hidden]').replace(new RegExp(DIGITS.source,'g'),'[hidden]');}
const VERDICTS=['PASSED','FAILED','BLOCKED','INCONCLUSIVE'];
export const FIXED_REASONS={PASSED:'All checks passed on your runner.',FAILED:'At least one check failed on your runner.',BLOCKED:'The run was blocked on your runner.',INCONCLUSIVE:'The run did not finish on your runner.'};
const RESULT_KEYS=['jobId','missionVersion','mode','provenance','verdict','reason','evidence','steps','integrity','counts','submissions'];
const plain=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u0008\u000b-\u001f\u007f]/.test(v);
const bad=()=>{throw Object.assign(Error('Result does not meet the evidence setting'),{runner:true});};
// Re-applies the project's evidence setting to a runner's result and returns the object that may be stored.
// Anything outside the allowed shape is refused; raw observations, history and pictures are never accepted here.
export function enforceEvidencePolicy(policy,r,{criteria=0,allowSubmissions=false}={}){
 if(!EVIDENCE_POLICIES.includes(policy)||!r||typeof r!=='object'||Array.isArray(r))bad();
 if(Object.keys(r).some(k=>!RESULT_KEYS.includes(k)))bad();
 if(!VERDICTS.includes(r.verdict)||typeof r.integrity!=='boolean')bad();
 const c=r.counts;
 if(!c||typeof c!=='object'||Object.keys(c).some(k=>!['passed','failed','total'].includes(k))||![c.passed,c.failed,c.total].every(n=>Number.isInteger(n)&&n>=0&&n<=12)||c.passed+c.failed>c.total||(criteria&&c.total>criteria))bad();
 if(!Array.isArray(r.evidence)||!r.evidence.length||r.evidence.length>24||!Array.isArray(r.steps)||r.steps.length>16)bad();
 if(r.submissions!==undefined&&(allowSubmissions!==true||!Array.isArray(r.submissions)||r.submissions.length>3||r.submissions.some(p=>typeof p!=='string'||!p.startsWith('/')||p.length>300||(policy!=='FULL'&&needsMasking(p)))))bad();
 if(policy==='VERDICT_ONLY'){
  // One fixed line per check, steps without names, and a reason this app writes itself.
  if(r.evidence.some(e=>typeof e!=='string'||!/^(PASSED|FAILED|INCONCLUSIVE|BLOCKED): check ([1-9]|1[0-2])$/.test(e)))bad();
  if(r.steps.some(s=>typeof s!=='string'||!/^[A-Za-z][A-Za-z0-9 ,.]{2,79}$/.test(s)||needsMasking(s)))bad();
  if(typeof r.reason!=='string'||r.reason.length>120||/[“”"'`<>]/.test(r.reason)||needsMasking(r.reason))bad();
  if(r.submissions!==undefined)bad();
  return {...r,reason:FIXED_REASONS[r.verdict]};
 }
 const line=policy==='FULL'?2000:300,step=policy==='FULL'?300:160;
 if(r.evidence.some(e=>!plain(e,line))||r.steps.some(s=>!plain(s,step))||typeof r.reason!=='string'||r.reason.length>line)bad();
 if(policy==='REDACTED_LINES'&&[...r.evidence,...r.steps,r.reason].some(needsMasking))bad();
 return {...r};
}
