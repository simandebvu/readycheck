export const PROFILE='catalogue-scripted-v1';
const normalize=s=>s.trim().replace(/[.]$/,'').toLowerCase();
const supported=new Map([
 ['Show all three products','all'],
 ['Selecting Available only shows the two available products','available'],
 ['Clearing the filter restores all three products','clear'],
 ['Show the visible product count beside the filter','count']
].map(([text,id])=>[normalize(text),id]));
export function compile(mission){
 const checks=mission.criteria.map(text=>({text,id:supported.get(normalize(text))}));
 if(checks.some(c=>!c.id)||new Set(checks.map(c=>c.id)).size!==checks.length||mission.questions?.length)throw Error('This scripted profile supports only the displayed catalogue criteria. Unsupported requirements need a different approved test profile.');
 return {profile:PROFILE,checks};
}
