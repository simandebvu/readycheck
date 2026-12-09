import {createHash} from 'node:crypto';
import {validatePreviewUrl,validateAnyHostUrl,isVercelPreview,validSiteToken,validBuildLabel} from '../review/project-config.mjs';
// One sentence for every failure on a site that is not on *.vercel.app, so the check cannot be used to probe hosts or ports.
export const INSPECT_FAILED='The site could not be verified. Check the address and the marker file.';
const contractOk=contract=>contract.synthetic===true&&contract.reset==='fresh-browser-context'&&(contract.protocol==='readycheck-browser-v1'&&contract.persistence==='browser-only'||['readycheck-static-catalogue-v1','readycheck-static-invoice-v1'].includes(contract.protocol));
const receiptFor=(url,origin,contract,html)=>{const bytes=JSON.stringify({contract,html});return {url,sha:createHash('sha1').update(bytes).digest('hex'),fixtureHash:createHash('sha256').update(bytes).digest('hex'),origin,synthetic:true,reset:'fresh-browser-context',targetType:'CONTENT_FINGERPRINT'};};
// A site that is not on *.vercel.app. Runs only on the browser service: `guard` fetches through the network guard
// (public addresses only, no redirects, byte limit) and reports the address it connected to. Forge has no guard and cannot take this path.
async function inspectAnyHost(raw,{siteToken,guard}){
 const url=validateAnyHostUrl(raw),u=new URL(url);
 if(typeof guard?.get!=='function'||!validSiteToken(siteToken))throw Error('Guard and site token required');
 const marker=await guard.get(u.origin+'/readycheck-fixture.json');
 if(marker.status!==200||String(marker.contentType).split(';')[0].trim().toLowerCase()!=='application/json')throw Error('Marker unavailable');
 const contract=JSON.parse(marker.text);
 if(!contract||typeof contract!=='object'||Array.isArray(contract)||!contractOk(contract))throw Error('Synthetic fresh-browser reset contract required');
 // The owner's consent: this project's token must be listed.
 const owners=contract.owners;
 if(!Array.isArray(owners)||owners.length<1||owners.length>10||!owners.every(validSiteToken)||!owners.includes(siteToken))throw Error('Owner consent missing');
 if(contract.build!==undefined&&!validBuildLabel(contract.build))throw Error('Invalid build name');
 const page=await guard.get(url);
 if(page.status!==200)throw Error('Preview unavailable');
 const html=page.text;
 if(/<script[^>]+src\s*=/i.test(html))throw Error('This release supports self-contained static synthetic previews only');
 if(typeof page.address!=='string'||!page.address)throw Error('No vetted address');
 // `address` is where the page was fetched from after vetting. The browser is pinned to it; it is never sent to Jira.
 return {...receiptFor(url,u.origin,contract,html),...(contract.build!==undefined?{buildLabel:contract.build}:{}),address:page.address};
}
export async function inspectTarget(raw,{fetcher=fetch,anyHost=false,siteToken,guard}={}){
 if(anyHost===true&&!isVercelPreview(raw)){try{return await inspectAnyHost(raw,{siteToken,guard});}catch{throw Error(INSPECT_FAILED);}}
 // *.vercel.app, exactly as before the switch existed.
 const url=validatePreviewUrl(raw,{anyHost:false}),u=new URL(url);
 if(u.search||u.pathname!=='/')throw Error('Use the root of a public synthetic preview');
 async function read(path){const r=await fetcher(path,{redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Preview unavailable');const text=await r.text();if(text.length>500000)throw Error('Preview too large');return text;}
 const contract=JSON.parse(await read(u.origin+'/readycheck-fixture.json'));
 if(!contractOk(contract))throw Error('Synthetic fresh-browser reset contract required');
 // The Vercel toolbar script is removed before the script rule, and only on *.vercel.app.
 const html=await read(url);if(/<script[^>]+src\s*=/i.test(html.replace(/<script async data-explicit-opt-in="true"[^>]+><\/script>$/, '')))throw Error('This release supports self-contained static synthetic previews only');
 return {...receiptFor(url,u.origin,contract,html),...(anyHost===true&&validBuildLabel(contract.build)?{buildLabel:contract.build}:{})};
}
export async function verifyTarget(deployment,options){const receipt=await inspectTarget(deployment.url,options);if(receipt.sha!==deployment.sha||receipt.fixtureHash!==deployment.fixtureHash)throw Error('Approved preview content changed');return receipt;}
// What Jira accepts back from the browser service's inspection: the same receipt shape as a local inspection, and nothing else.
export function remoteReceipt(body,url){
 const r=body?.ok===true?body.receipt:null;
 if(!r||r.url!==url||r.origin!==new URL(url).origin||!/^[a-f0-9]{40}$/.test(r.sha??'')||!/^[a-f0-9]{64}$/.test(r.fixtureHash??'')||r.synthetic!==true||r.reset!=='fresh-browser-context'||r.targetType!=='CONTENT_FINGERPRINT'||r.buildLabel!==undefined&&!validBuildLabel(r.buildLabel))throw Error(INSPECT_FAILED);
 return {url,sha:r.sha,fixtureHash:r.fixtureHash,origin:r.origin,synthetic:true,reset:'fresh-browser-context',targetType:'CONTENT_FINGERPRINT',...(r.buildLabel!==undefined?{buildLabel:r.buildLabel}:{})};
}
