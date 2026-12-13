// Test-only Jira storage and network adapters. Pairing, job admission, signatures and result checks use the real services.
import assert from 'node:assert/strict';
import {createOwnRunnerService,readOwnConfig} from '../src/own-runner/service.mjs';
import {createOwnRunnerHandler} from '../src/own-runner/handler.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
import {pair,createOwnClient} from '../../runner/own/client.mjs';
const memory=()=>{const data=new Map();return {data,get:async k=>structuredClone(data.get(k)),set:async(k,v)=>{data.set(k,structuredClone(v));},delete:async k=>{data.delete(k);},create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,structuredClone(v));}};};
export const URL_OK='https://11111111-2222-3333-4444-555555555555.webtrigger.atlassian.app/x/abc';
export const memoryState=()=>{const m={};const io=k=>[async()=>m[k]??null,async v=>{m[k]=structuredClone(v);},async()=>{delete m[k];}];const [started,saveStarted,clearStarted]=io('started'),[pending,savePending,clearPending]=io('pending');return {m,started,saveStarted,clearStarted,pending,savePending,clearPending};};

export async function pairedProject({policy,targetUrl,criteria,allowSubmissions=false}){
 const store=memory(),secrets=memory(),clock={t:Date.parse('2026-12-08T12:00:00Z')},now=()=>clock.t,wire=[];
 const state={status:'APPROVED',revision:1,at:'2026-12-08T11:59:00Z',qa:'QA'};
 const admins=createOwnRunnerService({store,secrets:{delete:secrets.delete},canAdminister:async(k,actor)=>actor==='admin',now});
 const runners=createOwnRunnerService({store,secrets,now});
 const review={load:async id=>({status:state.status,revision:state.revision,sourceHash:'source',canEdit:true,issue:{id,key:'ONE-'+id,projectKey:'ONE',status:state.qa},current:{executionMode:'BROWSER_AGENT',at:state.at,actor:'reviewer',mission:{version:'m-'+id,criteria,questions:[]}}})};
 const cfg={defaultPreviewUrl:'https://test.vercel.app/',qaStatus:'QA',signInPath:''};
 const jobs=createCustomerAdmission({store,secrets,now,enabled:()=>false,runPolicy:()=>({period:'UTC_MONTH',limit:9}),review,projectConfig:{get:async()=>cfg},
  ownRunner:{enabled:()=>true,config:k=>readOwnConfig(store,k),runner:k=>runners.runner(k)},
  verifyTarget:async()=>{throw Error('The hosted target check must not run on this path.');},remote:async()=>{throw Error('The hosted service must not be called on this path.');}});
 const handler=createOwnRunnerHandler({store,runners,jobs,enabled:()=>true,now});
 // The network: a fetch that calls the web trigger handler with the runner's real headers and body.
 const fetcher=async(u,init)=>{
  assert.equal(String(u),URL_OK);assert.equal(init.method,'POST');
  const r=await handler({method:init.method,headers:{...init.headers},body:init.body});
  wire.push({headers:{...init.headers},body:init.body,status:r.statusCode,reply:r.body});
  return {ok:r.statusCode>=200&&r.statusCode<300,status:r.statusCode,json:async()=>JSON.parse(r.body)};
 };
 await admins.saveConfig('ONE',{executionMode:'OWN_RUNNER',targetUrl,evidencePolicy:policy,allowSubmissions},'admin');
 const {code}=await admins.createCode('ONE','admin');
 const pairing=await pair({url:URL_OK,code,fetcher});
 const call=createOwnClient({url:URL_OK,runnerId:pairing.runnerId,secret:pairing.secret,fetcher,now});
 const request=async(id='101')=>{clock.t+=1000;state.at=new Date(clock.t).toISOString();const s=await review.load(id),oc=await readOwnConfig(store,'ONE');
  return jobs.request(id,{confirm:true,revision:s.revision,version:s.current.mission.version,sourceHash:'source',previewUrl:cfg.defaultPreviewUrl,ownRunnerRevision:oc.revision},'reviewer');};
 const ticket=async(id='101')=>(await jobs.status(id)).at(-1);
 return {store,secrets,clock,state,admins,runners,jobs,handler,fetcher,wire,pairing,call,request,ticket};
}
