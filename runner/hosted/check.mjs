import {compile} from './profile.mjs';
export async function checkCatalogue(page,mission){
 const plan=compile(mission),observations=[];
 const names=()=>page.locator('#products h2').allTextContents();
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const all=['Trail Backpack','Camp Mug','Rain Jacket'],available=['Trail Backpack','Rain Jacket'];
 for(const c of plan.checks){
  let pass=false,actual;
  if(c.id==='all'){await page.getByRole('button',{name:'All products',exact:true}).click();actual=await names();pass=same(actual,all);}
  if(c.id==='available'){await page.getByRole('button',{name:'Available only',exact:true}).click();actual=await names();pass=same(actual,available);}
  if(c.id==='clear'){await page.getByRole('button',{name:'Available only',exact:true}).click();await page.getByRole('button',{name:'Clear filter',exact:true}).click();actual=await names();pass=same(actual,all);}
  if(c.id==='count'){
   await page.getByRole('button',{name:'Available only',exact:true}).click();
   const label=page.locator('#count');const text=await label.innerText();const count=await label.boundingBox();const filter=await page.getByRole('button',{name:'Available only',exact:true}).boundingBox();
   const beside=Boolean(count&&filter&&Math.abs((count.y+count.height/2)-(filter.y+filter.height/2))<48);
   actual={visible:await label.isVisible(),text,besideFilter:beside};pass=actual.visible&&text==='2 products'&&beside;
  }
  observations.push({criterion:c.text,passed:pass,actual});
 }
 return {verdict:observations.every(x=>x.passed)?'PASSED':'FAILED',reason:'Fixed scripted catalogue checks; no AI agent was invoked.',evidence:observations.map(x=>`${x.passed?'PASS':'FAIL'}: ${x.criterion}. Observed ${JSON.stringify(x.actual)}`),integrity:true};
}
