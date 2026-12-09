import {customerRunPolicy} from './entitlement.mjs';
export async function synchronizedPolicy({env,context,fetchPolicy,now=Date.now}){
 const base=customerRunPolicy(env,context);
 if(env.READYCHECK_CUSTOMER_BILLING_SYNC!=='true')return base;
 const deny={limit:0,period:'UTC_MONTH',billingStatus:'PENDING'};
 // Sync is explicit opt-in; inactive or ambiguous licenses never get fallback grants.
 if(env.READYCHECK_CUSTOMER_ACCESS_MODE!=='MARKETPLACE'||!context?.installationAri?.installationId||context.license?.active!==true)return deny;
 if(context.license.isEvaluation===true)return base;
 if(context.license.isEvaluation!==false||!context.license.ccpEntitlementId)return deny;
 try{
  const value=await fetchPolicy();
  if(value?.billingStatus!=='SYNCED'||value.entitlementId!==context.license.ccpEntitlementId||value.period!=='UTC_MONTH'||!Number.isSafeInteger(value.limit)||value.limit<0||value.limit>10000||!Number.isFinite(value.expiresAt)||value.expiresAt<=now()||value.expiresAt>now()+300000)return deny;
  if(value.scope==='SUBSCRIPTION'&&(!Number.isSafeInteger(value.sharedRemaining)||value.sharedRemaining<0||value.sharedRemaining>value.limit))return deny;
  // Publisher funding ceiling remains separate from commercial entitlement.
  return {limit:Math.min(base.limit,value.limit),period:'UTC_MONTH',billingStatus:'SYNCED',...(value.scope==='SUBSCRIPTION'?{scope:'SUBSCRIPTION',sharedRemaining:value.sharedRemaining}:{})};
 }catch{return deny;}
}
