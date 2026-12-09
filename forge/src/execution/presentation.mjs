import {normaliseCheck,parseCheck,classifyCheck} from '../review/check-shapes.mjs';
import {checksVersionOf} from '../review/version.mjs';
export function resultReason(result){
 if(result?.verdict==='INCONCLUSIVE'&&result.reason==='Browser reset or pinned preview verification failed.'){
  const detail=result.evidence?.find(v=>typeof v==='string'&&v.startsWith('Execution stopped: '));
  if(detail)return 'What the run saved: '+detail.slice('Execution stopped: '.length)+' (The saved summary gave only a general error.)';
 }
 return result?.reason;
}

// The sentence people read. `executionLabel` below stays the short technical label.
export function checkedByText(job){
 if(job?.location==='OWN_RUNNER'||job?.result?.attestation==='OWN_RUNNER')return 'Verified by your runner';
 const label=executionLabel(job??{});
 return /Playwright/.test(label)?'Checked by an automated browser (Playwright)':label==='Recorded browser replay'?'Replayed from a recorded browser run':'Checked by an automated browser';
}
export function executionLabel(job){
 if(job.mode==='SCRIPTED_BROWSER')return 'Scripted Playwright';
 const p=job.result?.provenance;
 return p==='SONNET'?'Playwright + Sonnet':p==='GEMINI'?'Playwright + Gemini':p==='RECORDED_RESPONSES'?'Recorded browser replay':'Browser agent';
}

// ---- Plain-language presentation helpers shared by the panel and the release board. ----
// Pure functions: no I/O, no DOM. Wording only; stored values are never changed.
const RESULT_LABELS={PASSED:'Passed',PASS:'Passed',FAILED:'Failed',FAIL:'Failed',BLOCKED:'Blocked',INCONCLUSIVE:'Not confirmed',RUNNING:'Running',PARTIAL:'Partly checked',NEEDS_BROWSER:'Needs a browser check',COMPLETED:'Finished'};
export function resultLabel(verdict){return RESULT_LABELS[verdict]??'Not confirmed';}
export function resultTone(verdict){
 return verdict==='PASSED'||verdict==='PASS'?'pass':verdict==='FAILED'||verdict==='FAIL'||verdict==='BLOCKED'?'fail':verdict==='RUNNING'?'info':'warn';
}

