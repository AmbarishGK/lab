// Joint numbers drawn over the 3D view (the "Show joint numbers" check box). Used by robot-viewer.js.
// Each number is a small HTML label placed over its joint every frame.
import { Vector3 } from '../../vendor/lab-vendor.min.js';

/**
 * @param {HTMLElement} viewport               the 3D view element (the labels go on top of it)
 * @param {HTMLInputElement} [numbersToggle]   check box that shows or hides the numbers
 * @returns {{ add, setActive, update }}
 */
export function createJointTags(viewport, numbersToggle) {
  const tags = new Map(); // joint name -> element
  const layer = document.createElement('div');
  layer.className = 'joint-tags';
  layer.setAttribute('aria-hidden', 'true'); // the same numbers are on the sliders
  viewport.appendChild(layer);
  const pos = new Vector3();
  const shown = () => !numbersToggle || numbersToggle.checked;
  return {
    /** Adds the label for one joint: num is its slider number, text its name for the tooltip. */
    add(name, num, text) {
      const el = document.createElement('span');
      el.className = 'joint-tag';
      el.textContent = String(num);
      el.title = `J${num} ${text}`;
      layer.appendChild(el);
      tags.set(name, el);
    },
    /** Marks the label of the joint that is lit (hovered, focused or dragged). */
    setActive(name, on) {
      const tag = tags.get(name);
      if (tag) tag.classList.toggle('is-active', on);
    },
    /** Moves every label over its joint, as seen by the camera. Called after each frame is drawn. */
    update(robot, camera) {
      layer.hidden = !shown() || !viewport.classList.contains('is-ready');
      if (layer.hidden || !robot) return;
      const w = viewport.clientWidth, h = viewport.clientHeight;
      for (const [name, el] of tags) {
        robot.joints[name].getWorldPosition(pos).project(camera);
        const behind = pos.z > 1;
        el.hidden = behind;
        if (!behind) el.style.transform = `translate(${((pos.x + 1) / 2 * w).toFixed(1)}px, ${((1 - pos.y) / 2 * h).toFixed(1)}px)`;
      }
    },
  };
}
