const WEEK=7*86400000;
// Accept an explicitly encoded duration. The published API guide does not
// specify the units of a bare number: never silently guess seconds vs days.
export function reportingCycle(raw){
 if(raw==null||raw==='')return {cycleMs:WEEK,cycleSource:'DEFAULT'};
 const text=String(raw).trim(),m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text);
 const ms=m?((+(m[1]||0)*24+ +(m[2]||0))*3600+ +(m[3]||0)*60+ +(m[4]||0))*1000:NaN;
 return Number.isSafeInteger(ms)&&ms>0&&ms<=366*86400000?{cycleMs:ms,cycleSource:'HEADER'}:{cycleMs:null,cycleSource:'REVIEW_REQUIRED'};
}
export function retryDelay(raw,now=Date.now()){
 const text=String(raw??'').trim();
 if(/^\d+$/.test(text)){const ms=Number(text)*1000;if(Number.isSafeInteger(ms)&&ms>0&&now+ms<8640000000000000)return Math.max(3600000,ms);}
 const date=Date.parse(text);return Number.isFinite(date)&&date>now?Math.max(3600000,date-now):3600000;
}
export function createPrivacyTransport({request}){
 return async accounts=>{
  if(!Array.isArray(accounts)||accounts.length<1||accounts.length>90||accounts.some(a=>!a||!/^[A-Za-z0-9:-]{1,128}$/.test(a.accountId)||a.accountId==='unknown'||!Number.isFinite(Date.parse(a.updatedAt))))throw Error('Invalid bounded account report');
  const response=await request({method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({accounts:accounts.map(({accountId,updatedAt})=>({accountId,updatedAt}))})});
  if(![200,204].includes(response.status)){
   const error=Error('Privacy reporting request failed');error.status=response.status;error.headers={get:name=>name==='Retry-After'?response.headers.get(name):null};throw error;
  }
  let updates=[];
  if(response.status===200){const raw=await response.text();if(raw.length>100000)throw Error('Oversized privacy response');updates=JSON.parse(raw).accounts;}
  if(!Array.isArray(updates)||updates.some(u=>!accounts.some(a=>a.accountId===u.accountId)||!['closed','updated'].includes(u.status))||new Set(updates.map(u=>u.accountId)).size!==updates.length)throw Error('Invalid privacy response');
  return {updates,...reportingCycle(response.headers.get('Cycle-Period'))};
 };
}
