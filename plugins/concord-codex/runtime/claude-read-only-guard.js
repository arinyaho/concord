#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const { dataDir } = require('./data-dir');

const { readMode, readAllowedTools, allToolNames, decideClaude, DENY_REASON } = require('./read-only');

function decide() {
  let event;
  try {
    event = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    return null;
  }
  if (!event || typeof event.session_id !== 'string') return null;
  let mode = null;
  try {
    const dir = dataDir('explain-pr', 'claude');
    mode = readMode(dir, event.session_id);
    if (mode === null) return null;
    const decision = decideClaude(event, mode, mode.kind === 'read' ? allToolNames(readAllowedTools(dir)) : []);
    return { ...decision, confined: mode.kind !== 'read' };
  } catch {
    return { allow: false, reason: DENY_REASON(mode?.dir || 'the prepared directory') };
  }
}

const decision = decide();
if (decision && (!decision.allow || decision.confined)) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: decision.allow ? 'allow' : 'deny',
      ...(decision.allow ? {} : { permissionDecisionReason: decision.reason }),
    },
  }));
}
process.exit(0);
