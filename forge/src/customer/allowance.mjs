// Publisher-only lifetime caps. No client input, monetary grants, or reset periods.
export function installationRunLimit(raw, installationId) {
 try {
  const limits=JSON.parse(raw??'{}');
  if(!limits||Array.isArray(limits)||typeof limits!=='object'||!Object.hasOwn(limits,installationId))return 0;
  const value=limits[installationId];
  return Number.isSafeInteger(value)&&value>=0&&value<=10000?value:0;
 } catch {return 0;}
}
export function allowanceSummary(limit,reserved,enabled) {
 const total=Number.isSafeInteger(limit)&&limit>=0&&limit<=10000?limit:0;
 return {scope:'INSTALLATION',period:'LIFETIME',limit:total,reserved,remaining:Math.max(0,total-reserved),executionEnabled:enabled===true};
}

// Preserve append-only job history. Period rollover changes the accounting window,
// never a counter, job key, reservation, or monetary budget.
export function allowanceWindow(policy, at) {
 if(policy?.period!=='UTC_MONTH')return {period:'LIFETIME',startsAt:null,resetsAt:null};
 const date=new Date(at);
 if(!Number.isFinite(date.getTime()))throw Error('Invalid allowance clock');
 return {period:'UTC_MONTH',startsAt:new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),1)).toISOString(),resetsAt:new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1)).toISOString()};
}
export function jobsInWindow(jobs, window) {
 if(window.period==='LIFETIME')return jobs;
 const start=Date.parse(window.startsAt),end=Date.parse(window.resetsAt);
 // Undated legacy records count conservatively, rather than silently granting runs.
 return jobs.filter(j=>{const at=Date.parse(j.startedAt);return !Number.isFinite(at)||(at>=start&&at<end);});
}
export function periodAllowance(policy,jobs,enabled,at) {
 const window=allowanceWindow(policy,at),summary=allowanceSummary(policy?.limit,jobsInWindow(jobs,window).length,enabled);
 return {...summary,...window,...(policy?.scope==='SUBSCRIPTION'?{scope:'SUBSCRIPTION',remaining:Math.min(summary.remaining,Number.isSafeInteger(policy.sharedRemaining)?Math.max(0,policy.sharedRemaining):0)}:{}),lifetimeReserved:jobs.length,...(policy?.billingStatus?{billingStatus:policy.billingStatus}:{})};
}
export function jobWithinAllowance(policy,jobs,job) {
 const at=Date.parse(job.startedAt);
 if(policy?.period==='UTC_MONTH'&&!Number.isFinite(at))return false;
 const rows=jobsInWindow(jobs,allowanceWindow(policy,at));
 const ordinal=rows.findIndex(j=>j.slot===job.slot)+1;
 return ordinal>0&&ordinal<=allowanceSummary(policy?.limit,0,false).limit;
}
