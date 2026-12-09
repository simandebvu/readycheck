import {isVercelPreview} from '../review/project-config.mjs';
// Pure: turns the board data into the five setup steps a first-time admin works through.
const originOf=raw=>{try{return new URL(String(raw??'')).origin;}catch{return '';}};
const hostOf=raw=>{try{return new URL(String(raw??'')).host;}catch{return String(raw??'');}};
const RECENT_MS=2*60*1000;
// `go` says where an action leads: {focus:'element id'} for a control under Setup, {issue:'KEY-1'} for a ticket, or null for plain text.
const step=(key,title,state,status,action='',go=null)=>({key,title,state,status,action,go});
// Set up means there is a site to check: a saved preview, or an own-runner project with a saved address.
export const ownRunnerSaved=board=>board?.ownRunner?.available===true&&board.ownRunner?.config?.executionMode==='OWN_RUNNER'&&Boolean(board.ownRunner.config.targetUrl);
export const isSetUp=board=>Boolean(board?.config?.defaultPreviewUrl)||ownRunnerSaved(board);
// The last "Test sign-in" outcome, in a few words. Only the fixed code and its time are used.
function lastTest(t,now){
 const at=Date.parse(t?.at);if(typeof t?.code!=='string'||!Number.isFinite(at))return '';
 const m=Math.max(0,Math.floor((now-at)/60000)),ago=m<1?'just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+' h ago':Math.floor(m/1440)+' d ago';
 return ` · Last test ${t.code==='SIGN_IN_OK'?'signed in':t.code.startsWith('SIGN_IN_TEST_')?'did not run':'did not sign in'}, ${ago}`;
}
// "Test connection" for your own runner: one plain line from the runner record (state, last check-in, reported version).
// `now` is the server's time when the record was read. Nothing here contacts the runner.
export function runnerConnection(runner,now=Date.now()){
 if(runner?.state!=='PAIRED')return {ok:false,text:'No runner paired.'};
 const seen=Date.parse(runner.lastSeen);
 if(!Number.isFinite(seen)||!Number.isFinite(now))return {ok:false,text:'Runner paired but not seen yet. Start it.'};
 const age=Math.max(0,now-seen),version=String(runner.version??'').replace(/^v/,'').replace(/[^\w.+-]/g,'').slice(0,40);
 if(age<=RECENT_MS)return {ok:true,text:`Runner connected. Last seen ${Math.floor(age/1000)} s ago${version?', version '+version:''}.`};
 return {ok:false,text:`Runner paired but not seen for ${Math.floor(age/60000)} min. Start it.`};
}
// The status a ticket must be in before a run can start (customer/admission.mjs compares the names exactly).
export const qaStatusOf=board=>String(board?.config?.qaStatus??'')||'Ready for QA';
// true or false when the project's status names are known, null when they are not.
export const statusMatch=(statuses,qaStatus)=>Array.isArray(statuses)?statuses.includes(qaStatus):null;
const hasResult=r=>Boolean(r?.latestSummary||r?.latestVerdict||r?.latestAt);

