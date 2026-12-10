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

// forge/src/trigger/backend.js
var backend_exports = {};
__export(backend_exports, {
  run: () => run
});
module.exports = __toCommonJS(backend_exports);
var import_api = require("@forge/api");
var import_kvs = require("@forge/kvs");

// runner/workflow.mjs
var import_node_crypto = require("node:crypto");
var fingerprint = (value) => (0, import_node_crypto.createHash)("sha256").update(JSON.stringify(value)).digest("hex");

// runner/integration/core.mjs
var issueFingerprint = (i) => fingerprint({ key: i.key, title: i.title, description: i.description });

// rovo/src/domain.mjs
var blockContainers = /* @__PURE__ */ new Set(["doc", "bulletList", "orderedList", "listItem", "blockquote", "panel", "table", "tableRow", "tableCell", "tableHeader", "taskList", "taskItem"]);
function flatten(node) {
  if (typeof node === "string") return node;
  if (node?.type === "text") return node.text ?? "";
  if (node?.type === "hardBreak") return "\n";
  if (node?.type === "mention") return node.attrs?.text ?? "";
  if (node?.type === "emoji") return node.attrs?.text ?? node.attrs?.shortName ?? "";
  return (node?.content ?? []).map(flatten).join(blockContainers.has(node?.type) ? "\n" : "");
}

// forge/src/review/check-shapes.mjs
var ENDING = { CLICK_THEN_SEE: "see", FILL_THEN_SEE: "see", CLICK_THEN_NO_LONGER_SEE: "no longer see", FILL_THEN_NO_LONGER_SEE: "no longer see", CLICK_THEN_STILL_SEE: "still see", FILL_THEN_STILL_SEE: "still see" };
var isFill = (kind) => kind.startsWith("FILL_");
var STRICT = {
  SEE: /^See "([^"\n]+)"\.?$/,
  NOT_SEE: /^Must not see "([^"\n]+)"\.?$/,
  URL_CONTAINS: /^URL contains "([^"\n]+)"\.?$/,
  CLICK_THEN_URL: /^From "([^"\n]+)", click "([^"\n]+)", then URL contains "([^"\n]+)"\.?$/,
  NO_CONSOLE_ERRORS: /^No console errors\.?$/,
  NO_FAILED_REQUESTS: /^No failed requests\.?$/,
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? new RegExp(`^From "([^"\\n]+)", fill "([^"\\n]+)" with "([^"\\n]*)", then ${e} "([^"\\n]+)"\\.?$`) : new RegExp(`^From "([^"\\n]+)", click "([^"\\n]+)", then ${e} "([^"\\n]+)"\\.?$`)]))
};
var LENIENT = {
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
var compose = {
  SEE: ([a]) => `See "${a}".`,
  NOT_SEE: ([a]) => `Must not see "${a}".`,
  URL_CONTAINS: ([a]) => `URL contains "${a}".`,
  CLICK_THEN_URL: ([a, b, c]) => `From "${a}", click "${b}", then URL contains "${c}".`,
  NO_CONSOLE_ERRORS: () => "No console errors.",
  NO_FAILED_REQUESTS: () => "No failed requests.",
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? ([a, b, c, d]) => `From "${a}", fill "${b}" with "${c}", then ${e} "${d}".` : ([a, b, c]) => `From "${a}", click "${b}", then ${e} "${c}".`]))
};
var CLICK_HELP = 'Write CLICK_THEN_SEE as From "A", click "B", then see "C".';
var FILL_HELP = 'Write FILL_THEN_SEE as From "A", fill "B" with "C", then see "D".';
var LAST = { see: "see", "no longer see": "noLongerSee", "still see": "stillSee" };
var FIELDS = {
  CLICK_THEN_URL: ["from", "click", "path"],
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, isFill(k) ? ["from", "fill", "with", LAST[e]] : ["from", "click", LAST[e]]]))
};
var HELP = {
  CLICK_THEN_URL: 'Write CLICK_THEN_URL as From "A", click "B", then URL contains "/path".',
  ...Object.fromEntries(Object.entries(ENDING).map(([k, e]) => [k, k === "CLICK_THEN_SEE" ? CLICK_HELP : k === "FILL_THEN_SEE" ? FILL_HELP : `Write ${k} as ${compose[k](isFill(k) ? ["A", "B", "C", "D"] : ["A", "B", "C"])}`]))
};
var EXAMPLE_CHECKS = Object.freeze([
  'See "Pack for your next adventure."',
  'See "3 products"',
  'From "3 products", click "Available only", then see "2 products".',
  // The demo catalogue (runner/search-fixture/index.html): Camp Mug is the one sold-out product, so the filter must hide it
  // and keep Trail Backpack. A filter that hid the wrong product would still show "2 products".
  'From "3 products", click "Available only", then no longer see "Camp Mug".',
  'From "3 products", click "Available only", then still see "Trail Backpack".'
]);

