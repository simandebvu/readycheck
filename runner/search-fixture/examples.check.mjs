import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {EXAMPLE_CHECKS} from '../../forge/src/review/check-shapes.mjs';
import {createBrowserDriver} from '../agent/browser.mjs';
import {runDeterministicLoop} from '../agent/deterministic.mjs';
import {checkCatalogue} from '../hosted/check.mjs';

test('the shop supports the Jira examples and scripted browser profile',async t=>{
  const html=await readFile(new URL('./index.html',import.meta.url));
  assert.ok(html.length<500000);
  const server=createServer((req,res)=>{
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(html);
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const driver=await createBrowserDriver(chromium,{origin,replay:true});
  try{
    await driver.open(origin);
    const result=await runDeterministicLoop({mission:{criteria:EXAMPLE_CHECKS},browser:driver,authorize:async()=>{},save:async()=>{}});
    assert.equal(result.verdict,'PASSED',JSON.stringify(result.evidence));
    assert.equal(driver.frames().length,1);
  }finally{await driver.close();}
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto(origin);
    const result=await checkCatalogue(page,{criteria:[
      'Show all three products',
      'Selecting Available only shows the two available products',
      'Clearing the filter restores all three products',
      'Show the visible product count beside the filter'
    ]});
    assert.equal(result.verdict,'PASSED',JSON.stringify(result.evidence));
  }finally{await browser.close();}
});
