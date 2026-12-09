import {test} from 'node:test';import assert from 'node:assert/strict';import {validateConfig} from './config.mjs';import {makeClient,assertFixture} from './jira.mjs';
const c={jiraSiteUrl:'https://example.atlassian.net',cloudId:'00000000-0000-0000-0000-000000000001',projectKey:'QA',issueKey:'QA-8',repository:'another-team/demo',githubRepository:'another-team/demo',vercelProject:'qa-demo',vercelTeam:'team-two',qaStatus:'Review',reviewerAccountIds:['synthetic-reviewer'],approvalMode:'jira-comment',deploymentMode:'vercel',maxRuns:0,maxDraftCalls:0,pollSeconds:60};
test('portable configuration accepts a different site/project/repository',()=>assert.equal(validateConfig(c).issueKey,'QA-8'));
test('local approval, unbounded budgets, cross-project issues and hostile team values rejected',()=>{for(const patch of [{approvalMode:'local'},{maxRuns:1000},{issueKey:'OTHER-8'},{vercelTeam:'.*'},{pollSeconds:0}])assert.throws(()=>validateConfig({...c,...patch}));});
test('portable Jira client targets configured cloud and refuses unrelated issues',async()=>{
 let calls=0;const client=makeClient(c,{email:'test@example.invalid',token:'synthetic-token'},{fetcher:async(url)=>{calls++;assert.ok(url.startsWith('https://api.atlassian.com/ex/jira/'+c.cloudId+'/rest/api/3/issue/QA-8'));return {ok:true,status:200,text:async()=>JSON.stringify({key:'QA-8',fields:{project:{key:'QA'},summary:'[ReadyCheck synthetic] Filter',labels:['readycheck-synthetic-pilot']}})};}});
 await assertFixture(client,'QA-8');await assert.rejects(assertFixture(client,'OTHER-9'));assert.equal(calls,1);
});
