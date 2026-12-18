import {bindInstallation} from './installation.mjs';
import {asApp,route,getAppContext} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createReviewService} from '../review/service.mjs';
import {createExecutionService} from './service.mjs';
import {createGateway} from './transport.mjs';
import {executionConfiguration} from './mode.mjs';
import {flatten} from '../../../rovo/src/domain.mjs';
const store={get:key=>kvs.get(key),create:(key,value)=>kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS'})};
export const policy={
 issueIds:(process.env.READYCHECK_ISSUE_IDS??'').split(',').filter(v=>/^\d+$/.test(v)),
 repository:process.env.READYCHECK_REPOSITORY??'',
 vercelProject:process.env.READYCHECK_VERCEL_PROJECT??'',
 vercelTeam:process.env.READYCHECK_VERCEL_TEAM??'',
 qaStatus:process.env.READYCHECK_QA_STATUS??'Ready for QA',
 // No new allowance is created by installing or deploying this app.
 repeatOf:process.env.READYCHECK_REPEAT_OF??'',
 maxRuns:executionConfiguration(process.env).agentCap
};
export const activeExecutionMode=()=>executionConfiguration(process.env).mode;
const review=createReviewService({store,executionMode:activeExecutionMode,canEdit:async()=>false,readIssue:async id=>{
 const r=await asApp().requestJira(route`/rest/api/3/issue/${id}?fields=summary,description,status`);
 if(!r.ok)throw Error('Configured Jira issue is unavailable.');
 const i=await r.json();return {id:i.id,key:i.key,title:i.fields.summary,description:flatten(i.fields.description),status:i.fields.status.name};
}});
const installation={expected:()=>process.env.READYCHECK_RUNNER_INSTALLATION_ID,actual:()=>getAppContext().installationAri.installationId};
export const installationExecution=createExecutionService({store,review,policy});
export const execution=bindInstallation(installationExecution,installation);
export const handler=createGateway({service:execution,secret:process.env.READYCHECK_RUNNER_SECRET});

export const scriptedExecution=bindInstallation(createExecutionService({store,review,policy:{...policy,mode:'SCRIPTED_BROWSER',maxRuns:executionConfiguration(process.env).scriptedCap}}),installation);
export const scriptedHandler=createGateway({service:scriptedExecution,secret:process.env.READYCHECK_RUNNER_SECRET});
export async function executionStatus(id,{paginate=false,boardRead}={}){const [agent,scripted]=await Promise.all([execution.status(id,boardRead),scriptedExecution.status(id,boardRead)]);const {customerAdmission}=await import('../customer/runtime.mjs');const page=paginate?await customerAdmission.statusPage(id):null;const customerJobs=page?page.items:await customerAdmission.status(id,boardRead);return {...(scripted.enabled?scripted:agent),agentRemaining:agent.remaining,customerHistoryCursor:page?.nextCursor??null,jobs:[...agent.jobs,...scripted.jobs,...customerJobs].sort((a,b)=>a.startedAt.localeCompare(b.startedAt))};}
