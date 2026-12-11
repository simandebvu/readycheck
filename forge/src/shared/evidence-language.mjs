// Presentation only. Raw evidence remains available in the downloadable record.
export const readableEvidence=value=>String(value??'').replace(/\[+hidden\]+/g,'[private text omitted]');
// Compare only runs known to use the same checks and exact target; a missing target is not a match.
export function earlierFailure(current,runs=[]){
 if(current?.result?.verdict!=='PASSED'||!current.previewUrl||!current.missionVersion)return null;
 return runs.filter(r=>r!==current&&r.missionVersion===current.missionVersion&&r.previewUrl===current.previewUrl&&r.result?.verdict==='FAILED'&&Date.parse(r.startedAt)<Date.parse(current.startedAt)).sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt))[0]??null;
}
