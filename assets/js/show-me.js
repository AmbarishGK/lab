// "Show me" buttons: the robot acts out a tip.
//
// A tip in a robot's page.html gets a button when it has a data-show attribute:
//   <li data-show="pick; joint3=0.5; joint3=0">Press <strong>Pick ready</strong>, then move J3.</li>
// The text is a list of steps with ";" between them. A step is one of these:
//   pick                    a pose button, by its id in config.js
//   home                    the start pose
//   joint3=0.5              move one joint, and keep the others where the last step left them
//   joint3=0.5, joint4=-1   move several joints together
// Values are the ones in config.js: radians, or meters for a joint that slides.
// A list that starts with a joint move begins at the start pose. A step may push a joint into a
// stop on purpose: the robot then stops there and says why, as it does with a slider.
// tools/check-configs.mjs checks the names and limits.
const MOVE_MS = 1000;
const HOLD_MS = 500;

/**
 * Turns "pick; joint3=0.5" into steps for viewer.play: [{ values, detour }], each with a whole pose.
 * A named pose may go round through the start pose (detour), as its button does. A joint move goes
 * straight, so it stops where a slider would. Throws if a step is wrong.
 */
export function readSteps(text, presets) {
  const steps = [];
  let values = {}; // joints that are not named are at the start pose
  for (const step of text.split(';').map((s) => s.trim())) {
    if (step.includes('=')) {
      values = { ...values };
      for (const part of step.split(',')) {
        const [name, number] = part.split('=').map((s) => s.trim());
        if (!name || !number || !Number.isFinite(Number(number))) throw new Error(`"${part.trim()}" is not joint=number`);
        values[name] = Number(number);
      }
    } else if (step === 'home') {
      values = {};
    } else {
      const preset = presets.find((p) => p.id === step);
      if (!preset) throw new Error(`no pose "${step}"`);
      values = { ...preset.values };
    }
    steps.push({ values, detour: !step.includes('=') });
  }
  return steps;
}

/** Plays the steps once. The robot stays in the last pose. */
export function showSteps(viewer, text, config) {
  const steps = readSteps(text, config.presets || []);
  // A tip that starts with a joint move starts from the start pose, so go there first if needed.
  const now = viewer.pose();
  const atStart = Object.entries(viewer.homePose()).every(([name, value]) => Math.abs(now[name] - value) < 1e-3);
  if (!steps[0].detour && !atStart) steps.unshift({ values: {}, detour: true });
  viewer.play(steps.map((step) => ({ ...step, ms: MOVE_MS, hold: HOLD_MS })), { once: true });
}

/** Adds a "Show me" button to every tip that has a data-show attribute, once the robot has loaded. */
export function setupShowMe(viewer, config) {
  viewer.onReady(() => {
    for (const tip of document.querySelectorAll('li[data-show]')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button-outline is-small show-me';
      button.textContent = 'Show me';
      button.addEventListener('click', () => {
        // The tips are under the 3D view, so bring the robot back on screen first.
        document.getElementById('viewport').scrollIntoView({ block: 'center' });
        showSteps(viewer, tip.dataset.show, config);
      });
      tip.append(' ', button);
    }
  });
}
