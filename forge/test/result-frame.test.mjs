import test from 'node:test';
import assert from 'node:assert/strict';
import {replayFrames,resultFrame} from '../src/execution/replay.mjs';

test('result links use the next capture and never skip a missing image',()=>{
 const screenshot={mime:'image/jpeg',data:'AAAA'};
 const criteria=['From "2 products", click "Clear filter", then see "3 products".',
  'From "2 products", click "Clear filter", then see "Camp Mug".',
  'From "3 products", click "Cart", then see "Basket".'];
 const click=label=>({...screenshot,action:'click',label});
 const frames=[click('Clear filter'),click('Cart')];
 const all=replayFrames({frames,screenshot},criteria);
 assert.deepEqual(resultFrame(all,1),{before:0,after:1});
 assert.deepEqual(resultFrame(all,2),{before:0,after:1});
 assert.deepEqual(resultFrame(all,3),{before:1,after:2});
 assert.equal(resultFrame(all,4),null);
 assert.equal(resultFrame(replayFrames({frames},criteria),3).after,null);
 assert.equal(resultFrame(replayFrames({frames:[frames[0],null],screenshot},criteria),1).after,null);
});
