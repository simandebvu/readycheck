const $ = id => document.getElementById(id);
const tickets = [
  [42,0,'Lena Ortiz','Northline Studio','Invoice copy needed','Billing','Could you please send me a copy of our November invoice? I need it for our finance team this afternoon.','Confirmed the November invoice INV-11873. Amount $499.00 on the Pro plan.','10:24 AM'],
  [41,3,'Avery Collins','Brightleaf Co.','Upgrade to the Pro plan','Billing','We’re ready to upgrade. Can we keep our current billing date?','Annual renewal is on the 14th. Keep the current billing cycle.','9:58 AM'],
  [40,2,'Daniel Kim','Pioneer Labs','Single sign-on for our domain','Account','Can you confirm when our domain will be ready for single sign-on?','Domain verification is pending. The account owner has the setup guide.','9:32 AM'],
  [39,4,'Morgan Tate','Parcelly','Webhook events not arriving','Integrations','Our dashboard has stopped updating. Could you check the delivery history?','The last successful delivery was yesterday afternoon.','8:43 AM'],
  [38,5,'Ethan Ross','Horizon Inc.','Invite a new teammate','Account','Our new teammate hasn’t received her invitation. Can you help?','One seat remains on the current plan.','8:16 AM'],
  [37,6,'Priya Shah','Terraflow','API rate limit question','Developers','How many requests can we make per minute on our current plan?','Send the current plan limits and usage report.','Yesterday'],
  [36,7,'Casey Rivers','Holloway Inc.','Need a data export','Reporting','Can we download our monthly usage as a spreadsheet?','The export is ready in Reports.','Monday'],
  [35,8,'Allison Park','Studio Three','Change billing address','Billing','Please update the address on our next statement.','Billing address updated.','Friday']
].map(([id,photo,name,company,subject,tag,message,note,time])=>({
  id,photo,name,company,subject,tag,message,note,time,draft:'',status:id===35?'Resolved':id===42?'Open':'Pending'
}));
const avatar=i=>`<div class="avatar" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></div>`;
let folder='Inbox', active, revision=0;
function queue(){
  const folders={Inbox:t=>t.status!=='Resolved','My work':t=>t.status==='Open',Pending:t=>t.status==='Pending',Resolved:t=>t.status==='Resolved'};
  $('folders').innerHTML=Object.keys(folders).map((f,i)=>`<button data-folder="${f}" aria-pressed="${f===folder}"><b>${['▱','◎','◷','✓'][i]}</b> ${f} <em>${tickets.filter(folders[f]).length}</em></button>`).join('');
  const n=tickets.filter(folders['My work']).length;
  $('assigned').textContent=n+' open request'+(n===1?'':'s');
  const q=$('search').value.toLowerCase();
  const list=tickets.filter(t=>folders[folder](t)&&[t.name,t.company,t.subject,t.tag,'RC-'+t.id].join(' ').toLowerCase().includes(q));
  if($('sort').selectedIndex)list.reverse();
  $('queue').innerHTML=list.map(t=>`<button data-id="${t.id}" aria-label="Open RC-${t.id}" aria-pressed="${active===t}">
    ${avatar(t.photo)}<div><time>${t.time}</time>${t.name}<strong>${t.subject}</strong><small>${t.message}</small><small>RC-${t.id} · ${t.company} · ${t.tag}</small></div></button>`).join('')||'<p>No matching requests</p>';
}
function show(t,title){
  $('customer').innerHTML=`<h2>Customer details</h2>${avatar(t.photo)}<strong>${t.name}</strong><small>${t.company}</small>
    <p class="blue">${t.name.toLowerCase().replace(' ','.')}@example.com</p>
    <small>Plan</small>Pro · Annual<p><small>Customer since</small>March 14, 2023</p>
    <hr><strong>Response target</strong><p>${t.status==='Resolved'?'Completed':'Due in 3h 16m'}</p><progress value="${t.status==='Resolved'?100:62}" max="100"></progress>
    <hr><strong>Tags</strong><p><mark>${t.tag}</mark> <mark>Pro</mark></p>
    <hr><strong>Previous tickets</strong><p>Update account details<small>RC-${t.id-19} · Closed</small></p><p>Set up a workspace<small>RC-${t.id-32} · Closed</small></p>`;
  $('detail').innerHTML=`<button id="back">← Team inbox</button>
    <div class="meta"><span>${title}</span><span id="status" class="${t.status}">Status: ${t.status}</span></div>
    <h1>${t.subject}</h1><div class="meta">Assignee &nbsp; Marcus Reed <span>Priority: Normal</span></div>
    <div class="tabs"><button aria-pressed="true">Conversation (3)</button><button aria-pressed="false">Activity</button></div>
    <div id="thread">
    <article>${avatar(t.photo)}<div><time>${t.time}</time><strong>${t.name}</strong><small>to support@relay.example</small><p>Hi team,</p>${t.message}</div></article>
    <article>${avatar(1)}<div><time>10:37 AM</time><strong>Marcus Reed</strong><small>to ${t.name}</small><p>Hi ${t.name.split(' ')[0]}, thanks for reaching out. I’m checking your ${t.tag.toLowerCase()} details and will follow up shortly.</p></div></article>
    <article class="internal">${avatar(8)}<div><strong>Allison Park &nbsp; <mark>Internal note</mark></strong><p>${t.note}</p>
    ${t.id===42?'<details><summary>▤ &nbsp; November invoice · INV-11873</summary>Northline Studio · Pro subscription · $499.00 paid</details>':''}</div></article></div>
    <div id="activity" hidden><p>RC-${t.id} created · ${t.time}</p><p>Assigned to Marcus Reed</p><p>Tagged ${t.tag}</p><p>Current status · ${t.status}</p></div>
    <div class="composer"><label for="note">Resolution note</label><textarea rows="2" id="note" placeholder="Write a note for the team…"></textarea>
    <div class="toolbar"><small id="draft"></small><button id="resolve">Resolve request</button></div></div>`;
  $('back').onclick=()=>document.body.classList.remove('reading');
  const tabs=document.querySelectorAll('.tabs button');
  tabs.forEach((b,i)=>b.onclick=()=>{
    tabs.forEach(el=>el.setAttribute('aria-pressed',el===b));
    $('thread').hidden=!!i;$('activity').hidden=!i;
  });
  $('note').value=t.draft;
  $('note').oninput=()=>{
    t.draft=$('note').value;
    $('draft').textContent=t.draft?'Draft: '+t.draft:'No note yet';
  };
  $('note').oninput();
  $('resolve').disabled=$('note').disabled=t.status==='Resolved';
  $('resolve').onclick=async()=>{
    $('resolve').disabled=true;
    try{
      const result=await fetch('/api/resolve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:t.id,note:t.draft})});
      const data=await result.json();
      t.status=data.status;
      if(active===t)show(t,title);
      queue();
    }catch{
      if(active===t){$('draft').textContent='Unable to resolve. Try signing in again.';$('resolve').disabled=false;}
    }
  };
}
async function openTicket(t){
  const current=++revision;
  active=t;queue();
  $('detail').textContent='Loading request…';
  $('customer').textContent='';
  try{
    const title=t.id===42?(await (await fetch('/api/request')).json()).title:'Request RC-'+t.id;
    if(current===revision)show(t,title);
  }catch{if(current===revision)$('detail').textContent='Request unavailable. Please sign in again.';}
}
$('queue').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  document.body.classList.add('reading');
  openTicket(tickets.find(t=>t.id===+b.dataset.id));
};
$('folders').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  folder=b.dataset.folder;document.body.classList.remove('reading');queue();
};
$('search').oninput=()=>{document.body.classList.remove('reading');queue();};
$('sort').onchange=queue;
openTicket(tickets[1]);
