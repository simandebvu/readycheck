// Connectivity-only rehearsal. No approval, claim, model, browser or execution enablement.
import assert from 'node:assert/strict';
import {assertGatewayAssetsReady} from './gateway-assets.mjs';
import {createSshTransport} from './ssh-transport.mjs';
const call=createSshTransport();
const before=await call({action:'status'});
assert.equal(before.ok,true);assert.equal(before.enabled,false);assert.equal(before.totalLimitCents,1500);assert.equal(before.pendingCredential,false);
assertGatewayAssetsReady(before);
const denied=await call({action:'decide'});
assert.equal(denied.ok,false);assert.equal(denied.code,'EXECUTION_DISABLED');
const after=await call({action:'status'});
assert.deepEqual(after,before);
console.log(JSON.stringify({privateConnectionVerified:true,disabledInferenceRejected:true,modelRequests:0,budget:after}));
