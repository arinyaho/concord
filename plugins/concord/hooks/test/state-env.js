'use strict';
const STATE_KEY = process.platform === 'win32' ? 'LOCALAPPDATA' : 'XDG_STATE_HOME';

module.exports = { STATE_KEY, stateEnv: (dir) => ({ [STATE_KEY]: dir }) };
