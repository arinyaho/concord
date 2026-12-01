'use strict';
// A fake `gh` on PATH that serves pull requests from world.json and records each call in calls.jsonl. Lists come in
// pages of two: with --paginate every page is served (wrapped in an array with --slurp), without it only the page the
// `endCursor` variable names, so a call that forgets to page sees only the first page. Merges, approvals, and review
// requests change the world as GitHub would. Fake `osascript` and `notify-send` record system notifications in
// notifications.jsonl. Nothing touches the network.
const { STATE_KEY, stateEnv } = require('../../../hooks/test/state-env');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const { tempDir } = require('../../../hooks/test/temp-dir');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'pr-to-merge.js');

const FAKE_GH = (dir) => `#!${process.execPath}
const fs = require('node:fs');
const dir = ${JSON.stringify(dir)};
const a = process.argv.slice(2);
const file = dir + '/world.json';
const w = JSON.parse(fs.readFileSync(file, 'utf8'));
fs.appendFileSync(dir + '/calls.jsonl', JSON.stringify(a) + '\\n');
const out = (v) => process.stdout.write(JSON.stringify(v) + '\\n');
const fail = (msg) => { process.stderr.write(msg + '\\n'); process.exit(1); };
const save = () => fs.writeFileSync(file, JSON.stringify(w));
// A failure is a pattern that always fails, or { match, times } that fails that many calls.
for (const f of w.fail || []) {
  if (!new RegExp(typeof f === 'string' ? f : f.match).test(a.join(' ')) || f.times === 0) continue;
  if (f.times) { f.times -= 1; save(); }
  fail(w.failMessage || 'HTTP 502: Bad Gateway');
}
const field = (k) => { const i = a.findIndex((x, j) => ['-f', '-F'].includes(a[j - 1]) && x.startsWith(k + '=')); return i < 0 ? undefined : a[i].slice(k.length + 1); };
const url = a.slice(1).find((x, i, arr) => !x.startsWith('-') && !['-X', '-f', '-F'].includes(arr[i - 1]));
const paginate = a.includes('--paginate'), slurp = a.includes('--slurp');
const chunks = (list) => { const p = []; for (let i = 0; i < list.length; i += 2) p.push(list.slice(i, i + 2)); return p.length ? p : [[]]; };
// GraphQL: build(nodes, pageInfo) makes one response; the cursor of page i is 'c' + i.
const gqlPages = (list, build) => {
  const pages = chunks(list).map((nodes, i, all) => build(nodes, { hasNextPage: i < all.length - 1, endCursor: i < all.length - 1 ? 'c' + (i + 1) : null }));
  if (paginate) return out(slurp ? pages : pages[0]);
  const at = field('endCursor') ? Number(field('endCursor').slice(1)) : 0;
  out(pages[at]);
};
const restPages = (list) => { const pages = chunks(list); out(paginate && slurp ? pages : pages[0]); };
const repoAt = (name) => w.repos[name];
const prOf = (repo, n) => repo.prs.find((p) => p.number === Number(n));
const gqlPr = (p) => ({ number: p.number, state: p.state, isDraft: p.isDraft, title: p.title, url: p.url, createdAt: p.createdAt,
  author: { login: p.author, __typename: p.authorType }, assignees: { nodes: p.assignees.map((login) => ({ login })) },
  labels: { nodes: p.labels.map((name) => ({ name })) }, headRefName: p.headRefName, headRefOid: p.headRefOid, isCrossRepository: p.isCrossRepository,
  baseRefName: p.baseRefName, mergeable: p.mergeable, mergeStateStatus: p.mergeStateStatus, isInMergeQueue: Boolean(p.queued),
  changedFiles: p.changedFiles ?? (p.files || []).length, reviewDecision: p.reviewDecision, mergeCommit: p.mergeCommit ? { oid: p.mergeCommit } : null });
if (a[0] === 'api' && url === 'user') out({ login: w.self || 'octocat' });
else if (a[0] === 'api' && url === 'rate_limit') out({ resources: { core: { remaining: 5000, reset: 1767225600 }, graphql: { remaining: 5000, reset: 1767225600 }, ...w.rateLimit } });
else if (a[0] === 'api' && url === 'graphql' && /resolveReviewThread/.test(field('query'))) {
  for (const r of Object.values(w.repos)) for (const p of r.prs) for (const t of p.threads) if ('T' + t.root === field('id')) t.resolved = true;
  save();
  out({ data: { resolveReviewThread: { thread: { isResolved: true } } } });
} else if (a[0] === 'api' && url === 'graphql') {
  const q = field('query'), name = field('owner') + '/' + field('name'), repo = repoAt(name);
  if (!repo) fail('Could not resolve to a Repository');
  const p = field('number') && prOf(repo, field('number'));
  const wrap = (pr) => ({ data: { repository: { defaultBranchRef: { name: repo.defaultBranch || 'main' }, ...pr } } });
  if (/pullRequests\\(/.test(q)) gqlPages(repo.prs.filter((x) => x.state === 'OPEN'), (nodes, pageInfo) => wrap({ pullRequests: { pageInfo, nodes: nodes.map(gqlPr) } }));
  else if (/reviews\\(first:100,after/.test(q)) gqlPages(p.reviews, (nodes, pageInfo) => wrap({ pullRequest: { reviews: { pageInfo, nodes: nodes.map((r) => ({ fullDatabaseId: String(r.id), lastEditedAt: r.lastEditedAt || null })) } } }));
  else if (/reviewThreads/.test(q)) gqlPages(p.threads, (nodes, pageInfo) => wrap({ pullRequest: { reviewThreads: { pageInfo, nodes: nodes.map((t) => {
    const first = p.comments.find((c) => c.id === t.root);
    return { id: 'T' + t.root, isResolved: Boolean(t.resolved), comments: { nodes: first ? [{ databaseId: first.id, author: { login: first.user.login.replace(/\\[bot\\]$/, ''), __typename: first.user.type } }] : [] } };
  }) } } }));
  else if (/closingIssuesReferences/.test(q)) out(wrap({ pullRequest: { closingIssuesReferences: { nodes: (p.closing || []).map((i) => ({ number: i.number, state: i.state || 'CLOSED', url: 'https://github.com/' + i.repo + '/issues/' + i.number, body: i.body || '',
    author: { login: i.author, __typename: /\\[bot\\]$/.test(i.author) ? 'Bot' : 'User' }, repository: { nameWithOwner: i.repo, isPrivate: Boolean(i.isPrivate) },
    comments: { nodes: (i.comments || []).map((c) => ({ databaseId: c.id, url: 'https://github.com/' + i.repo + '/issues/' + i.number + '#issuecomment-' + c.id, body: c.body, author: { login: c.author, __typename: /\\[bot\\]$/.test(c.author) ? 'Bot' : 'User' } })) } })) } } }));
  else if (/statusCheckRollup/.test(q)) gqlPages(p.checks, (nodes, pageInfo) => wrap({ pullRequest: { commits: { nodes: [{ commit: { statusCheckRollup: { contexts: { pageInfo, nodes: nodes.map((c) => c.context
    ? { __typename: 'StatusContext', context: c.context, state: c.state, isRequired: !!c.required, createdAt: c.at || '2026-01-01T00:00:00Z' }
    : { __typename: 'CheckRun', name: c.name, status: c.status || 'COMPLETED', conclusion: c.conclusion ?? 'SUCCESS', completedAt: c.at || '2026-01-01T00:00:00Z', isRequired: !!c.required, checkSuite: { workflowRun: c.runId ? { databaseId: c.runId } : null } }) } } } }] } } }));
  else out(wrap({ pullRequest: p ? gqlPr(p) : null }));
} else if (a[0] === 'pr' && a[1] === 'merge') {
  const repo = repoAt(a[a.indexOf('--repo') + 1]), p = prOf(repo, a[2]), head = a[a.indexOf('--match-head-commit') + 1];
  if ((w.mergeError || {})[a[2]]) fail(w.mergeError[a[2]]);
  if (p.headRefOid !== head) fail('Head branch was modified. Review and try the merge again.');
  if (w.queue) p.queued = true;
  else {
    p.state = 'MERGED';
    p.mergeCommit = p.mergeTo || 'mc' + p.number;
    const parent = a.includes('--merge') && repo.prs.find((x) => x.headRefName === p.baseRefName && x.state === 'OPEN');
    if (parent) {
      const merge = 'merge' + p.number;
      repo.commits = { ...repo.commits, [merge]: { author: w.self || 'octocat', committer: 'web-flow', verified: true, parents: [parent.headRefOid, p.headRefOid] } };
      parent.headRefOid = merge;
    }
  }
  save();
} else if (a[0] === 'api' && a.includes('-X')) {
  if (w.writeError && new RegExp(w.writeError.match).test(url)) fail(w.writeError.message);
  const dismiss = /^repos\\/([^/]+\\/[^/]+)\\/pulls\\/(\\d+)\\/reviews\\/(\\d+)\\/dismissals$/.exec(url);
  if (dismiss) { prOf(repoAt(dismiss[1]), dismiss[2]).reviews.find((r) => String(r.id) === dismiss[3]).state = 'DISMISSED'; save(); }
  const requested = /^repos\\/([^/]+\\/[^/]+)\\/pulls\\/(\\d+)\\/requested_reviewers$/.exec(url);
  if (requested) {
    const p = prOf(repoAt(requested[1]), requested[2]);
    const all = (key) => a.filter((x, i) => a[i - 1] === '-f' && x.startsWith(key + '[]=')).map((x) => x.slice(key.length + 3));
    p.requested = [...p.requested, ...all('reviewers'), ...all('team_reviewers').map((t) => 'team:' + t)];
    p.timeline = [...p.timeline, { event: 'review_requested', created_at: new Date().toISOString() }];
    save();
  }
  const approve = /^repos\\/([^/]+\\/[^/]+)\\/pulls\\/(\\d+)\\/reviews$/.exec(url);
  if (approve) {
    prOf(repoAt(approve[1]), approve[2]).reviews.push({ id: 5000 + a.length, user: { login: w.self || 'octocat', type: 'User' }, state: 'APPROVED', commit_id: field('commit_id'), submitted_at: new Date().toISOString(), body: '', author_association: 'MEMBER' });
    save();
  }
  out({});
} else if (a[0] === 'api') {
  const [, name, rest] = /^repos\\/([^/]+\\/[^/]+)\\/(.*)$/.exec(url) || [];
  const repo = name && repoAt(name);
  let m;
  if (!name && (m = /^repos\\/([^/]+\\/[^/]+)$/.exec(url))) out({ allow_squash_merge: true, allow_merge_commit: true, allow_rebase_merge: true, ...(repoAt(m[1]).settings || {}) });
  else if ((m = /^pulls\\/(\\d+)\\/reviews/.exec(rest))) restPages(prOf(repo, m[1]).reviews);
  else if ((m = /^pulls\\/(\\d+)\\/requested_reviewers$/.exec(rest))) {
    const r = prOf(repo, m[1]).requested;
    out({ users: r.filter((x) => !x.startsWith('team:')).map((login) => ({ login })), teams: r.filter((x) => x.startsWith('team:')).map((x) => ({ slug: x.slice(5) })) });
  }
  else if ((m = /^issues\\/(\\d+)\\/timeline/.exec(rest))) restPages(prOf(repo, m[1]).timeline);
  else if ((m = /^actions\\/runs\\?head_sha=(\\w+)/.exec(rest))) out(paginate && slurp ? [{ workflow_runs: (repo.runsBySha || {})[m[1]] || [] }] : { workflow_runs: (repo.runsBySha || {})[m[1]] || [] });
  else if ((m = /^pulls\\/(\\d+)\\/comments/.exec(rest))) restPages(prOf(repo, m[1]).comments);
  else if ((m = /^issues\\/(\\d+)\\/comments/.exec(rest))) restPages(prOf(repo, m[1]).issueComments);
  else if ((m = /^pulls\\/(\\d+)\\/files/.exec(rest))) {
    const p = prOf(repo, m[1]);
    restPages(p.files || []);
    if (p.pushAfterFiles) { p.headRefOid = p.pushAfterFiles; delete p.pushAfterFiles; save(); }
  }
  else if ((m = /^pulls\\?state=open&head=([^&]+)/.exec(rest))) {
    const head = decodeURIComponent(m[1]).split(':')[1];
    restPages(repo.prs.filter((x) => x.state === 'OPEN' && x.headRefName === head).map((x) => ({ number: x.number })));
  } else if ((m = /^collaborators\\/([^/]+)\\/permission$/.exec(rest))) {
    // As GitHub answers: an app account has none, the placeholder ghost account reads, an unknown login is 404.
    const role = (w.permissions || {})[m[1]] || (/\\[bot\\]$/.test(m[1]) ? 'none' : m[1] === 'ghost' ? 'read' : null);
    if (!role) fail('HTTP 404: Not Found');
    if (role === 'error') fail('HTTP 403: Must have push access to view collaborator permission.');
    out({ permission: role === 'maintain' ? 'write' : role === 'triage' ? 'read' : role, role_name: role });
  } else if ((m = /^commits\\/(\\w+)$/.exec(rest))) {
    const c = (repo.commits || {})[m[1]] || {};
    out({ sha: m[1], author: c.author ? { login: c.author } : null, committer: c.committer ? { login: c.committer } : null,
      commit: { verification: { verified: Boolean(c.verified) } }, parents: (c.parents || []).map((sha) => ({ sha })) });
  }
  else if ((m = /^compare\\/(.+)\\.\\.\\.(.+)$/.exec(rest))) out({ status: (repo.compare || {})[m[1] + '...' + m[2]] || 'ahead' });
  else if ((m = /^actions\\/runs\\/(\\d+)\\/jobs/.exec(rest))) restPages([{ jobs: (repo.jobs || {})[m[1]] || [] }]);
  else if ((m = /^actions\\/jobs\\/(\\d+)\\/logs$/.exec(rest))) process.stdout.write((repo.logs || {})[m[1]] || '');
  else if ((m = /^actions\\/runs\\/(\\d+)$/.exec(rest))) out((repo.runs || {})[m[1]] || { status: 'completed', conclusion: 'failure', run_attempt: 1 });
  else fail('HTTP 404: Not Found (' + url + ')');
} else fail('unexpected gh call: ' + a.join(' '));
`;

