#!/usr/bin/env node
// Guard parity across skills/, commands/*.toml, .opencode/command/*.md, and rule adapters.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const skillsDir = path.join(root, 'skills');
const skillNames = fs
  .readdirSync(skillsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

test('every skill has valid frontmatter and matching command adapters', () => {
  assert.ok(skillNames.includes('learnflow'), 'expected base learnflow skill');
  assert.equal(skillNames.length, 7);

  for (const name of skillNames) {
    const skillText = fs.readFileSync(path.join(skillsDir, name, 'SKILL.md'), 'utf8');
    assert.match(skillText, /^---\r?\n[\s\S]*?name:\s*.+\r?\ndescription:\s*[\s\S]*?\r?\n---/, `bad frontmatter in skills/${name}/SKILL.md`);
    assert.ok(fs.existsSync(path.join(root, 'commands', `${name}.toml`)), `missing commands/${name}.toml`);
    assert.ok(fs.existsSync(path.join(root, '.opencode', 'command', `${name}.md`)), `missing .opencode/command/${name}.md`);
  }
});

test('all rule adapters stay aligned with AGENTS.md', () => {
  const canonical = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8').trim();
  const plainCopies = [
    'rules/AGENTS.md',
    '.agents/rules/learnflow.md',
    '.clinerules/learnflow.md',
    '.windsurf/rules/learnflow.md',
    '.qoder/rules/learnflow.md',
    '.github/copilot-instructions.md',
  ];

  for (const rel of plainCopies) {
    const body = fs.readFileSync(path.join(root, rel), 'utf8').trim();
    assert.equal(body, canonical, `${rel} drifted from AGENTS.md`);
  }

  const cursorBody = fs
    .readFileSync(path.join(root, '.cursor/rules/learnflow.mdc'), 'utf8')
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
    .trim();
  assert.equal(cursorBody, canonical, '.cursor/rules/learnflow.mdc drifted from AGENTS.md');
});

test('nothing points at a path relative to the learner project', () => {
  for (const name of skillNames) {
    for (const rel of [`commands/${name}.toml`, `.opencode/command/${name}.md`]) {
      const text = fs.readFileSync(path.join(root, rel), 'utf8');
      assert.ok(text.includes(`Use the ${name} skill`), rel);
      assert.doesNotMatch(text, /scripts\/|skills\//, rel);
    }
  }
});

test('the script path written in the skills really exists', () => {
  let found = 0;
  for (const name of skillNames) {
    const dir = path.join(skillsDir, name);
    const text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
    for (const [rel] of text.matchAll(/(\.\.\/)+scripts\/[\w-]+\.js/g)) {
      assert.ok(fs.existsSync(path.resolve(dir, rel)), `${name}: ${rel}`);
      found++;
    }
  }
  assert.equal(found, 6);
});

test('every option the skills tell the AI to use is accepted by the script', () => {
  const script = fs.readFileSync(path.join(root, 'scripts/learnflow-state.js'), 'utf8');
  for (const name of skillNames) {
    const text = fs.readFileSync(path.join(skillsDir, name, 'SKILL.md'), 'utf8');
    for (const [, flag] of text.matchAll(/(?<![\w-])--([a-z][a-z-]*)/g)) {
      assert.ok(script.includes(`'${flag}'`), `${name}: --${flag}`);
    }
  }
});
