import {fingerprint} from '../workflow.mjs';
export const issueFingerprint=i=>fingerprint({key:i.key,title:i.title,description:i.description});
export function recoverInterrupted(saved){
 const state=structuredClone(saved);
 if(state.status==='RUNNING'){state.status='INCONCLUSIVE';const run=state.runs.at(-1);if(run)Object.assign(run,{verdict:'INCONCLUSIVE',reason:'Worker restarted during run; manual review required'});}
 if(state.status==='DRAFTING'){state.status='BLOCKED';state.approval=null;state.draftError='Worker restarted during drafting. Review and retry drafting explicitly.';}
 return state;
}
export function makeMission(issue,draft){
 if(!Array.isArray(draft.criteria)||!draft.criteria.length||draft.criteria.length>12||draft.criteria.some(c=>typeof c!=='string'||!c.trim()||c.length>2000))throw Error('Provide 1–12 concrete criteria');
 for(const key of ['assumptions','questions'])if(draft[key]!==undefined&&(!Array.isArray(draft[key])||draft[key].length>12||draft[key].some(c=>typeof c!=='string'||c.length>2000)))throw Error('Invalid '+key);
 const mission={protocolVersion:'approval-separated-v2',issueKey:issue.key,sourceHash:issueFingerprint(issue),title:issue.title,criteria:draft.criteria.map(c=>c.trim()),assumptions:draft.assumptions??[],questions:draft.questions??[]};
 return {...mission,version:fingerprint(mission)};
}
export function approveMission(state,version,actor){
 if(!state.mission||state.mission.version!==version||state.status!=='AWAITING_APPROVAL')throw Error('Mission changed or is not awaiting approval');
 if(state.mission.questions.length)throw Error('Resolve open questions before approving');
 if(!actor)throw Error('Reviewer required');
 return {...state,status:'APPROVED',approval:{version,actor,at:new Date().toISOString()}};
}
export function runEligibility(state,config){
 if(!state.mission||state.approval?.version!==state.mission.version)return {ready:false,reason:'Approve the current mission first'};
 if(state.issue?.status!==config.qaStatus)return {ready:false,reason:`Ticket must be ${config.qaStatus}`};
 if(state.mission.sourceHash!==issueFingerprint(state.issue))return {ready:false,reason:'Ticket changed; review the new mission'};
 const d=state.deployment;
 if(!d)return {ready:false,reason:'No verified deployment is available'};
 if(config.deploymentMode==='vercel'&&(!state.previewVerified||d.environment!=='preview'||d.status!=='success'))return {ready:false,reason:'Preview preflight has not passed'};
 const key=state.issue.key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 if(!new RegExp(`(^|[^A-Z0-9])${key}(?=$|[^A-Z0-9])`,'i').test(d.branch)||d.repository!==config.repository||(config.deploymentMode==='vercel'?d.repository!==config.githubRepository:d.url!==config.origin+'/'))return {ready:false,reason:'Deployment does not match the ticket or approved preview'};
 const id=fingerprint({version:state.mission.version,sha:d.sha});
 if(state.runs.some(r=>r.id===id))return {ready:false,reason:'This mission and build have already run'};
 if(state.runs.length>=config.maxRuns)return {ready:false,reason:'Pilot run allowance reached'};
 return {ready:true,id};
}
export function missionText(mission,url){return `HOST AUTHORIZATION: The runner has verified a recorded approval for Jira ${mission.issueKey}, mission version ${mission.version}. This workflow precondition is already satisfied. Do not look for an approval control or approval evidence inside the app being tested.\nStart at ${url}.\nAPP ACCEPTANCE CRITERIA:\n${mission.criteria.map((c,i)=>`${i+1}. ${c}`).join('\n')}\nAPP PRECONDITIONS:\n${mission.assumptions.join('\n')}\nUse only visible browser evidence to evaluate the app criteria. Report PASSED, FAILED, BLOCKED or INCONCLUSIVE with expected and actual observations. Do not assume a defect exists. If app evidence is unavailable, do not guess. Do not change settings, reset data, inspect source code or use hidden endpoints.`;}
export function finalVerdict(result,{integrity,sourceUnchanged}){
 if(!integrity||!sourceUnchanged)return {verdict:'INCONCLUSIVE',reason:!sourceUnchanged?'Jira ticket changed during the run':'Fixture integrity check failed',evidence:result.evidence??[]};
 if(!['PASSED','FAILED','BLOCKED','INCONCLUSIVE'].includes(result.verdict)||!result.evidence?.length)return {verdict:'INCONCLUSIVE',reason:'Missing or invalid agent evidence',evidence:[]};
 return result;
}
