---
name: make-anti-ci
description: >-
  Use when a verified invariant that a program can decide, usually a find-anti finding, should become a lint
  rule or regression test enforced in the repository's CI, and there is no ticket for the work — "이거 CI로 막아줘",
  "find-anti에서 나온 거 검사로 넣어줘", "add a check so this never comes back", "make anti CI for this finding".
  Do NOT use when the work has a ticket (use ticket-to-pr, which applies the same check rules) or to find
  antipatterns (use find-anti).
---

# Make Anti CI

Turn one invariant into a check in the repository's CI, on a branch, through a draft pull request. Without a ticket, the pull request body holds the state: a session with no memory of this work must be able to resume from it.

Invoking this skill authorizes creating the branch and worktree, commits and pushes to that branch, opening the draft pull request and marking it ready, and requesting the reviewers the project's rules file names. Never merging, closing a pull request, or anything on other pull requests.

## Input

The input is a `find-anti` finding, or an invariant the user names with its evidence. Before editing, write down:

- the invariant, stated so a program can decide it;
- a violating case and a valid case, with each allowed exception the evidence names;
- the CI entry point that will run the check;
- the evidence that the violation causes harm or breaks a project rule.

When the user names an invariant without evidence, find it the way `find-anti` does. When none is found, the premise is unproven: report that and stop.

## Steps

1. Read the project's rules file. Cut a branch from the branch the pull request will target, in a worktree when the rules file says so.
2. Write the check and meet the red and the valid case in [Red and green for a check](references/check-red-green.md).
3. Fix every violation the check finds on the base, then meet the green.
4. Run `review-and-fix` on the change.
5. Open a draft pull request. Its body gives the invariant and its evidence, the rejected and accepted cases with their commands and results, where CI runs the check, the violations fixed, and the review record. Mark it ready when the green holds on the final head and no review `blocker` is open.

## When to stop and write a ticket

Stop, open no pull request, and report the finding with the violations found when fixing them needs a design choice, or when the fixes form an outcome that could be deployed or reverted apart from the check. That work goes through `ticket-writing` and `ticket-to-pr`. Also stop for anything `ticket-to-pr` stops for: a product decision, something only the user holds, or a hard-to-reverse action the user has not authorized.
