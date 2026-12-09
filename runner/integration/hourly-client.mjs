export function hourlyClient(create,{now=Date.now}={}){
 let delegate=create(),start=now();
 return {async request(...args){
  if(now()-start>=3600000){delegate=create();start=now();}
  if(delegate.requests>=120)throw Object.assign(Error('Jira local hourly request budget reached'),{retryAt:start+3601000});
  return delegate.request(...args);
 }};
}
