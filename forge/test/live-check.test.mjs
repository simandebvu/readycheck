import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePreviewUrl,validateProjectConfig,createProjectConfigService,extractPreviewContext} from '../src/review/project-config.mjs';
import {parseHtml,evaluateCriterion,createInstantCheckService,formatEvidenceComment} from '../src/review/live-check.mjs';
import {createReviewService} from '../src/review/service.mjs';

function makeStore(){
 const data=new Map();
 return {
  data,
  get:async k=>structuredClone(data.get(k)),
  set:async(k,v)=>{data.set(k,structuredClone(v));},
  create:async(k,v)=>{if(data.has(k))throw Error('exists');data.set(k,structuredClone(v));}
 };
}

test('validatePreviewUrl accepts supported preview hosts and rejects unsafe URLs',()=>{
 assert.equal(validatePreviewUrl('https://readycheck-two.vercel.app/'),'https://readycheck-two.vercel.app/');
 for(const bad of ['https://demo.netlify.app/','https://demo.pages.dev/','https://org.github.io/site','http://readycheck-two.vercel.app/','https://127.0.0.1/','https://evil.example.com/','https://user:pass@app.vercel.app/','https://app.vercel.app:8443/','https://vercel.app/']){
  assert.throws(()=>validatePreviewUrl(bad));
 }
});

test('project config persists per-project settings in Forge store',async()=>{
 const store=makeStore();
 const cfg=createProjectConfigService({store,canAdminister:async()=>true,clock:()=> '2026-12-05T10:00:00.000Z'});
 const initial=await cfg.get('PROJ');
 assert.equal(initial.projectKey,'PROJ');
 assert.equal(initial.qaStatus,'Ready for QA');
 const saved=await cfg.save('proj',{repository:'acme/web',vercelProject:'acme-web',vercelTeam:'acme',qaStatus:'In QA',defaultPreviewUrl:'https://acme-web.vercel.app/'},'acct-1');
 assert.equal(saved.projectKey,'PROJ');
 assert.equal(saved.repository,'acme/web');
 assert.equal((await cfg.get('PROJ')).defaultPreviewUrl,'https://acme-web.vercel.app/');
 assert.throws(()=>validateProjectConfig({repository:'invalid repo'}));
});

test('extractPreviewContext finds Confluence specs, GitHub PRs, and preview URLs',()=>{
 const ctx=extractPreviewContext(
  {title:'Checkout filter',description:'See preview https://shop-pr-42.vercel.app/ and PR https://github.com/acme/shop/pull/42.'},
  [{object:{url:'https://acme.atlassian.net/wiki/spaces/ENG/pages/123',title:'Filter PRD'}}]
 );
 assert.equal(ctx.previews.length,1);
 assert.equal(ctx.previews[0].url,'https://shop-pr-42.vercel.app/');
 assert.equal(ctx.pullRequests.length,1);
 assert.equal(ctx.specs.length,1);
 assert.equal(ctx.specs[0].label,'Filter PRD');
});

test('parseHtml and evaluateCriterion verify text, titles, controls, negative checks, and interactive honesty',()=>{
 const html='<!doctype html><html><head><title>Field Supply · Catalogue</title><script>var secret="Internal Server Error";</script></head><body><h1>Pack for your next adventure.</h1><button>Available only</button><a href="/about">Learn more</a></body></html>';
 const page=parseHtml(html);
 assert.equal(page.title,'Field Supply · Catalogue');
 assert.equal(evaluateCriterion('HTTP 200',page,200).status,'PASSED');
 assert.equal(evaluateCriterion('Title contains "Field Supply"',page,200).status,'PASSED');
 assert.equal(evaluateCriterion('See "Pack for your next adventure."',page,200).status,'NEEDS_BROWSER');
 assert.equal(evaluateCriterion('Must not see "Internal Server Error"',page,200).status,'NEEDS_BROWSER');
 assert.equal(evaluateCriterion('Has button "Available only"',page,200).status,'NEEDS_BROWSER');
 assert.equal(evaluateCriterion('See "Missing Promo Banner"',page,200).status,'NEEDS_BROWSER');
 const interactive=evaluateCriterion('From "3 products", click "Available only", then see "2 products"',page,200);
 assert.equal(interactive.status,'NEEDS_BROWSER');
 const missingControl=evaluateCriterion('From "3 products", click "Nonexistent Button", then see "2 products"',page,200);
 assert.equal(missingControl.status,'NEEDS_BROWSER');
});

