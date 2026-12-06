import {validateDecision,decisionSchemaFor} from './protocol.mjs';
import {decisionSystem} from './system.mjs';
export function createSonnetAdapter({enabled=false,transport,maxCalls=4}={}){
 let calls=0;
 return {kind:'SONNET',get calls(){return calls;},async decide(input,authorization){
  if(enabled!==true)throw Error('Sonnet execution is disabled.');
  if(!Number.isInteger(maxCalls)||maxCalls<1||maxCalls>4||calls>=maxCalls)throw Error('Sonnet request allowance reached.');
  if(!authorization?.jira?.token||!authorization?.global?.token)throw Error('Jira and global authorization required.');
  const request={action:'decide',input,system:decisionSystem,schema:decisionSchemaFor(input),authorization};
  if(Buffer.byteLength(JSON.stringify(request))>40000)throw Error('Sonnet context exceeds the bounded input.');
  calls++;
  const response=await transport(request);
  if(response?.ok!==true)throw Error('Sonnet gateway stopped: '+String(response?.code??'TRANSPORT_ERROR').slice(0,80));
  if(response.model!=='claude-sonnet-5-5'||response.finishReason!=='stop'||typeof response.content!=='string'||response.content.length>32000)throw Error('Sonnet returned an incomplete or mismatched response.');
  return validateDecision(JSON.parse(response.content));
 }};
}
