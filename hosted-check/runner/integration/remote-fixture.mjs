import {createHash} from 'node:crypto';
export const hash=text=>createHash('sha256').update(text).digest('hex');
// Vercel appends its preview toolbar after the source document. The runner
// blocks this external script; exclude only this exact provider-owned trailer.
export const fixtureSource=text=>text.replace(/<script async data-explicit-opt-in="true" data-deployment-id="dpl_[A-Za-z0-9]+" src="https:\/\/vercel\.live\/_next-live\/feedback\/feedback\.js"><\/script>$/, '');
export function validatePreviewReceipt(d,policy){
 const u=new URL(d?.url);
 if(d.environment!=='preview'||d.status!=='success'||d.repository!==policy.repository||!new RegExp('^'+policy.vercelProject+'-[a-z0-9]+-'+policy.vercelTeam+'\\.vercel\\.app$').test(u.hostname)||u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!/^[a-f0-9]{40}$/.test(d.sha))throw Error('Unverified synthetic preview receipt');
 return u.origin;
}
export async function verifyRemoteFixture(d,{fetcher=fetch,policy}={}){
 const origin=validatePreviewReceipt(d,policy);
 const get=async url=>{const r=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(`Preview preflight HTTP ${r.status}`);return r.text();};
 const contract=JSON.parse(await get(origin+'/readycheck-fixture.json'));
 const storageKeys={'readycheck-static-invoice-v1':'readycheck.invoice','readycheck-static-catalogue-v1':'readycheck.catalogue'};
 if(!storageKeys[contract.protocol]||contract.synthetic!==true||contract.reset!=='fresh-browser-context'||contract.storageKey!==storageKeys[contract.protocol])throw Error('Missing synthetic reset contract');
 const html=await get(origin+'/');
 const source=await get(`https://raw.githubusercontent.com/${d.repository}/${d.sha}/index.html`);
 if(hash(fixtureSource(html))!==hash(source))throw Error('Preview does not match the pinned commit fixture');
 return {origin,fixtureHash:hash(fixtureSource(html)),reset:'fresh-browser-context',synthetic:true,protocol:contract.protocol,storageKey:contract.storageKey};
}
export function initialStateIsClean({stored,body,allSelected},protocol='readycheck-static-invoice-v1'){
 if(protocol==='readycheck-static-catalogue-v1')return stored===null&&allSelected===true&&['3 products','Trail Backpack','Camp Mug','Rain Jacket'].every(t=>body.includes(t));
 if(protocol!=='readycheck-static-invoice-v1')return false;
 return stored===null&&body.includes('No invoices yet.')&&!body.includes('Invoice INV-1042');
}
export function catalogueJourneyCompleted(actions){return actions.includes('Available only')&&actions.indexOf('Clear filter')>actions.indexOf('Available only');}

