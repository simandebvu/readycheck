import {getAppContext} from '@forge/api';
import {kvs} from '@forge/kvs';
import {createGlobalBudget,budgetConfiguration} from './global-budget.mjs';
import {createGateway} from './transport.mjs';
const service=createGlobalBudget({store:{get:k=>kvs.get(k),create:(k,v)=>kvs.set(k,v,{keyPolicy:'FAIL_IF_EXISTS'})},configuration:()=>budgetConfiguration(process.env,getAppContext().installationAri.installationId)});
export const handler=createGateway({service,secret:process.env.READYCHECK_GLOBAL_SECRET,actions:['claim','authorize','request','status']});
