import {hash,fixtureSource,validatePreviewReceipt} from '../integration/remote-fixture.mjs';
// A setup contract, not a test: no selectors, expected products or journey names.
export async function verifyAgentPreview(d,{policy,fetcher=fetch}={}){
 const origin=validatePreviewReceipt(d,policy);
 const get=async url=>{const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(`Preview verification failed (${r.status}).`);const text=await r.text();if(text.length>500000)throw Error('Preview exceeds static pilot size limit.');return text;};
 const raw=await get(origin+'/readycheck-fixture.json'),contract=JSON.parse(raw);
 const legacy=['readycheck-static-invoice-v1','readycheck-static-catalogue-v1'].includes(contract.protocol);
 if(contract.synthetic!==true||contract.reset!=='fresh-browser-context'||(!legacy&&(contract.protocol!=='readycheck-browser-v1'||contract.persistence!=='browser-only')))throw Error('Only synthetic browser-local state with a fresh-context reset is supported.');
 const pinnedContract=JSON.parse(await get(`https://raw.githubusercontent.com/${d.repository}/${d.sha}/readycheck-fixture.json`));
 if(JSON.stringify(contract)!==JSON.stringify(pinnedContract))throw Error('Preview setup contract differs from the pinned commit.');
 const html=await get(origin+'/'),pinned=await get(`https://raw.githubusercontent.com/${d.repository}/${d.sha}/index.html`);
 if(hash(fixtureSource(html))!==hash(pinned))throw Error('Preview differs from the pinned commit.');
 return {origin,fixtureHash:hash(fixtureSource(html)),reset:'fresh-browser-context',synthetic:true,protocol:contract.protocol};
}