// forge/src/review/ticket-draft.mjs
var AUX = "(?:is|are|was|were|should|must|will|would|does|do|did|has|have|can|could)";
var NEGATED_AFTER = new RegExp(`^\\s*(?:(?:button|link|text|message|label|badge|banner|item|option|row|card)\\s+)?(?:${AUX}n['\u2019]t\\b|(?:${AUX}\\s+)?(?:(?:also|then|now)\\s+)?(?:not\\b|no\\s+longer\\b|never\\b|hidden\\b|gone\\b|removed\\b|missing\\b|absent\\b|disappears?\\b))`, "i");
var AVOID = new RegExp([
  String.raw`\b(?:not|never|cannot|no\s+longer|no\s+more|without|hidden|hide|removed?|gone|disappear\w*|dropped|stop(?:s|ped|ping)?|instead\s+of)\b`,
  String.raw`n['\u2019]t\b`,
  String.raw`\b(?:fix\w*|bugs?|replac\w*|renam\w*|chang\w*|previously|used\s+to|broken|wrongly|incorrectly)\b`,
  String.raw`\bfrom\b.*\bto\b`,
  String.raw`\b(?:error|issue|problem)s?\s+(?:where|when|that|in\s+which)\b`
].join("|"), "i");

// forge/src/review/service.mjs
var LIMIT = 50;

// forge/src/trigger/issue-updated.mjs
function createStaleTriggerService({ store, readIssue, clock = () => (/* @__PURE__ */ new Date()).toISOString() }) {
  const reviewKey = (id, n) => `review-v1:${id}:${n}`;
  const staleKey = (id) => `stale-notice-v1:${id}`;
  async function latestReview(id) {
    let last = null;
    for (let n = 1; n <= LIMIT; n++) {
      const e = await store.get(reviewKey(id, n));
      if (!e) break;
      last = e;
    }
    return last;
  }
  async function handleIssueUpdated(event) {
    if (await store.get("privacy-erasure-v1")) return { checked: false, reason: "privacy_erasure" };
    const issueId = String(event?.issue?.id ?? "");
    if (!/^\d+$/.test(issueId)) return { checked: false, reason: "missing_issue_id" };
    const last = await latestReview(issueId);
    if (!last) return { checked: true, stale: false, reason: "no_saved_review" };
    const issue = await readIssue(issueId);
    const currentHash = issueFingerprint(issue);
    if (last.mission?.sourceHash === currentHash) {
      return { checked: true, stale: false, issueKey: issue.key, revision: last.revision };
    }
    const existing = await store.get(staleKey(issueId));
    if (existing?.invalidatedRevision === last.revision && existing?.newSourceHash === currentHash) {
      return { checked: true, stale: true, duplicate: true, issueKey: issue.key, revision: last.revision };
    }
    const notice = {
      issueId,
      issueKey: issue.key,
      detectedAt: clock(),
      invalidatedRevision: last.revision,
      wasApproved: last.type === "APPROVED",
      previousVersion: last.mission.version,
      previousTitle: last.mission.title,
      currentTitle: issue.title,
      newSourceHash: currentHash
    };
    await store.set(staleKey(issueId), notice);
    return { checked: true, stale: true, issueKey: issue.key, notice };
  }
  return { handleIssueUpdated };
}

// forge/src/trigger/backend.js
var service = createStaleTriggerService({
  store: { get: (k) => import_kvs.kvs.get(k), set: (k, v) => import_kvs.kvs.set(k, v) },
  readIssue: async (id) => {
    const r = await (0, import_api.asApp)().requestJira(import_api.route`/rest/api/3/issue/${id}?fields=summary,description,status`);
    if (!r.ok) throw Error(`Jira read failed (${r.status})`);
    const i = await r.json();
    return { id: i.id, key: i.key, title: i.fields.summary, description: flatten(i.fields.description), status: i.fields.status.name };
  }
});
async function run(event) {
  try {
    return await service.handleIssueUpdated(event);
  } catch (e) {
    console.error("ReadyCheck stale trigger error:", e?.message ?? e);
    return { checked: false, error: e?.message ?? "unknown" };
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  run
});
