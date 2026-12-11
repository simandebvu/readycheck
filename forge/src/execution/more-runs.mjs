// "Ask for more runs": when it is offered and what the request says. Pure, shared by the ticket panel and the release board.
// Nothing here grants a run. The ReadyCheck team answers by email and sets the site's limit by hand.
export const MORE_RUNS_EMAIL='info@simakk.co.za',MORE_RUNS_SUBJECT='ReadyCheck: more runs';
export const MORE_RUNS_NOTE='Additional hosted runs are reviewed manually by email; approval and response time are not guaranteed. If a technical failure used a run, include its ticket and run time so we can review a replacement. Preflight refusals use no runs. Your own runner has no hosted-run allowance; 200 runs/project/day limit, you provide infrastructure; structured checks need no model key. Send the request below to:';
const whole=v=>Number.isSafeInteger(v)&&v>=0;
// The installation id is the key of the site's run limit. Only a plain id is ever put in the request.
const plainId=v=>/^[A-Za-z0-9-]{1,64}$/.test(String(v??''))?String(v):'';
// Refusals that mean this site, or the review period, has no free hosted runs left. Each one also says "Nothing was started".
export const isOutOfRuns=message=>/used all its free hosted runs|free hosted runs for this review period are all taken|No runs are left on this Jira site/.test(String(message??''));
// Offered when hosted runs are on for this site and 2 or fewer free runs are left, zero included,
// or when a run was just refused for lack of free runs. Returns null when it is not offered.
export function askForMore({allowance=null,own=false,refused=false}={}){
 if(own||!allowance||allowance.executionEnabled!==true||!whole(allowance.remaining)||!whole(allowance.limit))return null;
 // Monthly and subscription runs come from the plan, not from a request by email.
 if(allowance.period==='UTC_MONTH'||allowance.scope==='SUBSCRIPTION'||allowance.billingStatus)return null;
 if(allowance.remaining>2&&refused!==true)return null;
 const id=plainId(allowance.installationId);
 const body=`Please give this Jira site more ReadyCheck runs.\nJira site installation id: ${id||'not shown (please send your Jira site address)'}\nFree runs left: ${allowance.remaining} of ${allowance.limit}\nReason / intended testing:\nIf requesting replacement after a technical failure, ticket key and run time:`;
 return {email:MORE_RUNS_EMAIL,subject:MORE_RUNS_SUBJECT,body,mailto:`mailto:${MORE_RUNS_EMAIL}?subject=${encodeURIComponent(MORE_RUNS_SUBJECT)}&body=${encodeURIComponent(body)}`};
}
