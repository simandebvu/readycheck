import test from 'node:test';import assert from 'node:assert/strict';
import {createGeminiAdapter} from './gemini.mjs';import {transportDiagnostic} from './transport-diagnostics.mjs';
const config={enabled:true,freeTierConfirmed:true,apiKey:'SECRET_KEY_SENTINEL',model:'gemini-synthetic-test',maxCalls:4};
test('transport errors distinguish deadline, connection, DNS and TLS without leaking error content',()=>{
 for(const [error,category] of [[{name:'TimeoutError'},'REQUEST_DEADLINE'],[{cause:{code:'UND_ERR_CONNECT_TIMEOUT'}},'CONNECT_TIMEOUT'],[{cause:{code:'ENOTFOUND'}},'DNS_FAILURE'],[{cause:{code:'ECONNRESET'}},'CONNECTION_RESET'],[{cause:{code:'CERT_HAS_EXPIRED'}},'TLS_CERTIFICATE_FAILURE'],[{message:'SECRET_KEY_SENTINEL https://private/path'},'NETWORK_FAILURE']]){
  const d=transportDiagnostic(error,{phase:'headers',elapsedMs:20});assert.equal(d.category,category);assert.doesNotMatch(JSON.stringify(d),/SECRET|private/);
 }
});
test('provider connection failure is one attempted call and preserves only safe diagnostics',async()=>{
 let n=0;const a=createGeminiAdapter({...config,fetcher:async()=>{n++;throw Object.assign(Error('SECRET_KEY_SENTINEL'),{cause:{code:'UND_ERR_CONNECT_TIMEOUT'}});}});
 await assert.rejects(a.decide({}),e=>/CONNECT_TIMEOUT.*phase=headers/.test(e.message)&&!e.message.includes('SECRET_KEY_SENTINEL'));
 assert.equal(n,1);assert.equal(a.calls,1);assert.equal(a.lastDiagnostic.category,'CONNECT_TIMEOUT');
});
test('body failures are classified and do not read or leak raw error messages',async()=>{
 let n=0;const a=createGeminiAdapter({...config,fetcher:async(_url,options)=>{n++;assert.equal(options.signal.aborted,false);assert.equal(options.redirect,'error');return {ok:true,text:async()=>{throw Object.assign(Error('SECRET_BODY'),{name:'TimeoutError'});}};}});
 await assert.rejects(a.decide({}),/REQUEST_DEADLINE.*phase=body/);assert.equal(n,1);assert.equal(a.calls,1);assert.doesNotMatch(JSON.stringify(a.lastDiagnostic),/SECRET_BODY/);
});
test('HTTP auth and quota responses do not read provider body or retry',async()=>{
 for(const status of [400,401,403,429,500]){let n=0;const a=createGeminiAdapter({...config,fetcher:async()=>{n++;return {ok:false,status,text:()=>assert.fail('Sensitive provider body must not be read')};}});await assert.rejects(a.decide({}),new RegExp('HTTP '+status));assert.equal(n,1);assert.equal(a.lastDiagnostic.status,status);}
});
