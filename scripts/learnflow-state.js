#!/usr/bin/env node
// Local-first state manager for LearnFlow: stores learning profile separately
// from course roadmap/progress/mistakes so style or schedule edits never wipe history.

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const STYLE_PRESETS = {
  'concept-first': {
    style: 'concept-first',
    sequence: [
      'what', 'why', 'how', 'parallel-example', 'project-connection',
      'student-implementation', 'code-review', 'knowledge-check', 'memory-update',
    ],
    explainBeforeCode: true,
    requireAttemptFirst: true,
    hintsBeforeSolution: true,
    depth: 'balanced',
  },
  'examples-first': {
    style: 'examples-first',
    sequence: [
      'parallel-example', 'what', 'why', 'how', 'project-connection',
      'student-implementation', 'code-review', 'knowledge-check', 'memory-update',
    ],
    explainBeforeCode: false,
    requireAttemptFirst: true,
    hintsBeforeSolution: true,
    depth: 'balanced',
  },
  'code-first': {
    style: 'code-first',
    sequence: [
      'project-connection', 'student-implementation', 'code-review',
      'what', 'why', 'how', 'knowledge-check', 'memory-update',
    ],
    explainBeforeCode: false,
    requireAttemptFirst: true,
    hintsBeforeSolution: true,
    depth: 'concise',
  },
  socratic: {
    style: 'socratic',
    sequence: [
      'what', 'knowledge-check', 'why', 'how', 'parallel-example',
      'project-connection', 'student-implementation', 'code-review', 'memory-update',
    ],
    explainBeforeCode: true,
    requireAttemptFirst: true,
    hintsBeforeSolution: true,
    depth: 'balanced',
  },
  interview: {
    style: 'interview',
    sequence: [
      'what', 'why', 'how', 'project-connection', 'student-implementation',
      'code-review', 'knowledge-check', 'memory-update',
    ],
    explainBeforeCode: true,
    requireAttemptFirst: true,
    hintsBeforeSolution: true,
    depth: 'deep',
  },
  'deep-dive': {
    style: 'deep-dive',
    sequence: [
      'what', 'why', 'how', 'parallel-example', 'project-connection',
      'student-implementation', 'code-review', 'knowledge-check', 'memory-update',
    ],
    explainBeforeCode: true,
    requireAttemptFirst: true,
    hintsBeforeSolution: true,
    depth: 'deep',
  },
};

function defaultProfile() {
  return {
    version: 1,
    ...STYLE_PRESETS['concept-first'],
    customRules: [],
    updatedAt: null,
  };
}

function fail(msg) {
  throw new Error(msg);
}

const DEPTHS = ['concise', 'balanced', 'deep'];
const STEPS = STYLE_PRESETS['concept-first'].sequence;
const isSteps = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => STEPS.includes(x));
const isBool = (v) => typeof v === 'boolean';

// A profile may come from a downloaded project or bundle: keep only known fields of the right type.
const PROFILE_FIELDS = {
  version: Number.isInteger,
  style: (v) => v === 'custom' || Object.hasOwn(STYLE_PRESETS, v),
  sequence: isSteps,
  explainBeforeCode: isBool,
  requireAttemptFirst: isBool,
  hintsBeforeSolution: isBool,
  depth: (v) => DEPTHS.includes(v),
  customRules: (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  updatedAt: (v) => v === null || typeof v === 'string',
};

function cleanProfile(raw) {
  return Object.fromEntries(Object.entries(PROFILE_FIELDS).filter(([k, ok]) => ok(raw?.[k])).map(([k]) => [k, raw[k]]));
}

// Local calendar date as YYYY-MM-DD.
function dateIn(days = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
}

function passedToday(item) {
  const last = item.lastPassDate?.includes('T') ? new Date(item.lastPassDate).toLocaleDateString('en-CA') : item.lastPassDate;
  return last === dateIn();
}

function slugify(text) {
  const slug = String(text || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\+\+/g, 'pp')
    .replace(/([a-z])#/g, '$1-sharp')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) fail('Invalid or empty course slug');
  // File systems limit a name to 255 bytes; the hash keeps two long names apart.
  if (Buffer.byteLength(slug) <= 200) return slug;
  const chars = Array.from(slug);
  while (Buffer.byteLength(chars.join('')) > 190) chars.pop();
  return `${chars.join('').replace(/-+$/, '')}-${crypto.createHash('sha1').update(slug).digest('hex').slice(0, 8)}`;
}

// Windows tools often prefix files with a byte order mark, which JSON.parse rejects.
const parseJson = (raw) => JSON.parse(raw.replace(/^\uFEFF/, ''));

function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, 'utf8');
  try {
    return parseJson(raw);
  } catch (err) {
    fail(`Corrupted JSON in ${filePath}: ${err.message}`);
  }
}

