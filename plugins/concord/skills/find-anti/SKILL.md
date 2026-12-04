---
name: find-anti
description: >-
  Use when a pull request, branch, diff, or named repository area should be searched for antipatterns that
  the project's rules, past failures, reverts, and review history point to, and each confirmed finding that a
  check can decide should become a ticket for a lint or regression test — "안티패턴 찾아줘",
  "이 PR에서 예전에 사고 났던 패턴 다시 들어왔는지 봐줘", "find antipatterns in services/billing",
  "what keeps breaking our CI here?". Do NOT use for an ordinary review of your own change with fixes
  (use review-and-fix) or to review someone else's pull request until approval (use review-until-approve).
---

# Find Anti

## Scope

Review read-only. For a pull request, branch, or diff, record the base and head or worktree and inspect the change. For a named repository area, record the revision and paths or entry points that define the area. Follow callers, jobs, or configuration outside that boundary when they determine whether a finding applies.

## Find and verify

1. Read the applicable project instructions and contracts. Search the scoped history for CI failures, reverts, commits that fix a failure, and review findings. Follow the original record and its resolution where available. Use the [CI and deployment pitfalls](references/ci-and-deployment-pitfalls.md) as leads in those areas. Let the repository evidence guide which other patterns to investigate.
2. For each lead, trace the current behavior and identify the condition under which it fails or violates an applicable project rule. Use an existing safe check or direct evidence from the actual caller, job, or configuration. Verify that a historical failure can still occur in the target. A string match or an old comment by itself is only a lead.
3. Report a current defect when the consequence is supported, and a rule violation when the applicable rule and the violating behavior are both shown. Call a pattern recurring only when at least two independent incidents or findings show the same cause. A failed job and its fix commit are evidence of one incident. A candidate with missing evidence stays unverified.

## Report

State the scope and evidence examined. For each finding, give its location, the rule or expected behavior, the triggering condition, the consequence, and links or revision references for the evidence. For a recurring pattern, cite the separate incidents and their common cause. Report inaccessible sources, checks that did not run, and unverified candidates.

## Hand off a check

A confirmed finding becomes a check when repository evidence separates the inputs it must reject from those it must accept. For each such finding, write in the report the acceptance criteria of a ticket that `ticket-writing` can file and `ticket-to-pr` can implement:

- The invariant, stated so a program can decide it.
- A violating case the check rejects (the offending revision, or a fixture when only a fixture can exercise it) and a valid case it accepts, including an allowed exception when one exists. Deployment identities in fixtures are synthetic values.
- The existing CI entry point that runs the check (a lint rule, test harness, or checks job already in the repository), and the evidence that CI discovers it.
- Every current violation in the repository. The change that adds the check fixes them, so the default branch stays green.

Leave findings that need human judgment, such as the intent of an experiment or the justification for a recurring cost, as findings in the report.
