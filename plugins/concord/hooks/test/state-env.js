'use strict';
// The variable that moves Concord's Claude Code state directory (runtime/data-dir.js), for tests that isolate it.
const STATE_KEY = process.platform === 'win32' ? 'LOCALAPPDATA' : 'XDG_STATE_HOME';

module.exports = { STATE_KEY, stateEnv: (dir) => ({ [STATE_KEY]: dir }) };
