// Shared conservative cues: quoted control names are data, not verbs.
const norm=t=>String(t??'').replace(/[“”]/g,'"');
const EXPLICIT=/\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|tap(?:s|ped|ping)?|select(?:s|ed|ing)?|choos(?:e|es|ing)|chose|typ(?:e|es|ed|ing)|enter(?:s|ed|ing)?|fill(?:s|ed|ing)?|submit(?:s|ted|ting)?|narrow(?:s|ed|ing)?|clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|filter(?:s|ed|ing)?)\b/i;
export function impliedControl(text){
 return /"([^"\n]+)"\s+(?:(?:then|now)\s+)?(?:hides?|narrows?|filters?|restores?|clears?|resets?|shows?|displays?|reveals?|brings?\s+back)\b/i.exec(norm(text))?.[1]??'';
}
export function hasBehavior(text){
 const t=norm(text);
 return EXPLICIT.test(t.replace(/"[^"\n]*"/g,'""').replace(/\b(?:is|are|was|be|been|stays?|remains?|already)\s+(?:selected|pressed|chosen|clicked|tapped)\b/gi,''))||Boolean(impliedControl(t));
}

// Only reuse a named click when one contiguous group can satisfy the request.
// Never infer a new control, merge repeated journeys or change the saved plan.
export function relatedClick(text,actions){
 const sentence=norm(text).trim();
 const outcome=/\b(?:also\s+)?(?:restores?|shows?|reveals?|displays?|brings? back)\s+"?([^".!?;]+?)"?[.!?]?$/i.exec(sentence);
 if(!outcome||/\b(?:again|twice|second time|then click|do not|never)\b/i.test(sentence))return null;
 const lead=sentence.slice(0,outcome.index).trim()
  .replace(/^after\s+/i,'')
  .replace(/^(?:click(?:ing)?|press(?:ing)?|select(?:ing)?)\s+(?:on )?/i,'')
  .replace(/^(clear|open|send|apply)ing\s+/i,'$1 ')
  .replace(/^resetting\s+/i,'reset ').replace(/^submitting\s+/i,'submit ')
  .replace(/^saving\s+/i,'save ').replace(/^closing\s+/i,'close ')
  .replace(/\bthe\s+/gi,'').replace(/"/g,'').trim().toLowerCase();
 const matches=actions.flatMap((p,i)=>p.click&&p.click.toLowerCase()===lead?[i]:[]);
 if(!matches.length||matches.at(-1)-matches[0]+1!==matches.length)return null;
 const last=actions[matches.at(-1)];
 if(matches.some(i=>actions[i].from!==last.from||actions[i].click!==last.click))return null;
 const after=outcome[1].trim();
 if(!after||after.length>200||/\b(?:and|or|then)\b/i.test(after))return null;
 return {number:matches[0]+1,before:last.from,control:last.click,after};
}
