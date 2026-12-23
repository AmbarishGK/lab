// Checks every robot page's config.js against its URDF, so a typo cannot hide.
// A joint name that is not in the URDF is skipped without a word by the viewer,
// and so is a Play motion step that names a preset that does not exist.
// Usage (from this folder): node check-configs.mjs     Exits with 1 when something is wrong.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
  if (cfg.lidar && !links.has(cfg.lidar.parent)) bad(slug, `lidar.parent: "${cfg.lidar.parent}" is not a link in the URDF`);
  // An extra link label does no harm (some pages make labels in a loop), so it is only counted.
  for (const name of Object.keys(cfg.linkLabels || {})) if (!links.has(name)) notes++;
  for (const pair of (cfg.collision && cfg.collision.ignore) || []) {
    for (const name of pair) if (!links.has(name)) bad(slug, `collision.ignore: "${name}" is not a link in the URDF`);
  }
}
if (notes) console.log(`(${notes} link labels name links that are not in the URDF. They are not used, so this is fine.)`);
console.log(problems ? `${problems} problem(s) found.` : 'All robot configs match their URDF files.');
process.exit(problems ? 1 : 0);
