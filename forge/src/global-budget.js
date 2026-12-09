var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// forge/src/execution/global-backend.js
var global_backend_exports = {};
__export(global_backend_exports, {
  handler: () => handler
});
module.exports = __toCommonJS(global_backend_exports);
var import_api = require("@forge/api");
var import_kvs = require("@forge/kvs");

// forge/src/execution/global-budget.mjs
var import_node_crypto = require("node:crypto");
var digest = (v) => (0, import_node_crypto.createHash)("sha256").update(String(v)).digest();
var prefix = "judge-global-budget-v1:";
var MAX_LIFETIME_SLOTS = 90;
function createGlobalBudget({ store, configuration, now = Date.now, nonce = () => (0, import_node_crypto.randomBytes)(32).toString("hex") }) {
  const condition = () => {
    const p = configuration();
    if (p.enabled !== true || !Number.isInteger(p.maxRuns) || p.maxRuns < 1 || p.maxRuns > MAX_LIFETIME_SLOTS || p.maxRequests !== 4) return { p, state: "DISABLED" };
    if (p.expiresAt !== void 0 && (!Number.isSafeInteger(p.expiresAt) || p.expiresAt <= now())) return { p, state: "EXPIRED" };
    return { p, state: "OK" };
  };
  const config = () => {
    const { p, state } = condition();
    if (state === "DISABLED") throw Error("Global judge execution disabled.");
    if (state === "EXPIRED") throw Error("Global judge window expired.");
    return p;
  };
  const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const unlistedOpen = (p) => whole(p.siteMaxRuns, 1, 20) && whole(p.maxSites, 1, 50) && whole(p.reservedSlots, 0, MAX_LIFETIME_SLOTS);
  const allowedSite = (p, id) => p.siteIds?.includes(id) || p.allowCustomerInstallations === true && /^[a-f0-9-]{36}$/.test(id ?? "") && unlistedOpen(p);
  const unlistedRefusal = (p, id, all) => {
    if (p.siteIds?.includes(id)) return null;
    const held = all.filter((j) => j.siteId === id).length;
    if (held >= p.siteMaxRuns) return "SITE_FULL";
    if (!held && new Set(all.filter((j) => !p.siteIds?.includes(j.siteId)).map((j) => j.siteId)).size >= p.maxSites) return "SITES_FULL";
    return p.maxRuns - all.length <= p.reservedSlots ? "RESERVED" : null;
  };
  async function jobs() {
    const out = [];
    for (let i = 1; i <= MAX_LIFETIME_SLOTS; i++) {
      const j = await store.get(prefix + i);
      if (!j) break;
      out.push(j);
    }
    return out;
  }
  async function status(input = {}) {
    const { p, state: base } = condition(), all = await jobs(), enabled = base === "OK", remaining = enabled ? Math.max(0, p.maxRuns - all.length) : 0;
    let state = base;
    if (state === "OK" && input?.siteId !== void 0 && !allowedSite(p, input.siteId)) state = "SITE_NOT_ALLOWED";
    const id = input?.siteId, unlisted = state === "OK" && id !== void 0 && !p.siteIds?.includes(id), why = unlisted ? unlistedRefusal(p, id, all) : null;
    if (why === "SITE_FULL") state = why;
    else if (state === "OK" && remaining === 0) state = "FULL";
    else if (why) state = why;
    const siteRemaining = unlisted ? { siteRemaining: why ? 0 : Math.max(0, Math.min(p.siteMaxRuns - all.filter((j) => j.siteId === id).length, remaining - p.reservedSlots)) } : {};
    return { enabled, reserved: all.length, remaining, maxRequestsPerRun: 4, state, expiresAt: Number.isSafeInteger(p.expiresAt) ? p.expiresAt : null, ...siteRemaining };
  }
  async function claim({ siteId, jobId, missionVersion, approvalRevision, build }) {
    const p = config();
    if (!allowedSite(p, siteId) || ![jobId, missionVersion].every((v) => /^[a-f0-9]{64}$/.test(v ?? "")) || !Number.isSafeInteger(approvalRevision) || approvalRevision < 1 || !/^[a-f0-9]{40}$/.test(build ?? "")) throw Error("Invalid registered judge job.");
    const all = await jobs();
    if (all.some((j2) => j2.siteId === siteId && j2.jobId === jobId)) throw Error("Judge job already reserved; no retry.");
    const why = unlistedRefusal(p, siteId, all);
    if (why === "SITE_FULL") throw Error("Global judge run cap reached for this site.");
    if (all.length >= p.maxRuns) throw Error("Global judge run cap reached.");
    if (why) throw Error(why === "SITES_FULL" ? "Global judge run cap reached for new sites." : "Global judge run cap reached: the remaining slots are reserved.");
    const token = nonce(), j = { slot: all.length + 1, siteId, jobId, missionVersion, approvalRevision, build, expiresAt: now() + 10 * 6e4, tokenHash: digest(token).toString("hex") };
    await store.create(prefix + j.slot, j);
    config();
    return { ...j, token, tokenHash: void 0 };
  }
  async function authorize(input) {
    const p = config();
    if (!Number.isInteger(input.slot) || input.slot < 1 || input.slot > p.maxRuns) throw Error("Invalid global lease.");
    const j = await store.get(prefix + input.slot);
    if (!j || !(0, import_node_crypto.timingSafeEqual)(digest(input.token ?? ""), Buffer.from(j.tokenHash, "hex")) || j.siteId !== input.siteId || j.jobId !== input.jobId || !allowedSite(p, j.siteId) || now() >= j.expiresAt) throw Error("Global lease invalid or expired.");
    return { authorized: true, jobId: j.jobId, missionVersion: j.missionVersion, build: j.build };
  }
  async function request(input) {
    await authorize(input);
    if (!Number.isInteger(input.request) || input.request < 1 || input.request > 4) throw Error("Global model request cap reached.");
    await store.create(prefix + input.slot + ":request:" + input.request, { at: now(), jobId: input.jobId });
    await authorize(input);
    return { authorized: true, request: input.request };
  }
  return { claim, authorize, request, status };
}
var limit = (value, unset) => value == null ? unset : /^(0|[1-9]\d?)$/.test(String(value)) ? Number(value) : NaN;
function budgetConfiguration(env, installationId) {
  return { siteMaxRuns: limit(env.READYCHECK_GLOBAL_SITE_MAX_RUNS, 3), maxSites: limit(env.READYCHECK_GLOBAL_MAX_SITES, 0), reservedSlots: limit(env.READYCHECK_GLOBAL_RESERVED_SLOTS, 0), enabled: env.READYCHECK_GLOBAL_ENABLED === "true" && !!env.READYCHECK_GLOBAL_INSTALLATION_ID && installationId === env.READYCHECK_GLOBAL_INSTALLATION_ID, maxRuns: Number(env.READYCHECK_GLOBAL_MAX_RUNS ?? 0), maxRequests: 4, ...env.READYCHECK_GLOBAL_EXPIRES_AT ? { expiresAt: Number(env.READYCHECK_GLOBAL_EXPIRES_AT) } : {}, allowCustomerInstallations: env.READYCHECK_CUSTOMER_GLOBAL_ENABLED === "true", siteIds: (env.READYCHECK_GLOBAL_SITE_IDS ?? "").split(",").filter(Boolean) };
}

