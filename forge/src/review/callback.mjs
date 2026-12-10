import {assertPrivacyActive} from '../privacy/fence.mjs';
import {randomBytes} from 'node:crypto';
import {createGateway} from '../execution/transport.mjs';
import {SIGN_IN_TEST_ACTIONS} from './sign-in-test-codes.mjs';
export const callbackKey=(project,revision)=>`hosted-callback-v1:${project}:${revision}`;
// Result (60000 bytes at the hosted outbox) plus one optional final-state JPEG (180000 base64 characters) and envelope.
export const CALLBACK_MAX_BYTES=256000;
export function createCallbackSetup({secrets,getUrl,identity}){
 return async(projectKey,setupRevision)=>{
  const key=callbackKey(projectKey,setupRevision);
  let saved=await secrets.get(key);
  if(!saved){
   const binding=await identity();
   const value={url:await getUrl(),secret:randomBytes(32).toString('hex'),...binding,projectKey,setupRevision};
   await secrets.create(key,value);saved=value;
  }
  return saved;
 };
}
export function createCallbackHandler({secrets,store,identity,execution,projectForJob,customer,signInTest=null,draft=null,now=Date.now}){
 return async request=>{
  const deny=()=>({statusCode:403,headers:{'Content-Type':['application/json'],'Cache-Control':['no-store']},body:JSON.stringify({error:'Callback unavailable'})});
  let input;try{if(Buffer.byteLength(request.body??'')>CALLBACK_MAX_BYTES)return deny();input=JSON.parse(request.body);}catch{return deny();}
  const {projectKey,setupRevision}=input;
  if(!/^[A-Z][A-Z0-9_]{0,19}$/.test(projectKey??'')||!Number.isInteger(setupRevision)||setupRevision<1||setupRevision>100)return deny();
  const secret=await secrets.get(callbackKey(projectKey,setupRevision));if(!secret)return deny();
  const binding=await identity();
  if(['appId','environmentId','installationId'].some(k=>secret[k]!==binding[k]))return deny();
  const active=async()=>{
   await assertPrivacyActive(store);
   const operation=await store.get(`hosted-setup-v1:${projectKey}:${setupRevision}`);
   if(operation?.operation!=='CONNECT'||await store.get(`hosted-setup-v1:${projectKey}:${setupRevision+1}`))throw Error('Connection superseded or disconnected');
  };
  const service={probe:async()=>{await active();return {...binding,projectKey,setupRevision,executionEnabled:false};}};
  for(const action of ['admit','authorize','complete','credentials','totp','frame'])service[action]=async args=>{
   await active();
   const target=args.jobKind==='CUSTOMER'?customer:null;
   if(['admit','credentials','totp','frame'].includes(action)&&!target)throw Error('Customer admission required');
   if(await (target?target.projectForJob(args):projectForJob(args))!==projectKey)throw Error('Job belongs to another project');
   if(action==='complete'&&!['SONNET','GEMINI','DETERMINISTIC'].includes(args.result?.provenance))throw Error('Recorded evidence cannot become a live result');
   return (target??execution)[action](args);
  };
  // "Test sign-in" has its own four operations and its own records. They never reach a customer job, and the
  // operations above never reach a sign-in test: `credentials` and `totp` only ever read `customer-job-v1` slots.
  for(const action of SIGN_IN_TEST_ACTIONS)service[action]=async args=>{
   await active();
   if(!signInTest||args.jobKind!==undefined||args.slot!==undefined)throw Error('Not a sign-in test');
   return signInTest[action.slice(7)](args);
  };
  // AI draft checks (review/ai-draft.mjs). `authorizeDraft` is asked by the Sonnet gateway before and after it reserves money;
  // `draft` brings the browser service's result. Both are bound to one draft lease of this project and connection,
  // never to a run lease, a job slot or a budget slot.
  service.authorizeDraft=async args=>{await active();if(!draft||args.jobKind!==undefined||args.slot!==undefined)throw Error('Not a draft');return draft.authorize({...args,projectKey,setupRevision});};
  service.draft=async args=>{await active();if(!draft||args.jobKind!==undefined||args.slot!==undefined)throw Error('Not a draft');return draft.complete({...args,projectKey,setupRevision});};
  return createGateway({service,secret:secret.secret,now,actions:['probe','admit','authorize','complete','credentials','totp','frame',...SIGN_IN_TEST_ACTIONS,'authorizeDraft','draft'],maxBytes:CALLBACK_MAX_BYTES})(request);
 };
}
