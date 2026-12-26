// Checks the size comparison (compare.html and the assets/js/compare*.js files).
// Usage (from this folder, after `npm install`): node check-compare.mjs [robot ...]      Exits with 1 when a check fails.
//
//   list     every robot page is in compare-robots.js once, with the same name and group, and links to the comparison.
//   words    sizes and sentences are written the right way, and an address always gives two different robots.
//   sizes    each robot's 3D model, loaded with the page's own code, has the size that its maker or another source
//            publishes (within 12%, because the pose is not the same). Robots without a published size are listed.
//   row      the robots and the outlines stand on the floor, next to each other, and never overlap.
//   labels   on a phone, the labels of two small things next to a tall robot cover nothing.
//   page     the whole page in a fake browser without 3D graphics: the lists, the table, the address, swapping,
//            the same robot twice, a quick change of mind, and a model that does not load.
//   phone    the heaviest pair is not more work to draw than the heaviest robot page.
import fs from 'node:fs';
import { DOMParser, parseHTML } from 'linkedom';

const lab = new URL('../', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, lab), 'utf8');

// urdf-loader reads the URDF text with the browser's DOMParser; linkedom gives Node the same thing.
const probe = new DOMParser().parseFromString('<a/>', 'text/xml');
globalThis.DOMParser = DOMParser;
globalThis.Document = probe.constructor;
globalThis.Element = probe.documentElement.constructor;
globalThis.self = globalThis;
globalThis.ProgressEvent = class { constructor(type, more) { Object.assign(this, more); } };
// The page's code fetches the models. Here they come from the disk; `slow` and `broken` name robots for the page checks.
let slow = '', broken = '';
globalThis.fetch = async (request) => {
  const url = request.url || String(request);
  if (slow && url.includes(`/${slow}/`)) await new Promise((r) => { setTimeout(r, 40); });
  if (broken && url.includes(`/${broken}/`)) return new Response('', { status: 404 });
  return new Response(fs.readFileSync(new URL(url)));
};

