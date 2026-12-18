# ReadyCheck fifth benchmark

The revised matcher accepted the six sufficient plans that triggered unnecessary review on v4. All 200 insufficient plans across five sets kept their previous statuses. On the new examples, 36 of 40 sufficient plans passed. The previous matcher accepted 10. The new set deliberately concentrates on display wording that caused unnecessary referrals. It is an internal stress test, so the improvement should not be extrapolated to ordinary Jira tickets.

| Fresh set | Corrected v4 | Frozen v5 |
|---|---:|---:|
| Sufficient plans accepted | 10/40 | 36/40 |
| Insufficient plans flagged | 40/40 | 40/40 |
| False approvals | 0 | 0 |
| Unnecessary referrals | 30 | 4 |
| Correct decisions | 50/80 | 76/80 |
| Pairs with both correct | 10/40 | 36/40 |
| Insufficient plans requiring human review | 35/40 | 35/40 |

The remaining five insufficient plans produced four unchecked results and one partial match. The 95% score measures coverage decisions on synthetic examples. It does not measure autonomous defect detection. The examples were written by the author of the changes.

## Which requirements still cause trouble?

| Case | Sufficient ticket sent to manual review |
|---|---|
| F7 | The subscription notice reads “Renewal due”. |
| F8 | The region label displays “South”. |
| F15 | The region is shown as “North”. |
| F23 | The page says delivery starts at $5. |

The first three receive generic guidance. F23 incorrectly asks for physical delivery verification. Its longer variant involving tax also receives that guidance and earns binary credit for flagging a real gap. No examples were removed or used for tuning.

| Topic | Corrected v4 | Frozen v5 |
|---|---:|---:|
| Display subjects | 8/16 | 14/16 |
| Passive wording | 8/16 | 15/16 |
| Starting prices | 10/16 | 15/16 |
| Restrictions and effects | 8/16 | 16/16 |
| Controls | 16/16 | 16/16 |

## Scope of the safeguard

The new static patterns accept a single, fully matched initial text value and consume the entire sentence. The price parser recognizes a starting amount with currency. Extra clauses, unavailable evidence, wrong amounts and checks after a transition stay subject to coverage checks. A See check verifies visible copy anywhere in the initial view. It cannot establish which field owns that text, its precise position, or a real transaction. The scoring convention treats a component name as context for the copy. If location or field binding matters, verify it separately.

Prior sets scored 80, 80, 80 and 74 out of 80 on corrected v4. The candidate scored 80/80 on each. These are known regression cases. The four baseline output files matched v4's final outputs byte for byte. The four earlier archives and their manifests passed integrity checks.

## Reproduce

The SHA-256 of SHA256SUMS announced before evaluation was c85773c03db84faf0e183c5c59e128c1604801765d9696bdd798657837010086. Use Node 22.23.1, Python 3, Git, tar, shasum and a clone of https://github.com/simandebvu/readycheck containing commit 69ebff7f5099bb1b59db500768326042e9415dc5. Run from this directory with a new output name. The runner overlays the frozen matcher sources on archived Forge code in temporary directories. The original decisions are in first-run and scores.csv.

~~~sh
shasum -a 256 -c FINAL.sha256
python3 frozen/verify.py
node frozen/run.mjs /path/to/readycheck reproduction
python3 frozen/verify.py reproduction
cmp scores.csv replay.csv
~~~

## Local checks

All 20 new tests passed. The release suite passed 1,046 tests and Chromium passed 45. One page-settling timing test in the public suite initially failed during concurrent execution. Its test file then passed separately, followed by all 1,041 public tests on an unchanged rerun. The suites overlap. No live Jira, Devpost or deployment changes.
