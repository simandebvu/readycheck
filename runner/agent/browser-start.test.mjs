import test from 'node:test';import assert from 'node:assert/strict';import {createBrowserDriver} from './browser.mjs';
test('a browser that never opens a page fails within the start limit and is closed',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});let closed=0;
 const chromium={launch:async o=>{assert.equal(o.timeout,30000);return {newContext:async()=>({route:async()=>{},routeWebSocket:async()=>{},on(){},newPage:()=>new Promise(()=>{})}),close:async()=>{closed++;}};}};
 const p=createBrowserDriver(chromium,{origin:'https://a.vercel.app',url:'https://a.vercel.app/'});const failed=assert.rejects(p,/did not start in time/);
 for(let i=0;i<20;i++)await new Promise(r=>setImmediate(r));t.mock.timers.tick(30000);await failed;assert.equal(closed,1);
});
