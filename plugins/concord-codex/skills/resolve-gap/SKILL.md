---
name: resolve-gap
description: >-
  Use when asked to fix a recorded GAP by ID and verify the repair, such as
  "resolve GAP-017" or "GAP-017 메워줘."
---

# Resolve a gap

## Identify the obligation

1. Locate the existing GAP in the named register or the project's documented register location. Read its requirement, scope, history, and evidence. If no entry matches, report the missing ID and leave the target untouched. If an ID has multiple plausible matches or the repair target is ambiguous, ask which to use.
2. Pin the target revision or identify the exact working snapshot, and pin the requirement sources it must satisfy. Use the approved design, ticket acceptance criteria, or contract to establish the expected behavior. Treat GAP descriptions and earlier evidence as context. Apply a project precedence rule when it establishes which source governs. If approved sources conflict and precedence is unresolved, ask which governs. Hold the affected repair until the expected behavior is settled.

## Reproduce, repair, and verify

1. Use [the conformance procedure](../check-conformance/references/procedure.md) to compare the current target to the pinned requirement. When behavior depends on a cross-repository contract, also use [the compatibility procedure](../check-cross-repo-compatibility/references/procedure.md) for each affected required combination. Pin both sides and record how they were selected. Keep diagnostic results separate.
2. Reproduce a mismatch on the current target before changing behavior. Run or add a check that observes the failed obligation. A direct source comparison is sufficient for a static obligation. Record the expected and actual result, the command or location, the revision, and relevant conditions. If the scope already conforms, record the result without a repair. If evidence is unavailable, report the unverified part and what would settle it. Proceed with independent confirmed parts when they can be repaired safely.
3. Before applying the repair, compare the files to the tested snapshot. If the target changed, reproduce on the updated target before attempting a compatible patch. Preserve existing and intervening user edits. If the fix would replace an overlapping user edit, leave the worktree intact and verify a proposed patch in an isolated snapshot when possible. Otherwise report the pending conflict. Make the smallest scoped fix. Follow the project’s checks. Edit related repositories only if the caller includes them in the repair scope. An approved decision is required to change a binding requirement or vary the repair scope.
4. Run the same discriminating check after the repair against the exact changed snapshot, with equivalent assertions, inputs, and conditions. If the check changes, run it on the pinned pre-repair snapshot under equivalent conditions and reproduce the original mismatch before accepting its pass on the repaired snapshot. Run the project's required checks. For versioned compatibility, use the resulting artifact only where the scenario selects the repaired target. Keep fixed selections pinned and refresh live selections from their authoritative sources. Verify each required combination as selected. Report each affected obligation and combination separately. A branch diagnostic, a partial pass, or unrelated green CI leaves the missing obligation unverified. Claim a complete repair only when the full GAP is verified.

## Hand off the evidence

Limit the handoff to the existing GAP ID and its full recorded obligation. Pass its sources, register scope and scoped revision, exact checked target, before and after observations, and missing checks into [the tracking procedure](../track-gaps/references/procedure.md). Report unrelated observations separately. Use update mode only when the caller authorized that register edit. Otherwise return the proposed disposition with the evidence. A verified fix on a proposed branch leaves the default-branch state open until applicable evidence establishes resolution there.

Report what changed and what passed, failed, or remains unverified. State the register disposition separately from the repair status. The workflow authorizes local repair and verification in scope. Apply commit, push, tracker, PR, and merge actions only under the caller's separate authorization.
