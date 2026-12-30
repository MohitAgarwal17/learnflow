#!/usr/bin/env node
// Verify all platform manifests, advertised files, and the worked example JSONs.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

test('all JSON manifests and example files parse cleanly', () => {
  const jsonFiles = [
    'package.json',
    'plugin.json',
    'gemini-extension.json',
    'skills/plugin.json',
    '.claude-plugin/plugin.json',
    '.claude-plugin/marketplace.json',
    '.codex-plugin/plugin.json',
    '.agents/plugins/marketplace.json',
    '.kimi-plugin/plugin.json',
    '.qoder-plugin/plugin.json',
    '.devin-plugin/plugin.json',
    'examples/spring-boot-code-judge/profile.json',
    'examples/spring-boot-code-judge/course.json',
    'examples/spring-boot-code-judge/roadmap.json',
    'examples/spring-boot-code-judge/progress.json',
    'examples/spring-boot-code-judge/mistakes.json',
  ];

  for (const rel of jsonFiles) {
    const full = path.join(root, rel);
    assert.ok(fs.existsSync(full), `missing ${rel}`);
    JSON.parse(fs.readFileSync(full, 'utf8'));
  }
});

test('package.json files entries exist on disk', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  for (const entry of pkg.files) {
    assert.ok(fs.existsSync(path.join(root, entry)), `package.json files entry missing: ${entry}`);
  }
});
