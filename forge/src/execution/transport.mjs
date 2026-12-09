import {createHmac,timingSafeEqual} from 'node:crypto';
export function signature(secret,timestamp,body){return createHmac('sha256',secret).update(timestamp+'\n'+body).digest('hex');}
export function createGateway({service,secret,now=Date.now,actions=['mission','claim','authorize','complete'],maxBytes=64000}){
 return async request=>{
  const reply=(statusCode,data)=>({statusCode,headers:{'Content-Type':['application/json'],'Cache-Control':['no-store']},body:JSON.stringify(data)});
  if(!secret||secret.length<32)return reply(503,{error:'Runner connection is not configured.'});
  if(request.method!=='POST')return reply(405,{error:'POST required.'});
  const body=request.body??'';if(Buffer.byteLength(body)>maxBytes)return reply(413,{error:'Request too large.'});
  const headers=Object.fromEntries(Object.entries(request.headers??{}).map(([k,v])=>[k.toLowerCase(),Array.isArray(v)?v[0]:v]));
  const stamp=headers['x-readycheck-time'],supplied=headers['x-readycheck-signature'];
  if(!/^\d{13}$/.test(stamp??'')||Math.abs(now()-Number(stamp))>60000||!/^[a-f0-9]{64}$/.test(supplied??'')||!timingSafeEqual(Buffer.from(supplied,'hex'),Buffer.from(signature(secret,stamp,body),'hex')))return reply(401,{error:'Invalid runner authentication.'});
  try{const {action,...input}=JSON.parse(body);if(!actions.includes(action))return reply(400,{error:'Unknown operation.'});const data=await service[action](action==='mission'?input.issueId:input);return reply(200,{ok:true,data});}catch(e){return reply(409,{ok:false,error:e.message});}
 };
}
