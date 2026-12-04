// Transport-only diagnostic: no HTTP request, API key, prompt or inference.
import tls from 'node:tls';
import {transportDiagnostic} from './transport-diagnostics.mjs';
if(process.argv.includes('--probe-tls')) {
 const started=Date.now();const host='generativelanguage.googleapis.com';
 const result=await new Promise(resolve=>{
  let settled=false;const socket=tls.connect({host,port:443,servername:host,rejectUnauthorized:true});
  const finish=result=>{if(settled)return;settled=true;clearTimeout(timer);socket.destroy();resolve({...result,elapsedMs:Date.now()-started,httpRequests:0,modelRequests:0});};
  const timer=setTimeout(()=>finish({status:'TRANSPORT_TIMEOUT',category:'CONNECT_OR_TLS_TIMEOUT'}),10000);
  socket.once('secureConnect',()=>finish({status:'TLS_CONNECTED',certificateVerified:socket.authorized,tlsVersion:socket.getProtocol()}));
  socket.once('error',e=>finish({status:'TRANSPORT_FAILED',category:transportDiagnostic(e).category}));
 });
 console.log(JSON.stringify(result));
}else console.log('TLS probe disabled; pass --probe-tls for a transport-only check.');
