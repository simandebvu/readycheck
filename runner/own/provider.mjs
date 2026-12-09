import {validateDecision,decisionSchemaFor} from '../agent/protocol.mjs';
import {decisionSystem} from '../agent/system.mjs';
import {OwnRunnerError} from './errors.mjs';
// The customer's own model, called from the customer's own network with the customer's own key.
// Page text goes to this endpoint and nowhere else. Two request shapes are supported:
//   anthropic          POST <url>  (Anthropic Messages API)
//   openai-compatible  POST <url>  (chat completions; most internal model gateways speak this)
export const MODEL_KINDS=['anthropic','openai-compatible'];
const JSON_ONLY=' Reply with exactly one JSON object and nothing else: no prose, no code fence.';
export function modelEndpoint(raw,{allowHttp=false}={}){
 let u;try{u=new URL(raw);}catch{throw Error('READYCHECK_MODEL_URL is not a valid address.');}
 if(u.username||u.password||u.hash||!(u.protocol==='https:'||allowHttp&&u.protocol==='http:'))throw Error('READYCHECK_MODEL_URL must be an HTTPS address (set READYCHECK_MODEL_ALLOW_HTTP=true for a plain-HTTP gateway inside your network).');
 return u;
}
// Finds the single JSON object in a model reply, tolerating a code fence or stray text around it.
export function extractDecision(text){
 if(typeof text!=='string'||text.length>32000)throw new OwnRunnerError('MODEL_BAD_RESPONSE');
 const start=text.indexOf('{'),end=text.lastIndexOf('}');
 if(start<0||end<=start)throw new OwnRunnerError('MODEL_BAD_RESPONSE');
 let parsed;try{parsed=JSON.parse(text.slice(start,end+1));}catch{throw new OwnRunnerError('MODEL_BAD_RESPONSE');}
 try{return validateDecision(parsed);}catch{throw new OwnRunnerError('MODEL_BAD_RESPONSE');}
}
export function createCustomerModel({kind,url,key,name,fetcher=fetch,maxCalls=8,timeoutMs=60000,allowHttp=false}={}){
 if(!MODEL_KINDS.includes(kind))throw Error('READYCHECK_MODEL_KIND must be "anthropic" or "openai-compatible".');
 if(typeof key!=='string'||key.length<8)throw Error('READYCHECK_MODEL_KEY is required.');
 if(typeof name!=='string'||!name.trim()||name.length>200)throw Error('READYCHECK_MODEL_NAME is required.');
 const endpoint=modelEndpoint(url??(kind==='anthropic'?'https://api.anthropic.com/v1/messages':''),{allowHttp});
 if(!Number.isInteger(maxCalls)||maxCalls<1||maxCalls>8)throw Error('Invalid model request allowance.');
 let calls=0;
 return {kind:'CUSTOMER_MODEL',get calls(){return calls;},async decide(input){
  if(calls>=maxCalls)throw new OwnRunnerError('MODEL_LIMIT');
  const user=JSON.stringify({input,decisionSchema:decisionSchemaFor(input)}),system=decisionSystem+JSON_ONLY;
  if(Buffer.byteLength(user)>60000)throw new OwnRunnerError('MODEL_INPUT_TOO_LARGE');
  calls++;
  const request=kind==='anthropic'
   ?{headers:{'x-api-key':key,'anthropic-version':'2023-06-01'},body:{model:name,max_tokens:2000,system,messages:[{role:'user',content:user}]}}
   :{headers:{Authorization:'Bearer '+key},body:{model:name,temperature:0,messages:[{role:'system',content:system},{role:'user',content:user}]}};
  let reply;
  try{
   const r=await fetcher(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(timeoutMs),headers:{'Content-Type':'application/json',...request.headers},body:JSON.stringify(request.body)});
   if(!r.ok)throw 0;reply=await r.json();
  }catch{throw new OwnRunnerError('MODEL_UNAVAILABLE');}
  const text=kind==='anthropic'
   ?(Array.isArray(reply?.content)?reply.content.filter(b=>b?.type==='text'&&typeof b.text==='string').map(b=>b.text).join(''):null)
   :reply?.choices?.[0]?.message?.content;
  return extractDecision(text);
 }};
}
