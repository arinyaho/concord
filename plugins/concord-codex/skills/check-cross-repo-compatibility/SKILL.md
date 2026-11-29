---
name: check-cross-repo-compatibility
description: >-
  Use for a focused comparison of a contract across repositories, such as
  "does this SDK release work with the deployed server?" or "does the client
  still work with the selected dependency version?"
---

# Check cross-repo compatibility

Read [the procedure](references/procedure.md) relative to this installed skill. Compare each requested consumer and provider combination at its actually selected revisions or artifacts. Start with the caller's picks and their evidence. Use project rules, tickets, deployment records, or dependency resolution when they establish a connection or a selection. If intended combinations are ambiguous, ask and report the checks already supported.

Return the compatibility report in the conversation. Use read-only inspection and authorized, non-mutating checks. Leave source files, dependency selections, repositories, trackers, and deployments untouched.
