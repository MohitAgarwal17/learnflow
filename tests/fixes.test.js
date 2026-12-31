#!/usr/bin/env node
// One check per script fix from the full audit.

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFile, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { promisify } = require('util');

const script = path.join(__dirname, '..', 'scripts', 'learnflow-state.js');

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-fix-'));
  const argv = (args) => [script, ...args, '--root', dir, '--profile-dir', path.join(dir, 'home')];
  const cli = (args, input) => JSON.parse(execFileSync(process.execPath, argv(args), {
    encoding: 'utf8', input: input && JSON.stringify(input),
  }));
  const course = (name) => path.join(dir, 'courses', 'demo', name);
  const init = () => {
    cli(['course', 'init', '--slug', 'demo', '--topic', 'a', '--project', 'b']);
    cli(['roadmap', 'set', '--file', '-'], { weeks: [{ week: 1, days: [{ day: 1, title: 'A' }, { day: 2, title: 'B' }] }] });
  };
  return { dir, argv, cli, course, init };
}

const mistake = { topic: 't', concept: '--i vs i--', mistake: 'used `echo x` and $HOME', severity: 'high' };

test('notes arrive as typed through JSON input', () => {
  const { cli, init } = setup();
  init();
  assert.equal(cli(['mistake', 'add', '--file', '-'], mistake).mistake, mistake.mistake);
  cli(['day', 'complete', '--file', '-'], { week: 1, day: 1, summary: 'ran `ls` with $PATH' });
  const status = cli(['status']);
  assert.match(status.recentSessions[0], /ran `ls` with \$PATH/);
  assert.equal(status.lastCompleted.title, 'A');
  assert.throws(() => cli(['mistake', 'add', '--file', '-'], { ...mistake, root: '/tmp' }), /Unknown field/);
});

test('saves made at the same time are all kept', async () => {
  const { argv, cli, init } = setup();
  init();
  await Promise.all(Array.from({ length: 20 }, (_, i) => promisify(execFile)(
    process.execPath, argv(['mistake', 'add', '--topic', 't', '--concept', `c${i}`, '--mistake', 'm']),
  )));
  assert.equal(cli(['status']).dueMistakes.length, 20);
});

test('duplicates merge, and a mastered topic returns once', () => {
  const { cli, init, course } = setup();
  init();
  const { id } = cli(['mistake', 'add', '--file', '-'], mistake);
  assert.equal(cli(['mistake', 'add', '--file', '-'], mistake).id, id);

  const review = (...extra) => cli(['mistake', 'review', '--id', id, '--outcome', 'pass', ...extra]);
  assert.ok(review('--resolve').recheckOn);
  assert.equal(cli(['status']).dueMistakes.length, 0);

  const file = course('mistakes.json');
  const data = JSON.parse(fs.readFileSync(file));
  data.items[0].recheckOn = '2000-01-01';
  fs.writeFileSync(file, JSON.stringify(data));
  assert.equal(cli(['status']).dueMistakes.length, 1);
  const done = review();
  assert.equal(done.status, 'resolved');
  assert.equal(done.recheckOn, undefined);
});

test('profiles from a project or bundle are checked', () => {
  const { dir, cli, init } = setup();
  init();
  fs.writeFileSync(path.join(dir, 'profile.json'), '{"customRules":"hi","depth":"huge","extra":1}');
  const status = cli(['status']);
  assert.equal(status.profileSource, 'project');
  assert.deepEqual(status.profile.customRules, []);
  assert.equal(status.profile.depth, 'balanced');
  assert.equal(status.profile.extra, undefined);
  const bundle = { course: { slug: 'x', topic: 'a', project: 'b' }, profile: { customRules: 'hi' } };
  assert.throws(() => cli(['import', '--file', '-'], bundle), /wrong type/);
});

test('import replaces old notes, long names fit, and custom order works', () => {
  const { cli, init, course } = setup();
  init();
  cli(['day', 'complete', '--week', '1', '--day', '1', '--summary', 'old']);
  const bundle = { course: { slug: 'demo', topic: 'a', project: 'b' }, sessions: {} };
  const { backup } = cli(['import', '--file', '-', '--force'], bundle);
  assert.ok(!fs.existsSync(course('sessions')));
  assert.ok(fs.existsSync(path.join(backup, 'sessions', 'week-1-day-1.md')));

  const long = (end) => cli(['course', 'init', '--topic', 'प्रोग्राम '.repeat(30), '--project', end]).slug;
  assert.notEqual(long('one'), long('two'));
  assert.ok(Buffer.byteLength(long('three')) <= 200);

  const custom = cli(['profile', 'set', '--sequence', 'why,what,student-implementation']);
  assert.deepEqual([custom.style, custom.sequence[0]], ['custom', 'why']);
  assert.throws(() => cli(['profile', 'set', '--sequence', 'nonsense']), /--sequence/);
});
