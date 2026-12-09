import {readFile} from 'node:fs/promises';
import {contextFor,validateDraft,explainSaved} from '../src/domain.mjs';
import {makeMission} from '../../runner/integration/core.mjs';
const recorded=JSON.parse(await readFile(new URL('../../runner/agent/fixtures/recorded/recorded-results.json',import.meta.url)));
const issue={key:'DEMO-1',title:'Filter the catalogue',description:'Show all three products. Filter to two available products. Clear restores all three.',status:'Ready for QA'};
const context=contextFor(issue);
// Hand-authored fixture tests the contract, not the quality of a Rovo model response.
const proposal=validateDraft(issue,JSON.stringify({sourceHash:context.sourceHash,criteria:recorded.missionCriteria,sourceQuotes:recorded.missionCriteria,assumptions:[],questions:[]}));
const mission=makeMission(issue,proposal);
const snapshot={mission,runs:recorded.runs.map((r,i)=>({...r,id:'replay-'+i,missionVersion:mission.version,deployment:{sha:r.commit}}))};
console.log(JSON.stringify({mode:'OFFLINE REPLAY — synthetic ticket and hand-authored draft, previously recorded observations',agentCalls:0,approval:null,proposal,explanation:explainSaved(issue,snapshot),afterTicketEdit:explainSaved({...issue,title:'Updated catalogue requirement'},snapshot).status,recordedEvidenceLimitation:recorded.limitation},null,2));
