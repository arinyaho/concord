# CI and deployment pitfalls

Use the repository's instructions to determine which checks are required. Use the examples below to trace a change and identify evidence that can confirm its impact.

| Pitfall | What to check |
| --- | --- |
| Hardcoded deployment identity or unclear literal values | Trace where account, tenant, brand, region, ARN, and endpoint values come from. Use deployment configuration for environment identity and named fixtures for dummy values. Check what a literal means before classifying it. |
| Per-commit tests tied to one environment | Check whether mandatory tests exercise the same behavior with fake account, tenant, and region values and without live credentials. Identify which separate qualification jobs require real infrastructure. |
| Temporary experiments in shared development | Check the change's intended lifecycle and where the branch and frontend and backend workloads run. For temporary experiments, look for an isolated branch and environment. Establish ownership and intent before classifying unwired code. |
| Recurring infrastructure costs without evidence | For newly added resources billed while idle, look for the workload or isolation requirement, the monthly cost estimate and its assumptions, and evidence about whether existing infrastructure meets the requirement. |
| Inline workflow logic | Check whether substantial shell logic lives in a repository script and whether its workflow job provides the script's checkout, runtime, inputs, and working directory. |

Automate a precise condition when allowed and rejected inputs can be distinguished from repository evidence. Checkout ordering and portability under multiple fake deployment identities are examples. Experiment intent and the justification for recurring cost require human judgment.
