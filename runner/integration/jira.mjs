import {readFile,stat} from 'node:fs/promises';
import {hourlyClient} from './hourly-client.mjs';
import {validateConfig} from './config.mjs';
export const LABEL='readycheck-synthetic-pilot',PREFIX='[ReadyCheck synthetic]';
export const adf=text=>({version:1,type:'doc',content:[{type:'paragraph',content:[{type:'text',text}]}]});
export const flatten=node=>node?.type==='text'?node.text:(node?.content??[]).map(flatten).join(node?.type==='doc'?'\n':'');
export function makeClient(config,credentials,{fetcher=fetch}={}){
 validateConfig(config);const base='https://api.atlassian.com/ex/jira/'+config.cloudId;
 if(!credentials.email||!credentials.token)throw Error('Jira credentials missing');
 let requests=0;
 return {get requests(){return requests;},config,base,async request(path,method='GET',body){
  if(!path.startsWith('/rest/api/3/')||path.includes('..')||!['GET','PUT','POST'].includes(method))throw Error('Unsupported Jira request');
  if(++requests>120)throw Error('Request cap reached');
  const r=await fetcher(base+path,{method,redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Basic '+Buffer.from(credentials.email+':'+credentials.token).toString('base64'),Accept:'application/json','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  if(!r.ok)throw Error(`Jira ${method} returned ${r.status}; no automatic mutation retry`);
  if(r.status===204)return null;const text=await r.text();return text.trim()?JSON.parse(text):null;
 }};
}
export async function connect({renewHourly=false}={}){
 const home=new URL('../.local/',import.meta.url),file=new URL('jira.json',home);
 if((await stat(file)).mode&0o077)throw Error('Jira credential file must be private (chmod 600)');
 const config=validateConfig(JSON.parse(await readFile(new URL('pilot.json',home))));
 const credentials=JSON.parse(await readFile(file));
 const client=renewHourly?hourlyClient(()=>makeClient(config,credentials)):makeClient(config,credentials);
 client.config=config;
 return {...client,request:client.request,async attach(key,report){
  await assertFixture(client,key);
  const body=new FormData();body.append('file',new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),`readycheck-${report.runId.slice(0,16)}.json`);
  const r=await fetch('https://api.atlassian.com/ex/jira/'+config.cloudId+`/rest/api/3/issue/${key}/attachments`,{method:'POST',body,headers:{Authorization:'Basic '+Buffer.from(credentials.email+':'+credentials.token).toString('base64'),'X-Atlassian-Token':'no-check'},redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error(`Evidence attachment returned ${r.status}; do not retry automatically`);
  return (await r.json()).map(a=>({id:a.id,filename:a.filename}));
 }};
}
export async function assertFixture(client,key){
 if(key!==client.config.issueKey)throw Error('Only the configured synthetic issue is allowed');
 const issue=await client.request(`/rest/api/3/issue/${key}?fields=summary,description,status,labels,project,attachment`);
 if(issue.fields.project.key!==client.config.projectKey||!issue.fields.labels.includes(LABEL)||!issue.fields.summary.startsWith(PREFIX))throw Error('Synthetic fixture identity check failed');return issue;
}
