'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { observe } = require('./sdk-server');

const PLUGINS = path.resolve(__dirname, '../../../..');
const PROCEDURE = 'check-cross-repo-compatibility/references/procedure.md';
const read = (plugin, relative) => fs.readFileSync(path.join(PLUGINS, plugin, relative), 'utf8');

test('SDK and server main agree while the release SDK fails against production', () => {
  assert.deepEqual(observe('main'), {
    sdk: 'sdk-main', server: 'server-main', request: 'GET /v2/items', status: 200,
  });
  assert.deepEqual(observe('release'), {
    sdk: '2.5.0-rc.1', server: '2.4.3', request: 'GET /v2/items', status: 404,
  });
  assert.throws(() => observe('rollback'), /exact fixture SDK and server/);
});

for (const plugin of ['concord', 'concord-codex']) {
  test(`${plugin} standalone and broad review share the installed comparison`, () => {
    const standalone = read(plugin, 'skills/check-cross-repo-compatibility/SKILL.md');
    const procedure = read(plugin, `skills/${PROCEDURE}`);
    const review = read(plugin, 'skills/review-and-fix/SKILL.md');
    const reviewer = read(plugin, 'skills/review-and-fix/references/reviewer.md');
    assert.match(standalone, /^name: check-cross-repo-compatibility$/m);
    assert.ok(standalone.includes('references/procedure.md'));
    assert.ok(review.includes(`../${PROCEDURE}`));
    assert.match(review, /Compatibility procedure: <absolute installed path>/);
    assert.match(review, /refresh compatibility rows with the procedure even when no reviewer recheck ran/);
    assert.match(review, /Apply steps 4–5 to new findings using remaining rechecks/);
    assert.match(reviewer, /only required incompatibilities go in Findings/);
    assert.match(procedure, /whether it stays fixed or follows an authoritative selection source/);
    assert.match(procedure, /Supersede compatibility findings for a changed live selection/);
    assert.match(reviewer, /compatibility report under \*\*Covered\*\*/);
    for (const verdict of ['compatible', 'incompatible', 'unverified']) {
      assert.ok(procedure.includes(`\`${verdict}\``));
    }
  });

  test(`${plugin} ticket-to-pr refreshes and records exact version combinations`, () => {
    const workflow = read(plugin, 'skills/ticket-to-pr/SKILL.md');
    assert.ok(workflow.includes(`../${PROCEDURE}`));
    assert.match(workflow, /Check missing or stale compatibility rows/);
    assert.match(workflow, /required incompatibility is a blocker/);
    assert.match(workflow, /Unverified pairs required for the unit also keep it in draft/);
    assert.match(workflow, /refresh live selections and findings/);
    assert.match(workflow, /Handle new blockers through review-and-fix steps 4–5 within the same recheck limit/);
    assert.match(workflow, /If a fix moves the head, push and refresh stage 8 evidence and CI/);
    assert.match(workflow, /Record selected versions, evidence, and verdicts on the ticket and PR/);
    assert.match(workflow, /The unit pull requests proceed/);
  });
}
