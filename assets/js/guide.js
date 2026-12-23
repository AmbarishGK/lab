// The "Start here" guide: a few short hints above the 3D view, one at a time.
// It opens with ?guide=1 on a robot whose config.js has a `guide`:
//   guide: [{ title: 'One joint', text: 'Press Show me ...', show: 'joint1=0.9; joint1=0' }]
// `show` is what the "Show me" button does, written as in show-me.js.
// While the guide is open it takes the place of the view options, so there is less to look at.
import { showSteps } from './show-me.js';

const el = (tag, className, text = '') => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.textContent = text;
  return e;
};
const button = (className, text, onClick) => {
  const b = el('button', className, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
};

export function openGuide(viewer, config) {
  const hints = config.guide;
  const viewOptions = document.getElementById('viewOptions');
  let at = 0;

  const card = el('section', 'card guide');
  card.setAttribute('aria-label', 'Start here');
  const hint = el('div'); // read out by screen readers when it changes
  hint.setAttribute('aria-live', 'polite');
  const title = el('h2', 'panel-title');
  const text = el('p', 'guide-text');
  hint.append(title, text);

  const show = button('button is-small', 'Show me', () => showSteps(viewer, hints[at].show, config));
  const back = button('button-outline is-small', 'Back', () => go(at - 1));
  const next = button('button-outline is-small', 'Next', () => (at < hints.length - 1 ? go(at + 1) : close()));
  const skip = button('button-outline is-small guide-close', 'Close', close);
  const row = el('div', 'panel-row');
  row.append(show, back, next, skip);
  card.append(hint, row);

  function go(i) {
    at = i;
    const last = at === hints.length - 1;
    title.textContent = `${at + 1} of ${hints.length}: ${hints[at].title}`;
    text.textContent = hints[at].text;
    back.disabled = at === 0;
    next.textContent = last ? 'Finish' : 'Next';
    skip.hidden = last; // "Finish" does the same
  }
  function close() {
    card.remove();
    viewOptions.hidden = false;
    // Take ?guide=1 out of the address, so a reload does not open the guide again.
    history.replaceState(null, '', location.pathname + location.hash);
    // The button that had the focus is gone. The sliders come next.
    const joints = document.getElementById('joints-title');
    joints.tabIndex = -1;
    joints.focus({ preventScroll: true });
  }

  show.disabled = true; // until the robot has loaded
  viewer.onReady(() => { show.disabled = false; });
  go(0);
  viewOptions.hidden = true;
  viewOptions.before(card);
  // On a phone the heading takes much of the screen, so start at the guide and the robot.
  if (window.matchMedia('(max-width: 860px)').matches) card.scrollIntoView();
}
