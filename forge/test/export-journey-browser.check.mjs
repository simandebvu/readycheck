import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {expect} from 'playwright/test';
import {transform} from 'esbuild';
import {exportPlaywrightSpec,exportReleasePlaywrightSuite} from '../src/review/playwright-export.mjs';

test('exported filter journey shares actions, asserts hidden DOM, and restores all outcomes',async()=>{
 const criteria=[
  'See "3 products".',
  'From "3 products", click "Available only", then see "2 products".',
  'From "3 products", click "Available only", then no longer see "Camp Mug".',
  'From "2 products", click "Clear filter", then see "3 products".',
  'From "2 products", click "Clear filter", then see "Camp Mug".'
 ];
 const spec=exportPlaywrightSpec({issueKey:'KAN-4',criteria,previewUrl:'https://fixture.test/'});
 assert.equal((spec.match(/\.click\(\)/g)||[]).length,2,'one click per transition, not per outcome');
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('https://fixture.test/',route=>route.fulfill({contentType:'text/html',body:`<p id="count">3 products</p><p id="mug">Camp Mug</p><button onclick="document.querySelector('#count').textContent='2 products';document.querySelector('#mug').hidden=true">Available only</button><button onclick="document.querySelector('#count').textContent='3 products';document.querySelector('#mug').hidden=false">Clear filter</button>`}));
  const code=(await transform(spec.replace("import { test, expect } from '@playwright/test';",''),{loader:'ts',format:'esm'})).code;
  let run;
  const register=(_name,fn)=>{run=fn;};
  new Function('test','expect','process',code)(register,expect,{env:{}});
  await run({page});
  await expect(page.getByText('Camp Mug',{exact:true})).toBeVisible();
 }finally{await browser.close();}
});

test('export metadata never claims saved drafts are approved, preserves ticket URLs, and does not silently pass unsupported checks',()=>{
 const code=exportReleasePlaywrightSuite({projectKey:'KAN',tickets:[{key:'KAN-1',version:2,bucket:'AWAITING_APPROVAL',previewUrl:'https://one.test/',criteria:['See "one".']},{key:'KAN-2',version:3,bucket:'PARTIAL_PASSED',previewUrl:'https://two.test/',criteria:['See "two".']}]});
 assert.match(code,/AWAITING_APPROVAL/);assert.match(code,/PARTIAL_PASSED/);
 assert.match(code,/page.goto\(process.env.PREVIEW_URL \|\| "https:\/\/one.test\/"/);
 assert.match(code,/page.goto\(process.env.PREVIEW_URL \|\| "https:\/\/two.test\/"/);
 assert.doesNotMatch(code,/approved version/);
 assert.match(exportPlaywrightSpec({criteria:['Manually assess invoice layout.']}),/test.skip\(true/);
});
