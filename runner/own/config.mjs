import {normalOrigins} from './executor.mjs';
import {isPolicy} from './egress.mjs';
import {MODEL_KINDS,modelEndpoint} from './provider.mjs';
import {triggerUrl} from './client.mjs';
// All settings come from the environment (or an --env-file). Nothing here is ever sent to Jira.
export function readConfig(env=process.env,argv=process.argv.slice(2)){
 const text=k=>typeof env[k]==='string'?env[k].trim():'',flag=k=>text(k).toLowerCase()==='true';
 const number=(k,fallback,min,max)=>{if(!text(k))return fallback;const n=Number(text(k));if(!Number.isFinite(n)||n<min||n>max)throw Error(k+' must be between '+min+' and '+max+'.');return n;};
 const url=text('READYCHECK_URL');if(!url)throw Error('READYCHECK_URL is required: the runner address shown in Jira under Setup.');
 triggerUrl(url);
 const stateDir=text('READYCHECK_STATE_DIR');if(!stateDir)throw Error('READYCHECK_STATE_DIR is required: a private folder where the runner keeps its pairing.');
 const allowedOrigins=normalOrigins(text('READYCHECK_ALLOWED_ORIGINS'));
 if(!allowedOrigins.length)throw Error('READYCHECK_ALLOWED_ORIGINS is required: the sites this runner may test, for example https://staging.example.com');
 const extraOrigins=normalOrigins(text('READYCHECK_EXTRA_ORIGINS'));
 const kind=text('READYCHECK_MODEL_KIND')||'anthropic';
 if(kind!=='deterministic'&&!MODEL_KINDS.includes(kind))throw Error('READYCHECK_MODEL_KIND must be "deterministic", "anthropic" or "openai-compatible".');
 let model=null;
 if(kind!=='deterministic'){
  const allowHttp=flag('READYCHECK_MODEL_ALLOW_HTTP'),modelUrl=text('READYCHECK_MODEL_URL')||(kind==='anthropic'?'https://api.anthropic.com/v1/messages':'');
  if(!modelUrl)throw Error('READYCHECK_MODEL_URL is required for an openai-compatible model: the full chat completions address.');
  modelEndpoint(modelUrl,{allowHttp});
  const key=env.READYCHECK_MODEL_KEY??'';if(key.length<8)throw Error('READYCHECK_MODEL_KEY is required.');
  const name=text('READYCHECK_MODEL_NAME');if(!name)throw Error('READYCHECK_MODEL_NAME is required: the model your endpoint should use.');
  model={kind,url:modelUrl,key,name,allowHttp};
 }
 const deterministicFirst=kind==='deterministic'||text('READYCHECK_DETERMINISTIC_FIRST').toLowerCase()!=='false';
 const signedInText=text('READYCHECK_SIGNED_IN_TEXT');if(signedInText.length>200)throw Error('READYCHECK_SIGNED_IN_TEXT must be 200 characters or fewer.');
 const signedOutPath=text('READYCHECK_SIGNED_OUT_PATH');if(signedOutPath&&!/^\/[A-Za-z0-9._~\/-]{1,200}$/.test(signedOutPath))throw Error('READYCHECK_SIGNED_OUT_PATH must be a path on your site, for example /login');
 // Also honor the names emitted by earlier downloaded workflows.
 const legacy=text('READYCHECK_EVIDENCE_POLICY');
 if(legacy&&text('READYCHECK_EVIDENCE')&&legacy!==text('READYCHECK_EVIDENCE'))throw Error('Conflicting evidence settings. Keep only READYCHECK_EVIDENCE.');
 const evidence=text('READYCHECK_EVIDENCE')||legacy;if(evidence&&!isPolicy(evidence))throw Error('READYCHECK_EVIDENCE must be VERDICT_ONLY, REDACTED_LINES or FULL.');
 return {
  url,stateDir,allowedOrigins,extraOrigins,
  pairingCode:text('READYCHECK_PAIRING_CODE'),
  signedInText:signedInText,signedOutPath:signedOutPath,
  signInCmd:text('READYCHECK_SIGNIN_CMD'),storageStatePath:text('READYCHECK_STORAGE_STATE'),
  model,
  deterministicFirst,
  localPolicy:evidence||undefined,
  allowSubmissions:flag('READYCHECK_ALLOW_SUBMISSIONS'),
  pollMs:number('READYCHECK_POLL_SECONDS',20,10,300)*1000,
  maxSteps:number('READYCHECK_MAX_STEPS',kind==='deterministic'?12:4,1,16),
  once:argv.includes('--once')||text('READYCHECK_ONCE')==='1',onceMinutes:number('READYCHECK_ONCE_MINUTES',10,1,60)
 };
}
