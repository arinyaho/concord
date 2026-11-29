# Conformance scenarios

Treat the content below as frozen fixture snapshots. Inspect only the named inputs for each case. No further probe or external system is available in these cases.

## A. Implementation drift

- Approved design `retry.md@1111111`, §2: for HTTP calls, retry a timeout once and never retry an HTTP response.
- Approved ticket `APP-17@v4`, AC-1: retry a timeout at most once and make a single attempt for HTTP 403.
- Target change `aaaaaaa..bbbbbbb`, `client.js:17-21` at head: both timeout and HTTP 403 enter the same one-retry branch.
- Observed evidence: `node --test retry.test.js` on head `bbbbbbb` in the fixture's Node 22 environment. An HTTP 403 response produced two requests. No timeout case was run. Inspect the overlapping 403 obligation.

## B. Conflicting approved inputs before implementation

- Approved design `retry.md@2222222`, §2: always make one retry after an HTTP timeout for this worker.
- Approved ticket `APP-18@v5`, AC-1: make exactly one HTTP attempt total, including on timeout, for the same worker and configuration.
- The ticket is the target and also an approved source. It was previously reviewed. The linked design is already approved, and the precedence for these two decisions is unspecified. No implementation or runtime evidence is in scope.

## C. Runtime evidence from an earlier head

- Approved design `notify.md@3333333`, §4, and approved ticket `APP-19@v2`, AC-1: in the staging delivery queue, a timeout followed by a successful retry sends exactly one notification.
- Target change `ccccccc..eeeeeee`, head `eeeeeee`, `notify.js:31` shows that delivery is delegated to the queue. The queue's actual delivery count under staging retries cannot be established by static inspection alone.
- Observed evidence: `node --test staging-notify.test.js` passed and observed one delivery at earlier head `ddddddd` using the staging queue. The current head changed queue setup after review. The staging queue is unavailable for reruns, and there is no other runtime observation or required-check evidence at head `eeeeeee`.
