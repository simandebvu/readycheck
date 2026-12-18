# ReadyCheck sixth benchmark

**The frozen candidate recovered 39 of 40 short requirements as separate coverage gaps.** The previous matcher recovered three. After inspecting the errors we corrected the parser and replayed the same examples. That replay recovered all 40. Use 39/40 as the fresh result. The replay measures regression coverage.

| Metric | Prior version | First frozen candidate | Corrected replay |
|---|---:|---:|---:|
| Added clause identified exactly as an open item | 3/40 | 39/40 | 40/40 |
| Added clause retained exactly in draft criteria | 2/40 | 39/40 | 40/40 |
| Sufficient tickets accepted | 35/40 | 39/40 | 40/40 |
| Insufficient tickets flagged | 11/40 | 39/40 | 40/40 |
| Insufficient tickets mistakenly accepted | 29 | 1 | 0 |
| Correct binary decisions | 46/80 | 78/80 | 80/80 |
| Pairs with both decisions correct | 6/40 | 38/40 | 40/40 |
| Insufficient tickets routed to manual review | 8 | 20 | 21 |

The scorer credits an empty mapping as a flag under the old binary measure. Exact recovery requires the actual added text in a separate unresolved item. In the corrected replay 21 added clauses requested manual verification and 19 remained unchecked. A visible label cannot prove that a message was never sent or a transaction never happened.

## Where the first candidate failed

- S13 used a Jira numbered item beginning with a hash mark. The candidate misread the positive statement as a heading and returned no coverage items for the sufficient ticket.
- S24 placed a restriction under a nested topic inside acceptance criteria. The parser closed that section too early and accepted an incomplete plan.
- All 24 initial new tests passed. Two existing tests in each source tree caught the placeholder “Nothing here” being offered for AI drafting. The first follow-up also allowed acceptance headings into drafts. Seven tests in each tree exposed that mistake. The intermediate replay and code remain in the intermediate directory. The final fix skips standalone headings while keeping inline criteria.

## Scope and evidence

The candidate shares section parsing across drafts and coverage. It retains short requirements, recognizes common list formatting, and gives specific guidance for prohibitions. Questions, known headings, fixture notes and out-of-scope sections remain excluded. The parser uses heuristics. An ambiguous heading can still be interpreted differently than intended. These are internally authored synthetic cases selected for a known weakness. They establish parser behavior on these inputs only. They do not measure human productivity, general ticket accuracy or actual browser side effects.

All six previously observed prohibitions are permanent tests. Additional tests cover a historical pass, approval, the board, hidden conditions, punctuation, section boundaries, duplicate clauses and the 12-item limit. Final local suites passed 1,073 release tests, 1,068 public repository tests and 45 browser tests. The suites overlap. No Jira deployment or Devpost edits were made.

The final mapper reproduced all five earlier sets byte for byte against the prior mapper. Versions 1 through 4 remained at 80/80 each. Version 5 remained at 76/80 with the same four false alarms. The five earlier ZIP hashes and their internal manifests were checked.

## Reproduce

The SHA-256 of SHA256SUMS announced before evaluation was 2670a816411a685f910b69baa9700b0db0037c982d185a89dd047c7c1ca99f87. Use Node 22, Git, tar, Python 3 and shasum with a clone of https://github.com/simandebvu/readycheck containing commit 1ca7b5ddefad1519dae0ba903d8c7790a90875a5. The runner extracts Forge code into temporary directories and overlays the frozen modules. From this directory, use fresh output names.

~~~sh
shasum -a 256 -c FINAL.sha256
python3 frozen/verify.py
node frozen/run.mjs /path/to/readycheck reproduction
python3 frozen/verify.py reproduction
cmp scores.csv replay.csv
sh replay.sh /path/to/readycheck corrected-reproduction
cmp final-scores.csv replay.csv
~~~

First-run data and scores.csv are the frozen candidate. Final-run data and final-scores.csv are the corrected replay. Exact recovery is printed by the verifier and can be audited against the raw JSON and frozen/cases.json. The corrective changes appear in corrected alongside the complete regression test file.