// Files written by hand or by another AI tool may leave out empty lists and counters.
function readProgress(file, slug) {
  const data = { version: 1, slug, ...readJson(file) };
  data.completedDays ||= [];
  return data;
}

function readMistakes(file, slug) {
  const data = { version: 1, slug, ...readJson(file) };
  data.items ||= [];
  return data;
}

function readJsonInput(fileFlag) {
  if (fileFlag === '-') {
    const raw = fs.readFileSync(0, 'utf8');
    try {
      return parseJson(raw);
    } catch (err) {
      fail(`Invalid JSON on stdin: ${err.message}`);
    }
  }
  const resolved = path.resolve(fileFlag);
  const data = readJson(resolved);
  if (!data) fail(`File not found: ${fileFlag}`);
  return data;
}

function writeJsonAtomic(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

function parseBool(val, flagName) {
  if (val === 'true' || val === true) return true;
  if (val === 'false' || val === false) return false;
  fail(`${flagName} must be true or false`);
}

function parsePositiveInt(val, flagName) {
  const n = Number(val);
  if (!Number.isInteger(n) || n < 1) fail(`${flagName} must be a positive integer`);
  return n;
}

function parsePositiveNum(val, flagName) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) fail(`${flagName} must be a positive number`);
  return n;
}

const USAGE =
  'Usage: learnflow-state.js <profile get|profile set|course init|course list|course switch|roadmap set|day complete|mistake add|mistake review|status|export|import> [--flags]';

const BOOL_FLAGS = ['help', 'force', 'reset', 'local-profile', 'clear-rules', 'resolve', 'explain-before-code', 'attempt-first', 'hints'];

const VALUE_FLAGS = [
  'root', 'profile-dir', 'style', 'depth', 'rule', 'topic', 'project', 'slug', 'level', 'hours', 'days-per-week',
  'deadline', 'file', 'sequence', 'week', 'day', 'note', 'summary', 'concept', 'mistake', 'severity', 'id', 'outcome', 'out',
];

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      positionals.push(arg);
      continue;
    }
    const key = arg.slice(2);
    if (!BOOL_FLAGS.includes(key) && !VALUE_FLAGS.includes(key)) fail(`Unknown option ${arg}`);
    const next = argv[i + 1];
    const hasValue = next !== undefined && !next.startsWith('--');
    if (hasValue) i++;
    if (BOOL_FLAGS.includes(key)) flags[key] = hasValue ? parseBool(next, arg) : true;
    else if (!hasValue) fail(`${arg} needs a value`);
    else if (key === 'rule') (flags.rule = flags.rule || []).push(next);
    else flags[key] = next;
  }
  return { positionals, flags };
}

// Nearest folder with a course, so running from src/ finds it. Never climbs into the home folder.
function findRoot(start) {
  for (let dir = start; ; dir = path.dirname(dir)) {
    const root = path.join(dir, '.learnflow');
    if (dir !== start && dir === os.homedir()) break;
    if (fs.existsSync(path.join(root, 'courses'))) return root;
    if (dir === path.dirname(dir)) break;
  }
  return path.join(start, '.learnflow');
}

function resolvePaths(flags) {
  const root = path.resolve(flags.root || process.env.LEARNFLOW_DIR || findRoot(process.cwd()));
  const profileDir = path.resolve(
    flags['profile-dir'] || process.env.LEARNFLOW_HOME || path.join(os.homedir(), '.learnflow'),
  );
  return {
    root,
    globalProfile: path.join(profileDir, 'profile.json'),
    localProfile: path.join(root, 'profile.json'),
    activePath: path.join(root, 'active.json'),
    courseDir: (slug) => path.join(root, 'courses', slugify(slug)),
  };
}

