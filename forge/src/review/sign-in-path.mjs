// Optional test sign-in link: a path on the approved preview that signs in a fictional test user with a plain GET.
// No dependencies, so Jira-side setup and the hosted browser validate it with the same rule.
export function validateSignInPath(raw,previewUrl){
 const value=String(raw??'').trim();
 if(!value)return '';
 if(value.length>200)throw Error('Test sign-in link is too long.');
 if(!value.startsWith('/')||value.startsWith('//'))throw Error('Test sign-in link must be a path on the preview that starts with one “/”.');
 if(/[\s\u0000-\u001f\u007f\\@#]/.test(value))throw Error('Test sign-in link cannot contain spaces, “\\”, “@” or “#”.');
 let origin;
 try{origin=new URL(previewUrl).origin;}catch{throw Error('Save a preview site before adding a test sign-in link.');}
 let resolved;
 try{resolved=new URL(value,origin+'/');}catch{throw Error('Test sign-in link is not a valid path.');}
 if(resolved.origin!==origin||resolved.username||resolved.password||resolved.hash)throw Error('Test sign-in link must stay on the preview site.');
 return value;
}
