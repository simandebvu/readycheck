// Prefixes separate hosted environments without broadening FIT authorization.
export function hostedPath(path,prefix=process.env.READYCHECK_HOSTED_PATH_PREFIX??''){
 if(!['','/production'].includes(prefix)||!/^\/v1\/(status|provision|disconnect|run|preflight|revoke|billing|sign-in-test|inspect|draft)$/.test(path))throw Error('Unsupported hosted route');
 return prefix+path;
}
