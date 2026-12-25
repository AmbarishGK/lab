// Checks the home page's list: the search box, the filter buttons and the "Can be built" tag, in a fake page.
// Usage (from this folder, after `npm install`): node check-home.mjs      Exits with 1 when a check fails.
import fs from 'node:fs';
import { parseHTML } from 'linkedom';

const root = new URL('../', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, root), 'utf8');
const slugs = fs.readdirSync(new URL('robots/', root)).filter((s) => fs.existsSync(new URL(`robots/${s}/page.html`, root)));
const canBuild = slugs.filter((s) => /^build: yes$/m.test(read(`robots/${s}/page.html`)));

let fails = 0;
const report = (ok, text) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} ${text}`); };

// Opens the page at this address and gives a few helpers.
function open(search = '') {
  const { document, window } = parseHTML(read('index.html'));
  const address = { search, pathname: '/lab/', hash: '' };
  const history = { replaceState: (_s, _t, url) => { address.search = url.includes('?') ? url.slice(url.indexOf('?')) : ''; } };
  new Function('document', 'window', 'location', 'history', read('assets/js/home.js'))(document, window, address, history);
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
  const $ = (id) => document.getElementById(id);
  return {
    document, address, $,
    shown: () => [...document.querySelectorAll('.robot-card')].filter((c) => !c.hidden).map((c) => /robots\/([^/]+)\//.exec(c.querySelector('h3 a').getAttribute('href'))[1]),
    filter: (type) => document.querySelector(`[data-type="${type}"]`).dispatchEvent(new window.Event('click')),
    search: (text) => { $('robotSearch').value = text; $('robotSearch').dispatchEvent(new window.Event('input')); },
  };
}
const same = (a, b) => [...a].sort().join() === [...b].sort().join();

const page = open();
report(same(page.shown(), slugs), `all ${slugs.length} robots have one card, and it shows at first`);
report(page.$('finderCount').textContent === `${slugs.length} robots`, `the count says "${page.$('finderCount').textContent}"`);
for (const card of page.document.querySelectorAll('.robot-card')) {
  const img = card.querySelector('img').getAttribute('src');
  if (!fs.existsSync(new URL(img, root)) || !fs.existsSync(new URL(img.replace('.webp', '.png'), root))) report(false, `no picture ${img}`);
}
const tags = [...page.document.querySelectorAll('.card-build')].map((t) => t.textContent);
report(tags.length === slugs.length && tags.filter((t) => t.startsWith('Can be built')).length === canBuild.length, `every card has the build tag: ${canBuild.length} can be built, ${slugs.length - canBuild.length} cannot`);

page.filter('build');
report(same(page.shown(), canBuild), `"Can be built" shows ${page.shown().length} robots, the ones whose own page says so`);
report(!page.$('finderBuild').hidden && page.$('finderLidar').hidden, 'and the line that says what the tag means');
report(page.address.search === '?type=build', `the address is ${page.address.search}, so the list can be shared`);
page.search('hand');
report(page.shown().length > 0 && page.shown().every((s) => canBuild.includes(s)), `with "hand" in the search box: ${page.shown().join(', ')}`);
page.filter('all'); page.search('build it yourself');
report(same(page.shown(), canBuild), 'the words "build it yourself" find the same robots');
for (const [word, robot] of [['pollen', 'amazing-hand'], ['chestnut', 'aero-hand-open'], ['omni', 'lekiwi'], ['toddler', 'toddlerbot'], ['burger', 'turtlebot3-burger'], ['so101', 'so101']]) {
  page.search(word);
  report(page.shown().includes(robot), `"${word}" finds ${robot}`);
}
page.search('no such robot');
report(!page.shown().length && !page.$('finderEmpty').hidden, 'a word that fits nothing shows "No robots match"');

const shared = open('?type=build&q=arm');
report(shared.shown().length > 0 && shared.shown().every((s) => canBuild.includes(s)), `a shared link opens the same list: ${shared.shown().length} robots`);

for (const [type, has] of [['lidar', 'lidar-note'], ['stereo', 'camera-note']]) {
  const p = open(`?type=${type}`);
  report(same(p.shown(), slugs.filter((s) => new RegExp(`^${has}:`, 'm').test(read(`robots/${s}/page.html`)))), `"${type}" still shows its ${p.shown().length} robots`);
}
console.log(fails ? `${fails} check(s) failed.` : 'All home page checks pass.');
process.exit(fails ? 1 : 0);