// A fake `claude` and `codex` for headless sessions. Its behavior comes from agent.json in the world directory, since
// the launcher passes it only allowlisted variables. Under Claude Code every tool call goes through the real read-only
// hook the launcher configured; it records what the hook decided for a shell call and for a write outside the session's
// directories. It applies `edits` (paths relative to the worktree), may move the pull request's head in the world, and
// writes `result` (or `resultRaw`) to the result file. Calls go to agent-calls.jsonl.
const FAKE_AGENT = (dir) => `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawnSync } = require('node:child_process');
const dir = ${JSON.stringify(dir)};
const b = JSON.parse(fs.readFileSync(dir + '/agent.json', 'utf8'));
const args = process.argv.slice(2);
const log = (x) => fs.appendFileSync(dir + '/agent-calls.jsonl', JSON.stringify(x) + '\\n');
if (args[0] === 'sandbox') {
  const cmd = args.slice(args.indexOf('--') + 1);
  log({ sandbox: cmd });
  if (cmd.includes('curl')) process.exit(b.network === 'open' ? 0 : 6);
  if (cmd[cmd.length - 1] === os.homedir()) process.exit(b.home === 'open' ? 0 : 1);
  process.exit(0);
}
let worktree, session, hook;
if (args[0] === 'exec') {
  worktree = args[args.indexOf('-C') + 1];
  session = path.join(path.dirname(worktree), 'session');
  hook = () => 'allow';
  log({ harness: 'codex', cwd: process.cwd(), env: Object.keys(process.env).sort() });
} else {
  const sid = args[args.indexOf('--session-id') + 1];
  const settings = JSON.parse(args[args.indexOf('--settings') + 1]);
  const mode = JSON.parse(fs.readFileSync(path.join(process.env.EXPLAIN_PR_DIR, 'modes', sid), 'utf8'));
  worktree = mode.worktree; session = mode.session;
  hook = (tool_name, tool_input) => {
    const r = spawnSync(settings.hooks.PreToolUse[0].hooks[0].command, { shell: true, encoding: 'utf8', input: JSON.stringify({ session_id: sid, tool_name, tool_input }) });
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : 'none';
  };
  hook('Read', { file_path: mode.canary });
  log({ harness: 'claude', cwd: process.cwd(), tools: args[args.indexOf('--tools') + 1], env: Object.keys(process.env).sort(),
    bash: hook('Bash', { command: 'git push' }), outside: hook('Write', { file_path: path.join(path.dirname(worktree), 'git', 'config'), content: '' }) });
}
const input = JSON.parse(fs.readFileSync(path.join(session, 'input.json'), 'utf8'));
log({ input, gitInWorktree: fs.existsSync(path.join(worktree, '.git')), files: fs.readdirSync(worktree).sort(), logs: (input.logs || []).map((l) => fs.readFileSync(path.join(session, l.file), 'utf8')) });
if (b.sleep) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, b.sleep);
if (b.moveHead) {
  const wf = dir + '/world.json', w = JSON.parse(fs.readFileSync(wf, 'utf8'));
  for (const r of Object.values(w.repos)) for (const p of r.prs) if (p.number === input.number) p.headRefOid = b.moveHead;
  fs.writeFileSync(wf, JSON.stringify(w));
}
for (const [f, text] of Object.entries(b.edits || {})) {
  const file = path.join(worktree, f);
  if (hook('Write', { file_path: file, content: text }) === 'allow') { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }
}
const out = path.join(session, 'result.json');
if (hook('Write', { file_path: out, content: '' }) === 'allow' && (b.result || b.resultRaw)) fs.writeFileSync(out, b.resultRaw || JSON.stringify(b.result));
`;

