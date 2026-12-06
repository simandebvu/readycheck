import {createExecutionService} from '../src/execution/service.mjs';
import {createReviewService} from '../src/review/service.mjs';
export async function fixture({cap=2,approve=true,mode}={}){
 let time=Date.parse('2026-12-04T18:00:00Z');const issue={id:'100',key:'TEST-1',title:'Catalogue',description:'Show all three products',status:'QA'},data=new Map();
 const store={get:async k=>structuredClone(data.get(k)),create:async(k,v)=>{if(data.has(k))throw Error('Already reserved');data.set(k,structuredClone(v));}};
 const review=createReviewService({store,executionMode:()=>mode??'BROWSER_AGENT',readIssue:async()=>({...issue}),canEdit:async()=>true,clock:()=>new Date(time).toISOString()});
 const save=async()=>{const s=await review.load('100');return review.save('100',{revision:s.revision,sourceHash:s.sourceHash,draft:{criteria:[issue.description]}},'reviewer');};
 await save();if(approve){const s=await review.load('100');await review.approve('100',{revision:s.revision,sourceHash:s.sourceHash,version:s.current.mission.version,confirm:true},'reviewer');}
 const service=createExecutionService({store,review,policy:{issueIds:['100'],qaStatus:'QA',maxRuns:cap,mode,repository:'acme/test',vercelProject:'test',vercelTeam:'acme'},now:()=>time});
 const deployment={url:'https://test-abcdef-acme.vercel.app/',sha:'a'.repeat(40),repository:'acme/test',branch:'TEST-1-catalogue',environment:'preview',status:'success'};
 const claim=()=>service.claim({issueId:'100',deployment});
 const result=j=>({slot:j.slot,token:j.token,result:{jobId:j.id,missionVersion:j.mission.version,build:j.deployment.sha,mode:'BROWSER_AGENT',verdict:'PASSED',reason:'Observed expected catalogue',evidence:['Three products were visible.'],integrity:true}});
 return {service,review,issue,data,save,deployment,claim,result,advance:ms=>time+=ms,now:()=>time};
}