// forge/src/execution/transport.mjs
var import_node_crypto2 = require("node:crypto");
function signature(secret, timestamp, body) {
  return (0, import_node_crypto2.createHmac)("sha256", secret).update(timestamp + "\n" + body).digest("hex");
}
function createGateway({ service: service2, secret, now = Date.now, actions = ["mission", "claim", "authorize", "complete"], maxBytes = 64e3 }) {
  return async (request) => {
    const reply = (statusCode, data) => ({ statusCode, headers: { "Content-Type": ["application/json"], "Cache-Control": ["no-store"] }, body: JSON.stringify(data) });
    if (!secret || secret.length < 32) return reply(503, { error: "Runner connection is not configured." });
    if (request.method !== "POST") return reply(405, { error: "POST required." });
    const body = request.body ?? "";
    if (Buffer.byteLength(body) > maxBytes) return reply(413, { error: "Request too large." });
    const headers = Object.fromEntries(Object.entries(request.headers ?? {}).map(([k, v]) => [k.toLowerCase(), Array.isArray(v) ? v[0] : v]));
    const stamp = headers["x-readycheck-time"], supplied = headers["x-readycheck-signature"];
    if (!/^\d{13}$/.test(stamp ?? "") || Math.abs(now() - Number(stamp)) > 6e4 || !/^[a-f0-9]{64}$/.test(supplied ?? "") || !(0, import_node_crypto2.timingSafeEqual)(Buffer.from(supplied, "hex"), Buffer.from(signature(secret, stamp, body), "hex"))) return reply(401, { error: "Invalid runner authentication." });
    try {
      const { action, ...input } = JSON.parse(body);
      if (!actions.includes(action)) return reply(400, { error: "Unknown operation." });
      const data = await service2[action](action === "mission" ? input.issueId : input);
      return reply(200, { ok: true, data });
    } catch (e) {
      return reply(409, { ok: false, error: e.message });
    }
  };
}

// forge/src/execution/global-backend.js
var service = createGlobalBudget({ store: { get: (k) => import_kvs.kvs.get(k), create: (k, v) => import_kvs.kvs.set(k, v, { keyPolicy: "FAIL_IF_EXISTS" }) }, configuration: () => budgetConfiguration(process.env, (0, import_api.getAppContext)().installationAri.installationId) });
var handler = createGateway({ service, secret: process.env.READYCHECK_GLOBAL_SECRET, actions: ["claim", "authorize", "request", "status"] });
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler
});
