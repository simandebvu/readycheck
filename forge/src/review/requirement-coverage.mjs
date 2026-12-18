import {hasBehavior,impliedControl,relatedClick} from './behavior-intent.mjs';
import {isFixtureNote} from './requirement-notes.mjs';
// Pure, deterministic requirement splitting and obligation-level check mapping.
// Splits multi-sentence ticket descriptions into individual behaviors AND checks whether
// each sentence has multiple distinct obligations (named items, quoted values, or compound
// hide + count outcomes) so partial matches are labeled "Partly matched" with specific
// missing items — never overclaiming full coverage.
import {parseCheck,MAX_CHECKS} from './check-shapes.mjs';
import {manualReason,displayedPrice} from './manual-review.mjs';
import {needsPerson} from '../execution/presentation.mjs';

const MAX_RAW=2000;
const HEADING_MARK=/^(?:#{1,6}\s+|h[1-6]\.\s+)/i;
const AC_TITLE=/^(?:acceptance\s+criteria|acceptance\s+tests?|a\.?c\.?|criteria|done\s+when|definition\s+of\s+done)$/i;
const OTHER_TITLE=/^(?:notes?|technical\s+notes?|implementation(?:\s+notes)?|out\s+of\s+scope|background|context|description|design|dependencies|links?|resources|test(?:ing)?\s+notes|scope|summary|user\s+story|story|details|(?:open\s+)?questions|preview|problem|goal|why|steps\s+to\s+reproduce)$/i;
const INLINE_AC=/^(?:acceptance\s+(?:criteria|tests?)|a\.?c\.?|criteria|done\s+when|definition\s+of\s+done)\s*:\s*(\S.*)$/i;
export const NOT_CRITERION=/^preview\b.*https?:\/\/|^<?https?:\/\/\S+>?$|\?\s*$|^as\s+an?\s.+\bi\s+(?:want|need|can)\b/i;
const ABBREV=/(?:^|[\s(])(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|st|no|fig|approx|v\d+|[a-z])$/i;
const URL_TAIL=/https?:\/\/\S+$/i;

// Preserve the list signal even after removing Jira or Markdown decoration.
// A decimal amount at the start of a line is not an ordered-list marker.
const LIST_MARK=/^(?:[-*+•–—]\s+|\d+[.)](?!\d)\s*|\([a-z0-9]+\)\s+|[☐☑✓]\s*|\[[ xX]\]\s*)/i;
function ticketLine(raw){
 let line=raw.trim(),listed=false;
 while(LIST_MARK.test(line)){
  listed=true;
  line=line.replace(LIST_MARK,'').trimStart();
 }
 line=line.replace(/^(\*\*|__)(.+?)\1([.!:]?)$/,'$2$3');
 return {line,listed};
}
const titleOf=line=>line.replace(HEADING_MARK,'').replace(/\*+|_{2,}/g,'').trim();
const wordCount=text=>String(text??'').split(/\s+/).filter(Boolean).length;
const normQuotes=s=>String(s??'').replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g,'"').replace(/[\u2018\u2019]/g,"'").replace(/\s+/g,' ').trim();
const normKey=s=>normQuotes(s).toLowerCase();

function headingOf(line){
 const t=titleOf(line),bare=t.replace(/\s*:\s*$/,'');
 if(AC_TITLE.test(bare))return 'AC';
 if(HEADING_MARK.test(line)||OTHER_TITLE.test(bare)||/:$/.test(t)&&wordCount(bare)<=5)return 'OTHER';
 return '';
}

// Split a single paragraph into individual behavioral sentences while preserving
// quoted labels ("e.g. foo"), decimals ($80.00), abbreviations (e.g.), and URLs.
export function splitParagraphIntoBehaviors(paragraph){
 const text=normQuotes(paragraph);
 if(!text)return [];
 const parts=[];
 let start=0,inQuote=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(ch==='"'){inQuote=!inQuote;continue;}
  if(inQuote)continue;
  if((ch==='.'||ch==='!'||ch==='?')&&i+2<text.length&&/\s/.test(text[i+1])){
   const before=text.slice(start,i);
   const rest=text.slice(i+1).replace(/^\s+/,'');
   if(!rest)continue;
   if(ch==='.'&&(ABBREV.test(before)||URL_TAIL.test(before)||/\d$/.test(before)&&/^\d/.test(rest)))continue;
   const seg=text.slice(start,i+1).trim();
   if(seg){parts.push(seg);start=i+1;while(start<text.length&&/\s/.test(text[start]))start++;i=start-1;}
   continue;
  }
  if(ch===';'&&i+1<text.length&&!URL_TAIL.test(text.slice(start,i))){
   const left=text.slice(start,i).trim(),right=text.slice(i+1).trim();
   if(left&&right){
    parts.push(left);start=i+1;while(start<text.length&&/\s/.test(text[start]))start++;i=start-1;
   }
  }
 }
 const tail=text.slice(start).trim();
 if(tail)parts.push(tail);
 return parts.length?parts:[text];
}

function headingLevel(line){
 const mark=HEADING_MARK.exec(line)?.[0].trim();
 return mark?Number(mark[1])||mark.length:0;
}

// A Jira numbered item and a Markdown title may both start with "# ".
// Preserve directives, quoted labels and punctuated sentences as list items.
const WIKI_ITEM=/^# (?:.*["“”]|.*[.!?]$|(?:no|not|never|without|only|must|do not|avoid|prevent|show|see|hide|click)\b)/i;
const PLACEHOLDER=/^(?:nothing (?:here|yet)|no (?:description|criteria|requirements)(?: yet)?|tbd|n\/a)[.!]?$/i;

