var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
function customerRunLimit(env, context) {
  const mode = env.READYCHECK_CUSTOMER_ACCESS_MODE ?? "MANUAL";
  const id = context?.installationAri?.installationId;
  if (!id) return 0;
  if (mode === "MANUAL") return installationRunLimit(env.READYCHECK_CUSTOMER_RUN_LIMITS, id);
  if (mode === "FREE_TRIAL") return Math.max(cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS), installationRunLimit(env.READYCHECK_CUSTOMER_RUN_LIMITS, id));
  if (mode !== "MARKETPLACE") return 0;
  const license = context.license;
  if (!["PRODUCTION", "DEVELOPMENT", "STAGING"].includes(context.environmentType) || license?.active !== true) return 0;
  if (license.isEvaluation === true) return cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS);
  if (license.isEvaluation === false) return cap(env.READYCHECK_CUSTOMER_LICENSED_RUNS);
  return Math.min(cap(env.READYCHECK_CUSTOMER_TRIAL_RUNS), cap(env.READYCHECK_CUSTOMER_LICENSED_RUNS));
}
function customerRunPolicy(env, context) {
  const limit = customerRunLimit(env, context);
  const requested = env.READYCHECK_CUSTOMER_ALLOWANCE_PERIOD ?? "LIFETIME";
  if (!["LIFETIME", "UTC_MONTH"].includes(requested)) return { limit: 0, period: "LIFETIME" };
  const paid = env.READYCHECK_CUSTOMER_ACCESS_MODE === "MARKETPLACE" && context?.license?.active === true && context.license.isEvaluation === false;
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
async function synchronizedPolicy({ env, context, fetchPolicy, now = Date.now }) {
  const base = customerRunPolicy(env, context);
  if (env.READYCHECK_CUSTOMER_BILLING_SYNC !== "true") return base;
  const deny = { limit: 0, period: "UTC_MONTH", billingStatus: "PENDING" };
  if (env.READYCHECK_CUSTOMER_ACCESS_MODE !== "MARKETPLACE" || !context?.installationAri?.installationId || context.license?.active !== true) return deny;
  if (context.license.isEvaluation === true) return base;
  if (context.license.isEvaluation !== false || !context.license.ccpEntitlementId) return deny;
  try {
    const value = await fetchPolicy();
    if (value?.billingStatus !== "SYNCED" || value.entitlementId !== context.license.ccpEntitlementId || value.period !== "UTC_MONTH" || !Number.isSafeInteger(value.limit) || value.limit < 0 || value.limit > 1e4 || !Number.isFinite(value.expiresAt) || value.expiresAt <= now() || value.expiresAt > now() + 3e5) return deny;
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
var MAX_CHECKS, MAX_CHECK_LENGTH, MAX_AGENT_LENGTH, MAX_INPUT_LENGTH, CHECK_KINDS, ENDING, isFill, ZERO_ARG_KINDS, STRICT, SENSITIVE_FIELD, LENIENT, compose, QUOTE_LOOKALIKE, codePoint, SHAPE_HELP, notRecognised, CLICK_HELP, FILL_HELP, LAST, FIELDS, HELP, EXAMPLE_CHECKS, onlyExampleChecks;
var init_check_shapes = __esm({
  "forge/src/review/check-shapes.mjs"() {
    MAX_CHECKS = 12;
    MAX_CHECK_LENGTH = 300;
    MAX_AGENT_LENGTH = 40;
    MAX_INPUT_LENGTH = 8e3;
    CHECK_KINDS = ["SEE", "NOT_SEE", "CLICK_THEN_SEE", "FILL_THEN_SEE", "CLICK_THEN_NO_LONGER_SEE", "CLICK_THEN_STILL_SEE", "FILL_THEN_NO_LONGER_SEE", "FILL_THEN_STILL_SEE", "URL_CONTAINS", "CLICK_THEN_URL", "NO_CONSOLE_ERRORS", "NO_FAILED_REQUESTS"];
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
var APPROVAL_HOURS, targetChangedSince, approvalLapse, approvalLapsed, NEEDS_PERSON, needsPerson;
var init_presentation = __esm({
  "forge/src/execution/presentation.mjs"() {
    init_manual_review();
    init_behavior_intent();
    init_requirement_notes();
    init_check_shapes();
    init_version();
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
  for (const row of rows) {
    if (WIKI_ITEM.test(row.line)) {
      row.listed = true;
      row.line = row.line.slice(2);
    }
    const inline = INLINE_AC.exec(row.line.replace(HEADING_MARK, "").replace(/^\*\*(acceptance criteria|ac):\*\*/i, "$1:"));
    const level = headingLevel(row.line);
    const heading = inline ? "" : headingOf(row.line);
    if (inline || heading === "AC") {
      inAc = hasAc = true;
      acLevel = level || 1;
      if (!inline) continue;
    } else if (heading) {
      const name = titleOf(row.line).replace(/:$/, "").trim();
      if (OTHER_TITLE.test(name) || level && level <= acLevel) inAc = false;
      continue;
    }
    const line = inline ? ticketLine(inline[1]).line : row.line;
    if (!line || PLACEHOLDER.test(line)) continue;
    const label = intro && !row.listed && !inAc && UI_TITLE.test(line) && rows.length > 1;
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

// runner/workflow.mjs
var import_node_crypto, fingerprint;
var init_workflow = __esm({
  "runner/workflow.mjs"() {
    import_node_crypto = require("node:crypto");
    fingerprint = (value) => (0, import_node_crypto.createHash)("sha256").update(JSON.stringify(value)).digest("hex");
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
  async function suggestChecks(id, input = {}, actor) {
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
  return { load, loadSummary, suggestChecks, dismissSuggestion, suggest: async (id) => suggest(await readIssue(id)), save: (id, input, actor) => mutate(id, input, actor, "DRAFT_SAVED"), approve: (id, input, actor) => mutate(id, input, actor, "APPROVED") };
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
var fieldTicket, fieldChecks, mugTicket, mugChecks;
var init_demos = __esm({
  "forge/src/shared/demos.mjs"() {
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
function createProjectConfigService({ store: store4, canAdminister = async () => false, clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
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
    if (await canAdminister(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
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
    if (await canAdminister(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    if (typeof signInPath !== "string") throw Error("Enter a sign-in link.");
    const c = await get(k);
    return save(k, { repository: c.repository, vercelProject: c.vercelProject, vercelTeam: c.vercelTeam, qaStatus: c.qaStatus, defaultPreviewUrl: c.defaultPreviewUrl, signInPath }, actor);
  }
  async function saveQaStatus(projectKey, qaStatus, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    if (typeof qaStatus !== "string" || !qaStatus.trim()) throw Error("Choose a ticket status.");
    const c = await get(k);
    return save(k, { repository: c.repository, vercelProject: c.vercelProject, vercelTeam: c.vercelTeam, qaStatus, defaultPreviewUrl: c.defaultPreviewUrl, signInPath: c.signInPath ?? "", approvalExpiryHours: c.approvalExpiryHours }, actor);
  }
  async function saveApprovalExpiry(projectKey, approvalExpiryHours, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = assertKey(projectKey);
    if (await canAdminister(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
    const cleanHours = validateApprovalExpiryHours(approvalExpiryHours);
    const c = await get(k);
    return save(k, { repository: c.repository, vercelProject: c.vercelProject, vercelTeam: c.vercelTeam, qaStatus: c.qaStatus, defaultPreviewUrl: c.defaultPreviewUrl, signInPath: c.signInPath ?? "", approvalExpiryHours: cleanHours }, actor);
  }
  async function permissions(projectKey, actor) {
    const k = assertKey(projectKey);
    if (!actor) return { canConfigure: false };
    try {
      return { canConfigure: await canAdminister(k, actor) === true };
    } catch {
      return { canConfigure: false };
    }
  }
  return { get, save, saveSignInPath, saveQaStatus, saveApprovalExpiry, permissions };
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
  const mac = (0, import_node_crypto2.createHmac)("sha1", keyBytes).update(counter).digest(), o = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(o) & 2147483647) % 10 ** digits).padStart(digits, "0");
}
async function readTestAccount(store4, projectKey) {
  const s = await store4.get(testAccountSummaryKey(projectKey));
  return s && typeof s.accountRevision === "string" ? { loginPath: s.loginPath, usernameMasked: s.usernameMasked, hasTotp: s.hasTotp === true, allowSubmissions: s.allowSubmissions === true, accountRevision: s.accountRevision, origin: s.origin } : null;
}
var import_node_crypto2, testAccountSummaryKey, testAccountSecretKey, totpSecondsLeft;
var init_test_account = __esm({
  "forge/src/review/test-account.mjs"() {
    import_node_crypto2 = require("node:crypto");
    init_fence();
    init_sign_in_path();
    testAccountSummaryKey = (projectKey) => `project-test-account-v1:${String(projectKey).toUpperCase()}`;
    testAccountSecretKey = (projectKey) => `project-test-secret-v1:${String(projectKey).toUpperCase()}`;
    totpSecondsLeft = (timeMs, step = 30) => step - Math.floor(timeMs / 1e3) % step;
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
function createOwnRunnerService({ store: store4, secrets: secrets3, canAdminister = async () => false, now = Date.now, random = (n) => (0, import_node_crypto3.randomBytes)(n), newRevision = () => (0, import_node_crypto3.randomBytes)(12).toString("hex") }) {
  async function admin(projectKey, actor) {
    if (!actor) throw Error("Sign in to Jira before updating project settings.");
    const k = projectKeyOf(projectKey);
    if (await canAdminister(k, actor) !== true) throw Error("Jira administrator permission and Administer Projects permission are required to update project settings.");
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
      const hash2 = sha(code), pointer = await store4.get(codeKey(hash2));
      const record = pointer ? await store4.get(ownChainKey(pointer.projectKey, pointer.n)) : null;
      if (!pointer || record?.operation !== "CODE" || record.codeHash !== hash2 || now() >= record.expiresAt || await store4.get(ownChainKey(pointer.projectKey, pointer.n + 1))) {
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
var import_node_crypto3, ownConfigKey, ownChainKey, ownPendingKey, codeKey, idKey, seenKey, nonceKey, failKey, sha, projectKeyOf, refuse, DEFAULTS;
var init_service2 = __esm({
  "forge/src/own-runner/service.mjs"() {
    import_node_crypto3 = require("node:crypto");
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
    sha = (x) => (0, import_node_crypto3.createHash)("sha256").update(x).digest("hex");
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
function createCustomerAdmission({ store: store4, secrets: secrets3, review: review3, projectConfig, enabled = () => false, runLimit = () => 0, runPolicy = null, remote, preflight, verifyTarget, siteToken = null, ownRunner = null, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const key = customerJobKey, history = createCustomerHistory(store4);
  const jobs = history.all;
  const policy2 = () => runPolicy ? runPolicy() : { limit: runLimit(), period: "LIFETIME" };
  const counted = (list) => list.filter((j) => j.location !== "OWN_RUNNER");
  const OWN_DAILY_LIMIT = 200;
  async function allowance(boardRead) {
    await assertPrivacyActive(store4);
    return periodAllowance(await policy2(), counted(await (boardRead ? boardRead(jobs) : jobs())), enabled(), now());
  }
  const digest2 = (x) => (0, import_node_crypto4.createHash)("sha256").update(JSON.stringify(x)).digest("hex");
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
      const cfg = await projectConfig.get(projectKey);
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
      cfg = await projectConfig.get(j.projectKey);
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
    const projectKey = s.issue.projectKey ?? s.issue.key.split("-")[0], cfg = await projectConfig.get(projectKey), url = validateOwnTarget(oc.targetUrl);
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
    await secrets3.create(key(slot), { token: (0, import_node_crypto4.randomBytes)(32).toString("hex") });
    await store4.set(ownPendingKey(projectKey), { slot });
    return { status: "QUEUED", id: idHash, location: "OWN_RUNNER" };
  }
  async function authorize(input) {
    const j = await get(input), secret = await secrets3.get(key(j.slot));
    if (typeof secret?.token !== "string" || input.token !== secret.token) throw Error("Invalid job credential");
    if (await store4.get(key(j.slot) + ":result")) throw Error("Job complete");
    if (now() >= j.expiresAt) throw Error("Job expired");
    if (!jobWithinAllowance(await policy2(), counted(await jobs()), j)) throw Error("Customer run allowance revoked");
    const s = await approved(j.issueId), cfg = await projectConfig.get(j.projectKey);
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
      const projectKey = s.issue.projectKey ?? s.issue.key.split("-")[0], cfg = await projectConfig.get(projectKey), url = validatePreviewUrl(cfg.defaultPreviewUrl);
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
      await secrets3.create(key(slot), { token: (0, import_node_crypto4.randomBytes)(32).toString("hex") });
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
      const hash2 = digest2(raw), old = await store4.get(key(j.slot) + ":result");
      if (old) {
        if (old.submittedHash !== hash2) throw refuse("Conflicting result");
        return old;
      }
      let reason = "";
      try {
        await ownAuthorize(input, ctx);
      } catch (e) {
        reason = e.runner === true ? e.message : "Approval or target changed";
      }
      if (clean.integrity !== true && !reason) reason = clean.verdict === "INCONCLUSIVE" && clean.reason.trim() ? clean.reason : "Execution integrity was not established";
      const result = { ...clean, ...reason ? { verdict: "INCONCLUSIVE", reason } : {}, attestation: "OWN_RUNNER", completedAt: new Date(now()).toISOString(), submittedHash: hash2 };
      try {
        await store4.create(key(j.slot) + ":result", result);
      } catch {
        const again = await store4.get(key(j.slot) + ":result");
        if (again?.submittedHash === hash2) return again;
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
      const hash2 = digest2(r), old = await store4.get(key(j.slot) + ":result");
      if (old) {
        if (old.submittedHash !== hash2) throw Error("Conflicting result");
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
      const result = { ...safe, ...reason ? { verdict: "INCONCLUSIVE", reason } : {}, completedAt: new Date(now()).toISOString(), submittedHash: hash2 };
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
      let before = input.before, items = [], shown = false;
      do {
        const page = await history.page({ before, limit: 50 });
        for (const j of page.items) {
          if (j.issueId === String(id)) {
            const item = await present(j, !shown && input.before == null);
            if (item.result) shown = true;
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
var import_node_crypto4, NOTHING, PREFLIGHT_MESSAGE;
var init_admission = __esm({
  "forge/src/customer/admission.mjs"() {
    init_fence();
    import_node_crypto4 = require("node:crypto");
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
var import_node_crypto5, INSPECT_FAILED, contractOk, receiptFor;
var init_target = __esm({
  "forge/src/shared/target.mjs"() {
    import_node_crypto5 = require("node:crypto");
    init_project_config();
    INSPECT_FAILED = "The site could not be verified. Check the address and the marker file.";
    contractOk = (contract) => contract.synthetic === true && contract.reset === "fresh-browser-context" && (contract.protocol === "readycheck-browser-v1" && contract.persistence === "browser-only" || ["readycheck-static-catalogue-v1", "readycheck-static-invoice-v1"].includes(contract.protocol));
    receiptFor = (url, origin, contract, html) => {
      const bytes = JSON.stringify({ contract, html });
      return { url, sha: (0, import_node_crypto5.createHash)("sha1").update(bytes).digest("hex"), fixtureHash: (0, import_node_crypto5.createHash)("sha256").update(bytes).digest("hex"), origin, synthetic: true, reset: "fresh-browser-context", targetType: "CONTENT_FINGERPRINT" };
    };
  }
});

// forge/src/review/site-token.mjs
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
var siteTokenKey, siteCheckKey, PROJECT;
var init_site_token = __esm({
  "forge/src/review/site-token.mjs"() {
    init_fence();
    init_project_config();
    siteTokenKey = (projectKey) => `site-token-v1:${projectKey}`;
    siteCheckKey = (projectKey) => `site-check-v1:${projectKey}`;
    PROJECT = /^[A-Z][A-Z0-9_]{0,19}$/;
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

// forge/src/customer/backend.js
var backend_exports = {};
__export(backend_exports, {
  handler: () => handler2,
  prepareCallback: () => prepareCallback
});
module.exports = __toCommonJS(backend_exports);
init_runtime();
var import_api3 = require("@forge/api");
var import_kvs3 = require("@forge/kvs");

// forge/src/review/callback.mjs
init_fence();
var import_node_crypto7 = require("node:crypto");

// forge/src/execution/transport.mjs
var import_node_crypto6 = require("node:crypto");
function signature(secret, timestamp, body) {
  return (0, import_node_crypto6.createHmac)("sha256", secret).update(timestamp + "\n" + body).digest("hex");
}
function createGateway({ service, secret, now = Date.now, actions = ["mission", "claim", "authorize", "complete"], maxBytes = 64e3 }) {
  return async (request) => {
    const reply = (statusCode, data) => ({ statusCode, headers: { "Content-Type": ["application/json"], "Cache-Control": ["no-store"] }, body: JSON.stringify(data) });
    if (!secret || secret.length < 32) return reply(503, { error: "Runner connection is not configured." });
    if (request.method !== "POST") return reply(405, { error: "POST required." });
    const body = request.body ?? "";
    if (Buffer.byteLength(body) > maxBytes) return reply(413, { error: "Request too large." });
    const headers = Object.fromEntries(Object.entries(request.headers ?? {}).map(([k, v]) => [k.toLowerCase(), Array.isArray(v) ? v[0] : v]));
    const stamp = headers["x-readycheck-time"], supplied = headers["x-readycheck-signature"];
    if (!/^\d{13}$/.test(stamp ?? "") || Math.abs(now() - Number(stamp)) > 6e4 || !/^[a-f0-9]{64}$/.test(supplied ?? "") || !(0, import_node_crypto6.timingSafeEqual)(Buffer.from(supplied, "hex"), Buffer.from(signature(secret, stamp, body), "hex"))) return reply(401, { error: "Invalid runner authentication." });
    try {
      const { action, ...input } = JSON.parse(body);
      if (!actions.includes(action)) return reply(400, { error: "Unknown operation." });
      const data = await service[action](action === "mission" ? input.issueId : input);
      return reply(200, { ok: true, data });
    } catch (e) {
      return reply(409, { ok: false, error: e.message });
    }
  };
}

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
      const value = { url: await getUrl(), secret: (0, import_node_crypto7.randomBytes)(32).toString("hex"), ...binding, projectKey, setupRevision };
      await secrets3.create(key, value);
      saved = value;
    }
    return saved;
  };
}
function createCallbackHandler({ secrets: secrets3, store: store4, identity: identity2, execution: execution2, projectForJob, customer, signInTest: signInTest2 = null, draft: draft2 = null, now = Date.now }) {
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
    const service = { probe: async () => {
      await active();
      return { ...binding, projectKey, setupRevision, executionEnabled: false };
    } };
    for (const action of ["admit", "authorize", "complete", "credentials", "totp", "frame"]) service[action] = async (args) => {
      await active();
      const target = args.jobKind === "CUSTOMER" ? customer : null;
      if (["admit", "credentials", "totp", "frame"].includes(action) && !target) throw Error("Customer admission required");
      if (await (target ? target.projectForJob(args) : projectForJob(args)) !== projectKey) throw Error("Job belongs to another project");
      if (action === "complete" && !["SONNET", "GEMINI", "DETERMINISTIC"].includes(args.result?.provenance)) throw Error("Recorded evidence cannot become a live result");
      return (target ?? execution2)[action](args);
    };
    for (const action of SIGN_IN_TEST_ACTIONS) service[action] = async (args) => {
      await active();
      if (!signInTest2 || args.jobKind !== void 0 || args.slot !== void 0) throw Error("Not a sign-in test");
      return signInTest2[action.slice(7)](args);
    };
    service.authorizeDraft = async (args) => {
      await active();
      if (!draft2 || args.jobKind !== void 0 || args.slot !== void 0) throw Error("Not a draft");
      return draft2.authorize({ ...args, projectKey, setupRevision });
    };
    service.draft = async (args) => {
      await active();
      if (!draft2 || args.jobKind !== void 0 || args.slot !== void 0) throw Error("Not a draft");
      return draft2.complete({ ...args, projectKey, setupRevision });
    };
    return createGateway({ service, secret: secret.secret, now, actions: ["probe", "admit", "authorize", "complete", "credentials", "totp", "frame", ...SIGN_IN_TEST_ACTIONS, "authorizeDraft", "draft"], maxBytes: CALLBACK_MAX_BYTES })(request);
  };
}

// forge/src/execution/installation.mjs
function bindInstallation(service, { expected, actual }) {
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
    return service[name](...args);
  };
  bound.status = async (...args) => {
    const s = await service.status(...args);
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
var import_node_crypto8 = require("node:crypto");

// runner/integration/remote-fixture.mjs
function validatePreviewReceipt(d, policy2) {
  const u = new URL(d?.url);
  if (d.environment !== "preview" || d.status !== "success" || d.repository !== policy2.repository || !new RegExp("^" + policy2.vercelProject + "-[a-z0-9]+-" + policy2.vercelTeam + "\\.vercel\\.app$").test(u.hostname) || u.protocol !== "https:" || u.username || u.password || u.port || u.pathname !== "/" || u.search || u.hash || !/^[a-f0-9]{40}$/.test(d.sha)) throw Error("Unverified synthetic preview receipt");
  return u.origin;
}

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
var hash = (v) => (0, import_node_crypto8.createHash)("sha256").update(JSON.stringify(v)).digest("hex");
var digest = (s) => (0, import_node_crypto8.createHash)("sha256").update(String(s)).digest();
var equal = (a, b) => (0, import_node_crypto8.timingSafeEqual)(digest(a), digest(b));
function createExecutionService({ store: store4, review: review3, policy: policy2, now = Date.now, nonce = () => (0, import_node_crypto8.randomBytes)(32).toString("hex") }) {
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
    const baseId = hash({ issueId: String(issueId), mission: s.current.mission.version, sha: deployment.sha });
    let id = baseId, repeatOf;
    if (policy2.repeatOf) {
      const prior = all.find((j) => j.id === policy2.repeatOf), result = prior && await store4.get(prefix + "result:" + prior.slot);
      if (mode !== "BROWSER_AGENT" || !prior || prior.issueId !== String(issueId) || prior.mission.version !== s.current.mission.version || prior.deployment.sha !== deployment.sha || prior.approval.revision !== s.revision || result?.verdict !== "INCONCLUSIVE") throw Error("Explicit repeat does not match a completed inconclusive job and its current approval.");
      repeatOf = prior.id;
      id = hash({ baseId, repeatOf, attempt: prior.slot + 1 });
    }
    if (all.some((j) => j.id === id)) throw Error("This version of the checks and this build already have a reserved run. No automatic retry.");
    if (all.length >= cap2) throw Error("Run allowance reached. No agent was started.");
    const token = nonce();
    const job = { id, ...repeatOf ? { repeatOf } : {}, slot: all.length + 1, issueId: String(issueId), mission: s.current.mission, approval: { revision: s.revision, actor: s.current.actor, at: s.current.at }, deployment, mode, startedAt: new Date(now()).toISOString(), expiresAt: now() + 15 * 6e4, tokenHash: hash(token) };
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
    if (!j || !equal(hash(input.token), j.tokenHash)) throw Error("Invalid job credential.");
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
    const submittedHash = hash(r), existing = await store4.get(prefix + "result:" + j.slot);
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

// forge/src/review/sign-in-test-callbacks.mjs
var import_node_crypto9 = require("node:crypto");
init_fence();
init_test_account();

// forge/src/review/sign-in-test.mjs
init_fence();
init_project_config();
init_sign_in_path();
init_test_account();
var signInTestKey = (projectKey, n) => `signin-test-v1:${projectKey}:${n}`;
var PROJECT2 = /^[A-Z][A-Z0-9_]{0,19}$/;
async function currentConnection(store4, projectKey) {
  for (let n = 1; n <= 100; n++) {
    if (!await store4.get(`hosted-setup-v1:${projectKey}:${n}`)) {
      const last = n > 1 ? await store4.get(`hosted-setup-v1:${projectKey}:${n - 1}`) : null;
      return last?.operation === "CONNECT" ? n - 1 : 0;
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
  if (!PROJECT2.test(projectKey ?? "") || !validRequestId(requestId)) return null;
  const r = await store4.get(signInTestKey(projectKey, requestId));
  return validRecord(r, projectKey, requestId) ? r : null;
}

// forge/src/review/sign-in-test-callbacks.mjs
var sameText = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && (0, import_node_crypto9.timingSafeEqual)(x, y);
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
    if (withToken && !sameText(input.token, (await secrets3.get(key))?.token)) throw Error("Invalid sign-in test credential");
    await check(r);
    return { r, key };
  }
  const stamp = () => ({ at: new Date(now()).toISOString() });
  const account = async (r) => {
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
      const a = await account(r);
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
      const a = await account(r);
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
          const a = await account(r), codes = [];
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

// forge/src/review/ai-draft.mjs
var import_node_crypto11 = require("node:crypto");
init_fence();
init_check_shapes();
init_ticket_draft();

// forge/src/review/site-check.mjs
var import_node_crypto10 = require("node:crypto");
init_fence();
init_project_config();
init_site_token();
init_target();
var PROJECT3 = /^[A-Z][A-Z0-9_]{0,19}$/;
var tokenRef = (token) => (0, import_node_crypto10.createHash)("sha256").update(String(token)).digest("hex").slice(0, 16);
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
  if (!PROJECT3.test(projectKey ?? "")) return null;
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
var sha2 = (v) => (0, import_node_crypto11.createHash)("sha256").update(String(v)).digest("hex");
var ISSUE = /^\d{1,18}$/;
var TOKEN2 = /^[a-f0-9]{64}$/;
var PROJECT4 = /^[A-Z][A-Z0-9_]{0,19}$/;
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
function createAiDraftService({ store: store4, review: review3 = null, enabled = aiDraftEnabled, remote = null, previewUrlFor = null, siteToken = async () => null, connectionFor = (k) => hostedRevision(store4, k), siteCheck = (k, url) => readSiteCheck(store4, k, url), currentSourceHash = null, now = Date.now, newToken = () => (0, import_node_crypto11.randomBytes)(32).toString("hex") }) {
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
    if (!ISSUE.test(issueId ?? "") || !TOKEN2.test(leaseToken ?? "") || !PROJECT4.test(projectKey ?? "") || !Number.isInteger(setupRevision)) throw Error("Invalid draft lease");
    const found = await latest(issueId);
    const hash2 = Buffer.from(sha2(leaseToken), "hex");
    if (!found || !TOKEN2.test(found.lease.tokenHash ?? "") || !(0, import_node_crypto11.timingSafeEqual)(hash2, Buffer.from(found.lease.tokenHash, "hex"))) throw Error("Unknown or replaced draft lease");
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

// forge/src/customer/backend.js
init_core();
init_domain();
var store3 = { get: (key) => import_kvs3.kvs.get(key) };
var secrets2 = { get: (key) => import_kvs3.kvs.getSecret(key), create: (key, value) => import_kvs3.kvs.setSecret(key, value, { keyPolicy: "FAIL_IF_EXISTS" }) };
function identity() {
  const c = (0, import_api3.getAppContext)();
  return { appId: c.appAri.toString(), environmentId: c.environmentAri.toString(), installationId: c.installationAri.toString() };
}
var prepareCallback = createCallbackSetup({ secrets: secrets2, identity, getUrl: () => import_api3.webTrigger.getUrl("readycheck-customer-callback") });
var testStore = { get: (key) => import_kvs3.kvs.get(key), create: (key, value) => import_kvs3.kvs.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" }) };
var signInTest = createSignInTestCallbacks({ siteToken: targetCheck.siteToken, store: testStore, secrets: { get: (key) => import_kvs3.kvs.getSecret(key) }, previewUrlFor: async (k) => (await createProjectConfigService({ store: testStore }).get(k)).defaultPreviewUrl });
var draftStore = { get: (key) => import_kvs3.kvs.get(key), set: (key, value) => import_kvs3.kvs.set(key, value), create: (key, value) => import_kvs3.kvs.set(key, value, { keyPolicy: "FAIL_IF_EXISTS" }), delete: (key) => import_kvs3.kvs.delete(key) };
var draft = createAiDraftService({ store: draftStore, currentSourceHash: async (issueId) => {
  const r = await (0, import_api3.asApp)().requestJira(import_api3.route`/rest/api/3/issue/${issueId}?fields=summary,description`);
  if (!r.ok) throw Error("Jira issue unavailable");
  const i = await r.json();
  return issueFingerprint({ key: i.key, title: i.fields.summary, description: flatten(i.fields.description) });
} });
var handler2 = createCallbackHandler({ secrets: secrets2, store: store3, identity, signInTest, draft, customer: customerAdmission, execution: installationExecution, projectForJob: async ({ slot }) => {
  if (!Number.isInteger(slot) || slot < 1 || slot > 10) throw Error("Invalid job");
  const job = await import_kvs3.kvs.get("execution-v1:" + slot);
  if (!job) throw Error("Unknown job");
  const response = await (0, import_api3.asApp)().requestJira(import_api3.route`/rest/api/3/issue/${job.issueId}?fields=project`);
  if (!response.ok) throw Error("Jira issue unavailable");
  return (await response.json()).fields.project.key;
} });
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  handler,
  prepareCallback
});
