import {readFileSync} from 'node:fs';
import http from 'node:http';
import {randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
// Local-only synthetic support desk. Never deploy this demonstration authentication.
export async function startDemo({port=0,broken=false}={}){
 const sessions=new Set();let repaired=!broken;
 const asset=name=>readFileSync(new URL(name,import.meta.url));
 const css=asset('desk.css'), script=asset('desk.js'), team=asset('team.webp');
 const page=body=>`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relay · Support operations</title><link rel="icon" href="data:,"><style>${css}</style><body>${body}</body></html>`;
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const send=(status,type,body)=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);};
  if(url.pathname==='/login'&&req.method==='POST'){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>10000){send(413,'text/plain','Too large');return;}}
   const form=new URLSearchParams(body);
   if(form.get('username')!=='reviewer'||form.get('password')!=='demo-only'){send(403,'text/html',page('Use the synthetic account shown on the login page.'));return;}
   const session=randomBytes(24).toString('hex');sessions.add(session);res.writeHead(303,{'Set-Cookie':`desk_session=${session}; HttpOnly; SameSite=Strict; Path=/`,'Location':'/desk'});res.end();return;
  }
  if(url.pathname==='/login'){send(200,'text/html',page('<main class="login"><h1>◩ Relay</h1><h2>Support operations</h2><p>Demo only: reviewer / demo-only. No real customer data.</p><form method="post" action="/login"><label>Username<input name="username" autocomplete="username"></label><label>Password<input type="password" name="password" autocomplete="current-password"></label><button>Sign in</button></form></main>'));return;}
  const token=String(req.headers.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith('desk_session='))?.slice(13);
  if(!sessions.has(token)){res.writeHead(303,{Location:'/login'});res.end();return;}
  if(url.pathname==='/desk.js'){send(200,'application/javascript',script);return;}
  if(url.pathname==='/team.webp'){send(200,'image/webp',team);return;}
  if(url.pathname==='/api/request'){setTimeout(()=>send(200,'application/json',JSON.stringify({title:'Request RC-42'})),100);return;}
  if(url.pathname==='/api/resolve'&&req.method==='POST'){for await(const _ of req){}send(200,'application/json',JSON.stringify({status:repaired?'Resolved':'Open'}));return;}
  if(url.pathname==='/desk'){send(200,'text/html',page(`
    <div class="shell">
      <nav><h1><i></i> Relay</h1><div id="folders"></div><small>Synthetic workspace</small></nav>
      <header>Support Operations<input type="search" id="search" placeholder="Search Relay" aria-label="Search Relay"><div class="avatar" style="background-position:50% 0"></div><span>Marcus Reed<small>Signed in as demo reviewer</small></span></header>
      <aside><h2>Team inbox</h2><div class="toolbar"><span id="assigned"></span><select id="sort" aria-label="Sort requests"><option>Newest</option><option>Oldest</option></select></div><div id="queue"></div></aside>
      <main id="detail"></main><section id="customer"></section>
    </div><script src="/desk.js"></script>`));return;}
  send(404,'text/plain','Not found');
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
 return {url:`http://127.0.0.1:${server.address().port}`,repair:()=>{repaired=true;},expireSessions:()=>sessions.clear(),close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const app=await startDemo({port:Number(process.env.PORT)||8773,broken:process.env.DEMO_BROKEN==='1'});console.log(`Synthetic support desk: ${app.url}/login`);}
