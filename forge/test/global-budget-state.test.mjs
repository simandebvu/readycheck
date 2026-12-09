import test from 'node:test';import assert from 'node:assert/strict';
import {createGlobalBudget} from '../src/execution/global-budget.mjs';
const setup=(over={},time=1000)=>{const data=new Map(),policy={enabled:true,maxRuns:2,maxRequests:4,siteIds:['site-a'],...over};
 const store={get:async k=>structuredClone(data.get(k)),create:async(k,v)=>{if(data.has(k))throw Error('collision');data.set(k,structuredClone(v));}};
 return {policy,budget:createGlobalBudget({store,configuration:()=>policy,now:()=>time})};};
const job=(n,site='site-a')=>({siteId:site,jobId:String(n).repeat(64).slice(0,64).replace(/[^a-f0-9]/g,'a'),missionVersion:'b'.repeat(64),approvalRevision:1,build:'c'.repeat(40)});
test('status reports OK with the existing fields unchanged',async()=>{
 const {budget}=setup({expiresAt:5000});
 assert.deepEqual(await budget.status(),{enabled:true,reserved:0,remaining:2,maxRequestsPerRun:4,state:'OK',expiresAt:5000});
 assert.equal((await budget.status({siteId:'site-a'})).state,'OK');
});
test('status reports DISABLED, EXPIRED, FULL and SITE_NOT_ALLOWED',async()=>{
 let f=setup({enabled:false});assert.deepEqual(await f.budget.status({siteId:'site-a'}),{enabled:false,reserved:0,remaining:0,maxRequestsPerRun:4,state:'DISABLED',expiresAt:null});
 f=setup({expiresAt:1000});assert.deepEqual(await f.budget.status(),{enabled:false,reserved:0,remaining:0,maxRequestsPerRun:4,state:'EXPIRED',expiresAt:1000});
 f=setup({maxRuns:1});await f.budget.claim(job('a'));
 assert.deepEqual(await f.budget.status({siteId:'site-a'}),{enabled:true,reserved:1,remaining:0,maxRequestsPerRun:4,state:'FULL',expiresAt:null});
 f=setup();assert.equal((await f.budget.status({siteId:'other'})).state,'SITE_NOT_ALLOWED');
 assert.equal((await f.budget.status()).state,'OK','no site given: no site check');
});
test('claim still throws the two distinct messages',async()=>{
 await assert.rejects(setup({enabled:false}).budget.claim(job('a')),/execution disabled/);
 await assert.rejects(setup({expiresAt:1000}).budget.claim(job('a')),/window expired/);
});
test('status never writes a reservation',async()=>{const f=setup();await f.budget.status({siteId:'site-a'});assert.equal((await f.budget.status()).reserved,0);});