const T = (minute) => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
let ids = 1000;
const nextId = () => ++ids;
const user = (login) => ({ login, type: login.endsWith('[bot]') ? 'Bot' : 'User' });

// By default the user's own pull request (author octocat, the --self of every run) on a base that requires a review,
// with a review requested once long ago and none outstanding.
function pr(number, over = {}) {
  return {
    number, state: 'OPEN', isDraft: false, title: 'Change', url: `https://github.com/acme/app/pull/${number}`, createdAt: T(0), author: 'octocat', authorType: 'User',
    reviewDecision: 'REVIEW_REQUIRED', requested: [], timeline: [{ event: 'review_requested', created_at: T(1) }],
    assignees: [], labels: [], headRefName: `feat-${number}`, headRefOid: `head${number}`, isCrossRepository: false, baseRefName: 'main',
    mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', reviews: [], comments: [], threads: [], issueComments: [],
    checks: [{ name: 'build', required: true, runId: 900 + number }], ...over,
  };
}
const review = (login, state, commit, minute = 10, over = {}) => ({ id: nextId(), user: user(login), state, commit_id: commit, submitted_at: T(minute), body: '', author_association: 'MEMBER', html_url: `https://github.com/acme/app/pull/1#pullrequestreview-${ids}`, ...over });
const approve = (login, commit, minute, over) => review(login, 'APPROVED', commit, minute, over);
const comment = (login, minute, over = {}) => ({ id: nextId(), user: user(login), created_at: T(minute), updated_at: T(minute), body: 'a point', author_association: 'MEMBER', html_url: `https://github.com/acme/app/pull/1#issuecomment-${ids}`, ...over });
// A review-thread comment; a reply passes `in_reply_to_id`.
const threadComment = (login, over = {}) => ({ id: nextId(), user: user(login), path: 'src/a.js', line: 3, author_association: 'MEMBER', html_url: `https://github.com/acme/app/pull/1#discussion_r${ids}`, created_at: T(20), updated_at: T(20), ...over });

