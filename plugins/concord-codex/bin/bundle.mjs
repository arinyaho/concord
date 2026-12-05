#!/usr/bin/env node
// Regenerate plugins/concord-codex/engine/ from the shared source so the Codex
// plugin is self-contained (codex plugin install copies only this plugin dir;
// it does not follow symlinks or include sibling plugins). Run after editing
// core/, the codex adapters, or a shared skill. The drift-guard test enforces sync.
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { NOT_YET_WIRED } from './bundle-exclusions.mjs';

const here = path.dirname(url.fileURLToPath(import.meta.url));           // plugins/concord-codex/bin
const codexRoot = path.dirname(here);                                     // plugins/concord-codex
const repoRoot = path.dirname(path.dirname(codexRoot));                   // repo root
const coreDir = path.join(repoRoot, 'plugins/concord/core');
const codexAdaptersDir = path.join(repoRoot, 'plugins/concord/adapters/codex');
const engineDir = path.join(codexRoot, 'engine');
const sharedSkillsDir = path.join(repoRoot, 'plugins/concord/skills');
const packagedSkillsDir = path.join(codexRoot, 'skills');
const runtimeDir = path.join(repoRoot, 'plugins/concord/runtime');
const packagedRuntimeDir = path.join(codexRoot, 'runtime');

fs.rmSync(engineDir, { recursive: true, force: true });
fs.mkdirSync(engineDir, { recursive: true });

let n = 0;
for (const f of fs.readdirSync(coreDir).filter((f) => f.endsWith('.js') && !NOT_YET_WIRED.has(f))) {
  fs.copyFileSync(path.join(coreDir, f), path.join(engineDir, f));
  n++;
}
for (const f of ['statedir.js', 'transcript.js', 'event.js']) {
  fs.copyFileSync(path.join(codexAdaptersDir, f), path.join(engineDir, f));
  n++;
}

for (const skill of ['check-conformance', 'check-cross-repo-compatibility', 'track-gaps', 'resolve-gap', 'work-report', 'ticket-writing', 'ticket-to-pr', 'proposal-package-authoring', 'initiative-to-prs', 'author-critique', 'deep-review', 'review-until-approve', 'pr-to-merge', 'review-and-fix', 'coordinate-sessions', 'explain-pr', 'cicd-efficiency', 'find-anti', 'make-anti-ci']) {
  fs.rmSync(path.join(packagedSkillsDir, skill), { recursive: true, force: true });
  // A skill's tests need the Claude plugin's test helpers, which the Codex package does not carry.
  fs.cpSync(path.join(sharedSkillsDir, skill), path.join(packagedSkillsDir, skill), { recursive: true, filter: (src) => path.basename(src) !== 'test' || path.dirname(src) !== path.join(sharedSkillsDir, skill) });
  n++;
}

// The shared runtime goes to the same relative path, so skill scripts and hooks require it the same way in both
// packages; its tests stay behind.
fs.rmSync(packagedRuntimeDir, { recursive: true, force: true });
fs.cpSync(runtimeDir, packagedRuntimeDir, { recursive: true, filter: (src) => src !== path.join(runtimeDir, 'test') });
n++;

console.log(`bundled ${n} files into engine/`);