function resolveSlug(paths, explicitSlug) {
  if (explicitSlug) return slugify(explicitSlug);
  const active = readJson(paths.activePath);
  if (active && active.slug) return slugify(active.slug);
  fail('No active course found. Pass --slug or run: course init');
}

function flattenDays(roadmap) {
  if (!roadmap || !Array.isArray(roadmap.weeks)) return [];
  const out = [];
  for (const w of roadmap.weeks) {
    const weekNum = Number(w.week);
    if (!Array.isArray(w.days)) continue;
    for (const d of w.days) {
      out.push({
        week: weekNum,
        day: Number(d.day),
        key: `W${weekNum}D${Number(d.day)}`,
        title: d.title || '',
        concept: d.concept || '',
        projectTask: d.projectTask || '',
      });
    }
  }
  return out;
}

function computeNextDay(roadmap, progress) {
  const done = new Set((progress.completedDays || []).map((x) => `W${x.week}D${x.day}`));
  const all = flattenDays(roadmap);
  for (const item of all) {
    if (!done.has(item.key)) return item;
  }
  return null;
}

function loadProfile(paths) {
  const target = fs.existsSync(paths.localProfile) ? paths.localProfile : paths.globalProfile;
  return { ...defaultProfile(), ...cleanProfile(readJson(target)), _path: target };
}

function setProfile(paths, flags) {
  const current = loadProfile(paths);
  const target = flags['local-profile'] ? paths.localProfile : current._path;
  const next = { ...current };
  delete next._path;

  if (flags.style) {
    const preset = STYLE_PRESETS[flags.style];
    if (preset) {
      Object.assign(next, preset);
    } else if (flags.style === 'custom') {
      next.style = 'custom';
    } else {
      fail(`Unknown style "${flags.style}". Valid: ${Object.keys(STYLE_PRESETS).join(', ')}, custom`);
    }
  }
  if (flags.sequence) {
    const steps = flags.sequence.split(',').map((x) => x.trim());
    if (!isSteps(steps)) fail(`--sequence must be a comma-separated list of: ${STEPS.join(', ')}`);
    next.sequence = steps;
    next.style = 'custom';
  }
  if (flags.depth) {
    if (!DEPTHS.includes(flags.depth)) {
      fail('--depth must be concise, balanced, or deep');
    }
    next.depth = flags.depth;
  }
  if (flags['explain-before-code'] !== undefined) {
    next.explainBeforeCode = parseBool(flags['explain-before-code'], '--explain-before-code');
  }
  if (flags['attempt-first'] !== undefined) {
    next.requireAttemptFirst = parseBool(flags['attempt-first'], '--attempt-first');
  }
  if (flags.hints !== undefined) {
    next.hintsBeforeSolution = parseBool(flags.hints, '--hints');
  }
  if (flags['clear-rules']) next.customRules = [];
  if (Array.isArray(flags.rule)) {
    next.customRules = [...(next.customRules || []), ...flags.rule];
  }
  next.updatedAt = new Date().toISOString();
  try {
    writeJsonAtomic(target, next);
  } catch (err) {
    if (target !== paths.globalProfile) throw err;
    fail(`Cannot write ${target} (${err.code}). Approve the write, or add --local-profile to save it in this project.`);
  }
  return { ...next, path: target };
}

