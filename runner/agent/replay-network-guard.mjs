// Test-only preload. Production/provider traffic is forbidden during a replay.
const originalFetch=globalThis.fetch;
globalThis.fetch=(input,options)=>{
 const url=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Recorded-response tests forbid external HTTP requests.');
 return originalFetch(input,options);
};
