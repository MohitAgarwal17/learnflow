#!/usr/bin/env node
// Continuity, learning-style persistence, roadmap-preserving updates, mistakes, and export/import tests.

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const cli = path.join(__dirname, '..', 'scripts', 'learnflow-state.js');

function runCli(args, envDirs) {
  const fullArgs = [cli, ...args, '--root', envDirs.root, '--profile-dir', envDirs.profileDir];
  const out = execFileSync(process.execPath, fullArgs, { encoding: 'utf8' });
  return JSON.parse(out);
}

function makeEnv() {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'learnflow-test-'));
  return {
    base,
    root: path.join(base, 'project', '.learnflow'),
    profileDir: path.join(base, 'home', '.learnflow'),
  };
}

test('default style is concept-first and style changes persist without resetting course progress', () => {
  const env = makeEnv();
  try {
    const initialProfile = runCli(['profile', 'get'], env);
    assert.equal(initialProfile.style, 'concept-first');
    assert.equal(initialProfile.explainBeforeCode, true);
    assert.equal(initialProfile.requireAttemptFirst, true);
    assert.equal(initialProfile.hintsBeforeSolution, true);

    runCli([
      'course', 'init',
      '--slug', 'judge',
      '--topic', 'Spring Boot',
      '--project', 'Async Code Judge',
      '--hours', '1.5',
      '--days-per-week', '5',
    ], env);

    const roadmapFile = path.join(env.base, 'roadmap.json');
    fs.writeFileSync(roadmapFile, JSON.stringify({
      weeks: [{
        week: 1,
        days: [
          { day: 1, title: 'DI', concept: 'IoC', projectTask: 'Wire service' },
          { day: 2, title: 'REST', concept: '@RestController', projectTask: 'POST /submissions' },
          { day: 3, title: 'JPA', concept: 'Entity', projectTask: 'Save status' },
        ],
      }],
    }));
    runCli(['roadmap', 'set', '--file', roadmapFile], env);
    runCli(['day', 'complete', '--week', '1', '--day', '1', '--note', 'Done'], env);

    // Change learning style and add a custom rule.
    const updatedProfile = runCli([
      'profile', 'set',
      '--style', 'socratic',
      '--depth', 'deep',
      '--rule', 'Ask edge cases before showing tests',
    ], env);
    assert.equal(updatedProfile.style, 'socratic');
    assert.equal(updatedProfile.depth, 'deep');
    assert.deepEqual(updatedProfile.customRules, ['Ask edge cases before showing tests']);

    // Style persists across fresh invocations and course progress stays intact.
    const status = runCli(['status'], env);
    assert.equal(status.profile.style, 'socratic');
    assert.equal(status.stats.completedCount, 1);
    assert.equal(status.current.week, 1);
    assert.equal(status.current.day, 2);
  } finally {
    fs.rmSync(env.base, { recursive: true, force: true });
  }
});

test('updating roadmap/deadline preserves completedDays and resumes at next incomplete day', () => {
  const env = makeEnv();
  try {
    runCli(['course', 'init', '--slug', 'judge', '--topic', 'Spring Boot', '--project', 'Code Judge'], env);
    const v1 = path.join(env.base, 'v1.json');
    fs.writeFileSync(v1, JSON.stringify({
      weeks: [{
        week: 1,
        days: [
          { day: 1, title: 'Day 1', concept: 'A', projectTask: 'Task A' },
          { day: 2, title: 'Day 2', concept: 'B', projectTask: 'Task B' },
        ],
      }],
    }));
    runCli(['roadmap', 'set', '--file', v1], env);
    runCli(['day', 'complete', '--week', '1', '--day', '1'], env);

    // Re-slice roadmap with new deadline & week 2 added.
    const v2 = path.join(env.base, 'v2.json');
    fs.writeFileSync(v2, JSON.stringify({
      weeks: [
        {
          week: 1,
          days: [
            { day: 1, title: 'Day 1', concept: 'A', projectTask: 'Task A' },
            { day: 2, title: 'Day 2 (split)', concept: 'B', projectTask: 'Task B1' },
          ],
        },
        {
          week: 2,
          days: [{ day: 1, title: 'Transactions', concept: 'Locking', projectTask: 'Claim job' }],
        },
      ],
    }));
    const updated = runCli(['roadmap', 'set', '--file', v2, '--deadline', '4 weeks'], env);
    assert.equal(updated.next.week, 1);
    assert.equal(updated.next.day, 2);

    const status = runCli(['status'], env);
    assert.equal(status.course.deadline, '4 weeks');
    assert.equal(status.stats.completedCount, 1);
    assert.equal(status.stats.totalDays, 3);
    assert.equal(status.current.week, 1);
    assert.equal(status.current.day, 2);
  } finally {
    fs.rmSync(env.base, { recursive: true, force: true });
  }
});