function initCourse(paths, flags) {
  const topic = flags.topic || fail('--topic is required');
  const project = flags.project || fail('--project is required');
  const slug = slugify(flags.slug || `${topic}-${project}`);
  const dir = paths.courseDir(slug);
  const courseFile = path.join(dir, 'course.json');
  if (fs.existsSync(courseFile) && !flags.force && !flags.reset) {
    fail(`Course "${slug}" already exists at ${dir}. Pass --force to update its details, or --reset to start over.`);
  }

  const now = new Date().toISOString();
  const old = (!flags.reset && readJson(courseFile)) || {};
  const course = {
    version: 1,
    slug,
    topic,
    project,
    level: flags.level || old.level || 'beginner',
    hoursPerDay: flags.hours !== undefined ? parsePositiveNum(flags.hours, '--hours') : old.hoursPerDay || 1.5,
    daysPerWeek: flags['days-per-week'] !== undefined ? parsePositiveInt(flags['days-per-week'], '--days-per-week') : old.daysPerWeek || 5,
    deadline: flags.deadline ?? old.deadline ?? '',
    createdAt: old.createdAt || now,
    updatedAt: now,
  };

  if (flags.reset && fs.existsSync(dir)) {
    const backup = path.join(paths.root, 'backups', `${slug}-${Date.now()}`);
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.renameSync(dir, backup);
  }
  writeJsonAtomic(courseFile, course);
  if (!fs.existsSync(path.join(dir, 'roadmap.json'))) {
    writeJsonAtomic(path.join(dir, 'roadmap.json'), { version: 1, slug, weeks: [], updatedAt: now });
  }
  if (!fs.existsSync(path.join(dir, 'progress.json'))) {
    writeJsonAtomic(path.join(dir, 'progress.json'), {
      version: 1,
      slug,
      currentWeek: 1,
      currentDay: 1,
      completedDays: [],
      updatedAt: now,
    });
  }
  if (!fs.existsSync(path.join(dir, 'mistakes.json'))) {
    writeJsonAtomic(path.join(dir, 'mistakes.json'), { version: 1, slug, items: [], updatedAt: now });
  }
  writeJsonAtomic(paths.activePath, { slug, updatedAt: now });
  return course;
}

function listCourses(paths) {
  const coursesDir = path.join(paths.root, 'courses');
  if (!fs.existsSync(coursesDir)) return { active: null, courses: [] };
  const active = readJson(paths.activePath);
  const activeSlug = active ? active.slug : null;
  const courses = fs
    .readdirSync(coursesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => readJson(path.join(coursesDir, d.name, 'course.json')))
    .filter(Boolean)
    .map((c) => ({ slug: c.slug, topic: c.topic, project: c.project, active: c.slug === activeSlug }));
  return { active: activeSlug, courses };
}

function switchCourse(paths, flags) {
  const slug = slugify(flags.slug || fail('--slug is required'));
  const courseFile = path.join(paths.courseDir(slug), 'course.json');
  if (!fs.existsSync(courseFile)) fail(`Course "${slug}" not found`);
  writeJsonAtomic(paths.activePath, { slug, updatedAt: new Date().toISOString() });
  return { active: slug };
}

function validateRoadmapPayload(payload) {
  if (!payload || !Array.isArray(payload.weeks) || payload.weeks.length === 0) {
    fail('Roadmap JSON must include a non-empty "weeks" array');
  }
  const seen = new Set();
  for (const [weekIndex, w] of payload.weeks.entries()) {
    if (!w || typeof w !== 'object' || Array.isArray(w)) {
      fail(`Roadmap week entry ${weekIndex + 1} must be an object`);
    }
    const weekNum = parsePositiveInt(w.week, 'week.week');
    if (!Array.isArray(w.days) || w.days.length === 0) {
      fail(`Week ${weekNum} must have a non-empty "days" array`);
    }
    for (const [dayIndex, d] of w.days.entries()) {
      if (!d || typeof d !== 'object' || Array.isArray(d)) {
        fail(`Week ${weekNum} day entry ${dayIndex + 1} must be an object`);
      }
      const dayNum = parsePositiveInt(d.day, `week ${weekNum} day.day`);
      const key = `W${weekNum}D${dayNum}`;
      if (seen.has(key)) fail(`Duplicate roadmap entry: Week ${weekNum} Day ${dayNum}`);
      seen.add(key);
      if (!d.title) fail(`Week ${weekNum} Day ${dayNum} is missing "title"`);
    }
  }
}

