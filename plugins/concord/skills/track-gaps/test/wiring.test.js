'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PLUGINS = path.resolve(__dirname, '../../../..');
const PROCEDURE = 'track-gaps/references/procedure.md';
const read = (plugin, relative) => fs.readFileSync(path.join(PLUGINS, plugin, relative), 'utf8');

for (const plugin of ['concord', 'concord-codex']) {
  test(`${plugin} exposes GAP tracking and reuses it in the documentation sweep`, () => {
    const skill = read(plugin, 'skills/track-gaps/SKILL.md');
    const procedure = read(plugin, `skills/${PROCEDURE}`);
    const delivery = read(plugin, 'skills/ticket-to-pr/SKILL.md');
    const conformance = read(plugin, 'skills/check-conformance/SKILL.md');

    assert.match(skill, /^name: track-gaps$/m);
    assert.ok(skill.includes('references/procedure.md'));
    assert.match(skill, /Limit edits to the identified register and any explicitly authorized ID reservation/);
    assert.ok(delivery.includes(`../${PROCEDURE}`));
    assert.match(delivery, /resweep fixes for new and affected GAPs and reconcile new stage 8 or CI evidence, even on the same head/);
    assert.match(delivery, /Commit and push register edits, rerun stage 8 and CI, and update the PR body/);
    assert.match(delivery, /Edit registers only via/);
    assert.match(delivery, /Check known limitations for fixes and new residuals/);
    assert.match(conformance, /Leave files, commits, tickets, PRs, and gap registers untouched/);
    assert.match(procedure, /Use only its existing status values/);
    assert.match(procedure, /Retain existing evidence and transition history/);
    assert.match(procedure, /reuse its ID and record new scoped evidence once/);
    assert.match(procedure, /including comparable recorded evidence from the same revision and conditions/);
    assert.match(procedure, /complete in-scope ID inventory cannot be established/);
    assert.match(procedure, /Serialize allocation and updates/);
    assert.match(procedure, /At integration, redo matching and check ID uniqueness/);
    assert.match(procedure, /In a preview, propose changes without writing or reserving IDs/);
    assert.match(procedure, /reserve each new ID with its obligation and scope in an authoritative source visible to every writer before releasing the lock or writer turn/);
    assert.match(procedure, /For incomplete or conflicting observations, leave the entry untouched/);
    assert.match(procedure, /A passing PR observation cannot close a gap scoped to the default branch/);
    assert.match(procedure, /An equivalent rerun after that commit does not add another reference/);
    assert.match(procedure, /If editing the register would invalidate the evidence for the edit, leave the action pending/);
    assert.match(procedure, /Reapplying the same evidence leaves the file unchanged/);
  });
}
