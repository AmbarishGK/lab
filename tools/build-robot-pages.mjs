// Builds every robot page, robots/<name>/index.html, from two files:
//   tools/robot-page-template.mjs  the parts every robot page shares (head, header, 3D view, footer)
//   robots/<name>/page.html        this robot's own text (settings at the top, then the info cards)
// The URDF path and whether the page has "Show reach", "Drag the hand", "LiDAR mode", "Camera mode" and "Drive mode" come from robots/<name>/config.js.
//
// The built pages are committed, so GitHub Pages serves plain HTML files and the site has no build step.
//
// Usage (from the lab folder, no npm install needed):
//   node tools/build-robot-pages.mjs           write every robots/<name>/index.html
//   node tools/build-robot-pages.mjs --check   change nothing; exit with 1 if a page is out of date
//
// page.html starts with settings between two "---" lines, one per line as `key: value`
// (lines starting with # are comments). Values are HTML (write &amp; for &).
//   title            page title, also the heading unless `heading` is set
//   heading          (optional) the heading on the page, when it differs from the title
//   description      text for search results and link previews
//   group            the robot's group on the home page: Arms, AMRs, Quadrupeds, Humanoids, Bipeds or Hands
//   name             short name, at the end of the "Robots / Arms / ..." line
//   intro            the line under the heading
//   collision-label  text next to the collision check box
//   floor-label      text next to the solid floor check box ("Show a solid table" or "... floor")
//   numbers-label    (optional) text next to the joint numbers check box
//   numbers          (optional) `off` starts with the joint numbers hidden (robots with more than 20 joints)
//   build            `yes` when people can build this robot themselves, `no` when they cannot. `yes` needs the maker's own
//                    part files and a parts list or building steps. This is the tag on the page and on the home page card.
//   build-short      only with `build: yes`: a few words next to the tag on the card, such as the price of the parts
//   build-note       what the tag means for this robot, with the maker as the source. `build: no` has a standard text.
//   dof              DOF text shown next to "Joints" until the page code has loaded
//   dof-note         the line under "Joints"
//   lidar-note       (optional) for robots whose real hardware has a LiDAR: a line under the intro
//   camera-note      (optional) the same for robots whose real hardware has a stereo camera
//   poses            (optional) `below` puts the pose buttons under the sliders
// Everything after the second "---" is the HTML of the info cards under the 3D view
// ("What you are seeing", "Try this", the joint table and the credits).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { robotPage } from './robot-page-template.mjs';

const lab = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const robotsDir = path.join(lab, 'robots');
const checkOnly = process.argv.includes('--check');

const REQUIRED = ['title', 'description', 'group', 'name', 'intro', 'collision-label', 'floor-label', 'dof', 'dof-note', 'build'];
const OPTIONAL = ['heading', 'numbers-label', 'numbers', 'lidar-note', 'camera-note', 'poses', 'build-short', 'build-note'];
const NO_BUILD_FILES = 'We found no full set of part files with a parts list or building steps from the maker (checked 24 December 2026).';
// A robot on wheels without a LiDAR or a stereo camera gets a "Drive mode" of its own. The others drive in those modes.
const canOnlyDrive = (config) => !!(config.room && config.room.drive) && !config.lidar && !config.cameras;
const INFO_INDENT = '      '; // the info cards sit 6 spaces in, inside <div class="info-grid">

// Reads page.html into { settings: { key: value }, info: 'html' }.
function readPageFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split('\n');
  if (lines[0] !== '---') throw new Error(`${file}: the first line must be ---`);
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error(`${file}: no closing --- after the settings`);
  const settings = {};
  for (const line of lines.slice(1, end)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const at = line.indexOf(': ');
    if (at < 0) throw new Error(`${file}: "${line}" is not "key: value"`);
    const key = line.slice(0, at).trim();
    if (!REQUIRED.includes(key) && !OPTIONAL.includes(key)) throw new Error(`${file}: unknown setting "${key}"`);
    settings[key] = line.slice(at + 2);
  }
  for (const key of REQUIRED) if (!settings[key]) throw new Error(`${file}: missing setting "${key}"`);
  if (!['yes', 'no'].includes(settings.build)) throw new Error(`${file}: "build" must be yes or no`);
  if (settings.build === 'yes' && !(settings['build-short'] && settings['build-note'])) throw new Error(`${file}: "build: yes" needs build-short and build-note`);
  // Indent the info cards to where they sit in index.html (empty lines stay empty).
  const info = lines.slice(end + 1).map((l) => (l ? INFO_INDENT + l : l)).join('\n');
  return { settings, info };
}

let changed = 0;
for (const slug of fs.readdirSync(robotsDir).sort()) {
  const dir = path.join(robotsDir, slug);
  const pageFile = path.join(dir, 'page.html');
  if (!fs.existsSync(pageFile)) continue;
  const { settings: s, info } = readPageFile(pageFile);
  const config = (await import(pathToFileURL(path.join(dir, 'config.js')))).default;
  const html = robotPage({
    slug,
    urdf: config.urdf.replace(/^\.\.\/\.\.\//, ''), // config.js gives it from the page's folder
    reach: !!config.reach,
    hands: (config.hands || []).length,
    lidar: !!config.lidar,
    lidarNote: s['lidar-note'] || '',
    cameras: !!config.cameras,
    cameraNote: s['camera-note'] || '',
    drive: canOnlyDrive(config),
    canBuild: s.build === 'yes',
    buildNote: s['build-note'] || NO_BUILD_FILES,
    title: s.title,
    heading: s.heading || s.title,
    description: s.description,
    group: s.group,
    name: s.name,
    intro: s.intro,
    collisionLabel: s['collision-label'],
    numbersLabel: s['numbers-label'] || 'Show joint numbers on the robot',
    numbersOff: s.numbers === 'off',
    floorLabel: s['floor-label'],
    dof: s.dof,
    dofNote: s['dof-note'],
    posesBelow: s.poses === 'below',
    info,
  });
  const out = path.join(dir, 'index.html');
  const old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (old === html) continue;
  changed++;
  if (checkOnly) console.log(`robots/${slug}/index.html is out of date`);
  else { fs.writeFileSync(out, html); console.log(`wrote robots/${slug}/index.html`); }
}
if (checkOnly) {
  console.log(changed ? `${changed} page(s) out of date. Run: node tools/build-robot-pages.mjs` : 'All robot pages are up to date.');
  process.exit(changed ? 1 : 0);
}
console.log(changed ? `${changed} page(s) written.` : 'All robot pages were already up to date.');
