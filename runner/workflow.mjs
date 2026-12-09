import {createHash} from 'node:crypto';
export const fingerprint=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const freeze=value=>JSON.parse(JSON.stringify(value));
export function draftOnQaTransition(issue,event,draft){
 if(event.issueKey!==issue.key||event.to!=='Ready for QA'||event.from===event.to)return null;
 if(!issue.key||!issue.repository||!Array.isArray(draft.criteria)||!draft.criteria.length||draft.criteria.some(c=>typeof c!=='string'||!c.trim()))throw Error('Invalid mission draft');
 const snapshot={issueKey:issue.key,title:issue.title,description:issue.description,repository:issue.repository,criteria:freeze(draft.criteria),assumptions:freeze(draft.assumptions??[])};
 return {state:'AWAITING_APPROVAL',mission:snapshot,version:fingerprint(snapshot),approval:null,runs:[],events:[{type:'DRAFTED',sourceEvent:event.id}]};
}
export function approve(state,{version,actorId,at}){
 if(state.state!=='AWAITING_APPROVAL'||version!==state.version||!actorId||!Number.isFinite(Date.parse(at)))throw Error('Current mission must be explicitly approved');
 return {...freeze(state),state:'APPROVED',approval:{version,actorId,at}};
}
export function resolvePreview({issueKey,repository,pullRequests,deployments,allowedOrigins}){
 const boundary=new RegExp(`(^|[^A-Z0-9])${issueKey.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?=$|[^A-Z0-9])`,'i');
 const prs=pullRequests.filter(p=>p.repository===repository&&p.state==='open'&&boundary.test(p.branch));
 if(prs.length!==1)return {status:'BLOCKED',reason:prs.length?'Multiple pull requests match this issue':'No pull request matches this issue'};
 const pr=prs[0];
 const matches=deployments.filter(d=>d.repository===repository&&d.environment==='preview'&&d.status==='success'&&d.branch===pr.branch&&d.sha===pr.headSha);
 if(matches.length!==1)return {status:'BLOCKED',reason:matches.length?'Multiple successful previews match the current commit':'No successful preview for the current commit'};
 const deployment=matches[0];let parsed;try{parsed=new URL(deployment.url);}catch{return {status:'BLOCKED',reason:'Invalid preview URL'};}
 if(!allowedOrigins.includes(parsed.origin)||parsed.username||parsed.password)return {status:'BLOCKED',reason:'Preview origin is not approved'};
 return {status:'RESOLVED',deployment:freeze(deployment),pullRequestId:pr.id};
}
export function queueRun(state,resolution){
 if(state.approval?.version!==state.version)throw Error('Approval required before execution');
 if(resolution.status!=='RESOLVED')return {...freeze(state),state:'BLOCKED',reason:resolution.reason};
 const d=resolution.deployment,id=fingerprint({version:state.version,repository:d.repository,sha:d.sha,deploymentId:d.id});
 if(state.runs.some(r=>r.id===id))return freeze(state);
 return {...freeze(state),state:'QUEUED',runs:[...state.runs,{id,missionVersion:state.version,deployment:d,status:'QUEUED'}]};
}
export async function executeQueued(state,{reset,attempt}){
 const s=freeze(state),run=s.runs.at(-1);if(s.state!=='QUEUED'||run?.status!=='QUEUED')throw Error('No queued run');
 const clean=await reset(run.deployment);
 if(clean?.reset!==true||clean?.invoiceCount!==0||clean?.buildHash!==run.deployment.buildHash){run.status='BLOCKED';s.state='BLOCKED';s.reason='Reset or deployed-build verification failed';return s;}
 const result=await attempt({url:run.deployment.url,mission:s.mission,version:s.version});
 if(!['PASSED','FAILED','BLOCKED','INCONCLUSIVE'].includes(result.verdict)||!Array.isArray(result.evidence)||!result.evidence.length)throw Error('Invalid browser result');
 run.status=result.verdict;run.evidence=result.evidence;s.state=result.verdict==='PASSED'?'AWAITING_ACCEPTANCE':result.verdict==='FAILED'?'AWAITING_FAILURE_REVIEW':result.verdict;
 return s;
}
export function reconcileVerdicts(verdicts){
 if(!verdicts.length)return 'INCONCLUSIVE';
 if(verdicts.every(v=>v==='BLOCKED'))return 'BLOCKED';
 if(verdicts.some(v=>!['PASSED','FAILED'].includes(v))||new Set(verdicts).size!==1)return 'INCONCLUSIVE';
 return verdicts[0];
}
