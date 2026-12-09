// Shared by the panel and evaluator: classifying a criterion performs no I/O.
export function previewCriterionKind(criterion){
 const text=String(criterion??'').trim();
 if(/^HTTP 200[.!]?$/i.test(text))return 'HTTP_STATUS';
 if(/^Title contains ["“][^"“”]+["”][.!]?$/i.test(text))return 'DOCUMENT_TITLE';
 return 'BROWSER_REQUIRED';
}
export function previewPlan(criteria=[]){
 return criteria.map(criterion=>({criterion,kind:previewCriterionKind(criterion),
  label:previewCriterionKind(criterion)==='BROWSER_REQUIRED'?'Browser evidence required':'Preview check — HTTP / title',
  status:'UNVERIFIED'}));
}
