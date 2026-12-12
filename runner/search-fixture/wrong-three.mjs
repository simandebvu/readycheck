// Reproduce the recorded catalogue experiment without Jira or a hosted allowance.
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createBrowserDriver} from '../agent/browser.mjs';
import {runDeterministicLoop} from '../agent/deterministic.mjs';

const fixed=await readFile(new URL('./index.html',import.meta.url),'utf8');
const faulty=fixed.replace('availableOnly=false;render();','products[1].name="Hiking Flask";products[1].icon="🧴";availableOnly=false;render();');
assert.notEqual(faulty,fixed,'The catalogue fixture changed. Review the substitution.');
const criteria=[
 'See "3 products".',
 'From "3 products", click "Available only", then see "2 products".',
 'From "2 products", click "Clear filter", then see "3 products".',
 'From "2 products", click "Clear filter", then see "Camp Mug".'
];
let html=faulty;
const server=createServer((req,res)=>{
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
 res.end(html);
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
try{
 for(const [document,n,expected] of [[faulty,3,'PASSED'],[faulty,4,'FAILED'],[fixed,4,'PASSED']]){
  html=document;
  const driver=await createBrowserDriver(chromium,{origin,replay:true});
  try{
   await driver.open(origin);
   const result=await runDeterministicLoop({mission:{criteria:criteria.slice(0,n)},browser:driver,authorize:async()=>{},save:async()=>{}});
   const build=createHash('sha256').update(html).digest('hex').slice(0,10);
   console.log(build,n+' checks',result.verdict,result.reason);
   assert.equal(result.verdict,expected);
   assert.equal(driver.frames().length,2,'The extra assertion must share the Clear filter click');
   if(expected==='FAILED'){
    assert.match(result.evidence[3],/FAILED:.*Camp Mug/);
    assert.match(JSON.stringify(result.observations),/Hiking Flask/);
    console.log(result.evidence[3]);
   }
  }finally{await driver.close();}
 }
}finally{server.close();}
