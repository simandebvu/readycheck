import {parseCheck} from '../review/check-shapes.mjs';
import {sharesPreviousAction} from '../review/playwright-export.mjs';
// Replay of a hosted browser run: one picture before each action, with a ring where the browser clicked or typed,
// then the final page. Pure helpers plus a small player that survives the panel re-rendering itself.
const B64=/^[A-Za-z0-9+/]+=*$/;
const pct=(v,of)=>Math.max(0,Math.min(100,v/of*100));

// Frames to show, in order. Returns [] when the run has no replay frames (older runs, own runner, signed-in runs).
export function replayFrames(run,criteria=[]){
 const groups=[];
 criteria.forEach((line,i)=>{
  const p=parseCheck(line);
  if(!p.click&&!p.fill)return;
  if(sharesPreviousAction(criteria,i))groups.at(-1).checks.push(i+1);
  else groups.push({label:p.click||p.fill,action:p.click?'click':'fill',checks:[i+1]});
 });
 const frames=Array.isArray(run?.frames)?run.frames:[],out=[];
 for(const [i,f] of frames.slice(0,8).entries()){
  const group=groups[i];
  const checks=group&&group.action===f?.action&&group.label===f?.label?group.checks:[];
  const suffix=checks.length?' · '+checks.map(n=>'#'+n).join(', '):'';
  if(f?.mime!=='image/jpeg'||typeof f.data!=='string'||!B64.test(f.data))continue;
  const label=typeof f.label==='string'&&f.label.trim()?`“${f.label.trim().replace(/\s+/g,' ').slice(0,80)}”`:'a control';
  const w=f.viewport?.width,h=f.viewport?.height,b=f.box;
  const ring=b&&w>0&&h>0&&[b.x,b.y,b.width,b.height].every(Number.isFinite)?{left:pct(b.x,w),top:pct(b.y,h),width:pct(b.width,w),height:pct(b.height,h)}:null;
  out.push({actionIndex:i,src:'data:image/jpeg;base64,'+f.data,checks,caption:(f.action==='fill'?`Before typing into ${label}`:`Before clicking ${label}`)+suffix,ring});
 }
 if(!out.length)return [];
 const s=run?.screenshot;
 if(s?.mime==='image/jpeg'&&typeof s.data==='string'&&B64.test(s.data))out.push({actionIndex:frames.length,src:'data:image/jpeg;base64,'+s.data,caption:'After all actions — final page',ring:null});
 return out;
}

// The next capture is the page after this action. Never skip a missing capture.
export function resultFrame(frames,number){
 const before=frames.findIndex(frame=>frame.checks?.includes(number));
 if(before<0)return null;
 const hasAfter=frames[before+1]?.actionIndex===frames[before].actionIndex+1;
 return {before,after:hasAfter?before+1:null};
}

const STEP_MS=1600;
let list=[],index=0,timer=null,runKey=null;

export function replayHtml(run,esc,criteria,summary='',steps=0){
 const frames=replayFrames(run,criteria);
 if(!frames.length)return '';
 return `<section class="rc-replay" id="rc-replay" aria-label="Replay of this run">
  <p class="muted">The ring marks the next action. Numbers link each action to its checks. The last image shows the result when available.</p>
  <div class="rc-replay-head"><strong>Replay · ${steps?steps+" browser steps · ":""}${frames.length} screenshots</strong><span class="muted" id="rc-replay-count"></span></div>
  <div class="rc-zoom-window"><div class="rc-replay-stage"><img id="rc-replay-img" alt=""><span class="rc-ring" id="rc-replay-ring" aria-hidden="true"></span></div></div>
  <p class="rc-replay-cap" id="rc-replay-cap" aria-live="polite"></p>
  ${summary?`<p class="rc-hint"><strong>Run result</strong> · ${esc(summary)}</p>`:''}
  <div class="rc-replay-bar">
   <button id="rc-replay-prev" aria-label="Previous step">‹ Back</button>
   <button id="rc-replay-play" class="primary"></button>
   <button id="rc-replay-zoom" aria-pressed="false">Zoom in</button>
   <button id="rc-replay-next" aria-label="Next step">Next ›</button>
  </div>
  <ol class="rc-replay-steps">${frames.map((f,i)=>`<li><button class="link" data-replay="${i}">${i+1}. ${esc(f.caption)}</button></li>`).join('')}</ol>
 </section>`;
}

function stop(){if(timer){clearInterval(timer);timer=null;}}
function show(i){
 const img=document.getElementById('rc-replay-img');
 if(!img||!list.length){stop();return;}
 index=Math.max(0,Math.min(list.length-1,i));
 const f=list[index],ring=document.getElementById('rc-replay-ring');
 if(img.getAttribute('src')!==f.src)img.src=f.src;
 img.alt=`Frame ${index+1} of ${list.length}: ${f.caption}`;
 if(ring){
  ring.hidden=!f.ring;
  if(f.ring)Object.assign(ring.style,{left:f.ring.left+'%',top:f.ring.top+'%',width:f.ring.width+'%',height:f.ring.height+'%'});
  ring.classList.remove('is-new');void ring.offsetWidth;ring.classList.add('is-new');
 }
 const cap=document.getElementById('rc-replay-cap');if(cap)cap.textContent=f.caption;
 const count=document.getElementById('rc-replay-count');if(count)count.textContent=`Frame ${index+1} of ${list.length}`;
 const play=document.getElementById('rc-replay-play');if(play)play.textContent=timer?'❚❚ Pause':index===list.length-1?'↺ Play again':'▶ Play';
 const prev=document.getElementById('rc-replay-prev');if(prev)prev.disabled=index===0;
 const next=document.getElementById('rc-replay-next');if(next)next.disabled=index===list.length-1;
 for(const b of document.querySelectorAll('[data-replay]')){const on=Number(b.dataset.replay)===index;b.classList.toggle('is-current',on);if(on)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
}

// Called after every render. Keeps the step and the play state when the panel redraws the same run.
export function bindReplay(run,criteria){
 const key=run?`${run.slot??run.id}:${run.result?.completedAt??''}`:null;
 const frames=replayFrames(run,criteria);
 if(key!==runKey){stop();index=0;runKey=key;}
 list=frames;
 if(!list.length||!document.getElementById('rc-replay')){stop();return;}
 const play=()=>{
  if(timer){stop();show(index);return;}
  if(index>=list.length-1)index=0;
  timer=setInterval(()=>{if(index>=list.length-1){stop();show(index);}else show(index+1);},STEP_MS);
  show(index);
 };
 const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 on('rc-replay-play',play);
 on('rc-replay-zoom',e=>{
  const zoom=document.querySelector('#rc-replay .rc-zoom-window').classList.toggle('is-zoomed');
  e.currentTarget.setAttribute('aria-pressed',String(zoom));
  e.currentTarget.textContent=zoom?'Fit image':'Zoom in';
 });
 for(const b of document.querySelectorAll('[data-jump-frame]'))b.onclick=()=>{
  const detail=document.getElementById('rc-run-detail');
  if(detail)detail.open=true;
  stop();show(Number(b.dataset.jumpFrame));
  const player=document.getElementById('rc-replay');
  player.tabIndex=-1;player.focus({preventScroll:true});player.scrollIntoView({block:'start'});
 };
 on('rc-replay-prev',()=>{stop();show(index-1);});
 on('rc-replay-next',()=>{stop();show(index+1);});
 for(const b of document.querySelectorAll('[data-replay]'))b.onclick=()=>{stop();show(Number(b.dataset.replay));};
 show(index);
}
