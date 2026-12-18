import {assertPrivacyActive} from '../privacy/fence.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {createCustomerHistory,customerJobKey,validSlot} from './history.mjs';
import {periodAllowance,jobWithinAllowance} from './allowance.mjs';
import {validatePreviewUrl} from '../review/project-config.mjs';
import {validateSignInPath} from '../review/sign-in-path.mjs';
import {readTestAccount,testAccountSecretKey,base32Bytes,totp,totpSecondsLeft} from '../review/test-account.mjs';
import {validateOwnTarget,enforceEvidencePolicy} from '../own-runner/policy.mjs';
import {ownPendingKey,refuse} from '../own-runner/service.mjs';
import {APPROVAL_HOURS,approvalTooOld,approvalExpiryLabel,targetChangedSince} from '../execution/presentation.mjs';
// Fixed refusals from the hosted pre-flight. Each is shown as written; none of them reserves or uses a run.
const NOTHING=' Nothing was started and no run was used.';
export const PREFLIGHT_MESSAGE={
 PREFLIGHT_GLOBAL_DISABLED:"ReadyCheck's browser is paused."+NOTHING,
 PREFLIGHT_GLOBAL_EXPIRED:"ReadyCheck's browser is not taking runs right now."+NOTHING,
 PREFLIGHT_GLOBAL_FULL:"ReadyCheck's browser has no runs available right now. Try again later, or use your own runner."+NOTHING,
 PREFLIGHT_SITE_NOT_ALLOWED:"This Jira site is not enabled for ReadyCheck's browser. Use your own runner, or contact support to have this site enabled."+NOTHING,
 // Limits on the shared free runs: per Jira site, number of sites, and slots kept back. The site's own limit in Jira is checked before these.
 PREFLIGHT_SITE_FULL:'This Jira site has used all its free hosted runs. Ask for more runs, or use your own runner to keep testing.'+NOTHING,
 PREFLIGHT_SITES_FULL:'The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing.'+NOTHING,
 PREFLIGHT_RESERVED:'The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing.'+NOTHING,
 PREFLIGHT_SERVICE_PAUSED:"ReadyCheck's browser is paused."+NOTHING,
 PREFLIGHT_CONNECTION_CHANGED:"This project needs connecting to ReadyCheck's browser again in ReadyCheck Setup."+NOTHING,
 PREFLIGHT_UNAVAILABLE:'ReadyCheck could not confirm that its browser is ready. Try again in a minute.'+NOTHING
};
// Customer jobs have their own namespace; legacy judge history is never reset.
// This is job metadata only, not a new monetary or model allowance.
export function createCustomerAdmission({store,secrets,review,projectConfig,enabled=()=>false,runLimit=()=>0,runPolicy=null,remote,preflight,verifyTarget,siteToken=null,ownRunner=null,now=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 const key=customerJobKey,history=createCustomerHistory(store);
 const jobs=history.all;
 const policy=()=>runPolicy?runPolicy():{limit:runLimit(),period:'LIFETIME'};
 // Runs on a customer's own runner use the customer's own model, so they never count against,
 // free up or use the site's run allowance. Only hosted jobs are counted.
 const counted=list=>list.filter(j=>j.location!=='OWN_RUNNER');
 const OWN_DAILY_LIMIT=200;
 async function allowance(boardRead){await assertPrivacyActive(store);return periodAllowance(await policy(),counted(await (boardRead?boardRead(jobs):jobs())),enabled(),now());}
 const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const picture=s=>s&&s.mime==='image/jpeg'&&typeof s.data==='string'&&s.data.length>0&&s.data.length<=180000&&/^[A-Za-z0-9+/]+=*$/.test(s.data)?{mime:'image/jpeg',data:s.data}:null;
 // Replay frames: up to eight half-size pictures, one before each action, each stored under its own key beside the result.
 const MAX_FRAMES=8,num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
 const frameOf=f=>{
  if(!f||f.mime!=='image/jpeg'||typeof f.data!=='string'||!f.data.length||f.data.length>60000||!/^[A-Za-z0-9+/]+=*$/.test(f.data))return null;
  if(!['click','fill'].includes(f.action)||typeof f.label!=='string'||f.label.length>80)return null;
  const v=f.viewport;if(!v||!Number.isInteger(v.width)||!Number.isInteger(v.height)||!num(v.width,200,4000)||!num(v.height,200,4000))return null;
  const b=f.box,box=b&&num(b.x,-10000,10000)&&num(b.y,-10000,10000)&&num(b.width,0,10000)&&num(b.height,0,10000)?{x:b.x,y:b.y,width:b.width,height:b.height}:null;
  return {mime:'image/jpeg',data:f.data,action:f.action,label:f.label,viewport:{width:v.width,height:v.height},...(box?{box}:{})};
 };
 const framesOf=async slot=>{const out=[];for(let i=0;i<MAX_FRAMES;i++){const f=frameOf(await store.get(key(slot)+':frame:'+i));if(!f)break;out.push(f);}return out;};
 // How this project signs in before the checks. A saved test account wins over the test sign-in link.
 async function signInPlan(projectKey,cfg,url){
  const a=await readTestAccount(store,projectKey);
  if(!a)return {signInPath:validateSignInPath(cfg.signInPath,url),revision:''};
  if(a.origin!==new URL(url).origin)throw Error('The saved test account belongs to another preview site. Save it again on the ReadyCheck release board. Nothing was started.');
  const loginPath=validateSignInPath(a.loginPath,url);if(!loginPath)throw Error('The saved test account has no sign-in page.');
  return {signInPath:'',revision:a.accountRevision,testAccount:{loginPath,accountRevision:a.accountRevision,user:a.usernameMasked},allowSubmissions:a.allowSubmissions===true};
 }
 const sameTarget=(plan,d)=>plan.signInPath===(d.signInPath??'')&&(plan.testAccount?.accountRevision??'')===(d.testAccount?.accountRevision??'')&&(plan.testAccount?.loginPath??'')===(d.testAccount?.loginPath??'')&&(plan.allowSubmissions===true)===(d.allowSubmissions===true);
 const scrubbed=(value,needles)=>{const n=needles.filter(x=>typeof x==='string'&&x.length>=8),walk=v=>typeof v==='string'?n.reduce((t,x)=>t.split(x).join('[hidden]'),v):Array.isArray(v)?v.map(walk):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)])):v;return n.length?walk(value):value;};
 // `own` is the customer-run path: it has its own switch and never depends on the hosted browser being on.
 async function approved(id,own=false){
  if(own?ownRunner?.enabled()!==true:enabled()!==true)throw Error(own?'Own-runner checks are not switched on for this site. Nothing was started.':'Browser checks are paused on this site. Nothing was started.');
  const s=await review.load(id);
  const projectKey=s.issue.projectKey??s.issue.key.split('-')[0];
  let expiryHours=APPROVAL_HOURS;
  try{const cfg=await projectConfig.get(projectKey);if(cfg?.approvalExpiryHours!==undefined)expiryHours=cfg.approvalExpiryHours;}catch{}
  if(s.status!=='APPROVED'||s.current?.executionMode!=='BROWSER_AGENT'||s.current.mission.questions.length||approvalTooOld(s.current.at,now(),expiryHours))throw Error(`These checks need a current approval before they can run. An approval lasts ${approvalExpiryLabel(expiryHours)}. Approve the checks in the ReadyCheck panel, then start the run again.`);
  return s;
 }
 async function connection(projectKey){for(let n=1;n<=100;n++){const r=await store.get(`hosted-setup-v1:${projectKey}:${n}`);if(!r){const p=await store.get(`hosted-setup-v1:${projectKey}:${n-1}`);if(p?.operation!=='CONNECT')throw Error("This project is not connected to ReadyCheck's browser yet. A Jira admin can connect it on the ReadyCheck release board.");return n-1;}}throw Error('Setup limit reached');}
 async function getAny(input){await assertPrivacyActive(store);const n=Number(input.slot??input.requestId);if(!validSlot(n))throw Error('Invalid customer job');const j=await store.get(key(n));if(!j)throw Error('Unknown customer job');return j;}
 // The hosted browser service can never see, authorize or complete a job reserved for a customer's own runner.
 async function get(input){const j=await getAny(input);if(j.location==='OWN_RUNNER')throw Error('Unknown customer job');return j;}
 async function getOwn(input){const j=await getAny(input);if(j.location!=='OWN_RUNNER')throw refuse('Unknown job');return j;}
 const CHANGED='The run location changed after these checks were approved. Approve the checks again. Nothing was started.';
 // The same rule as the panel and the re-approve check, in every mode (execution/presentation.mjs).
 const changedSince=(oc,s)=>targetChangedSince(oc,s.current.at);
 // Everything an own-runner job needs to still be true, except who claimed it.
 async function ownChecks(j,token){
  const secret=await secrets.get(key(j.slot));
  if(typeof secret?.token!=='string'||typeof token!=='string'||token!==secret.token)throw refuse('Invalid job credential');
  if(await store.get(key(j.slot)+':result'))throw refuse('Job complete');
  if(now()>=j.expiresAt)throw refuse('Job expired');
  let s,cfg,oc;try{s=await approved(j.issueId,true);cfg=await projectConfig.get(j.projectKey);oc=await ownRunner.config(j.projectKey);}catch{throw refuse('Approval or target changed');}
  if(s.revision!==j.approval.revision||s.current.mission.version!==j.mission.version||s.issue.status!==cfg.qaStatus||oc?.executionMode!=='OWN_RUNNER'||oc.revision!==j.ownRunner.configRevision||oc.targetUrl!==j.deployment.url||changedSince(oc,s))throw refuse('Approval or target changed');
  return secret.token;
 }
 async function ownAuthorize(input,ctx){
  const j=await getOwn(input);
  if(!ctx||j.projectKey!==ctx.projectKey||j.ownRunner.pairing!==ctx.pairing)throw refuse('Job belongs to another runner');
  const claim=await store.get(key(j.slot)+':claimed');
  if(claim?.runnerId!==ctx.runnerId)throw refuse('Job belongs to another runner');
  await ownChecks(j,input.token);
  return {authorized:true,jobId:j.id,missionVersion:j.mission.version};
 }
 async function requestOwn(id,input,actor,oc){
  const s=await approved(id,true);
  if(!actor||!s.canEdit)throw Error('You need the Edit Issues permission on this ticket to start a run. Nothing was started.');
  if(input.confirm!==true||input.revision!==s.revision||input.version!==s.current.mission.version||input.sourceHash!==s.sourceHash)throw Error('The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.');
  const projectKey=s.issue.projectKey??s.issue.key.split('-')[0],cfg=await projectConfig.get(projectKey),url=validateOwnTarget(oc.targetUrl);
  if(changedSince(oc,s))throw Error(CHANGED);
  if(String(input.ownRunnerRevision??'')!==oc.revision||!oc.revision)throw Error('The own-runner settings changed. Refresh and check them. Nothing was started.');
  const runner=await ownRunner.runner(projectKey);
  if(!runner)throw Error('No runner is paired with this project. A Jira admin can pair one on the ReadyCheck release board. Nothing was started.');
  // One waiting job per project: a second request must not hide the first from the runner.
  const waiting=await store.get(ownPendingKey(projectKey));
  if(waiting){const w=await store.get(key(waiting.slot));if(w&&now()<w.expiresAt&&!await store.get(key(w.slot)+':claimed')&&!await store.get(key(w.slot)+':result')&&!await ownGone(w))throw Error('A run is already waiting for your runner. Nothing was started.');}
  // A customer's own site has no build identity, so a person may run the same approved checks again once the last run has ended.
  // Each run is still a separate, single-use job: the run number is part of its id.
  const all=await jobs(),base=digest({issueId:id,mission:s.current.mission.version,target:url,approval:s.revision}),earlier=all.filter(j=>j.location==='OWN_RUNNER'&&(j.base??j.id)===base);
  for(const j of earlier)if(now()<j.expiresAt&&!await store.get(key(j.slot)+':result')&&!await ownGone(j))throw Error('A run of these checks is still in progress on your runner. Nothing was started.');
  const idHash=earlier.length?digest({base,run:earlier.length+1}):base;
  if(!Number.isSafeInteger(all.length+1)||all.some(j=>j.id===idHash))throw Error('Job limit reached. Nothing was started.');
  // Abuse guard in place of the allowance: a bounded number of reservations per project per UTC day.
  const reservedAt=now(),day=new Date(reservedAt).toISOString().slice(0,10);
  if(all.filter(j=>j.location==='OWN_RUNNER'&&j.projectKey===projectKey&&String(j.startedAt).slice(0,10)===day).length>=OWN_DAILY_LIMIT)throw Error('Daily limit for your own runner reached. Nothing was started.');
  const slot=all.length+1,job={id:idHash,base,jobKind:'CUSTOMER',location:'OWN_RUNNER',slot,requestedBy:actor,allowanceCost:0,issueId:String(id),issueKey:s.issue.key,projectKey,mission:s.current.mission,approval:{revision:s.revision,actor:s.current.actor,at:s.current.at},mode:'BROWSER_AGENT',deployment:{url,targetType:'RUNNER_ATTESTED'},ownRunner:{configRevision:oc.revision,evidencePolicy:oc.evidencePolicy,allowSubmissions:oc.allowSubmissions===true,pairing:runner.pairing},startedAt:new Date(reservedAt).toISOString(),expiresAt:reservedAt+1800000};
  if(s.issue.status!==cfg.qaStatus)throw Error('Move the ticket to the QA status “'+cfg.qaStatus+'” before starting a run. Nothing was started.');
  // Reserved in the same append-only history as every other run. Forge never contacts the target or the hosted service.
  await assertPrivacyActive(store);await store.create(key(slot),job);await secrets.create(key(slot),{token:randomBytes(32).toString('hex')});
  await store.set(ownPendingKey(projectKey),{slot});
  return {status:'QUEUED',id:idHash,location:'OWN_RUNNER'};
 }
 async function authorize(input){
  const j=await get(input),secret=await secrets.get(key(j.slot));
  if(typeof secret?.token!=='string'||input.token!==secret.token)throw Error('Invalid job credential');
  if(await store.get(key(j.slot)+':result'))throw Error('Job complete');
  if(now()>=j.expiresAt)throw Error('Job expired');
  if(!jobWithinAllowance(await policy(),counted(await jobs()),j))throw Error('Customer run allowance revoked');
  const s=await approved(j.issueId),cfg=await projectConfig.get(j.projectKey);
  if(s.revision!==j.approval.revision||s.current.mission.version!==j.mission.version||s.issue.status!==cfg.qaStatus||cfg.defaultPreviewUrl!==j.deployment.url||await connection(j.projectKey)!==j.setupRevision)throw Error('Approval or target changed');
  if(ownRunner){const oc=await ownRunner.config(j.projectKey);if(oc?.executionMode==='OWN_RUNNER'||changedSince(oc,s))throw Error('Approval or target changed');}
  let plan=null;try{plan=await signInPlan(j.projectKey,cfg,j.deployment.url);}catch{}
  if(!plan||!sameTarget(plan,j.deployment))throw Error('Approval or target changed');
  return {authorized:true,jobId:j.id,missionVersion:j.mission.version,build:j.deployment.sha};
 }
 return {
  allowance,
  async request(id,input,actor){
   // A project set to "Your own runner" never reaches the hosted browser, its target check or its paid gate.
   if(ownRunner){const peek=await review.load(id),oc=await ownRunner.config(peek.issue.projectKey??peek.issue.key.split('-')[0]);if(oc?.executionMode==='OWN_RUNNER')return requestOwn(id,input,actor,oc);}
   const s=await approved(id);
   if(!actor||!s.canEdit)throw Error('You need the Edit Issues permission on this ticket to start a run. Nothing was started.');
   if(input.confirm!==true||input.revision!==s.revision||input.version!==s.current.mission.version||input.sourceHash!==s.sourceHash)throw Error('The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.');
   const projectKey=s.issue.projectKey??s.issue.key.split('-')[0],cfg=await projectConfig.get(projectKey),url=validatePreviewUrl(cfg.defaultPreviewUrl);
   if(ownRunner&&changedSince(await ownRunner.config(projectKey),s))throw Error(CHANGED);
   if(input.previewUrl!==url)throw Error('The saved preview address changed. Refresh, check the address and start the run again.');
   if(String(input.signInPath??'')!==validateSignInPath(cfg.signInPath,url))throw Error('The saved test sign-in link changed. Refresh and check it. Nothing was started.');
   const plan=await signInPlan(projectKey,cfg,url),signInPath=plan.signInPath;
   if(String(input.testAccountRevision??'')!==plan.revision)throw Error('The saved test account changed. Refresh and check it. Nothing was started.');
   if((await allowance()).remaining===0)throw Error('No runs are left on this Jira site. Nothing was started.');
   const setupRevision=await connection(projectKey);
   // Before the target is contacted and before anything is reserved: refuse if the hosted run could not proceed. Fails closed.
   if(preflight){let p;try{p=await preflight({projectKey,setupRevision});}catch{throw Error(PREFLIGHT_MESSAGE.PREFLIGHT_UNAVAILABLE);}
    if(p?.accepting!==true)throw Error(PREFLIGHT_MESSAGE[p?.code]??PREFLIGHT_MESSAGE.PREFLIGHT_UNAVAILABLE);}
   const receipt=await verifyTarget(url,{projectKey,setupRevision}),all=await jobs();
   // One run per checks + build + sign-in. A re-saved test account is a changed input, so it may run again (and is charged again).
   const baseHash=digest({issueId:id,mission:s.current.mission.version,build:receipt.sha,...(plan.testAccount?{account:plan.revision}:{})});
   // One run per checks + build + sign-in by default (prevents accidental double-submits).
   // A run that stopped before any check was tried (or timed out unconfirmed) can retry automatically,
   // and a reviewer may explicitly confirm a controlled same-build rerun (`allowSameBuildRerun: true`)
   // without deploying unchanged software. Each rerun is still a separate, single-use charged job.
   const earlier=all.filter(j=>(j.base??j.id)===baseHash);let idHash=baseHash,explicitRerun=false;
   if(earlier.length){
    const prior=earlier.at(-1),last=await store.get(key(prior.slot)+':result'),lines=Array.isArray(last?.evidence)?last.evidence:[];
    // A run that never reported back and whose time has run out ("not confirmed") also proved nothing; no late result can arrive for it.
    const unconfirmed=!last&&Number.isFinite(prior.expiresAt)&&now()>prior.expiresAt;
    const inFlight=!last&&!unconfirmed;
    const stoppedBeforeChecks=last?.verdict==='INCONCLUSIVE'&&lines.length>0&&lines.every(e=>typeof e==='string'&&e.startsWith('Execution stopped'));
    if(inFlight)throw Error('Job limit reached, or a duplicate run of these checks on this build. No automatic retry');
    if(!unconfirmed&&!stoppedBeforeChecks){
     if(input.allowSameBuildRerun!==true)throw Error('Job limit reached, or a duplicate run of these checks on this build. No automatic retry');
     explicitRerun=true;
    }
    idHash=digest({base:baseHash,...(explicitRerun?{rerun:earlier.length}:{retry:earlier.length})});
   }
   if(!Number.isSafeInteger(all.length+1)||all.some(j=>j.id===idHash))throw Error('Job limit reached, or a duplicate run of these checks on this build. No automatic retry');
   const reservedAt=now(),charged=periodAllowance(await policy(),counted(all),enabled(),reservedAt);
   if(charged.remaining===0)throw Error('No runs are left on this Jira site. Nothing was started.');
   const slot=all.length+1,job={id:idHash,...(idHash!==baseHash?{base:baseHash}:{}),...(explicitRerun?{sameBuildRerun:true}:{}),jobKind:'CUSTOMER',slot,requestedBy:actor,allowanceCost:1,...(earlier.length?{previousRun:earlier.at(-1).slot}:{}),issueId:String(id),projectKey,setupRevision,mission:s.current.mission,approval:{revision:s.revision,actor:s.current.actor,at:s.current.at},mode:'BROWSER_AGENT',allowance:{period:charged.period,startsAt:charged.startsAt,resetsAt:charged.resetsAt,limit:charged.limit},deployment:{...receipt,url,...(signInPath?{signInPath}:{}),...(plan.testAccount?{testAccount:plan.testAccount,...(plan.allowSubmissions?{allowSubmissions:true}:{})}:{})},startedAt:new Date(reservedAt).toISOString(),expiresAt:reservedAt+900000};
   if(s.issue.status!==cfg.qaStatus)throw Error('Move the ticket to the QA status “'+cfg.qaStatus+'” before starting a run. Nothing was started.');
   // Atomic create reserves a run in append-only history before any dispatch. Failed attempts stay counted.
   await assertPrivacyActive(store);await store.create(key(slot),job);await secrets.create(key(slot),{token:randomBytes(32).toString('hex')});
   const credentials=await secrets.get(key(slot));await authorize({slot,token:credentials.token});
   const accepted=await remote('/v1/run',{projectKey,setupRevision,requestId:String(slot)});
   return {status:'QUEUED',id:accepted.id};
  },
  // A site outside *.vercel.app: the project's site token goes with the job so the browser service can check the owner's
  // consent before and after the run. It is read now, never saved with the job, and never shown with the run.
  async admit(input){const j=await get(input),c=await secrets.get(key(j.slot));await authorize({slot:j.slot,token:c?.token});const st=siteToken?await siteToken(j.projectKey,j.deployment.url):null;return {...j,token:c.token,...(st?{siteToken:st}:{})};},
  authorize,
  // Just-in-time disclosure for the deterministic sign-in step. Single use per job: the marker is written before the
  // secret is read, and anything that goes wrong afterwards fails closed (no second attempt).
  async credentials(input){
   const j=await get(input);if(j.jobKind!=='CUSTOMER'||!j.deployment.testAccount)throw Error('No test account for this job');
   await authorize(input);
   try{await store.create(key(j.slot)+':cred-fetched',{at:new Date(now()).toISOString()});}catch{throw Error('Test account already used for this run');}
   const a=await secrets.get(testAccountSecretKey(j.projectKey));
   if(!a||a.revision!==j.deployment.testAccount.accountRevision||a.loginPath!==j.deployment.testAccount.loginPath||a.origin!==new URL(j.deployment.url).origin||typeof a.username!=='string'||typeof a.password!=='string')throw Error('Approval or target changed');
   await authorize(input);
   return {username:a.username,password:a.password};
  },
  // The authenticator key never leaves Jira: only one current code is returned, once, after the password was issued.
  async totp(input){
   const j=await get(input);if(j.jobKind!=='CUSTOMER'||!j.deployment.testAccount)throw Error('No test account for this job');
   await authorize(input);
   if(!await store.get(key(j.slot)+':cred-fetched'))throw Error('One-time code is not available yet');
   try{await store.create(key(j.slot)+':totp-fetched',{at:new Date(now()).toISOString()});}catch{throw Error('One-time code already used for this run');}
   const a=await secrets.get(testAccountSecretKey(j.projectKey));
   if(!a||a.revision!==j.deployment.testAccount.accountRevision||a.origin!==new URL(j.deployment.url).origin||typeof a.totpSecret!=='string')throw Error('No authenticator key is saved for this test account');
   const keyBytes=base32Bytes(a.totpSecret),left=totpSecondsLeft(now());
   if(left<5)await sleep((left+1)*1000); // Too close to the 30-second boundary: wait for the next code.
   await authorize(input);
   return {totpCode:totp(keyBytes,now())};
  },
  projectForJob:async input=>(await get(input)).projectKey,
  // ---- Customer-run runner. Called only by the own-runner web trigger, after the runner is authenticated. ----
  // Hands the project's one waiting job to its paired runner, once. A claimed job is never handed out again.
  async ownNext(ctx){
   await assertPrivacyActive(store);
   const waiting=await store.get(ownPendingKey(ctx.projectKey));if(!waiting||!validSlot(waiting.slot))return {job:null};
   const j=await store.get(key(waiting.slot));
   if(!j||j.location!=='OWN_RUNNER'||j.projectKey!==ctx.projectKey||j.ownRunner?.pairing!==ctx.pairing||await store.get(key(j.slot)+':claimed'))return {job:null};
   let token;try{token=await ownChecks(j,(await secrets.get(key(j.slot)))?.token);}catch{return {job:null};}
   try{await store.create(key(j.slot)+':claimed',{runnerId:ctx.runnerId,at:new Date(now()).toISOString()});}catch{return {job:null};}
   return {job:{id:j.id,slot:j.slot,token,issueKey:j.issueKey,mission:{version:j.mission.version,criteria:j.mission.criteria},approval:{revision:j.approval.revision},target:{url:j.deployment.url},evidencePolicy:j.ownRunner.evidencePolicy,allowSubmissions:j.ownRunner.allowSubmissions===true,expiresAt:j.expiresAt}};
  },
  ownAuthorize,
  // The runner's own attestation. The evidence setting saved with the job is applied again here; nothing outside it is stored.
  async ownComplete(input,ctx){
   const j=await getOwn(input),c=await secrets.get(key(j.slot)),raw=input.result;
   if(!ctx||j.projectKey!==ctx.projectKey||j.ownRunner.pairing!==ctx.pairing||(await store.get(key(j.slot)+':claimed'))?.runnerId!==ctx.runnerId)throw refuse('Job belongs to another runner');
   if(typeof c?.token!=='string'||input.token!==c.token||!raw||typeof raw!=='object'||raw.jobId!==j.id||raw.missionVersion!==j.mission.version||raw.mode!=='BROWSER_AGENT'||!['CUSTOMER_MODEL','DETERMINISTIC'].includes(raw.provenance))throw refuse('Result binding mismatch');
   const clean=enforceEvidencePolicy(j.ownRunner.evidencePolicy,raw,{criteria:j.mission.criteria.length,allowSubmissions:j.ownRunner.allowSubmissions===true});
   const hash=digest(raw),old=await store.get(key(j.slot)+':result');if(old){if(old.submittedHash!==hash)throw refuse('Conflicting result');return old;}
   let reason='';try{await ownAuthorize(input,ctx);}catch(e){reason=e.runner===true?e.message:'Approval or target changed';}
   if(clean.integrity!==true&&!reason)reason=clean.verdict==='INCONCLUSIVE'&&clean.reason.trim()?clean.reason:'Execution integrity was not established';
   const result={...clean,...(reason?{verdict:'INCONCLUSIVE',reason}:{}),attestation:'OWN_RUNNER',completedAt:new Date(now()).toISOString(),submittedHash:hash};
   try{await store.create(key(j.slot)+':result',result);}catch{const again=await store.get(key(j.slot)+':result');if(again?.submittedHash===hash)return again;throw refuse('Conflicting result');}
   return result;
  },
  async complete(input){
   const j=await get(input),c=await secrets.get(key(j.slot)),raw=input.result;
   // The picture is stored beside the result, never inside it: the result hash and its size stay as before.
   const r=raw&&typeof raw==='object'&&'screenshot' in raw?(({screenshot,...rest})=>rest)(raw):raw,shot=picture(input.screenshot);
   if(typeof c?.token!=='string'||input.token!==c.token||r?.jobId!==j.id||r.missionVersion!==j.mission.version||r.build!==j.deployment.sha||r.mode!=='BROWSER_AGENT'||!['SONNET','GEMINI','DETERMINISTIC'].includes(r.provenance))throw Error('Result binding mismatch');
   if(!['PASSED','FAILED','BLOCKED','INCONCLUSIVE'].includes(r.verdict)||typeof r.reason!=='string'||r.reason.length>2000||!Array.isArray(r.evidence)||!r.evidence.length||r.evidence.length>24||r.evidence.some(e=>typeof e!=='string'||e.length>2000))throw Error('Invalid result');
   // A sign-in record is accepted only for the link this job was reserved with.
   const si=r.signIn,acct=j.deployment.testAccount;
   if(si!==undefined){
    const bound=si?.method==='ACCOUNT'?Boolean(acct)&&si.path===acct.loginPath&&si.user===acct.user&&Object.keys(si).length===4:Boolean(j.deployment.signInPath)&&si?.path===j.deployment.signInPath&&Object.keys(si).length===2;
    if(!bound||typeof si.landed!=='string'||si.landed.length>300)throw Error('Invalid result');
   }
   // Form submissions the browser made during the checks: only for a job that allows them, and never more than three.
   if(r.submissions!==undefined&&(j.deployment.allowSubmissions!==true||!Array.isArray(r.submissions)||r.submissions.length>3||r.submissions.some(p=>typeof p!=='string'||!p.startsWith('/')||p.length>300)))throw Error('Invalid result');

   const hash=digest(r),old=await store.get(key(j.slot)+':result');if(old){if(old.submittedHash!==hash)throw Error('Conflicting result');return old;}
   let reason='';try{await authorize(input);}catch(e){reason=e.message;}
   if(r.integrity!==true&&!reason)reason=r.verdict==='INCONCLUSIVE'&&r.reason.trim()?r.reason:'Execution integrity was not established';
   // Second line of defence: the browser already hides the password; it is removed again here before anything is stored.
   let safe=r;if(acct){const a=await secrets.get(testAccountSecretKey(j.projectKey)).catch(()=>null);if(a)safe=scrubbed(r,[a.password,a.totpSecret]);}
   const result={...safe,...(reason?{verdict:'INCONCLUSIVE',reason}:{}),completedAt:new Date(now()).toISOString(),submittedHash:hash};
   if(shot&&!acct)try{await store.create(key(j.slot)+':shot',shot);}catch{} // Optional evidence: a failed or repeated write never blocks the verdict.
   await store.create(key(j.slot)+':result',result);return result;
  },
  // One replay frame, sent after the result. Only for a finished job of this token, never for a signed-in run, never overwritten.
  async frame(input){
   const j=await get(input),c=await secrets.get(key(j.slot));
   if(typeof c?.token!=='string'||input.token!==c.token)throw Error('Result binding mismatch');
   if(j.deployment.testAccount)throw Error('No pictures on a signed-in run');
   const i=input.index,f=frameOf(input.frame);
   if(!Number.isInteger(i)||i<0||i>=MAX_FRAMES||!f)throw Error('Invalid frame');
   if(!await store.get(key(j.slot)+':result'))throw Error('Result not saved yet');
   try{await store.create(key(j.slot)+':frame:'+i,f);}catch{} // A repeated frame keeps the first copy.
   return {stored:true};
  },
  async evidence(id,slot){
   await assertPrivacyActive(store);
   if(!validSlot(slot))throw Error('Invalid customer job');
   const j=await store.get(key(slot));
   if(!j||j.issueId!==String(id))throw Error('Run does not belong to this ticket');
   return present(j,true);
  },
  async statusPage(id,input={}){
   const limit=input.limit??20;
   if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid history page size');
   let before=input.before,items=[],shown=false; // Only the newest completed run carries its picture, to keep the response small.
   do {
    const page=await history.page({before,limit:50});
    for(const j of page.items){
     if(j.issueId===String(id)){const item=await present(j,!shown&&input.before==null);if(item.result)shown=true;items.push(item);}
     if(items.length===limit)return {items,nextCursor:j.slot>1?j.slot:null};
    }
    before=page.nextCursor;
   }while(before!==null);
   return {items,nextCursor:null};
  },
  async status(id,boardRead){const out=[];for(const j of await (boardRead?boardRead(jobs):jobs()))if(j.issueId===String(id))out.push(await present(j));const latest=out.filter(o=>o.result).sort((a,b)=>b.slot-a.slot)[0];if(latest&&!boardRead)latest.screenshot=picture(await store.get(key(latest.slot)+':shot'));return out;}
 };
 // An own-runner job whose runner was revoked or replaced can never finish: nothing else may claim or complete it.
 async function ownGone(j){if(j.location!=='OWN_RUNNER')return false;try{return (await ownRunner.runner(j.projectKey))?.pairing!==j.ownRunner.pairing;}catch{return false;}}
 async function present(j,withPicture=false){const result=await store.get(key(j.slot)+':result')??null,gone=!result&&await ownGone(j),screenshot=result&&withPicture?picture(await store.get(key(j.slot)+':shot')):null;const frames=result&&withPicture&&j.location!=='OWN_RUNNER'?await framesOf(j.slot):[];const active=!result&&now()<j.expiresAt&&!gone;const claim=active&&j.location==='OWN_RUNNER'?await store.get(key(j.slot)+':claimed'):null;return {...j,...(active&&j.location==='OWN_RUNNER'?{executionPhase:claim?'EXECUTING':'QUEUED',claimedAt:claim?.at??null}:{}),status:result?'COMPLETED':now()>=j.expiresAt||gone?'INCONCLUSIVE':'RUNNING',...(gone?{stopped:'RUNNER_REVOKED'}:{}),missionVersion:j.mission.version,approvalRevision:j.approval.revision,build:j.deployment.sha,...(j.deployment.buildLabel?{buildLabel:j.deployment.buildLabel}:{}),previewUrl:j.deployment.url,...(j.deployment.signInPath?{signInPath:j.deployment.signInPath}:{}),result,screenshot,frames,evidenceLoaded:withPicture};}
}
