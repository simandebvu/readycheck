import http from 'node:http';
import {createHash} from 'node:crypto';
const port=4188;
let mode='faulty', queue=[], sessions=new Map();
const page=(title,body)=>`<!doctype html><html lang="en"><meta charset="utf-8"><title>${title} · Ledger demo</title><style>body{font:18px system-ui;max-width:820px;margin:60px auto;color:#172b4d}a,button{color:#0052cc}button{font:inherit;padding:12px;cursor:pointer}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:14px;border-bottom:1px solid #ccc}.note{color:#626f86}nav{margin-bottom:32px}</style><nav>Ledger · Synthetic test workspace</nav>${body}</html>`;
const build=()=>createHash('sha256').update('readycheck-invoice-v1-'+mode).digest('hex');
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 res.setHeader('Cache-Control','no-store');
 if(req.method==='POST'&&url.pathname==='/__test/reset'){
  if(req.headers['x-readycheck-reset']!=='local-synthetic-only'){res.writeHead(403);res.end();return;}
  let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>2048){res.writeHead(413);res.end();return;}}
  let input;try{input=JSON.parse(raw||'{}');}catch{res.writeHead(400);res.end();return;}
  if(!['faulty','fixed'].includes(input.build)){res.writeHead(400);res.end();return;}
  if(!Number.isInteger(input.count)||input.count<1||input.count>20){res.writeHead(400);res.end();return;}
  mode=input.build;sessions=new Map();queue=Array.from({length:input.count},(_,i)=>'run-'+String(i+1).padStart(2,'0'));res.setHeader('Content-Type','application/json');res.end(JSON.stringify({reset:true,fixtureVersion:'invoice-v1',invoiceCount:0,buildHash:build()}));return;
 }
 if(req.method==='GET'&&url.pathname==='/__test/state'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({sessions:[...sessions].map(([id,created])=>({id,invoiceCount:created?1:0})),remainingSeeds:queue.length,buildHash:build()}));return;}
 let sid=url.pathname==='/'?queue.shift():url.pathname.split('/')[2];
 if(!sid||!/^run-\d{2}$/.test(sid)){res.writeHead(409);res.end('No reset test session available');return;}
 if(url.pathname==='/')sessions.set(sid,false);
 if(!sessions.has(sid)){res.writeHead(404);res.end();return;}
 let created=sessions.get(sid);
 const prefix='/sessions/'+sid,path=url.pathname==='/'?'/':url.pathname.slice(prefix.length);
 res.setHeader('Content-Type','text/html; charset=utf-8');
 if(path==='/'&&req.method==='GET'){res.end(page('Invoices',`<h1>Invoices</h1><p>Create an invoice for the seeded customer, Acme Studio.</p>${created?'<p><a href="'+prefix+'/invoices/INV-1042">INV-1042 · Acme Studio · R1,150.00</a></p>':'<p>No invoices yet.</p><form method="post" action="'+prefix+'/invoices"><p>Design services: R1,000.00 before VAT. VAT rate: 15%.</p><button type="submit">Create invoice for Acme Studio</button></form>'}`));return;}
 if(path==='/invoices'&&req.method==='POST'){if(created){res.writeHead(409);res.end(page('Conflict','<h1>Invoice already exists</h1>'));return;}sessions.set(sid,true);res.writeHead(303,{Location:prefix+'/invoices/INV-1042'});res.end();return;}
 if(req.method==='GET'&&path.startsWith('/invoices/INV-1042')){
  if(!created){res.writeHead(404);res.end(page('Missing invoice','<h1>Invoice not found</h1>'));return;}
  const exported=path.endsWith('/export'),total=exported&&mode==='faulty'?'1,000.00':'1,150.00';
  res.end(page(exported?'Exported invoice':'Invoice INV-1042',`<h1>${exported?'Exported invoice':'Invoice'} INV-1042</h1><p>Customer: Acme Studio</p><table><thead><tr><th>Item</th><th>Amount</th></tr></thead><tbody><tr><td>Design services</td><td>R1,000.00</td></tr><tr><td>Subtotal</td><td>R1,000.00</td></tr><tr><td>VAT (15%)</td><td>R150.00</td></tr><tr><th>Total due</th><td>R${total}</td></tr></tbody></table>${exported?'<p class="note">Standalone HTML invoice export · synthetic data</p><a href="'+prefix+'/invoices/INV-1042">Back to invoice</a>':'<p><a href="'+prefix+'/invoices/INV-1042/export">Export invoice</a></p>'}`));return;
 }
 res.writeHead(404);res.end(page('Not found','<h1>Not found</h1>'));
});
server.listen(port,'127.0.0.1',()=>console.log(`Synthetic invoice fixture: http://127.0.0.1:${port}`));