test('instant check requires approved mission, persists live results, and detects failures and redirects',async()=>{
 const store=makeStore();
 let issue={id:'200',key:'PROJ-9',projectKey:'PROJ',title:'Catalogue',description:'Show catalogue',status:'In QA'};
 const nowMs=Date.parse('2026-12-05T10:00:00.000Z');
 const review=createReviewService({store,readIssue:async()=>({...issue}),canEdit:async()=>true,clock:()=>new Date(nowMs).toISOString()});
 const html='<!doctype html><html><head><title>Field Supply</title></head><body><h1>Pack for your next adventure.</h1><button>Available only</button></body></html>';
 let nextStatus=200,nextHtml=html;
 const instant=createInstantCheckService({
  store,review,executionAllowed:()=>true,now:()=>nowMs+5000,clock:()=>'2026-12-05T10:00:05.000Z',
  fetcher:async()=>({status:nextStatus,ok:nextStatus>=200&&nextStatus<300,text:async()=>nextHtml})
 });
 const s0=await review.load('200');
 await review.save('200',{revision:s0.revision,sourceHash:s0.sourceHash,draft:{criteria:['HTTP 200','Title contains "Field Supply"'],assumptions:[],questions:[]}},'user-1');
 // Unapproved mission must fail closed
 await assert.rejects(instant.run('200',{previewUrl:'https://readycheck-two.vercel.app/'},'user-1'),/Approve the current version of the checks/);
 // Approve and run passing check
 const s1=await review.load('200');
 await review.approve('200',{revision:s1.revision,sourceHash:s1.sourceHash,version:s1.current.mission.version,confirm:true},'user-1');
 const passRun=await instant.run('200',{previewUrl:'https://readycheck-two.vercel.app/'},'user-1');
 assert.equal(passRun.verdict,'PASSED');
 assert.equal(passRun.httpStatus,200);
 assert.equal(passRun.criteriaResults.every(c=>c.status==='PASSED'),true);
 // Format comment cleanly
 const adf=formatEvidenceComment(passRun);
 assert.equal(adf.type,'doc');
 assert.match(adf.content[0].content[0].text,/\[PASSED\]/);
 // Redirected/protected preview blocks safely
 nextStatus=302;
 const blockedRun=await instant.run('200',{previewUrl:'https://readycheck-two.vercel.app/'},'user-1');
 assert.equal(blockedRun.verdict,'BLOCKED');
 // Ticket edit makes mission stale and blocks new runs
 issue={...issue,description:'Changed requirements after approval'};
 await assert.rejects(instant.run('200',{previewUrl:'https://readycheck-two.vercel.app/'},'user-1'),/Approve the current version of the checks/);
 assert.equal((await instant.list('200')).length,2);
});


test('HTML never proves hidden content, actions, absence, or keyword similarity',()=>{
 const page=parseHtml('<title>Demo</title><p hidden>Payment successful</p><button style="display:none">Pay</button>');
 for(const criterion of ['See "Payment successful"','Click "Pay"','Must not see "Error"','Has button "Pay"','Payment successful Pay','From "Ready", click "Pay", then see "Payment successful"','Title contains "Demo" and click "Pay"','Page loads without errors']){
  assert.equal(evaluateCriterion(criterion,page,200).status,'NEEDS_BROWSER',criterion);
 }
 assert.equal(evaluateCriterion('HTTP 200',page,500).status,'FAILED');
 assert.equal(evaluateCriterion('Title contains "Wrong"',page,200).status,'FAILED');
});

test('disabled instant execution refuses panel and MCP before any fetch or mutation',async()=>{
 let effects=0;
 const service=createInstantCheckService({
  store:{get:async()=>{effects++;},create:async()=>{effects++;}},
  review:{load:async()=>{effects++;}},fetcher:async()=>{effects++;}
 });
 for(const origin of ['JIRA_PANEL','ATLASSIAN_MCP']){
  await assert.rejects(service.run('200',{previewUrl:'https://app.vercel.app/',origin,executionAllowed:true},'user'),/quick page check is paused/);
 }
 assert.equal(effects,0);
});


test('legacy false passes are preserved but not presented as verified evidence',async()=>{
 const store=makeStore();
 const record={verdict:'PASSED',criteriaResults:[{criterion:'Click "Pay"',status:'PASSED'}]};
 await store.create('instant-check-v1:1:1',record);
 const service=createInstantCheckService({store,review:{}});
 assert.equal((await service.list('1'))[0].verdict,'PARTIAL');
 assert.equal((await service.list('1'))[0].criteriaResults[0].status,'NEEDS_BROWSER');
 assert.deepEqual(await store.get('instant-check-v1:1:1'),record);
});
