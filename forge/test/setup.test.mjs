import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=(await readFile(new URL('../src/legacy-panel.js',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'').replace(/start\(\);\s*$/,'');
async function load(responses){
 const app={innerHTML:''},elements={},calls=[],links=[];
 const context=vm.createContext({document:{getElementById:id=>id==='app'?app:(elements[id]??={})},PROPERTY:'mission',router:{open:url=>links.push(url)},requestJira:async(path,options)=>{calls.push({path,options});const status=responses.shift();return {ok:status===200,status,json:async()=>({value:null})};}});
 vm.runInContext(source,context);await vm.runInContext("issueKey='KAN-1'; load()",context);
 assert.ok(calls.every(c=>!c.options.method),'opening the panel never writes or approves');
 return {app,elements,calls,links};
}
test('missing mission on accessible issue gives setup guide with no approval control',async()=>{
 const r=await load([404,200]);assert.match(r.app.innerHTML,/ReadyCheck is installed/);assert.doesNotMatch(r.app.innerHTML,/Jira returned 404|id="approve"/);assert.equal(r.calls.length,2);r.elements['setup-guide'].onclick();assert.equal(r.links[0],'https://github.com/simandebvu/readycheck/blob/main/INSTALL.md');
});
test('empty snapshot also shows setup',async()=>{assert.match((await load([200])).app.innerHTML,/Setup needed/);});
for(const [name,responses,message] of [['inaccessible issue',[404,404],/could not be found/],['consent denied',[403],/Check app consent/],['service failure',[500],/could not be reached/]])test(name,async()=>{const r=await load(responses);assert.match(r.app.innerHTML,message);assert.doesNotMatch(r.app.innerHTML,/ReadyCheck is installed|id="approve"/);assert.ok(r.elements.refresh.onclick);});