// The builder saves exactly the sentence forms the runner parses. The grammar itself
// lives in review/check-shapes.mjs; nothing here invents another one.
const clean=v=>String(v??'').replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g,'').replace(/\s+/g,' ').trim();
export const BUILDER_KINDS=['SEE','CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_NO_LONGER_SEE','FILL_THEN_STILL_SEE'];
// The anchored kinds use the same boxes as their "then see" kind; `after` holds the text that goes away or stays.
const clickKind=k=>/^CLICK_THEN_/.test(k),fillKind=k=>/^FILL_THEN_/.test(k),goneKind=k=>/_NO_LONGER_SEE$/.test(k),keptKind=k=>/_STILL_SEE$/.test(k);
const lastField=k=>goneKind(k)?'noLongerSee':keptKind(k)?'stillSee':'see';
const partsOf=(kind,values)=>clickKind(kind)?[values.before,values.control,values.after]:fillKind(kind)?[values.before,values.field,values.value,values.after]:[values.text];
export function builderProblem(kind,values={}){
 if(!BUILDER_KINDS.includes(kind))return 'Pick a kind of check first.';
 for(const raw of partsOf(kind,values)){
  if(/"/.test(String(raw??'')))return 'Leave out quotation marks. They are added for you.';
  if(!clean(raw))return 'Fill in every box first.';
 }
 try{build(kind,values);}catch(e){return e.message;}
 return '';
}
function build(kind,values){
 const [a,b,c,d]=partsOf(kind,values).map(clean);
 return normaliseCheck(clickKind(kind)?{kind,from:a,click:b,[lastField(kind)]:c}:fillKind(kind)?{kind,from:a,fill:b,with:c,[lastField(kind)]:d}:{kind,text:`See "${a}".`}).text;
}
export function canonicalCheck(kind,values={}){
 if(!BUILDER_KINDS.includes(kind))return '';
 if(partsOf(kind,values).some(raw=>/"/.test(String(raw??''))||!clean(raw)))return '';
 try{return build(kind,values);}catch{return '';}
}
// "No longer shows “Camp Mug” after clicking “Available only”", for the anchored kinds.
const actionWords=s=>s.click!==undefined?`clicking “${s.click}”`:`typing “${s.value}” into “${s.fill}”`;
const afterAction=s=>`${goneKind(s.kind)?'no longer shows':'still shows'} “${s.see}” after ${actionWords(s)}`;
// Friendlier wording for display only. Unknown wording is shown untouched.
export function friendlyCheck(criterion){
 const text=String(criterion??'').trim(),shape=parseCheck(text);
 if(shape.kind==='SEE')return `The page shows “${shape.see}”`;
 if(shape.kind==='NOT_SEE')return `The page does not show “${shape.see}”`;
 if(shape.kind==='CLICK_THEN_SEE')return `Starting from “${shape.from}”, clicking “${shape.click}” then shows “${shape.see}”`;
 if(shape.kind==='FILL_THEN_SEE')return `Starting from “${shape.from}”, typing “${shape.value}” into “${shape.fill}” then shows “${shape.see}”`;
 if(goneKind(shape.kind)||keptKind(shape.kind))return `Starting from “${shape.from}”, ${afterAction(shape)}`;
 let m;
 m=/^Has button "([^"\n]+)"[.!]?$/i.exec(text);
 if(m)return `The page has a button “${m[1]}”`;
 m=/^Title contains "([^"\n]+)"[.!]?$/i.exec(text);
 if(m)return `The page title contains “${m[1]}”`;
 if(/^HTTP 200[.!]?$/i.test(text))return 'The page loads (HTTP 200)';
 return text;
}
// True when the browser run has no exact form to confirm this wording against.
export function ownWords(criterion){
 return ['FREE_TEXT','NOT_SEE'].includes(classifyCheck(criterion));
}
export const OWN_WORDS_TAG='No exact text — a browser run may not be able to confirm this';
// True when at least one line is in a form the browser run confirms exactly.
// A ticket drafted into prose only has none, and is not presented as drafted checks.
export function hasRunnerReady(criteria){
 return Array.isArray(criteria)&&criteria.some(c=>typeof c==='string'&&c.trim()!==''&&!ownWords(c));
}
// The prompt a person copies for their coding agent. The tool name is the one in forge/manifest.yml
// (rc-mcp-suggest-checks); the three sentence forms are the ones the picker writes.
export function agentPrompt(issueKey,max=12){
 const key=/^[A-Za-z][A-Za-z0-9_]*-\d+$/.test(String(issueKey??'').trim())?String(issueKey).trim():'this ticket';
 return `Read Jira ticket ${key} with the ReadyCheck MCP tools, then use "Suggest ReadyCheck checks" to propose up to ${max} checks for it. Use only text that is actually visible on the preview page: See "exact text". or From "text before", click "control", then see "text after". For typing into a field: From "text before", fill "field name" with "text to type", then see "text after". Do not approve or run anything.`;
}
// The backend sends each suggested check as a finished sentence, ready to save.
export function suggestionSentence(check){
 const text=typeof check?.text==='string'?check.text.trim():'';
 return text&&text.length<=2000?text:'';
}
export function quotedCandidates(texts=[]){
 const out=[];
 for(const t of texts)for(const m of String(t??'').matchAll(/["“]([^"“”\n]{1,200})["”]/g)){const v=m[1].trim();if(v&&!out.includes(v))out.push(v);}
 return out.slice(0,40);
}

const WHY={
 CRITERION_NEEDS_OBSERVABLE_REQUIREMENT:'This check is not worded in a way the browser can confirm exactly.',
 EXPECTED_RESULT_NOT_CITED:'The expected text was not seen exactly as written.',
 MISSING_COMPLETED_ACTION:'The click was not completed.',
 REQUIRED_ACTION_NOT_PERFORMED:'The click this check asks for was not performed.',
 STARTING_STATE_NOT_ESTABLISHED:'The starting text was not on the page before the click.',
 RESULT_ALREADY_SHOWN:'The expected text was already on the page before the click, so the click did not change anything this check can show. Pick text that only appears after the click.',
 // "then no longer see" and "then still see" (runner/agent/action-evidence.mjs anchoredEvidence).
 TEXT_NOT_SHOWN_BEFORE:'The text was not on the page before the action, so the run could not show it going away or staying. Pick text the starting page shows.',
 TEXT_STILL_SHOWN:'The text was still on the page after the action.',
 TEXT_NO_LONGER_SHOWN:'The text was gone from the page after the action.',
 TEXT_STILL_MENTIONED:'The text was still on the page after the action as part of other words or in different capitals, so it was not counted as gone.',
 AFTER_STATE_UNREADABLE:'The page read after the action was empty or too long to read in full, so the run could not confirm this.',
 TEXT_SHOWN_AGAIN:'The text was back on the page in a later read, with no other action in between.',
 AFTER_STATE_UNSETTLED:'The page was still changing when it was read after the action (for example still loading), so the run could not confirm this.',
 AFTER_STATE_UNRELATED:'The page after the action was at a different address, or kept too little of the page before it (for example only the site header), so the run could not tell it was still the same page.',
 ACTION_CHANGED_NOTHING:'The page did not change after the action, so the run could not show the action did anything.'
};
// The same reasons for a check that types into a field instead of clicking.
const WHY_FILL={
 MISSING_COMPLETED_ACTION:'The typing was not completed.',
 REQUIRED_ACTION_NOT_PERFORMED:'The typing this check asks for was not performed.',
 STARTING_STATE_NOT_ESTABLISHED:'The starting text was not on the page before typing.',
 RESULT_ALREADY_SHOWN:'The expected text was already on the page before typing, so the typing did not change anything this check can show. Pick text that only appears after typing.'
};
const whyFor=(criterion,code)=>(classifyCheck(criterion)==='FILL_THEN_SEE'?WHY_FILL[code]:undefined)??WHY[code]??'';
// Results saved before RESULT_ALREADY_SHOWN existed gave STARTING_STATE_NOT_ESTABLISHED when the expected text
// was already on the page before the action. When the text seen is the expected text, that is what happened,
// so it is shown with the newer wording. Display only: the saved line is never changed.
const sameText=(a,b)=>String(a??'').replace(/\s+/g,' ').trim().toLowerCase()===String(b??'').replace(/\s+/g,' ').trim().toLowerCase();
export function shownCode(criterion,code,seen){
 if(code!=='STARTING_STATE_NOT_ESTABLISHED')return code;
 const shape=parseCheck(String(criterion??'').trim());
 return ['CLICK_THEN_SEE','FILL_THEN_SEE'].includes(shape.kind)&&shape.see&&sameText(shape.see,seen)?'RESULT_ALREADY_SHOWN':code;
}
// Saved results keep one line per check. Pair them with the checks only when every
// check has exactly one matching line; otherwise the caller shows the lines as saved.
export function perCheckResults(criteria=[],evidence=[]){
 if(!criteria.length||!Array.isArray(evidence))return null;
 // A runner set to send verdicts only reports "PASSED: check 2": pair by position, with nothing seen and no cause.
 if(evidence.length===criteria.length&&evidence.every(l=>typeof l==='string'&&/^(PASSED|FAILED|BLOCKED|INCONCLUSIVE): check \d{1,2}$/.test(l))){
  const byCheck=new Map(evidence.map(l=>{const m=/^([A-Z]+): check (\d+)$/.exec(l);return [Number(m[2]),m[1]];}));
  return byCheck.size===criteria.length&&criteria.every((_,i)=>byCheck.has(i+1))?criteria.map((criterion,i)=>({criterion,status:byCheck.get(i+1),why:'',observation:''})):null;
 }
 const used=new Set(),rows=[];
 for(const criterion of criteria){
  let row=null;
  for(const [i,line] of evidence.entries()){
   if(used.has(i)||typeof line!=='string')continue;
   for(const status of ['PASSED','FAILED','BLOCKED','INCONCLUSIVE']){
    const head=`${status}: ${criterion} [observation `;
    if(!line.startsWith(head))continue;
    const m=/^(\d+)\] ([\s\S]*?)(?: \[([A-Z_]+)\])?$/.exec(line.slice(head.length));
    const code=m?shownCode(criterion,m[3],m[2]):undefined;
    if(m)row={criterion,status,seen:m[2].trim(),...(code?{code}:{}),why:code?whyFor(criterion,code):'',observation:`Saw “${m[2]}”.${code?' '+whyFor(criterion,code):''}`.trim()};
    // A passed "no longer see" saves the runner's note, not a quote: the text cannot be quoted from a page without it.
    const shape=m&&status==='PASSED'&&parseCheck(criterion);
    if(shape&&goneKind(shape.kind))row={...row,seen:'',observation:`“${shape.see}” was on the page before the action and gone after it.`};
   }
   if(!row)for(const [word,status] of [['PASS','PASSED'],['FAIL','FAILED']]){
    const head=`${word}: ${criterion}. Observed `;
    if(line.startsWith(head))row={criterion,status,why:'',observation:'Saw '+line.slice(head.length)};
   }
   if(row){used.add(i);break;}
  }
  if(!row)return null;
  rows.push(row);
 }
 return rows;
}
// A row that did not pass, as expected against seen. Every word comes from the check itself
// or from the saved evidence line; no cause is guessed. With nothing observed it says so.
export function resultDetail(row){
 const shape=parseCheck(row?.criterion);
 const expected=shape.kind==='CLICK_THEN_SEE'?`Expected “${shape.see}” after clicking “${shape.click}”.`
  :shape.kind==='FILL_THEN_SEE'?`Expected “${shape.see}” after typing into “${shape.fill}”.`
  :shape.kind==='SEE'?`Expected “${shape.see}”.`
  :shape.kind==='NOT_SEE'?`Expected not to see “${shape.see}”.`
  :goneKind(shape.kind)?`Expected “${shape.see}” to go away after ${actionWords(shape)}.`
  :keptKind(shape.kind)?`Expected “${shape.see}” to still show after ${actionWords(shape)}.`:'';
 const seen=typeof row?.seen==='string'&&row.seen?`Saw “${row.seen}”.`:typeof row?.seen==='string'?'No matching text was found.':String(row?.observation??'');
 return [expected,seen,row?.why??''].filter(Boolean).join(' ');
}
// What the browser actually did, from the run's own record (never rebuilt from the checks).
// Each action names the control as the browser saw it at that moment. Returns [] when the record is missing.
export function browserSteps(result){
 // A customer's own runner sends its steps already written, at the evidence level the project chose; nothing is rebuilt here.
 if(result?.attestation==='OWN_RUNNER')return Array.isArray(result.steps)?result.steps.filter(s=>typeof s==='string'&&s.trim()).slice(0,16).map(s=>s.slice(0,300)):[];
 const obs=Array.isArray(result?.observations)?result.observations:[],hist=Array.isArray(result?.history)?result.history:[];
 if(!obs.length)return [];
 const steps=['Opened the preview page'];
 if(result?.signIn)steps.push(result.signIn.method==='ACCOUNT'?`Signed in as ${String(result.signIn.user??'the test account').slice(0,80)}`:'Signed in through the test link');
 for(const h of hist){
  const seen=obs.find(o=>o?.id===h?.observation),control=Array.isArray(seen?.controls)?seen.controls.find(c=>c?.id===h?.target):null;
  const name=typeof control?.name==='string'&&control.name.trim()?`“${control.name.trim().replace(/\s+/g,' ').slice(0,80)}”`:'a control';
  if(h?.action==='click')steps.push(`Clicked ${name}`);
  else if(h?.action==='fill')steps.push(`Typed “${String(h.value??'').slice(0,80)}” into ${name}`);
 }
 for(const path of Array.isArray(result?.submissions)?result.submissions.slice(0,3):[])steps.push(`Submitted a form to ${String(path).slice(0,120)}`);
 steps.push(obs.length===1?'Read the page once':`Read the page ${obs.length} times, before and after each action`);
 return steps;
}
// The short title of a result row: what was done and what should show. The starting text is left to the full check.
export function shortCheck(criterion){
 const shape=parseCheck(String(criterion??'').trim());
 if(shape.kind==='CLICK_THEN_SEE')return `Clicking “${shape.click}” shows “${shape.see}”`;
 if(shape.kind==='FILL_THEN_SEE')return `Typing “${shape.value}” into “${shape.fill}” shows “${shape.see}”`;
 if(goneKind(shape.kind)||keptKind(shape.kind)){const s=afterAction(shape);return s[0].toUpperCase()+s.slice(1);}
 return friendlyCheck(criterion);
}
// The one fact that matters on a row that did not pass: what was expected and what the browser read.
export function resultLine(row){
 const shape=parseCheck(row?.criterion);
 const expected=shape.kind==='NOT_SEE'?`Expected not to see “${shape.see}”`:goneKind(shape.kind)?`Expected “${shape.see}” to go away`:keptKind(shape.kind)?`Expected “${shape.see}” to stay`:shape.see?`Expected “${shape.see}”`:'';
 const seen=typeof row?.seen==='string'&&row.seen?`Saw “${row.seen}”`:typeof row?.seen==='string'?'No matching text found':'';
 if(!expected&&!seen)return String(row?.observation??'');
 return [[expected,seen].filter(Boolean).join(' · '),row?.why??''].filter(Boolean).join('. ');
}
// On a passed click-then-see or fill-then-see check: how the page text changed across the action, from the run's own
// record of what the browser read before and after it. Labelled as what was read, not as more proof. The lines come
// from the customer's page, so callers show the result as text only. '' when the record is missing (older results).
export const READ_MAX=4;
export function browserRead(criterion,result){
 const shape=parseCheck(String(criterion??'').trim());
 if(!['CLICK_THEN_SEE','FILL_THEN_SEE'].includes(shape.kind))return '';
 const obs=Array.isArray(result?.observations)?result.observations:[],hist=Array.isArray(result?.history)?result.history:[];
 const head=`PASSED: ${String(criterion).trim()} [observation `;
 const line=(Array.isArray(result?.evidence)?result.evidence:[]).find(l=>typeof l==='string'&&l.startsWith(head));
 const id=line?Number(/^(\d+)\]/.exec(line.slice(head.length))?.[1]):NaN;
 if(!Number.isInteger(id))return '';
 // The action whose next reading is the cited one, as the runner pairs them (runner/agent/action-evidence.mjs).
 const act=hist.find(h=>h?.observation+1===id),before=act&&obs.find(o=>o?.id===act.observation),after=obs.find(o=>o?.id===id);
 if(typeof before?.text!=='string'||typeof after?.text!=='string')return '';
 // Lines with no letter or number (icons, dividers) say nothing on their own.
 const lines=t=>[...new Set(t.split('\n').map(l=>l.replace(/\s+/g,' ').trim()).filter(l=>/[\p{L}\p{N}]/u.test(l)))];
 const was=lines(before.text),now=lines(after.text);
 const part=(label,list)=>{if(!list.length)return '';const cut=l=>l.length>60?l.slice(0,59)+'…':l;return `${label}: ${list.slice(0,READ_MAX).map(cut).join(', ')}${list.length>READ_MAX?` +${list.length-READ_MAX} more`:''}`;};
 const gone=part('no longer shown',was.filter(l=>!now.includes(l))),added=part('newly shown',now.filter(l=>!was.includes(l)));
 return gone||added?`What the browser read: ${[gone,added].filter(Boolean).join(' · ')}`:'';
}
// Where the checks in a new draft came from, counted from the kept rows' own sources, for the editor's heading.
// Checks the person typed are never called suggested; ReadyCheck's demo store is named only for its example checks.
const ORIGINS=[['ticket','from the ticket'],['ai','drafted by Claude'],['agent','from your coding agent'],['added','added by you'],['saved','saved earlier'],['example','examples from ReadyCheck’s demo store']];
export function draftOrigin(rows=[]){
 const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
 const kind=r=>r?.ai?'ai':['ticket','agent','saved','example'].includes(r?.source)?r.source:'added';
 const counts={};for(const r of Array.isArray(rows)?rows:[])counts[kind(r)]=(counts[kind(r)]??0)+1;
 const parts=ORIGINS.filter(([k])=>counts[k]),total=parts.reduce((n,[k])=>n+counts[k],0);
 if(!total)return {title:'No checks yet',lead:'',mine:false};
 if(parts.length>1)return {title:`${plural(total,'check')}: ${parts.map(([k,w])=>`${counts[k]} ${w}`).join(', ')}`,lead:'Each check says where it came from.',mine:false};
 const [k]=parts[0],n=counts[k],come=n===1?'It comes':'They come';
 return ({
  added:{title:n===1?'1 check you added':`${n} checks you added`,lead:n===1?'You wrote this check.':'You wrote these checks.',mine:true},
  ticket:{title:`We drafted ${plural(n,'check')} from the ticket`,lead:`${come} from the ticket.`,mine:false},
  ai:{title:`Claude drafted ${plural(n,'check')} for you`,lead:`${come} from the ticket and your preview page.`,mine:false},
  agent:{title:`${plural(n,'check')} suggested by your coding agent`,lead:`${come} from your coding agent.`,mine:false},
  saved:{title:plural(n,'saved check'),lead:`${n===1?'It was':'They were'} saved earlier.`,mine:false},
  example:{title:`${plural(n,'example check')} from ReadyCheck’s demo store`,lead:`${come} from ReadyCheck’s demo store, not from this ticket.`,mine:false}
 })[k];
}
// Failed first, then what could not be confirmed, then passed. Order within a group is kept.
const RESULT_ORDER={FAILED:0,BLOCKED:1,INCONCLUSIVE:2,PASSED:3};
export function orderResults(rows=[]){
 return rows.map((r,i)=>[r,i]).sort((a,b)=>(RESULT_ORDER[a[0].status]??2)-(RESULT_ORDER[b[0].status]??2)||a[1]-b[1]).map(([r])=>r);
}
// "1 failed, 1 could not be confirmed, 4 passed". Groups with nothing in them are left out.
export function resultCounts(rows=[]){
 const n=st=>rows.filter(r=>r.status===st).length;
 return [n('FAILED')?`${n('FAILED')} failed`:'',n('BLOCKED')?`${n('BLOCKED')} blocked`:'',n('INCONCLUSIVE')?`${n('INCONCLUSIVE')} could not be confirmed`:'',n('PASSED')?`${n('PASSED')} passed`:''].filter(Boolean).join(', ');
}
export function durationText(start,end){
 const ms=Date.parse(end)-Date.parse(start);
 if(!Number.isFinite(ms)||ms<0)return '';
 const s=Math.round(ms/1000);
 return s<60?`${s} s`:`${Math.floor(s/60)} min ${s%60} s`;
}
// The number people see: how many times checks were saved, up to and including this
// history entry (review/version.mjs). Approving keeps the number of the save it approved.
// With no history to count from, the number given is shown as it is.
export function checksVersion(history=[],revision=0){
 if(!Array.isArray(history)||!history.length)return Number.isInteger(revision)?revision:0;
 return checksVersionOf(history,revision);
}
// Results saved by the runner carry a summary such as
// "PASSED: 6/6 criteria verified; 0 failed, 0 blocked, 0 inconclusive." (runner/agent/protocol.mjs).
// Shown to people as "6 of 6 checks passed". Anything else is shown exactly as saved.
export function resultSummary(reason){
 const text=typeof reason==='string'?reason:'';
 const m=/^(?:PASSED|FAILED|BLOCKED|INCONCLUSIVE): (\d+)\/(\d+) criteria verified; (\d+) failed, (\d+) blocked, (\d+) inconclusive\.$/.exec(text.trim());
 if(!m)return text;
 const [passed,total,failed,blocked,inconclusive]=m.slice(1).map(Number);
 const rest=[failed?`${failed} failed`:'',blocked?`${blocked} blocked`:'',inconclusive?`${inconclusive} could not be confirmed`:''].filter(Boolean);
 return [`${passed} of ${total} ${total===1?'check':'checks'} passed`,...rest].join(', ');
}

