// Installation comes only from Forge's invocation context, never request payloads.
export function bindInstallation(service,{expected,actual}) {
 const allowed=()=>{try{const id=expected();return typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)&&actual()===id;}catch{return false;}};
 const bound={};
 for(const name of ['mission','claim','authorize','complete'])bound[name]=async(...args)=>{
  if(!allowed())throw Error('Runner installation is not registered.');
  return service[name](...args);
 };
 bound.status=async(...args)=>{const s=await service.status(...args);return allowed()?s:{...s,enabled:false,remaining:0,reason:'Runner installation is not registered.'};};
 return bound;
}
