// Draft checks from ticket text. Pure and deterministic: no I/O, no model, no network.
// The only source of a check's content is text the ticket author put in double quotes.
// Each quoted string is placed, unchanged, inside one of the fixed sentences the browser
// run can confirm (review/check-shapes.mjs). When a line cannot be read with confidence
// it is kept exactly as written, so the panel can label it as the person's own words.
import {cleanText,normaliseCheck,parseCheck,MAX_CHECKS} from './check-shapes.mjs';
import {needsPerson} from '../execution/presentation.mjs';
import {hasBehavior} from './behavior-intent.mjs';
import {previewCriterionKind} from './preview-plan.mjs';
const MAX_QUOTED=200,MAX_RAW=2000;
// One click-like action on a named control.
const ACTION=/\b(?:click(?:s|ed|ing)?|select(?:s|ed|ing)?|press(?:es|ed|ing)?|choos(?:e|es|ing)|chose|tap(?:s|ped|ping)?)\b/gi;
// Between the action word and the quoted control: only "on", "the" and one control noun.
const CONTROL_GAP=/^\s*(?:on\s+)?(?:the\s+)?(?:(?:button|link|tab|option|filter|checkbox|toggle|menu\s+item|item|icon|control)\s+)?$/i;
// Between the quoted control and the quoted outcome: a word that says the outcome is shown.
const OUTCOME=/\b(?:shows?|displays?|sees?|appears?|reads?|says?|lists?|reveals?|becomes?|(?:changes?|updates?|switches|goes)\s+(?:[\w-]+\s+){0,3}?to)\b/i;
const POSITIVE=/\b(?:shows?|shown|displays?|displayed|sees?|seen|appears?|reads?|says?|lists?|listed|reveals?|contains?|includes?|has|have|restores?|keeps?|visible)\b/gi;
const NEGATIVE=/\b(?:not|never|no\s+longer|cannot|without|unless|no|hid(?:e|es|den|ing)|disappear\w*|remov\w*|gone|missing|absent|instead\s+of|rather\s+than)\b|n['\u2019]t\b/gi;
// "does not show", "should never display": the negation governs the verb that follows it.
const NEGATED_VERB=/(?:\b(?:not|never|no\s+longer|cannot)|n['\u2019]t)\s+(?:[\w-]+\s+){0,2}?(?:shows?|shown|displays?|displayed|sees?|seen|appears?|reads?|says?|lists?|listed|reveals?|contains?|includes?|has|have|be\s+visible|visible)\b/gi;
// "… "Sold out" is not shown", "… "Camp Mug" disappears".
const AUX='(?:is|are|was|were|should|must|will|would|does|do|did|has|have|can|could)';
const NEGATED_AFTER=new RegExp(`^\\s*(?:(?:button|link|text|message|label|badge|banner|item|option|row|card)\\s+)?(?:${AUX}n['\u2019]t\\b|(?:${AUX}\\s+)?(?:(?:also|then|now)\\s+)?(?:not\\b|no\\s+longer\\b|never\\b|hidden\\b|gone\\b|removed\\b|missing\\b|absent\\b|disappears?\\b))`,'i');
// "is selected", "stays pressed": a state, not an action to perform.
const STATE_NOT_ACTION=/\b(?:is|are|was|be|been|stays?|remains?|already)\s+(?:selected|pressed|chosen|clicked|tapped)\b/gi;
const OTHER_FORM=/^(?:HTTP 200[.!]?|Has button "[^"]+"[.!]?)$/i;
const NO_CONSOLE_LINE=/^(?:(?:verify|ensure|confirm|check)\s+(?:that\s+)?)?(?:there\s+are\s+)?(?:no|zero|0)\s+(?:browser\s+)?(?:console|javascript|js)(?:\s+or\s+(?:javascript|js|page))?\s+errors?\.?$/i;
const NO_FAILED_REQ_LINE=/^(?:(?:verify|ensure|confirm|check)\s+(?:that\s+)?)?(?:there\s+are\s+)?(?:no|zero|0)\s+(?:failed|failing|4xx|5xx|4xx\/5xx)\s+(?:http\s+|network\s+|api\s+)?(?:requests?|responses?|calls?)\.?$/i;
const stripBullet=s=>s.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/,'').trim();
const lastIndex=(re,text)=>{let at=-1;for(const m of text.matchAll(re))at=m.index;return at;};
// Digits are the part of a label that changes ("3 products" -> "2 products").
const skeleton=text=>/\d/.test(text)?text.replace(/\d+/g,'#'):'';

function quotesOf(text){
 if((text.match(/"/g)??[]).length%2)return null;
 const out=[];
 for(const m of text.matchAll(/"([^"]*)"/g)){
  const inner=m[1];
  // Reject empty or padded content: an inch mark or a stray quote, not a quoted label.
  if(!inner||inner!==inner.trim()||inner.length>MAX_QUOTED)return null;
  out.push({text:inner,start:m.index,end:m.index+m[0].length});
 }
 return out;
}
// Is this quoted string said to be absent? Looks only at fixed cue words around it.
function negated(masked,quotes,i){
 const q=quotes[i];
 const before=masked.slice(0,q.start).replace(NEGATED_VERB,m=>'not'.padEnd(m.length,' '));
 if(lastIndex(NEGATIVE,before)>lastIndex(POSITIVE,before))return true;
 const stop=quotes[i+1]?.start??masked.length;
 return NEGATED_AFTER.test(masked.slice(q.end,stop));
}
// Conservative stop-list, tested on the line with its quoted text masked. A line that says
// something is absent, or that describes a change or a fix ("Replace "Buy" with …",
// "Previously it showed …"), does not say what the finished page shows, so no check is
// derived from it: it is kept as the person's own words.
const AVOID=new RegExp([
 String.raw`\b(?:not|never|cannot|no\s+longer|no\s+more|without|hidden|hide|removed?|gone|disappear\w*|dropped|stop(?:s|ped|ping)?|instead\s+of)\b`,
 String.raw`n['\u2019]t\b`,
 String.raw`\b(?:fix\w*|bugs?|replac\w*|renam\w*|chang\w*|previously|used\s+to|broken|wrongly|incorrectly)\b`,
 String.raw`\bfrom\b.*\bto\b`,
 String.raw`\b(?:error|issue|problem)s?\s+(?:where|when|that|in\s+which)\b`
].join('|'),'i');
// Returns the checks read from one line, each marked as exact or as prose kept as written.
function readLine(raw,seen){
 const keep=()=>[{check:raw.slice(0,MAX_RAW),prose:true}];
 const exact=check=>({check,prose:false});
 const text=cleanText(raw);
 // Already one of the exact forms (in any accepted spelling): keep it, in its strict canonical spelling.
 if(text&&['FILL_THEN_SEE','URL_CONTAINS','CLICK_THEN_URL','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS'].includes(parseCheck(text).kind))return [exact(normaliseCheck(text).text)];
 if(text&&(previewCriterionKind(text)!=='BROWSER_REQUIRED'||OTHER_FORM.test(text)))return [exact(text)];
 if(text&&NO_CONSOLE_LINE.test(text))return [exact('No console errors.')];
 if(text&&NO_FAILED_REQ_LINE.test(text))return [exact('No failed requests.')];
 const urlLine=/^(?:(?:verify|ensure|confirm|check)\s+(?:that\s+)?)?(?:the\s+)?(?:page\s+|browser\s+)?url\s+(?:contains|includes|matches)\s+"([^"\n]+)"\.?$/i.exec(text);
 if(urlLine)return [exact(normaliseCheck({kind:'URL_CONTAINS',path:urlLine[1]}).text)];
 if(!text.includes('"'))return keep();
 try{
  const known=normaliseCheck(text),shape=parseCheck(known.text);
  if(shape.kind==='SEE')note(seen,shape.see);
  if(shape.kind==='CLICK_THEN_SEE')move(seen,shape.see);
  return [exact(known.text)];
 }catch{}
 const quotes=quotesOf(text);
 if(!quotes?.length||/\?\s*$/.test(text))return keep();
 const masked=text.replace(/"[^"]*"/g,m=>'"'+'_'.repeat(m.length-2)+'"').replace(STATE_NOT_ACTION,m=>' '.repeat(m.length));
 const verbs=[...masked.matchAll(ACTION)];
 // Whatever an action line names may have been changed by its click, so later lines
 // cannot take it as text on the initial page.
 const prose=()=>{if(verbs.length)for(const q of quotes)move(seen,q.text);return keep();};
 if(needsPerson(text)||AVOID.test(masked)||quotes.some((_,i)=>negated(masked,quotes,i)))return prose();
 try{
  if(!verbs.length&&hasBehavior(text))return prose();
  if(!verbs.length)return quotes.map(q=>{const c=normaliseCheck({kind:'SEE',text:q.text}).text;note(seen,q.text);return exact(c);});
  // An action line is only rewritten when it is exactly: one action, its control, one outcome.
  if(verbs.length!==1||quotes.length!==2)return prose();
  const [control,after]=quotes,verb=verbs[0];
  if(verb.index>control.start||!CONTROL_GAP.test(masked.slice(verb.index+verb[0].length,control.start))||!OUTCOME.test(masked.slice(control.end,after.start)))return prose();
  // The runner needs BEFORE to be on the page before the click and AFTER not to be.
  // BEFORE is only known when a line stated the same label, with another number, as visible
  // on the initial page. A value that an earlier click produced is never used: the run
  // starts each check from the initial page. Without a BEFORE the line stays as written;
  // it is never reduced to a plain See of its outcome.
  const prior=seen.get(skeleton(after.text));
  const before=prior&&!prior.ambiguous&&!prior.moved&&prior.value&&prior.value!==after.text?prior.value:'';
  if(!before)return prose();
  const check=normaliseCheck({kind:'CLICK_THEN_SEE',from:before,click:control.text,see:after.text}).text;
  move(seen,after.text);
  return [exact(check)];
 }catch{return prose();}
}
// A label stated as visible on the initial page. Two different numbers for the same label
// means we do not know which one is on the page.
function note(seen,text){
 const k=skeleton(text);if(!k)return;
 const prior=seen.get(k);
 if(!prior)seen.set(k,{value:text,ambiguous:false,moved:false});
 else if(!prior.value)prior.value=text;
 else if(prior.value!==text)prior.ambiguous=true;
}
// A label that a click changed: from here on its value is no longer the initial page's.
function move(seen,text){
 const k=skeleton(text);if(!k)return;
 const prior=seen.get(k);
 if(prior)prior.moved=true;else seen.set(k,{value:'',ambiguous:false,moved:true});
}
// Returns parallel arrays: the drafted checks and, for each, the ticket line it came from.
// Exact checks come first, then lines kept as prose, and only then the cap, so prose
// can never crowd an exact check out of the list.
// `ticketCriteria` lists the ticket's acceptance criteria that gave no exact check, as written,
// so the panel can offer to turn each one into a check (ticketCriteriaOf below).
export function draftChecksFromTicket(description){
 const lines=String(description??'').split(/\r?\n+|\u2028|\u2029/).map(stripBullet).filter(Boolean);
 const seen=new Map(),found=[],exactLines=new Set();
 // A line without exact text is only offered when it can be a criterion: never a heading, and, when the
 // ticket has an acceptance-criteria section, only from that section (not the intro or other notes).
 const section=acSection(lines);
 const proseAllowed=i=>!headingOf(lines[i])&&(!section.hasAc||section.inAc.has(i));
 for(const [i,line] of lines.entries()){
  for(const {check,prose} of readLine(line,seen)){
   if(!prose)exactLines.add(i);
   if(prose&&!proseAllowed(i))continue;
   if(!check||found.some(f=>f.check===check))continue;
   found.push({check,prose,source:line.slice(0,MAX_RAW)});
  }
 }
 const ordered=[...found.filter(f=>!f.prose),...found.filter(f=>f.prose)].slice(0,MAX_CHECKS);
 return {criteria:ordered.map(f=>f.check),sources:ordered.map(f=>f.source),...ticketCriteriaOf(lines,exactLines)};
}
// ---- Acceptance criteria in plain words ----
// Jira's description arrives flattened (bullets lost), so a heading is a known title, a
// Markdown/wiki heading, or a short line ending in a colon.
const HEADING_MARK=/^(?:#{1,6}\s+|h[1-6]\.\s+)/i;
const AC_TITLE=/^(?:acceptance\s+criteria|acceptance\s+tests?|a\.?c\.?|criteria|done\s+when|definition\s+of\s+done)$/i;
const OTHER_TITLE=/^(?:notes?|technical\s+notes?|implementation(?:\s+notes)?|out\s+of\s+scope|background|context|description|design|dependencies|links?|resources|test(?:ing)?\s+notes|scope|summary|user\s+story|story|details|(?:open\s+)?questions|preview|problem|goal|why|steps\s+to\s+reproduce)$/i;
const title=line=>line.replace(HEADING_MARK,'').replace(/\*+|_{2,}/g,'').trim();
const words=text=>text.split(/\s+/).filter(Boolean).length;
function headingOf(line){
 const t=title(line),bare=t.replace(/\s*:\s*$/,'');
 if(AC_TITLE.test(bare))return 'AC';
 if(HEADING_MARK.test(line)||OTHER_TITLE.test(bare)||/:$/.test(t)&&words(bare)<=5)return 'OTHER';
 return '';
}
// "Acceptance criteria: the cart shows …" opens the section and is itself a criterion.
const INLINE_AC=/^(?:acceptance\s+criteria|a\.?c\.?)\s*:\s*(\S.*)$/i;
// Never a criterion: the preview address, a bare link, a question, a user story.
const NOT_CRITERION=/^preview\b.*https?:\/\/|^<?https?:\/\/\S+>?$|\?\s*$|^as\s+an?\s.+\bi\s+(?:want|need|can)\b/i;
// Which lines sit under an acceptance-criteria heading (or follow "Acceptance criteria: …").
function acSection(lines){
 const items=lines.map((line,i)=>({line,i,heading:headingOf(line),inline:INLINE_AC.exec(title(line))?.[1]??''}));
 const under=[],inAcSet=new Set();let inAc=false,hasAc=false;
 for(const it of items){
  if(it.inline){inAc=hasAc=true;under.push({...it,line:it.inline});inAcSet.add(it.i);continue;}
  if(it.heading){inAc=it.heading==='AC';hasAc||=inAc;continue;}
  if(inAc){under.push(it);inAcSet.add(it.i);}
 }
 return {items,under,hasAc,inAc:inAcSet};
}
function ticketCriteriaOf(lines,exactLines){
 const {items,under,hasAc}=acSection(lines);
 // Without an acceptance-criteria heading, every line that reads like a criterion counts.
 const pool=hasAc?under.filter(it=>words(it.line)>=2):items.filter(it=>!it.heading&&words(it.line)>=3);
 const out=[];
 for(const it of pool){
  const text=it.line.slice(0,MAX_RAW);
  if(exactLines.has(it.i)||NOT_CRITERION.test(text)||out.includes(text))continue;
  out.push(text);
 }
 return {ticketCriteria:out.slice(0,MAX_CHECKS),ticketCriteriaCut:out.length>MAX_CHECKS};
}
// Which tab of the check builder suits a criterion written in plain words. A guess from fixed words only.
const TYPE_WORDS=/\b(?:typ(?:e|es|ed|ing)|enter(?:s|ed|ing)?|fill(?:s|ed|ing)?|search(?:es|ed|ing)?)\b/i;
const CLICK_WORDS=/\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|select(?:s|ed|ing)?|open(?:s|ed|ing)?|add(?:s|ed|ing)?|remov(?:e|es|ed|ing)|tap(?:s|ped|ping)?|choos(?:e|es|ing)|chose)\b/i;
export function criterionKind(text){
 const t=String(text??'');
 return TYPE_WORDS.test(t)?'FILL_THEN_SEE':CLICK_WORDS.test(t)||hasBehavior(t)?'CLICK_THEN_SEE':'SEE';
}