function setRoadmap(paths, flags) {
  const slug = resolveSlug(paths, flags.slug);
  const dir = paths.courseDir(slug);
  const courseFile = path.join(dir, 'course.json');
  if (!fs.existsSync(courseFile)) fail(`Course "${slug}" not found. Run: course init`);
  const inputFlag = flags.file || fail('--file <roadmap.json|-> is required');
  const payload = readJsonInput(inputFlag);
  validateRoadmapPayload(payload);

  // Progress is keyed by week/day, so a completed slot must keep its lesson.
  const progressPath = path.join(dir, 'progress.json');
  const progress = readProgress(progressPath, slug);
  const titles = (r) => new Map(flattenDays(r).map((d) => [d.key, d.title]));
  const before = titles(readJson(path.join(dir, 'roadmap.json')));
  const after = titles(payload);
  for (const x of progress.completedDays) {
    const key = `W${x.week}D${x.day}`;
    if (!after.has(key) || (before.has(key) && after.get(key) !== before.get(key))) {
      fail(`Week ${x.week} Day ${x.day} is completed. Keep it, with the same title, in the new roadmap.`);
    }
  }

  const now = new Date().toISOString();
  const roadmap = { version: 1, slug, weeks: payload.weeks, updatedAt: now };
  writeJsonAtomic(path.join(dir, 'roadmap.json'), roadmap);

  // Roadmap edits never erase completedDays; only advance current pointer to next incomplete day.
  const next = computeNextDay(roadmap, progress);
  progress.currentWeek = next ? next.week : null;
  progress.currentDay = next ? next.day : null;
  progress.updatedAt = now;
  writeJsonAtomic(progressPath, progress);

  if (flags.deadline) {
    const course = readJson(courseFile);
    if (course) {
      course.deadline = flags.deadline;
      course.updatedAt = now;
      writeJsonAtomic(courseFile, course);
    }
  }
  return { slug, weeks: roadmap.weeks.length, totalDays: flattenDays(roadmap).length, next };
}

function completeDay(paths, flags) {
  const slug = resolveSlug(paths, flags.slug);
  const dir = paths.courseDir(slug);
  const week = parsePositiveInt(flags.week, '--week');
  const day = parsePositiveInt(flags.day, '--day');

  const roadmap = readJson(path.join(dir, 'roadmap.json'));
  const all = flattenDays(roadmap);
  if (all.length === 0) fail(`Roadmap for "${slug}" has no days yet. Run: roadmap set`);
  if (!all.some((x) => x.week === week && x.day === day)) {
    fail(`Week ${week} Day ${day} does not exist in roadmap for "${slug}"`);
  }

  const progressPath = path.join(dir, 'progress.json');
  const progress = readProgress(progressPath, slug);
  const now = new Date().toISOString();
  // Hand-written progress may store the numbers as text.
  const existing = progress.completedDays.find((x) => Number(x.week) === week && Number(x.day) === day);
  if (existing) {
    existing.completedAt = now;
    if (flags.note !== undefined) existing.note = flags.note;
  } else {
    progress.completedDays.push({ week, day, note: flags.note || '', completedAt: now });
  }

  const next = computeNextDay(roadmap, progress);
  progress.currentWeek = next ? next.week : null;
  progress.currentDay = next ? next.day : null;
  progress.updatedAt = now;
  writeJsonAtomic(progressPath, progress);

  if (flags.summary) {
    const sessionPath = path.join(dir, 'sessions', `week-${week}-day-${day}.md`);
    fs.mkdirSync(path.dirname(sessionPath), { recursive: true });
    fs.writeFileSync(sessionPath, `# Week ${week}, Day ${day}\n\n${flags.summary}\n`, 'utf8');
  }
  return { slug, completed: { week, day }, next };
}

function addMistake(paths, flags) {
  const slug = resolveSlug(paths, flags.slug);
  const dir = paths.courseDir(slug);
  if (!fs.existsSync(path.join(dir, 'course.json'))) fail(`Course "${slug}" not found`);
  const topic = flags.topic || fail('--topic is required');
  const concept = flags.concept || fail('--concept is required');
  const mistake = flags.mistake || fail('--mistake is required');
  const severity = flags.severity || 'medium';
  if (!['low', 'medium', 'high'].includes(severity)) fail('--severity must be low, medium, or high');

  const mistakesPath = path.join(dir, 'mistakes.json');
  const data = readMistakes(mistakesPath, slug);
  const now = new Date().toISOString();
  const same = (x) => String(x).trim().toLowerCase();
  let item = data.items.find((m) => same(m.concept) === same(concept) && same(m.mistake) === same(mistake));
  if (item) {
    // Made again: put it back in revision instead of listing it twice.
    Object.assign(item, { severity, status: 'needs_revision', passStreak: 0, lastPassDate: null });
    delete item.recheckOn;
  } else {
    item = {
      id: `m-${Math.max(0, ...data.items.map((m) => Number(String(m.id).match(/\d+$/)?.[0]) || 0)) + 1}`,
      topic,
      concept,
      mistake,
      severity,
      status: 'needs_revision',
      reviewCount: 0,
      passStreak: 0,
      week: flags.week ? parsePositiveInt(flags.week, '--week') : null,
      day: flags.day ? parsePositiveInt(flags.day, '--day') : null,
      createdAt: now,
      lastReviewedAt: null,
    };
    data.items.push(item);
  }
  data.updatedAt = now;
  writeJsonAtomic(mistakesPath, data);
  return item;
}

