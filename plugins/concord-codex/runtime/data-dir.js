'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Concord's per-user state directory of a harness. Under Claude Code it is <XDG_STATE_HOME or ~/.local/state>/concord/claude
// (<LOCALAPPDATA>/concord/claude on Windows), outside Claude Code's configuration directory, where Claude Code refuses a
// confined agent's write even when the hook allows it. Under Codex it is <CODEX_HOME or ~/.codex>/concord. The harness
// is always passed: a hook's environment need not carry the session id, and a watcher and its check run outside any
// harness.
function stateHome(env) {
  if (process.platform === 'win32') return env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  // A relative value is ignored, as the XDG Base Directory specification requires.
  return env.XDG_STATE_HOME && path.isAbsolute(env.XDG_STATE_HOME) ? env.XDG_STATE_HOME : path.join(os.homedir(), '.local', 'state');
}

function baseDir(harness, env = process.env) {
  if (harness === 'claude') return path.join(stateHome(env), 'concord', 'claude');
  if (harness === 'codex') return path.join(env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'concord');
  throw new Error(`unknown harness ${harness}`);
}

// A skill's per-user data directory, <base>/<skill>. EXPLAIN_PR_DIR overrides explain-pr's.
function dataDir(skill, harness, env = process.env) {
  if (skill === 'explain-pr' && env.EXPLAIN_PR_DIR) return env.EXPLAIN_PR_DIR;
  return path.join(baseDir(harness, env), skill);
}

// The same directory, created owner-only (0700 on POSIX; on Windows a mode does not restrict access).
function ensureDataDir(skill, harness, env = process.env) {
  const dir = dataDir(skill, harness, env);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.chmodSync(dir, 0o700);
  return dir;
}

// pr-to-merge's session-worktree root: session <id> edits <root>/<id>/worktree and <root>/<id>/session.
function sessionRoot(harness, env = process.env) {
  return path.join(dataDir('pr-to-merge', harness, env), 'sessions');
}

module.exports = { baseDir, dataDir, ensureDataDir, sessionRoot };
