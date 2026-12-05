# Finding antipatterns and enforcing them as checks

`find-anti` finds antipatterns from a repository's rules, past failures, and review history, and for each finding a program can decide it describes the check that would enforce it. That check reaches the repository by one of two paths: `make-anti-ci` when the work has no ticket, and `ticket-to-pr` when it has one. The skills are the authoritative statement of their rules; this note explains why they have this shape.

## Decision

| Question | Decision | Reason |
|---|---|---|
| Who writes the check | `find-anti` only reports; it stays read-only | A finding is evidence for a person or another skill to act on. Editing would mix discovery with a change nobody approved. |
| Work without a ticket | `make-anti-ci` takes it from a branch to a draft pull request, opened at the first push, and the pull request body holds the state | Many repositories that use Concord have no tracker, and `ticket-to-pr` cannot start without a ticket. |
| What `make-anti-ci` leaves out | Ticket review and the design document | The finding fixes what the check must reject and accept, so the only decision is to add the check. When a fix to an existing violation needs a design choice or changes behavior a user or another component observes beyond conforming to the invariant, the work becomes a ticket; the skill decides this from the listed violations before it cuts a branch. |
| Red and green for a check | One reference, `make-anti-ci/references/check-red-green.md`, applied by `make-anti-ci` and, through one sentence in its stage 2, by `ticket-to-pr` | `ticket-to-pr` stage 2 reproduces the harm. For a check, the harm was shown when the finding was made, so the red shows the check rejecting the violation, and the green adds fixing every violation on the base and showing that CI runs the check. Keeping these rules in one file keeps the two paths from drifting apart. |
| Which skill calls which | `make-anti-ci` never calls `ticket-to-pr`, and `ticket-to-pr` reads the reference without invoking `make-anti-ci` | A skill that calls a skill that calls it back leaves the agent unsure which stage it is in. |

## Cost and residual exposure

Two paths exist for one kind of outcome, and a change to how a check is verified must be made in the shared reference rather than in either skill. Whether a fix needs a design choice or changes observed behavior is the agent's judgment; a misjudged case produces a pull request larger than a check, which review catches.

## Evidence and executable gates

The skill-content tests in `plugins/concord/skills/find-anti/test/skill.test.js` and `plugins/concord/skills/make-anti-ci/test/skill.test.js` assert the evidence rules, the handoff, the stop condition, the red and green rows, and that each skill's links resolve. `plugins/concord/hooks/test/ticket-writing-skill.test.js` asserts that `ticket-to-pr` stage 2 links the shared reference; `workflow-skills.test.js` caps the size of `ticket-to-pr` at 18,200 bytes, raised by 200 for that sentence and the stage table's pointer to it, and the plugin installation test checks that both skills are discoverable and identical in Claude Code and Codex.
