// Sanitized copies of real synthetic pilot runs. Actor IDs, job IDs and local target omitted.
export const workflowRecording=[
  {
    "run": 32,
    "requestedAt": "2026-12-11T17:50:56.580Z",
    "allowanceCost": 0,
    "result": {
      "completedAt": "2026-12-11T17:51:29.886Z",
      "counts": {
        "failed": 1,
        "passed": 5,
        "total": 6
      },
      "evidence": [
        "PASSED: See \"Signed in as demo reviewer\". [observation 0] Signed in as demo reviewer",
        "PASSED: From \"1 open request\", click \"Open RC-42\", then see \"Request RC-42\". [observation 1] Request RC-42",
        "PASSED: From \"Request RC-42\", fill \"Resolution note\" with \"Replacement sent\", then see \"Draft: Replacement sent\". [observation 2] Draft: Replacement sent",
        "FAILED: From \"Draft: Replacement sent\", click \"Resolve request\", then see \"Status: Resolved\". [observation 3] After click \"Resolve request\", \"Status: Resolved\" was not shown [[hidden]]",
        "PASSED: No console errors. [observation 3] 0 console or page errors",
        "PASSED: No failed requests. [observation 3] 0 failed HTTP requests"
      ],
      "missionVersion": "f7f057792765065b8c62d58f207d5bcc40f257ac1d430fac5c3bb82a550ca53b",
      "provenance": "DETERMINISTIC",
      "steps": [
        "Opened the target page",
        "Used the saved sign-in session",
        "Clicked \u201cOpen RC-42\u201d",
        "Typed \u201cReplacement sent\u201d into \u201cResolution note\u201d",
        "Clicked \u201cResolve request\u201d",
        "Submitted a form to /api/resolve",
        "Read the page 4 times, before and after each action"
      ],
      "verdict": "FAILED"
    }
  },
  {
    "run": 33,
    "requestedAt": "2026-12-11T17:52:25.882Z",
    "allowanceCost": 0,
    "result": {
      "completedAt": "2026-12-11T17:52:52.722Z",
      "counts": {
        "failed": 0,
        "passed": 6,
        "total": 6
      },
      "evidence": [
        "PASSED: See \"Signed in as demo reviewer\". [observation 0] Signed in as demo reviewer",
        "PASSED: From \"1 open request\", click \"Open RC-42\", then see \"Request RC-42\". [observation 1] Request RC-42",
        "PASSED: From \"Request RC-42\", fill \"Resolution note\" with \"Replacement sent\", then see \"Draft: Replacement sent\". [observation 2] Draft: Replacement sent",
        "PASSED: From \"Draft: Replacement sent\", click \"Resolve request\", then see \"Status: Resolved\". [observation 3] Status: Resolved",
        "PASSED: No console errors. [observation 3] 0 console or page errors",
        "PASSED: No failed requests. [observation 3] 0 failed HTTP requests"
      ],
      "missionVersion": "f7f057792765065b8c62d58f207d5bcc40f257ac1d430fac5c3bb82a550ca53b",
      "provenance": "DETERMINISTIC",
      "steps": [
        "Opened the target page",
        "Used the saved sign-in session",
        "Clicked \u201cOpen RC-42\u201d",
        "Typed \u201cReplacement sent\u201d into \u201cResolution note\u201d",
        "Clicked \u201cResolve request\u201d",
        "Submitted a form to /api/resolve",
        "Read the page 4 times, before and after each action"
      ],
      "verdict": "PASSED"
    }
  }
];
