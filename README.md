# HandoffIQ • Delivery support audits

**Was the extra work necessary?** A customer gives order 810 to a chatbot. The bot checks the parcel but leaves the requested ID out of its handoff. Asking for the ID again makes sense to the employee. A better handoff could have saved the customer a second question.

HandoffIQ lets you replay that decision against the evidence available at the time. Built for the IRYS Prove & Build challenge, it runs in the browser without a backend, API key or external dependencies. Use fictional records only.

## Start locally

Run this command from the repository root with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

| Open | Try |
|---|---|
| [Custom auditor](http://127.0.0.1:8000/audit.html) | Load six examples or upload a [sample CSV](dist/sample.csv). |
| [Simulator](http://127.0.0.1:8000/) | Compare M39 with J83. Both employees ask for an ID. Only one customer had already identified the order. |
| [Research Lab](http://127.0.0.1:8000/#research) | Inspect each platform’s response and compare the two evidence conditions. |

For deployment, serve the contents of `dist/` over HTTP with JavaScript MIME support for `.mjs`. The app loads modules and fetches the sample file, so opening the HTML directly from disk can fail.

## What the totals hide

IRYS, ChatGPT and Gemini each answered 30 fictional tickets twice, producing 180 recorded decisions. The first 20 ticket pairs held the facts constant and varied formatting. The remaining 10 pairs compared a note alone with a note plus a source record.

In that second experiment, each platform recommended five lookups or ID requests with the notes alone and four with the additional records. **Seven individual tickets changed action.** Another ticket kept the same action but changed the status. Excluding V43, both conditions had four follow-up recommendations, yet six of nine actions changed.

Eight cases were designed to change the expected answer. These observations cannot estimate real-world error rates, employee effort or savings. The [decision log](dist/decisions.csv) includes the evidence behind the comparison. The Research Lab documents the H13 and V43 uncertainties and the identical batch confirmed by the researcher.

## Replay a decision

Use **Load 6 examples** to inspect fictional cases. Select M39 and change the validity limit from 10 to 5. The result is exactly five minutes old and now requires a lookup. Reset the example and change Recorded at to 12:01 to see the auditor withhold judgment. Edit the ID to add a different record. Export the review list before reloading. Imports replace the list only after validation and confirmation when populated.

## Data contract
Use only fictional data. Open dist/sample.csv for the exact headers. Use one row per unique ticket, UTF-8, at most 1 MB and 1,000 rows. All times are HH:MM on one day in one time zone. IDs use letters, digits, underscores or hyphens, start with a letter or digit, and are case sensitive. Preserve leading zeros as text.

- ticket, handoff, decision, window specify the ID, transfer time, decision time and strict age limit in minutes (5, 10, 15 or 30). Supply the policy active at decision time.
- requested, checked, checkTime, status describe the note. Blank requested means ambiguous. Blank checked or checkTime blocks reuse. A delivery status implies success. Failed and Unknown are also supported.
- source is Transcript, Carrier or Unavailable. Supply one authoritative correction, already selected as the latest relevant record. A transcript replaces only the target with sourceOrder. A carrier replaces the checked order, time and outcome with sourceOrder, event and sourceStatus. The user supplies structured fields manually. No text extraction or live integration.
- event is when the source event occurred, recorded when the system captured it, visible when the employee could see it (blank means never). Only sources recorded by transfer qualify for corrected handoff replay. Later records cannot retroactively explain an omission. Assume the note was visible at transfer and all eligible source facts could have been transferred. Times missing for a supplied source must be resolved before import.
- action is ASK_ID, LOOKUP, Missing or a reused status (In transit, Out for delivery, Delayed, Delivered). An action is a single next step. A missed check means this step differs from the required action. It cannot establish what happened later.
- Export includes original fields, policy, recommendation under each evidence condition, reasons and verdict. Review flags are hypotheses. Unknown evidence or activity blocks a verdict. No employee scoring, cost estimates or claims of causality.

## Architecture and testing
dist/engine.mjs exports decide, audit, validate, parse and encode. dist/workbench.mjs handles the DOM and local files. dist/index.html retains the original fixed simulator and Research Lab. Study data are recorded model outputs for synthetic prompts. Timelines and employee actions in the sample are illustrative. Read the Research Lab methodology for provenance and exclusions. Uploaded rows stay in memory, with no upload endpoint.

Run with Node 24 from the project root:

    node --test engine.test.mjs
    node test.cjs
    node research-test.cjs

The workflow in .github/workflows runs these checks on pushes and pull requests. For distribution, regenerate dist/HandoffIQ-V3.zip using python package.py. The ZIP excludes itself, hosting metadata and Git history.

The MIT licence covers the project code. Study records retain their respective provenance and are included for reproducibility.

## Audit flow

```mermaid
flowchart TD
  A[Form or CSV] --> B[Validate IDs, timing and policy]
  B --> C[Employee-visible evidence]
  B --> D[Source recorded by decision]
  B --> E[Source recorded by transfer]
  C --> F[Compare recommendations and recorded action]
  D --> F
  E --> F
  F --> G[Review verdict and export CSV]
```

To contribute, add a fictional regression case with the expected decision, run the three test commands above and explain which policy rule the change affects. Please keep customer data out of issues and pull requests.
