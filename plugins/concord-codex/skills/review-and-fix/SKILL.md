---
name: review-and-fix
description: >-
  Use when a design document, a ticket, or a change (a branch or your own pull request) should get one independent
  review and have its findings fixed — "review this design", "이 티켓 리뷰해줘", "review and fix this branch",
  and as the review stage of ticket-to-pr. Do NOT use for someone else's pull request (use review-until-approve)
  or to answer reviews other people left on your pull request (use pr-to-merge).
---

# Review and fix

You verify and fix findings. Use fresh reviewers for review and rechecks.

Nothing here ends your run. Retry an absent or empty review once, then record "review not run" and continue.

Review only owned work. Reviewers run project commands locally. A PR by an author the user does not trust goes to `review-until-approve`.

Invoking this skill authorizes: fixes in the target, commits on your own branch, the record on the ticket and the pull request, and one follow-up ticket for minor points. When the caller asks for the outcome to be returned, write nothing to a ticket, a pull request, or the tracker: return the record and the follow-ups in your result.

## 1. Identify the target

| You were given | Target kind |
|---|---|
| A path to a design or specification document | Design document |
| A ticket URL or key | Ticket |
| A branch, a pull request of your own, or nothing (the current branch) | Change |

Fetch and pin the change head and the base, which is the merge base of the head with the branch the pull request targets or will target. Use hashes.

## 2. Write the review request

Before independent review, reuse completed author critique for the same target snapshot, scope, and binding requirements. Otherwise run [`author-critique`](../author-critique/SKILL.md) in before-development mode for designs and tickets or self-review mode for changes. Fix confirmed gaps and pin any changed target, committing code fixes first.

Give paths and commands wherever they exist. Text that exists only in your conversation, or in a tracker no command can print, is saved to a file among your working documents, and you give that path. Copy nothing else. Fill all rows, using “none” or “unavailable” as needed. Pin revisions and snapshot mutable sources. Give the absolute installed paths of the [conformance](../check-conformance/references/procedure.md) and [compatibility](../check-cross-repo-compatibility/references/procedure.md) procedures. Only the caller can make the target authoritative.

```
Target kind: <design document | ticket | change>
Access: <user-specified mien profile and scope or none, never credentials>
Target: <path | ticket URL or read command | `git -C <repo> diff <base>...<head>`>
Must satisfy: <design: ticket or brief | ticket: design and parent ticket | change: ticket criteria, plan and design>
Conformance procedure: <absolute installed path>
Conformance scope (optional): <assigned criteria or sections, and any authority or precedence decisions with sources>
Related repositories:
- <local path> — <what connects it: submodule pin, package version, shared format, API>
- <name> — unavailable (no local checkout)
Compatibility procedure: <absolute installed path>
Compatibility pairs: <contract, purpose, fixed or live selections, sources, or unresolved selections>
Evidence: <command, commit, result or supporting code and measurements>
Not done: <what you did not check or could not run>
Focus (optional): <risks to examine first; the review still covers the whole target>
```

Find related repositories in project rules, submodules, manifests, and the ticket. Omit your reasoning, conversation, and opinion.

## 3. Start the reviewer

Use one fresh context on your harness’s most capable allowed model. Start one subagent and wait once.

- For `concord:reviewer`, send only the review request.
- Otherwise prepend `references/reviewer.md` next to this file to the request.
- Under Codex, only when no subagent can be started, run one separate Codex process in the same checkout, with these flags exactly: `codex exec --cd <checkout> --sandbox workspace-write --skip-git-repo-check "<prompt>"`.
- Never start another vendor's agent.

Collect **Findings**, **Unverified** and **Covered**.

## 4. Verify and fix

1. Check each finding against the code or the documents before acting on it. Reject a wrong finding and keep the evidence for the record.
2. Fix every accepted `blocker` and `should-fix`. For a change, commit the fixes in ordinary commits.
3. Fix a `minor` when the fix is small. Collect the other minors into one follow-up ticket in the project's tracker, or return them when the caller asked for the outcome to be returned.

If a finding or source conflict requires changing the acceptance criteria, scope, or design, give the user options and your recommendation. Continue independent work.

## 5. Recheck

Run targeted author critique on the fix diff after every batch, including `minor` fixes and fixes after rechecks. Pass on relevant `find-anti` evidence. Refresh affected evidence even when the independent recheck is skipped or its limit is reached.

For a fixed `blocker` or `should-fix`, start a new reviewer as in step 3:

```
Recheck. Do not repeat the broad review.
Target: <as before, with updated head>
Access: <same profile and scope or none>
Conformance procedure: <same absolute installed path>
Conformance scope: <pinned requirements, affected conformance rows, and evidence for the new target>
Compatibility procedure: <same absolute installed path>
Compatibility pairs: <affected pairs, updated selections and evidence>
Findings and decisions:
- <finding> — <fixed in <commit> | rejected because <evidence> | moved to <follow-up ticket>>
Check: whether each fix resolves its finding, and whether a fix introduced a defect in the lines it touched.
```

- The recheck reports a `blocker`: fix it and run one more recheck. After the second recheck, stop rechecking with independent reviewers.
- The recheck reports a `should-fix`: fix it and run the targeted author check. Record that no further independent recheck ran.

If a later base merge changes covered lines, recheck those lines in the same form.

## 6. Record

Before recording, refresh compatibility rows with the procedure even when no reviewer recheck ran. Apply steps 4–5 to new findings using remaining rechecks and refresh fixed rows.

For code changes only, the caller runs pstack `/no-comments` on changed lines in the pinned `base...head` diff in an isolated copy. Exclude tickets, designs and docs-only changes. In three-stage reviews defer this pass to the caller’s third stage after pstack code review. Reuse only a successful result matching base, head and scope.

Use the installed skill and its approval rules within existing authority. Inspect its diff and apply accepted fixes on the target through steps 4–5 within remaining rechecks. Commit, retest, refresh affected reports and check the new head. Record the checked revisions, deletions, flags and outcomes. A missing, failed or pending pass is a `blocker` until resolved. Report the reason and resume point. Clear only this blocker on success.

- **Ticket:** record target, revisions, author critique, findings by severity, actions, rejection evidence, fixes without recheck, unverified items and both reports or links. Use the owning ticket for designs.
- **Pull request body**, when present, gets the same summary.

Return both records instead of posting when requested. Nothing else is stored.

For open blockers, keep the pull request a draft or withhold ticket/design approval. List blockers and continue independent work.

## What this skill does not do

- It does not run the test suite as a gate. Run required checks yourself.
- It does not decide whether a pull request may merge.
- It does not start a second broad review. Run one only when the user or a coordinating session asks, with a new reviewer and the same request.
