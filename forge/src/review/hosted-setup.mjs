import {assertPrivacyActive} from '../privacy/fence.mjs';
import {validatePreviewUrl} from './project-config.mjs';
// A private project should never need to contact the hosted browser to render a board or ticket.
export async function statusForTarget(config,read){
 const target=await config;
 if(target?.unavailable)return {state:'SETUP_UNCONFIRMED'};
 if(target?.executionMode==='OWN_RUNNER')return {state:'PRIVATE'};
 try{return await read();}catch{return {state:'SETUP_UNCONFIRMED'};}
}
export function createHostedSetup({store,projectConfig,remote,enabled=()=>false,prepareCallback,now=()=>new Date().toISOString()}){
 const key=(project,n)=>`hosted-setup-v1:${project}:${n}`;
 async function history(project){
  if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(project??''))throw Error('Invalid project');
  const entries=[];for(let n=1;n<=100;n++){const record=await store.get(key(project,n));if(!record)break;entries.push(record);}return entries;
 }
 async function status(project){
  const records=await history(project),last=records.at(-1);
  let state='NOT_CONNECTED';
  if(enabled()!==true)state='UNAVAILABLE';
  else if(last){
   try{
    // Only status reads time out locally. Never race or repeat a write or a run.
    let timer,current;
    try{
     current=await Promise.race([remote('/v1/status',{projectKey:project}),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000);})]);
    }finally{clearTimeout(timer);}
    const allowed=['CONNECTED_PAUSED','DISCONNECTED','REVOKED','NOT_CONNECTED'];
    state=allowed.includes(current?.state)&&current.executionEnabled===false&&current.approvalRequired===true&&current.remainingRuns===0?current.state:'SETUP_UNCONFIRMED';
    if(state==='CONNECTED_PAUSED'&&current.setupRevision!==last.revision)state='SETUP_UNCONFIRMED';
    if(state==='CONNECTED_PAUSED'&&current.previewUrl!==(await projectConfig.get(project)).defaultPreviewUrl)state='PREVIEW_CHANGED';
   }catch{state='SETUP_UNCONFIRMED';}
  }
  return {state,executionEnabled:false,approvalRequired:true,remainingRuns:0};
 }
 async function change(project,actor,disconnect=false){
  await assertPrivacyActive(store);
  if(enabled()!==true)throw Error('Connecting to ReadyCheck\'s browser is not available on this site yet. Your preview is saved; browser checks stay paused.');
  if((await projectConfig.permissions(project,actor)).canConfigure!==true)throw Error('You need to be a Jira administrator and an administrator of this project to do this.');
  const cfg=await projectConfig.get(project);
  const preview=disconnect?'':validatePreviewUrl(cfg.defaultPreviewUrl);
  if(preview&&new URL(preview).search)throw Error('Use a preview URL without query parameters.');
  const entries=await history(project);if(entries.length>=100)throw Error('Setup history limit reached.');
  const revision=entries.length+1;
  // Atomic allocation fails closed on concurrent writes. No retry or budget mutation.
  await store.create(key(project,revision),{revision,actor,retrievedAt:now(),operation:disconnect?'DISCONNECT':'CONNECT'});
  if((await projectConfig.permissions(project,actor)).canConfigure!==true)throw Error('Administrator access changed.');
  if(!disconnect&&(await projectConfig.get(project)).defaultPreviewUrl!==cfg.defaultPreviewUrl)throw Error('Preview changed. Save it again before connecting.');
  const response=await remote(disconnect?'/v1/disconnect':'/v1/provision',{projectKey:project,setupRevision:revision,...(disconnect?{}:{previewUrl:preview,...(prepareCallback?{callback:await prepareCallback(project,revision)}:{})})});
  if(response?.state!==(disconnect?'DISCONNECTED':'CONNECTED_PAUSED')||response.executionEnabled!==false||response.approvalRequired!==true||response.remainingRuns!==0||response.setupRevision!==revision)throw Error('ReadyCheck\'s browser did not confirm the change. Browser checks stay paused. Refresh, then try again.');
  // Ignore any remote-supplied identity, secrets or entitlements.
  await store.create(key(project,revision)+':result',{state:response.state});
  return status(project);
 }
 return {status,connect:(p,a)=>change(p,a),disconnect:(p,a)=>change(p,a,true)};
}
