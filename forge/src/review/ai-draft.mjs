import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {assertPrivacyActive} from '../privacy/fence.mjs';
import {cleanText,normaliseCheck,parseCheck,MAX_CHECKS} from './check-shapes.mjs';
import {draftChecksFromTicket} from './ticket-draft.mjs';
import {readSiteCheck,hostedRevision} from './site-check.mjs';
import {isVercelPreview} from './project-config.mjs'; // *.vercel.app needs no site check, as for runs.
import {suggestionKey} from './service.mjs';
import {isDraftQuestion} from '../shared/draft-grounding.mjs';
// The kinds the browser service drafts (shared/draft-grounding.mjs). It never drafts the anchored "no longer see" or
// "still see" kinds, so any it returns are dropped here like any other unknown kind.
const DRAFT_KINDS=['SEE','NOT_SEE','CLICK_THEN_SEE','FILL_THEN_SEE'];
// AI draft checks (Claude Sonnet through ReadyCheck's browser service). Off unless READYCHECK_AI_DRAFT_ENABLED=true.
// A draft is only ever a suggestion: it lands in the same slot an agent suggestion uses, is never a version,
// never approves anything and never starts a run. A person still reviews, edits and approves.
//
// Records (all covered by privacy/records.mjs):
//  ai-draft-v1:<issue>                         which lease is the latest for the issue (one in flight per issue)
//  ai-draft-lease-v1:<issue>:<sourceHash>:<n>  create-only lease: ticket lines sent, who asked, a hash of the lease token
//  ai-draft-lease-v1:...:<n>:result            create-only outcome (READY or FAILED), so a lease is answered once
//  ai-draft-site-v1:<k>                        create-only site slots, k=1..10: the site's lifetime draft count
export const AI_DRAFT_AGENT='ReadyCheck draft (Claude Sonnet)';
export const AI_DRAFT_MARK='AI_DRAFT';
export const DRAFTS_PER_VERSION=3,DRAFTS_PER_SITE=10,PENDING_MS=10*60000,COMPLETE_MS=15*60000;
const LEASE_SLOTS=6; // Refused before any spend (busy, paused) does not use one of the three.
export const aiDraftEnabled=()=>typeof process!=='undefined'&&process?.env?.READYCHECK_AI_DRAFT_ENABLED==='true';
export const pointerKey=id=>`ai-draft-v1:${id}`;
export const leaseKey=(id,sourceHash,n)=>`ai-draft-lease-v1:${id}:${sourceHash}:${n}`;
export const siteSlotKey=k=>`ai-draft-site-v1:${k}`;
const sha=v=>createHash('sha256').update(String(v)).digest('hex');
const ISSUE=/^\d{1,18}$/,TOKEN=/^[a-f0-9]{64}$/,PROJECT=/^[A-Z][A-Z0-9_]{0,19}$/;
// Plain reasons the panel can show. Codes come from the browser service's closed list; anything else reads as the generic one.
export const DRAFT_REASONS=Object.freeze({
 SITE_UNAVAILABLE:'ReadyCheck\'s browser could not open the preview start page. Check the site in Setup, then try again.',
 SITE_BUSY:'Another check was using the preview site. Try again in a few minutes.',
 MODEL_UNAVAILABLE:'The draft could not be made this time. Try again later.',
 MODEL_OUTPUT_INVALID:'The draft could not be made this time. Try again later.',
 CONNECTION_CHANGED:'The project\'s connection to ReadyCheck\'s browser changed. Refresh and try again.',
 DRAFT_DISABLED:'AI draft checks are paused on ReadyCheck\'s browser. Try again later.',
 DRAFT_RATE_LIMITED:'Too many drafts were asked for on this site in the last hour. Try again later.',
 DRAFT_BUSY:'ReadyCheck\'s browser is busy with other drafts. Try again in a few minutes.',
 UNREACHABLE:'ReadyCheck\'s browser could not be reached. Try again in a few minutes.',
 TIMED_OUT:'ReadyCheck\'s browser did not answer in time. Try again.',
 DRAFT_TOO_LARGE:'The preview page or the ticket was too long to draft from. Shorten the acceptance criteria, then try again.',
 SUGGESTION_WAITING:'A coding agent\'s suggestion is waiting. Save or edit those checks first.',
 NO_CHECKS:'No check could be matched to the preview page. Add the exact words the page should show to the acceptance criteria, then try again.'
});
// Why the panel's "Draft checks with AI" button cannot be pressed, said before the click (status().blockedReason).
export const AVAILABILITY_REASONS=Object.freeze({
 CONNECT:'Connect this project to ReadyCheck’s browser in Setup first.',
 SITE:'Verify your site in Setup first.',
 USED_VERSION:`This version of the ticket has had its ${DRAFTS_PER_VERSION} AI drafts. Change the ticket, or write the checks yourself.`,
 USED_SITE:`This Jira site has used its ${DRAFTS_PER_SITE} AI drafts.`,
 SUGGESTION:'A coding agent’s suggestion is waiting. Save or edit those checks first.',
 UNKNOWN:'AI drafts could not be checked just now. Refresh to try again.'
});
// Refusals before anything was opened or spent: they do not count toward the three drafts per ticket version or the site's ten.
const REFUSED=new Set(['DRAFT_DISABLED','DRAFT_RATE_LIMITED','DRAFT_BUSY','CONNECTION_CHANGED','UNREACHABLE','DRAFT_TOO_LARGE','SITE_BUSY']);
const reasonOf=code=>DRAFT_REASONS[code]??DRAFT_REASONS.MODEL_UNAVAILABLE;
// The ticket's acceptance criteria as plain lines: the lines the deterministic drafter used, then the rest.
export function draftCriteriaOf(issue){
 const {criteria,sources,ticketCriteria}=draftChecksFromTicket(String(issue?.description??''));
 // Lines kept as prose by the deterministic drafter (headings, notes) are not criteria; ticketCriteria lists the plain ones.
 const exact=sources.filter((_,i)=>parseCheck(criteria[i]).kind!=='FREE_TEXT');
 const out=[];
 for(const line of [...exact,...ticketCriteria]){const t=cleanText(line).slice(0,300);if(t&&!out.includes(t))out.push(t);}
 return out.slice(0,MAX_CHECKS);
}
// Second, independent check of what the browser service returns, against the lease's own ticket lines.
// Page grounding happened on the browser service (it has the page); here every check must parse with the
// panel's grammar, name a criterion, and quote its expected words, typed value or "must not see" text from the ticket.
export function revalidateDraft(result,lease){
 const ticket=[lease.summary,...lease.criteria].filter(t=>typeof t==='string').map(cleanText).filter(Boolean);
 const inTicket=s=>ticket.some(t=>t.includes(s));
 const checks=[],questions=[],seen=new Set();
 for(const c of Array.isArray(result?.checks)?result.checks.slice(0,MAX_CHECKS):[]){
  if(!c||!DRAFT_KINDS.includes(c.kind)||typeof c.text!=='string'||!Number.isInteger(c.criterion)||c.criterion<1||c.criterion>lease.criteria.length)continue;
  let check;try{check=normaliseCheck({kind:c.kind,text:c.text});}catch{continue;}
  if(check.text!==c.text||seen.has(check.text))continue;
  const p=parseCheck(check.text);
  if(p.kind!==c.kind)continue;
  if(['CLICK_THEN_SEE','FILL_THEN_SEE','NOT_SEE'].includes(p.kind)&&!inTicket(p.see))continue;
  if(p.kind==='FILL_THEN_SEE'&&p.value&&!inTicket(p.value))continue;
  seen.add(check.text);checks.push({kind:check.kind,text:check.text,source:lease.criteria[c.criterion-1]});
 }
 for(const raw of Array.isArray(result?.openQuestions)?result.openQuestions.slice(0,8):[]){
  // Only the browser service's fixed question sentences; any free text (for example a model's own question) is dropped.
  if(typeof raw!=='string'||raw.length>700)continue;
  const t=cleanText(raw);
  if(isDraftQuestion(t)&&!questions.includes(t))questions.push(t);
 }
 const order={SEE:0,CLICK_THEN_SEE:1,FILL_THEN_SEE:2,NOT_SEE:3};
 return {checks:checks.map((c,i)=>({c,i})).sort((a,b)=>order[a.c.kind]-order[b.c.kind]||a.i-b.i).map(x=>x.c),openQuestions:questions};
}
export function createAiDraftService({store,review=null,enabled=aiDraftEnabled,remote=null,previewUrlFor=null,siteToken=async()=>null,connectionFor=k=>hostedRevision(store,k),siteCheck=(k,url)=>readSiteCheck(store,k,url),currentSourceHash=null,now=Date.now,newToken=()=>randomBytes(32).toString('hex')}){
 const iso=()=>new Date(now()).toISOString();
 async function latest(issueId){
  const pointer=await store.get(pointerKey(issueId));
  if(!pointer||typeof pointer.sourceHash!=='string'||!Number.isInteger(pointer.n))return null;
  const key=leaseKey(issueId,pointer.sourceHash,pointer.n),lease=await store.get(key);
  return lease?{key,lease,result:await store.get(key+':result')}:null;
 }
 async function usedForVersion(issueId,sourceHash){
  let used=0,next=null;
  for(let n=1;n<=LEASE_SLOTS;n++){
   const lease=await store.get(leaseKey(issueId,sourceHash,n));
   if(!lease){next=n;break;}
   const result=await store.get(leaseKey(issueId,sourceHash,n)+':result');
   if(!(result?.state==='FAILED'&&result.refused===true))used++;
  }
  return {used,next};
 }
 async function siteUsed(){let used=0;for(let k=1;k<=DRAFTS_PER_SITE;k++)if(await store.get(siteSlotKey(k)))used++;return used;}
 async function claimSiteSlot(){
  for(let k=1;k<=DRAFTS_PER_SITE;k++){
   if(await store.get(siteSlotKey(k)))continue;
   try{await store.create(siteSlotKey(k),{at:iso()});return k;}catch{} // Someone else took it: try the next one.
  }
  return null;
 }
 const releaseSiteSlot=async k=>{if(k&&typeof store.delete==='function')await store.delete(siteSlotKey(k)).catch(()=>{});};
 function view(found,sourceHash){
  if(!found)return {state:'none'};
  const {lease,result}=found,base={at:lease.at,stale:lease.sourceHash!==sourceHash};
  if(result?.state==='READY')return {...base,state:'ready',checks:result.checks??0,questions:result.questions??0};
  if(result?.state==='FAILED')return {...base,state:'failed',reason:reasonOf(result.code)};
  if(now()-lease.startedAt>PENDING_MS)return {...base,state:'failed',reason:DRAFT_REASONS.TIMED_OUT};
  return {...base,state:'pending'};
 }
 // Whether this person could ask for a draft now, without starting anything. `blocked` is a code the panel
 // uses to decide what to show: EDIT and CRITERIA hide the button; the others show it disabled with `blockedReason`.
 async function availability(state,left){
  if(state.canEdit!==true)return {blocked:'EDIT'};
  const projectKey=state.issue.projectKey??String(state.issue.key).split('-')[0];
  if(!await connectionFor(projectKey))return {blocked:'CONNECT',blockedReason:AVAILABILITY_REASONS.CONNECT};
  const previewUrl=previewUrlFor?await previewUrlFor(projectKey):null;
  if(!isVercelPreview(previewUrl)&&(await siteCheck(projectKey,previewUrl))?.ok!==true)return {blocked:'SITE',blockedReason:AVAILABILITY_REASONS.SITE};
  if(!draftCriteriaOf(state.issue).length)return {blocked:'CRITERIA'};
  if(await waitingAgentSuggestion(state.issue.id,state.sourceHash))return {blocked:'SUGGESTION',blockedReason:AVAILABILITY_REASONS.SUGGESTION};
  if(left.leftForVersion<=0)return {blocked:'USED_VERSION',blockedReason:AVAILABILITY_REASONS.USED_VERSION};
  if(left.leftForSite<=0)return {blocked:'USED_SITE',blockedReason:AVAILABILITY_REASONS.USED_SITE};
  return {blocked:null};
 }
 // What the panel polls: none, pending, ready or failed (with a plain reason), and how many drafts are left.
 // `loaded` is the review state when the caller already has it (the panel's load), so the ticket is not read twice.
 async function status(id,loaded=null){
  if(enabled()!==true)return {enabled:false};
  const state=loaded??await review.load(id);
  const {used}=await usedForVersion(state.issue.id,state.sourceHash);
  const left={leftForVersion:Math.max(0,DRAFTS_PER_VERSION-used),leftForSite:Math.max(0,DRAFTS_PER_SITE-await siteUsed())};
  const access=await availability(state,left).catch(()=>({blocked:'UNKNOWN',blockedReason:AVAILABILITY_REASONS.UNKNOWN}));
  return {enabled:true,...view(await latest(state.issue.id),state.sourceHash),...left,available:access.blocked===null,...access};
 }
 async function request(id,actor){
  if(enabled()!==true)throw Error('AI draft checks are not available on this site yet.');
  if(!actor)throw Error('Sign in to Jira before asking for a draft.');
  await assertPrivacyActive(store);
  const state=await review.load(id);
  if(state.canEdit!==true)throw Error('You need Edit Issues permission on this ticket to ask for a draft. Nothing was started.');
  const issueId=state.issue.id,projectKey=state.issue.projectKey??String(state.issue.key).split('-')[0];
  const setupRevision=await connectionFor(projectKey);
  if(!setupRevision)throw Error('Connect this project to ReadyCheck\'s browser in Setup first. Nothing was started.');
  const previewUrl=await previewUrlFor(projectKey);
  if(!isVercelPreview(previewUrl)&&(await siteCheck(projectKey,previewUrl))?.ok!==true)throw Error('Check the preview site in ReadyCheck Setup first. A draft is only made from a verified site. Nothing was started.');
  const criteria=draftCriteriaOf(state.issue);
  if(!criteria.length)throw Error('Add acceptance criteria to the ticket first. Nothing was started.');
  const summary=cleanText(state.issue.title??'').slice(0,255);
  if(await waitingAgentSuggestion(issueId,state.sourceHash))throw Error(DRAFT_REASONS.SUGGESTION_WAITING+' Nothing was started.');
  const current=await latest(issueId);
  if(current&&!current.result&&now()-current.lease.startedAt<=PENDING_MS)throw Error('A draft is already being made for this ticket. Wait for it to finish.');
  const {used,next}=await usedForVersion(issueId,state.sourceHash);
  if(used>=DRAFTS_PER_VERSION||!next)throw Error(`This version of the ticket has had its ${DRAFTS_PER_VERSION} drafts. Change the ticket, or write the checks yourself.`);
  await assertPrivacyActive(store);
  const slot=await claimSiteSlot();
  if(!slot)throw Error(`This Jira site has used its ${DRAFTS_PER_SITE} AI drafts.`);
  const token=newToken(),key=leaseKey(issueId,state.sourceHash,next);
  const lease={issueId,projectKey,setupRevision,sourceHash:state.sourceHash,n:next,siteSlot:slot,tokenHash:sha(token),criteria,summary,actor,at:iso(),startedAt:now()};
  try{await store.create(key,lease);}catch{await releaseSiteSlot(slot);throw Error('Another draft started at the same time. Refresh the panel.');}
  await store.set(pointerKey(issueId),{sourceHash:state.sourceHash,n:next,at:lease.at});
  let reply=null;
  try{const st=await siteToken(projectKey,previewUrl);reply=await remote('/v1/draft',{projectKey,setupRevision,issueId,leaseToken:token,criteria,summary,...(st?{siteToken:st}:{})});}catch{reply={accepted:false,code:'UNREACHABLE'};}
  if(reply?.accepted!==true){
   const code=REFUSED.has(reply?.code)?reply.code:'UNREACHABLE';
   // Nothing was opened or spent: the site slot is given back and this attempt does not count.
   try{await store.create(key+':result',{state:'FAILED',code,refused:true,at:iso()});await releaseSiteSlot(slot);}catch{}
  }
  return status(id);
 }
 // A current suggestion from another agent (Rovo, a coding agent) is never replaced by a draft.
 async function waitingAgentSuggestion(issueId,sourceHash){
  const saved=await store.get(suggestionKey(issueId));
  return Boolean(saved&&Array.isArray(saved.checks)&&saved.checksFrom!==AI_DRAFT_MARK&&saved.sourceHash===sourceHash);
 }
 // The lease named by the browser service or the gateway, checked against its stored token hash.
 async function leaseFor({issueId,leaseToken,projectKey,setupRevision},windowMs){
  if(enabled()!==true)throw Error('AI draft checks are disabled');
  if(!ISSUE.test(issueId??'')||!TOKEN.test(leaseToken??'')||!PROJECT.test(projectKey??'')||!Number.isInteger(setupRevision))throw Error('Invalid draft lease');
  const found=await latest(issueId);
  const hash=Buffer.from(sha(leaseToken),'hex');
  if(!found||!TOKEN.test(found.lease.tokenHash??'')||!timingSafeEqual(hash,Buffer.from(found.lease.tokenHash,'hex')))throw Error('Unknown or replaced draft lease');
  if(found.lease.projectKey!==projectKey||found.lease.setupRevision!==setupRevision)throw Error('Draft lease belongs to another connection');
  if(now()-found.lease.startedAt>windowMs)throw Error('Draft lease expired');
  return found;
 }
 // Called by the Sonnet gateway, before and after it reserves money. Not a run lease and not a budget slot.
 async function authorize(args){
  const {key,lease,result}=await leaseFor(args,PENDING_MS);
  if(result)throw Error('Draft already answered');
  if(currentSourceHash&&await currentSourceHash(lease.issueId)!==lease.sourceHash)throw Error('The ticket changed');
  // The draft id names this lease only: the same lease always gives the same id (the gateway's replay guard), and the
  // lease's random token hash keeps it apart from another ReadyCheck app's lease for the same ticket on the same site.
  return {authorized:true,issueId:lease.issueId,draftId:sha(key+':'+lease.tokenHash),criteria:lease.criteria,summary:lease.summary};
 }
 // The browser service's result. Answered once per lease; a repeat gets the same acknowledgement.
 async function complete(args){
  const {key,lease,result:previous}=await leaseFor(args,COMPLETE_MS);
  if(previous)return {issueId:lease.issueId,state:previous.state};
  const input=args.result;
  await assertPrivacyActive(store);
  if(input?.outcome==='READY'){
   const {checks,openQuestions}=revalidateDraft(input,lease);
   if(await waitingAgentSuggestion(lease.issueId,lease.sourceHash)){await store.create(key+':result',{state:'FAILED',code:'SUGGESTION_WAITING',at:iso()});return {issueId:lease.issueId,state:'FAILED'};}
   if(!checks.length&&!openQuestions.length){await store.create(key+':result',{state:'FAILED',code:'NO_CHECKS',at:iso()});return {issueId:lease.issueId,state:'FAILED'};}
   await store.create(key+':result',{state:'READY',checks:checks.length,questions:openQuestions.length,at:iso()});
   // The same slot as an agent suggestion (review/service.mjs suggestionFor). It replaces only an earlier AI draft or a stale suggestion.
   await store.set(suggestionKey(lease.issueId),{checks,agent:AI_DRAFT_AGENT,checksFrom:AI_DRAFT_MARK,openQuestions,...(lease.actor?{actor:lease.actor}:{}),at:iso(),sourceHash:lease.sourceHash});
   return {issueId:lease.issueId,state:'READY'};
  }
  const code=typeof input?.code==='string'&&Object.hasOwn(DRAFT_REASONS,input.code)?input.code:'MODEL_UNAVAILABLE';
  // Refused before anything was spent (too large, site busy): the attempt does not count and the site slot is given back.
  const refused=REFUSED.has(code);
  await store.create(key+':result',{state:'FAILED',code,...(refused?{refused:true}:{}),at:iso()});
  if(refused)await releaseSiteSlot(lease.siteSlot);
  return {issueId:lease.issueId,state:'FAILED'};
 }
 return {request,status,authorize,complete};
}
