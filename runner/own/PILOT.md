# Customer pilot measurement worksheet

No customer ROI or onboarding-time results have been established. Complete this with a first-time evaluator on one staging project; keep business data and credentials out of the worksheet.

## First-time evaluator

Ask a QA engineer who has never used ReadyCheck to work from the [quickstart](QUICKSTART.md) on an isolated test project. Have someone with both Jira and project administration permissions available for setup. Record every hint or intervention separately. Use synthetic tickets and a test account.

1. Pair the runner, save a visible-text check and inspect the first result.
2. Run a workflow with a known defect. Give the failed evidence to a developer who has not seen the solution. Ask them to identify the failed expectation and reproduce it.
3. Rerun after the repair. Then change the Jira requirement and ask whether the earlier evidence still proves it. Record the evaluator’s answer before explaining what changed.
4. Include a requirement about keyboard access or role restrictions. Ask the reviewer what the browser proved and what still needs human verification.

## Measurements

| Measure | Existing Jira + Playwright workflow | ReadyCheck | Evidence / caveat |
| --- | --- | --- | --- |
| First install: elapsed minutes | | | Start before setup; finish at first verified result |
| First install: active engineer minutes | | | Include Docker, sign-in and troubleshooting |
| Author and review one equivalent journey | | | Same requirements and reviewer |
| Diagnose a seeded application failure | | | Include time finding evidence |
| Handoff: QA finding to developer understanding | | | Record both participants' active time |
| Maintain checks after one UI change | | | Record both app and check changes |
| Unexpected failures / total runs | | | Classify app defects, invalid checks, infrastructure and unknown |
| Weekly runner operating time and cost | | | Include session refresh and upgrades |

Record project type, evaluator experience, dates, run IDs and sample size. Distinguish elapsed waiting time from active work. Use at least three comparable journeys and repeat after a real UI change. Do not call one demonstration a productivity study.

Calculate net active time saved per journey as baseline minutes minus ReadyCheck minutes, including amortized setup and maintenance. Report negative results too. Keep release approval a team decision.

Pilot exit decision: proceed, iterate or stop. Record the evaluator's reason and unresolved blockers. A successful technical run alone is not purchase approval.
