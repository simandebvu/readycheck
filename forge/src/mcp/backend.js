import {asUser,route,fetch as forgeFetch} from '@forge/api';
import {kvs} from '@forge/kvs';
import {service as reviewService} from '../review/backend.js';
import {executionStatus} from '../execution/backend.js';
import {createProjectConfigService} from '../review/project-config.mjs';
import {createInstantCheckService} from '../review/live-check.mjs';
import {listProjectIssues} from '../dashboard/backend.js';
import {createDashboardService} from '../dashboard/service.mjs';
import {createMcpService} from './service.mjs';
const kvStore={get:k=>kvs.get(k),set:(k,v)=>kvs.set(k,v),create:(k,v)=>kvs.set(k,v,{keyPolicy:'FAIL_IF_EXISTS'})};
const projectConfig=createProjectConfigService({store:kvStore});
const instantChecks=createInstantCheckService({store:kvStore,review:reviewService,fetcher:forgeFetch});
const dashboard=createDashboardService({listProjectIssues,review:reviewService,instantChecks,executionStatus,projectConfig,staleStore:kvStore});
async function readRemoteLinks(issueId){
 const r=await asUser().requestJira(route`/rest/api/3/issue/${issueId}/remotelink`,{method:'GET',headers:{Accept:'application/json'}});
 return r.ok?r.json():[];
}
const mcp=createMcpService({review:reviewService,instantChecks,executionStatus,dashboard,projectConfig,readRemoteLinks});
export const context=async payload=>mcp.context(payload);
export const explain=async payload=>mcp.explain(payload);
export const projectReadiness=async payload=>mcp.projectReadiness(payload);
// Stores a suggestion only. The invoking user's Edit Issues permission is checked as that user.
export const suggestChecks=async(payload,context)=>mcp.suggestChecks(payload,context);
