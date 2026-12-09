// One rule for "is the customer's own runner online", used by the board, setup and the issue panel.
// `now` should be the server's time when `lastSeen` was read, so a wrong browser clock cannot change the answer.
export const RUNNER_RECENT_MS=2*60*1000;
// "12 s", "7 min", "25 h" (hours up to two days), "3 d".
export const ageText=ms=>{const s=Math.max(0,Math.floor(ms/1000));return s<60?s+' s':s<3600?Math.floor(s/60)+' min':s<172800?Math.floor(s/3600)+' h':Math.floor(s/86400)+' d';};
// state: NOT_PAIRED, NOT_SEEN (paired, never checked in), ONLINE, or OFFLINE. `ago` is set when a check-in time is known.
export function runnerHealth({paired=false,lastSeen=null,now=Date.now()}={}){
 if(!paired)return {state:'NOT_PAIRED',online:false,label:'Not paired',ago:''};
 const seen=Date.parse(lastSeen);
 if(!Number.isFinite(seen)||!Number.isFinite(now))return {state:'NOT_SEEN',online:false,label:'Paired · not seen yet',ago:''};
 const age=Math.max(0,now-seen),ago=ageText(age)+' ago';
 return age<=RUNNER_RECENT_MS?{state:'ONLINE',online:true,label:'Paired · online',age,ago}:{state:'OFFLINE',online:false,label:`Paired · offline · last seen ${ago}`,age,ago};
}
