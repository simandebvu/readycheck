import {spawn} from 'node:child_process';
export function createSshTransport({env=process.env,spawnProcess=spawn}={}){
 const command=env.READYCHECK_VPS_COMMAND??'readycheck-sonnet';
 if(!['readycheck-sonnet','readycheck-sonnet-customer'].includes(command))throw Error('Unrecognized private gateway command');
 const {READYCHECK_VPS_HOST:host,READYCHECK_VPS_KEY_FILE:key,READYCHECK_VPS_KNOWN_HOSTS_FILE:known}=env;
 if(!/^[a-zA-Z0-9][a-zA-Z0-9.-]+$/.test(host??'')||!key||!known)throw Error('Private pinned VPS SSH connection required.');
 return request=>new Promise((resolve,reject)=>{
  const child=spawnProcess('ssh',['-F','/dev/null','-o','BatchMode=yes','-o','IdentitiesOnly=yes','-o','StrictHostKeyChecking=yes','-o',`UserKnownHostsFile=${known}`,'-o','ConnectTimeout=10','-i',key,`root@${host}`,command],{stdio:['pipe','pipe','pipe']});
  let text='',settled=false;const done=(err,value)=>{if(settled)return;settled=true;clearTimeout(timer);err?reject(err):resolve(value);};
  const timer=setTimeout(()=>{child.kill();done(Error('VPS request deadline; no retry.'));},90000);
  child.stdout.on('data',b=>{text+=b;if(Buffer.byteLength(text)>64000){child.kill();done(Error('VPS response too large.'));}});
  child.stderr.on('data',()=>{}); // Never expose SSH/provider credential diagnostics.
  child.on('error',()=>done(Error('Private VPS transport unavailable.')));
  child.on('close',code=>{if(code!==0)return done(Error('Private VPS transport failed; no retry.'));try{done(null,JSON.parse(text));}catch{done(Error('VPS returned invalid JSON.'));}});
  child.stdin.on('error',()=>done(Error('VPS input transport failed.')));child.stdin.end(JSON.stringify(request));
 });
}
