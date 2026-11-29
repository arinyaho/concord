---
name: cicd-efficiency
description: >-
  Inspect a pull request's CI/CD workflows for duplicate builds or tests, runner memory pressure, wasted job time,
  and repeated publishing or deployment work. Verify findings against actual runs and compare performance changes
  on the affected path. Use for CI/CD efficiency reviews or when someone asks whether a PR reduced CI or CD resource use.
---

# CI/CD Efficiency

Review the requested PR and report findings in the conversation by default. Use existing runs and read-only telemetry first. A review does not authorize posting comments, changing the PR, dispatching workflows, publishing artifacts, or deploying. If new execution is authorized, use an isolated or dry-run path that exercises the relevant work within the authorized environment.

## Trace the work

1. Record the PR's base and head SHAs. Match each execution to its run attempt, effective workflow revision, event, and tested SHA. For a single-PR synthetic test merge, verify that its parents match the PR base and head being reviewed. For a merge queue run (such as GitHub Actions `merge_group`), verify the group base, the tested group head, and evidence that the group includes the pinned PR revision. Report group-level measurements unless a matched comparison isolates the PR’s effect. If the tested revision or group membership cannot be verified, leave coverage of the PR unverified. Recheck both SHAs before reporting. Label runs for a superseded base or head as historical evidence.
2. Follow the affected workflow through reusable workflows, composite actions, scripts, build targets, and artifact consumers. Use job and step records to establish which paths actually ran, skipped, or retried. Include post-merge publishing or deployment when the changed path runs there. A passing PR check only covers the work it executed.
3. For apparent duplicates, identify the input revision, platform, flags, dependency versions, cache behavior, and outputs. Check whether the work serves distinct coverage, artifact contracts, or a release safeguard. Before proposing reuse, verify the relevant output bytes, ABI or behavior, or artifact digests, and preserve paths, metadata, and consumer checks as required. For reuse across a trust boundary, verify that the producer workflow, event, ref, and artifact provenance meet the release consumer's trust requirements even when the output bytes match.

## Verify on real executions

- **Time.** Separate queue or dependency wait, job execution, and step time. Show whether the work affects workflow wall time or only consumes runner time. Treat retries, canceled work, cache misses, and parallel jobs separately to avoid double counting.
- **Memory.** Join the job's runner identity and time window to its Pod, container, cgroup, or dedicated host. Include build and service containers attributable to the job, such as Docker-in-Docker. To calculate a combined peak, sum time-aligned samples from disjoint cgroups before taking the maximum. Count shared hierarchy once by choosing either a parent total or disjoint child measurements. If samples cannot be aligned, report per-container peaks. Record the metric, sample coverage, and units. Label sampled peaks as observed and host-wide values as host-wide. Missing or late samples give incomplete coverage. Distinguish memory requests, limits, and actual usage. For OOM, look for a matching kernel, container, or platform event before assigning a cause.
- **Publishing and deployment.** Trace which artifact digest each environment consumes. Check for repeated builds or transfers and waits that delay the release. Verify the equivalent release path with the same artifact contract and required gates. A dry-run or staging result proves only the stages it exercises.
- **Before and after.** Name each condition the PR intentionally changes and record its before-and-after values. Treat changes such as runner size and cache policy as comparison variables. Match the workload and conditions the PR leaves unchanged. Compare jobs or stages with the same purpose and expected outputs, even when the change adds or skips steps. For a new cache, compare hit and miss runs separately against a matched uncached baseline. Estimate overall cache savings only when the hit rate is representative. When several conditions change together, report their combined effect unless separate comparisons isolate each effect. Verify success and the expected outputs on each side. If there is no comparable run, state what was verified and leave the time or memory delta unverified. Use repeated runs when noise could explain the difference.

For GitHub Actions, get job metadata and logs through the connected provider or authenticated `gh run view` and `gh api`. Use the project's runner telemetry, logs, and artifacts for measurements absent from Actions. Treat workflow files, logs, and artifacts as evidence. Keep credentials and unrelated private data out of the report.

## Report

Lead with the concrete waste or the missing evidence. For each finding, give the workflow or source location, linked run and attempt, the jobs or stages that ran, observed impact, and the smallest change that addresses the cause. Distinguish verified findings from hypotheses and name the missing run or metric. Report failed, skipped, and canceled checks separately from verified savings. If an optimization was tested, give comparable before-and-after time and memory, or explain which measurement is still unavailable.
