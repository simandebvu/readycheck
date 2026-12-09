import {test} from 'node:test';import assert from 'node:assert/strict';import {hourlyClient} from './hourly-client.mjs';
test('Jira budget waits before sending and renews after an hour',async()=>{
 let now=1000,sent=0;const c=hourlyClient(()=>({requests:0,async request(){this.requests++;sent++;return 'ok';}}),{now:()=>now});
 for(let i=0;i<120;i++)await c.request('/read');
 await assert.rejects(c.request('/write','POST'),e=>e.retryAt===3602000);assert.equal(sent,120);
 now+=3600000;assert.equal(await c.request('/read'),'ok');assert.equal(sent,121);
});
test('uncertain mutations are never retried by the hourly wrapper',async()=>{
 let sent=0;const c=hourlyClient(()=>({requests:0,async request(){sent++;throw Error('network');}}));
 await assert.rejects(c.request('/write','POST'),/network/);assert.equal(sent,1);
});
