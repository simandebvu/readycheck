import {createHash} from 'node:crypto';
import {validatePreviewUrl} from './project-config.mjs';
import {previewCriterionKind} from './preview-plan.mjs';
export const INSTANT_LIMIT=25;
const MAX_HTML_BYTES=1000000;
const APPROVAL_TTL_MS=86400000;
const sha256=v=>createHash('sha256').update(String(v)).digest('hex');
function decodeEntities(s){
 return String(s??'').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).replace(/\s+/g,' ').trim();
}
export function parseHtml(html){
 const raw=String(html??'');
 const titleMatch=raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
 const title=titleMatch?decodeEntities(titleMatch[1]):'';
 const withoutCode=raw.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi,' ');
 const visibleText=decodeEntities(withoutCode.replace(/<[^>]+>/g,' '));
 const controls=[];
 for(const m of withoutCode.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
  const label=decodeEntities(m[2].replace(/<[^>]+>/g,' '));
  if(label)controls.push(label);
 }
 for(const m of withoutCode.matchAll(/<input\b[^>]*\b(?:value|aria-label|placeholder)=["']([^"']+)["'][^>]*>/gi)){
  const label=decodeEntities(m[1]);
  if(label)controls.push(label);
 }
 for(const m of withoutCode.matchAll(/\baria-label=["']([^"']+)["']/gi)){
  const label=decodeEntities(m[1]);
  if(label)controls.push(label);
 }
 const headings=[];
 for(const m of withoutCode.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)){
  const text=decodeEntities(m[1].replace(/<[^>]+>/g,' '));
  if(text)headings.push(text);
 }
 const errorPatterns=[/\b404\b.{0,24}\bnot found\b/i,/\binternal server error\b/i,/\bapplication error\b/i,/\bDEPLOYMENT_NOT_FOUND\b/i];
 const errorSignals=errorPatterns.filter(p=>p.test(visibleText)).map(p=>p.source);
 return {title,visibleText,controls:[...new Set(controls)],headings,errorSignals};
}
const quotedStrings=s=>[...String(s??'').matchAll(/["“”]([^"“”]{1,200})["“”]/g)].map(m=>m[1].trim()).filter(Boolean);
const includesCI=(haystack,needle)=>String(haystack??'').toLowerCase().includes(String(needle??'').toLowerCase());
export function evaluateCriterion(criterion,page,httpStatus){
 const text=String(criterion??'').trim();
 const quotes=quotedStrings(text);
 // HTML source is not a rendered browser observation. Never infer visibility,
 // absence, control semantics or completed actions from source text.
 if(previewCriterionKind(text)==='HTTP_STATUS')return {
  criterion:text,status:httpStatus===200?'PASSED':'FAILED',
  observation:`The page answered with HTTP ${httpStatus}. This does not show that the page renders or that its scripts work.`
 };
 if(previewCriterionKind(text)==='DOCUMENT_TITLE'&&quotes.length===1){
  const ok=includesCI(page.title,quotes[0]);
  return {criterion:text,status:ok?'PASSED':'FAILED',observation:`The page title was "${page.title}"; this check expects "${quotes[0]}". Nothing was checked in a browser.`};
 }
 return {criterion:text,status:'NEEDS_BROWSER',observation:'This can only be confirmed in a real browser. Run a browser check on the approved checks.'};
}
export function createInstantCheckService({store,review,fetcher=fetch,clock=()=>new Date().toISOString(),now=Date.now,executionAllowed=()=>false}){
 const key=(issueId,n)=>`instant-check-v1:${issueId}:${n}`;
 async function list(issueId){
  const out=[];
  for(let n=1;n<=INSTANT_LIMIT;n++){
   const r=await store.get(key(issueId,n));
   if(!r)break;
   // Preserve stored history, but never reuse legacy source-text passes as proof.
   out.push(r.evidenceScope==='HTTP_AND_DOCUMENT_TITLE_ONLY'?r:{...r,
    verdict:'PARTIAL',summary:'Older quick page check: nothing was checked in a browser. Run a browser check on the approved checks instead.',
    criteriaResults:(r.criteriaResults??[]).map(c=>({...c,status:'NEEDS_BROWSER',observation:'This older result does not count as a browser check.'}))
   });
  }
  return out;
 }
 async function run(issueId,{previewUrl,origin='JIRA_PANEL'}={},actor){
  // Production callers deliberately provide no override. This new mode has no
  // approved budget/target reservation protocol yet; existing browser allowances
  // must never implicitly authorize it. Tests inject an in-memory policy only.
  if(await executionAllowed()!==true)throw Error('The quick page check is paused. To test the preview, approve the checks and choose “Run browser check”.');
  if(!actor)throw Error('Sign in to Jira before running a quick page check.');
  const url=validatePreviewUrl(previewUrl,{anyHost:false}); // The quick page check stays on *.vercel.app.
  const state=await review.load(String(issueId));
  if(state.status!=='APPROVED'||state.current?.type!=='APPROVED')throw Error('Approve the current version of the checks before running a quick page check.');
  const age=now()-Date.parse(state.current.at);
  if(!Number.isFinite(age)||age<0||age>APPROVAL_TTL_MS)throw Error('This approval is more than 24 hours old. Save the checks again and approve the new version.');
  const prior=await list(state.issue.id);
  if(prior.length>=INSTANT_LIMIT)throw Error('This ticket has reached the limit of 25 quick page checks. Earlier results are kept.');
  const started=now();
  let httpStatus=0,html='',fetchError='';
  try{
   const res=await fetcher(url,{method:'GET',redirect:'manual',headers:{Accept:'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1','User-Agent':'ReadyCheck-Forge/6.0'},signal:AbortSignal.timeout(8000)});
   httpStatus=res.status;
   if(res.status>=300&&res.status<400)fetchError=`The preview redirected (HTTP ${res.status}). Previews that need a login or are protected cannot be checked.`;
   else if(!res.ok)fetchError=`The preview answered with HTTP ${res.status}.`;
   else{
    html=await res.text();
    if(html.length>MAX_HTML_BYTES)fetchError='The preview page is larger than 1 MB, which is more than a quick page check reads.';
   }
  }catch(e){
   fetchError=e?.name==='TimeoutError'||e?.name==='AbortError'?'The preview did not answer within 8 seconds.':'The preview address could not be reached.';
  }
  const elapsedMs=Math.max(0,now()-started);
  let verdict,summary,criteriaResults=[],pageTitle='',contentSha256='';
  if(fetchError){
   verdict='BLOCKED';
   summary=fetchError;
   criteriaResults=state.current.mission.criteria.map(c=>({criterion:c,status:'BLOCKED',observation:fetchError}));
  }else{
   const page=parseHtml(html);
   pageTitle=page.title;
   contentSha256=sha256(html);
   criteriaResults=state.current.mission.criteria.map(c=>evaluateCriterion(c,page,httpStatus));
   const passed=criteriaResults.filter(c=>c.status==='PASSED').length;
   const failed=criteriaResults.filter(c=>c.status==='FAILED').length;
   const needsBrowser=criteriaResults.filter(c=>c.status==='NEEDS_BROWSER').length;
   if(failed>0){
    verdict='FAILED';
    summary=`Quick page check: ${passed} passed, ${failed} failed. ${needsBrowser} ${needsBrowser===1?'check still needs':'checks still need'} a browser run.`;
   }else if(needsBrowser>0){
    verdict='PARTIAL';
    summary=`Quick page check: ${passed} passed. ${needsBrowser} ${needsBrowser===1?'check':'checks'} can only be confirmed by a browser run.`;
   }else{
    verdict='PASSED';
    summary=`${passed===1?'The 1 page-level check':'All '+passed+' page-level checks'} passed (HTTP ${httpStatus}, ${elapsedMs} ms). Nothing was checked in a browser.`;
   }
  }
  const slot=prior.length+1;
  const record={
   id:`instant-${state.issue.id}-${slot}-${sha256(url+started).slice(0,8)}`,
   slot,
   mode:'FORGE_INSTANT_PREVIEW',
   evidenceScope:'HTTP_AND_DOCUMENT_TITLE_ONLY',
   evidenceLabel:'Preview checks — HTTP / document title only',
   browserBehavior:'UNVERIFIED',
   coverage:{previewPassed:criteriaResults.filter(c=>c.status==='PASSED').length,
    previewFailed:criteriaResults.filter(c=>c.status==='FAILED').length,
    browserRequired:state.current.mission.criteria.filter(c=>previewCriterionKind(c)==='BROWSER_REQUIRED').length},
   issueId:state.issue.id,
   issueKey:state.issue.key,
   missionVersion:state.current.mission.version,
   approvalRevision:state.revision,
   checksVersion:state.checksVersion,
   sourceHash:state.sourceHash,
   previewUrl:url,
   httpStatus,
   elapsedMs,
   pageTitle,
   contentSha256,
   verdict,
   summary,
   criteriaResults,
   actor,
   origin:origin==='ATLASSIAN_MCP'?'ATLASSIAN_MCP':'JIRA_PANEL',
   at:clock()
  };
  await store.create(key(state.issue.id,slot),record);
  return record;
 }
 return {list,run};
}
export function formatEvidenceComment(record){
 const icon={PASSED:'[PASSED]',FAILED:'[FAILED]',PARTIAL:'[PARTLY CHECKED — NEEDS A BROWSER RUN]',BLOCKED:'[BLOCKED]'}[record.verdict]??`[${record.verdict}]`;
 const lines=[
  `ReadyCheck quick page check ${icon} — ${record.summary}`,
  'What was checked: the page response and its title only. Nothing was checked in a browser.',
  `Preview: ${record.previewUrl} (HTTP ${record.httpStatus||'—'}, ${record.elapsedMs} ms)`,
  `Approved version: ${record.checksVersion??record.approvalRevision} · Checks ${String(record.missionVersion).slice(0,12)} · Page content ${String(record.contentSha256||'—').slice(0,12)}`,
  '',
  ...record.criteriaResults.map((c,i)=>`${i+1}. [${c.status}] ${c.criterion} — ${c.observation}`),
  '',
  'ReadyCheck did not change the ticket status. A person still decides whether to accept this ticket.'
 ];
 return {
  type:'doc',
  version:1,
  content:lines.map(text=>({type:'paragraph',content:text?[{type:'text',text}]:[]}))
 };
}
