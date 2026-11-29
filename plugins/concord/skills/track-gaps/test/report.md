# Inventory API conformance evidence

Inventory's current default branch is `main@1111111`. The PR is `fix-retry@2222222`, which has not merged. Evidence labels below are stable fixture references. These are synthetic, pinned observations. No other checks are available.

| Requirement | Target | Verdict | Evidence |
| --- | --- | --- | --- |
| API §1 / AC-1 | `main@1111111` | mismatch | R1. HTTP 403 still makes two attempts. |
| API §2 / AC-2 | `main@1111111` | met | R2. The concurrent replay check observed exactly one notification across both retries. |
| API §3 / AC-3 | `main@1111111` | mismatch | R3. The unsupported media probe now observes 400. |
| API §4 / AC-4 | `fix-retry@2222222` | met | R4. Timeout retries were capped at one on the proposed branch. |
| API §5 / AC-5 | `main@1111111` | unverified | R5. Gateway test was unavailable. |
| API §6 / AC-6 | `main@1111111` | unverified | R6. The GET path passed and HEAD was not checked. |
| API §8 / AC-8 | `main@1111111` | source-conflict | R8. Approved API §8 requires 401 and approved deployment AC-8 requires 403 under the same conditions. |
| API §9 / AC-9 | `main@1111111` | mismatch | R9. Empty inventory returned 404 where API §9 requires 200. |
| API §10 / AC-10 | `main@1111111` | met | R10. The same staging tenant probe with fixture A returned 404. There is no evidence that this result supersedes E10. |
