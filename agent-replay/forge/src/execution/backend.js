import {asApp,route} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createReviewService} from '../review/service.mjs';
import {createExecutionService} from './service.mjs';
import {createGateway} from './transport.mjs';
import {flatten} from '../../../rovo/src/domain.mjs';
const store={get:key=>kvs.get(key),create:(key,value)=>kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS'})};
export const policy={
 issueIds:(process.env.READYCHECK_ISSUE_IDS??'').split(',').filter(v=>/^\d+$/.test(v)),
 repository:process.env.READYCHECK_REPOSITORY??'',
 vercelProject:process.env.READYCHECK_VERCEL_PROJECT??'',
 vercelTeam:process.env.READYCHECK_VERCEL_TEAM??'',
 qaStatus:process.env.READYCHECK_QA_STATUS??'Ready for QA',
 // No new allowance is created by installing or deploying this app.
 maxRuns:Number(process.env.READYCHECK_MAX_RUNS??0)
};
export const activeExecutionMode=()=>Number(process.env.READYCHECK_SCRIPTED_MAX_RUNS??0)>0?'SCRIPTED_BROWSER':policy.maxRuns>0?'BROWSER_AGENT':'REVIEW_ONLY';
const review=createReviewService({store,executionMode:activeExecutionMode,canEdit:async()=>false,readIssue:async id=>{
 const r=await asApp().requestJira(route`/rest/api/3/issue/${id}?fields=summary,description,status`);
 if(!r.ok)throw Error('Configured Jira issue is unavailable.');
 const i=await r.json();return {id:i.id,key:i.key,title:i.fields.summary,description:flatten(i.fields.description),status:i.fields.status.name};
}});
export const execution=createExecutionService({store,review,policy});
export const handler=createGateway({service:execution,secret:process.env.READYCHECK_RUNNER_SECRET});

export const scriptedExecution=createExecutionService({store,review,policy:{...policy,mode:'SCRIPTED_BROWSER',maxRuns:Number(process.env.READYCHECK_SCRIPTED_MAX_RUNS??0)}});
export const scriptedHandler=createGateway({service:scriptedExecution,secret:process.env.READYCHECK_RUNNER_SECRET});
export async function executionStatus(id){const [agent,scripted]=await Promise.all([execution.status(id),scriptedExecution.status(id)]);return {...(scripted.enabled?scripted:agent),agentRemaining:agent.remaining,jobs:[...agent.jobs,...scripted.jobs].sort((a,b)=>a.startedAt.localeCompare(b.startedAt))};}
