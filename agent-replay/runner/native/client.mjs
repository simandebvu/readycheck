import {signature} from '../../forge/src/execution/transport.mjs';
export function createClient({url,secret,fetcher=fetch,now=Date.now}){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||!(u.hostname.endsWith('.atlassian-dev.net')||/^[a-f0-9-]{36}\.webtrigger\.atlassian\.app$/.test(u.hostname))||u.port||u.hash)throw Error('Use the exact Forge webtrigger HTTPS URL.');
 if(typeof secret!=='string'||secret.length<32)throw Error('Configure the private runner connection secret.');
 return async(action,input={})=>{
  const body=JSON.stringify({action,...input}),stamp=String(now());
  const r=await fetcher(u,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json','X-ReadyCheck-Time':stamp,'X-ReadyCheck-Signature':signature(secret,stamp,body)},body});
  const result=await r.json();if(!r.ok||result.ok!==true)throw Error(result.error??`Runner connection failed (${r.status}).`);return result.data;
 };
}
