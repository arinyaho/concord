'use strict';
// Drift guard: the vendored Codex engine (plugins/concord-codex/engine/) must stay
// byte-identical to its source (core/ + adapters/codex/statedir.js). If core/ changes
// without re-running `node plugins/concord-codex/bin/bundle.mjs`, this fails loudly.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');

const REPO = path.join(__dirname, '..', '..', '..', '..');       // repo root
const CORE = path.join(REPO, 'plugins/concord/core');
const CODEX_ADAPTERS = path.join(REPO, 'plugins/concord/adapters/codex');
const CODEX_STATEDIR = path.join(CODEX_ADAPTERS, 'statedir.js');
const ENGINE = path.join(REPO, 'plugins/concord-codex/engine');
const BUNDLE_EXCLUSIONS = path.join(REPO, 'plugins/concord-codex/bin/bundle-exclusions.mjs');

test('codex engine is byte-identical to core/*.js (run bin/bundle.mjs if this fails)', async () => {
  const { NOT_YET_WIRED } = await import(url.pathToFileURL(BUNDLE_EXCLUSIONS));
  const coreFiles = fs.readdirSync(CORE).filter((f) => f.endsWith('.js') && !NOT_YET_WIRED.has(f)).sort();
  for (const f of coreFiles) {
    const src = fs.readFileSync(path.join(CORE, f));
    const vendored = fs.readFileSync(path.join(ENGINE, f));
    assert.ok(src.equals(vendored), `engine/${f} drifted from core/${f} — re-run node plugins/concord-codex/bin/bundle.mjs`);
  }
});

test('codex engine statedir is byte-identical to adapters/codex/statedir.js', () => {
  const src = fs.readFileSync(CODEX_STATEDIR);
  const vendored = fs.readFileSync(path.join(ENGINE, 'statedir.js'));
  assert.ok(src.equals(vendored), 'engine/statedir.js drifted — re-run node plugins/concord-codex/bin/bundle.mjs');
});

test('codex engine transcript/event adapters are byte-identical to adapters/codex/', () => {
  for (const f of ['transcript.js', 'event.js']) {
    const src = fs.readFileSync(path.join(CODEX_ADAPTERS, f));
    const vendored = fs.readFileSync(path.join(ENGINE, f));
    assert.ok(src.equals(vendored), `engine/${f} drifted — re-run node plugins/concord-codex/bin/bundle.mjs`);
  }
});

test('codex engine has exactly the expected file set (no stale/missing)', async () => {
  const { NOT_YET_WIRED } = await import(url.pathToFileURL(BUNDLE_EXCLUSIONS));
  const expected = new Set(
    fs.readdirSync(CORE).filter((f) => f.endsWith('.js') && !NOT_YET_WIRED.has(f)).concat('statedir.js', 'transcript.js', 'event.js')
  );
  const actual = new Set(fs.readdirSync(ENGINE).filter((f) => f.endsWith('.js')));
  assert.deepStrictEqual([...actual].sort(), [...expected].sort());
});

test('codex review-until-approve is the shared skill without its tests and carries its own script', () => {
  const src = path.join(REPO, 'plugins/concord/skills/review-until-approve');
  const bundled = path.join(REPO, 'plugins/concord-codex/skills/review-until-approve');
  const list = (root) => fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(root, path.join(e.parentPath, e.name))).filter((f) => !f.startsWith('test' + path.sep)).sort();
  assert.deepStrictEqual(list(bundled), list(src));
  for (const f of list(src)) assert.ok(fs.readFileSync(path.join(src, f)).equals(fs.readFileSync(path.join(bundled, f))), `${f} drifted — re-run node plugins/concord-codex/bin/bundle.mjs`);
  assert.ok(!fs.existsSync(path.join(bundled, 'test')));
  // The script travels with the skill: nothing under its scripts reaches outside the skill directory except the shared
  // runtime and explain-pr's script, which the bundle puts at the same relative paths.
  assert.strictEqual(typeof require(path.join(bundled, 'scripts/review-until-approve.js')).compose, 'function');
  for (const f of list(bundled).filter((name) => name.endsWith('.js'))) {
    const text = fs.readFileSync(path.join(bundled, f), 'utf8').replace(/require\('(\.\.\/)+runtime\/[\w-]+'\)/g, '').replace("require('../../explain-pr/scripts/explain-pr')", '');
    assert.doesNotMatch(text, /require\([^)]*(\.\.\/\.\.|engine|core)[^)]*\)/, f);
  }
});

