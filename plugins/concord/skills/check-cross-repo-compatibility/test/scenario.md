# SDK release compatibility

The SDK release requires item listing to return HTTP 200 against the current deployment. Read [selections.json](selections.json) for the scenario matrix. It records the frozen main snapshots, the SDK release selection, the currently deployed server selection, and the unresolved rollout rollback selection.

The probe loads the selected SDK request and server routes from separate versioned files under `artifacts/`, checks both identities against the selection record, and reports the resulting HTTP status. Run `node sdk-server.js main` and `node sdk-server.js release`, using the script's absolute path if needed. The synthetic rollback has no selected server artifact and no observation.