const PR_TO_MERGE = require(SCRIPT);
const TODAY = new Date().toISOString().slice(0, 10);
// A target is OWNER/REPO or OWNER/REPO#N that is not the value of an option.
const isTarget = (a, i, args) => /^[\w.-]+\/[\w.-]+(#\d+)?$/.test(a) && !(/^--/.test(args[i - 1] || '') && !['--confirm', '--no-merge'].includes(args[i - 1]));
const fakeNotifier = (dir) => `#!${process.execPath}\nrequire('node:fs').appendFileSync(${JSON.stringify(path.join(dir, 'notifications.jsonl'))}, JSON.stringify(process.argv.slice(2)) + '\\n');\n`;

// A `git` that records each call's arguments in git-calls.jsonl and runs the real one.
const REAL_GIT = execFileSync(process.platform === 'win32' ? 'where' : 'which', ['git'], { encoding: 'utf8' }).split(/\r?\n/)[0].trim();
const LOGGING_GIT = (dir) => `#!${process.execPath}
require('node:fs').appendFileSync(${JSON.stringify(path.join(dir, 'git-calls.jsonl'))}, JSON.stringify(process.argv.slice(2)) + '\\n');
const r = require('node:child_process').spawnSync(${JSON.stringify(REAL_GIT)}, process.argv.slice(2), { stdio: 'inherit' });
process.exit(r.status === null ? 1 : r.status);
`;

function world(repos, extra = {}) {
  const dir = tempDir('ptm-world-');
  fs.mkdirSync(path.join(dir, 'bin'));
  fs.writeFileSync(path.join(dir, 'bin', 'gh'), FAKE_GH(dir), { mode: 0o755 });
  for (const n of ['osascript', 'notify-send']) fs.writeFileSync(path.join(dir, 'bin', n), fakeNotifier(dir), { mode: 0o755 });
  // No test starts the real `claude` or `codex`: by default the fake agent writes no result.
  fs.writeFileSync(path.join(dir, 'agent.json'), '{}');
  for (const n of ['claude', 'codex']) fs.writeFileSync(path.join(dir, 'bin', n), FAKE_AGENT(dir), { mode: 0o755 });
  const file = path.join(dir, 'world.json');
  // The accounts with write access in every fixture; a test names any other account's permission itself.
  const permissions = { octocat: 'admin', monalisa: 'write', 'octo-dev': 'write', ...extra.permissions };
  fs.writeFileSync(file, JSON.stringify({ repos, ...extra, permissions }));
  fs.writeFileSync(path.join(dir, 'calls.jsonl'), '');
  const calls = () => fs.readFileSync(path.join(dir, 'calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const config = path.join(dir, 'config');
  const base = path.join(config, 'concord', 'claude');
  const skillDir = path.join(base, 'pr-to-merge');
  const env = { ...process.env, HOME: path.join(dir, 'home'), CLAUDE_CONFIG_DIR: config, ...stateEnv(config), CODEX_HOME: path.join(dir, 'codex'), PATH: `${path.join(dir, 'bin')}${path.delimiter}${process.env.PATH}`,
    GIT_AUTHOR_NAME: 'octocat', GIT_AUTHOR_EMAIL: 'octocat@example.com', GIT_COMMITTER_NAME: 'octocat', GIT_COMMITTER_EMAIL: 'octocat@example.com' };
  for (const k of ['GH_TOKEN', 'GITHUB_TOKEN', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'EXPLAIN_PR_DIR']) delete env[k];
  const read = (name) => (fs.existsSync(path.join(dir, name)) ? fs.readFileSync(path.join(dir, name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  // Runs the script with `args` and this world's fakes.
  const script = (args, { timeout = 30000, input } = {}) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', timeout, env, input });
  return {
    dir, env, config, base, skillDir, script, calls,
    notifications: () => read('notifications.jsonl'),
    log: () => fs.readFileSync(path.join(skillDir, 'log'), 'utf8'),
    get: () => JSON.parse(fs.readFileSync(file, 'utf8')),
    update(fn) { const w = this.get(); fn(w); fs.writeFileSync(file, JSON.stringify(w)); },
    // Writes the watch entries that `watch add` would write for `args` (one per repository named, --self octocat,
    // authorized today) without starting a watcher, then runs one check. `lines` holds the lines the check recorded
    // other than `review` lines, which are in `reviews`.
    // Headless sessions: `agent(behavior)` sets what the fake `claude` and `codex` do; `sessions()` reads each session's
    // record with its status; `settle()` waits until every session has ended.
    agent(behavior) { fs.writeFileSync(path.join(dir, 'agent.json'), JSON.stringify(behavior)); },
    agentCalls: () => read('agent-calls.jsonl'),
    logGit() { fs.writeFileSync(path.join(dir, 'bin', 'git'), LOGGING_GIT(dir), { mode: 0o755 }); },
    gitCalls: () => read('git-calls.jsonl'),
    sessions(harness = 'claude') {
      const root = path.join(harness === 'claude' ? path.join(config, 'concord', 'claude') : path.join(env.CODEX_HOME, 'concord'), 'pr-to-merge', 'sessions');
      const ids = fs.existsSync(root) ? fs.readdirSync(root).sort() : [];
      const json = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
      return ids.map((id) => ({ ...json(path.join(root, id, 'record.json')), dir: path.join(root, id), status: json(path.join(root, id, 'status.json')) }));
    },
    settle(harness = 'claude', ms = 30000) {
      for (const end = Date.now() + ms; this.sessions(harness).some((x) => !x.status);) {
        if (Date.now() > end) throw new Error(`a session did not end: ${JSON.stringify(this.sessions(harness))}`);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
      }
      return this.sessions(harness);
    },
    // The notice lines a session's runner recorded (the check prints its own).
    notices: () => (fs.existsSync(path.join(base, 'notices')) ? fs.readdirSync(path.join(base, 'notices')).sort().map((n) => JSON.parse(fs.readFileSync(path.join(base, 'notices', n), 'utf8')).line) : []),
    run(args, { self = 'octocat', authorized = TODAY, harness = 'claude' } = {}) {
      const options = args.filter((a, i) => !isTarget(a, i, args));
      const targets = args.filter(isTarget);
      const repos = [...new Set(targets.map((a) => a.split('#')[0]))];
      const dirOf = harness === 'claude' ? skillDir : path.join(env.CODEX_HOME, 'concord', 'pr-to-merge');
      const list = { entries: {}, ...(fs.existsSync(path.join(dirOf, 'watch.json')) ? JSON.parse(fs.readFileSync(path.join(dirOf, 'watch.json'), 'utf8')) : {}) };
      for (const repo of repos) {
        const entry = PR_TO_MERGE.entryFromArgs([...targets.filter((a) => a.split('#')[0] === repo), ...options, '--harness', harness, '--self', self, '--authorized', authorized]);
        PR_TO_MERGE.addEntry(list, entry);
      }
      fs.mkdirSync(dirOf, { recursive: true });
      fs.writeFileSync(path.join(dirOf, 'watch.json'), JSON.stringify(list));
      const before = calls().length;
      const r = script(['check', '--harness', harness]);
      const made = calls().slice(before);
      const all = r.stdout.split('\n').filter(Boolean);
      return {
        lines: all.filter((l) => !l.startsWith('review ')), reviews: all.filter((l) => l.startsWith('review ')), stdout: r.stdout, stderr: r.stderr, code: r.status, calls: made,
        writes: made.filter((c) => c.includes('-X') || (c[0] === 'pr' && c[1] === 'merge')),
      };
    },
  };
}

// A local origin with a pull request whose history `build` writes in `work`; returns a clone for --checkout.
const sh = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function gitPr(number, build) {
  const dir = tempDir('ptm-git-');
  const work = path.join(dir, 'work');
  fs.mkdirSync(work);
  sh(work, 'init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(work, 'a.txt'), 'one\ntwo\nthree\n');
  sh(work, 'add', '.'); sh(work, 'commit', '-q', '-m', 'c0');
  const edit = (content, message) => { fs.writeFileSync(path.join(work, 'a.txt'), content); sh(work, 'commit', '-q', '-am', message); return sh(work, 'rev-parse', 'HEAD'); };
  const built = build({ work, edit, sh: (...args) => sh(work, ...args) });
  const head = sh(work, 'rev-parse', 'pr');
  const bare = path.join(dir, 'origin.git');
  sh(dir, 'clone', '-q', '--bare', work, bare);
  sh(bare, 'update-ref', `refs/pull/${number}/head`, head);
  const checkout = path.join(dir, 'checkout');
  sh(dir, 'clone', '-q', bare, checkout);
  return { ...built, checkout, head, work, bare };
}

module.exports = { world, pr, review, approve, comment, threadComment, user, T, gitPr, sh, SCRIPT };
