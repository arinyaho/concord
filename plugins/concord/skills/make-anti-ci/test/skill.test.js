'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const skill = fs.readFileSync(path.join(__dirname, '..', 'SKILL.md'), 'utf8');
const rules = fs.readFileSync(path.join(__dirname, '..', 'references', 'check-red-green.md'), 'utf8');
const [, front, body] = skill.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) || [];

test('the frontmatter covers work without a ticket and sends ticketed work to ticket-to-pr', () => {
  assert.match(front, /^name: make-anti-ci\ndescription: >-\n {2}Use when /);
  assert.match(front, /there is no ticket for the work/);
  assert.match(front, /Do NOT use when the work has a ticket \(use ticket-to-pr/);
  assert.match(front, /\(use find-anti\)/);
});

test('the pull request body holds the state, and the skill never merges or calls ticket-to-pr', () => {
  assert.match(body, /the pull request body holds the state/);
  assert.match(body, /Never merging/);
  assert.match(body, /`review-and-fix` on the change/);
  assert.match(body, /Open a draft pull request/);
  const steps = body.split('## Steps\n')[1]?.split('\n## ')[0] ?? '';
  assert.doesNotMatch(steps, /ticket-to-pr/);
});

test('work that needs a design choice or a separate outcome stops and goes to a ticket', () => {
  const stop = body.split('## When to stop and write a ticket\n')[1] ?? '';
  assert.match(stop, /needs a design choice/);
  assert.match(stop, /deployed or reverted apart from the check/);
  assert.match(stop, /`ticket-writing` and `ticket-to-pr`/);
  assert.match(body, /the premise is unproven: report that and stop/);
});

test('the shared check rules define red, the valid case, and green with CI discovery', () => {
  const rows = rules.split('\n').filter((l) => /^\| (Red|Valid case|Green) \|/.test(l));
  assert.equal(rows.length, 3);
  assert.match(rows[0], /rejects the offending revision/);
  assert.match(rows[0], /fixture/);
  assert.match(rows[1], /each allowed exception/);
  assert.match(rows[2], /Every violation the check finds on the base is fixed in the same change/);
  assert.match(rows[2], /evidence shows that CI runs it/);
  assert.match(rules, /synthetic values/);
  assert.match(rules, /`make-anti-ci` and `ticket-to-pr` both apply these rules/);
});

test('every link the skill makes resolves', () => {
  assert.match(body, /\(references\/check-red-green\.md\)/);
  for (const [, target] of body.matchAll(/\]\(([^)#]+)\)/g)) {
    if (/^https?:/.test(target)) continue;
    assert.ok(fs.existsSync(path.join(__dirname, '..', target)), target);
  }
});