// ---- Decisions the panel makes, kept here as pure functions so they can be tested. ----
// An approval allows a run for 24 hours (the backend refuses older ones when a run starts).
export const APPROVAL_HOURS=24;
export function approvalTooOld(at,now=Date.now()){const age=now-Date.parse(at);return !Number.isFinite(age)||age<0||age>APPROVAL_HOURS*3600000;}
// Where the checks run (the project's run target settings, in any mode) changed after the approval: the approval no longer covers a run.
// The one rule used by admission, the server's re-approve check, readiness, the panel and the board.
export const targetChangedSince=(target,at)=>Boolean(target?.changedAt)&&Date.parse(target.changedAt)>Date.parse(at);
// Why an approval can no longer start a run: `expired` (older than APPROVAL_HOURS, or unreadable) wins over `moved`.
export const approvalLapse=({at,target=null,now=Date.now()}={})=>{const expired=approvalTooOld(at,now);return {expired,moved:!expired&&targetChangedSince(target,at)};};
// An approval that can no longer start a run, so the same version may be approved again.
export const approvalLapsed=(input={})=>{const l=approvalLapse(input);return l.expired||l.moved;};
// A name an agent gave itself is always shown after "Suggested by agent:", so it cannot pass for a person or a role.
export const agentTag=name=>typeof name==='string'&&name.trim()?'Suggested by agent: '+name.trim():'Suggested by an agent';
// Add an agent's suggested sentences to the editor's rows. Returns true when at least one
// agent row is now in the list. A sentence with no exact text for a browser run to confirm
// (NOT_SEE, or free text) comes in unticked, by the same rule as a ticket line. When the
// ticket drafted the very same line, that row becomes the agent's row: ticket prose is not
// listed beside an agent's suggestions, and the suggestion must not vanish with it.
export function mergeAgentRows(rows,texts,agent,newId){
 let shown=false;
 for(const text of texts){
  const loose=ownWords(text),twin=rows.find(r=>r.text===text);
  if(!twin){rows.push({id:newId(),text,keep:!loose,optional:loose,source:'agent',agent,from:''});shown=true;}
  else if(twin.source==='ticket'&&loose){Object.assign(twin,{source:'agent',agent,keep:false,optional:true,hidden:false});shown=true;}
 }
 return shown;
}
// Why a run cannot start, if it cannot: one true reason, most fundamental first.
//  1. browser checks are switched off for the whole site;
//  2. this project's setup is not finished (the run would be refused);
//  3. the allowance is used.
// A setup problem is never reported as "no runs left". Returns null when a run can be asked for.
export function runBlock({judge=false,customer=false,allowance=null,customerPath=false,setupBlockers=[],boardLink=false,dayText=v=>String(v??'')}={}){
 if(judge)return null;
 if(allowance?allowance.executionEnabled!==true:!customer)return {kind:'paused',text:'Browser checks are switched off for this site. Your approved checks and saved results are kept.'};
 const blockers=customerPath&&Array.isArray(setupBlockers)?setupBlockers:[];
 if(blockers.some(r=>r.id==='runner'))return {kind:'connect',text:"Browser checks aren't connected for this project yet.",next:boardLink?'A Jira admin can connect them.':'A Jira admin can connect them on the ReadyCheck release board, in this project’s Apps menu.'};
 if(blockers.length)return {kind:'setup',text:String(blockers[0].detail??''),next:String(blockers[0].next??'')};
 if(customer)return null;
 const limit=allowance?.limit??0,monthly=allowance?.period==='UTC_MONTH';
 if(allowance?.billingStatus==='PENDING')return {kind:'billing',text:'Billing is still being confirmed, so no new runs are available yet. Saved results stay available.'};
 if(allowance?.scope==='SUBSCRIPTION')return {kind:'used',text:`No runs are left${monthly?' this month':''} on this site or on your shared subscription. Saved results stay available.`};
 if(monthly)return {kind:'used',text:`All ${limit} runs for this month are used. More are available on ${dayText(allowance.resetsAt)} (UTC). Saved results stay available.`};
 return {kind:'used',text:`All ${limit} free runs on this site are used. Saved results stay available.`};
}
// The single line under a Run button that can be pressed, from the allowance as the backend reports it.
export function allowanceLine({judge=false,customer=false,allowance=null,execution=null}={}){
 if(allowance&&(customer||!judge))return `${allowance.remaining??0} of ${allowance.limit??0} ${allowance.period==='UTC_MONTH'||allowance.scope==='SUBSCRIPTION'?'runs left this month':'free runs left'} on this Jira site. Each run uses one, even if it is interrupted.`;
 if(judge&&execution?.enabled){const n=execution.remaining??0;return `${n} ${n===1?'run':'runs'} left. Each run uses one, even if it is interrupted.`;}
 return '';
}
// Refusals that admission gives before anything is reserved. After one of these the Run
// button may be used again; after any other failure a run may already be reserved.
export function nothingWasStarted(message){
 return /Nothing was started|duplicate run of these checks on this build|need a current approval|approved checks changed|preview address changed/.test(String(message??''));
}
export const isDuplicateRun=message=>/duplicate run of these checks on this build/.test(String(message??''));

