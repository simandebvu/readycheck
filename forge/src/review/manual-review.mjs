// Quoted UI text is evidence of a label, even when it names a role or action.
// Conditions outside those labels need evidence beyond our browser primitives.
const conditions=[
 [/\b(?:admins?|administrators?|managers?|guests?|anonymous users?|unauthenticated|non[- ]?members?|roles?|permissions?|restricted to|only for|only (?:the )?\w+ (?:can|may|should|must)|visible (?:only )?to)\b/i,'Verify access with both allowed and excluded accounts.'],
 [/\b(?:above|below|underneath|to the (?:left|right) of|sorted|in (?:this|that|the following) order|precedes?|follows?)\b|""\s+(?:comes? |appears? )?(?:before|after)\s+""/i,'Verify the relative position or order of the items.'],
 [/\b(?:within|under|less than|at most|no more than|in|for|after)\s+(?:\d+(?:\.\d+)?|one|two|three|four|five|ten|a)\s*(?:ms|s|secs?|seconds?|milliseconds?|minutes?)\b/i,'Measure elapsed time against the stated limit.'],
 [/\b(?:duplicates?|twice|exactly once|only once|double[- ]?(?:click|submit)|idempoten\w*)\b/i,'Repeat the action and verify the number of effects.'],
 [/\b(?:deliver(?:s|ed|y|ing)?|(?:send\w*|sent|receiv\w*)\b[^.]{0,60}\b(?:e-?mails?|sms|notifications?)|(?:e-?mails?|sms|notifications?)\b[^.]{0,60}\b(?:sent|received|delivered))\b/i,'Verify delivery and the number received at the destination.'],
 [/\b(?:reload\w*|refresh\w*|reopen\w*|persist\w*|new session)\b/i,'Repeat the stated session or page change and verify the result again.']
];
export function manualReason(text){
 const prose=String(text??'').replace(/[“”„‟«»]/g,'"').replace(/"[^"]*"/g,'""').replace(/\s+/g,' ');
 return conditions.find(([pattern])=>pattern.test(prose))?.[1]??'';
}