test('mistakes stay needs_revision until reviewed cleanly, and export/import preserves full state', () => {
  const env1 = makeEnv();
  const env2 = makeEnv();
  try {
    runCli(['course', 'init', '--slug', 'judge', '--topic', 'Spring Boot', '--project', 'Code Judge'], env1);
    const rf = path.join(env1.base, 'r.json');
    fs.writeFileSync(rf, JSON.stringify({
      weeks: [{ week: 1, days: [{ day: 1, title: 'DI', concept: 'IoC', projectTask: 'Wire' }] }],
    }));
    runCli(['roadmap', 'set', '--file', rf], env1);
    runCli(['profile', 'set', '--style', 'interview'], env1);

    const added = runCli([
      'mistake', 'add',
      '--topic', 'DI',
      '--concept', 'Constructor Injection',
      '--mistake', 'Used new() inside @Service',
      '--severity', 'high',
      '--week', '1',
      '--day', '1',
    ], env1);
    assert.equal(added.status, 'needs_revision');

    const r1 = runCli(['mistake', 'review', '--id', added.id, '--outcome', 'pass'], env1);
    assert.equal(r1.reviewCount, 1);
    assert.equal(r1.status, 'needs_revision');

    // Export from env1 and import into a completely separate env2 (simulating another AI/machine).
    const bundlePath = path.join(env1.base, 'bundle.json');
    runCli(['export', '--out', bundlePath], env1);
    runCli(['import', '--file', bundlePath], env2);

    const status2 = runCli(['status'], env2);
    assert.equal(status2.profile.style, 'interview');
    assert.equal(status2.dueMistakes.length, 0); // passed today, so not due again

    const r2 = runCli(['mistake', 'review', '--id', added.id, '--outcome', 'pass', '--resolve'], env2);
    assert.equal(r2.status, 'resolved');
  } finally {
    fs.rmSync(env1.base, { recursive: true, force: true });
    fs.rmSync(env2.base, { recursive: true, force: true });
  }
});

test('corrupted JSON raises a clear error instead of wiping state', () => {
  const env = makeEnv();
  try {
    fs.mkdirSync(env.profileDir, { recursive: true });
    fs.writeFileSync(path.join(env.profileDir, 'profile.json'), '{not valid json', 'utf8');
    assert.throws(
      () => execFileSync(process.execPath, [cli, 'profile', 'get', '--root', env.root, '--profile-dir', env.profileDir], { encoding: 'utf8', stdio: 'pipe' }),
      /Corrupted JSON/,
    );
  } finally {
    fs.rmSync(env.base, { recursive: true, force: true });
  }
});

