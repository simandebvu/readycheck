// Asset readiness only: this neither validates credentials nor authorizes execution.
export function assertGatewayAssetsReady(status) {
  if (status?.setupReady !== true || !Array.isArray(status.setupBlockers) || status.setupBlockers.length) {
    throw new Error('Gateway assets are not verified. Repair the disabled gateway before enabling a run.');
  }
}
