import test from 'node:test';
import assert from 'node:assert/strict';
import Ajv from 'ajv';
import {decisionSchema,validateDecision} from './protocol.mjs';
import {parseGeminiResponse} from './gemini-response.mjs';
import {createGeminiAdapter} from './gemini.mjs';
const accepts=new Ajv({strict:true}).compile(decisionSchema);
const click={action:'click',target:'c0',value:'',reason:'Test visible filter.',outcomes:[]};
const outcome={criterion:0,status:'PASSED',observation:0,quote:'Three products'};
const finish={action:'finish',target:'',value:'',reason:'Observed all criteria.',outcomes:[outcome]};
const envelope=d=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(d),thoughtSignature:'PRIVATE_SIGNATURE'}]}}]});
test('provider schema excludes previously allowed action combinations',()=>{
 for(const d of [click,{...click,action:'fill',value:'Ada'},finish]){assert.equal(accepts(d),true);assert.deepEqual(validateDecision(d),d);}
 for(const d of [{...click,value:'true'},{...click,outcomes:[outcome]},{...finish,target:'c0'},{...finish,value:'done'},{...finish,outcomes:[{...outcome,criterion:-1}]},{...click,extra:true}]){assert.equal(accepts(d),false,JSON.stringify(d));assert.throws(()=>validateDecision(d));}
});
test('remaining semantic constraints fail closed with precise redacted diagnostics',()=>{
 const cases=[[{...click,target:'PRIVATE_LABEL'},'CONTROL_ID'],[{...click,value:'PRIVATE_VALUE'},'CLICK_HAS_VALUE'],[{...click,outcomes:[outcome]},'ACTION_HAS_OUTCOMES'],[{...finish,target:'c0'},'FINISH_HAS_ACTION'],[{...click,reason:' '},'REASON'],[{...click,value:'x'.repeat(501)},'VALUE_TYPE_OR_LENGTH'],[{...finish,outcomes:[{...outcome,quote:' '}]},'EVIDENCE_QUOTE'],[{...finish,outcomes:[{...outcome,observation:'PRIVATE_ID'}]},'OBSERVATION_ID'],[{...click,PRIVATE_KEY:'PRIVATE_VALUE'},'DECISION_KEYS']];
 for(const [d,code] of cases)assert.throws(()=>parseGeminiResponse(envelope(d)),e=>{assert.equal(e.diagnostic.category,'DECISION_SCHEMA');assert.equal(e.diagnostic.validationCode,code);assert.doesNotMatch(JSON.stringify(e.diagnostic)+e.message,/PRIVATE_/);return true;});
});
test('real adapter sends corrected contract and propagates rejection code with one mocked request',async()=>{
 let count=0;const adapter=createGeminiAdapter({enabled:true,freeTierConfirmed:true,apiKey:'synthetic-key',model:'gemini-test',fetcher:async(_url,opts)=>{count++;const body=JSON.parse(opts.body);assert.deepEqual(body.generationConfig.responseJsonSchema,decisionSchema);assert.match(body.systemInstruction.parts[0].text,/outcomes is an empty array/);return {ok:true,text:async()=>JSON.stringify(envelope({...click,value:'PRIVATE_VALUE'}))};}});
 await assert.rejects(adapter.decide({}),/CLICK_HAS_VALUE/);assert.equal(count,1);assert.equal(adapter.calls,1);assert.equal(adapter.lastResponseDiagnostic.validationCode,'CLICK_HAS_VALUE');
});
