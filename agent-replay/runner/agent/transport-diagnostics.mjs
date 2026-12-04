const codes=new Map([
 ['UND_ERR_CONNECT_TIMEOUT','CONNECT_TIMEOUT'],['ETIMEDOUT','CONNECT_TIMEOUT'],
 ['ENOTFOUND','DNS_FAILURE'],['EAI_AGAIN','DNS_FAILURE'],
 ['ECONNRESET','CONNECTION_RESET'],['ECONNREFUSED','CONNECTION_REFUSED'],
 ['UND_ERR_SOCKET','SOCKET_FAILURE'],['UND_ERR_HEADERS_TIMEOUT','HEADERS_TIMEOUT'],
 ['UND_ERR_BODY_TIMEOUT','BODY_TIMEOUT'],['CERT_HAS_EXPIRED','TLS_CERTIFICATE_FAILURE'],
 ['UNABLE_TO_VERIFY_LEAF_SIGNATURE','TLS_CERTIFICATE_FAILURE'],['ERR_TLS_CERT_ALTNAME_INVALID','TLS_CERTIFICATE_FAILURE']
]);
// Never echo error messages, URLs, provider payloads, keys or request headers.
export function transportDiagnostic(error,{phase='headers',elapsedMs=0}={}){
 let category='NETWORK_FAILURE';
 if(error?.name==='TimeoutError')category='REQUEST_DEADLINE';
 else if(error?.name==='AbortError')category='REQUEST_ABORTED';
 else {let e=error;for(let n=0;e&&n<4;n++,e=e.cause){if(codes.has(e.code)){category=codes.get(e.code);break;}}}
 return {category,phase:phase==='body'?'body':'headers',elapsedMs:Number.isFinite(elapsedMs)?Math.max(0,Math.round(elapsedMs)):0};
}
