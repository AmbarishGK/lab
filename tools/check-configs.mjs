// Checks every robot page's config.js against its URDF, so a typo cannot hide.
// A joint name that is not in the URDF is skipped without a word by the viewer,
// and so is a Play motion step that names a preset that does not exist.
// It also checks the "Show me" steps: data-show in page.html, and `guide` in config.js.
// And the LiDAR marks on the home page: a card has data-lidar="view" when that robot's config.js has a
// `lidar` entry, and data-lidar="no-view" when its page.html only says that the real robot carries one.
// The stereo camera marks work the same way: data-cameras, `cameras` in config.js and camera-note in page.html.
// And the build tag: a card has data-build="yes" or "no", its badge and its price as in the robot's page.html.
// Usage (from this folder): node check-configs.mjs     Exits with 1 when something is wrong.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readSteps } from '../assets/js/show-me.js';

const home = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../index.html'), 'utf8');
const robotsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../robots');
let problems = 0, notes = 0;
const bad = (slug, text) => { problems++; console.log(`${slug}: ${text}`); };

for (const slug of fs.readdirSync(robotsDir).sort()) {
  const file = path.join(robotsDir, slug, 'config.js');
  if (!fs.existsSync(file)) { bad(slug, 'no config.js'); continue; }
  const cfg = (await import(pathToFileURL(file))).default;
  const urdfPath = path.resolve(path.dirname(file), cfg.urdf || '');
  if (!cfg.urdf || !fs.existsSync(urdfPath)) { bad(slug, `URDF not found: ${cfg.urdf}`); continue; }
  const urdf = fs.readFileSync(urdfPath, 'utf8');
  const moving = new Set([...urdf.matchAll(/<joint\s+name="([^"]+)"\s+type="(?:revolute|prismatic|continuous)"/g)].map((m) => m[1]));
  const links = new Set([...urdf.matchAll(/<link\s+name="([^"]+)"/g)].map((m) => m[1]));
  const presetIds = new Set((cfg.presets || []).map((p) => p.id));

  const checkJoints = (where, values) => {
    for (const name of Object.keys(values || {})) if (!moving.has(name)) bad(slug, `${where}: "${name}" is not a moving joint in the URDF`);
  };
  checkJoints('joints', cfg.joints);
  checkJoints('home', cfg.home);
  for (const p of cfg.presets || []) checkJoints(`preset "${p.id}"`, p.values);
  for (const s of cfg.motion || []) {
    const step = typeof s === 'string' ? { pose: s } : s;
    if (step.values) checkJoints('motion step', step.values);
    else if (step.pose !== 'home' && !presetIds.has(step.pose)) bad(slug, `motion: no preset "${step.pose}"`);
  }
  for (const h of cfg.hands || []) {
    if (!links.has(h.link)) bad(slug, `hands: "${h.link}" is not a link in the URDF`);
    if (!(h.at && h.at.length === 3 && h.at.every(Number.isFinite))) bad(slug, `hands: "at" of ${h.link} must be three numbers (meters)`);
    if (cfg.hands.length > 1 && !h.name) bad(slug, `hands: ${h.link} needs a name, because there is more than one hand`);
  }
  if (cfg.lidar && !links.has(cfg.lidar.parent)) bad(slug, `lidar.parent: "${cfg.lidar.parent}" is not a link in the URDF`);
  if (cfg.lidar && cfg.lidar.second && !links.has(cfg.lidar.second.parent)) bad(slug, `lidar.second.parent: "${cfg.lidar.second.parent}" is not a link in the URDF`);
  if ((cfg.lidar || cfg.cameras) && !cfg.room) bad(slug, 'a robot with a `lidar` or a `cameras` entry needs a `room` entry too');
  if (cfg.room && !cfg.lidar && !cfg.cameras && !cfg.room.drive) bad(slug, 'a `room` entry needs a `lidar` or a `cameras` entry, or `drive` in it (for a Drive mode)');
  for (const c of cfg.cameras || []) {
    for (const name of [c.parent, ...(c.skip || [])]) if (!links.has(name)) bad(slug, `cameras "${c.id}": "${name}" is not a link in the URDF`);
    if (!/^[\w-]+$/.test(c.id)) bad(slug, `cameras: the id "${c.id}" cannot go in a link`);
  }
  for (const leg of (cfg.room && cfg.room.walk && cfg.room.walk.legs) || []) {
    checkJoints('room.walk', Object.fromEntries([leg.hip, leg.knee, leg.ankle].filter(Boolean).map((name) => [name, 0])));
  }
  for (const w of (cfg.room && cfg.room.drive && cfg.room.drive.wheels) || []) {
    checkJoints('room.drive', Object.fromEntries([w.roll, w.steer].filter(Boolean).map((name) => [name, 0])));
  }
  // An extra link label does no harm (some pages make labels in a loop), so it is only counted.
  for (const name of Object.keys(cfg.linkLabels || {})) if (!links.has(name)) notes++;
  for (const pair of (cfg.collision && cfg.collision.ignore) || []) {
    for (const name of pair) if (!links.has(name)) bad(slug, `collision.ignore: "${name}" is not a link in the URDF`);
  }
  // "Show me" steps: the text reads well, every joint has a slider, and the value is inside its limits.
  const limits = new Map();
  for (const m of urdf.matchAll(/<joint\s+name="([^"]+)"[\s\S]*?<\/joint>/g)) {
    const limit = /<limit[^>]*>/.exec(m[0]);
    const read = (key) => Number((new RegExp(`${key}="([^"]+)"`).exec(limit ? limit[0] : '') || [])[1]);
    if (moving.has(m[1]) && !m[0].includes('<mimic')) limits.set(m[1], [read('lower'), read('upper')]);
  }
  const page = fs.readFileSync(path.join(robotsDir, slug, 'page.html'), 'utf8');
  const card = home.split('<li class="card').find((c) => c.includes(`class="stretched" href="robots/${slug}/"`)) || '';
  const mark = (/data-lidar="([^"]+)"/.exec(card) || [])[1];
  const wanted = cfg.lidar ? 'view' : /^lidar-note:/m.test(page) ? 'no-view' : undefined;
  if (mark !== wanted) bad(slug, `its card in index.html has data-lidar="${mark}", but its own files say "${wanted}"`);
  if (cfg.lidar && !/^lidar-note:/m.test(page)) bad(slug, 'has a `lidar` entry, but no lidar-note in page.html');
  const camera = (/data-cameras="([^"]+)"/.exec(card) || [])[1], cameraNote = /^camera-note:/m.test(page);
  const expected = cfg.cameras ? 'view' : cameraNote ? 'no-view' : undefined;
  if (camera !== expected) bad(slug, `its card in index.html has data-cameras="${camera}", but its own files say "${expected}"`);
  if (cfg.cameras && !cameraNote) bad(slug, 'has a `cameras` entry, but no camera-note in page.html');
  const setting = (key) => (new RegExp(`^${key}: (.*)$`, 'm').exec(page) || [])[1];
  const build = setting('build'), tag = (/data-build="([^"]+)"/.exec(card) || [])[1];
  if (tag !== build) bad(slug, `its card in index.html has data-build="${tag}", but its page.html says "${build}"`);
  const wantedLine = build === 'yes'
    ? `<p class="card-build"><span class="badge badge-build">Can be built</span> <span class="meta">${setting('build-short')}</span></p>`
    : '<p class="card-build"><span class="badge badge-nobuild">Cannot be built</span></p>';
  if (!card.includes(wantedLine)) bad(slug, `its card in index.html needs this line: ${wantedLine}`);
  if ((build === 'yes') !== page.includes('id="build"')) bad(slug, 'a robot that can be built has a "Build it yourself" card in page.html (id="build"), and no other robot has one');
  const linked = (/#camera=([\w-]+)/.exec(card) || [])[1];
  if (cfg.cameras && !cfg.cameras.some((c) => c.id === linked)) bad(slug, `its card links to the camera "${linked}", which it does not have`);
  const shows = [...page.matchAll(/data-show="([^"]*)"/g)].map((m) => m[1]).concat((cfg.guide || []).map((h) => h.show));
  for (const text of shows) {
    let steps = [];
    try { steps = readSteps(text, cfg.presets || []); } catch (err) { bad(slug, `Show me "${text}": ${err.message}`); }
    for (const [name, value] of steps.flatMap((s) => Object.entries(s.values))) {
      const [low, high] = limits.get(name) || [];
      if (!limits.has(name)) bad(slug, `Show me "${text}": "${name}" has no slider`);
      else if (value < low - 1e-3 || value > high + 1e-3) bad(slug, `Show me "${text}": ${name}=${value} is outside ${low} to ${high}`);
    }
  }
}
if (notes) console.log(`(${notes} link labels name links that are not in the URDF. They are not used, so this is fine.)`);
console.log(problems ? `${problems} problem(s) found.` : 'All robot configs match their URDF files.');
process.exit(problems ? 1 : 0);
