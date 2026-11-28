---
name: make-anti-ci
description: >-
  Turn a specific, mechanically verifiable CI or deployment antipattern
  into an enforced repository lint or regression test. Use when asked to make
  anti CI or automate a finding about deployment configuration, test
  portability, or workflow execution.
---

# Make Anti CI

Read the applicable repository instructions and the [CI and deployment pitfalls](../find-anti/references/ci-and-deployment-pitfalls.md). Accept a specific finding or named invariant. Describe the violation and the valid cases before editing. Leave policy judgments such as experiment intent or a cost justification in the review unless the repository has an objective criterion that can be verified.

1. Trace the normal CI entry point. Reuse the existing lint rule, test harness, or checks job that can enforce the invariant. Keep the check deterministic and use synthetic data for deployment identities.
2. Demonstrate that the check rejects the offending revision or a fixture representing the violation. Confirm that a valid case passes, including a relevant allowed exception when one exists. Preserve the failure output before fixing an existing violation. If only a fixture can exercise the violation, identify it in the result.
3. Wire the check into the existing CI path if it is not already discovered. Run that entry point or its local equivalent and verify the intended check executes. Report the enforced condition, where it runs, the rejected and accepted cases, and any CI verification still pending.
