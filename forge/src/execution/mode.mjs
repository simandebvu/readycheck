// One trusted server configuration controls both approval and execution.
export function executionConfiguration(env={}) {
 const cap=value=>{const n=Number(value??0);return Number.isSafeInteger(n)&&n>=0?n:0;};
 const agent=cap(env.READYCHECK_MAX_RUNS),scripted=cap(env.READYCHECK_SCRIPTED_MAX_RUNS);
 const requested=env.READYCHECK_EXECUTION_MODE;
 const mode=requested === undefined || requested === ''
  ? (agent>0&&scripted>0?'REVIEW_ONLY':scripted>0?'SCRIPTED_BROWSER':agent>0?'BROWSER_AGENT':'REVIEW_ONLY')
  : ['REVIEW_ONLY','SCRIPTED_BROWSER','BROWSER_AGENT'].includes(requested)?requested:'REVIEW_ONLY';
 return {mode,agentCap:mode==='BROWSER_AGENT'?agent:0,scriptedCap:mode==='SCRIPTED_BROWSER'?scripted:0};
}
