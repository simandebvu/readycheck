function validateCommon(c){
 if(!/^https:\/\/[a-z0-9-]+\.atlassian\.net$/.test(c.jiraSiteUrl??''))throw Error('Configure the exact Jira site HTTPS URL without trailing slash');
 if(!/^[a-f0-9-]{36}$/i.test(c.cloudId??''))throw Error('Set your Jira cloudId');
 if(!/^[A-Z][A-Z0-9]*$/.test(c.projectKey??'')||!new RegExp('^'+c.projectKey+'-\\d+$').test(c.issueKey??''))throw Error('Issue must belong to the configured project');
 if(!/^[\w.-]+\/[\w.-]+$/.test(c.repository??'')||c.githubRepository!==c.repository)throw Error('Configure one exact GitHub repository');
 for(const key of ['vercelProject','vercelTeam'])if(!/^[a-z0-9][a-z0-9-]*$/.test(c[key]??''))throw Error('Invalid '+key);
 if(c.deploymentMode!=='vercel')throw Error('Jira approval and verified Vercel preview are mandatory');
 if(typeof c.qaStatus!=='string'||!c.qaStatus.trim())throw Error('Configure exact QA status');
 for(const key of ['maxRuns','maxDraftCalls'])if(!Number.isInteger(c[key])||c[key]<0||c[key]>10)throw Error('Invalid bounded '+key);
 if(!Number.isInteger(c.pollSeconds)||c.pollSeconds<30)throw Error('Poll interval must be at least 30 seconds');
 return c;
}

export function validateConfig(c){
 validateCommon(c);
 if(c.approvalMode!=='jira-comment')throw Error('Jira approval and verified Vercel preview are mandatory');
 if(!Array.isArray(c.reviewerAccountIds)||!c.reviewerAccountIds.length||c.reviewerAccountIds.some(v=>typeof v!=='string'||!v.trim()))throw Error('Configure allowed Jira reviewer account IDs');
 return c;
}
export function validateNativeConfig(c){
 validateCommon(c);
 if(!['forge-native','jira-comment'].includes(c.approvalMode))throw Error('Native Forge approval is mandatory.');
 // A legacy config may supply its existing budget, but its comment authorization is never used.
 return {...c,approvalMode:'forge-native'};
}