function reviewMistake(paths, flags) {
  const slug = resolveSlug(paths, flags.slug);
  const dir = paths.courseDir(slug);
  const id = flags.id || fail('--id is required');
  const outcome = flags.outcome || fail('--outcome <pass|fail> is required');
  if (!['pass', 'fail'].includes(outcome)) fail('--outcome must be pass or fail');

  const mistakesPath = path.join(dir, 'mistakes.json');
  const data = readMistakes(mistakesPath, slug);
  const item = data.items.find((x) => x.id === id);
  if (!item) fail(`Mistake "${id}" not found`);

  const now = new Date().toISOString();
  item.reviewCount = (item.reviewCount || 0) + 1;
  item.lastReviewedAt = now;
  if (outcome === 'pass') {
    const wasResolved = item.status === 'resolved';
    // Only one pass per calendar day counts, so revision is really spaced.
    if (!passedToday(item)) item.passStreak = (item.passStreak || 0) + 1;
    item.lastPassDate = dateIn();
    item.status = wasResolved || flags.resolve || item.passStreak >= 2 ? 'resolved' : 'needs_revision';
    // A newly mastered topic gets one more check in two weeks.
    if (item.status === 'resolved' && !wasResolved) item.recheckOn = dateIn(14);
    else if (item.recheckOn <= dateIn()) delete item.recheckOn;
  } else {
    item.passStreak = 0;
    item.lastPassDate = null;
    item.status = 'needs_revision';
    delete item.recheckOn;
  }
  data.updatedAt = now;
  writeJsonAtomic(mistakesPath, data);
  return item;
}

function getStatus(paths, flags) {
  const profile = loadProfile(paths);
  const profileSource = profile._path === paths.localProfile ? 'project' : 'user';
  delete profile._path;
  if (!flags.slug && !fs.existsSync(paths.activePath)) {
    return { activeCourse: null, profile, profileSource };
  }
  const slug = resolveSlug(paths, flags.slug);
  const dir = paths.courseDir(slug);
  const course = readJson(path.join(dir, 'course.json'));
  if (!course) fail(`Course "${slug}" not found`);
  const roadmap = readJson(path.join(dir, 'roadmap.json'));
  const progress = readJson(path.join(dir, 'progress.json')) || { completedDays: [] };
  const mistakes = readJson(path.join(dir, 'mistakes.json')) || { items: [] };

  const allDays = flattenDays(roadmap);
  const doneSet = new Set((progress.completedDays || []).map((x) => `W${x.week}D${x.day}`));
  const completedCount = allDays.filter((d) => doneSet.has(d.key)).length;
  const next = computeNextDay(roadmap, progress);
  const dueMistakes = (mistakes.items || [])
    .filter((m) => (m.status === 'needs_revision' && !passedToday(m)) || (m.status === 'resolved' && m.recheckOn <= dateIn()))
    .sort((a, b) => (a.reviewCount || 0) - (b.reviewCount || 0));

  const finished = [...progress.completedDays || []].sort((a, b) => String(a.completedAt).localeCompare(String(b.completedAt)));
  const last = finished.at(-1);
  const sessions = readSessions(dir);
  const recentSessions = finished
    .map((x) => sessions[`week-${x.week}-day-${x.day}.md`])
    .filter(Boolean)
    .slice(-3);

  return {
    activeCourse: slug,
    profile,
    profileSource,
    lastCompleted: (last && allDays.find((d) => d.week === last.week && d.day === last.day)) || null,
    recentSessions,
    course,
    stats: {
      completedCount,
      totalDays: allDays.length,
      percent: allDays.length ? Math.round((completedCount / allDays.length) * 100) : 0,
    },
    current: allDays.length === 0 ? null : next || { completed: true },
    dueMistakes,
  };
}