test('mistake review requires two consecutive passes and fail resets passStreak', () => {
  const env = makeEnv();
  try {
    runCli(['course', 'init', '--slug', 'judge', '--topic', 'Spring Boot', '--project', 'Code Judge'], env);
    const added = runCli([
      'mistake', 'add', '--topic', 'DI', '--concept', 'Beans', '--mistake', 'Used new()',
    ], env);

    const fail1 = runCli(['mistake', 'review', '--id', added.id, '--outcome', 'fail'], env);
    assert.equal(fail1.status, 'needs_revision');
    assert.equal(fail1.passStreak, 0);

    // First pass after a fail must NOT resolve even though reviewCount === 2.
    const pass1 = runCli(['mistake', 'review', '--id', added.id, '--outcome', 'pass'], env);
    assert.equal(pass1.reviewCount, 2);
    assert.equal(pass1.passStreak, 1);
    assert.equal(pass1.status, 'needs_revision');

    // A second pass on the same day does not count.
    assert.equal(runCli(['mistake', 'review', '--id', added.id, '--outcome', 'pass'], env).passStreak, 1);

    const file = path.join(env.root, 'courses', 'judge', 'mistakes.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    data.items[0].lastPassDate = '2000-01-01';
    fs.writeFileSync(file, JSON.stringify(data));
    const pass2 = runCli(['mistake', 'review', '--id', added.id, '--outcome', 'pass'], env);
    assert.equal(pass2.passStreak, 2);
    assert.equal(pass2.status, 'resolved');
  } finally {
    fs.rmSync(env.base, { recursive: true, force: true });
  }
});

test('multiple courses stay isolated, switch cleanly, and reject invalid inputs', () => {
  const env = makeEnv();
  try {
    runCli(['course', 'init', '--slug', 'judge', '--topic', 'Spring Boot', '--project', 'Judge'], env);
    assert.throws(
      () => execFileSync(process.execPath, [cli, 'day', 'complete', '--week', '1', '--day', '1', '--root', env.root, '--profile-dir', env.profileDir], { encoding: 'utf8', stdio: 'pipe' }),
      /has no days yet/,
    );
    assert.throws(
      () => execFileSync(process.execPath, [cli, 'status', '--slug', 'missing', '--root', env.root, '--profile-dir', env.profileDir], { encoding: 'utf8', stdio: 'pipe' }),
      /not found/,
    );
    assert.throws(
      () => execFileSync(process.execPath, [cli, 'course', 'init', '--topic', 'X', '--project', 'Y', '--hours', 'abc', '--root', env.root, '--profile-dir', env.profileDir], { encoding: 'utf8', stdio: 'pipe' }),
      /--hours must be a positive number/,
    );

    // Pipe roadmap via stdin (--file -) and reject duplicate day entries.
    assert.throws(
      () => execFileSync(process.execPath, [cli, 'roadmap', 'set', '--file', '-', '--root', env.root, '--profile-dir', env.profileDir], {
        input: JSON.stringify({ weeks: [{ week: 1, days: [{ day: 1, title: 'A' }, { day: 1, title: 'Dup' }] }] }),
        encoding: 'utf8',
        stdio: 'pipe',
      }),
      /Duplicate roadmap entry/,
    );

    execFileSync(process.execPath, [cli, 'roadmap', 'set', '--file', '-', '--root', env.root, '--profile-dir', env.profileDir], {
      input: JSON.stringify({ weeks: [{ week: 1, days: [{ day: 1, title: 'DI', concept: 'IoC', projectTask: 'Wire' }] }] }),
      encoding: 'utf8',
    });

    runCli(['course', 'init', '--slug', 'kv', '--topic', 'Systems', '--project', 'KV Store'], env);
    const listed = runCli(['course', 'list'], env);
    assert.equal(listed.active, 'kv');
    assert.equal(listed.courses.length, 2);

    runCli(['course', 'switch', '--slug', 'judge'], env);
    assert.equal(runCli(['status'], env).activeCourse, 'judge');

    // --local-profile writes inside project .learnflow even when global profile exists.
    const localProf = runCli(['profile', 'set', '--style', 'code-first', '--local-profile'], env);
    assert.equal(localProf.path, path.join(env.root, 'profile.json'));
    assert.ok(fs.existsSync(path.join(env.root, 'profile.json')));
  } finally {
    fs.rmSync(env.base, { recursive: true, force: true });
  }
});

test('plugin state script works when invoked from a separate student project directory', () => {
  const studentProject = fs.mkdtempSync(path.join(os.tmpdir(), 'student-proj-'));
  const homeDir = path.join(studentProject, 'fake-home');
  try {
    const out = execFileSync(process.execPath, [
      cli, 'course', 'init', '--topic', 'REST APIs', '--project', 'To-Do App', '--profile-dir', homeDir,
    ], { cwd: studentProject, encoding: 'utf8' });
    const parsed = JSON.parse(out);
    assert.equal(parsed.slug, 'rest-apis-to-do-app');
    assert.ok(fs.existsSync(path.join(studentProject, '.learnflow', 'courses', 'rest-apis-to-do-app', 'course.json')));
  } finally {
    fs.rmSync(studentProject, { recursive: true, force: true });
  }
});

function setup() {
  const env = makeEnv();
  const run = (args, opts = {}) => execFileSync(
    process.execPath,
    [cli, ...args, '--profile-dir', env.profileDir],
    { cwd: path.dirname(env.root), encoding: 'utf8', stdio: 'pipe', ...opts },
  );
  fs.mkdirSync(path.join(path.dirname(env.root), 'src'), { recursive: true });
  const roadmap = (...titles) => run(['roadmap', 'set', '--file', '-'], {
    input: JSON.stringify({ weeks: [{ week: 1, days: titles.map((title, i) => ({ day: i + 1, title })) }] }),
  });
  run(['course', 'init', '--slug', 'j', '--topic', 'Java', '--project', 'Judge']);
  roadmap('DI', 'REST');
  run(['day', 'complete', '--week', '1', '--day', '1']);
  const done = () => JSON.parse(run(['status'])).stats.completedCount;
  return { env, run, roadmap, done };
}

test('a new roadmap cannot move or drop completed lessons', () => {
  const { run, roadmap } = setup();
  assert.throws(() => roadmap('REST', 'JPA'), /is completed/);
  roadmap('DI', 'JPA');
  assert.equal(JSON.parse(run(['status'])).current.title, 'JPA');
});

test('a subfolder finds the course', () => {
  const { env, run } = setup();
  const out = run(['status'], { cwd: path.join(path.dirname(env.root), 'src') });
  assert.equal(JSON.parse(out).activeCourse, 'j');
});

test('import keeps newer work unless forced, and rejects bad bundles', () => {
  const { env, run, done } = setup();
  const old = path.join(env.base, 'old.json');
  run(['export', '--out', old]);
  run(['profile', 'set', '--style', 'socratic']);
  run(['day', 'complete', '--week', '1', '--day', '2']);
  assert.throws(() => run(['import', '--file', old]), /already exists/);
  assert.equal(done(), 2);
  run(['import', '--file', old, '--force']);
  assert.equal(done(), 1);
  const bad = JSON.stringify({ course: { slug: 'b', topic: 't', project: 'p' }, progress: {} });
  assert.throws(() => run(['import', '--file', '-'], { input: bad }), /completedDays/);
});

test('--reset starts over and keeps a backup', () => {
  const { env, run, done } = setup();
  run(['course', 'init', '--slug', 'j', '--topic', 'Java', '--project', 'Judge', '--reset']);
  assert.equal(done(), 0);
  assert.equal(fs.readdirSync(path.join(env.root, 'backups')).length, 1);
});

test('bad flag values, look-alike topics and local profiles', () => {
  const { run } = setup();
  assert.throws(() => run(['course', 'init', '--topic', '--project', 'x']), /needs a value/);
  run(['mistake', 'add', '--topic', 'a', '--concept', 'b', '--mistake', 'c']);
  const out = run(['mistake', 'review', '--id', 'm-1', '--outcome', 'pass', '--resolve', 'false']);
  assert.equal(JSON.parse(out).status, 'needs_revision');
  for (const [topic, slug] of [['C++', 'cpp-app'], ['C#', 'c-sharp-app']]) {
    assert.equal(JSON.parse(run(['course', 'init', '--topic', topic, '--project', 'App'])).slug, slug);
  }
  run(['profile', 'set', '--rule', 'mine']);
  assert.deepEqual(JSON.parse(run(['profile', 'set', '--local-profile', '--depth', 'deep'])).customRules, ['mine']);
});

test('files with a byte order mark are accepted', () => {
  const { env, run, done } = setup();
  const file = path.join(env.base, 'bom.json');
  fs.writeFileSync(file, '\uFEFF' + JSON.stringify({ weeks: [{ week: 1, days: [{ day: 1, title: 'DI' }] }] }));
  run(['roadmap', 'set', '--file', file]);
  assert.equal(done(), 1);
});

test('--force keeps details that were not passed', () => {
  const { run } = setup();
  const init = (...extra) => JSON.parse(run(['course', 'init', '--slug', 'j', '--topic', 'Java', '--project', 'Judge', ...extra]));
  init('--force', '--level', 'advanced', '--hours', '3');
  const course = init('--force', '--deadline', '3 weeks');
  assert.deepEqual([course.level, course.hoursPerDay, course.deadline], ['advanced', 3, '3 weeks']);
});

test('slugs keep non-Latin topics apart', () => {
  const { run } = setup();
  const slug = (topic) => JSON.parse(run(['course', 'init', '--topic', topic, '--project', 'App'])).slug;
  assert.notEqual(slug('जावा'), slug('पायथन'));
  assert.equal(slug('Spring + JPA'), 'spring-jpa-app');
});

test('unknown options are rejected', () => {
  const { run } = setup();
  assert.throws(() => run(['status', '--slugg', 'j']), /Unknown option/);
});

test('session notes travel with the bundle, and bad bundles are rejected', () => {
  const { env, run } = setup();
  run(['day', 'complete', '--week', '1', '--day', '2', '--summary', 'my notes']);
  const bundle = JSON.parse(run(['export']));
  const load = (changes) => run(['import', '--file', '-', '--force'], { input: JSON.stringify({ ...bundle, ...changes }) });
  const notes = path.join(env.root, 'courses', 'j', 'sessions', 'week-1-day-2.md');
  fs.rmSync(notes);
  load({});
  assert.match(fs.readFileSync(notes, 'utf8'), /my notes/);
  assert.throws(() => load({ sessions: { '../../x.md': 'x' } }), /session file/);
  assert.throws(() => load({ roadmap: { weeks: 'oops' } }), /weeks/);
});

test('files written by another tool: same-day pass and new ids stay correct', () => {
  const { env, run } = setup();
  const file = path.join(env.root, 'courses', 'j', 'mistakes.json');
  fs.writeFileSync(file, JSON.stringify({ items: [
    { id: 'm-2', topic: 't', concept: 'c', mistake: 'x', status: 'needs_revision', passStreak: 1, lastPassDate: new Date().toISOString() },
  ] }));
  const pass = JSON.parse(run(['mistake', 'review', '--id', 'm-2', '--outcome', 'pass']));
  assert.equal(pass.status, 'needs_revision');
  assert.equal(JSON.parse(run(['mistake', 'add', '--topic', 'a', '--concept', 'b', '--mistake', 'd'])).id, 'm-3');
});

test('status treats a missing review count as zero', () => {
  const { env, run } = setup();
  const file = path.join(env.root, 'courses', 'j', 'mistakes.json');
  fs.writeFileSync(file, JSON.stringify({ items: [
    { id: 'm-3', status: 'needs_revision', reviewCount: 3 },
    { id: 'm-missing', status: 'needs_revision' },
    { id: 'm-1', status: 'needs_revision', reviewCount: 1 },
  ] }));
  const status = JSON.parse(run(['status']));
  assert.deepEqual(status.dueMistakes.map((item) => item.id), ['m-missing', 'm-1', 'm-3']);
});

test('an unwritable profile folder gives a clear way out', () => {
  const { env, run } = setup();
  // A file where the folder should be makes every write fail, on any OS.
  fs.mkdirSync(path.dirname(env.profileDir), { recursive: true });
  fs.rmSync(env.profileDir, { recursive: true, force: true });
  fs.writeFileSync(env.profileDir, '');
  assert.throws(() => run(['profile', 'set', '--style', 'socratic']), /--local-profile/);
  run(['profile', 'set', '--style', 'socratic', '--local-profile']);
});

test('import --force backs up the old course and saves a clean slug', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lf-'));
  const script = path.join(__dirname, '..', 'scripts', 'learnflow-state.js');
  const cli = (args, input) => JSON.parse(require('child_process').execFileSync(
    process.execPath, [script, ...args, '--root', root, '--profile-dir', root], { input, encoding: 'utf8' },
  ));
  const bundle = JSON.stringify({ course: { slug: 'My Course', topic: 'a', project: 'b' } });
  cli(['import', '--file', '-'], bundle);
  const dir = path.join(root, 'courses', 'my-course');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'course.json'))).slug, 'my-course');

  fs.writeFileSync(path.join(dir, 'progress.json'), '{"completedDays":[{"week":1,"day":1}]}');
  const { backup } = cli(['import', '--file', '-', '--force'], bundle);
  assert.equal(JSON.parse(fs.readFileSync(path.join(backup, 'progress.json'))).completedDays.length, 1);

  // Hand-written files without empty lists or counters still work.
  fs.writeFileSync(path.join(dir, 'progress.json'), '{}');
  fs.writeFileSync(path.join(dir, 'mistakes.json'), '{}');
  cli(['roadmap', 'set', '--file', '-'], '{"weeks":[{"week":1,"days":[{"day":1,"title":"A"}]}]}');
  cli(['day', 'complete', '--week', '1', '--day', '1']);
  const { id } = cli(['mistake', 'add', '--topic', 'a', '--concept', 'b', '--mistake', 'c']);
  fs.writeFileSync(path.join(dir, 'mistakes.json'), JSON.stringify({ items: [{ id }] }));
  assert.equal(cli(['mistake', 'review', '--id', id, '--outcome', 'fail']).reviewCount, 1);

  // A new course still backs up the profile it replaces.
  cli(['profile', 'set', '--rule', 'keep me']);
  const other = { course: { slug: 'other', topic: 'a', project: 'b' }, profile: { style: 'socratic' } };
  const saved = cli(['import', '--file', '-', '--force'], JSON.stringify(other)).backup;
  assert.match(fs.readFileSync(path.join(saved, 'profile.json'), 'utf8'), /keep me/);

  // A folder without course.json is still saved work, and null lists are like missing ones.
  fs.rmSync(path.join(dir, 'course.json'));
  assert.throws(() => cli(['import', '--file', '-'], bundle), /already exists/);
  cli(['import', '--file', '-', '--force'], bundle);
  fs.writeFileSync(path.join(dir, 'progress.json'), '{"completedDays":null}');
  cli(['roadmap', 'set', '--file', '-'], '{"weeks":[{"week":1,"days":[{"day":1,"title":"A"}]}]}');
  fs.rmSync(root, { recursive: true, force: true });
});

