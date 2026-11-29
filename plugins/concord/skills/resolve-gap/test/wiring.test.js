'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const PLUGINS = path.resolve(__dirname, '../../../..');

test('fixture check detects the forbidden-response retry while preserving the timeout observation', () => {
  const command = path.join(__dirname, 'fixtures/check.js');
  const result = spawnSync(process.execPath, [command], { encoding: 'utf8' });
  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {
    expected: { timeout: 1, forbidden: 0 },
    observed: { timeout: 1, forbidden: 1 },
  });
});

for (const plugin of ['concord', 'concord-codex']) {
  test(`${plugin} ships a GAP repair workflow that reuses the existing checks`, () => {
    const skills = path.join(PLUGINS, plugin, 'skills');
    const root = path.join(skills, 'resolve-gap');
    const skill = fs.readFileSync(path.join(root, 'SKILL.md'), 'utf8');
    assert.match(skill, /^name: resolve-gap$/m);
    for (const name of ['check-conformance', 'check-cross-repo-compatibility', 'track-gaps']) {
      const reference = `../${name}/references/procedure.md`;
      assert.ok(skill.includes(reference), name);
      assert.ok(fs.existsSync(path.join(root, reference)), name);
    }
    assert.match(skill, /If approved sources conflict and precedence is unresolved, ask which governs/);
    assert.match(skill, /Pin the target revision or identify the exact working snapshot/);
    assert.match(skill, /pin the requirement sources/);
    assert.match(skill, /reproduce on the updated target before attempting a compatible patch/);
    assert.match(skill, /If the fix would replace an overlapping user edit, leave the worktree intact/);
    assert.match(skill, /Run the same discriminating check after the repair against the exact changed snapshot, with equivalent assertions, inputs, and conditions/);
    assert.match(skill, /the replacement check reproduces the original mismatch on the pinned pre-repair snapshot under equivalent conditions/);
    assert.match(skill, /Reuse an applicable report for that baseline or run the replacement check there when matching evidence is missing or fresh execution is required/);
    assert.match(skill, /Keep fixed selections pinned and refresh live selections from their authoritative sources/);
    assert.match(skill, /Verify each required combination as selected/);
    assert.match(skill, /A verified fix on a proposed branch leaves the default-branch state open/);
    assert.match(skill, /Limit the handoff to the existing GAP ID and its full recorded obligation/);
    assert.match(skill, /Use update mode only when the caller authorized that register edit/);
  });
}

for (const plugin of ['concord', 'concord-codex']) {
  test(`${plugin} evaluates the original pstack report and reuses the conformance verdict`, () => {
    const skill = fs.readFileSync(path.join(PLUGINS, plugin, 'skills/resolve-gap/SKILL.md'), 'utf8');
    assert.match(skill, /Pass the original report by path or verbatim text as evidence to the conformance procedure/);
    assert.match(skill, /A pre-repair report cannot verify the repaired snapshot/);
    assert.match(skill, /Reuse sufficient evidence for the same check; run missing checks/);
    assert.match(skill, /Before handoff, finalize the conformance assessment for the exact current target/);
    assert.match(skill, /Whether or not a repair was needed, run checks the project requires you to execute/);
    assert.match(skill, /If a required check fails or remains unverified, record the result and leave resolution pending/);
    assert.match(skill, /Pass the applicable conformance report rows, including requirement locations, observations, verdicts, and original evidence references/);
    assert.match(skill, /Leave resolution pending if any required combination is incompatible or unverified/);
  });
}