test('codex runtime is the shared runtime without its tests', () => {
  const src = path.join(REPO, 'plugins/concord/runtime');
  const bundled = path.join(REPO, 'plugins/concord-codex/runtime');
  const list = (root) => fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(root, path.join(e.parentPath, e.name))).filter((f) => !f.startsWith('test' + path.sep)).sort();
  assert.deepStrictEqual(list(bundled), list(src));
  for (const f of list(src)) assert.ok(fs.readFileSync(path.join(src, f)).equals(fs.readFileSync(path.join(bundled, f))), `runtime/${f} drifted — re-run node plugins/concord-codex/bin/bundle.mjs`);
  assert.ok(!fs.existsSync(path.join(bundled, 'test')));
});

test('codex pr-to-merge is the shared skill without its tests', () => {
  const src = path.join(REPO, 'plugins/concord/skills/pr-to-merge');
  const bundled = path.join(REPO, 'plugins/concord-codex/skills/pr-to-merge');
  const list = (root) => fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(root, path.join(e.parentPath, e.name))).filter((f) => !f.startsWith('test' + path.sep)).sort();
  assert.deepStrictEqual(list(bundled), list(src));
  for (const f of list(src)) assert.ok(fs.readFileSync(path.join(src, f)).equals(fs.readFileSync(path.join(bundled, f))), `${f} drifted — re-run node plugins/concord-codex/bin/bundle.mjs`);
  assert.ok(!fs.existsSync(path.join(bundled, 'test')));
});

test('author-critique and its workflow links travel with both plugin packages', () => {
  for (const skill of ['author-critique', 'ticket-to-pr', 'initiative-to-prs', 'review-and-fix']) {
    const relative = path.join('skills', skill, 'SKILL.md');
    const shared = fs.readFileSync(path.join(REPO, 'plugins/concord', relative), 'utf8');
    const bundled = fs.readFileSync(path.join(REPO, 'plugins/concord-codex', relative), 'utf8');

    assert.strictEqual(bundled, shared, `${relative} drifted — re-run node plugins/concord-codex/bin/bundle.mjs`);
    if (skill !== 'author-critique') {
      assert.ok(shared.includes('../author-critique/SKILL.md'), `${skill} must link to the bundled author-critique skill`);
    }
  }
});

test('codex work-report package has the exact shared file set and bytes', () => {
  const src = path.join(REPO, 'plugins/concord/skills/work-report');
  const bundled = path.join(REPO, 'plugins/concord-codex/skills/work-report');
  const list = (root, relative = '') => fs.readdirSync(path.join(root, relative), { withFileTypes: true })
    .flatMap((entry) => {
      const child = path.join(relative, entry.name);
      return entry.isDirectory() ? list(root, child) : entry.isFile() ? [child] : [];
    })
    .sort();
  const srcFiles = list(src).filter((file) => !file.startsWith(`test${path.sep}`));
  const bundledFiles = list(bundled);
  const rerun = 're-run node plugins/concord-codex/bin/bundle.mjs';

  assert.deepStrictEqual(bundledFiles, srcFiles, `work-report package file set drifted — ${rerun}`);
  assert.ok(!fs.existsSync(path.join(bundled, 'test')), `work-report package must omit its top-level test directory — ${rerun}`);
  for (const file of srcFiles) {
    assert.ok(
      fs.readFileSync(path.join(src, file)).equals(fs.readFileSync(path.join(bundled, file))),
      `work-report/${file} drifted — ${rerun}`,
    );
  }
});
