import {hideSecretsDeep,secretVariants} from '../agent/browser.mjs';
import {reasonFor} from './errors.mjs';
// The only thing that leaves the customer's network: a small, allow-listed result built here.
// Observations, action history, model text and pictures are never part of it.
export const POLICIES=['VERDICT_ONLY','REDACTED_LINES','FULL']; // strictest first
export const isPolicy=p=>POLICIES.includes(p);
// Jira's project setting, tightened (never loosened) by the runner's own setting. Unknown values fall back to the strictest.
export function effectivePolicy(jira,local){
 const a=isPolicy(jira)?POLICIES.indexOf(jira):0,b=local===undefined||local===null||local===''?POLICIES.length-1:isPolicy(local)?POLICIES.indexOf(local):0;
 return POLICIES[Math.min(a,b)];
}
const STATUSES=['PASSED','FAILED','BLOCKED','INCONCLUSIVE'];
// Fixed reasons used at VERDICT_ONLY, one per verdict. No counts, no codes, no page text.
export const VERDICT_REASONS={PASSED:'PASSED: every check passed.',FAILED:'FAILED: at least one check failed.',BLOCKED:'BLOCKED: at least one check could not be attempted.',INCONCLUSIVE:'INCONCLUSIVE: the run did not reach a verdict.'};
// Fixed step kinds used at VERDICT_ONLY.
export const STEP_KINDS={open:'Opened the target page',session:'Used the saved session',click:'Clicked a control',fill:'Typed into a control',submit:'Submitted a form',read:'Read the page'};
// EMAIL2 is the exact pattern Jira re-checks with; EMAIL also catches addresses without a letters-only ending.
const EMAIL=/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g,EMAIL2=/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,TOKEN=/[A-Za-z0-9_\-.]{24,}/g,DIGITS=/\d{6,}/g;
export const mask=text=>String(text??'').replace(EMAIL2,'[hidden]').replace(EMAIL,'[hidden]').replace(TOKEN,'[hidden]').replace(DIGITS,'[hidden]');
// Control characters never leave; Jira refuses them.
const printable=v=>String(v??'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/ {2,}/g,' ').trim();
const flat=(v,n)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n);
function steps({policy,observations,history,signedIn,submissions}){
 const out=[],named=policy!=='VERDICT_ONLY',clean=v=>policy==='REDACTED_LINES'?mask(v):v;
 out.push(STEP_KINDS.open);
 if(signedIn)out.push(named?'Used the saved sign-in session':STEP_KINDS.session);
 for(const h of history.slice(0,10)){
  if(!named){out.push(h?.action==='fill'?STEP_KINDS.fill:STEP_KINDS.click);continue;}
  const seen=observations.find(o=>o?.id===h?.observation),control=Array.isArray(seen?.controls)?seen.controls.find(c=>c?.id===h?.target):null;
  const name=typeof control?.name==='string'&&control.name.trim()?'“'+clean(flat(control.name,80))+'”':'a control';
  out.push(h?.action==='fill'?'Typed “'+clean(flat(h.value,80))+'” into '+name:'Clicked '+name);
 }
 for(const path of submissions.slice(0,3))out.push(named?'Submitted a form to '+clean(flat(path,120)):STEP_KINDS.submit);
 if(observations.length)out.push(named?(observations.length===1?'Read the page once':'Read the page '+observations.length+' times, before and after each action'):STEP_KINDS.read);
 return out.slice(0,16).map(s=>printable(s).slice(0,policy==='REDACTED_LINES'?160:policy==='FULL'?300:80));
}
// loop: what runBrowserLoop returned, or the partial trace of a run that stopped, or null.
// failure: a fixed code from errors.mjs when the run did not finish; it forces INCONCLUSIVE.
export function buildResult({job,loop=null,failure=null,policy,secrets=[],signedIn=false,submissions=[]}){
 const criteria=job.mission.criteria,total=criteria.length;
 const hide=[...new Set(secrets.filter(s=>typeof s==='string'&&s.length>=8).flatMap(secretVariants))].sort((a,b)=>b.length-a.length);
 // Scrub first, so nothing downstream can re-introduce a session value, the model key or the runner secret.
 const safe=hideSecretsDeep({evidence:Array.isArray(loop?.evidence)?loop.evidence:[],reason:typeof loop?.reason==='string'?loop.reason:'',observations:Array.isArray(loop?.observations)?loop.observations:[],history:Array.isArray(loop?.history)?loop.history:[],submissions:Array.isArray(submissions)?submissions:[]},hide);
 const checks=!failure&&Array.isArray(loop?.evidenceChecks)?loop.evidenceChecks.filter(c=>Number.isInteger(c?.criterion)&&c.criterion>=0&&c.criterion<total&&STATUSES.includes(c.reviewedStatus)):[];
 const settled=checks.length===total&&new Set(checks.map(c=>c.criterion)).size===total;
 const verdict=failure||!STATUSES.includes(loop?.verdict)||loop.verdict!=='INCONCLUSIVE'&&!settled?'INCONCLUSIVE':loop.verdict;
 const counts={passed:settled?checks.filter(c=>c.reviewedStatus==='PASSED').length:0,failed:settled?checks.filter(c=>c.reviewedStatus==='FAILED').length:0,total};
 let evidence,reason;
 if(policy==='VERDICT_ONLY'){
  const status=i=>settled?checks.find(c=>c.criterion===i).reviewedStatus:'INCONCLUSIVE';
  evidence=criteria.map((_,i)=>status(i)+': check '+(i+1));
  reason=VERDICT_REASONS[verdict];
 }else{
  const limit=policy==='REDACTED_LINES'?300:2000,clean=v=>policy==='REDACTED_LINES'?mask(v):v;
  evidence=failure||!safe.evidence.length?['Execution stopped: '+reasonFor(failure??'RUN_STOPPED')]:safe.evidence.filter(l=>typeof l==='string'&&l.trim()).map(printable).filter(Boolean).slice(0,24).map(l=>clean(l).slice(0,limit));
  if(!evidence.length)evidence=['Execution stopped: '+reasonFor('RUN_STOPPED')];
  reason=failure?reasonFor(failure):verdict!==loop?.verdict?reasonFor('RUN_STOPPED'):clean(printable(safe.reason)).slice(0,limit)||reasonFor('RUN_STOPPED');
 }
 const provenance=loop?.provenance==='DETERMINISTIC'?'DETERMINISTIC':'CUSTOMER_MODEL';
 const result={jobId:job.id,missionVersion:job.mission.version,mode:'BROWSER_AGENT',provenance,verdict,reason,evidence,
  steps:steps({policy,observations:safe.observations,history:safe.history,signedIn,submissions:safe.submissions}),
  integrity:!failure&&verdict===loop?.verdict&&loop?.integrity!==false,counts};
 // Stay well inside the 64000-byte request limit whatever a page contained.
 for(const cap of [1000,300,120]){if(Buffer.byteLength(JSON.stringify(result))<=48000)break;result.evidence=result.evidence.map(l=>l.slice(0,cap));result.steps=result.steps.map(s=>s.slice(0,cap));}
 return result;
}
