import test from 'node:test';
import assert from 'node:assert/strict';
import {customerRunLimit} from '../src/customer/entitlement.mjs';
const ctx={installationAri:{installationId:'site'},environmentType:'PRODUCTION',license:{active:true,isEvaluation:true}};
const env={READYCHECK_CUSTOMER_ACCESS_MODE:'MARKETPLACE',READYCHECK_CUSTOMER_TRIAL_RUNS:'2',READYCHECK_CUSTOMER_LICENSED_RUNS:'5'};
test('existing installations default to unchanged manual limits',()=>{
 assert.equal(customerRunLimit({},ctx),0);
 assert.equal(customerRunLimit({READYCHECK_CUSTOMER_RUN_LIMITS:'{"site":3}'},ctx),3);
});
test('automatic trial requires explicit publisher mode and limit',()=>{
 assert.equal(customerRunLimit({READYCHECK_CUSTOMER_ACCESS_MODE:'FREE_TRIAL',READYCHECK_CUSTOMER_TRIAL_RUNS:'2'},ctx),2);
 for(const mode of ['MARKETPLACE','FREE_TRIAL','bad'])assert.equal(customerRunLimit({READYCHECK_CUSTOMER_ACCESS_MODE:mode},ctx),0);
 for(const value of ['-1','10001','Infinity','2.5','02',' 2',true,undefined])assert.equal(customerRunLimit({...env,READYCHECK_CUSTOMER_TRIAL_RUNS:value},ctx),0);
});
test('paid access uses server license, never a missing, legacy or inactive license',()=>{
 assert.equal(customerRunLimit(env,ctx),2);
 assert.equal(customerRunLimit(env,{...ctx,license:{active:true,isEvaluation:false}}),5);
 for(const license of [undefined,{}, {active:false,isEvaluation:true},{isActive:true,isEvaluation:true}])assert.equal(customerRunLimit(env,{...ctx,license}),0);
 for(const environmentType of ['UNKNOWN',undefined])assert.equal(customerRunLimit(env,{...ctx,environmentType}),0);
 assert.equal(customerRunLimit(env,{}),0);
});
test('license revocation is observed on every evaluation',()=>{
 const context=structuredClone(ctx);
 assert.equal(customerRunLimit(env,context),2);
 context.license.active=false;
 assert.equal(customerRunLimit(env,context),0);
});

test('platform test licenses work in development without a custom override',()=>{
 for(const environmentType of ['DEVELOPMENT','STAGING']) {
  assert.equal(customerRunLimit(env,{...ctx,environmentType}),2);
  assert.equal(customerRunLimit({...env,LICENSE_OVERRIDE:'active'},{...ctx,environmentType,license:undefined}),0);
 }
});

test('active license without evaluation metadata receives only the smaller safe cap',()=>{
 assert.equal(customerRunLimit(env,{...ctx,license:{active:true}}),2);
 assert.equal(customerRunLimit({...env,READYCHECK_CUSTOMER_LICENSED_RUNS:'1'},{...ctx,license:{active:true}}),1);
 assert.equal(customerRunLimit({...env,READYCHECK_CUSTOMER_LICENSED_RUNS:undefined},{...ctx,license:{active:true}}),0);
});

test('Forge active status is authoritative; billing dates never independently grant access',()=>{
 const dates={subscriptionEndDate:'2099-01-01T00:00:00Z',trialEndDate:'2099-01-01T00:00:00Z'};
 assert.equal(customerRunLimit(env,{...ctx,license:{...dates,active:false,isEvaluation:false}}),0);
 assert.equal(customerRunLimit(env,{...ctx,license:{active:true,isEvaluation:false,subscriptionEndDate:'2020-01-01T00:00:00Z'}}),5);
});

test('free trial: every site gets the trial number, and a site in the limits map gets its own larger number',()=>{
 const trial={READYCHECK_CUSTOMER_ACCESS_MODE:'FREE_TRIAL',READYCHECK_CUSTOMER_TRIAL_RUNS:'6'};
 for(const n of ['6','10'])assert.equal(customerRunLimit({...trial,READYCHECK_CUSTOMER_TRIAL_RUNS:n},ctx),Number(n));
 assert.equal(customerRunLimit({...trial,READYCHECK_CUSTOMER_RUN_LIMITS:'{"site":12}'},ctx),12);
 // A smaller number, another site's number, or a broken map or entry leaves the trial number in place.
 for(const map of ['{"site":2}','{"site":0}','{"other":50}','{"site":-1}','{"site":"12"}','{"site":2.5}','{"site":10001}','{"site":null}','[12]','"12"','null','not json','',undefined])assert.equal(customerRunLimit({...trial,READYCHECK_CUSTOMER_RUN_LIMITS:map},ctx),6,String(map));
 // The map can still grant runs when the trial number itself is missing or invalid.
 assert.equal(customerRunLimit({READYCHECK_CUSTOMER_ACCESS_MODE:'FREE_TRIAL',READYCHECK_CUSTOMER_RUN_LIMITS:'{"site":4}'},ctx),4);
 assert.equal(customerRunLimit({...trial,READYCHECK_CUSTOMER_RUN_LIMITS:'{"site":12}'},{}),0);
});
test('manual and Marketplace modes ignore the trial number and the map as before',()=>{
 assert.equal(customerRunLimit({READYCHECK_CUSTOMER_ACCESS_MODE:'MANUAL',READYCHECK_CUSTOMER_TRIAL_RUNS:'6',READYCHECK_CUSTOMER_RUN_LIMITS:'{"site":3}'},ctx),3);
 assert.equal(customerRunLimit({READYCHECK_CUSTOMER_TRIAL_RUNS:'6'},ctx),0);
 assert.equal(customerRunLimit({READYCHECK_CUSTOMER_TRIAL_RUNS:'6',READYCHECK_CUSTOMER_RUN_LIMITS:'bad'},ctx),0);
 assert.equal(customerRunLimit({...env,READYCHECK_CUSTOMER_RUN_LIMITS:'{"site":99}'},ctx),2);
});
