// Jira shows an app's issue panel on a ticket only after someone adds it there. Jira keeps that choice in an issue
// property named after the panel's extension id; its value is a list of {id, added, collapsed} entries.
// The board adds ReadyCheck's panel once to each ticket it lists, so "Review KEY" never opens a ticket without the panel.
// A ticket where the board already added it once is left alone, so a person who removes the panel keeps it removed.
export const PANEL_MODULE_KEY='readycheck-review';
export function panelPropertyKey(appId,environmentId){
 const ok=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/i.test(s);
 if(!ok(appId)||!ok(environmentId))return null;
 return `ari:cloud:ecosystem::extension/${appId}/${environmentId}/static/${PANEL_MODULE_KEY}`;
}
// true when the ticket's property value shows the panel is already there.
export const panelShown=value=>Array.isArray(value)&&value.length>0;
export const panelEntry=(now=Date.now(),random=Math.random)=>({id:Math.floor(random()*0xffffffff).toString(16).padStart(8,'0'),added:now,collapsed:false});
// Pure: which tickets to add the panel to. `issues` carry {id,key,panelValue}; `alreadyAdded` is the set of ids the
// board added before. At most `limit` per board load.
export function ticketsNeedingPanel(issues,alreadyAdded,limit=25){
 return (Array.isArray(issues)?issues:[]).filter(i=>i&&!panelShown(i.panelValue)&&!alreadyAdded.has(String(i.id))).slice(0,limit);
}
