import {cleanText,normaliseCheck,SENSITIVE_FIELD} from '../review/check-shapes.mjs';
// AI draft checks: keep only what the real start page and the ticket support. Pure: no I/O.
// The model saw untrusted ticket text, so its output is untrusted too. Every kept check is rebuilt from
// parts that are either on the start page (SEE, BEFORE, CONTROL, FIELD) or quoted from the ticket
// (AFTER, VALUE, NOT_SEE text). A check that fails becomes an open question written here from a fixed
// sentence (DRAFT_QUESTION_PATTERNS). The model's own openQuestions are discarded: its free text never reaches
// a person. A question can only quote page text or ticket text, which the ticket's author could write anyway.
export const MAX_DRAFT_CHECKS=12,MAX_DRAFT_QUESTIONS=8,MAX_SNAPSHOT_TEXT=8000,MAX_SNAPSHOT_CONTROLS=40;
// The Sonnet gateway refuses a body over 21000 UTF-8 bytes (runner/vps/draft_guard.py DRAFT_CONTEXT_LIMIT). Its fixed
// prompt, schema and wrapping take under 4000 of those; 5000 are kept back. Text is measured as the gateway sends it:
// JSON inside a JSON string, so quotes and line breaks count twice. runner/vps/test_draft_guard.py repeats this rule.
export const DRAFT_BODY_BYTES=21000,DRAFT_PROMPT_OVERHEAD=5000;
const sentBytes=v=>Buffer.byteLength(JSON.stringify(JSON.stringify(v)));
export const snapshotBudget=(criteria,summary)=>DRAFT_BODY_BYTES-DRAFT_PROMPT_OVERHEAD-sentBytes({criteria,summary});
const ORDER={SEE:0,CLICK_THEN_SEE:1,FILL_THEN_SEE:2,NOT_SEE:3};
const FIELDS={SEE:['see'],NOT_SEE:['text'],CLICK_THEN_SEE:['before','control','after'],FILL_THEN_SEE:['before','field','value','after']};
const q=v=>`"${v}"`;
// A criterion that describes a change ("goes back to zero", "updates", "goes away") cannot be proved by text on the start page:
// such a check would pass before anything happens. It becomes the question that asks for the click instead.
export const CHANGE_WORDS=/\b(?:go(?:es)? back|go(?:es)? away|chang(?:e|es|ed)|updat(?:e|es|ed)|becom(?:e|es)|disappear(?:s|ed)?|no longer|after(?:wards)?)\b/i;
// Every question this file writes, and nothing else. Jira re-checks stored questions against these (review/ai-draft.mjs).
const N='Criterion \\d{1,2}: ',Q='"[^"\\n]{1,300}"';
export const DRAFT_QUESTION_PATTERNS=Object.freeze([
 N+'what exact words should a check look for\\?',
 N+'what exact words should the start page show\\?',
 N+`the start page does not show ${Q}\\. Where should it appear\\?`,
 N+'what exact words must never show\\?',
 N+'which words on the start page show where the click starts\\?',
 N+`the start page has no control named ${Q}\\. Which control should be clicked\\?`,
 N+'which control on the start page should be clicked\\?',
 `After clicking ${Q}, what new words should show\\? ${Q} is already on the start page\\.`,
 `After clicking ${Q}, what exact words should show\\?`,
 N+`two clicks start from ${Q}\\. Which one should be checked\\?`,
 N+'which words on the start page show where the typing starts\\?',
 N+'which field on the start page should be typed into\\?',
 N+`what exact value should be typed into ${Q}\\?`,
 `After typing into ${Q}, what new words should show\\? ${Q} is already on the start page\\.`,
 `After typing into ${Q}, what exact words should show\\?`
].map(p=>new RegExp('^'+p+'$')));
export const isDraftQuestion=v=>typeof v==='string'&&v.length<=700&&DRAFT_QUESTION_PATTERNS.some(r=>r.test(v));
// The model may wrap its JSON in a Markdown fence or a sentence. Only the outermost {...} is read.
export function parseDraftOutput(output){
 if(typeof output!=='string')return output;
 const text=output.trim().replace(/^```[A-Za-z]*\s*/,'').replace(/\s*```$/,'');
 const start=text.indexOf('{'),end=text.lastIndexOf('}');
 if(start<0||end<=start)throw Error('DRAFT_OUTPUT_INVALID');
 try{return JSON.parse(text.slice(start,end+1));}catch{throw Error('DRAFT_OUTPUT_INVALID');}
}
// The page as one string of visible text, and its controls by action.
export function snapshotIndex(snapshot){
 const text=cleanText(typeof snapshot?.text==='string'?snapshot.text:'');
 const controls=(Array.isArray(snapshot?.controls)?snapshot.controls:[]).filter(c=>c&&typeof c.name==='string'&&Array.isArray(c.actions));
 const names=action=>new Set(controls.filter(c=>c.actions.includes(action)).map(c=>cleanText(c.name)).filter(Boolean));
 return {text,click:names('click'),fill:names('fill')};
}
export function groundDraft({output,snapshot,criteria,summary=''}){
 const parsed=parseDraftOutput(output);
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||!Array.isArray(parsed.checks))throw Error('DRAFT_OUTPUT_INVALID');
 const page=snapshotIndex(snapshot);
 const ticket=[summary,...(Array.isArray(criteria)?criteria:[])].filter(t=>typeof t==='string').map(cleanText).filter(Boolean);
 const onPage=s=>s.length>=2&&page.text.includes(s);
 const inTicket=s=>s.length>=1&&ticket.some(t=>t.includes(s));
 const kept=[],questions=[],seen=new Set(),clickFrom=new Set();
 const ask=text=>{if(text&&!questions.includes(text))questions.push(text);};
 for(const item of parsed.checks.slice(0,MAX_DRAFT_CHECKS*2)){
  if(!item||typeof item!=='object'||!Object.hasOwn(FIELDS,item.kind))continue;
  const kind=item.kind,n=item.criterion;
  const label=Number.isInteger(n)&&n>=1&&n<=criteria.length?`Criterion ${n}: `:'';
  if(!label)continue; // Without its criterion a check has no source: dropped.
  const raw=FIELDS[kind].map(f=>item[f]);
  if(raw.some(v=>typeof v!=='string'||v.length>300)){ask(label+'what exact words should a check look for?');continue;}
  const [a,b,c,d]=raw.map(cleanText);
  let reason='';
  if(kind==='SEE'&&CHANGE_WORDS.test(criteria[n-1]??''))reason=`${label}which control on the start page should be clicked?`;
  else if(kind==='SEE'){if(!onPage(a))reason=inTicket(a)?`${label}the start page does not show ${q(a)}. Where should it appear?`:`${label}what exact words should the start page show?`;}
  else if(kind==='NOT_SEE'){if(!inTicket(a)||onPage(a))reason=`${label}what exact words must never show?`;}
  else if(kind==='CLICK_THEN_SEE'){
   if(!onPage(a))reason=`${label}which words on the start page show where the click starts?`;
   else if(!page.click.has(b))reason=inTicket(b)?`${label}the start page has no control named ${q(b)}. Which control should be clicked?`:`${label}which control on the start page should be clicked?`;
   else if(onPage(c))reason=`After clicking ${q(b)}, what new words should show? ${q(c)} is already on the start page.`;
   else if(!inTicket(c))reason=`After clicking ${q(b)}, what exact words should show?`;
   else if(clickFrom.has(a))reason=`${label}two clicks start from ${q(a)}. Which one should be checked?`;
  }else{
   if(!onPage(a))reason=`${label}which words on the start page show where the typing starts?`;
   else if(!page.fill.has(b)||SENSITIVE_FIELD.test(b))reason=`${label}which field on the start page should be typed into?`;
   else if(c&&!inTicket(c))reason=`${label}what exact value should be typed into ${q(b)}?`;
   else if(onPage(d))reason=`After typing into ${q(b)}, what new words should show? ${q(d)} is already on the start page.`;
   else if(!inTicket(d))reason=`After typing into ${q(b)}, what exact words should show?`;
  }
  if(reason){if(isDraftQuestion(reason))ask(reason);else ask(label+'what exact words should a check look for?');continue;}
  let check;
  try{check=normaliseCheck(kind==='CLICK_THEN_SEE'?{kind,from:a,click:b,see:c}:kind==='FILL_THEN_SEE'?{kind,from:a,fill:b,with:c,see:d}:{kind,text:a});}
  catch{ask(`${label}what exact words should a check look for?`);continue;}
  if(seen.has(check.text))continue;
  seen.add(check.text);if(kind==='CLICK_THEN_SEE')clickFrom.add(a);
  kept.push({...check,criterion:n});
 }
 // parsed.openQuestions (the model's own free text) is deliberately never read.
 const checks=kept.map((c,i)=>({c,i})).sort((x,y)=>ORDER[x.c.kind]-ORDER[y.c.kind]||x.i-y.i).map(x=>x.c).slice(0,MAX_DRAFT_CHECKS);
 return {checks,openQuestions:questions.slice(0,MAX_DRAFT_QUESTIONS)};
}
// The snapshot the model sees and the validator checks against: the same bounded copy, cut to a byte budget
// (controls first, to half of it, then the text) so a page in any script fits the gateway's limit.
export function boundedSnapshot(observation,budget=DRAFT_BODY_BYTES-DRAFT_PROMPT_OVERHEAD){
 let controls=(Array.isArray(observation?.controls)?observation.controls:[]).filter(c=>c&&typeof c.name==='string'&&c.name.trim()&&Array.isArray(c.actions)&&c.actions.length&&c.actions.every(a=>a==='click'||a==='fill')).slice(0,MAX_SNAPSHOT_CONTROLS)
  .map((c,i)=>({id:'c'+i,role:String(c.role||'button').slice(0,40)||'button',name:c.name.trim().slice(0,120),actions:[...c.actions]}));
 while(controls.length&&sentBytes({text:'',controls})>budget/2)controls=controls.slice(0,-1);
 const text=String(observation?.text??'').slice(0,MAX_SNAPSHOT_TEXT);
 let lo=0,hi=text.length;
 while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(sentBytes({text:text.slice(0,mid),controls})<=budget)lo=mid;else hi=mid-1;}
 let cut=text.slice(0,lo);if(/[\uD800-\uDBFF]$/.test(cut))cut=cut.slice(0,-1); // Never end on half a character.
 return {text:cut,controls};
}
