import {discoverPreview} from '../../../runner/integration/github-vercel.mjs';
import {verifyAgentPreview} from '../../../runner/agent/preview.mjs';
const row=(id,label,status,detail,next='')=>({id,label,status,detail,next});
// On-demand GET-only diagnostics. No execution service, credentials, model or browser imports.
export async function checkExternal({issueKey,policy},{fetcher=fetch,now=Date.now}={}){
 const checkedAt=new Date(now()).toISOString();let requests=0,stage='github';
 let github=row('github','GitHub','unknown','Not checked.');
 const result=preview=>({checkedAt,requests,github,preview,readOnly:true});
 if(!/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\/[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(policy.repository??'')||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(policy.vercelProject??'')||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(policy.vercelTeam??'')||!/^[A-Z][A-Z0-9]*-\d+$/.test(issueKey??''))return result(row('preview','Preview','blocked','Read-only repository/project/team mapping is missing or invalid.','Ask the operator to configure the read-only mapping. Run allowances can stay zero.'));
 const deadline=now()+18000;let previewOrigin;
 const get=async(url)=>{
  const u=new URL(url);const api=u.origin==='https://api.github.com'&&u.pathname.startsWith('/repos/'+policy.repository+'/');
  const metadata=u.origin==='https://api.github.com'&&u.pathname==='/repos/'+policy.repository;
  const raw=u.origin==='https://raw.githubusercontent.com'&&new RegExp('^/'+policy.repository.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'/[a-f0-9]{40}/(index.html|readycheck-fixture.json)$').test(u.pathname)&&!u.search;
  const preview=previewOrigin&&u.origin===previewOrigin&&['/','/readycheck-fixture.json'].includes(u.pathname)&&!u.search;
  if(u.username||u.password||u.hash||(!api&&!metadata&&!raw&&!preview))throw Error('UNSAFE_TARGET');
  if(++requests>17||now()>=deadline)throw Error('CHECK_LIMIT');
  const r=await fetcher(url,{method:'GET',redirect:'manual',headers:{Accept:api||metadata?'application/vnd.github+json':'text/plain','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(Math.max(1,Math.min(5000,deadline-now())))});
  if(r.status>=300&&r.status<400)throw Error('REDIRECT');
  if(!r.ok){const e=Error('HTTP_'+r.status);e.status=r.status;throw e;}
  const text=await r.text();if(text.length>500000)throw Error('RESPONSE_LIMIT');
  return {ok:true,status:r.status,text:async()=>text,json:async()=>JSON.parse(text)};
 };
 try{
  const repo=await(await get('https://api.github.com/repos/'+policy.repository)).json();
  if(repo.private!==false||repo.full_name?.toLowerCase()!==policy.repository.toLowerCase())throw Error('PUBLIC_REPOSITORY_REQUIRED');
  github=row('github','GitHub','ready','The public repository can be read. This does not check the runner connection.');
  const discovery=await discoverPreview({repository:policy.repository,issueKey,projectName:policy.vercelProject},{fetcher:get});
  if(discovery.status!=='RESOLVED')return result(row('preview','Preview','blocked',discovery.reason,'Use one open same-repository PR containing this Jira key and one successful preview for its current commit.'));
  stage='preview';const d=discovery.deployment;
  // Pin the host before any preview fetch; never follow redirects or accept a caller URL.
  if(!new RegExp('^'+policy.vercelProject+'-[a-z0-9]+-'+policy.vercelTeam+'\\.vercel\\.app$').test(new URL(d.url).hostname))throw Error('PREVIEW_HOST');
  previewOrigin=new URL(d.url).origin;
  await verifyAgentPreview(d,{policy,fetcher:get});
  return result({...row('preview','Preview','ready','The preview for this ticket was found and its page matches the latest commit. Nothing was checked in a browser.'),build:d.sha,pr:d.pullRequest});
 }catch(e){
  let detail=e.status===403||e.status===429?'Read-only check rate-limited or access denied. No retry was attempted.':e.status===404?'Repository or preview resource was not found.':e.status===401?'Authentication is required; this check does not send credentials.':e.message==='REDIRECT'?'A redirect was refused; the preview may require sign-in.':e.message==='PUBLIC_REPOSITORY_REQUIRED'?'Only the configured public synthetic repository is supported.':e.name==='TimeoutError'||e.name==='AbortError'||e.message==='CHECK_LIMIT'?'Read-only check timed out or reached its request limit.':e.message==='RESPONSE_LIMIT'?'Response exceeded the read-only size limit.':stage==='preview'?'Preview identity, reset contract or pinned source could not be verified.':'GitHub could not be checked. No automatic retry was attempted.';
  if(stage==='github')github=row('github','GitHub','blocked',detail,'Check repository access or wait for the API limit to clear, then check again manually.');
  return result(row('preview','Preview',stage==='preview'?'blocked':'unknown',stage==='preview'?detail:'The preview was not looked at because GitHub could not be read.','Fix the repository access or the deployment, then choose “Check GitHub and the preview” again. This does not start a run.'));
 }
}
