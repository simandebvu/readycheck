// Quoted UI text is evidence of a label, even when it names a role or action.
// Conditions outside those labels need evidence beyond our browser primitives.
const conditions=[
 // A visible label does not establish control state or layout.
 [/\b(?:is|are|be|remains?|stays?|becomes?|appears?|looks?|renders? as) (?:still |also |not )?(?:(?:dis|en)abled|inactive|unavailable|gr[ae]yed[ -]out|non-interactive)\b|\b(?:(?:dis|en)abled|inactive|unavailable|gr[ae]yed[ -]out|non-interactive) (?:button|control|link|field|checkbox)\b|\b(?:disables?|enables?) (?:the )?(?:""|button|control|link|field)\b/i,'Check whether the control accepts interaction. Its label can be visible in either state.'],
 [/\b(?:(?:top|bottom|upper|lower)[ -](?:left|right)|(?:left|right)[ -]hand (?:side|corner)|(?:top|bottom) of the (?:page|screen|panel))\b/i,'Inspect the layout. A text match cannot establish position.'],
 [/\b(?:on|at|for|using) (?:an? |the )?(?:desktops?|mobiles?|tablets?|phones?|(?:narrow|wide|small|large) screens?)\b|\b(?:desktop|mobile|tablet|phone)[ -]only\b/i,'Check the required device or viewport. Compare other sizes if visibility is restricted.'],
 // Some outcomes need evidence outside the rendered text, even when a check
 // already matches the confirmation next to them.
 [/\b(?:sign(?:ing|s|ed)?|log(?:ging|s|ged)?) (?:out|off) (?:and|then|followed by)\b|\b(?:next (?:login|sign-in)|signing back in|logging back in)\b/i,'Start a new session and verify the result again.'],
 [/\b(?:sends?|sent|emails?|receives?|issues?) (?:an? |the )?(?:order |payment )?(?:receipt|notification|confirmation (?:email|message))\b/i,'Check delivery at the destination. A confirmation on the page does not establish receipt.'],
 [/\b(?:second|extra|additional|another) (?:order|payment|charge|booking|reservation|record|transaction|request)\b|\b(?:charges?|debits?|bills?) (?:the |an? )?(?:customer|account|buyer|card|user|client)\b/i,'Verify the resulting records and transaction count separately from the confirmation message.'],
 [/\b(?:updates?|reduces?|decrements?|increases?|increments?|reserves?|deducts?|adjusts?|changes?) (?:the )?(?:inventory|stock|database|ledger)\b(?! (?:label|badge|text|message|counter)\b)/i,'Check the underlying record. The visible confirmation alone cannot establish that the data changed.'],
 [/\b(?:admins?|administrators?|managers?|guests?|anonymous users?|unauthenticated|non[- ]?members?|roles?|permissions?|restricted to|only for|only (?:the )?\w+ (?:can|may|should|must)|visible (?:only )?to)\b/i,'Verify access with both allowed and excluded accounts.'],
 [/\b(?:above|below|underneath|to the (?:left|right) of|sorted|in (?:this|that|the following) order|precedes?|follows?)\b|""\s+(?:comes? |appears? )?(?:before|after)\s+""/i,'Verify the relative position or order of the items.'],
 [/\b(?:within|under|less than|at most|no more than|in|for|after)\s+(?:\d+(?:\.\d+)?|one|two|three|four|five|ten|a)\s*(?:ms|s|secs?|seconds?|milliseconds?|minutes?)\b/i,'Measure elapsed time against the stated limit.'],
 [/\b(?:duplicates?|twice|exactly once|only once|double[- ]?(?:click|submit)|idempoten\w*)\b/i,'Repeat the action and verify the number of effects.'],
 [/\b(?:deliver(?:s|ed|y|ing)?|(?:send\w*|sent|receiv\w*)\b[^.]{0,60}\b(?:e-?mails?|sms|notifications?)|(?:e-?mails?|sms|notifications?)\b[^.]{0,60}\b(?:sent|received|delivered))\b/i,'Verify delivery and the number received at the destination.'],
 [/\b(?:reload\w*|refresh\w*|reopen\w*|persist\w*|new session)\b/i,'Repeat the stated session or page change and verify the result again.']
];
export function manualReason(text){
 const prose=String(text??'').replace(/[“”„‟«»]/g,'"').replace(/"[^"]*"/g,'""').replace(/\s+/g,' ');
 const reason=conditions.find(([pattern])=>pattern.test(prose))?.[1];
 if(reason)return reason;
 // One recognized assertion cannot stand in for an additional operation.
 // Leave quoted lists and explicit page outcomes to the obligation mapper.
 if(/""\s*,?\s*(?:and|but|while|without)\s+(?:(?:also|then|still|never|not)\s+)*(?!show(?:s|ing)?\b|display(?:s|ing)?\b|hid(?:e|es|ing)\b|remov(?:e|es|ing)\b|restor(?:e|es|ing)\b|reveal(?:s|ing)?\b|see(?:s|ing)?\b|no longer\b)[a-z]{3,}(?:s|ing)\s+(?:[a-z]|"")/i.test(prose))
  return 'Check the additional action separately. Matching the visible text alone cannot verify it.';
 return '';
}