const { GROUPS, ROBOTS } = await import('../assets/js/compare-robots.js');
const { sizeText, publishedText, besideText, pairText, readAddress, turnOf, measure, rowOf, placeAll, startCompare } = await import('../assets/js/compare.js');
const { loadRobot, disposeRobot } = await import('../assets/js/load-robot.js');
const { personOutline, handOutline, PERSON, HAND } = await import('../assets/js/compare-shapes.js');
const { Box3, Vector3 } = await import('../vendor/lab-vendor.min.js');

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${text}`); };
const same = (got, want, text) => report(got === want, `${text}: "${got}"${got === want ? '' : `, should be "${want}"`}`);
const robotOf = (slug) => ROBOTS.find((r) => r.slug === slug);

// ---------- list ----------
const pages = fs.readdirSync(new URL('robots/', lab)).filter((s) => fs.existsSync(new URL(`robots/${s}/page.html`, lab)));
report([...pages].sort().join() === ROBOTS.map((r) => r.slug).sort().join(), `the list has each of the ${pages.length} robots once`);
for (const r of ROBOTS) {
  const page = read(`robots/${r.slug}/page.html`), setting = (key) => (new RegExp(`^${key}: (.*)$`, 'm').exec(page) || [])[1];
  if (setting('name') !== r.name || setting('group') !== r.group) report(false, `${r.slug}: its page says "${setting('name')}" in ${setting('group')}, the list says "${r.name}" in ${r.group}`);
  if (!GROUPS.includes(r.group)) report(false, `${r.slug}: "${r.group}" is not in GROUPS`);
  if (r.published && !/^https:\/\/\S+$/.test(r.published.source || '')) report(false, `${r.slug}: its published size has no source`);
  if (!read(`robots/${r.slug}/index.html`).includes(`href="../../compare.html?a=${r.slug}"`)) report(false, `${r.slug}: its page does not link to the comparison`);
}
report(read('index.html').includes('href="compare.html"') && read('sitemap.xml').includes('/compare.html<'), 'the home page and the sitemap have the comparison');
report(read('compare.html').includes(`${PERSON.toFixed(2)} m tall`) && read('compare.html').includes(`${HAND * 100} cm long`), 'the page says how big the two outlines are');

// ---------- words ----------
same(sizeText(1.798), '1.80 m', 'a tall robot');
same(sizeText(0.996), '1.00 m', 'just under a meter');
same(sizeText(0.4524), '45 cm', 'a small robot');
same(sizeText(0.1838), '18.4 cm', 'a hand');
same(publishedText(robotOf('g1')), '1.32 m tall, 45 cm wide, 20 cm front to back', 'a published size');
same(publishedText(robotOf('panda')), 'Reaches 85.5 cm', 'a published reach');
same(publishedText(robotOf('so101')), '', 'no published size');
same(besideText(1.8, false), '10 cm taller than the person', 'next to the person');
same(besideText(1.71, false), 'about as tall as the person', 'as tall as the person');
same(besideText(0.123, false), '1.58 m shorter than the person', 'a small robot next to the person');
same(besideText(0.245, true), '6 cm longer than the hand outline', 'next to the hand');
const [one, two] = [{ name: 'One' }, { name: 'Two' }];
same(pairText(one, 1.8, two, 0.4), 'The One is about 4.5 times as tall as the Two here.', 'a big difference');
same(pairText(one, 1.2, two, 1.32), 'The Two is 12 cm taller than the One here.', 'a small difference');
same(pairText(one, 1.23, two, 1.23), 'The One and the Two are about the same height here.', 'no difference');
for (const [search, want] of [
  ['', 'h1 go2 false'], ['?a=panda', 'panda go2 false'], ['?a=go2', 'go2 h1 false'], ['?b=h1', 'go2 h1 false'], ['?a=g1&b=g1', 'g1 go2 false'],
  ['?a=nothing&b=ruka&from=side', 'h1 ruka true'], ['?a=__proto__&b=%00', 'h1 go2 false'],
]) { const { a, b, side } = readAddress(search); same(`${a} ${b} ${side}`, want, `the address ${search || '(empty)'}`); }

// ---------- sizes and row ----------
// Which measures to compare with the published size. Most robots: the height. The others have a reason.
const COMPARE = {
  a2: ['width', 'length'],         // its legs are bent more here, so it is lower
  spot: ['width', 'length'],       // the published height is without the arm on its back
  'pupper-v3': ['width'],          // the published size is for a crouching robot
  solo12: ['width', 'length'],     // the source gives no standing height
  'r1-d': ['width'],               // the lift is almost down here, and up in the published size
  'rosbot-xl': ['width', 'length'], // the published height is without the camera and the LiDAR
  'open-duck-mini': [],            // the published height is without the antennas, which stand up here
  cassie: [],                      // the source only says "about one meter"
};
const TOLERANCE = 0.12;
const only = process.argv.slice(2), found = new Map(), none = [];
const heaviest = [];
for (const r of ROBOTS) {
  if (only.length && !only.includes(r.slug)) continue;
  const group = await loadRobot(r.slug);
  const front = measure(group, turnOf(r, false)), side = measure(group, turnOf(r, true));
  let triangles = 0;
  group.traverse((m) => { if (m.isMesh) triangles += (m.geometry.index || m.geometry.attributes.position).count / 3; });
  heaviest.push([triangles, r.slug]);
  found.set(r.slug, { front, side });
  disposeRobot(group);
  const turned = Math.abs(front.width - side.length) + Math.abs(front.length - side.width) + Math.abs(front.height - side.height);
  if (turned > 1e-3) report(false, `${r.slug}: from the side it should have the same size, turned`);
  const size = `${sizeText(front.height)} tall, ${sizeText(front.width)} wide, ${sizeText(front.length)} deep`;
  const p = r.published;
  if (!p) { none.push(`${r.slug} (${size})`); continue; }
  const keys = COMPARE[r.slug] || ['height'].filter((k) => p[k]);
  if (!keys.length) { console.log(`INFO ${r.slug}: ${size}. Published: ${publishedText(r)}${p.reach ? '. The reach is checked in check-reach.mjs' : ''}`); continue; }
  const off = keys.map((k) => front[k] / p[k] - 1);
  report(off.every((x) => Math.abs(x) <= TOLERANCE), `${r.slug}: ${size}. Published: ${publishedText(r)}. Off by ${off.map((x, i) => `${(100 * x).toFixed(1)}% (${keys[i]})`).join(', ')}`);
}
if (none.length) console.log(`INFO no published size found for ${none.length}: ${none.join('; ')}`);

for (const [name, outline, height] of [['person', personOutline(), PERSON], ['hand', handOutline(), HAND]]) {
  const box = new Box3().setFromObject(outline, true), size = box.getSize(new Vector3());
  report(Math.abs(size.y - height) < 0.002 && Math.abs(box.min.y) < 0.003, `the ${name} outline is ${sizeText(size.y)} tall and stands on the floor`);
}
const widths = [0.6, 0.3, 0.12, 1.5], middles = rowOf(widths, 0.16);
const gaps = middles.slice(1).map((m, i) => m - widths[i + 1] / 2 - (middles[i] + widths[i] / 2));
report(gaps.every((g) => Math.abs(g - 0.16) < 1e-9) && Math.abs(middles[0] - 0.3 + middles[3] + 0.75) < 1e-9, 'things in the row have the same gap between them, and the row is in the middle');

// ---------- labels ----------
{
  // The H1 with the hand outline and the LEAP Hand beside it, in pixels, on a phone.
  const box = (x, y, wide, high) => ({ x, y, wide, high, middle: { x: x + wide / 2, y } });
  const things = { a: box(137, 57, 85, 245), hand: box(244, 275, 18, 26), b: box(282, 269, 34, 32) };
  const sizes = { a: { wide: 78, high: 35 }, hand: { wide: 64, high: 50 }, b: { wide: 78, high: 35 } };
  const places = placeAll(things, sizes, { wide: 347, high: 340 }), { hand, b: leap } = things;
  const handLabel = { ...sizes.hand, ...places.hand }, leapLabel = { ...sizes.b, ...places.b };
  const apart = (a, b) => a.x + a.wide <= b.x || b.x + b.wide <= a.x || a.y + a.high <= b.y || b.y + b.high <= a.y;
  report(apart(handLabel, leapLabel) && [handLabel, leapLabel].every((l) => apart(l, hand) && apart(l, leap) && l.x >= 8 && l.x + l.wide <= 339), 'on a phone, the labels of two small things cover neither of them, nor each other, and stay inside the view');
  report(leapLabel.line > 0 && leap.middle.x > handLabel.x + handLabel.wide, 'the label that moved up has a line down to its robot, and the line is free');
}

// ---------- phone ----------
if (!only.length) {
  heaviest.sort((x, y) => y[0] - x[0]);
  const [[first, slugA], [second, slugB]] = heaviest;
  // A robot page draws its model twice for each frame, once for the shadow. The comparison has no shadows on a phone.
  report(first + second <= 2 * first, `the heaviest pair, ${slugA} and ${slugB}, is ${Math.round((first + second) / 1000)} thousand triangles a frame on a phone; the page of ${slugA} alone draws ${Math.round((2 * first) / 1000)} thousand`);
}

// ---------- page ----------
// Node has no 3D graphics, so this is also the test for a device without them.
if (!only.length) {
  const { document, window } = parseHTML(read('compare.html'));
  const address = { search: '?a=leap-hand&b=h1', get href() { return `https://example.com/lab/compare.html${this.search}`; } };
  let copied = '';
  Object.assign(globalThis, { document, window, location: address, history: { replaceState: (_s, _t, url) => { address.search = url; } } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async (text) => { copied = text; } } } });
  const $ = (id) => document.getElementById(id), text = (id) => $(id).textContent;
  // linkedom does not let a script set the value of a list.
  for (const id of ['robotA', 'robotB']) Object.defineProperty($(id), 'value', { writable: true, value: '' });
  const pick = (id, slug) => { $(id).value = slug; $(id).dispatchEvent(new window.Event('change')); };
  const loaded = async () => { for (let i = 0; i < 500 && (text('height-a') === '…' || text('height-b') === '…'); i++) await new Promise((r) => { setTimeout(r, 10); }); };
  const errors = [], { error } = console;
  console.error = (e) => { if (!/WebGL/.test(e)) errors.push(String(e && e.message ? e.message : e)); }; // three.js says that there is no WebGL

  startCompare();
  report(/could not start 3D/.test(text('status')) && document.querySelector('[data-zoom="all"]').disabled, 'without 3D graphics the page says so, and turns off the buttons that need them');
  report(document.querySelectorAll('#robotA option').length === ROBOTS.length && document.querySelectorAll('#robotB optgroup').length === GROUPS.length, 'both lists have every robot, by group');
  await loaded();
  same(text('height-b'), sizeText(found.get('h1').front.height), 'the table still has the measured height of the second robot');
  same(text('beside-a'), besideText(found.get('leap-hand').front.height, true), 'a hand is compared with the hand outline');
  report(/^The Unitree H1 is about 7\.\d times as tall as the LEAP Hand here\.$/.test(text('pairText')), `the sentence: "${text('pairText')}"`);
  report($('name-b').querySelector('a').getAttribute('href') === 'robots/h1/' && /^1\.80 m tall/.test(text('published-b')) && $('published-b').querySelector('a').getAttribute('href') === robotOf('h1').published.source, `the table links to the robot and to the source: "${text('published-b')}"`);
  same(text('published-a'), 'We found no published size.', 'and says when there is none');

  $('swap').click();
  same(`${address.search} ${$('robotA').value} ${text('height-a')}`, `?a=h1&b=leap-hand h1 ${sizeText(found.get('h1').front.height)}`, 'Swap changes the address, the lists and the table');
  pick('robotA', 'leap-hand');
  same(address.search, '?a=leap-hand&b=h1', 'the same robot twice: the two change places');
  $('copyLink').click();
  await new Promise((r) => { setTimeout(r, 5); });
  same(copied, 'https://example.com/lab/compare.html?a=leap-hand&b=h1', 'Copy link');

  slow = 'koch';
  pick('robotA', 'koch'); // loads slowly
  same(text('height-a'), '…', 'while a robot loads, its sizes are empty');
  pick('robotA', 'yam');
  await loaded();
  await new Promise((r) => { setTimeout(r, 400); }); // the first pick arrives now, too late
  same(`${text('name-a')} ${text('height-a')}`, `I2RT YAM ${sizeText(found.get('yam').front.height)}`, 'a robot that comes too late does not take the place of the one picked after it');
  report(!errors.length, `no errors so far${errors.length ? `: ${errors.join(' | ')}` : ''}`);

  broken = 'solo12';
  pick('robotB', 'solo12');
  await new Promise((r) => { setTimeout(r, 200); });
  report(/Could not load Solo12/.test(text('status')) && text('height-b') === '…', `a model that does not load: "${text('status')}"`);
  pick('robotB', 'go2');
  await loaded();
  same(text('height-b'), sizeText(found.get('go2').front.height), 'and the next pick works again');
  console.error = error;
}

console.log(fails ? `${fails} check(s) failed.` : 'All comparison checks pass.');
process.exit(fails ? 1 : 0);
