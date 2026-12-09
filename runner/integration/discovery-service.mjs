import {discoverPreview} from './github-vercel.mjs';
const HOUR=3600000;
export function createDiscoveryService({state={},fetcher=fetch,now=Date.now,save=async()=>{}}={}){
 const defer=(reason,retryAt)=>Object.assign(Error(reason),{retryAt});
 return {state,async discover(config,{force=false}={}){
  const time=now();
  if(time<(state.retryAt??0))return {status:'WAITING',reason:state.reason,retryAt:state.retryAt};
  if(!force&&time<(state.nextPollAt??0))return {status:'NOT_DUE'};
  const guardedFetch=async(url,options)=>{
   if(!state.windowStart||now()-state.windowStart>=HOUR){state.windowStart=now();state.requests=0;}
   if(state.requests>=36)throw defer('Local discovery budget reached',state.windowStart+HOUR+1000);
   state.requests++;await save(state);
   let r;try{r=await fetcher(url,options);}catch{throw defer('GitHub network request failed',now()+Math.min(15*60000,60000*2**(state.failures??0)));}
   const retry=r.headers?.get('retry-after'),remaining=r.headers?.get('x-ratelimit-remaining'),reset=r.headers?.get('x-ratelimit-reset');
   if(r.status===429||(r.status===403&&(remaining==='0'||retry))||(r.status>=500&&retry)){
    const seconds=Number(retry),retryTime=retry?(Number.isFinite(seconds)?now()+seconds*1000:Date.parse(retry)):0;
    const resetTime=remaining==='0'&&Number.isFinite(Number(reset))?Number(reset)*1000:0;
    throw defer('GitHub rate limit; waiting for allowance',Math.max(now()+60000,retryTime||0,resetTime||0)+1000);
   }
   if(r.status>=500)throw defer('GitHub temporarily unavailable',now()+Math.min(15*60000,60000*2**(state.failures??0)));
   return r;
  };
  try{
   const result=await discoverPreview(config,{fetcher:guardedFetch});
   state.failures=0;state.retryAt=0;state.reason=null;state.nextPollAt=now()+15*60000;await save(state);
   return {...result,checkedAt:now(),nextPollAt:state.nextPollAt};
  }catch(e){
   state.failures=(state.failures??0)+1;state.retryAt=e.retryAt??now()+15*60000;state.reason=e.message;await save(state);
   return {status:'WAITING',reason:e.message,retryAt:state.retryAt};
  }
 }};
}
