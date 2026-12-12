// Fixed, secret-free sign-in failures. Nothing from the page or from Playwright is ever put in these messages.
export const SIGN_IN_ERRORS={SIGN_IN_FAILED:'SIGN_IN_FAILED: Sign-in did not complete.',SIGN_IN_FORM_UNSUPPORTED:'SIGN_IN_FORM_UNSUPPORTED: The sign-in page has no standard password form that posts to the preview site.',SIGN_IN_OTP_UNAVAILABLE:'SIGN_IN_OTP_UNAVAILABLE: The site asked for a one-time code that could not be supplied.'};
export class SignInError extends Error{constructor(code='SIGN_IN_FAILED'){const c=Object.hasOwn(SIGN_IN_ERRORS,code)?code:'SIGN_IN_FAILED';super(SIGN_IN_ERRORS[c]);this.name='SignInError';this.code=c;}}
const OTP_NAME=/otp|one.?time|verification.?code|2fa|mfa|totp|passcode/i;
// Every spelling of a secret that a page could echo back: raw, URL-encoded, form-encoded and HTML-entity-encoded.
export function secretVariants(value){
 const v=String(value??'');if(!v)return [];
 const html=v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 return [...new Set([v,encodeURIComponent(v),encodeURIComponent(v).replace(/%20/g,'+'),html,html.replace(/&#39;/g,'&#x27;')])].sort((a,b)=>b.length-a.length);
}
export const hideSecrets=(text,secrets)=>secrets.reduce((t,s)=>t.split(s).join('[hidden]'),String(text??''));
// Strings only, at any depth: numbers, booleans and keys are left alone so the structure always survives.
export const hideSecretsDeep=(value,secrets)=>typeof value==='string'?hideSecrets(value,secrets):Array.isArray(value)?value.map(v=>hideSecretsDeep(v,secrets)):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,hideSecretsDeep(v,secrets)])):value;
// Own-runner only: the saved sign-in stopped working and the site sent the browser somewhere else (usually its identity provider).
export const SESSION_EXPIRED='SIGN_IN_EXPIRED: The saved sign-in is no longer valid for this site.';
// Launch flags that send every connection of this browser to one address that was checked first.
// The site name maps to that address and every other name, and every IP written in a URL, does not resolve.
// The specific rule has to come first: Chromium uses the first rule that matches. Proxy settings are ignored.
// WebRTC could send UDP to any address, past the resolver rules and the route guard: turn it off for every run.
// Replay frames: at most eight, each a half-size JPEG of at most 60000 base64 characters.
export const MAX_FRAMES=8,FRAME_MAX_CHARS=60000;
export const NO_WEBRTC_UDP='--force-webrtc-ip-handling-policy=disable_non_proxied_udp';
export function hostResolverArgs(origin,address){
 const host=new URL(origin).hostname,text=String(address??'');
 const v4=/^\d{1,3}(\.\d{1,3}){3}$/.test(text),v6=!v4&&text.includes(':')&&/^[0-9a-fA-F:]{2,39}$/.test(text);
 if(!/^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$/.test(host)||!(v4||v6))throw Error('A checked address is required for this site.');
 return ['--host-resolver-rules=MAP '+host+' '+(v6?'['+text+']':text)+', MAP * ~NOTFOUND','--no-proxy-server',NO_WEBRTC_UDP];
}
// storageState, extraOrigins, hide and sessionGuard are optional and used only by the customer-run runner.
// With their defaults the driver behaves exactly as it does for the hosted service.
export async function createBrowserDriver(chromium,{origin,testAccount=false,allowSubmissions=false,storageState=null,extraOrigins=[],hide=[],sessionGuard=false,address=null,replay=false,settle={}}){
 // Settle wait: a read counts as settled when the page text is identical on two reads `intervalMs` apart. A single-page
 // app fires domcontentloaded at once, so without this the read after an action can catch a loading or half-drawn page.
 const settleEvery=Number.isFinite(settle?.intervalMs)?settle.intervalMs:300,settleCap=Number.isFinite(settle?.capMs)?settle.capMs:3000;
 const extra=new Set(Array.isArray(extraOrigins)?extraOrigins.filter(o=>typeof o==='string'&&o!==origin):[]);
 // `address` is set only by the hosted service for a site outside *.vercel.app. HTTPS errors are never ignored.
 // A browser that cannot start a page (for example at the service's process limit) must fail, never wait forever.
 const within=(p,ms=30000)=>{let t;return Promise.race([p,new Promise((_,r)=>{t=setTimeout(()=>r(Error('The browser did not start in time.')),ms);})]).finally(()=>clearTimeout(t));};
 const browser=await chromium.launch({headless:true,timeout:30000,args:address?hostResolverArgs(origin,address):[NO_WEBRTC_UDP]});
 try{
  const context=await within(browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block',acceptDownloads:false,...(storageState?{storageState}:{})}));
  let violation='',targets=new Map();
  // Same-origin POST is allowed only (a) while the fixed sign-in step runs for a job with a test account, or
  // (b) during the checks when the admin switched form submissions on, at most three times, each path recorded.
  let signingIn=false,usedAccount=false;const hidden=Array.isArray(hide)?hide.filter(v=>typeof v==='string'&&v):[],submissions=[],frames=[];
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url()),method=req.method();
   if(u.origin===origin&&method==='POST'&&(testAccount===true&&signingIn||allowSubmissions===true&&!signingIn)){
    if(signingIn){await route.continue();return;}
    if(submissions.length<3){submissions.push(u.pathname.slice(0,300));await route.continue();return;}
    violation='Form submission limit reached (3 per run).';await route.abort();return;
   }
   // Extra origins the page may read from (never navigate to, never write to).
   if(extra.has(u.origin)&&['GET','HEAD'].includes(method)&&!req.isNavigationRequest()){await route.continue();return;}
   if(u.origin!==origin||!['GET','HEAD'].includes(method)){if(req.isNavigationRequest()||u.origin===origin)violation=sessionGuard===true&&u.origin!==origin&&req.isNavigationRequest()?SESSION_EXPIRED:'Unsupported navigation or server mutation was blocked.';await route.abort();return;}
   await route.continue();
  });
  if(typeof context.routeWebSocket==='function')await context.routeWebSocket(/.*/,ws=>ws.close()); // No sockets: every request stays visible to the guard above.
  const page=await within(context.newPage());page.setDefaultTimeout(5000);
  // Status of the last top-level page load, so an error page can never pass for a successful sign-in.
  // Privileged browser telemetry (console errors, uncaught page errors, HTTP 4xx/5xx responses) is captured
  // deterministically from Playwright without asking any LLM to read or judge it. Secrets are scrubbed at capture.
  let lastStatus=0;
  const consoleErrors=[],pageErrors=[],failedRequests=[];
  page.on('response',r=>{try{
   const status=r.status();
   if(r.request().isNavigationRequest()&&(typeof r.frame!=='function'||typeof page.mainFrame!=='function'||r.frame()===page.mainFrame()))lastStatus=status;
   if(status>=400&&failedRequests.length<20){
    const u=new URL(r.url());
    if(u.origin===origin||extra.has(u.origin))failedRequests.push({method:String(r.request().method()||'GET').slice(0,16),path:hideSecrets(u.pathname,hidden).slice(0,200),status});
   }
  }catch{}});
  page.on('console',m=>{try{if(m?.type?.()==='error'&&consoleErrors.length<10){const t=hideSecrets(m.text?.()??'',hidden).replace(/\s+/g,' ').trim().slice(0,200);if(t)consoleErrors.push(t);}}catch{}});
  page.on('pageerror',e=>{try{if(pageErrors.length<10){const t=hideSecrets(e?.message??String(e??''),hidden).replace(/\s+/g,' ').trim().slice(0,200);if(t)pageErrors.push(t);}}catch{}});
  // Requests still in flight, with when they started: a page waiting on a fetch is not settled, even if its "Loading…"
  // text holds still. A request older than the settle cap (a long poll) no longer counts, so it cannot block every read.
  const inflight=new Map();page.on('request',r=>inflight.set(r,Date.now()));for(const e of ['requestfinished','requestfailed'])page.on(e,r=>inflight.delete(r));
  const busy=()=>{const since=Date.now()-settleCap;for(const t of inflight.values())if(t>since)return true;return false;};
  page.on('popup',async popup=>{violation='New windows are outside this runner scope.';await popup.close().catch(()=>{});});
  page.on('dialog',async dialog=>{violation='A browser dialog blocked this journey.';await dialog.dismiss().catch(()=>{});});
  page.on('download',async download=>{violation='Downloads require a separately supported evidence handler.';await download.cancel().catch(()=>{});});
  const safe=()=>{if(violation)throw Error(violation);if(new URL(page.url()).origin!==origin)throw Error(sessionGuard===true?SESSION_EXPIRED:'Browser left the approved preview origin.');};
  return {
   async open(url){if(new URL(url).origin!==origin)throw Error('Unapproved preview URL.');await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});safe();},
   async observe(id){
    safe();
    // Wait (at most settleCap) until the text stops changing and no recent request is in flight; controls are then read
    // from that settled page.
    const read=async()=>hideSecrets(await page.locator('body').innerText(),hidden).slice(0,14000);
    let seenText=await read(),settled=false;const until=Date.now()+settleCap;
    while(Date.now()<until){await new Promise(r=>setTimeout(r,settleEvery));safe();const next=await read();if(next===seenText&&!busy()){settled=true;break;}seenText=next;}
    for(const old of targets.values())await old.handle.dispose();targets=new Map();
    const controls=[];
    for(const h of await page.locator('button,a,input,textarea,[role="button"],[role="link"]').elementHandles()){
     if(controls.length>=60){await h.dispose();continue;}
     if(!await h.isVisible()||!await h.isEnabled()){await h.dispose();continue;}
     // Parked off the page (a skip link at left:-999px) or collapsed to a dot: a person cannot click it, so the model is not offered it.
     const box=typeof h.boundingBox==='function'?await h.boundingBox().catch(()=>null):undefined;
     if(box!==undefined&&(!box||box.width<2||box.height<2||box.x+box.width<=0||box.y+box.height<=0)){await h.dispose();continue;}
     const meta=await h.evaluate(el=>({tag:el.tagName.toLowerCase(),type:el.getAttribute('type')??'',role:el.getAttribute('role')??'',auto:el.getAttribute('autocomplete')??'',field:(el.getAttribute('name')??'')+' '+(el.getAttribute('id')??''),name:el.getAttribute('aria-label')||Array.from(el.labels??[]).map(l=>l.innerText).join(' ')||el.innerText||el.getAttribute('placeholder')||'',href:el.tagName==='A'?el.href:null}));
     if(!meta.name.trim()||/password|credit.?card|card.?number|security.?code|api.?key|secret|token/i.test(meta.name)||meta.type==='password'||meta.type==='file'||meta.auto==='one-time-code'||meta.tag==='input'&&OTP_NAME.test(meta.name+' '+(meta.field??''))){await h.dispose();continue;}
     const actions=['button','a'].includes(meta.tag)||['button','link'].includes(meta.role)?['click']:meta.tag==='textarea'||(meta.tag==='input'&&['','text','search','email'].includes(meta.type))?['fill']:[];
     if(meta.href&&new URL(meta.href).origin!==origin||!actions.length){await h.dispose();continue;}
     const control={id:'c'+controls.length,role:meta.role||(meta.tag==='a'?'link':actions[0]==='fill'?'textbox':'button'),name:hideSecrets(meta.name.trim(),hidden).slice(0,200),actions};
     controls.push(control);targets.set(control.id,{handle:h,control});
    }
    // The final read must still match the settled text, or the page changed while the controls were read.
    const text=await read();if(text!==seenText)settled=false;
    // `unsettled` is set only when the text never held still: an absence or persistence check on it cannot be decided.
    return {id,url:hideSecrets(page.url(),hidden),text,controls,...(settled?{}:{unsettled:true})};
   },
   async act(d){safe();const target=targets.get(d.target);if(!target||!target.control.actions.includes(d.action)||!await target.handle.isVisible()||!await target.handle.isEnabled())throw Error('Control changed or is no longer actionable.');// A control that will not take the action ends the run with a plain sentence naming it, never with the browser's own error text.
    await captureFrame(target,d.action);
    try{if(d.action==='click')await target.handle.click();else await target.handle.fill(d.value);}
    catch{safe();throw Error('The control “'+target.control.name.slice(0,80)+'” did not respond to a '+(d.action==='click'?'click':'typed value')+' within 5 seconds.');}
    await page.waitForLoadState('domcontentloaded');safe();},
   // Optional test sign-in: one same-origin GET, then back to the approved page. The route guard above still blocks every other origin and method.
   async signIn(path,url){
    safe();const target=new URL(path,origin+'/');if(target.origin!==origin||new URL(url).origin!==origin)throw Error('Test sign-in link left the approved preview.');
    const response=await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:20000});safe();
    if(response&&response.status()>=400)throw Error('Test sign-in link did not load (HTTP '+response.status()+').');
    const landed=new URL(page.url()).pathname.slice(0,300);
    if(page.url()!==url){await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});safe();}
    return landed;
   },
   // Sign in with a saved test account on the site's own login form. Fixed steps, no model. The password is typed
   // only into a form that posts back to the approved preview. Every failure is one of the fixed SIGN_IN_ERRORS.
   async signInAccount({path,url,username,password,getTotp}){
    const fail=code=>{throw new SignInError(code);};
    usedAccount=true;signingIn=true;
    try{
     for(const v of secretVariants(password))if(!hidden.includes(v))hidden.push(v);
     safe();const login=new URL(path,origin+'/');if(login.origin!==origin||new URL(url).origin!==origin||typeof password!=='string'||password.length<8)fail();
     const response=await page.goto(login.href,{waitUntil:'domcontentloaded',timeout:20000});safe();
     if(response&&response.status()>=400)fail();
     const fields=async()=>{const out=[];for(const h of await page.locator('input').elementHandles()){if(!await h.isVisible()||!await h.isEnabled()){await h.dispose();continue;}out.push({h,meta:await h.evaluate(el=>({type:(el.getAttribute('type')??'text').toLowerCase(),auto:el.getAttribute('autocomplete')??'',label:[el.getAttribute('name'),el.getAttribute('id'),el.getAttribute('aria-label'),el.getAttribute('placeholder'),...Array.from(el.labels??[]).map(l=>l.innerText)].filter(Boolean).join(' '),form:el.form?Array.from(document.forms).indexOf(el.form):-1,method:el.form?(el.form.getAttribute('method')??'get').toLowerCase():'',action:el.form?new URL(el.form.getAttribute('action')??'',document.baseURI).href:''}))});}return out;};
     const isOtp=f=>f.meta.type!=='password'&&f.meta.type!=='hidden'&&(f.meta.auto==='one-time-code'||OTP_NAME.test(f.meta.label));
     const postsHome=f=>{if(f.meta.form<0||f.meta.method!=='post')return false;try{return new URL(f.meta.action,page.url()).origin===origin;}catch{return false;}};
     const submit=async field=>{
      for(const b of await page.locator('button,input[type="submit"]').elementHandles()){
       const m=await b.evaluate(el=>({type:(el.getAttribute('type')??'').toLowerCase(),tag:el.tagName.toLowerCase(),form:el.form?Array.from(document.forms).indexOf(el.form):-1}));
       if(m.form===field.meta.form&&(m.type==='submit'||m.tag==='button'&&m.type==='')&&await b.isVisible()&&await b.isEnabled()){await b.click();return;}
      }
      await field.h.press('Enter');
     };
     // Read the form state; a read that races a navigation counts as "not settled yet", never as success.
     const snapshot=async()=>{try{await page.waitForLoadState('domcontentloaded');const now=await fields();return {otp:now.filter(isOtp),pw:now.filter(f=>f.meta.type==='password')};}catch{return null;}};
     const settle=async done=>{let last={otp:[],pw:[{}]};for(let n=0;n<40;n++){await page.waitForTimeout(250);const seen=await snapshot();safe();if(!seen)continue;last=seen;if(!done(seen))continue;await page.waitForTimeout(250);const again=await snapshot();safe();if(again&&done(again))return again;}return last;};
     const first=await fields(),passwords=first.filter(f=>f.meta.type==='password');
     if(passwords.length!==1||!postsHome(passwords[0]))fail('SIGN_IN_FORM_UNSUPPORTED');
     const pw=passwords[0],user=first.find(f=>f.meta.form===pw.meta.form&&f!==pw&&!isOtp(f)&&(f.meta.type==='email'||['text','tel',''].includes(f.meta.type)&&/user|email|login/i.test(f.meta.label+' '+f.meta.auto)));
     safe();if(user)await user.h.fill(String(username));await pw.h.fill(password);await submit(pw);
     let state=await settle(x=>x.otp.length>0||x.pw.length===0);
     if(state.otp.length){
      if(state.otp.length!==1||!postsHome(state.otp[0])||typeof getTotp!=='function')fail('SIGN_IN_OTP_UNAVAILABLE');
      let code;try{code=await getTotp();}catch{fail('SIGN_IN_OTP_UNAVAILABLE');}
      if(!/^\d{6}$/.test(String(code??'')))fail('SIGN_IN_OTP_UNAVAILABLE');
      if(!hidden.includes(code))hidden.push(code);
      safe();await state.otp[0].h.fill(code);await submit(state.otp[0]);
      state=await settle(x=>x.otp.length===0&&x.pw.length===0);
     }
     safe();
     // Positive signal required: the form is gone AND the browser moved off the sign-in page.
     const here=new URL(page.url());
     if(state.otp.length||state.pw.length||here.pathname===login.pathname||lastStatus>=400)fail();
     const landed=here.pathname.slice(0,300);
     signingIn=false;
     await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});safe();
     return landed;
    }catch(e){throw e instanceof SignInError?e:new SignInError();}
    finally{signingIn=false;}
   },
   // The fixed reason the guard stopped this run, or '' (lets a caller classify a failed page load without reading its error text).
   blocked:()=>violation,
   // Paths (never bodies) of the form submissions made during the checks.
   submissions:()=>submissions.slice(),
   // Privileged browser state captured deterministically by Playwright: navigation status, console/page errors, and HTTP 4xx/5xx paths.
   telemetry:()=>({httpStatus:lastStatus,consoleErrors:consoleErrors.slice(),pageErrors:pageErrors.slice(),failedRequests:failedRequests.map(f=>({...f}))}),
   // Final-state evidence only. Never throws: a missing picture must not change a verdict.
   // A run that signed in with a test account takes no picture at all.
   // Where the page is and what it says, without counting as an observation. Used by the customer-run runner's sign-in check.
   async glance(){safe();return {url:page.url(),text:(await page.locator('body').innerText()).slice(0,14000)};},
   async screenshot(){if(usedAccount)return null;try{safe();for(const quality of [45,30,20]){const data=(await page.screenshot({type:'jpeg',quality,scale:'css',timeout:5000})).toString('base64');if(data.length<=180000)return {mime:'image/jpeg',data};}}catch{}return null;},
   // Replay frames: one half-size picture of the page just before each action, with where the control sat. None on a signed-in run.
   frames:()=>replay!==true||testAccount===true||usedAccount?[]:frames.slice(),
   async close(){await browser.close();}
  };
  // Optional evidence. Never throws and never changes what the browser does next: a missing frame only shortens the replay.
  // Opt-in (hosted customer runs only), and never longer than four seconds: a page that will not paint loses its frame, not the run.
  async function captureFrame(target,action){
   if(replay!==true||testAccount===true||usedAccount||frames.length>=MAX_FRAMES)return;
   let cdp,late=false,timer;
   const limit=new Promise(r=>{timer=setTimeout(()=>{late=true;r();},4000);});
   await Promise.race([takeFrame().catch(()=>{}),limit]); // A late failure is swallowed, never left unhandled.
   clearTimeout(timer);if(cdp)await cdp.detach().catch(()=>{});
   async function takeFrame(){
    await target.handle.scrollIntoViewIfNeeded({timeout:2000});
    const size=page.viewportSize()??{width:1280,height:800},box=await target.handle.boundingBox();
    const at=await page.evaluate(()=>[window.scrollX,window.scrollY]),x=Number.isFinite(at?.[0])?Math.max(0,at[0]):0,y=Number.isFinite(at?.[1])?Math.max(0,at[1]):0;
    if(late)return;cdp=await context.newCDPSession(page);if(late){await cdp.detach().catch(()=>{});return;}
    for(const [scale,quality] of [[1,70],[0.75,48],[0.5,20]]){
     const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality,clip:{x,y,width:size.width,height:size.height,scale}});
     if(late)return;
     if(typeof data==='string'&&data.length<=FRAME_MAX_CHARS){
      const r=v=>Math.round(v*10)/10;
      frames.push({mime:'image/jpeg',data,action,label:target.control.name.slice(0,80),viewport:{width:size.width,height:size.height},...(box&&[box.x,box.y,box.width,box.height].every(Number.isFinite)?{box:{x:r(box.x),y:r(box.y),width:r(box.width),height:r(box.height)}}:{})});
      return;
     }
    }
   }
  }
 }catch(e){await within(browser.close(),10000).catch(()=>{});throw e;}
}
