// Quoted UI text is evidence of a label, even when it names a role or action.
// Conditions outside those labels need evidence beyond our browser primitives.
const conditions=[
 // Conditional outcomes require evidence for the precondition and the alternate path.
 [/\b(?:if|unless|only (?:after|before|once|when|while)|even (?:when|though)|provided (?:that|the)|as long as|regardless of|depending on|in case of)\b|\b(?:when|after|before|once|until|while)\b[^.!?;]{0,90}\b(?:succeeds?|fails?|succeeded|failed|declined|approved|rejected|successful|unsuccessful|complete[ds]?|valid|invalid|accepted|denied|cancelled|canceled|paid|unpaid|pending|expired)\b/i,'Verify the condition and the alternate case. A visible message alone cannot establish when it appears.'],
 [/\b(?:in|with|as|on|using|has|is|are|appears?|turns?|becomes?|renders?) (?:an? |the )?(?:(?:bright|dark|light|solid|pale) )?(?:green|red|blue|black|white|yellow|orange|purple|pink|gr[ae]y|amber|bold|italic|underlined|transparent|colou?red)\b|\b(?:background colou?r|font (?:size|weight|colou?r)|text colou?r|border colou?r)\b/i,'Inspect the visual styling. A text match cannot establish how the result looks.'],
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
// A quoted outcome ends the assertion. Accept another known assertion or
// a simple list, but never silently discard an unfamiliar trailing clause.
function unverifiedQualifier(prose){
 // Qualifiers can precede the action or sit between the verb and the label.
 const action=/\b(?:click(?:ing|s)?|select(?:ing|s)?|press(?:ing|es)?|tap(?:ping|s)?)\s+(?:the )?""/i.exec(prose);
 if(action){
  const prefix=prose.slice(0,action.index).replace(/^on (?:the )?[\w -]{0,60}\b(?:catalogue|catalog|page|screen),\s*/i,'').trim();
  if(prefix&&!/^(?:(?:starting )?from ""[,]? |(?:when|after|once) |(?:the )?user |I |then )+$/i.test(prefix+' '))return true;
  const outcome=prose.slice(action.index+action[0].length).split(/\band\b/i).at(-1);
  const intro=/\b(?:shows?|displays?|reveals?|restores?|hides?|see)\s+([^",.!?;]*?)""/i.exec(outcome);
  if(intro&&intro[1]&&!/^(?:(?:a|an|the) )?(?:(?:message|text|label) )?$/i.test(intro[1]))return true;
 }
 const result=/\b(?:shows?|sees?|displays?|reveals?|restores?|contains?|includes?|hides?|removes?|lists?|expect(?:s)? to see)\s+(?:(?:a|an|the) )?(?:(?:text|message|label) )?""/gi;
 for(const match of prose.matchAll(result)){
  let rest=prose.slice(match.index+match[0].length).trim();
  while(/^(?:,\s*)?(?:and\s+)?""/i.test(rest))rest=rest.replace(/^(?:,\s*)?(?:and\s+)?""/i,'').trim();
  rest=rest.replace(/^(?:message|label|text)\b/i,'').trim().replace(/^(?:again|as before)\b/i,'').trim();
  if(/^,?\s*including\s+[^,;.!?]+[.!?]?$/i.test(rest)&&!/\b(?:for|after|before|in|when|once|only|while)\b/i.test(rest))continue;
  if(/^,?\s*with (?:a )?count of ""[.!?]?$/i.test(rest))continue;
  if(!rest||/^[.!?]$/.test(rest))continue;
  if(/^,?\s*(?:and |then |but |and then )?(?:also )?(?:shows?|displays?|hides?|removes?|reveals?|restores?|no longer (?:see|shows?))\s+/i.test(rest))continue;
  return true;
 }
 // Catch qualifiers around unquoted results and conditions before an action.
 const outsideAction=prose.replace(/\b(?:when|after|before|once) (?:the user |I )?(?:click(?:ing|s)?|select(?:ing|s)?|press(?:ing|es)?|fill(?:ing|s)?)\b/gi,'');
 return /\b(?:when|after|before|once|until|while|whenever)\s+[^,;.!?]+,?\s+(?:click(?:ing)?|select(?:ing)?|press(?:ing)?)\b/i.test(outsideAction)
  || /\b(?:shows?|displays?|reveals?|restores?|hides?)\s+[^,;.!?]+\s+(?:when|after|before|once|until|while|whenever|for|in|inside|within|during|upon)\s+/i.test(outsideAction);
}
export function manualReason(text){
 const prose=String(text??'').replace(/[“”„‟«»]/g,'"').replace(/"[^"]*"/g,'""').replace(/\s+/g,' ');
 const reason=conditions.find(([pattern])=>pattern.test(prose))?.[1];
 if(reason)return reason;
 if(unverifiedQualifier(prose))return 'Check the extra requirement separately. The visible text alone cannot verify the full statement.';
 // One recognized assertion cannot stand in for an additional operation.
 // Leave quoted lists and explicit page outcomes to the obligation mapper.
 if(/""\s*,?\s*(?:and|but|while|without)\s+(?:(?:also|then|still|never|not)\s+)*(?!show(?:s|ing)?\b|display(?:s|ing)?\b|hid(?:e|es|ing)\b|remov(?:e|es|ing)\b|restor(?:e|es|ing)\b|reveal(?:s|ing)?\b|see(?:s|ing)?\b|no longer\b)[a-z]{3,}(?:s|ing)\s+(?:[a-z]|"")/i.test(prose))
  return 'Check the additional action separately. Matching the visible text alone cannot verify it.';
 return '';
}
