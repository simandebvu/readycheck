// Parse only explicit evidence requirements from the APPROVED criterion text.
// Never infer a requirement from the model's finish prose or browser instructions.
// Unsupported natural language fails closed; this is not a general semantic verifier.
export function evidenceRequirement(criterion){
 const text=criterion.trim();
 let m=/^See "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'state',after:m[1]};
 m=/^From "([^"\n]+)", click "([^"\n]+)", then see "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'transition',before:m[1],action:'click',control:m[2],value:'',after:m[3]};
 m=/^From "([^"\n]+)", fill "([^"\n]+)" with "([^"\n]*)", then see "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'transition',before:m[1],action:'fill',control:m[2],value:m[3],after:m[4]};
 // Anchored forms: the text is on the starting page and the action either removes it or keeps it.
 // Text that must be gone is never put in `after`, so the model is never asked to find it. The hosted gateway
 // passes only kind/before/action/control/value/after to the model (runner/vps/outbound.py): `absent` stays here.
 m=/^From "([^"\n]+)", click "([^"\n]+)", then (no longer|still) see "([^"\n]+)"\.?$/.exec(text);
 if(m)return m[3]==='still'?{kind:'persistence',before:m[1],action:'click',control:m[2],value:'',after:m[4]}:{kind:'absence',before:m[1],action:'click',control:m[2],value:'',absent:m[4]};
 m=/^From "([^"\n]+)", fill "([^"\n]+)" with "([^"\n]*)", then (no longer|still) see "([^"\n]+)"\.?$/.exec(text);
 if(m)return m[4]==='still'?{kind:'persistence',before:m[1],action:'fill',control:m[2],value:m[3],after:m[5]}:{kind:'absence',before:m[1],action:'fill',control:m[2],value:m[3],absent:m[5]};
 m=/^URL contains "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'url',path:m[1]};
 m=/^From "([^"\n]+)", click "([^"\n]+)", then URL contains "([^"\n]+)"\.?$/.exec(text);
 if(m)return {kind:'url_transition',before:m[1],action:'click',control:m[2],value:'',path:m[3]};
 if(/^No console errors\.?$/i.test(text))return {kind:'no_console_errors'};
 if(/^No failed requests\.?$/i.test(text))return {kind:'no_failed_requests'};
 return null;
}
export function urlPathOf(raw){
 try{const u=new URL(raw);return u.pathname+u.search;}catch{return '';}
}
export function urlMatches(rawUrl,expected){
 const target=String(expected??'').trim();if(!target)return false;
 const path=urlPathOf(rawUrl);if(!path)return false;
 return path.includes(target);
}
const line=(text,expected)=>typeof text==='string'&&text.split('\n').some(l=>l.trim()===expected.trim());
// Whether X is anywhere in the text, ignoring case, with line breaks and runs of spaces read as one space.
// Broader than `line` on purpose: "no longer see" passes only when X is gone in every spelling, so "Mug" left
// inside "Camp Mug", or "Camp Mug" split over two lines, never reads as gone.
const fold=s=>s.replace(/\s+/g,' ').trim().toLowerCase();
const mentions=(text,expected)=>typeof text==='string'&&fold(text).includes(fold(expected));
// browser.mjs observe() cuts page text at 14000 characters and loop.mjs refuses anything longer. A read that hit
// the cut may have lost X past the end, so it can never show that X is gone.
export const OBSERVED_TEXT_LIMIT=14000;
const complete=o=>typeof o?.text==='string'&&o.text.trim()!==''&&o.text.length<OBSERVED_TEXT_LIMIT;
const lines=text=>new Set(text.split('\n').map(l=>l.trim()).filter(Boolean));
// The first completed runner action that matches the approved action from the approved starting text. Same rules
// as a click/fill transition: one matching control in the read before, the exact action and value, and the read
// straight after it. History holds only actions whose browser.act call succeeded (loop.mjs).
function anchoredStep(rule,observations,history){
 let code=history.length?'REQUIRED_ACTION_NOT_PERFORMED':'MISSING_COMPLETED_ACTION';
 for(const h of history){
  const before=observations.find(o=>o.id===h.observation),after=observations.find(o=>o.id===h.observation+1);
  const matches=before?.controls?.filter(c=>c.name===rule.control&&c.actions.includes(rule.action))??[];
  if(matches.length!==1||matches[0].id!==h.target||h.action!==rule.action||h.value!==rule.value)continue;
  if(!line(before.text,rule.before)){code='STARTING_STATE_NOT_ESTABLISHED';continue;}
  if(!after){code='MISSING_COMPLETED_ACTION';continue;}
  return {before,after,h};
 }
 return {code};
}
// Same origin and path, read from runner-owned URLs. Query and hash are ignored on purpose: a filter or a search often
// writes its state there. A missing or unparsable URL never counts as the same page.
const samePage=(a,b)=>{try{const x=new URL(a),y=new URL(b);return x.origin===y.origin&&x.pathname===y.pathname;}catch{return false;}};
// A line with every number replaced, so "3 products" and "2 products" read as one line that changed only in numbers.
const numberless=l=>l.replace(/\d+(?:[.,]\d+)*/g,'#');
// Continuity: of the before-read's lines, leaving out X and lines that changed only in numbers, at least half and at
// least 2 must still be there after. One shared line is not enough: a site header or nav ("Acme Store") is also on the
// site's loading and error pages, so a page that kept only its header has not been shown to be the same page with X
// removed. Lines are compared as a set, so a repeated line ("Available") counts once.
export const CONTINUITY={minKept:2,minShare:0.5};
export function continuity(beforeText,afterText,x){
 const now=lines(afterText),nowNumberless=new Set([...now].map(numberless)),gone=x.trim();
 const counted=[...lines(beforeText)].filter(l=>l!==gone&&!(!now.has(l)&&nowNumberless.has(numberless(l))));
 const kept=counted.filter(l=>now.has(l)).length;
 return {kept,counted:counted.length,ok:kept>=CONTINUITY.minKept&&kept>=CONTINUITY.minShare*counted.length};
}
// "then no longer see" and "then still see". Decided only from runner-owned observations and history: the model's
// reported status and quote never decide it. Returns null for every other form; otherwise {status:'PASSED'|'FAILED',...}
// when decided, or {status:null,code} when the run cannot show either.
// Fail-closed rule for "no longer see X". PASSED needs all of:
//  1. the approved action completed from the starting text, as for a transition;
//  2. X is a whole line in the read before the action (the same exact-line rule as See);
//  3. the read after is settled: the browser saw the same text on two reads about 300 ms apart (browser.mjs observe),
//     so a loading or half-drawn page cannot read as "X is gone" (AFTER_STATE_UNSETTLED);
//  4. the reads before and after have the same origin and path, query and hash ignored (AFTER_STATE_UNRELATED);
//  5. the read after is a complete page read: not blank and not cut at OBSERVED_TEXT_LIMIT;
//  6. X is in no form in the read after (`mentions`: case and spacing ignored, inside longer lines too), nor in any
//     later read reached without another completed action (a later action, such as Clear filter, may bring X back);
//  7. continuity (above): most of the page before is still there, so it is the same page with X removed.
// FAILED when X is still a whole line in the settled read after the action, or in a later read reached without another
// action. X left only inside a longer line is not decided.
// "still see X": X is a whole line before and after the action, and the read after differs from the read before, so the
// action demonstrably did something (a no-op click cannot pass). FAILED when a complete read after lacks the X line.
// The settle and same-path rules apply here too: an unsettled read neither passes nor fails (a page still drawing must
// not fail), and a read on another path is not this page. Continuity is not needed: the X line itself links the reads.
export function anchoredEvidence(criterion,observations,history){
 const rule=evidenceRequirement(criterion);
 if(rule?.kind!=='absence'&&rule?.kind!=='persistence')return null;
 const step=anchoredStep(rule,observations,history);
 if(!step.after)return {status:null,code:step.code};
 const {before,after,h}=step,x=rule.kind==='absence'?rule.absent:rule.after;
 const base={kind:rule.kind,before:before.id,after:after.id,action:h.action,control:rule.control};
 if(!line(before.text,x))return {status:null,code:'TEXT_NOT_SHOWN_BEFORE'};
 if(after.unsettled===true)return {status:null,code:'AFTER_STATE_UNSETTLED'};
 if(!samePage(before.url,after.url))return {status:null,code:'AFTER_STATE_UNRELATED'};
 if(rule.kind==='persistence'){
  if(line(after.text,x))return after.text===before.text?{status:null,code:'ACTION_CHANGED_NOTHING'}:{status:'PASSED',...base};
  return complete(after)?{status:'FAILED',code:'TEXT_NO_LONGER_SHOWN',...base}:{status:null,code:'AFTER_STATE_UNREADABLE'};
 }
 if(line(after.text,x))return {status:'FAILED',code:'TEXT_STILL_SHOWN',...base};
 if(!complete(after))return {status:null,code:'AFTER_STATE_UNREADABLE'};
 if(mentions(after.text,x))return {status:null,code:'TEXT_STILL_MENTIONED'};
 // Later reads of the same state: every read after `after` up to the next completed action.
 for(const o of observations.filter(o=>o.id>after.id).sort((a,b)=>a.id-b.id)){
  if(history.some(e=>e.observation>=after.id&&e.observation<o.id))break;
  if(o.unsettled!==true&&line(o.text,x))return {status:'FAILED',code:'TEXT_SHOWN_AGAIN',...base,after:o.id};
  if(mentions(o.text,x))return {status:null,code:'TEXT_STILL_MENTIONED'};
 }
 if(!continuity(before.text,after.text,x).ok)return {status:null,code:'AFTER_STATE_UNRELATED'};
 return {status:'PASSED',...base};
}
export function checkPassEvidence(criterion,outcome,observations,history){
 const rule=evidenceRequirement(criterion);
 if(!rule)return {supported:false,code:'CRITERION_NEEDS_OBSERVABLE_REQUIREMENT'};
 if(rule.kind==='absence'||rule.kind==='persistence'){const r=anchoredEvidence(criterion,observations,history);return r.status==='PASSED'?{supported:true,...r}:{supported:false,code:r.code};}
 const after=observations.find(o=>o.id===outcome.observation);
 if(!after||!line(after.text,rule.after)||outcome.quote.trim()!==rule.after.trim())return {supported:false,code:'EXPECTED_RESULT_NOT_CITED'};
 if(rule.kind==='state')return {supported:true,kind:'state',after:after.id};
 // The next observation is the result of this successfully completed runner action.
 // Reusing observation zero or a later unrelated screenshot cannot establish causality.
 const action=history.find(h=>h.observation+1===after.id);
 const before=action&&observations.find(o=>o.id===action.observation);
 if(!action||!before)return {supported:false,code:'MISSING_COMPLETED_ACTION'};
 const matches=before.controls.filter(c=>c.name===rule.control&&c.actions.includes(rule.action));
 if(matches.length!==1||matches[0].id!==action.target||action.action!==rule.action||action.value!==rule.value)return {supported:false,code:'REQUIRED_ACTION_NOT_PERFORMED'};
 if(!line(before.text,rule.before))return {supported:false,code:'STARTING_STATE_NOT_ESTABLISHED'};
 // The expected text was already showing, so the click or typing cannot be what made it appear.
 if(line(before.text,rule.after))return {supported:false,code:'RESULT_ALREADY_SHOWN'};
 return {supported:true,kind:'transition',before:before.id,after:after.id,action:action.action,control:rule.control};
}

 // Progress comes from runner-owned observations/history, never model claims.
