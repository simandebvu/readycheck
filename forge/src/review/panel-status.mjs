// Pure wording for the issue panel's headline and Setup section. Nothing here reads or writes state.
import {APPROVAL_HOURS} from '../execution/presentation.mjs';

// ---- Setup section: one rule for the count, the pills and the sentence about where checks run ----
// The Approval and Check wording rows are not setup: they have their own pills and are not counted as items to finish.
export const isSetupBlocker=r=>r?.status==='blocked'&&!['mission','criteria'].includes(r.id);
const PILL={ready:['Ready','pass'],blocked:['Needs setup','warn'],unknown:['Checked when a run starts','neutral'],paused:['Paused','neutral'],offline:['Offline','warn']};
export function setupPill(row){
 if(row?.status==='blocked'&&row.id==='mission')return ['Needs approval','warn'];
 if(row?.status==='blocked'&&row.id==='criteria')return ['Needs rewording','warn'];
 return PILL[row?.status]??PILL.unknown;
}
// "2 items to finish": exactly the rows whose pill says "Needs setup".
export function setupCountText(rows){const n=(Array.isArray(rows)?rows:[]).filter(isSetupBlocker).length;return n?(n===1?'1 item to finish':n+' items to finish'):'nothing to finish';}
// Where the checks run, from the project's actual mode: OWN_RUNNER, HOSTED (ReadyCheck's browser) or anything else (no sentence).
export function locationSentence(location){
 if(location==='OWN_RUNNER')return 'Your runner opens your site and runs the approved checks. ReadyCheck never contacts your site.';
 if(location==='HOSTED')return 'ReadyCheck’s browser opens your preview and runs the approved checks.';
 return '';
}

// ---- A passed result that cannot be run again right now ----
// The first thing that stands between this ticket and a run now, or null when nothing does.
// Site-wide run limits (paused, used, billing) are left out on purpose: they say nothing about this ticket, and they are shown under the Run button.
export function passBlocker({expired=false,moved=false,setupBlockers=[],block=null,qaStatus=''}={}){
 if(moved)return {pill:'Approve again',title:'Passed earlier, approve again to run',why:'Where these checks run changed after they were approved.'};
 if(expired)return {pill:'Approve again',title:'Passed earlier, approve again to run',why:`Approvals last ${APPROVAL_HOURS} hours so a run always matches what someone recently read.`};
 const r=(Array.isArray(setupBlockers)?setupBlockers:[])[0];
 if(r?.id==='status')return {pill:'Move the ticket',title:qaStatus?`Passed earlier, move the ticket to “${qaStatus}”`:'Passed earlier, move the ticket to your QA status',why:String(r.detail??'')};
 if(r?.id==='own-runner')return {pill:'Needs setup',title:'Passed earlier, pair a runner to run again',why:String(r.detail??'')};
 if(r?.id==='runner')return {pill:'Needs setup',title:'Passed earlier, connect browser checks to run again',why:String(r.detail??'')};
 if(r)return {pill:'Needs setup',title:'Passed earlier, finish setup to run again',why:String(r.detail??'')};
 if(block&&(block.kind==='connect'||block.kind==='setup'))return {pill:'Needs setup',title:'Passed earlier, finish setup to run again',why:String(block.text??'')};
 return null;
}
// The earlier pass, kept as a sub-line: "Last result: all 3 checks passed on 9 Dec 2026, build abc1234."
export function lastPassLine({n=0,dayText='',build=''}={}){
 const what=n===1?'the 1 check passed':`all ${n} checks passed`;
 return `Last result: ${what}${dayText?' on '+dayText:''}${build?', build '+build:''}.`;
}
