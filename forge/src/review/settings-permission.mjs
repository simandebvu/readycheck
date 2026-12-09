// Project administration alone is insufficient on Jira Free. Require the
// global Jira administrator permission as well; never infer it from identity.
export function canManageSettings(body){
 return body?.permissions?.ADMINISTER?.havePermission===true
  && body?.permissions?.ADMINISTER_PROJECTS?.havePermission===true;
}