export function missionProgress(mission,observations,history,remainingDecisions=4){
 const latest=observations.at(-1),ready=[];
 for(const [criterion,text] of mission.criteria.entries()){
  const rule=evidenceRequirement(text);if(!['transition','absence','persistence','url_transition'].includes(rule?.kind))continue;
  const anchored=rule.kind==='absence'||rule.kind==='persistence';
  const isUrl=rule.kind==='url_transition';
  const supported=anchored?Boolean(anchoredEvidence(text,observations,history).status):isUrl?Boolean(evaluateDeterministicRule(text,observations,history,null).status==='PASSED'):observations.some(o=>checkPassEvidence(text,{observation:o.id,quote:rule.after},observations,history).supported);
  if(supported)continue;
  // An attempted transition is not automatically retried, including a no-op.
  const attempted=history.some(h=>{
   const before=observations.find(o=>o.id===h.observation);
   const control=before?.controls.find(c=>c.id===h.target);
   return h.action===rule.action&&control?.name===rule.control&&h.value===rule.value&&line(before.text,rule.before);
  });
  // A transition is ready while its result is not shown yet; an anchored check while its text still is; a URL transition while URL doesn't match yet.
  if(attempted||!latest||!line(latest.text,rule.before)||(anchored?!line(latest.text,rule.absent??rule.after):isUrl?urlMatches(latest.url,rule.path):line(latest.text,rule.after)))continue;
  const matches=latest.controls.filter(c=>c.name===rule.control&&c.actions.includes(rule.action));
  // No expectedResult for "no longer see": the model is never pointed at text it should not find.
  if(matches.length===1)ready.push({criterion,action:rule.action,target:matches[0].id,value:rule.value,...(rule.kind==='absence'?{}:isUrl?{expectedUrl:rule.path}:{expectedResult:rule.after})});
 }
 return {remainingDecisions,readyActions:ready,canFinish:remainingDecisions<=1||ready.length===0};
}

