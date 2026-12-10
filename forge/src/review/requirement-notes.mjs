// Only unambiguous fixture instructions are metadata. Negative product requirements remain criteria.
export function isFixtureNote(text){
 const value=String(text??'').trim().replace(/[.!]+$/,'').toLowerCase();
 return value==='synthetic test only'||value==='no real customers, payments or emails';
}
