#!/usr/bin/env node
// ReadyCheck runner for your own network. It polls Jira for approved runs, drives a browser here, asks your
// model what to do next, and sends back only the result. See README.md in this folder.
import {readConfig} from './config.mjs';
import {createState} from './state.mjs';
import {pair,createOwnClient} from './client.mjs';
import {createOwnExecutor} from './executor.mjs';
import {createCustomerModel} from './provider.mjs';
import {createSignIn} from './signin.mjs';
import {createBrowserDriver} from '../agent/browser.mjs';
import {run,RunnerRevoked,VERSION} from './worker.mjs';
const log=entry=>console.log(JSON.stringify({time:new Date().toISOString(),...entry}));
let config;try{config=readConfig();}catch(e){console.error('ReadyCheck runner: '+e.message);process.exit(64);}
const state=createState(config.stateDir);
let unlock;try{unlock=await state.lock();}catch(e){console.error('ReadyCheck runner: '+e.message);process.exit(64);}
let stop=false;for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>{stop=true;});
let code=2;
try{
 let pairing=await state.pairing();
 if(!pairing){
  if(!config.pairingCode)throw Error('This runner is not paired. Choose "Pair runner" in Jira Setup and start it once with READYCHECK_PAIRING_CODE set.');
  pairing={...await pair({url:config.url,code:config.pairingCode}),url:config.url,pairedAt:new Date().toISOString()};
  await state.savePairing(pairing);log({event:'paired',projectKey:pairing.projectKey,runnerId:pairing.runnerId});
 }else if(pairing.url!==config.url)throw Error('This state folder is paired with a different Jira address. Use a new READYCHECK_STATE_DIR or pair again.');
 const call=createOwnClient({url:config.url,runnerId:pairing.runnerId,secret:pairing.secret});
 const {chromium}=await import('playwright');
 // Check the browser starts before taking any run, so a missing browser never uses up an approved run.
 try{const b=await chromium.launch({headless:true});await b.close();}catch{throw Error('The browser could not start on this machine. Run "npx playwright install chromium" (or use the Docker image), then start the runner again.');}
 const execute=createOwnExecutor({
  call,allowedOrigins:config.allowedOrigins,extraOrigins:config.extraOrigins,localPolicy:config.localPolicy,allowSubmissions:config.allowSubmissions,maxSteps:config.maxSteps,
  preferDeterministic:config.deterministicFirst,
  secrets:[...(config.model?.key?[config.model.key]:[]),pairing.secret],
  browserFactory:options=>createBrowserDriver(chromium,options),
  providerFactory:config.model?()=>createCustomerModel({...config.model,maxCalls:Math.min(8,config.maxSteps)}):null,
  // Local troubleshooting only: prints why a run stopped on this machine. Never sent to Jira.
  debug:process.env.READYCHECK_DEBUG==='1'?e=>console.error('debug: '+[e?.message,e?.cause?.message].filter(Boolean).join(' | ').split(config.model?.key||'__none__').join('[key]').slice(0,600)):null,
  signedInText:config.signedInText,signedOutPath:config.signedOutPath,
  signIn:createSignIn({cmd:config.signInCmd,storageStatePath:config.storageStatePath})
 });
 log({event:'started',version:VERSION,projectKey:pairing.projectKey,once:config.once,originCount:config.allowedOrigins.length,mode:config.model?'hybrid':'deterministic'});
 const done=await run({state,call,execute,localPolicy:config.localPolicy,once:config.once,onceMinutes:config.onceMinutes,pollMs:config.pollMs,log,stopped:()=>stop});
 log({event:'finished',status:done.status});code=config.once?done.code:0;
}catch(e){
 if(e instanceof RunnerRevoked){console.error('ReadyCheck runner: '+e.message);code=3;}
 else{console.error('ReadyCheck runner: '+String(e?.message??'stopped').slice(0,300));code=config.once?2:70;}
}finally{await unlock();}
process.exit(code);
