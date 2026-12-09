// Prepared entry point only. Default execution is inert, including with a key present.
const sonnet=process.env.READYCHECK_PROVIDER==='SONNET';
if(sonnet?process.env.READYCHECK_ENABLE_SONNET!=='true':process.env.READYCHECK_ENABLE_GEMINI!=='true'){
 console.log('DISABLED: no model, browser, Forge or GitHub requests.');
 process.exit(0);
}
if(!sonnet&&(process.env.READYCHECK_GEMINI_FREE_TIER_CONFIRMED!=='true'||!process.env.GEMINI_API_KEY||!process.env.READYCHECK_GEMINI_MODEL))throw Error('Explicit Free Tier review, model and private key required.');
const cap=Number(process.env.READYCHECK_AGENT_RUN_CAP??0);
if(!Number.isInteger(cap)||cap<1||cap>10)throw Error('Agent run allowance is zero or invalid.');
if(process.env.READYCHECK_GLOBAL_ENABLED!=='true'||!process.env.READYCHECK_GLOBAL_CONNECTION||!process.env.READYCHECK_GLOBAL_SITE_ID)throw Error('Canonical global judge budget is required.');
const {createClient}=await import('../native/client.mjs');
const {runOnce}=await import('../native/worker.mjs');
const {discoverPreview}=await import('../integration/github-vercel.mjs');
const {verifyAgentPreview}=await import('./preview.mjs');
const {createApprovedExecutor}=await import('./executor.mjs');
const {createGeminiAdapter}=await import('./gemini.mjs');
const {createSonnetAdapter}=await import('./sonnet.mjs');
const {createSshTransport}=await import('./ssh-transport.mjs');
const {createBrowserDriver}=await import('./browser.mjs');
const {chromium}=await import('playwright');
const {writeFile}=await import('node:fs/promises');
const connection=JSON.parse(process.env.READYCHECK_AGENT_CONNECTION??'null');
if(!connection?.issueId)throw Error('Private Forge agent connection required.');
const policy=JSON.parse(process.env.READYCHECK_PREVIEW_POLICY??'null');
if(!policy?.repository||!policy.vercelTeam||!policy.vercelProject)throw Error('Exact synthetic preview policy required.');
const {bindPilot}=await import('./pilot-binding.mjs');
const call=bindPilot(createClient(connection),{missionVersion:process.env.READYCHECK_EXPECTED_MISSION,approvalRevision:Number(process.env.READYCHECK_EXPECTED_APPROVAL),build:process.env.READYCHECK_EXPECTED_BUILD});
const verify=d=>{if(d.sha!==process.env.READYCHECK_EXPECTED_BUILD)throw Error('Preview differs from the approved pilot build.');return verifyAgentPreview(d,{policy});};
let provider;
const {createGloballyBoundExecutor}=await import('./global-gate.mjs');
const globalCall=createClient(JSON.parse(process.env.READYCHECK_GLOBAL_CONNECTION));
const executor=createGloballyBoundExecutor({call,globalCall,siteId:process.env.READYCHECK_GLOBAL_SITE_ID,makeExecutor:({call:guardedCall,wrapProvider})=>createApprovedExecutor({call:guardedCall,verify,browserFactory:r=>createBrowserDriver(chromium,r),providerFactory:()=>wrapProvider(provider=sonnet?createSonnetAdapter({enabled:true,transport:createSshTransport(),maxCalls:4}):createGeminiAdapter({enabled:true,freeTierConfirmed:true,apiKey:process.env.GEMINI_API_KEY,model:process.env.READYCHECK_GEMINI_MODEL,maxCalls:4}))})});
const fetcher=(url,options)=>fetch(url,{...options,headers:{...options.headers,...(process.env.GITHUB_TOKEN?{Authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})}});
// Forge's immutable ledger is authoritative across ephemeral hosted machines.
// This process can only attempt one job, and never refunds its cloud reservation.
try {
const result=await runOnce({issueId:connection.issueId,call,discover:issueKey=>discoverPreview({repository:policy.repository,issueKey,projectName:policy.vercelProject},{fetcher}),verify,execute:executor,ledger:{runs:[]},save:s=>writeFile('agent-delivery-private.json',JSON.stringify(s),{mode:0o600}),maxRuns:cap,allowAgent:true});
console.log(JSON.stringify(result));
} finally { console.log(JSON.stringify({provider:sonnet?'SONNET':'GEMINI',modelRequestsAttempted:provider?.calls??0,maxRequests:4,automaticRetries:0,transportDiagnostic:provider?.lastDiagnostic??null,responseDiagnostic:provider?.lastResponseDiagnostic??null})); }
