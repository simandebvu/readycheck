export function inspectFixture(state,reset,count){
 const integrity=reset.reset===true&&reset.invoiceCount===0&&state.buildHash===reset.buildHash&&state.sessions.length===count&&new Set(state.sessions.map(s=>s.id)).size===count&&state.sessions.every(s=>[0,1].includes(s.invoiceCount));
 return {integrity,completedFixture:integrity&&state.sessions.every(s=>s.invoiceCount===1)};
}
