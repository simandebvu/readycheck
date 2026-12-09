import {customerAdmission,ownRunners,ownRunnerEnabled} from '../customer/runtime.mjs';
import {kvs} from '@forge/kvs';
import {createOwnRunnerHandler} from './handler.mjs';
// Web trigger for customer-run runners. It never calls the hosted browser service and never fetches a customer's site.
export const handler=createOwnRunnerHandler({store:{get:k=>kvs.get(k)},runners:ownRunners,jobs:customerAdmission,enabled:ownRunnerEnabled});