// Drafting and coverage share section boundaries. The drafter keeps ordinary
// multi-sentence lines together unless a short clause needs its own item.
export function ticketSections(description){
 const rows=String(description??'').split(/[\r\n\u2028\u2029]+/).map(ticketLine).filter(r=>r.line);
 const items=[];
 let hasAc=false,inAc=false,acLevel=0,intro=true;
 for(const row of rows){
  if(WIKI_ITEM.test(row.line)){
   row.listed=true;
   row.line=row.line.slice(2);
  }
  const inline=INLINE_AC.exec(row.line.replace(HEADING_MARK,'').replace(/^\*\*(acceptance criteria|ac):\*\*/i,'$1:'));
  const level=headingLevel(row.line);
  const heading=inline?'':headingOf(row.line);
  if(inline||heading==='AC'){
   inAc=hasAc=true;
   acLevel=level||1;
   if(!inline)continue;
  }else if(heading){
   // Nested topic headings group criteria. Explicit non-criteria sections
   // always end the scope, as does a sibling or higher-level heading.
   const name=titleOf(row.line).replace(/:$/,'').trim();
   if(OTHER_TITLE.test(name)||(level&&level<=acLevel))inAc=false;
   continue;
  }
  const line=inline?ticketLine(inline[1]).line:row.line;
  if(!line||PLACEHOLDER.test(line))continue;
  const label=intro&&!row.listed&&!inAc&&UI_TITLE.test(line)&&rows.length>1;
  if(!label)intro=false;
  const parts=splitParagraphIntoBehaviors(line);
  if(parts.length>1&&parts.some(part=>wordCount(part)<3)){
   for(const part of parts)items.push({line:part,parts:[part],inAc,label:false});
  }else items.push({line,parts,inAc,label});
 }
 return items.filter(it=>!hasAc||it.inAc);
}

// Only known introductory UI labels are metadata. Never infer scope from
// word count. Explicit list items and acceptance criteria outrank labels.
const UI_TITLE=/^(?:heading|catalog(?:ue)?|cart|checkout|search|login|profile|(?:empty|loading|error|initial) state)$/i;

export function splitTicketRequirements(description){
 const pool=ticketSections(description).filter(it=>!it.label);
 const out=[],seen=new Set();
 let truncated=false;
 for(const it of pool){
  for(const seg of it.parts){
   if(seg.length>MAX_RAW)truncated=true;
   const clean=seg.slice(0,MAX_RAW).trim();
   const k=normKey(clean);
   if(!clean||isFixtureNote(clean)||NOT_CRITERION.test(clean)||!/[\p{L}\p{N}]/u.test(clean)||headingOf(clean)||seen.has(k))continue;
   seen.add(k);
   out.push(clean);
  }
 }
 return {requirements:out.slice(0,MAX_CHECKS),cut:truncated||out.length>MAX_CHECKS};
}

