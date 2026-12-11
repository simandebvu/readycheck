import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {preflight} from './preflight.mjs';
test('preflight diagnoses local configuration without exposing session values or claiming sign-in',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'readycheck-preflight-'));
 try{
  const file=join(dir,'state.json'),config={allowedOrigins:['https://fixture.test'],storageStatePath:file,signedInText:'Signed in'};
  await writeFile(file,JSON.stringify({cookies:[{name:'session',value:'synthetic-secret-value',domain:'fixture.test',expires:1}]}));
  const options={checkBrowser:async()=>{}};
  let checks=await preflight(config,'https://fixture.test/desk',options);
  assert.equal(checks.find(c=>c.code==='SESSION_FILE').ok,false);
  assert.doesNotMatch(JSON.stringify(checks),/synthetic-secret-value/);
  assert.equal((await preflight(config,'https://other.test/',options)).find(c=>c.code==='TARGET_ORIGIN').ok,false);
  assert.equal((await preflight(config,'https://user:password@fixture.test/',options))[0].code,'TARGET_INVALID');
  await writeFile(file,JSON.stringify({cookies:[{name:'session',value:'synthetic-secret-value',domain:'fixture.test',expires:-1}]}));
  checks=await preflight(config,'https://fixture.test/',options);
  assert.equal(checks.find(c=>c.code==='SESSION_FILE').ok,true);
  assert.match(checks.find(c=>c.code==='SESSION_FILE').message,/validity is not verified/);
  assert.equal((await preflight({...config,signedInText:''},'https://fixture.test/',options)).find(c=>c.code==='SESSION_ASSERTION').ok,false);
 }finally{await rm(dir,{recursive:true,force:true});}
});
