# Red and green for a check

A check enforces an invariant: a lint rule, a test, or a CI job that rejects a revision violating it. These rules apply to work whose deliverable is a check and which cites evidence, verified at the target revision, that violating the invariant causes harm or breaks a project rule, such as a `find-anti` finding. That evidence establishes the harm, so the red and the green show what the check decides, not the harm again. Work without that evidence is an ordinary change, and its red reproduces the harm. `make-anti-ci` and `ticket-to-pr` both apply these rules.

| Phase | Exit condition |
|---|---|
| Red | The check, run through the repository's normal CI entry point or its local equivalent, rejects the offending revision. When no revision in history can exercise the violation, it rejects a fixture representing it, and the result says so. The failure output is recorded. |
| Valid case | The check accepts a case that satisfies the invariant, and each allowed exception the evidence names. A check that rejects valid input is not done. |
| Green | Every violation the check finds on the base is fixed in the same change, the check passes on the final head, and evidence shows that CI runs it: the job and step that ran it, or the test runner listing it. A check that CI does not discover enforces nothing. |

- Reuse the lint rule, test harness, or checks job that already runs in CI. Add a new job only when none can host the check, and say why.
- Keep the check deterministic. Deployment identities, accounts, tenants, regions, and endpoints in fixtures are synthetic values, and the check needs no live credentials.
- A judgment that needs a person, such as the intent of an experiment or the justification for a recurring cost, is not a check. Leave it to review.
