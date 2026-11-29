'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PLUGINS = path.resolve(__dirname, '../../../..');
const PROCEDURE = 'check-conformance/references/procedure.md';
const read = (plugin, relative) => fs.readFileSync(path.join(PLUGINS, plugin, relative), 'utf8');

for (const plugin of ['concord', 'concord-codex']) {
  test(`${plugin} standalone and review entry points use the installed procedure`, () => {
    const standalone = read(plugin, 'skills/check-conformance/SKILL.md');
    const workflow = read(plugin, 'skills/review-and-fix/SKILL.md');
    const reviewer = read(plugin, 'skills/review-and-fix/references/reviewer.md');
    const procedure = read(plugin, `skills/${PROCEDURE}`);

    assert.match(standalone, /^name: check-conformance$/m);
    assert.ok(standalone.includes('references/procedure.md'));
    assert.ok(workflow.includes(`../${PROCEDURE}`));
    assert.match(workflow, /Conformance procedure: <absolute installed path>/);
    assert.match(reviewer, /read the caller's `Conformance procedure`/);
    assert.match(reviewer, /conformance report under \*\*Covered\*\*/);
    for (const status of ['met', 'mismatch', 'unverified', 'source-conflict']) {
      assert.ok(procedure.includes(`\`${status}\``), status);
    }
  });

  test(`${plugin} ticket-to-pr consumes the review report and binds final evidence to head`, () => {
    const workflow = read(plugin, 'skills/ticket-to-pr/SKILL.md');
    assert.match(workflow, /keep the conformance report from that review/, "retain stage 7 results");
    assert.match(workflow, /final-head evidence to the same acceptance criteria/);
    assert.match(workflow, /earlier head is reference only/, "discard stale runtime evidence");
    assert.match(workflow, /If review is skipped and there is an approved design or governing parent.*before implementing disputed criteria/, "check previously reviewed inputs");
    assert.match(workflow, /Apply the conformance procedure to missing, affected, and stale rows, even if review did not run/);
    assert.match(workflow, /Require current-head runtime evidence/);
    assert.match(workflow, /A binding design mismatch or required incompatibility is a blocker/);
    assert.match(workflow, /no `blocker` finding is open, CI passed on the head, and every acceptance criterion has its evidence of fulfillment/);
  });
}

test('the named Claude reviewer and packaged Codex reviewer use the same instructions', () => {
  const named = read('concord', 'agents/reviewer.md').replace(/^---\n[\s\S]*?\n---\n\n/, '');
  assert.equal(named, read('concord-codex', 'skills/review-and-fix/references/reviewer.md'));
});
