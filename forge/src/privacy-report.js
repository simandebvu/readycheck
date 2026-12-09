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

// forge/src/privacy/report-backend.js
var report_backend_exports = {};
__export(report_backend_exports, {
  run: () => run
});
module.exports = __toCommonJS(report_backend_exports);
var import_api = require("@forge/api");

// forge/src/privacy/transport.mjs
var WEEK = 7 * 864e5;
function reportingCycle(raw) {
  if (raw == null || raw === "") return { cycleMs: WEEK, cycleSource: "DEFAULT" };
  const text = String(raw).trim(), m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(text);
  const ms = m ? ((+(m[1] || 0) * 24 + +(m[2] || 0)) * 3600 + +(m[3] || 0) * 60 + +(m[4] || 0)) * 1e3 : NaN;
  return Number.isSafeInteger(ms) && ms > 0 && ms <= 366 * 864e5 ? { cycleMs: ms, cycleSource: "HEADER" } : { cycleMs: null, cycleSource: "REVIEW_REQUIRED" };
}
function retryDelay(raw, now = Date.now()) {
  const text = String(raw ?? "").trim();
  if (/^\d+$/.test(text)) {
    const ms = Number(text) * 1e3;
    if (Number.isSafeInteger(ms) && ms > 0 && now + ms < 864e13) return Math.max(36e5, ms);
  }
  const date = Date.parse(text);
  return Number.isFinite(date) && date > now ? Math.max(36e5, date - now) : 36e5;
}
function createPrivacyTransport({ request }) {
  return async (accounts) => {
    if (!Array.isArray(accounts) || accounts.length < 1 || accounts.length > 90 || accounts.some((a) => !a || !/^[A-Za-z0-9:-]{1,128}$/.test(a.accountId) || a.accountId === "unknown" || !Number.isFinite(Date.parse(a.updatedAt)))) throw Error("Invalid bounded account report");
    const response = await request({ method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ accounts: accounts.map(({ accountId, updatedAt }) => ({ accountId, updatedAt })) }) });
    if (![200, 204].includes(response.status)) {
      const error = Error("Privacy reporting request failed");
      error.status = response.status;
      error.headers = { get: (name) => name === "Retry-After" ? response.headers.get(name) : null };
      throw error;
    }
    let updates = [];
    if (response.status === 200) {
      const raw = await response.text();
      if (raw.length > 1e5) throw Error("Oversized privacy response");
      updates = JSON.parse(raw).accounts;
    }
    if (!Array.isArray(updates) || updates.some((u) => !accounts.some((a) => a.accountId === u.accountId) || !["closed", "updated"].includes(u.status)) || new Set(updates.map((u) => u.accountId)).size !== updates.length) throw Error("Invalid privacy response");
    return { updates, ...reportingCycle(response.headers.get("Cycle-Period")) };
  };
}

// forge/src/privacy/report-backend.js
var import_kvs = require("@forge/kvs");

