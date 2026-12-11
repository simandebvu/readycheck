// Deterministic UI bundle identifier exposed subtly in the panel and board footers
// so reviewers and operators can verify which frontend bundle Jira is serving.
export const UI_VERSION='9.47.0';
export function uiBuildId(){
 // Replaced at bundle time by forge/scripts/build.mjs with a deterministic content hash.
 const hash=typeof __RC_BUILD_HASH__==='string'&&__RC_BUILD_HASH__?__RC_BUILD_HASH__:'dev';
 return `${UI_VERSION}-${hash}`;
}
