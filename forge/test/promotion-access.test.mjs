import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProjectConfigService} from '../src/review/project-config.mjs';

for(const [name,permission] of [
 ['default deny',undefined],['denied',async()=>false],['missing result',async()=>undefined],
 ['non-boolean result',async()=> 'true'],['lookup fails',async()=>{throw Error('lookup failed');}]
])test(`project settings fail closed: ${name}`,async()=>{
 const previous={repository:'safe/repo'};
 let writes=0;
 const service=createProjectConfigService({store:{get:async()=>previous,set:async()=>{writes++;}},canAdminister:permission});
 await assert.rejects(service.save('APP',{repository:'other/repo'},'viewer'));
 assert.equal(writes,0);
 assert.deepEqual(await service.get('APP'),previous);
});
test('permission is checked for the target project on every save, including revoked access',async()=>{
 let allowed=true;const calls=[];const values=new Map();
 const service=createProjectConfigService({store:{get:async k=>values.get(k),set:async(k,v)=>values.set(k,v)},canAdminister:async(k,actor)=>{calls.push([k,actor]);return allowed;}});
 await service.save('app',{repository:'safe/repo'},'admin');
 allowed=false;
 await assert.rejects(service.save('app',{repository:'other/repo'},'admin'),/Administer Projects/);
 assert.equal((await service.get('APP')).repository,'safe/repo');
 assert.deepEqual(calls,[['APP','admin'],['APP','admin']]);
 await assert.rejects(service.save('APP',{},''),/Sign in/);
});
test('judge manifest exposes three GET actions plus one suggestion-only CREATE action, with existing egress/scopes only',async()=>{
 const manifest=await readFile(new URL('../manifest.yml',import.meta.url),'utf8');
 const names=[...manifest.split('  rovo:mcp:')[1].split('  action:')[0].matchAll(/- (rc-mcp-[a-z-]+)/g)].map(m=>m[1]);
 assert.deepEqual(names,['rc-mcp-context','rc-mcp-explain','rc-mcp-project-readiness','rc-mcp-suggest-checks']);
 const actions=manifest.split('  action:')[1].split('  webtrigger:')[0];
 assert.equal((actions.match(/actionVerb: GET/g)||[]).length,3);
 // The only write-like action stores a suggestion for a person; it can never approve or run.
 assert.equal((actions.match(/actionVerb: /g)||[]).length,4);
 assert.equal((actions.match(/actionVerb: CREATE/g)||[]).length,1);
 assert.match(actions.split('- key: rc-mcp-suggest-checks')[1],/^\s+name: Suggest ReadyCheck checks\n\s+function: mcp-suggest-checks\n\s+actionVerb: CREATE\n\s+description: [^\n]*cannot approve or start a run/);
 assert.doesNotMatch(actions,/UPDATE|DELETE/);
 assert.doesNotMatch(manifest,/save-draft|verify-preview|netlify|pages\.dev|github\.io/);
 assert.deepEqual([...manifest.matchAll(/^    - (\S+:\S+)$/gm)].map(m=>m[1]),['read:jira-work','write:jira-work','storage:app','report:personal-data']);
 const backend=await readFile(new URL('../src/mcp/backend.js',import.meta.url),'utf8');
 assert.doesNotMatch(backend,/export const (saveDraft|verifyPreview|save|approve|run|execute)\b/);
 assert.doesNotMatch(await readFile(new URL('../src/mcp/service.mjs',import.meta.url),'utf8'),/review\.(save|approve)\b|instantChecks\.run|\.claim\(|\.request\(/);
});

test('settings submit captures typed values before the busy render resets inputs',async()=>{
 const source=await readFile(new URL('../src/dashboard/app.js',import.meta.url),'utf8');
 const body=source.split('if(saveBtn)saveBtn.onclick=async()=>{')[1].split('\n };')[0];
 const fields={'cfg-preview':{value:''},'cfg-repo':{value:'invalid repository'},'cfg-vproj':{value:''},'cfg-vteam':{value:''},'cfg-qa':{value:'Pending'}};
 const board={config:{repository:'old/repo'}};let received;
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const handler=new AsyncFunction('document','render','call','board',`let busy=false,notice='';${body}`);
 await handler({getElementById:id=>fields[id]},()=>{fields['cfg-repo'].value='old/repo';},async(name,input)=>{received=input;throw Error('Invalid repository');},board);
 assert.equal(received.repository,'invalid repository');
 assert.equal(received.qaStatus,'Pending');
 assert.equal(board.config.repository,'old/repo');
});

test('Jira Free project administrator status alone never authorizes ReadyCheck settings',async()=>{
 const {canManageSettings}=await import('../src/review/settings-permission.mjs');
 const body=(global,project)=>({permissions:{ADMINISTER:{havePermission:global},ADMINISTER_PROJECTS:{havePermission:project}}});
 assert.equal(canManageSettings(body(false,true)),false);
 assert.equal(canManageSettings(body(true,false)),false);
 assert.equal(canManageSettings(body('true',true)),false);
 assert.equal(canManageSettings({}),false);
 assert.equal(canManageSettings(null),false);
 assert.equal(canManageSettings(body(true,true)),true);
 let writes=0;
 const service=createProjectConfigService({store:{set:async()=>{writes++;}},canAdminister:async()=>canManageSettings(body(false,true))});
 await assert.rejects(service.save('KAN',{qaStatus:'Non-admin denial probe'},'ordinary-user'),/Jira administrator/);
 assert.equal(writes,0);
});