// ---- Conservative check-to-requirement matching & obligation extraction ----
const ACTION_REQ=/\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|tap(?:s|ped|ping)?|select(?:s|ed|ing)?|choos(?:e|es|ing)|chose|toggl(?:e|es|ed|ing)|filter(?:s|ed|ing)?|clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|uncheck(?:s|ed|ing)?|undo|remov(?:e|es|ed|ing)|delet(?:e|es|ed|ing)|add(?:s|ed|ing)?|submit(?:s|ted|ting)?|typ(?:e|es|ed|ing)|enter(?:s|ed|ing)?|fill(?:s|ed|ing)?|search(?:es|ed|ing)?|open(?:s|ed|ing)?|clos(?:e|es|ed|ing)|switch(?:es|ed|ing)?|apply|applies|applied|applying)\b/i;
// Strip quoted UI labels before interpreting polarity. "Never" is a duration
// claim, which a single observation after a click cannot establish.
const NEGATED_VISIBILITY=/\b(?:not|cannot|can't|doesn't|don't|shouldn't|mustn't|won't)\s+(?:show|display|reveal|appear|be\s+(?:shown|visible|displayed|revealed))\b/i;
function unsupportedProhibition(text){
 const prose=normQuotes(text).replace(/"[^"]*"/g,'""');
 // Consume only negations that extractObligations binds to a specific label.
 // An unknown negative clause must not inherit a positive quoted outcome.
 const remainder=prose
  .replace(/\b(?:not|cannot|\w+n't)\s+(?:show|display|reveal)\s+""/gi,' ')
  .replace(/""\s+(?:(?:should|must|will|does|do|is|are)\s+)?(?:not|cannot|\w+n't)\s+(?:appear|be\s+(?:shown|visible|displayed|revealed)|displayed|shown|visible|revealed)\b/gi,' ');
 return /\b(?:never|not|cannot|\w+n't|leaves? out|keeps? hidden)\b/i.test(remainder);
}
const HIDE_REQ=/\b(?:hid(?:e|es|den|ing)|remov(?:e|es|ed|ing)|disappear(?:s|ed|ing)?|no\s+longer|gone|absent|not\s+shown|not\s+visible|exclud(?:e|es|ed|ing)|omit(?:s|ted|ting)?|without)\b/i;
const CLEAR_REQ=/\b(?:clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|uncheck(?:s|ed|ing)?|undo|all\s+products|full\s+(?:catalogue|catalog|list)|back\s+to\s+(?:all|\d+))\b/i;
const CONSOLE_ERR_REQ=/\b(?:no|zero|0)\s+(?:browser\s+)?(?:console|javascript|js|page|runtime)(?:\s+or\s+(?:javascript|js|page))?\s+errors?\b/i;
const FAILED_REQ_REQ=/\b(?:no|zero|0)\s+(?:failed|failing|broken|4xx|5xx|4xx\/5xx)\s+(?:http\s+|network\s+|api\s+)?(?:requests?|responses?|calls?)\b/i;
const URL_PATH_REQ=/(?:url\s+(?:contains|includes|matches|changes\s+to|is)|navigates?\s+to|opens?|redirects?\s+to|lands?\s+on)\s+["`']?(\/[A-Za-z0-9._~/?=&%-]+)["`']?/i;
const CONTROL_BEFORE_QUOTE=/\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|tap(?:s|ped|ping)?|select(?:s|ed|ing)?|choos(?:e|es|ing)|chose|toggl(?:e|es|ed|ing)|fill(?:s|ed|ing)?)\s+(?:on\s+)?(?:the\s+)?(?:(?:button|link|tab|option|filter|checkbox|toggle|field|input|control)\s+)?$/i;

function unquotedNorm(text){
 return normQuotes(text).replace(/"/g,'').toLowerCase();
}
function mentions(reqPlain,phrase){
 const p=unquotedNorm(phrase);
 if(!p||p.length<2)return false;
 const idx=reqPlain.indexOf(p);
 if(idx<0)return false;
 const before=idx>0?reqPlain[idx-1]:' ';
 const after=idx+p.length<reqPlain.length?reqPlain[idx+p.length]:' ';
 return !/[a-z0-9]/.test(before)&&!/[a-z0-9]/.test(after);
}

const GENERIC_ITEM=/^(?:the|a|an|all|some|any|each|every|other|initial|current|matching|available|visible|remaining|filtered|new|old|all\s+three|all\s+\d+|a\s+count|count|list|catalogue|catalog|page|screen|products?|items?|results?|button|link|filter|text|message|details?)$/i;
function cleanObligationLabel(raw){
 return normQuotes(raw).replace(/^["']|["']$/g,'').replace(/^(?:and|or|plus|with|including|count\s+of|a\s+count\s+of|the\s+count\s+of|total\s+of)\s+/i,'').replace(/[.,;:!?]+$/,'').trim();
}
function isPlausibleItem(label){
 if(!label||label.length<2||label.length>80)return false;
 if(GENERIC_ITEM.test(label))return false;
 if(/^(?:and|or|with|then|when|after|before|from|to|in|on|at|by|for|that|which)\b/i.test(label))return false;
 return true;
}

// Extract distinct verifiable obligations inside a single requirement sentence:
// - quoted expected values (excluding clicked control names)
// - named comma/and-separated items after presentation verbs ("lists Trail Backpack, Camp Mug, and Rain Jacket")
// - "including <Named Item>" phrases ("shows 3 products including Camp Mug")
// - compound hide obligations ("hides Camp Mug" / "hides the sold-out mug") alongside positive outcomes ("shows 2 products")
export function extractObligations(reqText){
 const text=normQuotes(reqText);
 const out=[],seen=new Set();
 const add=(raw,kind='see',literal=false)=>{
  // A quoted label is explicit evidence even if it starts with a preposition.
  const label=literal?normQuotes(raw):cleanObligationLabel(raw);
  if(!label||(!literal&&!isPlausibleItem(label)))return;
  const k=`${kind}:${label.toLowerCase()}`;
  const seeKey=`see:${label.toLowerCase()}`;
  // Avoid duplicating the same label as both 'see' and 'hide' — keep the more specific 'hide'.
  if(kind==='hide'&&seen.has(seeKey)){
   const idx=out.findIndex(o=>o.kind==='see'&&o.label.toLowerCase()===label.toLowerCase());
   if(idx>=0)out.splice(idx,1);
   seen.delete(seeKey);
  }
  if(seen.has(k)||seen.has(`hide:${label.toLowerCase()}`))return;
  seen.add(k);
  out.push({label,kind});
 };

 const price=displayedPrice(text.replace(/"[^"]*"/g,'""'));
 if(price)add(price[1]);

 // 1. Hide obligations: "hides Camp Mug", "hides the sold-out mug", "removes \"Camp Mug\"".
 for(const m of text.matchAll(/\b(?:hid(?:e|es|ing)|remov(?:e|es|ing)|exclud(?:e|es|ing)|no\s+longer\s+shows?)\s+(?:"([^"\n]{2,80})"|((?:the\s+)?[A-Za-z0-9][A-Za-z0-9' -]{1,50}?))(?=\s+(?:and|or|while|when|then|with|showing|displays?|shows?)\b|[,.;!?]|$)/gi)){
  const raw=(m[1]||m[2]||'').replace(/^the\s+/i,'').trim();
  if(raw&&wordCount(raw)<=5)add(raw,'hide');
 }

 // 2. Quoted values (starting-state preconditions first, then skipping controls preceded by click/select/fill verbs).
 for(const m of text.matchAll(/"([^"\n]{2,80})"/g)){
  const before=text.slice(Math.max(0,m.index-40),m.index);
  if(/(?:^|\b)(?:starting\s+)?from\s*$/i.test(before)){add(m[1],'from');continue;}
  if(CONTROL_BEFORE_QUOTE.test(before)||m[1]===impliedControl(text))continue;
  const after=text.slice(m.index+m[0].length,m.index+m[0].length+28);
  const isNegAfter=/^\s*(?:is|are|should\s+be|must\s+be)?\s*(?:not\s+shown|not\s+visible|hidden|removed|gone|disappears?)\b/i.test(after);
  const negVerb=/\b(?:not|cannot|\w+n't)\s+(?:show|display|reveal)\s*$/i.test(before);
  const negState=/^\s*(?:(?:should|must|will|does|do|is|are)\s+)?(?:not|cannot|\w+n't)\s+(?:appear|be\s+(?:shown|visible|displayed|revealed)|displayed|revealed)\b/i.test(after);
  add(m[1],isNegAfter||negVerb||negState?'hide':'see',true);
 }

 // 3. Comma/and lists after presentation verbs: "lists Trail Backpack, Camp Mug, and Rain Jacket, with ..."
 //    or "shows 3 products: Trail Backpack, Camp Mug, and Rain Jacket."
 for(const m of text.matchAll(/\b(?:lists?|shows?|displays?|contains?|includes?|named|featuring)\s+([^.;!?]+)/gi)){
  let clause=m[1].split(/\s*,?\s+(?:with\s+(?:a\s+)?(?:count|total|label|badge|header|message)|with\s+"|and\s+(?:hides?|removes?|shows?\s+a\s+count|updates?|filters?)|when\b|after\b|while\b|so\s+that\b)/i)[0];
  if(!clause)continue;
  // Handle colon-introduced lists like "3 products: Trail Backpack, Camp Mug, and Rain Jacket".
  if(clause.includes(':')){
   const afterColon=clause.slice(clause.indexOf(':')+1).trim();
   if(/,|\band\b/i.test(afterColon))clause=afterColon;
  }
  // Split on commas and " and " when the clause contains a list (", " or " and ").
  if(/,|\band\b/i.test(clause)){
   const chunks=clause.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map(c=>c.trim()).filter(Boolean);
   if(chunks.length>=2){
    for(const ch of chunks){
     const stripped=ch.replace(/^(?:the|a|an)\s+/i,'').trim();
     // Accept quoted items, counts ("3 products"), or capitalized named items ("Trail Backpack", "Camp Mug").
     const isQuoted=/^"[^"]+"$/.test(ch);
     const isCount=/^\d+\s+[a-z]+/i.test(stripped);
     const isNamed=/^[A-Z][A-Za-z0-9'-]*(?:\s+[A-Z][A-Za-z0-9'-]*){0,3}$/.test(stripped);
     if((isQuoted||isCount||isNamed)&&wordCount(stripped)<=5)add(stripped,'see');
    }
   }
  }
 }

 // 4. "including <Named Item>" / "such as <Named Item>" (e.g. "shows 3 products including Camp Mug").
 for(const m of text.matchAll(/\b(?:including|such\s+as)\s+([^.;!?]+)/gi)){
  const chunks=m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map(c=>c.trim()).filter(Boolean);
  for(const ch of chunks){
   const stripped=ch.replace(/^(?:the|a|an)\s+/i,'').trim();
   if((/^"[^"]+"$/.test(ch)||/^[A-Z][A-Za-z0-9'-]*(?:\s+[A-Z][A-Za-z0-9'-]*){0,3}$/.test(stripped))&&wordCount(stripped)<=5){
    add(stripped,'see');
   }
  }
 }

 // 5. Explicit count outcomes like "3 products" or "2 products" when not already captured.
 for(const m of text.matchAll(/\b(\d+\s+(?:products?|items?|results?|orders?|cards?|entries|rows))\b/gi)){
  if(out.some(o=>o.kind==='from'&&normKey(o.label)===normKey(m[1])))continue;
  add(m[1],'see');
 }

 return out;
}

// Does one saved check satisfy a specific extracted obligation?
function checkCoversObligation(parsed,rawCheck,ob,reqIsAction){
 const label=ob.label;
 if(ob.kind==='from')return Boolean(parsed.from)&&normKey(parsed.from)===normKey(label);
 if(ob.kind==='hide'){
  return ['CLICK_THEN_NO_LONGER_SEE','FILL_THEN_NO_LONGER_SEE','NOT_SEE'].includes(parsed.kind)&&normKey(parsed.see)===normKey(label);
 }
 // Positive visibility / outcome obligation:
 if(parsed.kind==='SEE'){
  if(reqIsAction)return false;
  return normKey(parsed.see)===normKey(label);
 }
 if(['CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_STILL_SEE'].includes(parsed.kind)){
  // On a static listing sentence, a STILL_SEE check does verify that item is on the initial page AND persists,
  // while a CLICK_THEN_SEE check verifies its outcome on an action sentence.
  if(!reqIsAction&&!parsed.kind.endsWith('_STILL_SEE'))return false;
  return normKey(parsed.see)===normKey(label);
 }
 if(parsed.kind==='URL_CONTAINS'||parsed.kind==='CLICK_THEN_URL'){
  return Boolean(parsed.path)&&parsed.path===label;
 }
 return unquotedNorm(rawCheck)===unquotedNorm(label);
}

// A common outcome cannot establish which control produced it. Bind every
// obligation to the requested interaction before comparing visible results.
function interactionFor(text){
 const t=normQuotes(text);
 const quoted=[...t.matchAll(/"([^"]+)"/g)];
 const controls=quoted.filter(m=>CONTROL_BEFORE_QUOTE.test(t.slice(0,m.index)));
 const input=/\b(?:typ(?:e|ing|es)|enter(?:s|ing)?)\s+"([^"]+)"\s+(?:in(?:to)?|on)\s+"([^"]+)"/i.exec(t);
 const fill=/\bfill(?:ing|s)?\s+"([^"]+)"\s+with\s+"([^"]+)"/i.exec(t);
 const from=/\bfrom\s+"([^"]+)"/i.exec(t)?.[1];
 // Treat punctuation as a control boundary. If the instruction cannot be
 // separated from the outcome, keep it open instead of guessing by outcome.
 const prose=t.replace(/"[^"]*"/g,'""');
 const verbs=[...prose.matchAll(/\b(?:click(?:s|ing|ed)?|press(?:es|ing|ed)?|tap(?:s|ping|ped)?|select(?:s|ing|ed)?|choos(?:e|es|ing)|toggl(?:e|es|ing)|fill(?:s|ing)?|typ(?:e|es|ing)|enter(?:s|ing)?)\s+(?:on\s+)?(?:the\s+)?/gi)];
 const plain=verbs.length===1?prose.slice(verbs[0].index+verbs[0][0].length).split(/[,.;:!?]|\s+(?:then|and|shows?|hides?|displays?|filters?|reveals?|opens?|from|restores?|makes?|removes?|results?|should|must|will|takes?|navigates?|redirects?)\b/i)[0].trim():'';
 const control=controls[0]?.[1]||input?.[2]||plain||(!from&&impliedControl(t));
 const value=fill?.[2]??input?.[1];
 return {control,value,from,ambiguous:controls.length>1||verbs.length>1||Boolean(verbs.length&&!control),field:Boolean(input||fill||/\bfill(?:ing|s)?\s+"/i.test(t))};
}
// For prose such as “Clearing the filter also restores Camp Mug”, bind
// coverage to the same unique click the builder and MCP would reuse.
// A shared result or a different reset/clear button is insufficient.
function coverageInteraction(text,checks){
 const target=interactionFor(text);
 const sentence=normQuotes(text);
 if(target.control||target.ambiguous)return target;
 const prose=sentence.replace(/"[^"]*"/g,'""');
 if(!/\b(?:clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|opening|closing|submitting|saving|applying|sending)\b/i.test(prose))return target;
 const action=relatedClick(sentence,checks.map(c=>c.parsed));
 if(!action)return {...target,ambiguous:true};
 const outcome=action.after.replace(/^all\s+(?=\d+\s+\w+$)/i,'');
 return {...target,control:action.control,from:action.before,outcome};
}
function compatibleInteraction(p,target){
 if(target.ambiguous)return false;
 if(!target.control)return true;
 if(target.outcome&&(p.kind!=='CLICK_THEN_SEE'||normKey(p.from)!==normKey(target.from)||normKey(p.see)!==normKey(target.outcome)))return false;
 if(normKey(target.field?p.fill:p.click)!==normKey(target.control))return false;
 return !target.value||normKey(p.value)===normKey(target.value);
}

function checkMatchesRequirement(parsed,rawCheck,reqText){
 const reqPlain=unquotedNorm(reqText);
 const rawPlain=unquotedNorm(rawCheck);
 if(reqPlain===rawPlain)return true;
 const isAction=hasBehavior(reqText)||ACTION_REQ.test(normQuotes(reqText).replace(/"[^"]*"/g,''));
 const prose=normQuotes(reqText).replace(/"[^"]*"/g,'""');
 const isHide=HIDE_REQ.test(prose)||NEGATED_VISIBILITY.test(prose);
 const isClear=CLEAR_REQ.test(reqPlain);

 if(parsed.kind==='SEE'){
  // A static See check never covers an interactive action or hiding requirement.
  if(isAction||isHide)return false;
  return mentions(reqPlain,parsed.see);
 }
 if(parsed.kind==='NOT_SEE'){
  return isHide&&mentions(reqPlain,parsed.see);
 }
 if(parsed.kind==='CLICK_THEN_SEE'){
  const hasControl=mentions(reqPlain,parsed.click);
  const hasSee=mentions(reqPlain,parsed.see);
  // A generic reset/restore verb is not evidence of a particular control.
  if(isClear&&!hasControl)return false;
  if(hasControl&&hasSee)return true;
  if(hasControl&&isAction)return true;
  if(isAction&&!isClear&&hasSee)return true;
  return false;
 }
 if(parsed.kind==='CLICK_THEN_NO_LONGER_SEE'||parsed.kind==='FILL_THEN_NO_LONGER_SEE'){
  const control=parsed.click??parsed.fill??'';
  const hasControl=mentions(reqPlain,control);
  const hasSee=mentions(reqPlain,parsed.see);
  if(isHide&&(hasSee||hasControl))return true;
  if(hasControl&&hasSee)return true;
  return false;
 }
 if(parsed.kind==='CLICK_THEN_STILL_SEE'||parsed.kind==='FILL_THEN_STILL_SEE'){
  const control=parsed.click??parsed.fill??'';
  const hasControl=mentions(reqPlain,control);
  const hasSee=mentions(reqPlain,parsed.see);
  if(hasSee&&(hasControl||isAction||!isHide))return true;
  return false;
 }
 if(parsed.kind==='FILL_THEN_SEE'){
  const hasField=mentions(reqPlain,parsed.fill);
  const hasVal=Boolean(parsed.value)&&mentions(reqPlain,parsed.value);
  const hasSee=mentions(reqPlain,parsed.see);
  if(isAction&&(hasField||hasVal||hasSee))return true;
  if(hasField&&hasSee)return true;
  return false;
 }
 if(parsed.kind==='NO_CONSOLE_ERRORS')return CONSOLE_ERR_REQ.test(reqPlain);
 if(parsed.kind==='NO_FAILED_REQUESTS')return FAILED_REQ_REQ.test(reqPlain);
 if(parsed.kind==='URL_CONTAINS')return Boolean(parsed.path)&&reqPlain.includes(unquotedNorm(parsed.path));
 if(parsed.kind==='CLICK_THEN_URL'){
  const hasPath=Boolean(parsed.path)&&reqPlain.includes(unquotedNorm(parsed.path));
  const hasControl=mentions(reqPlain,parsed.click);
  return hasPath||(hasControl&&isAction);
 }
 return false;
}

// Page assertions describe the initial state. A later action may restore the
// same text, but it cannot establish that the page started with it.
export function isInitialRequirement(text){
 const prose=normQuotes(text).replace(/"[^"]*"/g,'');
 return !hasBehavior(text)&&!ACTION_REQ.test(prose)&&!interactionFor(text).control
  &&!CONSOLE_ERR_REQ.test(prose)&&!FAILED_REQ_REQ.test(prose)&&!URL_PATH_REQ.test(text);
}
function inState(checks,text){
 if(!isInitialRequirement(text))return checks;
 const first=checks.findIndex(({parsed:p})=>p.click||p.fill);
 return first<0?checks:checks.slice(0,first);
}

// Only consume complete, static display statements. Keep audience, location,
// timing, other effects and unknown modifiers outside this small grammar.
const DISPLAY_SUBJECT=/^(?:the|a|an) (?:pay slip|(?:account|status|notification|alert|warning|error|success|payment|trial) banner|(?:total|subtotal|tax|price|amount|balance|summary) line|(?:order|payment|account|booking|invoice|checkout) (?:summary|receipt|header)) (?:shows|displays|reads|says|lists|contains) §$/;
const PAGE_VISIBILITY=/^§ (?:is (?:visible|displayed|shown)|appears) on the (?:page|screen)$/;
const DISPLAY_VALUE=/^the (?:destination|origin|status|total|subtotal|amount|currency|price|balance|date|quantity|name|category) is (?:shown|displayed|listed) as §$/;

// Promotion requires a complete account of the sentence. Replace only values
// already supported by the matched checks, then consume the remaining syntax.
// Unknown words cannot disappear just because a nearby outcome was verified.
function statementGap(text,target,obligations,checks,isAction){
 const statement=normQuotes(text).replace(/[.!]+$/,'');
 const unknown='Part of this requirement has no supporting check. Split it into separate outcomes and verify each one.';
 if(checks.some(c=>c.parsed.kind!=='FREE_TEXT'&&normKey(c.text)===normKey(text)))return '';
 if(!obligations.length){
  // A static unquoted result must match the entire displayed phrase.
  const visible=/^(?:the (?:page|screen|panel|dialog) )?(?:shows?|displays?|reads?|says?) ([^"]+)$/i.exec(statement);
  if(!isAction&&visible&&!/\b(?:and|or|when|if|unless|while|until|after|before|only)\b/i.test(visible[1])&&
    checks.some(({parsed:p})=>p.kind==='SEE'&&normKey(p.see)===normKey(visible[1])))return '';
  if(checks.some(({parsed:p})=>
   (p.kind==='NO_FAILED_REQUESTS'&&FAILED_REQ_REQ.exec(statement)?.[0]===statement)||
   (p.kind==='NO_CONSOLE_ERRORS'&&CONSOLE_ERR_REQ.exec(statement)?.[0]===statement)||
   (p.kind==='URL_CONTAINS'&&URL_PATH_REQ.exec(statement)?.[0]===statement)))return '';
  return unknown;
 }
 if(isAction){
  if(!target.control)return unknown;
  const starts=new Set(checks.map(c=>normKey(c.parsed.from)));
  if(![...starts].some(start=>obligations.every(ob=>checks.some(c=>
    normKey(c.parsed.from)===start&&checkCoversObligation(c.parsed,c.text,ob,true)))))
   return 'Verify all outcomes from the same starting state and action.';
 }
 // Use a reserved token rather than allowing ticket text to supply evidence.
 if(/[§¤]/.test(statement))return unknown;
 const values=[...new Set([...obligations.map(o=>o.label),target.control,target.value,target.from].filter(Boolean).map(normKey))];
 const names=values.sort((a,b)=>b.length-a.length).map(v=>v.replace(/[.*+?^$()|[\]\\]/g,'\\$&'));
 if(!names.length)return unknown;
 const token=new RegExp('"([^"]*)"|(?<![a-z0-9])(?:'+names.join('|')+')(?![a-z0-9])','gi');
 const outcomes=new Set(obligations.filter(o=>o.kind!=='from').map(o=>normKey(o.label)));
 let body=statement.replace(token,(raw,quoted)=>{
  const key=normKey(quoted??raw);
  return outcomes.has(key)?'§':values.includes(key)?'¤':raw;
 }).toLowerCase();
 // The placeholder must be backed by an exact initial See assertion.
 // Quoted text never supplies syntax and the anchors leave no trailing clause.
 if(!isAction&&obligations.length===1&&obligations[0].kind==='see'&&
    checks.some(({parsed:p})=>p.kind==='SEE'&&normKey(p.see)===normKey(obligations[0].label))&&
    (DISPLAY_SUBJECT.test(body)||PAGE_VISIBILITY.test(body)||DISPLAY_VALUE.test(body)))return '';
 if(isAction){
  body=body.replace(/^on (?:the )?[\w -]{0,50}\b(?:catalogue|catalog|page|screen), /,'')
   .replace(/^(?:starting )?from [§¤],? /,'')
   .replace(/^(?:(?:when|after|once) )?(?:(?:i|the user) )?(?:(?:click(?:ing|s)?|press(?:ing|es)?|tap(?:ping|s)?|select(?:ing|s)?|choos(?:e|es|ing)|toggl(?:e|es|ing)) (?:on )?(?:the )?(?:(?:button|link|tab|option|filter|checkbox|field|control) )?[§¤]|fill(?:ing|s)? [§¤] with [§¤]|(?:typ(?:e|ing)|enter(?:ing)?) [§¤] (?:in|into) [§¤]|[§¤])(?: from [§¤])?,? /,'')
   .replace(/^(?:then |and |to |now )?/,'');
  if(target.outcome)body=body.replace(/^(?:clearing|resetting|opening|closing|submitting|saving|applying|sending) (?:the )?[\w -]{1,40}? (?:also )?(?=restores? |shows? |reveals? |displays? )/,'');
 }
 body=body.replace(/^(?:(?:the|a|an) [\w-]+ (?:(?:page|screen|preview|panel|dialog|form|list|menu) )?|i |users? |you )?(?:(?:should|must|can|will) )?/,'');
 // Consume one assertion at a time. A trailing clause must supply another
 // verified value, even when it starts with a familiar display verb.
 const verb=/^(?:not (?:show|display|reveal)|shows?|sees?|reads?|says?|states?|reports?|indicates?|lists?|displays?|reveals?|restores?|includes?|contains?|hides?|removes?|no longer see|still see|filters? to|narrows? the list to) (?:that )?(?:the words |the text |a message |all )?/;
 if(!verb.test(body)&&!/^§ (?:is |appears)/.test(body))return unknown;
 while(body){
  body=body.replace(verb,'');
  if(!body.startsWith('§'))return unknown;
  body=body.slice(1).replace(/^ (?:again|is visible|appears|is shown|is displayed)\b/,'');
  if(!body)return '';
  const join=/^(?:, (?:and |with )?| (?:and|including|with) )/.exec(body);
  if(!join||join[0].length===body.length)return unknown;
  body=body.slice(join[0].length);
 }
 return unknown;
}

// Evaluate one requirement sentence against a live list of checks (used both for saved checks and live editor drafts).
export function evaluateRequirement(text,savedChecks=[],{recordedNotCovered=false}={}){
 const checks=(Array.isArray(savedChecks)?savedChecks:[])
  .map((c,i)=>({num:i+1,text:String(c??'').trim(),parsed:parseCheck(c)}))
  .filter(c=>c.text);
 if(needsPerson(text))return {text,status:'needs_person',reason:manualReason(text),matchedChecks:[],missingObligations:[],recordedNotCovered,reviewMatches:[]};
 const reqIsAction=hasBehavior(text)||ACTION_REQ.test(normQuotes(text).replace(/"[^"]*"/g,''));
 const target=coverageInteraction(text,checks);
 if(unsupportedProhibition(text))target.ambiguous=true;
 const related=inState(checks,text).filter(c=>compatibleInteraction(c.parsed,target)&&(target.outcome||checkMatchesRequirement(c.parsed,c.text,text)));
 const sameStart=related.filter(c=>!target.from||normKey(c.parsed.from)===normKey(target.from));
 const matchedObjs=sameStart.length?sameStart:related;

 const obligations=extractObligations(text).filter(o=>!(target.field&&o.kind==='see'&&[target.control,target.value].some(v=>v&&normKey(v)===normKey(o.label))));
 if(target.control&&!obligations.some(o=>o.kind!=='from')){
  const outcome=target.outcome??/\b(?:shows?|displays?|reveals?)\s+([^".,;!?]+)[.!?]?$/i.exec(text)?.[1]?.trim();
  if(outcome)obligations.push({kind:'see',label:outcome});
 }
 // When several outcomes share a click, point to the assertion that
 // verifies this specific outcome. Keep the action as a hint for missing ones.
 const verifying=matchedObjs.filter(c=>obligations.some(ob=>ob.kind!=='from'&&checkCoversObligation(c.parsed,c.text,ob,reqIsAction)));
 const matchedChecks=(verifying.length?verifying:matchedObjs).map(({num,text:check})=>({num,check}));
 const missingObligations=!matchedChecks.length
  ?[]
  :obligations.filter(ob=>!matchedObjs.some(c=>checkCoversObligation(c.parsed,c.text,ob,reqIsAction)))
   .map(ob=>ob.kind==='hide'?`hides ${ob.label}`:ob.label);
 // Never promote an unrecognised outcome based on a shared button alone.
 if(target.control&&!obligations.some(o=>o.kind!=='from')&&!matchedObjs.some(c=>
  normKey(c.text)===normKey(text)||c.parsed.path&&URL_PATH_REQ.exec(text)?.[1]===c.parsed.path
 ))matchedChecks.length=0;
 const status=!matchedChecks.length
  ?'unchecked'
  :missingObligations.length>0
   ?'partial'
   :'matched';
 if(status==='matched'){
  const reason=statementGap(text,target,obligations,matchedObjs,reqIsAction);
  if(reason)return {text,status:'needs_person',reason,matchedChecks:[],missingObligations:[],recordedNotCovered,reviewMatches:[]};
 }
 // Preserve recorded decisions until a reviewer explicitly reconciles a new draft.
 if(recordedNotCovered)return {text,status:'unchecked',matchedChecks:[],missingObligations:[],recordedNotCovered:true,reviewMatches:status==='matched'?matchedChecks:[]};
 return {text,status,matchedChecks,missingObligations,recordedNotCovered:false,reviewMatches:[]};
}

// Map each split ticket requirement to matching saved checks, detecting multi-obligation partial matches
// and respecting explicit recorded omissions.
export function mapRequirementsToChecks(description,savedChecks=[],recordedNotCovered=[]){
 const {requirements,cut}=splitTicketRequirements(description);
 const omitted=Array.isArray(recordedNotCovered)?recordedNotCovered.map(t=>String(t??'').trim()).filter(t=>t&&!isFixtureNote(t)):[];
 const omittedKeys=new Set(omitted.map(normKey));
 const reqList=[...requirements];
 const seen=new Set(reqList.map(normKey));
 for(const o of omitted){
  const k=normKey(o);
  if(!seen.has(k)){seen.add(k);reqList.push(o);}
 }
 const items=reqList.map(text=>evaluateRequirement(text,savedChecks,{recordedNotCovered:omittedKeys.has(normKey(text))}));

 if(cut)items.push({text:'Additional ticket requirements exceed the mapping limit. Review the remaining criteria manually.',status:'needs_person',matchedChecks:[],missingObligations:[],recordedNotCovered:false,reviewMatches:[]});
 const matchedCount=items.filter(i=>i.status==='matched').length;
 const partialCount=items.filter(i=>i.status==='partial').length;
 const uncheckedCount=items.filter(i=>i.status==='unchecked').length;
 const needsPersonCount=items.filter(i=>i.status==='needs_person').length;
 return {items,matchedCount,mappedCount:matchedCount,partialCount,uncheckedCount,needsPersonCount,total:items.length,cut};
}

// Concise gap phrase for one uncovered or partially matched requirement.
export function gapLine(text,missingObligations=[]){
 const clean=String(text??'').trim().replace(/[.]+$/,'');
 if(!clean)return '';
 const missing=Array.isArray(missingObligations)?missingObligations.filter(Boolean):[];
 if(missing.length)return `${missing.join(', ')} — not checked`;
 return `${clean} — not checked`;
}

// Turn uncovered or partially matched ticket obligations into concrete, one-click addable checks
// or pre-filled builder suggestions so users never have to decode "partial extraction" jargon.
export function suggestedMissingChecks(description,savedChecks=[],recordedNotCovered=[]){
 const cov=mapRequirementsToChecks(description,savedChecks,recordedNotCovered);
 const checks=(Array.isArray(savedChecks)?savedChecks:[])
  .map((c,i)=>({num:i+1,text:String(c??'').trim(),parsed:parseCheck(c)}))
  .filter(c=>c.text);
 const direct=[],guided=[],seenDirect=new Set();
 for(const item of cov.items){
  if(item.reviewMatches.length||item.status==='matched'||item.status==='needs_person')continue;
  const reqPlain=unquotedNorm(item.text);
  if(CONSOLE_ERR_REQ.test(reqPlain)){
   const sentence='No console errors.';
   if(!seenDirect.has(sentence.toLowerCase())){seenDirect.add(sentence.toLowerCase());direct.push({label:'No console errors',sentence,reqText:item.text,kind:'NO_CONSOLE_ERRORS'});}
   continue;
  }
  if(FAILED_REQ_REQ.test(reqPlain)){
   const sentence='No failed requests.';
   if(!seenDirect.has(sentence.toLowerCase())){seenDirect.add(sentence.toLowerCase());direct.push({label:'No failed requests',sentence,reqText:item.text,kind:'NO_FAILED_REQUESTS'});}
   continue;
  }
  const reqIsAction=ACTION_REQ.test(reqPlain)||hasBehavior(item.text);
  const urlMatch=URL_PATH_REQ.exec(item.text);
  if(urlMatch&&!reqIsAction){
   const sentence=`URL contains "${urlMatch[1]}".`;
   if(!seenDirect.has(sentence.toLowerCase())){seenDirect.add(sentence.toLowerCase());direct.push({label:`URL contains ${urlMatch[1]}`,sentence,reqText:item.text,kind:'URL_CONTAINS'});}
   continue;
  }
  if(unsupportedProhibition(item.text))continue;
  const obs=extractObligations(item.text);
  const target=coverageInteraction(item.text,checks);
  const related=inState(checks,item.text).filter(c=>compatibleInteraction(c.parsed,target));
  const missingObs=obs.filter(ob=>!related.some(c=>checkCoversObligation(c.parsed,c.text,ob,reqIsAction)));
  if(!reqIsAction&&missingObs.length){
   for(const ob of missingObs){
    if(ob.kind==='see'&&!/["\n]/.test(ob.label)){
     const sentence=`See "${ob.label}".`;
     const k=sentence.toLowerCase();
     if(!seenDirect.has(k)){
      seenDirect.add(k);
      direct.push({label:ob.label,sentence,reqText:item.text,kind:'SEE'});
     }
    }else{
     guided.push({label:ob.kind==='hide'?`hides ${ob.label}`:ob.label,missing:ob.kind==='hide'?`hides ${ob.label}`:ob.label,reqText:item.text,kind:ob.kind==='hide'?'CLICK_THEN_NO_LONGER_SEE':'SEE'});
    }
   }
  }else if(missingObs.length){
   const cleanSentence=item.text.replace(/[.]+$/,'');
   const hideObs=missingObs.filter(ob=>ob.kind==='hide');
   if(hideObs.length){
    for(const ob of hideObs){
     const label=`hides ${ob.label}`;
     guided.push({label,missing:label,reqText:item.text,kind:'CLICK_THEN_NO_LONGER_SEE'});
    }
   }else{
    guided.push({label:cleanSentence,missing:'',reqText:item.text,kind:'CLICK_THEN_SEE'});
   }
  }else{
   guided.push({label:item.text.replace(/[.]+$/,''),missing:'',reqText:item.text,kind:reqIsAction?'CLICK_THEN_SEE':'SEE'});
  }
 }
 return {direct,guided,coverage:cov};
}
