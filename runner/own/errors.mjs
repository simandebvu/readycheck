// Every failure on the customer-run path is one of these fixed, secret-free codes.
// Nothing from a page, a model, a child process or an exception message is ever placed in a result.
export const CODES={
 TARGET_NOT_ALLOWED:'The target address is not on this runner\'s allowed list.',
 JOB_INVALID:'The job from Jira was not in the expected form.',
 JOB_EXPIRED:'The run was not finished before it expired.',
 APPROVAL_CHANGED:'Jira no longer authorizes this run.',
 SIGN_IN_CMD_FAILED:'The sign-in command did not finish successfully.',
 SIGN_IN_CMD_TIMEOUT:'The sign-in command did not finish in time.',
 STORAGE_STATE_INVALID:'The saved sign-in file is missing, too large or not for this site.',
 SIGN_IN_EXPIRED:'The saved sign-in is no longer valid for this site.',
 TARGET_UNREACHABLE:'The target page could not be opened.',
 NAVIGATION_BLOCKED:'The page tried to leave the approved site or change server data.',
 SUBMISSION_LIMIT:'The form submission limit was reached (3 per run).',
 BROWSER_BLOCKED:'A pop-up, dialog or download stopped the run.',
 REPEATED_ACTION:'The same action was attempted twice on the same page state.',
 MODEL_UNAVAILABLE:'The model endpoint could not be reached or refused the request.',
 MODEL_BAD_RESPONSE:'The model did not return a valid decision.',
 MODEL_INPUT_TOO_LARGE:'The page was too large to send to the model.',
 MODEL_LIMIT:'The model request allowance for this run was reached.',
 EVIDENCE_UNSUPPORTED:'The model cited evidence that was not on the page.',
 BUDGET_EXHAUSTED:'The step budget ran out before every check was settled.',
 RUNNER_INTERRUPTED:'The runner stopped before this run finished.',
 RUN_STOPPED:'The run stopped before a verdict was reached.'
};
export class OwnRunnerError extends Error{
 constructor(code='RUN_STOPPED'){const c=Object.hasOwn(CODES,code)?code:'RUN_STOPPED';super(c+': '+CODES[c]);this.name='OwnRunnerError';this.code=c;}
}
// Maps any thrown value to a fixed code. Unknown errors become RUN_STOPPED; their text is discarded.
export function classify(error,{blocked=''}={}){
 if(error instanceof OwnRunnerError)return error.code;
 const cause=error?.cause;if(cause instanceof OwnRunnerError)return cause.code;
 const text=[blocked,error?.message,cause?.message].map(v=>typeof v==='string'?v:'').join('\n');
 if(text.includes('SIGN_IN_EXPIRED'))return 'SIGN_IN_EXPIRED';
 if(text.includes('Form submission limit'))return 'SUBMISSION_LIMIT';
 if(/New windows|browser dialog|Downloads require/.test(text))return 'BROWSER_BLOCKED';
 if(/Unsupported navigation|left the approved/.test(text))return 'NAVIGATION_BLOCKED';
 if(text.includes('Repeated action blocked'))return 'REPEATED_ACTION';
 if(/Invalid model decision|unavailable or unsupported control/.test(text))return 'MODEL_BAD_RESPONSE';
 if(/missing or invented browser evidence|evidence-backed outcome/.test(text))return 'EVIDENCE_UNSUPPORTED';
 return 'RUN_STOPPED';
}
export const reasonFor=code=>'INCONCLUSIVE: '+(CODES[code]??CODES.RUN_STOPPED)+' ['+(Object.hasOwn(CODES,code)?code:'RUN_STOPPED')+']';
