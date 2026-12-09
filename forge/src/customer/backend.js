import {customerAdmission,targetCheck} from './runtime.mjs';
import {webTrigger,getAppContext,asApp,route} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createCallbackSetup,createCallbackHandler} from '../review/callback.mjs';
import {installationExecution} from '../execution/backend.js';
import {createSignInTestCallbacks} from '../review/sign-in-test-callbacks.mjs';
import {createProjectConfigService} from '../review/project-config.mjs';
import {createAiDraftService} from '../review/ai-draft.mjs';
import {issueFingerprint} from '../../../runner/integration/core.mjs';
import {flatten} from '../../../rovo/src/domain.mjs';
const store={get:key=>kvs.get(key)};
const secrets={get:key=>kvs.getSecret(key),create:(key,value)=>kvs.setSecret(key,value,{keyPolicy:'FAIL_IF_EXISTS'})};
function identity(){const c=getAppContext();return {appId:c.appAri.toString(),environmentId:c.environmentAri.toString(),installationId:c.installationAri.toString()};}
export const prepareCallback=createCallbackSetup({secrets,identity,getUrl:()=>webTrigger.getUrl('readycheck-customer-callback')});
// Sign-in tests: this side may read the saved test account, once per test, and writes only single-use markers and the outcome.
const testStore={get:key=>kvs.get(key),create:(key,value)=>kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS'})};
const signInTest=createSignInTestCallbacks({siteToken:targetCheck.siteToken,store:testStore,secrets:{get:key=>kvs.getSecret(key)},previewUrlFor:async k=>(await createProjectConfigService({store:testStore}).get(k)).defaultPreviewUrl});
// AI draft checks: this side checks a draft lease and stores the result as a suggestion. It never reads a secret.
// It deletes only an ai-draft-site-v1 slot, when the draft was refused before anything was spent.
const draftStore={get:key=>kvs.get(key),set:(key,value)=>kvs.set(key,value),create:(key,value)=>kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS'}),delete:key=>kvs.delete(key)};
const draft=createAiDraftService({store:draftStore,currentSourceHash:async issueId=>{
 const r=await asApp().requestJira(route`/rest/api/3/issue/${issueId}?fields=summary,description`);if(!r.ok)throw Error('Jira issue unavailable');
 const i=await r.json();return issueFingerprint({key:i.key,title:i.fields.summary,description:flatten(i.fields.description)});
}});
export const handler=createCallbackHandler({secrets,store,identity,signInTest,draft,customer:customerAdmission,execution:installationExecution,projectForJob:async({slot})=>{
 if(!Number.isInteger(slot)||slot<1||slot>10)throw Error('Invalid job');
 const job=await kvs.get('execution-v1:'+slot);if(!job)throw Error('Unknown job');
 const response=await asApp().requestJira(route`/rest/api/3/issue/${job.issueId}?fields=project`);
 if(!response.ok)throw Error('Jira issue unavailable');return (await response.json()).fields.project.key;
}});
