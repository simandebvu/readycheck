import {issueFingerprint} from '../../../runner/integration/core.mjs';
import {LIMIT} from '../review/service.mjs';
export function createStaleTriggerService({store,readIssue,clock=()=>new Date().toISOString()}){
 const reviewKey=(id,n)=>`review-v1:${id}:${n}`;
 const staleKey=id=>`stale-notice-v1:${id}`;
 async function latestReview(id){
  let last=null;
  for(let n=1;n<=LIMIT;n++){
   const e=await store.get(reviewKey(id,n));
   if(!e)break;
   last=e;
  }
  return last;
 }
 async function handleIssueUpdated(event){
  if(await store.get('privacy-erasure-v1'))return {checked:false,reason:'privacy_erasure'};
  const issueId=String(event?.issue?.id??'');
  if(!/^\d+$/.test(issueId))return {checked:false,reason:'missing_issue_id'};
  const last=await latestReview(issueId);
  if(!last)return {checked:true,stale:false,reason:'no_saved_review'};
  const issue=await readIssue(issueId);
  const currentHash=issueFingerprint(issue);
  if(last.mission?.sourceHash===currentHash){
   return {checked:true,stale:false,issueKey:issue.key,revision:last.revision};
  }
  const existing=await store.get(staleKey(issueId));
  if(existing?.invalidatedRevision===last.revision&&existing?.newSourceHash===currentHash){
   return {checked:true,stale:true,duplicate:true,issueKey:issue.key,revision:last.revision};
  }
  const notice={
   issueId,
   issueKey:issue.key,
   detectedAt:clock(),
   invalidatedRevision:last.revision,
   wasApproved:last.type==='APPROVED',
   previousVersion:last.mission.version,
   previousTitle:last.mission.title,
   currentTitle:issue.title,
   newSourceHash:currentHash
  };
  await store.set(staleKey(issueId),notice);
  return {checked:true,stale:true,issueKey:issue.key,notice};
 }
 return {handleIssueUpdated};
}