export function setupSteps(board,now=Date.now()){
 const b=board??{};
 const own=b.ownRunner?.available===true&&b.ownRunner?.config?.executionMode==='OWN_RUNNER';
 const runner=b.ownRunner?.runner??null;
 const rows=Array.isArray(b.rows)?b.rows:[];
 const steps=[];

 const address=own?b.ownRunner.config.targetUrl:b.config?.defaultPreviewUrl;
 const siteTitle=own?'Site to check':'Preview site';
 // A site outside *.vercel.app (only where the server sends `siteCheck`) is not ready until its marker file carries this
 // project's site token and "Check site" has confirmed it for the current address and token.
 const check=b.siteCheck,outside=!own&&b.anyHost===true&&Boolean(address)&&Boolean(check)&&typeof check==='object'&&!isVercelPreview(address);
 if(outside){
  const host=hostOf(address),hasToken=check.hasToken===true;
  if(!hasToken)steps.push(step('preview',siteTitle,'attention',`${host} · no site token`,'Create a site token',{focus:'site-token-block'}));
  else if(check.ok===true&&check.origin===originOf(address))steps.push(step('preview',siteTitle,'done',`${host} · verified`));
  else steps.push(step('preview',siteTitle,'attention',`${host} · not verified`,'Add the token to the marker file, then check the site',{focus:'site-token-block'}));
 }else steps.push(address?step('preview',siteTitle,'done',hostOf(address)):step('preview',siteTitle,'todo','Not saved','Enter the address of the site to check.',{focus:own?'own-target':'cfg-preview'}));

 const account=b.testAccount,link=b.config?.signInPath;
 if(own)steps.push(step('signin','Sign-in','done','Handled by your runner'));
 else if(account)steps.push(step('signin','Sign-in','done',`Test account ${account.usernameMasked} · password · ${account.hasTotp?'authenticator key':'no authenticator key'}${lastTest(b.signInTest?.last,now)}`));
 else if(link)steps.push(step('signin','Sign-in','done',`Sign-in link ${link}`));
 // A test account belongs to a saved preview, so the action is only offered once there is one.
 else steps.push(b.config?.defaultPreviewUrl?step('signin','Sign-in','optional','Not set. Only needed if the site asks visitors to sign in.','Add a test account',{focus:'ta-login'}):step('signin','Sign-in','optional','Not set. Only needed if the site asks visitors to sign in.'));

 if(own){
  const paired=runner?.state==='PAIRED';
  const seen=paired&&runner.lastSeen?Date.parse(runner.lastSeen):NaN;
  if(paired&&Number.isFinite(seen)&&now-seen<=RECENT_MS)steps.push(step('location','Where checks run','done',`Runner connected${runner.version?' · v'+String(runner.version).replace(/^v/,''):''}`));
  else if(paired){
   const known=Number.isFinite(seen);const m=Math.max(0,Math.floor((now-seen)/60000));
   steps.push(step('location','Where checks run','attention',known?`Runner paired but not seen for ${m} min.`:'Runner paired but not seen yet.','Start it.'));
  }else steps.push(step('location','Where checks run','todo','Runner not paired','Pair a runner',{focus:'pair-own-runner'}));
 }else{
  const s=b.hostedSetup?.state;
  if(s==='CONNECTED_PAUSED')steps.push(step('location','Where checks run','done','ReadyCheck’s browser connected'));
  else if(s==='PREVIEW_CHANGED')steps.push(step('location','Where checks run','attention','The preview address changed','Connect again: the preview address changed',{focus:'connect-hosted'}));
  else steps.push(step('location','Where checks run','todo','ReadyCheck’s browser not connected','Connect ReadyCheck’s browser',{focus:'connect-hosted'}));
 }

 // Applies wherever checks run. Unknown status names (the list could not be read) show the saved name without a warning.
 const qa=qaStatusOf(b);
 if(statusMatch(b.statuses,qa)===false)steps.push(step('status','Ticket status','attention',`This project has no status called "${qa}".`,'Choose a status',{focus:'cfg-qa'}));
 else steps.push(step('status','Ticket status','done',`Runs start from tickets in "${qa}".`));

 const withResult=rows.filter(hasResult).length;
 if(withResult)steps.push(step('ticket','First check','done',`${withResult} ${withResult===1?'ticket has a result':'tickets have results'}`));
 else{
  const ready=rows.find(r=>r.bucket==='APPROVED_PENDING_CHECK'||r.bucket==='NEEDS_BROWSER');
  steps.push(ready?step('ticket','First check','todo','No results yet',`Open ${ready.key} and run its approved checks`,{issue:ready.key}):step('ticket','First check','todo','No results yet','Open a ticket and write its checks'));
 }
 return steps;
}

export function setupSummary(steps){
 const list=Array.isArray(steps)?steps:[];
 const done=list.filter(s=>s.state==='done'||s.state==='optional').length;
 return {done,total:list.length,complete:list.length>0&&done===list.length};
}
