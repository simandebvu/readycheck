import {validateDecision,DecisionValidationError} from './protocol.mjs';
const reasons=new Set(['STOP','MAX_TOKENS','SAFETY','RECITATION','LANGUAGE','OTHER','BLOCKLIST','PROHIBITED_CONTENT','SPII','MALFORMED_FUNCTION_CALL','IMAGE_SAFETY','UNEXPECTED_TOOL_CALL','TOO_MANY_TOOL_CALLS','MALFORMED_RESPONSE','CONTINUATION','FINISH_REASON_UNSPECIFIED']);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const count=n=>Number.isSafeInteger(n)?Math.min(n,1000):0;
// Diagnostics deliberately contain only allowlisted labels, booleans and counts.
// Never retain thought text, signatures, metadata values, finishMessage or model text.
export function responseSummary(payload){
 const candidates=Array.isArray(payload?.candidates)?payload.candidates:[],c=candidates[0],parts=Array.isArray(c?.content?.parts)?c.content.parts:[];
 return {candidateCount:count(candidates.length),finishReason:reasons.has(c?.finishReason)?c.finishReason:'UNKNOWN_OR_MISSING',partCount:count(parts.length),textParts:count(parts.filter(p=>typeof p?.text==='string'&&p.thought!==true).length),thoughtParts:count(parts.filter(p=>p?.thought===true).length),signatureParts:count(parts.filter(p=>typeof p?.thoughtSignature==='string').length)};
}
export class GeminiResponseError extends Error {
 constructor(category,payload){const diagnostic={category,...responseSummary(payload)};super(`Gemini response rejected [${category}; finish=${diagnostic.finishReason}; parts=${diagnostic.partCount}]; no automatic retry.`);this.name='GeminiResponseError';this.diagnostic=diagnostic;}
}
export function parseGeminiResponse(payload){
 const fail=category=>{throw new GeminiResponseError(category,payload);};
 if(!object(payload))fail('INVALID_ENVELOPE');
 if(payload.error)fail('PROVIDER_ERROR');
 if(payload.promptFeedback?.blockReason&&payload.promptFeedback.blockReason!=='BLOCK_REASON_UNSPECIFIED')fail('PROMPT_BLOCKED');
 if(!Array.isArray(payload.candidates)||payload.candidates.length!==1)fail('CANDIDATE_COUNT');
 const c=payload.candidates[0];if(!object(c))fail('INVALID_CANDIDATE');
 if(c.safetyRatings!==undefined&&!Array.isArray(c.safetyRatings))fail('INVALID_SAFETY_METADATA');
 if(c.safetyRatings?.some(r=>r?.blocked===true))fail('CANDIDATE_BLOCKED');
 if(c.finishReason==='MAX_TOKENS'||c.finishReason==='CONTINUATION')fail('OUTPUT_INCOMPLETE');
 if(c.finishReason!=='STOP')fail('NON_STOP_FINISH');
 const parts=c.content?.parts;if(!Array.isArray(parts)||!parts.length||parts.length>32)fail('PART_COUNT');
 const text=[];
 for(const p of parts){
  if(!object(p))fail('INVALID_PART');
  // Unknown data modalities, functions and executable code fail closed, even in a thought part.
  if(Object.keys(p).some(k=>!['text','thought','thoughtSignature','partMetadata'].includes(k)))fail('UNSUPPORTED_PART');
  if(('thought' in p&&typeof p.thought!=='boolean')||('thoughtSignature' in p&&typeof p.thoughtSignature!=='string')||('partMetadata' in p&&!object(p.partMetadata)))fail('INVALID_PART_METADATA');
  if('text' in p&&typeof p.text!=='string')fail('INVALID_TEXT');
  if(!('text' in p)&&!p.thoughtSignature)fail('MISSING_TEXT');
  if(p.thought!==true&&typeof p.text==='string')text.push(p.text);
 }
 const combined=text.join('');if(!combined.trim())fail('EMPTY_DECISION');
 let decision;try{decision=JSON.parse(combined);}catch{fail('DECISION_JSON');}
 try{validateDecision(decision);}catch(error){
  const e=new GeminiResponseError('DECISION_SCHEMA',payload);
  if(error instanceof DecisionValidationError){e.diagnostic.validationCode=error.code;e.message+=` Rule: ${error.code}.`;}
  throw e;
 }
 return {decision,diagnostic:{category:'ACCEPTED',...responseSummary(payload)}};
}