// Deterministic privileged-state rule evaluator (RobotArena-style: write rules once at approval time,
// score every run directly from browser state without asking an LLM to judge).
export function evaluateDeterministicRule(criterion,observations,history,telemetry=null){
 const rule=evidenceRequirement(criterion);
 if(!rule)return {status:'INCONCLUSIVE',code:'CRITERION_NEEDS_OBSERVABLE_REQUIREMENT',observation:0,quote:'Unsupported criterion shape'};
 const lastObs=observations.at(-1)??{id:0,url:'',text:''};
 if(rule.kind==='state'){
  const hit=observations.find(o=>line(o.text,rule.after));
  if(hit)return {status:'PASSED',kind:'state',after:hit.id,observation:hit.id,quote:rule.after};
  return {status:'FAILED',kind:'state',code:'EXPECTED_RESULT_NOT_CITED',observation:lastObs.id,quote:`Expected line "${rule.after}" was not shown`};
 }
 if(rule.kind==='url'){
  const hit=observations.find(o=>urlMatches(o.url,rule.path));
  if(hit)return {status:'PASSED',kind:'url',after:hit.id,observation:hit.id,quote:`URL ${urlPathOf(hit.url)}`};
  return {status:'FAILED',kind:'url',code:'EXPECTED_URL_NOT_REACHED',observation:lastObs.id,quote:`URL was ${urlPathOf(lastObs.url)||'(unknown)'}, expected "${rule.path}"`};
 }
 if(rule.kind==='no_console_errors'){
  if(!telemetry||!Array.isArray(telemetry.consoleErrors)||!Array.isArray(telemetry.pageErrors))return {status:'INCONCLUSIVE',kind:'no_console_errors',code:'TELEMETRY_UNAVAILABLE',observation:lastObs.id,quote:'Browser error telemetry unavailable'};
  const errs=[...telemetry.consoleErrors,...telemetry.pageErrors];
  if(!errs.length)return {status:'PASSED',kind:'no_console_errors',after:lastObs.id,observation:lastObs.id,quote:'0 console or page errors'};
  return {status:'FAILED',kind:'no_console_errors',code:'CONSOLE_ERRORS_OBSERVED',observation:lastObs.id,quote:`${errs.length} browser error(s): ${errs[0]}`};
 }
 if(rule.kind==='no_failed_requests'){
  if(!telemetry||!Array.isArray(telemetry.failedRequests))return {status:'INCONCLUSIVE',kind:'no_failed_requests',code:'TELEMETRY_UNAVAILABLE',observation:lastObs.id,quote:'Browser network telemetry unavailable'};
  const reqs=telemetry.failedRequests;
  if(!reqs.length)return {status:'PASSED',kind:'no_failed_requests',after:lastObs.id,observation:lastObs.id,quote:'0 failed HTTP requests'};
  const first=reqs[0];
  return {status:'FAILED',kind:'no_failed_requests',code:'FAILED_REQUESTS_OBSERVED',observation:lastObs.id,quote:`${reqs.length} failed request(s): ${first.method} ${first.path} (HTTP ${first.status})`};
 }
 if(rule.kind==='absence'||rule.kind==='persistence'){
  const r=anchoredEvidence(criterion,observations,history);
  if(r.status==='PASSED')return {status:'PASSED',...r,observation:r.after,quote:rule.kind==='absence'?`not shown; observation ${r.before} showed ${rule.absent}`:rule.after};
  if(r.status==='FAILED')return {status:'FAILED',...r,observation:r.after,quote:rule.kind==='absence'?rule.absent:`"${rule.after}" was no longer shown`};
  return {status:'INCONCLUSIVE',kind:rule.kind,code:r.code,observation:lastObs.id,quote:r.code};
 }
 if(rule.kind==='transition'){
  const step=anchoredStep(rule,observations,history);
  if(!step.after)return {status:'INCONCLUSIVE',kind:'transition',code:step.code,observation:lastObs.id,quote:step.code};
  const {before,after,h}=step;
  const base={kind:'transition',before:before.id,after:after.id,action:h.action,control:rule.control};
  if(line(before.text,rule.after))return {status:'INCONCLUSIVE',...base,code:'RESULT_ALREADY_SHOWN',observation:before.id,quote:rule.after};
  if(line(after.text,rule.after))return {status:'PASSED',...base,observation:after.id,quote:rule.after};
  return {status:'FAILED',...base,code:'EXPECTED_RESULT_NOT_CITED',observation:after.id,quote:`After ${h.action} "${rule.control}", "${rule.after}" was not shown`};
 }
 if(rule.kind==='url_transition'){
  const step=anchoredStep(rule,observations,history);
  if(!step.after)return {status:'INCONCLUSIVE',kind:'url_transition',code:step.code,observation:lastObs.id,quote:step.code};
  const {before,after,h}=step;
  const base={kind:'url_transition',before:before.id,after:after.id,action:h.action,control:rule.control};
  if(urlMatches(after.url,rule.path))return {status:'PASSED',...base,observation:after.id,quote:`URL ${urlPathOf(after.url)}`};
  return {status:'FAILED',...base,code:'EXPECTED_URL_NOT_REACHED',observation:after.id,quote:`After ${h.action} "${rule.control}", URL was ${urlPathOf(after.url)||'(unknown)'}`};
 }
 return {status:'INCONCLUSIVE',code:'CRITERION_NEEDS_OBSERVABLE_REQUIREMENT',observation:lastObs.id,quote:'Unsupported criterion shape'};
}
