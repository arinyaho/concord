---
name: find-anti
description: >-
  Find antipatterns in a pull request, branch, diff, or named repository area.
  Use when asked to find anti or discover pitfalls from project rules, past
  failures, and reviews. The user only needs to name the target.
---

# Find Anti

## Scope

Review read-only. For a pull request, branch, or diff, record the base and head or worktree and inspect the change. For a named repository area, record the revision and paths or entry points that define the area. Follow callers, jobs, or configuration outside that boundary when they determine whether a finding applies.

## Find and verify

1. Read the applicable project instructions and contracts. Search the scoped history for CI failures, reverts, commits that fix a failure, and review findings. Follow the original record and its resolution where available. Use the [CI and deployment pitfalls](references/ci-and-deployment-pitfalls.md) as leads in those areas. Let the repository evidence guide which other patterns to investigate.
2. For each lead, trace the current behavior and identify the condition under which it fails or violates an applicable project rule. Use an existing safe check or direct evidence from the actual caller, job, or configuration. Verify that a historical failure can still occur in the target. A string match or an old comment by itself is only a lead.
3. Report a current defect when the consequence is supported, and a rule violation when the applicable rule and the violating behavior are both shown. Call a pattern recurring only when at least two independent incidents or findings show the same cause. A failed job and its fix commit are evidence of one incident. A candidate with missing evidence stays unverified.

## Report

State the scope and evidence examined. For each finding, give its location, the rule or expected behavior, the triggering condition, the consequence, and links or revision references for the evidence. For a recurring pattern, cite the separate incidents and their common cause. Report inaccessible sources, checks that did not run, and unverified candidates. Use the enclosing review's severity rules when contributing to a review.

For a confirmed finding that can be checked deterministically, name the invariant a repository check could enforce so it can be handed to `make-anti-ci`.
