// Append-only contiguous slots. Strong point reads avoid eventually-consistent
// query results being mistaken for available allowance. Existing keys never move.
export const customerJobKey=n=>'customer-job-v1:'+n;
export function validSlot(value){return Number.isSafeInteger(value)&&value>=1;}
export function createCustomerHistory(store){
 async function tail(){
  if(!await store.get(customerJobKey(1)))return 0;
  let low=1,high=2;
  while(await store.get(customerJobKey(high))){low=high;if(high>Number.MAX_SAFE_INTEGER/2)throw Error('History sequence exhausted');high*=2;}
  while(high-low>1){const middle=low+Math.floor((high-low)/2);if(await store.get(customerJobKey(middle)))low=middle;else high=middle;}
  return low;
 }
 async function range(start,end){
  const rows=[];
  for(let first=start;first<=end;first+=25){
   const batch=await Promise.all(Array.from({length:Math.min(25,end-first+1)},(_,i)=>store.get(customerJobKey(first+i))));
   if(batch.some((j,i)=>!j||j.slot!==first+i))throw Error('Customer history incomplete; no new reservation permitted');
   rows.push(...batch);
  }
  return rows;
 }
 return {tail,range,all:async()=>range(1,await tail()),async page({before,limit=20}={}){
  if(!Number.isInteger(limit)||limit<1||limit>50||before!==undefined&&!validSlot(before))throw Error('Invalid history cursor or page size');
  const last=await tail(),end=before===undefined?last:Math.min(last,before-1),start=Math.max(1,end-limit+1);
  const items=end?await range(start,end):[];
  return {items:items.reverse(),nextCursor:start>1?start:null};
 }};
}
