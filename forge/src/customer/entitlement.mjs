import {installationRunLimit} from './allowance.mjs';
// Server configuration and Forge context only. Never accept licensing from a UI payload.
const cap = value => /^(0|[1-9]\d{0,4})$/.test(String(value ?? '')) && Number(value)<=10000 ? Number(value) : 0;
export function customerRunLimit(env, context) {
 const mode = env.READYCHECK_CUSTOMER_ACCESS_MODE ?? 'MANUAL';
 const id = context?.installationAri?.installationId;
 if (!id) return 0;
 if (mode === 'MANUAL') return installationRunLimit(env.READYCHECK_CUSTOMER_RUN_LIMITS, id);
 // Every site gets the trial number. A site named in the limits map gets its own number when that is larger.
 // A broken map or entry counts as 0 here, so the trial number still applies.
 if (mode === 'FREE_TRIAL') return Math.max(cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS), installationRunLimit(env.READYCHECK_CUSTOMER_RUN_LIMITS, id));
 if (mode !== 'MARKETPLACE') return 0;
 // Missing licenses fail closed. Development uses Forge-provided test licenses only.
 const license = context.license;
 if (!['PRODUCTION','DEVELOPMENT','STAGING'].includes(context.environmentType) || license?.active !== true) return 0;
 if (license.isEvaluation === true) return cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS);
 if (license.isEvaluation === false) return cap(env.READYCHECK_CUSTOMER_LICENSED_RUNS);
 // Forge simulated licenses may omit evaluation metadata. Never infer paid access.
 return Math.min(cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS),cap(env.READYCHECK_CUSTOMER_LICENSED_RUNS));
}

// Calendar-month usage is a service allowance, not a Marketplace billing anniversary.
// Only explicitly paid licenses qualify; trials and ambiguous licenses stay lifetime.
export function customerRunPolicy(env, context) {
 const limit=customerRunLimit(env,context);
 const requested=env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD??'LIFETIME';
 if(!['LIFETIME','UTC_MONTH'].includes(requested))return {limit:0,period:'LIFETIME'};
 const paid=env.READYCHECK_CUSTOMER_ACCESS_MODE==='MARKETPLACE'&&context?.license?.active===true&&context.license.isEvaluation===false;
 return {limit,period:paid&&requested==='UTC_MONTH'?'UTC_MONTH':'LIFETIME'};
}
