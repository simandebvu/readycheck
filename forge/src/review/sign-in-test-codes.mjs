// Pure, dependency-free (safe for the page bundle, Forge and the hosted service).
// "Test sign-in" reports one fixed code and, on success, the path the site went to. Nothing else.
import {SIGN_IN_ERRORS,secretVariants} from '../../../runner/agent/browser.mjs';
const plain=text=>String(text).replace(/^[A-Z_]+: /,'');
export const SIGN_IN_TEST_MESSAGES=Object.freeze({
 SIGN_IN_OK:'Signed in. The site went to {path}.',
 ...Object.fromEntries(Object.entries(SIGN_IN_ERRORS).map(([code,text])=>[code,plain(text)])),
 SIGN_IN_TEST_RATE_LIMITED:'You can test sign-in 3 times an hour for each project. Try again a little later.',
 SIGN_IN_TEST_BUSY:'ReadyCheck\'s browser is busy. Try again in a minute.',
 SIGN_IN_TEST_PREVIEW_UNVERIFIED:'The marker file was not found on the preview, or the preview did not pass its check.',
 SIGN_IN_TEST_CHANGED:'The test account or preview changed. Refresh and try again.',
 SIGN_IN_TEST_UNAVAILABLE:'ReadyCheck\'s browser could not run the test. Try again in a minute.',
 SIGN_IN_TEST_EXPIRED:'No result within 3 minutes. Try again.'
});
// The only codes the hosted browser may report back. Everything else is decided inside Jira.
export const HOSTED_RESULT_CODES=Object.freeze(['SIGN_IN_OK',...Object.keys(SIGN_IN_ERRORS),'SIGN_IN_TEST_PREVIEW_UNVERIFIED','SIGN_IN_TEST_CHANGED','SIGN_IN_TEST_UNAVAILABLE']);
export const SIGN_IN_TEST_ACTIONS=Object.freeze(['signin-admit','signin-credentials','signin-totp','signin-complete']);
export const LANDED_MAX=120;
export const validRequestId=v=>typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v);
// A path only: starts with "/", no query, no fragment, no spaces or control characters.
export const validLanded=v=>typeof v==='string'&&v.length>=1&&v.length<=LANDED_MAX&&/^\/[\x21-\x7e]*$/.test(v)&&!/[?#]/.test(v);
export function signInTestMessage(code,landed){
 const known=Object.hasOwn(SIGN_IN_TEST_MESSAGES,code)?code:'SIGN_IN_TEST_UNAVAILABLE';
 if(known!=='SIGN_IN_OK')return SIGN_IN_TEST_MESSAGES[known];
 return validLanded(landed)?SIGN_IN_TEST_MESSAGES.SIGN_IN_OK.replace('{path}',()=>landed):'Signed in.';
}
const escapeRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Removes the password, the username and any one-time code (raw, URL-encoded, form-encoded, HTML-encoded, any letter case)
// from the landing path. Returns '' when the path cannot be shown safely.
export function scrubLanded(raw,{password='',username='',codes=[]}={}){
 // The browser cuts paths at 300 characters; a cut path could end in part of a secret, so it is not shown.
 if(typeof raw!=='string'||raw.length>=300)return '';
 const user=String(username??''),local=user.includes('@')?user.slice(0,user.lastIndexOf('@')):'';
 const secrets=[password,user,local.length>=3?local:'',...(Array.isArray(codes)?codes:[])].map(v=>String(v??'')).filter(Boolean);
 const needles=[...new Set(secrets.flatMap(secretVariants))].sort((a,b)=>b.length-a.length);
 let path=raw.split(/[?#]/)[0];
 for(const n of needles)path=path.replace(new RegExp(escapeRe(n),'gi'),'[hidden]');
 path=path.slice(0,LANDED_MAX);
 if(!validLanded(path))return '';
 // Last check, after decoding: if anything secret is still readable, show no path at all.
 let decoded=path;try{decoded=decodeURIComponent(path);}catch{}
 const low=[path.toLowerCase(),decoded.toLowerCase()];
 if(secrets.some(s=>low.some(t=>t.includes(s.toLowerCase()))))return '';
 return path;
}
