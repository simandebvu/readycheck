import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
// Local-only synthetic support desk. Never deploy this demonstration authentication.
export async function startDemo({port=0,broken=false}={}){
 const sessions=new Set();let repaired=!broken;
 const page=body=>`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ReadyCheck support desk rehearsal</title><style>body{font:17px system-ui;max-width:760px;margin:60px auto;padding:24px}input,button{font:inherit;padding:10px;margin:8px}label{display:block}section{padding:20px;border:1px solid #ccd;border-radius:12px}</style><body><h1>Support desk · synthetic rehearsal</h1>${body}</body></html>`;
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const send=(status,type,body)=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);};
  if(url.pathname==='/login'&&req.method==='POST'){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>10000){send(413,'text/plain','Too large');return;}}
   const form=new URLSearchParams(body);
   if(form.get('username')!=='reviewer'||form.get('password')!=='demo-only'){send(403,'text/html',page('Use the synthetic account shown on the login page.'));return;}
   const session=randomBytes(24).toString('hex');sessions.add(session);res.writeHead(303,{'Set-Cookie':`desk_session=${session}; HttpOnly; SameSite=Strict; Path=/`,'Location':'/desk'});res.end();return;
  }
  if(url.pathname==='/login'){send(200,'text/html',page('<p>Demo only: reviewer / demo-only. No real customer data.</p><form method="post" action="/login"><label>Username<input name="username" autocomplete="username"></label><label>Password<input type="password" name="password" autocomplete="current-password"></label><button>Sign in</button></form>'));return;}
  const token=String(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('desk_session='))?.slice(13);
  if(!sessions.has(token)){res.writeHead(303,{Location:'/login'});res.end();return;}
  if(url.pathname==='/desk.js'){
   send(200,'application/javascript',`const detail=document.querySelector('#detail');document.querySelector('#open').onclick=async()=>{detail.textContent='Loading request…';const r=await fetch('/api/request');const item=await r.json();detail.innerHTML='<h2>'+item.title+'</h2><p>Priority: Normal</p><label>Resolution note<input id="note" aria-label="Resolution note"></label><p id="draft">No note yet</p><button id="resolve">Resolve request</button><p id="status">Status: Open</p>';document.querySelector('#note').oninput=e=>document.querySelector('#draft').textContent='Draft: '+e.target.value;document.querySelector('#resolve').onclick=async()=>{const result=await fetch('/api/resolve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({note:document.querySelector('#note').value})});const data=await result.json();document.querySelector('#status').textContent='Status: '+data.status;};};`);return;
  }
  if(url.pathname==='/api/request'){setTimeout(()=>send(200,'application/json',JSON.stringify({title:'Request RC-42'})),100);return;}
  if(url.pathname==='/api/resolve'&&req.method==='POST'){for await(const _ of req){}send(200,'application/json',JSON.stringify({status:repaired?'Resolved':'Open'}));return;}
  if(url.pathname==='/desk'){send(200,'text/html',page('<p>Signed in as demo reviewer</p><section><h2>1 open request</h2><button id="open">Open RC-42</button><div id="detail"></div></section><script src="/desk.js"></script>'));return;}
  send(404,'text/plain','Not found');
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
 return {url:`http://127.0.0.1:${server.address().port}`,repair:()=>{repaired=true;},expireSessions:()=>sessions.clear(),close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const app=await startDemo({port:Number(process.env.PORT)||8773,broken:process.env.DEMO_BROKEN==='1'});console.log(`Synthetic support desk: ${app.url}/login`);}