test('completing a day saved as text updates it instead of adding it twice', () => {
  const env = makeEnv();
  try {
    runCli(['course', 'init', '--slug', 'demo', '--topic', 'A', '--project', 'B'], env);
    const roadmapFile = path.join(env.base, 'roadmap.json');
    fs.writeFileSync(roadmapFile, JSON.stringify({
      weeks: [{ week: 1, days: [{ day: 1, title: 'A' }, { day: 2, title: 'B' }] }],
    }));
    runCli(['roadmap', 'set', '--file', roadmapFile], env);
    const progressFile = path.join(env.root, 'courses', 'demo', 'progress.json');
    fs.writeFileSync(progressFile, '{"completedDays":[{"week":"1","day":"1","note":"keep me"}]}');

    const { next } = runCli(['day', 'complete', '--week', '1', '--day', '1'], env);
    assert.equal(next.day, 2);
    const { completedDays } = JSON.parse(fs.readFileSync(progressFile, 'utf8'));
    assert.equal(completedDays.length, 1);
    assert.equal(completedDays[0].note, 'keep me');
    assert.ok(completedDays[0].completedAt);
  } finally {
    fs.rmSync(env.base, { recursive: true, force: true });
  }
});

for (const [label, invalidRoadmap, expectedError] of [
  ['week', { weeks: [{ week: 1, days: [{ day: 1, title: 'A' }] }, null] }, /Roadmap week entry 2 must be an object/],
  ['day', { weeks: [{ week: 1, days: [{ day: 1, title: 'A' }, null] }] }, /Week 1 day entry 2 must be an object/],
]) {
  test(`null roadmap ${label} reports its location without changing saved state`, () => {
    const env = makeEnv();
    try {
      runCli(['course', 'init', '--slug', 'demo', '--topic', 'A', '--project', 'B'], env);
      const args = [cli, 'roadmap', 'set', '--file', '-', '--root', env.root, '--profile-dir', env.profileDir];
      const initial = { weeks: [{ week: 1, days: [{ day: 1, title: 'A' }, { day: 2, title: 'B' }] }] };
      execFileSync(process.execPath, args, { input: JSON.stringify(initial), encoding: 'utf8' });
      runCli(['day', 'complete', '--week', '1', '--day', '1'], env);
      const course = path.join(env.root, 'courses', 'demo');
      const files = ['course.json', 'roadmap.json', 'progress.json'];
      const before = files.map(file => fs.readFileSync(path.join(course, file)));
      const names = fs.readdirSync(course).sort();

      let error;
      try {
        execFileSync(process.execPath, [...args, '--deadline', 'new deadline'], {
          input: JSON.stringify(invalidRoadmap), encoding: 'utf8', stdio: 'pipe',
        });
      } catch (err) {
        error = err;
      }
      assert.deepEqual(files.map(file => fs.readFileSync(path.join(course, file))), before);
      assert.deepEqual(fs.readdirSync(course).sort(), names);
      assert.ok(error, 'invalid roadmap must fail');
      assert.equal(error.status, 1);
      assert.match(error.stderr, expectedError);
      assert.equal(error.stdout, '');
    } finally {
      fs.rmSync(env.base, { recursive: true, force: true });
    }
  });
}

test('--help and help print usage and exit 0, while unknown options still fail', () => {
  for (const arg of ['--help', 'help']) {
    const out = execFileSync(process.execPath, [cli, arg], { encoding: 'utf8' });
    assert.match(out, /^Usage: learnflow-state\.js /);
  }
  assert.throws(
    () => execFileSync(process.execPath, [cli, '--bogus'], { encoding: 'utf8', stdio: 'pipe' }),
    (err) => err.status === 1 && /Unknown option --bogus/.test(err.stderr),
  );
});
