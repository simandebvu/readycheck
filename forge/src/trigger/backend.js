import {asApp,route} from '@forge/api';
import {kvs} from '@forge/kvs';
import {flatten} from '../../../rovo/src/domain.mjs';
import {createStaleTriggerService} from './issue-updated.mjs';
const service=createStaleTriggerService({
 store:{get:k=>kvs.get(k),set:(k,v)=>kvs.set(k,v)},
 readIssue:async id=>{
  const r=await asApp().requestJira(route`/rest/api/3/issue/${id}?fields=summary,description,status`);
  if(!r.ok)throw Error(`Jira read failed (${r.status})`);
  const i=await r.json();
  return {id:i.id,key:i.key,title:i.fields.summary,description:flatten(i.fields.description),status:i.fields.status.name};
 }
});
export async function run(event){
 try{
  return await service.handleIssueUpdated(event);
 }catch(e){
  console.error('ReadyCheck stale trigger error:',e?.message??e);
  return {checked:false,error:e?.message??'unknown'};
 }
}
