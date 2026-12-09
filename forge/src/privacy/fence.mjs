export const PRIVACY_FENCE='privacy-erasure-v1';
export async function assertPrivacyActive(store){
 if(await store.get(PRIVACY_FENCE))throw Error('ReadyCheck data removal is in progress or completed. Contact support before storing new data.');
}
