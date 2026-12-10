// Pure classification shared by privacy inventories and operator erasure rehearsals.
// Accounting slots remain occupied; no monetary ledger is accepted by this API.
const JOB=/^(customer-job-v1:|execution-v1:|scripted-execution-v1:)([1-9]\d*)$/;
const CONTENT=/^(privacy-rehearsal-v[12]$|privacy-report-lock-v1:|privacy-report-v1:|review-v1:|check-suggestion-v1:|instant-check-v1:|stale-notice-v1:|project-config-v1:|site-token-v1:|site-check-v1:|project-test-account-v1:|signin-test-v1:|signin-test-last-v1:|signin-rate-v1:|hosted-setup-v1:|ai-draft-v1:|ai-draft-lease-v1:|panel-added-v1:|own-runner-(?:config|code|id|seen|nonce|pair-fail|pending)-v1:|own-runner-v1:|customer-job-v1:\d+:(?:result|shot|frame:[0-7]|cred-fetched|totp-fetched|claimed)$|(?:scripted-)?execution-v1:result:)/;
export function classify(key){
 if(/^decision:[-a-zA-Z0-9]{1,80}:(run|question|answer|result|revoked)$/.test(key))return 'CONTENT'; // Legacy Untangle decision snapshots, not monetary reservations.
 if(JOB.test(key))return 'RESERVATION';
 if(key.startsWith('judge-dispatch-v1:'))return 'DISPATCH';
 if(CONTENT.test(key))return 'CONTENT';
 return 'PRESERVE';
}
export function reservationTombstone(key,value,at){
 const match=key.match(JOB);
 if(!match||!value||Number(match[2])!==value.slot||typeof value.id!=='string'||!value.id)throw Error('Invalid reservation; stop rather than reset usage');
 return {id:value.id,slot:value.slot,startedAt:value.startedAt??null,expiresAt:0,
  ...(value.jobKind?{jobKind:value.jobKind}:{}),
  ...(value.allowance?{allowance:{period:value.allowance.period,startsAt:value.allowance.startsAt,resetsAt:value.allowance.resetsAt,limit:value.allowance.limit}}:{}),
  privacyErased:true,erasedAt:at};
}
// ai-draft-site-v1:<k> holds only a time: the site's AI draft count, kept like other usage slots (never refunded by erasure).
const ACCOUNTING=/^(?:judge-global-budget-v1:[1-9]\d*(?::request:[1-4])?|global-budget-v1:[1-9]\d*|global-v1:[1-9]\d*|ai-draft-site-v1:(?:[1-9]|10))$/;
export function requiresReview(key){return classify(key)==='PRESERVE'&&!['privacy-erasure-v1','privacy-report-throttle-v1','privacy-report-summary-v1'].includes(key)&&!ACCOUNTING.test(key);}
export function planRecords(records){
 const counts={content:0,reservations:0,preserved:0,unknown:0};
 for(const {key,value} of records){const type=classify(key);if(type==='RESERVATION'){reservationTombstone(key,value,'validation');counts.reservations++;}else if(type==='CONTENT')counts.content++;else {counts.preserved++;if(requiresReview(key))counts.unknown++;}}
 return counts;
}
export async function eraseRecords({records,store,executionDisabled,confirm,hostedErased,at=new Date().toISOString()}){
 if(executionDisabled!==true||confirm!=='ERASE READYCHECK CONTENT'||hostedErased!==true)throw Error('Paused execution, explicit confirmation and verified hosted erasure required');
 if(planRecords(records).unknown)throw Error('Unclassified storage records require support review before removal'); // Validate before any write.
 // Install an irreversible fence before touching content. Every live adapter must
 // enforce it; this helper is not exported through a public resolver.
 await store.set('privacy-erasure-v1',{state:'ERASING',at});
 for(const {key,value} of records){
  const type=classify(key);
  if(type==='RESERVATION'){
   await store.set(key,reservationTombstone(key,value,at));
   if(key.startsWith('customer-job-v1:'))await store.deleteSecret(key);
  }else if(type==='DISPATCH'){
   await store.set(key,{privacyErased:true});
  }else if(type==='CONTENT'){
   if(/^hosted-setup-v1:[A-Z][A-Z0-9_]*:[1-9]\d*$/.test(key))await store.deleteSecret(key.replace('hosted-setup-v1:','hosted-callback-v1:'));
   if(/^project-test-account-v1:[A-Z][A-Z0-9_]*$/.test(key))await store.deleteSecret(key.replace('project-test-account-v1:','project-test-secret-v1:')); // The password and authenticator key go with the summary.
   if(/^signin-test-v1:[A-Z][A-Z0-9_]*:[1-9]\d*$/.test(key))await store.deleteSecret(key); // A sign-in test's own credential shares its record's key.
   if(/^own-runner-v1:[A-Z][A-Z0-9_]*:[1-9]\d*$/.test(key))await store.deleteSecret(key); // A paired runner's secret shares its chain record's key.
   await store.delete(key);
  }
 }
 await store.set('privacy-erasure-v1',{state:'ERASED',at});
 return {...planRecords(records),state:'ERASED',executionEnabled:false};
}
