export async function createBrowserDriver(chromium,{origin}){
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',acceptDownloads:false});
  let violation='',targets=new Map();
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin||!['GET','HEAD'].includes(req.method())){if(req.isNavigationRequest()||u.origin===origin)violation='Unsupported navigation or server mutation was blocked.';await route.abort();return;}
   await route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(5000);
  page.on('popup',async popup=>{violation='New windows are outside this runner scope.';await popup.close().catch(()=>{});});
  page.on('dialog',async dialog=>{violation='A browser dialog blocked this journey.';await dialog.dismiss().catch(()=>{});});
  page.on('download',async download=>{violation='Downloads require a separately supported evidence handler.';await download.cancel().catch(()=>{});});
  const safe=()=>{if(violation)throw Error(violation);if(new URL(page.url()).origin!==origin)throw Error('Browser left the approved preview origin.');};
  return {
   async open(url){if(new URL(url).origin!==origin)throw Error('Unapproved preview URL.');await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});safe();},
   async observe(id){
    safe();for(const old of targets.values())await old.handle.dispose();targets=new Map();
    const controls=[];
    for(const h of await page.locator('button,a,input,textarea,[role="button"],[role="link"]').elementHandles()){
     if(controls.length>=60){await h.dispose();continue;}
     if(!await h.isVisible()||!await h.isEnabled()){await h.dispose();continue;}
     const meta=await h.evaluate(el=>({tag:el.tagName.toLowerCase(),type:el.getAttribute('type')??'',role:el.getAttribute('role')??'',name:el.getAttribute('aria-label')||Array.from(el.labels??[]).map(l=>l.innerText).join(' ')||el.innerText||el.getAttribute('placeholder')||'',href:el.tagName==='A'?el.href:null}));
     if(!meta.name.trim()||/password|credit.?card|card.?number|security.?code|api.?key|secret|token/i.test(meta.name)||meta.type==='password'||meta.type==='file'){await h.dispose();continue;}
     const actions=['button','a'].includes(meta.tag)||['button','link'].includes(meta.role)?['click']:meta.tag==='textarea'||(meta.tag==='input'&&['','text','search','email'].includes(meta.type))?['fill']:[];
     if(meta.href&&new URL(meta.href).origin!==origin||!actions.length){await h.dispose();continue;}
     const control={id:'c'+controls.length,role:meta.role||(meta.tag==='a'?'link':actions[0]==='fill'?'textbox':'button'),name:meta.name.trim().slice(0,200),actions};
     controls.push(control);targets.set(control.id,{handle:h,control});
    }
    return {id,url:page.url(),text:(await page.locator('body').innerText()).slice(0,14000),controls};
   },
   async act(d){safe();const target=targets.get(d.target);if(!target||!target.control.actions.includes(d.action)||!await target.handle.isVisible()||!await target.handle.isEnabled())throw Error('Control changed or is no longer actionable.');if(d.action==='click')await target.handle.click();else await target.handle.fill(d.value);await page.waitForLoadState('domcontentloaded');safe();},
   async close(){await browser.close();}
  };
 }catch(e){await browser.close();throw e;}
}
