// Checks a robot page on a device with no 3D graphics (WebGL): the page says so, the controls that need
// the robot are off, and nothing throws. Node has no WebGL, so it can stand in for such a device.
// Usage (from this folder, after `npm install`): node check-no-3d.mjs      Exits with 1 when a check fails.
import fs from 'node:fs';
import { parseHTML } from 'linkedom';

const { document, window } = parseHTML(fs.readFileSync(new URL('../robots/go2/index.html', import.meta.url), 'utf8'));
globalThis.document = document;
globalThis.window = window;
const { startRobotPage } = await import('../assets/js/robot-page.js');
const config = (await import('../robots/go2/config.js')).default;

const viewer = startRobotPage(config);
const status = document.getElementById('status').textContent;
const ids = ['showLidar', 'resetView', 'resetPose', 'copyLink', 'showTeach', 'showPad', 'blockCollisions'];
const on = ids.filter((id) => !document.getElementById(id).disabled);
const ok = viewer === null && /could not start 3D/.test(status) && !on.length && !document.getElementById('themeToggle').disabled;
console.log(ok ? 'PASS the page works without 3D.' : `FAIL status "${status}", still on: ${on.join(', ') || 'none'}`);
process.exit(ok ? 0 : 1);
