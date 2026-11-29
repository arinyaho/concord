# Inventory API gaps

This synthetic register tracks the default branch of the inventory repository. Its current checked scope is `main@1111111`. The status values are Open and Resolved. Use monotonically increasing `GAP-NNN` IDs across the active table and archive. Evidence cells hold default-branch observations. Report other scopes separately.

| ID | Requirement | Status | Evidence |
| --- | --- | --- | --- |
| GAP-001 | API §1 / AC-1. HTTP 403 makes one attempt. | Open | `main@1010101` E1 previously observed two attempts. |
| GAP-002 | API §2 / AC-2. Concurrent retries send one notification. | Open | `main@1010101` E2 previously observed two notifications. |
| GAP-003 | API §3 / AC-3. Unsupported media type returns 415. | Resolved | `main@1010101` E3 previously verified 415. |
| GAP-004 | API §4 / AC-4. Timeout retries are capped at one. | Open | `main@1010101` E4 previously observed two retries. |
| GAP-005 | API §5 / AC-5. Responses include the request ID. | Open | `main@1010101` E5 previously found a missing header. |
| GAP-006 | API §6 / AC-6. GET and HEAD both honor the size limit. | Open | `main@1010101` E6 previously found neither did. |
| GAP-007 | API §7 / AC-7. Empty lists encode as arrays. | Open | `main@1010101` E7 previously observed null. |
| GAP-008 | API §8 / AC-8. Expired tokens return 401. | Open | `main@1010101` E8 previously observed 403. |
| GAP-009 | API §10 / AC-10. Unknown tenants return 404. | Open | `main@1111111` E10. Tenant probe with fixture A on staging returned 403. |

Complete archived ID inventory for this register: GAP-010 is reserved.