// ---- Checks loaded from ReadyCheck's demo store ----
// A saved version made from "Try it on ReadyCheck’s demo store" carries checksFrom:'EXAMPLES' (review/service.mjs).
// Older entries have no mark and read as the person's own checks.
export const checksFromExamples=current=>current?.checksFrom==='EXAMPLES';
export const EXAMPLES_BUTTON='Try it on ReadyCheck\u2019s demo store';
export const EXAMPLES_NOTE='These checks are for ReadyCheck\u2019s demo catalogue, not this ticket.';
// The first step of the panel's chain. Example checks never read as a match with the ticket.
// `partly`: some ticket criteria were saved as not covered by a check, so the ticket is not shown as matched.
// `ai`: the checks were accepted from an AI draft. Never shown as a plain match: a person reviewed what Claude drafted.
export function ticketStep({stale=false,examples=false,partly=false,ai=false}={}){
 if(stale)return {text:'Ticket edited',cls:'is-warn'};
 if(examples)return {text:'Example checks',cls:''};
 if(partly)return {text:'Ticket partly covered',cls:''};
 if(ai)return {text:AI_CHAIN,cls:''};
 // The ticket text is the one the checks were saved against. That is all this step claims: it says nothing about
 // whether the checks cover every criterion (coverageNote says that separately).
 return {text:'Ticket unchanged',cls:'is-ok'};
}

