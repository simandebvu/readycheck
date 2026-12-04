export function resultReason(result){
 if(result?.verdict==='INCONCLUSIVE'&&result.reason==='Browser reset or pinned preview verification failed.'){
  const detail=result.evidence?.find(v=>typeof v==='string'&&v.startsWith('Execution stopped: '));
  if(detail)return 'Saved execution evidence: '+detail.slice('Execution stopped: '.length)+' (The original summary used a generic integrity error.)';
 }
 return result?.reason;
}
