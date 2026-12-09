import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parse} from 'yaml';
import {targetManifest} from '../scripts/package.mjs';
// A generated manifest must mean exactly what is deployed now. Changing a manifest on purpose means updating the
// snapshot in ops/forge/live-manifests in the same change, so a permission change is always visible in review.
for(const name of ['production','development']){
 test(`the ${name} manifest matches the deployed one`,async()=>{
  const live=parse(await readFile(new URL(`../../ops/forge/live-manifests/${name}.yml`,import.meta.url),'utf8'));
  const {text}=await targetManifest(name);
  assert.deepEqual(parse(text),live);
 });
}
test('an unknown target is refused',async()=>{await assert.rejects(targetManifest('staging'),/Unknown target/);});