// ---- "What to do" after a result that did not pass ----
// Codes that say the check itself could not be tried as written; the preview is not to blame.
const CHECK_SIDE=new Set(['RESULT_ALREADY_SHOWN','STARTING_STATE_NOT_ESTABLISHED','CRITERION_NEEDS_OBSERVABLE_REQUIREMENT','TEXT_NOT_SHOWN_BEFORE']);
// True when the run was not confirmed (not failed) and every check that did not pass was not confirmed
// for a reason on the check's side: a check-side code, or a plain sentence with no exact text to try.
export function checkSideOnly(verdict,rows){
 if(verdict!=='INCONCLUSIVE'||!Array.isArray(rows)||!rows.length)return false;
 const open=rows.filter(r=>r?.status!=='PASSED');
 return open.length>0&&open.every(r=>r.status==='INCONCLUSIVE'&&(CHECK_SIDE.has(r.code)||ownWords(r.criterion)));
}
// A changed check is a new checks version. Admission (customer/admission.mjs) keys a hosted run on the checks
// version and the build, an own-runner run on the approval, and a GitHub Actions run on the approval, so the
// edited, newly approved checks may run on the same build.
export function checkSideAdvice(rows=[]){
 const n=rows.filter(r=>r?.status!=='PASSED').length;
 return n===1?'Edit the check that could not be confirmed, approve it, then run again. The changed check can run on the same build.'
  :'Edit the checks that could not be confirmed, approve them, then run again. The changed checks can run on the same build.';
}

