export const PROPERTY='simakk.readycheck.pilot';
export function canonical(value){if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';return JSON.stringify(value);}
export function approvalPayload(mission,challenge){return {type:'readycheck.approval.v1',nonce:challenge.nonce,mission};}
export function approvalBody(mission,challenge){return {version:1,type:'doc',content:[{type:'paragraph',content:[{type:'text',text:`I approve ReadyCheck to test the synthetic journey for ${mission.issueKey}, mission ${mission.version.slice(0,12)}. This does not accept the ticket or mark it Done.`}]},{type:'codeBlock',attrs:{language:'json'},content:[{type:'text',text:JSON.stringify(approvalPayload(mission,challenge))}]}]};}
export function validateJiraApproval(comment,{mission,challenge,reviewers,now=Date.now()}){
 const reject=reason=>({valid:false,reason});
 if(!mission||!challenge||challenge.version!==mission.version)return reject('No current approval challenge');
 if(typeof challenge.nonce!=='string'||challenge.nonce.length<16||![challenge.issuedAt,challenge.expiresAt].every(t=>Number.isFinite(Date.parse(t)))||Date.parse(challenge.expiresAt)<=Date.parse(challenge.issuedAt))return reject('Invalid approval challenge');
 if(!comment?.author?.accountId||!reviewers.includes(comment.author.accountId)||comment.author.active===false)return reject('Reviewer is not allowed');
 if(!comment.id||!Number.isFinite(Date.parse(comment.created))||comment.updated!==comment.created)return reject('Approval must be a new, unedited Jira record');
 if(Date.parse(comment.created)<Date.parse(challenge.issuedAt)||Date.parse(comment.created)>now+30000||now>Date.parse(challenge.expiresAt))return reject('Approval is stale or expired');
 const blocks=comment.body?.content?.filter(n=>n.type==='codeBlock')??[];if(blocks.length!==1)return reject('Missing approval payload');
 let payload;try{payload=JSON.parse(blocks[0].content.map(n=>n.text??'').join(''));}catch{return reject('Malformed approval payload');}
 if(canonical(payload)!==canonical(approvalPayload(mission,challenge)))return reject('Mission or approval challenge does not match');
 if(mission.questions.length)return reject('Open questions remain');
 return {valid:true,approval:{version:mission.version,actor:comment.author.displayName||comment.author.accountId,accountId:comment.author.accountId,commentId:comment.id,at:comment.created,authority:'jira-comment'}};
}
