const block=reason=>({status:'BLOCKED',reason});
export function selectPullRequest(prs,{repository,issueKey}){
 const key=issueKey.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const boundary=new RegExp(`(^|[^A-Z0-9])${key}(?=$|[^A-Z0-9])`,'i');
 const matches=prs.filter(p=>p.state==='open'&&p.base?.repo?.full_name===repository&&p.head?.repo?.full_name===repository&&boundary.test(p.head.ref));
 if(matches.length!==1)return block(matches.length?'Multiple open PRs match this issue':'No open same-repository PR matches this issue');
 if(!/^[a-f0-9]{40}$/.test(matches[0].head.sha))return block('Invalid PR commit SHA');
 return {status:'RESOLVED',pr:matches[0]};
}
export function selectVercelPreview(pr,deployments,statuses,{repository,projectName}){
 if(!/^[a-z0-9][a-z0-9-]*$/.test(projectName??''))return block('Configure the exact Vercel project name');
 const candidates=[];
 for(const d of deployments){
  if(d.sha!==pr.head.sha||![pr.head.ref,pr.head.sha].includes(d.ref)||d.production_environment!==false||String(d.environment).toLowerCase()!=='preview'||d.creator?.login!=='vercel[bot]'||d.creator?.type!=='Bot')continue;
  const latest=(statuses[d.id]??[]).slice().sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0];
  if(latest?.state!=='success'||latest.creator?.login!=='vercel[bot]'||latest.creator?.type!=='Bot')continue;
  let u;try{u=new URL(latest.environment_url);}catch{continue;}
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!u.hostname.startsWith(projectName+'-')||!u.hostname.endsWith('.vercel.app'))continue;
  candidates.push({id:String(d.id),sha:d.sha,branch:pr.head.ref,repository,url:u.origin+'/',origin:u.origin,provider:'GitHub deployment status from vercel[bot]',pullRequest:pr.number,environment:'preview',status:'success'});
 }
 if(candidates.length!==1)return block(candidates.length?'Multiple successful Vercel previews match this commit':'No verified Vercel preview for the exact PR commit');
 return {status:'RESOLVED',deployment:candidates[0]};
}
export async function discoverPreview(config,{fetcher=fetch}={}){
 if(!/^[\w.-]+\/[\w.-]+$/.test(config.repository)||!/^[A-Z][A-Z0-9]*-\d+$/.test(config.issueKey))throw Error('Invalid repository or Jira issue key');
 let requests=0;
 const get=async(path)=>{if(++requests>12)throw Error('Discovery request cap reached');const r=await fetcher('https://api.github.com/repos/'+config.repository+path,{headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(`GitHub returned ${r.status}; no automatic retry`);return r.json();};
 const prs=await get('/pulls?state=open&per_page=100');if(prs.length===100)return block('PR listing may be truncated; narrow the scope');
 const selected=selectPullRequest(prs,config);if(selected.status!=='RESOLVED')return selected;
 const deployments=await get(`/deployments?sha=${selected.pr.head.sha}&per_page=100`);if(deployments.length===100)return block('Deployment listing may be truncated');
 const relevant=deployments.filter(d=>d.sha===selected.pr.head.sha&&d.creator?.login==='vercel[bot]'&&d.production_environment===false);
 if(relevant.length>10)return block('Too many deployment candidates; narrow the scope');
 const statuses={};for(const d of relevant){const values=await get(`/deployments/${d.id}/statuses?per_page=100`);if(values.length===100)return block('Deployment status listing may be truncated');statuses[d.id]=values;}
 return {...selectVercelPreview(selected.pr,relevant,statuses,config),requests};
}