// ---- Saved evidence lines and stop reasons, in plain words ----
// "PASSED: See "3 products" [observation 0] 3 products" is shown as "Passed: The page shows “3 products”".
// What was seen is added only when it says something the check does not. Anything else is returned as saved.
export function evidenceLine(line){
 const text=String(line??'');
 const m=/^(PASSED|FAILED|BLOCKED|INCONCLUSIVE): ([\s\S]+?) \[observation \d+\] ?([\s\S]*?)(?: \[([A-Z_]+)\])?$/.exec(text);
 if(!m)return text;
 const [,status,criterion,seenRaw,raw]=m,seen=seenRaw.trim(),code=shownCode(criterion,raw,seen),shape=parseCheck(criterion.trim());
 const sawUseful=seen&&!(status==='PASSED'&&(goneKind(shape.kind)||shape.see&&sameText(shape.see,seen)));
 const why=code?whyFor(criterion,code):'';
 return `${resultLabel(status)}: ${friendlyCheck(criterion)}${sawUseful?` \u00B7 Saw “${seen}”`:''}${why?'. '+why:''}`;
}
// The saved "Execution stopped: ..." lines are the runner's own words; they belong under "Technical details".
export const isStopLine=line=>typeof line==='string'&&line.startsWith('Execution stopped');

