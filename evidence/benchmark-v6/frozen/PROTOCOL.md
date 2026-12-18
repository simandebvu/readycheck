# Sixth challenge

Forty fresh synthetic pairs in five groups. For each pair the same plan covers the first ticket and misses the short clause added to the second. Include every case and record both versions. The benchmark author knows the change. No independent testers or browser sessions are involved.

Primary measure is exact recovery of the added clause in its own non-matched coverage item, including punctuation. Also check exact recovery in the draft ticketCriteria list. An unrelated warning receives no recovery credit. Independently report the previous benchmarks’ binary measure. Only nonempty, entirely matched coverage counts as acceptance. Empty output counts as flagged for binary scoring only. Report correct decisions, strict pairs, false approvals, unnecessary flags and manual routing. Any exception invalidates a successful run and must be reported.

Use Git 1ca7b5ddefad1519dae0ba903d8c7790a90875a5 with the frozen modules overlaid. Replay all five earlier suites as regressions. No tuning or replacement of the first results. If pre-existing tests require corrections, keep a separate replay.
