import {hostedPath} from './remote-path.mjs';
import {synchronizedPolicy} from './billing-policy.mjs';
import {getAppContext,asApp,route,fetch as forgeFetch,invokeRemote} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createReviewService} from '../review/service.mjs';
import {createProjectConfigService} from '../review/project-config.mjs';
import {createCustomerAdmission} from './admission.mjs';
import {createOwnRunnerService,readOwnConfig} from '../own-runner/service.mjs';
import {flatten} from '../../../rovo/src/domain.mjs';
import {inspectTarget} from '../shared/target.mjs';
import {createTargetCheck} from './target-check.mjs';
const store={get:k=>kvs.get(k),set:(k,v)=>kvs.set(k,v),create:(k,v,o)=>kvs.set(k,v,{keyPolicy:'FAIL_IF_EXISTS',...(o?.ttlSeconds?{ttl:{unit:'SECONDS',value:o.ttlSeconds}}:{})})};
const secrets={get:k=>kvs.getSecret(k),create:(k,v)=>kvs.setSecret(k,v,{keyPolicy:'FAIL_IF_EXISTS'})};
export const customerEnabled=()=>process.env.READYCHECK_CUSTOMER_ENABLED==='true';
// The customer-run runner path has its own switch; it is off unless the publisher turns it on.
export const ownRunnerEnabled=()=>process.env.READYCHECK_OWN_RUNNER_ENABLED==='true';
const runnerSecrets={get:k=>kvs.getSecret(k),create:(k,v)=>kvs.setSecret(k,v,{keyPolicy:'FAIL_IF_EXISTS'}),delete:k=>kvs.deleteSecret(k)};
// No admin check here: this instance serves the runner web trigger and the run request only (read, pair, authenticate).
export const ownRunners=createOwnRunnerService({store,secrets:runnerSecrets});
const review=createReviewService({store,canEdit:async()=>false,executionMode:()=>process.env.READYCHECK_EXECUTION_MODE??'REVIEW_ONLY',readIssue:async id=>{
 if(!/^\d+$/.test(String(id)))throw Error('Invalid issue');
 const r=await asApp().requestJira(route`/rest/api/3/issue/${id}?fields=summary,description,status,project`);if(!r.ok)throw Error('Jira issue unavailable');const i=await r.json();return {id:i.id,key:i.key,projectKey:i.fields.project.key,title:i.fields.summary,description:flatten(i.fields.description),status:i.fields.status.name};
}});
// A site outside *.vercel.app is inspected by the browser service (only with READYCHECK_ANY_HOST_ENABLED=true); Forge itself may only call *.vercel.app.
export const targetCheck=createTargetCheck({store,inspectLocal:(url,options)=>inspectTarget(url,{fetcher:forgeFetch,...options}),inspectRemote:async body=>{
 const r=await invokeRemote('readycheck-onboarding',{path:hostedPath('/v1/inspect'),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Inspection unavailable');return r.json();
}});
export function makeCustomerAdmission(reviews=review){return createCustomerAdmission({store,siteToken:targetCheck.siteToken,secrets,review:reviews,projectConfig:createProjectConfigService({store}),enabled:customerEnabled,runPolicy:()=>synchronizedPolicy({env:process.env,context:getAppContext(),fetchPolicy:async()=>{
 const r=await invokeRemote('readycheck-onboarding',{path:hostedPath('/v1/billing'),method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
 if(!r.ok)throw Error('Billing unavailable');return r.json();
}}),ownRunner:{enabled:ownRunnerEnabled,config:k=>readOwnConfig(store,k),runner:k=>ownRunners.runner(k)},verifyTarget:targetCheck.verifyTarget,preflight:async body=>{
 const r=await invokeRemote('readycheck-onboarding',{path:hostedPath('/v1/preflight'),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Preflight unavailable');return r.json();
},remote:async(path,body)=>{
 const r=await invokeRemote('readycheck-onboarding',{path:hostedPath(path),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Admission not confirmed. Refresh; do not automatically retry.');return r.json();
}});}
export const customerAdmission=makeCustomerAdmission();
