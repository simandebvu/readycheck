// The version number people see. Pure: shared by the backend and both frontends.
// A version is a set of saved checks, so the number counts DRAFT_SAVED history
// entries up to and including the given entry. Approving adds a history entry but
// does not change the checks, so an approval keeps the number of the save it approved:
// saved, approved, saved, approved reads version 1, 1, 2, 2.
// `revision` is the 1-based position in the history and stays the concurrency token;
// it is never shown to people.
export function checksVersionOf(history=[],revision){
 const list=Array.isArray(history)?history:[];
 const upTo=Number.isInteger(revision)?Math.max(0,Math.min(revision,list.length)):list.length;
 let n=0;
 for(let i=0;i<upTo;i++)if(list[i]?.type==='DRAFT_SAVED')n++;
 return n;
}
// One number per history entry, in history order.
export function checksVersions(history=[]){
 let n=0;
 return (Array.isArray(history)?history:[]).map(e=>e?.type==='DRAFT_SAVED'?++n:n);
}
