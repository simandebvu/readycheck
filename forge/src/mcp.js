var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// forge/src/customer/remote-path.mjs
function hostedPath(path, prefix = process.env.READYCHECK_HOSTED_PATH_PREFIX ?? "") {
  if (!["", "/production"].includes(prefix) || !/^\/v1\/(status|provision|disconnect|run|preflight|revoke|billing|sign-in-test|inspect|draft)$/.test(path)) throw Error("Unsupported hosted route");
  return prefix + path;
}
var init_remote_path = __esm({
  "forge/src/customer/remote-path.mjs"() {
  }
});

// forge/src/privacy/fence.mjs
async function assertPrivacyActive(store4) {
  if (await store4.get(PRIVACY_FENCE)) throw Error("ReadyCheck data removal is in progress or completed. Contact support before storing new data.");
}
var PRIVACY_FENCE;
var init_fence = __esm({
  "forge/src/privacy/fence.mjs"() {
    PRIVACY_FENCE = "privacy-erasure-v1";
  }
});

// forge/src/review/sign-in-path.mjs
function validateSignInPath(raw, previewUrl) {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (value.length > 200) throw Error("Test sign-in link is too long.");
  if (!value.startsWith("/") || value.startsWith("//")) throw Error("Test sign-in link must be a path on the preview that starts with one \u201C/\u201D.");
  if (/[\s\u0000-\u001f\u007f\\@#]/.test(value)) throw Error("Test sign-in link cannot contain spaces, \u201C\\\u201D, \u201C@\u201D or \u201C#\u201D.");
  let origin;
  try {
    origin = new URL(previewUrl).origin;
  } catch {
    throw Error("Save a preview site before adding a test sign-in link.");
  }
  let resolved;
  try {
    resolved = new URL(value, origin + "/");
  } catch {
    throw Error("Test sign-in link is not a valid path.");
  }
  if (resolved.origin !== origin || resolved.username || resolved.password || resolved.hash) throw Error("Test sign-in link must stay on the preview site.");
  return value;
}
var init_sign_in_path = __esm({
  "forge/src/review/sign-in-path.mjs"() {
  }
});

// forge/src/shared/demos.mjs
var DEMO_PREVIEWS, fieldTicket, fieldChecks, mugTicket, mugChecks;
var init_demos = __esm({
  "forge/src/shared/demos.mjs"() {
    DEMO_PREVIEWS = [
      { id: "field-supply", label: "Field Supply live preview", url: "https://readycheck-dy9dsd15k-simandebvus-projects.vercel.app/", description: "Product filters and availability" },
      { id: "juniper", label: "Juniper checkout", url: "https://readycheck-auj9lov34-simandebvus-projects.vercel.app/", description: "Shopping cart and test checkout" },
      { id: "relay", label: "Relay support desk", url: "https://readycheck-gdetf5wqz-simandebvus-projects.vercel.app/", description: "Simulated support inbox, no sign-in required" }
    ];
    fieldTicket = "The page shows \u201C3 products\u201D. Clicking \u201CAvailable only\u201D shows \u201C2 products\u201D. Clicking \u201CClear filter\u201D shows \u201C3 products\u201D again.";
    fieldChecks = [
      'See "3 products".',
      'From "3 products", click "Available only", then see "2 products".',
      'From "2 products", click "Clear filter", then see "3 products".'
    ];
    mugTicket = fieldTicket + " Clearing the filter also restores Camp Mug.";
    mugChecks = [...fieldChecks, 'From "2 products", click "Clear filter", then see "Camp Mug".'];
  }
});

// forge/src/review/project-config.mjs
function isVercelPreview(raw) {
  try {
    const u = new URL(String(raw ?? "").trim());
    return u.protocol === "https:" && isVercelHost(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}
function validateAnyHostUrl(raw) {
  const value = String(raw ?? "").trim();
  if (!value) throw Error("Enter a public HTTPS preview URL.");
  if (value.length > 500) throw Error("Preview URL is too long.");
  let u;
  try {
    u = new URL(value);
  } catch {
    throw Error("Preview URL must be a valid HTTPS address.");
  }
  if (u.protocol !== "https:") throw Error("Preview URL must use HTTPS.");
  if (u.username || u.password || u.port || u.hash || /^[a-z]+:\/\/[^/?#]*[@:]/i.test(value)) throw Error("Preview URL cannot include credentials, custom ports or fragments.");
  if (u.search || u.pathname !== "/" || /[?#]/.test(value)) throw Error("Use the home address of the site, with nothing after the slash.");
  const host = u.hostname, typed = value.toLowerCase();
  if (typed !== u.origin && typed !== u.origin + "/") throw Error(NOT_PUBLIC);
  const labels = host.split(".");
  if (host.length > 253 || labels.length < 2 || !labels.every((l) => HOST_LABEL.test(l))) throw Error(NOT_PUBLIC);
  const tld = labels.at(-1);
  if (!/^[a-z]{2,63}$/.test(tld) && !/^xn--[a-z0-9-]{1,59}$/.test(tld)) throw Error(NOT_PUBLIC);
  if (DENIED_HOSTS.some((d) => host === d || host.endsWith("." + d))) throw Error(NOT_PUBLIC);
  return u.origin + "/";
}
function validatePreviewUrl(raw, { anyHost = anyHostEnabled() } = {}) {
  const value = String(raw ?? "").trim();
  if (!value) throw Error("Enter a public HTTPS preview URL.");
  if (value.length > 500) throw Error("Preview URL is too long.");
  let u;
  try {
    u = new URL(value);
  } catch {
    throw Error("Preview URL must be a valid HTTPS address.");
  }
  if (u.protocol !== "https:") throw Error("Preview URL must use HTTPS.");
  if (u.username || u.password || u.port || u.hash) throw Error("Preview URL cannot include credentials, custom ports or fragments.");
  const host = u.hostname.toLowerCase();
  if (!ALLOWED_PREVIEW_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length)) {
    if (anyHost === true) return validateAnyHostUrl(value);
    throw Error("Preview URL must be hosted on *.vercel.app.");
  }
  return u.href;
}
function validateApprovalExpiryHours(raw) {
  if (raw === void 0 || raw === null || raw === "") return DEFAULT_APPROVAL_EXPIRY_HOURS;
  const n = Number(raw);
  if (!Number.isInteger(n) || !APPROVAL_EXPIRY_OPTIONS.includes(n)) throw Error("Approval expiry must be 24 hours, 3 days (72h), 7 days (168h), or no time expiry (0).");
  return n;
}
function validateProjectConfig(input = {}) {
  const repository = String(input.repository ?? "").trim();
  const vercelProject = String(input.vercelProject ?? "").trim();
  const vercelTeam = String(input.vercelTeam ?? "").trim();
  const qaStatus = String(input.qaStatus ?? "Ready for QA").trim() || "Ready for QA";
  const defaultPreviewUrlRaw = String(input.defaultPreviewUrl ?? "").trim();
  if (repository && !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\/[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(repository)) throw Error("Repository must use owner/repo format.");
  if (vercelProject && !/^([a-z0-9]+-)*[a-z0-9]+$/.test(vercelProject)) throw Error("Vercel project slug must be lowercase letters, numbers and hyphens.");
  if (vercelTeam && !/^([a-z0-9]+-)*[a-z0-9]+$/.test(vercelTeam)) throw Error("Vercel team slug must be lowercase letters, numbers and hyphens.");
  if (qaStatus.length > 80) throw Error("QA status name is too long.");
  const defaultPreviewUrl = defaultPreviewUrlRaw ? validatePreviewUrl(defaultPreviewUrlRaw) : "";
  const signInPath = validateSignInPath(input.signInPath, defaultPreviewUrl);
  const hasExpiry = input.approvalExpiryHours !== void 0 && input.approvalExpiryHours !== null && input.approvalExpiryHours !== "";
  const approvalExpiryHours = hasExpiry ? validateApprovalExpiryHours(input.approvalExpiryHours) : void 0;
  return { repository, vercelProject, vercelTeam, qaStatus, defaultPreviewUrl, signInPath, ...approvalExpiryHours !== void 0 ? { approvalExpiryHours } : {} };
}
function createProjectConfigService({ store: store4, canAdminister: canAdminister2 = async () => false, clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  const key = (projectKey) => `project-config-v1:${String(projectKey).toUpperCase()}`;
  const assertKey = (projectKey) => {
    const k = String(projectKey ?? "").trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(k)) throw Error("Invalid Jira project key.");
    return k;
  };
  async function get(projectKey) {
    const k = assertKey(projectKey);
    const saved = await store4.get(key(k));
    return saved ?? { projectKey: k, repository: "", vercelProject: "", vercelTeam: "", qaStatus: "Ready for QA", defaultPreviewUrl: "", signInPath: "", updatedAt: null, updatedBy: null };
  }
  async function save(projectKey, input, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    await assertPrivacyActive(store4);
    const prior = await store4.get(key(k));
    const signInPath = input?.signInPath !== void 0 ? input.signInPath : String(input?.defaultPreviewUrl ?? "").trim() ? prior?.signInPath ?? "" : "";
    const approvalExpiryHours = input?.approvalExpiryHours !== void 0 ? input.approvalExpiryHours : prior?.approvalExpiryHours;
    const clean = validateProjectConfig({ ...input, signInPath, approvalExpiryHours });
    const record = { projectKey: k, ...clean, updatedAt: clock(), updatedBy: actor };
    const [summaryKey, secretKey] = testAccountKeys(k);
    let testAccountRemoved = false;
    if ((prior?.defaultPreviewUrl ?? "") !== clean.defaultPreviewUrl && await store4.get(summaryKey)) {
      if (typeof store4.delete !== "function" || typeof store4.deleteSecret !== "function") throw Error("This project has a saved test account. Change the preview on the ReadyCheck release board so the test account is removed with it.");
      await store4.delete(summaryKey);
      await store4.deleteSecret(secretKey);
      testAccountRemoved = true;
    }
    let siteTokenRemoved = false;
    if ((prior?.defaultPreviewUrl ?? "") !== clean.defaultPreviewUrl) {
      const tokenKey = `site-token-v1:${k}`, token = await store4.get(tokenKey);
      if (token?.token) {
        if (typeof store4.delete === "function") await store4.delete(tokenKey);
        else await store4.set(tokenKey, { invalidatedAt: record.updatedAt });
        siteTokenRemoved = true;
      }
    }
    if ((prior?.defaultPreviewUrl ?? "") !== clean.defaultPreviewUrl) {
      const checkKey = `site-check-v1:${k}`;
      if (await store4.get(checkKey)) {
        if (typeof store4.delete === "function") await store4.delete(checkKey);
        else await store4.set(checkKey, { invalidatedAt: record.updatedAt });
      }
    }
    await store4.set(key(k), record);
    return testAccountRemoved || siteTokenRemoved ? { ...record, ...testAccountRemoved ? { testAccountRemoved: true } : {}, ...siteTokenRemoved ? { siteTokenRemoved: true } : {} } : record;
  }
  async function saveSignInPath(projectKey, signInPath, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    if (typeof signInPath !== "string") throw Error("Enter a sign-in link.");
    const c = await get(k);
    return save(k, { repository: c.repository, vercelProject: c.vercelProject, vercelTeam: c.vercelTeam, qaStatus: c.qaStatus, defaultPreviewUrl: c.defaultPreviewUrl, signInPath }, actor);
  }
  async function saveQaStatus(projectKey, qaStatus, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    if (typeof qaStatus !== "string" || !qaStatus.trim()) throw Error("Choose a ticket status.");
    const c = await get(k);
    return save(k, { repository: c.repository, vercelProject: c.vercelProject, vercelTeam: c.vercelTeam, qaStatus, defaultPreviewUrl: c.defaultPreviewUrl, signInPath: c.signInPath ?? "", approvalExpiryHours: c.approvalExpiryHours }, actor);
  }
  async function saveApprovalExpiry(projectKey, approvalExpiryHours, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    const cleanHours = validateApprovalExpiryHours(approvalExpiryHours);
    const c = await get(k);
    return save(k, { repository: c.repository, vercelProject: c.vercelProject, vercelTeam: c.vercelTeam, qaStatus: c.qaStatus, defaultPreviewUrl: c.defaultPreviewUrl, signInPath: c.signInPath ?? "", approvalExpiryHours: cleanHours }, actor);
  }
  async function permissions(projectKey, actor) {
    const k = assertKey(projectKey);
    if (!actor) return { canConfigure: false };
    try {
      return { canConfigure: await canAdminister2(k, actor) === true };
    } catch {
      return { canConfigure: false };
    }
  }
  return { get, save, saveSignInPath, saveQaStatus, saveApprovalExpiry, permissions };
}
function extractPreviewContext(issue, remoteLinks = []) {
  const previews = [], pullRequests = [], specs = [];
  const seen = /* @__PURE__ */ new Set();
  const addUrl = (raw, title = "") => {
    if (!raw || typeof raw !== "string") return;
    let u;
    try {
      u = new URL(raw.trim());
    } catch {
      return;
    }
    if (u.protocol !== "https:" || u.username || u.password) return;
    const href = u.href;
    if (seen.has(href)) return;
    seen.add(href);
    const host = u.hostname.toLowerCase();
    if (ALLOWED_PREVIEW_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length)) {
      previews.push({ url: href, label: title || host });
    } else if (host === "github.com" && /\/pull\/\d+/.test(u.pathname)) {
      pullRequests.push({ url: href, label: title || u.pathname.slice(1) });
    } else if (host.endsWith(".atlassian.net") && u.pathname.includes("/wiki/")) {
      specs.push({ url: href, label: title || "Confluence spec" });
    }
  };
  for (const link of Array.isArray(remoteLinks) ? remoteLinks : []) addUrl(link?.object?.url ?? link?.url, link?.object?.title ?? link?.title ?? "");
  const text = `${issue?.title ?? ""}
${issue?.description ?? ""}`;
  for (const match of text.matchAll(/https:\/\/[^\s<>)"'`]+/g)) addUrl(match[0].replace(/[.,;:!?]+$/, ""));
  return { previews: previews.slice(0, 6), pullRequests: pullRequests.slice(0, 6), specs: specs.slice(0, 6) };
}
var testAccountKeys, ALLOWED_PREVIEW_SUFFIXES, anyHostEnabled, isVercelHost, validSiteToken, validBuildLabel, DENIED_HOSTS, HOST_LABEL, NOT_PUBLIC, APPROVAL_EXPIRY_OPTIONS, DEFAULT_APPROVAL_EXPIRY_HOURS;
var init_project_config = __esm({
  "forge/src/review/project-config.mjs"() {
    init_fence();
    init_sign_in_path();
    init_demos();
    testAccountKeys = (k) => [`project-test-account-v1:${k}`, `project-test-secret-v1:${k}`];
    ALLOWED_PREVIEW_SUFFIXES = [".vercel.app"];
    anyHostEnabled = () => typeof process !== "undefined" && process?.env?.READYCHECK_ANY_HOST_ENABLED === "true";
    isVercelHost = (host) => ALLOWED_PREVIEW_SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length);
    validSiteToken = (t) => typeof t === "string" && /^rc1_[A-Za-z0-9_-]{22}$/.test(t);
    validBuildLabel = (b) => typeof b === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(b);
    DENIED_HOSTS = ["localhost", "local", "internal", "arpa", "test", "invalid", "simakk.co.za", "atlassian.net", "atlassian.com", "atlassian.app", "atlassian-dev.net", "onion", "alt", "home", "lan", "corp", "intranet", "private"];
    HOST_LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
    NOT_PUBLIC = "Preview URL must be a public site name. IP addresses, private names and ReadyCheck or Atlassian addresses are not accepted.";
    APPROVAL_EXPIRY_OPTIONS = [24, 72, 168, 0];
    DEFAULT_APPROVAL_EXPIRY_HOURS = 24;
  }
});

// forge/src/customer/allowance.mjs
function installationRunLimit(raw, installationId) {
  try {
    const limits = JSON.parse(raw ?? "{}");
    if (!limits || Array.isArray(limits) || typeof limits !== "object" || !Object.hasOwn(limits, installationId)) return 0;
    const value = limits[installationId];
    return Number.isSafeInteger(value) && value >= 0 && value <= 1e4 ? value : 0;
  } catch {
    return 0;
  }
}
function allowanceSummary(limit, reserved, enabled) {
  const total = Number.isSafeInteger(limit) && limit >= 0 && limit <= 1e4 ? limit : 0;
  return { scope: "INSTALLATION", period: "LIFETIME", limit: total, reserved, remaining: Math.max(0, total - reserved), executionEnabled: enabled === true };
}
function allowanceWindow(policy2, at) {
  if (policy2?.period !== "UTC_MONTH") return { period: "LIFETIME", startsAt: null, resetsAt: null };
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) throw Error("Invalid allowance clock");
  return { period: "UTC_MONTH", startsAt: new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).toISOString(), resetsAt: new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)).toISOString() };
}
function jobsInWindow(jobs, window2) {
  if (window2.period === "LIFETIME") return jobs;
  const start = Date.parse(window2.startsAt), end = Date.parse(window2.resetsAt);
  return jobs.filter((j) => {
    const at = Date.parse(j.startedAt);
    return !Number.isFinite(at) || at >= start && at < end;
  });
}
function periodAllowance(policy2, jobs, enabled, at) {
  const window2 = allowanceWindow(policy2, at), summary = allowanceSummary(policy2?.limit, jobsInWindow(jobs, window2).length, enabled);
  return { ...summary, ...window2, ...policy2?.scope === "SUBSCRIPTION" ? { scope: "SUBSCRIPTION", remaining: Math.min(summary.remaining, Number.isSafeInteger(policy2.sharedRemaining) ? Math.max(0, policy2.sharedRemaining) : 0) } : {}, lifetimeReserved: jobs.length, ...policy2?.billingStatus ? { billingStatus: policy2.billingStatus } : {} };
}
function jobWithinAllowance(policy2, jobs, job) {
  const at = Date.parse(job.startedAt);
  if (policy2?.period === "UTC_MONTH" && !Number.isFinite(at)) return false;
  const rows = jobsInWindow(jobs, allowanceWindow(policy2, at));
  const ordinal = rows.findIndex((j) => j.slot === job.slot) + 1;
  return ordinal > 0 && ordinal <= allowanceSummary(policy2?.limit, 0, false).limit;
}
var init_allowance = __esm({
  "forge/src/customer/allowance.mjs"() {
  }
});

// forge/src/customer/entitlement.mjs
function customerRunLimit(env, context2) {
  const mode = env.READYCHECK_CUSTOMER_ACCESS_MODE ?? "MANUAL";
  const id = context2?.installationAri?.installationId;
  if (!id) return 0;
  if (mode === "MANUAL") return installationRunLimit(env.READYCHECK_CUSTOMER_RUN_LIMITS, id);
  if (mode === "FREE_TRIAL") return Math.max(cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS), installationRunLimit(env.READYCHECK_CUSTOMER_RUN_LIMITS, id));
  if (mode !== "MARKETPLACE") return 0;
  const license = context2.license;
  if (!["PRODUCTION", "DEVELOPMENT", "STAGING"].includes(context2.environmentType) || license?.active !== true) return 0;
  if (license.isEvaluation === true) return cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS);
  if (license.isEvaluation === false) return cap(env.READYCHECK_CUSTOMER_LICENSED_RUNS);
  return Math.min(cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS), cap(env.READYCHECK_CUSTOMER_LICENSED_RUNS));
}
function customerRunPolicy(env, context2) {
  const limit = customerRunLimit(env, context2);
  const requested = env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD ?? "LIFETIME";
  if (!["LIFETIME", "UTC_MONTH"].includes(requested)) return { limit: 0, period: "LIFETIME" };
  const paid = env.READYCHECK_CUSTOMER_ACCESS_MODE === "MARKETPLACE" && context2?.license?.active === true && context2.license.isEvaluation === false;
  return { limit, period: paid && requested === "UTC_MONTH" ? "UTC_MONTH" : "LIFETIME" };
}
var cap;
var init_entitlement = __esm({
  "forge/src/customer/entitlement.mjs"() {
    init_allowance();
    cap = (value) => /^(0|[1-9]\d{0,4})$/.test(String(value ?? "")) && Number(value) <= 1e4 ? Number(value) : 0;
  }
});

// forge/src/customer/billing-policy.mjs
async function synchronizedPolicy({ env, context: context2, fetchPolicy, now = Date.now }) {
  const base = customerRunPolicy(env, context2);
  if (env.READYCHECK_CUSTOMER_BILLING_SYNC !== "true") return base;
  const deny = { limit: 0, period: "UTC_MONTH", billingStatus: "PENDING" };
  if (env.READYCHECK_CUSTOMER_ACCESS_MODE !== "MARKETPLACE" || !context2?.installationAri?.installationId || context2.license?.active !== true) return deny;
  if (context2.license.isEvaluation === true) return base;
  if (context2.license.isEvaluation !== false || !context2.license.ccpEntitlementId) return deny;
  try {
    const value = await fetchPolicy();
    if (value?.billingStatus !== "SYNCED" || value.entitlementId !== context2.license.ccpEntitlementId || value.period !== "UTC_MONTH" || !Number.isSafeInteger(value.limit) || value.limit < 0 || value.limit > 1e4 || !Number.isFinite(value.expiresAt) || value.expiresAt <= now() || value.expiresAt > now() + 3e5) return deny;
    if (value.scope === "SUBSCRIPTION" && (!Number.isSafeInteger(value.sharedRemaining) || value.sharedRemaining < 0 || value.sharedRemaining > value.limit)) return deny;
    return { limit: Math.min(base.limit, value.limit), period: "UTC_MONTH", billingStatus: "SYNCED", ...value.scope === "SUBSCRIPTION" ? { scope: "SUBSCRIPTION", sharedRemaining: value.sharedRemaining } : {} };
  } catch {
    return deny;
  }
}
var init_billing_policy = __esm({
  "forge/src/customer/billing-policy.mjs"() {
    init_entitlement();
  }
});

// forge/src/review/behavior-intent.mjs
function impliedControl(text) {
  return /"([^"\n]+)"\s+(?:(?:then|now)\s+)?(?:hides?|narrows?|filters?|restores?|clears?|resets?|shows?|displays?|reveals?|brings?\s+back)\b/i.exec(norm(text))?.[1] ?? "";
}
function hasBehavior(text) {
  const t = norm(text);
  return EXPLICIT.test(t.replace(/"[^"\n]*"/g, '""').replace(/\b(?:is|are|was|be|been|stays?|remains?|already)\s+(?:selected|pressed|chosen|clicked|tapped)\b/gi, "")) || Boolean(impliedControl(t));
}
function relatedClick(text, actions) {
  const sentence = norm(text).trim();
  const outcome = /\b(?:also\s+)?(?:restores?|shows?|reveals?|displays?|brings? back)\s+"?([^".!?;]+?)"?[.!?]?$/i.exec(sentence);
  if (!outcome || /\b(?:again|twice|second time|then click|do not|never)\b/i.test(sentence)) return null;
  const lead = sentence.slice(0, outcome.index).trim().replace(/^after\s+/i, "").replace(/^(?:click(?:ing)?|press(?:ing)?|select(?:ing)?)\s+(?:on )?/i, "").replace(/^(clear|open|send|apply)ing\s+/i, "$1 ").replace(/^resetting\s+/i, "reset ").replace(/^submitting\s+/i, "submit ").replace(/^saving\s+/i, "save ").replace(/^closing\s+/i, "close ").replace(/\bthe\s+/gi, "").replace(/"/g, "").trim().toLowerCase();
  const matches = actions.flatMap((p, i) => p.click && p.click.toLowerCase() === lead ? [i] : []);
  if (!matches.length || matches.at(-1) - matches[0] + 1 !== matches.length) return null;
  const last = actions[matches.at(-1)];
  if (matches.some((i) => actions[i].from !== last.from || actions[i].click !== last.click)) return null;
  const after = outcome[1].trim();
  if (!after || after.length > 200 || /\b(?:and|or|then)\b/i.test(after)) return null;
  return { number: matches[0] + 1, before: last.from, control: last.click, after };
}
var norm, EXPLICIT;
var init_behavior_intent = __esm({
  "forge/src/review/behavior-intent.mjs"() {
    norm = (t) => String(t ?? "").replace(/[“”]/g, '"');
    EXPLICIT = /\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|tap(?:s|ped|ping)?|select(?:s|ed|ing)?|choos(?:e|es|ing)|chose|typ(?:e|es|ed|ing)|enter(?:s|ed|ing)?|fill(?:s|ed|ing)?|submit(?:s|ted|ting)?|narrow(?:s|ed|ing)?|clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|filter(?:s|ed|ing)?)\b/i;
  }
});

// forge/src/review/requirement-notes.mjs
function isFixtureNote(text) {
  const value = String(text ?? "").trim().replace(/[.!]+$/, "").toLowerCase();
  return value === "synthetic test only" || value === "no real customers, payments or emails";
}
var init_requirement_notes = __esm({
  "forge/src/review/requirement-notes.mjs"() {
  }
});

// forge/src/review/check-shapes.mjs
function cleanText(value) {
  return String(value).replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g, '"').replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/g, " ").replace(/[\u00AD\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").replace(/\s+/g, " ").trim();
}
function build(kind, parts) {
  if (ZERO_ARG_KINDS.includes(kind)) return { kind, text: compose[kind]([]) };
  const inner = parts.map((p) => cleanText(p));
  if (inner.some((p, i) => !p && !(isFill(kind) && i === 2))) throw Error("Add text to every quoted part of this check.");
  if (inner.some((p) => p.includes('"'))) throw Error("Remove the double quote from inside the text. A check cannot contain one.");
  for (const p of inner) {
    const m = QUOTE_LOOKALIKE.exec(p);
    if (m) throw Error(`Remove the quote-like character ${codePoint(m[0])} from the text. Use plain text inside the quotes.`);
  }
  if (isFill(kind) && SENSITIVE_FIELD.test(inner[1])) throw Error("Remove this fill check. A run never types into a password, card, key, secret or token field.");
  const text = compose[kind](inner);
  if (text.length > MAX_CHECK_LENGTH) throw Error(`Shorten this check to at most ${MAX_CHECK_LENGTH} characters.`);
  return { kind, text };
}
function fromSentence(sentence, expected) {
  const text = cleanText(sentence);
  if (!text) throw Error("Add text to this check. It is empty.");
  for (const kind of CHECK_KINDS) {
    const m = LENIENT[kind].exec(text);
    if (!m) continue;
    if (expected && expected !== kind) throw Error(`Set kind to ${kind}: the text is a ${kind} sentence but kind says ${expected}.`);
    return build(kind, m.slice(1));
  }
  return null;
}
function normaliseCheck(input) {
  if (typeof input === "string") {
    const out = fromSentence(input);
    if (!out) throw notRecognised();
    return out;
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error('Send each check as {"kind","text"} or as one sentence.');
  const kind = input.kind;
  if (typeof kind !== "string" || !CHECK_KINDS.includes(kind)) throw Error("Set kind to SEE, CLICK_THEN_SEE, FILL_THEN_SEE, URL_CONTAINS, CLICK_THEN_URL, NO_CONSOLE_ERRORS, etc.");
  if (ZERO_ARG_KINDS.includes(kind)) {
    if (input.text !== void 0) {
      const s = fromSentence(input.text, kind);
      if (!s) throw Error(`Write ${kind} as ${compose[kind]([])}`);
      return s;
    }
    return build(kind, []);
  }
  if (kind === "URL_CONTAINS" && input.text === void 0 && typeof input.path === "string") return build(kind, [input.path]);
  if (FIELDS[kind] && input.text === void 0) {
    const parts = FIELDS[kind].map((f) => input[f]);
    if (parts.some((p) => typeof p !== "string")) throw Error(HELP[kind]);
    return build(kind, parts);
  }
  if (typeof input.text !== "string") throw Error("Add text to this check.");
  if (input.text.length > MAX_CHECK_LENGTH * 4) throw Error(`Shorten this check to at most ${MAX_CHECK_LENGTH} characters.`);
  const sentence = fromSentence(input.text, kind);
  if (sentence) return sentence;
  if (HELP[kind]) throw Error(HELP[kind]);
  return build(kind, [input.text]);
}
function parseCheck(line) {
  const text = String(line ?? "").trim();
  for (const kind of CHECK_KINDS) {
    const m = STRICT[kind].exec(text);
    if (!m) continue;
    if (ZERO_ARG_KINDS.includes(kind)) return { kind };
    if (kind === "URL_CONTAINS") return { kind, path: m[1] };
    if (kind === "CLICK_THEN_URL") return { kind, from: m[1], click: m[2], path: m[3] };
    if (isFill(kind)) return { kind, from: m[1], fill: m[2], value: m[3], see: m[4] };
    return kind.startsWith("CLICK_") ? { kind, from: m[1], click: m[2], see: m[3] } : { kind, see: m[1] };
  }
  return { kind: "FREE_TEXT" };
}
function parseSuggestedChecks(raw) {
  let items;
  if (Array.isArray(raw)) items = raw;
  else {
    if (typeof raw !== "string" || !raw.trim()) throw Error("Send checks as a JSON array or as one sentence per line.");
    if (raw.length > MAX_INPUT_LENGTH) throw Error(`Shorten the checks input to at most ${MAX_INPUT_LENGTH} characters.`);
    if (raw.trim().startsWith("[")) {
      try {
        items = JSON.parse(raw);
      } catch {
        throw Error('Send checks as a valid JSON array of {"kind","text"} objects. The JSON could not be read.');
      }
      if (!Array.isArray(items)) throw Error("Send checks as a JSON array, not a single object.");
    } else items = raw.split(/\r?\n|\u2028|\u2029/).map((l) => l.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s*/, "").trim()).filter(Boolean);
  }
  if (!items.length) throw Error("Send at least one check.");
  if (items.length > MAX_CHECKS) throw Error(`Send at most ${MAX_CHECKS} checks.`);
  return items.map((item, i) => {
    try {
      return normaliseCheck(item);
    } catch (e) {
      throw Error(e.notRecognised ? `Check ${i + 1} is not a recognised sentence. ${SHAPE_HELP}` : `Check ${i + 1}: ${e.message}`);
    }
  });
}
function cleanAgentName(value) {
  if (value === void 0 || value === null) return null;
  if (typeof value !== "string") throw Error("Send agent as a short name, or leave it out.");
  const name = cleanText(value.slice(0, 400));
  if (name.length > MAX_AGENT_LENGTH || value.length > 400) throw Error(`Shorten agent to at most ${MAX_AGENT_LENGTH} characters.`);
  return name || null;
}
var MAX_CHECKS, MAX_CHECK_LENGTH, MAX_AGENT_LENGTH, MAX_INPUT_LENGTH, CHECK_KINDS, CHECK_SHAPES, ENDING, isFill, ZERO_ARG_KINDS, STRICT, SENSITIVE_FIELD, LENIENT, compose, QUOTE_LOOKALIKE, codePoint, SHAPE_HELP, notRecognised, CLICK_HELP, FILL_HELP, LAST, FIELDS, HELP, classifyCheck, EXAMPLE_CHECKS, onlyExampleChecks;
var init_check_shapes = __esm({
  "forge/src/review/check-shapes.mjs"() {
    MAX_CHECKS = 12;
    MAX_CHECK_LENGTH = 300;
    MAX_AGENT_LENGTH = 40;
    MAX_INPUT_LENGTH = 8e3;
    CHECK_KINDS = ["SEE", "NOT_SEE", "CLICK_THEN_SEE", "FILL_THEN_SEE", "CLICK_THEN_NO_LONGER_SEE", "CLICK_THEN_STILL_SEE", "FILL_THEN_NO_LONGER_SEE", "FILL_THEN_STILL_SEE", "URL_CONTAINS", "CLICK_THEN_URL", "NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"];
    CHECK_SHAPES = [
      { kind: "SEE", form: 'See "TEXT".', example: 'See "3 products".', meaning: "This exact text is visible on the page." },
      { kind: "NOT_SEE", form: 'Must not see "TEXT".', example: 'Must not see "Internal Server Error".', meaning: "This exact text is not visible on the page. A browser run cannot confirm this yet, so prefer the other shapes." },
      { kind: "CLICK_THEN_SEE", form: 'From "BEFORE", click "CONTROL", then see "AFTER".', example: 'From "3 products", click "Available only", then see "2 products".', meaning: "Starting where BEFORE is visible, clicking the control named CONTROL makes AFTER visible." },
      { kind: "FILL_THEN_SEE", form: 'From "BEFORE", fill "FIELD" with "VALUE", then see "AFTER".', example: 'From "Total $80.00", fill "Promo code" with "SAVE10", then see "Code ready: SAVE10".', meaning: "Starting where BEFORE is visible, typing VALUE into the field named FIELD makes AFTER visible." },
      { kind: "CLICK_THEN_NO_LONGER_SEE", form: 'From "BEFORE", click "CONTROL", then no longer see "TEXT".', example: 'From "3 products", click "Available only", then no longer see "Camp Mug".', meaning: "Starting where BEFORE and TEXT are visible, clicking the control named CONTROL makes TEXT go away." },
      { kind: "CLICK_THEN_STILL_SEE", form: 'From "BEFORE", click "CONTROL", then still see "TEXT".', example: 'From "3 products", click "Available only", then still see "Trail Backpack".', meaning: "Starting where BEFORE and TEXT are visible, clicking the control named CONTROL changes the page and TEXT stays visible." },
      { kind: "FILL_THEN_NO_LONGER_SEE", form: 'From "BEFORE", fill "FIELD" with "VALUE", then no longer see "TEXT".', example: 'From "3 products", fill "Search" with "jacket", then no longer see "Camp Mug".', meaning: "Starting where BEFORE and TEXT are visible, typing VALUE into the field named FIELD makes TEXT go away." },
      { kind: "FILL_THEN_STILL_SEE", form: 'From "BEFORE", fill "FIELD" with "VALUE", then still see "TEXT".', example: 'From "3 products", fill "Search" with "jacket", then still see "Rain Jacket".', meaning: "Starting where BEFORE and TEXT are visible, typing VALUE into the field named FIELD changes the page and TEXT stays visible." },
      { kind: "URL_CONTAINS", form: 'URL contains "PATH".', example: 'URL contains "/checkout".', meaning: "The browser address path or query contains PATH." },
      { kind: "CLICK_THEN_URL", form: 'From "BEFORE", click "CONTROL", then URL contains "PATH".', example: 'From "3 products", click "Checkout", then URL contains "/checkout".', meaning: "Starting where BEFORE is visible, clicking CONTROL navigates so the browser address contains PATH." },
      { kind: "NO_CONSOLE_ERRORS", form: "No console errors.", example: "No console errors.", meaning: "Zero browser console errors or uncaught JavaScript exceptions occurred during the run." },
      { kind: "NO_FAILED_REQUESTS", form: "No failed requests.", example: "No failed requests.", meaning: "Zero HTTP 4xx or 5xx responses occurred during the run." }
    ];
    ENDING = { CLICK_THEN_SEE: "see", FILL_THEN_SEE: "see", CLICK_THEN_NO_LONGER_SEE: "no longer see", FILL_THEN_NO_LONGER_SEE: "no longer see", CLICK_THEN_STILL_SEE: "still see", FILL_THEN_STILL_SEE: "still see" };
    isFill = (kind) => kind.startsWith("FILL_");
    ZERO_ARG_KINDS = ["NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"];
    STRICT = {
      SEE: /^See "([^"\n]+)"\.?$/,
      NOT_SEE: /^Must not see "([^"\n]+)"\.?$/,
      URL_CONTAINS: /^URL contains "([^"\n]+)"\.?$/,
      CLICK_THEN_URL: /^From "([^"\n]+)", click "([^"\n]+)", then URL contains "([^"\n]+)"\.?$/,
      NO_CONSOLE_ERRORS: /^No console errors\.?$/,
      NO_FAILED_REQUESTS: /^No failed requests\.?$/,
      ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? new RegExp(`^From "([^"\\n]+)", fill "([^"\\n]+)" with "([^"\\n]*)", then ${e} "([^"\\n]+)"\\.?$`) : new RegExp(`^From "([^"\\n]+)", click "([^"\\n]+)", then ${e} "([^"\\n]+)"\\.?$`)]))
    };
    SENSITIVE_FIELD = /password|credit.?card|card.?number|security.?code|api.?key|secret|token/i;
    LENIENT = {
      SEE: /^see\s*"([^"]+)"\s*\.?$/i,
      NOT_SEE: /^must\s+not\s+see\s*"([^"]+)"\s*\.?$/i,
      URL_CONTAINS: /^url\s+contains\s*"([^"]+)"\s*\.?$/i,
      CLICK_THEN_URL: /^from\s*"([^"]+)"\s*,?\s*click\s*"([^"]+)"\s*,?\s*then\s+url\s+contains\s*"([^"]+)"\s*\.?$/i,
      NO_CONSOLE_ERRORS: /^no\s+console\s+errors\s*\.?$/i,
      NO_FAILED_REQUESTS: /^no\s+failed\s+requests\s*\.?$/i,
      ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => {
        const end = e.replace(/ /g, "\\s+");
        return [k, isFill(k) ? new RegExp(`^from\\s*"([^"]+)"\\s*,?\\s*fill\\s*"([^"]+)"\\s*with\\s*"([^"]*)"\\s*,?\\s*then\\s+${end}\\s*"([^"]+)"\\s*\\.?$`, "i") : new RegExp(`^from\\s*"([^"]+)"\\s*,?\\s*click\\s*"([^"]+)"\\s*,?\\s*then\\s+${end}\\s*"([^"]+)"\\s*\\.?$`, "i")];
      }))
    };
    compose = {
      SEE: ([a]) => `See "${a}".`,
      NOT_SEE: ([a]) => `Must not see "${a}".`,
      URL_CONTAINS: ([a]) => `URL contains "${a}".`,
      CLICK_THEN_URL: ([a, b, c]) => `From "${a}", click "${b}", then URL contains "${c}".`,
      NO_CONSOLE_ERRORS: () => "No console errors.",
      NO_FAILED_REQUESTS: () => "No failed requests.",
      ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? ([a, b, c, d]) => `From "${a}", fill "${b}" with "${c}", then ${e} "${d}".` : ([a, b, c]) => `From "${a}", click "${b}", then ${e} "${c}".`]))
    };
    QUOTE_LOOKALIKE = /[\u02BA\u02EE\u2033\u2034\u2036\u2037\u275D\u275E\u3003\u301D-\u301F\uFF02]|(?![\u2018\u2019])[\p{Pi}\p{Pf}]/u;
    codePoint = (c) => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
    SHAPE_HELP = 'Use See "A"., From "A", click "B", then see "C". or the fill form.';
    notRecognised = () => Object.assign(Error("Not a recognised check sentence. " + SHAPE_HELP), { notRecognised: true });
    CLICK_HELP = 'Write CLICK_THEN_SEE as From "A", click "B", then see "C".';
    FILL_HELP = 'Write FILL_THEN_SEE as From "A", fill "B" with "C", then see "D".';
    LAST = { see: "see", "no longer see": "noLongerSee", "still see": "stillSee" };
    FIELDS = {
      CLICK_THEN_URL: ["from", "click", "path"],
      ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? ["from", "fill", "with", LAST[e]] : ["from", "click", LAST[e]]]))
    };
    HELP = {
      CLICK_THEN_URL: 'Write CLICK_THEN_URL as From "A", click "B", then URL contains "/path".',
      ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, k === "CLICK_THEN_SEE" ? CLICK_HELP : k === "FILL_THEN_SEE" ? FILL_HELP : `Write ${k} as ${compose[k](isFill(k) ? ["A", "B", "C", "D"] : ["A", "B", "C"])}`]))
    };
    classifyCheck = (line) => parseCheck(line).kind;
    EXAMPLE_CHECKS = Object.freeze([
      'See "Pack for your next adventure."',
      'See "3 products"',
      'From "3 products", click "Available only", then see "2 products".',
      // The demo catalogue (runner/search-fixture/index.html): Camp Mug is the one sold-out product, so the filter must hide it
      // and keep Trail Backpack. A filter that hid the wrong product would still show "2 products".
      'From "3 products", click "Available only", then no longer see "Camp Mug".',
      'From "3 products", click "Available only", then still see "Trail Backpack".'
    ]);
    onlyExampleChecks = (criteria) => Array.isArray(criteria) && criteria.length > 0 && criteria.every((c) => EXAMPLE_CHECKS.includes(String(c ?? "").trim()));
  }
});

// forge/src/review/manual-review.mjs
function unverifiedQualifier(prose) {
  const action = /\b(?:click(?:ing|s)?|select(?:ing|s)?|press(?:ing|es)?|tap(?:ping|s)?)\s+(?:the )?""/i.exec(prose);
  if (action) {
    const prefix = prose.slice(0, action.index).replace(/^on (?:the )?[\w -]{0,60}\b(?:catalogue|catalog|page|screen),\s*/i, "").trim();
    if (prefix && !/^(?:(?:starting )?from ""[,]? |(?:when|after|once) |(?:the )?user |I |then )+$/i.test(prefix + " ")) return true;
    const outcome = prose.slice(action.index + action[0].length).split(/\band\b/i).at(-1);
    const intro = /\b(?:shows?|displays?|reveals?|restores?|hides?|see)\s+([^",.!?;]*?)""/i.exec(outcome);
    if (intro && intro[1] && !/^(?:(?:a|an|the) )?(?:(?:message|text|label) )?$/i.test(intro[1])) return true;
  }
  const result = /\b(?:shows?|sees?|says?|reads?|reports?|states?|displays?|reveals?|restores?|contains?|includes?|hides?|removes?|lists?|expect(?:s)? to see)\s+(?:(?:a|an|the) )?(?:(?:text|message|label) )?""/gi;
  for (const match of prose.matchAll(result)) {
    let rest = prose.slice(match.index + match[0].length).trim();
    while (/^(?:,\s*)?(?:and\s+)?""/i.test(rest)) rest = rest.replace(/^(?:,\s*)?(?:and\s+)?""/i, "").trim();
    rest = rest.replace(/^(?:message|label|text)\b/i, "").trim().replace(/^(?:again|as before)\b/i, "").trim();
    if (/^,?\s*including\s+[^,;.!?]+[.!?]?$/i.test(rest) && !/\b(?:for|after|before|in|when|once|only|while)\b/i.test(rest)) continue;
    if (/^,?\s*with (?:a )?count of ""[.!?]?$/i.test(rest)) continue;
    if (!rest || /^[.!?]$/.test(rest)) continue;
    if (/^,?\s*(?:and |then |but |and then )?(?:also )?(?:shows?|displays?|hides?|removes?|reveals?|restores?|no longer (?:see|shows?))\s+/i.test(rest)) continue;
    return true;
  }
  const outsideAction = prose.replace(/\b(?:when|after|before|once) (?:the user |I )?(?:click(?:ing|s)?|select(?:ing|s)?|press(?:ing|es)?|fill(?:ing|s)?)\b/gi, "");
  return /\b(?:when|after|before|once|until|while|whenever)\s+[^,;.!?]+,?\s+(?:click(?:ing)?|select(?:ing)?|press(?:ing)?)\b/i.test(outsideAction) || /\b(?:shows?|displays?|reveals?|restores?|hides?)\s+[^,;.!?]+\s+(?:when|after|before|once|until|while|whenever|for|in|inside|within|during|upon)\s+/i.test(outsideAction);
}
function displayedPrice(prose) {
  return /\b(?:says?|reads?|shows?|displays?|states?) (?:that )?((?:free (?:(?:standard|express|next-day) )?(?:delivery|shipping)|(?:(?:standard|express|next-day) )?(?:delivery|shipping) (?:is (?:free|included)|(?:costs?|is|from|fee(?: is)?) (?:[$€£]|(?:USD|EUR|GBP|ZAR|R) ?)\d+(?:[.,]\d+)?)))\b/i.exec(prose);
}
function manualReason(text) {
  const prose = String(text ?? "").replace(/[“”„‟«»]/g, '"').replace(/"[^"]*"/g, '""').replace(/\s+/g, " ");
  const price = displayedPrice(prose);
  const tail = price && prose.slice(price.index + price[0].length);
  if (tail && /\b(?:and|also|plus|with)\b/i.test(tail))
    return "Check the additional checkout detail separately. The price message only verifies the displayed delivery cost.";
  const evidence = price ? prose.replace(price[0], 'shows ""') : prose;
  const reason = conditions.find(([pattern]) => pattern.test(evidence))?.[1];
  if (reason) return reason;
  if (unverifiedQualifier(evidence)) return "Check the extra requirement separately. The visible text alone cannot verify the full statement.";
  if (/""\s*,?\s*(?:and|but|while|without)\s+(?:(?:also|then|still|never|not)\s+)*(?!show(?:s|ing)?\b|display(?:s|ing)?\b|hid(?:e|es|ing)\b|remov(?:e|es|ing)\b|restor(?:e|es|ing)\b|reveal(?:s|ing)?\b|see(?:s|ing)?\b|no longer\b)[a-z]{3,}(?:s|ing)\s+(?:[a-z]|"")/i.test(prose))
    return "Check the additional action separately. Matching the visible text alone cannot verify it.";
  return "";
}
var conditions;
var init_manual_review = __esm({
  "forge/src/review/manual-review.mjs"() {
    conditions = [
      // A single visible result cannot establish the absence of side effects.
      [/^no (?:e-?mails?|messages?|notifications?|alerts?|texts?|sms|webhooks?)[.!]?$/i, "Check the delivery log and the destination for unwanted messages."],
      [/^no (?:charges?|refunds?|debits?|payments?|transactions?)[.!]?$/i, "Inspect the transaction history for unexpected financial activity."],
      [/^no redirects?[.!]?$/i, "Review the navigation history for redirects, including intermediate pages."],
      [/^no substitutions?[.!]?$/i, "Compare the item identities before and after the action. A count alone cannot detect substitutions."],
      [/^(?:no|never|without)\s+[\w-]+[.!]?$/i, "Verify the prohibited outcome separately. A visible confirmation cannot prove its absence."],
      // Work with masked labels so wording inside a literal never sets polarity.
      [/\bsuppress(?:es|ed|ing)? ""|\b(?:leave|leaves|leaving|keep(?:s|ing)?) (?:the )?"" (?:off|out of|away from|hidden from)\b|\b(?:contains?|includes?|shows?|displays?|lists?|has|have|with) no (?:visible |trace of |mention of )?""|\bno "" (?:appears?|is visible|is shown|should appear|may appear)\b/i, "Inspect the specified view for the prohibited content. A positive text check would prove the opposite."],
      [/\b(?:stor(?:e|es|ed|ing)|sav(?:e|es|ed|ing)|writ(?:e|es|ten|ing)|written|upload(?:s|ed|ing)?|back(?:s|ed|ing)? up|replicat(?:e|es|ed|ing))\b[^.!?;]{0,50}\b(?:remotely|offsite|off-site|remote|server|cloud|database|backup|bucket|repository)\b|\b(?:object storage|cloud storage)\b|\b(?:copy|record|file|backup|data)\b[^.!?;]{0,30}\b(?:stored|saved|uploaded|written|replicated)\b/i, "Verify the saved data at the destination. Reopen the stored copy and compare it with the source."],
      // The runner needs an anchored transition to prove disappearance.
      [/\b(?:free|devoid|clear) of\b(?! charge\b)|\bwithout (?:any )?""/i, "Inspect the specified view for the prohibited content. A check that finds the text would prove the opposite."],
      [/\b(?:number of \w+|count)\b[^.!?;]{0,45}\b(?:increase|decrease|rise|fall|grow|drop|change|increment|decrement)\w*\b/i, "Compare the count before and after the action. Verify both the direction and size of the change."],
      [/\b(?:membership|(?:accounts?|users?|members?|people|I|they|you)\b[^.!?;]{0,35}\b(?:added to|removed from|enrolled in|joins?|joined|becomes? a member of)|(?:adds?|removes?|enrolls?)\b[^.!?;]{0,35}\b(?:to|from|in) (?:the |a |an )?(?:team|group|organi[sz]ation|workspace|project))\b/i, "Check the membership list for the affected account after the action. A confirmation message alone cannot prove membership changed."],
      [/\b(?:(?:every|each|all|any|only) (?:the )?(?:(?:signed[ -]in|logged[ -]in|registered|authenticated|active|eligible|invited|paying) )?(?:members?|users?|accounts?|customers?|subscribers?|visitors?|employees?)|(?:signed|logged)[ -](?:in|out) (?:members?|users?|customers?)|authenticated users?)\b/i, "Verify access across the specified accounts or sessions. Check excluded accounts too if access is restricted."],
      // Conditional outcomes require evidence for the precondition and the alternate path.
      [/\b(?:if|unless|only (?:after|before|once|when|while)|even (?:when|though)|provided (?:that|the)|as long as|regardless of|depending on|in case of)\b|\b(?:when|after|before|once|until|while)\b[^.!?;]{0,90}\b(?:succeeds?|fails?|succeeded|failed|declined|approved|rejected|successful|unsuccessful|complete[ds]?|valid|invalid|accepted|denied|cancelled|canceled|paid|unpaid|pending|expired)\b/i, "Verify the condition and the alternate case. A visible message alone cannot establish when it appears."],
      [/\b(?:in|with|as|on|using|has|is|are|appears?|turns?|becomes?|renders?) (?:an? |the )?(?:(?:bright|dark|light|solid|pale) )?(?:green|red|blue|black|white|yellow|orange|purple|pink|gr[ae]y|amber|bold|italic|underlined|transparent|colou?red)\b|\b(?:background colou?r|font (?:size|weight|colou?r)|text colou?r|border colou?r)\b/i, "Inspect the visual styling. A text match cannot establish how the result looks."],
      // A visible label does not establish control state or layout.
      [/\b(?:is|are|be|remains?|stays?|becomes?|appears?|looks?|renders? as) (?:still |also |not )?(?:(?:dis|en)abled|inactive|unavailable|gr[ae]yed[ -]out|non-interactive)\b|\b(?:(?:dis|en)abled|inactive|unavailable|gr[ae]yed[ -]out|non-interactive) (?:button|control|link|field|checkbox)\b|\b(?:disables?|enables?) (?:the )?(?:""|button|control|link|field)\b/i, "Check whether the control accepts interaction. Its label can be visible in either state."],
      [/\b(?:(?:top|bottom|upper|lower)[ -](?:left|right)|(?:left|right)[ -]hand (?:side|corner)|(?:top|bottom) of the (?:page|screen|panel))\b/i, "Inspect the layout. A text match cannot establish position."],
      [/\b(?:on|at|for|using) (?:an? |the )?(?:desktops?|mobiles?|tablets?|phones?|(?:narrow|wide|small|large) screens?)\b|\b(?:desktop|mobile|tablet|phone)[ -]only\b/i, "Check the required device or viewport. Compare other sizes if visibility is restricted."],
      // Some outcomes need evidence outside the rendered text, even when a check
      // already matches the confirmation next to them.
      [/\b(?:sign(?:ing|s|ed)?|log(?:ging|s|ged)?) (?:out|off) (?:and|then|followed by)\b|\b(?:next (?:login|sign-in)|signing back in|logging back in)\b/i, "Start a new session and verify the result again."],
      [/\b(?:sends?|sent|emails?|receives?|issues?) (?:an? |the )?(?:order |payment )?(?:receipt|notification|confirmation (?:email|message))\b/i, "Check delivery at the destination. A confirmation on the page does not establish receipt."],
      [/\b(?:second|extra|additional|another) (?:order|payment|charge|booking|reservation|record|transaction|request)\b|\b(?:charges?|debits?|bills?) (?:the |an? )?(?:customer|account|buyer|card|user|client)\b/i, "Verify the resulting records and transaction count separately from the confirmation message."],
      [/\b(?:updates?|reduces?|decrements?|increases?|increments?|reserves?|deducts?|adjusts?|changes?) (?:the )?(?:inventory|stock|database|ledger)\b(?! (?:label|badge|text|message|counter)\b)/i, "Check the underlying record. The visible confirmation alone cannot establish that the data changed."],
      [/\b(?:admins?|administrators?|managers?|guests?|anonymous users?|unauthenticated|non[- ]?members?|roles?|permissions?|restricted to|only for|only (?:the )?\w+ (?:can|may|should|must)|visible (?:only )?to)\b/i, "Verify access with both allowed and excluded accounts."],
      // Scope may name arbitrary teams rather than a fixed list of roles.
      [/\b(?:only|both|each|every|all) (?:[\w'-]+ ){1,7}(?:see|sees|view|views|access|accesses|read|reads|receive|receives) ""|\beach (?:see|view|access) ""|\b(?:shown|available|accessible|displayed) only (?:to|for)\b|\b(?:shown|available|accessible|displayed) (?:only )?(?:to|for) (?:both|only|all|each|every)\b/i, "Verify visibility with an account from each named group. For restricted access, also test an excluded account."],
      [/\b(?:above|below|underneath|to the (?:left|right) of|sorted|in (?:this|that|the following) order|precedes?|follows?)\b|""\s+(?:comes? |appears? )?(?:before|after)\s+""/i, "Verify the relative position or order of the items."],
      [/\b(?:within|under|less than|at most|no more than|in|for|after)\s+(?:\d+(?:\.\d+)?|one|two|three|four|five|ten|a)\s*(?:ms|s|secs?|seconds?|milliseconds?|minutes?)\b/i, "Measure elapsed time against the stated limit."],
      [/\b(?:duplicates?|twice|exactly once|only once|double[- ]?(?:click|submit)|idempoten\w*)\b/i, "Repeat the action and verify the number of effects."],
      [/\b(?:deliver(?:s|ed|y|ing)?|(?:send\w*|sent|receiv\w*)\b[^.]{0,60}\b(?:e-?mails?|sms|notifications?)|(?:e-?mails?|sms|notifications?)\b[^.]{0,60}\b(?:sent|received|delivered))\b/i, "Verify delivery and the number received at the destination."],
      [/\b(?:reload\w*|refresh\w*|reopen\w*|persist\w*|new session)\b/i, "Repeat the stated session or page change and verify the result again."]
    ];
  }
});

// forge/src/review/version.mjs
function checksVersionOf(history = [], revision) {
  const list = Array.isArray(history) ? history : [];
  const upTo = Number.isInteger(revision) ? Math.max(0, Math.min(revision, list.length)) : list.length;
  let n = 0;
  for (let i = 0; i < upTo; i++) if (list[i]?.type === "DRAFT_SAVED") n++;
  return n;
}
function checksVersions(history = []) {
  let n = 0;
  return (Array.isArray(history) ? history : []).map((e) => e?.type === "DRAFT_SAVED" ? ++n : n);
}
var init_version = __esm({
  "forge/src/review/version.mjs"() {
  }
});

// forge/src/execution/presentation.mjs
function suggestionSentence(check) {
  const text = typeof check?.text === "string" ? check.text.trim() : "";
  return text && text.length <= 2e3 ? text : "";
}
function shownCode(criterion, code, seen) {
  if (code !== "STARTING_STATE_NOT_ESTABLISHED") return code;
  const shape = parseCheck(String(criterion ?? "").trim());
  return ["CLICK_THEN_SEE", "FILL_THEN_SEE"].includes(shape.kind) && shape.see && sameText(shape.see, seen) ? "RESULT_ALREADY_SHOWN" : code;
}
function perCheckResults(criteria = [], evidence = []) {
  if (!criteria.length || !Array.isArray(evidence)) return null;
  if (evidence.length === criteria.length && evidence.every((l) => typeof l === "string" && /^(PASSED|FAILED|BLOCKED|INCONCLUSIVE): check \d{1,2}$/.test(l))) {
    const byCheck = new Map(evidence.map((l) => {
      const m = /^([A-Z]+): check (\d+)$/.exec(l);
      return [Number(m[2]), m[1]];
    }));
    return byCheck.size === criteria.length && criteria.every((_, i) => byCheck.has(i + 1)) ? criteria.map((criterion, i) => ({ criterion, status: byCheck.get(i + 1), why: "", observation: "" })) : null;
  }
  const used = /* @__PURE__ */ new Set(), rows = [];
  for (const criterion of criteria) {
    let row2 = null;
    for (const [i, line] of evidence.entries()) {
      if (used.has(i) || typeof line !== "string") continue;
      for (const status of ["PASSED", "FAILED", "BLOCKED", "INCONCLUSIVE"]) {
        const head = `${status}: ${criterion} [observation `;
        if (!line.startsWith(head)) continue;
        const m = /^(\d+)\] ([\s\S]*?)(?: \[([A-Z_]+)\])?$/.exec(line.slice(head.length));
        const code = m ? shownCode(criterion, m[3], m[2]) : void 0;
        if (m) row2 = { criterion, status, seen: m[2].trim(), ...code ? { code } : {}, why: code ? whyFor(criterion, code) : "", observation: `Saw \u201C${m[2]}\u201D.${code ? " " + whyFor(criterion, code) : ""}`.trim() };
        const shape = m && status === "PASSED" && parseCheck(criterion);
        if (shape && goneKind(shape.kind)) row2 = { ...row2, seen: "", observation: `\u201C${shape.see}\u201D was on the page before the action and gone after it.` };
      }
      if (!row2) for (const [word, status] of [["PASS", "PASSED"], ["FAIL", "FAILED"]]) {
        const head = `${word}: ${criterion}. Observed `;
        if (line.startsWith(head)) row2 = { criterion, status, why: "", observation: "Saw " + line.slice(head.length) };
      }
      if (row2) {
        used.add(i);
        break;
      }
    }
    if (!row2) return null;
    rows.push(row2);
  }
  return rows;
}
function telemetryLines(evidence = []) {
  return (Array.isArray(evidence) ? evidence : []).filter((l) => typeof l === "string" && l.startsWith("Telemetry: ")).map((l) => l.slice("Telemetry: ".length));
}
function stageProgressSummary(result, criteria = []) {
  if (result?.stageProgress && Number.isInteger(result.stageProgress.total) && result.stageProgress.total > 0) {
    const { passed: passed2 = 0, failed: failed2 = 0, inconclusive: inconclusive2 = 0, total, percent } = result.stageProgress;
    return { passed: passed2, failed: failed2, inconclusive: inconclusive2, total, percent: Number.isFinite(percent) ? percent : Math.round(passed2 / total * 100) };
  }
  const rows = perCheckResults(criteria, result?.evidence);
  if (!rows || !rows.length) return null;
  const passed = rows.filter((r) => r.status === "PASSED").length;
  const failed = rows.filter((r) => r.status === "FAILED").length;
  const inconclusive = rows.length - passed - failed;
  return { passed, failed, inconclusive, total: rows.length, percent: Math.round(passed / rows.length * 100) };
}
function approvalExpiryHoursOf(raw) {
  if (raw === 0 || raw === "0") return 0;
  const n = Number(raw);
  return Number.isInteger(n) && [24, 72, 168].includes(n) ? n : APPROVAL_HOURS;
}
function approvalExpiryLabel(hours = APPROVAL_HOURS) {
  const h = approvalExpiryHoursOf(hours);
  if (h === 0) return "no time expiry";
  if (h === 24) return "24 hours";
  if (h === 72) return "3 days";
  if (h === 168) return "7 days";
  return `${h} hours`;
}
function approvalTooOld(at, now = Date.now(), expiryHours = APPROVAL_HOURS) {
  const age = now - Date.parse(at);
  if (!Number.isFinite(age) || age < 0) return true;
  const h = approvalExpiryHoursOf(expiryHours);
  if (h === 0) return false;
  return age > h * 36e5;
}
var goneKind, WHY, WHY_FILL, whyFor, sameText, APPROVAL_HOURS, targetChangedSince, approvalLapse, approvalLapsed, NEEDS_PERSON, needsPerson;
var init_presentation = __esm({
  "forge/src/execution/presentation.mjs"() {
    init_manual_review();
    init_behavior_intent();
    init_requirement_notes();
    init_check_shapes();
    init_version();
    goneKind = (k) => /_NO_LONGER_SEE$/.test(k);
    WHY = {
      CRITERION_NEEDS_OBSERVABLE_REQUIREMENT: "This check is not worded in a way the browser can confirm exactly.",
      EXPECTED_RESULT_NOT_CITED: "The expected text was not seen exactly as written.",
      MISSING_COMPLETED_ACTION: "The click was not completed.",
      REQUIRED_ACTION_NOT_PERFORMED: "The click this check asks for was not performed.",
      STARTING_STATE_NOT_ESTABLISHED: "The starting text was not on the page before the click.",
      RESULT_ALREADY_SHOWN: "The expected text was already on the page before the click, so the click did not change anything this check can show. Pick text that only appears after the click.",
      // "then no longer see" and "then still see" (runner/agent/action-evidence.mjs anchoredEvidence).
      TEXT_NOT_SHOWN_BEFORE: "The text was not on the page before the action, so the run could not show it going away or staying. Pick text the starting page shows.",
      TEXT_STILL_SHOWN: "The text was still on the page after the action.",
      TEXT_NO_LONGER_SHOWN: "The text was gone from the page after the action.",
      TEXT_STILL_MENTIONED: "The text was still on the page after the action as part of other words or in different capitals, so it was not counted as gone.",
      AFTER_STATE_UNREADABLE: "The page read after the action was empty or too long to read in full, so the run could not confirm this.",
      TEXT_SHOWN_AGAIN: "The text was back on the page in a later read, with no other action in between.",
      AFTER_STATE_UNSETTLED: "The page was still changing when it was read after the action (for example still loading), so the run could not confirm this.",
      AFTER_STATE_UNRELATED: "The page after the action was at a different address, or kept too little of the page before it (for example only the site header), so the run could not tell it was still the same page.",
      ACTION_CHANGED_NOTHING: "The page did not change after the action, so the run could not show the action did anything.",
      EXPECTED_URL_NOT_REACHED: "The browser did not navigate to the expected URL path.",
      CONSOLE_ERRORS_OBSERVED: "The browser recorded at least one console or JavaScript exception during the run.",
      FAILED_REQUESTS_OBSERVED: "The browser recorded at least one HTTP 4xx or 5xx response during the run.",
      TELEMETRY_UNAVAILABLE: "This runner did not report browser error or network telemetry."
    };
    WHY_FILL = {
      MISSING_COMPLETED_ACTION: "The typing was not completed.",
      REQUIRED_ACTION_NOT_PERFORMED: "The typing this check asks for was not performed.",
      STARTING_STATE_NOT_ESTABLISHED: "The starting text was not on the page before typing.",
      RESULT_ALREADY_SHOWN: "The expected text was already on the page before typing, so the typing did not change anything this check can show. Pick text that only appears after typing."
    };
    whyFor = (criterion, code) => (classifyCheck(criterion) === "FILL_THEN_SEE" ? WHY_FILL[code] : void 0) ?? WHY[code] ?? "";
    sameText = (a, b) => String(a ?? "").replace(/\s+/g, " ").trim().toLowerCase() === String(b ?? "").replace(/\s+/g, " ").trim().toLowerCase();
    APPROVAL_HOURS = 24;
    targetChangedSince = (target, at) => Boolean(target?.changedAt) && Date.parse(target.changedAt) > Date.parse(at);
    approvalLapse = ({ at, target = null, now = Date.now(), expiryHours = APPROVAL_HOURS } = {}) => {
      const expired = approvalTooOld(at, now, expiryHours);
      return { expired, moved: !expired && targetChangedSince(target, at) };
    };
    approvalLapsed = (input = {}) => {
      const l = approvalLapse(input);
      return l.expired || l.moved;
    };
    NEEDS_PERSON = /\b(?:keyboard|screen ?reader|accessib\w*|a11y|manual(?:ly)?|by hand|on (?:a |an )?(?:phone|mobile device|tablet|iphone|android)|load(?:s|ing)? (?:in|within|under)|performance|email (?:is |gets |will be )?sent|receives? an email|log (?:anything|a bug|bugs)|exploratory)\b/i;
    needsPerson = (text) => Boolean(manualReason(text)) || NEEDS_PERSON.test(String(text ?? "").replace(/[“”„‟«»]/g, '"').replace(/"[^"]*"/g, ""));
  }
});

// forge/src/review/requirement-coverage.mjs
function ticketLine(raw) {
  let line = raw.trim(), listed = false;
  while (LIST_MARK.test(line)) {
    listed = true;
    line = line.replace(LIST_MARK, "").trimStart();
  }
  line = line.replace(/^(\*\*|__)(.+?)\1([.!:]?)$/, "$2$3");
  return { line, listed };
}
function headingOf(line) {
  const t = titleOf(line), bare = t.replace(/\s*:\s*$/, "");
  if (AC_TITLE.test(bare)) return "AC";
  if (HEADING_MARK.test(line) || OTHER_TITLE.test(bare) || /:$/.test(t) && wordCount(bare) <= 5) return "OTHER";
  return "";
}
function splitParagraphIntoBehaviors(paragraph) {
  const text = normQuotes(paragraph);
  if (!text) return [];
  const parts = [];
  let start = 0, inQuote = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      inQuote = !inQuote;
      continue;
    }
    if (inQuote) continue;
    if ((ch === "." || ch === "!" || ch === "?") && i + 2 < text.length && /\s/.test(text[i + 1])) {
      const before = text.slice(start, i);
      const rest = text.slice(i + 1).replace(/^\s+/, "");
      if (!rest) continue;
      if (ch === "." && (ABBREV.test(before) || URL_TAIL.test(before) || /\d$/.test(before) && /^\d/.test(rest))) continue;
      const seg = text.slice(start, i + 1).trim();
      if (seg) {
        parts.push(seg);
        start = i + 1;
        while (start < text.length && /\s/.test(text[start])) start++;
        i = start - 1;
      }
      continue;
    }
    if (ch === ";" && i + 1 < text.length && !URL_TAIL.test(text.slice(start, i))) {
      const left = text.slice(start, i).trim(), right = text.slice(i + 1).trim();
      if (left && right) {
        parts.push(left);
        start = i + 1;
        while (start < text.length && /\s/.test(text[start])) start++;
        i = start - 1;
      }
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts.length ? parts : [text];
}
function headingLevel(line) {
  const mark = HEADING_MARK.exec(line)?.[0].trim();
  return mark ? Number(mark[1]) || mark.length : 0;
}
function ticketSections(description) {
  const rows = String(description ?? "").split(/[\r\n\u2028\u2029]+/).map(ticketLine).filter((r) => r.line);
  const items = [];
  let hasAc = false, inAc = false, acLevel = 0, intro = true;
  for (const row2 of rows) {
    if (WIKI_ITEM.test(row2.line)) {
      row2.listed = true;
      row2.line = row2.line.slice(2);
    }
    const inline = INLINE_AC.exec(row2.line.replace(HEADING_MARK, "").replace(/^\*\*(acceptance criteria|ac):\*\*/i, "$1:"));
    const level = headingLevel(row2.line);
    const heading = inline ? "" : headingOf(row2.line);
    if (inline || heading === "AC") {
      inAc = hasAc = true;
      acLevel = level || 1;
      if (!inline) continue;
    } else if (heading) {
      const name = titleOf(row2.line).replace(/:$/, "").trim();
      if (OTHER_TITLE.test(name) || level && level <= acLevel) inAc = false;
      continue;
    }
    const line = inline ? ticketLine(inline[1]).line : row2.line;
    if (!line || PLACEHOLDER.test(line)) continue;
    const label = intro && !row2.listed && !inAc && UI_TITLE.test(line) && rows.length > 1;
    if (!label) intro = false;
    const parts = splitParagraphIntoBehaviors(line);
    if (parts.length > 1 && parts.some((part) => wordCount(part) < 3)) {
      for (const part of parts) items.push({ line: part, parts: [part], inAc, label: false });
    } else items.push({ line, parts, inAc, label });
  }
  return items.filter((it) => !hasAc || it.inAc);
}
function splitTicketRequirements(description) {
  const pool = ticketSections(description).filter((it) => !it.label);
  const out = [], seen = /* @__PURE__ */ new Set();
  let truncated = false;
  for (const it of pool) {
    for (const seg of it.parts) {
      if (seg.length > MAX_RAW) truncated = true;
      const clean = seg.slice(0, MAX_RAW).trim();
      const k = normKey(clean);
      if (!clean || isFixtureNote(clean) || NOT_CRITERION.test(clean) || !/[\p{L}\p{N}]/u.test(clean) || headingOf(clean) || seen.has(k)) continue;
      seen.add(k);
      out.push(clean);
    }
  }
  return { requirements: out.slice(0, MAX_CHECKS), cut: truncated || out.length > MAX_CHECKS };
}
function unsupportedProhibition(text) {
  const prose = normQuotes(text).replace(/"[^"]*"/g, '""');
  const remainder = prose.replace(/\b(?:not|cannot|\w+n't)\s+(?:show|display|reveal)\s+""/gi, " ").replace(/""\s+(?:(?:should|must|will|does|do|is|are)\s+)?(?:not|cannot|\w+n't)\s+(?:appear|be\s+(?:shown|visible|displayed|revealed)|displayed|shown|visible|revealed)\b/gi, " ");
  return /\b(?:never|not|cannot|\w+n't|leaves? out|keeps? hidden)\b/i.test(remainder);
}
function unquotedNorm(text) {
  return normQuotes(text).replace(/"/g, "").toLowerCase();
}
function mentions(reqPlain, phrase) {
  const p = unquotedNorm(phrase);
  if (!p || p.length < 2) return false;
  const idx = reqPlain.indexOf(p);
  if (idx < 0) return false;
  const before = idx > 0 ? reqPlain[idx - 1] : " ";
  const after = idx + p.length < reqPlain.length ? reqPlain[idx + p.length] : " ";
  return !/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after);
}
function cleanObligationLabel(raw) {
  return normQuotes(raw).replace(/^["']|["']$/g, "").replace(/^(?:and|or|plus|with|including|count\s+of|a\s+count\s+of|the\s+count\s+of|total\s+of)\s+/i, "").replace(/[.,;:!?]+$/, "").trim();
}
function isPlausibleItem(label) {
  if (!label || label.length < 2 || label.length > 80) return false;
  if (GENERIC_ITEM.test(label)) return false;
  if (/^(?:and|or|with|then|when|after|before|from|to|in|on|at|by|for|that|which)\b/i.test(label)) return false;
  return true;
}
function extractObligations(reqText) {
  const text = normQuotes(reqText);
  const out = [], seen = /* @__PURE__ */ new Set();
  const add = (raw, kind = "see", literal = false) => {
    const label = literal ? normQuotes(raw) : cleanObligationLabel(raw);
    if (!label || !literal && !isPlausibleItem(label)) return;
    const k = `${kind}:${label.toLowerCase()}`;
    const seeKey = `see:${label.toLowerCase()}`;
    if (kind === "hide" && seen.has(seeKey)) {
      const idx = out.findIndex((o) => o.kind === "see" && o.label.toLowerCase() === label.toLowerCase());
      if (idx >= 0) out.splice(idx, 1);
      seen.delete(seeKey);
    }
    if (seen.has(k) || seen.has(`hide:${label.toLowerCase()}`)) return;
    seen.add(k);
    out.push({ label, kind });
  };
  const price = displayedPrice(text.replace(/"[^"]*"/g, '""'));
  if (price) add(price[1]);
  for (const m of text.matchAll(/\b(?:hid(?:e|es|ing)|remov(?:e|es|ing)|exclud(?:e|es|ing)|no\s+longer\s+shows?)\s+(?:"([^"\n]{2,80})"|((?:the\s+)?[A-Za-z0-9][A-Za-z0-9' -]{1,50}?))(?=\s+(?:and|or|while|when|then|with|showing|displays?|shows?)\b|[,.;!?]|$)/gi)) {
    const raw = (m[1] || m[2] || "").replace(/^the\s+/i, "").trim();
    if (raw && wordCount(raw) <= 5) add(raw, "hide");
  }
  for (const m of text.matchAll(/"([^"\n]{2,80})"/g)) {
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    if (/(?:^|\b)(?:starting\s+)?from\s*$/i.test(before)) {
      add(m[1], "from");
      continue;
    }
    if (CONTROL_BEFORE_QUOTE.test(before) || m[1] === impliedControl(text)) continue;
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 28);
    const isNegAfter = /^\s*(?:is|are|should\s+be|must\s+be)?\s*(?:not\s+shown|not\s+visible|hidden|removed|gone|disappears?)\b/i.test(after);
    const negVerb = /\b(?:not|cannot|\w+n't)\s+(?:show|display|reveal)\s*$/i.test(before);
    const negState = /^\s*(?:(?:should|must|will|does|do|is|are)\s+)?(?:not|cannot|\w+n't)\s+(?:appear|be\s+(?:shown|visible|displayed|revealed)|displayed|revealed)\b/i.test(after);
    add(m[1], isNegAfter || negVerb || negState ? "hide" : "see", true);
  }
  for (const m of text.matchAll(/\b(?:lists?|shows?|displays?|contains?|includes?|named|featuring)\s+([^.;!?]+)/gi)) {
    let clause = m[1].split(/\s*,?\s+(?:with\s+(?:a\s+)?(?:count|total|label|badge|header|message)|with\s+"|and\s+(?:hides?|removes?|shows?\s+a\s+count|updates?|filters?)|when\b|after\b|while\b|so\s+that\b)/i)[0];
    if (!clause) continue;
    if (clause.includes(":")) {
      const afterColon = clause.slice(clause.indexOf(":") + 1).trim();
      if (/,|\band\b/i.test(afterColon)) clause = afterColon;
    }
    if (/,|\band\b/i.test(clause)) {
      const chunks = clause.split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map((c) => c.trim()).filter(Boolean);
      if (chunks.length >= 2) {
        for (const ch of chunks) {
          const stripped = ch.replace(/^(?:the|a|an)\s+/i, "").trim();
          const isQuoted = /^"[^"]+"$/.test(ch);
          const isCount = /^\d+\s+[a-z]+/i.test(stripped);
          const isNamed = /^[A-Z][A-Za-z0-9'-]*(?:\s+[A-Z][A-Za-z0-9'-]*){0,3}$/.test(stripped);
          if ((isQuoted || isCount || isNamed) && wordCount(stripped) <= 5) add(stripped, "see");
        }
      }
    }
  }
  for (const m of text.matchAll(/\b(?:including|such\s+as)\s+([^.;!?]+)/gi)) {
    const chunks = m[1].split(/\s*,\s*(?:and\s+)?|\s+and\s+/i).map((c) => c.trim()).filter(Boolean);
    for (const ch of chunks) {
      const stripped = ch.replace(/^(?:the|a|an)\s+/i, "").trim();
      if ((/^"[^"]+"$/.test(ch) || /^[A-Z][A-Za-z0-9'-]*(?:\s+[A-Z][A-Za-z0-9'-]*){0,3}$/.test(stripped)) && wordCount(stripped) <= 5) {
        add(stripped, "see");
      }
    }
  }
  for (const m of text.matchAll(/\b(\d+\s+(?:products?|items?|results?|orders?|cards?|entries|rows))\b/gi)) {
    if (out.some((o) => o.kind === "from" && normKey(o.label) === normKey(m[1]))) continue;
    add(m[1], "see");
  }
  return out;
}
function checkCoversObligation(parsed, rawCheck, ob, reqIsAction) {
  const label = ob.label;
  if (ob.kind === "from") return Boolean(parsed.from) && normKey(parsed.from) === normKey(label);
  if (ob.kind === "hide") {
    return ["CLICK_THEN_NO_LONGER_SEE", "FILL_THEN_NO_LONGER_SEE", "NOT_SEE"].includes(parsed.kind) && normKey(parsed.see) === normKey(label);
  }
  if (parsed.kind === "SEE") {
    if (reqIsAction) return false;
    return normKey(parsed.see) === normKey(label);
  }
  if (["CLICK_THEN_SEE", "FILL_THEN_SEE", "CLICK_THEN_STILL_SEE", "FILL_THEN_STILL_SEE"].includes(parsed.kind)) {
    if (!reqIsAction && !parsed.kind.endsWith("_STILL_SEE")) return false;
    return normKey(parsed.see) === normKey(label);
  }
  if (parsed.kind === "URL_CONTAINS" || parsed.kind === "CLICK_THEN_URL") {
    return Boolean(parsed.path) && parsed.path === label;
  }
  return unquotedNorm(rawCheck) === unquotedNorm(label);
}
function interactionFor(text) {
  const t = normQuotes(text);
  const quoted = [...t.matchAll(/"([^"]+)"/g)];
  const controls = quoted.filter((m) => CONTROL_BEFORE_QUOTE.test(t.slice(0, m.index)));
  const input = /\b(?:typ(?:e|ing|es)|enter(?:s|ing)?)\s+"([^"]+)"\s+(?:in(?:to)?|on)\s+"([^"]+)"/i.exec(t);
  const fill = /\bfill(?:ing|s)?\s+"([^"]+)"\s+with\s+"([^"]+)"/i.exec(t);
  const from = /\bfrom\s+"([^"]+)"/i.exec(t)?.[1];
  const prose = t.replace(/"[^"]*"/g, '""');
  const verbs = [...prose.matchAll(/\b(?:click(?:s|ing|ed)?|press(?:es|ing|ed)?|tap(?:s|ping|ped)?|select(?:s|ing|ed)?|choos(?:e|es|ing)|toggl(?:e|es|ing)|fill(?:s|ing)?|typ(?:e|es|ing)|enter(?:s|ing)?)\s+(?:on\s+)?(?:the\s+)?/gi)];
  const plain3 = verbs.length === 1 ? prose.slice(verbs[0].index + verbs[0][0].length).split(/[,.;:!?]|\s+(?:then|and|shows?|hides?|displays?|filters?|reveals?|opens?|from|restores?|makes?|removes?|results?|should|must|will|takes?|navigates?|redirects?)\b/i)[0].trim() : "";
  const control = controls[0]?.[1] || input?.[2] || plain3 || !from && impliedControl(t);
  const value = fill?.[2] ?? input?.[1];
  return { control, value, from, ambiguous: controls.length > 1 || verbs.length > 1 || Boolean(verbs.length && !control), field: Boolean(input || fill || /\bfill(?:ing|s)?\s+"/i.test(t)) };
}
function coverageInteraction(text, checks) {
  const target = interactionFor(text);
  const sentence = normQuotes(text);
  if (target.control || target.ambiguous) return target;
  const prose = sentence.replace(/"[^"]*"/g, '""');
  if (!/\b(?:clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|opening|closing|submitting|saving|applying|sending)\b/i.test(prose)) return target;
  const action = relatedClick(sentence, checks.map((c) => c.parsed));
  if (!action) return { ...target, ambiguous: true };
  const outcome = action.after.replace(/^all\s+(?=\d+\s+\w+$)/i, "");
  return { ...target, control: action.control, from: action.before, outcome };
}
function compatibleInteraction(p, target) {
  if (target.ambiguous) return false;
  if (!target.control) return true;
  if (target.outcome && (p.kind !== "CLICK_THEN_SEE" || normKey(p.from) !== normKey(target.from) || normKey(p.see) !== normKey(target.outcome))) return false;
  if (normKey(target.field ? p.fill : p.click) !== normKey(target.control)) return false;
  return !target.value || normKey(p.value) === normKey(target.value);
}
function checkMatchesRequirement(parsed, rawCheck, reqText) {
  const reqPlain = unquotedNorm(reqText);
  const rawPlain = unquotedNorm(rawCheck);
  if (reqPlain === rawPlain) return true;
  const isAction = hasBehavior(reqText) || ACTION_REQ.test(normQuotes(reqText).replace(/"[^"]*"/g, ""));
  const prose = normQuotes(reqText).replace(/"[^"]*"/g, '""');
  const isHide = HIDE_REQ.test(prose) || NEGATED_VISIBILITY.test(prose);
  const isClear = CLEAR_REQ.test(reqPlain);
  if (parsed.kind === "SEE") {
    if (isAction || isHide) return false;
    return mentions(reqPlain, parsed.see);
  }
  if (parsed.kind === "NOT_SEE") {
    return isHide && mentions(reqPlain, parsed.see);
  }
  if (parsed.kind === "CLICK_THEN_SEE") {
    const hasControl = mentions(reqPlain, parsed.click);
    const hasSee = mentions(reqPlain, parsed.see);
    if (isClear && !hasControl) return false;
    if (hasControl && hasSee) return true;
    if (hasControl && isAction) return true;
    if (isAction && !isClear && hasSee) return true;
    return false;
  }
  if (parsed.kind === "CLICK_THEN_NO_LONGER_SEE" || parsed.kind === "FILL_THEN_NO_LONGER_SEE") {
    const control = parsed.click ?? parsed.fill ?? "";
    const hasControl = mentions(reqPlain, control);
    const hasSee = mentions(reqPlain, parsed.see);
    if (isHide && (hasSee || hasControl)) return true;
    if (hasControl && hasSee) return true;
    return false;
  }
  if (parsed.kind === "CLICK_THEN_STILL_SEE" || parsed.kind === "FILL_THEN_STILL_SEE") {
    const control = parsed.click ?? parsed.fill ?? "";
    const hasControl = mentions(reqPlain, control);
    const hasSee = mentions(reqPlain, parsed.see);
    if (hasSee && (hasControl || isAction || !isHide)) return true;
    return false;
  }
  if (parsed.kind === "FILL_THEN_SEE") {
    const hasField = mentions(reqPlain, parsed.fill);
    const hasVal = Boolean(parsed.value) && mentions(reqPlain, parsed.value);
    const hasSee = mentions(reqPlain, parsed.see);
    if (isAction && (hasField || hasVal || hasSee)) return true;
    if (hasField && hasSee) return true;
    return false;
  }
  if (parsed.kind === "NO_CONSOLE_ERRORS") return CONSOLE_ERR_REQ.test(reqPlain);
  if (parsed.kind === "NO_FAILED_REQUESTS") return FAILED_REQ_REQ.test(reqPlain);
  if (parsed.kind === "URL_CONTAINS") return Boolean(parsed.path) && reqPlain.includes(unquotedNorm(parsed.path));
  if (parsed.kind === "CLICK_THEN_URL") {
    const hasPath = Boolean(parsed.path) && reqPlain.includes(unquotedNorm(parsed.path));
    const hasControl = mentions(reqPlain, parsed.click);
    return hasPath || hasControl && isAction;
  }
  return false;
}
function isInitialRequirement(text) {
  const prose = normQuotes(text).replace(/"[^"]*"/g, "");
  return !hasBehavior(text) && !ACTION_REQ.test(prose) && !interactionFor(text).control && !CONSOLE_ERR_REQ.test(prose) && !FAILED_REQ_REQ.test(prose) && !URL_PATH_REQ.test(text);
}
function inState(checks, text) {
  if (!isInitialRequirement(text)) return checks;
  const first = checks.findIndex(({ parsed: p }) => p.click || p.fill);
  return first < 0 ? checks : checks.slice(0, first);
}
function statementGap(text, target, obligations, checks, isAction) {
  const statement = normQuotes(text).replace(/[.!]+$/, "");
  const unknown = "Part of this requirement has no supporting check. Split it into separate outcomes and verify each one.";
  if (checks.some((c) => c.parsed.kind !== "FREE_TEXT" && normKey(c.text) === normKey(text))) return "";
  if (!obligations.length) {
    const visible = /^(?:the (?:page|screen|panel|dialog) )?(?:shows?|displays?|reads?|says?) ([^"]+)$/i.exec(statement);
    if (!isAction && visible && !/\b(?:and|or|when|if|unless|while|until|after|before|only)\b/i.test(visible[1]) && checks.some(({ parsed: p }) => p.kind === "SEE" && normKey(p.see) === normKey(visible[1]))) return "";
    if (checks.some(({ parsed: p }) => p.kind === "NO_FAILED_REQUESTS" && FAILED_REQ_REQ.exec(statement)?.[0] === statement || p.kind === "NO_CONSOLE_ERRORS" && CONSOLE_ERR_REQ.exec(statement)?.[0] === statement || p.kind === "URL_CONTAINS" && URL_PATH_REQ.exec(statement)?.[0] === statement)) return "";
    return unknown;
  }
  if (isAction) {
    if (!target.control) return unknown;
    const starts = new Set(checks.map((c) => normKey(c.parsed.from)));
    if (![...starts].some((start) => obligations.every((ob) => checks.some((c) => normKey(c.parsed.from) === start && checkCoversObligation(c.parsed, c.text, ob, true)))))
      return "Verify all outcomes from the same starting state and action.";
  }
  if (/[§¤]/.test(statement)) return unknown;
  const values = [...new Set([...obligations.map((o) => o.label), target.control, target.value, target.from].filter(Boolean).map(normKey))];
  const names = values.sort((a, b) => b.length - a.length).map((v) => v.replace(/[.*+?^$()|[\]\\]/g, "\\$&"));
  if (!names.length) return unknown;
  const token = new RegExp('"([^"]*)"|(?<![a-z0-9])(?:' + names.join("|") + ")(?![a-z0-9])", "gi");
  const outcomes = new Set(obligations.filter((o) => o.kind !== "from").map((o) => normKey(o.label)));
  let body = statement.replace(token, (raw, quoted) => {
    const key = normKey(quoted ?? raw);
    return outcomes.has(key) ? "\xA7" : values.includes(key) ? "\xA4" : raw;
  }).toLowerCase();
  if (!isAction && obligations.length === 1 && obligations[0].kind === "see" && checks.some(({ parsed: p }) => p.kind === "SEE" && normKey(p.see) === normKey(obligations[0].label)) && (DISPLAY_SUBJECT.test(body) || PAGE_VISIBILITY.test(body) || DISPLAY_VALUE.test(body))) return "";
  if (isAction) {
    body = body.replace(/^on (?:the )?[\w -]{0,50}\b(?:catalogue|catalog|page|screen), /, "").replace(/^(?:starting )?from [§¤],? /, "").replace(/^(?:(?:when|after|once) )?(?:(?:i|the user) )?(?:(?:click(?:ing|s)?|press(?:ing|es)?|tap(?:ping|s)?|select(?:ing|s)?|choos(?:e|es|ing)|toggl(?:e|es|ing)) (?:on )?(?:the )?(?:(?:button|link|tab|option|filter|checkbox|field|control) )?[§¤]|fill(?:ing|s)? [§¤] with [§¤]|(?:typ(?:e|ing)|enter(?:ing)?) [§¤] (?:in|into) [§¤]|[§¤])(?: from [§¤])?,? /, "").replace(/^(?:then |and |to |now )?/, "");
    if (target.outcome) body = body.replace(/^(?:clearing|resetting|opening|closing|submitting|saving|applying|sending) (?:the )?[\w -]{1,40}? (?:also )?(?=restores? |shows? |reveals? |displays? )/, "");
  }
  body = body.replace(/^(?:(?:the|a|an) [\w-]+ (?:(?:page|screen|preview|panel|dialog|form|list|menu) )?|i |users? |you )?(?:(?:should|must|can|will) )?/, "");
  const verb = /^(?:not (?:show|display|reveal)|shows?|sees?|reads?|says?|states?|reports?|indicates?|lists?|displays?|reveals?|restores?|includes?|contains?|hides?|removes?|no longer see|still see|filters? to|narrows? the list to) (?:that )?(?:the words |the text |a message |all )?/;
  if (!verb.test(body) && !/^§ (?:is |appears)/.test(body)) return unknown;
  while (body) {
    body = body.replace(verb, "");
    if (!body.startsWith("\xA7")) return unknown;
    body = body.slice(1).replace(/^ (?:again|is visible|appears|is shown|is displayed)\b/, "");
    if (!body) return "";
    const join = /^(?:, (?:and |with )?| (?:and|including|with) )/.exec(body);
    if (!join || join[0].length === body.length) return unknown;
    body = body.slice(join[0].length);
  }
  return unknown;
}
function evaluateRequirement(text, savedChecks = [], { recordedNotCovered = false } = {}) {
  const checks = (Array.isArray(savedChecks) ? savedChecks : []).map((c, i) => ({ num: i + 1, text: String(c ?? "").trim(), parsed: parseCheck(c) })).filter((c) => c.text);
  if (needsPerson(text)) return { text, status: "needs_person", reason: manualReason(text), matchedChecks: [], missingObligations: [], recordedNotCovered, reviewMatches: [] };
  const reqIsAction = hasBehavior(text) || ACTION_REQ.test(normQuotes(text).replace(/"[^"]*"/g, ""));
  const target = coverageInteraction(text, checks);
  if (unsupportedProhibition(text)) target.ambiguous = true;
  const related = inState(checks, text).filter((c) => compatibleInteraction(c.parsed, target) && (target.outcome || checkMatchesRequirement(c.parsed, c.text, text)));
  const sameStart = related.filter((c) => !target.from || normKey(c.parsed.from) === normKey(target.from));
  const matchedObjs = sameStart.length ? sameStart : related;
  const obligations = extractObligations(text).filter((o) => !(target.field && o.kind === "see" && [target.control, target.value].some((v) => v && normKey(v) === normKey(o.label))));
  if (target.control && !obligations.some((o) => o.kind !== "from")) {
    const outcome = target.outcome ?? /\b(?:shows?|displays?|reveals?)\s+([^".,;!?]+)[.!?]?$/i.exec(text)?.[1]?.trim();
    if (outcome) obligations.push({ kind: "see", label: outcome });
  }
  const verifying = matchedObjs.filter((c) => obligations.some((ob) => ob.kind !== "from" && checkCoversObligation(c.parsed, c.text, ob, reqIsAction)));
  const matchedChecks = (verifying.length ? verifying : matchedObjs).map(({ num, text: check }) => ({ num, check }));
  const missingObligations = !matchedChecks.length ? [] : obligations.filter((ob) => !matchedObjs.some((c) => checkCoversObligation(c.parsed, c.text, ob, reqIsAction))).map((ob) => ob.kind === "hide" ? `hides ${ob.label}` : ob.label);
  if (target.control && !obligations.some((o) => o.kind !== "from") && !matchedObjs.some(
    (c) => normKey(c.text) === normKey(text) || c.parsed.path && URL_PATH_REQ.exec(text)?.[1] === c.parsed.path
  )) matchedChecks.length = 0;
  const status = !matchedChecks.length ? "unchecked" : missingObligations.length > 0 ? "partial" : "matched";
  if (status === "matched") {
    const reason = statementGap(text, target, obligations, matchedObjs, reqIsAction);
    if (reason) return { text, status: "needs_person", reason, matchedChecks: [], missingObligations: [], recordedNotCovered, reviewMatches: [] };
  }
  if (recordedNotCovered) return { text, status: "unchecked", matchedChecks: [], missingObligations: [], recordedNotCovered: true, reviewMatches: status === "matched" ? matchedChecks : [] };
  return { text, status, matchedChecks, missingObligations, recordedNotCovered: false, reviewMatches: [] };
}
function mapRequirementsToChecks(description, savedChecks = [], recordedNotCovered = []) {
  const { requirements, cut } = splitTicketRequirements(description);
  const omitted = Array.isArray(recordedNotCovered) ? recordedNotCovered.map((t) => String(t ?? "").trim()).filter((t) => t && !isFixtureNote(t)) : [];
  const omittedKeys = new Set(omitted.map(normKey));
  const reqList = [...requirements];
  const seen = new Set(reqList.map(normKey));
  for (const o of omitted) {
    const k = normKey(o);
    if (!seen.has(k)) {
      seen.add(k);
      reqList.push(o);
    }
  }
  const items = reqList.map((text) => evaluateRequirement(text, savedChecks, { recordedNotCovered: omittedKeys.has(normKey(text)) }));
  if (cut) items.push({ text: "Additional ticket requirements exceed the mapping limit. Review the remaining criteria manually.", status: "needs_person", matchedChecks: [], missingObligations: [], recordedNotCovered: false, reviewMatches: [] });
  const matchedCount = items.filter((i) => i.status === "matched").length;
  const partialCount = items.filter((i) => i.status === "partial").length;
  const uncheckedCount = items.filter((i) => i.status === "unchecked").length;
  const needsPersonCount = items.filter((i) => i.status === "needs_person").length;
  return { items, matchedCount, mappedCount: matchedCount, partialCount, uncheckedCount, needsPersonCount, total: items.length, cut };
}
var MAX_RAW, HEADING_MARK, AC_TITLE, OTHER_TITLE, INLINE_AC, NOT_CRITERION, ABBREV, URL_TAIL, LIST_MARK, titleOf, wordCount, normQuotes, normKey, WIKI_ITEM, PLACEHOLDER, UI_TITLE, ACTION_REQ, NEGATED_VISIBILITY, HIDE_REQ, CLEAR_REQ, CONSOLE_ERR_REQ, FAILED_REQ_REQ, URL_PATH_REQ, CONTROL_BEFORE_QUOTE, GENERIC_ITEM, DISPLAY_SUBJECT, PAGE_VISIBILITY, DISPLAY_VALUE;
var init_requirement_coverage = __esm({
  "forge/src/review/requirement-coverage.mjs"() {
    init_behavior_intent();
    init_requirement_notes();
    init_check_shapes();
    init_manual_review();
    init_presentation();
    MAX_RAW = 2e3;
    HEADING_MARK = /^(?:#{1,6}\s+|h[1-6]\.\s+)/i;
    AC_TITLE = /^(?:acceptance\s+criteria|acceptance\s+tests?|a\.?c\.?|criteria|done\s+when|definition\s+of\s+done)$/i;
    OTHER_TITLE = /^(?:notes?|technical\s+notes?|implementation(?:\s+notes)?|out\s+of\s+scope|background|context|description|design|dependencies|links?|resources|test(?:ing)?\s+notes|scope|summary|user\s+story|story|details|(?:open\s+)?questions|preview|problem|goal|why|steps\s+to\s+reproduce)$/i;
    INLINE_AC = /^(?:acceptance\s+(?:criteria|tests?)|a\.?c\.?|criteria|done\s+when|definition\s+of\s+done)\s*:\s*(\S.*)$/i;
    NOT_CRITERION = /^preview\b.*https?:\/\/|^<?https?:\/\/\S+>?$|\?\s*$|^as\s+an?\s.+\bi\s+(?:want|need|can)\b/i;
    ABBREV = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|st|no|fig|approx|v\d+|[a-z])$/i;
    URL_TAIL = /https?:\/\/\S+$/i;
    LIST_MARK = /^(?:[-*+•–—]\s+|\d+[.)](?!\d)\s*|\([a-z0-9]+\)\s+|[☐☑✓]\s*|\[[ xX]\]\s*)/i;
    titleOf = (line) => line.replace(HEADING_MARK, "").replace(/\*+|_{2,}/g, "").trim();
    wordCount = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;
    normQuotes = (s) => String(s ?? "").replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
    normKey = (s) => normQuotes(s).toLowerCase();
    WIKI_ITEM = /^# (?:.*["“”]|.*[.!?]$|(?:no|not|never|without|only|must|do not|avoid|prevent|show|see|hide|click)\b)/i;
    PLACEHOLDER = /^(?:nothing (?:here|yet)|no (?:description|criteria|requirements)(?: yet)?|tbd|n\/a)[.!]?$/i;
    UI_TITLE = /^(?:heading|catalog(?:ue)?|cart|checkout|search|login|profile|(?:empty|loading|error|initial) state)$/i;
    ACTION_REQ = /\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|tap(?:s|ped|ping)?|select(?:s|ed|ing)?|choos(?:e|es|ing)|chose|toggl(?:e|es|ed|ing)|filter(?:s|ed|ing)?|clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|uncheck(?:s|ed|ing)?|undo|remov(?:e|es|ed|ing)|delet(?:e|es|ed|ing)|add(?:s|ed|ing)?|submit(?:s|ted|ting)?|typ(?:e|es|ed|ing)|enter(?:s|ed|ing)?|fill(?:s|ed|ing)?|search(?:es|ed|ing)?|open(?:s|ed|ing)?|clos(?:e|es|ed|ing)|switch(?:es|ed|ing)?|apply|applies|applied|applying)\b/i;
    NEGATED_VISIBILITY = /\b(?:not|cannot|can't|doesn't|don't|shouldn't|mustn't|won't)\s+(?:show|display|reveal|appear|be\s+(?:shown|visible|displayed|revealed))\b/i;
    HIDE_REQ = /\b(?:hid(?:e|es|den|ing)|remov(?:e|es|ed|ing)|disappear(?:s|ed|ing)?|no\s+longer|gone|absent|not\s+shown|not\s+visible|exclud(?:e|es|ed|ing)|omit(?:s|ted|ting)?|without)\b/i;
    CLEAR_REQ = /\b(?:clear(?:s|ed|ing)?|reset(?:s|ting)?|restor(?:e|es|ed|ing)|uncheck(?:s|ed|ing)?|undo|all\s+products|full\s+(?:catalogue|catalog|list)|back\s+to\s+(?:all|\d+))\b/i;
    CONSOLE_ERR_REQ = /\b(?:no|zero|0)\s+(?:browser\s+)?(?:console|javascript|js|page|runtime)(?:\s+or\s+(?:javascript|js|page))?\s+errors?\b/i;
    FAILED_REQ_REQ = /\b(?:no|zero|0)\s+(?:failed|failing|broken|4xx|5xx|4xx\/5xx)\s+(?:http\s+|network\s+|api\s+)?(?:requests?|responses?|calls?)\b/i;
    URL_PATH_REQ = /(?:url\s+(?:contains|includes|matches|changes\s+to|is)|navigates?\s+to|opens?|redirects?\s+to|lands?\s+on)\s+["`']?(\/[A-Za-z0-9._~/?=&%-]+)["`']?/i;
    CONTROL_BEFORE_QUOTE = /\b(?:click(?:s|ed|ing)?|press(?:es|ed|ing)?|tap(?:s|ped|ping)?|select(?:s|ed|ing)?|choos(?:e|es|ing)|chose|toggl(?:e|es|ed|ing)|fill(?:s|ed|ing)?)\s+(?:on\s+)?(?:the\s+)?(?:(?:button|link|tab|option|filter|checkbox|toggle|field|input|control)\s+)?$/i;
    GENERIC_ITEM = /^(?:the|a|an|all|some|any|each|every|other|initial|current|matching|available|visible|remaining|filtered|new|old|all\s+three|all\s+\d+|a\s+count|count|list|catalogue|catalog|page|screen|products?|items?|results?|button|link|filter|text|message|details?)$/i;
    DISPLAY_SUBJECT = /^(?:the|a|an) (?:pay slip|(?:account|status|notification|alert|warning|error|success|payment|trial) banner|(?:total|subtotal|tax|price|amount|balance|summary) line|(?:order|payment|account|booking|invoice|checkout) (?:summary|receipt|header)) (?:shows|displays|reads|says|lists|contains) §$/;
    PAGE_VISIBILITY = /^§ (?:is (?:visible|displayed|shown)|appears) on the (?:page|screen)$/;
    DISPLAY_VALUE = /^the (?:destination|origin|status|total|subtotal|amount|currency|price|balance|date|quantity|name|category) is (?:shown|displayed|listed) as §$/;
  }
});

// runner/workflow.mjs
var import_node_crypto2, fingerprint;
var init_workflow = __esm({
  "runner/workflow.mjs"() {
    import_node_crypto2 = require("node:crypto");
    fingerprint = (value) => (0, import_node_crypto2.createHash)("sha256").update(JSON.stringify(value)).digest("hex");
  }
});

// runner/integration/core.mjs
function makeMission(issue, draft2) {
  if (!Array.isArray(draft2.criteria) || !draft2.criteria.length || draft2.criteria.length > 12 || draft2.criteria.some((c) => typeof c !== "string" || !c.trim() || c.length > 2e3)) throw Error("Provide 1\u201312 concrete criteria");
  for (const key of ["assumptions", "questions"]) if (draft2[key] !== void 0 && (!Array.isArray(draft2[key]) || draft2[key].length > 12 || draft2[key].some((c) => typeof c !== "string" || c.length > 2e3))) throw Error("Invalid " + key);
  const mission = { protocolVersion: "approval-separated-v2", issueKey: issue.key, sourceHash: issueFingerprint(issue), title: issue.title, criteria: draft2.criteria.map((c) => c.trim()), assumptions: draft2.assumptions ?? [], questions: draft2.questions ?? [] };
  return { ...mission, version: fingerprint(mission) };
}
var issueFingerprint;
var init_core = __esm({
  "runner/integration/core.mjs"() {
    init_workflow();
    issueFingerprint = (i) => fingerprint({ key: i.key, title: i.title, description: i.description });
  }
});

// forge/src/review/preview-plan.mjs
function previewCriterionKind(criterion) {
  const text = String(criterion ?? "").trim();
  if (/^HTTP 200[.!]?$/i.test(text)) return "HTTP_STATUS";
  if (/^Title contains ["“][^"“”]+["”][.!]?$/i.test(text)) return "DOCUMENT_TITLE";
  return "BROWSER_REQUIRED";
}
var init_preview_plan = __esm({
  "forge/src/review/preview-plan.mjs"() {
  }
});

// forge/src/review/ticket-draft.mjs
function quotesOf(text) {
  if ((text.match(/"/g) ?? []).length % 2) return null;
  const out = [];
  for (const m of text.matchAll(/"([^"]*)"/g)) {
    const inner = m[1];
    if (!inner || inner !== inner.trim() || inner.length > MAX_QUOTED) return null;
    out.push({ text: inner, start: m.index, end: m.index + m[0].length });
  }
  return out;
}
function negated(masked, quotes, i) {
  const q = quotes[i];
  const before = masked.slice(0, q.start).replace(NEGATED_VERB, (m) => "not".padEnd(m.length, " "));
  if (lastIndex(NEGATIVE, before) > lastIndex(POSITIVE, before)) return true;
  const stop = quotes[i + 1]?.start ?? masked.length;
  return NEGATED_AFTER.test(masked.slice(q.end, stop));
}
function readLine(raw, seen) {
  const keep = () => [{ check: raw.slice(0, MAX_RAW2), prose: true }];
  const exact = (check) => ({ check, prose: false });
  const text = cleanText(raw);
  if (text && ["FILL_THEN_SEE", "URL_CONTAINS", "CLICK_THEN_URL", "NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"].includes(parseCheck(text).kind)) return [exact(normaliseCheck(text).text)];
  if (text && (previewCriterionKind(text) !== "BROWSER_REQUIRED" || OTHER_FORM.test(text))) return [exact(text)];
  if (text && NO_CONSOLE_LINE.test(text)) return [exact("No console errors.")];
  if (text && NO_FAILED_REQ_LINE.test(text)) return [exact("No failed requests.")];
  const urlLine = /^(?:(?:verify|ensure|confirm|check)\s+(?:that\s+)?)?(?:the\s+)?(?:page\s+|browser\s+)?url\s+(?:contains|includes|matches)\s+"([^"\n]+)"\.?$/i.exec(text);
  if (urlLine) return [exact(normaliseCheck({ kind: "URL_CONTAINS", path: urlLine[1] }).text)];
  if (!text.includes('"')) return keep();
  try {
    const known = normaliseCheck(text), shape = parseCheck(known.text);
    if (shape.kind === "SEE") note(seen, shape.see);
    if (shape.kind === "CLICK_THEN_SEE") move(seen, shape.see);
    return [exact(known.text)];
  } catch {
  }
  const quotes = quotesOf(text);
  if (!quotes?.length || /\?\s*$/.test(text)) return keep();
  const masked = text.replace(/"[^"]*"/g, (m) => '"' + "_".repeat(m.length - 2) + '"').replace(STATE_NOT_ACTION, (m) => " ".repeat(m.length));
  const verbs = [...masked.matchAll(ACTION)];
  const prose = () => {
    if (verbs.length) for (const q of quotes) move(seen, q.text);
    return keep();
  };
  if (needsPerson(text) || AVOID.test(masked) || quotes.some((_, i) => negated(masked, quotes, i))) return prose();
  try {
    if (!verbs.length && hasBehavior(text)) return prose();
    if (!verbs.length) return quotes.map((q) => {
      const c = normaliseCheck({ kind: "SEE", text: q.text }).text;
      note(seen, q.text);
      return exact(c);
    });
    if (verbs.length !== 1 || quotes.length !== 2) return prose();
    const [control, after] = quotes, verb = verbs[0];
    if (verb.index > control.start || !CONTROL_GAP.test(masked.slice(verb.index + verb[0].length, control.start)) || !OUTCOME.test(masked.slice(control.end, after.start))) return prose();
    const prior = seen.get(skeleton(after.text));
    const before = prior && !prior.ambiguous && !prior.moved && prior.value && prior.value !== after.text ? prior.value : "";
    if (!before) return prose();
    const check = normaliseCheck({ kind: "CLICK_THEN_SEE", from: before, click: control.text, see: after.text }).text;
    move(seen, after.text);
    return [exact(check)];
  } catch {
    return prose();
  }
}
function note(seen, text) {
  const k = skeleton(text);
  if (!k) return;
  const prior = seen.get(k);
  if (!prior) seen.set(k, { value: text, ambiguous: false, moved: false });
  else if (!prior.value) prior.value = text;
  else if (prior.value !== text) prior.ambiguous = true;
}
function move(seen, text) {
  const k = skeleton(text);
  if (!k) return;
  const prior = seen.get(k);
  if (prior) prior.moved = true;
  else seen.set(k, { value: "", ambiguous: false, moved: true });
}
function draftChecksFromTicket(description) {
  const items = ticketSections(description);
  const seen = /* @__PURE__ */ new Map(), found = [], exactLines = /* @__PURE__ */ new Set();
  for (const [i, { line }] of items.entries()) {
    if (isFixtureNote(line)) continue;
    for (const { check, prose } of readLine(line, seen)) {
      if (!prose) exactLines.add(i);
      if (!check || found.some((f) => f.check === check)) continue;
      found.push({ check, prose, source: line.slice(0, MAX_RAW2) });
    }
  }
  const ordered = [...found.filter((f) => !f.prose), ...found.filter((f) => f.prose)].slice(0, MAX_CHECKS);
  return { criteria: ordered.map((f) => f.check), sources: ordered.map((f) => f.source), ...ticketCriteriaOf(items, exactLines) };
}
function ticketCriteriaOf(items, exactLines) {
  const out = [];
  for (const [i, it] of items.entries()) {
    if (it.label || isFixtureNote(it.line)) continue;
    const text = it.line.slice(0, MAX_RAW2);
    if (exactLines.has(i) || NOT_CRITERION.test(text) || out.includes(text)) continue;
    out.push(text);
  }
  return { ticketCriteria: out.slice(0, MAX_CHECKS), ticketCriteriaCut: out.length > MAX_CHECKS };
}
var MAX_QUOTED, MAX_RAW2, ACTION, CONTROL_GAP, OUTCOME, POSITIVE, NEGATIVE, NEGATED_VERB, AUX, NEGATED_AFTER, STATE_NOT_ACTION, OTHER_FORM, NO_CONSOLE_LINE, NO_FAILED_REQ_LINE, lastIndex, skeleton, AVOID;
var init_ticket_draft = __esm({
  "forge/src/review/ticket-draft.mjs"() {
    init_check_shapes();
    init_requirement_coverage();
    init_requirement_notes();
    init_presentation();
    init_behavior_intent();
    init_preview_plan();
    MAX_QUOTED = 200;
    MAX_RAW2 = 2e3;
    ACTION = /\b(?:click(?:s|ed|ing)?|select(?:s|ed|ing)?|press(?:es|ed|ing)?|choos(?:e|es|ing)|chose|tap(?:s|ped|ping)?)\b/gi;
    CONTROL_GAP = /^\s*(?:on\s+)?(?:the\s+)?(?:(?:button|link|tab|option|filter|checkbox|toggle|menu\s+item|item|icon|control)\s+)?$/i;
    OUTCOME = /\b(?:shows?|displays?|sees?|appears?|reads?|says?|lists?|reveals?|becomes?|(?:changes?|updates?|switches|goes)\s+(?:[\w-]+\s+){0,3}?to)\b/i;
    POSITIVE = /\b(?:shows?|shown|displays?|displayed|sees?|seen|appears?|reads?|says?|lists?|listed|reveals?|contains?|includes?|has|have|restores?|keeps?|visible)\b/gi;
    NEGATIVE = /\b(?:not|never|no\s+longer|cannot|without|unless|no|hid(?:e|es|den|ing)|disappear\w*|remov\w*|gone|missing|absent|instead\s+of|rather\s+than)\b|n['\u2019]t\b/gi;
    NEGATED_VERB = /(?:\b(?:not|never|no\s+longer|cannot)|n['\u2019]t)\s+(?:[\w-]+\s+){0,2}?(?:shows?|shown|displays?|displayed|sees?|seen|appears?|reads?|says?|lists?|listed|reveals?|contains?|includes?|has|have|be\s+visible|visible)\b/gi;
    AUX = "(?:is|are|was|were|should|must|will|would|does|do|did|has|have|can|could)";
    NEGATED_AFTER = new RegExp(`^\\s*(?:(?:button|link|text|message|label|badge|banner|item|option|row|card)\\s+)?(?:${AUX}n['\u2019]t\\b|(?:${AUX}\\s+)?(?:(?:also|then|now)\\s+)?(?:not\\b|no\\s+longer\\b|never\\b|hidden\\b|gone\\b|removed\\b|missing\\b|absent\\b|disappears?\\b))`, "i");
    STATE_NOT_ACTION = /\b(?:is|are|was|be|been|stays?|remains?|already)\s+(?:selected|pressed|chosen|clicked|tapped)\b/gi;
    OTHER_FORM = /^(?:HTTP 200[.!]?|Has button "[^"]+"[.!]?)$/i;
    NO_CONSOLE_LINE = /^(?:(?:verify|ensure|confirm|check)\s+(?:that\s+)?)?(?:there\s+are\s+)?(?:no|zero|0)\s+(?:browser\s+)?(?:console|javascript|js)(?:\s+or\s+(?:javascript|js|page))?\s+errors?\.?$/i;
    NO_FAILED_REQ_LINE = /^(?:(?:verify|ensure|confirm|check)\s+(?:that\s+)?)?(?:there\s+are\s+)?(?:no|zero|0)\s+(?:failed|failing|4xx|5xx|4xx\/5xx)\s+(?:http\s+|network\s+|api\s+)?(?:requests?|responses?|calls?)\.?$/i;
    lastIndex = (re, text) => {
      let at = -1;
      for (const m of text.matchAll(re)) at = m.index;
      return at;
    };
    skeleton = (text) => /\d/.test(text) ? text.replace(/\d+/g, "#") : "";
    AVOID = new RegExp([
      String.raw`\b(?:not|never|cannot|no\s+longer|no\s+more|without|hidden|hide|removed?|gone|disappear\w*|dropped|stop(?:s|ped|ping)?|instead\s+of)\b`,
      String.raw`n['\u2019]t\b`,
      String.raw`\b(?:fix\w*|bugs?|replac\w*|renam\w*|chang\w*|previously|used\s+to|broken|wrongly|incorrectly)\b`,
      String.raw`\bfrom\b.*\bto\b`,
      String.raw`\b(?:error|issue|problem)s?\s+(?:where|when|that|in\s+which)\b`
    ].join("|"), "i");
  }
});

// forge/src/review/service.mjs
function panelRequest(context2, payload = {}) {
  const id = context2.extension?.issue?.id;
  if (!context2.accountId || !/^\d+$/.test(String(id ?? ""))) throw Error("Open ReadyCheck on a Jira issue while signed in.");
  return { id: String(id), actor: context2.accountId, input: { ...payload, origin: "JIRA_PANEL" } };
}
function suggest(issue) {
  const source = issue.description.trim();
  const { criteria, sources, ticketCriteria, ticketCriteriaCut } = draftChecksFromTicket(source);
  return { criteria, sources, ticketCriteria, ticketCriteriaCut, assumptions: [], questions: source ? [] : ["What should a person be able to do, and what should they see?"], sourceHash: issueFingerprint(issue), method: "Checks were drafted from the quoted text in the ticket, without AI. Lines with no quoted text are kept as written." };
}
function cleanNotCovered(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const v of list) {
    const t = typeof v === "string" ? v.trim().slice(0, 2e3) : "";
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, 12);
}
function statusOf(event, issue) {
  if (!event) return "EMPTY";
  if (event.mission.sourceHash !== issueFingerprint(issue)) return "STALE";
  return event.type === "APPROVED" ? "APPROVED" : event.mission.questions.length ? "NEEDS_CLARIFICATION" : "DRAFT";
}
function createReviewService({ store: store4, readIssue, canEdit, executionMode = () => "REVIEW_ONLY", runTarget = async () => null, approvalExpiry = async () => APPROVAL_HOURS, clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  const key = (id, n) => `review-v1:${id}:${n}`;
  async function history(id) {
    const events = [];
    for (let n = 1; n <= LIMIT; n++) {
      const e = await store4.get(key(id, n));
      if (!e) break;
      events.push(e);
    }
    return events;
  }
  async function load(id) {
    await assertPrivacyActive(store4);
    let issue, events, savedSuggestion, editable;
    if (/^\d+$/.test(String(id ?? ""))) {
      const sid = String(id);
      [issue, events, savedSuggestion, editable] = await Promise.all([readIssue(id), history(sid), store4.get(suggestionKey(sid)), canEdit(sid)]);
      if (String(issue.id) !== sid) [events, savedSuggestion, editable] = await Promise.all([history(issue.id), store4.get(suggestionKey(issue.id)), canEdit(issue.id)]);
    } else {
      issue = await readIssue(id);
      [events, savedSuggestion, editable] = await Promise.all([history(issue.id), store4.get(suggestionKey(issue.id)), canEdit(issue.id)]);
    }
    const current = events.at(-1), sourceHash = issueFingerprint(issue);
    return { issue, sourceHash, agentSuggestion: formatSuggestion(savedSuggestion, sourceHash), revision: events.length, checksVersion: checksVersionOf(events), checksVersions: checksVersions(events), status: statusOf(current, issue) === "APPROVED" && current.executionMode !== executionMode() ? "MODE_CHANGED" : statusOf(current, issue), current: current ?? null, history: events, canEdit: editable, execution: "DISABLED" };
  }
  async function loadSummary(issue) {
    await assertPrivacyActive(store4);
    const [events, saved] = await Promise.all([history(issue.id), Promise.resolve().then(() => store4.get(suggestionKey(issue.id))).catch(() => null)]);
    const current = events.at(-1), sourceHash = issueFingerprint(issue);
    const proposal = formatSuggestion(saved, sourceHash);
    const pendingCount = proposal && !proposal.stale ? new Set(proposal.checks.map(suggestionSentence).filter((text) => text && !current?.mission?.criteria?.includes(text))).size : 0;
    return { issue, sourceHash, pendingCount, revision: events.length, checksVersion: checksVersionOf(events), checksVersions: checksVersions(events), status: statusOf(current, issue) === "APPROVED" && current.executionMode !== executionMode() ? "MODE_CHANGED" : statusOf(current, issue), current: current ?? null, history: events, execution: "DISABLED" };
  }
  function formatSuggestion(saved, sourceHash) {
    if (!saved || !Array.isArray(saved.checks)) return null;
    const out = { checks: saved.checks.filter((c) => typeof c?.kind === "string" && typeof c?.text === "string").map((c) => ({ kind: c.kind, text: c.text, ...typeof c.source === "string" && c.source.trim() ? { source: c.source.trim().slice(0, 300) } : {} })), agent: typeof saved.agent === "string" ? saved.agent : null, at: saved.at ?? null, stale: saved.sourceHash !== sourceHash };
    if (saved.checksFrom === "AI_DRAFT") out.checksFrom = "AI_DRAFT";
    const questions = Array.isArray(saved.openQuestions) ? saved.openQuestions.filter((t) => typeof t === "string" && t.trim()).map((t) => t.trim().slice(0, 300)).slice(0, 8) : [];
    if (questions.length) out.openQuestions = questions;
    return out;
  }
  async function fromAiDraft(state, criteria) {
    const saved = await store4.get(suggestionKey(state.issue.id));
    const drafted = saved?.checksFrom === "AI_DRAFT" && saved.sourceHash === state.sourceHash && Array.isArray(saved.checks) ? saved.checks.map((c) => c?.text) : [];
    const earlier = state.current?.checksFrom === "AI_DRAFT" ? state.current.mission?.criteria ?? [] : [];
    return criteria.some((c) => drafted.includes(c) || earlier.includes(c));
  }
  async function suggestChecks2(id, input = {}, actor) {
    const checks = parseSuggestedChecks(input.checks), agent = cleanAgentName(input.agent);
    const state = await load(id);
    if (input.issueKey !== void 0 && state.issue.key !== input.issueKey) throw Error("Use the current Jira key for this ticket. Its key changed, so nothing was saved.");
    if (state.canEdit !== true) throw Error("You need Edit Issues permission on this ticket to suggest checks. Nothing was saved.");
    const record = { checks, agent, ...typeof actor === "string" && /^[A-Za-z0-9:-]{1,128}$/.test(actor) ? { actor } : {}, at: clock(), sourceHash: state.sourceHash };
    await assertPrivacyActive(store4);
    await store4.set(suggestionKey(state.issue.id), record);
    return { issueKey: state.issue.key, accepted: checks.length };
  }
  async function dismissSuggestion(id, actor, input = {}) {
    if (!actor) throw Error("Sign in to Jira before dismissing a suggestion.");
    const state = await load(id);
    if (state.canEdit !== true) throw Error("You need Edit Issues permission to dismiss suggested checks.");
    await assertPrivacyActive(store4);
    const saved = await store4.get(suggestionKey(state.issue.id));
    if (!saved || typeof input?.at !== "string" || saved.at !== input.at) return { dismissed: false };
    await store4.delete(suggestionKey(state.issue.id));
    return { dismissed: true };
  }
  async function mutate(id, input, actor, type) {
    if (!actor) throw Error("Sign in to Jira before changing a review.");
    const state = await load(id);
    if (!state.canEdit) throw Error("You need Edit Issues permission to save or approve these checks.");
    if (!Number.isInteger(input.revision) || input.revision !== state.revision) throw Error("Another reviewer changed these checks. Refresh before saving or approving. Your edits have not been saved.");
    if (state.revision >= LIMIT) throw Error("ReadyCheck keeps 50 history entries per ticket. Existing history is preserved.");
    if (input.sourceHash !== state.sourceHash) throw Error("The Jira ticket changed. Refresh and review its current requirements.");
    let mission;
    if (type === "APPROVED") {
      if (!state.current || state.status === "STALE" || state.current.mission.version !== input.version) throw Error("Save and review the current checks before approving.");
      let target = null, expiryHours = APPROVAL_HOURS;
      if (state.status === "APPROVED") {
        try {
          target = await runTarget(state.issue);
        } catch {
        }
        try {
          expiryHours = await approvalExpiry(state.issue);
        } catch {
        }
      }
      if (state.status === "APPROVED" && !approvalLapsed({ at: state.current.at, target, now: Date.parse(clock()), expiryHours })) throw Error("This version is already approved.");
      if (state.current.mission.questions.length) throw Error("Resolve the open questions, then save before approving.");
      if (input.confirm !== true) throw Error("Explicit confirmation is required.");
      mission = state.current.mission;
    } else mission = makeMission(state.issue, input.draft);
    const fromExamples = type === "APPROVED" ? state.current.checksFrom === "EXAMPLES" : input.examples === true && onlyExampleChecks(mission.criteria);
    const notCovered = type === "APPROVED" ? cleanNotCovered(state.current.notCovered) : cleanNotCovered(input.notCovered);
    const coverageReviewed = !fromExamples && !notCovered.length && (type === "APPROVED" ? input.coverageReviewed === true || input.coverageReviewed === void 0 && state.current.coverageReviewed === true : input.coverageReviewed === true) && mapRequirementsToChecks(state.issue.description, mission.criteria).items.every((item) => item.status === "matched");
    const fromAi = !fromExamples && (type === "APPROVED" ? state.current.checksFrom === "AI_DRAFT" : input.checksFrom === "AI_DRAFT" && await fromAiDraft(state, mission.criteria));
    const latest = await readIssue(state.issue.id);
    if (issueFingerprint(latest) !== state.sourceHash) throw Error("The Jira ticket changed while you were reviewing. Refresh and try again.");
    const event = { revision: state.revision + 1, type, mission, actor, at: clock(), ...type === "APPROVED" ? { executionMode: executionMode() } : {}, subjectAccountIds: Array.isArray(state.issue.subjectAccountIds) ? state.issue.subjectAccountIds : [], source: type === "DRAFT_SAVED" ? input.origin === "ROVO" ? "ROVO" : "JIRA_PANEL" : "JIRA_PANEL", ...fromExamples ? { checksFrom: "EXAMPLES" } : fromAi ? { checksFrom: "AI_DRAFT" } : {}, ...notCovered.length ? { notCovered } : {}, ...coverageReviewed ? { coverageReviewed: true } : {} };
    try {
      await assertPrivacyActive(store4);
      await store4.create(key(state.issue.id, event.revision), event);
    } catch {
      throw Error("The save could not be confirmed or another reviewer saved first. Refresh before retrying; your text remains in the editor.");
    }
    return load(state.issue.id);
  }
  return { load, loadSummary, suggestChecks: suggestChecks2, dismissSuggestion, suggest: async (id) => suggest(await readIssue(id)), save: (id, input, actor) => mutate(id, input, actor, "DRAFT_SAVED"), approve: (id, input, actor) => mutate(id, input, actor, "APPROVED") };
}
var LIMIT, suggestionKey;
var init_service = __esm({
  "forge/src/review/service.mjs"() {
    init_requirement_coverage();
    init_fence();
    init_core();
    init_check_shapes();
    init_ticket_draft();
    init_version();
    init_presentation();
    LIMIT = 50;
    suggestionKey = (id) => `check-suggestion-v1:${id}`;
  }
});

// forge/src/customer/history.mjs
function validSlot(value) {
  return Number.isSafeInteger(value) && value >= 1;
}
function createCustomerHistory(store4) {
  async function tail() {
    if (!await store4.get(customerJobKey(1))) return 0;
    let low = 1, high = 2;
    while (await store4.get(customerJobKey(high))) {
      low = high;
      if (high > Number.MAX_SAFE_INTEGER / 2) throw Error("History sequence exhausted");
      high *= 2;
    }
    while (high - low > 1) {
      const middle = low + Math.floor((high - low) / 2);
      if (await store4.get(customerJobKey(middle))) low = middle;
      else high = middle;
    }
    return low;
  }
  async function range(start, end) {
    const rows = [];
    for (let first = start; first <= end; first += 25) {
      const batch = await Promise.all(Array.from({ length: Math.min(25, end - first + 1) }, (_, i) => store4.get(customerJobKey(first + i))));
      if (batch.some((j, i) => !j || j.slot !== first + i)) throw Error("Customer history incomplete; no new reservation permitted");
      rows.push(...batch);
    }
    return rows;
  }
  return { tail, range, all: async () => range(1, await tail()), async page({ before, limit = 20 } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50 || before !== void 0 && !validSlot(before)) throw Error("Invalid history cursor or page size");
    const last = await tail(), end = before === void 0 ? last : Math.min(last, before - 1), start = Math.max(1, end - limit + 1);
    const items = end ? await range(start, end) : [];
    return { items: items.reverse(), nextCursor: start > 1 ? start : null };
  } };
}
var customerJobKey;
var init_history = __esm({
  "forge/src/customer/history.mjs"() {
    customerJobKey = (n) => "customer-job-v1:" + n;
  }
});

// forge/src/review/test-account.mjs
function maskUser(raw) {
  const s = String(raw ?? ""), at = s.lastIndexOf("@");
  return ((s[0] ?? "") + "\u2022\u2022\u2022" + (at > 0 ? s.slice(at) : "")).slice(0, 80);
}
function base32Bytes(raw) {
  const text = String(raw ?? "").replace(/[\s-]/g, "").replace(/=+$/, "").toUpperCase();
  if (!/^[A-Z2-7]{16,128}$/.test(text)) throw Error("Authenticator setup key must be letters A to Z and digits 2 to 7, at least 16 characters. It is the text behind the QR code.");
  let bits = "";
  for (const c of text) bits += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0");
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
function totp(keyBytes, timeMs, { digits = 6, step = 30 } = {}) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(timeMs / 1e3 / step)));
  const mac = (0, import_node_crypto3.createHmac)("sha1", keyBytes).update(counter).digest(), o = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(o) & 2147483647) % 10 ** digits).padStart(digits, "0");
}
async function readTestAccount(store4, projectKey) {
  const s = await store4.get(testAccountSummaryKey(projectKey));
  return s && typeof s.accountRevision === "string" ? { loginPath: s.loginPath, usernameMasked: s.usernameMasked, hasTotp: s.hasTotp === true, allowSubmissions: s.allowSubmissions === true, accountRevision: s.accountRevision, origin: s.origin } : null;
}
function createTestAccountService({ store: store4, secrets: secrets3, previewUrlFor, canAdminister: canAdminister2 = async () => false, newRevision = () => (0, import_node_crypto3.randomBytes)(12).toString("hex") }) {
  const assertKey = (projectKey) => {
    const k = String(projectKey ?? "").trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(k)) throw Error("Invalid Jira project key.");
    return k;
  };
  async function admin(projectKey, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    await assertPrivacyActive(store4);
    return k;
  }
  return {
    get: (projectKey) => readTestAccount(store4, assertKey(projectKey)),
    async save(projectKey, input = {}, actor) {
      const k = await admin(projectKey, actor), previewUrl = await previewUrlFor(k);
      if (!previewUrl) throw Error("Save a preview site before adding a test account.");
      const loginPath = validateSignInPath(input.loginPath, previewUrl);
      if (!loginPath) throw Error("Enter the sign-in page of the preview, for example /login.");
      const username = printable(String(input.username ?? "").trim(), 1, 120, "Test username");
      const password = printable(input.password, 8, 200, "Test password");
      const totpSecret = normalizeTotpSecret(input.totpSecret);
      const origin = new URL(previewUrl).origin, accountRevision = newRevision();
      const summary = { loginPath, usernameMasked: maskUser(username), hasTotp: Boolean(totpSecret), allowSubmissions: input.allowSubmissions === true, accountRevision, origin };
      await store4.delete(testAccountSummaryKey(k));
      await secrets3.set(testAccountSecretKey(k), { loginPath, username, password, ...totpSecret ? { totpSecret } : {}, revision: accountRevision, origin });
      await store4.set(testAccountSummaryKey(k), summary);
      return summary;
    },
    async remove(projectKey, actor) {
      const k = await admin(projectKey, actor);
      await store4.delete(testAccountSummaryKey(k));
      await secrets3.delete(testAccountSecretKey(k));
      return null;
    }
  };
}
var import_node_crypto3, testAccountSummaryKey, testAccountSecretKey, normalizeTotpSecret, totpSecondsLeft, printable;
var init_test_account = __esm({
  "forge/src/review/test-account.mjs"() {
    import_node_crypto3 = require("node:crypto");
    init_fence();
    init_sign_in_path();
    testAccountSummaryKey = (projectKey) => `project-test-account-v1:${String(projectKey).toUpperCase()}`;
    testAccountSecretKey = (projectKey) => `project-test-secret-v1:${String(projectKey).toUpperCase()}`;
    normalizeTotpSecret = (raw) => {
      const t = String(raw ?? "").replace(/[\s-]/g, "").replace(/=+$/, "").toUpperCase();
      if (!t) return "";
      base32Bytes(t);
      return t;
    };
    totpSecondsLeft = (timeMs, step = 30) => step - Math.floor(timeMs / 1e3) % step;
    printable = (v, min, max, label) => {
      if (typeof v !== "string" || v.length < min || v.length > max || /[\u0000-\u001f\u007f]/.test(v)) throw Error(`${label} must be ${min} to ${max} characters with no line breaks.`);
      return v;
    };
  }
});

// forge/src/own-runner/policy.mjs
function validateOwnTarget(raw) {
  const text = String(raw ?? "").trim();
  if (!text || text.length > 300 || /[\s\u0000-\u001f\u007f\\]/.test(text)) throw Error("Enter the address of your test site, for example https://staging.example.internal/.");
  let u;
  try {
    u = new URL(text);
  } catch {
    throw Error("Enter the address of your test site, for example https://staging.example.internal/.");
  }
  if (!["https:", "http:"].includes(u.protocol) || !u.hostname) throw Error("The site to check must start with https:// or http://.");
  if (u.username || u.password) throw Error("Leave sign-in details out of the address.");
  if (u.hash || text.includes("#")) throw Error("Leave the # part out of the address.");
  if (u.href.length > 300) throw Error("The address is too long.");
  return u.href;
}
function enforceEvidencePolicy(policy2, r, { criteria = 0, allowSubmissions = false } = {}) {
  if (!EVIDENCE_POLICIES.includes(policy2) || !r || typeof r !== "object" || Array.isArray(r)) bad();
  if (Object.keys(r).some((k) => !RESULT_KEYS.includes(k))) bad();
  if (!VERDICTS.includes(r.verdict) || typeof r.integrity !== "boolean") bad();
  const c = r.counts;
  if (!c || typeof c !== "object" || Object.keys(c).some((k) => !["passed", "failed", "total"].includes(k)) || ![c.passed, c.failed, c.total].every((n) => Number.isInteger(n) && n >= 0 && n <= 12) || c.passed + c.failed > c.total || criteria && c.total > criteria) bad();
  if (!Array.isArray(r.evidence) || !r.evidence.length || r.evidence.length > 24 || !Array.isArray(r.steps) || r.steps.length > 16) bad();
  if (r.submissions !== void 0 && (allowSubmissions !== true || !Array.isArray(r.submissions) || r.submissions.length > 3 || r.submissions.some((p) => typeof p !== "string" || !p.startsWith("/") || p.length > 300 || policy2 !== "FULL" && needsMasking(p)))) bad();
  if (policy2 === "VERDICT_ONLY") {
    if (r.evidence.some((e) => typeof e !== "string" || !/^(PASSED|FAILED|INCONCLUSIVE|BLOCKED): check ([1-9]|1[0-2])$/.test(e))) bad();
    if (r.steps.some((s) => typeof s !== "string" || !/^[A-Za-z][A-Za-z0-9 ,.]{2,79}$/.test(s) || needsMasking(s))) bad();
    if (typeof r.reason !== "string" || r.reason.length > 120 || /[“”"'`<>]/.test(r.reason) || needsMasking(r.reason)) bad();
    if (r.submissions !== void 0) bad();
    return { ...r, reason: FIXED_REASONS[r.verdict] };
  }
  const line = policy2 === "FULL" ? 2e3 : 300, step = policy2 === "FULL" ? 300 : 160;
  if (r.evidence.some((e) => !plain(e, line)) || r.steps.some((s) => !plain(s, step)) || typeof r.reason !== "string" || r.reason.length > line) bad();
  if (policy2 === "REDACTED_LINES" && [...r.evidence, ...r.steps, r.reason].some(needsMasking)) bad();
  return { ...r };
}
var EXECUTION_MODES, EVIDENCE_POLICIES, EMAIL, DIGITS, TOKEN, needsMasking, VERDICTS, FIXED_REASONS, RESULT_KEYS, plain, bad;
var init_policy = __esm({
  "forge/src/own-runner/policy.mjs"() {
    EXECUTION_MODES = ["HOSTED", "OWN_RUNNER"];
    EVIDENCE_POLICIES = ["VERDICT_ONLY", "REDACTED_LINES", "FULL"];
    EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
    DIGITS = /\d{6,}/;
    TOKEN = /[A-Za-z0-9_\-.]{24,}/;
    needsMasking = (text) => EMAIL.test(text) || DIGITS.test(text) || TOKEN.test(text);
    VERDICTS = ["PASSED", "FAILED", "BLOCKED", "INCONCLUSIVE"];
    FIXED_REASONS = { PASSED: "All checks passed on your runner.", FAILED: "At least one check failed on your runner.", BLOCKED: "The run was blocked on your runner.", INCONCLUSIVE: "The run did not finish on your runner." };
    RESULT_KEYS = ["jobId", "missionVersion", "mode", "provenance", "verdict", "reason", "evidence", "steps", "integrity", "counts", "submissions"];
    plain = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max && !/[\u0000-\u0008\u000b-\u001f\u007f]/.test(v);
    bad = () => {
      throw Object.assign(Error("Result does not meet the evidence setting"), { runner: true });
    };
  }
});

// forge/src/own-runner/service.mjs
async function readOwnConfig(store4, projectKey) {
  const s = await store4.get(ownConfigKey(projectKeyOf(projectKey)));
  return s && EXECUTION_MODES.includes(s.executionMode) ? { executionMode: s.executionMode, targetUrl: s.targetUrl ?? "", evidencePolicy: EVIDENCE_POLICIES.includes(s.evidencePolicy) ? s.evidencePolicy : "REDACTED_LINES", allowSubmissions: s.allowSubmissions === true, revision: s.revision ?? "", changedAt: s.changedAt ?? null } : null;
}
function createOwnRunnerService({ store: store4, secrets: secrets3, canAdminister: canAdminister2 = async () => false, now = Date.now, random = (n) => (0, import_node_crypto4.randomBytes)(n), newRevision = () => (0, import_node_crypto4.randomBytes)(12).toString("hex") }) {
  async function admin(projectKey, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = projectKeyOf(projectKey);
    if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    await assertPrivacyActive(store4);
    return k;
  }
  async function tail(k) {
    for (let n = 1; n <= 400; n++) {
      const r = await store4.get(ownChainKey(k, n));
      if (!r) return { n: n - 1, record: n > 1 ? await store4.get(ownChainKey(k, n - 1)) : null };
    }
    throw Error("Pairing limit reached for this project.");
  }
  async function failures(window2) {
    let n = 0;
    for (let i = 1; i <= 5; i++) if (await store4.get(failKey(window2, i))) n++;
    return n;
  }
  async function recordFailure(window2) {
    for (let i = 1; i <= 5; i++) {
      try {
        await store4.create(failKey(window2, i), { at: new Date(now()).toISOString() }, { ttlSeconds: 1200 });
        return;
      } catch {
      }
    }
  }
  return {
    config: async (projectKey) => await readOwnConfig(store4, projectKey) ?? { ...DEFAULTS },
    async saveConfig(projectKey, input = {}, actor) {
      const k = await admin(projectKey, actor), old = await readOwnConfig(store4, k) ?? { ...DEFAULTS };
      const executionMode = String(input.executionMode ?? "HOSTED");
      if (!EXECUTION_MODES.includes(executionMode)) throw Error("Choose ReadyCheck\u2019s browser or your own runner.");
      const own = executionMode === "OWN_RUNNER";
      const targetUrl = own ? validateOwnTarget(input.targetUrl) : old.targetUrl;
      const evidencePolicy = own ? String(input.evidencePolicy ?? (old.targetUrl ? old.evidencePolicy : "VERDICT_ONLY")) : old.evidencePolicy;
      if (!EVIDENCE_POLICIES.includes(evidencePolicy)) throw Error("Choose what evidence is sent to Jira.");
      const allowSubmissions = own ? input.allowSubmissions === true : old.allowSubmissions;
      const same = old.revision && old.executionMode === executionMode && old.targetUrl === targetUrl && old.evidencePolicy === evidencePolicy && old.allowSubmissions === allowSubmissions;
      const saved = { executionMode, targetUrl, evidencePolicy, allowSubmissions, revision: same ? old.revision : newRevision(), changedAt: same ? old.changedAt : new Date(now()).toISOString() };
      await store4.set(ownConfigKey(k), saved);
      return { ...saved, approvalsReset: !same && Boolean(old.revision || own) };
    },
    // Shown once to the admin. Issuing a new code disconnects the runner that was paired before.
    async createCode(projectKey, actor) {
      const k = await admin(projectKey, actor), { n } = await tail(k), code = random(16).toString("base64url"), expiresAt = now() + 6e5;
      await store4.create(ownChainKey(k, n + 1), { operation: "CODE", codeHash: sha(code), expiresAt, createdAt: new Date(now()).toISOString() });
      await store4.create(codeKey(sha(code)), { projectKey: k, n: n + 1 }, { ttlSeconds: 86400 });
      return { code, expiresAt: new Date(expiresAt).toISOString() };
    },
    async status(projectKey) {
      const k = projectKeyOf(projectKey), { record } = await tail(k);
      if (record?.operation === "PAIRED") {
        const seen = await store4.get(seenKey(record.runnerId));
        return { state: "PAIRED", runnerId: record.runnerId, pairedAt: record.pairedAt, lastSeen: seen?.at ?? null, version: seen?.version ?? null };
      }
      if (record?.operation === "CODE" && now() < record.expiresAt) return { state: "CODE_PENDING", expiresAt: new Date(record.expiresAt).toISOString() };
      return { state: "NOT_PAIRED" };
    },
    async revoke(projectKey, actor) {
      const k = await admin(projectKey, actor), { n, record } = await tail(k);
      if (!record || record.operation === "REVOKE") return { state: "NOT_PAIRED" };
      await store4.create(ownChainKey(k, n + 1), { operation: "REVOKE", at: new Date(now()).toISOString() });
      if (record.operation === "PAIRED" && typeof secrets3.delete === "function") try {
        await secrets3.delete(ownChainKey(k, n));
      } catch {
      }
      return { state: "NOT_PAIRED" };
    },
    // The current paired runner of a project, or null.
    async runner(projectKey) {
      const k = projectKeyOf(projectKey), { n, record } = await tail(k);
      return record?.operation === "PAIRED" ? { runnerId: record.runnerId, pairing: n } : null;
    },
    // UNSIGNED entry point. Fails closed for everyone after five bad codes in a ten-minute window.
    async pair(input = {}) {
      await assertPrivacyActive(store4);
      const window2 = Math.floor(now() / 6e5), invalid = () => refuse("Pairing code is not valid.");
      if (await failures(window2) >= 5) throw refuse("Pairing is paused. Try again in 10 minutes.");
      const code = input.code;
      if (typeof code !== "string" || !/^[A-Za-z0-9_-]{22}$/.test(code)) {
        await recordFailure(window2);
        throw invalid();
      }
      const hash4 = sha(code), pointer = await store4.get(codeKey(hash4));
      const record = pointer ? await store4.get(ownChainKey(pointer.projectKey, pointer.n)) : null;
      if (!pointer || record?.operation !== "CODE" || record.codeHash !== hash4 || now() >= record.expiresAt || await store4.get(ownChainKey(pointer.projectKey, pointer.n + 1))) {
        await recordFailure(window2);
        throw invalid();
      }
      const runnerId = random(8).toString("hex"), pairing = pointer.n + 1, secret = random(32).toString("base64url");
      try {
        await store4.create(ownChainKey(pointer.projectKey, pairing), { operation: "PAIRED", runnerId, pairedAt: new Date(now()).toISOString() });
      } catch {
        await recordFailure(window2);
        throw invalid();
      }
      await secrets3.create(ownChainKey(pointer.projectKey, pairing), { secret });
      await store4.create(idKey(runnerId), { projectKey: pointer.projectKey, n: pairing });
      return { runnerId, secret, projectKey: pointer.projectKey };
    },
    // Who is calling: a runner whose pairing is still the last link of its project's chain.
    async authenticate(runnerId) {
      if (typeof runnerId !== "string" || !/^[a-f0-9]{16}$/.test(runnerId)) return null;
      const pointer = await store4.get(idKey(runnerId));
      if (!pointer) return null;
      const record = await store4.get(ownChainKey(pointer.projectKey, pointer.n));
      if (record?.operation !== "PAIRED" || record.runnerId !== runnerId || await store4.get(ownChainKey(pointer.projectKey, pointer.n + 1))) return null;
      const saved = await secrets3.get(ownChainKey(pointer.projectKey, pointer.n));
      return typeof saved?.secret === "string" && saved.secret.length >= 32 ? { runnerId, projectKey: pointer.projectKey, pairing: pointer.n, secret: saved.secret } : null;
    },
    // True when this id was a paired runner whose pairing has since been revoked or replaced. Says nothing else about it.
    async revoked(runnerId) {
      if (typeof runnerId !== "string" || !/^[a-f0-9]{16}$/.test(runnerId)) return false;
      const pointer = await store4.get(idKey(runnerId));
      if (!pointer) return false;
      const record = await store4.get(ownChainKey(pointer.projectKey, pointer.n));
      return record?.operation === "PAIRED" && record.runnerId === runnerId && Boolean(await store4.get(ownChainKey(pointer.projectKey, pointer.n + 1)));
    },
    // True only the first time a nonce is seen for this runner. Records expire by themselves where the store supports it.
    async useNonce(runnerId, nonce) {
      try {
        await store4.create(nonceKey(runnerId, nonce), { at: now() }, { ttlSeconds: 300 });
        return true;
      } catch {
        return false;
      }
    },
    async heartbeat(runnerId, version) {
      const v = typeof version === "string" && /^[0-9A-Za-z.+_-]{1,24}$/.test(version) ? version : null;
      await store4.set(seenKey(runnerId), { at: new Date(now()).toISOString(), version: v });
    }
  };
}
var import_node_crypto4, ownConfigKey, ownChainKey, ownPendingKey, codeKey, idKey, seenKey, nonceKey, failKey, sha, projectKeyOf, refuse, DEFAULTS;
var init_service2 = __esm({
  "forge/src/own-runner/service.mjs"() {
    import_node_crypto4 = require("node:crypto");
    init_fence();
    init_policy();
    ownConfigKey = (k) => `own-runner-config-v1:${k}`;
    ownChainKey = (k, n) => `own-runner-v1:${k}:${n}`;
    ownPendingKey = (k) => `own-runner-pending-v1:${k}`;
    codeKey = (h) => `own-runner-code-v1:${h}`;
    idKey = (id) => `own-runner-id-v1:${id}`;
    seenKey = (id) => `own-runner-seen-v1:${id}`;
    nonceKey = (id, n) => `own-runner-nonce-v1:${id}:${n}`;
    failKey = (w, i) => `own-runner-pair-fail-v1:${w}:${i}`;
    sha = (x) => (0, import_node_crypto4.createHash)("sha256").update(x).digest("hex");
    projectKeyOf = (raw) => {
      const k = String(raw ?? "").trim().toUpperCase();
      if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(k)) throw Error("Invalid Jira project key.");
      return k;
    };
    refuse = (message) => Object.assign(Error(message), { runner: true });
    DEFAULTS = { executionMode: "HOSTED", targetUrl: "", evidencePolicy: "REDACTED_LINES", allowSubmissions: false, revision: "", changedAt: null };
  }
});

// forge/src/customer/admission.mjs
function createCustomerAdmission({ store: store4, secrets: secrets3, review: review3, projectConfig: projectConfig4, enabled = () => false, runLimit = () => 0, runPolicy = null, remote, preflight, verifyTarget, siteToken = null, ownRunner = null, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const key = customerJobKey, history = createCustomerHistory(store4);
  const jobs = history.all;
  const policy2 = () => runPolicy ? runPolicy() : { limit: runLimit(), period: "LIFETIME" };
  const counted = (list) => list.filter((j) => j.location !== "OWN_RUNNER");
  const OWN_DAILY_LIMIT = 200;
  async function allowance(boardRead) {
    await assertPrivacyActive(store4);
    return periodAllowance(await policy2(), counted(await (boardRead ? boardRead(jobs) : jobs())), enabled(), now());
  }
  const digest2 = (x) => (0, import_node_crypto5.createHash)("sha256").update(JSON.stringify(x)).digest("hex");
  const picture = (s) => s && s.mime === "image/jpeg" && typeof s.data === "string" && s.data.length > 0 && s.data.length <= 18e4 && /^[A-Za-z0-9+/]+=*$/.test(s.data) ? { mime: "image/jpeg", data: s.data } : null;
  const MAX_FRAMES = 8, num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
  const frameOf = (f) => {
    if (!f || f.mime !== "image/jpeg" || typeof f.data !== "string" || !f.data.length || f.data.length > 6e4 || !/^[A-Za-z0-9+/]+=*$/.test(f.data)) return null;
    if (!["click", "fill"].includes(f.action) || typeof f.label !== "string" || f.label.length > 80) return null;
    const v = f.viewport;
    if (!v || !Number.isInteger(v.width) || !Number.isInteger(v.height) || !num(v.width, 200, 4e3) || !num(v.height, 200, 4e3)) return null;
    const b = f.box, box = b && num(b.x, -1e4, 1e4) && num(b.y, -1e4, 1e4) && num(b.width, 0, 1e4) && num(b.height, 0, 1e4) ? { x: b.x, y: b.y, width: b.width, height: b.height } : null;
    return { mime: "image/jpeg", data: f.data, action: f.action, label: f.label, viewport: { width: v.width, height: v.height }, ...box ? { box } : {} };
  };
  const framesOf = async (slot) => {
    const out = [];
    for (let i = 0; i < MAX_FRAMES; i++) {
      const f = frameOf(await store4.get(key(slot) + ":frame:" + i));
      if (!f) break;
      out.push(f);
    }
    return out;
  };
  async function signInPlan(projectKey, cfg, url) {
    const a = await readTestAccount(store4, projectKey);
    if (!a) return { signInPath: validateSignInPath(cfg.signInPath, url), revision: "" };
    if (a.origin !== new URL(url).origin) throw Error("The saved test account belongs to another preview site. Save it again on the ReadyCheck release board. Nothing was started.");
    const loginPath = validateSignInPath(a.loginPath, url);
    if (!loginPath) throw Error("The saved test account has no sign-in page.");
    return { signInPath: "", revision: a.accountRevision, testAccount: { loginPath, accountRevision: a.accountRevision, user: a.usernameMasked }, allowSubmissions: a.allowSubmissions === true };
  }
  const sameTarget = (plan, d) => plan.signInPath === (d.signInPath ?? "") && (plan.testAccount?.accountRevision ?? "") === (d.testAccount?.accountRevision ?? "") && (plan.testAccount?.loginPath ?? "") === (d.testAccount?.loginPath ?? "") && plan.allowSubmissions === true === (d.allowSubmissions === true);
  const scrubbed = (value, needles) => {
    const n = needles.filter((x) => typeof x === "string" && x.length >= 8), walk = (v) => typeof v === "string" ? n.reduce((t, x) => t.split(x).join("[hidden]"), v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
    return n.length ? walk(value) : value;
  };
  async function approved(id, own = false) {
    if (own ? ownRunner?.enabled() !== true : enabled() !== true) throw Error(own ? "Own-runner checks are not switched on for this site. Nothing was started." : "Browser checks are paused on this site. Nothing was started.");
    const s = await review3.load(id);
    const projectKey = s.issue.projectKey ?? s.issue.key.split("-")[0];
    let expiryHours = APPROVAL_HOURS;
    try {
      const cfg = await projectConfig4.get(projectKey);
      if (cfg?.approvalExpiryHours !== void 0) expiryHours = cfg.approvalExpiryHours;
    } catch {
    }
    if (s.status !== "APPROVED" || s.current?.executionMode !== "BROWSER_AGENT" || s.current.mission.questions.length || approvalTooOld(s.current.at, now(), expiryHours)) throw Error(`These checks need a current approval before they can run. An approval lasts ${approvalExpiryLabel(expiryHours)}. Approve the checks in the ReadyCheck panel, then start the run again.`);
    return s;
  }
  async function connection(projectKey) {
    for (let n = 1; n <= 100; n++) {
      const r = await store4.get(`hosted-setup-v1:${projectKey}:${n}`);
      if (!r) {
        const p = await store4.get(`hosted-setup-v1:${projectKey}:${n - 1}`);
        if (p?.operation !== "CONNECT") throw Error("This project is not connected to ReadyCheck's browser yet. A Jira admin can connect it on the ReadyCheck release board.");
        return n - 1;
      }
    }
    throw Error("Setup limit reached");
  }
  async function getAny(input) {
    await assertPrivacyActive(store4);
    const n = Number(input.slot ?? input.requestId);
    if (!validSlot(n)) throw Error("Invalid customer job");
    const j = await store4.get(key(n));
    if (!j) throw Error("Unknown customer job");
    return j;
  }
  async function get(input) {
    const j = await getAny(input);
    if (j.location === "OWN_RUNNER") throw Error("Unknown customer job");
    return j;
  }
  async function getOwn(input) {
    const j = await getAny(input);
    if (j.location !== "OWN_RUNNER") throw refuse("Unknown job");
    return j;
  }
  const CHANGED = "The run location changed after these checks were approved. Approve the checks again. Nothing was started.";
  const changedSince = (oc, s) => targetChangedSince(oc, s.current.at);
  async function ownChecks(j, token) {
    const secret = await secrets3.get(key(j.slot));
    if (typeof secret?.token !== "string" || typeof token !== "string" || token !== secret.token) throw refuse("Invalid job credential");
    if (await store4.get(key(j.slot) + ":result")) throw refuse("Job complete");
    if (now() >= j.expiresAt) throw refuse("Job expired");
    let s, cfg, oc;
    try {
      s = await approved(j.issueId, true);
      cfg = await projectConfig4.get(j.projectKey);
      oc = await ownRunner.config(j.projectKey);
    } catch {
      throw refuse("Approval or target changed");
    }
    if (s.revision !== j.approval.revision || s.current.mission.version !== j.mission.version || s.issue.status !== cfg.qaStatus || oc?.executionMode !== "OWN_RUNNER" || oc.revision !== j.ownRunner.configRevision || oc.targetUrl !== j.deployment.url || changedSince(oc, s)) throw refuse("Approval or target changed");
    return secret.token;
  }
  async function ownAuthorize(input, ctx) {
    const j = await getOwn(input);
    if (!ctx || j.projectKey !== ctx.projectKey || j.ownRunner.pairing !== ctx.pairing) throw refuse("Job belongs to another runner");
    const claim = await store4.get(key(j.slot) + ":claimed");
    if (claim?.runnerId !== ctx.runnerId) throw refuse("Job belongs to another runner");
    await ownChecks(j, input.token);
    return { authorized: true, jobId: j.id, missionVersion: j.mission.version };
  }
  async function requestOwn(id, input, actor, oc) {
    const s = await approved(id, true);
    if (!actor || !s.canEdit) throw Error("You need the Edit Issues permission on this ticket to start a run. Nothing was started.");
    if (input.confirm !== true || input.revision !== s.revision || input.version !== s.current.mission.version || input.sourceHash !== s.sourceHash) throw Error("The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.");
    const projectKey = s.issue.projectKey ?? s.issue.key.split("-")[0], cfg = await projectConfig4.get(projectKey), url = validateOwnTarget(oc.targetUrl);
    if (changedSince(oc, s)) throw Error(CHANGED);
    if (String(input.ownRunnerRevision ?? "") !== oc.revision || !oc.revision) throw Error("The own-runner settings changed. Refresh and check them. Nothing was started.");
    const runner = await ownRunner.runner(projectKey);
    if (!runner) throw Error("No runner is paired with this project. A Jira admin can pair one on the ReadyCheck release board. Nothing was started.");
    const waiting = await store4.get(ownPendingKey(projectKey));
    if (waiting) {
      const w = await store4.get(key(waiting.slot));
      if (w && now() < w.expiresAt && !await store4.get(key(w.slot) + ":claimed") && !await store4.get(key(w.slot) + ":result") && !await ownGone(w)) throw Error("A run is already waiting for your runner. Nothing was started.");
    }
    const all = await jobs(), base = digest2({ issueId: id, mission: s.current.mission.version, target: url, approval: s.revision }), earlier = all.filter((j) => j.location === "OWN_RUNNER" && (j.base ?? j.id) === base);
    for (const j of earlier) if (now() < j.expiresAt && !await store4.get(key(j.slot) + ":result") && !await ownGone(j)) throw Error("A run of these checks is still in progress on your runner. Nothing was started.");
    const idHash = earlier.length ? digest2({ base, run: earlier.length + 1 }) : base;
    if (!Number.isSafeInteger(all.length + 1) || all.some((j) => j.id === idHash)) throw Error("Job limit reached. Nothing was started.");
    const reservedAt = now(), day = new Date(reservedAt).toISOString().slice(0, 10);
    if (all.filter((j) => j.location === "OWN_RUNNER" && j.projectKey === projectKey && String(j.startedAt).slice(0, 10) === day).length >= OWN_DAILY_LIMIT) throw Error("Daily limit for your own runner reached. Nothing was started.");
    const slot = all.length + 1, job = { id: idHash, base, jobKind: "CUSTOMER", location: "OWN_RUNNER", slot, requestedBy: actor, allowanceCost: 0, issueId: String(id), issueKey: s.issue.key, projectKey, mission: s.current.mission, approval: { revision: s.revision, actor: s.current.actor, at: s.current.at }, mode: "BROWSER_AGENT", deployment: { url, targetType: "RUNNER_ATTESTED" }, ownRunner: { configRevision: oc.revision, evidencePolicy: oc.evidencePolicy, allowSubmissions: oc.allowSubmissions === true, pairing: runner.pairing }, startedAt: new Date(reservedAt).toISOString(), expiresAt: reservedAt + 18e5 };
    if (s.issue.status !== cfg.qaStatus) throw Error("Move the ticket to the QA status \u201C" + cfg.qaStatus + "\u201D before starting a run. Nothing was started.");
    await assertPrivacyActive(store4);
    await store4.create(key(slot), job);
    await secrets3.create(key(slot), { token: (0, import_node_crypto5.randomBytes)(32).toString("hex") });
    await store4.set(ownPendingKey(projectKey), { slot });
    return { status: "QUEUED", id: idHash, location: "OWN_RUNNER" };
  }
  async function authorize(input) {
    const j = await get(input), secret = await secrets3.get(key(j.slot));
    if (typeof secret?.token !== "string" || input.token !== secret.token) throw Error("Invalid job credential");
    if (await store4.get(key(j.slot) + ":result")) throw Error("Job complete");
    if (now() >= j.expiresAt) throw Error("Job expired");
    if (!jobWithinAllowance(await policy2(), counted(await jobs()), j)) throw Error("Customer run allowance revoked");
    const s = await approved(j.issueId), cfg = await projectConfig4.get(j.projectKey);
    if (s.revision !== j.approval.revision || s.current.mission.version !== j.mission.version || s.issue.status !== cfg.qaStatus || cfg.defaultPreviewUrl !== j.deployment.url || await connection(j.projectKey) !== j.setupRevision) throw Error("Approval or target changed");
    if (ownRunner) {
      const oc = await ownRunner.config(j.projectKey);
      if (oc?.executionMode === "OWN_RUNNER" || changedSince(oc, s)) throw Error("Approval or target changed");
    }
    let plan = null;
    try {
      plan = await signInPlan(j.projectKey, cfg, j.deployment.url);
    } catch {
    }
    if (!plan || !sameTarget(plan, j.deployment)) throw Error("Approval or target changed");
    return { authorized: true, jobId: j.id, missionVersion: j.mission.version, build: j.deployment.sha };
  }
  return {
    allowance,
    async request(id, input, actor) {
      if (ownRunner) {
        const peek = await review3.load(id), oc = await ownRunner.config(peek.issue.projectKey ?? peek.issue.key.split("-")[0]);
        if (oc?.executionMode === "OWN_RUNNER") return requestOwn(id, input, actor, oc);
      }
      const s = await approved(id);
      if (!actor || !s.canEdit) throw Error("You need the Edit Issues permission on this ticket to start a run. Nothing was started.");
      if (input.confirm !== true || input.revision !== s.revision || input.version !== s.current.mission.version || input.sourceHash !== s.sourceHash) throw Error("The approved checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.");
      const projectKey = s.issue.projectKey ?? s.issue.key.split("-")[0], cfg = await projectConfig4.get(projectKey), url = validatePreviewUrl(cfg.defaultPreviewUrl);
      if (ownRunner && changedSince(await ownRunner.config(projectKey), s)) throw Error(CHANGED);
      if (input.previewUrl !== url) throw Error("The saved preview address changed. Refresh, check the address and start the run again.");
      if (String(input.signInPath ?? "") !== validateSignInPath(cfg.signInPath, url)) throw Error("The saved test sign-in link changed. Refresh and check it. Nothing was started.");
      const plan = await signInPlan(projectKey, cfg, url), signInPath = plan.signInPath;
      if (String(input.testAccountRevision ?? "") !== plan.revision) throw Error("The saved test account changed. Refresh and check it. Nothing was started.");
      if ((await allowance()).remaining === 0) throw Error("No runs are left on this Jira site. Nothing was started.");
      const setupRevision = await connection(projectKey);
      if (preflight) {
        let p;
        try {
          p = await preflight({ projectKey, setupRevision });
        } catch {
          throw Error(PREFLIGHT_MESSAGE.PREFLIGHT_UNAVAILABLE);
        }
        if (p?.accepting !== true) throw Error(PREFLIGHT_MESSAGE[p?.code] ?? PREFLIGHT_MESSAGE.PREFLIGHT_UNAVAILABLE);
      }
      const receipt = await verifyTarget(url, { projectKey, setupRevision }), all = await jobs();
      const baseHash = digest2({ issueId: id, mission: s.current.mission.version, build: receipt.sha, ...plan.testAccount ? { account: plan.revision } : {} });
      const earlier = all.filter((j) => (j.base ?? j.id) === baseHash);
      let idHash = baseHash, explicitRerun = false;
      if (earlier.length) {
        const prior = earlier.at(-1), last = await store4.get(key(prior.slot) + ":result"), lines = Array.isArray(last?.evidence) ? last.evidence : [];
        const unconfirmed = !last && Number.isFinite(prior.expiresAt) && now() > prior.expiresAt;
        const inFlight = !last && !unconfirmed;
        const stoppedBeforeChecks = last?.verdict === "INCONCLUSIVE" && lines.length > 0 && lines.every((e) => typeof e === "string" && e.startsWith("Execution stopped"));
        if (inFlight) throw Error("Job limit reached, or a duplicate run of these checks on this build. No automatic retry");
        if (!unconfirmed && !stoppedBeforeChecks) {
          if (input.allowSameBuildRerun !== true) throw Error("Job limit reached, or a duplicate run of these checks on this build. No automatic retry");
          explicitRerun = true;
        }
        idHash = digest2({ base: baseHash, ...explicitRerun ? { rerun: earlier.length } : { retry: earlier.length } });
      }
      if (!Number.isSafeInteger(all.length + 1) || all.some((j) => j.id === idHash)) throw Error("Job limit reached, or a duplicate run of these checks on this build. No automatic retry");
      const reservedAt = now(), charged = periodAllowance(await policy2(), counted(all), enabled(), reservedAt);
      if (charged.remaining === 0) throw Error("No runs are left on this Jira site. Nothing was started.");
      const slot = all.length + 1, job = { id: idHash, ...idHash !== baseHash ? { base: baseHash } : {}, ...explicitRerun ? { sameBuildRerun: true } : {}, jobKind: "CUSTOMER", slot, requestedBy: actor, allowanceCost: 1, ...earlier.length ? { previousRun: earlier.at(-1).slot } : {}, issueId: String(id), projectKey, setupRevision, mission: s.current.mission, approval: { revision: s.revision, actor: s.current.actor, at: s.current.at }, mode: "BROWSER_AGENT", allowance: { period: charged.period, startsAt: charged.startsAt, resetsAt: charged.resetsAt, limit: charged.limit }, deployment: { ...receipt, url, ...signInPath ? { signInPath } : {}, ...plan.testAccount ? { testAccount: plan.testAccount, ...plan.allowSubmissions ? { allowSubmissions: true } : {} } : {} }, startedAt: new Date(reservedAt).toISOString(), expiresAt: reservedAt + 9e5 };
      if (s.issue.status !== cfg.qaStatus) throw Error("Move the ticket to the QA status \u201C" + cfg.qaStatus + "\u201D before starting a run. Nothing was started.");
      await assertPrivacyActive(store4);
      await store4.create(key(slot), job);
      await secrets3.create(key(slot), { token: (0, import_node_crypto5.randomBytes)(32).toString("hex") });
      const credentials = await secrets3.get(key(slot));
      await authorize({ slot, token: credentials.token });
      const accepted = await remote("/v1/run", { projectKey, setupRevision, requestId: String(slot) });
      return { status: "QUEUED", id: accepted.id };
    },
    // A site outside *.vercel.app: the project's site token goes with the job so the browser service can check the owner's
    // consent before and after the run. It is read now, never saved with the job, and never shown with the run.
    async admit(input) {
      const j = await get(input), c = await secrets3.get(key(j.slot));
      await authorize({ slot: j.slot, token: c?.token });
      const st = siteToken ? await siteToken(j.projectKey, j.deployment.url) : null;
      return { ...j, token: c.token, ...st ? { siteToken: st } : {} };
    },
    authorize,
    // Just-in-time disclosure for the deterministic sign-in step. Single use per job: the marker is written before the
    // secret is read, and anything that goes wrong afterwards fails closed (no second attempt).
    async credentials(input) {
      const j = await get(input);
      if (j.jobKind !== "CUSTOMER" || !j.deployment.testAccount) throw Error("No test account for this job");
      await authorize(input);
      try {
        await store4.create(key(j.slot) + ":cred-fetched", { at: new Date(now()).toISOString() });
      } catch {
        throw Error("Test account already used for this run");
      }
      const a = await secrets3.get(testAccountSecretKey(j.projectKey));
      if (!a || a.revision !== j.deployment.testAccount.accountRevision || a.loginPath !== j.deployment.testAccount.loginPath || a.origin !== new URL(j.deployment.url).origin || typeof a.username !== "string" || typeof a.password !== "string") throw Error("Approval or target changed");
      await authorize(input);
      return { username: a.username, password: a.password };
    },
    // The authenticator key never leaves Jira: only one current code is returned, once, after the password was issued.
    async totp(input) {
      const j = await get(input);
      if (j.jobKind !== "CUSTOMER" || !j.deployment.testAccount) throw Error("No test account for this job");
      await authorize(input);
      if (!await store4.get(key(j.slot) + ":cred-fetched")) throw Error("One-time code is not available yet");
      try {
        await store4.create(key(j.slot) + ":totp-fetched", { at: new Date(now()).toISOString() });
      } catch {
        throw Error("One-time code already used for this run");
      }
      const a = await secrets3.get(testAccountSecretKey(j.projectKey));
      if (!a || a.revision !== j.deployment.testAccount.accountRevision || a.origin !== new URL(j.deployment.url).origin || typeof a.totpSecret !== "string") throw Error("No authenticator key is saved for this test account");
      const keyBytes = base32Bytes(a.totpSecret), left = totpSecondsLeft(now());
      if (left < 5) await sleep((left + 1) * 1e3);
      await authorize(input);
      return { totpCode: totp(keyBytes, now()) };
    },
    projectForJob: async (input) => (await get(input)).projectKey,
    // ---- Customer-run runner. Called only by the own-runner web trigger, after the runner is authenticated. ----
    // Hands the project's one waiting job to its paired runner, once. A claimed job is never handed out again.
    async ownNext(ctx) {
      await assertPrivacyActive(store4);
      const waiting = await store4.get(ownPendingKey(ctx.projectKey));
      if (!waiting || !validSlot(waiting.slot)) return { job: null };
      const j = await store4.get(key(waiting.slot));
      if (!j || j.location !== "OWN_RUNNER" || j.projectKey !== ctx.projectKey || j.ownRunner?.pairing !== ctx.pairing || await store4.get(key(j.slot) + ":claimed")) return { job: null };
      let token;
      try {
        token = await ownChecks(j, (await secrets3.get(key(j.slot)))?.token);
      } catch {
        return { job: null };
      }
      try {
        await store4.create(key(j.slot) + ":claimed", { runnerId: ctx.runnerId, at: new Date(now()).toISOString() });
      } catch {
        return { job: null };
      }
      return { job: { id: j.id, slot: j.slot, token, issueKey: j.issueKey, mission: { version: j.mission.version, criteria: j.mission.criteria }, approval: { revision: j.approval.revision }, target: { url: j.deployment.url }, evidencePolicy: j.ownRunner.evidencePolicy, allowSubmissions: j.ownRunner.allowSubmissions === true, expiresAt: j.expiresAt } };
    },
    ownAuthorize,
    // The runner's own attestation. The evidence setting saved with the job is applied again here; nothing outside it is stored.
    async ownComplete(input, ctx) {
      const j = await getOwn(input), c = await secrets3.get(key(j.slot)), raw = input.result;
      if (!ctx || j.projectKey !== ctx.projectKey || j.ownRunner.pairing !== ctx.pairing || (await store4.get(key(j.slot) + ":claimed"))?.runnerId !== ctx.runnerId) throw refuse("Job belongs to another runner");
      if (typeof c?.token !== "string" || input.token !== c.token || !raw || typeof raw !== "object" || raw.jobId !== j.id || raw.missionVersion !== j.mission.version || raw.mode !== "BROWSER_AGENT" || !["CUSTOMER_MODEL", "DETERMINISTIC"].includes(raw.provenance)) throw refuse("Result binding mismatch");
      const clean = enforceEvidencePolicy(j.ownRunner.evidencePolicy, raw, { criteria: j.mission.criteria.length, allowSubmissions: j.ownRunner.allowSubmissions === true });
      const hash4 = digest2(raw), old = await store4.get(key(j.slot) + ":result");
      if (old) {
        if (old.submittedHash !== hash4) throw refuse("Conflicting result");
        return old;
      }
      let reason = "";
      try {
        await ownAuthorize(input, ctx);
      } catch (e) {
        reason = e.runner === true ? e.message : "Approval or target changed";
      }
      if (clean.integrity !== true && !reason) reason = clean.verdict === "INCONCLUSIVE" && clean.reason.trim() ? clean.reason : "Execution integrity was not established";
      const result = { ...clean, ...reason ? { verdict: "INCONCLUSIVE", reason } : {}, attestation: "OWN_RUNNER", completedAt: new Date(now()).toISOString(), submittedHash: hash4 };
      try {
        await store4.create(key(j.slot) + ":result", result);
      } catch {
        const again = await store4.get(key(j.slot) + ":result");
        if (again?.submittedHash === hash4) return again;
        throw refuse("Conflicting result");
      }
      return result;
    },
    async complete(input) {
      const j = await get(input), c = await secrets3.get(key(j.slot)), raw = input.result;
      const r = raw && typeof raw === "object" && "screenshot" in raw ? (({ screenshot, ...rest }) => rest)(raw) : raw, shot = picture(input.screenshot);
      if (typeof c?.token !== "string" || input.token !== c.token || r?.jobId !== j.id || r.missionVersion !== j.mission.version || r.build !== j.deployment.sha || r.mode !== "BROWSER_AGENT" || !["SONNET", "GEMINI", "DETERMINISTIC"].includes(r.provenance)) throw Error("Result binding mismatch");
      if (!["PASSED", "FAILED", "BLOCKED", "INCONCLUSIVE"].includes(r.verdict) || typeof r.reason !== "string" || r.reason.length > 2e3 || !Array.isArray(r.evidence) || !r.evidence.length || r.evidence.length > 24 || r.evidence.some((e) => typeof e !== "string" || e.length > 2e3)) throw Error("Invalid result");
      const si = r.signIn, acct = j.deployment.testAccount;
      if (si !== void 0) {
        const bound = si?.method === "ACCOUNT" ? Boolean(acct) && si.path === acct.loginPath && si.user === acct.user && Object.keys(si).length === 4 : Boolean(j.deployment.signInPath) && si?.path === j.deployment.signInPath && Object.keys(si).length === 2;
        if (!bound || typeof si.landed !== "string" || si.landed.length > 300) throw Error("Invalid result");
      }
      if (r.submissions !== void 0 && (j.deployment.allowSubmissions !== true || !Array.isArray(r.submissions) || r.submissions.length > 3 || r.submissions.some((p) => typeof p !== "string" || !p.startsWith("/") || p.length > 300))) throw Error("Invalid result");
      const hash4 = digest2(r), old = await store4.get(key(j.slot) + ":result");
      if (old) {
        if (old.submittedHash !== hash4) throw Error("Conflicting result");
        return old;
      }
      let reason = "";
      try {
        await authorize(input);
      } catch (e) {
        reason = e.message;
      }
      if (r.integrity !== true && !reason) reason = r.verdict === "INCONCLUSIVE" && r.reason.trim() ? r.reason : "Execution integrity was not established";
      let safe = r;
      if (acct) {
        const a = await secrets3.get(testAccountSecretKey(j.projectKey)).catch(() => null);
        if (a) safe = scrubbed(r, [a.password, a.totpSecret]);
      }
      const result = { ...safe, ...reason ? { verdict: "INCONCLUSIVE", reason } : {}, completedAt: new Date(now()).toISOString(), submittedHash: hash4 };
      if (shot && !acct) try {
        await store4.create(key(j.slot) + ":shot", shot);
      } catch {
      }
      await store4.create(key(j.slot) + ":result", result);
      return result;
    },
    // One replay frame, sent after the result. Only for a finished job of this token, never for a signed-in run, never overwritten.
    async frame(input) {
      const j = await get(input), c = await secrets3.get(key(j.slot));
      if (typeof c?.token !== "string" || input.token !== c.token) throw Error("Result binding mismatch");
      if (j.deployment.testAccount) throw Error("No pictures on a signed-in run");
      const i = input.index, f = frameOf(input.frame);
      if (!Number.isInteger(i) || i < 0 || i >= MAX_FRAMES || !f) throw Error("Invalid frame");
      if (!await store4.get(key(j.slot) + ":result")) throw Error("Result not saved yet");
      try {
        await store4.create(key(j.slot) + ":frame:" + i, f);
      } catch {
      }
      return { stored: true };
    },
    async evidence(id, slot) {
      await assertPrivacyActive(store4);
      if (!validSlot(slot)) throw Error("Invalid customer job");
      const j = await store4.get(key(slot));
      if (!j || j.issueId !== String(id)) throw Error("Run does not belong to this ticket");
      return present(j, true);
    },
    async statusPage(id, input = {}) {
      const limit = input.limit ?? 20;
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw Error("Invalid history page size");
      let before = input.before, items = [], shown2 = false;
      do {
        const page = await history.page({ before, limit: 50 });
        for (const j of page.items) {
          if (j.issueId === String(id)) {
            const item = await present(j, !shown2 && input.before == null);
            if (item.result) shown2 = true;
            items.push(item);
          }
          if (items.length === limit) return { items, nextCursor: j.slot > 1 ? j.slot : null };
        }
        before = page.nextCursor;
      } while (before !== null);
      return { items, nextCursor: null };
    },
    async status(id, boardRead) {
      const out = [];
      for (const j of await (boardRead ? boardRead(jobs) : jobs())) if (j.issueId === String(id)) out.push(await present(j));
      const latest = out.filter((o) => o.result).sort((a, b) => b.slot - a.slot)[0];
      if (latest && !boardRead) latest.screenshot = picture(await store4.get(key(latest.slot) + ":shot"));
      return out;
    }
  };
  async function ownGone(j) {
    if (j.location !== "OWN_RUNNER") return false;
    try {
      return (await ownRunner.runner(j.projectKey))?.pairing !== j.ownRunner.pairing;
    } catch {
      return false;
    }
  }
  async function present(j, withPicture = false) {
    const result = await store4.get(key(j.slot) + ":result") ?? null, gone = !result && await ownGone(j), screenshot = result && withPicture ? picture(await store4.get(key(j.slot) + ":shot")) : null;
    const frames = result && withPicture && j.location !== "OWN_RUNNER" ? await framesOf(j.slot) : [];
    const active = !result && now() < j.expiresAt && !gone;
    const claim = active && j.location === "OWN_RUNNER" ? await store4.get(key(j.slot) + ":claimed") : null;
    return { ...j, ...active && j.location === "OWN_RUNNER" ? { executionPhase: claim ? "EXECUTING" : "QUEUED", claimedAt: claim?.at ?? null } : {}, status: result ? "COMPLETED" : now() >= j.expiresAt || gone ? "INCONCLUSIVE" : "RUNNING", ...gone ? { stopped: "RUNNER_REVOKED" } : {}, missionVersion: j.mission.version, approvalRevision: j.approval.revision, build: j.deployment.sha, ...j.deployment.buildLabel ? { buildLabel: j.deployment.buildLabel } : {}, previewUrl: j.deployment.url, ...j.deployment.signInPath ? { signInPath: j.deployment.signInPath } : {}, result, screenshot, frames, evidenceLoaded: withPicture };
  }
}
var import_node_crypto5, NOTHING, PREFLIGHT_MESSAGE;
var init_admission = __esm({
  "forge/src/customer/admission.mjs"() {
    init_fence();
    import_node_crypto5 = require("node:crypto");
    init_history();
    init_allowance();
    init_project_config();
    init_sign_in_path();
    init_test_account();
    init_policy();
    init_service2();
    init_presentation();
    NOTHING = " Nothing was started and no run was used.";
    PREFLIGHT_MESSAGE = {
      PREFLIGHT_GLOBAL_DISABLED: "ReadyCheck's browser is paused." + NOTHING,
      PREFLIGHT_GLOBAL_EXPIRED: "ReadyCheck's browser is not taking runs right now." + NOTHING,
      PREFLIGHT_GLOBAL_FULL: "ReadyCheck's browser has no runs available right now. Try again later, or use your own runner." + NOTHING,
      PREFLIGHT_SITE_NOT_ALLOWED: "This Jira site is not enabled for ReadyCheck's browser. Use your own runner, or contact support to have this site enabled." + NOTHING,
      // Limits on the shared free runs: per Jira site, number of sites, and slots kept back. The site's own limit in Jira is checked before these.
      PREFLIGHT_SITE_FULL: "This Jira site has used all its free hosted runs. Ask for more runs, or use your own runner to keep testing." + NOTHING,
      PREFLIGHT_SITES_FULL: "The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing." + NOTHING,
      PREFLIGHT_RESERVED: "The free hosted runs for this review period are all taken. Ask for more runs, or use your own runner to keep testing." + NOTHING,
      PREFLIGHT_SERVICE_PAUSED: "ReadyCheck's browser is paused." + NOTHING,
      PREFLIGHT_CONNECTION_CHANGED: "This project needs connecting to ReadyCheck's browser again in ReadyCheck Setup." + NOTHING,
      PREFLIGHT_UNAVAILABLE: "ReadyCheck could not confirm that its browser is ready. Try again in a minute." + NOTHING
    };
  }
});

// rovo/src/domain.mjs
function flatten(node) {
  if (typeof node === "string") return node;
  if (node?.type === "text") return node.text ?? "";
  if (node?.type === "hardBreak") return "\n";
  if (node?.type === "mention") return node.attrs?.text ?? "";
  if (node?.type === "emoji") return node.attrs?.text ?? node.attrs?.shortName ?? "";
  return (node?.content ?? []).map(flatten).join(blockContainers.has(node?.type) ? "\n" : "");
}
function issueKey(payload) {
  const key = payload?.issueKey ?? payload?.context?.jira?.issueKey;
  if (typeof key !== "string" || !/^[A-Z][A-Z0-9_]{0,49}-[1-9]\d{0,12}$/.test(key)) throw Error("Choose one Jira issue, for example UNT-13.");
  return key;
}
var blockContainers;
var init_domain = __esm({
  "rovo/src/domain.mjs"() {
    init_core();
    blockContainers = /* @__PURE__ */ new Set(["doc", "bulletList", "orderedList", "listItem", "blockquote", "panel", "table", "tableRow", "tableCell", "tableHeader", "taskList", "taskItem"]);
  }
});

// forge/src/shared/target.mjs
async function inspectAnyHost(raw, { siteToken, guard }) {
  const url = validateAnyHostUrl(raw), u = new URL(url);
  if (typeof guard?.get !== "function" || !validSiteToken(siteToken)) throw Error("Guard and site token required");
  const marker = await guard.get(u.origin + "/readycheck-fixture.json");
  if (marker.status !== 200 || String(marker.contentType).split(";")[0].trim().toLowerCase() !== "application/json") throw Error("Marker unavailable");
  const contract = JSON.parse(marker.text);
  if (!contract || typeof contract !== "object" || Array.isArray(contract) || !contractOk(contract)) throw Error("Synthetic fresh-browser reset contract required");
  const owners = contract.owners;
  if (!Array.isArray(owners) || owners.length < 1 || owners.length > 10 || !owners.every(validSiteToken) || !owners.includes(siteToken)) throw Error("Owner consent missing");
  if (contract.build !== void 0 && !validBuildLabel(contract.build)) throw Error("Invalid build name");
  const page = await guard.get(url);
  if (page.status !== 200) throw Error("Preview unavailable");
  const html = page.text;
  if (/<script[^>]+src\s*=/i.test(html)) throw Error("This release supports self-contained static synthetic previews only");
  if (typeof page.address !== "string" || !page.address) throw Error("No vetted address");
  return { ...receiptFor(url, u.origin, contract, html), ...contract.build !== void 0 ? { buildLabel: contract.build } : {}, address: page.address };
}
async function inspectTarget(raw, { fetcher = fetch, anyHost = false, siteToken, guard } = {}) {
  if (anyHost === true && !isVercelPreview(raw)) {
    try {
      return await inspectAnyHost(raw, { siteToken, guard });
    } catch {
      throw Error(INSPECT_FAILED);
    }
  }
  const url = validatePreviewUrl(raw, { anyHost: false }), u = new URL(url);
  if (u.search || u.pathname !== "/") throw Error("Use the root of a public synthetic preview");
  async function read(path) {
    const r = await fetcher(path, { redirect: "error", signal: AbortSignal.timeout(1e4) });
    if (!r.ok) throw Error("Preview unavailable");
    const text = await r.text();
    if (text.length > 5e5) throw Error("Preview too large");
    return text;
  }
  const contract = JSON.parse(await read(u.origin + "/readycheck-fixture.json"));
  if (!contractOk(contract)) throw Error("Synthetic fresh-browser reset contract required");
  const html = await read(url);
  if (/<script[^>]+src\s*=/i.test(html.replace(/<script async data-explicit-opt-in="true"[^>]+><\/script>$/, ""))) throw Error("This release supports self-contained static synthetic previews only");
  return { ...receiptFor(url, u.origin, contract, html), ...anyHost === true && validBuildLabel(contract.build) ? { buildLabel: contract.build } : {} };
}
function remoteReceipt(body, url) {
  const r = body?.ok === true ? body.receipt : null;
  if (!r || r.url !== url || r.origin !== new URL(url).origin || !/^[a-f0-9]{40}$/.test(r.sha ?? "") || !/^[a-f0-9]{64}$/.test(r.fixtureHash ?? "") || r.synthetic !== true || r.reset !== "fresh-browser-context" || r.targetType !== "CONTENT_FINGERPRINT" || r.buildLabel !== void 0 && !validBuildLabel(r.buildLabel)) throw Error(INSPECT_FAILED);
  return { url, sha: r.sha, fixtureHash: r.fixtureHash, origin: r.origin, synthetic: true, reset: "fresh-browser-context", targetType: "CONTENT_FINGERPRINT", ...r.buildLabel !== void 0 ? { buildLabel: r.buildLabel } : {} };
}
var import_node_crypto6, INSPECT_FAILED, contractOk, receiptFor;
var init_target = __esm({
  "forge/src/shared/target.mjs"() {
    import_node_crypto6 = require("node:crypto");
    init_project_config();
    INSPECT_FAILED = "The site could not be verified. Check the address and the marker file.";
    contractOk = (contract) => contract.synthetic === true && contract.reset === "fresh-browser-context" && (contract.protocol === "readycheck-browser-v1" && contract.persistence === "browser-only" || ["readycheck-static-catalogue-v1", "readycheck-static-invoice-v1"].includes(contract.protocol));
    receiptFor = (url, origin, contract, html) => {
      const bytes = JSON.stringify({ contract, html });
      return { url, sha: (0, import_node_crypto6.createHash)("sha1").update(bytes).digest("hex"), fixtureHash: (0, import_node_crypto6.createHash)("sha256").update(bytes).digest("hex"), origin, synthetic: true, reset: "fresh-browser-context", targetType: "CONTENT_FINGERPRINT" };
    };
  }
});

// forge/src/review/site-token.mjs
async function clearSiteCheck(store4, projectKey) {
  const key = siteCheckKey(projectKey);
  if (!await store4.get(key)) return;
  if (typeof store4.delete === "function") await store4.delete(key);
  else await store4.set(key, { invalidatedAt: (/* @__PURE__ */ new Date()).toISOString() });
}
async function readSiteToken(store4, projectKey, previewUrl) {
  if (!PROJECT.test(projectKey ?? "")) return null;
  let origin;
  try {
    origin = new URL(previewUrl).origin;
  } catch {
    return null;
  }
  const r = await store4.get(siteTokenKey(projectKey));
  return r && validSiteToken(r.token) && r.origin === origin ? r : null;
}
function createSiteTokenService({ store: store4, canAdminister: canAdminister2 = async () => false, previewUrlFor, enabled = anyHostEnabled, newToken = () => "rc1_" + (0, import_node_crypto7.randomBytes)(16).toString("base64url"), clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  const assertKey = (projectKey) => {
    const k = String(projectKey ?? "").trim().toUpperCase();
    if (!PROJECT.test(k)) throw Error("Invalid Jira project key.");
    return k;
  };
  const shown2 = (r) => r ? { token: r.token, origin: r.origin, createdAt: r.createdAt, marker: markerFor(r.token) } : null;
  return {
    available: () => enabled() === true,
    // Read only. The caller decides who may see it (administrators).
    async get(projectKey) {
      if (enabled() !== true) return null;
      const k = assertKey(projectKey);
      return shown2(await readSiteToken(store4, k, await previewUrlFor(k)));
    },
    // Creates the token, or replaces it. The old token stops working at once. Admin only, checked here.
    async create(projectKey, actor) {
      if (!actor) throw Error("Sign in to Jira before updating project settings.");
      const k = assertKey(projectKey);
      if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
      if (enabled() !== true) throw Error("Site tokens are not available on this site yet.");
      await assertPrivacyActive(store4);
      let url;
      try {
        url = validatePreviewUrl(await previewUrlFor(k), { anyHost: true });
      } catch {
        throw Error("Save a preview site before creating a site token.");
      }
      if (isVercelPreview(url)) throw Error("A *.vercel.app site does not need a site token.");
      const token = newToken();
      if (!validSiteToken(token)) throw Error("Site token could not be created.");
      const record = { token, origin: new URL(url).origin, createdAt: clock(), createdBy: actor };
      await store4.set(siteTokenKey(k), record);
      await clearSiteCheck(store4, k);
      if (await previewUrlFor(k) !== url) throw Error("The preview address changed. Create the site token again.");
      return shown2(record);
    }
  };
}
var import_node_crypto7, siteTokenKey, siteCheckKey, PROJECT, markerFor;
var init_site_token = __esm({
  "forge/src/review/site-token.mjs"() {
    import_node_crypto7 = require("node:crypto");
    init_fence();
    init_project_config();
    siteTokenKey = (projectKey) => `site-token-v1:${projectKey}`;
    siteCheckKey = (projectKey) => `site-check-v1:${projectKey}`;
    PROJECT = /^[A-Z][A-Z0-9_]{0,19}$/;
    markerFor = (token) => JSON.stringify({ protocol: "readycheck-browser-v1", synthetic: true, reset: "fresh-browser-context", persistence: "browser-only", owners: [token] });
  }
});

// forge/src/customer/target-check.mjs
function createTargetCheck({ store: store4, inspectLocal, inspectRemote, anyHost = anyHostEnabled }) {
  const outside = (url) => anyHost() === true && !isVercelPreview(url);
  const siteToken = async (projectKey, url) => outside(url) ? (await readSiteToken(store4, projectKey, url))?.token ?? null : null;
  async function verifyTarget(url, binding = {}) {
    if (anyHost() !== true) return inspectLocal(url, {});
    if (isVercelPreview(url)) return inspectLocal(url, { anyHost: true });
    const token = await siteToken(binding.projectKey, url);
    if (!token) {
      console.error("site inspection: no token for this address");
      throw Error(NO_SITE_TOKEN);
    }
    let body;
    try {
      body = await inspectRemote({ projectKey: binding.projectKey, setupRevision: binding.setupRevision, siteToken: token });
    } catch (e) {
      console.error("site inspection call failed:", String(e?.message ?? "").slice(0, 120));
      throw Error(INSPECT_FAILED);
    }
    if (body?.ok !== true && typeof body?.error === "string" && body.error.startsWith("Too many checks")) throw Error(body.error + " Nothing was started.");
    if (body?.ok !== true) console.error("site inspection refused by the browser service");
    return remoteReceipt(body, url);
  }
  return { verifyTarget, siteToken };
}
var NO_SITE_TOKEN;
var init_target_check = __esm({
  "forge/src/customer/target-check.mjs"() {
    init_project_config();
    init_site_token();
    init_target();
    NO_SITE_TOKEN = "This site needs a site token. A Jira admin can create one in ReadyCheck Setup and add it to the marker file. Nothing was started.";
  }
});

// forge/src/customer/runtime.mjs
var runtime_exports = {};
__export(runtime_exports, {
  customerAdmission: () => customerAdmission,
  customerEnabled: () => customerEnabled,
  makeCustomerAdmission: () => makeCustomerAdmission,
  ownRunnerEnabled: () => ownRunnerEnabled,
  ownRunners: () => ownRunners,
  targetCheck: () => targetCheck
});
function makeCustomerAdmission(reviews = review) {
  return createCustomerAdmission({ store, siteToken: targetCheck.siteToken, secrets, review: reviews, projectConfig: createProjectConfigService({ store }), enabled: customerEnabled, runPolicy: () => synchronizedPolicy({ env: process.env, context: (0, import_api.getAppContext)(), fetchPolicy: async () => {
    const r = await (0, import_api.invokeRemote)("readycheck-onboarding", { path: hostedPath("/v1/billing"), method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    if (!r.ok) throw Error("Billing unavailable");
    return r.json();
  } }), ownRunner: { enabled: ownRunnerEnabled, config: (k) => readOwnConfig(store, k), runner: (k) => ownRunners.runner(k) }, verifyTarget: targetCheck.verifyTarget, preflight: async (body) => {
    const r = await (0, import_api.invokeRemote)("readycheck-onboarding", { path: hostedPath("/v1/preflight"), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw Error("Preflight unavailable");
    return r.json();
  }, remote: async (path, body) => {
    const r = await (0, import_api.invokeRemote)("readycheck-onboarding", { path: hostedPath(path), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw Error("Admission not confirmed. Refresh; do not automatically retry.");
    return r.json();
  } });
}
var import_api, import_kvs, store, secrets, customerEnabled, ownRunnerEnabled, runnerSecrets, ownRunners, review, targetCheck, customerAdmission;
var init_runtime = __esm({
  "forge/src/customer/runtime.mjs"() {
    init_remote_path();
    init_billing_policy();
    import_api = require("@forge/api");
    import_kvs = require("@forge/kvs");
    init_service();
    init_project_config();
    init_admission();
    init_service2();
    init_domain();
    init_target();
    init_target_check();
    store = { get: (k) => import_kvs.kvs.get(k), set: (k, v) => import_kvs.kvs.set(k, v), create: (k, v, o) => import_kvs.kvs.set(k, v, { keyPolicy: "FAIL_IF_EXISTS", ...o?.ttlSeconds ? { ttl: { unit: "SECONDS", value: o.ttlSeconds } } : {} }) };
    secrets = { get: (k) => import_kvs.kvs.getSecret(k), create: (k, v) => import_kvs.kvs.setSecret(k, v, { keyPolicy: "FAIL_IF_EXISTS" }) };
    customerEnabled = () => process.env.READYCHECK_CUSTOMER_ENABLED === "true";
    ownRunnerEnabled = () => process.env.READYCHECK_OWN_RUNNER_ENABLED === "true";
    runnerSecrets = { get: (k) => import_kvs.kvs.getSecret(k), create: (k, v) => import_kvs.kvs.setSecret(k, v, { keyPolicy: "FAIL_IF_EXISTS" }), delete: (k) => import_kvs.kvs.deleteSecret(k) };
    ownRunners = createOwnRunnerService({ store, secrets: runnerSecrets });
    review = createReviewService({ store, canEdit: async () => false, executionMode: () => process.env.READYCHECK_EXECUTION_MODE ?? "REVIEW_ONLY", readIssue: async (id) => {
      if (!/^\d+$/.test(String(id))) throw Error("Invalid issue");
      const r = await (0, import_api.asApp)().requestJira(import_api.route`/rest/api/3/issue/${id}?fields=summary,description,status,project`);
      if (!r.ok) throw Error("Jira issue unavailable");
      const i = await r.json();
      return { id: i.id, key: i.key, projectKey: i.fields.project.key, title: i.fields.summary, description: flatten(i.fields.description), status: i.fields.status.name };
    } });
    targetCheck = createTargetCheck({ store, inspectLocal: (url, options) => inspectTarget(url, { fetcher: import_api.fetch, ...options }), inspectRemote: async (body) => {
      const r = await (0, import_api.invokeRemote)("readycheck-onboarding", { path: hostedPath("/v1/inspect"), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw Error("Inspection unavailable");
      return r.json();
    } });
    customerAdmission = makeCustomerAdmission();
  }
});

// forge/src/mcp/backend.js
var backend_exports = {};
__export(backend_exports, {
  context: () => context,
  explain: () => explain,
  projectReadiness: () => projectReadiness,
  suggestChecks: () => suggestChecks
});
module.exports = __toCommonJS(backend_exports);
var import_api7 = require("@forge/api");
var import_kvs7 = require("@forge/kvs");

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

// forge/src/privacy/reporting.mjs
var import_node_crypto = require("node:crypto");
var WEEK2 = 7 * 864e5;
var account = /^[A-Za-z0-9:-]{1,128}$/;
var reportKey = (id) => "privacy-report-v1:" + (0, import_node_crypto.createHash)("sha256").update(id).digest("hex");
function structuredSubjects(value) {
  const ids = /* @__PURE__ */ new Set();
  const visit = (v) => {
    if (!v || typeof v !== "object") return;
    if (v.type === "mention" && typeof v.attrs?.id === "string" && v.attrs.id !== "unknown" && account.test(v.attrs.id)) ids.add(v.attrs.id);
    for (const x of Object.values(v)) if (typeof x === "object") visit(x);
  };
  visit(value);
  return [...ids].sort();
}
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
function createPersonalDataReporter({ store: store4, list, report, now = Date.now, enabled = () => false }) {
  return { async run() {
    if (!enabled()) return { state: "DISABLED", reported: 0 };
    const throttle = await store4.get("privacy-report-throttle-v1");
    if (throttle?.until > now()) return { state: "BACKOFF", reported: 0 };
    if (store4.create) {
      try {
        await store4.create("privacy-report-lock-v1:" + Math.floor(now() / 36e5), { at: new Date(now()).toISOString() });
      } catch {
        return { state: "ALREADY_SCHEDULED", reported: 0 };
      }
    }
    const rows = await list();
    if (!Array.isArray(rows) || rows.length > 1e4) throw Error("Privacy inventory incomplete");
    const inventory = personalDataInventory(rows), due = [];
    for (const a of inventory.accounts) {
      const state = await store4.get(reportKey(a.accountId));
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
      await store4.set("privacy-report-throttle-v1", { until: now() + retryDelay(e?.headers?.get?.("Retry-After"), now()) });
      return { state: "RETRY_LATER", reported: 0 };
    }
    if (!Array.isArray(updates) || updates.some((u) => !due.some((a) => a.accountId === u.accountId) || !["closed", "updated"].includes(u.status)) || new Set(updates.map((u) => u.accountId)).size !== updates.length) throw Error("Invalid privacy response");
    for (const u of updates) await store4.set(reportKey(u.accountId), { accountId: u.accountId, action: u.status, receivedAt: new Date(now()).toISOString(), state: "ERASURE_REQUIRED" });
    for (const a of due) if (!updates.some((u) => u.accountId === a.accountId)) await store4.set(reportKey(a.accountId), { accountId: a.accountId, oldestRetrievedAt: a.updatedAt, nextReportAt: Number.isSafeInteger(cycleMs) && cycleMs > 0 ? now() + cycleMs : null, state: Number.isSafeInteger(cycleMs) && cycleMs > 0 ? "REPORTED" : "CYCLE_REVIEW_REQUIRED", cycleSource });
    await store4.set("privacy-report-summary-v1", { at: new Date(now()).toISOString(), reported: due.length, pendingActions: updates.length, cycleSource, unresolved: inventory.unresolved.length });
    return { state: updates.length ? "ERASURE_REQUIRED" : Number.isSafeInteger(cycleMs) && cycleMs > 0 ? "REPORTED" : "CYCLE_REVIEW_REQUIRED", reported: due.length, unresolved: inventory.unresolved.length };
  } };
}

// forge/src/review/backend.js
init_remote_path();

// forge/src/review/hosted-setup.mjs
init_fence();
init_project_config();
async function statusForTarget(config, read) {
  const target = await config;
  if (target?.unavailable) return { state: "SETUP_UNCONFIRMED" };
  if (target?.executionMode === "OWN_RUNNER") return { state: "PRIVATE" };
  try {
    return await read();
  } catch {
    return { state: "SETUP_UNCONFIRMED" };
  }
}
function createHostedSetup({ store: store4, projectConfig: projectConfig4, remote, enabled = () => false, prepareCallback: prepareCallback2, now = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  const key = (project, n) => `hosted-setup-v1:${project}:${n}`;
  async function history(project) {
    if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(project ?? "")) throw Error("Invalid project");
    const entries = [];
    for (let n = 1; n <= 100; n++) {
      const record = await store4.get(key(project, n));
      if (!record) break;
      entries.push(record);
    }
    return entries;
  }
  async function status(project) {
    const records = await history(project), last = records.at(-1);
    let state = "NOT_CONNECTED";
    if (enabled() !== true) state = "UNAVAILABLE";
    else if (last) {
      try {
        let timer, current;
        try {
          current = await Promise.race([remote("/v1/status", { projectKey: project }), new Promise((resolve) => {
            timer = setTimeout(() => resolve(null), 5e3);
          })]);
        } finally {
          clearTimeout(timer);
        }
        const allowed = ["CONNECTED_PAUSED", "DISCONNECTED", "REVOKED", "NOT_CONNECTED"];
        state = allowed.includes(current?.state) && current.executionEnabled === false && current.approvalRequired === true && current.remainingRuns === 0 ? current.state : "SETUP_UNCONFIRMED";
        if (state === "CONNECTED_PAUSED" && current.setupRevision !== last.revision) state = "SETUP_UNCONFIRMED";
        if (state === "CONNECTED_PAUSED" && current.previewUrl !== (await projectConfig4.get(project)).defaultPreviewUrl) state = "PREVIEW_CHANGED";
      } catch {
        state = "SETUP_UNCONFIRMED";
      }
    }
    return { state, executionEnabled: false, approvalRequired: true, remainingRuns: 0 };
  }
  async function change(project, actor, disconnect = false) {
    await assertPrivacyActive(store4);
    if (enabled() !== true) throw Error("Connecting to ReadyCheck's browser is not available on this site yet. Your preview is saved; browser checks stay paused.");
    if ((await projectConfig4.permissions(project, actor)).canConfigure !== true) throw Error("You need to be a Jira administrator and an administrator of this project to do this.");
    const cfg = await projectConfig4.get(project);
    const preview = disconnect ? "" : validatePreviewUrl(cfg.defaultPreviewUrl);
    if (preview && new URL(preview).search) throw Error("Use a preview URL without query parameters.");
    const entries = await history(project);
    if (entries.length >= 100) throw Error("Setup history limit reached.");
    const revision = entries.length + 1;
    await store4.create(key(project, revision), { revision, actor, retrievedAt: now(), operation: disconnect ? "DISCONNECT" : "CONNECT" });
    if ((await projectConfig4.permissions(project, actor)).canConfigure !== true) throw Error("Administrator access changed.");
    if (!disconnect && (await projectConfig4.get(project)).defaultPreviewUrl !== cfg.defaultPreviewUrl) throw Error("Preview changed. Save it again before connecting.");
    const response = await remote(disconnect ? "/v1/disconnect" : "/v1/provision", { projectKey: project, setupRevision: revision, ...disconnect ? {} : { previewUrl: preview, ...prepareCallback2 ? { callback: await prepareCallback2(project, revision) } : {} } });
    if (response?.state !== (disconnect ? "DISCONNECTED" : "CONNECTED_PAUSED") || response.executionEnabled !== false || response.approvalRequired !== true || response.remainingRuns !== 0 || response.setupRevision !== revision) throw Error("ReadyCheck's browser did not confirm the change. Browser checks stay paused. Refresh, then try again.");
    await store4.create(key(project, revision) + ":result", { state: response.state });
    return status(project);
  }
  return { status, connect: (p, a) => change(p, a), disconnect: (p, a) => change(p, a, true) };
}

// forge/src/review/backend.js
init_runtime();

// forge/src/review/ai-draft.mjs
var import_node_crypto9 = require("node:crypto");
init_fence();
init_check_shapes();
init_ticket_draft();

// forge/src/review/site-check.mjs
var import_node_crypto8 = require("node:crypto");
init_fence();
init_project_config();
init_site_token();
init_target();
var SITE_VERIFIED = "Site verified. The marker file and token are in place.";
var SITE_VERIFIED_VERCEL = "Site verified. The marker file is in place.";
var SITE_DYNAMIC_APP = "This preview loads external script files (such as React, Next.js, or Vue). ReadyCheck\u2019s hosted browser supports static HTML previews only \u2014 switch to Your own runner in Setup.";
var CHECK_RATE_LIMITED = "Too many checks of this site were asked for in the last hour. Try again later.";
var CONNECT_FIRST = "Connect ReadyCheck's browser first, then check the site.";
var CHECK_CHANGED = "The preview or the token changed. Check the site again.";
var PROJECT2 = /^[A-Z][A-Z0-9_]{0,19}$/;
var tokenRef = (token) => (0, import_node_crypto8.createHash)("sha256").update(String(token)).digest("hex").slice(0, 16);
async function hostedRevision(store4, projectKey) {
  for (let n = 1; n <= 100; n++) {
    if (!await store4.get(`hosted-setup-v1:${projectKey}:${n}`)) {
      const last = n > 1 ? await store4.get(`hosted-setup-v1:${projectKey}:${n - 1}`) : null;
      return last?.operation === "CONNECT" ? n - 1 : null;
    }
  }
  return null;
}
async function readSiteCheck(store4, projectKey, previewUrl) {
  if (!PROJECT2.test(projectKey ?? "")) return null;
  let origin;
  try {
    origin = new URL(previewUrl).origin;
  } catch {
    return null;
  }
  const vercel = isVercelPreview(previewUrl), token = vercel ? null : await readSiteToken(store4, projectKey, previewUrl);
  const r = await store4.get(siteCheckKey(projectKey));
  const current = Boolean(r) && typeof r.ok === "boolean" && r.origin === origin && (vercel ? r.tokenRef === void 0 : Boolean(token) && r.tokenRef === tokenRef(token.token));
  return { hasToken: Boolean(token), ok: current ? r.ok : null, at: current ? r.at : null, origin };
}
function createSiteCheckService({ store: store4, canAdminister: canAdminister2 = async () => false, previewUrlFor, verifyTarget, connectionFor = (k) => hostedRevision(store4, k), clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  const assertKey = (projectKey) => {
    const k = String(projectKey ?? "").trim().toUpperCase();
    if (!PROJECT2.test(k)) throw Error("Invalid Jira project key.");
    return k;
  };
  return {
    // Read only.
    async view(projectKey) {
      const k = assertKey(projectKey);
      return readSiteCheck(store4, k, await previewUrlFor(k));
    },
    // Admin only, checked here. Always the saved preview address: the page sends no address.
    async check(projectKey, actor) {
      if (!actor) throw Error("Sign in to Jira before checking the site.");
      const k = assertKey(projectKey);
      if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to check the site.");
      await assertPrivacyActive(store4);
      const url = await previewUrlFor(k);
      let origin;
      try {
        origin = new URL(url).origin;
      } catch {
        throw Error("Save a preview site before checking it.");
      }
      const vercel = isVercelPreview(url), token = vercel ? null : await readSiteToken(store4, k, url);
      let setupRevision;
      if (!vercel) {
        setupRevision = await connectionFor(k);
        if (!setupRevision) return { ok: false, text: CONNECT_FIRST };
      }
      let ok = false, dynamicApp = false;
      try {
        await verifyTarget(url, { projectKey: k, setupRevision });
        ok = true;
      } catch (e) {
        const msg = String(e?.message ?? "");
        if (msg.startsWith("Too many checks")) return { ok: false, text: CHECK_RATE_LIMITED };
        if (vercel && /self-contained static synthetic previews only/i.test(msg)) dynamicApp = true;
      }
      if (await previewUrlFor(k) !== url || !vercel && ((await readSiteToken(store4, k, url))?.token ?? null) !== (token?.token ?? null)) return { ok: false, text: CHECK_CHANGED };
      const record = { ok, at: clock(), origin, ...token ? { tokenRef: tokenRef(token.token) } : {} };
      await store4.set(siteCheckKey(k), record);
      return { ok, text: ok ? vercel ? SITE_VERIFIED_VERCEL : SITE_VERIFIED : dynamicApp ? SITE_DYNAMIC_APP : INSPECT_FAILED, check: { hasToken: Boolean(token), ok, at: record.at, origin } };
    }
  };
}

// forge/src/review/ai-draft.mjs
init_project_config();
init_service();

// forge/src/shared/draft-grounding.mjs
init_check_shapes();
var N = "Criterion \\d{1,2}: ";
var Q = '"[^"\\n]{1,300}"';
var DRAFT_QUESTION_PATTERNS = Object.freeze([
  N + "what exact words should a check look for\\?",
  N + "what exact words should the start page show\\?",
  N + `the start page does not show ${Q}\\. Where should it appear\\?`,
  N + "what exact words must never show\\?",
  N + "which words on the start page show where the click starts\\?",
  N + `the start page has no control named ${Q}\\. Which control should be clicked\\?`,
  N + "which control on the start page should be clicked\\?",
  `After clicking ${Q}, what new words should show\\? ${Q} is already on the start page\\.`,
  `After clicking ${Q}, what exact words should show\\?`,
  N + `two clicks start from ${Q}\\. Which one should be checked\\?`,
  N + "which words on the start page show where the typing starts\\?",
  N + "which field on the start page should be typed into\\?",
  N + `what exact value should be typed into ${Q}\\?`,
  `After typing into ${Q}, what new words should show\\? ${Q} is already on the start page\\.`,
  `After typing into ${Q}, what exact words should show\\?`
].map((p) => new RegExp("^" + p + "$")));
var isDraftQuestion = (v) => typeof v === "string" && v.length <= 700 && DRAFT_QUESTION_PATTERNS.some((r) => r.test(v));

// forge/src/review/ai-draft.mjs
var DRAFT_KINDS = ["SEE", "NOT_SEE", "CLICK_THEN_SEE", "FILL_THEN_SEE"];
var AI_DRAFT_AGENT = "ReadyCheck draft (Claude Sonnet)";
var AI_DRAFT_MARK = "AI_DRAFT";
var DRAFTS_PER_VERSION = 3;
var DRAFTS_PER_SITE = 10;
var PENDING_MS = 10 * 6e4;
var COMPLETE_MS = 15 * 6e4;
var LEASE_SLOTS = 6;
var aiDraftEnabled = () => typeof process !== "undefined" && process?.env?.READYCHECK_AI_DRAFT_ENABLED === "true";
var pointerKey = (id) => `ai-draft-v1:${id}`;
var leaseKey = (id, sourceHash, n) => `ai-draft-lease-v1:${id}:${sourceHash}:${n}`;
var siteSlotKey = (k) => `ai-draft-site-v1:${k}`;
var sha2 = (v) => (0, import_node_crypto9.createHash)("sha256").update(String(v)).digest("hex");
var ISSUE = /^\d{1,18}$/;
var TOKEN2 = /^[a-f0-9]{64}$/;
var PROJECT3 = /^[A-Z][A-Z0-9_]{0,19}$/;
var DRAFT_REASONS = Object.freeze({
  SITE_UNAVAILABLE: "ReadyCheck's browser could not open the preview start page. Check the site in Setup, then try again.",
  SITE_BUSY: "Another check was using the preview site. Try again in a few minutes.",
  MODEL_UNAVAILABLE: "The draft could not be made this time. Try again later.",
  MODEL_OUTPUT_INVALID: "The draft could not be made this time. Try again later.",
  CONNECTION_CHANGED: "The project's connection to ReadyCheck's browser changed. Refresh and try again.",
  DRAFT_DISABLED: "AI draft checks are paused on ReadyCheck's browser. Try again later.",
  DRAFT_RATE_LIMITED: "Too many drafts were asked for on this site in the last hour. Try again later.",
  DRAFT_BUSY: "ReadyCheck's browser is busy with other drafts. Try again in a few minutes.",
  UNREACHABLE: "ReadyCheck's browser could not be reached. Try again in a few minutes.",
  TIMED_OUT: "ReadyCheck's browser did not answer in time. Try again.",
  DRAFT_TOO_LARGE: "The preview page or the ticket was too long to draft from. Shorten the acceptance criteria, then try again.",
  SUGGESTION_WAITING: "A coding agent's suggestion is waiting. Save or edit those checks first.",
  NO_CHECKS: "No check could be matched to the preview page. Add the exact words the page should show to the acceptance criteria, then try again."
});
var AVAILABILITY_REASONS = Object.freeze({
  CONNECT: "Connect this project to ReadyCheck\u2019s browser in Setup first.",
  SITE: "Verify your site in Setup first.",
  USED_VERSION: `This version of the ticket has had its ${DRAFTS_PER_VERSION} AI drafts. Change the ticket, or write the checks yourself.`,
  USED_SITE: `This Jira site has used its ${DRAFTS_PER_SITE} AI drafts.`,
  SUGGESTION: "A coding agent\u2019s suggestion is waiting. Save or edit those checks first.",
  UNKNOWN: "AI drafts could not be checked just now. Refresh to try again."
});
var REFUSED = /* @__PURE__ */ new Set(["DRAFT_DISABLED", "DRAFT_RATE_LIMITED", "DRAFT_BUSY", "CONNECTION_CHANGED", "UNREACHABLE", "DRAFT_TOO_LARGE", "SITE_BUSY"]);
var reasonOf = (code) => DRAFT_REASONS[code] ?? DRAFT_REASONS.MODEL_UNAVAILABLE;
function draftCriteriaOf(issue) {
  const { criteria, sources, ticketCriteria } = draftChecksFromTicket(String(issue?.description ?? ""));
  const exact = sources.filter((_, i) => parseCheck(criteria[i]).kind !== "FREE_TEXT");
  const out = [];
  for (const line of [...exact, ...ticketCriteria]) {
    const t = cleanText(line).slice(0, 300);
    if (t && !out.includes(t)) out.push(t);
  }
  return out.slice(0, MAX_CHECKS);
}
function revalidateDraft(result, lease) {
  const ticket = [lease.summary, ...lease.criteria].filter((t) => typeof t === "string").map(cleanText).filter(Boolean);
  const inTicket = (s) => ticket.some((t) => t.includes(s));
  const checks = [], questions = [], seen = /* @__PURE__ */ new Set();
  for (const c of Array.isArray(result?.checks) ? result.checks.slice(0, MAX_CHECKS) : []) {
    if (!c || !DRAFT_KINDS.includes(c.kind) || typeof c.text !== "string" || !Number.isInteger(c.criterion) || c.criterion < 1 || c.criterion > lease.criteria.length) continue;
    let check;
    try {
      check = normaliseCheck({ kind: c.kind, text: c.text });
    } catch {
      continue;
    }
    if (check.text !== c.text || seen.has(check.text)) continue;
    const p = parseCheck(check.text);
    if (p.kind !== c.kind) continue;
    if (["CLICK_THEN_SEE", "FILL_THEN_SEE", "NOT_SEE"].includes(p.kind) && !inTicket(p.see)) continue;
    if (p.kind === "FILL_THEN_SEE" && p.value && !inTicket(p.value)) continue;
    seen.add(check.text);
    checks.push({ kind: check.kind, text: check.text, source: lease.criteria[c.criterion - 1] });
  }
  for (const raw of Array.isArray(result?.openQuestions) ? result.openQuestions.slice(0, 8) : []) {
    if (typeof raw !== "string" || raw.length > 700) continue;
    const t = cleanText(raw);
    if (isDraftQuestion(t) && !questions.includes(t)) questions.push(t);
  }
  const order = { SEE: 0, CLICK_THEN_SEE: 1, FILL_THEN_SEE: 2, NOT_SEE: 3 };
  return { checks: checks.map((c, i) => ({ c, i })).sort((a, b) => order[a.c.kind] - order[b.c.kind] || a.i - b.i).map((x) => x.c), openQuestions: questions };
}
function createAiDraftService({ store: store4, review: review3 = null, enabled = aiDraftEnabled, remote = null, previewUrlFor = null, siteToken = async () => null, connectionFor = (k) => hostedRevision(store4, k), siteCheck = (k, url) => readSiteCheck(store4, k, url), currentSourceHash = null, now = Date.now, newToken = () => (0, import_node_crypto9.randomBytes)(32).toString("hex") }) {
  const iso = () => new Date(now()).toISOString();
  async function latest(issueId) {
    const pointer = await store4.get(pointerKey(issueId));
    if (!pointer || typeof pointer.sourceHash !== "string" || !Number.isInteger(pointer.n)) return null;
    const key = leaseKey(issueId, pointer.sourceHash, pointer.n), lease = await store4.get(key);
    return lease ? { key, lease, result: await store4.get(key + ":result") } : null;
  }
  async function usedForVersion(issueId, sourceHash) {
    let used = 0, next = null;
    for (let n = 1; n <= LEASE_SLOTS; n++) {
      const lease = await store4.get(leaseKey(issueId, sourceHash, n));
      if (!lease) {
        next = n;
        break;
      }
      const result = await store4.get(leaseKey(issueId, sourceHash, n) + ":result");
      if (!(result?.state === "FAILED" && result.refused === true)) used++;
    }
    return { used, next };
  }
  async function siteUsed() {
    let used = 0;
    for (let k = 1; k <= DRAFTS_PER_SITE; k++) if (await store4.get(siteSlotKey(k))) used++;
    return used;
  }
  async function claimSiteSlot() {
    for (let k = 1; k <= DRAFTS_PER_SITE; k++) {
      if (await store4.get(siteSlotKey(k))) continue;
      try {
        await store4.create(siteSlotKey(k), { at: iso() });
        return k;
      } catch {
      }
    }
    return null;
  }
  const releaseSiteSlot = async (k) => {
    if (k && typeof store4.delete === "function") await store4.delete(siteSlotKey(k)).catch(() => {
    });
  };
  function view(found, sourceHash) {
    if (!found) return { state: "none" };
    const { lease, result } = found, base = { at: lease.at, stale: lease.sourceHash !== sourceHash };
    if (result?.state === "READY") return { ...base, state: "ready", checks: result.checks ?? 0, questions: result.questions ?? 0 };
    if (result?.state === "FAILED") return { ...base, state: "failed", reason: reasonOf(result.code) };
    if (now() - lease.startedAt > PENDING_MS) return { ...base, state: "failed", reason: DRAFT_REASONS.TIMED_OUT };
    return { ...base, state: "pending" };
  }
  async function availability(state, left) {
    if (state.canEdit !== true) return { blocked: "EDIT" };
    const projectKey = state.issue.projectKey ?? String(state.issue.key).split("-")[0];
    if (!await connectionFor(projectKey)) return { blocked: "CONNECT", blockedReason: AVAILABILITY_REASONS.CONNECT };
    const previewUrl = previewUrlFor ? await previewUrlFor(projectKey) : null;
    if (!isVercelPreview(previewUrl) && (await siteCheck(projectKey, previewUrl))?.ok !== true) return { blocked: "SITE", blockedReason: AVAILABILITY_REASONS.SITE };
    if (!draftCriteriaOf(state.issue).length) return { blocked: "CRITERIA" };
    if (await waitingAgentSuggestion(state.issue.id, state.sourceHash)) return { blocked: "SUGGESTION", blockedReason: AVAILABILITY_REASONS.SUGGESTION };
    if (left.leftForVersion <= 0) return { blocked: "USED_VERSION", blockedReason: AVAILABILITY_REASONS.USED_VERSION };
    if (left.leftForSite <= 0) return { blocked: "USED_SITE", blockedReason: AVAILABILITY_REASONS.USED_SITE };
    return { blocked: null };
  }
  async function status(id, loaded = null) {
    if (enabled() !== true) return { enabled: false };
    const state = loaded ?? await review3.load(id);
    const { used } = await usedForVersion(state.issue.id, state.sourceHash);
    const left = { leftForVersion: Math.max(0, DRAFTS_PER_VERSION - used), leftForSite: Math.max(0, DRAFTS_PER_SITE - await siteUsed()) };
    const access = await availability(state, left).catch(() => ({ blocked: "UNKNOWN", blockedReason: AVAILABILITY_REASONS.UNKNOWN }));
    return { enabled: true, ...view(await latest(state.issue.id), state.sourceHash), ...left, available: access.blocked === null, ...access };
  }
  async function request(id, actor) {
    if (enabled() !== true) throw Error("AI draft checks are not available on this site yet.");
    if (!actor) throw Error("Sign in to Jira before asking for a draft.");
    await assertPrivacyActive(store4);
    const state = await review3.load(id);
    if (state.canEdit !== true) throw Error("You need Edit Issues permission on this ticket to ask for a draft. Nothing was started.");
    const issueId = state.issue.id, projectKey = state.issue.projectKey ?? String(state.issue.key).split("-")[0];
    const setupRevision = await connectionFor(projectKey);
    if (!setupRevision) throw Error("Connect this project to ReadyCheck's browser in Setup first. Nothing was started.");
    const previewUrl = await previewUrlFor(projectKey);
    if (!isVercelPreview(previewUrl) && (await siteCheck(projectKey, previewUrl))?.ok !== true) throw Error("Check the preview site in ReadyCheck Setup first. A draft is only made from a verified site. Nothing was started.");
    const criteria = draftCriteriaOf(state.issue);
    if (!criteria.length) throw Error("Add acceptance criteria to the ticket first. Nothing was started.");
    const summary = cleanText(state.issue.title ?? "").slice(0, 255);
    if (await waitingAgentSuggestion(issueId, state.sourceHash)) throw Error(DRAFT_REASONS.SUGGESTION_WAITING + " Nothing was started.");
    const current = await latest(issueId);
    if (current && !current.result && now() - current.lease.startedAt <= PENDING_MS) throw Error("A draft is already being made for this ticket. Wait for it to finish.");
    const { used, next } = await usedForVersion(issueId, state.sourceHash);
    if (used >= DRAFTS_PER_VERSION || !next) throw Error(`This version of the ticket has had its ${DRAFTS_PER_VERSION} drafts. Change the ticket, or write the checks yourself.`);
    await assertPrivacyActive(store4);
    const slot = await claimSiteSlot();
    if (!slot) throw Error(`This Jira site has used its ${DRAFTS_PER_SITE} AI drafts.`);
    const token = newToken(), key = leaseKey(issueId, state.sourceHash, next);
    const lease = { issueId, projectKey, setupRevision, sourceHash: state.sourceHash, n: next, siteSlot: slot, tokenHash: sha2(token), criteria, summary, actor, at: iso(), startedAt: now() };
    try {
      await store4.create(key, lease);
    } catch {
      await releaseSiteSlot(slot);
      throw Error("Another draft started at the same time. Refresh the panel.");
    }
    await store4.set(pointerKey(issueId), { sourceHash: state.sourceHash, n: next, at: lease.at });
    let reply = null;
    try {
      const st = await siteToken(projectKey, previewUrl);
      reply = await remote("/v1/draft", { projectKey, setupRevision, issueId, leaseToken: token, criteria, summary, ...st ? { siteToken: st } : {} });
    } catch {
      reply = { accepted: false, code: "UNREACHABLE" };
    }
    if (reply?.accepted !== true) {
      const code = REFUSED.has(reply?.code) ? reply.code : "UNREACHABLE";
      try {
        await store4.create(key + ":result", { state: "FAILED", code, refused: true, at: iso() });
        await releaseSiteSlot(slot);
      } catch {
      }
    }
    return status(id);
  }
  async function waitingAgentSuggestion(issueId, sourceHash) {
    const saved = await store4.get(suggestionKey(issueId));
    return Boolean(saved && Array.isArray(saved.checks) && saved.checksFrom !== AI_DRAFT_MARK && saved.sourceHash === sourceHash);
  }
  async function leaseFor({ issueId, leaseToken, projectKey, setupRevision }, windowMs) {
    if (enabled() !== true) throw Error("AI draft checks are disabled");
    if (!ISSUE.test(issueId ?? "") || !TOKEN2.test(leaseToken ?? "") || !PROJECT3.test(projectKey ?? "") || !Number.isInteger(setupRevision)) throw Error("Invalid draft lease");
    const found = await latest(issueId);
    const hash4 = Buffer.from(sha2(leaseToken), "hex");
    if (!found || !TOKEN2.test(found.lease.tokenHash ?? "") || !(0, import_node_crypto9.timingSafeEqual)(hash4, Buffer.from(found.lease.tokenHash, "hex"))) throw Error("Unknown or replaced draft lease");
    if (found.lease.projectKey !== projectKey || found.lease.setupRevision !== setupRevision) throw Error("Draft lease belongs to another connection");
    if (now() - found.lease.startedAt > windowMs) throw Error("Draft lease expired");
    return found;
  }
  async function authorize(args) {
    const { key, lease, result } = await leaseFor(args, PENDING_MS);
    if (result) throw Error("Draft already answered");
    if (currentSourceHash && await currentSourceHash(lease.issueId) !== lease.sourceHash) throw Error("The ticket changed");
    return { authorized: true, issueId: lease.issueId, draftId: sha2(key + ":" + lease.tokenHash), criteria: lease.criteria, summary: lease.summary };
  }
  async function complete(args) {
    const { key, lease, result: previous } = await leaseFor(args, COMPLETE_MS);
    if (previous) return { issueId: lease.issueId, state: previous.state };
    const input = args.result;
    await assertPrivacyActive(store4);
    if (input?.outcome === "READY") {
      const { checks, openQuestions } = revalidateDraft(input, lease);
      if (await waitingAgentSuggestion(lease.issueId, lease.sourceHash)) {
        await store4.create(key + ":result", { state: "FAILED", code: "SUGGESTION_WAITING", at: iso() });
        return { issueId: lease.issueId, state: "FAILED" };
      }
      if (!checks.length && !openQuestions.length) {
        await store4.create(key + ":result", { state: "FAILED", code: "NO_CHECKS", at: iso() });
        return { issueId: lease.issueId, state: "FAILED" };
      }
      await store4.create(key + ":result", { state: "READY", checks: checks.length, questions: openQuestions.length, at: iso() });
      await store4.set(suggestionKey(lease.issueId), { checks, agent: AI_DRAFT_AGENT, checksFrom: AI_DRAFT_MARK, openQuestions, ...lease.actor ? { actor: lease.actor } : {}, at: iso(), sourceHash: lease.sourceHash });
      return { issueId: lease.issueId, state: "READY" };
    }
    const code = typeof input?.code === "string" && Object.hasOwn(DRAFT_REASONS, input.code) ? input.code : "MODEL_UNAVAILABLE";
    const refused = REFUSED.has(code);
    await store4.create(key + ":result", { state: "FAILED", code, ...refused ? { refused: true } : {}, at: iso() });
    if (refused) await releaseSiteSlot(lease.siteSlot);
    return { issueId: lease.issueId, state: "FAILED" };
  }
  return { request, status, authorize, complete };
}

// forge/src/review/backend.js
init_service2();

// forge/src/execution/judge-request.mjs
function createJudgeRequest({ store: store4, review: review3, mission, configuration, fetcher }) {
  const config = () => {
    const p = configuration();
    if (p.enabled !== true || !/^[-\w]+\/[-\w]+$/.test(p.repository ?? "") || !/^[-\w]+\.ya?ml$/.test(p.workflow ?? "") || !["main", "readycheck-sonnet-bounded-test"].includes(p.ref) || !/^[a-f0-9]{40}$/.test(p.build ?? "") || !p.token) throw Error("Running on GitHub Actions is not set up for this site. Nothing was started.");
    return p;
  };
  async function request(id, input, actor, siteId) {
    const p = config();
    if (!p.siteId || siteId !== p.siteId) throw Error("This Jira site is not set up to run on GitHub Actions. Nothing was started.");
    if (String(id) !== p.issueId) throw Error("This ticket is not set up to run on GitHub Actions. Nothing was started.");
    if (!actor) throw Error("Sign in to Jira first.");
    const state = await review3.load(id);
    if (!state.canEdit) throw Error("You need the Edit Issues permission on this ticket to start a run.");
    if (input.confirm !== true || input.revision !== state.revision || input.version !== state.current?.mission.version || input.sourceHash !== state.sourceHash) throw Error("The checks changed, or the run was not confirmed. Refresh, read the approved checks and start the run again.");
    const approved = await mission(id);
    if (!approved.execution.enabled || approved.execution.remaining < 1) throw Error("Browser checks are paused or no runs are left on this site. Nothing was started.");
    if (p.repeatOf) {
      const prior = approved.execution.jobs.find((j) => j.id === p.repeatOf);
      if (!/^[a-f0-9]{64}$/.test(p.repeatOf) || !prior || prior.status !== "COMPLETED" || prior.result?.verdict !== "INCONCLUSIVE" || prior.missionVersion !== approved.mission.version || prior.approvalRevision !== approved.approval.revision || prior.build !== p.build) throw Error("A repeat run is only allowed for the same approved checks and build after an inconclusive result. Nothing was started.");
    }
    const options = { redirect: "error", signal: AbortSignal.timeout(15e3), headers: { Authorization: "Bearer " + p.token, Accept: "application/vnd.github+json", "Content-Type": "application/json" } };
    const repo = await fetcher("https://api.github.com/repos/" + p.repository, options);
    if (!repo.ok || (await repo.json()).private !== false) throw Error("Only a verified public repository may host the free judge workflow.");
    await store4.create(`judge-dispatch-v1:${id}:${state.revision}:${p.build}${p.repeatOf ? `:repeat:${p.repeatOf}` : ""}`, { actor, retrievedAt: (/* @__PURE__ */ new Date()).toISOString(), revision: state.revision, missionVersion: input.version, build: p.build });
    const fresh = await mission(id);
    if (fresh.approval.revision !== approved.approval.revision || fresh.mission.version !== approved.mission.version) throw Error("The approval changed while the run was being requested, so it was stopped. This request still counts and is not retried.");
    const latest = config();
    if (["repository", "workflow", "ref", "build", "siteId", "issueId", "repeatOf"].some((k) => latest[k] !== p[k]) || !fresh.execution.enabled || fresh.execution.remaining < 1) throw Error("The run settings changed, or browser checks were paused, while the run was being requested. Nothing was started.");
    const r = await fetcher(`https://api.github.com/repos/${p.repository}/actions/workflows/${p.workflow}/dispatches`, { ...options, signal: AbortSignal.timeout(15e3), method: "POST", body: JSON.stringify({ ref: p.ref, inputs: { missionVersion: approved.mission.version, approvalRevision: String(approved.approval.revision), build: p.build } }) });
    if (r.status !== 204) throw Error("GitHub did not confirm that the run started. It is not retried automatically. Refresh before trying again.");
    return { status: "REQUESTED", revision: approved.approval.revision, missionVersion: approved.mission.version, build: p.build, message: "The run was requested. The approval and the run limit are checked again before it starts. Refresh to see the result." };
  }
  return { request, available: (siteId) => {
    try {
      const p = config();
      return !!p.siteId && p.siteId === siteId;
    } catch {
      return false;
    }
  } };
}

// runner/integration/github-vercel.mjs
var block = (reason) => ({ status: "BLOCKED", reason });
function selectPullRequest(prs, { repository, issueKey: issueKey2 }) {
  const key = issueKey2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const boundary = new RegExp(`(^|[^A-Z0-9])${key}(?=$|[^A-Z0-9])`, "i");
  const matches = prs.filter((p) => p.state === "open" && p.base?.repo?.full_name === repository && p.head?.repo?.full_name === repository && boundary.test(p.head.ref));
  if (matches.length !== 1) return block(matches.length ? "Multiple open PRs match this issue" : "No open same-repository PR matches this issue");
  if (!/^[a-f0-9]{40}$/.test(matches[0].head.sha)) return block("Invalid PR commit SHA");
  return { status: "RESOLVED", pr: matches[0] };
}
function selectVercelPreview(pr, deployments, statuses, { repository, projectName }) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(projectName ?? "")) return block("Configure the exact Vercel project name");
  const candidates = [];
  for (const d of deployments) {
    if (d.sha !== pr.head.sha || ![pr.head.ref, pr.head.sha].includes(d.ref) || d.production_environment !== false || String(d.environment).toLowerCase() !== "preview" || d.creator?.login !== "vercel[bot]" || d.creator?.type !== "Bot") continue;
    const latest = (statuses[d.id] ?? []).slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
    if (latest?.state !== "success" || latest.creator?.login !== "vercel[bot]" || latest.creator?.type !== "Bot") continue;
    let u;
    try {
      u = new URL(latest.environment_url);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" || u.username || u.password || u.port || u.pathname !== "/" || u.search || u.hash || !u.hostname.startsWith(projectName + "-") || !u.hostname.endsWith(".vercel.app")) continue;
    candidates.push({ id: String(d.id), sha: d.sha, branch: pr.head.ref, repository, url: u.origin + "/", origin: u.origin, provider: "GitHub deployment status from vercel[bot]", pullRequest: pr.number, environment: "preview", status: "success" });
  }
  if (candidates.length !== 1) return block(candidates.length ? "Multiple successful Vercel previews match this commit" : "No verified Vercel preview for the exact PR commit");
  return { status: "RESOLVED", deployment: candidates[0] };
}
async function discoverPreview(config, { fetcher = fetch } = {}) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(config.repository) || !/^[A-Z][A-Z0-9]*-\d+$/.test(config.issueKey)) throw Error("Invalid repository or Jira issue key");
  let requests = 0;
  const get = async (path) => {
    if (++requests > 12) throw Error("Discovery request cap reached");
    const r = await fetcher("https://api.github.com/repos/" + config.repository + path, { headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, redirect: "error", signal: AbortSignal.timeout(1e4) });
    if (!r.ok) throw Error(`GitHub returned ${r.status}; no automatic retry`);
    return r.json();
  };
  const prs = await get("/pulls?state=open&per_page=100");
  if (prs.length === 100) return block("PR listing may be truncated; narrow the scope");
  const selected = selectPullRequest(prs, config);
  if (selected.status !== "RESOLVED") return selected;
  const deployments = await get(`/deployments?sha=${selected.pr.head.sha}&per_page=100`);
  if (deployments.length === 100) return block("Deployment listing may be truncated");
  const relevant = deployments.filter((d) => d.sha === selected.pr.head.sha && d.creator?.login === "vercel[bot]" && d.production_environment === false);
  if (relevant.length > 10) return block("Too many deployment candidates; narrow the scope");
  const statuses = {};
  for (const d of relevant) {
    const values = await get(`/deployments/${d.id}/statuses?per_page=100`);
    if (values.length === 100) return block("Deployment status listing may be truncated");
    statuses[d.id] = values;
  }
  return { ...selectVercelPreview(selected.pr, relevant, statuses, config), requests };
}

// runner/integration/remote-fixture.mjs
var import_node_crypto10 = require("node:crypto");
var hash = (text) => (0, import_node_crypto10.createHash)("sha256").update(text).digest("hex");
var fixtureSource = (text) => text.replace(/<script async data-explicit-opt-in="true" data-deployment-id="dpl_[A-Za-z0-9]+" src="https:\/\/vercel\.live\/_next-live\/feedback\/feedback\.js"><\/script>$/, "");
function validatePreviewReceipt(d, policy2) {
  const u = new URL(d?.url);
  if (d.environment !== "preview" || d.status !== "success" || d.repository !== policy2.repository || !new RegExp("^" + policy2.vercelProject + "-[a-z0-9]+-" + policy2.vercelTeam + "\\.vercel\\.app$").test(u.hostname) || u.protocol !== "https:" || u.username || u.password || u.port || u.pathname !== "/" || u.search || u.hash || !/^[a-f0-9]{40}$/.test(d.sha)) throw Error("Unverified synthetic preview receipt");
  return u.origin;
}

// runner/agent/preview.mjs
async function verifyAgentPreview(d, { policy: policy2, fetcher = fetch } = {}) {
  const origin = validatePreviewReceipt(d, policy2);
  const get = async (url) => {
    const r = await fetcher(url, { redirect: "error", signal: AbortSignal.timeout(1e4) });
    if (!r.ok) throw Error(`Preview verification failed (${r.status}).`);
    const text = await r.text();
    if (text.length > 5e5) throw Error("Preview exceeds static pilot size limit.");
    return text;
  };
  const raw = await get(origin + "/readycheck-fixture.json"), contract = JSON.parse(raw);
  const legacy = ["readycheck-static-invoice-v1", "readycheck-static-catalogue-v1"].includes(contract.protocol);
  if (contract.synthetic !== true || contract.reset !== "fresh-browser-context" || !legacy && (contract.protocol !== "readycheck-browser-v1" || contract.persistence !== "browser-only")) throw Error("Only synthetic browser-local state with a fresh-context reset is supported.");
  const pinnedContract = JSON.parse(await get(`https://raw.githubusercontent.com/${d.repository}/${d.sha}/readycheck-fixture.json`));
  if (JSON.stringify(contract) !== JSON.stringify(pinnedContract)) throw Error("Preview setup contract differs from the pinned commit.");
  const html = await get(origin + "/"), pinned = await get(`https://raw.githubusercontent.com/${d.repository}/${d.sha}/index.html`);
  if (hash(fixtureSource(html)) !== hash(pinned)) throw Error("Preview differs from the pinned commit.");
  return { origin, fixtureHash: hash(fixtureSource(html)), reset: "fresh-browser-context", synthetic: true, protocol: contract.protocol };
}

// forge/src/review/external-readiness.mjs
var row = (id, label, status, detail, next = "") => ({ id, label, status, detail, next });
async function checkExternal({ issueKey: issueKey2, policy: policy2 }, { fetcher = fetch, now = Date.now } = {}) {
  const checkedAt = new Date(now()).toISOString();
  let requests = 0, stage = "github";
  let github = row("github", "GitHub", "unknown", "Not checked.");
  const result = (preview) => ({ checkedAt, requests, github, preview, readOnly: true });
  if (!/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\/[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(policy2.repository ?? "") || !/^([a-z0-9]+-)*[a-z0-9]+$/.test(policy2.vercelProject ?? "") || !/^([a-z0-9]+-)*[a-z0-9]+$/.test(policy2.vercelTeam ?? "") || !/^[A-Z][A-Z0-9]*-\d+$/.test(issueKey2 ?? "")) return result(row("preview", "Preview", "blocked", "Read-only repository/project/team mapping is missing or invalid.", "Ask the operator to configure the read-only mapping. Run allowances can stay zero."));
  const deadline = now() + 18e3;
  let previewOrigin;
  const get = async (url) => {
    const u = new URL(url);
    const api = u.origin === "https://api.github.com" && u.pathname.startsWith("/repos/" + policy2.repository + "/");
    const metadata = u.origin === "https://api.github.com" && u.pathname === "/repos/" + policy2.repository;
    const raw = u.origin === "https://raw.githubusercontent.com" && new RegExp("^/" + policy2.repository.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "/[a-f0-9]{40}/(index.html|readycheck-fixture.json)$").test(u.pathname) && !u.search;
    const preview = previewOrigin && u.origin === previewOrigin && ["/", "/readycheck-fixture.json"].includes(u.pathname) && !u.search;
    if (u.username || u.password || u.hash || !api && !metadata && !raw && !preview) throw Error("UNSAFE_TARGET");
    if (++requests > 17 || now() >= deadline) throw Error("CHECK_LIMIT");
    const r = await fetcher(url, { method: "GET", redirect: "manual", headers: { Accept: api || metadata ? "application/vnd.github+json" : "text/plain", "X-GitHub-Api-Version": "2022-11-28" }, signal: AbortSignal.timeout(Math.max(1, Math.min(5e3, deadline - now()))) });
    if (r.status >= 300 && r.status < 400) throw Error("REDIRECT");
    if (!r.ok) {
      const e = Error("HTTP_" + r.status);
      e.status = r.status;
      throw e;
    }
    const text = await r.text();
    if (text.length > 5e5) throw Error("RESPONSE_LIMIT");
    return { ok: true, status: r.status, text: async () => text, json: async () => JSON.parse(text) };
  };
  try {
    const repo = await (await get("https://api.github.com/repos/" + policy2.repository)).json();
    if (repo.private !== false || repo.full_name?.toLowerCase() !== policy2.repository.toLowerCase()) throw Error("PUBLIC_REPOSITORY_REQUIRED");
    github = row("github", "GitHub", "ready", "The public repository can be read. This does not check the runner connection.");
    const discovery = await discoverPreview({ repository: policy2.repository, issueKey: issueKey2, projectName: policy2.vercelProject }, { fetcher: get });
    if (discovery.status !== "RESOLVED") return result(row("preview", "Preview", "blocked", discovery.reason, "Use one open same-repository PR containing this Jira key and one successful preview for its current commit."));
    stage = "preview";
    const d = discovery.deployment;
    if (!new RegExp("^" + policy2.vercelProject + "-[a-z0-9]+-" + policy2.vercelTeam + "\\.vercel\\.app$").test(new URL(d.url).hostname)) throw Error("PREVIEW_HOST");
    previewOrigin = new URL(d.url).origin;
    await verifyAgentPreview(d, { policy: policy2, fetcher: get });
    return result({ ...row("preview", "Preview", "ready", "The preview for this ticket was found and its page matches the latest commit. Nothing was checked in a browser."), build: d.sha, pr: d.pullRequest });
  } catch (e) {
    let detail = e.status === 403 || e.status === 429 ? "Read-only check rate-limited or access denied. No retry was attempted." : e.status === 404 ? "Repository or preview resource was not found." : e.status === 401 ? "Authentication is required; this check does not send credentials." : e.message === "REDIRECT" ? "A redirect was refused; the preview may require sign-in." : e.message === "PUBLIC_REPOSITORY_REQUIRED" ? "Only the configured public synthetic repository is supported." : e.name === "TimeoutError" || e.name === "AbortError" || e.message === "CHECK_LIMIT" ? "Read-only check timed out or reached its request limit." : e.message === "RESPONSE_LIMIT" ? "Response exceeded the read-only size limit." : stage === "preview" ? "Preview identity, reset contract or pinned source could not be verified." : "GitHub could not be checked. No automatic retry was attempted.";
    if (stage === "github") github = row("github", "GitHub", "blocked", detail, "Check repository access or wait for the API limit to clear, then check again manually.");
    return result(row("preview", "Preview", stage === "preview" ? "blocked" : "unknown", stage === "preview" ? detail : "The preview was not looked at because GitHub could not be read.", "Fix the repository access or the deployment, then choose \u201CCheck GitHub and the preview\u201D again. This does not start a run."));
  }
}

// runner/agent/action-evidence.mjs
function evidenceRequirement(criterion) {
  const text = criterion.trim();
  let m = /^See "([^"\n]+)"\.?$/.exec(text);
  if (m) return { kind: "state", after: m[1] };
  m = /^From "([^"\n]+)", click "([^"\n]+)", then see "([^"\n]+)"\.?$/.exec(text);
  if (m) return { kind: "transition", before: m[1], action: "click", control: m[2], value: "", after: m[3] };
  m = /^From "([^"\n]+)", fill "([^"\n]+)" with "([^"\n]*)", then see "([^"\n]+)"\.?$/.exec(text);
  if (m) return { kind: "transition", before: m[1], action: "fill", control: m[2], value: m[3], after: m[4] };
  m = /^From "([^"\n]+)", click "([^"\n]+)", then (no longer|still) see "([^"\n]+)"\.?$/.exec(text);
  if (m) return m[3] === "still" ? { kind: "persistence", before: m[1], action: "click", control: m[2], value: "", after: m[4] } : { kind: "absence", before: m[1], action: "click", control: m[2], value: "", absent: m[4] };
  m = /^From "([^"\n]+)", fill "([^"\n]+)" with "([^"\n]*)", then (no longer|still) see "([^"\n]+)"\.?$/.exec(text);
  if (m) return m[4] === "still" ? { kind: "persistence", before: m[1], action: "fill", control: m[2], value: m[3], after: m[5] } : { kind: "absence", before: m[1], action: "fill", control: m[2], value: m[3], absent: m[5] };
  m = /^URL contains "([^"\n]+)"\.?$/.exec(text);
  if (m) return { kind: "url", path: m[1] };
  m = /^From "([^"\n]+)", click "([^"\n]+)", then URL contains "([^"\n]+)"\.?$/.exec(text);
  if (m) return { kind: "url_transition", before: m[1], action: "click", control: m[2], value: "", path: m[3] };
  if (/^No console errors\.?$/i.test(text)) return { kind: "no_console_errors" };
  if (/^No failed requests\.?$/i.test(text)) return { kind: "no_failed_requests" };
  return null;
}

// forge/src/shared/runner-health.mjs
var RUNNER_RECENT_MS = 2 * 60 * 1e3;
var ageText = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1e3));
  return s < 60 ? s + " s" : s < 3600 ? Math.floor(s / 60) + " min" : s < 172800 ? Math.floor(s / 3600) + " h" : Math.floor(s / 86400) + " d";
};
function runnerHealth({ paired = false, lastSeen = null, now = Date.now() } = {}) {
  if (!paired) return { state: "NOT_PAIRED", online: false, label: "Not paired", ago: "" };
  const seen = Date.parse(lastSeen);
  if (!Number.isFinite(seen) || !Number.isFinite(now)) return { state: "NOT_SEEN", online: false, label: "Paired \xB7 not seen yet", ago: "" };
  const age = Math.max(0, now - seen), ago = ageText(age) + " ago";
  return age <= RUNNER_RECENT_MS ? { state: "ONLINE", online: true, label: "Paired \xB7 online", age, ago } : { state: "OFFLINE", online: false, label: `Paired \xB7 offline \xB7 last seen ${ago}`, age, ago };
}

// forge/src/review/readiness.mjs
init_presentation();
function readinessOf(state, { policy: policy2 = {}, secretConfigured = false, mode = "REVIEW_ONLY", customer: customer2 = null, now = Date.now() } = {}) {
  const rows = [];
  const add = (id, label, status, detail, next = "") => rows.push({ id, label, status, detail, next });
  const m = state.current?.mission;
  const expiryHours = state.projectConfig?.approvalExpiryHours ?? APPROVAL_HOURS;
  const expLabel = approvalExpiryLabel(expiryHours);
  const lapse = state.status === "APPROVED" ? approvalLapse({ at: state.current?.at, target: { changedAt: state.runTargetChangedAt ?? state.ownRunner?.changedAt }, now, expiryHours }) : {};
  const expired = lapse.expired === true, moved = lapse.moved === true;
  const approval = state.status === "APPROVED" && !expired && !moved && state.current?.executionMode === mode;
  const n = m?.criteria?.length ?? 0;
  add("mission", "Approval", approval ? "ready" : "blocked", approval ? "The current version is approved." : expired ? `This approval is more than ${expLabel} old, or its time could not be read.` : moved ? "Where these checks run changed after they were approved." : { EMPTY: "No checks are saved yet.", STALE: "The ticket changed after these checks were saved.", MODE_CHANGED: "The approval was given for a different kind of run.", NEEDS_CLARIFICATION: "Open questions need answers first." }[state.status] ?? "The current version has not been approved yet.", approval ? "" : expired ? `Approve the checks again in this panel. An approval lasts ${expLabel} (configurable in Setup).` : moved ? "Approve the checks again in this panel. The checks have not changed." : "Answer any open questions, save the checks, then approve them in this panel.");
  const unsupported = (m?.criteria ?? []).flatMap((c, i) => evidenceRequirement(c) ? [] : [i + 1]);
  if (mode !== "BROWSER_AGENT") add("criteria", "Check wording", "unknown", "The wording of checks is only looked at for browser-agent runs, which this site is not set to use.", "Ask whoever set up ReadyCheck for your site which kind of run is intended. Changing it means approving the checks again.");
  else add("criteria", "Check wording", !n || unsupported.length ? "blocked" : "ready", !n ? "No saved checks to look at." : unsupported.length ? (unsupported.length === 1 ? "Check " + unsupported[0] + " is" : "Checks " + unsupported.join(", ") + " are") + " written in your own words, so a browser run may not be able to confirm " + (unsupported.length === 1 ? "it." : "them.") : (n === 1 ? "The 1 check is" : "All " + n + " checks are") + " worded so a browser run can confirm " + (n === 1 ? "it" : "them") + ". This looks at the wording only, not at whether the app works.", !n || unsupported.length ? 'Choose \u201CEdit checks\u201D and add checks with the picker, or word them as See "text" or From "before", click "control", then see "after". Then save.' : "");
  if (!customer2) {
    const inScope = policy2.issueIds?.includes(String(state.issue.id));
    add("scope", "Ticket setup", inScope ? "ready" : "blocked", inScope ? "This ticket is set up for browser checks." : "This ticket is not set up for browser checks.", "Ask whoever set up ReadyCheck for your site to add this ticket.");
  }
  const qa = state.issue.status === policy2.qaStatus;
  add("status", "QA status", qa ? "ready" : "blocked", qa ? "The ticket is in the status your project uses for QA." : "The ticket is not in the status your project uses for QA.", policy2.qaStatus ? "Move the ticket to \u201C" + policy2.qaStatus + "\u201D when it is ready to test. ReadyCheck never changes the ticket status." : "Move the ticket to your QA status when it is ready to test. ReadyCheck never changes the ticket status.");
  if (!customer2) {
    const configured = /^[\w.-]+\/[\w.-]+$/.test(policy2.repository ?? "") && !!policy2.vercelProject && !!policy2.vercelTeam;
    add("preview", "Preview", configured ? "unknown" : "blocked", configured ? "The repository and Vercel project are set. Whether a current preview exists has not been checked yet." : "The repository, or the Vercel project and team, is not set.", configured ? "Choose \u201CCheck GitHub and the preview\u201D below to look for the current preview. An older result does not show that the current preview is ready." : "A Jira admin can add the repository and the Vercel project and team on the ReadyCheck release board, under Setup.");
    add("runner", "Runner connection", secretConfigured ? "unknown" : "blocked", secretConfigured ? "The runner credential is set. The GitHub connection and workflow are not checked from here." : "No runner credential is set for this site.", secretConfigured ? "Follow HOSTED-SETUP.md to check the GitHub connection. Doing so does not turn browser checks on." : "Follow HOSTED-SETUP.md to set up the connection. Never paste credentials into Jira.");
  } else if (state.ownRunner) {
    add("preview", "Site to check", state.ownRunner.targetUrl ? "ready" : "blocked", state.ownRunner.targetUrl ? "Your runner opens the site saved for this project. ReadyCheck never contacts it." : "No site to check is saved for this project.", state.ownRunner.targetUrl ? "" : "A Jira admin can save the site to check on the ReadyCheck release board, under Setup.");
    const h = runnerHealth({ paired: state.ownRunner.paired === true, lastSeen: state.ownRunner.lastSeen, now });
    add("own-runner", "Your runner", h.online ? "ready" : h.state === "NOT_PAIRED" ? "blocked" : "offline", h.online ? "A runner is paired with this project and checked in recently." : h.state === "NOT_PAIRED" ? "No runner is paired with this project." : h.state === "OFFLINE" ? `Paired, but offline (last seen ${h.ago}). Start your runner.` : "Paired, but your runner has not checked in yet. Start your runner.", h.online ? "" : h.state === "NOT_PAIRED" ? "A Jira admin can pair a runner on the ReadyCheck release board, under Setup." : "Once queued, a check waits up to 30 minutes for your runner.");
  } else {
    const preview = !!state.projectConfig?.defaultPreviewUrl;
    add("preview", "Saved preview", preview ? "unknown" : "blocked", preview ? "A preview address is saved for this project. It is checked again each time a run starts. Saving it does not test anything." : "No preview address is saved for this project.", preview ? "" : "A Jira admin can save the preview address on the ReadyCheck release board, under Setup.");
    const connected = customer2.state === "CONNECTED_PAUSED";
    const why = { NOT_CONNECTED: "This project is not connected to ReadyCheck\u2019s browser yet.", DISCONNECTED: "This project was disconnected from ReadyCheck\u2019s browser.", REVOKED: "Access to ReadyCheck\u2019s browser was withdrawn for this project.", PREVIEW_CHANGED: "The preview address changed after this project was connected.", UNAVAILABLE: "Connecting to ReadyCheck\u2019s browser is not available on this site yet." }[customer2.state] ?? "The connection to ReadyCheck\u2019s browser could not be confirmed.";
    add("runner", "ReadyCheck\u2019s browser", connected ? "ready" : "blocked", connected ? "This project is connected to ReadyCheck\u2019s browser." : why, customer2.state === "SETUP_UNCONFIRMED" ? "Recheck status before changing any connection settings." : "A Jira admin can connect, or connect again, on the ReadyCheck release board. No terminal or access token is needed.");
  }
  const ex = customer2 ? state.customerAllowance ?? {} : state.execution ?? {};
  const paused = !(customer2 ? ex.executionEnabled : ex.enabled) || !(ex.remaining > 0);
  if (state.serviceUnavailable) add("execution", "Browser checks", "blocked", "Run settings could not be verified. Saved results remain available.", "Recheck status before starting a run.");
  else if (state.ownRunner) add("execution", "Browser checks", "unknown", "Private runs use no hosted allowance.");
  else add("execution", "Browser checks", paused ? "paused" : "unknown", paused ? "Paused: no runs are available on this site right now. This is separate from the setup items above." : "Runs are available. This list only reports what is set up; it never starts a run.", paused ? "Saved results stay available. Nothing in this list approves checks or uses a run." : "");
  const blockers = rows.filter((r) => r.status === "blocked");
  return { path: customer2 ? "CUSTOMER" : "LEGACY", location: customer2 ? state.ownRunner ? "OWN_RUNNER" : "HOSTED" : "LEGACY", qaStatus: policy2.qaStatus ?? "", checkedAt: new Date(now).toISOString(), summary: blockers.length ? blockers.length === 1 ? "1 item to finish" : blockers.length + " items to finish" : "Nothing to finish here. The preview and the connection are checked again when a run starts", rows, next: blockers[0]?.next ?? "Nothing to do here. The preview and the connection are checked again when a run starts.", readOnly: true };
}

// forge/src/review/backend.js
init_test_account();
init_project_config();

// forge/src/review/live-check.mjs
var import_node_crypto11 = require("node:crypto");
init_project_config();
init_preview_plan();
init_presentation();
var INSTANT_LIMIT = 25;
var MAX_HTML_BYTES = 1e6;
var sha256 = (v) => (0, import_node_crypto11.createHash)("sha256").update(String(v)).digest("hex");
function decodeEntities(s) {
  return String(s ?? "").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();
}
function parseHtml(html) {
  const raw = String(html ?? "");
  const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]) : "";
  const withoutCode = raw.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|template)[^>]*>[\s\S]*?<\/\1>/gi, " ");
  const visibleText = decodeEntities(withoutCode.replace(/<[^>]+>/g, " "));
  const controls = [];
  for (const m of withoutCode.matchAll(/<(button|a)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const label = decodeEntities(m[2].replace(/<[^>]+>/g, " "));
    if (label) controls.push(label);
  }
  for (const m of withoutCode.matchAll(/<input\b[^>]*\b(?:value|aria-label|placeholder)=["']([^"']+)["'][^>]*>/gi)) {
    const label = decodeEntities(m[1]);
    if (label) controls.push(label);
  }
  for (const m of withoutCode.matchAll(/\baria-label=["']([^"']+)["']/gi)) {
    const label = decodeEntities(m[1]);
    if (label) controls.push(label);
  }
  const headings = [];
  for (const m of withoutCode.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
    const text = decodeEntities(m[1].replace(/<[^>]+>/g, " "));
    if (text) headings.push(text);
  }
  const errorPatterns = [/\b404\b.{0,24}\bnot found\b/i, /\binternal server error\b/i, /\bapplication error\b/i, /\bDEPLOYMENT_NOT_FOUND\b/i];
  const errorSignals = errorPatterns.filter((p) => p.test(visibleText)).map((p) => p.source);
  return { title, visibleText, controls: [...new Set(controls)], headings, errorSignals };
}
var quotedStrings = (s) => [...String(s ?? "").matchAll(/["“”]([^"“”]{1,200})["“”]/g)].map((m) => m[1].trim()).filter(Boolean);
var includesCI = (haystack, needle) => String(haystack ?? "").toLowerCase().includes(String(needle ?? "").toLowerCase());
function evaluateCriterion(criterion, page, httpStatus) {
  const text = String(criterion ?? "").trim();
  const quotes = quotedStrings(text);
  if (previewCriterionKind(text) === "HTTP_STATUS") return {
    criterion: text,
    status: httpStatus === 200 ? "PASSED" : "FAILED",
    observation: `The page answered with HTTP ${httpStatus}. This does not show that the page renders or that its scripts work.`
  };
  if (previewCriterionKind(text) === "DOCUMENT_TITLE" && quotes.length === 1) {
    const ok = includesCI(page.title, quotes[0]);
    return { criterion: text, status: ok ? "PASSED" : "FAILED", observation: `The page title was "${page.title}"; this check expects "${quotes[0]}". Nothing was checked in a browser.` };
  }
  return { criterion: text, status: "NEEDS_BROWSER", observation: "This can only be confirmed in a real browser. Run a browser check on the approved checks." };
}
function createInstantCheckService({ store: store4, review: review3, fetcher = fetch, clock = () => (/* @__PURE__ */ new Date()).toISOString(), now = Date.now, executionAllowed = () => false }) {
  const key = (issueId, n) => `instant-check-v1:${issueId}:${n}`;
  async function list(issueId) {
    const out = [];
    for (let n = 1; n <= INSTANT_LIMIT; n++) {
      const r = await store4.get(key(issueId, n));
      if (!r) break;
      out.push(r.evidenceScope === "HTTP_AND_DOCUMENT_TITLE_ONLY" ? r : {
        ...r,
        verdict: "PARTIAL",
        summary: "Older quick page check: nothing was checked in a browser. Run a browser check on the approved checks instead.",
        criteriaResults: (r.criteriaResults ?? []).map((c) => ({ ...c, status: "NEEDS_BROWSER", observation: "This older result does not count as a browser check." }))
      });
    }
    return out;
  }
  async function run(issueId, { previewUrl, origin = "JIRA_PANEL" } = {}, actor) {
    if (await executionAllowed() !== true) throw Error("The quick page check is paused. To test the preview, approve the checks and choose \u201CRun browser check\u201D.");
    if (!actor) throw Error("Sign in to Jira before running a quick page check.");
    const url = validatePreviewUrl(previewUrl, { anyHost: false });
    const state = await review3.load(String(issueId));
    if (state.status !== "APPROVED" || state.current?.type !== "APPROVED") throw Error("Approve the current version of the checks before running a quick page check.");
    if (approvalTooOld(state.current.at, now())) throw Error("This approval is more than 24 hours old. Approve the checks again in this panel.");
    const prior = await list(state.issue.id);
    if (prior.length >= INSTANT_LIMIT) throw Error("This ticket has reached the limit of 25 quick page checks. Earlier results are kept.");
    const started = now();
    let httpStatus = 0, html = "", fetchError = "";
    try {
      const res = await fetcher(url, { method: "GET", redirect: "manual", headers: { Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1", "User-Agent": "ReadyCheck-Forge/6.0" }, signal: AbortSignal.timeout(8e3) });
      httpStatus = res.status;
      if (res.status >= 300 && res.status < 400) fetchError = `The preview redirected (HTTP ${res.status}). Previews that need a login or are protected cannot be checked.`;
      else if (!res.ok) fetchError = `The preview answered with HTTP ${res.status}.`;
      else {
        html = await res.text();
        if (html.length > MAX_HTML_BYTES) fetchError = "The preview page is larger than 1 MB, which is more than a quick page check reads.";
      }
    } catch (e) {
      fetchError = e?.name === "TimeoutError" || e?.name === "AbortError" ? "The preview did not answer within 8 seconds." : "The preview address could not be reached.";
    }
    const elapsedMs = Math.max(0, now() - started);
    let verdict, summary, criteriaResults = [], pageTitle = "", contentSha256 = "";
    if (fetchError) {
      verdict = "BLOCKED";
      summary = fetchError;
      criteriaResults = state.current.mission.criteria.map((c) => ({ criterion: c, status: "BLOCKED", observation: fetchError }));
    } else {
      const page = parseHtml(html);
      pageTitle = page.title;
      contentSha256 = sha256(html);
      criteriaResults = state.current.mission.criteria.map((c) => evaluateCriterion(c, page, httpStatus));
      const passed = criteriaResults.filter((c) => c.status === "PASSED").length;
      const failed = criteriaResults.filter((c) => c.status === "FAILED").length;
      const needsBrowser = criteriaResults.filter((c) => c.status === "NEEDS_BROWSER").length;
      if (failed > 0) {
        verdict = "FAILED";
        summary = `Quick page check: ${passed} passed, ${failed} failed. ${needsBrowser} ${needsBrowser === 1 ? "check still needs" : "checks still need"} a browser run.`;
      } else if (needsBrowser > 0) {
        verdict = "PARTIAL";
        summary = `Quick page check: ${passed} passed. ${needsBrowser} ${needsBrowser === 1 ? "check" : "checks"} can only be confirmed by a browser run.`;
      } else {
        verdict = "PASSED";
        summary = `${passed === 1 ? "The 1 page-level check" : "All " + passed + " page-level checks"} passed (HTTP ${httpStatus}, ${elapsedMs} ms). Nothing was checked in a browser.`;
      }
    }
    const slot = prior.length + 1;
    const record = {
      id: `instant-${state.issue.id}-${slot}-${sha256(url + started).slice(0, 8)}`,
      slot,
      mode: "FORGE_INSTANT_PREVIEW",
      evidenceScope: "HTTP_AND_DOCUMENT_TITLE_ONLY",
      evidenceLabel: "Preview checks \u2014 HTTP / document title only",
      browserBehavior: "UNVERIFIED",
      coverage: {
        previewPassed: criteriaResults.filter((c) => c.status === "PASSED").length,
        previewFailed: criteriaResults.filter((c) => c.status === "FAILED").length,
        browserRequired: state.current.mission.criteria.filter((c) => previewCriterionKind(c) === "BROWSER_REQUIRED").length
      },
      issueId: state.issue.id,
      issueKey: state.issue.key,
      missionVersion: state.current.mission.version,
      approvalRevision: state.revision,
      checksVersion: state.checksVersion,
      sourceHash: state.sourceHash,
      previewUrl: url,
      httpStatus,
      elapsedMs,
      pageTitle,
      contentSha256,
      verdict,
      summary,
      criteriaResults,
      actor,
      origin: origin === "ATLASSIAN_MCP" ? "ATLASSIAN_MCP" : "JIRA_PANEL",
      at: clock()
    };
    await store4.create(key(state.issue.id, slot), record);
    return record;
  }
  return { list, run };
}
function formatEvidenceComment(record) {
  const icon = { PASSED: "[PASSED]", FAILED: "[FAILED]", PARTIAL: "[PARTLY CHECKED \u2014 NEEDS A BROWSER RUN]", BLOCKED: "[BLOCKED]" }[record.verdict] ?? `[${record.verdict}]`;
  const lines = [
    `ReadyCheck quick page check ${icon} \u2014 ${record.summary}`,
    "What was checked: the page response and its title only. Nothing was checked in a browser.",
    `Preview: ${record.previewUrl} (HTTP ${record.httpStatus || "\u2014"}, ${record.elapsedMs} ms)`,
    `Approved version: ${record.checksVersion ?? record.approvalRevision} \xB7 Checks ${String(record.missionVersion).slice(0, 12)} \xB7 Page content ${String(record.contentSha256 || "\u2014").slice(0, 12)}`,
    "",
    ...record.criteriaResults.map((c, i) => `${i + 1}. [${c.status}] ${c.criterion} \u2014 ${c.observation}`),
    "",
    "ReadyCheck did not change the ticket status. A person still decides whether to accept this ticket."
  ];
  return {
    type: "doc",
    version: 1,
    content: lines.map((text) => ({ type: "paragraph", content: text ? [{ type: "text", text }] : [] }))
  };
}

// forge/src/review/backend.js
var ResolverModule = __toESM(require("@forge/resolver"));
var import_api3 = require("@forge/api");
var import_kvs3 = require("@forge/kvs");
init_service();

// forge/src/execution/installation.mjs
function bindInstallation(service2, { expected, actual }) {
  const allowed = () => {
    try {
      const id = expected();
      return typeof id === "string" && /^[a-f0-9-]{36}$/.test(id) && actual() === id;
    } catch {
      return false;
    }
  };
  const bound = {};
  for (const name of ["mission", "claim", "authorize", "complete"]) bound[name] = async (...args) => {
    if (!allowed()) throw Error("Runner installation is not registered.");
    return service2[name](...args);
  };
  bound.status = async (...args) => {
    const s = await service2.status(...args);
    return allowed() ? s : { ...s, enabled: false, remaining: 0, reason: "Runner installation is not registered." };
  };
  return bound;
}

// forge/src/execution/backend.js
var import_api2 = require("@forge/api");
var import_kvs2 = require("@forge/kvs");
init_service();

// forge/src/execution/service.mjs
init_fence();
var import_node_crypto12 = require("node:crypto");

// runner/hosted/profile.mjs
var PROFILE = "catalogue-scripted-v1";
var normalize = (s) => s.trim().replace(/[.]$/, "").toLowerCase();
var supported = new Map([
  ["Show all three products", "all"],
  ["Selecting Available only shows the two available products", "available"],
  ["Clearing the filter restores all three products", "clear"],
  ["Show the visible product count beside the filter", "count"]
].map(([text, id]) => [normalize(text), id]));
function compile(mission) {
  const checks = mission.criteria.map((text) => ({ text, id: supported.get(normalize(text)) }));
  if (checks.some((c) => !c.id) || new Set(checks.map((c) => c.id)).size !== checks.length || mission.questions?.length) throw Error("This scripted profile supports only the displayed catalogue criteria. Unsupported requirements need a different approved test profile.");
  return { profile: PROFILE, checks };
}

// forge/src/execution/service.mjs
var hash2 = (v) => (0, import_node_crypto12.createHash)("sha256").update(JSON.stringify(v)).digest("hex");
var digest = (s) => (0, import_node_crypto12.createHash)("sha256").update(String(s)).digest();
var equal = (a, b) => (0, import_node_crypto12.timingSafeEqual)(digest(a), digest(b));
function createExecutionService({ store: store4, review: review3, policy: policy2, now = Date.now, nonce = () => (0, import_node_crypto12.randomBytes)(32).toString("hex") }) {
  const mode = policy2.mode === "SCRIPTED_BROWSER" ? "SCRIPTED_BROWSER" : "BROWSER_AGENT";
  const prefix = mode === "SCRIPTED_BROWSER" ? "scripted-execution-v1:" : "execution-v1:";
  const cap2 = Number.isInteger(policy2.maxRuns) && policy2.maxRuns >= 0 && policy2.maxRuns <= 10 ? policy2.maxRuns : 0;
  async function jobs() {
    const out = [];
    for (let n = 1; n <= 10; n++) {
      const j = await store4.get(prefix + n);
      if (!j) break;
      out.push(j);
    }
    return out;
  }
  async function current(issueId) {
    if (!policy2.issueIds?.includes(String(issueId))) throw Error("Issue is not configured for this runner.");
    return review3.load(String(issueId));
  }
  async function approved(issueId) {
    const s = await current(issueId);
    if (s.status !== "APPROVED" || s.current.type !== "APPROVED") throw Error("Approve the current criteria in Jira first.");
    if (s.current.executionMode !== mode) throw Error("Approval does not authorize this execution mode. Review and approve again in Jira.");
    if (s.issue.status !== policy2.qaStatus) throw Error("Ticket is not in the configured QA status.");
    if (now() - Date.parse(s.current.at) > 864e5 || Date.parse(s.current.at) > now()) throw Error("Approval expired. Save and approve the checks again.");
    return s;
  }
  const publicJob = (j, r) => ({ id: j.id, ...j.repeatOf ? { repeatOf: j.repeatOf } : {}, slot: j.slot, issueId: j.issueId, missionVersion: j.mission.version, approvalRevision: j.approval.revision, build: j.deployment.sha, previewUrl: j.deployment.url, startedAt: j.startedAt, mode: j.mode, result: r ?? null, status: r ? "COMPLETED" : now() > j.expiresAt ? "INCONCLUSIVE" : "RUNNING" });
  async function status(issueId, boardRead) {
    const all = await (boardRead ? boardRead(jobs) : jobs()), list = [];
    for (const j of all.filter((j2) => j2.issueId === String(issueId))) list.push(publicJob(j, await store4.get(prefix + "result:" + j.slot)));
    return { mode, enabled: cap2 > 0, remaining: Math.max(0, cap2 - all.length), reason: cap2 === 0 ? "Execution disabled: zero additional runs authorized." : all.length >= cap2 ? "Run allowance reached." : "Waiting for approved checks and a verified preview.", jobs: list };
  }
  async function claim({ issueId, deployment }) {
    const s = await approved(issueId);
    if (mode === "SCRIPTED_BROWSER") compile(s.current.mission);
    validatePreviewReceipt(deployment, policy2);
    const key = s.issue.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`(^|[^A-Z0-9])${key}(?=$|[^A-Z0-9])`, "i").test(deployment.branch ?? "")) throw Error("Preview branch does not match this Jira ticket.");
    const all = await jobs();
    const baseId = hash2({ issueId: String(issueId), mission: s.current.mission.version, sha: deployment.sha });
    let id = baseId, repeatOf;
    if (policy2.repeatOf) {
      const prior = all.find((j) => j.id === policy2.repeatOf), result = prior && await store4.get(prefix + "result:" + prior.slot);
      if (mode !== "BROWSER_AGENT" || !prior || prior.issueId !== String(issueId) || prior.mission.version !== s.current.mission.version || prior.deployment.sha !== deployment.sha || prior.approval.revision !== s.revision || result?.verdict !== "INCONCLUSIVE") throw Error("Explicit repeat does not match a completed inconclusive job and its current approval.");
      repeatOf = prior.id;
      id = hash2({ baseId, repeatOf, attempt: prior.slot + 1 });
    }
    if (all.some((j) => j.id === id)) throw Error("This version of the checks and this build already have a reserved run. No automatic retry.");
    if (all.length >= cap2) throw Error("Run allowance reached. No agent was started.");
    const token = nonce();
    const job = { id, ...repeatOf ? { repeatOf } : {}, slot: all.length + 1, issueId: String(issueId), mission: s.current.mission, approval: { revision: s.revision, actor: s.current.actor, at: s.current.at }, deployment, mode, startedAt: new Date(now()).toISOString(), expiresAt: now() + 15 * 6e4, tokenHash: hash2(token) };
    await assertPrivacyActive(store4);
    await store4.create(prefix + job.slot, job);
    const fresh = await approved(issueId);
    if (fresh.revision !== s.revision) throw Error("Approval changed during reservation. Run remains consumed; no execution is permitted.");
    return { ...job, token, tokenHash: void 0 };
  }
  async function jobFor(input) {
    await assertPrivacyActive(store4);
    const slot = input.slot;
    if (!Number.isInteger(slot) || slot < 1 || slot > 10) throw Error("Invalid job.");
    const j = await store4.get(prefix + slot);
    if (!j || !equal(hash2(input.token), j.tokenHash)) throw Error("Invalid job credential.");
    return j;
  }
  async function authorize(input) {
    if (cap2 === 0) throw Error("Execution disabled: zero allowance.");
    const j = await jobFor(input);
    if (await store4.get(prefix + "result:" + j.slot)) throw Error("Job already completed.");
    if (now() > j.expiresAt) throw Error("Job lease expired; do not restart it.");
    const s = await approved(j.issueId);
    if (s.revision !== j.approval.revision || s.current.mission.version !== j.mission.version) throw Error("Approval changed; execution is no longer authorized.");
    return { authorized: true, jobId: j.id, missionVersion: j.mission.version, build: j.deployment.sha };
  }
  async function complete(input) {
    const j = await jobFor(input), r = input.result;
    if (!r || r.jobId !== j.id || r.missionVersion !== j.mission.version || r.build !== j.deployment.sha || r.mode !== mode) throw Error("Result does not match the reserved checks version, build and execution mode.");
    if (!["PASSED", "FAILED", "BLOCKED", "INCONCLUSIVE"].includes(r.verdict) || typeof r.reason !== "string" || r.reason.length > 2e3 || !Array.isArray(r.evidence) || !r.evidence.length || r.evidence.length > 24 || r.evidence.some((x) => typeof x !== "string" || !x.trim() || x.length > 2e3)) throw Error("Result needs a valid verdict and bounded observations.");
    const submittedHash = hash2(r), existing = await store4.get(prefix + "result:" + j.slot);
    if (existing) {
      if (existing.submittedHash === submittedHash) return existing;
      throw Error("A different result is already recorded.");
    }
    let invalid = "";
    try {
      await authorize(input);
    } catch (e) {
      invalid = e.message;
    }
    if (r.integrity !== true && !invalid) invalid = r.verdict === "INCONCLUSIVE" ? r.reason : "Execution integrity was not established; the submitted verdict cannot be accepted.";
    const result = { ...r, verdict: invalid ? "INCONCLUSIVE" : r.verdict, reason: invalid || r.reason, completedAt: new Date(now()).toISOString(), submittedHash };
    await store4.create(prefix + "result:" + j.slot, result);
    return result;
  }
  return { status, claim, authorize, complete, mission: async (issueId) => {
    const s = await approved(issueId);
    return { issue: s.issue, mission: s.current.mission, approval: s.current, execution: await status(issueId) };
  } };
}

// forge/src/execution/transport.mjs
var import_node_crypto13 = require("node:crypto");
function signature(secret, timestamp, body) {
  return (0, import_node_crypto13.createHmac)("sha256", secret).update(timestamp + "\n" + body).digest("hex");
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
    if (!/^\d{13}$/.test(stamp ?? "") || Math.abs(now() - Number(stamp)) > 6e4 || !/^[a-f0-9]{64}$/.test(supplied ?? "") || !(0, import_node_crypto13.timingSafeEqual)(Buffer.from(supplied, "hex"), Buffer.from(signature(secret, stamp, body), "hex"))) return reply(401, { error: "Invalid runner authentication." });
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

// forge/src/execution/mode.mjs
function executionConfiguration(env = {}) {
  const cap2 = (value) => {
    const n = Number(value ?? 0);
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  };
  const agent = cap2(env.READYCHECK_MAX_RUNS), scripted = cap2(env.READYCHECK_SCRIPTED_MAX_RUNS);
  const requested = env.READYCHECK_EXECUTION_MODE;
  const mode = requested === void 0 || requested === "" ? agent > 0 && scripted > 0 ? "REVIEW_ONLY" : scripted > 0 ? "SCRIPTED_BROWSER" : agent > 0 ? "BROWSER_AGENT" : "REVIEW_ONLY" : ["REVIEW_ONLY", "SCRIPTED_BROWSER", "BROWSER_AGENT"].includes(requested) ? requested : "REVIEW_ONLY";
  return { mode, agentCap: mode === "BROWSER_AGENT" ? agent : 0, scriptedCap: mode === "SCRIPTED_BROWSER" ? scripted : 0 };
}

// forge/src/execution/backend.js
init_domain();
var store2 = { get: (key) => import_kvs2.kvs.get(key), create: (key, value) => import_kvs2.kvs.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" }) };
var policy = {
  issueIds: (process.env.READYCHECK_ISSUE_IDS ?? "").split(",").filter((v) => /^\d+$/.test(v)),
  repository: process.env.READYCHECK_REPOSITORY ?? "",
  vercelProject: process.env.READYCHECK_VERCEL_PROJECT ?? "",
  vercelTeam: process.env.READYCHECK_VERCEL_TEAM ?? "",
  qaStatus: process.env.READYCHECK_QA_STATUS ?? "Ready for QA",
  // No new allowance is created by installing or deploying this app.
  repeatOf: process.env.READYCHECK_REPEAT_OF ?? "",
  maxRuns: executionConfiguration(process.env).agentCap
};
var activeExecutionMode = () => executionConfiguration(process.env).mode;
var review2 = createReviewService({ store: store2, executionMode: activeExecutionMode, canEdit: async () => false, readIssue: async (id) => {
  const r = await (0, import_api2.asApp)().requestJira(import_api2.route`/rest/api/3/issue/${id}?fields=summary,description,status`);
  if (!r.ok) throw Error("Configured Jira issue is unavailable.");
  const i = await r.json();
  return { id: i.id, key: i.key, title: i.fields.summary, description: flatten(i.fields.description), status: i.fields.status.name };
} });
var installation = { expected: () => process.env.READYCHECK_RUNNER_INSTALLATION_ID, actual: () => (0, import_api2.getAppContext)().installationAri.installationId };
var installationExecution = createExecutionService({ store: store2, review: review2, policy });
var execution = bindInstallation(installationExecution, installation);
var handler = createGateway({ service: execution, secret: process.env.READYCHECK_RUNNER_SECRET });
var scriptedExecution = bindInstallation(createExecutionService({ store: store2, review: review2, policy: { ...policy, mode: "SCRIPTED_BROWSER", maxRuns: executionConfiguration(process.env).scriptedCap } }), installation);
var scriptedHandler = createGateway({ service: scriptedExecution, secret: process.env.READYCHECK_RUNNER_SECRET });
async function executionStatus(id, { paginate = false, boardRead } = {}) {
  const [agent, scripted] = await Promise.all([execution.status(id, boardRead), scriptedExecution.status(id, boardRead)]);
  const { customerAdmission: customerAdmission2 } = await Promise.resolve().then(() => (init_runtime(), runtime_exports));
  const page = paginate ? await customerAdmission2.statusPage(id) : null;
  const customerJobs = page ? page.items : await customerAdmission2.status(id, boardRead);
  return { ...scripted.enabled ? scripted : agent, agentRemaining: agent.remaining, customerHistoryCursor: page?.nextCursor ?? null, jobs: [...agent.jobs, ...scripted.jobs, ...customerJobs].sort((a, b) => a.startedAt.localeCompare(b.startedAt)) };
}

// forge/src/review/backend.js
init_domain();
var Resolver = ResolverModule.default?.default ?? ResolverModule.default;
async function json(path, optional = false) {
  const r = await (0, import_api3.asUser)().requestJira(path, { method: "GET", headers: { Accept: "application/json" } });
  if (optional && r.status === 404) return null;
  if (!r.ok) throw Error(`Jira access failed (${r.status}). Check your access and app consent.`);
  return r.json();
}
var kvStore = { get: (key) => import_kvs3.kvs.get(key), set: (key, value) => import_kvs3.kvs.set(key, value), delete: (key) => import_kvs3.kvs.delete(key), deleteSecret: (key) => import_kvs3.kvs.deleteSecret(key), create: (key, value) => import_kvs3.kvs.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" }) };
var projectConfig = createProjectConfigService({ store: kvStore });
var service = createReviewService({
  executionMode: activeExecutionMode,
  runTarget: (issue) => readOwnConfig(kvStore, issue.projectKey ?? issue.key.split("-")[0]),
  approvalExpiry: async (issue) => (await projectConfig.get(issue.projectKey ?? issue.key.split("-")[0]).catch(() => null))?.approvalExpiryHours,
  store: kvStore,
  readIssue: async (id) => {
    const i = await json(import_api3.route`/rest/api/3/issue/${id}?fields=summary,description,status,project`);
    return { id: i.id, key: i.key, projectKey: i.fields.project?.key ?? i.key.split("-")[0], title: i.fields.summary, description: flatten(i.fields.description), subjectAccountIds: structuredSubjects(i.fields.description), status: i.fields.status.name };
  },
  canEdit: async (id) => {
    const p = await json(import_api3.route`/rest/api/3/mypermissions?issueId=${id}&permissions=EDIT_ISSUES`);
    return p.permissions?.EDIT_ISSUES?.havePermission === true;
  }
});
var hostedSetup = createHostedSetup({ store: kvStore, projectConfig, enabled: () => process.env.READYCHECK_HOSTED_SETUP_ENABLED === "true", remote: async (path, body) => {
  const r = await (0, import_api3.invokeRemote)("readycheck-onboarding", { path: hostedPath(path), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw Error("ReadyCheck's browser could not be reached to confirm the connection. Refresh in a few minutes.");
  return r.json();
} });
var instantChecks = createInstantCheckService({ store: kvStore, review: service, fetcher: import_api3.fetch });
var judgeRequest = createJudgeRequest({ store: kvStore, review: service, mission: (id) => execution.mission(id), fetcher: import_api3.fetch, configuration: () => ({ enabled: process.env.READYCHECK_JUDGE_DISPATCH_ENABLED === "true", issueId: process.env.READYCHECK_JUDGE_ISSUE_ID, siteId: process.env.READYCHECK_JUDGE_INSTALLATION_ID, repository: process.env.READYCHECK_JUDGE_REPOSITORY, workflow: process.env.READYCHECK_JUDGE_WORKFLOW, ref: process.env.READYCHECK_JUDGE_REF ?? "main", build: process.env.READYCHECK_JUDGE_BUILD, repeatOf: process.env.READYCHECK_REPEAT_OF ?? "", token: process.env.READYCHECK_JUDGE_GITHUB_TOKEN }) });
var basePreviewPolicy = { repository: process.env.READYCHECK_READONLY_REPOSITORY ?? policy.repository, vercelProject: process.env.READYCHECK_READONLY_VERCEL_PROJECT ?? policy.vercelProject, vercelTeam: process.env.READYCHECK_READONLY_VERCEL_TEAM ?? policy.vercelTeam };
function mergedPolicy(cfg) {
  return {
    ...policy,
    repository: cfg?.repository || basePreviewPolicy.repository,
    vercelProject: cfg?.vercelProject || basePreviewPolicy.vercelProject,
    vercelTeam: cfg?.vercelTeam || basePreviewPolicy.vercelTeam,
    qaStatus: cfg?.qaStatus || policy.qaStatus
  };
}
async function enrich(data) {
  const pKey = data.issue.projectKey ?? data.issue.key.split("-")[0];
  const hostedSetupOn = process.env.READYCHECK_HOSTED_SETUP_ENABLED === "true";
  const target = readOwnConfig(kvStore, pKey).catch(() => ({ unavailable: true }));
  const [exec, checks, cfg, remoteLinks, staleNotice, allowance, cfgOwn, testAccount, customerSetup] = await Promise.all([
    executionStatus(data.issue.id, { paginate: true }),
    instantChecks.list(data.issue.id),
    projectConfig.get(pKey).catch(() => null),
    json(import_api3.route`/rest/api/3/issue/${data.issue.id}/remotelink`, true).catch(() => []),
    kvStore.get(`stale-notice-v1:${data.issue.id}`).catch(() => null),
    customer.allowance().catch(() => ({ unavailable: true })),
    target,
    readTestAccount(kvStore, pKey).catch(() => ({ unavailable: true })),
    hostedSetupOn ? statusForTarget(target, () => hostedSetup.status(pKey)) : Promise.resolve(null)
  ]);
  const effPolicy = mergedPolicy(cfg);
  data.execution = exec;
  data.customerAllowance = { ...allowance, installationId: (0, import_api3.getAppContext)().installationAri.installationId };
  const own = ownRunnerEnabled() ? cfgOwn : null;
  data.runTargetChangedAt = cfgOwn?.changedAt ?? null;
  const runner = own?.executionMode === "OWN_RUNNER" ? await ownRunners.status(pKey).catch(() => null) : null, paired = runner?.state === "PAIRED";
  data.ownRunner = own?.executionMode === "OWN_RUNNER" ? { executionMode: "OWN_RUNNER", targetUrl: own.targetUrl, evidencePolicy: own.evidencePolicy, allowSubmissions: own.allowSubmissions, revision: own.revision, changedAt: own.changedAt, paired, lastSeen: paired ? runner.lastSeen ?? null : null, checkedAt: (/* @__PURE__ */ new Date()).toISOString() } : null;
  if (data.ownRunner) data.customerAllowance = { ...data.customerAllowance, executionEnabled: true };
  data.serviceUnavailable = Boolean(cfgOwn?.unavailable || !data.ownRunner && customerSetup?.state === "PRIVATE" || (data.ownRunner ? !runner : allowance.unavailable || testAccount?.unavailable || customerSetup?.state === "SETUP_UNCONFIRMED"));
  data.customerExecutionAvailable = !data.serviceUnavailable && (data.ownRunner ? data.ownRunner.paired === true : customerEnabled() && data.customerAllowance.remaining > 0);
  data.judgeRequestAvailable = judgeRequest.available((0, import_api3.getAppContext)().installationAri.installationId);
  data.instantChecks = checks;
  data.projectConfig = cfg;
  data.testAccount = testAccount?.unavailable ? null : testAccount;
  data.demoPreviews = DEMO_PREVIEWS;
  if (anyHostEnabled()) data.anyHost = true;
  data.linkedContext = extractPreviewContext(data.issue, remoteLinks);
  data.staleNotice = data.status === "STALE" ? staleNotice : null;
  if (aiDraftEnabled()) data.aiDraft = await aiDraft.status(data.issue.id, data).catch(() => null);
  data.readiness = readinessOf(data, { customer: data.ownRunner ? { state: "OWN_RUNNER" } : customerSetup, policy: effPolicy, mode: activeExecutionMode(), secretConfigured: (process.env.READYCHECK_RUNNER_SECRET ?? "").length >= 32 });
  return data;
}
var customer = makeCustomerAdmission(service);
var aiDraft = createAiDraftService({ store: kvStore, review: service, previewUrlFor: async (k) => (await projectConfig.get(k))?.defaultPreviewUrl, siteToken: (k, url) => targetCheck.siteToken(k, url), remote: async (path, body) => {
  const r = await (0, import_api3.invokeRemote)("readycheck-onboarding", { path: hostedPath(path), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw Error("Draft not started");
  return r.json();
} });
var resolver = new Resolver();
resolver.define("review.customerEvidence", async ({ payload, context: context2 }) => {
  try {
    const { id } = panelRequest(context2, payload);
    await service.load(id);
    return { ok: true, data: await customer.evidence(id, payload?.slot) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.customerHistory", async ({ payload, context: context2 }) => {
  try {
    const { id } = panelRequest(context2, payload);
    await service.load(id);
    return { ok: true, data: await customer.statusPage(id, { before: payload?.before, limit: 20 }) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.requestCustomerCheck", async ({ payload, context: context2 }) => {
  try {
    const { id, actor } = panelRequest(context2, payload);
    return { ok: true, data: await customer.request(id, payload ?? {}, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.requestJudgeCheck", async ({ payload, context: context2 }) => {
  try {
    const { id, actor } = panelRequest(context2, payload);
    return { ok: true, data: await judgeRequest.request(id, payload ?? {}, actor, (0, import_api3.getAppContext)().installationAri.installationId) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.external", async ({ context: context2 }) => {
  try {
    const { id } = panelRequest(context2);
    const data = await service.load(id);
    if (process.env.READYCHECK_HOSTED_SETUP_ENABLED === "true") return { ok: false, error: "This site uses the saved project preview and ReadyCheck's browser. Refresh the panel to see the connection status." };
    const cfg = await projectConfig.get(data.issue.projectKey ?? data.issue.key.split("-")[0]).catch(() => null);
    return { ok: true, data: await checkExternal({ issueKey: data.issue.key, policy: mergedPolicy(cfg) }, { fetcher: import_api3.fetch }) };
  } catch {
    return { ok: false, error: "Unable to read this Jira issue for the check. Refresh and confirm your access." };
  }
});
resolver.define("review.instantCheck", async ({ payload, context: context2 }) => {
  try {
    const { id, actor } = panelRequest(context2, payload);
    const record = await instantChecks.run(id, { previewUrl: payload?.previewUrl, origin: "JIRA_PANEL" }, actor);
    const data = await enrich(await service.load(id));
    return { ok: true, data: { record, state: data } };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.postComment", async ({ payload, context: context2 }) => {
  try {
    const { id } = panelRequest(context2, payload);
    const checks = await instantChecks.list(id);
    const target = payload?.checkId ? checks.find((c) => c.id === payload.checkId) : checks.at(-1);
    if (!target) throw Error("There is no quick page check result to post yet.");
    const r = await (0, import_api3.asUser)().requestJira(import_api3.route`/rest/api/3/issue/${id}/comment`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ body: formatEvidenceComment(target) }) });
    if (!r.ok) throw Error(`Could not post Jira comment (${r.status}). Check your Add Comments permission.`);
    const created = await r.json();
    return { ok: true, data: { commentId: created.id, checkId: target.id } };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.saveProjectConfig", async ({ payload, context: context2 }) => {
  try {
    const { id, actor } = panelRequest(context2, payload);
    const loaded = await service.load(id);
    const pKey = loaded.issue.projectKey ?? loaded.issue.key.split("-")[0];
    const saved = await projectConfig.save(pKey, payload ?? {}, actor);
    return { ok: true, data: saved };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.requestDraft", async ({ payload, context: context2 }) => {
  try {
    const { id, actor } = panelRequest(context2, payload);
    return { ok: true, data: await aiDraft.request(id, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.draftStatus", async ({ payload, context: context2 }) => {
  try {
    const { id } = panelRequest(context2, payload);
    return { ok: true, data: await aiDraft.status(id) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver.define("review.dismissSuggestion", async ({ payload, context: context2 }) => {
  try {
    const { id, actor } = panelRequest(context2, payload);
    return { ok: true, data: await service.dismissSuggestion(id, actor, { at: payload?.at }) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
for (const name of ["load", "suggest", "save", "approve"]) resolver.define("review." + name, async ({ payload, context: context2 }) => {
  try {
    const { id, actor, input } = panelRequest(context2, payload);
    const data = await service[name](id, input, actor);
    if (name !== "suggest") await enrich(data);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
var handler2 = resolver.getDefinitions();

// forge/src/mcp/backend.js
init_project_config();

// forge/src/privacy/records.mjs
var JOB = /^(customer-job-v1:|execution-v1:|scripted-execution-v1:)([1-9]\d*)$/;
var CONTENT = /^(privacy-rehearsal-v[12]$|privacy-report-lock-v1:|privacy-report-v1:|review-v1:|check-suggestion-v1:|instant-check-v1:|stale-notice-v1:|project-config-v1:|site-token-v1:|site-check-v1:|project-test-account-v1:|signin-test-v1:|signin-test-last-v1:|signin-rate-v1:|hosted-setup-v1:|ai-draft-v1:|ai-draft-lease-v1:|panel-added-v1:|own-runner-(?:config|code|id|seen|nonce|pair-fail|pending)-v1:|own-runner-v1:|customer-job-v1:\d+:(?:result|shot|frame:[0-7]|cred-fetched|totp-fetched|claimed)$|(?:scripted-)?execution-v1:result:)/;
function classify(key) {
  if (/^decision:[-a-zA-Z0-9]{1,80}:(run|question|answer|result|revoked)$/.test(key)) return "CONTENT";
  if (JOB.test(key)) return "RESERVATION";
  if (key.startsWith("judge-dispatch-v1:")) return "DISPATCH";
  if (CONTENT.test(key)) return "CONTENT";
  return "PRESERVE";
}
function reservationTombstone(key, value, at) {
  const match = key.match(JOB);
  if (!match || !value || Number(match[2]) !== value.slot || typeof value.id !== "string" || !value.id) throw Error("Invalid reservation; stop rather than reset usage");
  return {
    id: value.id,
    slot: value.slot,
    startedAt: value.startedAt ?? null,
    expiresAt: 0,
    ...value.jobKind ? { jobKind: value.jobKind } : {},
    ...value.allowance ? { allowance: { period: value.allowance.period, startsAt: value.allowance.startsAt, resetsAt: value.allowance.resetsAt, limit: value.allowance.limit } } : {},
    privacyErased: true,
    erasedAt: at
  };
}
var ACCOUNTING = /^(?:judge-global-budget-v1:[1-9]\d*(?::request:[1-4])?|global-budget-v1:[1-9]\d*|global-v1:[1-9]\d*|ai-draft-site-v1:(?:[1-9]|10))$/;
function requiresReview(key) {
  return classify(key) === "PRESERVE" && !["privacy-erasure-v1", "privacy-report-throttle-v1", "privacy-report-summary-v1"].includes(key) && !ACCOUNTING.test(key);
}
function planRecords(records) {
  const counts = { content: 0, reservations: 0, preserved: 0, unknown: 0 };
  for (const { key, value } of records) {
    const type = classify(key);
    if (type === "RESERVATION") {
      reservationTombstone(key, value, "validation");
      counts.reservations++;
    } else if (type === "CONTENT") counts.content++;
    else {
      counts.preserved++;
      if (requiresReview(key)) counts.unknown++;
    }
  }
  return counts;
}
async function eraseRecords({ records, store: store4, executionDisabled, confirm, hostedErased, at = (/* @__PURE__ */ new Date()).toISOString() }) {
  if (executionDisabled !== true || confirm !== "ERASE READYCHECK CONTENT" || hostedErased !== true) throw Error("Paused execution, explicit confirmation and verified hosted erasure required");
  if (planRecords(records).unknown) throw Error("Unclassified storage records require support review before removal");
  await store4.set("privacy-erasure-v1", { state: "ERASING", at });
  for (const { key, value } of records) {
    const type = classify(key);
    if (type === "RESERVATION") {
      await store4.set(key, reservationTombstone(key, value, at));
      if (key.startsWith("customer-job-v1:")) await store4.deleteSecret(key);
    } else if (type === "DISPATCH") {
      await store4.set(key, { privacyErased: true });
    } else if (type === "CONTENT") {
      if (/^hosted-setup-v1:[A-Z][A-Z0-9_]*:[1-9]\d*$/.test(key)) await store4.deleteSecret(key.replace("hosted-setup-v1:", "hosted-callback-v1:"));
      if (/^project-test-account-v1:[A-Z][A-Z0-9_]*$/.test(key)) await store4.deleteSecret(key.replace("project-test-account-v1:", "project-test-secret-v1:"));
      if (/^signin-test-v1:[A-Z][A-Z0-9_]*:[1-9]\d*$/.test(key)) await store4.deleteSecret(key);
      if (/^own-runner-v1:[A-Z][A-Z0-9_]*:[1-9]\d*$/.test(key)) await store4.deleteSecret(key);
      await store4.delete(key);
    }
  }
  await store4.set("privacy-erasure-v1", { state: "ERASED", at });
  return { ...planRecords(records), state: "ERASED", executionEnabled: false };
}

// forge/src/privacy/rehearsal.mjs
var TEST_ACCOUNTS = { active: "5be24ad8b1653240376955d2", closed: "5be24ba3f91c106033269289" };
function createPrivacyRehearsal({ store: store4, report, canAdminister: canAdminister2, environmentType, executionDisabled, now = Date.now }) {
  return async (actor) => {
    if (environmentType !== "DEVELOPMENT" || !actor || !await canAdminister2(actor) || !executionDisabled()) throw Error("Paused development and Jira administrator required");
    const receipt = "privacy-rehearsal-v2";
    const old = await store4.get(receipt);
    if (old?.state === "PASSED") return old;
    await store4.create(receipt, { state: "STARTED", at: new Date(now()).toISOString() });
    const at = new Date(now()).toISOString(), map = /* @__PURE__ */ new Map([
      ["review-v1:900001:1", { actor: TEST_ACCOUNTS.active, at, mission: { criteria: ["Fictional active subject"] } }],
      ["review-v1:900002:1", { actor: TEST_ACCOUNTS.closed, at, mission: { criteria: ["Fictional closed subject"] } }],
      ["customer-job-v1:1", { id: "synthetic-reservation", slot: 1, startedAt: at, mission: { criteria: ["Fictional subject"] } }],
      ["global-budget-v1:1", { reserved: 0.25 }]
    ]);
    const memory = { get: async (k) => map.get(k), set: async (k, v) => map.set(k, v), delete: async (k) => map.delete(k), deleteSecret: async () => {
    } };
    try {
      let response;
      const observedReport = async (accounts) => {
        response = await report(accounts);
        return response;
      };
      const result = await createPersonalDataReporter({ store: memory, list: async () => [...map].map(([key, value]) => ({ key, value })), report: observedReport, enabled: () => true, now }).run();
      if (result.reported !== 2 || map.get(reportKey(TEST_ACCOUNTS.closed))?.action !== "closed" || map.get(reportKey(TEST_ACCOUNTS.active))?.action === "closed") throw Error("Designated test account response did not match expectations");
      const queued = map.get(reportKey(TEST_ACCOUNTS.closed)).state === "ERASURE_REQUIRED";
      await eraseRecords({ store: memory, records: [...map].map(([key, value]) => ({ key, value })), executionDisabled: true, hostedErased: true, confirm: "ERASE READYCHECK CONTENT", at });
      if (map.has("review-v1:900002:1") || map.get("customer-job-v1:1")?.privacyErased !== true || map.get("global-budget-v1:1")?.reserved !== 0.25) throw Error("Synthetic erasure verification failed");
      const proof = { state: "PASSED", at, reported: 2, closedAccountQueued: queued, syntheticContentErased: true, reservationPreserved: true, scope: "ATLASSIAN_TEST_ACCOUNTS_AND_MEMORY_FIXTURE_ONLY", modelCalls: 0, transport: "APP_REQUEST_V2", cycleSource: response?.cycleSource ?? "LEGACY_TEST_FIXTURE", cycleMs: response?.cycleMs ?? null, scheduleVerified: response?.cycleSource === "DEFAULT" || response?.cycleSource === "HEADER" };
      await store4.set(receipt, proof);
      return proof;
    } catch (e) {
      await store4.set(receipt, { state: "FAILED", at, reason: "Privacy rehearsal failed; inspect before retrying.", httpStatus: Number.isInteger(e?.status) ? e.status : null });
      throw Error("Privacy rehearsal failed; no automatic retry.");
    }
  };
}

// forge/src/privacy/backend.js
var import_api4 = require("@forge/api");
var import_kvs4 = require("@forge/kvs");

// forge/src/privacy/service.mjs
var import_node_crypto14 = require("node:crypto");
init_fence();
var FREEZE_MS = 12e4;
var hash3 = (records) => (0, import_node_crypto14.createHash)("sha256").update(JSON.stringify(records.filter((r) => r.key !== PRIVACY_FENCE).sort((a, b) => a.key.localeCompare(b.key)))).digest("hex");
function createPrivacyService({ store: store4, list, canAdminister: canAdminister2, executionDisabled, hostedErased, installationId, now = Date.now }) {
  async function admin(actor) {
    if (!actor || await canAdminister2(actor) !== true) throw Error("Jira administrator permission required for installation-wide data removal");
  }
  async function inventory() {
    const records = await list();
    if (!Array.isArray(records) || records.length > 1e4) throw Error("Inventory incomplete; contact support");
    return records;
  }
  async function inspect(actor) {
    await admin(actor);
    const rows = await inventory(), pi = personalDataInventory(rows), fence = await store4.get(PRIVACY_FENCE) ?? null;
    const freezeElapsed = Boolean(fence && now() - Date.parse(fence.at) >= FREEZE_MS);
    return { installationId, freezeElapsed, counts: planRecords(rows), unclassifiedKeys: rows.filter((r) => requiresReview(r.key)).map((r) => r.key), reporting: { cycleReview: rows.filter((r) => r.key.startsWith("privacy-report-v1:") && r.value?.state === "CYCLE_REVIEW_REQUIRED").length, subjects: pi.identifiedSubjects, reportable: pi.accounts.length, missingAge: pi.missingAgeSubjects, unresolved: pi.unresolved.length, reviewRecords: pi.unresolved, pendingActions: rows.filter((r) => r.key.startsWith("privacy-report-v1:") && r.value?.action).map((r) => ({ accountId: r.value.accountId, action: r.value.action, state: r.value.state })) }, digest: hash3(rows), fence, hostedErased: hostedErased() === true, executionDisabled: executionDisabled() === true };
  }
  async function freeze(actor, input) {
    await admin(actor);
    if (executionDisabled() !== true) throw Error("Publisher must disable all execution first");
    if (input?.confirm !== `FREEZE ${installationId}`) throw Error("Explicit installation confirmation required");
    if (!await store4.get(PRIVACY_FENCE)) await store4.create(PRIVACY_FENCE, { state: "FROZEN", at: new Date(now()).toISOString() });
    return inspect(actor);
  }
  async function erase(actor, input) {
    await admin(actor);
    if (executionDisabled() !== true || hostedErased() !== true) throw Error("Publisher must verify paused execution and hosted cleanup first");
    if (input?.confirm !== `ERASE ${installationId}`) throw Error("Confirm permanent installation-wide content removal");
    const fence = await store4.get(PRIVACY_FENCE);
    if (!fence || !Number.isFinite(Date.parse(fence.at)) || now() - Date.parse(fence.at) < FREEZE_MS) throw Error("Freeze writes and wait at least two minutes before removal");
    const records = await inventory();
    if (input.digest !== hash3(records)) throw Error("Inventory changed; inspect again before confirming");
    await admin(actor);
    const result = await eraseRecords({ records, store: store4, executionDisabled: executionDisabled() === true, hostedErased: hostedErased() === true, confirm: "ERASE READYCHECK CONTENT", at: fence.at });
    const remaining = planRecords(await inventory());
    if (remaining.content !== 0 || remaining.unknown !== 0) {
      await store4.set(PRIVACY_FENCE, { state: "REVIEW_REQUIRED", at: fence.at });
      throw Error("Cleanup not yet confirmed; keep frozen and inspect again");
    }
    return { ...result, retainedReservations: remaining.reservations, externalCopies: "Support must reconcile backups, exports, Jira comments and provider logs separately." };
  }
  return { inspect, freeze, erase };
}

// forge/src/privacy/backend.js
function registerPrivacy(resolver3) {
  const store4 = { get: (k) => import_kvs4.kvs.get(k), set: (k, v) => import_kvs4.kvs.set(k, v), create: (k, v) => import_kvs4.kvs.set(k, v, { keyPolicy: "FAIL_IF_EXISTS" }), delete: (k) => import_kvs4.kvs.delete(k), deleteSecret: (k) => import_kvs4.kvs.deleteSecret(k) };
  const disabled = () => ["READYCHECK_CUSTOMER_ENABLED", "READYCHECK_GLOBAL_ENABLED", "READYCHECK_CUSTOMER_GLOBAL_ENABLED", "READYCHECK_JUDGE_DISPATCH_ENABLED", "READYCHECK_OWN_RUNNER_ENABLED", "READYCHECK_SIGN_IN_TEST_ENABLED", "READYCHECK_AI_DRAFT_ENABLED"].every((k) => process.env[k] !== "true") && Number(process.env.READYCHECK_MAX_RUNS ?? 0) === 0 && Number(process.env.READYCHECK_SCRIPTED_MAX_RUNS ?? 0) === 0;
  resolver3.define("dashboard.privacyRehearse", async ({ context: context2 }) => {
    try {
      const test = createPrivacyRehearsal({
        store: store4,
        report: createPrivacyTransport({ request: (options) => (0, import_api4.asApp)().requestAtlassian(import_api4.route`/app/report-accounts`, options) }),
        environmentType: (0, import_api4.getAppContext)().environmentType,
        executionDisabled: disabled,
        canAdminister: async () => {
          const r = await (0, import_api4.asUser)().requestJira(import_api4.route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
          return r.ok && (await r.json()).permissions?.ADMINISTER?.havePermission === true;
        }
      });
      return { ok: true, data: await test(context2?.accountId) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
  for (const action of ["inspect", "freeze", "erase"]) resolver3.define("dashboard.privacy" + action[0].toUpperCase() + action.slice(1), async ({ context: context2, payload }) => {
    try {
      const installationId = (0, import_api4.getAppContext)().installationAri.toString();
      const service2 = createPrivacyService({
        store: store4,
        installationId,
        executionDisabled: disabled,
        // Publisher sets this exact installation binding only after the stopped-service
        // cleanup and backup review. The frontend cannot self-attest hosted erasure.
        hostedErased: () => process.env.READYCHECK_PRIVACY_HOSTED_ERASED_INSTALLATION === installationId,
        canAdminister: async () => {
          const r = await (0, import_api4.asUser)().requestJira(import_api4.route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
          return r.ok && (await r.json()).permissions?.ADMINISTER?.havePermission === true;
        },
        list: async () => {
          let cursor;
          const rows = [];
          for (let page = 0; page < 100; page++) {
            let query = import_kvs4.kvs.query().limit(100);
            if (cursor) query = query.cursor(cursor);
            const result = await query.getMany();
            rows.push(...result.results);
            if (!result.nextCursor) return rows;
            if (result.nextCursor === cursor) throw Error("Inventory cursor stalled");
            cursor = result.nextCursor;
          }
          throw Error("Inventory exceeds supported limit; contact support");
        }
      });
      const data = await service2[action](context2?.accountId, payload ?? {});
      return { ok: true, data: { ...data, installationCheck: { environment: (0, import_api4.getAppContext)().environmentType, license: (0, import_api4.getAppContext)().license?.active === true ? "ACTIVE" : (0, import_api4.getAppContext)().license?.active === false ? "INACTIVE" : "NOT_REPORTED", simulated: (0, import_api4.getAppContext)().environmentType !== "PRODUCTION" }, rehearsalAvailable: (0, import_api4.getAppContext)().environmentType === "DEVELOPMENT" && disabled(), rehearsal: await store4.get("privacy-rehearsal-v2") ?? null } };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
}

// forge/src/dashboard/backend.js
init_remote_path();

// forge/src/customer/backend.js
init_runtime();
var import_api5 = require("@forge/api");
var import_kvs5 = require("@forge/kvs");

// forge/src/review/callback.mjs
init_fence();
var import_node_crypto15 = require("node:crypto");

// runner/agent/browser.mjs
var SIGN_IN_ERRORS = { SIGN_IN_FAILED: "SIGN_IN_FAILED: Sign-in did not complete.", SIGN_IN_FORM_UNSUPPORTED: "SIGN_IN_FORM_UNSUPPORTED: The sign-in page has no standard password form that posts to the preview site.", SIGN_IN_OTP_UNAVAILABLE: "SIGN_IN_OTP_UNAVAILABLE: The site asked for a one-time code that could not be supplied." };
function secretVariants(value) {
  const v = String(value ?? "");
  if (!v) return [];
  const html = v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  return [.../* @__PURE__ */ new Set([v, encodeURIComponent(v), encodeURIComponent(v).replace(/%20/g, "+"), html, html.replace(/&#39;/g, "&#x27;")])].sort((a, b) => b.length - a.length);
}

// forge/src/review/sign-in-test-codes.mjs
var plain2 = (text) => String(text).replace(/^[A-Z_]+: /, "");
var SIGN_IN_TEST_MESSAGES = Object.freeze({
  SIGN_IN_OK: "Signed in. The site went to {path}.",
  ...Object.fromEntries(Object.entries(SIGN_IN_ERRORS).map(([code, text]) => [code, plain2(text)])),
  SIGN_IN_TEST_RATE_LIMITED: "You can test sign-in 3 times an hour for each project. Try again a little later.",
  SIGN_IN_TEST_BUSY: "ReadyCheck's browser is busy. Try again in a minute.",
  SIGN_IN_TEST_PREVIEW_UNVERIFIED: "The marker file was not found on the preview, or the preview did not pass its check.",
  SIGN_IN_TEST_CHANGED: "The test account or preview changed. Refresh and try again.",
  SIGN_IN_TEST_UNAVAILABLE: "ReadyCheck's browser could not run the test. Try again in a minute.",
  SIGN_IN_TEST_EXPIRED: "No result within 3 minutes. Try again."
});
var HOSTED_RESULT_CODES = Object.freeze(["SIGN_IN_OK", ...Object.keys(SIGN_IN_ERRORS), "SIGN_IN_TEST_PREVIEW_UNVERIFIED", "SIGN_IN_TEST_CHANGED", "SIGN_IN_TEST_UNAVAILABLE"]);
var SIGN_IN_TEST_ACTIONS = Object.freeze(["signin-admit", "signin-credentials", "signin-totp", "signin-complete"]);
var LANDED_MAX = 120;
var validRequestId = (v) => typeof v === "string" && /^[1-9]\d{0,14}$/.test(v);
var validLanded = (v) => typeof v === "string" && v.length >= 1 && v.length <= LANDED_MAX && /^\/[\x21-\x7e]*$/.test(v) && !/[?#]/.test(v);
var escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function scrubLanded(raw, { password = "", username = "", codes = [] } = {}) {
  if (typeof raw !== "string" || raw.length >= 300) return "";
  const user = String(username ?? ""), local = user.includes("@") ? user.slice(0, user.lastIndexOf("@")) : "";
  const secrets3 = [password, user, local.length >= 3 ? local : "", ...Array.isArray(codes) ? codes : []].map((v) => String(v ?? "")).filter(Boolean);
  const needles = [...new Set(secrets3.flatMap(secretVariants))].sort((a, b) => b.length - a.length);
  let path = raw.split(/[?#]/)[0];
  for (const n of needles) path = path.replace(new RegExp(escapeRe(n), "gi"), "[hidden]");
  path = path.slice(0, LANDED_MAX);
  if (!validLanded(path)) return "";
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
  }
  const low = [path.toLowerCase(), decoded.toLowerCase()];
  if (secrets3.some((s) => low.some((t) => t.includes(s.toLowerCase())))) return "";
  return path;
}

// forge/src/review/callback.mjs
var callbackKey = (project, revision) => `hosted-callback-v1:${project}:${revision}`;
var CALLBACK_MAX_BYTES = 256e3;
function createCallbackSetup({ secrets: secrets3, getUrl, identity: identity2 }) {
  return async (projectKey, setupRevision) => {
    const key = callbackKey(projectKey, setupRevision);
    let saved = await secrets3.get(key);
    if (!saved) {
      const binding = await identity2();
      const value = { url: await getUrl(), secret: (0, import_node_crypto15.randomBytes)(32).toString("hex"), ...binding, projectKey, setupRevision };
      await secrets3.create(key, value);
      saved = value;
    }
    return saved;
  };
}
function createCallbackHandler({ secrets: secrets3, store: store4, identity: identity2, execution: execution2, projectForJob, customer: customer2, signInTest: signInTest2 = null, draft: draft2 = null, now = Date.now }) {
  return async (request) => {
    const deny = () => ({ statusCode: 403, headers: { "Content-Type": ["application/json"], "Cache-Control": ["no-store"] }, body: JSON.stringify({ error: "Callback unavailable" }) });
    let input;
    try {
      if (Buffer.byteLength(request.body ?? "") > CALLBACK_MAX_BYTES) return deny();
      input = JSON.parse(request.body);
    } catch {
      return deny();
    }
    const { projectKey, setupRevision } = input;
    if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(projectKey ?? "") || !Number.isInteger(setupRevision) || setupRevision < 1 || setupRevision > 100) return deny();
    const secret = await secrets3.get(callbackKey(projectKey, setupRevision));
    if (!secret) return deny();
    const binding = await identity2();
    if (["appId", "environmentId", "installationId"].some((k) => secret[k] !== binding[k])) return deny();
    const active = async () => {
      await assertPrivacyActive(store4);
      const operation = await store4.get(`hosted-setup-v1:${projectKey}:${setupRevision}`);
      if (operation?.operation !== "CONNECT" || await store4.get(`hosted-setup-v1:${projectKey}:${setupRevision + 1}`)) throw Error("Connection superseded or disconnected");
    };
    const service2 = { probe: async () => {
      await active();
      return { ...binding, projectKey, setupRevision, executionEnabled: false };
    } };
    for (const action of ["admit", "authorize", "complete", "credentials", "totp", "frame"]) service2[action] = async (args) => {
      await active();
      const target = args.jobKind === "CUSTOMER" ? customer2 : null;
      if (["admit", "credentials", "totp", "frame"].includes(action) && !target) throw Error("Customer admission required");
      if (await (target ? target.projectForJob(args) : projectForJob(args)) !== projectKey) throw Error("Job belongs to another project");
      if (action === "complete" && !["SONNET", "GEMINI", "DETERMINISTIC"].includes(args.result?.provenance)) throw Error("Recorded evidence cannot become a live result");
      return (target ?? execution2)[action](args);
    };
    for (const action of SIGN_IN_TEST_ACTIONS) service2[action] = async (args) => {
      await active();
      if (!signInTest2 || args.jobKind !== void 0 || args.slot !== void 0) throw Error("Not a sign-in test");
      return signInTest2[action.slice(7)](args);
    };
    service2.authorizeDraft = async (args) => {
      await active();
      if (!draft2 || args.jobKind !== void 0 || args.slot !== void 0) throw Error("Not a draft");
      return draft2.authorize({ ...args, projectKey, setupRevision });
    };
    service2.draft = async (args) => {
      await active();
      if (!draft2 || args.jobKind !== void 0 || args.slot !== void 0) throw Error("Not a draft");
      return draft2.complete({ ...args, projectKey, setupRevision });
    };
    return createGateway({ service: service2, secret: secret.secret, now, actions: ["probe", "admit", "authorize", "complete", "credentials", "totp", "frame", ...SIGN_IN_TEST_ACTIONS, "authorizeDraft", "draft"], maxBytes: CALLBACK_MAX_BYTES })(request);
  };
}

// forge/src/review/sign-in-test-callbacks.mjs
var import_node_crypto17 = require("node:crypto");
init_fence();
init_test_account();

// forge/src/review/sign-in-test.mjs
var import_node_crypto16 = require("node:crypto");
init_fence();
init_project_config();
init_sign_in_path();
init_test_account();
var signInTestKey = (projectKey, n) => `signin-test-v1:${projectKey}:${n}`;
var signInLastKey = (projectKey) => `signin-test-last-v1:${projectKey}`;
var signInRateKey = (scope, window2, n) => `signin-rate-v1:${scope}:${window2}:${n}`;
var SIGN_IN_TEST_TTL_MS = 18e4;
var PROJECT_HOURLY = 3;
var SITE_DAILY = 20;
var PROJECT4 = /^[A-Z][A-Z0-9_]{0,19}$/;
async function currentConnection(store4, projectKey) {
  for (let n = 1; n <= 100; n++) {
    if (!await store4.get(`hosted-setup-v1:${projectKey}:${n}`)) {
      const last = n > 1 ? await store4.get(`hosted-setup-v1:${projectKey}:${n - 1}`) : null;
      return last?.operation === "CONNECT" ? n - 1 : 0;
    }
  }
  return 0;
}
async function claimRate(store4, scope, window2, max, at, ttlSeconds) {
  for (let n = 1; n <= max; n++) {
    try {
      await store4.create(signInRateKey(scope, window2, n), { at }, { ttlSeconds });
      return n;
    } catch {
    }
  }
  return 0;
}
async function signInTestProblem({ store: store4, previewUrlFor, now }, record) {
  if (now() >= record.expiresAt) return "SIGN_IN_TEST_EXPIRED";
  if (await currentConnection(store4, record.projectKey) !== record.setupRevision) return "SIGN_IN_TEST_CHANGED";
  const a = await readTestAccount(store4, record.projectKey);
  if (!a || a.accountRevision !== record.accountRevision || a.loginPath !== record.loginPath || a.origin !== record.origin) return "SIGN_IN_TEST_CHANGED";
  let url;
  try {
    url = validatePreviewUrl(await previewUrlFor(record.projectKey));
  } catch {
    return "SIGN_IN_TEST_CHANGED";
  }
  if (url !== record.previewUrl || new URL(url).origin !== record.origin) return "SIGN_IN_TEST_CHANGED";
  return "";
}
var validRecord = (r, projectKey, id) => Boolean(r) && r.kind === "SIGN_IN_TEST" && r.projectKey === projectKey && String(r.n) === id && Number.isSafeInteger(r.expiresAt);
async function readSignInRecord(store4, projectKey, requestId) {
  if (!PROJECT4.test(projectKey ?? "") || !validRequestId(requestId)) return null;
  const r = await store4.get(signInTestKey(projectKey, requestId));
  return validRecord(r, projectKey, requestId) ? r : null;
}
var shown = (result) => ({ code: result.code, ...result.code === "SIGN_IN_OK" && validLanded(result.landed) ? { landed: result.landed } : {} });
function createSignInTestService({ store: store4, secrets: secrets3, canAdminister: canAdminister2 = async () => false, previewUrlFor, remote, enabled = () => false, now = Date.now, newHex = () => (0, import_node_crypto16.randomBytes)(32).toString("hex") }) {
  const deps = { store: store4, previewUrlFor, now };
  const assertKey = (projectKey) => {
    const k = String(projectKey ?? "").trim().toUpperCase();
    if (!PROJECT4.test(k)) throw Error("Invalid Jira project key.");
    return k;
  };
  const refused = (code) => ({ state: "DONE", code });
  async function finish(key, code) {
    try {
      await store4.create(key + ":result", { code, at: new Date(now()).toISOString() });
    } catch {
    }
  }
  async function forget(projectKey, n) {
    const key = signInTestKey(projectKey, n);
    try {
      await secrets3.delete(key);
      for (const k of [key, key + ":result", key + ":admitted", key + ":cred-fetched", key + ":totp-fetched"]) await store4.delete(k);
    } catch {
    }
  }
  return {
    available: () => enabled() === true,
    // Admin only, with the same server-side check as saving the test account.
    async start(projectKey, actor) {
      if (!actor) throw Error("Sign in to Jira before updating project settings.");
      const k = assertKey(projectKey);
      if (await canAdminister2(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
      if (enabled() !== true) throw Error("Test sign-in is not available on this site yet.");
      await assertPrivacyActive(store4);
      const account2 = await readTestAccount(store4, k);
      if (!account2) throw Error("Save a test account before testing sign-in.");
      let previewUrl;
      try {
        previewUrl = validatePreviewUrl(await previewUrlFor(k));
      } catch {
        throw Error("Save a preview site before testing sign-in.");
      }
      const origin = new URL(previewUrl).origin;
      if (account2.origin !== origin) return refused("SIGN_IN_TEST_CHANGED");
      let loginPath = "";
      try {
        loginPath = validateSignInPath(account2.loginPath, previewUrl);
      } catch {
      }
      if (!loginPath || loginPath !== account2.loginPath) return refused("SIGN_IN_TEST_CHANGED");
      const setupRevision = await currentConnection(store4, k);
      if (!setupRevision) throw Error("Connect ReadyCheck's browser before testing sign-in.");
      const prior = (await store4.get(signInLastKey(k)))?.n, old = validRequestId(String(prior ?? "")) ? await readSignInRecord(store4, k, String(prior)) : null;
      if (old && !await store4.get(signInTestKey(k, old.n) + ":result") && !await signInTestProblem(deps, old)) return refused("SIGN_IN_TEST_BUSY");
      const at = now(), iso = new Date(at).toISOString(), hour = iso.slice(0, 13), day = iso.slice(0, 10);
      const turn = await claimRate(store4, k, hour, PROJECT_HOURLY, iso, 7200);
      if (!turn) return refused("SIGN_IN_TEST_RATE_LIMITED");
      if (!await claimRate(store4, "site", day, SITE_DAILY, iso, 172800)) return refused("SIGN_IN_TEST_RATE_LIMITED");
      const n = Math.floor(at / 36e5) * 10 + turn, key = signInTestKey(k, n);
      const record = { kind: "SIGN_IN_TEST", id: newHex(), n, projectKey: k, setupRevision, accountRevision: account2.accountRevision, loginPath, previewUrl, origin, actor, startedAt: iso, expiresAt: at + SIGN_IN_TEST_TTL_MS };
      await assertPrivacyActive(store4);
      await store4.create(key, record);
      await secrets3.create(key, { token: newHex() });
      if (old) await forget(k, old.n);
      await store4.set(signInLastKey(k), { n });
      let reply = null;
      try {
        reply = await remote("/v1/sign-in-test", { projectKey: k, setupRevision, requestId: String(n) });
      } catch {
      }
      if (reply?.accepted === true) return { state: "PENDING", requestId: String(n) };
      const code = reply?.accepted === false && ["SIGN_IN_TEST_BUSY", "SIGN_IN_TEST_RATE_LIMITED"].includes(reply.code) ? reply.code : "SIGN_IN_TEST_UNAVAILABLE";
      await finish(key, code);
      return refused(code);
    },
    // Read only. Returns the state, the fixed code and the landing path, and only to the person who started the test.
    async status(projectKey, requestId, actor) {
      const k = assertKey(projectKey), gone = { state: "EXPIRED", code: "SIGN_IN_TEST_EXPIRED" };
      const r = await readSignInRecord(store4, k, String(requestId ?? ""));
      if (!r || !actor || r.actor !== actor) return gone;
      const result = await store4.get(signInTestKey(k, r.n) + ":result");
      if (result) return { state: "DONE", ...shown(result) };
      const problem = await signInTestProblem(deps, r);
      if (problem === "SIGN_IN_TEST_EXPIRED") return gone;
      if (problem) return refused(problem);
      return { state: "PENDING" };
    },
    // For the setup checklist: the last finished test's code and time. No landing path.
    async last(projectKey) {
      const k = assertKey(projectKey), n = (await store4.get(signInLastKey(k)))?.n;
      const r = await readSignInRecord(store4, k, String(n ?? ""));
      if (!r) return null;
      const a = await readTestAccount(store4, k);
      if (!a || a.accountRevision !== r.accountRevision) return null;
      const result = await store4.get(signInTestKey(k, r.n) + ":result");
      return result && typeof result.code === "string" && typeof result.at === "string" ? { code: result.code, at: result.at } : null;
    }
  };
}

// forge/src/review/sign-in-test-callbacks.mjs
var sameText2 = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && (0, import_node_crypto17.timingSafeEqual)(x, y);
};
var only = (input, keys) => Object.keys(input).every((k) => keys.includes(k));
function createSignInTestCallbacks({ store: store4, secrets: secrets3, previewUrlFor, siteToken = null, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const deps = { store: store4, previewUrlFor, now };
  async function check(r) {
    if (await store4.get(signInTestKey(r.projectKey, r.n) + ":result")) throw Error("Sign-in test complete");
    const problem = await signInTestProblem(deps, r);
    if (problem) throw Error(problem);
  }
  async function load(input, keys, withToken = true) {
    await assertPrivacyActive(store4);
    if (!input || typeof input !== "object" || !only(input, ["projectKey", "setupRevision", "requestId", ...keys]) || input.jobKind !== void 0 || input.slot !== void 0) throw Error("Not a sign-in test");
    const r = await readSignInRecord(store4, input.projectKey, input.requestId);
    if (!r || r.setupRevision !== input.setupRevision) throw Error("Unknown sign-in test");
    const key = signInTestKey(r.projectKey, r.n);
    if (withToken && !sameText2(input.token, (await secrets3.get(key))?.token)) throw Error("Invalid sign-in test credential");
    await check(r);
    return { r, key };
  }
  const stamp = () => ({ at: new Date(now()).toISOString() });
  const account2 = async (r) => {
    const a = await secrets3.get(testAccountSecretKey(r.projectKey));
    if (!a || a.revision !== r.accountRevision || a.loginPath !== r.loginPath || a.origin !== r.origin || typeof a.username !== "string" || typeof a.password !== "string") throw Error("SIGN_IN_TEST_CHANGED");
    return a;
  };
  return {
    // Once per test. Hands the browser service what it needs to find the sign-in page, and the test's own credential.
    async admit(input) {
      const { r, key } = await load(input, [], false);
      try {
        await store4.create(key + ":admitted", stamp());
      } catch {
        throw Error("Sign-in test already started");
      }
      const token = (await secrets3.get(key))?.token;
      if (typeof token !== "string" || token.length < 32) throw Error("Unknown sign-in test");
      await check(r);
      const st = siteToken ? await siteToken(r.projectKey, r.previewUrl) : null;
      return { id: r.id, token, previewUrl: r.previewUrl, loginPath: r.loginPath, accountRevision: r.accountRevision, ...st ? { siteToken: st } : {} };
    },
    // Single use: the marker is written before the secret is read, and anything that goes wrong afterwards fails closed.
    async credentials(input) {
      const { r, key } = await load(input, ["token"]);
      if (!await store4.get(key + ":admitted")) throw Error("Sign-in test not started");
      try {
        await store4.create(key + ":cred-fetched", stamp());
      } catch {
        throw Error("Test account already used for this test");
      }
      const a = await account2(r);
      await check(r);
      return { username: a.username, password: a.password };
    },
    // The authenticator key never leaves Jira: one current code, once, after the password was issued.
    async totp(input) {
      const { r, key } = await load(input, ["token"]);
      if (!await store4.get(key + ":cred-fetched")) throw Error("One-time code is not available yet");
      try {
        await store4.create(key + ":totp-fetched", stamp());
      } catch {
        throw Error("One-time code already used for this test");
      }
      const a = await account2(r);
      if (typeof a.totpSecret !== "string") throw Error("No authenticator key is saved for this test account");
      const keyBytes = base32Bytes(a.totpSecret), left = totpSecondsLeft(now());
      if (left < 5) await sleep((left + 1) * 1e3);
      await check(r);
      return { totpCode: totp(keyBytes, now()) };
    },
    // Stores {code, landed, at} and nothing else. Extra fields, unknown codes and anything that is not a plain path are refused.
    async complete(input) {
      const { r, key } = await load(input, ["token", "code", "landed"]);
      if (!HOSTED_RESULT_CODES.includes(input.code)) throw Error("Invalid result");
      if (input.landed !== void 0 && (input.code !== "SIGN_IN_OK" || !validLanded(input.landed))) throw Error("Invalid result");
      if (!await store4.get(key + ":admitted")) throw Error("Sign-in test not started");
      let landed = "";
      if (input.code === "SIGN_IN_OK") {
        if (!await store4.get(key + ":cred-fetched")) throw Error("Invalid result");
        if (input.landed !== void 0) {
          const a = await account2(r), codes = [];
          if (typeof a.totpSecret === "string") {
            const bytes = base32Bytes(a.totpSecret);
            for (let step = -7; step <= 1; step++) codes.push(totp(bytes, now() + step * 3e4));
          }
          landed = scrubLanded(input.landed, { password: a.password, username: a.username, codes });
        }
      }
      const result = { code: input.code, ...landed ? { landed } : {}, at: new Date(now()).toISOString() };
      try {
        await store4.create(key + ":result", result);
      } catch {
        throw Error("Sign-in test complete");
      }
      return { recorded: true };
    }
  };
}

// forge/src/customer/backend.js
init_project_config();
init_core();
init_domain();
var store3 = { get: (key) => import_kvs5.kvs.get(key) };
var secrets2 = { get: (key) => import_kvs5.kvs.getSecret(key), create: (key, value) => import_kvs5.kvs.setSecret(key, value, { keyPolicy: "FAIL_IF_EXISTS" }) };
function identity() {
  const c = (0, import_api5.getAppContext)();
  return { appId: c.appAri.toString(), environmentId: c.environmentAri.toString(), installationId: c.installationAri.toString() };
}
var prepareCallback = createCallbackSetup({ secrets: secrets2, identity, getUrl: () => import_api5.webTrigger.getUrl("readycheck-customer-callback") });
var testStore = { get: (key) => import_kvs5.kvs.get(key), create: (key, value) => import_kvs5.kvs.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" }) };
var signInTest = createSignInTestCallbacks({ siteToken: targetCheck.siteToken, store: testStore, secrets: { get: (key) => import_kvs5.kvs.getSecret(key) }, previewUrlFor: async (k) => (await createProjectConfigService({ store: testStore }).get(k)).defaultPreviewUrl });
var draftStore = { get: (key) => import_kvs5.kvs.get(key), set: (key, value) => import_kvs5.kvs.set(key, value), create: (key, value) => import_kvs5.kvs.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" }), delete: (key) => import_kvs5.kvs.delete(key) };
var draft = createAiDraftService({ store: draftStore, currentSourceHash: async (issueId) => {
  const r = await (0, import_api5.asApp)().requestJira(import_api5.route`/rest/api/3/issue/${issueId}?fields=summary,description`);
  if (!r.ok) throw Error("Jira issue unavailable");
  const i = await r.json();
  return issueFingerprint({ key: i.key, title: i.fields.summary, description: flatten(i.fields.description) });
} });
var handler3 = createCallbackHandler({ secrets: secrets2, store: store3, identity, signInTest, draft, customer: customerAdmission, execution: installationExecution, projectForJob: async ({ slot }) => {
  if (!Number.isInteger(slot) || slot < 1 || slot > 10) throw Error("Invalid job");
  const job = await import_kvs5.kvs.get("execution-v1:" + slot);
  if (!job) throw Error("Unknown job");
  const response = await (0, import_api5.asApp)().requestJira(import_api5.route`/rest/api/3/issue/${job.issueId}?fields=project`);
  if (!response.ok) throw Error("Jira issue unavailable");
  return (await response.json()).fields.project.key;
} });

// forge/src/dashboard/backend.js
var ResolverModule2 = __toESM(require("@forge/resolver"));
var import_api6 = require("@forge/api");
var import_kvs6 = require("@forge/kvs");
init_domain();

// forge/src/review/settings-permission.mjs
function canManageSettings(body) {
  return body?.permissions?.ADMINISTER?.havePermission === true && body?.permissions?.ADMINISTER_PROJECTS?.havePermission === true;
}

// forge/src/dashboard/backend.js
init_project_config();
init_site_token();

// forge/src/dashboard/service.mjs
init_requirement_notes();
init_core();
init_service();
init_version();

// forge/src/dashboard/setup-steps.mjs
init_project_config();
init_presentation();
var statusMatch = (statuses, qaStatus) => Array.isArray(statuses) ? statuses.includes(qaStatus) : null;

// forge/src/dashboard/service.mjs
init_presentation();
init_requirement_coverage();
function statusNames(body) {
  if (!Array.isArray(body)) return null;
  const out = [], seen = /* @__PURE__ */ new Set();
  for (const type of body) for (const s of Array.isArray(type?.statuses) ? type.statuses : []) {
    const name = s?.name;
    if (typeof name !== "string" || !name || name !== name.trim() || name.length > 80 || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
    if (out.length === 50) return out;
  }
  return out.length ? out : null;
}
var BOARD_LIMIT = 100;
function extractSprintName(fields) {
  const raw = fields?.sprint ?? fields?.customfield_10020;
  if (!raw) return null;
  const list = Array.isArray(raw) ? raw : [raw];
  const objs = list.filter((s) => s && typeof s === "object" && typeof s.name === "string" && s.name.trim());
  if (!objs.length) return null;
  const active = objs.find((s) => String(s.state ?? "").toLowerCase() === "active");
  return (active ?? objs[objs.length - 1]).name.trim();
}
function extractFixVersions(fields) {
  const list = Array.isArray(fields?.fixVersions) ? fields.fixVersions : [];
  return [...new Set(list.map((v) => typeof v === "string" ? v.trim() : typeof v?.name === "string" ? v.name.trim() : "").filter(Boolean))];
}
function provedNothingJob(job) {
  const verdict = job?.result?.verdict ?? job?.status;
  if (verdict !== "INCONCLUSIVE") return false;
  const ev = job?.result?.evidence;
  return !Array.isArray(ev) || !ev.length || ev.every((e) => typeof e === "string" && e.startsWith("Execution stopped"));
}
function classifyIssueRow({ issue, reviewState, instantChecks: instantChecks4 = [], hostedJobs = [], previewUrl = "", staleNotice = null, runTarget = null, expiryHours = APPROVAL_HOURS, now = Date.now() }) {
  const current = reviewState?.current ?? null;
  const reviewStatus = reviewState?.status ?? statusOf(current, issue);
  const missionVersion = current?.mission?.version ?? null;
  const recordedNotCoveredList = Array.isArray(current?.notCovered) ? current.notCovered.filter((t) => typeof t === "string" && t.trim() && !isFixtureNote(t)) : [];
  const recordedNotCovered = recordedNotCoveredList.length;
  const examplesOnly = current?.checksFrom === "EXAMPLES";
  const previouslyConfirmed = !examplesOnly && recordedNotCovered === 0 && current?.coverageReviewed === true;
  let detectedGapCount = recordedNotCovered, manualCount = 0, firstGap = "";
  if (current && !examplesOnly && issue?.description) {
    try {
      const cov = mapRequirementsToChecks(String(issue.description), current.mission?.criteria ?? [], recordedNotCoveredList);
      const gap = cov.items.find((item) => item.status !== "matched");
      if (gap) firstGap = gap.text.length > 144 ? gap.text.slice(0, 143) + "\u2026" : gap.text;
      manualCount = cov.needsPersonCount;
      detectedGapCount = Math.max(recordedNotCovered, cov.total - cov.matchedCount);
    } catch {
      firstGap = "Coverage could not be evaluated. Review the ticket manually.";
      manualCount = 1;
      detectedGapCount = Math.max(1, recordedNotCovered);
    }
  }
  const coverageReviewed = previouslyConfirmed && !detectedGapCount;
  const coverage = !current ? null : examplesOnly ? "DEMO" : detectedGapCount > 0 ? "PARTIAL" : coverageReviewed ? "REVIEWED" : "UNKNOWN";
  const notCoveredCount = coverage === "PARTIAL" ? detectedGapCount : coverage === "REVIEWED" ? 0 : null;
  const currentInstant = instantChecks4.slice().reverse().find((r) => r.missionVersion === missionVersion && r.approvalRevision === reviewState?.revision) ?? null;
  const otherPreview = (j) => previewUrl && j?.jobKind === "CUSTOMER" && j.location !== "OWN_RUNNER" && j.previewUrl && j.previewUrl !== previewUrl;
  const latestJob = hostedJobs.slice().reverse().find((j) => j.missionVersion === missionVersion && j.approvalRevision === reviewState?.revision) ?? null;
  const activeJob = latestJob?.status === "RUNNING" && !latestJob.result ? latestJob : null;
  const currentHosted = otherPreview(latestJob) ? null : hostedJobs.slice().reverse().find((j) => j.missionVersion === missionVersion && j.approvalRevision === reviewState?.revision && !otherPreview(j) && j.result) ?? null;
  let testedBuild = "", latestVerdict = null, latestMode = null, latestAt = null, latestSummary = "", latestPreviewUrl = "";
  if (currentHosted && (!currentInstant || Date.parse(currentHosted.result.completedAt ?? currentHosted.startedAt) >= Date.parse(currentInstant.at))) {
    testedBuild = String(currentHosted.build ?? "").slice(0, 10);
    latestVerdict = currentHosted.result.verdict;
    latestMode = currentHosted.mode;
    latestAt = currentHosted.result.completedAt ?? currentHosted.startedAt;
    latestSummary = currentHosted.result.reason ?? "";
    latestPreviewUrl = currentHosted.previewUrl ?? "";
  } else if (currentInstant) {
    latestVerdict = currentInstant.verdict;
    latestMode = currentInstant.mode;
    latestAt = currentInstant.at;
    latestSummary = currentInstant.summary ?? "";
    latestPreviewUrl = currentInstant.previewUrl ?? "";
  }
  let bucket = "NOT_STARTED", approvalLapsed2 = false, approvalMoved = false, repeatBuildRun = null;
  if (reviewStatus === "STALE") bucket = "STALE";
  else if (reviewStatus === "APPROVED") {
    const lapse = current?.at ? approvalLapse({ at: current.at, target: runTarget, now, expiryHours }) : { expired: false, moved: false };
    approvalLapsed2 = lapse.expired || lapse.moved;
    approvalMoved = lapse.moved;
    if (activeJob) bucket = "RUNNING";
    else if (latestVerdict === "PASSED" && latestMode !== "FORGE_INSTANT_PREVIEW" && approvalLapsed({ at: current?.at, target: runTarget, now, expiryHours })) {
      bucket = "AWAITING_APPROVAL";
      approvalLapsed2 = true;
      approvalMoved = lapse.moved;
      if (currentHosted?.jobKind === "CUSTOMER" && currentHosted?.build && !provedNothingJob(currentHosted)) repeatBuildRun = currentHosted;
    } else if (latestVerdict === "PASSED") bucket = latestMode === "FORGE_INSTANT_PREVIEW" ? "NEEDS_BROWSER" : "VERIFIED_PASSED";
    else if (latestVerdict === "FAILED" || latestVerdict === "BLOCKED") bucket = "FAILED";
    else if (latestVerdict === "PARTIAL" || latestVerdict === "INCONCLUSIVE") bucket = "NEEDS_BROWSER";
    else {
      repeatBuildRun = missionVersion ? hostedJobs.slice().reverse().find((j) => !otherPreview(j) && j.jobKind === "CUSTOMER" && j.missionVersion === missionVersion && j.build && !provedNothingJob(j)) ?? null : null;
      if (lapse.expired || lapse.moved) {
        bucket = "AWAITING_APPROVAL";
        approvalLapsed2 = true;
        approvalMoved = lapse.moved;
      } else bucket = "APPROVED_PENDING_CHECK";
    }
  } else if (reviewStatus === "DRAFT" || reviewStatus === "NEEDS_CLARIFICATION" || reviewStatus === "MODE_CHANGED") {
    bucket = "AWAITING_APPROVAL";
  }
  return {
    id: issue.id,
    key: issue.key,
    title: issue.title,
    jiraStatus: issue.status,
    // In a Done status in Jira: listed, but not counted in the readiness figure.
    done: issue.statusCategory === "done",
    assignee: issue.assignee ?? "Unassigned",
    sprint: typeof issue.sprint === "string" && issue.sprint.trim() ? issue.sprint.trim() : null,
    fixVersions: Array.isArray(issue.fixVersions) ? issue.fixVersions.filter((v) => typeof v === "string" && v.trim()) : [],
    reviewStatus,
    revision: reviewState?.revision ?? 0,
    // The number people see; `revision` stays the raw history position.
    checksVersion: reviewState?.checksVersion ?? checksVersionOf(reviewState?.history ?? [], reviewState?.revision),
    criteriaCount: current?.mission?.criteria?.length ?? 0,
    criteria: reviewStatus === "APPROVED" && Array.isArray(current?.mission?.criteria) ? current.mission.criteria.slice(0, 12) : [],
    testedBuild,
    pendingCount: reviewState?.pendingCount ?? 0,
    latestProvenance: currentHosted?.result?.provenance ?? null,
    coverage,
    coverageReviewed,
    notCoveredCount,
    detectedGapCount,
    manualCount,
    ...firstGap ? { firstGap } : {},
    examplesOnly,
    // Controlled same-build reruns are allowed when explicitly confirmed; never force a deploy hold.
    awaitingNewBuild: false,
    sameBuildTested: Boolean(repeatBuildRun),
    repeatBuild: repeatBuildRun ? String(repeatBuildRun.build).slice(0, 10) : "",
    bucket,
    activeRunId: activeJob?.id ?? null,
    executionPhase: activeJob?.executionPhase ?? null,
    approvalLapsed: approvalLapsed2,
    approvalMoved,
    latestVerdict,
    latestMode,
    latestAt,
    latestSummary,
    latestPreviewUrl,
    staleDetectedAt: reviewStatus === "STALE" ? staleNotice?.detectedAt ?? null : null
  };
}
function loadErrorRow(issue, reviewState = null, reason = "Saved ReadyCheck data could not be loaded.") {
  const current = reviewState?.current ?? null;
  const reviewStatus = reviewState?.status ?? "LOAD_ERROR";
  return {
    id: issue.id,
    key: issue.key,
    title: issue.title,
    jiraStatus: issue.status,
    done: issue.statusCategory === "done",
    assignee: issue.assignee ?? "Unassigned",
    sprint: typeof issue.sprint === "string" && issue.sprint.trim() ? issue.sprint.trim() : null,
    fixVersions: Array.isArray(issue.fixVersions) ? issue.fixVersions.filter((v) => typeof v === "string" && v.trim()) : [],
    reviewStatus,
    revision: reviewState?.revision ?? 0,
    checksVersion: reviewState?.checksVersion ?? checksVersionOf(reviewState?.history ?? [], reviewState?.revision),
    criteriaCount: current?.mission?.criteria?.length ?? 0,
    criteria: [],
    latestProvenance: null,
    coverage: null,
    coverageReviewed: false,
    notCoveredCount: null,
    examplesOnly: false,
    awaitingNewBuild: false,
    repeatBuild: "",
    bucket: "LOAD_ERROR",
    loadError: true,
    loadErrorReason: reason,
    approvalLapsed: false,
    approvalMoved: false,
    latestVerdict: null,
    latestMode: null,
    latestAt: null,
    latestSummary: "",
    latestPreviewUrl: "",
    staleDetectedAt: null
  };
}
function countBuckets(rows) {
  const counts = {
    total: rows.length,
    verifiedPassed: 0,
    partialPassed: 0,
    unreviewedPassed: 0,
    running: 0,
    failed: 0,
    stale: 0,
    needsBrowser: 0,
    approvedPendingCheck: 0,
    waitingNewBuild: 0,
    awaitingApproval: 0,
    lapsedPassed: 0,
    loadError: 0,
    notStarted: 0
  };
  for (const r of rows) {
    if (r.bucket === "VERIFIED_PASSED") {
      if ((r.notCoveredCount ?? 0) > 0 || r.detectedGapCount > 0 || r.examplesOnly === true || r.coverage === "PARTIAL" || r.coverage === "DEMO") counts.partialPassed++;
      else if (r.coverage === "UNKNOWN") counts.unreviewedPassed++;
      else counts.verifiedPassed++;
    } else if (r.bucket === "RUNNING") counts.running++;
    else if (r.bucket === "FAILED") counts.failed++;
    else if (r.bucket === "STALE") counts.stale++;
    else if (r.bucket === "NEEDS_BROWSER") counts.needsBrowser++;
    else if (r.bucket === "APPROVED_PENDING_CHECK") {
      if (r.awaitingNewBuild === true) counts.waitingNewBuild++;
      else counts.approvedPendingCheck++;
    } else if (r.bucket === "AWAITING_APPROVAL") {
      counts.awaitingApproval++;
      if (r.approvalLapsed === true && r.latestVerdict === "PASSED") counts.lapsedPassed++;
    } else if (r.bucket === "LOAD_ERROR") counts.loadError++;
    else counts.notStarted++;
  }
  return counts;
}
function summarizeBoard(projectKey, rows, config, clock = () => (/* @__PURE__ */ new Date()).toISOString(), { truncated = false } = {}) {
  const counts = countBuckets(rows);
  const open = rows.filter((r) => r.done !== true), readiness = { ...countBuckets(open), done: rows.length - open.length };
  readiness.withChecks = Math.max(0, readiness.total - readiness.notStarted - readiness.loadError);
  const blockers = rows.filter((r) => ["FAILED", "STALE"].includes(r.bucket)).map((r) => `${r.key} (${r.bucket === "STALE" ? "out of date: ticket changed since review" : r.latestVerdict})`);
  const anyPassed = counts.verifiedPassed > 0 || counts.partialPassed > 0 || counts.unreviewedPassed > 0;
  const shipConfidence = counts.failed > 0 || counts.stale > 0 ? "BLOCKED" : counts.total > 0 && counts.loadError === 0 && counts.verifiedPassed === counts.total ? "HIGH" : anyPassed ? "PARTIAL" : "UNVERIFIED";
  const sprints = [...new Set(rows.map((r) => r.sprint).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const fixVersions = [...new Set(rows.flatMap((r) => Array.isArray(r.fixVersions) ? r.fixVersions : []).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return {
    projectKey,
    generatedAt: clock(),
    shipConfidence,
    counts,
    readiness,
    limit: BOARD_LIMIT,
    truncated: Boolean(truncated),
    sprints,
    fixVersions,
    blockers,
    config,
    rows
  };
}
function createBoardReader() {
  const pending = /* @__PURE__ */ new Map();
  return (read) => {
    if (!pending.has(read)) pending.set(read, read());
    return pending.get(read);
  };
}
function createDashboardService({ listProjectIssues: listProjectIssues2, listProjectStatuses: listProjectStatuses2 = null, review: review3, instantChecks: instantChecks4, executionStatus: executionStatus2, projectConfig: projectConfig4, staleStore, runTarget = async () => null, clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  async function loadBoard(projectKey, boardRead = createBoardReader()) {
    const k = String(projectKey ?? "").trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(k)) throw Error("Invalid Jira project key.");
    const readStatuses = async () => {
      try {
        return statusNames(await listProjectStatuses2(k));
      } catch {
        return null;
      }
    };
    const [config, listed, statuses, target] = await Promise.all([projectConfig4.get(k), listProjectIssues2(k), listProjectStatuses2 ? readStatuses() : null, runTarget(k).catch(() => null)]);
    const issues = Array.isArray(listed) ? listed : listed?.issues ?? [];
    const truncated = Boolean(!Array.isArray(listed) && listed?.truncated);
    const rows = [];
    const loadReview = (issue) => typeof review3.loadSummary === "function" ? review3.loadSummary(issue) : review3.load(issue.id);
    const capture = (p) => Promise.resolve(p).then((value) => ({ ok: true, value }), (error) => ({ ok: false, error }));
    for (let i = 0; i < issues.length; i += 15) {
      const batch = await Promise.all(issues.slice(i, i + 15).map(async (issue) => {
        const reviewRes = await capture(loadReview(issue));
        if (!reviewRes.ok) return loadErrorRow(issue, null, "Could not load saved checks for this ticket.");
        const reviewState = reviewRes.value;
        if (!reviewState?.current && reviewState?.status === "EMPTY") {
          return classifyIssueRow({ issue, reviewState, instantChecks: [], hostedJobs: [], staleNotice: null, runTarget: target, expiryHours: config?.approvalExpiryHours, now: Date.parse(clock()) || Date.now() });
        }
        const needStale = reviewState?.status === "STALE";
        const [instantRes, execRes, staleNotice] = await Promise.all([
          capture(instantChecks4.list(issue.id)),
          capture(executionStatus2(issue.id, { boardRead })),
          needStale ? staleStore.get(`stale-notice-v1:${issue.id}`).catch(() => null) : Promise.resolve(null)
        ]);
        if (!execRes.ok || !instantRes.ok) {
          return loadErrorRow(issue, reviewState, "Could not load saved browser results for this ticket.");
        }
        return classifyIssueRow({ issue, reviewState, instantChecks: instantRes.value, hostedJobs: execRes.value?.jobs ?? [], previewUrl: config?.defaultPreviewUrl, staleNotice, runTarget: target, expiryHours: config?.approvalExpiryHours, now: Date.parse(clock()) || Date.now() });
      }));
      rows.push(...batch);
    }
    const board = summarizeBoard(k, rows, config, clock, { truncated });
    const statusCounts = {};
    for (const i of issues) if (typeof i.status === "string") statusCounts[i.status] = (statusCounts[i.status] ?? 0) + 1;
    return listProjectStatuses2 ? { ...board, statuses, statusCounts, qaStatusInProject: statusMatch(statuses, config.qaStatus) } : board;
  }
  return { loadBoard };
}

// forge/src/dashboard/backend.js
init_test_account();
init_service2();
init_runtime();

// forge/src/dashboard/panel-pin.mjs
var PANEL_MODULE_KEY = "readycheck-review";
function panelPropertyKey(appId, environmentId) {
  const ok = (s) => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);
  if (!ok(appId) || !ok(environmentId)) return null;
  return `ari:cloud:ecosystem::extension/${appId}/${environmentId}/static/${PANEL_MODULE_KEY}`;
}
var panelShown = (value) => Array.isArray(value) && value.length > 0;
var panelEntry = (now = Date.now(), random = Math.random) => ({ id: Math.floor(random() * 4294967295).toString(16).padStart(8, "0"), added: now, collapsed: false });
function ticketsNeedingPanel(issues, alreadyAdded, limit = 25) {
  return (Array.isArray(issues) ? issues : []).filter((i) => i && !panelShown(i.panelValue) && !alreadyAdded.has(String(i.id))).slice(0, limit);
}

// forge/src/dashboard/backend.js
var Resolver2 = ResolverModule2.default?.default ?? ResolverModule2.default;
var kvStore2 = { get: (k) => import_kvs6.kvs.get(k), set: (k, v) => import_kvs6.kvs.set(k, v), delete: (k) => import_kvs6.kvs.delete(k), deleteSecret: (k) => import_kvs6.kvs.deleteSecret(k), create: (k, v, o) => import_kvs6.kvs.set(k, v, { keyPolicy: "FAIL_IF_EXISTS", ...o?.ttlSeconds ? { ttl: { unit: "SECONDS", value: o.ttlSeconds } } : {} }) };
var accountSecrets = { set: (k, v) => import_kvs6.kvs.setSecret(k, v), create: (k, v) => import_kvs6.kvs.setSecret(k, v, { keyPolicy: "FAIL_IF_EXISTS" }), delete: (k) => import_kvs6.kvs.deleteSecret(k) };
var canAdminister = async (projectKey) => {
  const response = await (0, import_api6.asUser)().requestJira(import_api6.route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=ADMINISTER,ADMINISTER_PROJECTS`, { method: "GET", headers: { Accept: "application/json" } });
  if (!response.ok) throw Error("Unable to verify Jira administrator permission. Settings were not changed.");
  const body = await response.json();
  return canManageSettings(body);
};
var projectConfig2 = createProjectConfigService({ store: kvStore2, canAdminister });
var testAccounts = createTestAccountService({ store: kvStore2, secrets: accountSecrets, canAdminister, previewUrlFor: async (k) => (await projectConfig2.get(k)).defaultPreviewUrl });
var siteTokens = createSiteTokenService({ store: kvStore2, canAdminister, previewUrlFor: async (k) => (await projectConfig2.get(k)).defaultPreviewUrl });
var siteChecks = createSiteCheckService({ store: kvStore2, canAdminister, previewUrlFor: async (k) => (await projectConfig2.get(k)).defaultPreviewUrl, verifyTarget: targetCheck.verifyTarget });
var ownRunners2 = createOwnRunnerService({ store: kvStore2, secrets: { delete: (k) => import_kvs6.kvs.deleteSecret(k) }, canAdminister });
var ownRunnerView = async (projectKey) => ({ available: ownRunnerEnabled(), config: await ownRunners2.config(projectKey), runner: await ownRunners2.status(projectKey), checkedAt: (/* @__PURE__ */ new Date()).toISOString() });
var hostedSetup2 = createHostedSetup({ store: kvStore2, projectConfig: projectConfig2, prepareCallback, enabled: () => process.env.READYCHECK_HOSTED_SETUP_ENABLED === "true", remote: async (path, body) => {
  const response = await (0, import_api6.invokeRemote)("readycheck-onboarding", { path: hostedPath(path), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw Error("ReadyCheck's browser could not be reached. Your preview is saved and nothing was started. Try again in a few minutes.");
  return response.json();
} });
var signInTests = createSignInTestService({ store: kvStore2, secrets: accountSecrets, canAdminister, previewUrlFor: async (k) => (await projectConfig2.get(k)).defaultPreviewUrl, enabled: () => process.env.READYCHECK_SIGN_IN_TEST_ENABLED === "true", remote: async (path, body) => {
  const response = await (0, import_api6.invokeRemote)("readycheck-onboarding", { path: hostedPath(path), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw Error("Unavailable");
  return response.json();
} });
var runsLeft = async (boardRead) => {
  const a = await customerAdmission.allowance(boardRead);
  return { remaining: a.remaining, limit: a.limit, period: a.period, scope: a.scope, executionEnabled: a.executionEnabled, ...a.billingStatus ? { billingStatus: a.billingStatus } : {}, installationId: (0, import_api6.getAppContext)().installationAri.installationId };
};
var instantChecks2 = createInstantCheckService({ store: kvStore2, review: service, fetcher: import_api6.fetch });
var panelKey = () => {
  try {
    const c = (0, import_api6.getAppContext)();
    return panelPropertyKey(c.appAri?.appId, c.environmentAri?.environmentId);
  } catch {
    return null;
  }
};
async function addMissingPanels(issues, key) {
  if (!key) return;
  const missing = ticketsNeedingPanel(issues, /* @__PURE__ */ new Set(), issues.length);
  const marks = await Promise.all(missing.map((i) => import_kvs6.kvs.get(`panel-added-v1:${i.id}`).then((v) => v ? String(i.id) : null).catch(() => null)));
  const todo = ticketsNeedingPanel(missing, new Set(marks.filter(Boolean)), 5);
  await Promise.allSettled(todo.map(async (i) => {
    const r = await (0, import_api6.asUser)().requestJira(import_api6.route`/rest/api/3/issue/${i.key}/properties/${encodeURIComponent(key)}`, { method: "PUT", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify([panelEntry()]) });
    if (r.ok) await import_kvs6.kvs.set(`panel-added-v1:${i.id}`, true);
  }));
}
async function listProjectIssues(projectKey) {
  const jql = `project = "${projectKey}" ORDER BY updated DESC`;
  const key = panelKey();
  const fields = "summary,description,status,assignee,issuetype,fixVersions,customfield_10020";
  const collected = [];
  let nextPageToken = null, truncated = false;
  for (let page = 0; page < 4 && collected.length < BOARD_LIMIT; page++) {
    const remaining = BOARD_LIMIT - collected.length;
    const pageSize = Math.min(50, remaining);
    const path = key ? nextPageToken ? import_api6.route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}&properties=${key}&nextPageToken=${nextPageToken}` : import_api6.route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}&properties=${key}` : nextPageToken ? import_api6.route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}&nextPageToken=${nextPageToken}` : import_api6.route`/rest/api/3/search/jql?jql=${jql}&maxResults=${pageSize}&fields=${fields}`;
    const r = await (0, import_api6.asUser)().requestJira(path, { method: "GET", headers: { Accept: "application/json" } });
    if (!r.ok) throw Error(`Jira project search failed (${r.status}). Check project permissions.`);
    const body = await r.json();
    for (const i of body.issues ?? []) collected.push(i);
    if (body.nextPageToken && body.isLast !== true) {
      if (collected.length >= BOARD_LIMIT || page === 3) {
        truncated = true;
        break;
      }
      nextPageToken = body.nextPageToken;
    } else break;
  }
  const issues = collected.filter((i) => !(Number(i.fields?.issuetype?.hierarchyLevel) > 0)).map((i) => ({
    id: String(i.id),
    key: i.key,
    title: i.fields?.summary ?? "",
    description: flatten(i.fields?.description),
    status: i.fields?.status?.name ?? "Unknown",
    // Read from the status field already requested: 'done' tickets are listed but left out of the readiness figure.
    statusCategory: i.fields?.status?.statusCategory?.key ?? "",
    assignee: i.fields?.assignee?.displayName ?? "Unassigned",
    sprint: extractSprintName(i.fields),
    fixVersions: extractFixVersions(i.fields),
    panelValue: key ? i.properties?.[key] : void 0
  }));
  await addMissingPanels(issues.slice(0, 25), key).catch(() => {
  });
  const clean = issues.map(({ panelValue, ...rest }) => rest);
  return truncated ? { issues: clean, truncated: true } : clean;
}
async function listProjectStatuses(projectKey) {
  const r = await (0, import_api6.asUser)().requestJira(import_api6.route`/rest/api/3/project/${projectKey}/statuses`, { method: "GET", headers: { Accept: "application/json" } });
  if (!r.ok) throw Error(`Jira project statuses could not be read (${r.status}).`);
  return r.json();
}
var dashboard = createDashboardService({ listProjectIssues, listProjectStatuses, review: service, instantChecks: instantChecks2, executionStatus, projectConfig: projectConfig2, staleStore: kvStore2, runTarget: (k) => readOwnConfig(kvStore2, k) });
function projectKeyFrom(context2) {
  const key = context2?.extension?.project?.key;
  if (!context2?.accountId || !/^[A-Z][A-Z0-9_]{0,19}$/i.test(String(key ?? ""))) throw Error("Open the ReadyCheck Release board inside a Jira project while signed in.");
  return { projectKey: String(key).toUpperCase(), actor: context2.accountId };
}
var resolver2 = new Resolver2();
registerPrivacy(resolver2);
resolver2.define("dashboard.load", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    const target = ownRunnerView(projectKey).catch(() => ({ unavailable: true, available: false }));
    const boardRead = createBoardReader();
    const [data, permissions, hosted, testAccount, ownRunner, lastSignInTest, allowance] = await Promise.all([
      dashboard.loadBoard(projectKey, boardRead),
      projectConfig2.permissions(projectKey, actor),
      statusForTarget(target.then((t) => t.unavailable ? t : t.config), () => hostedSetup2.status(projectKey)),
      testAccounts.get(projectKey).catch(() => null),
      target,
      signInTests.last(projectKey).catch(() => null),
      runsLeft(boardRead).catch(() => ({ unavailable: true }))
    ]);
    if (ownRunner.unavailable) throw Error("Runner settings could not be read. Refresh before changing setup.");
    const anyHost = anyHostEnabled() ? await Promise.all([
      permissions?.canConfigure === true ? siteTokens.get(projectKey).catch(() => null) : Promise.resolve(null),
      siteChecks.view(projectKey).catch(() => null)
    ]).then(([siteToken, siteCheck]) => ({ anyHost: true, siteToken, siteCheck })) : {};
    return { ok: true, data: { ...data, permissions, hostedSetup: hosted, testAccount, ownRunner, signInTest: { available: signInTests.available(), last: permissions?.canConfigure === true ? lastSignInTest : null }, allowance, ...anyHost } };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.saveConfig", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    const config = await projectConfig2.save(projectKey, payload ?? {}, actor);
    return { ok: true, data: config };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.saveSignInLink", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await projectConfig2.saveSignInPath(projectKey, payload?.signInPath, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.saveQaStatus", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await projectConfig2.saveQaStatus(projectKey, payload?.qaStatus, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.saveApprovalExpiry", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await projectConfig2.saveApprovalExpiry(projectKey, payload?.approvalExpiryHours, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.saveTestAccount", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await testAccounts.save(projectKey, payload ?? {}, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.removeTestAccount", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await testAccounts.remove(projectKey, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.createSiteToken", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await siteTokens.create(projectKey, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.checkSite", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await siteChecks.check(projectKey, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.testSignIn", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await signInTests.start(projectKey, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.signInTestStatus", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await signInTests.status(projectKey, payload?.requestId, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.saveOwnRunner", async ({ payload, context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    const saved = await ownRunners2.saveConfig(projectKey, payload ?? {}, actor);
    const view = await ownRunnerView(projectKey);
    const hostedSetupStatus = await statusForTarget(view.config, () => hostedSetup2.status(projectKey));
    return { ok: true, data: { ...view, hostedSetupStatus, approvalsReset: saved.approvalsReset } };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.pairOwnRunner", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    const issued = await ownRunners2.createCode(projectKey, actor);
    return { ok: true, data: { ...await ownRunnerView(projectKey), pairing: { ...issued, url: await import_api6.webTrigger.getUrl("readycheck-own-runner") } } };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.ownRunnerStatus", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    if ((await projectConfig2.permissions(projectKey, actor)).canConfigure !== true) throw Error("Jira administrator permission and Administer Projects permission are required.");
    return { ok: true, data: { ...await ownRunnerView(projectKey), checkedAt: (/* @__PURE__ */ new Date()).toISOString() } };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
resolver2.define("dashboard.revokeOwnRunner", async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    await ownRunners2.revoke(projectKey, actor);
    return { ok: true, data: await ownRunnerView(projectKey) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
for (const action of ["connect", "disconnect"]) resolver2.define("dashboard." + action, async ({ context: context2 }) => {
  try {
    const { projectKey, actor } = projectKeyFrom(context2);
    return { ok: true, data: await hostedSetup2[action](projectKey, actor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
var handler4 = resolver2.getDefinitions();

// forge/src/mcp/service.mjs
init_requirement_coverage();
init_behavior_intent();
init_check_shapes();
init_domain();
init_project_config();

// forge/src/execution/explain.mjs
init_presentation();
var REASONS = { "Execution disabled: zero additional runs authorized.": "Browser checks are paused: no runs are available on this site.", "Run allowance reached.": "No runs are left on this site.", "Waiting for approved checks and a verified preview.": "Waiting for approved checks and a preview that has been checked." };
function explainExecution(review3, execution2) {
  const current = (execution2.jobs ?? []).filter((j) => review3.status === "APPROVED" && j.missionVersion === review3.current?.mission.version && j.approvalRevision === review3.revision);
  const latest = current.at(-1);
  if (!latest) return { status: review3.status === "STALE" ? "STALE" : "NOT_TESTED", summary: "There is no browser check result for the current approved version.", excludedOlderRuns: (execution2.jobs ?? []).length, nextStep: review3.status === "APPROVED" ? REASONS[execution2.reason] ?? execution2.reason : "Review the current checks and approve them in the ReadyCheck panel on the Jira ticket." };
  const progress = stageProgressSummary(latest.result, review3.current?.mission?.criteria ?? []);
  const telemetry = telemetryLines(latest.result?.evidence);
  return {
    mode: latest.mode,
    ...latest.result?.provenance ? { provenance: latest.result.provenance } : {},
    status: latest.result?.verdict ?? latest.status,
    summary: latest.result?.reason ?? (latest.status === "INCONCLUSIVE" ? latest.stopped === "RUNNER_REVOKED" ? "The runner was disconnected or replaced before it reported back. Pair a runner, then run again." : latest.location === "OWN_RUNNER" ? "Your runner did not report back within 30 minutes. It was not retried." : "The run did not report back within 15 minutes. It was not retried." : "The run has started. The result has not arrived yet."),
    missionVersion: latest.missionVersion,
    build: latest.build,
    observations: latest.result?.evidence ?? [],
    ...progress ? { stageProgress: progress } : {},
    ...telemetry.length ? { telemetryDiagnostics: telemetry } : {},
    excludedOlderRuns: execution2.jobs.length - current.length,
    nextStep: "Read what the browser saw in the ReadyCheck panel on the Jira ticket. A person decides the ticket status. This result is for one build only."
  };
}

// forge/src/mcp/service.mjs
init_version();
init_check_shapes();

// forge/src/review/playwright-export.mjs
init_check_shapes();
var escJs = (s) => JSON.stringify(String(s ?? ""));
var escRegex = (s) => String(s ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function actionKey(shape) {
  if (!shape?.from || !shape.click && !shape.fill) return "";
  return JSON.stringify([shape.from, shape.click ? "click" : "fill", shape.click || shape.fill, shape.value ?? ""]);
}
var safeFileKey = (key) => String(key ?? "ticket").replace(/[^A-Za-z0-9_-]/g, "-").toLowerCase() || "ticket";
function playwrightSpecFilename(issueKey2) {
  return `readycheck-${safeFileKey(issueKey2)}.spec.ts`;
}
function exportPlaywrightSpec({ issueKey: issueKey2 = "TICKET", title = "", version = null, previewUrl = "", criteria = [] } = {}) {
  const list = Array.isArray(criteria) ? criteria.map((c) => String(c ?? "").trim()).filter(Boolean) : [];
  const shapes = list.map((text) => ({ text, shape: parseCheck(text) }));
  const hasConsoleCheck = shapes.some((x) => x.shape.kind === "NO_CONSOLE_ERRORS");
  const hasNetworkCheck = shapes.some((x) => x.shape.kind === "NO_FAILED_REQUESTS");
  const url = typeof previewUrl === "string" && previewUrl.trim() ? previewUrl.trim() : "https://your-preview-url.example.com/";
  const cleanTitle = String(title ?? "").replace(/[\r\n]+/g, " ").trim();
  const testName = [issueKey2, cleanTitle].filter(Boolean).join(": ") || "ReadyCheck verified flow";
  const lines = [
    `// Generated by ReadyCheck from Jira ${issueKey2}${version ? ` (saved version ${version})` : ""}`,
    `// Saved checks only; export does not certify approval, coverage, or release readiness.`,
    `// Configure test authentication and PREVIEW_URL before running in CI.`,
    `// Run locally or in CI: npx playwright test ${playwrightSpecFilename(issueKey2)}`,
    `import { test, expect } from '@playwright/test';`,
    ``,
    `const PREVIEW_URL = process.env.PREVIEW_URL || ${escJs(url)};`,
    ``,
    `test(${escJs(testName)}, async ({ page }) => {`
  ];
  if (hasConsoleCheck) {
    lines.push(`  const consoleErrors: string[] = [];`);
    lines.push(`  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });`);
    lines.push(`  page.on('pageerror', (err) => consoleErrors.push(err.message));`);
  }
  if (hasNetworkCheck) {
    lines.push(`  const failedRequests: string[] = [];`);
    lines.push(`  page.on('response', (res) => { if (res.status() >= 400) failedRequests.push(\`\${res.request().method()} \${new URL(res.url()).pathname} (HTTP \${res.status()})\`); });`);
  }
  lines.push(`  await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });`);
  const clickControl = (control) => `  await page.getByRole('button', { name: ${escJs(control)}, exact: true }).or(page.getByRole('link', { name: ${escJs(control)}, exact: true })).first().click();`;
  const fillField = (field, val) => `  await page.getByLabel(${escJs(field)}).or(page.getByPlaceholder(${escJs(field)})).first().fill(${escJs(val)});`;
  const ordered = [...shapes.filter((x) => !["NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"].includes(x.shape.kind)), ...shapes.filter((x) => ["NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"].includes(x.shape.kind))];
  let lastVisible = null;
  for (let idx = 0; idx < ordered.length; ) {
    const first = ordered[idx], key = actionKey(first.shape), group = [first];
    let next = idx + 1;
    while (key && next < ordered.length && actionKey(ordered[next].shape) === key) group.push(ordered[next++]);
    lines.push(``);
    for (const [offset, item] of group.entries()) lines.push(`  // Check ${idx + offset + 1}: ${item.text.replace(/[\r\n]+/g, " ")}`);
    if (key) {
      if (lastVisible !== first.shape.from) lines.push(`  await expect(page.getByText(${escJs(first.shape.from)}, { exact: true }).first()).toBeVisible();`);
      for (const { shape } of group) if (/_(NO_LONGER_SEE|STILL_SEE)$/.test(shape.kind) && shape.see !== first.shape.from) lines.push(`  await expect(page.getByText(${escJs(shape.see)}, { exact: true }).first()).toBeVisible();`);
      lines.push(first.shape.click ? clickControl(first.shape.click) : fillField(first.shape.fill, first.shape.value));
      lastVisible = null;
    }
    for (const { text, shape } of group) {
      if (["SEE", "CLICK_THEN_SEE", "FILL_THEN_SEE", "CLICK_THEN_STILL_SEE", "FILL_THEN_STILL_SEE"].includes(shape.kind)) {
        lines.push(`  await expect(page.getByText(${escJs(shape.see)}, { exact: true }).first()).toBeVisible();`);
        lastVisible = shape.see;
      } else if (["NOT_SEE", "CLICK_THEN_NO_LONGER_SEE", "FILL_THEN_NO_LONGER_SEE"].includes(shape.kind)) lines.push(`  await expect(page.getByText(${escJs(shape.see)}, { exact: true })).not.toBeVisible();`);
      else if (["URL_CONTAINS", "CLICK_THEN_URL"].includes(shape.kind)) lines.push(`  await expect(page).toHaveURL(new RegExp(${escJs(escRegex(shape.path))}));`);
      else if (shape.kind === "NO_CONSOLE_ERRORS") lines.push(`  expect(consoleErrors, 'Expected zero console or page errors').toEqual([]);`);
      else if (shape.kind === "NO_FAILED_REQUESTS") lines.push(`  expect(failedRequests, 'Expected zero HTTP 4xx/5xx responses').toEqual([]);`);
      else lines.push(`  test.skip(true, ${escJs("Manual check requires implementation: " + text)});`);
    }
    idx = next;
  }
  lines.push(`});`);
  lines.push(``);
  return lines.join("\n");
}

// forge/src/mcp/service.mjs
function versionStatusText(status, version) {
  return {
    EMPTY: "No checks have been saved for this ticket yet.",
    DRAFT: `Version ${version} is saved but not approved yet.`,
    NEEDS_CLARIFICATION: `Version ${version} is saved but has open questions, so it cannot be approved yet.`,
    APPROVED: `Version ${version} is approved.`,
    STALE: `Version ${version} is out of date: the ticket changed after it was saved.`,
    MODE_CHANGED: `Version ${version} was approved for a different kind of run and needs approval again.`
  }[status] ?? `Version ${version}: ${status}.`;
}
function createMcpService({ review: review3, instantChecks: instantChecks4, executionStatus: executionStatus2, dashboard: dashboard3, projectConfig: projectConfig4, readRemoteLinks: readRemoteLinks2 }) {
  async function resolveIssue(payload) {
    const key = issueKey(payload);
    const state = await review3.load(key);
    if (state.issue.key !== key) throw Error("Use the current Jira key for this ticket. Its key changed.");
    return state;
  }
  async function context2(payload) {
    const state = await resolveIssue(payload);
    const pKey = state.issue.projectKey ?? state.issue.key.split("-")[0];
    const [links, cfg] = await Promise.all([
      readRemoteLinks2(state.issue.id).catch(() => []),
      projectConfig4.get(pKey).catch(() => null)
    ]);
    const linkedContext = extractPreviewContext(state.issue, links);
    return {
      issueKey: state.issue.key,
      title: state.issue.title,
      description: state.issue.description,
      jiraStatus: state.issue.status,
      sourceHash: state.sourceHash,
      reviewRevision: state.revision,
      reviewStatus: state.status,
      version: state.checksVersion ?? checksVersionOf(state.history, state.revision),
      approved: state.status === "APPROVED",
      versionStatus: versionStatusText(state.status, state.checksVersion ?? checksVersionOf(state.history, state.revision)),
      currentCheckKinds: (state.current?.mission?.criteria ?? []).map(classifyCheck),
      pendingSuggestion: state.agentSuggestion ?? null,
      checkShapes: CHECK_SHAPES,
      suggestionLimits: { maxChecks: MAX_CHECKS, maxCheckLength: MAX_CHECK_LENGTH },
      howToSuggest: "Phrase each check in one of the checkShapes and send them with the suggest tool. Prefer SEE and the CLICK_THEN_ and FILL_THEN_ kinds: a browser run cannot confirm NOT_SEE yet, so a NOT_SEE suggestion is shown to the reviewer unticked. To check that text goes away, use a NO_LONGER_SEE kind from a page that shows it. FILL_THEN_SEE types a value into a named field; use harmless test values only, never a password, card number, key or token. A suggestion is only a draft for a person to review in the ReadyCheck panel on the Jira ticket; agents cannot approve a version or start a run.",
      currentCriteria: state.current?.mission?.criteria ?? [],
      openQuestions: state.current?.mission?.questions ?? [],
      linkedContext,
      defaultPreviewUrl: cfg?.defaultPreviewUrl || linkedContext.previews[0]?.url || "",
      ...state.current?.mission?.criteria?.length ? {
        playwrightSpecFile: playwrightSpecFilename(state.issue.key),
        playwrightSpec: exportPlaywrightSpec({
          issueKey: state.issue.key,
          title: state.issue.title,
          version: state.checksVersion ?? checksVersionOf(state.history, state.revision),
          previewUrl: cfg?.defaultPreviewUrl || linkedContext.previews[0]?.url || "",
          criteria: state.current.mission.criteria
        })
      } : {}
    };
  }
  async function explain2(payload) {
    const state = await resolveIssue(payload);
    const [exec, instant] = await Promise.all([
      executionStatus2(state.issue.id).catch(() => ({ jobs: [] })),
      instantChecks4.list(state.issue.id).catch(() => [])
    ]);
    const currentVersion = state.current?.mission?.version ?? null;
    const latestInstant = instant.slice().reverse().find((r) => r.missionVersion === currentVersion && r.approvalRevision === state.revision) ?? null;
    const hosted = explainExecution(state, exec);
    if (state.status === "STALE") {
      const checks = state.current?.mission?.criteria ?? [];
      const actions = checks.map((check) => parseCheck(check));
      const coverage = mapRequirementsToChecks(state.issue.description ?? "", checks, state.current?.notCovered ?? []);
      const gaps = coverage.items.filter((c) => c.status === "unchecked" || c.status === "partial").map((c) => {
        const action = relatedClick(c.text, actions);
        return { requirement: c.text, missing: c.missingObligations, ...action ? { proposedOutcome: action } : {} };
      });
      return {
        issueKey: state.issue.key,
        status: "STALE",
        gaps,
        summary: "These checks are out of date: the ticket changed after the last saved version. Earlier results no longer cover this ticket.",
        hosted,
        latestInstantCheck: latestInstant,
        nextStep: "Review the updated ticket, save a new version of the checks, and approve it again in Jira."
      };
    }
    if (latestInstant) {
      return {
        issueKey: state.issue.key,
        status: latestInstant.verdict,
        summary: latestInstant.summary,
        previewUrl: latestInstant.previewUrl,
        httpStatus: latestInstant.httpStatus,
        checkedAt: latestInstant.at,
        criteriaResults: latestInstant.criteriaResults,
        hosted: hosted.status !== "NOT_TESTED" ? hosted : null,
        nextStep: latestInstant.verdict === "FAILED" ? "Fix what the failed checks describe on the preview branch, redeploy the preview, and check again." : latestInstant.verdict === "PARTIAL" ? "Run a browser check to confirm the remaining checks, which need a real browser." : "The result is ready for a person to read in Jira. ReadyCheck never moves a ticket to Done."
      };
    }
    return { ...hosted, issueKey: state.issue.key, latestInstantCheck: null };
  }
  async function projectReadiness2(payload) {
    const key = String(payload?.projectKey ?? payload?.context?.jira?.projectKey ?? "").trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]{0,19}$/.test(key)) throw Error("Provide a valid Jira project key such as PROJ.");
    const board = await dashboard3.loadBoard(key);
    return {
      projectKey: board.projectKey,
      shipConfidence: board.shipConfidence,
      counts: board.counts,
      blockers: board.blockers,
      tickets: board.rows.slice(0, 15).map((r) => ({ key: r.key, title: r.title, jiraStatus: r.jiraStatus, readyCheckStatus: r.bucket, coverage: r.coverage, manualCount: r.manualCount ?? 0, notCoveredCount: r.notCoveredCount, detectedGapCount: r.detectedGapCount, awaitingNewBuild: r.awaitingNewBuild, latestVerdict: r.latestVerdict, latestSummary: r.latestSummary }))
    };
  }
  async function suggestChecks2(payload, invocation) {
    const key = issueKey({ issueKey: payload?.issueKey });
    const actor = invocation?.accountId ?? invocation?.principal?.accountId ?? null;
    const saved = await review3.suggestChecks(key, { issueKey: key, checks: payload?.checks, agent: payload?.agent }, actor);
    return { issueKey: saved.issueKey, accepted: saved.accepted, status: "SUGGESTED", nextStep: "A person must review and save these checks in the ReadyCheck panel on the Jira ticket, then approve that version. This tool cannot approve or run." };
  }
  return { context: context2, explain: explain2, projectReadiness: projectReadiness2, suggestChecks: suggestChecks2 };
}

// forge/src/mcp/backend.js
var kvStore3 = { get: (k) => import_kvs7.kvs.get(k), set: (k, v) => import_kvs7.kvs.set(k, v), create: (k, v) => import_kvs7.kvs.set(k, v, { keyPolicy: "FAIL_IF_EXISTS" }) };
var projectConfig3 = createProjectConfigService({ store: kvStore3 });
var instantChecks3 = createInstantCheckService({ store: kvStore3, review: service, fetcher: import_api7.fetch });
var dashboard2 = createDashboardService({ listProjectIssues, review: service, instantChecks: instantChecks3, executionStatus, projectConfig: projectConfig3, staleStore: kvStore3 });
async function readRemoteLinks(issueId) {
  const r = await (0, import_api7.asUser)().requestJira(import_api7.route`/rest/api/3/issue/${issueId}/remotelink`, { method: "GET", headers: { Accept: "application/json" } });
  return r.ok ? r.json() : [];
}
var mcp = createMcpService({ review: service, instantChecks: instantChecks3, executionStatus, dashboard: dashboard2, projectConfig: projectConfig3, readRemoteLinks });
var context = async (payload) => mcp.context(payload);
var explain = async (payload) => mcp.explain(payload);
var projectReadiness = async (payload) => mcp.projectReadiness(payload);
var suggestChecks = async (payload, context2) => mcp.suggestChecks(payload, context2);
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  context,
  explain,
  projectReadiness,
  suggestChecks
});