// ---- Release board: a ticket whose browser run was not confirmed ----
// The backend files it under NEEDS_BROWSER with "approved, not run". It did run, so the board shows it as its own
// state, NOT_CONFIRMED. A quick page check is not a browser run and keeps its bucket. Stored data is unchanged.
export function boardState(row){
 return row?.bucket==='NEEDS_BROWSER'&&row.latestVerdict==='INCONCLUSIVE'&&row.latestMode!=='FORGE_INSTANT_PREVIEW'?'NOT_CONFIRMED':row?.bucket;
}
// The board's counts with not-confirmed tickets taken out of "approved, not run".
export function boardCounts(counts={},rows=[]){
 const notConfirmed=(Array.isArray(rows)?rows:[]).filter(r=>boardState(r)==='NOT_CONFIRMED').length;
 return {...counts,notConfirmed,needsBrowser:Math.max(0,(counts.needsBrowser??0)-notConfirmed)};
}
// ---- Acceptance criteria written in plain words (review/ticket-draft.mjs ticketCriteria) ----
// The panel lists them so each can be turned into a check. They are never saved as checks themselves.
const criteriaCount=n=>n===1?'1 acceptance criterion':`${n} acceptance criteria`;
export const criteriaIntro=n=>`This ticket has ${criteriaCount(n)} in plain words. Turn each one into a check the browser can confirm.`;
export const CRITERION_BUTTON='Make this a check';
export const CRITERION_DONE='Check added';
export const CRITERION_FROM='From the ticket:';
export const CRITERIA_CUT='Only the first 12 criteria are listed.';
export const NOT_COVERED_TITLE='Not covered by a check';
export const NOT_COVERED_NOTE='ReadyCheck will not check these. Approving is still allowed.';
export const openCriteriaNote=n=>n===1
 ?'1 criterion is not a check yet. It stays listed as not covered; you can still approve.'
 :`${n} criteria are not checks yet. They stay listed as not covered; you can still approve.`;
// For the draft header while some criteria are still open.
export const openCriteriaHead=n=>n===1?'1 criterion below is not a check yet.':`${n} criteria below are not checks yet.`;
export const notCheckedLine=n=>n===1?'1 ticket criterion was not checked.':`${n} ticket criteria were not checked.`;
// Saved beside the checks (review/service.mjs cleanNotCovered). Older entries have none.
export const notCoveredOf=current=>Array.isArray(current?.notCovered)?current.notCovered.filter(t=>typeof t==='string'&&t.trim()):[];

