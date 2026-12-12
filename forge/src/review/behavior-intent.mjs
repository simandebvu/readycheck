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
