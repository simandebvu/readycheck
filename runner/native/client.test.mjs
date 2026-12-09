import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {createClient} from './client.mjs';import {createGateway} from '../../forge/src/execution/transport.mjs';import {fixture} from '../../forge/test/execution-fixture.mjs';
test('signed HTTP round trip preserves approval, claim and result bindings',async t=>{
 const f=await fixture(),secret='local-test-only-'.repeat(4),handler=createGateway({service:f.service,secret,now:f.now});
 const server=http.createServer(async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;const r=await handler({method:req.method,body,headers:req.headers});res.writeHead(r.statusCode,{'Content-Type':'application/json'});res.end(r.body);});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const call=createClient({url:'https://test.atlassian-dev.net/x1/local',secret,now:f.now,fetcher:(_url,options)=>fetch(`http://127.0.0.1:${server.address().port}`,options)});
 const source=await call('mission',{issueId:'100'});assert.equal(source.approval.actor,'reviewer');const job=await call('claim',{issueId:'100',deployment:f.deployment});assert.equal((await call('authorize',job)).authorized,true);assert.equal((await call('complete',f.result(job))).verdict,'PASSED');await assert.rejects(call('claim',{issueId:'100',deployment:f.deployment}),/already/);
});
test('client refuses untrusted and credential-bearing endpoints',()=>{for(const url of ['http://localhost/','https://evil.com/','https://u:p@test.atlassian-dev.net/'])assert.throws(()=>createClient({url,secret:'s'.repeat(64)}));});
