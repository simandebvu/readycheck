import test from 'node:test';import assert from 'node:assert/strict';
import {createCustomerHistory,customerJobKey} from '../src/customer/history.mjs';
import {createCustomerAdmission} from '../src/customer/admission.mjs';
const memory=()=>{const data=new Map();let reads=0;return {data,get:async k=>{reads++;return data.get(k);},create:async(k,v)=>{if(data.has(k))throw Error('Collision');data.set(k,v);},reads:()=>reads};};
const oldJob=n=>({id:'old-'+n,slot:n,jobKind:'CUSTOMER',issueId:'1',projectKey:'ONE',mission:{version:'old-'+n},approval:{revision:1},deployment:{sha:'a'.repeat(40),url:'https://test.vercel.app/'},startedAt:'2026-11-01T00:00:00Z',expiresAt:1});
async function fixture(count=100){const store=memory(),secrets=memory();let dispatches=0,limit=2;
 for(let n=1;n<=count;n++){store.data.set(customerJobKey(n),oldJob(n));store.data.set(customerJobKey(n)+':result',{verdict:'PASSED',evidence:['saved-'+n]});}
 store.data.set('hosted-setup-v1:ONE:1',{operation:'CONNECT'});
 const service=createCustomerAdmission({store,secrets,now:()=>Date.parse('2026-12-07T12:00:00Z'),enabled:()=>true,runPolicy:()=>({period:'UTC_MONTH',limit}),review:{load:async id=>({status:'APPROVED',revision:1,sourceHash:'source',canEdit:true,issue:{projectKey:'ONE',status:'QA'},current:{executionMode:'BROWSER_AGENT',at:'2026-12-07T12:00:00Z',actor:'reviewer',mission:{version:'new-'+id,questions:[]}}})},projectConfig:{get:async()=>({defaultPreviewUrl:'https://test.vercel.app/',qaStatus:'QA'})},verifyTarget:async()=>({sha:'a'.repeat(40)}),remote:async()=>{dispatches++;return {id:'job'};}});
 return {store,secrets,service,limit:v=>limit=v,dispatches:()=>dispatches,request:id=>service.request(id,{confirm:true,revision:1,version:'new-'+id,sourceHash:'source',previewUrl:'https://test.vercel.app/'},'reviewer')};}
test('job 101 and 102 use new monthly slots without touching first 100 results',async()=>{
 const f=await fixture(),before=structuredClone([...f.store.data]);
 assert.equal((await f.service.allowance()).remaining,2);await f.request('101');await f.request('102');
 await assert.rejects(f.request('103'),/No runs are left/);assert.equal(f.dispatches(),2);
 for(const [k,v] of before)assert.deepEqual(f.store.data.get(k),v);
 assert.equal((await f.service.allowance()).lifetimeReserved,102);
 const input={slot:101,token:f.secrets.data.get(customerJobKey(101)).token};assert.equal((await f.service.admit(input)).slot,101);
 const job=await f.service.admit(input);const result={jobId:job.id,missionVersion:job.mission.version,build:job.deployment.sha,mode:'BROWSER_AGENT',provenance:'SONNET',verdict:'PASSED',reason:'offline fixture',evidence:['fixture'],integrity:true};
 assert.equal((await f.service.complete({...input,result})).verdict,'PASSED');
 assert.equal((await f.service.status('101'))[0].result.verdict,'PASSED');
});
test('concurrent last monthly slot beyond 100 admits exactly one',async()=>{
 const f=await fixture(150);f.limit(1);const r=await Promise.allSettled([f.request('151'),f.request('152')]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert.equal(f.dispatches(),1);assert.equal((await f.service.allowance()).reserved,1);
});
test('history pages preserve every old result, with stable cursors as jobs append',async()=>{
 const f=await fixture(123);let p=await f.service.statusPage('1',{limit:20});const slots=p.items.map(j=>j.slot);assert.equal(p.items[0].result.evidence[0],'saved-123');await f.request('1');
 while(p.nextCursor!==null){p=await f.service.statusPage('1',{before:p.nextCursor,limit:20});slots.push(...p.items.map(j=>j.slot));}
 assert.deepEqual(slots,Array.from({length:123},(_,i)=>123-i));assert.equal(new Set(slots).size,123);
 assert.equal((await f.service.statusPage('1')).items[0].slot,124);
});
test('history pagination never exposes another issue or accepts malformed cursors',async()=>{
 const f=await fixture(121);f.store.data.get(customerJobKey(121)).issueId='2';
 const p=await f.service.statusPage('2');assert.deepEqual(p.items.map(x=>x.slot),[121]);assert.equal(p.nextCursor,null);
 for(const before of [0,-1,'20',1.5,Number.MAX_SAFE_INTEGER+1])await assert.rejects(f.service.statusPage('1',{before}),/cursor/);
 await assert.rejects(f.service.statusPage('1',{limit:100}),/page/);
});
test('tail discovery and a page have bounded reads beyond 10,000 records',async()=>{
 const store=memory();for(let n=1;n<=10001;n++)store.data.set(customerJobKey(n),oldJob(n));
 const page=await createCustomerHistory(store).page({limit:20});assert.equal(page.items[0].slot,10001);assert.equal(page.nextCursor,9982);assert.ok(store.reads()<60);
});
test('holes inside the append-only ledger deny accounting rather than undercount',async()=>{
 const f=await fixture(120);f.store.data.delete(customerJobKey(77));await assert.rejects(f.service.allowance(),/incomplete/);await assert.rejects(f.request('121'),/incomplete/);assert.equal(f.dispatches(),0);
});
test('monthly limit remains an independent cap even when history is large',async()=>{
 const f=await fixture(1000);for(let n=999;n<=1000;n++)f.store.data.get(customerJobKey(n)).startedAt='2026-12-01T00:00:00Z';assert.equal((await f.service.allowance()).remaining,0);await assert.rejects(f.request('1001'),/No runs are left/);
});

test('older evidence loads on demand with ticket isolation and without changing allowance',async()=>{
 const f=await fixture(3),shot={mime:'image/jpeg',data:'QUJD'};
 const frame={mime:'image/jpeg',data:'QUJD',action:'click',label:'Resolve',viewport:{width:1280,height:800}};
 f.store.data.set(customerJobKey(1)+':shot',shot);f.store.data.set(customerJobKey(1)+':frame:0',frame);
 const before=await f.service.allowance(),page=await f.service.statusPage('1');
 assert.equal(page.items.find(j=>j.slot===1).screenshot,null);
 const older=await f.service.evidence('1',1);assert.deepEqual(older.screenshot,shot);assert.deepEqual(older.frames,[frame]);assert.equal(older.evidenceLoaded,true);
 await assert.rejects(f.service.evidence('2',1),/belong/);
 for(const slot of [0,-1,'1',1.5])await assert.rejects(f.service.evidence('1',slot),/Invalid/);
 assert.deepEqual(await f.service.allowance(),before);assert.equal(f.dispatches(),0);
});
test('new reservations record requester and charged allowance independently of approver',async()=>{
 const f=await fixture(0);await f.request('1');const job=f.store.data.get(customerJobKey(1));
 assert.equal(job.requestedBy,'reviewer');assert.equal(job.allowanceCost,1);assert.equal(job.previousRun,undefined);
});
