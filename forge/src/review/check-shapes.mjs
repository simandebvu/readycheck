// The one grammar for checks that an agent may suggest. Pure: no I/O, no model.
// Canonical sentences are forms the evidence pipeline already parses
// (runner/agent/action-evidence.mjs evidenceRequirement) plus the panel's
// "Must not see" sample. Suggested text is only ever quoted data inside a fixed
// sentence template; it is never evaluated, rendered as markup or executed here.
export const MAX_CHECKS=12;
export const MAX_CHECK_LENGTH=300;
export const MAX_AGENT_LENGTH=40;
const MAX_INPUT_LENGTH=8000;
// "then no longer see" and "then still see" are anchored: TEXT must be on the page before the action. A run can confirm
// that TEXT went away (or stayed) after a named action; it still cannot confirm an unanchored "Must not see".
export const CHECK_KINDS=['SEE','NOT_SEE','CLICK_THEN_SEE','FILL_THEN_SEE','CLICK_THEN_NO_LONGER_SEE','CLICK_THEN_STILL_SEE','FILL_THEN_NO_LONGER_SEE','FILL_THEN_STILL_SEE','URL_CONTAINS','CLICK_THEN_URL','NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS'];
export const CHECK_SHAPES=[
 {kind:'SEE',form:'See "TEXT".',example:'See "3 products".',meaning:'This exact text is visible on the page.'},
 {kind:'NOT_SEE',form:'Must not see "TEXT".',example:'Must not see "Internal Server Error".',meaning:'This exact text is not visible on the page. A browser run cannot confirm this yet, so prefer the other shapes.'},
 {kind:'CLICK_THEN_SEE',form:'From "BEFORE", click "CONTROL", then see "AFTER".',example:'From "3 products", click "Available only", then see "2 products".',meaning:'Starting where BEFORE is visible, clicking the control named CONTROL makes AFTER visible.'},
 {kind:'FILL_THEN_SEE',form:'From "BEFORE", fill "FIELD" with "VALUE", then see "AFTER".',example:'From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".',meaning:'Starting where BEFORE is visible, typing VALUE into the field named FIELD makes AFTER visible.'},
 {kind:'CLICK_THEN_NO_LONGER_SEE',form:'From "BEFORE", click "CONTROL", then no longer see "TEXT".',example:'From "3 products", click "Available only", then no longer see "Camp Mug".',meaning:'Starting where BEFORE and TEXT are visible, clicking the control named CONTROL makes TEXT go away.'},
 {kind:'CLICK_THEN_STILL_SEE',form:'From "BEFORE", click "CONTROL", then still see "TEXT".',example:'From "3 products", click "Available only", then still see "Trail Backpack".',meaning:'Starting where BEFORE and TEXT are visible, clicking the control named CONTROL changes the page and TEXT stays visible.'},
 {kind:'FILL_THEN_NO_LONGER_SEE',form:'From "BEFORE", fill "FIELD" with "VALUE", then no longer see "TEXT".',example:'From "3 products", fill "Search" with "jacket", then no longer see "Camp Mug".',meaning:'Starting where BEFORE and TEXT are visible, typing VALUE into the field named FIELD makes TEXT go away.'},
 {kind:'FILL_THEN_STILL_SEE',form:'From "BEFORE", fill "FIELD" with "VALUE", then still see "TEXT".',example:'From "3 products", fill "Search" with "jacket", then still see "Rain Jacket".',meaning:'Starting where BEFORE and TEXT are visible, typing VALUE into the field named FIELD changes the page and TEXT stays visible.'},
 {kind:'URL_CONTAINS',form:'URL contains "PATH".',example:'URL contains "/checkout".',meaning:'The browser address path or query contains PATH.'},
 {kind:'CLICK_THEN_URL',form:'From "BEFORE", click "CONTROL", then URL contains "PATH".',example:'From "3 products", click "Checkout", then URL contains "/checkout".',meaning:'Starting where BEFORE is visible, clicking CONTROL navigates so the browser address contains PATH.'},
 {kind:'NO_CONSOLE_ERRORS',form:'No console errors.',example:'No console errors.',meaning:'Zero browser console errors or uncaught JavaScript exceptions occurred during the run.'},
 {kind:'NO_FAILED_REQUESTS',form:'No failed requests.',example:'No failed requests.',meaning:'Zero HTTP 4xx or 5xx responses occurred during the run.'}
];
const ENDING={CLICK_THEN_SEE:'see',FILL_THEN_SEE:'see',CLICK_THEN_NO_LONGER_SEE:'no longer see',FILL_THEN_NO_LONGER_SEE:'no longer see',CLICK_THEN_STILL_SEE:'still see',FILL_THEN_STILL_SEE:'still see'};
const isFill=kind=>kind.startsWith('FILL_');
const ZERO_ARG_KINDS=['NO_CONSOLE_ERRORS','NO_FAILED_REQUESTS'];
// Strict forms: case and punctuation as the pipeline reads them.
const STRICT={
 SEE:/^See "([^"\n]+)"\.?$/,
 NOT_SEE:/^Must not see "([^"\n]+)"\.?$/,
 URL_CONTAINS:/^URL contains "([^"\n]+)"\.?$/,
 CLICK_THEN_URL:/^From "([^"\n]+)", click "([^"\n]+)", then URL contains "([^"\n]+)"\.?$/,
 NO_CONSOLE_ERRORS:/^No console errors\.?$/,
 NO_FAILED_REQUESTS:/^No failed requests\.?$/,
 ...Object.fromEntries(Object.entries(ENDING).map(([k,e])=>[k,isFill(k)?new RegExp(`^From "([^"\\n]+)", fill "([^"\\n]+)" with "([^"\\n]*)", then ${e} "([^"\\n]+)"\\.?$`):new RegExp(`^From "([^"\\n]+)", click "([^"\\n]+)", then ${e} "([^"\\n]+)"\\.?$`)]))
};
// A value typed into a field is data, so a fill is refused when its field name looks like a
// secret, credential or payment field. This is the pattern the runner uses to keep such
// controls away from a run (runner/agent/browser.mjs, the observe() control filter); a test
// reads that file and fails if the two drift apart.
export const SENSITIVE_FIELD=/password|credit.?card|card.?number|security.?code|api.?key|secret|token/i;
// Forgiving forms accepted from an agent, then rewritten to the strict form.
const LENIENT={
 SEE:/^see\s*"([^"]+)"\s*\.?$/i,
 NOT_SEE:/^must\s+not\s+see\s*"([^"]+)"\s*\.?$/i,
 URL_CONTAINS:/^url\s+contains\s*"([^"]+)"\s*\.?$/i,
 CLICK_THEN_URL:/^from\s*"([^"]+)"\s*,?\s*click\s*"([^"]+)"\s*,?\s*then\s+url\s+contains\s*"([^"]+)"\s*\.?$/i,
 NO_CONSOLE_ERRORS:/^no\s+console\s+errors\s*\.?$/i,
 NO_FAILED_REQUESTS:/^no\s+failed\s+requests\s*\.?$/i,
 ...Object.fromEntries(Object.entries(ENDING).map(([k,e])=>{const end=e.replace(/ /g,'\\s+');return [k,isFill(k)?new RegExp(`^from\\s*"([^"]+)"\\s*,?\\s*fill\\s*"([^"]+)"\\s*with\\s*"([^"]*)"\\s*,?\\s*then\\s+${end}\\s*"([^"]+)"\\s*\\.?$`,'i'):new RegExp(`^from\\s*"([^"]+)"\\s*,?\\s*click\\s*"([^"]+)"\\s*,?\\s*then\\s+${end}\\s*"([^"]+)"\\s*\\.?$`,'i')];}))
};
const compose={
 SEE:([a])=>`See "${a}".`,
 NOT_SEE:([a])=>`Must not see "${a}".`,
 URL_CONTAINS:([a])=>`URL contains "${a}".`,
 CLICK_THEN_URL:([a,b,c])=>`From "${a}", click "${b}", then URL contains "${c}".`,
 NO_CONSOLE_ERRORS:()=>'No console errors.',
 NO_FAILED_REQUESTS:()=>'No failed requests.',
 ...Object.fromEntries(Object.entries(ENDING).map(([k,e])=>[k,isFill(k)?([a,b,c,d])=>`From "${a}", fill "${b}" with "${c}", then ${e} "${d}".`:([a,b,c])=>`From "${a}", click "${b}", then ${e} "${c}".`]))
};
// Control characters (including line breaks) become spaces; invisible direction,
// zero-width and soft-hyphen marks are removed; curly double quotes become straight ones.
export function cleanText(value){
 return String(value)
  .replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g,'"')
  .replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g,' ')
  .replace(/[\u00AD\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g,'')
  .replace(/\s+/g,' ').trim();
}
// Characters that look like a double quote but are not one. Inside a check they would make
// the sentence read as if it had more quoted parts than it has, so they are refused rather
// than rewritten. The curly apostrophe and single quote (U+2018, U+2019) are ordinary text.
const QUOTE_LOOKALIKE=/[\u02BA\u02EE\u2033\u2034\u2036\u2037\u275D\u275E\u3003\u301D-\u301F\uFF02]|(?![\u2018\u2019])[\p{Pi}\p{Pf}]/u;
const codePoint=c=>'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0');
// Every message here reaches an agent behind a wrapper that cuts it at about 150 characters,
// so each is short and says what to do first.
const SHAPE_HELP='Use See "A"., From "A", click "B", then see "C". or the fill form.';
const notRecognised=()=>Object.assign(Error('Not a recognised check sentence. '+SHAPE_HELP),{notRecognised:true});
const CLICK_HELP='Write CLICK_THEN_SEE as From "A", click "B", then see "C".';
const FILL_HELP='Write FILL_THEN_SEE as From "A", fill "B" with "C", then see "D".';
// The separate fields each transition kind accepts in place of `text`, in sentence order.
// The anchored kinds name their last field after the ending: noLongerSee or stillSee.
const LAST={see:'see','no longer see':'noLongerSee','still see':'stillSee'};
const FIELDS={
 CLICK_THEN_URL:['from','click','path'],
 ...Object.fromEntries(Object.entries(ENDING).map(([k,e])=>[k,isFill(k)?['from','fill','with',LAST[e]]:['from','click',LAST[e]]]))
};
const HELP={
 CLICK_THEN_URL:'Write CLICK_THEN_URL as From "A", click "B", then URL contains "/path".',
 ...Object.fromEntries(Object.entries(ENDING).map(([k,e])=>[k,k==='CLICK_THEN_SEE'?CLICK_HELP:k==='FILL_THEN_SEE'?FILL_HELP:`Write ${k} as ${compose[k](isFill(k)?['A','B','C','D']:['A','B','C'])}`]))
};
function build(kind,parts){
 if(ZERO_ARG_KINDS.includes(kind))return {kind,text:compose[kind]([])};
 const inner=parts.map(p=>cleanText(p));
 // The runner's fill form allows an empty value (the field is cleared); every other part needs text.
 if(inner.some((p,i)=>!p&&!(isFill(kind)&&i===2)))throw Error('Add text to every quoted part of this check.');
 if(inner.some(p=>p.includes('"')))throw Error('Remove the double quote from inside the text. A check cannot contain one.');
 for(const p of inner){const m=QUOTE_LOOKALIKE.exec(p);if(m)throw Error(`Remove the quote-like character ${codePoint(m[0])} from the text. Use plain text inside the quotes.`);}
 if(isFill(kind)&&SENSITIVE_FIELD.test(inner[1]))throw Error('Remove this fill check. A run never types into a password, card, key, secret or token field.');
 const text=compose[kind](inner);
 if(text.length>MAX_CHECK_LENGTH)throw Error(`Shorten this check to at most ${MAX_CHECK_LENGTH} characters.`);
 return {kind,text};
}
function fromSentence(sentence,expected){
 const text=cleanText(sentence);
 if(!text)throw Error('Add text to this check. It is empty.');
 for(const kind of CHECK_KINDS){
  const m=LENIENT[kind].exec(text);
  if(!m)continue;
  if(expected&&expected!==kind)throw Error(`Set kind to ${kind}: the text is a ${kind} sentence but kind says ${expected}.`);
  return build(kind,m.slice(1));
 }
 return null;
}
// Validate one suggested check and return {kind,text} where text is the canonical sentence.
// Accepts a sentence string, or {kind,text}, or for CLICK_THEN_SEE {kind,from,click,see},
// or for FILL_THEN_SEE {kind,from,fill,with,see}.
export function normaliseCheck(input){
 if(typeof input==='string'){
  const out=fromSentence(input);
  if(!out)throw notRecognised();
  return out;
 }
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Send each check as {"kind","text"} or as one sentence.');
 const kind=input.kind;
 if(typeof kind!=='string'||!CHECK_KINDS.includes(kind))throw Error('Set kind to SEE, CLICK_THEN_SEE, FILL_THEN_SEE, URL_CONTAINS, CLICK_THEN_URL, NO_CONSOLE_ERRORS, etc.');
 if(ZERO_ARG_KINDS.includes(kind)){
  if(input.text!==undefined){const s=fromSentence(input.text,kind);if(!s)throw Error(`Write ${kind} as ${compose[kind]([])}`);return s;}
  return build(kind,[]);
 }
 if(kind==='URL_CONTAINS'&&input.text===undefined&&typeof input.path==='string')return build(kind,[input.path]);
 if(FIELDS[kind]&&input.text===undefined){
  const parts=FIELDS[kind].map(f=>input[f]);
  if(parts.some(p=>typeof p!=='string'))throw Error(HELP[kind]);
  return build(kind,parts);
 }
 if(typeof input.text!=='string')throw Error('Add text to this check.');
 if(input.text.length>MAX_CHECK_LENGTH*4)throw Error(`Shorten this check to at most ${MAX_CHECK_LENGTH} characters.`);
 const sentence=fromSentence(input.text,kind);
 if(sentence)return sentence;
 if(HELP[kind])throw Error(HELP[kind]);
 return build(kind,[input.text]); // bare text: the thing to see / not see
}
// Inverse: which shape is an existing criterion line? Strict, like the pipeline.
export function parseCheck(line){
 const text=String(line??'').trim();
 for(const kind of CHECK_KINDS){
  const m=STRICT[kind].exec(text);
  if(!m)continue;
  // `see` is always the last quoted text: for a NO_LONGER_SEE kind, the text that must go away.
  if(ZERO_ARG_KINDS.includes(kind))return {kind};
  if(kind==='URL_CONTAINS')return {kind,path:m[1]};
  if(kind==='CLICK_THEN_URL')return {kind,from:m[1],click:m[2],path:m[3]};
  if(isFill(kind))return {kind,from:m[1],fill:m[2],value:m[3],see:m[4]};
  return kind.startsWith('CLICK_')?{kind,from:m[1],click:m[2],see:m[3]}:{kind,see:m[1]};
 }
 return {kind:'FREE_TEXT'};
}
export const classifyCheck=line=>parseCheck(line).kind;
// The `checks` tool input: a JSON array, or newline-separated sentences.
export function parseSuggestedChecks(raw){
 let items;
 if(Array.isArray(raw))items=raw;
 else{
  if(typeof raw!=='string'||!raw.trim())throw Error('Send checks as a JSON array or as one sentence per line.');
  if(raw.length>MAX_INPUT_LENGTH)throw Error(`Shorten the checks input to at most ${MAX_INPUT_LENGTH} characters.`);
  if(raw.trim().startsWith('[')){
   try{items=JSON.parse(raw);}catch{throw Error('Send checks as a valid JSON array of {"kind","text"} objects. The JSON could not be read.');}
   if(!Array.isArray(items))throw Error('Send checks as a JSON array, not a single object.');
  }else items=raw.split(/\r?\n|\u2028|\u2029/).map(l=>l.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/,'').trim()).filter(Boolean);
 }
 if(!items.length)throw Error('Send at least one check.');
 if(items.length>MAX_CHECKS)throw Error(`Send at most ${MAX_CHECKS} checks.`);
 return items.map((item,i)=>{try{return normaliseCheck(item);}catch(e){throw Error(e.notRecognised?`Check ${i+1} is not a recognised sentence. ${SHAPE_HELP}`:`Check ${i+1}: ${e.message}`);}});
}
export function cleanAgentName(value){
 if(value===undefined||value===null)return null;
 if(typeof value!=='string')throw Error('Send agent as a short name, or leave it out.');
 const name=cleanText(value.slice(0,400));
 if(name.length>MAX_AGENT_LENGTH||value.length>400)throw Error(`Shorten agent to at most ${MAX_AGENT_LENGTH} characters.`);
 return name||null;
}
// The checks behind "Try it on ReadyCheck’s demo store". They describe ReadyCheck's demo catalogue, not any ticket.
// A saved version made only of these may carry checksFrom:'EXAMPLES' (review/service.mjs).
export const EXAMPLE_CHECKS=Object.freeze([
 'See "Pack for your next adventure."',
 'See "3 products"',
 'From "3 products", click "Available only", then see "2 products".',
 // The demo catalogue (runner/search-fixture/index.html): Camp Mug is the one sold-out product, so the filter must hide it
 // and keep Trail Backpack. A filter that hid the wrong product would still show "2 products".
 'From "3 products", click "Available only", then no longer see "Camp Mug".',
 'From "3 products", click "Available only", then still see "Trail Backpack".'
]);
export const onlyExampleChecks=criteria=>Array.isArray(criteria)&&criteria.length>0&&criteria.every(c=>EXAMPLE_CHECKS.includes(String(c??'').trim()));