// forge/src/privacy/reporting.mjs
var import_node_crypto = require("node:crypto");
var WEEK2 = 7 * 864e5;
var account = /^[A-Za-z0-9:-]{1,128}$/;
var reportKey = (id) => "privacy-report-v1:" + (0, import_node_crypto.createHash)("sha256").update(id).digest("hex");
function personalDataInventory(records) {
  const subjects = /* @__PURE__ */ new Map(), unresolved = [], unknownAge = /* @__PURE__ */ new Set();
  for (const { key, value } of records) {
    let walk = function(v) {
      if (!v || typeof v !== "object") return;
      for (const [k, x] of Object.entries(v)) {
        if (["actor", "accountId", "approvedBy", "updatedBy", "creator", "responder", "assignee"].includes(k) && typeof x === "string" && x !== "unknown" && account.test(x)) ids.add(x);
        if (k === "subjectAccountIds" && Array.isArray(x)) {
          for (const id of x) if (typeof id === "string" && id !== "unknown" && account.test(id)) ids.add(id);
        }
        if (v.type === "mention" && k === "attrs" && typeof x?.id === "string" && account.test(x.id) && x.id !== "unknown") ids.add(x.id);
        if (typeof x === "object") walk(x);
      }
    };
    if (key.startsWith("privacy-") || value?.privacyErased) continue;
    const ids = /* @__PURE__ */ new Set();
    walk(value);
    const configTime = /^project-config-v1:[A-Z][A-Z0-9_]*$/.test(key) ? value?.updatedAt : null;
    const times = [value?.at, value?.startedAt, value?.retrievedAt, value?.createdAt, configTime].map(Date.parse).filter(Number.isFinite);
    if (ids.size && !times.length) {
      unresolved.push({ key, reason: "MISSING_RETRIEVAL_TIME" });
      for (const id of ids) unknownAge.add(id);
      continue;
    }
    const time = Math.min(...times);
    for (const id of ids) {
      const old = subjects.get(id);
      subjects.set(id, { accountId: id, updatedAt: new Date(Math.min(time, old ? Date.parse(old.updatedAt) : Infinity)).toISOString() });
    }
    if (/^(decision:|review-v1:|check-suggestion-v1:|ai-draft-lease-v1:|customer-job-v1:.*:result|(?:scripted-)?execution-v1:result:)/.test(key)) unresolved.push({ key, reason: "FREE_TEXT_SUBJECTS_REQUIRE_REVIEW" });
  }
  return { identifiedSubjects: (/* @__PURE__ */ new Set([...subjects.keys(), ...unknownAge])).size, missingAgeSubjects: unknownAge.size, accounts: [...subjects.values()].filter((a) => !unknownAge.has(a.accountId)).sort((a, b) => a.accountId.localeCompare(b.accountId)), unresolved };
}
function createPersonalDataReporter({ store, list, report, now = Date.now, enabled = () => false }) {
  return { async run() {
    if (!enabled()) return { state: "DISABLED", reported: 0 };
    const throttle = await store.get("privacy-report-throttle-v1");
    if (throttle?.until > now()) return { state: "BACKOFF", reported: 0 };
    if (store.create) {
      try {
        await store.create("privacy-report-lock-v1:" + Math.floor(now() / 36e5), { at: new Date(now()).toISOString() });
      } catch {
        return { state: "ALREADY_SCHEDULED", reported: 0 };
      }
    }
    const rows = await list();
    if (!Array.isArray(rows) || rows.length > 1e4) throw Error("Privacy inventory incomplete");
    const inventory = personalDataInventory(rows), due = [];
    for (const a of inventory.accounts) {
      const state = await store.get(reportKey(a.accountId));
      if (state?.action || state?.state === "CYCLE_REVIEW_REQUIRED") continue;
      if (!state?.nextReportAt || state.nextReportAt <= now()) due.push(a);
      if (due.length === 90) break;
    }
    if (!due.length) return { state: "IDLE", reported: 0, unresolved: inventory.unresolved.length };
    let updates, cycleMs = WEEK2, cycleSource = "DEFAULT";
    try {
      const response = await report(due);
      if (Array.isArray(response)) updates = response;
      else {
        updates = response?.updates;
        cycleMs = response?.cycleMs;
        cycleSource = response?.cycleSource;
      }
    } catch (e) {
      await store.set("privacy-report-throttle-v1", { until: now() + retryDelay(e?.headers?.get?.("Retry-After"), now()) });
      return { state: "RETRY_LATER", reported: 0 };
    }
    if (!Array.isArray(updates) || updates.some((u) => !due.some((a) => a.accountId === u.accountId) || !["closed", "updated"].includes(u.status)) || new Set(updates.map((u) => u.accountId)).size !== updates.length) throw Error("Invalid privacy response");
    for (const u of updates) await store.set(reportKey(u.accountId), { accountId: u.accountId, action: u.status, receivedAt: new Date(now()).toISOString(), state: "ERASURE_REQUIRED" });
    for (const a of due) if (!updates.some((u) => u.accountId === a.accountId)) await store.set(reportKey(a.accountId), { accountId: a.accountId, oldestRetrievedAt: a.updatedAt, nextReportAt: Number.isSafeInteger(cycleMs) && cycleMs > 0 ? now() + cycleMs : null, state: Number.isSafeInteger(cycleMs) && cycleMs > 0 ? "REPORTED" : "CYCLE_REVIEW_REQUIRED", cycleSource });
    await store.set("privacy-report-summary-v1", { at: new Date(now()).toISOString(), reported: due.length, pendingActions: updates.length, cycleSource, unresolved: inventory.unresolved.length });
    return { state: updates.length ? "ERASURE_REQUIRED" : Number.isSafeInteger(cycleMs) && cycleMs > 0 ? "REPORTED" : "CYCLE_REVIEW_REQUIRED", reported: due.length, unresolved: inventory.unresolved.length };
  } };
}

// forge/src/privacy/report-backend.js
async function run() {
  if (process.env.READYCHECK_PERSONAL_DATA_REPORTING !== "true") return { state: "DISABLED", reported: 0 };
  const hour = Math.floor(Date.now() / 36e5);
  for (let n = 2; n <= 25; n++) await import_kvs.kvs.delete("privacy-report-lock-v1:" + (hour - n));
  const reporter = createPersonalDataReporter({
    store: { get: (k) => import_kvs.kvs.get(k), set: (k, v) => import_kvs.kvs.set(k, v), create: (k, v) => import_kvs.kvs.set(k, v, { keyPolicy: "FAIL_IF_EXISTS" }) },
    enabled: () => process.env.READYCHECK_PERSONAL_DATA_REPORTING === "true",
    report: createPrivacyTransport({ request: (options) => (0, import_api.asApp)().requestAtlassian(import_api.route`/app/report-accounts`, options) }),
    list: async () => {
      let cursor;
      const records = [];
      for (let n = 0; n < 100; n++) {
        let q = import_kvs.kvs.query().limit(100);
        if (cursor) q = q.cursor(cursor);
        const page = await q.getMany();
        records.push(...page.results);
        if (!page.nextCursor) return records;
        if (page.nextCursor === cursor) throw Error("Privacy cursor stalled");
        cursor = page.nextCursor;
      }
      throw Error("Privacy inventory incomplete");
    }
  });
  return reporter.run();
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  run
});
