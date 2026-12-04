import * as ResolverModule from '@forge/resolver';
const Resolver=ResolverModule.default?.default??ResolverModule.default;
import {asUser,route} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createReviewService,panelRequest} from './service.mjs';
import {executionStatus,activeExecutionMode} from '../execution/backend.js';
import {flatten} from '../../../rovo/src/domain.mjs';
async function json(path,optional=false){const r=await asUser().requestJira(path,{method:'GET',headers:{Accept:'application/json'}});if(optional&&r.status===404)return null;if(!r.ok)throw Error(`Jira access failed (${r.status}). Check your access and app consent.`);return r.json();}
export const service=createReviewService({
 executionMode:activeExecutionMode,
 store:{get:key=>kvs.get(key),create:(key,value)=>kvs.set(key,value,{keyPolicy:'FAIL_IF_EXISTS'})},
 readIssue:async id=>{const i=await json(route`/rest/api/3/issue/${id}?fields=summary,description,status`);return {id:i.id,key:i.key,title:i.fields.summary,description:flatten(i.fields.description),status:i.fields.status.name};},
 canEdit:async id=>{const p=await json(route`/rest/api/3/mypermissions?issueId=${id}&permissions=EDIT_ISSUES`);return p.permissions?.EDIT_ISSUES?.havePermission===true;}
});
const resolver=new Resolver();
for(const name of ['load','suggest','save','approve'])resolver.define('review.'+name,async({payload,context})=>{try{const {id,actor,input}=panelRequest(context,payload);const data=await service[name](id,input,actor);if(name!=='suggest')data.execution=await executionStatus(id);return {ok:true,data};}catch(e){return {ok:false,error:e.message};}});
export const handler=resolver.getDefinitions();