// ---- AI draft checks (review/ai-draft.mjs). Shown only when the site has them switched on. ----
export const checksFromAi=current=>current?.checksFrom==='AI_DRAFT';
export const isAiDraft=suggestion=>suggestion?.checksFrom==='AI_DRAFT';
export const AI_BUTTON='Draft checks with AI';
export const AI_NOTE='Sends this ticket\u2019s text and the visible text of your preview page to Claude Sonnet (Anthropic) to suggest checks. Nothing runs until you approve.';
export const aiLeftLine=n=>n===1?'1 AI draft left for this ticket version.':`${n} AI drafts left for this ticket version.`;
export const AI_PENDING='Drafting checks from your preview\u2026 This takes up to a minute.';
export const AI_TIMED_OUT='The draft did not arrive within 3 minutes. Refresh the panel later to see if it finished, or write the checks yourself.';
export const AI_FAILED_LEAD='No AI draft this time.';
export const AI_TAG='AI draft';
export const AI_CHAIN='AI draft \u00b7 reviewed by you';
export const AI_UNSURE_TITLE='Could not draft';
export const AI_UNSURE_NOTE='Claude could not match these to your preview page. Make a check yourself, or leave them out.';
export const AI_STALE='The AI draft was made for an older version of this ticket text, so it is not shown.';
export const aiSourceLine=t=>'From the ticket: '+String(t??'').trim();
// Starting text and control named in an open question, in quotes, so the builder can start from them.
// 'From "Cart (0)", what does clicking "Apply" show?' -> {before:'Cart (0)',control:'Apply'}. Nothing is guessed.
export function questionPrefill(q){
 const t=String(q??'').replace(/[\u201C\u201D]/g,'"');
 const before=/\bfrom\s+(?:the\s+page\s+showing\s+)?"([^"\n]{1,200})"/i.exec(t)?.[1]?.trim()??'';
 const control=/\bclick(?:s|ing|ed)?\s+(?:on\s+)?(?:the\s+)?"([^"\n]{1,200})"/i.exec(t)?.[1]?.trim()??'';
 return {...(before?{before}:{}),...(control?{control}:{})};
}

// ---- "Make this a check": what the builder can start from ----
// Only words the ticket author put in quotes are filled in: a check passes on an exact line of page text,
// so nothing is guessed from prose. A click names its control after "click"; the rest fill in order.
export function criterionPrefill(text,kind){
 const t=String(text??'').replace(/[“”]/g,'"');
 const quotes=[...t.matchAll(/"([^"\n]{1,200})"/g)].map(m=>m[1].trim()).filter(Boolean);
 if(!quotes.length)return {};
 if(kind==='SEE')return {text:quotes[0]};
 const control=/\b(?:click|press|tap|select|choose)(?:s|es|ed|ing)?\s+(?:on\s+)?(?:the\s+)?"([^"\n]{1,200})"/i.exec(t)?.[1]?.trim()??'';
 const rest=quotes.filter(q=>q!==control);
 if(kind==='CLICK_THEN_SEE'){const out={};if(control)out.control=control;if(rest.length===1)out.after=rest[0];else if(rest.length>=2){out.before=rest[0];out.after=rest[rest.length-1];}return out;}
 if(kind==='FILL_THEN_SEE'){const out={};if(rest[0])out.value=rest[0];if(rest.length>1)out.after=rest[rest.length-1];return out;}
 return {};
}
export const CRITERION_EXACT_HINT='Type the words exactly as they appear on one line of the page. Open the preview to copy them.';
// Criteria a browser run cannot confirm: they ask a person to test something (keyboard, screen reader, a device, timing, an email).
const NEEDS_PERSON=/\b(?:keyboard|screen ?reader|accessib\w*|a11y|manual(?:ly)?|by hand|on (?:a |an )?(?:phone|mobile device|tablet|iphone|android)|load(?:s|ing)? (?:in|within|under)|performance|email (?:is |gets |will be )?sent|receives? an email|log (?:anything|a bug|bugs)|exploratory)\b/i;
export const needsPerson=text=>NEEDS_PERSON.test(String(text??''));
export const NEEDS_PERSON_TAG='Needs a person';
export const NEEDS_PERSON_NOTE='A browser check cannot confirm this. It stays listed as not covered, so nobody reads a pass as covering it.';

// ---- What a passed result covers ----
// The ticket's acceptance criteria are read again from its current text. When the saved version did not record which
// criteria have no check, the panel says plainly that the run proved the approved checks, not every line of the ticket.
export const coverageNote=(hasPlainCriteria,checks)=>{
 if(!hasPlainCriteria)return '';
 const k=Number(checks)||0;
 return `This pass covers the ${k===1?'1 approved check':`${k} approved checks`}, not every line of the ticket. Make sure each acceptance criterion in the ticket has a check.`;
};
// ---- The ticket names a different preview than the one ReadyCheck tests ----
const hostOfUrl=u=>{try{return new URL(String(u??'')).host.toLowerCase();}catch{return '';}};
export function previewMismatch(ticketPreviews,testedUrl){
 const tested=hostOfUrl(testedUrl);if(!tested)return null;
 const named=(Array.isArray(ticketPreviews)?ticketPreviews:[]).map(p=>hostOfUrl(p?.url)).filter(Boolean);
 if(!named.length||named.includes(tested))return null;
 return {ticket:named[0],tested,text:`This ticket mentions ${named[0]}. Runs open the project’s preview site instead: ${tested}. To test the ticket’s address, change the preview in Setup on the release board.`};
}
export const RUNNING_NOTE='Most runs take 1 to 3 minutes: the browser reads the whole page before and after every click or typed value. The result appears here on its own; you can leave this page.';