// Only these names are read or written, so a bundle cannot write outside sessions/.
const SESSION_FILE = /^week-\d+-day-\d+\.md$/;

function readSessions(dir) {
  const folder = path.join(dir, 'sessions');
  if (!fs.existsSync(folder)) return {};
  const names = fs.readdirSync(folder).filter((n) => SESSION_FILE.test(n));
  return Object.fromEntries(names.map((n) => [n, fs.readFileSync(path.join(folder, n), 'utf8')]));
}

function exportBundle(paths, flags) {
  const slug = resolveSlug(paths, flags.slug);
  const dir = paths.courseDir(slug);
  const course = readJson(path.join(dir, 'course.json'));
  if (!course) fail(`Course "${slug}" not found`);
  const profile = loadProfile(paths);
  delete profile._path;
  const bundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
    course,
    roadmap: readJson(path.join(dir, 'roadmap.json')),
    progress: readJson(path.join(dir, 'progress.json')),
    mistakes: readJson(path.join(dir, 'mistakes.json')),
    sessions: readSessions(dir),
  };
  if (flags.out) writeJsonAtomic(path.resolve(flags.out), bundle);
  return bundle;
}

function importBundle(paths, flags) {
  const file = flags.file || fail('--file <bundle.json|-> is required');
  const bundle = readJsonInput(file);
  if (!bundle || !bundle.course || !bundle.course.slug || !bundle.course.topic || !bundle.course.project) {
    fail('Invalid LearnFlow export bundle: course.slug, topic, and project are required');
  }
  const weeks = bundle.roadmap?.weeks;
  if (bundle.roadmap && !(Array.isArray(weeks) && weeks.length === 0)) {
    validateRoadmapPayload(bundle.roadmap);
  }
  const slug = slugify(bundle.course.slug);
  const dir = paths.courseDir(slug);
  const progress = bundle.progress || { version: 1, slug, completedDays: [] };
  const mistakes = bundle.mistakes || { version: 1, slug, items: [] };
  const isDay = (x) => x && Number.isInteger(x.week) && Number.isInteger(x.day);
  if (!Array.isArray(progress.completedDays) || !progress.completedDays.every(isDay)) {
    fail('Invalid bundle: progress.completedDays must be a list of {week, day}');
  }
  if (!Array.isArray(mistakes.items)) fail('Invalid bundle: mistakes.items must be a list');
  if (fs.existsSync(dir) && !flags.force) {
    fail(`Course "${slug}" already exists. Pass --force to replace it with the bundle.`);
  }

  const sessions = Object.entries(bundle.sessions || {});
  if (!sessions.every(([n, text]) => SESSION_FILE.test(n) && typeof text === 'string')) {
    fail('Invalid bundle: unexpected session file');
  }

  const imported = bundle.profile && cleanProfile(bundle.profile);
  if (bundle.profile && Object.keys(bundle.profile).some((k) => k in PROFILE_FIELDS && !(k in imported))) {
    fail('Invalid bundle: profile has a field of the wrong type');
  }

  const current = loadProfile(paths)._path;
  const profileKept = fs.existsSync(current) && !flags.force;
  // --force overwrites saved work, so keep a copy first (the bundle may be older).
  const replacesCourse = fs.existsSync(dir);
  const replacesProfile = bundle.profile && !profileKept && fs.existsSync(current);
  let backup;
  if (replacesCourse || replacesProfile) {
    backup = path.join(paths.root, 'backups', `${slug}-${Date.now()}`);
    fs.mkdirSync(backup, { recursive: true });
    if (replacesCourse) fs.cpSync(dir, backup, { recursive: true });
    if (replacesProfile) fs.copyFileSync(current, path.join(backup, 'profile.json'));
  }
  let profileError;
  if (bundle.profile && !profileKept) {
    try {
      writeJsonAtomic(current, imported);
    } catch (err) {
      profileError = `Profile not saved: ${err.code} writing ${current}`;
    }
  }
  // The bundle's notes replace the old ones (already backed up above).
  if (bundle.sessions) fs.rmSync(path.join(dir, 'sessions'), { recursive: true, force: true });
  writeJsonAtomic(path.join(dir, 'course.json'), { ...bundle.course, slug });
  writeJsonAtomic(path.join(dir, 'roadmap.json'), bundle.roadmap || { version: 1, slug, weeks: [] });
  writeJsonAtomic(path.join(dir, 'progress.json'), progress);
  writeJsonAtomic(path.join(dir, 'mistakes.json'), mistakes);
  if (sessions.length) fs.mkdirSync(path.join(dir, 'sessions'), { recursive: true });
  for (const [name, text] of sessions) fs.writeFileSync(path.join(dir, 'sessions', name), text, 'utf8');
  writeJsonAtomic(paths.activePath, { slug, updatedAt: new Date().toISOString() });
  const importedRules = profileKept || profileError ? [] : imported?.customRules || [];
  return { imported: slug, profileKept, profileError, backup, importedRules };
}

