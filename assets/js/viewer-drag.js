// Drag a part to move its joint. Used by robot-viewer.js.
// Press on a part and drag: the joint that moves that part turns (or slides) with the pointer.
// Press on the base or on empty space to turn the view as before. A check box can turn this off;
// it starts off on touch screens, where one finger usually turns the view.
// With a mouse, a part that can be dragged lights up and the pointer changes.
import { Raycaster, Vector2, Vector3 } from '../../vendor/lab-vendor.min.js';

/**
 * @param {object} v  what this needs from the viewer:
 *   viewport, canvas, camera, holder (elements and three.js objects),
 *   dragToggle (check box, optional), sliders (Map: joint name -> slider), locks (Map: locked joint name -> value),
 *   robot() and ready() (the model, once loaded), activeJoint() (the lit joint, or null),
 *   setJoint(name, value), highlight(name, on), showNote(text), blinkLocked(names, ms), stopAll()
 */
export function setupPartDrag(v) {
  const { viewport, canvas, camera, holder, dragToggle, sliders, locks } = v;
  const raycaster = new Raycaster();
  const ndc = new Vector2();
  const tmpA = new Vector3(), tmpB = new Vector3(), tmpC = new Vector3();
  let drag = null;
  const dragOn = () => !dragToggle || dragToggle.checked;
  if (dragToggle) dragToggle.checked = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  function rayFrom(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }
  // The movable joint that moves the part under the pointer, or null (base, empty space).
  function pickPart(e) {
    if (!v.robot() || !v.ready() || !holder.visible) return null;
    rayFrom(e);
    const hit = raycaster.intersectObject(holder, true).find((h) => h.object.isMesh);
    if (!hit) return null;
    for (let n = hit.object; n && n !== holder; n = n.parent) {
      if (!n.isURDFJoint) continue;
      // via: the joint that moves this part; mult: how much it turns for one unit of the slider joint.
      if (sliders.has(n.name)) return { name: n.name, via: n.name, mult: 1, mesh: hit.object, point: hit.point };
      if (n.mimicJoint && sliders.has(n.mimicJoint)) return { name: n.mimicJoint, via: n.name, mult: n.multiplier ?? 1, mesh: hit.object, point: hit.point };
    }
    return null;
  }
  const toScreen = (p, out) => {
    const r = canvas.getBoundingClientRect();
    tmpC.copy(p).project(camera);
    return out.set((tmpC.x + 1) / 2 * r.width, (1 - tmpC.y) / 2 * r.height);
  };
  const sA = new Vector2(), sB = new Vector2();
  // How far, in pixels, the grabbed point moves on screen for one radian (or one meter) of the joint.
  // For a part moved by a mimic joint (a finger joint that follows another), this is per unit of the slider joint.
  function screenRate(d) {
    const joint = v.robot().joints[d.via];
    const axis = tmpA.copy(joint.axis).transformDirection(joint.matrixWorld);
    const p = d.mesh.localToWorld(tmpB.copy(d.local));
    toScreen(p, sA);
    if (joint.jointType === 'prismatic') {
      toScreen(p.addScaledVector(axis, 0.01), sB);
      return sB.sub(sA).multiplyScalar(100 * d.mult);
    }
    const pivot = new Vector3().setFromMatrixPosition(joint.matrixWorld);
    const r = p.clone().sub(pivot);
    r.addScaledVector(axis, -r.dot(axis)); // part of the lever arm across the axis
    const t = axis.clone().cross(r);       // way the point moves when the joint turns
    toScreen(p.addScaledVector(t, 0.01), sB);
    return sB.sub(sA).multiplyScalar(100 * d.mult);
  }
  viewport.addEventListener('pointerdown', (e) => {
    if (drag) { e.stopPropagation(); return; } // a second finger while dragging does nothing
    if (!dragOn() || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.target !== canvas) return;
    const hit = pickPart(e);
    if (!hit) return;
    if (locks.has(hit.name)) {
      const s = sliders.get(hit.name);
      e.stopPropagation(); // the view does not turn either
      e.preventDefault();
      v.showNote(`J${s.num} ${s.label} is locked. Unlock it to move it.`);
      v.blinkLocked([hit.name], 600);
      return;
    }
    e.stopPropagation(); // the view does not turn
    e.preventDefault();
    v.stopAll();
    clearHover();
    drag = { ...hit, id: e.pointerId, x: e.clientX, y: e.clientY, local: hit.mesh.worldToLocal(hit.point.clone()) };
    viewport.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    v.highlight(drag.name, true);
  }, true);
  viewport.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      const rate = screenRate(drag);
      const len2 = Math.max(rate.lengthSq(), 30 * 30); // stops wild jumps when the move is along the view line
      const joint = v.robot().joints[drag.name];
      v.setJoint(drag.name, joint.angle + (dx * rate.x + dy * rate.y) / len2);
      return;
    }
    if (e.pointerType === 'mouse' && !e.buttons && dragOn()) hover(e);
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    v.highlight(drag.name, false);
    drag = null;
    canvas.style.cursor = '';
  };
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('lostpointercapture', endDrag);
  // With a mouse, a part that can be dragged lights up and the pointer changes (checked at most 10 times a second).
  let hoverAt = 0, hovered = null;
  function clearHover() {
    if (hovered && v.activeJoint() === hovered) v.highlight(hovered, false);
    hovered = null;
    canvas.style.cursor = '';
  }
  function hover(e) {
    const now = performance.now();
    if (now - hoverAt < 100) return;
    hoverAt = now;
    const hit = pickPart(e);
    const name = hit ? hit.name : null;
    if (name === hovered) return;
    clearHover();
    if (name && !v.activeJoint()) { hovered = name; v.highlight(name, true); }
    canvas.style.cursor = name ? 'move' : '';
  }
  canvas.addEventListener('pointerleave', () => { if (!drag) clearHover(); });
  // The hint under the view says what a drag does now.
  const hintLong = viewport.querySelector('.hint-long'), hintShort = viewport.querySelector('.hint-short');
  const hintText = hintLong ? hintLong.textContent : '', hintShortText = hintShort ? hintShort.textContent : '';
  function syncDragHint() {
    const on = dragOn() && !!dragToggle;
    if (hintLong) hintLong.textContent = on ? 'Drag a part to move it · Drag empty space to turn · Scroll to zoom' : hintText;
    if (hintShort) hintShort.textContent = on ? 'Drag a part to move it · Drag around it to turn' : hintShortText;
  }
  syncDragHint();
  if (dragToggle) dragToggle.addEventListener('change', () => { clearHover(); syncDragHint(); });
}