// Text passed as JSON is never read by the shell, so backticks, $ and a leading -- stay as typed.
function mergeInput(flags) {
  const input = readJsonInput(flags.file);
  for (const [key, value] of Object.entries(input)) {
    if (!VALUE_FLAGS.includes(key) || ['root', 'profile-dir', 'file', 'out'].includes(key)) fail(`Unknown field "${key}" in JSON input`);
    const values = key === 'rule' ? [].concat(value) : [value];
    if (!values.every((v) => ['string', 'number'].includes(typeof v))) fail(`"${key}" must be text or a number`);
    flags[key] = key === 'rule' ? values.map(String) : String(value);
  }
}

// Commands that read a file, change it and write it back must run one at a time.
function withLock(root, run) {
  const lock = path.join(root, '.lock');
  fs.mkdirSync(root, { recursive: true });
  for (const end = Date.now() + 10000; ; ) {
    try {
      fs.mkdirSync(lock);
      break;
    } catch (err) {
      // Windows reports EPERM while another process is removing the folder.
      if (err.code !== 'EEXIST' && err.code !== 'EPERM') throw err;
      if (Date.now() > end) fail(`Another command holds ${lock}. If none is running, delete that folder.`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
  try {
    return run();
  } finally {
    fs.rmdirSync(lock);
  }
}

const WRITES = ['profile set', 'course init', 'course switch', 'roadmap set', 'day complete', 'mistake add', 'mistake review', 'import'];
const JSON_INPUT = ['profile set', 'course init', 'day complete', 'mistake add'];

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  if (flags.help || positionals[0] === 'help') {
    process.stdout.write(`${USAGE}\n`);
    return;
  }
  const command = positionals.slice(0, 2).join(' ');
  if (flags.file && JSON_INPUT.includes(command)) mergeInput(flags);
  const paths = resolvePaths(flags);
  const creates = command === 'course init' || command === 'import';
  const run = () => runCommand(positionals, flags, paths);
  const result = WRITES.includes(command) && (creates || fs.existsSync(paths.root)) ? withLock(paths.root, run) : run();
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

function runCommand([group, action], flags, paths) {

  let result;
  if (group === 'profile' && action === 'get') {
    const p = loadProfile(paths);
    delete p._path;
    result = p;
  } else if (group === 'profile' && action === 'set') {
    result = setProfile(paths, flags);
  } else if (group === 'course' && action === 'init') {
    result = initCourse(paths, flags);
  } else if (group === 'course' && action === 'list') {
    result = listCourses(paths);
  } else if (group === 'course' && action === 'switch') {
    result = switchCourse(paths, flags);
  } else if (group === 'roadmap' && action === 'set') {
    result = setRoadmap(paths, flags);
  } else if (group === 'day' && action === 'complete') {
    result = completeDay(paths, flags);
  } else if (group === 'mistake' && action === 'add') {
    result = addMistake(paths, flags);
  } else if (group === 'mistake' && action === 'review') {
    result = reviewMistake(paths, flags);
  } else if (group === 'status') {
    result = getStatus(paths, flags);
  } else if (group === 'export') {
    result = exportBundle(paths, flags);
  } else if (group === 'import') {
    result = importBundle(paths, flags);
  } else {
    fail(USAGE);
  }
  return result;
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    process.exit(1);
  }
}

module.exports = {
  STYLE_PRESETS,
  defaultProfile,
  flattenDays,
  computeNextDay,
  setProfile,
  initCourse,
  listCourses,
  switchCourse,
  setRoadmap,
  completeDay,
  addMistake,
  reviewMistake,
  getStatus,
  exportBundle,
  importBundle,
};
